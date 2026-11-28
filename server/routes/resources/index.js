// server/routes/resources.js — 资源读写 API（list + bootstrap + 资源级 CRUD + snapshot 快照写穿）
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { requireAuth, requireCommissioner, requireRole, getSessionUser } from '../auth.js';
import { replaceCollectionsAtomic, readCollectionVersions, bumpCollectionVersion, rebuildShadowTables } from '../../db.js';
import { deleteUploadedFile } from '../uploads.js';
import { afterResourceWrite } from '../../services/mailer-hooks.js';
// R-26③（2026-10-05 批次 388）：日期口径统一到**本地**（服务端单一源 `services/reporting.js`）
import { fmtLocal } from '../../services/reporting.js';
// P1a 单向权威（2026-09-03）：config（modules/blocks）净化唯一实现 = docs/src/services/branch/config-clean.js（前端 branch.js 同源，勿在 server 另写 clean）
// 2026-09-06 换组织向导：config 组织档案字段（headerTitle/desc/themePreset）净化同源
// 2026-09-09 审计内核：历史上限/单键回滚白名单/回滚标记单一源同 import（与前端 branch.js 防止未同步的情况）
import { sanitizeConfigModules, sanitizeConfigBlocks, sanitizeConfigWorkforce, sanitizeConfigOrg, sanitizeConfigPolicyOverrides, sanitizeConfigCapabilityPackages, CONFIG_HISTORY_MAX, CONFIG_ROLLBACK_WHAT, CONFIG_ROLLBACK_KEYS } from '../../../docs/src/services/branch/config-clean.js';
import { CAPABILITY_PACKAGE_BY_ID } from '../../../docs/src/core/domain/capability-packages.js';
// 批4（2026-09-09 支书批「域参数」）：policyOverrides 顶层节白名单（server 写口与前端 branch.js 同源校验）
import { POLICY_DEFAULTS, POLICY_OVERRIDE_SECTIONS, policySectionsByRole } from '../../../docs/src/core/domain/policy-defaults.js';
// P2c（2026-09-03）：授权语义角色集单一源 = docs/src/core/domain/constants.js（勿手写）
import { ACTIVITY_SCOPES, ACTIVITY_COPY_LOCKED_FIELDS, BRANCH_COMMISSION_ROLES, COMMITTEE_OWNER_ID, hashSubmitterToken, isActivityEnded, isBranchLevelActivity, normalizeOrganizingScope, isPartyGroupLeaderRole, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { projectMemberListRow } from '../../../docs/src/core/domain/profile-access.js';
import {
  TaskforceStatus, TASKFORCE_TERMINAL_STATUSES, isTaskforceStatus, workgroupStatusForTaskforce, isActivityClosed,
} from '../../../docs/src/core/domain/domain.js';
import { workgroupIdFor } from '../../../docs/src/data/seed/activity-workgroup-sync.js';
// Task 2.2（2026-10-25）：归档单一事实——归档记录同步纯函数与 mock 同源
import { upsertActivityArchiveRecord } from '../../../docs/src/data/mock/derive.js';
import { validateAgendaStructure } from '../../../docs/src/services/activity/agenda-relations.js';
import { deriveArchivePeriod } from '../../../docs/src/services/governance/periodic-archive.js';
// R4-B04：思想汇报读口与前端同一判据（本人或支委层），单一源 = services/governance/thought-report.js
import { canReadThoughtReport } from '../../../docs/src/services/governance/thought-report.js';

// 资源名 → 表名映射（与 data-adapter 的分组名对齐）
// T-218：新增 4 张 niche 表（键名与前端快照 payload 键名完全一致）
// T-209 全栈同步：补齐前端 mockDB 全部持久化域，使 API 模式全链路可用
import { RESOURCE_TABLES, ID_PREFIX, listTable, getRow, writeRow } from './store.js'; import { LIST_PAGE_ROW_LIMIT, SNAPSHOT_GUNZIP_MAX_BYTES, validateResourceWrite, hydrateReadMode } from './write-validation.js'; // T12：通用写口字段校验 + 列表硬上限 + 水合整集合标记（同行接入，保下文行号零位移）；B-552-4：快照解压上限同在此处
import { RESOURCE_WRITE_GATE, COMMISSIONER_WRITE_RESOURCES, _assertResourceWrite, _writeDenyMsg, ACTIVITY_WRITE_DENY_MSG, _assertActivityWrite, assertCommitteeMeetingWrite, COMMITTEE_MEETING_DENY_MSG, _ballotModeReject, BRANCH_COMMITTEE_ROLES, PARTY_STAFF_ROLE, _assertActivityBlockEnabled, _assertWorkflowBlockEnabled, _assertCapabilityPackageEnabled, activityBlockDisabledMsg, workflowBlockDisabledMsg, _snapshotNoticeMessageGateDeny, _snapshotResourceWriteGateDeny, _retainUngatedSnapshotRows, _inspectionDecisionDeny, _inspectionSourceKeyDeny, _inspectionImmutableKeyDeny, _inspectionPersonMembershipDeny, aggregateSubRecordWriteDeny } from './gates.js';
import { _activityApprovalGateDeny, _snapshotActivityApprovalGateDeny, _activityCreateGatePatch } from './approval-gates.js';
import { _snapshotBaseVersions, _snapshotWrites, _snapshotMissingVersions, _allCollectionVersions, _snapshotVersionConflicts, _normalizeSnapshotAliases, recordSnapshotConflicts } from './snapshot-versions.js';
import { registerExtraSemanticRoutes } from './semantic-routes.js'; import { registerTodoGroupRoutes } from '../todo-groups.js'; // 批次 532·B-500-7：待办实时派生的服务端只读端点（同行接入，保下文行号零位移）
import { activityCreationDeny, activityOrganizerExceptionDeny, activityOperationAllowed, activityWorkgroupSyncUpdates, activityWorkgroupUpdate, approvedTaskforceDissolutionWorkgroups, attendanceWriteDeny, attendanceConfirmDeny, isAttendanceConfirmOnlyChange, createActivityWorkgroup, createTaskforceWorkgroup, snapshotScopeDeny, syncActivityWorkgroup, taskforceScopeDeny, taskforceScopePatchDeny, taskforceStatusWorkgroups } from './workgroup-routes.js';
import { actorBranchId, aggregateWriteDeny, branchForNewResource, branchSelectionError, createTableReader, mergeAggregateBody, mergeScopedSnapshotWrites, recordBranchWriteDeny, requireAssignedBranch, resolveVersionBranchId, resourceRowsForActor, resourceBranchId, scopedSnapshotWriteDeny } from './branch-scope.js';
import { deputyActionAllowed, deputyActionDenyReason } from './deputy-policy.js';
import { DUPLICATE_SIGNUP_MSG, insertSignupRow, normalizeSignupCreate, normalizeSignupPatch, signupCreateDeny, signupSnapshotDeny } from './signup-write-guard.js';

function _archiveSnapshotForActor(db, actor, submittedAt, report = {}) {
  let branchId = actor?.branchId || null;
  if (!branchId && actor?.id) {
    const userRow = db.prepare('SELECT data FROM users WHERE id = ?').get(actor.id);
    if (userRow) branchId = JSON.parse(userRow.data).branchId || null;
  }
  const branchRow = branchId ? db.prepare('SELECT data FROM branches WHERE id = ?').get(branchId) : null;
  const config = branchRow ? (JSON.parse(branchRow.data).config || {}) : {};
  const unit = config.policyOverrides?.archive?.periodic?.unit || POLICY_DEFAULTS.archive.periodic.unit;
  const version = Math.max(1, Number(config.periodicArchiveVersion) || 1);
  const periodDate = report.periodRange || report.weekRange || submittedAt || new Date();
  const period = deriveArchivePeriod(unit, periodDate);
  return {
    id: 'branch-periodic-archive', version, unit: period.unit,
    periodKey: period.key, periodLabel: period.label, periodRange: period.range,
  };
}

function _freezeArchiveSnapshots(db, writes, actor) {
  const write = writes.find((item) => item.table === 'periodic_archive_submissions');
  if (!write) return;
  const previous = new Map(db.prepare('SELECT id, data FROM periodic_archive_submissions').all()
    .map((row) => [row.id, JSON.parse(row.data)]));
  write.rows = write.rows.map((raw) => {
    const row = { ...raw };
    const before = previous.get(row.id);
    if (before?.archivePolicySnapshot) {
      row.archivePolicySnapshot = before.archivePolicySnapshot;
      return row;
    }
    delete row.archivePolicySnapshot;
    // 已提交的存量记录没有规则快照时保留未知态，不用当前规则猜历史。
    if (before?.status === 'submitted' || row.status !== 'submitted') return row;
    row.archivePolicySnapshot = _archiveSnapshotForActor(db, actor, row.submittedAt, row);
    return row;
  });
}

function _disabledActivityHistoryReadOnly(db, activity) {
  if (!activity) return false;
  const enabled = _assertCapabilityPackageEnabled(db, { branchId: activity.branchId || DEFAULT_BRANCH_ID }, 'activity-organization');
  return !enabled && (isActivityEnded(activity) || activity.status === 'cancelled');
}

/** 支委层 / 党委：读口保留全量；其余成员按本人或职责投影（R4-F04） */
function _hasFullRead(actor) {
  return !actor || PARTY_STAFF_ROLE.has(actor.role) || BRANCH_COMMITTEE_ROLES.has(actor.role);
}

function _activityRow(db, id, read) {
  if (!id) return null;
  if (read) return read.get('activities', id);
  const row = db.prepare('SELECT data FROM activities WHERE id = ?').get(String(id));
  return row ? JSON.parse(row.data) : null;
}

function _isActivityOrganizer(activity, actorId) {
  if (!activity || !actorId) return false;
  return activity.organizer === actorId
    || (Array.isArray(activity.assignments)
      && activity.assignments.some((item) => item?.personId === actorId && item.role === 'organizer'));
}

/** 活动承办党小组（与前端 attendance.js/inspection.js::_activityPartyGroup 同口径；R10-D07）：
 *  优先按 hostGroupId 现查 `party_groups` 组名（改名后权限/归属不断链），名称快照 hostGroup 仅作兜底。 */
function _activityPartyGroup(db, activity, read) {
  if (!activity) return null;
  if (activity.hostGroupId) {
    const group = read
      ? read.get('party_groups', activity.hostGroupId)
      : (() => { const row = db.prepare('SELECT data FROM party_groups WHERE id = ?').get(String(activity.hostGroupId)); return row ? JSON.parse(row.data) : null; })();
    const groupName = group ? (group.name || null) : null;
    if (groupName) return groupName;
  }
  if (activity.hostGroup) return activity.hostGroup;
  const organizerId = activity.organizer
    || (Array.isArray(activity.assignments)
      ? (activity.assignments.find((item) => item.role === 'organizer') || {}).personId
      : null);
  if (!organizerId) return null;
  if (read) return read.get('users', organizerId)?.partyGroup || null;
  const row = db.prepare('SELECT data FROM users WHERE id = ?').get(String(organizerId));
  return row ? (JSON.parse(row.data).partyGroup || null) : null;
}

/** 专班组织者（R4-D04：只按 workgroupId → workgroups.sourceId → taskforces 反查，不再按名称匹配） */
function _isTaskforceOrganizerByWorkgroupId(db, workgroupId, actorId, ctx) {
  if (!workgroupId || !actorId) return false;
  // D-882 性能：同一请求内专班组织者集合只算一次（原实现每行两次全表扫描＝N+1）。
  if (ctx) {
    if (!ctx.taskforceOrganizerGroups) {
      const groups = listTable(db, 'workgroups').filter((row) => row.kind === 'taskforce');
      const organized = new Set(listTable(db, 'taskforces')
        .filter((row) => Array.isArray(row.members)
          && row.members.some((member) => member?.personId === actorId && member.role === 'organizer'))
        .map((row) => String(row.id)));
      ctx.taskforceOrganizerGroups = new Set(groups
        .filter((group) => group.sourceId && organized.has(String(group.sourceId)))
        .map((group) => String(group.id)));
    }
    return ctx.taskforceOrganizerGroups.has(String(workgroupId));
  }
  const group = listTable(db, 'workgroups').find((row) => row.id === workgroupId && row.kind === 'taskforce');
  const taskforceId = group?.sourceId || null;
  if (!taskforceId) return false;
  return listTable(db, 'taskforces').some((row) => row.id === taskforceId
    && Array.isArray(row.members)
    && row.members.some((member) => member?.personId === actorId && member.role === 'organizer'));
}

function _canReadAttendanceRow(db, row, actor, read) {
  if (!row || !actor) return false;
  if (row.personId === actor.id) return true;
  const activity = _activityRow(db, row.activityId, read);
  if (!activity) return false;
  if (_isActivityOrganizer(activity, actor.id)) return true;
  return isPartyGroupLeaderRole(actor.role)
    && !!actor.partyGroup
    && _activityPartyGroup(db, activity, read) === actor.partyGroup;
}

function _canReadInspectionRow(db, row, actor, read, ctx) {
  if (!row || !actor) return false;
  if (row.personId === actor.id || row.recordedBy === actor.id) return true;
  if (row.sourceType === 'taskforce') return _isTaskforceOrganizerByWorkgroupId(db, row.workgroupId, actor.id, ctx);
  // D-882 性能：列表路径预取活动 id 集（一次 IN 查询），不再逐行单查。
  const activity = ctx && ctx.activityById
    ? (ctx.activityById.get(String(row.activityId)) || null)
    : _activityRow(db, row.activityId, read);
  if (!activity) return false;
  if (_isActivityOrganizer(activity, actor.id)) return true;
  return isPartyGroupLeaderRole(actor.role)
    && !!actor.partyGroup
    && _activityPartyGroup(db, activity, read) === actor.partyGroup;
}

/** 考察行级读的每请求上下文：活动 id 集一次取回 ＋ 专班组织者集合惰性一次算（`D-882`） */
function _buildInspectionReadContext(db, rows, read) {
  const ids = [...new Set(rows.map((row) => row && row.activityId).filter(Boolean).map(String))];
  let activityById = null;
  if (!read && ids.length) {
    activityById = new Map();
    for (let i = 0; i < ids.length; i += 200) {
      const chunk = ids.slice(i, i + 200);
      const found = db.prepare(`SELECT id, data FROM activities WHERE id IN (${chunk.map(() => '?').join(',')})`).all(...chunk);
      for (const row of found) {
        try { activityById.set(String(row.id), JSON.parse(row.data)); } catch { /* 坏行按不可见处理 */ }
      }
    }
  }
  return { activityById, taskforceOrganizerGroups: null };
}

function _canReadTodoRow(row, actor) {
  // 判据单一源 = `routes/resources/todo-read-policy.mjs`（批次 541：与 `routes/todo-groups.js` 同 import），
  //   此处只保留函数别名，勿在本文件另写第二份判据；行数保持 6 行以不动 README 的 `文件:行号` 靶点。
  //   import 声明置尾（ESM 提升）⇒ 上文行号零位移。
  return canReadTodoRow(row, actor);
}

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

/** R10-D09（批次 504）：快照写穿的考察留痕必须由服务端复算，不能采信客户端。 */
function _forceInspectionRecorders(db, writes, actor, read) {
  return (writes || []).map((write) => {
    if (write.name !== 'inspections') return write;
    const rows = (write.rows || []).map((row) => {
      if (!row || typeof row !== 'object') return row;
      const prev = row.id
        ? (read ? read.get('inspections', row.id) : (() => { const found = db.prepare('SELECT data FROM inspections WHERE id = ?').get(String(row.id)); return found ? JSON.parse(found.data) : null; })())
        : null;
      const next = { ...row };
      // 新建行：记录人＝会话；已有行：保留原记录人（不允许经快照改署）。
      next.recordedBy = prev ? (prev.recordedBy || actor.id) : actor.id;
      if (next.confirmedBy !== undefined && next.confirmedBy !== prev?.confirmedBy) {
        next.confirmedBy = actor.id; next.confirmedAt = new Date().toISOString();
      }
      if (next.returnedBy !== undefined && next.returnedBy !== prev?.returnedBy) {
        next.returnedBy = actor.id; next.returnedAt = new Date().toISOString();
      }
      return next;
    });
    return { ...write, rows };
  });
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

function _isPublicArchiveRead(req) {
  if (req.method !== 'GET') return false;
  const path = String(req.path || '');
  if (PUBLIC_READ_RESOURCES.has(path.slice(1))) return true;
  if (PUBLIC_ARCHIVED_RESOURCES.has(path.slice(1))) {
    const flag = String(req.query?.archived ?? '').toLowerCase();
    return flag === 'true' || flag === '1';
  }
  return false;
}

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

  // 资源级 CRUD（2026-08-06 扎口修复 Z2：此前前端 ApiAdapter 暴露的
  // create/update/delete/archive/brand 接口在服务端全部 404，属「未扎口的假接口」。
  // 现补齐 POST/PATCH/DELETE，使 ApiAdapter 接口完整可用）
  // 需支委写权限的资源（写入/删除均需支委身份，如支部文件）
  // 2026-09-21 批次 120：`fileSpaceRecords` / `imageRecords` 一并纳入——这两张表是**上传口的元数据写口**
  // （写入方与 `POST /api/v1/uploads` 是同一批人：宣传委员，见 `archive-tab.js` 的上传材料链与本批照片墙）。
  // 原状是「仅 requireAuth」⇒ 任一登录成员可直连塞入图片/文件记录（`D-448` ④ 越权取用，批次 80 审计实测
  // **未登录即可列举**、任一登录成员可写；`SOP-B-40` 第 4 项登记项，本批随照片墙一并收口）。
  // 未登录/非支委层一律 403；读口仍按公开只读子集之外的 requireAuth 口径（2026-10-24 批次 508 仅放行归档只读）。
  const COMMISSIONER_WRITE = COMMISSIONER_WRITE_RESOURCES;
  for (const [name, table] of Object.entries(RESOURCE_TABLES)) {
    const writeAuth = [(req, res, next) => { if (req.method !== 'POST' && req.method !== 'PATCH') return next(); const deny = _publicFaceWriteDeny(req.actor, name, req.body); return deny ? res.status(deny.status).json({ error: deny.error }) : next(); }, COMMISSIONER_WRITE.has(name) ? requireCommissioner(db) : requireAuth(db)]; // G1：公开面字段先于角色写门判定（非党委 403 / 党委 400；仅 POST/PATCH）

    // 创建：body 为单条数据对象；缺 id 时服务端生成（与前端 mock 生成风格对齐）
    // 2026-09-06 立项⑤：branches 的 POST 收口为下方语义化「POST /branches」
    // （空模板/复制双形态创建，party-staff 门控，见 L2 配置路由之前）；本通用 POST 跳过 branches。
    if (name !== 'branches') {
      router.post(`/${name}`, writeAuth, (req, res) => {
        // P1-26 / v12：committee_broadcasts 已停止写入（送达由系统通知承担），保留存量只读。
        if (name === 'committeeBroadcasts') {
          return res.status(409).json({ error: '支委广播已停止写入（存量只读保留；送达由系统通知承担）' });
        }
        // 批次 536 Task 3：党委活动只走 /committee/activities（通用口按支部归属解析，写不进 pc-gsm）
        if (name === 'activities' && req.body && typeof req.body === 'object'
          && (req.body.ownerScope === 'committee' || req.body.branchId === COMMITTEE_OWNER_ID)) {
          return res.status(400).json({ error: '党委活动请走 /committee/activities' });
        }
        // R4-D04：先判稳定父键，再判角色门——缺键给出可懂 400，而不是笼统 403。
        if (name === 'inspections') {
          const keyDeny = _inspectionSourceKeyDeny(req.body);
          if (keyDeny) return res.status(400).json({ error: keyDeny });
        }
        if (!_assertResourceWrite(req.actor, name, 'post', req.body, req.params.id, db)) {
          return res.status(403).json({ error: _writeDenyMsg(name) });
        }
        let row = req.body;
        // D01：新增考察不得自带「确认/打回」态——recordedBy 由会话落定，自确认在 PATCH 面复算，
        // 这里统一拒收，防「上传即已确认」绕过确认白名单。
        if (name === 'inspections' && row && typeof row === 'object'
          && (row.status === 'confirmed' || row.confirmedBy !== undefined
            || row.returnedBy !== undefined || row.returnedAt !== undefined)) {
          return res.status(403).json({ error: '不允许在上传考察时自带确认/打回状态' });
        }
        if (!row || typeof row !== 'object' || Array.isArray(row)) {
          return res.status(400).json({ error: 'body 须为单条数据对象' });
        }
        if (name === 'signups') {
          const deny = signupCreateDeny(db, req.actor, row);
          if (deny) return res.status(deny === DUPLICATE_SIGNUP_MSG ? 409 : 403).json({ error: deny }); // B-552-6：重复报名回 409（文案不变）
          row = normalizeSignupCreate(db, req.actor, row);
        }
        if (['actSubRecords', 'tfSubRecords'].includes(name)) {
          const deny = aggregateWriteDeny(db, name, row.body || {}, req.actor) || aggregateSubRecordWriteDeny(db, name, row.body || {}, null, req.actor);
          if (deny) return res.status(403).json({ error: deny });
        }
        // v11（批次 504）：待办必须能归属支部——解析不出就 400，不再靠 br-b1 兜底。
        //   先于通用支部写门，保证党委未选支部时得到的是「待办须归属」而不是笼统 403。
        if (name === 'todos' && !branchForNewResource(db, name, row, req.actor)) {
          return res.status(400).json({ error: '待办须能归属到支部：请补来源父行或所属人员' });
        }
        if (!['users', 'branches', 'actSubRecords', 'tfSubRecords'].includes(name)) {
          const branchId = branchForNewResource(db, name, row, req.actor);
          const scopeDeny = recordBranchWriteDeny(db, name, { ...row, ...(branchId ? { branchId } : {}) }, req.actor);
          if (scopeDeny) return res.status(403).json({ error: scopeDeny });
        }
        // v12：考察对象必须是父工作组成员（在角色门与支部门之后 ⇒ 越权仍得 403，非成员得可懂 400）。
        if (name === 'inspections') {
          const memberDeny = _inspectionPersonMembershipDeny(db, req.body);
          if (memberDeny) return res.status(400).json({ error: memberDeny });
        }
        if (name === 'periodicArchives' && row.branchId && row.branchId !== (req.actor.branchId || DEFAULT_BRANCH_ID)) {
          return res.status(403).json({ error: '无权限：周期归档只能归属当前支部' });
        }
        if (name === 'activities') {
          const agendaCheck = validateAgendaStructure(row.agenda);
          if (!agendaCheck.ok) return res.status(400).json({ error: agendaCheck.error });
        }
        // 活动写门：非支委层拒；组长限党小组会/主题党日（批准门开启档时直建的写入态见文件末 `_activityCreateGatePatch`）
        if (name === 'activities' && !_assertActivityWrite(req.actor, row.type)) {
          return res.status(403).json({ error: ACTIVITY_WRITE_DENY_MSG });
        }
        // 支委会写门（D-866）：建会只归支书 / 副支书（党委 party-staff 保留入口）。
        if (name === 'activities' && !assertCommitteeMeetingWrite(req.actor, row)) {
          return res.status(403).json({ error: COMMITTEE_MEETING_DENY_MSG });
        }
        if (name === 'activities') {
          const scopeDeny = activityCreationDeny(db, req.actor, row);
          if (scopeDeny) return res.status(403).json({ error: scopeDeny });
          const organizerDeny = activityOrganizerExceptionDeny(db, row);
          if (organizerDeny) return res.status(400).json({ error: organizerDeny });
          if (!_assertCapabilityPackageEnabled(db, { ...req.actor, branchId: row.branchId || req.actor.branchId }, 'activity-organization')) {
            return res.status(403).json({ error: '本支部已停用活动组织能力；不能新建活动' });
          }
        }
        if (name === 'taskforces') {
          const canCreateTaskforce = req.actor.role === 'org-commissioner' || req.actor.role === 'secretary' || req.actor.role === 'deputy-secretary';
          if (!canCreateTaskforce) return res.status(403).json({ error: '无权限：独立工作组由组织委员扎口，支书/副书记统筹' });
          if (typeof row.task !== 'string' || !row.task.trim()) return res.status(400).json({ error: '工作组须登记一项明确任务' });
          if (row.status !== undefined && !isTaskforceStatus(row.status)) return res.status(400).json({ error: '专班状态无效' });
          if (TASKFORCE_TERMINAL_STATUSES.includes(row.status)) return res.status(400).json({ error: '不能直接创建已结束工作组；请从在办状态按任务与产出收尾' });
          if (row.branchId && row.branchId !== (req.actor.branchId || DEFAULT_BRANCH_ID)) return res.status(403).json({ error: '无权限：不能为其他支部创建工作组' });
          if (row.activityId) return res.status(400).json({ error: '工作组围绕自身任务存在；活动关联请记录在具体任务或产出上' });
          if (!_assertWorkflowBlockEnabled(db, req.actor, 'taskforce')) return res.status(403).json({ error: workflowBlockDisabledMsg('taskforce') });
        }
        if (name === 'attendances') {
          const deny = attendanceWriteDeny(db, req.actor, row);
          if (deny) return res.status(deny.status).json({ error: deny.error });
          const activityRow = db.prepare('SELECT data FROM activities WHERE id = ?').get(row.activityId);
          if (_disabledActivityHistoryReadOnly(db, activityRow ? JSON.parse(activityRow.data) : null)) {
            return res.status(409).json({ error: '本支部已停用活动组织能力；已结束活动的考勤只读保留' });
          }
          const duplicate = db.prepare('SELECT id, data FROM attendances').all().map((r) => ({ id: r.id, ...JSON.parse(r.data) }))
            .find((r) => r.activityId === row.activityId && r.personId === row.personId);
          if (duplicate) return res.status(409).json({ error: '同一活动与人员只能有一条考勤记录', id: duplicate.id });
        }
        // 运行时面（批次 274）：**支部停用该块 ⇒ 服务端硬执行**（契约 §8.1；默认零影响，只在显式停用后生效）
        if (name === 'activities' && !_assertActivityBlockEnabled(db, req.actor, row.type)) return res.status(403).json({ error: activityBlockDisabledMsg(row.type) });
        // 计票方式强制校验（仅活动）：正式表决不得写 named；D-872 同时建会冻结表决名单
        if (name === 'activities') {
          const voteDeny = _activityVoteConfigDeny(db, row, req.actor);
          if (voteDeny) return res.status(400).json({ error: voteDeny });
        } const writeInvalid = validateResourceWrite(name, row, 'post'); if (writeInvalid) return res.status(422).json({ error: writeInvalid }); // T12：通用写口字段校验（写门之后；失败不落库）
        const id = row.id || `${ID_PREFIX[name] || 'x'}-${randomUUID().slice(0, 8)}`; const nowIso = new Date().toISOString();
        if (db.prepare(`SELECT id FROM ${table} WHERE id = ?`).get(id)) return res.status(409).json({ error: `记录 id 已存在：${id}` });
        const data = {
          ...row,
          ...(!['users', 'branches', 'actSubRecords', 'tfSubRecords'].includes(name) ? {
            ...(branchForNewResource(db, name, row, req.actor) ? { branchId: branchForNewResource(db, name, row, req.actor) } : {}),
          } : null),
          ...(name === 'activities' ? {
            ...(row.branchId ? {} : { branchId: req.actor.branchId || DEFAULT_BRANCH_ID }),
            // 2026-10-21 批次 502：组织落点只有两档，旧客户端 cross-group 入参在此归一并回写；
            //   支部级法定会议不保留承办党小组。组织者例外说明随行保留。
            organizingScope: normalizeOrganizingScope(row.organizingScope, row),
            ...(isBranchLevelActivity(row) ? { hostGroupId: null, hostGroup: '' } : {}),
            createdBy: req.actor.id,
            workgroupId: workgroupIdFor('activity', id),
            ..._activityCreateGatePatch(db, req.actor),
          } : null),
          ...(name === 'taskforces' ? {
            branchId: req.actor.branchId || DEFAULT_BRANCH_ID,
            status: row.status || TaskforceStatus.RECRUITING,
            createdBy: req.actor.id,
            workgroupId: workgroupIdFor('taskforce', id),
          } : null),
          ...(name === 'attendances' ? { recordedBy: req.actor.id, branchId: req.actor.branchId || DEFAULT_BRANCH_ID } : null),
          // 考察记录人由会话决定（R4-D05：普通成员只可写自己组织的场次，不得代署记录人）
          ...(name === 'inspections' ? { recordedBy: req.actor.id } : null),
          ...(name === 'periodicArchives' ? { branchId: req.actor.branchId || DEFAULT_BRANCH_ID } : null),
          id, updatedAt: nowIso,
        };
        if (name === 'periodicArchives') {
          delete data.archivePolicySnapshot;
          if (data.status === 'submitted') data.archivePolicySnapshot = _archiveSnapshotForActor(db, req.actor, data.submittedAt, data);
        }
        if (name === 'activities') {
          const created = createActivityWorkgroup(db, req.actor, data);
          if (!created.ok) return res.status(created.status || 400).json({ error: created.error });
        } else if (name === 'taskforces') {
          const scopeDeny = taskforceScopeDeny(db, req.actor, data);
          if (scopeDeny) return res.status(400).json({ error: scopeDeny });
          const created = createTaskforceWorkgroup(db, req.actor, data);
          if (!created.ok) return res.status(created.status || 400).json({ error: created.error });
        } else if (name === 'partyGroups') {
          // 同名活党小组有部分唯一索引（db.js `ux_party_groups_branch_name`）：裸 INSERT，
          // 唯一冲突回 409，不得用 `INSERT OR REPLACE` 静默替换既有行（判例 signup-write-guard.js:105-116）。
          try {
            db.prepare(`INSERT INTO ${table} (id, data) VALUES (?, ?)`).run(id, JSON.stringify(data));
          } catch (e) {
            if (/UNIQUE constraint failed/i.test(String(e && e.message))) {
              return res.status(409).json({ error: '同一支部已存在同名党小组（请改名或先解散原组）' });
            }
            throw e;
          }
        } else {
          if (name === 'signups') insertSignupRow(db, id, data); else db.prepare(`INSERT OR REPLACE INTO ${table} (id, data) VALUES (?, ?)`).run(id, JSON.stringify(data)); // B-552-6：报名用裸 INSERT，冲突抛 409（INSERT OR REPLACE 会静默替换冲突行）
        }
        // 邮件双通道（部署文档 §五）：通知发布/待办提醒/反馈汇报触发邮件，异步 fire-and-forget，
        // 失败/未配置均不影响站内功能（降级不阻断）
        afterResourceWrite(db, name, data).catch(() => {});
        // R10-D02（批次 504）：语义写口必须推进集合版本，否则别的设备用旧 baseline 整表快照会把这一行删掉。
        bumpCollectionVersion(db, name);
        // v11 影子表：活动/专班写后重建（非权威源，只做双写比对）
        if (name === 'activities' || name === 'taskforces') rebuildShadowTables(db);
        res.status(201).json(stripPasswordHash(data));
      });
    }

    // 更新：局部合并 patch（与前端 update(id, patch) 语义一致）
    router.patch(`/${name}/:id`, writeAuth, (req, res) => {
      // P1-26 / v12：committee_broadcasts 已停止写入，存量只读。
      if (name === 'committeeBroadcasts') {
        return res.status(409).json({ error: '支委广播已停止写入（存量只读保留）' });
      }
      // R10-D16（批次 504）：支部配置只许走 /branches/:id/config（同一套净化＋逐键留痕），
      //   通用 PATCH 不得旁路写 config。
      if (name === 'branches' && req.body && typeof req.body === 'object'
        && Object.prototype.hasOwnProperty.call(req.body, 'config')) {
        return res.status(400).json({ error: '支部配置请走 /branches/:id/config（统一净化与留痕）' });
      }
      // R4-B03：非党委账号对 users 的通用 PATCH 只允许「role」一个字段（支委身份配置），拒绝 branchId / transferOut / studentId / developStage 等夹带；目标支部严格等值由写门判据负责。
      if (name === 'users' && req.actor.role === 'party-staff' && req.body && typeof req.body === 'object' && !Array.isArray(req.body) && Object.prototype.hasOwnProperty.call(req.body, 'developStage')) return res.status(403).json({ error: '党委不得直接修改成员发展阶段，请提交名册提案' }); // 批次 536 Task 10：党委侧只提案（POST /committee/roster-proposals），阶段由支部确认链落库
      if (name === 'users' && req.actor.role !== 'party-staff') {
        const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
        const outside = Object.keys(body).filter((key) => key !== 'role');
        if (outside.length > 0) {
          return res.status(400).json({
            error: `字段 ${outside[0]} 不在白名单（支书/副支书仅可配置本支部成员的支委身份 role）`,
          });
        }
        if (!Object.prototype.hasOwnProperty.call(body, 'role')) {
          return res.status(400).json({ error: '无可更新字段：此写口仅可配置成员角色 role' });
        }
      }
      // R4-D04：先判父键/只读，再判角色门——legacy 与改写父键给出明确原因（而非笼统 403）。
      if (name === 'inspections') {
        const current = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(String(req.params.id));
        if (current) {
          const prevJson = JSON.parse(current.data);
          const keyDeny = _inspectionSourceKeyDeny(prevJson);
          if (keyDeny) {
            return res.status(prevJson.legacy === true ? 403 : 400).json({ error: keyDeny });
          }
          const immutableDeny = _inspectionImmutableKeyDeny(prevJson, req.body);
          if (immutableDeny) return res.status(403).json({ error: immutableDeny });
        }
      }
      if (!_assertResourceWrite(req.actor, name, 'patch', req.body, req.params.id, db)) {
        return res.status(403).json({ error: _writeDenyMsg(name) });
      }
      const id = req.params.id;
      const existing = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(id);
      if (!existing) return res.status(404).json({ error: 'not found' });
      const previousRecord = JSON.parse(existing.data);
      // 批次 536 Task 3：党委活动副本的内容字段只由原件维护（`ACTIVITY_COPY_LOCKED_FIELDS` 单一源）；
      //   归属 / 来源 / 版本由服务端维护，任何直改一律拒绝。
      if (name === 'activities' && previousRecord.sourceActivityId) {
        const copyPatch = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
        const locked = ACTIVITY_COPY_LOCKED_FIELDS.find((key) => Object.prototype.hasOwnProperty.call(copyPatch, key));
        if (locked) return res.status(422).json({ error: `副本内容字段 ${locked} 由党委活动维护，请走同步` });
        const immutable = ['sourceActivityId', 'sourceVersion', 'ownerScope', 'branchId']
          .find((key) => Object.prototype.hasOwnProperty.call(copyPatch, key));
        if (immutable) return res.status(403).json({ error: `无权限：副本的 ${immutable} 不可修改` });
      }
      // 考察记录人不可代署/篡改（R4-D05：记录人=上传操作人）
      if (name === 'inspections' && req.body
        && Object.prototype.hasOwnProperty.call(req.body, 'recordedBy')
        && req.body.recordedBy !== previousRecord.recordedBy) {
        return res.status(403).json({ error: '无权限：不能伪造考察记录人' });
      }
      // R4-D04：前置已判稳定父键/legacy（写门之前），此处不再重复。
      // D01：确认/打回另设白名单（纪检/支书/副支书）且禁止自确认——
      // 写门只判「能否改考察」，这里判「能否以确认人身份落库」。
      if (name === 'inspections') {
        const decisionDeny = _inspectionDecisionDeny(req.actor, previousRecord, req.body);
        if (decisionDeny) return res.status(403).json({ error: decisionDeny });
      }
      if (name === 'signups') {
        const transition = normalizeSignupPatch(db, req.actor, previousRecord, req.body || {});
        if (transition.error) return res.status(403).json({ error: transition.error });
        req.body = transition.row;
      }
      if (['actSubRecords', 'tfSubRecords'].includes(name) && req.body && Object.prototype.hasOwnProperty.call(req.body, 'body')) {
        const deny = aggregateWriteDeny(db, name, req.body.body, req.actor) || aggregateSubRecordWriteDeny(db, name, req.body.body, JSON.parse(existing.data).body || {}, req.actor);
        if (deny) return res.status(403).json({ error: deny });
        req.body = {
          ...req.body,
          body: mergeAggregateBody(db, name, JSON.parse(existing.data).body, req.body.body, req.actor),
        };
      }
      if (!['users', 'branches', 'actSubRecords', 'tfSubRecords'].includes(name)) {
        const previous = JSON.parse(existing.data);
        const currentScopeDeny = recordBranchWriteDeny(db, name, previous, req.actor, { requireBranch: false });
        if (currentScopeDeny) return res.status(403).json({ error: currentScopeDeny });
        if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'branchId')
          && req.body.branchId !== (previous.branchId || actorBranchId(req.actor))) {
          return res.status(403).json({ error: '记录的支部归属创建后不可修改' });
        }
        const nextScopeDeny = recordBranchWriteDeny(db, name, { ...previous, ...(req.body || {}) }, req.actor, { requireBranch: false });
        if (nextScopeDeny) return res.status(403).json({ error: nextScopeDeny });
      }
      // 活动写门：按「本次改后的类型」判定（未携带 type 时取既有类型）；批准门状态转移门（批次 151）叠加其后
      let legacyHostGroupCompleted = false;
      if (name === 'activities') {
        const prevRow = JSON.parse(existing.data);
        const nextHostGroupId = req.body && Object.prototype.hasOwnProperty.call(req.body, 'hostGroupId')
          ? (req.body.hostGroupId || null) : (prevRow.hostGroupId || null);
        // 组织者默认来自承办党小组；编辑路径改组织者时同样要求他组说明（批次 502）。
        if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'organizer')) {
          const organizerDeny = activityOrganizerExceptionDeny(db, { ...prevRow, ...req.body });
          if (organizerDeny) return res.status(400).json({ error: organizerDeny });
        }
        // 2026-10-21 批次 499：历史「跨组且无责任党小组」行标 legacyHostGroup=true，
        //   只在**补选责任组**这一种情况下允许改承办范围（不猜测归属，补选后清除标记）。
        // 2026-10-21 批次 502：组织落点两档；旧客户端 cross-group 归一并回写。
        const prevScope = normalizeOrganizingScope(prevRow.organizingScope, prevRow);
        const requestedScope = req.body && req.body.organizingScope !== undefined
          ? normalizeOrganizingScope(req.body.organizingScope, prevRow) : undefined;
        legacyHostGroupCompleted = !!prevRow.legacyHostGroup && !!nextHostGroupId
          && nextHostGroupId !== (prevRow.hostGroupId || null);
        if (req.body && (
          (requestedScope !== undefined && requestedScope !== prevScope)
          || (nextHostGroupId !== (prevRow.hostGroupId || null))
        ) && !legacyHostGroupCompleted) {
          return res.status(400).json({ error: '活动承办范围与承办党小组在创建后不可修改' });
        }
        if (legacyHostGroupCompleted) {
          const groupRow = db.prepare('SELECT data FROM party_groups WHERE id = ?').get(String(nextHostGroupId));
          const group = groupRow ? JSON.parse(groupRow.data) : null;
          if (!group || group.status !== 'active' || (group.branchId || DEFAULT_BRANCH_ID) !== (prevRow.branchId || DEFAULT_BRANCH_ID)) {
            return res.status(400).json({ error: '补选的责任党小组无效或不属于本支部' });
          }
          // 历史待补行补选承办组；落点恒为两档中的 party-group（跨组只由 recruitmentScope 表达）。
          req.body = { ...req.body, organizingScope: ACTIVITY_SCOPES.PARTY_GROUP };
        }
        // 2026-10-21 批次 499：组织委员可完成「历史待补责任党小组」这一件事，
        //   但只允许改组织落点三字段，不因此获得活动其他写权。
        const orgCommissionerLegacyFix = legacyHostGroupCompleted && req.actor.role === 'org-commissioner';
        if (orgCommissionerLegacyFix) {
          const allowedKeys = new Set(['hostGroupId', 'hostGroup', 'organizingScope']);
          if (Object.keys(req.body || {}).some((key) => !allowedKeys.has(key))) {
            return res.status(403).json({ error: '无权限：组织委员补选责任党小组时只能修改组织落点' });
          }
        }
        const effType = (req.body && req.body.type) || prevRow.type;
        // 支委会写门（D-866）：议程 / 决议 / 状态等任一改写只归支书 / 副支书。
        if (!assertCommitteeMeetingWrite(req.actor, { ...prevRow, type: effType })) {
          return res.status(403).json({ error: COMMITTEE_MEETING_DENY_MSG });
        }
        const actorCanWriteType = !isPartyGroupLeaderRole(req.actor.role) || _assertActivityWrite(req.actor, effType);
        const gateDeny = actorCanWriteType && (activityOperationAllowed(db, req.actor, prevRow) || orgCommissionerLegacyFix)
          ? _activityApprovalGateDeny(prevRow, req.body, req.actor) : (ACTIVITY_WRITE_DENY_MSG + '；且须具备本活动范围内的明确操作权限');
        if (gateDeny) return res.status(403).json({ error: gateDeny });
        if (_disabledActivityHistoryReadOnly(db, prevRow)) {
          return res.status(409).json({ error: '本支部已停用活动组织能力；已结束活动只读保留' });
        }
        if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'assignments')) {
          return res.status(400).json({ error: '工作组成员关系请使用 /workgroups/:id/members 语义接口调整' });
        }
        // 停用后停止新开；在办事项仍可更新并走到办结，历史记录保持只读。
        const typeChanged = !!req.body && Object.prototype.hasOwnProperty.call(req.body, 'type') && req.body.type !== prevRow.type;
        const currentBlockEnabled = _assertActivityBlockEnabled(db, req.actor, prevRow.type);
        const targetBlockEnabled = _assertActivityBlockEnabled(db, req.actor, effType);
        if (typeChanged && (!currentBlockEnabled || !targetBlockEnabled)) {
          return res.status(403).json({ error: activityBlockDisabledMsg(effType) });
        }
        if (!currentBlockEnabled && (isActivityClosed(prevRow))) {
          return res.status(409).json({ error: '该能力包已停用，历史活动只读保留' });
        }
      }
      // 计票方式强制校验（仅活动、且显式携带 voteConfig）：正式表决不得改为 named
      if (name === 'activities' && req.body && req.body.voteConfig !== undefined) {
        const ballotErr = _ballotModeReject(req.body.voteConfig);
        if (ballotErr) return res.status(400).json({ error: ballotErr });
      }
      const merged = { ...previousRecord, ...(req.body || {}), id };
      // v12：修改后的考察对象仍须是父工作组成员（personId / 父键被改时同样复算）。
      if (name === 'inspections') {
        const memberDeny = _inspectionPersonMembershipDeny(db, merged);
        if (memberDeny) return res.status(400).json({ error: memberDeny });
      }
      if (name === 'activities') {
        merged.organizingScope = normalizeOrganizingScope(merged.organizingScope, merged);
        if (merged.organizingScope === ACTIVITY_SCOPES.BRANCH) {
          merged.hostGroupId = null;
          merged.hostGroup = '';
        }
      }
      // D01：确认人/打回人一律取会话（不采信客户端自述），并落时间戳。
      if (name === 'inspections' && req.body) {
        if (req.body.status === 'confirmed') {
          merged.confirmedBy = req.actor.id;
          merged.confirmedAt = new Date().toISOString();
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'returnedBy')) {
          merged.returnedBy = req.actor.id;
          merged.returnedAt = new Date().toISOString();
        }
      }
      if (name === 'periodicArchives') {
        delete merged.archivePolicySnapshot;
        if (previousRecord.archivePolicySnapshot) {
          merged.archivePolicySnapshot = previousRecord.archivePolicySnapshot;
        } else if (previousRecord.status !== 'submitted' && merged.status === 'submitted') {
          merged.archivePolicySnapshot = _archiveSnapshotForActor(db, req.actor, merged.submittedAt, merged);
        }
      }
      let relatedWorkgroupUpdate = null;
      let taskforceScopeFilled = false;
      if (name === 'taskforces') {
        const current = JSON.parse(existing.data);
        if (!_assertWorkflowBlockEnabled(db, req.actor, 'taskforce')
          && TASKFORCE_TERMINAL_STATUSES.includes(current.status)) {
          return res.status(409).json({ error: workflowBlockDisabledMsg('taskforce') });
        }
        if (req.actor.role !== 'org-commissioner' && req.actor.role !== 'secretary' && req.actor.role !== 'deputy-secretary') {
          return res.status(403).json({ error: '无权限：当前角色不能管理该工作组' });
        }
        const scopePatchDeny = taskforceScopePatchDeny(db, req.actor, current, req.body || {});
        if (scopePatchDeny) return res.status(400).json({ error: scopePatchDeny });
        taskforceScopeFilled = !current.organizingScope && !!req.body?.organizingScope;
        if (taskforceScopeFilled) {
          Object.assign(merged, {
            scopeFilledBy: req.actor.id,
            scopeFilledAt: new Date().toISOString(),
          });
          delete merged.legacyScope;
        }
        if (req.body?.status !== undefined && !isTaskforceStatus(req.body.status)) {
          return res.status(400).json({ error: '专班状态无效' });
        }
        if (req.body?.status && req.body.status !== current.status && TASKFORCE_TERMINAL_STATUSES.includes(req.body.status)) {
          return res.status(409).json({ error: '工作组结束状态不能通过通用更新变更；请走工作组收尾接口或已排入的表决结论' });
        }
        if ((current.branchId || DEFAULT_BRANCH_ID) !== (req.actor.branchId || DEFAULT_BRANCH_ID) || (req.body && req.body.branchId && req.body.branchId !== current.branchId)) {
          return res.status(403).json({ error: '无权限：不能跨支部更新工作组' });
        }
        if (req.body && (req.body.members !== undefined || req.body.activityId !== undefined || req.body.branchId !== undefined)) {
          return res.status(400).json({ error: '成员与活动关联请使用工作组语义接口；支部归属创建后不可修改' });
        }
      }
      if (name === 'attendances') {
        const current = JSON.parse(existing.data);
        const next = { ...current, ...(req.body || {}), id };
        const activityRow = db.prepare('SELECT data FROM activities WHERE id = ?').get(next.activityId);
        if (_disabledActivityHistoryReadOnly(db, activityRow ? JSON.parse(activityRow.data) : null)) {
          return res.status(409).json({ error: '本支部已停用活动组织能力；已结束活动的考勤只读保留' });
        }
        // 2026-10-22（第八轮 2.8）：确认与上传留痕分离——只改确认字段时按确认权放行，
        // 确认人一律取会话（不采信客户端自述），recordedBy 保持原值。
        const wantsConfirm = !!req.body && ['confirmed', 'confirmedBy', 'confirmedAt']
          .some((key) => Object.prototype.hasOwnProperty.call(req.body, key));
        const confirmAt = new Date().toISOString();
        const proposed = wantsConfirm
          ? { ...current, ...(req.body || {}), confirmed: true, confirmedBy: req.actor.id, confirmedAt: confirmAt }
          : next;
        if (isAttendanceConfirmOnlyChange(current, proposed)) {
          const confirmDeny = attendanceConfirmDeny(db, req.actor, current, proposed);
          if (confirmDeny) return res.status(confirmDeny.status).json({ error: confirmDeny.error });
          const at = confirmAt;
          const confirmPatch = {
            confirmed: true,
            confirmedBy: req.actor.id,
            confirmedAt: at,
            updatedBy: req.actor.id,
            updatedAt: at,
          };
          req.body = { ...current, ...confirmPatch };
          Object.assign(merged, confirmPatch);
        } else {
          const deny = attendanceWriteDeny(db, req.actor, next);
          if (deny) return res.status(deny.status).json({ error: deny.error });
          const duplicate = db.prepare('SELECT id, data FROM attendances').all().map((r) => ({ id: r.id, ...JSON.parse(r.data) }))
            .find((r) => r.id !== id && r.activityId === next.activityId && r.personId === next.personId);
          if (duplicate) return res.status(409).json({ error: '同一活动与人员只能有一条考勤记录', id: duplicate.id });
          if (next.recordedBy !== current.recordedBy && req.actor.role !== 'secretary' && req.actor.role !== 'deputy-secretary' && req.actor.role !== 'disc-commissioner') {
            return res.status(403).json({ error: '无权限：不能伪造考勤记录人' });
          }
          req.body = { ...next, recordedBy: current.recordedBy, updatedBy: req.actor.id, updatedAt: new Date().toISOString() };
        }
      }
      if (name === 'taskforces' && (merged.name !== JSON.parse(existing.data).name || merged.status !== JSON.parse(existing.data).status || taskforceScopeFilled)) {
        const workgroup = db.prepare('SELECT data FROM workgroups WHERE id = ?').get(merged.workgroupId || workgroupIdFor('taskforce', id));
        if (workgroup) {
          const currentGroup = JSON.parse(workgroup.data);
          relatedWorkgroupUpdate = {
            ...currentGroup, name: merged.name || currentGroup.name,
            status: workgroupStatusForTaskforce(merged.status || currentGroup.status),
            ...(taskforceScopeFilled ? {
              organizingScope: merged.organizingScope,
              hostGroupId: merged.organizingScope === ACTIVITY_SCOPES.PARTY_GROUP ? (merged.hostGroupId || null) : null,
              migrationState: 'ready',
            } : {}),
            updatedBy: req.actor.id, updatedAt: new Date().toISOString(),
          };
        }
      }
      if (name === 'activities' && req.body && Object.prototype.hasOwnProperty.call(req.body, 'branchId')
        && req.body.branchId !== (JSON.parse(existing.data).branchId || DEFAULT_BRANCH_ID)) {
        return res.status(403).json({ error: '活动的支部归属创建后不可修改' });
      }
      if (name === 'activities') {
        const agendaCheck = validateAgendaStructure(merged.agenda);
        if (!agendaCheck.ok) return res.status(400).json({ error: agendaCheck.error });
        if (legacyHostGroupCompleted) delete merged.legacyHostGroup;
        // R9 Task 4.3：活动改名 / 组织落点 / 招募范围 / 归档状态统一同步到活动工作组。
        relatedWorkgroupUpdate = activityWorkgroupUpdate(db, merged, req.actor.id);
        // 历史「待补承办组」补选完成后，工作组迁移态同步转 ready（其余编辑保留既有迁移态）。
        if (relatedWorkgroupUpdate && legacyHostGroupCompleted) relatedWorkgroupUpdate.migrationState = 'ready';
      } const patchInvalid = validateResourceWrite(name, req.body, 'patch'); if (patchInvalid) return res.status(422).json({ error: patchInvalid }); const rowVersionDeny = ['actSubRecords', 'tfSubRecords'].includes(name) ? null : _assertRowVersion(previousRecord, req); if (rowVersionDeny) return res.status(rowVersionDeny.status).json(rowVersionDeny.body); merged.updatedAt = new Date().toISOString(); // T12：通用写口字段校验（既有语义校验之后；失败不落库）／Task 8：写路径统一盖 updatedAt／批次 564 Task 16：If-Match 置于全部业务门之后（越权仍得 403 / 400，不因缺版本头改判）
      const save = db.transaction(() => {
        db.prepare(`INSERT OR REPLACE INTO ${table} (id, data) VALUES (?, ?)`).run(id, JSON.stringify(merged));
        if (relatedWorkgroupUpdate) {
          db.prepare('INSERT OR REPLACE INTO workgroups (id, data) VALUES (?, ?)')
            .run(relatedWorkgroupUpdate.id, JSON.stringify(relatedWorkgroupUpdate));
          bumpCollectionVersion(db, 'workgroups');
        }
        bumpCollectionVersion(db, name);
      });
      save();
      if (name === 'activities' || name === 'taskforces') rebuildShadowTables(db);
      res.json(stripPasswordHash(merged));
    });

    // 删除
    router.delete(`/${name}/:id`, writeAuth, (req, res) => {
      // P1-26 / v12：committee_broadcasts 已停止写入，存量只读（不删历史）。
      if (name === 'committeeBroadcasts') {
        return res.status(409).json({ error: '支委广播已停止写入（存量只读保留）' });
      }
      // R4-D04：历史考察（缺工作组键）只读——删除给出明确原因，不走「万金油」403。
      if (name === 'inspections') {
        const current = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(String(req.params.id));
        if (current) {
          const keyDeny = _inspectionSourceKeyDeny(JSON.parse(current.data));
          if (keyDeny) return res.status(403).json({ error: keyDeny });
        }
      }
      if (!_assertResourceWrite(req.actor, name, 'delete', null, req.params.id, db)) {
        return res.status(403).json({ error: _writeDenyMsg(name) });
      }
      if (['actSubRecords', 'tfSubRecords'].includes(name)) {
        return res.status(403).json({ error: '聚合子记录根节点不可物理删除' });
      }
      if (name === 'signups') {
        return res.status(409).json({ error: '报名记录须保留；请通过本人撤回、取消或作废流程留痕，不得物理删除' });
      }
      if (!['users', 'branches', 'actSubRecords', 'tfSubRecords'].includes(name)) {
        const existing = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(req.params.id);
        if (existing) {
          const scopeDeny = recordBranchWriteDeny(db, name, JSON.parse(existing.data), req.actor, { requireBranch: false });
          if (scopeDeny) return res.status(403).json({ error: scopeDeny });
        }
      }
      // 活动写门：删除同样受限（防普通成员清库）
      if (name === 'activities') {
        const actRow = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(req.params.id);
        const activity = actRow ? JSON.parse(actRow.data) : null;
        if (activity && !_assertCapabilityPackageEnabled(db, { ...req.actor, branchId: activity.branchId || req.actor.branchId }, 'activity-organization')) {
          return res.status(409).json({ error: '本支部已停用活动组织能力；活动记录与历史关联数据须保留' });
        }
        if (activity && !_assertActivityBlockEnabled(db, req.actor, activity.type)) {
          return res.status(409).json({ error: '该能力包已停用：在办活动可继续办结，活动记录与历史关联数据须保留' });
        }
        if (activity && !assertCommitteeMeetingWrite(req.actor, activity)) {
          return res.status(403).json({ error: COMMITTEE_MEETING_DENY_MSG });
        }
        if (activity && (!_assertActivityWrite(req.actor, activity.type)
          || !activityOperationAllowed(db, req.actor, activity, 'activity.delete'))) {
          return res.status(403).json({ error: ACTIVITY_WRITE_DENY_MSG });
        }
        const id = req.params.id;
        const remove = deleteActivityCascade(db, id);
        if (!remove.found) return res.status(404).json({ error: 'not found' });
        rebuildShadowTables(db);
        for (const filePath of remove.filePaths) deleteUploadedFile(filePath);
        return res.status(200).json({ id, versions: remove.versions });
      }
      if (name === 'attendances') {
        const current = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(req.params.id);
        if (current) {
          const attendance = JSON.parse(current.data);
          const activityRow = db.prepare('SELECT data FROM activities WHERE id = ?').get(attendance.activityId);
          if (_disabledActivityHistoryReadOnly(db, activityRow ? JSON.parse(activityRow.data) : null)) {
            return res.status(409).json({ error: '本支部已停用活动组织能力；已结束活动的考勤只读保留' });
          }
        }
      }
      if (name === 'taskforces') {
        const found = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(req.params.id);
        if (!found) return res.status(404).json({ error: 'not found' });
        return res.status(409).json({ error: '工作组记录及关联历史须保留；请使用撤销并留痕，不能物理删除' });
      }
      // 文件类资源（支部文件/文件空间记录/图片记录/档案归档）：删除记录前联动删除已上传的物理文件
      // （支书 2026-08-18 裁决「连物理文件一起删」；T-304 D 档扩展至文件空间/图片记录；
      //   B-499-8 补 archive_records 单删联动，杜绝孤儿文件）
      if (name === 'branchDocs' || name === 'fileSpaceRecords' || name === 'imageRecords' || name === 'archiveRecords') {
        const existing = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(req.params.id);
        if (existing) {
          const doc = JSON.parse(existing.data);
          if (doc.filePath) {
            // 归档记录可能与文件空间/图片记录共用同一物理文件：仍有他处引用时保留文件。
            const stillReferenced = name === 'archiveRecords'
              && ['branch_docs', 'file_space_records', 'image_records']
                .some((refTable) => db.prepare(`SELECT data FROM ${refTable}`).all()
                  .some((row) => JSON.parse(row.data).filePath === doc.filePath));
            if (!stillReferenced) deleteUploadedFile(doc.filePath);
          }
        }
      }
      const info = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
      if (info.changes === 0) return res.status(404).json({ error: 'not found' });
      bumpCollectionVersion(db, name);
      res.status(204).end();
    });
  }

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
  router.get('/bootstrap', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const out = {};
    for (const [name, table] of Object.entries(RESOURCE_TABLES)) {
      out[name] = _resourceRowsForActor(db, name, table, req.actor, req.query.branchId);
    }
    out.viewContext = viewContextForRequest(db, req); res.json(out);
  });

  // 全量快照写穿透：认证后整表替换（data-adapter persist() 的落库目标）。**P0-1（2026-09-23）**：
  // ① 逐集合乐观锁——payload._versions（集合名→基线版本）与服务端 collection_versions 比对，不一致 ⇒ **409 + conflicts**（不覆盖）；**payload 里出现但 `_versions` 里没有的集合 ⇒ 整批 428（不再无条件写）**。② 全部集合替换 + 版本 +1 在**同一事务**内（要么全成、要么全不动）；带 `_versions` ⇒ 200 + `{versions}`，未带（且 payload 无集合）⇒ 204。
  // 2026-09-01：支持 gzip 压缩体（前端 CompressionStream 压缩，规避大 payload 传输限制）；兼容未压缩 JSON（server-base.test.mjs 等直连用例；批次 48 由 snapshot.test.js 等五件合并而来）。
  router.post('/snapshot', requireAuth(db), (req, res) => {
    let payload = req.body; if (Buffer.isBuffer(req.body) && req.body.length > SNAPSHOT_GUNZIP_MAX_BYTES) return res.status(413).json({ error: '快照请求体解压后超过 20MB 上限，已拒绝' }); // B-552-4：解析层可能已 inflate ⇒ 路由再按解压后字节数判一次（20MB）
    try {
      if (req.headers['content-encoding'] === 'gzip') {
        try {
          payload = JSON.parse(gunzipSync(req.body, { maxOutputLength: SNAPSHOT_GUNZIP_MAX_BYTES }).toString('utf8'));
        } catch (e) {
          if (e && e.code === 'ERR_BUFFER_TOO_LARGE') return res.status(413).json({ error: '快照请求体解压后超过 20MB 上限，已拒绝' }); // B-552-4
          // 沙箱代理（TRAE）会自动解压 gzip 请求体但保留 Content-Encoding 头：服务器收到的是已解压 JSON，gunzip 必然失败 → 回退直接 parse。
          payload = JSON.parse(req.body.toString('utf8'));
        }
      } else if (Buffer.isBuffer(req.body)) {
        payload = JSON.parse(req.body.toString('utf8'));
      }
    } catch (e) {
      return res.status(400).json({ error: '快照 payload 解析失败：' + e.message });
    }
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: '快照 payload 必须是 JSON 对象' });
    }
    const aliasResult = _normalizeSnapshotAliases(payload);
    if (aliasResult.error) return res.status(400).json({ error: aliasResult.error });
    payload = aliasResult.payload;
    if (Array.isArray(payload.signups)) {
      const signupResult = signupSnapshotDeny(db, payload.signups, req.actor);
      if (signupResult.error) return res.status(403).json({ error: signupResult.error });
      payload = { ...payload, signups: signupResult.rows };
    }
    // 请求级表读取器：本批写门的跨集合关联（activities / workgroups / users …）只读一次，逐行复用 Map。
    const read = createTableReader(db);
    const branchWriteDeny = scopedSnapshotWriteDeny(db, payload, req.actor, read);
    if (branchWriteDeny) return res.status(403).json({ error: branchWriteDeny });
    const snapshotWrites = _retainRowScopedSnapshotRows(db, _retainUngatedSnapshotRows(
      db,
      mergeScopedSnapshotWrites(db, _snapshotWrites(payload), req.actor, read),
      req.actor,
      read,
    ), req.actor, read);
    const validationPayload = { ...payload };
    for (const write of snapshotWrites) validationPayload[write.name] = write.rows;
    const scopeDeny = snapshotScopeDeny(db, validationPayload, req.actor, read);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    // R4-B01/F02：逐集合复算资源写门（notices / partyGroups / memberFlows / 文件元数据 + 无门集合的支部归属）
    const writeGateDeny = _snapshotResourceWriteGateDeny(db, snapshotWrites, req.actor, read);
    if (writeGateDeny) return res.status(403).json({ error: writeGateDeny });
    const snapshotDeny = _snapshotActivityApprovalGateDeny(db, validationPayload, req.actor, read) || _snapshotNoticeMessageGateDeny(db, validationPayload, req.actor, read);
    if (snapshotDeny) return res.status(403).json({ error: snapshotDeny });
    const baseVersions = _snapshotBaseVersions(payload);
    const missing = _snapshotMissingVersions(payload, baseVersions); if (missing.length) return res.status(428).json({ error: '快照被拒：payload 里的集合未随 `_versions` 给出基线版本（见本文件末「快照写穿的集合版本号协议」）', missingVersions: missing });
    if (baseVersions) { const conflicts = _snapshotVersionConflicts(db, payload, baseVersions, resolveVersionBranchId(req.actor, req.query.branchId)); if (conflicts.length) { recordSnapshotConflicts(db, conflicts); return res.status(409).json({ error: '数据已被他人更新，本次写入未生效（版本冲突，请刷新后重试）', conflicts }); } }
    const writes = _forceInspectionRecorders(db, snapshotWrites, req.actor, read);
    _freezeArchiveSnapshots(db, writes, req.actor);
    const workgroupUpdates = [
      ...taskforceStatusWorkgroups(db, validationPayload, req.actor, read),
      ...approvedTaskforceDissolutionWorkgroups(db, validationPayload, req.actor, read),
      // R9 Task 4.3：活动改名 / 组织落点变化 / 归档随快照写穿同步到活动工作组（前端编辑走 persist 快照）
      ...activityWorkgroupSyncUpdates(db, validationPayload, req.actor, read),
    ];
    const nextVersions = replaceCollectionsAtomic(db, writes, { workgroups: workgroupUpdates, branchId: resolveVersionBranchId(req.actor, req.query.branchId) });
    return baseVersions ? res.json({ versions: nextVersions }) : res.status(204).end();
  });

  // ── L2 支部工作流模块配置（2026-09-03 支书裁定：支部自治/支书操作/核心固定）────────
  // 支书/副支书管理本支部 modules、blocks 与 capabilityPackages；党委维护目录/模板，不代支部选配。
  // 党委组织员仍可管理组织档案、分工与制度参数；本端点不触碰顶层治理字段（name/type/secretaryId/status）。
  // 2026-09-06 换组织向导（支书 R4）：白名单扩 config.headerTitle/desc/themePreset（组织档案域，
  // 仍在 config 内、非治理字段）；配置变更统一追加 config.configChangeHistory（by/at/what/from/to）。
  // 2026-09-09 副书同权（支书批）：config 写权扩展本副支书（deputy-secretary 且归属该支部）——同现任支书。
  router.patch('/branches/:id/config', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!actor) return res.status(401).json({ error: '未登录' });
    const row = db.prepare('SELECT data FROM branches WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: '支部不存在' });
    const branch = JSON.parse(row.data);

    const isStaff = actor.role === 'party-staff';
    const isSecretary = !!branch.secretaryId && actor.id === branch.secretaryId;
    const isDeputyHere = actor.role === 'deputy-secretary' && (actor.branchId || DEFAULT_BRANCH_ID) === branch.id;
    // 批4（2026-09-09 支书批「域参数」）：域负责人（本支部纪检/组织/组长）仅可写自己域节 policyOverrides，
    //   与前端 branch.js::POLICY_SECTION_BY_DOMAIN_ROLE 同口径——一域可辖多节（2026-09-27 支书「补入口」批）。
    const DOMAIN_SECTIONS_BY_ROLE = policySectionsByRole();
    let domainSections = [];
    if (!isStaff && !isSecretary && !isDeputyHere && (actor.branchId || DEFAULT_BRANCH_ID) === branch.id) {
      domainSections = DOMAIN_SECTIONS_BY_ROLE[actor.role] || [];
    }
    const fullRights = isStaff || isSecretary || isDeputyHere;
    // 副支书操作权（2026-11-20 批次 579）：branchConfig 被支部参数关闭时，副支书不得改支部配置。
    if (isDeputyHere && !deputyActionAllowed(db, actor, 'branchConfig')) {
      return res.status(403).json({ error: deputyActionDenyReason('branchConfig') });
    }
    if (!fullRights && !domainSections.length) {
      return res.status(403).json({ error: '无权限：仅本支部现任支书/副支书或党委组织员可配置（域负责人仅可改本域参数）' });
    }

    const cfg = req.body?.config;
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
      return res.status(400).json({ error: 'body.config 须为对象' });
    }
    const hasModules = Object.prototype.hasOwnProperty.call(cfg, 'modules');
    const hasBlocks = Object.prototype.hasOwnProperty.call(cfg, 'blocks');
    const hasWorkforce = Object.prototype.hasOwnProperty.call(cfg, 'workforce');
    const hasOrg = ['headerTitle', 'desc', 'themePreset'].some(k => Object.prototype.hasOwnProperty.call(cfg, k));
    const hasPolicy = Object.prototype.hasOwnProperty.call(cfg, 'policyOverrides');
    const hasCapabilityPackages = Object.prototype.hasOwnProperty.call(cfg, 'capabilityPackages');
    if (!hasModules && !hasBlocks && !hasWorkforce && !hasOrg && !hasPolicy && !hasCapabilityPackages) {
      return res.status(400).json({ error: '至少提供 config.modules / config.blocks / config.capabilityPackages / config.workforce / 组织档案字段(headerTitle/desc/themePreset) / policyOverrides 之一' });
    }
    // 2026-10-21 批次 501（D-825，支书裁「党委就是管理后台」）：**推翻批次 448 的写门**——
    //   党委可代支部配置 modules / blocks / capabilityPackages（留痕行带 `byRole`，见下方 history）；
    //   支部（支书 / 副支书）仍可自行修改、后写覆盖。未选支部时仍按 branchScope 拒绝（不回落 br-b1）。
    // 域负责人（无全量权）只允许 policyOverrides 且仅自己域节
    if (!fullRights && (hasModules || hasBlocks || hasWorkforce || hasOrg || hasCapabilityPackages || !hasPolicy)) {
      return res.status(403).json({ error: '无权限：域负责人仅可配置本域参数（config.policyOverrides）' });
    }
    const prevConfig = { ...(branch.config || {}) }; const configVersionDeny = _assertRowVersion(branch, req); if (configVersionDeny) return res.status(configVersionDeny.status).json(configVersionDeny.body); // 批次 564 Task 16：配置行走同一把锁（缺 If-Match ⇒ 428，过期 ⇒ 409＋latest）
    const nextConfig = { ...prevConfig };
    if (hasModules) {
      const m = cfg.modules;
      if (m === null) {
        nextConfig.modules = null; // 恢复默认（全开 + 注册顺序）
      } else if (!m || typeof m !== 'object' || Array.isArray(m)) {
        return res.status(400).json({ error: 'config.modules 须为对象 { hiddenTabIds, tabOrder } 或 null' });
      } else {
        nextConfig.modules = sanitizeConfigModules(m); // 净化唯一实现 = docs/src/services/branch/config-clean.js（与前端 branch.js 同源）
      }
    }
    if (hasBlocks) {
      const b = cfg.blocks;
      if (b === null) {
        nextConfig.blocks = null; // 恢复默认（产出块/工作流块全开 + 注册顺序）
      } else if (!b || typeof b !== 'object' || Array.isArray(b) || (!b.outputBlocks && !b.workflowBlocks)) {
        return res.status(400).json({ error: 'config.blocks 须为对象 { outputBlocks?, workflowBlocks? }（至少其一）或 null' });
      } else {
        nextConfig.blocks = sanitizeConfigBlocks(b); // 净化唯一实现 = docs/src/services/branch/config-clean.js（与前端 branch.js 同源）
      }
    }
    if (hasWorkforce) {
      const wf = cfg.workforce;
      if (wf === null) {
        nextConfig.workforce = null; // 恢复默认缺省分工（SOP 责任人列）
      } else if (!wf || typeof wf !== 'object' || Array.isArray(wf)) {
        return res.status(400).json({ error: 'config.workforce 须为对象 { moduleId: { ownerType, ownerId } } 或 null' });
      } else {
        nextConfig.workforce = sanitizeConfigWorkforce(wf); // 净化唯一实现 = docs/src/services/branch/config-clean.js（与前端 branch.js 同源）
      }
    }
    if (hasCapabilityPackages) {
      const requested = cfg.capabilityPackages;
      if (requested === null) {
        nextConfig.capabilityPackages = null;
      } else if (!requested || typeof requested !== 'object' || Array.isArray(requested)
        || requested.schemaVersion !== 1 || !requested.packages || typeof requested.packages !== 'object' || Array.isArray(requested.packages)) {
        return res.status(400).json({ error: 'config.capabilityPackages 须为 { schemaVersion: 1, packages: {...} } 或 null' });
      } else {
        const current = prevConfig.capabilityPackages?.packages || {};
        const incoming = {};
        for (const [id, selection] of Object.entries(requested.packages)) {
          const definition = CAPABILITY_PACKAGE_BY_ID.get(id);
          if (!definition || !selection || typeof selection !== 'object' || Array.isArray(selection)
            || selection.version !== definition.version || typeof selection.enabled !== 'boolean') {
            return res.status(400).json({ error: `业务能力包选择无效：${id}` });
          }
          if (!selection.enabled && !['optional', 'local'].includes(definition.applicability)) {
            return res.status(400).json({ error: `「${definition.name}」不是可由支部关闭的能力包` });
          }
          incoming[id] = selection.enabled === current[id]?.enabled && selection.version === current[id]?.version
            ? current[id]
            : { version: definition.version, enabled: selection.enabled, updatedBy: actor.id, updatedAt: new Date().toISOString() };
        }
        const merged = { ...current, ...incoming };
        for (const [id, selection] of Object.entries(merged)) {
          const definition = CAPABILITY_PACKAGE_BY_ID.get(id);
          if (selection.enabled && (definition?.dependencies || []).some((dependency) => merged[dependency]?.enabled === false)) {
            return res.status(409).json({ error: `「${definition.name}」依赖的能力包已停用` });
          }
        }
        nextConfig.capabilityPackages = { schemaVersion: 1, packages: merged };
      }
    }
    if (hasOrg) {
      // 组织档案域（headerTitle/desc/themePreset）：净化单一实现 = config-clean sanitizeConfigOrg
      const orgClean = sanitizeConfigOrg(cfg);
      if (Object.prototype.hasOwnProperty.call(orgClean, 'headerTitle')) nextConfig.headerTitle = orgClean.headerTitle;
      if (Object.prototype.hasOwnProperty.call(orgClean, 'desc')) nextConfig.desc = orgClean.desc;
      if (Object.prototype.hasOwnProperty.call(orgClean, 'themePreset')) nextConfig.themePreset = orgClean.themePreset;
      // headerTitle 不允许清空（空串净化时被丢弃）→ 写空回退支部名
      if (nextConfig.headerTitle === undefined && cfg.headerTitle !== undefined) nextConfig.headerTitle = branch.name || '';
    }
    if (hasPolicy) {
      // 批4 域参数：与前端 branch.js savePolicyOverrides 同语义（节=null 删除该节覆盖；净化唯一实现 =
      // config-clean sanitizeConfigPolicyOverrides；白名单节校验 POLICY_OVERRIDE_SECTIONS）。
      const p = cfg.policyOverrides;
      const prevPo = (prevConfig.policyOverrides && typeof prevConfig.policyOverrides === 'object' && !Array.isArray(prevConfig.policyOverrides))
        ? JSON.parse(JSON.stringify(prevConfig.policyOverrides))
        : {};
      const nextPo = { ...prevPo };
      if (!fullRights) {
        // 域负责人：只允许声明自己域节（一域可辖多节；null=恢复该域默认）
        if (p === null || p === undefined || typeof p !== 'object' || Array.isArray(p)
          || !Object.keys(p).some(k => domainSections.includes(k))
          || Object.keys(p).some(k => !domainSections.includes(k))) {
          return res.status(400).json({ error: `域负责人仅可配置本域参数（policyOverrides.${domainSections.join(' / ')}，或置 null 恢复该域默认）` });
        }
      }
      if (p === null) {
        nextConfig.policyOverrides = null; // 全量恢复默认（仅支书/副支书/党委）
      } else if (typeof p !== 'object' || Array.isArray(p)) {
        return res.status(400).json({ error: 'config.policyOverrides 须为对象（节 → 值/null）或 null' });
      } else {
        for (const sec of Object.keys(p)) {
          if (!POLICY_OVERRIDE_SECTIONS.includes(sec)) continue; // 白名单外节忽略
          if (!fullRights && !domainSections.includes(sec)) continue; // 域负责人收窄（前述 400 已兜底）
          if (p[sec] === null) {
            if (Object.prototype.hasOwnProperty.call(nextPo, sec)) delete nextPo[sec];
            continue;
          }
          const clean = sanitizeConfigPolicyOverrides({ [sec]: p[sec] });
          if (!clean || !clean[sec]) continue; // 全非法/空 → 该节不写
          nextPo[sec] = clean[sec];
        }
        nextConfig.policyOverrides = Object.keys(nextPo).length ? nextPo : null;
      }
      const oldArchiveUnit = prevPo.archive?.periodic?.unit || POLICY_DEFAULTS.archive.periodic.unit;
      const nextArchiveUnit = nextConfig.policyOverrides?.archive?.periodic?.unit || POLICY_DEFAULTS.archive.periodic.unit;
      const previousVersion = Math.max(1, Number(prevConfig.periodicArchiveVersion) || 1);
      nextConfig.periodicArchiveVersion = oldArchiveUnit === nextArchiveUnit ? previousVersion : previousVersion + 1;
    }

    // 配置变更留痕（2026-09-06 支书 R4：即时生效 + 留痕；低频可回滚，不设审批闸）
    // 逐键 diff prevConfig → nextConfig，有实质变化才追加 {by,at,what,from,to,why?}；空变化不产生冗余条目。
    // 2026-09-09 审计内核：body.why=依据/出处（可选，来源页回填如 REVIEW_QUEUE 附录编号）落到留痕行；
    // 历史保留最近 CONFIG_HISTORY_MAX 条（追加即裁剪最早）。
    const whyRaw = req.body && req.body.why;
    const why = typeof whyRaw === 'string' && whyRaw.trim() ? whyRaw.trim() : undefined;
    const history = Array.isArray(prevConfig.configChangeHistory) ? [...prevConfig.configChangeHistory] : [];
    const at = new Date().toISOString();
    const jsonEq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    for (const k of CONFIG_ROLLBACK_KEYS) {
      if (!jsonEq(prevConfig[k], nextConfig[k])) {
        const row = { by: actor.id, byRole: actor.role || null, at, what: k, from: prevConfig[k] ?? null, to: nextConfig[k] ?? null };
        if (why !== undefined) row.why = why;
        history.push(row);
      }
    }
    nextConfig.configChangeHistory = history.length > CONFIG_HISTORY_MAX ? history.slice(-CONFIG_HISTORY_MAX) : history;

    branch.config = nextConfig; branch.updatedAt = new Date().toISOString(); // 批次 564 Task 16：配置写推进版本戳（否则 If-Match 永远拦不住第二次并发写）
    db.prepare('UPDATE branches SET data = ? WHERE id = ?').run(JSON.stringify(branch), branch.id);
    bumpCollectionVersion(db, 'branches');
    res.json(branch);
  });

  // ── 配置单键回滚（2026-09-09 支书批「审计内核」B2：与前端 branch.js rollbackBranchConfig 同源）────────
  // PATCH /branches/:id/config/rollback —— body：{ targetEntryAt?, index?, why? }（定位二选一；
  // targetEntryAt=留痕条目 at；index=历史数组序号 0 起）。语义：定位一条单键变更 → 将其 to→from
  // 写回该配置键（跨键不动）→ 追加 { what:'rollback', from:回滚前该键现值, to:回滚值, by, why? } → 裁剪至上限。
  // 角色门（与 PATCH /branches/:id/config 同口径）：party-staff / 本支部现任支书 / 本副支书（同支部）。
  router.patch('/branches/:id/config/rollback', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!actor) return res.status(401).json({ error: '未登录' });
    const row = db.prepare('SELECT data FROM branches WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: '支部不存在' });
    const branch = JSON.parse(row.data);
    const isStaff = actor.role === 'party-staff';
    const isSecretary = !!branch.secretaryId && actor.id === branch.secretaryId;
    const isDeputyHere = actor.role === 'deputy-secretary' && (actor.branchId || DEFAULT_BRANCH_ID) === branch.id;
    if (isDeputyHere && !deputyActionAllowed(db, actor, 'branchConfig')) {
      return res.status(403).json({ error: deputyActionDenyReason('branchConfig') });
    }
    if (!(isStaff || isSecretary || isDeputyHere)) {
      return res.status(403).json({ error: '无权限：仅本支部现任支书/副支书或党委组织员可回滚配置' });
    }
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const history = Array.isArray(branch.config && branch.config.configChangeHistory)
      ? [...branch.config.configChangeHistory]
      : [];
    let entry = null;
    if (typeof body.targetEntryAt === 'string' && body.targetEntryAt) {
      entry = history.find((e) => e && e.at === body.targetEntryAt) || null;
    } else if (Number.isInteger(body.index) && body.index >= 0 && body.index < history.length) {
      entry = history[body.index];
    }
    if (!entry) {
      return res.status(400).json({ error: '未找到该条变更记录（须提供 targetEntryAt 或 index）' });
    }
    // 2026-10-22 批次 501（`D-825`）：党委即管理后台，代配置含回滚——原「党委不能回滚 modules/blocks」随写门一并撤销；
    //   留痕（含回滚行）仍逐条追加，支部可再行覆盖。
    if (!CONFIG_ROLLBACK_KEYS.includes(entry.what)) {
      return res.status(400).json({ error: `该条为「${entry.what}」留痕（跨键/聚合/回滚），不支持单键回滚` });
    }
    const revert = entry.from === undefined ? null : entry.from;
    const liveVal = (branch.config || {})[entry.what] ?? null; // 回滚前该键实际现值（留痕 from 口径）
    const at = new Date().toISOString();
    const whyRaw = body.why;
    const why = typeof whyRaw === 'string' && whyRaw.trim() ? whyRaw.trim() : undefined;
    const rbRow = { by: actor.id, at, what: CONFIG_ROLLBACK_WHAT, from: liveVal, to: revert ?? null };
    if (why !== undefined) rbRow.why = why;
    history.push(rbRow);
    const nextConfig = {
      ...(branch.config || {}),
      [entry.what]: revert,
      configChangeHistory: history.length > CONFIG_HISTORY_MAX ? history.slice(-CONFIG_HISTORY_MAX) : history,
    };
    branch.config = nextConfig; branch.updatedAt = new Date().toISOString(); // 批次 564 Task 16：回滚同属配置写，推进版本戳（不让回滚成为绕过 If-Match 的后门）
    db.prepare('UPDATE branches SET data = ? WHERE id = ?').run(JSON.stringify(branch), branch.id);
    bumpCollectionVersion(db, 'branches');
    res.json(branch);
  });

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
    const issueVersionDeny = _assertRowVersion(issue, req); if (issueVersionDeny) return res.status(issueVersionDeny.status).json(issueVersionDeny.body); // 批次 564 Task 16：处置行走同一把锁（支部门之后判，越权仍得 403）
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
  router.get('/snapshot/versions', requireAuth(db), (req, res) => {
    const versions = _allCollectionVersions(db, resolveVersionBranchId(req.actor, req.query.branchId));
    res.json({ versions: { ...versions, weeklyReports: versions.periodicArchives } });
  }); registerExtraSemanticRoutes(router, db); registerTodoGroupRoutes(router, db); // P0-1 集合版本基线查询（前端 init() 取基线；返回全集，未出现过的集合＝0）；2026-09-24 批次 169 追加申诉/未读/审计三组语义端点（函数体置文件末，保上文行号）
  return router;
}

/** 活动物理删除事务：级联清理业务记录、附件引用与子记录聚合键，并推进快照集合版本。
 *  D-876（2026-11-15 支书裁定）：报名与表决属历史留痕，不随活动物理删除——在同一事务内
 *  给每行写 `activitySnapshot`（标题 / 日期 / 类型 / 场景 / 删除时间）；匿名表决只加快照。 */
function deleteActivityCascade(db, id) {
  return db.transaction(() => {
    const existingRow = db.prepare('SELECT data FROM activities WHERE id = ?').get(id);
    if (!existingRow) return { found: false, versions: {}, filePaths: [] };
    const existing = JSON.parse(existingRow.data);
    const deletedAt = new Date().toISOString();
    db.prepare('DELETE FROM activities WHERE id = ?').run(id);

    const changed = new Set(['activities']);
    const filePaths = new Set();
    const deleteMatching = (tableName, collection, predicate) => {
      let count = 0;
      for (const row of db.prepare(`SELECT id, data FROM ${tableName}`).all()) {
        const data = JSON.parse(row.data);
        if (!predicate(data)) continue;
        if (data.filePath) filePaths.add(data.filePath);
        db.prepare(`DELETE FROM ${tableName} WHERE id = ?`).run(row.id);
        count++;
      }
      if (count && collection) changed.add(collection);
    };
    // 保留型子记录（D-876）：只补活动快照，不动其它字段；匿名表决仍不写 personId→选项映射。
    const stampActivitySnapshot = (tableName, collection, predicate) => {
      const snapshot = {
        id: existing.id ?? id,
        title: existing.title ?? null,
        date: existing.date ?? null,
        type: existing.type ?? null,
        scenarioId: existing.scenarioId ?? null,
        deletedAt,
      };
      let count = 0;
      for (const row of db.prepare(`SELECT id, data FROM ${tableName}`).all()) {
        const data = JSON.parse(row.data);
        if (!predicate(data)) continue;
        db.prepare(`UPDATE ${tableName} SET data = ? WHERE id = ?`)
          .run(JSON.stringify({ ...data, activitySnapshot: snapshot }), row.id);
        count++;
      }
      if (count && collection) changed.add(collection);
    };

    for (const [tableName, collection] of [
      ['tasks', 'tasks'], ['attendances', 'attendances'], ['inspections', 'inspections'],
      ['assignments', 'assignments'], ['activity_reviews', 'activityReviews'], ['makeup_tasks', 'makeupTasks'],
    ]) deleteMatching(tableName, collection, (row) => row.activityId === id);
    stampActivitySnapshot('signups', 'signups', (row) => row.sourceType === 'activity' && row.sourceId === id);
    deleteMatching('notices', 'notices', (row) => row.targetType === 'activity' && row.targetId === id);
    deleteMatching('todos', 'todos', (row) => row.sourceType === 'activity' && row.sourceId === id);
    deleteMatching('archive_records', 'archiveRecords', (row) => row.activityId === id);
    deleteMatching('file_space_records', 'fileSpaceRecords', (row) =>
      row.activityId === id || (row.sourceType === 'activity' && row.sourceId === id));
    deleteMatching('image_records', 'imageRecords', (row) => row.activityId === id);
    stampActivitySnapshot('agenda_votes', null, (row) => row.activityId === id);

    // 活动工作组随活动删除；它自己的成员、授权、任务、产出与冻结名单一并清理。
    // 其他工作组的任务/产出仍属于原工作组，只解除已删除活动的引用，保留历史记录。
    const activityWorkgroups = db.prepare('SELECT id, data FROM workgroups').all()
      .map((row) => ({ id: row.id, ...JSON.parse(row.data) }))
      .filter((row) => row.sourceType === 'activity' && row.sourceId === id);
    const activityWorkgroupIds = new Set([...activityWorkgroups.map((row) => row.id), syncActivityWorkgroup({ id }).id]);
    for (const table of ['workgroup_members', 'workgroup_grants', 'workgroup_tasks', 'workgroup_outputs']) {
      for (const row of db.prepare(`SELECT id, data FROM ${table}`).all()) {
        const data = JSON.parse(row.data);
        if (activityWorkgroupIds.has(data.workgroupId)) db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(row.id);
      }
    }
    for (const row of db.prepare('SELECT id, data FROM workgroups').all()) {
      const data = JSON.parse(row.data);
      if (activityWorkgroupIds.has(row.id) || (data.sourceType === 'activity' && data.sourceId === id)) {
        db.prepare('DELETE FROM workgroups WHERE id = ?').run(row.id);
      }
    }
    for (const row of db.prepare('SELECT id, data FROM attendance_rosters').all()) {
      if (JSON.parse(row.data).activityId === id) db.prepare('DELETE FROM attendance_rosters WHERE id = ?').run(row.id);
    }
    for (const table of ['workgroup_tasks', 'workgroup_outputs']) {
      for (const row of db.prepare(`SELECT id, data FROM ${table}`).all()) {
        const data = JSON.parse(row.data);
        if (data.activityId === id) {
          db.prepare(`UPDATE ${table} SET data = ? WHERE id = ?`).run(JSON.stringify({ ...data, activityId: null }), row.id);
        }
      }
    }

    const aggregateRow = db.prepare("SELECT data FROM act_sub_records WHERE id = '__root__'").get();
    if (aggregateRow) {
      const root = JSON.parse(aggregateRow.data);
      const aggregate = root && root.body && typeof root.body === 'object' && !Array.isArray(root.body)
        ? root.body : root;
      if (Object.prototype.hasOwnProperty.call(aggregate, id)) {
        delete aggregate[id];
        const nextRoot = root && root.body && typeof root.body === 'object' && !Array.isArray(root.body)
          ? { ...root, body: aggregate } : { id: '__root__', body: aggregate };
        db.prepare("UPDATE act_sub_records SET data = ? WHERE id = '__root__'")
          .run(JSON.stringify(nextRoot));
        changed.add('actSubRecords');
      }
    }

    // 文件系统写入无法与 SQLite 回滚；仅在事务提交后删除文件，且保留仍被引用的文件。
    const removableFiles = [];
    for (const filePath of filePaths) {
      const stillReferenced = ['branch_docs', 'file_space_records', 'image_records', 'archive_records']
        .some((table) => db.prepare(`SELECT data FROM ${table}`).all()
          .some((row) => JSON.parse(row.data).filePath === filePath));
      if (!stillReferenced) {
        db.prepare('DELETE FROM attachments WHERE path = ?').run(filePath);
        removableFiles.push(filePath);
      }
    }

    const versions = {};
    for (const collection of changed) versions[collection] = bumpCollectionVersion(db, collection);
    return { found: true, versions, filePaths: removableFiles };
  })();
}

// ════════════════════════════════════════════════════════════════
//  R3-P1（2026-10-20）：读口受众投影 + 行级读集合的快照「保留未见行」
//  · F-06：`GET /notices` 复用前端 `canReadNotice`（单一源）逐行投影——私信只给收发双方、
//    audiencePersons 定向通知只给受众；党委按本级规则（committee source / 选中支部）。
//  · F-02/F-04：普通成员（非支委层）对 todos / thoughtReports / attendances / inspections
//    只拿到本人可见行，快照却是整表上传 ⇒ 保存一次会删掉同支部他人记录。写入口改为
//    「只提交本人可见/本人负责的行，服务端按 id 保留未见行」，与现有支部合并同一事务。
//  · ⚠ 本段置尾：上文行号是 README-server.md 的取证靶点（doc-line-ref 逐条核）。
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

/** 行级读投影集合：非支委层快照写穿时，保留「本次未出现且本人不可见」的存量行 */
const ROW_PROJECTED_SNAPSHOT_COLLECTIONS = new Set(['todos', 'thoughtReports', 'attendances', 'inspections']);

function _canReadProjectedRow(db, name, row, actor, read, ctx) {
  if (name === 'todos') return _canReadTodoRow(row, actor);
  if (name === 'thoughtReports') return canReadThoughtReport(row, { personId: actor?.id, role: actor?.role });
  if (name === 'attendances') return _canReadAttendanceRow(db, row, actor, read);
  if (name === 'inspections') return _canReadInspectionRow(db, row, actor, read, ctx);
  return true;
}

export function _retainRowScopedSnapshotRows(db, writes, actor, reader) {
  if (!actor || _hasFullRead(actor)) return writes;
  const own = actorBranchId(actor);
  if (!own) return writes;
  const read = reader || createTableReader(db);
  const ctx = {}; // 每请求共享：专班组织者集合只算一次（`D-882`）
  return writes.map((write) => {
    const { name, table, rows } = write;
    if (!ROW_PROJECTED_SNAPSHOT_COLLECTIONS.has(name)) return write;
    const incoming = new Set(rows.map((row) => String(row && row.id)));
    const retained = read.rows(table).filter((row) => row && row.id
      && !incoming.has(String(row.id))
      && resourceBranchId(db, name, row, read) === own
      && !_canReadProjectedRow(db, name, row, actor, read, ctx));
    return retained.length ? { ...write, rows: [...rows, ...retained] } : write;
  });
}

// 受众判定单一源 = 前端 `canReadNotice`（私信 / 定向 / 角色 sentinel 同一套规则；勿另写一份）
import { canReadNotice, kindOf } from '../../../docs/src/services/governance/notice.js';
// 反馈 / 汇报的受众判定单一源 = domain 层纯函数（服务端不能 import issues.js：那件牵 localStorage/适配器）
import { canReadIssue } from '../../../docs/src/core/domain/issue-visibility.js';
// 个人密码散列（波次 G）：users 行读口脱敏单一源；置尾不移动上文行号（同 auth.js 口径）
import { stripPasswordHash } from '../../security/password.mjs';

// ════════════════════════════════════════════════════════════════
//  公开面写口收口（批次 537 波次 1 · G1）
// ════════════════════════════════════════════════════════════════
// 由来：通用 `POST/PATCH /notices` 与 `/branchDocs` 此前接受 `publishScope` / `publishExpiresAt` /
//   `publicSummary`，任一登录成员即可把内容标成公开面，绕过「public 只归党委」的权限口径。
// 口径：这两个资源一旦出现公开面字段——
//   · 非 party-staff（支书 / 支委 / 普通成员）⇒ 403「公开范围仅党委可设」；
//   · party-staff ⇒ 400，指向党委发布口（/committee/notices 或 /committee/documents）。
// 边界：只拦这三个字段；其余字段与既有写门一律不动（普通通知 / 支部文件照常可写）。
// ⚠ 本段置尾：上文行号是 README-server.md 的取证靶点，追加在文件末尾不移动既有行号。
const PUBLIC_FACE_FIELDS = ['publishScope', 'publishExpiresAt', 'publicSummary'];
const PUBLIC_FACE_RESOURCES = new Set(['notices', 'branchDocs']);

function _publicFaceWriteDeny(actor, name, body) {
  if (!PUBLIC_FACE_RESOURCES.has(name)) return null;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  if (!PUBLIC_FACE_FIELDS.some((field) => Object.prototype.hasOwnProperty.call(body, field))) return null;
  if (!actor || !PARTY_STAFF_ROLE.has(actor.role)) {
    return { status: 403, error: '无权限：公开范围仅党委可设' };
  }
  return { status: 400, error: '请走 /committee/notices 或 /committee/documents 发布口' };
}

// D-872（L-16）：建会冻结表决名单 ＋ 计票方式硬校验（仅活动）。
//   裁定：建会时按 users ＋ 组织归属算一次 `voteConfig.voterIds` 并冻结；会议期间不随组织变动，
//   组织变动下次建会生效。客户端提交的名单一律不作数（名单是跨人 / 跨设备必须一致的事实，`CLAUDE.md H32`）。
//   算法归表决域 `routes/committee.js::resolveFrozenVoterIds`；本函数只做「写前改数 ＋ 返回 400 文案」。
//   ⚠ 置尾：不移动上文行号（README-server.md 以本文件行号为取证靶点）。
function _activityVoteConfigDeny(db, row, actor) {
  if (!row.voteConfig) return null;
  // 支部归属：本体还没落 branchId（POST 的 data 在其后才补），取「显式入参 → 写者支部 → 常量兜底」，
  //   与同文件 `data.branchId` 的落库口径一致。
  const frozen = resolveFrozenVoterIds(db, { ...row, branchId: row.branchId || (actor && actor.branchId) });
  if (frozen.error) return frozen.error;
  row.voteConfig = { ...row.voteConfig, voterIds: frozen.ids };
  return _ballotModeReject(row.voteConfig);
}

// 待办行读权限单一源（批次 541）：`_canReadTodoRow` 只作别名，判据本体在同级叶子件，
//   与 `routes/todo-groups.js` 同 import ⇒ 读口 / 派生口不得出现两套权限门。
//   ⚠ 置尾 import（ESM 提升，语义等价）：不移动上文任何行号。
import { canReadTodoRow } from './todo-read-policy.mjs';

// D-872（L-16）：建会冻结表决名单——算法归表决域（`routes/committee.js`），本文件只调用。
//   ⚠ 置尾 import（ESM 提升，语义等价）：不移动上文任何行号。
import { resolveFrozenVoterIds } from '../committee.js';

// T14（2026-11-15）：`/bootstrap` 的党委进入支部上下文投影（只读门同源）。
//   ⚠ 置尾 import（ESM 提升，语义等价）：不移动上文任何行号。
import { viewContextForRequest } from '../../branch-view.js';

// ════════════════════════════════════════════════════════════════
//  全资源乐观锁（批次 564 · `repair-field-mismatch-and-refresh-help` Task 16）
// ════════════════════════════════════════════════════════════════
// 口径：PATCH 写库前比对 `If-Match` 与库内 `updatedAt`——
//   · 缺头且行内已有 `updatedAt` ⇒ 428 `PRECONDITION_REQUIRED`（不写库；客户端须先读到该行版本）；
//   · 头值与库值都给出且不等 ⇒ 409 `VERSION_CONFLICT`，带 `latest`（服务端当前整行，供前端就地刷新）；
//   · `If-Match: *` ⇒ 显式强制写；行内无 `updatedAt`（历史库 / 回填前）⇒ 放行，不得 500。
// 为什么单点注入：版本只在读口拿得到，写口在 `api-adapter.js::_request` 统一注入 ⇒ 表单文件零改动。
// 边界：聚合根行（`actSubRecords` / `tfSubRecords` 的 `__root__` 单行）不带按行版本，调用侧跳过——
//   这两域的并发由快照 `_versions` 集合锁拦（同一套锁的另一层）。
function _assertRowVersion(existingData, req) {
  const current = existingData && typeof existingData === 'object' ? existingData.updatedAt : undefined;
  if (!current) return null; // 历史行无版本戳：放行（`db.js::backfillUpdatedAt` 幂等补齐，启动后即有）
  const ifMatch = String(req.get('If-Match') || '').trim();
  if (!ifMatch) {
    return { status: 428, body: { error: '缺少 If-Match：请携带该行当前 updatedAt', code: 'PRECONDITION_REQUIRED' } };
  }
  if (ifMatch === '*') return null;
  if (ifMatch !== current) {
    return { status: 409, body: { error: '该记录已被他人修改，请刷新后重试', code: 'VERSION_CONFLICT', latest: existingData } };
  }
  return null;
}
