// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/activity-capability-guard.js —— **活动能力停用后的历史只读判据**（S3 抽取 · 批次 664 · D-942）
//  自 `index.js` **原样切出**（逐行机械搬迁）：支部停用「活动组织」能力后，已结束 / 已取消活动只读保留。
//  调用方：`index.js` 的活动归档 / 品牌认定口与 `resource-write-routes.js` 的三条写循环。
// ════════════════════════════════════════════════════════════════
// 2026-12-02 批次 692：实现下沉 `services/governance/activity-capability-guard.js`（本文件再导出）。
export { _disabledActivityHistoryReadOnly } from '../../services/governance/activity-capability-guard.js';
