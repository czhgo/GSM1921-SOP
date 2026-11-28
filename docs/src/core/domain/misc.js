// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  docs/src/core/domain/misc.js —— **独立小口径常量**（S4 抽取 · 批次 665 · D-942）
//  自 `constants.js` **原样切出**（逐行机械搬迁）：检索条阈值 / 发展阶段序 / 在册状态 / 核心组 tab 判定，
//    以及表决计票方式与项目角色。`constants.js` 以 `export *` 再导出，导入面不变。
//  边界：这些常量不依赖其它常量（avoid 循环）；表决无记名口径仍以本文件为单一源。
// ════════════════════════════════════════════════════════════════

// ── 名单检索条出现门槛（单一源，2026-09-13 支书裁定）──────────────────
// 语义：第一列是人/活动的表格，**当前视图行数 > 本阈值**才渲染「关键词 + 分面 chips」检索条；
//   行数不足不渲染（3~7 行的小表加搜索框即过拟合——支书明确判据）。
// 消费点：components/ui/list-filter.js（人员表与活动表共用同一引擎）；勿在业务层另写字面量。
export const SEARCH_FILTER_MIN_ROWS = 8;

// ── 党员发展阶段序（单一源，2026-09-13 收敛）───────────────────────
// 发展流程正向序（积极分子 → 发展对象 → 预备党员 → 正式党员）。
// 原 entries/tabs/org/talent-tab.js 与 entries/tabs/org/development-tab.js 各自手写 STAGE_ORDER 副本
// （两份，取值同、顺序同，属"同一口径两处维护"）——本项目统一收敛至此，消费点改 import。
// 注：与 policy-defaults.attendance.roster.partyStages（应到口径 = ['正式党员','预备党员']）
//   语义不同，勿混用——后者是"计应到"的党员子集，本常量是完整发展流程序。
export const DEVELOP_STAGES = ['积极分子', '发展对象', '预备党员', '正式党员'];

// ── 在册状态枚举（单一源，2026-09-13 收敛 Q-21-3）───────────────────
// 语义：组织关系在本支部、人是否在校（成员档案 residenceStatus；缺省=在校）。
// 原 services/member/roster.js 与 services/branch/org-base-data-preview.js 各写一份同值字面量
// （roster 的语义主场在 roster，而 preview 不能 import roster——person.js → preview 是单向依赖，
//   preview 反向 import 即成环），属「同一口径两处维护」。本项目统一收敛至本文件（**只引一个零依赖叶子
//   `core/base/date.js`**、不成环，**双端可载**——见本文件头注 R-26③），roster / preview 与全部消费点
//   一律 import 本文件，防循环依赖问题自然消解。
export const RESIDENCE = {
  CAMPUS: '在校',
  DETAINED: '滞留',
};

// ── 核心组 tab 判定（单一源，2026-09-14 支书裁定·tab 全盘重设）────────
// 语义：核心组（今天/待办/工作概况，支书 2026-08-10 裁定全员必有）固定显示、不可隐藏、不参与排序。
// 原实现以**显示标签**反推核心组（判据写死为「groupLabel 内容为『工作台』」），后果有二：
//   ① 党委台只能把自己的核心组改名为「首页」，再靠整台豁免绕开判定——一物两名；
//   ② 任何改标签文案的动作都会悄悄改动**权限语义**（哪些 tab 可被支部配置隐藏）。
// 现改为**注册表显式声明**：tab 对象上写 `coreTab: true`（见各台 capabilities/*-workspace.js），
// 显示标签只负责显示。判定函数唯一源在本文件，services/branch/branch.js 与 services/core/preferences.js 共用。
export function isCoreTab(tab) {
  return !!(tab && tab.coreTab === true);
}

// ── 表决计票方式 ballotMode（2026-09-12 支书裁定「正式表决无记名 + 匿名模式可选」）──
// 单一源：server（routes/resources.js 写侧校验、routes/committee.js 落库）与前端（vote-config 转出）共用本文件，
//   mock 形态（data/adapters/mock-adapter.js）同源——三形态口径由本文件锁定，勿各自手写。
// 制度依据（只读引用，勿改 content/）：《中国共产党发展党员工作细则（2026年）》「与会党员…采取无记名投票方式表决」
//   （content/02_institution/sop/sop/…细则.md:103）、DEVELOPMENT_PATH.md:196、组织委员工作流程指南.md:209。
/** 计票方式取值：named 记名（逐人选项可见）/ anonymous 无记名（只留参与记录 + 汇总计数） */
export const BALLOT_MODES = ['named', 'anonymous'];
export const BALLOT_MODE_LABELS = { named: '记名', anonymous: '无记名' };
// 制度强制无记名的正式表决：optionSet 'formal'（支部党员大会正式表决——发展党员/转正等）。
// 该场景下 ballotMode 强制锁定 anonymous，发起时 UI 不可改、服务端拒绝显式 named（400）。
export const ANONYMOUS_FORCED_OPTION_SETS = ['formal'];
export function isAnonymousForced(optionSet) { return ANONYMOUS_FORCED_OPTION_SETS.includes(optionSet); }
/** 场景默认计票方式：正式表决无记名；事务性表决（deliberative）记名（可由发起人改选无记名） */
export function defaultBallotMode(optionSet) { return isAnonymousForced(optionSet) ? 'anonymous' : 'named'; }
/**
 * 活动有效计票方式（读取侧单一源）：强制场景一律 anonymous（即便历史数据未写/写错）；
 * 其余读 voteConfig.ballotMode，缺失或非法回落场景默认。旧活动（无 voteConfig）→ named（现状行为不变）。
 */
export function ballotModeOfActivity(activity) {
  const os = activity?.voteConfig?.optionSet;
  if (isAnonymousForced(os)) return 'anonymous';
  const m = activity?.voteConfig?.ballotMode;
  return BALLOT_MODES.includes(m) ? m : defaultBallotMode(os);
}
export function isAnonymousActivity(activity) { return ballotModeOfActivity(activity) === 'anonymous'; }

/** **项目角色**（可被赋的项目身份）——单一源：`organizer`（组织者）/ `deep`（深度参与者）。
 *  「项目」是**活动 ∪ 专班**的合称（支书 2026-09-30 原话：「请允许我纠正你：**活动与专班 我们都统称为
 *  项目**，而不是「活动项目」这么并提。**活动和专班是并列的**」）⇒ 写「项目角色」即同时涵盖两者，
 *  不得再写「活动项目」这类并提。写口＝`AuthStore.authorize(actor, personId, role, { projectId })`。 */
export const PROJECT_ROLES = ['organizer', 'deep'];
