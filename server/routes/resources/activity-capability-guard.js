// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/activity-capability-guard.js —— **活动能力停用后的历史只读判据**（S3 抽取 · 批次 664 · D-942）
//  自 `index.js` **原样切出**（逐行机械搬迁）：支部停用「活动组织」能力后，已结束 / 已取消活动只读保留。
//  调用方：`index.js` 的活动归档 / 品牌认定口与 `resource-write-routes.js` 的三条写循环。
// ════════════════════════════════════════════════════════════════
import { isActivityEnded, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { _assertCapabilityPackageEnabled } from '../../security/gates/gates.js';

export function _disabledActivityHistoryReadOnly(db, activity) {
  if (!activity) return false;
  const enabled = _assertCapabilityPackageEnabled(db, { branchId: activity.branchId || DEFAULT_BRANCH_ID }, 'activity-organization');
  return !enabled && (isActivityEnded(activity) || activity.status === 'cancelled');
}
