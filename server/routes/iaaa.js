// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/iaaa.js —— **北大 IAAA 统一身份认证入站链路**（2026-09-29 批次 271 新增）
//
//  【支书令（2026-09-29 逐字）】「我们在北大的服务器上，是会接北大 IAAA 系统，这个系统，如果有该人，
//    就登录进去，**如果没有这个人，那就要自动创建这个人的号，并且进入 选择支部，然后由支部 予以确认**！！」
//
//  【口径（本批 AskUserQuestion 四题，支书全取推荐档）】
//    ① 形态＝**IAAA OAuth**（授权页跳转 ＋ token 换学号/姓名）；
//    ② 建号＝**无额外门槛**（任何 IAAA 认过的人都能自助建号，但 `branchId: null` ⇒ **归属前什么也看不到**，
//       「支部确认」本身就是门槛）；
//    ③ 确认人＝**支书 / 副支书 / 组织委员**（与既有「成员流动登记」同口径 `MEMBER_FLOW_ROLES`，不新造角色口径）；
//    ④ **不新增表**：`users.branchId` 为空表「待归属」，申请意向写在 `users.data.joinIntent`，
//       审批留痕复用**既有** `auth_audit`（`action: 'join-approve' / 'join-reject'`，形状同
//       `routes/resources/semantic-routes.js::AUTH_AUDIT_KEYS`）。
//
//  【协议可插拔 —— 为什么要这样写】北大计算中心**尚未给出正式接口文档**（全仓此前无任何 IAAA 痕迹），
//    故本件把「认人」这一步收敛成一个**适配器**：只认两个环境变量（`IAAA_AUTH_URL` 授权页、
//    `IAAA_VERIFY_URL` 换学号姓名），并**同时兼容 JSON 与 XML 两种返回**。
//    ⚠ **待接口文档到手后，只需改 `_verifyWithIaaa()` 的解析或换掉这两个 URL**，其余链路一字不动。
//    ⚠ `IAAA_MOCK=1` 提供**本地假想 IAAA**（回调的 `token` 直接当学号）⇒ 全链可在本机端到端联调与测试。
//
//  【端点】挂在 `/api/v1/auth/iaaa`（见 `app.js` 挂载）
//    GET  /login                      → 302 到 IAAA 授权页（未配置且非 MOCK ⇒ 503 ＋ 可懂原因）
//    GET  /callback?token=…           → 换学号姓名 → 有号登录 / 无号建号 → 建会话
//                                       `?mode=json`（或 Accept: application/json）⇒ 返回 JSON；
//                                       否则 **302 到 `/login.html#iaaa=<会话 token>`**（走 hash：不经服务端日志、
//                                       不被 Referer 带出；前端取到后立即 `history.replaceState` 清掉）
//    POST /bind-branch                → 本人选支部（须已登录且 `branchId === null`）⇒ 写 `joinIntent`
//    GET  /pending                    → 待确认入站清单（门＝支书/副支书/组织委员；可 `?branchId=` 过滤）
//    POST /pending/:personId/approve  → 确认入站（落 `branchId` ＋ 留痕）
//    POST /pending/:personId/reject   → 驳回（清意向 ＋ 留痕）
// ════════════════════════════════════════════════════════════════
import express from 'express';
import { randomUUID } from 'node:crypto';
import { requireAuth } from './auth.js';
import { DEFAULT_BRANCH_ID, SECRETARY_AND_DEPUTY_ROLES, ORG_COMMISSIONER_ROLES, PARTY_STAFF_ROLE } from '../../docs/src/core/domain/constants.js';
import { selectedBranchRequiredError } from '../data/branch-scope.js';
// R-26③（2026-10-05 批次 388）：日期口径统一到**本地**（`services/reporting.js` 是服务端单一源；禁 UTC 切串）
import { today as todayLocal } from '../services/reporting.js';

// ════════════════════════════════════════════════════════════════
//  ★★★ 你要改的，就下面这 5 行（其余整份文件不用动） ★★★
//  （2026-09-29 批次 272：参数名已按**公开实证**修正——授权页实测样本
//    `https://iaaa.pku.edu.cn/iaaa/oauth.jsp?appID=webvpn&appName=WebVPN&redirectUrl=https%3A%2F%2F…`
//    ⇒ **是 `appID` ＋ `redirectUrl`**，本件原先误写 `redirectURI`，已改。）
// 2026-12-02 批次 692：IAAA 适配器与入站留痕下沉 `services/core/iaaa-service.js`（路由只留端点）。
import {
  MOCK, AUTH_URL, APP_NAME, REDIRECT_URI, listUsers, putUser, findById, findByStudentId,
  branchExists, audit, _verifyWithIaaa, canConfirm,
} from '../services/core/iaaa-service.js';

export function createIaaaRouter(db) {
  const router = express.Router();

  router.get('/login', (req, res) => {
    // ⚠ 批次 277：**必须绝对路径**——相对路径会被浏览器相对「请求 URL」解析
    //   （`/api/v1/auth/iaaa/login` 的目录是 `/api/v1/auth/iaaa/`），
    //   原写 `./api/v1/auth/iaaa/callback` ⇒ 实际落到 `/api/v1/auth/iaaa/api/v1/auth/iaaa/callback` ⇒ 404。
    //   （批次 271 只有 `?mode=json` 用例，未走浏览器流故未暴露。）
    if (MOCK) return res.redirect(`/api/v1/auth/iaaa/callback?token=${encodeURIComponent(process.env.IAAA_MOCK_ID || '2026000001')}`);
    if (!APP_ID || !REDIRECT_URI) {
      return res.status(503).json({
        error: 'IAAA 未配置：请设置 IAAA_APP_ID（计算中心《技术文档》给的 appID）与 IAAA_REDIRECT_URI（备案里登记的回调地址）',
        howto: '备案流程：校内信息门户 → 办事大厅 → 搜「统一身份认证应用备案申请」→ 在线提交（仅面向在校职工）；审批后计算中心发《技术文档》。',
        hint: '本地联调可设 IAAA_MOCK=1（回调 token 直接当学号）；配置自检跑 `node deploy/doctor.mjs`',
      });
    }
    // ⚠ 参数名按**公开实证**：`appID` ＋ `appName` ＋ `redirectUrl`（不是 redirectURI）
    return res.redirect(`${AUTH_URL}?appID=${encodeURIComponent(APP_ID)}`
      + `&appName=${encodeURIComponent(APP_NAME)}&redirectUrl=${encodeURIComponent(REDIRECT_URI)}`);
  });

  router.get('/callback', async (req, res) => {
    const wantsJson = req.query.mode === 'json' || String(req.get('accept') || '').includes('application/json');
    const fail = (code, msg) => (wantsJson
      ? res.status(code).json({ ok: false, error: msg })
      : res.status(code).type('html').send(`<!doctype html><meta charset="utf-8"><title>登录失败</title>`
        + `<p style="font:16px/1.7 system-ui;padding:32px">统一身份认证登录失败：${msg}</p>`
        + `<p style="padding:0 32px"><a href="./login.html">返回登录页</a></p>`));
    const token = req.query.token;
    if (!token) return fail(400, '缺少 token（IAAA 回调未带凭证）');

    let ident;
    try { ident = await _verifyWithIaaa(token); } catch (e) { return fail(401, e.message); }

    // 有号则登录 / 无号则**自助建号**（口径②：无额外门槛；归属前 `branchId: null`）
    let user = findByStudentId(db, ident.studentId);
    let created = false;
    if (!user) {
      // R2-41（2026-10-20）：自助建号 id 直接用 IAAA 返回的学号/工号——
      // 与「新成员 id = 学号」同源，避免生产入口持续制造 `p_<uuid>` 代理键、下一批迁移再洗一遍。
      // `_verifyWithIaaa` 已保证 ident.studentId 非空；为空时不会走到这里（回调已 401）。
      user = {
        id: ident.studentId,
        name: ident.name,
        studentId: ident.studentId,
        partyGroup: '',
        developStage: '',
        role: 'participant',       // 入站即普通成员；身份由支部（组织委员/支书）后续按制度配置
        branchId: null,            // ⚠ **待归属**：确认前看不到任何支部内容
        provisionedBy: 'iaaa',
        provisionedAt: new Date().toISOString(),
      };
      putUser(db, user);
      created = true;
    }
    if (user.transferOut === true) return fail(403, '账号已停用（该成员已流出）');

    const session = randomUUID();
    db.prepare('INSERT INTO sessions (token, person_id, created_at) VALUES (?, ?, ?)')
      .run(session, user.id, new Date().toISOString());

    const payload = { ok: true, token: session, user: stripPasswordHash(user), created, needBranch: !user.branchId };
    if (wantsJson) return res.json(payload);
    // 浏览器流：走 hash 回登录页（hash 不进服务端日志、不被 Referer 带出；前端取到后立即清掉）
    // ⚠ 批次 277：**绝对路径**（同 `/login` 处的理由——相对路径会被相对请求 URL 解析而 404）
    return res.redirect(`/login.html#iaaa=${encodeURIComponent(session)}`);
  });

  // 待归属者选支部所需的目录（只读最小字段）。
  // 待归属账号被资源读口的 `requireAssignedBranch` 挡住（见 routes/resources/index.js），
  // 而「选择支部」是入站必经步骤 ⇒ 由 IAAA 独立路由提供目录，不放大支部资源读权。
  router.get('/branches', requireAuth(db), (req, res) => {
    const rows = db.prepare('SELECT data FROM branches').all().map((r) => JSON.parse(r.data));
    res.json(rows.map((b) => ({ id: b.id, name: b.name, type: b.type, status: b.status })));
  });

  // 本人选支部（须已登录且尚未归属）
  router.post('/bind-branch', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (actor.branchId) return res.status(409).json({ error: '你已归属支部，无需再次选择' });
    const branchId = String((req.body && req.body.branchId) || '');
    if (!branchExists(db, branchId)) return res.status(400).json({ error: '支部不存在' });
    const u = findById(db, actor.id);
    if (!u) return res.status(404).json({ error: '账号不存在' });
    u.joinIntent = { branchId, at: new Date().toISOString() };
    putUser(db, u);
    res.json({ ok: true, joinIntent: u.joinIntent });
  });

  // 待确认入站清单（门＝支书/副支书/组织委员）
  router.get('/pending', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!canConfirm(actor)) return res.status(403).json({ error: '无权限：仅支书/副支书/组织委员可看待确认入站' });
    const selectionRequired = selectedBranchRequiredError(actor, req.query.branchId);
    if (selectionRequired) return res.status(400).json({ error: selectionRequired });
    const mine = actor.role !== 'party-staff';
    const want = req.query.branchId ? String(req.query.branchId) : null;
    const rows = listUsers(db)
      .filter((u) => u.branchId === null && u.joinIntent && u.joinIntent.branchId)
      .filter((u) => (want ? u.joinIntent.branchId === want : true))
      .filter((u) => (mine ? u.joinIntent.branchId === (actor.branchId || DEFAULT_BRANCH_ID) : true))
      .map((u) => ({ personId: u.id, name: u.name, studentId: u.studentId, joinIntent: u.joinIntent }));
    res.json(rows);
  });

  // 确认 / 驳回（门同上；非党委者**只能**处理本支部的申请）
  for (const [verb, action] of [['approve', 'join-approve'], ['reject', 'join-reject']]) {
    router.post(`/pending/:personId/${verb}`, requireAuth(db), (req, res) => {
      const actor = req.actor;
      if (!canConfirm(actor)) return res.status(403).json({ error: '无权限：仅支书/副支书/组织委员可确认入站' });
      const u = findById(db, req.params.personId);
      if (!u) return res.status(404).json({ error: '账号不存在' });
      if (!u.joinIntent || !u.joinIntent.branchId) return res.status(409).json({ error: '该账号没有待确认的入站申请' });
      const target = String((req.body && req.body.branchId) || u.joinIntent.branchId);
      if (actor.role !== 'party-staff' && target !== (actor.branchId || DEFAULT_BRANCH_ID)) {
        return res.status(403).json({ error: '无权限：只能处理本支部的入站申请' });
      }
      if (verb === 'approve') {
        if (!branchExists(db, target)) return res.status(400).json({ error: '支部不存在' });
        u.branchId = target;                       // ⚠ 归属落定：这一刻起该成员才属于某支部
        u.joinApprovedBy = actor.id;
        u.joinApprovedAt = new Date().toISOString();
        delete u.joinIntent;
      } else {
        u.joinRejectedBy = actor.id;               // 驳回：清意向、**保持未归属**（可重新选支部）
        u.joinRejectedAt = new Date().toISOString();
        delete u.joinIntent;
      }
      putUser(db, u);
      const audited = audit(db, { targetPersonId: u.id, branchId: target, actorId: actor.id, action });
      res.json({ ok: true, user: stripPasswordHash(u), audit: audited });
    });
  }

  return router;
}

// 个人密码散列（波次 G）：users 行响应脱敏单一源；置尾不移动上文行号
import { stripPasswordHash } from '../security/password.mjs';
