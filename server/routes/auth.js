// server/routes/auth.js — token 会话认证
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
// P2c（2026-09-03）：授权语义角色集单一源 = docs/src/core/domain/constants.js（前端 AuthStore.isCommissioner 同源，勿另写）
import { branchOrDefault } from '../data/branch-scope.js';
// 2026-12-02 批次 688：会话中间件与 TTL 下沉 security/auth-middleware.mjs；本文件再导出保调用点不变。
import {
  getSessionUser, requireAuth, requireRole, requireCommissioner,
} from '../security/auth-middleware.mjs';
export { getSessionUser, requireAuth, requireRole, requireCommissioner };

// ── 登录口令校验（2026-09-03 P1b 运行安全；2026-09-23 P0-3 生产硬挡）────────────────
// 原状：POST /login 仅凭 personId 发 token——多人/计算中心部署时任何知道学号者可冒名登录。
// 现状：默认校验口令。个人密码优先（`users.data.passwordHash`，见 `loginPasswordForUser`）；未设者回退支部共享口令（env LOGIN_PASSWORD，缺省 '123456'）。
// **生产形态**（isProductionEnv，单一源 server/env.js）：启动即要求 LOGIN_PASSWORD（缺省口令不得上线，见 server.js）；
//   逃逸门 DISABLE_PASSWORD_CHECK **一律不认**，且口令比对不含 '123456' 兜底 ⇒ 生产不存在「无口令也能登录」。
function passwordCheckDisabled() {
  return process.env.DISABLE_PASSWORD_CHECK === '1' && !isProductionEnv();
}
function loginPasswordOk(password) {
  return typeof password === 'string' && password.length > 0 &&
    password === (process.env.LOGIN_PASSWORD || (isProductionEnv() ? '' : '123456'));
}

// ── 登录失败限流（进程内；批次 650 · D-945）──────────────────────────────────────
// 判据：同一 (personId + IP) 在窗口内累计失败达上限 ⇒ 429（带 retryAfterMs）；登录成功即清零。
// 只计「未知人员 / 口令错误」两类失败；停用账号（transferOut）与迁移别名失败不累计。
// 阈值可由 env 注入（LOGIN_RATE_MAX / LOGIN_RATE_WINDOW_MS），缺省 8 次 / 5 分钟。
const LOGIN_RATE_MAX = Number(process.env.LOGIN_RATE_MAX || 8);
const LOGIN_RATE_WINDOW_MS = Number(process.env.LOGIN_RATE_WINDOW_MS || 5 * 60 * 1000);
const loginFailState = new Map();
function loginKey(req, personId) { return `${String(personId || '')}|${req.ip || ''}`; }
function loginRateBlocked(key, now = Date.now()) {
  const rec = loginFailState.get(key);
  if (!rec) return 0;
  if (now - rec.firstAt > LOGIN_RATE_WINDOW_MS) { loginFailState.delete(key); return 0; }
  if (rec.count < LOGIN_RATE_MAX) return 0;
  return LOGIN_RATE_WINDOW_MS - (now - rec.firstAt);
}
function recordLoginFail(key, now = Date.now()) {
  const rec = loginFailState.get(key);
  if (!rec || now - rec.firstAt > LOGIN_RATE_WINDOW_MS) loginFailState.set(key, { count: 1, firstAt: now });
  else rec.count += 1;
}
function clearLoginFail(key) { loginFailState.delete(key); }
/** 测试钩子：清空 / 读条目数（供 security-hardening 用例隔离状态）。 */
export function __resetLoginRate() { loginFailState.clear(); }
export function __loginRateState() { return loginFailState.size; }

export function createAuthRouter(db) {
  const router = Router();

  router.post('/login', (req, res) => {
    let { personId } = req.body || {};
    const { password } = req.body || {};
    // 迁移期（2026-10-20）：旧 p* 仅作登录别名；会话一律存学号（一次 console.warn）
    if (isLegacyPersonId(personId)) {
      const mapped = mapPersonId(personId);
      if (mapped == null) return res.status(401).json({ error: '未知人员' });
      if (!legacyAliasWarned) {
        legacyAliasWarned = true;
        console.warn('[auth] 检测到旧 p* 人员 id 登录别名（仅迁移期兼容），会话已改存学号');
      }
      personId = mapped;
    }
    const rateKey = loginKey(req, personId);
    const blockedMs = loginRateBlocked(rateKey);
    if (blockedMs > 0) return res.status(429).json({ error: 'too many requests', retryAfterMs: blockedMs });
    const userRow = db.prepare('SELECT data FROM users WHERE id = ?').get(personId);
    if (!userRow) { recordLoginFail(rateKey); return res.status(401).json({ error: '未知人员' }); }
    const user = JSON.parse(userRow.data);
    if (!passwordCheckDisabled() && !loginPasswordForUser(password, user)) {
      recordLoginFail(rateKey);
      return res.status(401).json({ error: '口令错误' });
    }
    // 2026-09-14 批次 25：成员流出/转出 → 账号停用（软标记行保留，登录一律拒绝）
    if (user.transferOut === true) return res.status(401).json({ error: '账号已停用（该成员已流出）' });
    const token = randomUUID();
    // 多支部（批次 576 · `D-888`）：登录时固化身份支部（待归属 null 保留 null；历史会话空列 ⇒ 读侧回落用户支部）
    const sessionBranch = branchOrDefault(user.branchId);
    db.prepare('INSERT INTO sessions (token, person_id, created_at, branch_id) VALUES (?, ?, ?, ?)')
      .run(token, personId, new Date().toISOString(), sessionBranch);
    clearLoginFail(rateKey);
    res.json({ token, user: stripPasswordHash(user) });
  });

  router.post('/logout', (req, res) => {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    res.status(204).end();
  });

  router.get('/me', (req, res) => {
    // 2026-11-03 Task 4：改走 getSessionUser——会话过期（SESSION_TTL_DAYS）时同样 401；
    // 原实现直查 sessions 表，会绕过 TTL 判定，令过期 token 仍能换取用户资料。
    const actor = getSessionUser(db, req);
    if (!actor) return res.status(401).json({ error: '未登录' });
    res.json(actor.user);
  });

  return router;
}

// 运行形态判定单一源（P0-3）：`APP_ENV=production` 或 `NODE_ENV=production`，见 server/env.js。
// ⚠ 置尾以保上文行号（`auth.js:12-14` / `:17` / `:92-97` 等是 README-server.md 的取证靶点）；import 声明被提升，置尾不影响语义。
import { isProductionEnv } from '../env.js';
// 迁移期旧 p* 登录别名（映射表仅迁移与兼容使用，业务代码不得引用）
import { isLegacyPersonId, mapPersonId } from '../data/migrations/legacy-person-ids.js';
// 个人密码散列（波次 G）：校验与读口脱敏单一源，勿在此另写散列逻辑
import { isPasswordHash, verifyPassword, stripPasswordHash } from '../security/password.mjs';

let legacyAliasWarned = false;

// 登录口令判定（波次 G · 2026-11-08：个人密码优先，共享口令回退）
//  · 个人密码优先：`users.data.passwordHash` 为合法散列 ⇒ **只**校验个人密码，失败即拒，不回退共享口令。
//  · 旧库 / 未设置（字段缺失或空串）⇒ 非生产回退支部统一口令 `loginPasswordOk()`（LOGIN_PASSWORD / '123456'）；
//    **生产形态不回退**（`D-882`），直接拒并提示用 `scripts/ops/set-password.mjs` 设个人密码。
//  · 字段存在但格式非法 ⇒ fail-closed（按口令错误处理并告警），不静默降级到共享口令。
//  · 逃逸门 `DISABLE_PASSWORD_CHECK=1`（仅非生产）仍在调用方先判，本函数不会被执行。
// ════════════════════════════════════════════════════════════════
function loginPasswordForUser(password, user) {
  const stored = user && user.passwordHash;
  if (stored === undefined || stored === null || stored === '') {
    // 生产形态不认共享口令回退（`D-882`：换轨只用个人密码）；未设个人密码即拒，并提示重置路径。
    if (isProductionEnv()) {
      console.warn('[auth] 生产形态拒绝共享口令回退：该账号未设置个人密码（用 scripts/ops/set-password.mjs 设置后再登录）');
      return false;
    }
    return loginPasswordOk(password);
  }
  if (!isPasswordHash(stored)) {
    console.warn('[auth] 用户口令散列格式非法，已按口令错误处理（请用 scripts/ops/set-password.mjs 重置）');
    return false;
  }
  try {
    return verifyPassword(password, stored);
  } catch (e) {
    console.warn(`[auth] 口令校验异常：${e.message}`);
    return false;
  }
}

