// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/issues-routes.js —— **意见反馈语义端点**（S3 抽取 · 批次 658 · D-942）
//  自 `index.js::createResourcesRouter` **原样切出**（逐行机械搬迁）：GET /issues · GET /issues/reveal ·
//    POST /issues · PATCH /issues/:id · POST /issues/:id/reactions。
//  由 `index.js` 在原注册点调用 `registerIssueRoutes(router, db)` ⇒ 路由集合与注册顺序不变。
//  边界：匿名＝支部工作人员看不到提交人（服务端保留 `_realPersonId`，无揭名入口）；处置/回复＝支委会（`D-550`）；
//    表态只写本人 personId，出口只回计数与 `myReactions`（`D-906`）。
// ════════════════════════════════════════════════════════════════
import { randomUUID } from 'node:crypto';
import { requireAuth, requireRole } from '../auth.js';
import { BRANCH_COMMISSION_ROLES, DEFAULT_BRANCH_ID, hashSubmitterToken } from '../../../docs/src/core/domain/constants.js';
import { listTable } from '../../data/store.js';
import { actorBranchId, branchSelectionError, resourceRowsForActor } from '../../data/branch-scope.js';
import { canReadIssue } from '../../../docs/src/core/domain/issue-visibility.js';
import { workgroupIdFor } from '../../../docs/src/data/seed/activity-workgroup-sync.js';
import { fmtLocal } from '../../services/reporting.js';
import { assertRowVersion } from '../../security/gates/write-validation.js';

export function registerIssueRoutes(router, db) {
  // ════════════════════════════════════════════════════════════════
  //  意见反馈语义端点（2026-10-16 更新：支部内部闭环，党委不是上报渠道）
  //  · GET  /api/v1/issues          必须登录；仅所属支部读取；党委账号返回空列表
  //  · POST /api/v1/issues          支部账号可提交；党委账号拒绝；branchId 只取会话归属
  //  · PATCH /api/v1/issues/:id     处置/回复＝**支委会**（支委层；2026-09-21 批次 126 · `D-550` 由「仅支书」放开）——**处置人也看不到提交人**
  //  · GET  /api/v1/issues/reveal   仅保留拒绝响应兼容路径；所有角色均 403，不读身份、不写留痕
  //  · 匿名 = 支部工作人员看不到提交人；服务端保留受保护字段 `_realPersonId`，当前无任何揭名入口。
  //  · 反馈是支部内部闭环，不是向党委上报或跨支部汇集的入口。
  //  · **适用范围（重要）**：本改裁**只落在意见反馈一处**。「正式表决无记名」**维持 2026-09-12 原裁定不变**
  //    （两段式：参与记录 + tally，**逐人选项不落库**）——支书同日就「无记名表决是否一并改」单独裁定为
  //    「**表决保持真无记名**」⇒ 那句「对所有匿名都成立」在**表决**这一处**由支书本人豁免**。
  //  · 防刷：仍**只按 tokenHash** 判重/限频（与 personId 无关），与「后台记真身」互不影响。
  //  · 支部归属：写入取 actor.branchId；读取在服务端按所属支部过滤。
  // ════════════════════════════════════════════════════════════════
  const ISSUE_DISPOSITION_SET = new Set(BRANCH_COMMISSION_ROLES); // 意见处置＝支委会（支委层；2026-09-21 批次 126 · D-550：原为 new Set(SECRETARY_ROLES) 仅支书）
  // 一键汇报的三类（与前端 `REPORT_CATEGORIES` 同口径；服务端据此派生标题，不采信客户端标题）
  const ISSUE_REPORT_CATEGORIES = { progress: '进度', blocked: '卡点', ask: '请示' };
  // 真身同族键：任何常规读出口都不得带出
  const ISSUE_IDENTITY_KEYS = ['_realPersonId', 'realPersonId', 'submitterId'];
  // **脱敏序列化（默认出口）**：拷贝后剥掉真身键。**一切常规读（支部内列表 / 提交回执 / 处置回执）都走它**。
  // ⚠ 2026-09-17 改裁前，本函数是「读取/回写时清理既有记录的 `_realPersonId`」（历史数据迁移，删了就没了）；
  //   改裁后改为**只剥不外泄、不回写**——库里要留真身，出口要脱敏，两者从此分开。
  const sanitizeIssue = (rec) => {
    if (!rec || typeof rec !== 'object') return rec;
    const out = { ...rec };
    for (const k of ISSUE_IDENTITY_KEYS) delete out[k];
    return out;
  };
  const ISSUE_REACTION_KEYS = new Set(['thumbsUp', 'thumbsDown', 'eyes', 'hooray']);
  // 表态出口（2026-11-22 批次 596 · D-906）：只回「计数 ＋ 我的表态」。
  // 原样回传 `reactions` 会把表态人 personId 暴露给同支部任何读者（匿名反馈可就此刻反查），故一律剥掉。
  const publicIssueView = (rec, viewerPersonId) => {
    const out = sanitizeIssue(rec);
    const raw = (rec && typeof rec.reactions === 'object' && rec.reactions) ? rec.reactions : {};
    const reactionCounts = {};
    const myReactions = [];
    for (const k of ISSUE_REACTION_KEYS) {
      const arr = Array.isArray(raw[k]) ? raw[k] : [];
      reactionCounts[k] = arr.length;
      if (viewerPersonId && arr.includes(viewerPersonId)) myReactions.push(k);
    }
    delete out.reactions;
    out.reactionCounts = reactionCounts;
    out.myReactions = myReactions;
    return out;
  };
  const listIssues = (viewerPersonId) => listTable(db, 'issues').map((rec) => publicIssueView(rec, viewerPersonId));
  // 处置可写字段白名单（不可写 submittedBy/anonymous/tokenHash/id/number/title/body/scope/types 等身份与内容字段）
  const ISSUE_MUTABLE_KEYS = [
    'status', 'closedReason', 'closedAt', 'assignee', 'assigneeRole', 'dispatchHistory',
    'comments', 'commentCount', 'participants', 'hidden', 'mergedInto', 'resultPending', 'milestone',
  ];
  const RATE_WINDOW_MS = 10 * 60 * 1000; // 频率窗口
  const RATE_MAX = 20;                   // 窗口内同 tokenHash 最大提交数
  const DEDUP_WINDOW_MS = 5 * 60 * 1000; // 判重窗口

  // 反馈 / 汇报受众的组织关系解析（与前端 `issues.js::_audienceAccess` 同口径）：
  //  · 工作组组织者 = `workgroup_members.role='organizer'` 的在册成员；存量活动另认 `activity.organizer`；
  //  · 党小组组长 = 观看者为 leader / deputy-leader，且与汇报人同属一个党小组。
  // 只读当前支部的组织事实；`canReadIssue` 仍是唯一判据，这里只注入解析结果。
  const issueAudienceContext = (viewer, branchId) => {
    const personId = viewer?.personId || null;
    const userOf = (id) => {
      if (!id) return null;
      const row = db.prepare('SELECT data FROM users WHERE id = ?').get(String(id));
      return row ? JSON.parse(row.data) : null;
    };
    const myGroup = personId ? (userOf(personId)?.partyGroup || null) : null;
    const organizerWorkgroups = new Set();
    if (personId) {
      for (const member of listTable(db, 'workgroup_members')) {
        if (member.personId === personId && member.role === 'organizer'
          && member.status !== 'removed' && (member.branchId || DEFAULT_BRANCH_ID) === branchId) {
          organizerWorkgroups.add(member.workgroupId);
        }
      }
      for (const activity of listTable(db, 'activities')) {
        if (activity.organizer === personId && (activity.branchId || DEFAULT_BRANCH_ID) === branchId) {
          organizerWorkgroups.add(activity.workgroupId || workgroupIdFor('activity', activity.id));
        }
      }
    }
    return {
      isWorkgroupOrganizer: (workgroupId) => !!workgroupId && organizerWorkgroups.has(workgroupId),
      isPartyGroupLeaderOf: (submitterId) => !!myGroup && !!submitterId
        && ['leader', 'deputy-leader'].includes(viewer?.role)
        && userOf(submitterId)?.partyGroup === myGroup,
    };
  };

  const issueBranchId = (issue) => (issue && issue.branchId) || DEFAULT_BRANCH_ID; // 反馈支部归属单一解析（读取 / 表态共用）

  router.get('/issues', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const branchId = actorBranchId(req.actor);
    // 党委账号无支部归属：保持 API bootstrap 形状可用，但不泄漏反馈列表。
    if (!branchId) return res.json([]);
    // 受众投影（与前端同一判据 `canReadIssue`）：内部汇报给支委层、当事人、该工作组组织者与
    // 汇报人所在党小组组长；隐藏 / 已合并只给支书层与处置人。此前只做支部过滤，同支部任一成员
    // 可直连读到他人汇报与隐藏行。
    const viewer = { personId: req.actor?.id || null, role: req.actor?.role || null };
    const access = issueAudienceContext(viewer, branchId);
    // 支部边界统一走 `resourceRowsForActor`（与通用读口同一 helper），不再在本处另写过滤。
    return res.json(resourceRowsForActor(db, 'issues', listIssues(viewer.personId), req.actor, req.query.branchId).filter((row) => canReadIssue(row, viewer, access)));
  });

  // D-824：任何角色均没有系统揭名入口。保留此兼容路径以便旧客户端得到明确拒绝；
  // 不读真实提交人、不新增揭名留痕，后台受保护字段仍保存在 issues._realPersonId。
  router.get('/issues/reveal', requireAuth(db), (_req, res) => {
    res.status(403).json({ error: '匿名反馈真实提交人当前不开放系统查询' });
  });

  router.post('/issues', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!actor) return res.status(401).json({ error: '未登录' });
    const branchId = actorBranchId(actor);
    if (!branchId) return res.status(403).json({ error: '党委账号不能提交支部内部反馈或汇报' });
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    // 两条写入口共用本路由：kind='report' 是「一键汇报」（带名、可挂活动/专班工作组）；缺省是匿名反馈。
    const kind = body.kind === 'report' ? 'report' : 'feedback';
    const text = typeof body.body === 'string' ? body.body.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const scope = typeof body.scope === 'string' ? body.scope.trim() : '';
    const types = Array.isArray(body.types) ? body.types.filter((t) => typeof t === 'string') : []; const domain = typeof body.domain === 'string' ? body.domain.trim() : ''; // 事项领域（SOP-B-32 甲档／2026-09-21 批次 126）：选填不设硬校验（兼容既有调用），表单侧必填
    const reportCategory = ISSUE_REPORT_CATEGORIES[body.reportCategory] ? body.reportCategory : 'progress';
    if (!text) return res.status(400).json({ error: '正文不能为空' });
    if (kind === 'feedback') {
      if (!title) return res.status(400).json({ error: '标题不能为空' });
      if (!scope) return res.status(400).json({ error: '范围不能为空' });
      if (types.length === 0) return res.status(400).json({ error: '至少选择一个类型' });
    }
    const anonymous = kind === 'report' ? false : body.anonymous !== false; // 汇报必须带名；反馈缺省匿名
    // 客户端随机 token（不可由 personId 推导）；缺省则服务端随机化（不与他人共享哈希）
    const rawToken = (typeof body.submitterToken === 'string' && body.submitterToken) ? body.submitterToken : randomUUID();
    const tokenHash = hashSubmitterToken(rawToken);
    const now = new Date();
    const nowMs = now.getTime();

    // 防刷：仅按 tokenHash 判重/限频（不含 personId，不可反查人）；汇报不做「同文去重」（同一句话可再次汇报）
    const all = listTable(db, 'issues');
    const recent = all.filter((r) => r.tokenHash === tokenHash && (nowMs - Date.parse(r.createdAt || r.submittedAt || 0)) < RATE_WINDOW_MS);
    if (recent.length >= RATE_MAX) return res.status(429).json({ error: '提交过于频繁，请稍后再试' });
    if (kind === 'feedback') {
      const isDup = recent.some((r) => r.title === title && r.body === text && (nowMs - Date.parse(r.createdAt || r.submittedAt || 0)) < DEDUP_WINDOW_MS);
      if (isDup) return res.status(409).json({ error: '重复提交（内容与近期提交相同）' });
    }

    // 汇报的可选父键：只认服务端库里的工作组，且必须属于本支部；名称按源对象现取，不采信客户端自述。
    let parent = { workgroupId: null, sourceType: null, sourceId: null, sourceName: '' };
    if (kind === 'report' && typeof body.workgroupId === 'string' && body.workgroupId.trim()) {
      const workgroupId = body.workgroupId.trim();
      const wgRow = db.prepare('SELECT data FROM workgroups WHERE id = ?').get(workgroupId);
      if (!wgRow) return res.status(400).json({ error: '关联事项不存在' });
      const wg = JSON.parse(wgRow.data);
      if ((wg.branchId || DEFAULT_BRANCH_ID) !== branchId) return res.status(403).json({ error: '关联事项不属于本支部' });
      parent = { workgroupId: wg.id || workgroupId, sourceType: wg.kind || null, sourceId: wg.sourceId || null, sourceName: '' };
      const srcTable = parent.sourceType === 'activity' ? 'activities' : (parent.sourceType === 'taskforce' ? 'taskforces' : null);
      if (srcTable && parent.sourceId) {
        const srcRow = db.prepare(`SELECT data FROM ${srcTable} WHERE id = ?`).get(parent.sourceId);
        if (srcRow) {
          const src = JSON.parse(srcRow.data);
          parent.sourceName = src.title || src.name || '';
        }
      }
    }

    const number = all.reduce((m, r) => Math.max(m, r.number || 0), 0) + 1;
    const id = 'issue-' + randomUUID().slice(0, 8);
    // 支部归属由服务端会话确定；不采信客户端自述，也不把党委账号回落到默认支部。
    // 落库白名单：匿名 → submittedBy='匿名' 且 participants 为空，**但落真实提交人 `_realPersonId`**
    //（2026-09-17 支书改裁「后台记录真实情况」）；实名 / 汇报 → 记 actor.id（真身即 submittedBy）。
    const record = {
      id,
      number,
      branchId,
      title: kind === 'report' ? `【${ISSUE_REPORT_CATEGORIES[reportCategory]}汇报】` : title,
      body: text,
      scope: kind === 'report' ? 'report' : scope,
      types: kind === 'report' ? [reportCategory] : types,
      domain,
      ...(kind === 'report' ? { kind: 'report', reportCategory } : {}),
      status: 'open',
      closedReason: null,
      closedAt: null,
      submittedBy: anonymous ? '匿名' : actor.id,
      anonymous,
      ...(anonymous ? { _realPersonId: actor.id } : {}),
      submittedAt: fmtLocal(now),
      createdAt: now.toISOString(),
      assignee: null,
      assigneeRole: null,
      ...(kind === 'report' ? parent : {}),
      dispatchHistory: [],
      milestone: null,
      hidden: false,
      mergedInto: null,
      resultPending: false,
      reactions: { thumbsUp: [], thumbsDown: [], eyes: [], hooray: [] },
      mentions: [],
      references: [],
      comments: [],
      participants: anonymous ? [] : [actor.id],
      commentCount: 0,
      // 仅判重/限频用（与 personId 无关、不可反推人）。⚠ 2026-09-17 后**不再等于「本条不含身份」**——
      // 真身在 `_realPersonId`（匿名时才落）；防刷仍只认 tokenHash，两条线互不影响。
      tokenHash,
    };
    db.prepare('INSERT OR REPLACE INTO issues (id, data) VALUES (?, ?)').run(id, JSON.stringify(record));
    res.status(201).json(publicIssueView(record, actor.id));
  });

  // 处置/回复（支委会＝支委层；2026-09-21 批次 126 · D-550 由「仅支书」放开）：白名单字段局部合并；处置结果随公开 issue 一并可见
  // ⚠ 2026-09-17 批次 51 修一处**会抹掉匿名真身**的缺陷：本路由原先读记录时先过 `sanitizeIssue`
  //   （它剥掉 `_realPersonId`）再把整个对象 `INSERT OR REPLACE` 写回 ⇒ **支书每处置一次（指派 / 关闭 /
  //   评论 / 合并），库里那条匿名反馈的真实提交人就永久没了**，而该路由的注释还自称「只剥不外泄、不回写」。
  //   修法：**读原始记录 → 只合并白名单字段 → 原样写回**；脱敏**只发生在出口**（`res.json`）。
  //   ——这与本批 R-80 是同一族：「**有一个出口脱敏，就要有一个写口保证不顺手把库里的东西擦掉**」。
  router.patch('/issues/:id', requireRole(db, ISSUE_DISPOSITION_SET), (req, res) => {
    const row = db.prepare('SELECT data FROM issues WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'not found' });
    const issue = JSON.parse(row.data); // 原始记录（含真身键，不得在此脱敏）
    const ownBranchId = actorBranchId(req.actor);
    if (!ownBranchId || issueBranchId(issue) !== ownBranchId) {
      return res.status(403).json({ error: '无权限：不能处置其他支部的反馈' });
    }
    const issueVersionDeny = assertRowVersion(issue, req); if (issueVersionDeny) return res.status(issueVersionDeny.status).json(issueVersionDeny.body); // 批次 564 Task 16：处置行走同一把锁（支部门之后判，越权仍得 403）
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    for (const k of ISSUE_MUTABLE_KEYS) {
      if (Object.prototype.hasOwnProperty.call(body, k)) issue[k] = body[k];
    }
    issue.updatedAt = new Date().toISOString(); db.prepare('INSERT OR REPLACE INTO issues (id, data) VALUES (?, ?)').run(issue.id, JSON.stringify(issue)); // 批次 564 Task 16：处置写推进版本戳（否则 If-Match 永远拦不住第二次并发处置）
    res.json(publicIssueView(issue, req.actor?.id || null));
  });
  // 表态（点赞 / 附议）＝按人存、只本人可撤（2026-11-22 批次 596 · D-906）。
  // 出口只回「计数 ＋ 我的表态」——**永不回传 personId 数组**（匿名反馈不得借表态反查表态人）。
  router.post('/issues/:id/reactions', requireAuth(db), (req, res) => {
    const row = db.prepare('SELECT data FROM issues WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'not found' });
    const issue = JSON.parse(row.data); // 原始记录（含真身键，不得在此脱敏）
    const ownBranchId = actorBranchId(req.actor);
    if (!ownBranchId || issueBranchId(issue) !== ownBranchId) {
      return res.status(403).json({ error: '无权限：不能对他支部反馈表态' });
    }
    const viewer = { personId: req.actor?.id || null, role: req.actor?.role || null };
    if (!canReadIssue(issue, viewer, issueAudienceContext(viewer, ownBranchId))) {
      return res.status(403).json({ error: '无权限：看不到该反馈' });
    }
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const key = typeof body.key === 'string' ? body.key : '';
    if (!ISSUE_REACTION_KEYS.has(key)) return res.status(422).json({ error: '表态类型非法' });
    const me = viewer.personId;
    if (!issue.reactions || typeof issue.reactions !== 'object') issue.reactions = {};
    const list = Array.isArray(issue.reactions[key]) ? issue.reactions[key] : [];
    const idx = list.indexOf(me);
    if (idx >= 0) list.splice(idx, 1); else list.push(me);
    issue.reactions[key] = list;
    issue.updatedAt = new Date().toISOString();
    db.prepare('INSERT OR REPLACE INTO issues (id, data) VALUES (?, ?)').run(issue.id, JSON.stringify(issue));
    const reactionCounts = {};
    const myReactions = [];
    for (const k of ISSUE_REACTION_KEYS) {
      const arr = Array.isArray(issue.reactions[k]) ? issue.reactions[k] : [];
      reactionCounts[k] = arr.length;
      if (arr.includes(me)) myReactions.push(k);
    }
    res.json({ id: issue.id, reactionCounts, myReactions, updatedAt: issue.updatedAt });
  });
}
