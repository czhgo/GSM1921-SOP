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
import { _assertCapabilityPackageEnabled } from '../../security/gates/gates.js';
import { actorBranchId, branchSelectionError, selectedBranchRequiredError } from '../../data/branch-scope.js';
import { deriveExpectedRosterIds } from '../../../docs/src/services/activity/attendance-roster.js';
import { isWorkgroupMemberRole, WORKGROUP_MEMBER_ROLES, workgroupMembers } from '../../../docs/src/services/activity/workgroup-members.js';
import { WORKGROUP_PERMISSION_TEMPLATES_BY_KIND } from '../../../docs/src/core/domain/workgroup-policy.js';
// R9 Task 4.3：活动 ↔ 工作组字段映射单一源（纯函数；前端 mock 镜像同用此文件）
import { syncActivityWorkgroup, workgroupIdFor } from '../../../docs/src/data/seed/activity-workgroup-sync.js';
// 供 resources/index.js 复用同一投影（避免在那边新增 import 行导致 README 行号引用漂移）
export { syncActivityWorkgroup };
// S2 抽取（批次 648 · D-942）：活动↔工作组投影 / 授权撤销 / 考勤确认纯判定下沉 services；import 供内部使用并再导出保符号面
import { activityWorkgroupUpdate, activityWorkgroupSyncUpdates, grantsRevokedByMembershipRemoval, isAttendanceConfirmOnlyChange } from '../../services/activity/workgroup.js';
export { activityWorkgroupUpdate, activityWorkgroupSyncUpdates, grantsRevokedByMembershipRemoval, isAttendanceConfirmOnlyChange };


import {
  COMMITTEE, SECRETARY, MEMBER_ROLES,
  jsonRows, rowOf, put, ownBranch, memberBranch, memberIdFor,
  userOf, groupOf, activityOf, workgroupOf, membersOf, ensureTaskforcePurposeTask,
  taskforceClosureDeny, hasWorkgroupPermission, canManageWorkgroup, sendWorkgroupWriteDeny,
  isTaskforcePackageEnabled, isDisabledTaskforceHistory, isDisabledActivityHistory,
  attendanceOperationAllowed, NO_BRANCH_MESSAGE,
} from '../../services/activity/workgroup-policy.js';
// 兼容既有 import 面（resources/index.js / 各测试仍从本文件取这些符号）。
export * from '../../services/activity/workgroup-policy.js';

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

