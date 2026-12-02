// role: [工程师]+[AI]
// server/services/governance/activity-capability-guard.js —— 活动能力停用后的历史只读判据
// 2026-12-02 批次 692：从 `routes/resources/activity-capability-guard.js` 原样切出。

import { isActivityEnded, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { _assertCapabilityPackageEnabled } from '../../security/gates/gates.js';

export function _disabledActivityHistoryReadOnly(db, activity) {
  if (!activity) return false;
  const enabled = _assertCapabilityPackageEnabled(db, { branchId: activity.branchId || DEFAULT_BRANCH_ID }, 'activity-organization');
  return !enabled && (isActivityEnded(activity) || activity.status === 'cancelled');
}
