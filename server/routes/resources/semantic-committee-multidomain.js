// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/semantic-committee-multidomain.js —— 党委多域写入与查看（S3 抽取 · 批次 656 · D-942）
//  自 `semantic-routes.js` **原样切出**（逐行机械搬迁）：院级资料（`branch_docs`）、支部档案补录
//    （`archive_records` 只新增）、名册调整提案（`member_change_requests`，党委不直接改 `users.developStage`）、
//    党委公开通知写口（`committee-notices.js::registerCommitteeNoticeRoutes`）、党委进入支部只读查看留痕
//    （`branch_visits`）、跨组「应到 / 实到」只读汇总（`H32` 计数只在服务端算）。
//  由 `semantic-routes.js::registerExtraSemanticRoutes` 在原注册点调用 `registerCommitteeMultidomainRoutes(router, db)`
//    ⇒ 路由集合与注册顺序不变。
//  边界：写入全部只允许 `party-staff`；发布 / 撤下留痕只经 `publication-audit.js::writePublicationAudit`。
// ════════════════════════════════════════════════════════════════
import { randomUUID } from 'node:crypto';
import { requireRole } from '../auth.js';
import { listTable, getRow, writeRow } from '../../data/store.js';
import { ORG_COMMISSIONER_ROLE_SET, PARTY_STAFF_ROLE, SECRETARY_AND_DEPUTY_ROLE_SET } from '../../security/gates/gates.js';
import { today as todayLocal } from '../../services/reporting.js';
import { actorBranchId, resourceBranchId } from '../../data/branch-scope.js';
import { aliasMemberChangeRow } from '../../data/domain-contract.mjs';
import { COMMITTEE_OWNER_ID, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { writePublicationAudit } from '../../services/committee/publication-audit.js';
import { bumpCollectionVersion } from '../../db.js';
import { registerCommitteeNoticeRoutes } from './committee-notices.js';
import { DEVELOP_STAGE_OPTIONS } from '../../../docs/src/services/branch/org-base-data-preview.js';
import { checkDate } from '../../security/gates/write-validation.js';
import { rosterEligibleIds } from '../../../docs/src/core/domain/roster-eligibility.js';

export function registerCommitteeMultidomainRoutes(router, db) {
  // ════════════════════════════════════════════════════════════════
  //  党委多域写入：院级资料 / 支部档案 / 名册提案（2026-11-08 批次 536 · Task 10）
  // ════════════════════════════════════════════════════════════════
  // 由来（spec Requirement「党委多域写入」）：党委此前只能写活动，院级资料 / 支部档案 / 名册调整三条
  //   写链没有服务端落点 ⇒ 只能靠通用 CRUD（按支部归属解析，写不进 `pc-gsm`）或前端假保存。
  // 口径：
  //   ① 三段全部只允许 `party-staff`；
  //   ② 院级资料落 `branch_docs`（`ownerScope='committee'` / `branchId=pc-gsm`），发布面变化写留痕；
  //   ③ 支部档案只**新增** `archive_records`，不改该支部活动本身；
  //   ④ 名册调整只**提案**（写 `member_change_requests` 起点 `pending-org-approval`），党委不直接改
  //      `users.developStage`；支部确认链（组织委员 approve → 支书 confirm）原样复用。
  // ⚠ 矩阵 evidence 一律 `文件::符号`（D-922）⇒ 本模块内可自由增删，行号不作靶点。

  // ── 一、院级资料（`branch_docs` 中 `ownerScope='committee'` 的行）──
  const COMMITTEE_DOCUMENT_FIELDS = [
    'title', 'summary', 'bodyText', 'fileName', 'fileSize', 'format', 'fileData', 'filePath',
    'publishScope', 'publishExpiresAt',
  ];
  // 院级资料的发布面字段（留痕 oldValue / newValue 用；缺省范围＝login）
  const committeeDocumentPublication = (row) => ({
    publishScope: (row && row.publishScope) || 'login',
    publishExpiresAt: row && row.publishExpiresAt !== undefined ? row.publishExpiresAt : null,
    summary: row && row.summary !== undefined ? row.summary : null,
  });
  /** 院级资料发布面校验：只收 login / public；public 须未来有效期 + 非空摘要（≤500 字） */
  const committeeDocumentScopeError = (row) => {
    const scope = (row && row.publishScope) || 'login';
    if (scope !== 'login' && scope !== 'public') {
      return 'publishScope 须为 login / public（院级资料不得按支部发布）';
    }
    if (scope !== 'public') return null;
    const ts = row.publishExpiresAt ? Date.parse(row.publishExpiresAt) : NaN;
    if (!Number.isFinite(ts) || ts <= Date.now()) {
      return 'public 可见须设置未来的 publishExpiresAt（ISO 时间）';
    }
    const summary = typeof row.summary === 'string' ? row.summary.trim() : '';
    if (!summary) return 'public 可见须填写非空 summary';
    if (summary.length > 500) return 'summary 不得超过 500 字';
    return null;
  };
  const committeeDocumentScopeChange = (prev, next) => {
    const before = committeeDocumentPublication(prev);
    const after = committeeDocumentPublication(next);
    if (JSON.stringify(before) === JSON.stringify(after)) return null;
    let action = 'update-scope';
    if (before.publishScope !== 'public' && after.publishScope === 'public') action = 'publish';
    else if (before.publishScope === 'public' && after.publishScope !== 'public') action = 'unpublish';
    return { action, oldValue: before, newValue: after };
  };
  /** 读取一条院级资料行；不存在 → null，非党委归属 → `false`（区分 404 与 403） */
  const readCommitteeDocument = (id) => {
    const row = getRow(db, 'branch_docs', id);
    if (!row) return null;
    return row.ownerScope === 'committee' ? row : false;
  };

  // ── 院级资料列表（可按发布范围过滤；按上传时间倒序）──
  router.get('/committee/documents', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    let rows = listTable(db, 'branch_docs').filter((row) => row && row.ownerScope === 'committee');
    if (req.query.publishScope) {
      rows = rows.filter((row) => ((row.publishScope || 'login') === req.query.publishScope));
    }
    rows.sort((a, b) => String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')));
    res.json(rows);
  });

  // ── 新建院级资料（归属 / 用途 / 状态 / 版本 / 上传人 / 时间由服务端强制）──
  router.post('/committee/documents', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) return res.status(422).json({ error: '缺少必要字段：title' });
    const id = body.id ? String(body.id) : `bd-${randomUUID().slice(0, 8)}`;
    if (getRow(db, 'branch_docs', id)) return res.status(409).json({ error: '该资料 id 已存在' });

    const row = { id };
    for (const key of COMMITTEE_DOCUMENT_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, key)) row[key] = body[key];
    }
    row.title = title;
    row.publishScope = row.publishScope || 'login';
    const scopeError = committeeDocumentScopeError(row);
    if (scopeError) return res.status(422).json({ error: scopeError });

    row.ownerScope = 'committee';
    row.branchId = COMMITTEE_OWNER_ID;
    row.purpose = 'doc';
    row.status = 'current';
    row.version = 1;
    row.cat = 'committee-doc';
    row.uploadedBy = req.actor.id;
    row.uploadedAt = new Date().toISOString();

    writeRow(db, 'branch_docs', row);
    writePublicationAudit(db, {
      resourceType: 'document',
      resourceId: row.id,
      action: 'publish',
      actor: req.actor,
      oldValue: null,
      newValue: committeeDocumentPublication(row),
    });
    res.status(201).json(row);
  });

  // ── 编辑院级资料（白名单字段；公开面变化写留痕）──
  router.patch('/committee/documents/:id', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const prev = readCommitteeDocument(req.params.id);
    if (prev === null) return res.status(404).json({ error: '资料不存在' });
    if (prev === false) return res.status(403).json({ error: '无权限：只能编辑院级资料' });
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const unknown = Object.keys(body).find((key) => !COMMITTEE_DOCUMENT_FIELDS.includes(key));
    if (unknown) return res.status(400).json({ error: `字段 ${unknown} 不在本端点白名单` });

    const next = { ...prev };
    for (const key of Object.keys(body)) next[key] = body[key];
    if (Object.prototype.hasOwnProperty.call(body, 'title')) {
      next.title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!next.title) return res.status(422).json({ error: 'title 不得为空' });
    }
    const scopeError = committeeDocumentScopeError(next);
    if (scopeError) return res.status(422).json({ error: scopeError });

    writeRow(db, 'branch_docs', next);
    const change = committeeDocumentScopeChange(prev, next);
    if (change) {
      writePublicationAudit(db, {
        resourceType: 'document',
        resourceId: next.id,
        action: change.action,
        actor: req.actor,
        oldValue: change.oldValue,
        newValue: change.newValue,
      });
    }
    res.json(next);
  });

  // ── 撤下院级资料（只把发布范围置回 login；幂等；不删表行）──
  router.post('/committee/documents/:id/withdraw', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const row = readCommitteeDocument(req.params.id);
    if (row === null) return res.status(404).json({ error: '资料不存在' });
    if (row === false) return res.status(403).json({ error: '无权限：只能撤下院级资料' });
    if ((row.publishScope || 'login') === 'login') return res.json(row);
    const next = { ...row, publishScope: 'login' };
    writeRow(db, 'branch_docs', next);
    writePublicationAudit(db, {
      resourceType: 'document',
      resourceId: next.id,
      action: 'unpublish',
      actor: req.actor,
      oldValue: committeeDocumentPublication(row),
      newValue: committeeDocumentPublication(next),
    });
    res.json(next);
  });

  // ── 二、支部档案（只新增 `archive_records`；党委不改写该支部活动本身）──
  const COMMITTEE_ARCHIVE_FIELDS = [
    'title', 'category', 'period', 'archiveDate', 'materialOnly', 'activityId', 'activityName',
    'fileName', 'filePath', 'fileSize', 'note',
  ];

  router.post('/committee/archive-records', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const branchId = body.branchId ? String(body.branchId).trim() : '';
    if (!branchId) return res.status(422).json({ error: '缺少必要字段：branchId' });
    if (!db.prepare('SELECT id FROM branches WHERE id = ?').get(branchId)) {
      return res.status(422).json({ error: `支部不存在：${branchId}` });
    }
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!category) return res.status(422).json({ error: '缺少必要字段：category' });
    if (!title) return res.status(422).json({ error: '缺少必要字段：title' });

    // 批次 541：`activityId` 必须是**本支部**的活动——党委档案只为该支部留痕，不得引用他支部 / 党委原件。
    const activityId = body.activityId === undefined || body.activityId === null ? '' : String(body.activityId).trim();
    if (activityId) {
      const activity = getRow(db, 'activities', activityId);
      if (!activity) return res.status(422).json({ error: `活动不存在：${activityId}` });
      const activityBranch = String(activity.branchId || DEFAULT_BRANCH_ID);
      if (activityBranch !== branchId) {
        return res.status(422).json({ error: `活动 ${activityId} 不属于支部 ${branchId}（实际：${activityBranch}）` });
      }
    }

    const period = typeof body.period === 'string' ? body.period.trim() : '';
    const explicitArchiveDate = (typeof body.archiveDate === 'string' && body.archiveDate.trim()) ? body.archiveDate.trim() : '';
    if (explicitArchiveDate) { const archiveDateInvalid = checkDate('archiveDate', explicitArchiveDate); if (archiveDateInvalid) return res.status(422).json({ error: archiveDateInvalid }); }
    const archiveDate = explicitArchiveDate || (/^\d{4}-\d{2}-\d{2}$/.test(period) ? period : todayLocal());
    const now = new Date().toISOString();
    const row = {
      id: body.id ? String(body.id) : `ar-${randomUUID().slice(0, 8)}`,
      branchId,
      category,
      title,
      archiveDate,
      materialOnly: body.materialOnly === true,
      status: 'archived',
      uploadedBy: req.actor.id,
      createdBy: req.actor.id,
      createdAt: now,
    };
    for (const key of COMMITTEE_ARCHIVE_FIELDS) {
      if (key === 'title' || key === 'category' || key === 'period' || key === 'archiveDate') continue;
      if (Object.prototype.hasOwnProperty.call(body, key)) row[key] = body[key];
    }
    if (period) row.period = period;

    writeRow(db, 'archive_records', row);
    // R10-D02：集合版本键与客户端 baseline 同名（`archiveRecords`，见 index.js 归档动作），否则整表快照会删掉本行。
    bumpCollectionVersion(db, 'archiveRecords');
    res.status(201).json(row);
  });

  // ── 支部档案读取（可按支部过滤；供党委工作台验证写入结果）──
  router.get('/committee/archive-records', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    let rows = listTable(db, 'archive_records');
    if (req.query.branchId) rows = rows.filter((row) => row && String(row.branchId) === String(req.query.branchId));
    rows.sort((a, b) => String(b.createdAt || b.archiveDate || '')
      .localeCompare(String(a.createdAt || a.archiveDate || '')));
    res.json(rows);
  });

  // ── 三、名册提案（只写 `member_change_requests` 起点；不直接改 `users.developStage`）──
  // 非终态 ＝ 尚未 completed / rejected / cancelled；同 (branchId, personId) 只允许一条在途「党委提案」。
  const MEMBER_CHANGE_TERMINAL_STATUSES = new Set(['completed', 'rejected', 'cancelled']);
  // 与 db.js v15 部分唯一索引同口径（改这里必须同批改 v15 的 WHERE）
  const MEMBER_CHANGE_TERMINAL_SQL = [...MEMBER_CHANGE_TERMINAL_STATUSES].map((s) => `'${s}'`).join(',');

  router.post('/committee/roster-proposals', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const branchId = body.branchId ? String(body.branchId).trim() : '';
    const personId = body.personId ? String(body.personId).trim() : '';
    const fromStage = body.fromStage ? String(body.fromStage).trim() : '';
    const toStage = body.toStage ? String(body.toStage).trim() : '';
    if (!branchId || !personId || !fromStage || !toStage) {
      return res.status(422).json({ error: '缺少必要字段：branchId/personId/fromStage/toStage' });
    }
    if (!db.prepare('SELECT id FROM branches WHERE id = ?').get(branchId)) {
      return res.status(422).json({ error: `支部不存在：${branchId}` });
    }
    const userRow = db.prepare('SELECT data FROM users WHERE id = ?').get(personId);
    if (!userRow) return res.status(422).json({ error: `成员不存在：${personId}` });
    const user = JSON.parse(userRow.data);
    if ((user.branchId || DEFAULT_BRANCH_ID) !== branchId) {
      return res.status(422).json({ error: `成员 ${personId} 不属于支部 ${branchId}` });
    }
    if ((user.developStage || '') !== fromStage) {
      return res.status(422).json({ error: `fromStage 与成员当前阶段不一致（当前：${user.developStage || '空'}）` });
    }
    // 批次 541：目标阶段必须落在服务端白名单（与 member.js 同一 `DEVELOP_STAGE_OPTIONS` 单一源）。
    if (!DEVELOP_STAGE_OPTIONS.includes(toStage)) {
      return res.status(422).json({ error: `toStage 非法：${toStage}（须为 ${DEVELOP_STAGE_OPTIONS.join(' / ')}）` });
    }
    const now = new Date().toISOString();
    const row = {
      id: `mcr-${randomUUID().slice(0, 8)}`,
      branchId,
      personId,
      fromStage,
      toStage,
      meetingResult: 'committee-proposal',
      status: 'pending-org-approval',
      source: 'committee-proposal',
      note: typeof body.note === 'string' ? body.note.trim() : '',
      proposedBy: req.actor.id,
      createdBy: req.actor.id,
      createdAt: now,
    };
    // 批次 541：查重与写入同一事务；并发由 v15 部分唯一索引（在途党委提案）兜底。
    // ⚠ 这里不得用 writeRow（INSERT OR REPLACE）——唯一索引冲突时它会静默替换既有在途提案。
    const inflightSql = `SELECT id FROM member_change_requests
      WHERE json_extract(data,'$.branchId') = ?
        AND json_extract(data,'$.personId') = ?
        AND json_extract(data,'$.source') = 'committee-proposal'
        AND IFNULL(json_extract(data,'$.status'),'') NOT IN (${MEMBER_CHANGE_TERMINAL_SQL})
      LIMIT 1`;
    let conflictId = '';
    try {
      db.transaction(() => {
        const existing = db.prepare(inflightSql).get(branchId, personId);
        if (existing) { conflictId = String(existing.id); return; }
        db.prepare('INSERT INTO member_change_requests (id, data) VALUES (?, ?)')
          .run(row.id, JSON.stringify(row));
      })();
    } catch (error) {
      if (/UNIQUE constraint failed/i.test(String(error && error.message))) {
        const existing = db.prepare(inflightSql).get(branchId, personId);
        conflictId = existing ? String(existing.id) : '';
        return res.status(409).json({ error: '该成员已有在途的变更提案', ...(conflictId ? { id: conflictId } : {}) });
      }
      throw error;
    }
    if (conflictId) {
      return res.status(409).json({ error: '该成员已有在途的变更提案', id: conflictId });
    }
    res.status(201).json(row);
  });

  // ── 名册提案读取（可按支部 / 状态过滤；按创建时间倒序）──
  router.get('/committee/roster-proposals', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    let rows = listTable(db, 'member_change_requests');
    if (req.query.branchId) rows = rows.filter((row) => row && String(row.branchId) === String(req.query.branchId));
    if (req.query.status) rows = rows.filter((row) => row && row.status === req.query.status);
    rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    res.json(rows.map(aliasMemberChangeRow));
  });

  // 批次 537 波次 1（G2）：党委公开通知写口 /committee/notices*（纯追加，不移动上文行号）
  registerCommitteeNoticeRoutes(router, db);

  // ── 四、党委进入支部（只读查看 · 留痕 · 一键退出）（T14 · 2026-11-15）──
  // 只读强制在服务端：`server/branch-view.js::createBranchViewGuard` 在 app 级挂载；
  //   进入期间除本段「退出」PATCH 外，全部写方法 403 `{ error, readOnly: true }`。
  // 留痕表 `branch_visits`（`server/db.js::MIGRATIONS` v17）；同 token 只允许一条未退出记录。
  const branchVisitToken = (req) => String((req.session && req.session.token) || '');
  const projectVisitContext = (id, branchId, branchName, enteredBy, visitId) => ({ id, branchId, branchName, enteredBy, visitId });

  router.post('/committee/branch-visits', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const branchId = body.branchId ? String(body.branchId).trim() : '';
    if (!branchId) return res.status(422).json({ error: '缺少必要字段：branchId' });
    const branchRow = db.prepare('SELECT data FROM branches WHERE id = ?').get(branchId);
    if (!branchRow) return res.status(422).json({ error: `支部不存在：${branchId}` });
    const token = branchVisitToken(req);
    // 一个 token 只允许一条未退出记录（v17 部分唯一索引兜并发 / 多标签窗口）
    const active = db.prepare('SELECT id, branch_id FROM branch_visits WHERE token = ? AND exited_at IS NULL LIMIT 1').get(token);
    if (active) {
      return res.status(409).json({
        error: '当前会话已在只读查看中，请先退出再进入其他支部',
        activeVisitId: String(active.id), branchId: String(active.branch_id),
      });
    }
    const branch = JSON.parse(branchRow.data);
    const branchName = branch.config?.headerTitle || branch.name || branchId;
    const enteredAt = new Date().toISOString();
    const id = `bv-${randomUUID().slice(0, 8)}`;
    const context = projectVisitContext(id, branchId, branchName, String(req.actor.id), id);
    const row = { ...context, enteredAt, exitedAt: null, token };
    try {
      db.prepare('INSERT INTO branch_visits (id, branch_id, entered_by, entered_at, exited_at, token, data) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, branchId, row.enteredBy, enteredAt, null, token, JSON.stringify(row));
    } catch (error) {
      if (/UNIQUE constraint failed/i.test(String(error && error.message))) {
        return res.status(409).json({ error: '当前会话已在只读查看中，请先退出再进入其他支部' });
      }
      throw error;
    }
    res.status(201).json(context);
  });

  // 退出：只允许本 token 创建的那条记录；已退出幂等拒绝（不重复改写留痕）
  router.patch('/committee/branch-visits/:id', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const row = db.prepare('SELECT * FROM branch_visits WHERE id = ?').get(String(req.params.id));
    if (!row) return res.status(404).json({ error: '查看记录不存在' });
    if (String(row.token) !== branchVisitToken(req)) return res.status(403).json({ error: '无权限：只能退出本会话创建的查看记录' });
    if (row.exited_at) return res.status(409).json({ error: '该查看记录已退出', exitedAt: String(row.exited_at) });
    const exitedAt = new Date().toISOString();
    let data = {};
    try { data = JSON.parse(row.data); } catch { data = {}; }
    db.prepare('UPDATE branch_visits SET exited_at = ?, data = ? WHERE id = ?')
      .run(exitedAt, JSON.stringify({ ...data, exitedAt }), String(row.id));
    res.json({ visitId: String(row.id), branchId: String(row.branch_id), exitedAt });
  });

  // ── 跨组「应到 / 实到」只读汇总（批次 562 · Task 10；`H32` 计数只在服务端算）──────────
  // 为什么：支书台「其他党小组」只读卡原先逐组用 roster ＋ 考勤现算，与服务端应到口径可能漂移。
  // 口径单一源：`core/domain/roster-eligibility.js::rosterEligibleIds`（与支委会应到同一公式）。
  // 与前端同口径的两处细节：① 只统计 `type=党小组会` 且 `date ≤ 今天`；② 未录考勤的场次不计入分子分母。
  const GROUP_SUMMARY_ROLE_SET = new Set([...SECRETARY_AND_DEPUTY_ROLE_SET, ...ORG_COMMISSIONER_ROLE_SET, 'disc-commissioner']);
  router.get('/group-attendance-summary', requireRole(db, GROUP_SUMMARY_ROLE_SET), (req, res) => {
    const branchId = actorBranchId(req.actor);
    if (!branchId) return res.status(403).json({ error: '无权限：账号尚未归属支部' });
    const branchOf = (name, row) => resourceBranchId(db, name, row);
    const readRows = (name, table) => db.prepare(`SELECT data FROM ${table}`).all().map((r) => JSON.parse(r.data))
      .filter((row) => branchOf(name, row) === branchId);
    const users = readRows('users', 'users');
    const groups = readRows('partyGroups', 'party_groups')
      .filter((g) => g.status === 'active')
      .sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0));
    const today = todayLocal();
    // 归属判据与前端 `services/member/group-view.js::isGroupActivity` 同源：organizer 属本组，
    //   排除已取消 / 已归档；再看 `type=党小组会` 且 `date ≤ 今天`（与卡片「活动数 / 复盘」同一集合）。
    const groupOfPerson = new Map(users.map((u) => [u.id, u.partyGroup]));
    const meetings = readRows('activities', 'activities').filter((a) => a.type === '党小组会'
      && String(a.date || '') <= today
      && a.status !== 'cancelled' && !a.archived);
    const recordsByActivity = new Map();
    for (const record of readRows('attendances', 'attendances')) {
      if (!recordsByActivity.has(record.activityId)) recordsByActivity.set(record.activityId, []);
      recordsByActivity.get(record.activityId).push(record);
    }
    const items = groups.map((group) => {
      const groupMeetings = meetings.filter((a) => groupOfPerson.get(a.organizer) === group.name);
      const eligibleIds = rosterEligibleIds(users.filter((u) => u.partyGroup === group.name));
      const eligibleSet = new Set(eligibleIds);
      let expected = 0;
      let present = 0;
      for (const meeting of groupMeetings) {
        const records = recordsByActivity.get(meeting.id) || [];
        if (!records.length) continue;
        expected += eligibleIds.length;
        // 实到只认「应到名单内且在册一人一次」：同一人多行取一次；名单外记录不计入（否则会出现实到 > 应到）
        const attended = new Set(records
          .filter((r) => (r.status === 'present' || r.status === 'made_up') && eligibleSet.has(String(r.personId)))
          .map((r) => String(r.personId)));
        present += attended.size;
      }
      return { groupId: group.id, groupName: group.name, meetings: groupMeetings.length, expected, present };
    });
    res.json({ branchId, asOf: today, items });
  });
}
