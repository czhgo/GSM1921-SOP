// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/services/governance/resource-read-projection.js —— **行级读权限投影**（S3 抽取 · 批次 661 · D-942；689 下沉 services）
//  自 `index.js` **原样切出**（逐行机械搬迁）：活动 / 考勤 / 考察 / 待办的行级读判据与考察读上下文。
//  调用方：`index.js::_resourceRowsForActor`（列表读）与快照「保留未见行」投影（同判据，不得两套口径）。
//  边界：判据单一源不变 —— 待办行为 `todo-read-policy.mjs::canReadTodoRow` 的别名；活动承办党小组与前端
//    attendance.js / inspection.js 同口径（`R10-D07`）。
// ════════════════════════════════════════════════════════════════
import { isPartyGroupLeaderRole } from '../../../docs/src/core/domain/constants.js';
import { listTable } from '../../data/store.js';
import { BRANCH_COMMITTEE_ROLES, PARTY_STAFF_ROLE } from '../../security/gates/gates.js';
import { canReadTodoRow } from '../../security/todo-read-policy.mjs';

/** 支委层 / 党委：读口保留全量；其余成员按本人或职责投影（R4-F04） */
export function _hasFullRead(actor) {
  return !actor || PARTY_STAFF_ROLE.has(actor.role) || BRANCH_COMMITTEE_ROLES.has(actor.role);
}

export function _activityRow(db, id, read) {
  if (!id) return null;
  if (read) return read.get('activities', id);
  const row = db.prepare('SELECT data FROM activities WHERE id = ?').get(String(id));
  return row ? JSON.parse(row.data) : null;
}

export function _isActivityOrganizer(activity, actorId) {
  if (!activity || !actorId) return false;
  return activity.organizer === actorId
    || (Array.isArray(activity.assignments)
      && activity.assignments.some((item) => item?.personId === actorId && item.role === 'organizer'));
}

/** 活动承办党小组（与前端 attendance.js/inspection.js::_activityPartyGroup 同口径；R10-D07）：
 *  优先按 hostGroupId 现查 `party_groups` 组名（改名后权限/归属不断链），名称快照 hostGroup 仅作兜底。 */
export function _activityPartyGroup(db, activity, read) {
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
export function _isTaskforceOrganizerByWorkgroupId(db, workgroupId, actorId, ctx) {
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

export function _canReadAttendanceRow(db, row, actor, read) {
  if (!row || !actor) return false;
  if (row.personId === actor.id) return true;
  const activity = _activityRow(db, row.activityId, read);
  if (!activity) return false;
  if (_isActivityOrganizer(activity, actor.id)) return true;
  return isPartyGroupLeaderRole(actor.role)
    && !!actor.partyGroup
    && _activityPartyGroup(db, activity, read) === actor.partyGroup;
}

export function _canReadInspectionRow(db, row, actor, read, ctx) {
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
export function _buildInspectionReadContext(db, rows, read) {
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

export function _canReadTodoRow(row, actor) {
  // 判据单一源 = `security/todo-read-policy.mjs`（批次 541：与 `routes/todo-groups.js` 同 import），
  //   此处只保留函数别名，勿在本文件另写第二份判据。
  return canReadTodoRow(row, actor);
}
