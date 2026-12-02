// role: [工程师]+[AI]
// server/data/workgroup-access.js —— 工作组授权读判定（纯 DB 读）
// 2026-12-02 批次 687（S4 收口）：从 `routes/resources/workgroup-policy.js` 抽出，
//   供工作台策略与报名守卫共用，避免「security/services → routes」反向依赖。

import { isWorkgroupWritableStatus } from '../../docs/src/core/domain/domain.js';
import { workgroupMembers } from '../../docs/src/services/activity/workgroup-members.js';

const rows = (db, table) => db.prepare(`SELECT id, data FROM ${table}`).all()
  .map((r) => ({ id: r.id, ...JSON.parse(r.data) }));

const activeMembersOf = (db, workgroupId) => rows(db, 'workgroup_members')
  .filter((r) => r.workgroupId === workgroupId && r.status !== 'removed');

/** 某人在某工作组是否拥有指定权限键（成员 ∧ 工作组可写 ∧ 授权 active） */
export function hasWorkgroupPermission(db, workgroupId, personId, permissionKey) {
  const member = workgroupMembers(activeMembersOf(db, workgroupId)).some((row) => row.personId === personId);
  const workgroup = rows(db, 'workgroups').find((r) => r.id === workgroupId) || null;
  return !!workgroup && isWorkgroupWritableStatus(workgroup.status) && member && rows(db, 'workgroup_grants').some((grant) => grant.workgroupId === workgroupId
    && grant.personId === personId && grant.status === 'active'
    && Array.isArray(grant.permissionKeys) && grant.permissionKeys.includes(permissionKey));
}
