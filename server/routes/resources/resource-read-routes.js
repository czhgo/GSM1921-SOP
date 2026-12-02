// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/resource-read-routes.js —— **通用资源读口**（S3 抽取 · 批次 663 · D-942）
//  自 `index.js` **原样切出**（逐行机械搬迁）：可下推列 / 游标分页 / 行级读投影装配 / 公共归档只读判定，
//    `GET /<资源名>` 列表读口（分页 / 水合 / 公开归档标记）与 `GET /bootstrap` 全量引导。
//  由 `index.js` 在**原注册点**调用 `registerResourceReadRoutes(router, db)` / `registerBootstrapRoute(router, db)`
//    ⇒ 路由集合与注册顺序不变。
//  边界：读门与支部过滤一字不动（`requireAuth` / `_isPublicArchiveRead` / `resourceRowsForActor`）；
//    F-06 通知投影仍复用前端 `canReadNotice`（单一源）。
// ════════════════════════════════════════════════════════════════
import { requireAuth } from '../auth.js';
import { RESOURCE_TABLES, listTable } from '../../data/store.js';
import { LIST_PAGE_ROW_LIMIT, hydrateReadMode } from '../../security/gates/write-validation.js';
import { actorBranchId, branchSelectionError, createTableReader, resourceBranchId, resourceRowsForActor } from '../../data/branch-scope.js';
import { projectMemberListRow } from '../../../docs/src/core/domain/profile-access.js';
import { canReadThoughtReport } from '../../../docs/src/services/governance/thought-report.js';
import { BRANCH_COMMITTEE_ROLES, PARTY_STAFF_ROLE } from '../../security/gates/gates.js';
import { _hasFullRead, _canReadAttendanceRow, _canReadInspectionRow, _buildInspectionReadContext, _canReadTodoRow } from '../../services/governance/resource-read-projection.js';
import { canReadNotice, kindOf } from '../../../docs/src/services/governance/notice.js';
import { stripPasswordHash } from '../../security/password.mjs';
import { viewContextForRequest } from '../../branch-view.js';

/** v11（批次 504）：可下推列白名单——只有这些集合允许用生成列/普通列在 SQL 侧过滤 */
const PUSHDOWN_COLUMNS = {
  attendances: ['branch_id', 'status', 'person_id', 'activity_id'],
  inspections: ['branch_id', 'activity_id'],
  notices: ['branch_id'],
  activities: ['branch_id', 'status'],
  todos: ['branch_id'],
};

function _listRowsWithPushdown(db, name, table, query = {}, opts = {}) {
  // 2026-10-24 批次 508：公开归档读口只返回「已归档材料」（status=archived 或历史缺字段）。
  // 理由：/archiveRecords 对未登录放行后，若把待归档/处理中材料（工作未完成态）一并公开，等于扩大暴露面；
  //   过滤在 SQL 内完成，避免全量拉回内存再筛。
  if (name === 'archiveRecords' && opts.publicArchive) {
    return db.prepare(`SELECT data FROM ${table} WHERE IFNULL(json_extract(data,'$.status'),'archived') = 'archived'`)
      .all().map((row) => JSON.parse(row.data));
  }
  const allowed = PUSHDOWN_COLUMNS[name];
  if (!allowed) return listTable(db, table);
  const clauses = [];
  const params = [];
  if (query.branchId && allowed.includes('branch_id') && !(opts.actor && (name === 'activities' || name === 'notices'))) {
    // v11：NULL 行不丢弃，交回 JS 侧 resourceBranchId 判定；波次 E：活动 / 通知属「本支部 + 党委可见」并集，
    //   SQL 按 branch_id 下推会先砍掉 pc-gsm 行 ⇒ 登录态一律不下推这两类（支部边界仍由 JS 判定，不放宽）。
    clauses.push('(branch_id = ? OR branch_id IS NULL)'); params.push(String(query.branchId));
  }
  // 2026-10-24 批次 508：活动归档读口过滤下推（`archived` → 记录自身 archived；`status` 支持逗号分隔）。
  // 理由：归档库逐年增长，若全量拉进 Node 再筛会拖垮 list 读口；两列均可在 SQL 侧判定，且
  //   `IFNULL(json_extract(data,'$.archived'),0)` 与 db.js 的表达式索引逐字一致（可命中索引）。
  if (name === 'activities' && query.archived !== undefined) {
    const flag = String(query.archived).toLowerCase();
    if (['true', '1', 'false', '0'].includes(flag)) {
      clauses.push("IFNULL(json_extract(data,'$.archived'),0) = ?");
      params.push(flag === 'true' || flag === '1' ? 1 : 0);
    }
  }
  if (query.status && allowed.includes('status')) {
    // 2026-10-24 批次 508：仅 activities 开放逗号分隔多状态（其余资源保持原单值语义，避免顺带改口径）。
    const statuses = name === 'activities'
      ? String(query.status).split(',').map((item) => item.trim()).filter(Boolean)
      : [String(query.status)];
    if (statuses.length === 1) { clauses.push('status = ?'); params.push(statuses[0]); }
    else if (statuses.length > 1) {
      clauses.push(`status IN (${statuses.map(() => '?').join(',')})`);
      params.push(...statuses);
    }
  }
  if (query.personId && allowed.includes('person_id')) { clauses.push('person_id = ?'); params.push(String(query.personId)); }
  if (query.activityId && allowed.includes('activity_id')) { clauses.push('activity_id = ?'); params.push(String(query.activityId)); }
  if (!clauses.length) return listTable(db, table);
  return db.prepare(`SELECT data FROM ${table} WHERE ${clauses.join(' AND ')}`).all(...params).map((row) => JSON.parse(row.data));
}

/** 游标分页（`(updated_at,id)` 倒序；不用 OFFSET）；无 `page` 时调用方保持整表返回 */
function _paginateRows(rows, query = {}) {
  const pageSize = Math.max(1, Math.min(LIST_PAGE_ROW_LIMIT, Number(query.pageSize) || 20)); // T12：pageSize 硬上限 2000（与未分页上限同一常量）
  const keyOf = (row) => `${row.updatedAt || row.updated_at || row.createdAt || row.created_at || '0'}|${row.id || ''}`; // Task 8：缺时戳用 `0` 前缀（< 所有 `20xx` 时戳）⇒ 倒序时恒排在时戳行之后，行内按 id 稳定
  const sorted = [...rows].sort((a, b) => keyOf(b).localeCompare(keyOf(a)));
  let start = 0;
  if (query.cursor) {
    let cursor = '';
    try { cursor = Buffer.from(String(query.cursor), 'base64').toString('utf8'); } catch { cursor = ''; }
    if (cursor) {
      const found = sorted.findIndex((row) => keyOf(row) < cursor);
      start = found === -1 ? sorted.length : found;
    }
  }
  const slice = sorted.slice(start, start + pageSize);
  const nextCursor = slice.length === pageSize
    ? Buffer.from(keyOf(slice[slice.length - 1]), 'utf8').toString('base64') : null;
  return { rows: slice, total: sorted.length, pageSize, nextCursor, hasMore: start + slice.length < sorted.length };
}


function _resourceRowsForActor(db, name, table, actor, requestedBranchId, opts = {}) {
  // 请求级表读取器：仅本次调用内复用（请求结束即丢弃），**不做**模块级跨请求缓存。
  const read = createTableReader(db);
  let rows = resourceRowsForActor(db, name, _listRowsWithPushdown(db, name, table, opts.query || {}, { ...opts, actor }), actor, requestedBranchId, read);
  // R4-B04：思想汇报读口与前端 canReadThoughtReport 同一判据（本人或支委层）。
  if (name === 'thoughtReports') {
    rows = rows.filter((row) => canReadThoughtReport(row, { personId: actor?.id, role: actor?.role }));
  }
  // R4-F04：非支委层的行级投影（本人 / 本场组织者 / 本组组长）。
  if (!_hasFullRead(actor)) {
    if (name === 'attendances') rows = rows.filter((row) => _canReadAttendanceRow(db, row, actor, read));
    if (name === 'inspections') {
      const ctx = _buildInspectionReadContext(db, rows, read);
      rows = rows.filter((row) => _canReadInspectionRow(db, row, actor, read, ctx));
    }
    if (name === 'todos') rows = rows.filter((row) => _canReadTodoRow(row, actor));
  }
  if (name !== 'users') return _projectResourceRowsExt(db, name, rows, actor);
  return rows.filter((row) => row && ((opts.includeTransferredOut === true || opts.includeTransferredOut === '1') && (PARTY_STAFF_ROLE.has(actor?.role) || BRANCH_COMMITTEE_ROLES.has(actor?.role)) ? true : row.transferOut !== true)).map((row) => projectMemberListRow(stripPasswordHash(row), {
    id: actor?.id,
    role: actor?.role,
    branchId: actorBranchId(actor) || resourceBranchId(db, 'users', row),
  }));
}

// 2026-10-24 批次 508：归档库是**公共入口**（侧栏 `archive.html` 未登录可点）。
// 选型 A 的**最小只读子集**：仅 `GET /activities?archived=true`（只出已归档活动）与
//   `GET /archiveRecords`（只出非待归档材料）免登录；taskforces / notices 等其他归档资源不放行。
// 理由：整体不放行只能靠前端另做「请登录」空态；而这两类数据已结束/已归档、只读、不含在办工作面，
//   公开读取风险最低。**仅 GET**：`_isPublicArchiveRead` 先拒非 GET，写口门一字未动。
const PUBLIC_READ_RESOURCES = new Set(['archiveRecords']);
const PUBLIC_ARCHIVED_RESOURCES = new Set(['activities']);

export function _isPublicArchiveRead(req) {
  if (req.method !== 'GET') return false;
  const path = String(req.path || '');
  if (PUBLIC_READ_RESOURCES.has(path.slice(1))) return true;
  if (PUBLIC_ARCHIVED_RESOURCES.has(path.slice(1))) {
    const flag = String(req.query?.archived ?? '').toLowerCase();
    return flag === 'true' || flag === '1';
  }
  return false;
}

// ════════════════════════════════════════════════════════════════
//  R3-P1（2026-10-20）：读口受众投影（F-06 通知逐行投影；快照「保留未见行」已迁 `snapshot-routes.js`）
//  · F-06：`GET /notices` 复用前端 `canReadNotice`（单一源）逐行投影——私信只给收发双方、
//    audiencePersons 定向通知只给受众；党委按本级规则（committee source / 选中支部）。
// ════════════════════════════════════════════════════════════════
function _projectResourceRowsExt(db, name, rows, actor) {
  if (name !== 'notices') return rows;
  const viewer = actor
    ? { personId: actor.id, role: actor.role, developStage: actor.developStage, branchId: actor.branchId ?? null }
    : null;
  // Task 3（2026-10-25）：通知投影透传消息对象模型字段（kind / archivedBy），
  // 缺省按 kindOf 迁移、archivedBy 归一为数组——客户端不再各自补默认值。
  return rows
    .filter((row) => canReadNotice(row, viewer))
    .map((row) => ({
      ...row,
      kind: kindOf(row),
      archivedBy: Array.isArray(row.archivedBy) ? row.archivedBy : [],
    }));
}

export function registerResourceReadRoutes(router, db) {
  // ── 读口收紧（2026-09-18 批次 81；支书 2026-09-18 裁定「授权收紧」）──────────────
  // 病灶（批次 80 实测）：未登录 GET 30 张资源表一律 200，`users`（含姓名/学号/角色/联系方式）
  //   可被全量列举。裁定：**默认要登录**，**只给「明写公开」的留白名单**（宁严勿松）。
  // 2026-10-24 批次 508：白名单从「空集」改为**归档库最小只读子集**（见上方 PUBLIC_READ_RESOURCES 注释）：
  //   `archiveRecords` 常开、`activities` 仅 `?archived=true`；其余资源（含 branches）仍一律 requireAuth。
  // 每个资源 GET list
  for (const [name, table] of Object.entries(RESOURCE_TABLES)) {
    const readAuth = (PUBLIC_READ_RESOURCES.has(name) || PUBLIC_ARCHIVED_RESOURCES.has(name))
      // 双保险：即使 router 级放行判据将来被改，路由内仍按同一 `_isPublicArchiveRead` 复核。
      ? [(req, res, next) => (_isPublicArchiveRead(req) ? next() : requireAuth(db)(req, res, next))]
      : [requireAuth(db)];
    router.get(`/${name}`, ...readAuth, (req, res) => {
      const deny = branchSelectionError(req.actor, req.query.branchId);
      if (deny) return res.status(403).json({ error: deny });
      // 2026-10-24 批次 508：未登录的公共归档读口走 SQL 过滤（activities=archived、archiveRecords 排除待归档），
      //   并标记数据模式，供前端标注「公开归档数据」。
      const publicArchive = !req.actor && _isPublicArchiveRead(req);
      const rows = _resourceRowsForActor(db, name, table, req.actor, req.query.branchId, {
        query: req.query, includeTransferredOut: req.query.includeTransferredOut, publicArchive,
      });
      if (publicArchive) res.set('X-Data-Mode', 'public-archive');
      // v11 可选分页：带 page 才分页；不带 page 仍是原数组（旧客户端不受影响）。T12：未分页最多 LIST_PAGE_ROW_LIMIT 行，非静默截断——响应头 X-Total-Count / X-Has-More 给出可判定信号（body 形状不变）；`hydrate=1` / `X-Hydrate: 1` 仅登录后返回整集合、不 slice（只供客户端 init() 全量灌库，见 write-validation.js::hydrateReadMode）。
      const hydrate = hydrateReadMode(req, name, rows.length); if (hydrate === 'deny') return res.status(403).json({ error: '水合读口须登录后使用' });
      res.set('X-Total-Count', String(rows.length)).set('X-Has-More', hydrate === 'allow' ? 'false' : rows.length > LIST_PAGE_ROW_LIMIT ? 'true' : 'false');
      if (hydrate === 'allow') return res.json(rows); if (req.query.page !== undefined || req.query.cursor !== undefined) return res.json(_paginateRows(rows, req.query));
      const limited = rows.slice(0, LIST_PAGE_ROW_LIMIT); return res.json(limited);
    });
  }
}

export function registerBootstrapRoute(router, db) {
  router.get('/bootstrap', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const out = {};
    for (const [name, table] of Object.entries(RESOURCE_TABLES)) {
      out[name] = _resourceRowsForActor(db, name, table, req.actor, req.query.branchId);
    }
    out.viewContext = viewContextForRequest(db, req); res.json(out);
  });
}
