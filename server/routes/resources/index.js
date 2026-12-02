// server/routes/resources.js — 资源读写 API（list + bootstrap + 资源级 CRUD + snapshot 快照写穿）
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { requireAuth, requireRole, getSessionUser } from '../auth.js';
import { bumpCollectionVersion } from '../../db.js';
// R-26③（2026-10-05 批次 388）：日期口径统一到**本地**（服务端单一源 `services/reporting.js`）
import { fmtLocal } from '../../services/reporting.js';
// P1a 单向权威（2026-09-03）：config（modules/blocks）净化唯一实现 = docs/src/services/branch/config-clean.js（前端 branch.js 同源，勿在 server 另写 clean）
// 2026-09-06 换组织向导：config 组织档案字段（headerTitle/desc/themePreset）净化同源
// 2026-09-09 审计内核：历史上限/单键回滚白名单/回滚标记单一源同 import（与前端 branch.js 防止未同步的情况）
// 批4（2026-09-09 支书批「域参数」）：policyOverrides 顶层节白名单（server 写口与前端 branch.js 同源校验）
// P2c（2026-09-03）：授权语义角色集单一源 = docs/src/core/domain/constants.js（勿手写）
import { DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { TaskforceStatus, TASKFORCE_TERMINAL_STATUSES, isTaskforceStatus, workgroupStatusForTaskforce, isActivityClosed } from '../../../docs/src/core/domain/domain.js';
// Task 2.2（2026-10-25）：归档单一事实——归档记录同步纯函数与 mock 同源
import { upsertActivityArchiveRecord } from '../../../docs/src/data/mock/derive.js';
// R4-B04：思想汇报读口与前端同一判据（本人或支委层），单一源 = services/governance/thought-report.js

// 资源名 → 表名映射（与 data-adapter 的分组名对齐）
// T-218：新增 4 张 niche 表（键名与前端快照 payload 键名完全一致）
// T-209 全栈同步：补齐前端 mockDB 全部持久化域，使 API 模式全链路可用
import { RESOURCE_TABLES, ID_PREFIX, getRow, writeRow } from '../../data/store.js'; import { validateResourceWrite, assertRowVersion } from '../../security/gates/write-validation.js'; // T12：通用写口字段校验 + 列表硬上限 + 水合整集合标记（同行接入，保下文行号零位移）；B-552-4：快照解压上限同在此处
import { BRANCH_COMMITTEE_ROLES, PARTY_STAFF_ROLE } from '../../security/gates/gates.js';
import { registerExtraSemanticRoutes } from './semantic-routes.js'; import { registerTodoGroupRoutes } from '../todo-groups.js'; // 批次 532·B-500-7：待办实时派生的服务端只读端点（同行接入，保下文行号零位移）
import { registerIssueRoutes } from './issues-routes.js';
import { registerBranchConfigRoutes } from './branch-config-routes.js';
import { registerResourceWriteRoutes } from './resource-write-routes.js';
import { _disabledActivityHistoryReadOnly } from './activity-capability-guard.js';
import { _isPublicArchiveRead, registerBootstrapRoute, registerResourceReadRoutes } from './resource-read-routes.js';
import { activityOperationAllowed, activityWorkgroupUpdate } from './workgroup-routes.js';
import { requireAssignedBranch } from '../../data/branch-scope.js';
import { registerSnapshotRoutes, registerSnapshotVersionRoutes } from './snapshot-routes.js';





export function createResourcesRouter(db) {
  const router = Router();

  // 旧客户端兼容入口只转接到通用周期归档资源，不维护第二份记录。
  // 在未挂载路径前缀的 router middleware 中改写，避免 Express 剥除 /weeklyReports 后保留错误 baseUrl。
  router.use((req, _res, next) => {
    if (/^\/weeklyReports(?=\/|\?|$)/i.test(req.url)) {
      req.url = req.url.replace(/^\/weeklyReports(?=\/|\?|$)/i, '/periodicArchives');
    }
    next();
  });

  // R4-B02：非党委账号若 branchId 显式为 null（IAAA 建号后待支部确认），资源面一律 403。
  // IAAA 的「选支部 / 待确认」端点挂在独立 router（/auth/iaaa），此处仅放行该前缀。
  const assignedBranchGuard = requireAssignedBranch();
  const authGuard = requireAuth(db);
  router.use((req, res, next) => {
    if (req.method === 'OPTIONS') return next();
    if (/^\/auth\/iaaa(?=\/|\?|$)/i.test(req.path)) return next();
    // 2026-10-24 批次 508：归档库公共读口（上方 PUBLIC_READ_RESOURCES / PUBLIC_ARCHIVED_RESOURCES 注释）
    //   在 router 级一并放行，否则路由内的 readAuth 永远到不了。
    //   注意是「可选登录」：带有效 token 仍按登录口径（支部隔离不变），无 token 才按匿名公开口径。
    if (_isPublicArchiveRead(req)) {
      const sessionUser = getSessionUser(db, req);
      if (!sessionUser) return next();
      req.session = sessionUser.session;
      req.actor = sessionUser.user;
      return assignedBranchGuard(req, res, next);
    }
    authGuard(req, res, (err) => {
      if (err) return next(err);
      assignedBranchGuard(req, res, next);
    });
  });

  registerResourceReadRoutes(router, db); // 通用资源读口（S3 切片后见 ./resource-read-routes.js）

  registerResourceWriteRoutes(router, db); // 通用资源写口（S3 切片后见 ./resource-write-routes.js）

  // ── 立项⑤ 阶段A：支部语义创建 POST /branches（2026-09-06）────────────
  // 空模板初始化 / 复制现有支部为模板——双形态口径与前端 services/branch/branch.js createBranch
  // （EMPTY_BRANCH_TEMPLATE + buildNewBranchRecord）一致：server 内联同语义，
  // 双形态一致性由 server/test/empty-template.test.mjs ⑤ 断言守护（防止两端未同步的情况）。
  // 门控：party-staff（与 PATCH /branches/:id/config 同风格 requireAuth + 角色判定）。
  // body：{ mode?: 'empty'|'copy', sourceId?, name?, type? }——
  //   name 缺省 = 占位名「新支部（待配置）」（名待填，向导步骤①可改）；
  //   显式空/超长（>80，与 config-clean ORG_MAX.name 对齐）→ 400 原因；type 仅 empty 模式透传。
  // 复制语义：config 域 modules/blocks/workforce 深拷贝（源缺省 → null 默认全开/缺省分工）；
  //   org 档案域复制 desc/themePreset；headerTitle 取新支部名（name→headerTitle 同步不变式，
  //   与前端 renameBranch/updateBranchOrg 一致）；secretaryId 不带走（席位待任命）。
  // 返回：201 { branch, ok:true }；门控/校验错误 → 400/401/403 { ok:false, reason }。
  // 兼容：原支部管理「+ 新建支部」的 { name, type }（无 mode）按 empty 形态处理（type 透传）。
  router.post('/branches', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!actor) return res.status(401).json({ ok: false, reason: '未登录' });
    if (!PARTY_STAFF_ROLE.has(actor.role)) {
      return res.status(403).json({ ok: false, reason: '无权限：仅党委组织员/党务老师可创建支部' });
    }
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const isCopy = body.mode === 'copy';
    const nameRaw = body.name;
    let finalName;
    if (nameRaw === undefined || nameRaw === null) {
      finalName = '新支部（待配置）';
    } else {
      const t = String(nameRaw).trim();
      if (!t) return res.status(400).json({ ok: false, reason: '支部名不能为空' });
      if (t.length > 80) return res.status(400).json({ ok: false, reason: '支部名过长（不超过 80 字）' });
      finalName = t;
    }
    let sourceBranch = null;
    if (isCopy) {
      if (!body.sourceId) return res.status(400).json({ ok: false, reason: '复制模式须提供 sourceId' });
      const srcRow = db.prepare('SELECT data FROM branches WHERE id = ?').get(String(body.sourceId));
      if (!srcRow) return res.status(400).json({ ok: false, reason: '源支部不存在' });
      sourceBranch = JSON.parse(srcRow.data);
    }
    const at = new Date().toISOString();
    const cloneOrNull = (v) => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
    const srcCfg = isCopy ? (sourceBranch.config || {}) : null;
    const config = {
      headerTitle: isCopy ? finalName : '',
      accent: null,
      modules: isCopy ? cloneOrNull(srcCfg.modules) : null,
      blocks: isCopy ? cloneOrNull(srcCfg.blocks) : null,
      workforce: isCopy ? cloneOrNull(srcCfg.workforce) : null,
      desc: isCopy ? (srcCfg.desc ?? '') : '',
      themePreset: isCopy ? (srcCfg.themePreset ?? null) : null,
      fileSpaceIsolated: isCopy ? (srcCfg.fileSpaceIsolated ?? true) : true,
      // 建支部留痕（与前端 configChangeHistory 同一审计口径 {by,at,what,from,to}）
      configChangeHistory: [{
        by: actor.id,
        at,
        what: 'branch-created',
        from: isCopy ? `branch:${sourceBranch.id}` : 'empty-template',
        to: null,
      }],
    };
    const id = `br-${randomUUID().slice(0, 8)}`;
    const branch = {
      id,
      name: finalName,
      type: isCopy ? (sourceBranch.type || '') : String(body.type || '').trim(),
      config,
      secretaryId: null, // 空支部席位空缺待任命（复制不带走源支书）
      status: 'active',
      createdAt: at,
    };
    db.prepare('INSERT OR REPLACE INTO branches (id, data) VALUES (?, ?)').run(id, JSON.stringify(branch));
    bumpCollectionVersion(db, 'branches');
    res.status(201).json({ branch, ok: true });
  });

  // 活动归档特例（与前端 BranchService.archiveActivity 语义对齐）
  // Task 2.2（2026-10-25）· 归档单一事实（同一事务、幂等）：
  //   置 activity.archived → 归档记录创建/同步（activityName 现取）→ 关联通知系统归档 →
  //   销项「待归档」待办（activity-archive）。重复归档不新增记录、不报错。
  router.post('/activities/:id/archive', requireAuth(db), (req, res) => {
    const id = req.params.id;
    const existing = db.prepare('SELECT data FROM activities WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'not found' });
    const current = JSON.parse(existing.data);
    if (!activityOperationAllowed(db, req.actor, current, 'activity.edit')) return res.status(403).json({ error: '无权限：不能归档其他范围的活动' });
    if (_disabledActivityHistoryReadOnly(db, current)) return res.status(409).json({ error: '本支部已停用活动组织能力；已结束活动只读保留' });
    const act = { ...current, id, archived: true };
    const workgroupUpdate = activityWorkgroupUpdate(db, act, req.actor.id);
    const today = fmtLocal(new Date());
    const at = new Date().toISOString();
    const purge = db.transaction(() => {
      db.prepare('INSERT OR REPLACE INTO activities (id, data) VALUES (?, ?)').run(id, JSON.stringify(act));
      if (workgroupUpdate) {
        db.prepare('INSERT OR REPLACE INTO workgroups (id, data) VALUES (?, ?)')
          .run(workgroupUpdate.id, JSON.stringify(workgroupUpdate));
      }
      // 级联：归档后该活动相关任务全部完成（与前端 archiveActivity 行为一致）
      const tasks = db.prepare('SELECT data FROM tasks').all().map(r => JSON.parse(r.data));
      for (const t of tasks) {
        if (t.activityId === id && t.status !== 'completed') {
          db.prepare('INSERT OR REPLACE INTO tasks (id, data) VALUES (?, ?)')
            .run(t.id, JSON.stringify({ ...t, status: 'completed' }));
        }
      }
      // ① 关联通知系统归档（与前端 NoticeStore.archiveBySource 同口径：坐标命中或深链携带 activityId）
      let noticesChanged = false;
      for (const row of db.prepare('SELECT id, data FROM notices').all()) {
        const n = JSON.parse(row.data);
        if (!n || n.archived) continue;
        const urlCarriesActivity = typeof n.targetUrl === 'string' && n.targetUrl.includes(`activityId=${id}`);
        if ((n.targetType === 'activity' && n.targetId === id) || urlCarriesActivity) {
          db.prepare('INSERT OR REPLACE INTO notices (id, data) VALUES (?, ?)')
            .run(row.id, JSON.stringify({ ...n, archived: true, archivedAt: today }));
          noticesChanged = true;
        }
      }
      if (noticesChanged) bumpCollectionVersion(db, 'notices');
      // ② 归档记录与活动归档同源（已有记录同步名称/状态；没有则补一条最小归档记录）
      const recordRows = db.prepare('SELECT id, data FROM archive_records').all()
        .map((row) => ({ id: row.id, ...JSON.parse(row.data) }));
      const previousById = new Map(recordRows.map((row) => [row.id, row]));
      const nextRecords = upsertActivityArchiveRecord(recordRows, act, { now: today });
      if (nextRecords !== recordRows) {
        for (const row of nextRecords) {
          if (JSON.stringify(previousById.get(row.id)) === JSON.stringify(row)) continue;
          db.prepare('INSERT OR REPLACE INTO archive_records (id, data) VALUES (?, ?)')
            .run(row.id, JSON.stringify(row));
        }
        bumpCollectionVersion(db, 'archiveRecords');
      }
      // ③ 销项「待归档」待办（归档动作是唯一销项点；不在归档后新建待办）
      let todosChanged = false;
      for (const row of db.prepare('SELECT id, data FROM todos').all()) {
        const t = JSON.parse(row.data);
        if (!t || t.voided || t.status === 'completed') continue;
        if (t.sourceType !== 'activity' || String(t.sourceId) !== id) continue;
        if ((t.actionKey || t.actionType) !== 'activity-archive') continue;
        db.prepare('INSERT OR REPLACE INTO todos (id, data) VALUES (?, ?)')
          .run(row.id, JSON.stringify({ ...t, status: 'completed', completedAt: at }));
        todosChanged = true;
      }
      if (todosChanged) bumpCollectionVersion(db, 'todos');
    });
    purge();
    res.json(act);
  });

  router.post('/activities/:id/brand', requireRole(db, BRANCH_COMMITTEE_ROLES), (req, res) => { // 品牌认定**取消**口（2026-09-21 批次 132 · 支书口径二）：**只能取消、不能认定**——认定唯一入口＝支委会议程项「记录结果 · 通过」（services/activity/agenda-follow-up.js 的 brand-designation 分支）；原文「任一登录用户 POST 即翻转 isBrand」＝「点一下即认定」的后门，本批收掉（门收支委层 / 非品牌态 400 / 取消留痕）
    const existing = db.prepare('SELECT data FROM activities WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'not found' });
    const current = JSON.parse(existing.data);
    if ((current.branchId || DEFAULT_BRANCH_ID) !== (req.actor.branchId || DEFAULT_BRANCH_ID)) return res.status(403).json({ error: '无权限：不能修改其他支部活动' });
    if (_disabledActivityHistoryReadOnly(db, current)) return res.status(409).json({ error: '本支部已停用活动组织能力；已结束活动只读保留' });
    if (current.isBrand !== true) return res.status(400).json({ error: '该活动当前不是品牌活动——品牌认定须经支委会审议通过（提案 → 支委会通过后确定）' });
    const act = { ...current, id: req.params.id, isBrand: false, brandRevokedBy: (req.actor && req.actor.id) || null, brandRevokedAt: new Date().toISOString() };
    db.prepare('INSERT OR REPLACE INTO activities (id, data) VALUES (?, ?)').run(req.params.id, JSON.stringify(act));
    res.json(act);
  });

  // 全量引导：一次拉取全部资源（供外部对接/测试；前端 init() 实走逐表读口，不走本口）
  // 2026-09-18 批次 81：本口与逐表读等价（一次给全 30 张表）⇒ **与逐表同门 requireAuth**；
  //   否则「逐表收紧」形同虚设（未登录改调本口即可拿到同一份数据）。
  registerBootstrapRoute(router, db); // 全量引导（S3 切片后见 ./resource-read-routes.js）

  registerSnapshotRoutes(router, db); // 全量快照写穿（S3 切片后见 ./snapshot-routes.js）

  registerBranchConfigRoutes(router, db); // 支部配置写口（S3 切片后见 ./branch-config-routes.js）

  registerIssueRoutes(router, db); // 意见反馈语义端点（S3 切片后见 ./issues-routes.js）

  registerSnapshotVersionRoutes(router, db); // P0-1 集合版本基线查询（前端 init() 取基线；返回全集，未出现过的集合＝0）
  registerExtraSemanticRoutes(router, db); registerTodoGroupRoutes(router, db); // 2026-09-24 批次 169 追加申诉/未读/审计三组语义端点（函数体置文件末，保上文行号）
  return router;
}




// 反馈 / 汇报的受众判定单一源 = domain 层纯函数（服务端不能 import issues.js：那件牵 localStorage/适配器）
// 个人密码散列（波次 G）：users 行读口脱敏单一源；置尾不移动上文行号（同 auth.js 口径）






// 全资源乐观锁（`If-Match` ↔ `updatedAt`）判据已下沉到 `write-validation.js::assertRowVersion`（S3 批次 658）。
