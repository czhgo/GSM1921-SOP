// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/services/governance/todo-domain.js — 待办业务域判定（S2 抽取 · 批次 648 · D-942）
//
//  为什么有本文件：`routes/todo-groups.js` 里的「域键表 / inferDomain / realtimeGroupDomainOf」是纯判定，
//    放在路由层抬高单文件体积。本文件下沉为服务层单一落点；`routes/todo-groups.js` 改为 import 并再导出
//    （符号面不变：`inferDomain` / `realtimeGroupDomainOf` 仍可从路由取；测试本就从 `docs/.../todo.js` 取）。
//  ⚠ 口径说明：本文件是**服务端 node 口径的精简复刻**，与浏览器侧完整口径 `docs/src/services/governance/todo.js`
//    在 `signup-review` / `authorize` 的 scenario 细化上**不完全等价**。本批只做「逐字搬迁、零行为变化」，
//    两端口径的收敛（去重）留待后续批次；在收敛前不得把二者当作同一实现互换。
//  边界：零副作用、不碰 db / req / res；未知/空输入 → NONE，不抛错。
// ════════════════════════════════════════════════════════════════
import { DERIVE_GROUP_DOMAIN } from '../../../docs/src/core/domain/todo-derive.js';

/** 业务域键（与 `docs/src/services/governance/todo.js::WORK_DOMAIN` 同值；`D-787` 合并后 6 类 + NONE） */
export const WORK_DOMAIN = {
  PROJECT: 'project',
  ATTENDANCE: 'attendance',
  INSPECTION: 'inspection',
  MEMBER_DEV: 'member-dev',
  REPORT_UP: 'report-up',
  ARCHIVE: 'archive',
  NONE: 'none',
};

/** 合并前域键 → 合并后域键（与 `todo.js::_LEGACY_DOMAIN` 同值） */
export const _LEGACY_DOMAIN = {
  meeting: 'project', activity: 'project', taskforce: 'project',
  resolution: 'report-up', report: 'report-up',
};

/** 实时组 actionKey → 业务域（7 类键直接展开叶子件映射） */
export const REALTIME_GROUP_DOMAIN = {
  ...DERIVE_GROUP_DOMAIN,
  'attendance-confirm': WORK_DOMAIN.ATTENDANCE,
  'inspection-confirm': WORK_DOMAIN.INSPECTION,
  'develop-node-remind': WORK_DOMAIN.MEMBER_DEV,
  'half-year-inspection-remind': WORK_DOMAIN.MEMBER_DEV,
  'module-cycle-remind': WORK_DOMAIN.PROJECT,
};

/**
 * 业务域兼容推断（同判据精简复刻）。
 * 边界：显式 `domain` 一律原样归一，不做推断覆盖；未知输入 → NONE，不抛错。
 * @param {Object} [todo]
 * @returns {string} WORK_DOMAIN 值
 */
export function inferDomain(todo) {
  if (!todo || typeof todo !== 'object') return WORK_DOMAIN.NONE;
  if (todo.domain) return _LEGACY_DOMAIN[todo.domain] || todo.domain;
  const key = String(todo.actionKey || '');
  const type = String(todo.actionType || '');
  if (key) {
    if (key.startsWith('attendance-')) return WORK_DOMAIN.ATTENDANCE;
    if (key.startsWith('inspection-')) return WORK_DOMAIN.INSPECTION;
    if (key.startsWith('member-') || key.startsWith('semester-')) return WORK_DOMAIN.MEMBER_DEV;
    if (key.startsWith('taskforce-')) return WORK_DOMAIN.PROJECT;
    if (key.startsWith('resolution-')) return WORK_DOMAIN.REPORT_UP;
    if (key.startsWith('archive-') || key.endsWith('-archive')) return WORK_DOMAIN.ARCHIVE;
    if (key.startsWith('handoff-')) {
      return key === 'handoff-inspection-report' ? WORK_DOMAIN.INSPECTION : WORK_DOMAIN.ATTENDANCE;
    }
    // 报名审核（`D-787` 合并后一律「项目」域；sourceType=taskforce 与活动源同域）
    if (key === 'signup-review') return WORK_DOMAIN.PROJECT;
    if (key.startsWith('notice-') || key === 'read') return WORK_DOMAIN.NONE;
  }
  const t = type || key;
  if (t === 'read') return WORK_DOMAIN.NONE;
  // authorize / participate：三会一课场景与活动型在 `D-787` 合并后同属「项目」域（同域键）。
  if (t === 'authorize' || t === 'participate') return WORK_DOMAIN.PROJECT;
  if (t === 'archive') return WORK_DOMAIN.ARCHIVE;
  if (todo.category === 'notice') return WORK_DOMAIN.NONE;
  if (todo.category === 'archive') return WORK_DOMAIN.ARCHIVE;
  return WORK_DOMAIN.NONE;
}

/** 实时组 → 业务域（先查 actionKey 表，未收录回退 inferDomain） */
export function realtimeGroupDomainOf(group) {
  if (!group || typeof group !== 'object') return WORK_DOMAIN.NONE;
  const key = group.actionKey || group.groupKey;
  if (key && REALTIME_GROUP_DOMAIN[key]) return REALTIME_GROUP_DOMAIN[key];
  return inferDomain(group);
}
