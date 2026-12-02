// role: [工程师]+[AI]
// server/services/governance/resource-read-service.js —— 通用资源读口投影（SQL 下推 / 游标 / 行级投影 / 公共归档）
// 2026-12-02 批次 691：从 `routes/resources/resource-read-routes.js` 原样切出（路由只留注册）。

import { RESOURCE_TABLES, listTable } from '../../data/store.js';
import { LIST_PAGE_ROW_LIMIT } from '../../security/gates/write-validation.js';
import {
  actorBranchId, createTableReader, resourceBranchId, resourceRowsForActor,
} from '../../data/branch-scope.js';
import { projectMemberListRow } from '../../../docs/src/core/domain/profile-access.js';
import { canReadThoughtReport } from '../../../docs/src/services/governance/thought-report.js';
import { BRANCH_COMMITTEE_ROLES, PARTY_STAFF_ROLE } from '../../security/gates/gates.js';
import {
  _hasFullRead, _canReadAttendanceRow, _canReadInspectionRow, _buildInspectionReadContext, _canReadTodoRow,
} from './resource-read-projection.js';
import { canReadNotice, kindOf } from '../../../docs/src/services/governance/notice.js';
import { stripPasswordHash } from '../../security/password.mjs';

/** v11（批次 504）：可下推列白名单——只有这些集合允许用生成列/普通列在 SQL 侧过滤 */
const PUSHDOWN_COLUMNS = {
  attendances: ['branch_id', 'status', 'person_id', 'activity_id'],
  inspections: ['branch_id', 'activity_id'],
  notices: ['branch_id'],
  activities: ['branch_id', 'status'],
  todos: ['branch_id'],
};

export function _listRowsWithPushdown(db, name, table, query = {}, opts = {}) {
  if (name === 'archiveRecords' && opts.publicArchive) {
    return db.prepare(`SELECT data FROM ${table} WHERE IFNULL(json_extract(data,'$.status'),'archived') = 'archived'`)
      .all().map((row) => JSON.parse(row.data));
  }
  const allowed = PUSHDOWN_COLUMNS[name];
  if (!allowed) return listTable(db, table);
  const clauses = [];
  const params = [];
  if (query.branchId && allowed.includes('branch_id') && !(opts.actor && (name === 'activities' || name === 'notices'))) {
    clauses.push('(branch_id = ? OR branch_id IS NULL)'); params.push(String(query.branchId));
  }
  if (name === 'activities' && query.archived !== undefined) {
    const flag = String(query.archived).toLowerCase();
    if (['true', '1', 'false', '0'].includes(flag)) {
      clauses.push("IFNULL(json_extract(data,'$.archived'),0) = ?");
      params.push(flag === 'true' || flag === '1' ? 1 : 0);
    }
  }
  if (query.status && allowed.includes('status')) {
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
export function _paginateRows(rows, query = {}) {
  const pageSize = Math.max(1, Math.min(LIST_PAGE_ROW_LIMIT, Number(query.pageSize) || 20));
  const keyOf = (row) => `${row.updatedAt || row.updated_at || row.createdAt || row.created_at || '0'}|${row.id || ''}`;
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

export function _resourceRowsForActor(db, name, table, actor, requestedBranchId, opts = {}) {
  const read = createTableReader(db);
  let rows = resourceRowsForActor(db, name, _listRowsWithPushdown(db, name, table, opts.query || {}, { ...opts, actor }), actor, requestedBranchId, read);
  if (name === 'thoughtReports') {
    rows = rows.filter((row) => canReadThoughtReport(row, { personId: actor?.id, role: actor?.role }));
  }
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
export const PUBLIC_READ_RESOURCES = new Set(['archiveRecords']);
export const PUBLIC_ARCHIVED_RESOURCES = new Set(['activities']);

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

function _projectResourceRowsExt(db, name, rows, actor) {
  if (name !== 'notices') return rows;
  const viewer = actor
    ? { personId: actor.id, role: actor.role, developStage: actor.developStage, branchId: actor.branchId ?? null }
    : null;
  return rows
    .filter((row) => canReadNotice(row, viewer))
    .map((row) => ({
      ...row,
      kind: kindOf(row),
      archivedBy: Array.isArray(row.archivedBy) ? row.archivedBy : [],
    }));
}
