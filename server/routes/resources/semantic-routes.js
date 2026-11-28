// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/semantic-routes.js —— **语义端点装配**（S3 收口：本文件只剩注册调用）
//  SEMANTIC_TABLES 各表独立于 RESOURCE_TABLES ⇒ 不进快照写穿；由 index.js 装配时调用本文件。
//  S3 拆分（`D-942`）：按「一个语义一个出口」切到同目录模块，本文件只留注册调用 ——
//    · semantic-appeals.js::registerAppealRoutes（出勤 / 考察申诉）
//    · semantic-audit-unread.js::registerAuditUnreadRoutes（反馈未读 / 授权审计）
//    · semantic-branch-roles.js::registerBranchRoleRoutes（支书任命 / 支委身份配置）
//    · semantic-handoffs.js::registerHandoffRoutes（交接 / 成员确认 / 里程碑）
//    · semantic-committee.js::registerCommitteeRoutes（党委活动内容：创建 / 编辑 / 取消 / 归档 / 发布面 /
//      下发 / 采用 / 同步 / 强调通知）
//    · semantic-committee-multidomain.js::registerCommitteeMultidomainRoutes（院级资料 / 支部档案 /
//      名册提案 / 党委公开通知 / 支部走访 / 跨组汇总）
//  新增语义端点：按域建 `semantic-<domain>.js::registerXxxRoutes`，在本文件按原序追加一行注册。
// ════════════════════════════════════════════════════════════════
import { registerWorkgroupRoutes } from './workgroup-routes.js';
import { registerAppealRoutes } from './semantic-appeals.js';
import { registerAuditUnreadRoutes } from './semantic-audit-unread.js';
import { registerBranchRoleRoutes } from './semantic-branch-roles.js';
import { registerHandoffRoutes } from './semantic-handoffs.js';
import { registerCommitteeRoutes } from './semantic-committee.js';
import { registerCommitteeMultidomainRoutes } from './semantic-committee-multidomain.js';

// ════════════════════════════════════════════════════════════════
//  语义端点装配（2026-09-24 批次 169 起；2026-11-29 S3 拆分为多模块）
// ════════════════════════════════════════════════════════════════
// 纪律（三条）：① **故意不进快照 payload**——语义写口若走快照会被 800ms 防抖窗口里的陈旧缓存覆盖；
//   ② 写门在各自模块内用 `requireRole`、角色集一律取 constants.js / gates.js 单一源；
//   ③ 表在 `SEMANTIC_TABLES`（独立于 `RESOURCE_TABLES`）⇒ 无通用 CRUD、不参与快照事务。
// 注册顺序＝路由注册顺序：工作组 → 申诉 → 未读/审计 → 任命/支委 → 交接 → 党委内容 → 党委多域。
export function registerExtraSemanticRoutes(router, db) {
  registerWorkgroupRoutes(router, db);
  registerAppealRoutes(router, db);
  registerAuditUnreadRoutes(router, db);
  registerBranchRoleRoutes(router, db);
  registerHandoffRoutes(router, db);
  registerCommitteeRoutes(router, db);
  registerCommitteeMultidomainRoutes(router, db);
}
