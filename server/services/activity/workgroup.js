// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/services/activity/workgroup.js — 活动 ↔ 工作组投影与授权/考勤纯判定（S2 抽取 · 批次 648 · D-942）
//
//  为什么有本文件：`routes/resources/workgroup-routes.js` 是五职混合体（HTTP / SQL / 业务派生 / 权限 / 留痕）。
//    本批把其中**不碰 req / res** 的判定与投影下沉到服务层：
//      · `activityWorkgroupUpdate` / `activityWorkgroupSyncUpdates`（活动 → 工作组主记录投影）
//      · `grantsRevokedByMembershipRemoval`（成员移除 → 授权撤销列表）
//      · `isAttendanceConfirmOnlyChange`（确认与上传留痕分离判据）
//    `routes/resources/workgroup-routes.js` 改为 import 并再导出（符号面不变：21 个测试与
//    `resources/index.js` / `semantic-routes.js` 仍从路由取同名符号）。
//  边界：本文件只做「读一行 db → 产出纯对象」，不写库、不碰 HTTP；写库与 bumpCollectionVersion 仍在路由层。
// ════════════════════════════════════════════════════════════════
import { DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { syncActivityWorkgroup } from '../../../docs/src/data/seed/activity-workgroup-sync.js';

/** 单行读取（`read` 读缓存优先；否则按 id 取 JSON 宽表行）——与路由层同一实现的本地副本。 */
const rowOf = (db, table, id, read) => {
  if (read) return read.get(table, id);
  const found = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(String(id));
  return found ? JSON.parse(found.data) : null;
};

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

export function grantsRevokedByMembershipRemoval(grants, { workgroupId, personId, removedBy, removedAt }) {
  return (Array.isArray(grants) ? grants : [])
    .filter((grant) => grant.workgroupId === workgroupId && grant.personId === personId && grant.status === 'active')
    .map((grant) => ({
      ...grant, status: 'revoked', revokedBy: removedBy, revokedAt: removedAt,
      revocationReason: 'membership-removed',
    }));
}

/** 考勤「确认」专属字段集（确认与上传留痕分离的判据用）。 */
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
