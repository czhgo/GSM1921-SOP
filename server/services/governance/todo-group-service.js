// role: [工程师]+[AI]
// server/services/governance/todo-group-service.js —— 待办实时派生组装配（纯服务端判定）
// 2026-12-02 批次 690：从 `routes/todo-groups.js` 原样切出（路由只留注册与鉴权）。

import { listTable } from '../../data/store.js';
import {
  createTableReader, resolveBranchIdForActor, resolveRowBranchId, resourceRowsForActor,
} from '../../data/branch-scope.js';
import { canReadTodoRow } from '../../security/todo-read-policy.mjs';
import { inferDomain, realtimeGroupDomainOf } from './todo-domain.js';
import { expandWorkforce } from '../../../docs/src/core/domain/work-map.js';
import {
  deriveAttendanceRemindGroup,
  deriveInspectionRemindGroup,
  deriveResolutionFollowupRemindGroup,
  deriveMemberConfirmGroup,
  deriveMemberApproveGroup,
  deriveSemesterDetainedRemindGroup,
  deriveTaskforceAuthorizeGroup,
  deriveAttendanceConfirmGroup,
  deriveInspectionConfirmGroup,
  buildDevelopNodeRemindGroup,
  buildHalfYearInspectionRemindGroup,
  buildModuleCycleRemindGroup,
} from '../../../docs/src/core/domain/todo-derive.js';
import { today } from '../reporting.js';
import { sanitizeConfigPolicyOverrides } from '../../../docs/src/services/branch/config-clean.js';
import { effectivePolicyWith } from '../../../docs/src/core/domain/policy-defaults.js';

export const _scopeBranchId = (actor, requestedBranchId) => resolveBranchIdForActor(actor, requestedBranchId);

/** 表名 → 资源名（`branch-scope.js::resolveRowBranchId` 的判定键；未列出的表按同名处理） */
export const RESOURCE_NAME_OF_TABLE = Object.freeze({
  member_confirmations: 'memberConfirmations',
  member_change_requests: 'memberChangeRequests',
});

/**
 * 支部归属判据（**单一源** = `branch-scope.js::resolveRowBranchId`，T13 · 2026-11-15）：
 *   与 `GET /todos` / 通用资源读口同一解析；解析不出（null）即不属任何支部，不再按缺省支部计入。
 */
export function _belongsTo(db, table, row, branchId, reader) {
  if (!row || branchId == null) return false;
  return resolveRowBranchId(db, RESOURCE_NAME_OF_TABLE[table] || table, row, reader) === branchId;
}

/**
 * 「本人 / 本角色」待办读面（**与 `GET /todos` 同口径**：支部作用域 → `canReadTodoRow`）。
 * Task 13 起直接复用读口同一函数 `resourceRowsForActor`（含 `branchLegacy` 兼容期规则），
 *   不再用 `_belongsTo` 复刻一套支部判定（10.7-3/4 两套判据即由此消除）。
 * 用途：成员发展类派生含他人姓名与阶段，只对**本角色确有待办读面**的调用者计算；
 *   读面为空 ⇒ 本节派生返回空，客户端回落自身派生（兼容期可见结果不变）。
 * Task 8 起，本读面同时供 `taskforce-authorize` 实时组装配（只筛选已持久化行，不新造待办）。
 */
export function _visibleTodos(db, actor, branchId) {
  return resourceRowsForActor(db, 'todos', listTable(db, 'todos'), actor, branchId, createTableReader(db))
    .filter((row) => canReadTodoRow(row, actor));
}

/** 分支机构成员档案（与 `PersonStore.getMembers()` 的 api 形态同口径：排除已转出） */
export function _membersOfBranch(db, branchId) {
  const reader = createTableReader(db);
  return listTable(db, 'users').filter((row) => row && row.transferOut !== true && _belongsTo(db, 'users', row, branchId, reader));
}

/** 「进入当前阶段日期」派生态（单一源 = 成员档案字段 `developStageSince`，同 `member-confirmation.js::loadStageEntryDates`） */
export function _stageEntryDates(members) {
  const out = {};
  for (const m of members || []) {
    if (m && m.id && m.developStageSince) out[m.id] = { stage: m.developStage, entryDate: m.developStageSince };
  }
  return out;
}

/** 支部分工快照（同 `branch.js::getBranchWorkforce`：config.workforce 覆盖 + 缺省主责兜底） */
export function _workforceOfBranch(db, branchId) {
  const row = db.prepare('SELECT data FROM branches WHERE id = ?').get(String(branchId));
  const config = row ? (JSON.parse(row.data).config || {}) : {};
  return expandWorkforce(config.workforce);
}

/**
 * 支部**有效策略**（批次 541 · D-2）：出厂基准 + 该支部 `config.policyOverrides`（白名单净化后）。
 * 同客户端 `branch.js::getEffectivePolicy` 两步同源（净化 = config-clean，合并 = effectivePolicyWith）
 *   ⇒ 派生组的阈值 / 复核窗与客户端逐值一致，不得在此另写缺省字面量或第二套合并逻辑。
 */
export function _effectivePolicyOfBranch(db, branchId) {
  const row = db.prepare('SELECT data FROM branches WHERE id = ?').get(String(branchId));
  const config = row ? (JSON.parse(row.data).config || {}) : {};
  return effectivePolicyWith(sanitizeConfigPolicyOverrides(config.policyOverrides));
}

/** 实时组角色消费面（与客户端各台消费口径同源） */
export const REALTIME_GROUP_ROLES = {
  'attendance-remind': ['secretary'],
  'inspection-remind': ['secretary', 'org-commissioner'],
  'resolution-followup-remind': ['secretary'],
  'member-confirm': ['secretary'],
  'member-approve': ['org-commissioner'],
  'semester-detained-remind': ['secretary'],
  'taskforce-authorize': ['org-commissioner'],
  'attendance-confirm': ['disc-commissioner'],
  'inspection-confirm': ['disc-commissioner'],
};

/** 本期不在服务端算的实时组：7 类已全部落地 ⇒ 空清单 */
export const UNSUPPORTED_GROUP_KEYS = [];

/** 组 → 响应载荷（字段名与 `components/record/todo-tab-shell.js` / `todo-list.js` 的消费字段一致） */
export function _groupPayload(group) {
  const items = Array.isArray(group.items) ? group.items : [];
  return {
    groupKey: group.groupKey,
    domain: realtimeGroupDomainOf(group),
    actionKey: group.actionKey || null,
    title: group.title || '',
    category: group.category || null,
    actionType: group.actionType || null,
    actionData: group.actionData || null,
    deadline: group.deadline || null,
    flow: group.flow || null,
    count: typeof group.count === 'number' ? group.count : items.length,
    items,
  };
}

/** 同 groupKey 只留首条（防同一组双卡 / 重复计数） */
export function _dedupeByGroupKey(groups) {
  const seen = new Set();
  const out = [];
  for (const g of groups || []) {
    if (!g || !g.groupKey) continue;
    if (seen.has(g.groupKey)) continue;
    seen.add(g.groupKey);
    out.push(g);
  }
  return out;
}

/** 7 类实时组（Task 8）：读 SQLite → 组装入参 → 按角色/人过滤；判据全部走 `todo-derive.js` 纯函数 */
export function _deriveRealtimeGroups(db, { actor, role, personId, branchId, policy = effectivePolicyWith(null) }) {
  const day = today();
  const groups = [];
  const keys = Object.keys(REALTIME_GROUP_ROLES).filter((key) => REALTIME_GROUP_ROLES[key].includes(role));
  if (!keys.length) return groups;
  const has = (key) => keys.includes(key);
  const reader = createTableReader(db);
  const rowsOf = (table) => listTable(db, table).filter((row) => _belongsTo(db, table, row, branchId, reader));

  if (has('attendance-remind')) {
    const group = deriveAttendanceRemindGroup({
      activities: rowsOf('activities'),
      attendanceRecords: rowsOf('attendances'),
      today: day,
      policy: policy.attendance,
    });
    if (group) groups.push(group);
  }

  if (has('inspection-remind')) {
    const group = deriveInspectionRemindGroup({
      inspectionRecords: rowsOf('inspections'),
      persons: _membersOfBranch(db, branchId),
      today: day,
      policy: policy.inspection,
      groupKeyPrefix: role === 'org-commissioner' ? 'org-commissioner' : 'secretary',
    });
    if (group) groups.push(group);
  }

  if (has('resolution-followup-remind')) {
    const group = deriveResolutionFollowupRemindGroup({ activities: rowsOf('activities'), today: day });
    if (group) groups.push(group);
  }

  if (has('member-confirm')) {
    const group = deriveMemberConfirmGroup({
      memberConfirmations: rowsOf('member_confirmations'),
      memberChangeRequests: rowsOf('member_change_requests'),
    });
    if (group) groups.push(group);
  }

  if (has('member-approve')) {
    const group = deriveMemberApproveGroup({ memberChangeRequests: rowsOf('member_change_requests') });
    if (group) groups.push(group);
  }

  if (has('semester-detained-remind')) {
    const group = deriveSemesterDetainedRemindGroup({
      members: _membersOfBranch(db, branchId),
      today: day,
      windows: policy.memberConfirmation.semesterDetainedWindows,
    });
    if (group) groups.push(group);
  }

  if (has('taskforce-authorize')) {
    const group = deriveTaskforceAuthorizeGroup({
      todos: _visibleTodos(db, actor, branchId),
      role,
      personId,
      groupKeyPrefix: role === 'org-commissioner' ? 'org-commissioner' : role,
    });
    if (group) groups.push(group);
  }

  if (has('attendance-confirm')) {
    const group = deriveAttendanceConfirmGroup({
      activities: rowsOf('activities'),
      attendanceRecords: rowsOf('attendances'),
      persons: _membersOfBranch(db, branchId),
      groupKeyPrefix: 'disc-commissioner',
    });
    if (group) groups.push(group);
  }

  if (has('inspection-confirm')) {
    const group = deriveInspectionConfirmGroup({
      activities: rowsOf('activities'),
      inspectionRecords: rowsOf('inspections'),
      persons: _membersOfBranch(db, branchId),
      groupKeyPrefix: 'disc-commissioner',
    });
    if (group) groups.push(group);
  }

  return groups;
}

/** 三类确定性复算实时组（顺序＝客户端同台顺序：发展节点 → 半年考察 → 模块周期）。 */
export function _deriveGroups(db, { actor, role, personId, branchId }) {
  const day = today();
  const groups = [];
  const policy = _effectivePolicyOfBranch(db, branchId);
  if (role === 'org-commissioner') {
    const members = _membersOfBranch(db, branchId);
    const hasDevelopData = members.some((m) => m && (m.developStage || m.developStageSince));
    if (hasDevelopData) {
      const overrides = _stageEntryDates(members);
      const reader = createTableReader(db);
      const records = listTable(db, 'inspections').filter((row) => _belongsTo(db, 'inspections', row, branchId, reader));
      const dev = buildDevelopNodeRemindGroup({ members, overrides, today: day });
      if (dev) groups.push(dev);
      const halfYear = buildHalfYearInspectionRemindGroup({ members, records, overrides, today: day });
      if (halfYear) groups.push(halfYear);
    }
  }
  const cycleReader = createTableReader(db);
  const cycle = buildModuleCycleRemindGroup({
    activities: listTable(db, 'activities').filter((row) => _belongsTo(db, 'activities', row, branchId, cycleReader)),
    subjectIds: [role, personId].filter(Boolean),
    snapshot: _workforceOfBranch(db, branchId),
    today: day,
  });
  if (cycle) groups.push(cycle);
  groups.push(..._deriveRealtimeGroups(db, { actor, role, personId, branchId, policy }));
  return groups.map(_groupPayload);
}

/**
 * 页面 key → 真实角色（批次 536 收尾 · 页签审计 P0）。
 * visitor 页只服务登录角色 participant ⇒ 归一到 actor.role；其他页面 key 原样。
 */
export function _normalizeScopeRole(pageRole, actor) {
  if (pageRole === 'visitor' && actor && actor.role === 'participant') return actor.role;
  return pageRole;
}
