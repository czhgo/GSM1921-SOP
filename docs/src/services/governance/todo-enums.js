// role: [工程师]+[AI]
// services/governance/todo-enums.js — 待办语义枚举（S4 批次 668 自 todo.js 切出的零依赖叶子）
// 边界：只放字面量枚举 / 标签 / 域序，**不 import 任何模块**；core / store / derivers 均从此取，避免初始化环踩 TDZ。

export const TodoCategory = {
  AUTH: 'auth',       // 赋权类：待赋权活动、待赋权专班、待设党小组组长
  ARCHIVE: 'archive', // 归档类：待归档活动、待归档专班
  REVIEW: 'review',   // 审核类：考勤确认、考察确认、复盘审核、活动审批
  NOTICE: 'notice',   // 通知类：通知阅读、通知催读
  SUBMIT: 'submit',   // 提交类：考勤上传、考察上传、复盘提交、周期归档
  TRACK: 'track',     // 追踪类：发展党员追踪、材料催缴、补课跟进
};

/** 待办分类中文标签 */
export const TODO_CATEGORY_LABELS = {
  [TodoCategory.AUTH]: '赋权类',
  [TodoCategory.ARCHIVE]: '归档类',
  [TodoCategory.REVIEW]: '审核类',
  [TodoCategory.NOTICE]: '通知类',
  [TodoCategory.SUBMIT]: '提交类',
  [TodoCategory.TRACK]: '追踪类',
};

// ── 待办业务域枚举（工作类型 **6 类** + NONE）────────────────────
//  2026-09-07 IA-C1：支书裁定「待办按工作类型（业务域）分类，不按动作动词分」（原 **9 域**，逐节批准）。
//  ⚠ 2026-10-05 支书 `D-787`（逐字「**九类 可以再 合并合并 同类项！**」）＋ 本轮圈乙「**9 → 6 类 · 单一源统一改**」
//    ⇒ **合并同类项**：会务 / 活动 / 专班 → **项目**；决议上报 / 汇报反馈 → **上报与汇报**。域键值随之改；
//    旧值由 `_LEGACY_DOMAIN` 读取归一（存量 `todo.domain` 不回丢）。
export const WORK_DOMAIN = {
  PROJECT: 'project',        // ① 项目（会务〔三会一课〕· 活动〔实践型〕· 专班 —— 「项目」内三域合并）
  ATTENDANCE: 'attendance', // ② 考勤纪律
  INSPECTION: 'inspection', // ③ 考察
  MEMBER_DEV: 'member-dev', // ④ 成员发展
  REPORT_UP: 'report-up',   // ⑤ 上报与汇报（决议上报 · 汇报反馈 合并）
  ARCHIVE: 'archive',       // ⑥ 归档宣传
  NONE: 'none',              // 通知/未分类（轻量未读，不入域任务计数，见 C1 Task4 未读条）
};
/** 合并前域键 → 合并后域键（**读取归一**单一源；`D-787`） */
export const _LEGACY_DOMAIN = {
  meeting: 'project', activity: 'project', taskforce: 'project',
  resolution: 'report-up', report: 'report-up',
};

/** 业务域中文标签（合并后 **6 类** + NONE；`D-787`） */
export const WORK_DOMAIN_LABELS = {
  [WORK_DOMAIN.PROJECT]: '项目',           // 会务 · 活动 · 专班 三域合并
  [WORK_DOMAIN.ATTENDANCE]: '考勤纪律',
  [WORK_DOMAIN.INSPECTION]: '考察',
  [WORK_DOMAIN.MEMBER_DEV]: '成员发展',
  [WORK_DOMAIN.REPORT_UP]: '上报与汇报',   // 决议上报 · 汇报反馈 两域合并
  [WORK_DOMAIN.ARCHIVE]: '归档宣传',
  [WORK_DOMAIN.NONE]: '通知/未分类',
};

/**
 * 业务域固定展示顺序（合并后 **6 类** 域序；`D-787`）。
 * NONE（通知/未分类）不入列——通知类走 getUnreadNotices 页顶「未读 N 条」轻量区。
 */
export const DOMAIN_ORDER = [
  WORK_DOMAIN.PROJECT,     // ① 项目（会务 · 活动 · 专班）
  WORK_DOMAIN.ATTENDANCE,  // ② 考勤纪律
  WORK_DOMAIN.INSPECTION,  // ③ 考察
  WORK_DOMAIN.MEMBER_DEV,  // ④ 成员发展
  WORK_DOMAIN.REPORT_UP,   // ⑤ 上报与汇报（决议上报 · 汇报反馈）
  WORK_DOMAIN.ARCHIVE,     // ⑥ 归档宣传
];

// ── 待办状态枚举 ──────────────────────────────────────────────
export const TodoStatus = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  EXPIRED: 'expired',
};

export const TODO_STATUS_LABELS = {
  [TodoStatus.PENDING]: '待处理',
  [TodoStatus.IN_PROGRESS]: '进行中',
  [TodoStatus.COMPLETED]: '已完成',
  [TodoStatus.EXPIRED]: '已过期',
};

// ── 待办来源类型枚举 ──────────────────────────────────────────
export const TodoSourceType = {
  NOTICE: 'notice',
  ACTIVITY: 'activity',
  TASKFORCE: 'taskforce',
  MANUAL: 'manual',
  // 制度草案（2026-11-19 批次 574 · `D-886` / `SOP-B-25` ①）：草案 → 对应主体待办
  INSTITUTION: 'institution',
};

// ── 待办行动类型枚举 ──────────────────────────────────────────
export const TodoActionType = {
  AUTHORIZE: 'authorize', // 赋权
  ARCHIVE: 'archive',     // 归档
  REVIEW: 'review',       // 审核
  READ: 'read',           // 阅读
  SUBMIT: 'submit',       // 提交
  TRACK: 'track',         // 追踪
  PARTICIPATE: 'participate', // 参与（visitor 活动待参与）
};

// ── 默认折叠状态（按分类） ────────────────────────────────────
export const DEFAULT_EXPANDED_CATEGORIES = new Set([
  TodoCategory.AUTH,
  TodoCategory.REVIEW,
]);

// ════════════════════════════════════════════════════════════════
