// 工作组语义 API：工作组、成员、授权、任务、产出与活动应到名单。
// 这些实体不进入 /snapshot；每次写入均在服务端核实支部归属与操作者范围。
import { randomUUID } from 'node:crypto';
import { requireAuth } from '../auth.js';
import { BRANCH_COMMISSION_ROLES, SECRETARY_AND_DEPUTY_ROLES, isActivityEnded, usesFormalMeetingRoster, ACTIVITY_SCOPES, isBranchLevelActivity, normalizeOrganizingScope, isPartyGroupLeaderRole, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import {
  TaskforceStatus, TaskStatus, OutputStatus, TASK_TERMINAL_STATUSES, OUTPUT_TERMINAL_STATUSES, AttendanceStatus,
  isTaskforceStatus, isTaskforceTerminalStatus, isWorkgroupClosedStatus,
  isWorkgroupWritableStatus, workgroupStatusForTaskforce,
} from '../../../docs/src/core/domain/domain.js';
import { POLICY_DEFAULTS } from '../../../docs/src/core/domain/policy-defaults.js';
import { bumpCollectionVersion } from '../../db.js';
import { CAPABILITY_PACKAGE_BY_ID } from '../../../docs/src/core/domain/capability-packages.js';
import { _assertCapabilityPackageEnabled } from './gates.js';
import { actorBranchId, branchSelectionError, selectedBranchRequiredError } from './branch-scope.js';
import { deriveExpectedRosterIds } from '../../../docs/src/services/activity/attendance-roster.js';
import { isWorkgroupMemberRole, WORKGROUP_MEMBER_ROLES, workgroupMembers } from '../../../docs/src/services/activity/workgroup-members.js';
import { WORKGROUP_PERMISSION_TEMPLATES_BY_KIND } from '../../../docs/src/core/domain/workgroup-policy.js';
// R9 Task 4.3：活动 ↔ 工作组字段映射单一源（纯函数；前端 mock 镜像同用此文件）
import { syncActivityWorkgroup, workgroupIdFor } from '../../../docs/src/data/seed/activity-workgroup-sync.js';
// 供 resources/index.js 复用同一投影（避免在那边新增 import 行导致 README 行号引用漂移）
export { syncActivityWorkgroup };

const COMMITTEE = new Set(BRANCH_COMMISSION_ROLES);
const SECRETARY = new Set(SECRETARY_AND_DEPUTY_ROLES);
const MEMBER_ROLES = new Set(WORKGROUP_MEMBER_ROLES);
export const WORKGROUP_PERMISSION_TEMPLATES = WORKGROUP_PERMISSION_TEMPLATES_BY_KIND.activity;
const WORKGROUP_PERMISSION_KEYS = new Set(Object.values(WORKGROUP_PERMISSION_TEMPLATES_BY_KIND)
  .flatMap((templates) => Object.values(templates).flat()));

const jsonRows = (db, table) => db.prepare(`SELECT id, data FROM ${table}`).all().map((r) => ({ id: r.id, ...JSON.parse(r.data) }));
const rowOf = (db, table, id, read) => {
  if (read) return read.get(table, id);
  const found = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(String(id));
  return found ? JSON.parse(found.data) : null;
};
const memberIdentity = (rows) => JSON.stringify((Array.isArray(rows) ? rows : [])
  .map((row) => [String(row?.personId || ''), String(row?.role || '')])
  .sort((left, right) => left[0].localeCompare(right[0]) || left[1].localeCompare(right[1])));
const put = (db, table, row) => db.prepare(`INSERT OR REPLACE INTO ${table} (id, data) VALUES (?, ?)`)
  .run(row.id, JSON.stringify(row));
// 2026-10-21 批次 498（支书裁定）：**不再回落 `br-b1`**。党委账号未选支部时写门一律拒绝并提示先选支部；
// 支部账号的 `branchId` 恒有值，不受影响。读口按 `?branchId=` 选支（见各 GET 的 selectedBranchRequiredError）。
const NO_BRANCH_MESSAGE = '无权限：请先选择支部后再操作';
const ownBranch = (actor) => actor?.branchId || null;
const memberBranch = (user) => user?.branchId || null;
const closedWorkgroupError = '工作组已结束，成员、授权、任务与产出历史只读保留';
const preOpenWorkgroupError = '工作组尚未进入招募或运行阶段，成员、授权、任务与产出暂不可写';
/** 写口统一状态门：终态 → 历史只读；draft/pending_review → 未开放。 */
const workgroupWriteDeny = (workgroup) => {
  if (isWorkgroupClosedStatus(workgroup?.status)) return closedWorkgroupError;
  if (!isWorkgroupWritableStatus(workgroup?.status)) return preOpenWorkgroupError;
  return null;
};
const sendWorkgroupWriteDeny = (res, workgroup) => {
  const deny = workgroupWriteDeny(workgroup);
  if (!deny) return false;
  res.status(409).json({ error: deny });
  return true;
};
const memberIdFor = (workgroupId, personId) => `wgm-${encodeURIComponent(workgroupId)}-${encodeURIComponent(personId)}`;

/**
 * 活动 → 工作组主记录（R9 Task 4.3 单一投影）。
 * 创建 / PATCH / 归档 / 快照写穿四处共用；缺失时补建最小主记录（成员仍须走成员语义接口）。
 * @param {Object} db
 * @param {Object} activity 活动行（合并后的权威值）
 * @param {string|null} actorId
 * @returns {Object|null} 待写入的 workgroups 行
 */
export function activityWorkgroupUpdate(db, activity, actorId = null, read) {
  const patch = syncActivityWorkgroup(activity);
  if (!patch) return null;
  const current = rowOf(db, 'workgroups', patch.id, read);
  const at = new Date().toISOString();
  if (!current) {
    return {
      ...patch,
      branchId: activity.branchId || DEFAULT_BRANCH_ID,
      kind: 'activity', sourceType: 'activity', sourceId: activity.id,
      status: patch.status || 'active',
      migrationState: activity.organizingScope ? 'ready' : 'pending-review',
      createdBy: actorId || activity.createdBy || null,
      createdAt: activity.createdAt || at,
      updatedBy: actorId, updatedAt: at,
    };
  }
  const next = { ...current, ...patch, updatedBy: actorId || current.updatedBy || null, updatedAt: at };
  // R10-D05（批次 504）：活动恢复归档 ⇒ 工作组回可写；其余编辑不改状态。
  if (current.status === 'archived' && activity.archived !== true && activity.status !== 'cancelled') {
    next.status = 'active';
  }
  return next;
}

/**
 * 快照写穿路径：payload.activities 里的活动 → 工作组同步更新清单。
 * 前端编辑活动走 persist() 快照（而非 PATCH），故此处必须与 PATCH 同源。
 */
export function activityWorkgroupSyncUpdates(db, payload, actor, read) {
  if (!Array.isArray(payload?.activities)) return [];
  const updates = [];
  for (const row of payload.activities) {
    if (!row?.id) continue;
    const current = rowOf(db, 'activities', row.id, read);
    if (!current) continue;
    const merged = { ...current, ...row };
    const next = activityWorkgroupUpdate(db, merged, actor?.id || null, read);
    if (!next) continue;
    const before = rowOf(db, 'workgroups', next.id, read);
    const fields = ['name', 'organizingScope', 'hostGroupId', 'hostGroup', 'recruitmentScope', 'crossGroupCoordinatorId', 'status'];
    const unchanged = before && fields.every((field) => JSON.stringify(before[field]) === JSON.stringify(next[field]));
    if (unchanged) continue;
    updates.push(next);
  }
  return updates;
}
const isTaskforcePackageEnabled = (db, workgroup) => workgroup?.kind !== 'taskforce'
  || _assertCapabilityPackageEnabled(db, { branchId: workgroup.branchId }, 'taskforce-workgroup');
const isDisabledTaskforceHistory = (db, workgroup) => {
  if (workgroup?.kind !== 'taskforce' || isTaskforcePackageEnabled(db, workgroup)) return false;
  const taskforce = rowOf(db, 'taskforces', workgroup.sourceId);
  return isTaskforceTerminalStatus(taskforce?.status);
};
const isDisabledActivityHistory = (db, activity) => !!activity
  && !_assertCapabilityPackageEnabled(db, { branchId: activity.branchId || DEFAULT_BRANCH_ID }, 'activity-organization')
  && (isActivityEnded(activity) || activity.status === 'cancelled');

export function grantsRevokedByMembershipRemoval(grants, { workgroupId, personId, removedBy, removedAt }) {
  return (Array.isArray(grants) ? grants : [])
    .filter((grant) => grant.workgroupId === workgroupId && grant.personId === personId && grant.status === 'active')
    .map((grant) => ({
      ...grant, status: 'revoked', revokedBy: removedBy, revokedAt: removedAt,
      revocationReason: 'membership-removed',
    }));
}

function userOf(db, id) { return rowOf(db, 'users', id); }
function groupOf(db, id) { return rowOf(db, 'party_groups', id); }
function activityOf(db, id) { return rowOf(db, 'activities', id); }
function workgroupOf(db, id) { return rowOf(db, 'workgroups', id); }
function membersOf(db, workgroupId) {
  return jsonRows(db, 'workgroup_members').filter((r) => r.workgroupId === workgroupId && r.status !== 'removed');
}
function ensureTaskforcePurposeTask(db, workgroup) {
  if (workgroup?.kind !== 'taskforce') return null;
  const taskforce = rowOf(db, 'taskforces', workgroup.sourceId);
  const title = String(taskforce?.task || '').trim();
  if (!taskforce || !title) return null;
  const id = `wgt-purpose-${taskforce.id}`;
  const existing = rowOf(db, 'workgroup_tasks', id);
  if (existing) return existing;
  const row = {
    id, branchId: workgroup.branchId, workgroupId: workgroup.id, title,
    status: TaskStatus.OPEN, isPurpose: true, migratedFrom: 'taskforce.task',
    createdBy: taskforce.createdBy || workgroup.createdBy || null,
    createdAt: taskforce.createdAt || workgroup.createdAt || new Date().toISOString(),
  };
  const save = db.transaction(() => {
    put(db, 'workgroup_tasks', row);
    bumpCollectionVersion(db, 'workgroup_tasks');
  });
  save();
  return row;
}

function taskforceClosureDeny(db, taskforce) {
  const workgroup = rowOf(db, 'workgroups', taskforce?.workgroupId || workgroupIdFor('taskforce', taskforce?.id));
  if (!workgroup || workgroup.branchId !== (taskforce?.branchId || DEFAULT_BRANCH_ID)) {
    return { error: '工作组主记录缺失或支部归属不一致，已阻止收尾' };
  }
  ensureTaskforcePurposeTask(db, workgroup);
  const tasks = jsonRows(db, 'workgroup_tasks').filter((row) => row.workgroupId === workgroup.id);
  if (tasks.length === 0) return { error: '工作组尚无已登记任务；请先核对并登记主任务，再办理收尾' };
  const unfinished = tasks.filter((row) => !TASK_TERMINAL_STATUSES.includes(row.status));
  if (unfinished.length > 0) return { error: `任务尚未闭合（${unfinished.length} 项）`, openTaskIds: unfinished.map((row) => row.id) };
  const outputs = jsonRows(db, 'workgroup_outputs').filter((row) => row.workgroupId === workgroup.id);
  const unfinishedOutputs = outputs.filter((row) => !OUTPUT_TERMINAL_STATUSES.includes(row.status));
  if (unfinishedOutputs.length > 0) return { error: `产出尚未完成登记（${unfinishedOutputs.length} 项）`, openOutputIds: unfinishedOutputs.map((row) => row.id) };
  return null;
}

function isApprovedDissolution(previous, next) {
  const previousDecisions = Array.isArray(previous?.committeeDecision) ? previous.committeeDecision : [];
  const nextDecisions = Array.isArray(next?.committeeDecision) ? next.committeeDecision : [];
  const decision = nextDecisions.at(-1);
  return previous?.status === TaskforceStatus.ACTIVE
    && previous.committeeRequest?.kind === 'dissolve'
    && previous.committeeRequest?.status === 'pending'
    && next?.status === TaskforceStatus.DISSOLVED
    && next.committeeRequest == null
    && nextDecisions.length === previousDecisions.length + 1
    && decision?.kind === 'dissolve'
    && decision?.decision === 'approved'
    && !!decision?.decisionRef;
}

/**
 * 专班状态（非终态）变化 → 工作组状态同源映射。
 * 终态变化只能经「已批准解散」进入，由 approvedTaskforceDissolutionWorkgroups 处理；
 * 这里覆盖 draft/pending_review/recruiting/active 之间的流转（如支委会发起表决通过）。
 */
export function taskforceStatusWorkgroups(db, payload, actor, read) {
  if (!Array.isArray(payload?.taskforces)) return [];
  const current = new Map((read ? read.rows('taskforces') : jsonRows(db, 'taskforces')).map((row) => [String(row.id), row]));
  const updates = [];
  for (const next of payload.taskforces) {
    if (!next?.id || !isTaskforceStatus(next.status) || isTaskforceTerminalStatus(next.status)) continue;
    const previous = current.get(String(next.id));
    if (!previous || previous.status === next.status) continue;
    const workgroup = rowOf(db, 'workgroups', next.workgroupId || workgroupIdFor('taskforce', next.id), read);
    if (!workgroup || (workgroup.branchId || DEFAULT_BRANCH_ID) !== (next.branchId || DEFAULT_BRANCH_ID)) continue;
    updates.push({
      ...workgroup,
      name: next.name || workgroup.name,
      status: workgroupStatusForTaskforce(next.status),
      updatedBy: actor?.id || null,
      updatedAt: new Date().toISOString(),
    });
  }
  return updates;
}

export function approvedTaskforceDissolutionWorkgroups(db, payload, actor, read) {
  if (!Array.isArray(payload?.taskforces)) return [];
  const current = new Map((read ? read.rows('taskforces') : jsonRows(db, 'taskforces')).map((row) => [String(row.id), row]));
  const updates = [];
  for (const next of payload.taskforces) {
    const previous = next?.id ? current.get(String(next.id)) : null;
    if (!isApprovedDissolution(previous, next)) continue;
    const workgroup = rowOf(db, 'workgroups', previous.workgroupId || workgroupIdFor('taskforce', previous.id), read);
    if (!workgroup) continue; // snapshotScopeDeny rejects the missing-parent case before this helper is called.
    const decision = next.committeeDecision.at(-1);
    updates.push({
      ...workgroup, status: TaskforceStatus.DISSOLVED, updatedBy: actor?.id || null,
      updatedAt: decision.at || new Date().toISOString(),
    });
  }
  return updates;
}

export function hasWorkgroupPermission(db, workgroupId, personId, permissionKey) {
  const member = workgroupMembers(membersOf(db, workgroupId)).some((row) => row.personId === personId);
  const workgroup = workgroupOf(db, workgroupId);
  return !!workgroup && isWorkgroupWritableStatus(workgroup.status) && member && jsonRows(db, 'workgroup_grants').some((grant) => grant.workgroupId === workgroupId
    && grant.personId === personId && grant.status === 'active'
    && Array.isArray(grant.permissionKeys) && grant.permissionKeys.includes(permissionKey));
}

/**
 * 工作组挂靠形状校验（D-868）：`kind` / `sourceType` / `sourceId` 必须同时成立且一致。
 * 不新增第二套挂靠键（activityId / taskforceId），避免两处各写一份。
 * @returns {string|null}
 */
export function workgroupShapeDeny(workgroup) {
  if (!workgroup || !['activity', 'taskforce'].includes(workgroup.kind)) return '工作组类型无效';
  if (workgroup.sourceType !== workgroup.kind) return '工作组来源类型与类型不一致';
  if (!String(workgroup.sourceId || '').trim()) return '工作组缺少业务来源';
  return null;
}

export function canManageWorkgroup(db, actor, workgroup) {
  if (!actor || !workgroup || !workgroup.branchId || ownBranch(actor) !== workgroup.branchId) return false;
  if (SECRETARY.has(actor.role)) return true;
  if (workgroup.kind === 'taskforce') return actor.role === 'org-commissioner';
  if (workgroup.kind !== 'activity') return false;
  if (isPartyGroupLeaderRole(actor.role) && normalizeOrganizingScope(workgroup.organizingScope, { type: '' }) === 'party-group') {
    const group = groupOf(db, workgroup.hostGroupId);
    return !!group && group.branchId === workgroup.branchId && group.status === 'active' && actor.partyGroup === group.name;
  }
  return false;
}

export function activityCreationDeny(db, actor, body) {
  if (!actor) return '活动创建者不存在';
  const branchId = ownBranch(actor);
  if (!branchId) return NO_BRANCH_MESSAGE;
  // 2026-10-21 批次 502（支书补充口径）：组织落点只有两档——
  //   支部级法定会议 'branch'；其余全部 'party-group'（必填承办党小组）。
  //   「跨组」只表示招募范围，旧客户端传 'cross-group' 先归一，不拒绝。
  const organizingScope = normalizeOrganizingScope(body.organizingScope, body);
  const hostGroupId = body.hostGroupId ? String(body.hostGroupId) : '';
  if (body.branchId && body.branchId !== branchId) return '无权限：不能为其他支部创建活动';
  if (isBranchLevelActivity(body)) {
    if (organizingScope !== ACTIVITY_SCOPES.BRANCH) return '支部级会议的组织落点必须为「支部级」';
    if (hostGroupId) return '支部级会议不指定责任党小组';
    if (!(SECRETARY.has(actor.role) || actor.role === 'party-staff')) return '无权限：支部级会议须由支书 / 副书记或党委创建';
    return null;
  }
  const group = hostGroupId ? groupOf(db, hostGroupId) : null;
  if (!group || group.status !== 'active' || group.branchId !== branchId) return '活动必须指定本支部的责任党小组';
  if (organizingScope !== ACTIVITY_SCOPES.PARTY_GROUP) return '非支部级活动的组织落点必须为「承办党小组」';
  // 党小组会仍要求承办组＝本组、由本组组长（含副组长，`D-571` 同权）创建。
  if (body.type === '党小组会') {
    if (!isPartyGroupLeaderRole(actor.role) || group.name !== actor.partyGroup) return '党小组会必须由所属党小组承办';
    return null;
  }
  if (SECRETARY.has(actor.role)) return null;
  if (isPartyGroupLeaderRole(actor.role) && group.name === actor.partyGroup) return null;
  return '无权限：非支部级活动须由支书 / 副书记或承办党小组组长创建';
}

/**
 * 专班承办方校验（D-868）：新记录必须显式声明 `organizingScope`，不猜。
 * - branch：hostGroupId 必须为空（承办方记为支委会）；
 * - party-group：hostGroupId 必须指向同支部 active 党小组。
 * @returns {string|null} 可懂错误文案
 */
export function taskforceScopeDeny(db, actor, body) {
  if (!actor) return '操作者不存在';
  const branchId = ownBranch(actor);
  if (!branchId) return NO_BRANCH_MESSAGE;
  const rawScope = body?.organizingScope;
  if (rawScope !== ACTIVITY_SCOPES.BRANCH && rawScope !== ACTIVITY_SCOPES.PARTY_GROUP) {
    return '专班必须选择承办方（支部级或党小组）';
  }
  const hostGroupId = body?.hostGroupId ? String(body.hostGroupId) : '';
  if (rawScope === ACTIVITY_SCOPES.BRANCH) {
    if (hostGroupId) return '支部级专班不指定承办党小组';
    return null;
  }
  const group = hostGroupId ? groupOf(db, hostGroupId) : null;
  if (!group || group.status !== 'active' || (group.branchId || DEFAULT_BRANCH_ID) !== branchId) {
    return '专班承办党小组必须是本支部在册党小组';
  }
  return null;
}

/**
 * 专班承办方 PATCH 门（D-868）：
 *   · 已声明承办方 → 创建后不可改；
 *   · 历史缺省 → 允许组织委员 / 支书 / 副支书一次性补选（null → 值），补选后锁死。
 * @returns {string|null} 可懂错误文案
 */
export function taskforceScopePatchDeny(db, actor, previous, patch) {
  const hasScope = previous?.organizingScope === ACTIVITY_SCOPES.BRANCH
    || previous?.organizingScope === ACTIVITY_SCOPES.PARTY_GROUP;
  const touches = patch && (Object.prototype.hasOwnProperty.call(patch, 'organizingScope')
    || Object.prototype.hasOwnProperty.call(patch, 'hostGroupId'));
  if (!touches) return null;
  if (hasScope) {
    const prevGroup = previous?.hostGroupId || null;
    const nextGroup = Object.prototype.hasOwnProperty.call(patch, 'hostGroupId') ? (patch.hostGroupId || null) : prevGroup;
    const nextScope = Object.prototype.hasOwnProperty.call(patch, 'organizingScope')
      ? patch.organizingScope : previous.organizingScope;
    if (nextScope !== previous.organizingScope || nextGroup !== prevGroup) {
      return '专班承办方创建后不可修改';
    }
    return null;
  }
  if (actor?.role !== 'org-commissioner' && !SECRETARY.has(actor?.role)) {
    return '无权限：补选专班承办方须由组织委员或支书操作';
  }
  return taskforceScopeDeny(db, actor, { ...previous, ...patch });
}

/**
 * 组织者默认来自承办党小组；他组组织者必须留跨组说明（防绕过 UI 的静默越组）。
 * 仅检查显式 organizer / assignments 中的 organizer，不改既有历史组织者。
 * @returns {string|null} 可懂错误文案（调用方按 400 返回）
 */
export function activityOrganizerExceptionDeny(db, body) {
  if (isBranchLevelActivity(body)) return null;
  const hostGroupId = body?.hostGroupId ? String(body.hostGroupId) : '';
  const hostGroup = hostGroupId ? groupOf(db, hostGroupId) : null;
  if (!hostGroup) return null;
  const organizerIds = new Set();
  if (body?.organizer) organizerIds.add(String(body.organizer));
  for (const item of Array.isArray(body?.assignments) ? body.assignments : []) {
    if (item?.role === 'organizer' && item.personId) organizerIds.add(String(item.personId));
  }
  if (organizerIds.size === 0) return null;
  const reason = String(body?.organizerExceptionReason || '').trim();
  const crossGroup = [...organizerIds].some((personId) => {
    const person = userOf(db, personId);
    return !!person?.partyGroup && person.partyGroup !== hostGroup.name;
  });
  return crossGroup && !reason ? '组织者一般由承办党小组承担；请填写组织者跨组说明' : null;
}

export function activityOperationAllowed(db, actor, activity, permissionKey = 'activity.edit') {
  if (!actor || !activity || ownBranch(actor) !== (activity.branchId || DEFAULT_BRANCH_ID)) return false;
  if (SECRETARY.has(actor.role)) return true;
  const workgroupId = activity.workgroupId || workgroupIdFor('activity', activity.id);
  if (hasWorkgroupPermission(db, workgroupId, actor.id, permissionKey)) return true;
  const group = activity.hostGroupId && groupOf(db, activity.hostGroupId);
  return isPartyGroupLeaderRole(actor.role) && normalizeOrganizingScope(activity.organizingScope, activity) === 'party-group'
    && !!group && group.branchId === ownBranch(actor) && actor.partyGroup === group.name;
}

export function attendanceOperationAllowed(db, actor, activity, personId) {
  if (!actor || !activity || ownBranch(actor) !== (activity.branchId || DEFAULT_BRANCH_ID)) return false;
  const person = userOf(db, personId);
  if (!person || memberBranch(person) !== (activity.branchId || DEFAULT_BRANCH_ID)) return false;
  if (POLICY_DEFAULTS.attendance.noAttendanceTypes.includes(activity.type)) return false;
  if (POLICY_DEFAULTS.attendance.uploaderExceptions.secretaryDeputy.includes(actor.role)) return true;
  const workgroupId = activity.workgroupId || workgroupIdFor('activity', activity.id);
  if (hasWorkgroupPermission(db, workgroupId, actor.id, 'activity.attendance.record')) return true;
  const group = activity.hostGroupId && groupOf(db, activity.hostGroupId);
  // 承办小组口径与前端 `attendance.js::_activityPartyGroup` 完全同源（R10-D07）：
  // 优先 hostGroupId 现查的小组名（党小组改名后权限不断链），名称快照 hostGroup 仅作兜底，
  // 最后回退组织者所属小组。
  const hostGroupName = (group ? group.name : null)
    || activity.hostGroup
    || (activity.organizer ? (userOf(db, activity.organizer)?.partyGroup || null) : null);
  const policyRoles = POLICY_DEFAULTS.attendance.recorderByType[activity.type] || [];
  const isHostGroupLeader = isPartyGroupLeaderRole(actor.role)
    && !!hostGroupName && actor.partyGroup === hostGroupName
    && (!!group ? group.branchId === ownBranch(actor) : true);
  const isActivityOrganizer = activity.organizer === actor.id
    || (Array.isArray(activity.assignments)
      && activity.assignments.some((item) => item?.personId === actor.id && item.role === 'organizer'));

  if (activity.type === '党小组会') return isHostGroupLeader || isActivityOrganizer;
  if (policyRoles.length > 0) return policyRoles.includes(actor.role);
  return isActivityOrganizer;
}

export function attendanceWriteDeny(db, actor, attendance) {
  const activity = attendance?.activityId && activityOf(db, attendance.activityId);
  if (!activity) return { status: 400, error: '活动考勤必须关联已存在的活动' };
  if (!attendanceOperationAllowed(db, actor, activity, attendance.personId)) return { status: 403, error: '无权限：当前账号不能为该支部或活动登记此人员考勤' };
  if (!Object.values(AttendanceStatus).includes(attendance.status)) return { status: 400, error: '考勤状态无效' };
  return null;
}

/** 确认权（2026-10-22 第八轮 P1）：考勤确认只看角色，不看「上传位」。 */
export const ATTENDANCE_CONFIRM_ROLES = new Set(['disc-commissioner', ...SECRETARY_AND_DEPUTY_ROLES]);
const ATTENDANCE_CONFIRM_FIELDS = new Set(['confirmed', 'confirmedBy', 'confirmedAt']);

/** 是否为「只改确认字段」的变更（确认与上传留痕分离的判据）。 */
export function isAttendanceConfirmOnlyChange(previous, next) {
  if (!previous || !next) return false;
  const keys = new Set([...Object.keys(previous), ...Object.keys(next)]);
  const changed = [];
  for (const key of keys) {
    if (JSON.stringify(previous[key]) !== JSON.stringify(next[key])) changed.push(key);
  }
  return changed.length > 0 && changed.every((key) => ATTENDANCE_CONFIRM_FIELDS.has(key));
}

/**
 * 考勤确认门：纪检 / 支书 / 副支书可确认本支部考勤；
 * 只允许首次确认（已有确认人不得改写），且确认人必须是当前登录人。
 * @returns {{status:number,error:string}|null}
 */
export function attendanceConfirmDeny(db, actor, previous, next) {
  if (!actor) return { status: 401, error: '未登录' };
  if (!ATTENDANCE_CONFIRM_ROLES.has(actor.role)) return { status: 403, error: '无权限：考勤确认仅限纪检委员 / 支书 / 副支书' };
  if (!isAttendanceConfirmOnlyChange(previous, next)) return { status: 403, error: '无权限：考勤确认只能修改确认字段' };
  const activity = next?.activityId && activityOf(db, next.activityId);
  if (!activity) return { status: 400, error: '活动考勤必须关联已存在的活动' };
  if (ownBranch(actor) !== (activity.branchId || DEFAULT_BRANCH_ID)) return { status: 403, error: '无权限：不能确认其他支部的考勤' };
  if (previous.confirmedBy) return { status: 403, error: '考勤已确认，确认人留痕不可改写' };
  if (previous.returnedBy) return { status: 403, error: '该记录已打回，须由上传方重新确认后再确认' };
  if (next.confirmedBy !== actor.id) return { status: 403, error: '无权限：确认人须为当前登录人' };
  return null;
}

export function snapshotScopeDeny(db, payload, actor, read) {
  if (!ownBranch(actor)) return NO_BRANCH_MESSAGE;
  if (['users', 'branches'].some((key) => Object.prototype.hasOwnProperty.call(payload, key))) {
    return '无权限：成员与支部治理记录须走专用语义接口，不能通过整库快照写入';
  }
  const protectedKeys = ['workgroups', 'workgroupMembers', 'workgroupGrants', 'workgroupTasks', 'workgroupOutputs', 'attendanceRosters'];
  if (protectedKeys.some((key) => Object.prototype.hasOwnProperty.call(payload, key))) {
    return '无权限：工作组关系、授权与应到名单须走各自的语义 API，不能通过整库快照写入';
  }
  if (Array.isArray(payload.periodicArchives)) {
    const branchId = ownBranch(actor);
    const current = new Map((read ? read.rows('periodic_archive_submissions') : jsonRows(db, 'periodic_archive_submissions')).map((row) => [String(row.id), row]));
    const incomingIds = new Set();
    for (const row of payload.periodicArchives) {
      if (!row?.id || !row.branchId) return '周期归档写入必须包含记录 ID 与支部归属';
      if (incomingIds.has(String(row.id))) return '周期归档快照中记录 ID 不得重复';
      const previous = current.get(String(row.id));
      if (row.branchId !== branchId) {
        if (previous && previous.branchId === row.branchId && JSON.stringify(previous) === JSON.stringify(row)) {
          incomingIds.add(String(row.id));
          continue;
        }
        return '无权限：周期归档只能写入当前支部记录';
      }
      if (previous && (previous.branchId || DEFAULT_BRANCH_ID) !== branchId) return '无权限：不能跨支部修改周期归档';
      incomingIds.add(String(row.id));
    }
  }
  if (Array.isArray(payload.taskforces)) {
    const current = new Map((read ? read.rows('taskforces') : jsonRows(db, 'taskforces')).map((row) => [String(row.id), row]));
    const incomingIds = new Set(payload.taskforces.filter((row) => row?.id).map((row) => String(row.id)));
    for (const next of payload.taskforces) {
      if (!next?.id) continue;
      if (next.status !== undefined && !isTaskforceStatus(next.status)) {
        return `工作组状态无效：${String(next.status)}`;
      }
      const previous = current.get(String(next.id));
      if (!previous) return '无权限：新增工作组须走语义创建接口，以同时建立工作组、成员与主任务';
      if ((next.branchId || DEFAULT_BRANCH_ID) !== (previous.branchId || DEFAULT_BRANCH_ID)) return '无权限：工作组支部归属创建后不可修改';
      if (JSON.stringify(previous) !== JSON.stringify(next) && (previous.branchId || DEFAULT_BRANCH_ID) !== ownBranch(actor)) return '无权限：不能通过快照修改其他支部工作组';
      if ((next.workgroupId || workgroupIdFor('taskforce', next.id)) !== (previous.workgroupId || workgroupIdFor('taskforce', previous.id))) return '无权限：工作组关联创建后不可修改';
      // D-868：专班承办方与活动同口径——创建后不可改；历史缺省允许一次性补选。
      const prevScope = previous.organizingScope;
      const nextScope = next.organizingScope;
      if (prevScope && (prevScope !== nextScope || (previous.hostGroupId || null) !== (next.hostGroupId || null))) {
        return '无权限：专班承办方创建后不可修改';
      }
      if (!prevScope && nextScope) {
        if (!actor || !['org-commissioner', 'secretary', 'deputy-secretary'].includes(actor.role)) {
          return '无权限：补选专班承办方须由组织委员或支书操作';
        }
        const scopeDeny = taskforceScopeDeny(db, actor, next);
        if (scopeDeny) return scopeDeny;
      }
      if (memberIdentity(previous.members) !== memberIdentity(next.members)) return '无权限：工作组成员须走成员语义接口调整';
      const transitionedToTerminal = isTaskforceTerminalStatus(next.status) && (!previous || previous.status !== next.status);
      if (!transitionedToTerminal) continue;
      const approvedDissolution = isApprovedDissolution(previous, next);
      if (!approvedDissolution) return '无权限：工作组结束状态不能通过快照变更，须走工作组收尾接口或已排入的表决结论';
      if (!actor || !['org-commissioner', 'secretary', 'deputy-secretary'].includes(actor.role)) {
        return '无权限：当前角色不能确认工作组收尾';
      }
      if ((previous.branchId || DEFAULT_BRANCH_ID) !== ownBranch(actor)) return '无权限：不能跨支部结束工作组';
      const closureDeny = taskforceClosureDeny(db, previous);
      if (closureDeny) return `工作组尚未闭合，不能生效表决结论：${closureDeny.error}`;
    }
    for (const id of current.keys()) {
      if (!incomingIds.has(id)) return '无权限：工作组记录须保留；请使用撤销并留痕，不得经快照物理删除';
    }
  }
  if (Array.isArray(payload.activities)) {
    const incoming = new Map(payload.activities.filter((row) => row?.id).map((row) => [String(row.id), row]));
    const current = new Map((read ? read.rows('activities') : jsonRows(db, 'activities')).map((row) => [String(row.id), row]));
    for (const [id, row] of incoming) {
      const old = current.get(id);
      if (!old) return '无权限：新增活动须走活动语义写入口，以同时建立活动工作组';
      if (memberIdentity(old.assignments) !== memberIdentity(row.assignments)) {
        return '无权限：工作组成员关系须走 /workgroups/:id/members 语义接口调整';
      }
      if ((row.workgroupId || workgroupIdFor('activity', id)) !== (old.workgroupId || workgroupIdFor('activity', id))) return '无权限：活动工作组关联创建后不可修改';
      if ((row.organizingScope || '') !== (old.organizingScope || '') || (row.hostGroupId || null) !== (old.hostGroupId || null)) {
        return '无权限：活动承办范围与党小组归属创建后不可修改';
      }
      const changed = JSON.stringify(old) !== JSON.stringify(row);
      if (changed && isDisabledActivityHistory(db, old)) return '无权限：本支部已停用活动组织能力，已结束活动只读保留';
      if (changed && !activityOperationAllowed(db, actor, old)) return '无权限：不能通过快照修改其他范围的活动';
      if (row.branchId && row.branchId !== (old.branchId || DEFAULT_BRANCH_ID)) return '无权限：活动支部归属创建后不可修改';
    }
    for (const id of current.keys()) {
      if (!incoming.has(id)) return '无权限：活动物理删除须走级联删除接口';
    }
  }
  if (Array.isArray(payload.attendances)) {
    const incoming = payload.attendances;
    const pairKeys = new Set();
    for (const row of incoming) {
      const key = `${row?.activityId || ''}\u0000${row?.personId || ''}`;
      if (!row?.activityId || !row?.personId || pairKeys.has(key)) return '考勤快照中活动与人员必须唯一对应';
      pairKeys.add(key);
    }
    const current = read ? read.ids('attendances') : new Map(db.prepare('SELECT id, data FROM attendances').all().map((r) => [r.id, JSON.parse(r.data)]));
    const next = new Map(incoming.filter((row) => row?.id).map((row) => [String(row.id), row]));
    for (const [id, row] of next) {
      const old = current.get(id);
      const changed = !old || JSON.stringify(old) !== JSON.stringify(row);
      if (!changed) continue;
      if (isDisabledActivityHistory(db, activityOf(db, row.activityId, read))) return '无权限：本支部已停用活动组织能力，已结束活动的考勤只读保留';
      if (old && old.recordedBy !== row.recordedBy) return '无权限：考勤记录人留痕不可通过快照修改';
      // 2026-10-22（第八轮 2.8）：确认与「上传位 / 记录人留痕」分离——
      //   确认只改 confirmed/confirmedBy/confirmedAt，按确认权（纪检 / 支书 / 副支书）放行；
      //   不再拿 attendanceWriteDeny（上传位）去拦确认，也不允许借确认改 recordedBy。
      if (old && isAttendanceConfirmOnlyChange(old, row)) {
        const deny = attendanceConfirmDeny(db, actor, old, row);
        if (deny) return deny.error;
        continue;
      }
      if (!old && row.recordedBy && row.recordedBy !== actor.id) return '无权限：不能伪造考勤记录人';
      // 本人「线上参会」申报（SOP-B-5 / `declareOnlineAttend`）：只允许本人新增
      // 「请假 + onlineAttend=true + 未确认」的自述行；不得记出勤、不得代他人、不得写确认人。
      const selfOnlineDeclaration = !!actor
        && row.personId === actor.id
        && row.status === 'leave'
        && row.onlineAttend === true
        && !row.recordedBy;
      if (selfOnlineDeclaration) continue;
      const deny = attendanceWriteDeny(db, actor, row);
      if (deny) return deny.error;
    }
    for (const [id, row] of current) {
      if (next.has(id)) continue;
      if (isDisabledActivityHistory(db, activityOf(db, row.activityId, read))) return '无权限：本支部已停用活动组织能力，已结束活动的考勤只读保留';
      const deny = attendanceWriteDeny(db, actor, row);
      if (deny) return `无权限：不能删除该考勤记录（${deny.error}）`;
    }
  }
  return null;
}

function validAssignments(db, actor, assignments, { allowFormalRoster = false, hostGroupId = null, recruitmentScope = 'group', coordinatorId = null } = {}) {
  if (!Array.isArray(assignments)) return { ok: true, value: [] };
  if (!ownBranch(actor)) return { ok: false, status: 403, error: NO_BRANCH_MESSAGE };
  const hostGroup = hostGroupId ? groupOf(db, hostGroupId) : null;
  const seen = new Set();
  const rows = [];
  for (const item of assignments) {
    const roleAllowed = isWorkgroupMemberRole(item?.role) || (allowFormalRoster && item?.role === 'participant');
    if (!item || !item.personId || !roleAllowed) return { ok: false, status: 400, error: '工作组成员须包含有效 personId 与 organizer/deep 身份' };
    const personId = String(item.personId);
    if (seen.has(personId)) return { ok: false, status: 400, error: '同一人员只能登记一次工作组身份' };
    seen.add(personId);
    const user = userOf(db, personId);
    if (!user) return { ok: false, status: 400, error: `工作组成员不存在：${personId}` };
    if (memberBranch(user) !== ownBranch(actor)) return { ok: false, status: 403, error: '无权限：工作组成员须属于同一支部' };
    const row = { personId, role: item.role };
    // 2026-10-21 批次 499：深度参与者可跨党小组，但必须已有跨组招募标记与组织委员协调人。
    if (hostGroup && item.role === 'deep' && user.partyGroup && user.partyGroup !== hostGroup.name) {
      if (recruitmentScope !== 'cross-group' || !coordinatorId) {
        return { ok: false, status: 403, error: '跨党小组深度参与者须先由组织委员协调（标记跨组招募并指定协调人）' };
      }
      row.crossGroup = true;
      row.coordinatedBy = coordinatorId;
    }
    rows.push(row);
  }
  return { ok: true, value: rows };
}

export function createActivityWorkgroup(db, actor, activity) {
  const id = workgroupIdFor('activity', activity.id);
  // R9 Task 4.3：建组字段与编辑 / 归档同源（同一投影函数），避免两处各写一份。
  const workgroup = activityWorkgroupUpdate(db, { ...activity, workgroupId: id }, actor.id);
  const shapeDeny = workgroupShapeDeny(workgroup);
  if (shapeDeny) return { ok: false, status: 400, error: shapeDeny };
  workgroup.createdBy = actor.id;
  workgroup.createdAt = activity.createdAt || new Date().toISOString();
  workgroup.migrationState = 'ready';
  const assignmentRows = Array.isArray(activity.assignments) ? activity.assignments : [];
  const formalRoster = usesFormalMeetingRoster(activity);
  if (!formalRoster && assignmentRows.some((row) => row?.role === 'participant')) {
    return { ok: false, status: 400, error: '活动普通参与者请通过报名登记，不能写入工作组成员' };
  }
  const membership = validAssignments(db, actor, assignmentRows, {
    allowFormalRoster: formalRoster,
    hostGroupId: workgroup.hostGroupId,
    recruitmentScope: workgroup.recruitmentScope,
    coordinatorId: workgroup.crossGroupCoordinatorId,
  });
  if (!membership.ok) return membership;
  const members = workgroupMembers(membership.value);
  // 2026-10-21 批次 499：兼容镜像 assignments 与成员主源同形（含 crossGroup/coordinatedBy）。
  activity.assignments = membership.value;
  const run = db.transaction(() => {
    // 活动行用裸 INSERT：`db.js` 的 `idx_activities_source_branch`（支部 × 党委原件）是部分唯一索引，
    // `INSERT OR REPLACE` 会静默替换冲突副本；唯一冲突转 409（判例 signup-write-guard.js:105-116）。
    try {
      db.prepare('INSERT INTO activities (id, data) VALUES (?, ?)').run(activity.id, JSON.stringify(activity));
    } catch (e) {
      if (/UNIQUE constraint failed/i.test(String(e && e.message))) {
        throw Object.assign(new Error('同一支部对同一党委活动只能保留一条副本'), { uniqueConflict: true });
      }
      throw e;
    }
    put(db, 'workgroups', workgroup);
    for (const member of members) {
      const row = {
        id: memberIdFor(id, member.personId), branchId: activity.branchId, workgroupId: id,
        personId: member.personId, role: member.role, status: 'active',
        // 2026-10-21 批次 499：跨党小组深参的标记与协调人须随建组写入
        ...(member.crossGroup ? { crossGroup: true, coordinatedBy: member.coordinatedBy || null } : {}),
        createdBy: actor.id, createdAt: workgroup.createdAt,
      };
      put(db, 'workgroup_members', row);
    }
  });
  try {
    run();
  } catch (e) {
    if (e && e.uniqueConflict) return { ok: false, status: 409, error: e.message };
    throw e;
  }
  return { ok: true, workgroup };
}

export function createTaskforceWorkgroup(db, actor, taskforce) {
  if (!ownBranch(actor)) return { ok: false, status: 403, error: NO_BRANCH_MESSAGE };
  const scopeDeny = taskforceScopeDeny(db, actor, taskforce);
  if (scopeDeny) return { ok: false, status: 400, error: scopeDeny };
  const id = workgroupIdFor('taskforce', taskforce.id);
  const workgroup = {
    id, branchId: ownBranch(actor), kind: 'taskforce', sourceType: 'taskforce', sourceId: taskforce.id,
    name: taskforce.name || taskforce.id, status: workgroupStatusForTaskforce(taskforce.status),
    organizingScope: taskforce.organizingScope,
    hostGroupId: taskforce.organizingScope === ACTIVITY_SCOPES.PARTY_GROUP ? (taskforce.hostGroupId || null) : null,
    createdBy: actor.id, createdAt: taskforce.createdAt || new Date().toISOString(), migrationState: 'ready',
  };
  const shapeDeny = workgroupShapeDeny(workgroup);
  if (shapeDeny) return { ok: false, status: 400, error: shapeDeny };
  const membership = validAssignments(db, actor, taskforce.members || []);
  if (!membership.ok) return membership;
  const run = db.transaction(() => {
    put(db, 'taskforces', taskforce);
    put(db, 'workgroups', workgroup);
    for (const member of membership.value) {
      put(db, 'workgroup_members', {
        id: memberIdFor(id, member.personId), branchId: workgroup.branchId, workgroupId: id,
        personId: member.personId, role: member.role, status: 'active',
        createdBy: actor.id, createdAt: workgroup.createdAt,
      });
    }
    const purpose = String(taskforce.task || '').trim();
    if (purpose) put(db, 'workgroup_tasks', {
      id: `wgt-purpose-${taskforce.id}`, branchId: workgroup.branchId, workgroupId: id,
      title: purpose, status: TaskStatus.OPEN, isPurpose: true,
      createdBy: actor.id, createdAt: workgroup.createdAt,
    });
    if (purpose) bumpCollectionVersion(db, 'workgroup_tasks');
  });
  run();
  return { ok: true, workgroup };
}

export function registerWorkgroupRoutes(router, db) {
  router.get('/workgroups', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.json([]);
    const branchId = actorBranchId(req.actor) || req.query.branchId || null;
    const rows = jsonRows(db, 'workgroups').filter((row) => row.branchId === branchId);
    res.json(rows);
  });
  router.get('/workgroup-members', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.json([]);
    const branchId = actorBranchId(req.actor) || req.query.branchId || null;
    res.json(jsonRows(db, 'workgroup_members').filter((row) => row.branchId === branchId && row.status !== 'removed'));
  });
  router.get('/workgroup-grants', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.json([]);
    const branchId = actorBranchId(req.actor) || req.query.branchId;
    res.json(jsonRows(db, 'workgroup_grants').filter((row) =>
      row.personId === req.actor.id && row.status === 'active' && row.branchId === branchId));
  });
  router.get('/workgroups/:id/members', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.status(400).json({ error: selectionRequired });
    if (req.actor.role === 'party-staff' && req.query.branchId !== workgroup.branchId) return res.status(403).json({ error: '无权限：工作组不属于所选支部' });
    if (ownBranch(req.actor) !== workgroup.branchId && req.actor.role !== 'party-staff') return res.status(403).json({ error: '无权限：工作组不属于当前支部' });
    res.json(membersOf(db, workgroup.id));
  });
  router.put('/workgroups/:id/members', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    if (!canManageWorkgroup(db, req.actor, workgroup)) return res.status(403).json({ error: '无权限：当前角色不能批量保存工作组成员与授权' });
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    if (isDisabledTaskforceHistory(db, workgroup)) return res.status(409).json({ error: '本支部已停用专班工作组；历史成员与授权记录只读保留' });

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    if (Object.keys(body).some((key) => key !== 'members') || !Array.isArray(body.members)) {
      return res.status(400).json({ error: '批量保存仅接受完整 members 列表' });
    }
    const allowedMemberFields = new Set(['personId', 'role', 'templateKey', 'permissionKeys', 'reason']);
    const hostGroup = workgroup.hostGroupId ? groupOf(db, workgroup.hostGroupId) : null;
    const desired = [];
    const seen = new Set();
    for (const item of body.members) {
      if (!item || typeof item !== 'object' || Array.isArray(item)
        || Object.keys(item).some((key) => !allowedMemberFields.has(key))) {
        return res.status(400).json({ error: '成员条目包含无效字段；操作者与审计字段由服务端生成' });
      }
      const personId = String(item.personId || '');
      if (!personId || !MEMBER_ROLES.has(item.role)) return res.status(400).json({ error: '工作组成员须提供 personId 与 organizer/deep 身份' });
      if (seen.has(personId)) return res.status(400).json({ error: `成员重复：${personId}` });
      seen.add(personId);
      const person = userOf(db, personId);
      if (!person) return res.status(400).json({ error: `工作组成员不存在：${personId}` });
      if (memberBranch(person) !== workgroup.branchId) return res.status(403).json({ error: `无权限：工作组成员须属于同一支部（${personId}）` });

      const templates = WORKGROUP_PERMISSION_TEMPLATES_BY_KIND[workgroup.kind];
      const allowedPermissionKeys = new Set(Object.values(templates || {}).flat());
      const templateKey = item.templateKey == null || item.templateKey === '' ? null : String(item.templateKey);
      if (templateKey && !Object.hasOwn(templates || {}, templateKey)) {
        return res.status(400).json({ error: `权限模板无效：${templateKey}` });
      }
      const permissionKeys = item.permissionKeys === undefined
        ? [...(templateKey ? templates[templateKey] : [])]
        : item.permissionKeys;
      if (!Array.isArray(permissionKeys) || permissionKeys.some((key) => typeof key !== 'string' || !allowedPermissionKeys.has(key))) {
        return res.status(400).json({ error: `成员权限项无效：${personId}` });
      }
      if (item.reason !== undefined && typeof item.reason !== 'string') return res.status(400).json({ error: `授权说明须为文本：${personId}` });
      // 2026-10-21 批次 499：跨党小组深度参与者必须有跨组招募标记与组织委员协调人
      const crossGroup = !!hostGroup && item.role === 'deep'
        && !!person.partyGroup && person.partyGroup !== hostGroup.name;
      if (crossGroup && (workgroup.recruitmentScope !== 'cross-group' || !workgroup.crossGroupCoordinatorId)) {
        return res.status(403).json({ error: '跨党小组深度参与者须先由组织委员协调（标记跨组招募并指定协调人）' });
      }
      desired.push({
        personId, role: item.role, templateKey,
        permissionKeys: [...new Set(permissionKeys)].sort(),
        reason: (item.reason || '').trim(),
        ...(crossGroup ? { crossGroup: true, coordinatedBy: workgroup.crossGroupCoordinatorId } : {}),
      });
    }

    const sourceTable = workgroup.sourceType === 'activity' ? 'activities' : 'taskforces';
    const source = rowOf(db, sourceTable, workgroup.sourceId);
    if (!source || (source.branchId || DEFAULT_BRANCH_ID) !== workgroup.branchId) {
      return res.status(409).json({ error: '工作组所属业务记录缺失或支部归属不一致' });
    }
    const sourceKey = workgroup.kind === 'activity' ? 'assignments' : 'members';
    const originalSourceRows = Array.isArray(source[sourceKey]) ? source[sourceKey] : [];
    const preservedRows = originalSourceRows.filter((row) => !isWorkgroupMemberRole(row?.role));
    const priorSourceByPerson = new Map(originalSourceRows
      .filter((row) => isWorkgroupMemberRole(row?.role))
      .map((row) => [String(row.personId), row]));
    const mirroredRows = desired.map((member) => {
      const previous = priorSourceByPerson.get(member.personId);
      const cross = member.crossGroup ? { crossGroup: true, coordinatedBy: member.coordinatedBy } : {};
      return workgroup.kind === 'taskforce'
        ? { personId: member.personId, role: member.role, contributions: previous?.contributions || [], ...cross }
        : { personId: member.personId, role: member.role, ...cross };
    });
    source[sourceKey] = [...preservedRows, ...mirroredRows];
    if (workgroup.kind === 'activity') {
      // 组织者默认来自承办党小组；新指定的他组组织者必须已有跨组说明（批次 502）。
      const organizerId = mirroredRows.find((row) => row.role === 'organizer')?.personId || null;
      const organizerChanged = (source.organizer || null) !== organizerId;
      if (organizerChanged && organizerId && hostGroup) {
        const person = userOf(db, organizerId);
        const crossGroup = !!person?.partyGroup && person.partyGroup !== hostGroup.name;
        if (crossGroup && !String(source.organizerExceptionReason || '').trim()) {
          return res.status(400).json({ error: '组织者一般由承办党小组承担；请填写组织者跨组说明' });
        }
      }
      source.organizer = organizerId;
    }

    const now = new Date().toISOString();
    const existingRows = jsonRows(db, 'workgroup_members').filter((row) => row.workgroupId === workgroup.id);
    const existingByPerson = new Map(existingRows.map((row) => [String(row.personId), row]));
    const desiredByPerson = new Map(desired.map((row) => [row.personId, row]));
    const memberWrites = [];
    for (const current of existingRows.filter((row) => row.status !== 'removed' && !desiredByPerson.has(String(row.personId)))) {
      memberWrites.push({ ...current, status: 'removed', removedBy: req.actor.id, removedAt: now });
    }
    for (const member of desired) {
      const previous = existingByPerson.get(member.personId);
      memberWrites.push({
        id: memberIdFor(workgroup.id, member.personId), branchId: workgroup.branchId,
        workgroupId: workgroup.id, personId: member.personId, role: member.role, status: 'active',
        ...(member.crossGroup ? { crossGroup: true, coordinatedBy: member.coordinatedBy } : {}),
        createdBy: previous?.createdBy || req.actor.id, createdAt: previous?.createdAt || now,
        updatedBy: req.actor.id, updatedAt: now,
      });
    }

    const grants = jsonRows(db, 'workgroup_grants').filter((row) => row.workgroupId === workgroup.id);
    const desiredGrant = new Map(desired.map((member) => [member.personId, member]));
    const grantWrites = [];
    const retainedGrantIds = new Set();
    for (const grant of grants.filter((row) => row.status === 'active')) {
      const member = desiredGrant.get(String(grant.personId));
      const sameGrant = member && member.permissionKeys.length > 0
        && grant.templateKey === member.templateKey
        && JSON.stringify([...(grant.permissionKeys || [])].sort()) === JSON.stringify(member.permissionKeys)
        && String(grant.reason || '') === member.reason;
      if (sameGrant && !retainedGrantIds.has(member.personId)) {
        retainedGrantIds.add(member.personId);
        continue;
      }
      grantWrites.push({
        ...grant, status: 'revoked', revokedBy: req.actor.id, revokedAt: now,
        revocationReason: member ? 'membership-permissions-replaced' : 'membership-removed',
      });
    }
    for (const member of desired) {
      if (member.permissionKeys.length === 0 || retainedGrantIds.has(member.personId)) continue;
      grantWrites.push({
        id: `wgg-${randomUUID().slice(0, 12)}`, branchId: workgroup.branchId,
        workgroupId: workgroup.id, personId: member.personId, templateKey: member.templateKey,
        permissionKeys: member.permissionKeys, status: 'active', reason: member.reason,
        grantedBy: req.actor.id, grantedAt: now,
      });
    }

    const sourceCollection = workgroup.sourceType === 'activity' ? 'activities' : 'taskforces';
    const run = db.transaction(() => {
      for (const row of memberWrites) put(db, 'workgroup_members', row);
      for (const row of grantWrites) put(db, 'workgroup_grants', row);
      put(db, sourceTable, source);
      bumpCollectionVersion(db, 'workgroup_members');
      if (grantWrites.length > 0) bumpCollectionVersion(db, 'workgroup_grants');
      bumpCollectionVersion(db, sourceCollection);
    });
    run();
    res.json({
      members: membersOf(db, workgroup.id),
      grants: jsonRows(db, 'workgroup_grants').filter((row) => row.workgroupId === workgroup.id),
    });
  });
  router.post('/workgroups/:id/members', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    if (!canManageWorkgroup(db, req.actor, workgroup) && !hasWorkgroupPermission(db, workgroup.id, req.actor.id, 'workgroup.members.manage')) return res.status(403).json({ error: '无权限：当前角色不能调整该工作组成员' });
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    if (isDisabledTaskforceHistory(db, workgroup)) return res.status(409).json({ error: '本支部已停用专班工作组；历史成员记录只读保留' });
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const personId = String(body.personId || '');
    if (!personId || !MEMBER_ROLES.has(body.role)) return res.status(400).json({ error: '工作组只登记组织者或深度参与者；普通参与者请走活动报名' });
    const person = userOf(db, personId);
    if (!person) return res.status(400).json({ error: '工作组成员不存在' });
    if (memberBranch(person) !== workgroup.branchId) return res.status(403).json({ error: '无权限：工作组成员须属于同一支部' });
    // 2026-10-21 批次 499：单加成员与批量保存同一判据——跨党小组深参必须先有招募标记与协调人。
    const hostGroup = workgroup.hostGroupId ? groupOf(db, workgroup.hostGroupId) : null;
    const crossGroup = !!hostGroup && body.role === 'deep'
      && !!person.partyGroup && person.partyGroup !== hostGroup.name;
    if (crossGroup && (workgroup.recruitmentScope !== 'cross-group' || !workgroup.crossGroupCoordinatorId)) {
      return res.status(403).json({ error: '跨党小组深度参与者须先由组织委员协调（标记跨组招募并指定协调人）' });
    }
    const id = memberIdFor(workgroup.id, personId);
    const previous = rowOf(db, 'workgroup_members', id);
    const row = {
      id, branchId: workgroup.branchId, workgroupId: workgroup.id, personId, role: body.role,
      status: 'active', createdBy: previous?.createdBy || req.actor.id,
      createdAt: previous?.createdAt || new Date().toISOString(), updatedBy: req.actor.id, updatedAt: new Date().toISOString(),
      ...(crossGroup ? { crossGroup: true, coordinatedBy: workgroup.crossGroupCoordinatorId } : {}),
    };
    const sourceTable = workgroup.sourceType === 'activity' ? 'activities' : 'taskforces';
    const source = rowOf(db, sourceTable, workgroup.sourceId);
    if (!source) return res.status(409).json({ error: '工作组所属业务记录不存在' });
    if (workgroup.kind === 'activity' && body.role === 'organizer' && hostGroup
      && !!person.partyGroup && person.partyGroup !== hostGroup.name
      && !String(source.organizerExceptionReason || '').trim()) {
      return res.status(400).json({ error: '组织者一般由承办党小组承担；请填写组织者跨组说明' });
    }
    if (workgroup.kind === 'activity') {
      const assignments = (Array.isArray(source.assignments) ? source.assignments : [])
        .filter((item) => item.personId !== personId || !isWorkgroupMemberRole(item.role));
      assignments.push({ personId, role: body.role, ...(crossGroup ? { crossGroup: true, coordinatedBy: workgroup.crossGroupCoordinatorId } : {}) });
      source.assignments = assignments;
    } else {
      const existingMembers = Array.isArray(source.members) ? source.members : [];
      const priorMirror = existingMembers.find((item) => item.personId === personId);
      const members = existingMembers.filter((item) => item.personId !== personId);
      // R9 Task 4.2：按 personId 合并历史 contributions——加入 / 重加成员不得清空既有贡献镜像。
      members.push({ personId, role: body.role, contributions: Array.isArray(priorMirror?.contributions) ? priorMirror.contributions : [] });
      if (priorMirror?.crossGroup) {
        members[members.length - 1].crossGroup = true;
        members[members.length - 1].coordinatedBy = priorMirror.coordinatedBy || null;
      }
      source.members = members;
    }
    const collection = workgroup.sourceType === 'activity' ? 'activities' : 'taskforces';
    const table = sourceTable;
    const run = db.transaction(() => {
      put(db, 'workgroup_members', row);
      put(db, table, source);
      bumpCollectionVersion(db, collection);
      // R10-D12：单条成员写口也要推进成员集合版本，否则别的设备永远看不到。
      bumpCollectionVersion(db, 'workgroup_members');
    });
    run();
    res.status(previous ? 200 : 201).json(row);
  });
  router.delete('/workgroups/:id/members/:personId', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    if (!canManageWorkgroup(db, req.actor, workgroup) && !hasWorkgroupPermission(db, workgroup.id, req.actor.id, 'workgroup.members.manage')) return res.status(403).json({ error: '无权限：当前角色不能调整该工作组成员' });
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    if (isDisabledTaskforceHistory(db, workgroup)) return res.status(409).json({ error: '本支部已停用专班工作组；历史成员记录只读保留' });
    const id = memberIdFor(workgroup.id, String(req.params.personId));
    const current = rowOf(db, 'workgroup_members', id);
    if (!current) return res.status(404).json({ error: '工作组成员不存在' });
    const sourceTable = workgroup.sourceType === 'activity' ? 'activities' : 'taskforces';
    const source = rowOf(db, sourceTable, workgroup.sourceId);
    if (!source) return res.status(409).json({ error: '工作组所属业务记录不存在' });
    const collection = workgroup.sourceType === 'activity' ? 'activities' : 'taskforces';
    const sourceMembers = workgroup.kind === 'activity'
      ? (Array.isArray(source.assignments) ? source.assignments : [])
      : (Array.isArray(source.members) ? source.members : []);
    if (workgroup.kind === 'activity') {
      source.assignments = sourceMembers.filter((item) => item.personId !== current.personId || !isWorkgroupMemberRole(item.role));
      source.organizer = source.assignments.find((item) => item.role === 'organizer')?.personId || null;
    }
    const removedAt = new Date().toISOString();
    if (workgroup.kind !== 'activity') {
      // R10-D01（批次 504）：移出保留贡献——成员行从 members 移到 formerMembers（带 contributions），
      //   不再整行 filter 掉；活跃成员视图不受影响，历史贡献可回查。
      const removed = sourceMembers.find((item) => item.personId === current.personId) || { personId: current.personId };
      source.members = sourceMembers.filter((item) => item.personId !== current.personId);
      source.formerMembers = [
        ...(Array.isArray(source.formerMembers) ? source.formerMembers.filter((item) => item.personId !== current.personId) : []),
        { ...removed, status: 'removed', removedBy: req.actor.id, removedAt },
      ];
    }
    const memberGrants = grantsRevokedByMembershipRemoval(jsonRows(db, 'workgroup_grants'), {
      workgroupId: workgroup.id, personId: current.personId, removedBy: req.actor.id, removedAt,
    });
    const run = db.transaction(() => {
      put(db, 'workgroup_members', { ...current, status: 'removed', removedBy: req.actor.id, removedAt });
      for (const grant of memberGrants) put(db, 'workgroup_grants', grant);
      put(db, sourceTable, source);
      bumpCollectionVersion(db, collection);
      bumpCollectionVersion(db, 'workgroup_members');
      if (memberGrants.length > 0) bumpCollectionVersion(db, 'workgroup_grants');
    });
    run();
    res.status(204).end();
  });
  /**
   * 跨组招募协调标记（2026-10-21 批次 499）。
   * 组织委员只在**协调面**留「已协调 / 撤销协调」这一枚状态，不因此获得活动写权：
   *   · 不改 assignments 成员关系，只给既有跨组深参行补 coordinatedBy / coordinatedAt；
   *   · 活动与工作组各留 crossGroupCoordinatedBy / At，供组织台清单与活动详情只读展示。
   */
  router.post('/workgroups/:id/coordinate', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    if (workgroup.kind !== 'activity') return res.status(400).json({ error: '仅活动工作组需要跨组招募协调' });
    if ((workgroup.branchId || DEFAULT_BRANCH_ID) !== ownBranch(req.actor)) return res.status(403).json({ error: '无权限：工作组不属于当前支部' });
    if (!['org-commissioner', 'secretary', 'deputy-secretary'].includes(req.actor.role)) {
      return res.status(403).json({ error: '无权限：跨组招募协调由组织委员（或支书 / 副支书）办理' });
    }
    if (workgroup.recruitmentScope !== 'cross-group' || !workgroup.crossGroupCoordinatorId) {
      return res.status(409).json({ error: '该活动未标记跨组招募，无需协调' });
    }
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const action = body.action || 'complete';
    if (!['complete', 'reset'].includes(action)) return res.status(400).json({ error: '协调动作仅支持 complete / reset' });
    const completed = action === 'complete';
    const now = new Date().toISOString();
    const nextGroup = {
      ...workgroup,
      crossGroupCoordinatedBy: completed ? req.actor.id : null,
      crossGroupCoordinatedAt: completed ? now : null,
      updatedBy: req.actor.id, updatedAt: now,
    };
    const source = rowOf(db, 'activities', workgroup.sourceId);
    if (!source) return res.status(409).json({ error: '工作组所属业务记录缺失' });
    const members = jsonRows(db, 'workgroup_members')
      .filter((row) => row.workgroupId === workgroup.id && row.status !== 'removed' && row.crossGroup);
    const memberWrites = members.map((row) => ({
      ...row,
      coordinatedBy: completed ? req.actor.id : workgroup.crossGroupCoordinatorId,
      ...(completed ? { coordinatedAt: now } : { coordinatedAt: null }),
      updatedBy: req.actor.id, updatedAt: now,
    }));
    const nextAssignments = (Array.isArray(source.assignments) ? source.assignments : []).map((row) => (
      row.crossGroup
        ? { ...row, coordinatedBy: completed ? req.actor.id : workgroup.crossGroupCoordinatorId, ...(completed ? { coordinatedAt: now } : {}) }
        : row
    ));
    const nextSource = { ...source, assignments: nextAssignments };
    const run = db.transaction(() => {
      put(db, 'workgroups', nextGroup);
      for (const row of memberWrites) put(db, 'workgroup_members', row);
      put(db, 'activities', nextSource);
      bumpCollectionVersion(db, 'workgroup_members');
      bumpCollectionVersion(db, 'activities');
    });
    run();
    res.json({ workgroup: nextGroup, members: membersOf(db, workgroup.id) });
  });
  router.get('/workgroups/:id/grants', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.status(400).json({ error: selectionRequired });
    if (req.actor.role === 'party-staff' && req.query.branchId !== workgroup.branchId) return res.status(403).json({ error: '无权限：工作组不属于所选支部' });
    if (!canManageWorkgroup(db, req.actor, workgroup) && req.actor.role !== 'party-staff') return res.status(403).json({ error: '无权限：不能查看该工作组的授权留痕' });
    res.json(jsonRows(db, 'workgroup_grants').filter((row) => row.workgroupId === workgroup.id));
  });
  router.post('/workgroups/:id/grants', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    if (!canManageWorkgroup(db, req.actor, workgroup)) return res.status(403).json({ error: '无权限：当前角色不能授予该工作组权限' });
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    if (isDisabledTaskforceHistory(db, workgroup)) return res.status(409).json({ error: '本支部已停用专班工作组；历史授权记录只读保留' });
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const personId = String(body.personId || '');
    const member = workgroupMembers(membersOf(db, workgroup.id)).find((row) => row.personId === personId);
    if (!member) return res.status(400).json({ error: '权限对象须先登记为该工作组成员' });
    const templates = WORKGROUP_PERMISSION_TEMPLATES_BY_KIND[workgroup.kind] || {};
    const templateKey = typeof body.templateKey === 'string' ? body.templateKey : '';
    if (templateKey && !Object.hasOwn(templates, templateKey)) return res.status(400).json({ error: '权限模板无效' });
    const suggested = templates[templateKey] || [];
    const permissionKeys = body.permissionKeys === undefined ? [...suggested] : body.permissionKeys;
    const allowedPermissionKeys = new Set(Object.values(templates).flat());
    if (!Array.isArray(permissionKeys) || permissionKeys.some((key) => !allowedPermissionKeys.has(key))) {
      return res.status(400).json({ error: '权限项无效' });
    }
    const row = {
      id: `wgg-${randomUUID().slice(0, 12)}`, branchId: workgroup.branchId,
      workgroupId: workgroup.id, personId, templateKey: templateKey || null,
      permissionKeys: [...new Set(permissionKeys)], status: 'active', reason: String(body.reason || '').trim(),
      grantedBy: req.actor.id, grantedAt: new Date().toISOString(),
    };
    put(db, 'workgroup_grants', row);
    bumpCollectionVersion(db, 'workgroup_grants');
    res.status(201).json(row);
  });
  router.post('/workgroups/:id/grants/:grantId/revoke', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    const current = rowOf(db, 'workgroup_grants', req.params.grantId);
    if (!workgroup || !current || current.workgroupId !== workgroup.id) return res.status(404).json({ error: '授权记录不存在' });
    if (!canManageWorkgroup(db, req.actor, workgroup)) return res.status(403).json({ error: '无权限：当前角色不能撤回该工作组授权' });
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    if (current.status === 'revoked') return res.json(current);
    const next = { ...current, status: 'revoked', revokedBy: req.actor.id, revokedAt: new Date().toISOString() };
    put(db, 'workgroup_grants', next);
    bumpCollectionVersion(db, 'workgroup_grants');
    res.json(next);
  });
  router.get('/workgroups/:id/tasks', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.status(400).json({ error: selectionRequired });
    if (req.actor.role === 'party-staff' && req.query.branchId !== workgroup.branchId) return res.status(403).json({ error: '无权限：工作组不属于所选支部' });
    if (workgroup.branchId !== ownBranch(req.actor) && req.actor.role !== 'party-staff') return res.status(403).json({ error: '无权限：工作组不属于当前支部' });
    ensureTaskforcePurposeTask(db, workgroup); // 兼容旧专班：把原任务字段幂等迁移为可闭合的主任务
    res.json(jsonRows(db, 'workgroup_tasks').filter((row) => row.workgroupId === workgroup.id));
  });
  router.post('/workgroups/:id/tasks', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    if (!canManageWorkgroup(db, req.actor, workgroup) && !hasWorkgroupPermission(db, workgroup.id, req.actor.id, 'task.manage')) return res.status(403).json({ error: '无权限：不能在该工作组新增任务' });
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) return res.status(400).json({ error: '任务标题不能为空' });
    const workgroupTasks = jsonRows(db, 'workgroup_tasks').filter((row) => row.workgroupId === workgroup.id);
    const taskforce = workgroup.kind === 'taskforce' ? rowOf(db, 'taskforces', workgroup.sourceId) : null;
    const purposeRepair = workgroup.kind === 'taskforce' && body.isPurpose === true
      && workgroupTasks.length === 0 && !String(taskforce?.task || '').trim();
    if (body.isPurpose === true && !purposeRepair) return res.status(400).json({ error: '主任务只能在旧工作组尚无任务记录时，经人工核对后补登记一次' });
    if (!isTaskforcePackageEnabled(db, workgroup) && !purposeRepair) return res.status(409).json({ error: '本支部已停用专班工作组；在办任务可继续完成，不能新增任务' });
    if (body.capabilityPackageId && !CAPABILITY_PACKAGE_BY_ID.has(String(body.capabilityPackageId))) {
      return res.status(400).json({ error: '任务关联的业务能力包不存在' });
    }
    if (body.activityId) {
      const activity = activityOf(db, body.activityId);
      if (!activity || (activity.branchId || DEFAULT_BRANCH_ID) !== workgroup.branchId) return res.status(403).json({ error: '无权限：任务关联活动须属于同一支部' });
    }
    const id = body.id ? String(body.id) : `wgt-${randomUUID().slice(0, 12)}`;
    if (rowOf(db, 'workgroup_tasks', id)) return res.status(409).json({ error: '任务记录 id 已存在' });
    const row = {
      id, branchId: workgroup.branchId,
      workgroupId: workgroup.id, title, status: TaskStatus.OPEN, activityId: body.activityId || null,
      capabilityPackageId: body.capabilityPackageId || null, ...(purposeRepair ? { isPurpose: true, migrationState: 'manually-verified' } : null),
      createdBy: req.actor.id, createdAt: new Date().toISOString(),
    };
    put(db, 'workgroup_tasks', row);
    bumpCollectionVersion(db, 'workgroup_tasks');
    res.status(201).json(row);
  });
  router.patch('/workgroups/:id/tasks/:taskId', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    const task = rowOf(db, 'workgroup_tasks', req.params.taskId);
    if (!workgroup || !task || task.workgroupId !== workgroup.id) return res.status(404).json({ error: '工作组任务不存在' });
    if (task.branchId !== workgroup.branchId || ownBranch(req.actor) !== workgroup.branchId) {
      return res.status(403).json({ error: '无权限：任务与当前支部不一致' });
    }
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    if (!canManageWorkgroup(db, req.actor, workgroup) && !hasWorkgroupPermission(db, workgroup.id, req.actor.id, 'task.complete')) {
      return res.status(403).json({ error: '无权限：不能更新该工作组任务' });
    }
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    if (![TaskStatus.IN_PROGRESS, TaskStatus.COMPLETED, TaskStatus.CANCELLED].includes(body.status)) return res.status(400).json({ error: '任务状态只能更新为进行中、已完成或已取消' });
    const allowed = task.status === TaskStatus.OPEN ? [TaskStatus.IN_PROGRESS, TaskStatus.COMPLETED, TaskStatus.CANCELLED]
      : task.status === TaskStatus.IN_PROGRESS ? [TaskStatus.COMPLETED, TaskStatus.CANCELLED] : [];
    if (!allowed.includes(body.status)) return res.status(409).json({ error: '任务已闭合或状态流转不允许' });
    const at = new Date().toISOString();
    const next = {
      ...task, status: body.status, updatedBy: req.actor.id, updatedAt: at,
      ...(body.status === TaskStatus.COMPLETED ? { completedBy: req.actor.id, completedAt: at } : null),
      ...(body.status === TaskStatus.CANCELLED ? { cancelledBy: req.actor.id, cancelledAt: at, cancellationNote: String(body.note || '').trim() } : null),
    };
    put(db, 'workgroup_tasks', next);
    bumpCollectionVersion(db, 'workgroup_tasks');
    res.json(next);
  });
  router.get('/workgroups/:id/outputs', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.status(400).json({ error: selectionRequired });
    if (req.actor.role === 'party-staff' && req.query.branchId !== workgroup.branchId) return res.status(403).json({ error: '无权限：工作组不属于所选支部' });
    if (workgroup.branchId !== ownBranch(req.actor) && req.actor.role !== 'party-staff') return res.status(403).json({ error: '无权限：工作组不属于当前支部' });
    res.json(jsonRows(db, 'workgroup_outputs').filter((row) => row.workgroupId === workgroup.id));
  });
  router.post('/workgroups/:id/outputs', requireAuth(db), (req, res) => {
    const workgroup = workgroupOf(db, req.params.id);
    if (!workgroup) return res.status(404).json({ error: '工作组不存在' });
    if (!canManageWorkgroup(db, req.actor, workgroup) && !hasWorkgroupPermission(db, workgroup.id, req.actor.id, 'output.submit')) return res.status(403).json({ error: '无权限：不能向该工作组提交产出' });
    if (sendWorkgroupWriteDeny(res, workgroup)) return;
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) return res.status(400).json({ error: '产出标题不能为空' });
    if (body.capabilityPackageId && !CAPABILITY_PACKAGE_BY_ID.has(String(body.capabilityPackageId))) {
      return res.status(400).json({ error: '产出关联的业务能力包不存在' });
    }
    if (isDisabledTaskforceHistory(db, workgroup)) return res.status(409).json({ error: '本支部已停用专班工作组；历史产出只读保留' });
    if (body.taskId) {
      const task = rowOf(db, 'workgroup_tasks', body.taskId);
      if (!task || task.workgroupId !== workgroup.id || task.branchId !== workgroup.branchId) return res.status(403).json({ error: '无权限：产出所关联任务不属于该工作组' });
      if (!isTaskforcePackageEnabled(db, workgroup) && ![TaskStatus.OPEN, TaskStatus.IN_PROGRESS].includes(task.status)) {
        return res.status(409).json({ error: '本支部已停用专班工作组；只能为尚未闭合的在办任务登记收尾产出' });
      }
    }
    if (!isTaskforcePackageEnabled(db, workgroup) && !body.taskId) return res.status(409).json({ error: '本支部已停用专班工作组；收尾产出须关联尚未闭合的在办任务' });
    if (body.activityId) {
      const activity = activityOf(db, body.activityId);
      if (!activity || (activity.branchId || DEFAULT_BRANCH_ID) !== workgroup.branchId) return res.status(403).json({ error: '无权限：产出关联活动须属于同一支部' });
    }
    const id = body.id ? String(body.id) : `wgo-${randomUUID().slice(0, 12)}`;
    if (rowOf(db, 'workgroup_outputs', id)) return res.status(409).json({ error: '产出记录 id 已存在' });
    const row = {
      id, branchId: workgroup.branchId,
      workgroupId: workgroup.id, taskId: body.taskId || null, activityId: body.activityId || null,
      capabilityPackageId: body.capabilityPackageId || null, title, description: String(body.description || ''),
      // R10-D01：产出保留归属人，便于移出成员后回查贡献。
      personId: body.personId ? String(body.personId) : req.actor.id,
      kind: body.kind || 'contribution', contributionId: body.contributionId || null,
      submittedBy: req.actor.id, submittedAt: new Date().toISOString(), status: OutputStatus.SUBMITTED,
    };
    put(db, 'workgroup_outputs', row);
    bumpCollectionVersion(db, 'workgroup_outputs');
    res.status(201).json(row);
  });
  router.post('/taskforces/:id/dissolution', requireAuth(db), (req, res) => {
    const taskforce = rowOf(db, 'taskforces', req.params.id);
    if (!taskforce) return res.status(404).json({ error: '工作组不存在' });
    if (!['org-commissioner', ...SECRETARY].includes(req.actor.role)) {
      return res.status(403).json({ error: '无权限：当前角色不能办理专班工作组收尾' });
    }
    if ((taskforce.branchId || DEFAULT_BRANCH_ID) !== ownBranch(req.actor)) {
      return res.status(403).json({ error: '无权限：不能跨支部办理工作组收尾' });
    }
    if (taskforce.status !== TaskforceStatus.ACTIVE) return res.status(409).json({ error: '仅运行中的工作组可以办理收尾' });
    if (taskforce.committeeRequest?.status === 'pending') {
      return res.status(409).json({ error: '该工作组已有待审议事项，不能重复提交收尾' });
    }
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    if (typeof body.requiresCommitteeVote !== 'boolean') {
      return res.status(400).json({ error: '请明确本事项是否有制度或议程要求支委会表决' });
    }
    const governanceReason = String(body.governanceReason || '').trim();
    if (body.requiresCommitteeVote && !governanceReason) {
      return res.status(400).json({ error: '提交支委会表决须写明制度或议程依据' });
    }
    const workgroup = rowOf(db, 'workgroups', taskforce.workgroupId || workgroupIdFor('taskforce', taskforce.id));
    const closureDeny = taskforceClosureDeny(db, taskforce);
    if (closureDeny) return res.status(409).json(closureDeny);
    const at = new Date().toISOString();
    const event = {
      id: `tfe-${randomUUID().slice(0, 12)}`,
      kind: body.requiresCommitteeVote ? 'dissolution-vote-requested' : 'dissolution-direct',
      by: req.actor.id, byRole: req.actor.role, at,
      governanceReason: body.requiresCommitteeVote ? governanceReason : '',
      note: String(body.note || '').trim(),
    };
    const events = [...(Array.isArray(taskforce.lifecycleEvents) ? taskforce.lifecycleEvents : []), event];
    const nextTaskforce = body.requiresCommitteeVote
      ? {
        ...taskforce, lifecycleEvents: events,
        dissolutionGovernanceRequired: true,
        committeeRequest: { kind: 'dissolve', by: req.actor.id, note: governanceReason, at, status: 'pending' },
      }
      : {
        ...taskforce, status: 'dissolved', dissolvedAt: at, dissolvedBy: req.actor.id,
        dissolutionGovernanceRequired: false, dissolutionNote: String(body.note || '').trim(),
        committeeRequest: null, lifecycleEvents: events,
      };
    const nextWorkgroup = {
      ...workgroup,
      status: body.requiresCommitteeVote ? workgroup.status : TaskforceStatus.DISSOLVED,
      updatedBy: req.actor.id, updatedAt: at,
    };
    const save = db.transaction(() => {
      put(db, 'taskforces', nextTaskforce);
      put(db, 'workgroups', nextWorkgroup);
      bumpCollectionVersion(db, 'taskforces');
      bumpCollectionVersion(db, 'workgroups');
    });
    save();
    res.json({ taskforce: nextTaskforce, workgroup: nextWorkgroup });
  });
  router.get('/activities/:id/expected-roster', requireAuth(db), (req, res) => {
    const activity = activityOf(db, req.params.id);
    if (!activity) return res.status(404).json({ error: '活动不存在' });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.status(400).json({ error: selectionRequired });
    if (req.actor.role === 'party-staff' && req.query.branchId !== (activity.branchId || DEFAULT_BRANCH_ID)) return res.status(403).json({ error: '无权限：活动不属于所选支部' });
    if ((activity.branchId || DEFAULT_BRANCH_ID) !== ownBranch(req.actor) && req.actor.role !== 'party-staff') return res.status(403).json({ error: '无权限：活动不属于当前支部' });
    res.json(rowOf(db, 'attendance_rosters', `atr-${activity.id}`));
  });
  router.get('/attendance-rosters', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.json([]);
    const branchId = actorBranchId(req.actor) || req.query.branchId || null;
    let rows = jsonRows(db, 'attendance_rosters').filter((row) => row.branchId === branchId);
    if (req.query.activityId) rows = rows.filter((row) => row.activityId === req.query.activityId);
    res.json(rows);
  });
  router.put('/activities/:id/expected-roster', requireAuth(db), (req, res) => {
    if (!ownBranch(req.actor)) return res.status(403).json({ error: NO_BRANCH_MESSAGE });
    const activity = activityOf(db, req.params.id);
    if (!activity) return res.status(404).json({ error: '活动不存在' });
    if ((activity.branchId || DEFAULT_BRANCH_ID) !== ownBranch(req.actor)) return res.status(403).json({ error: '无权限：活动不属于当前支部' });
    if (isDisabledActivityHistory(db, activity)) return res.status(409).json({ error: '本支部已停用活动组织能力；已结束活动的应到名单只读保留' });
    // 冻结口径与考勤写入同源：能录入该场考勤的人，才应能冻结该场应到名单。
    // 旧判据只认 organizingScope='party-group'，会让历史活动（仅有 hostGroup 名称）的组织者 403。
    const canFreeze = COMMITTEE.has(req.actor.role)
      || attendanceOperationAllowed(db, req.actor, activity, req.actor.id);
    if (!canFreeze) return res.status(403).json({ error: '无权限：当前角色不能冻结活动应到名单' });
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    if (body.frozen !== true || !Array.isArray(body.personIds)) return res.status(400).json({ error: '冻结名单须提供 personIds 并明确 frozen=true' });
    let personIds = [...new Set(body.personIds.map(String))].sort();
    personIds = deriveExpectedRosterIds({ activity, originalPersonIds: personIds, signups: jsonRows(db, 'signups') });
    for (const personId of personIds) {
      const person = userOf(db, personId);
      if (!person) return res.status(400).json({ error: `应到成员不存在：${personId}` });
      if (memberBranch(person) !== (activity.branchId || DEFAULT_BRANCH_ID)) return res.status(403).json({ error: '无权限：应到成员须属于活动所在支部' });
    }
    const id = `atr-${activity.id}`;
    const current = rowOf(db, 'attendance_rosters', id);
    if (current?.frozen) {
      if (JSON.stringify(current.personIds) === JSON.stringify(personIds)) return res.json(current);
      return res.status(409).json({ error: '已冻结的应到名单不能原位覆盖' });
    }
    const row = {
      id, branchId: activity.branchId || DEFAULT_BRANCH_ID, activityId: activity.id, personIds,
      frozen: true, version: (current?.version || 0) + 1,
      frozenBy: req.actor.id, frozenAt: new Date().toISOString(),
    };
    put(db, 'attendance_rosters', row);
    res.json(row);
  });
}
