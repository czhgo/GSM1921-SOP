// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  service.todo.js — 待办任务服务层
//  最小三成本原则落地：任务流默认直接展示在工作台
//  Source: content/04_web_design/data/DATA_ARCHITECTURE.md §2.18-§2.20
//         content/04_web_design/design-system/DESIGN_SYSTEM.md §一 第6条
// ════════════════════════════════════════════════════════════════

import { mockDB, isTaskforceActiveStatus } from '../../core/domain/domain.js?v=20261120a';
import { persist, getDataSource } from '../../data/data-adapter.js?v=20261120a';
import { generateId } from '../../core/base/id.js?v=20261120a';
import { bumpToken, tokenOf } from '../../core/base/version-token.js?v=20261120a';
// 待批活动状态值单一源（2026-09-22 批次 151 · 支书裁定「只支委层可见」）：待批活动**不是**「待参与」的活动
// ——它还没获批（与 `draft` 同待遇），不为它派生「参与活动」待办（也免得从待办标题把没批的活动漏出去）。
import { PENDING_APPROVAL_STATUS } from '../activity/activity.js?v=20261120a';
import { todayLocal, _fmtDate, fmtLocalDate } from '../../core/base/utils.js?v=20261120a';
import { DEFAULT_BRANCH_ID, isActivityEnded } from '../../core/domain/constants.js?v=20261120a';
import { AuthStore } from '../core/auth.js?v=20261120a';
// 周期键（月/季/半年/年）与「模块周期」单一源（2026-10-06 批次 423 · `R-29⑤` · `D-804`）——
//   周期任务的**来源**＝`work-map.js::WORK_MAP_MODULES[].cycle`（不另立第二份映射，`D-803②`）。
//   （2026-11-09 批次 539：周期提醒派生已迁 `core/domain/todo-derive.js`，本文件不再直接消费周期键。）
import { expandWorkforce, ownerOfModule, moduleIdOfActivity, institutionSubjectOfDomain } from '../../core/domain/work-map.js?v=20261120a';
// 7 键实时组域键单一源（零依赖叶子件；服务端 Task 8 同源消费）
import { DERIVE_GROUP_DOMAIN } from '../../core/domain/todo-derive.js?v=20261120a';
// R10-B03：种子待办截止 = 活动日 + 制度复盘/归档时限（单一源），不存死日期字面量。
import { ACTIVITIES } from '../../data/mock/activities.js?v=20261120a';
import { POLICY_DEFAULTS } from '../../core/domain/policy-defaults.js?v=20261120a';
// 「待归档」是否可生成 = 活动关闭条件是否已齐（单一源 `services/activity/close-conditions.js`）。
// 2026-10-25 批次 510：hydrate 原按「活动已结束」逐条生成，实测 34 条（多数产出未齐、归档面并不需要）；
// 改为 canClose 才生成。该函数只在服务层此处消费，不复制分类型判据（避免第二套关闭标准）。
import { checkActivityCloseConditions } from '../activity/close-conditions.js?v=20261120a';
import { TodoCategory, TODO_CATEGORY_LABELS, WORK_DOMAIN, _LEGACY_DOMAIN, WORK_DOMAIN_LABELS, DOMAIN_ORDER, TodoStatus, TODO_STATUS_LABELS, TodoSourceType, TodoActionType, DEFAULT_EXPANDED_CATEGORIES } from './todo-enums.js?v=20261120a';
export { TodoCategory, TODO_CATEGORY_LABELS, WORK_DOMAIN, _LEGACY_DOMAIN, WORK_DOMAIN_LABELS, DOMAIN_ORDER, TodoStatus, TODO_STATUS_LABELS, TodoSourceType, TodoActionType, DEFAULT_EXPANDED_CATEGORIES } from './todo-enums.js?v=20261120a';

// ── 待办分类枚举 ──────────────────────────────────────────────
/** 三会一课类型参考（`D-787` 合并后**一律归「项目」域**；原「会务」域已并入「项目」）。
 *  保留本表＝保留「这些类型原属会务」这条信息，便于 `inferDomain` 与文档对读。 */
export const _ACTIVITY_TYPE_TO_DOMAIN = {
  'branch-party-meeting': WORK_DOMAIN.PROJECT, // 支部党员大会
  'branch-committee': WORK_DOMAIN.PROJECT,     // 支委会
  'party-group-meeting': WORK_DOMAIN.PROJECT,  // 党小组会
  'party-lecture': WORK_DOMAIN.PROJECT,        // 党课
  '组织生活会': WORK_DOMAIN.PROJECT,           // 组织生活会（内容维度：随承接它的三会形式）
};

/** 从待办取 scenario/type 信号（todo 本体 / actionData 两处均可携带） */
export function _activityScenarioOf(todo) {
  const ad = todo.actionData;
  return todo.scenarioId || (ad && ad.scenarioId)
    || todo.activityType || (ad && ad.activityType)
    || todo.type || null;
}

/**
 * 业务域兼容推断：待办无 domain（历史数据/未打标派生）时，按 actionKey → actionType/sourceType → category 归一。
 * 推断映射见 spec 三节速查；遗留种子 activity-archive（活动材料归档，处理位=宣传）兼容归「归档宣传」域。
 * 边界注释：
 *  - 显式 domain（含显式 NONE）一律原样返回，不做推断覆盖；
 *  - authorize/participate：sourceType=taskforce → 专班；否则属 activity 型——若待办携带三会一课
 *    scenarioId（branch-party-meeting/branch-committee/party-group-meeting/party-lecture）或活动类型
 *    「组织生活会」（内容维度、随承接形式走）→ 会务，
 *    theme-party 等 → 活动/项目；**现有派生器大多未把 scenario 落到待办**，故 activity 型无 scenario 时
 *    默认「活动/项目」——准确会务归属待派生点（C1 Task2）在 create 时带 scenarioId 后细化；
 *  - 未知/空输入 → NONE，不抛错。
 * @param {Object} [todo]
 * @returns {string} WORK_DOMAIN 值
 */
export function inferDomain(todo) {
  if (!todo || typeof todo !== 'object') return WORK_DOMAIN.NONE;
  if (todo.domain) return _LEGACY_DOMAIN[todo.domain] || todo.domain; // 存量旧域键读取归一（`D-787`）

  const key = todo.actionKey;
  const type = todo.actionType;
  const sourceType = todo.sourceType;

  // 1) actionKey 业务前缀（spec 三节映射速查；-archive 后缀兼容遗留 activity-archive 种子）
  if (key) {
    if (key.startsWith('attendance-')) return WORK_DOMAIN.ATTENDANCE;
    if (key.startsWith('inspection-')) return WORK_DOMAIN.INSPECTION;
    if (key.startsWith('member-') || key.startsWith('semester-')) return WORK_DOMAIN.MEMBER_DEV;
    if (key.startsWith('taskforce-')) return WORK_DOMAIN.PROJECT;   // 专班 → 项目（D-787 合并）
    if (key.startsWith('resolution-')) return WORK_DOMAIN.REPORT_UP; // 决议上报 → 上报与汇报（D-787 合并）
    if (key.startsWith('archive-') || key.endsWith('-archive')) return WORK_DOMAIN.ARCHIVE;
    // 交接派生（C1 Task2 显式 domain 之外的兼容推断，spec 三节）：
    // 考察记录提交（纪检→组织）归考察；考勤统计（纪检→组织）/补课需求回执（组织→纪检）归考勤纪律
    if (key.startsWith('handoff-')) {
      if (key === 'handoff-inspection-report') return WORK_DOMAIN.INSPECTION;
      return WORK_DOMAIN.ATTENDANCE;
    }
    // 报名审核（signup.js）：`D-787` 合并后**一律「项目」域**（专班源与活动源同域）
    if (key === 'signup-review') {
      if (sourceType === TodoSourceType.TASKFORCE) return WORK_DOMAIN.PROJECT;
      const sc = _activityScenarioOf(todo);
      if (sc) return _ACTIVITY_TYPE_TO_DOMAIN[sc] || WORK_DOMAIN.PROJECT;
      return WORK_DOMAIN.PROJECT;
    }
    if (key.startsWith('notice-') || key === 'read') return WORK_DOMAIN.NONE;
    // 其余键（含与 actionType 同义的 authorize/participate 等）落到 actionType 判定
  }

  // 2) actionType 判定（key 与动作词同义时同样参与）
  const t = type || key;
  if (t === TodoActionType.READ) return WORK_DOMAIN.NONE;
  if (t === TodoActionType.AUTHORIZE || t === TodoActionType.PARTICIPATE) {
    if (sourceType === TodoSourceType.TASKFORCE) return WORK_DOMAIN.PROJECT;
    const sc = _activityScenarioOf(todo);
    if (sc) return _ACTIVITY_TYPE_TO_DOMAIN[sc] || WORK_DOMAIN.PROJECT;
    return WORK_DOMAIN.PROJECT; // 无 scenario 信息 → 项目域（`D-787` 合并后与会务同域；见函数头边界注释）
  }
  if (t === TodoActionType.ARCHIVE) return WORK_DOMAIN.ARCHIVE;

  // 3) category 兜底（历史数据仅有分类时）
  if (todo.category === TodoCategory.NOTICE) return WORK_DOMAIN.NONE;
  if (todo.category === TodoCategory.ARCHIVE) return WORK_DOMAIN.ARCHIVE;

  return WORK_DOMAIN.NONE; // 未知/空 → NONE
}

/** 生效业务域（读取归一用）：显式 domain 优先，缺省按 inferDomain 推断 */
export function _effDomain(todo) {
  if (!todo || typeof todo !== 'object') return WORK_DOMAIN.NONE;
  return todo.domain ? (_LEGACY_DOMAIN[todo.domain] || todo.domain) : inferDomain(todo);
}

/**
 * 实时派生组（不落库：支书/纪检提醒·复核、决议逾期 remind、成员变更确认等）actionKey → 业务域标签。
 * 2026-09-07 IA-C1 Task2：供 T4「**6 类**域折组」把实时组按域归类展示；键由各实时组生成处统一引用
 * （SecretaryTodoDeriver 8 组 / buildOverdueRemindGroup / 纪检 todo-tab 队列 / secretary 成员组）。
 * 复盘相关（review-remind/confirm）归「项目」域——`D-787` 合并后活动/会务/专班同域（spec 三节：复盘在原活动域）。
 */
export const REALTIME_GROUP_DOMAIN = {
  // 7 类可服务端复算的实时组：域键单一源＝`core/domain/todo-derive.js::DERIVE_GROUP_DOMAIN`
  //   （2026-11-04 批次 534 · B-500-7b-1 Task 7：原此处逐条字面量与叶子件重复，改为展开引用）
  ...DERIVE_GROUP_DOMAIN,
  'attendance-confirm': WORK_DOMAIN.ATTENDANCE,
  'inspection-confirm': WORK_DOMAIN.INSPECTION,
  'review-remind': WORK_DOMAIN.PROJECT,    // 活动复盘待提交（`D-787`：活动 → 项目）
  'review-confirm': WORK_DOMAIN.PROJECT,   // 活动复盘待复核（`D-787`：活动 → 项目）
  'archive-remind': WORK_DOMAIN.ARCHIVE,
  'archive-confirm': WORK_DOMAIN.ARCHIVE,
  'develop-node-remind': WORK_DOMAIN.MEMBER_DEV, // 发展节点期满提醒（组织委员流程指南附录A）
  'half-year-inspection-remind': WORK_DOMAIN.MEMBER_DEV, // 半年考察提醒（SOP-B-39 · D-295）
  // 模块周期提醒（`R-29⑤` · `D-804`）：三会一课 / 主题党日类**会议与活动形态** ⇒ 归「项目」域（`D-787` 同域）。
  'module-cycle-remind': WORK_DOMAIN.PROJECT,
  // 待办作废待确认（`#1`/`D-742`）：责任人 `requestVoid` 后派生到支书台的实时组 →
  // 「报支委会」＝一次上报/请示，归「汇报反馈」域（`D-743` 登记：域归属为落地时裁定，非支书专门圈定）。
  'todo-void-confirm': WORK_DOMAIN.REPORT_UP,
};

/** 实时组对象 → 业务域标注（供 T4 域折组展示；先查 actionKey，未收录回退 inferDomain 兼容） */
export function realtimeGroupDomainOf(group) {
  if (!group || typeof group !== 'object') return WORK_DOMAIN.NONE;
  const key = group.actionKey || group.groupKey;
  if (key && REALTIME_GROUP_DOMAIN[key]) return REALTIME_GROUP_DOMAIN[key];
  return inferDomain(group);
}

// ── 催办责任人解析（支书/副支书待办页「催办」入口单一事实源 · 2026-09-10 支书裁定）────
// 口径：返回该条待办（聚合组）的责任角色键数组（去重）；无明确责任角色 → []（调用方隐藏入口）。
// 不可代做域（考勤/考察原始上传、组员汇报答复、报名审核）与复核类（考勤/考察/复盘/归档确认）
// 责任人=支书/副支书本人 → 不在表内，返回 []，由调用方按「责任人即本人」隐藏。
// 优先级：① 持久化待办条目自带 role（getByRole 聚合，条目同角色）；② 决议跟进逐条 owner；
//         ③ 复盘待提交 → 活动组织者角色；④ 其余实时派生组按 actionKey 静态映射。
export const URGE_ROLE_BY_ACTION = {
  'attendance-remind': 'disc-commissioner',  // 活动结束未录入考勤 → 纪检委员
  'inspection-remind': 'disc-commissioner',  // 考察超期未确认 → 纪检委员
  'archive-remind': 'prop-commissioner',     // 宣传材料待归档 → 宣传委员
  'semester-detained-remind': 'org-commissioner', // 学期末滞留维护 → 组织委员
  'develop-node-remind': 'org-commissioner', // 发展节点期满（培养考察期满/预备期满）→ 组织委员
};

/**
 * 待办/聚合组的责任角色（含实时组）；纯函数，供支书待办页与 node 单测共用。
 * @param {Object} group
 * @param {{activities?:Array, people?:Array}} [ctx] 到人/复盘责任人解析所需（缺省该情形返回 []）
 * @returns {string[]} 角色键数组（去重；可能含 secretary——是否「本人」由调用方判定）
 */
export function urgeRolesOf(group, ctx = {}) {
  if (!group || typeof group !== 'object') return [];
  const items = Array.isArray(group.items) ? group.items : [];
  // ① 持久化待办：条目自带 role
  const direct = [...new Set(items.map((it) => it && it.role).filter(Boolean))];
  if (direct.length) return direct;
  const key = group.actionKey || group.groupKey;
  const people = Array.isArray(ctx.people) ? ctx.people : [];
  // ② 决议跟进：逐条责任人（role → 角色键；person → 其成员角色，普通参与者无角色通知位 → 跳过）
  if (key === 'resolution-followup-remind') {
    const roles = new Set();
    for (const it of items) {
      if (!it) continue;
      if (it.ownerType === 'role' && it.ownerId) roles.add(it.ownerId);
      else if (it.ownerType === 'person' && it.ownerId) {
        const p = people.find((x) => x.id === it.ownerId);
        if (p && p.role && p.role !== 'participant') roles.add(p.role);
      }
    }
    return [...roles];
  }
  // ③ 复盘待提交：责任人为活动组织者（角色由成员数据解析）
  if (key === 'review-remind') {
    const activities = Array.isArray(ctx.activities) ? ctx.activities : [];
    const roles = new Set();
    for (const it of items) {
      const act = activities.find((a) => a.id === (it.activityId || it.id));
      const p = act && act.organizer ? people.find((x) => x.id === act.organizer) : null;
      if (p && p.role && p.role !== 'participant') roles.add(p.role);
    }
    return [...roles];
  }
  // ④ 实时派生组静态映射（复核类/成员变更确认等责任人=支书本人，不在表内 → []）
  const mapped = URGE_ROLE_BY_ACTION[key];
  return mapped ? [mapped] : [];
}

// ════════════════════════════════════════════════════════════════
//  发展节点系统提醒（组织委员流程指南 附录A；2026-09-10）
//  依据：组织委员工作流程指南 附录A「系统提示」列——积极分子培养考察期满提醒 / 预备期满提醒。
//  派生口径（纯读实时组，不落库、不改数据模型；复用既有实时组模式与稳定键，天然幂等不重复提醒）：
//    · developStage / entryDate 取成员档案既有字段（entryDate 与组织台「发展数据」同源：
//      成员档案字段 `developStageSince`——2026-09-28 前为本机键 gsm1921-dev-stage-overrides，由调用方注入）；
//    · 积极分子：entryDate + 培养考察期（≥1 年）已满 → 提醒组织委员推进「发展对象」；
//    · 预备党员：entryDate + 预备期（1 年）已满 → 提醒组织委员办理「转正」。
//  阈值属制度裁决固定项（《中国共产党发展党员工作细则》一年），非可调项 → 常量化，不走 policyOverrides。
// ── 既有的三类派生（发展节点 / 半年考察 / 模块周期）**单一源**在 `core/domain/todo-derive.js` ──
//  2026-11-09 批次 539：原在本文件的实现已迁出（服务端需同源 import，不能整模块依赖 mockDB）；
//  这里只做**再导出**，既有 import 路径（本文件 / 各台 / 测试）保持不变。
export {
  DEVELOP_NODE_THRESHOLDS,
  buildDevelopNodeRemindGroup,
  halfYearPeriodOf,
  buildHalfYearInspectionRemindGroup,
  MODULE_CYCLE_ACTION_KEY,
  buildModuleCycleRemindGroup,
} from '../../core/domain/todo-derive.js?v=20261120a';

/** 日期 + N 天（'YYYY-MM-DD'，UTC 运算避免时区未同步；非法输入 → null） */
export function _addDays(dateStr, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || ''));
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + Number(days)));
  return Number.isNaN(d.getTime()) ? null : _fmtDate(d);
}

/**
 * 派生组织委员「发展节点提醒」实时组（域=成员发展）——实现已迁至 `core/domain/todo-derive.js`，
 * 本文件仅再导出（见上方 export 块）。
 */

// ════════════════════════════════════════════════════════════════
//  半年考察提醒（`SOP-B-39`；依据 `D-295`：考察意见＝**半年一次 · 制度固定 · 所有支部一致**）
//  · 频次是**制度固定项** ⇒ 期次口径**常量化**（自然半年），**不走 policyOverrides**（不是支部可调参数）；
//  · 覆盖对象＝处在培养考察期的成员（积极分子 / 预备党员，与 `DEVELOP_NODE_THRESHOLDS` 同两类）——
//    **判据只看「本自然半年内有没有考察记录」**，不依赖 entryDate（与期满提醒不同：期满要算天数，本条不用）；
//  · 判据＝本半年内**没有任何考察记录**（考察记录 `recordedAt` 落在本期）→ 提醒；
//  · 纯读实时组：不落库、不改数据模型、**不派任务**（提醒只作「可见」，由组织委员核对建档）。
//  ⚠ 只报「本半年无记录」这一**事实**；「应有记录的应到口径」系统内无口径 ⇒ 不自行推定。
// ════════════════════════════════════════════════════════════════

/** 自然半年期键与「半年考察提醒」实现已迁至 `core/domain/todo-derive.js`，本文件仅再导出。 */

// ════════════════════════════════════════════════════════════════
//  模块周期提醒（2026-10-06 批次 423 · `R-29⑤` · `D-804`）
//  依据：支书 2026-10-06 裁「`R-29⑤` **落地（新功能）**」——补上 `R-29` ⑤「信息传递仍以
//    『提醒＋入口』为限（**未生成周期性任务**）」。
//  口径（三条，全部取自**既有单一源**，**不新造第二份映射**，`D-803②`）：
//    · **周期来源**＝`core/domain/work-map.js::WORK_MAP_MODULES[].cycle`（只填母本可核者）；
//    · **期键**＝`core/base/period.js::cyclePeriodOf`（月/季/半年/年 四选一）；
//    · **「本期已开展」判据**＝本模块本期**存在对应活动**——模块 ↔ 活动的匹配取
//      `work-map.js::moduleIdOfActivity`（活动类型**权威子类名** ↔ 模块 `name`，无第二份映射）。
//  **纯读实时组**：不落库、不改数据模型、**不派任务**（同 `buildHalfYearInspectionRemindGroup` 体例：
//    天然幂等、跨期自动翻篇、无定时器）。**只报「本期未见开展」这一事实**，不推定应到口径。
//  ⚠ **只对「主责∈本台主体集」的模块出条**（分工快照 `config.workforce` 覆盖 ＋ 缺省兜底；停用不计）。
//  ⚠ 2026-11-09 批次 539：实现已迁至 `core/domain/todo-derive.js`，本文件仅再导出。
// ════════════════════════════════════════════════════════════════

/** 周期提醒 actionKey 与「模块周期」派生实现已迁至 `core/domain/todo-derive.js`，本文件仅再导出。 */

//  持久化引擎
// ════════════════════════════════════════════════════════════════

export function _loadTodos() {
  try {
    return [...mockDB.todos];
  } catch (e) {
    console.warn('[TodoStore] 加载失败：', e);
    return [];
  }
}

export function _saveTodos(todos) {
  try {
    // P0（2026-09-07）：写口统一写版本 +1（create/createBatch/update/delete/complete/refresh/
    // seedTodos 等全部经 _saveTodos 落库路径；mockDB.todos 共享 → 版本存共享 token，跨 ?v= 模块实例一致）
    bumpToken('todo');
    mockDB.todos = [...todos];
    persist();
  } catch (e) {
    console.warn('[TodoStore] 保存失败：', e);
  }
}

// ════════════════════════════════════════════════════════════════
//  P0 聚合级 memo（2026-09-07 提速批 · spec .trae/specs/2026-09-07-perf/spec.md §二.1/§二.2）
//  内部写版本 _todoVersion：TodoStore 全部写口经 _saveTodos 统一 +1（含种子 seedTodos 路径）；
//  聚合方法（getGroupedByAction/getDomainsWithGroups/mergeRealtimeDomains/getUnreadNotices）
//  以「入参签名 + _todoVersion」做模块级缓存，命中直接返回缓存结果。
//  ⚠️ 只读引用契约：命中返回同一结果引用——**返回值仅供只读渲染，禁止调用方修改**
//  （需改返回数组者须自行浅拷贝后再改；mergeRealtimeDomains 已在内部克隆基准域视图后并入，
//  不污染共享缓存）。todo.js 在浏览器存在多 ?v= 模块实例而 mockDB 共享 → 版本存共享
//  version-token('todo')，跨模块实例写后失效一致。
//  _aggCacheStats 为护栏测试读数（aggregateRuns=实际聚合执行次数；cacheHits=缓存命中次数）。
export const _aggCache = new Map();
export const _aggCacheStats = { aggregateRuns: 0, cacheHits: 0 };
export const _AGG_CACHE_MAX = 96;

export function _todoVersion() {
  return tokenOf('todo');
}

// mergeRealtimeDomains 的实时组来源域指纹（域 token + mockDB 源数组长度）：
// 实时组内容（如支书 8 组/纪检队列）可能在其 groupKey/count/deadline 不变时内容已变
// （写口 bump → token 变 / 禁改路径 → 长度变）——合并缓存键必须纳入本指纹，杜绝陈旧命中。
export const _MERGE_SOURCE_LENS = [
  ['attendance', 'attendances'],
  ['activity', 'activities'],
  ['inspection', 'inspections'],
  ['activityReview', 'activityReviews'],
  ['archiveRecord', 'archiveRecords'],
  ['taskforce', 'taskforces'],
  ['signup', 'signups'],
  ['handoff', 'handoffs'],
  ['memberConfirmation', 'pendingMemberConfirmations'],
  ['notice', 'notices'],
];
export function _mergeFp() {
  return _MERGE_SOURCE_LENS
    .map(([tok, arr]) => `${tok}:${tokenOf(tok)}+${Array.isArray(mockDB[arr]) ? mockDB[arr].length : 0}`)
    .concat(`member:${tokenOf('member')}`)
    .join(',');
}

export function _aggCacheGet(key) {
  const entry = _aggCache.get(key);
  if (!entry || entry.v !== _todoVersion()) return undefined;
  return entry.value;
}

export function _aggCacheSet(key, value) {
  if (_aggCache.size > _AGG_CACHE_MAX) {
    const cur = _todoVersion();
    for (const [k, e] of _aggCache) if (e.v !== cur) _aggCache.delete(k);
  }
  _aggCache.set(key, { v: _todoVersion(), value });
  return value;
}

/** 聚合缓存统一读写：命中 → 计数并返回缓存引用；未命中 → 计数并计算（只读契约见上） */
export function _withAggCache(key, compute) {
  const hit = _aggCacheGet(key);
  if (hit !== undefined) {
    _aggCacheStats.cacheHits++;
    return hit;
  }
  _aggCacheStats.aggregateRuns++;
  return _aggCacheSet(key, compute());
}

/** 今日 YYYY-MM-DD（聚合排序用） */
export function _todayStr() {
  return todayLocal();
}

/**
 * 待办是否逾期（P1 过期判定收敛单一实现 · spec §三.6；原四处重复实现统一改调本函数）：
 * 口径与既有四处一致——
 *  - expired 显式态 → 逾期；
 *  - completed / in_progress → 不计（进行中不标逾期）；
 *  - 其余未完成（pending 及无 status 的实时组条目）有 deadline 且早于日期键 → 逾期。
 * @param {Object} [todo]
 * @param {string|Date} [now] 日期键 YYYY-MM-DD（缺省 = 当前 UTC ISO 日，与旧渲染层/域聚合口径一致）；
 *                            Date 注入（测试/未来消费）按本地时区取日（勿用 UTC——跨日错位见 today-summary）
 * @returns {boolean}
 */
export function isTodoExpired(todo, now) {
  if (!todo || typeof todo !== 'object') return false;
  if (todo.status === TodoStatus.EXPIRED) return true;
  if (todo.status === TodoStatus.COMPLETED || todo.status === TodoStatus.IN_PROGRESS) return false;
  if (!todo.deadline) return false;
  return todo.deadline < _dateKeyOf(now);
}

/** 日期键归一（isTodoExpired 内部用）：显式 dateKey 串原样；Date → 本地时区日；缺省 → 当前 UTC ISO 日 */
export function _dateKeyOf(now) {
  if (typeof now === 'string' && now) return now;
  if (now instanceof Date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }
  return _todayStr();
}

/**
 * 待办幂等键（Task 2.4 · 2026-10-25）：`sourceType + sourceId + action` 单一源。
 * action = actionKey || actionType；再并入 role / personId——同一通知的多角色行动项是不同收件人，
 * 不能被彼此的键挡掉；同一收件人重复派生则必须收敛为一条。
 * @returns {string|null} 键；无来源或无动作的普通待办返回 null（不参与去重）
 */
export function _todoKey(data) {
  const sourceId = data.sourceId
    || (data.actionData && (data.actionData.noticeId || data.actionData.activityId || data.actionData.taskforceId));
  const action = data.actionKey || data.actionType;
  if (!data.sourceType || !sourceId || !action) return null;
  return `${data.sourceType}|${sourceId}|${action}|${data.role || ''}|${data.personId || ''}`;
}

/** 已有未作废、未完成的同键待办 → 返回之（幂等去重；已作废/已完成不挡重新派生） */
export function _findDuplicate(todos, data) {
  const key = _todoKey(data);
  if (!key) return null;
  return todos.find((t) => t && !t.voided && t.status !== TodoStatus.COMPLETED && _todoKey(t) === key) || null;
}

/** 待办默认字段构造（create / createBatch 共用；收敛 2026-09-02，原两份逐字相同） */
export function _buildTodo(data) {
  return {
    id: data.id || generateId('todo_'),
    title: data.title || '未命名待办',
    description: data.description || '',
    role: data.role,
    personId: data.personId || null,
    category: data.category,
    // 业务域（工作类型 **6 类**，`D-787` 由 9 域合并）：显式 domain 优先（旧域键归一），缺省按 actionKey/actionType 兼容推断
    domain: _effDomain(data),
    priority: data.priority || 'normal',
    status: data.status || TodoStatus.PENDING,
    deadline: data.deadline || null,
    createdAt: data.createdAt || new Date().toISOString(),
    completedAt: data.completedAt || null,
    sourceType: data.sourceType || TodoSourceType.MANUAL,
    sourceId: data.sourceId || null,
    actionType: data.actionType || null,
    actionData: data.actionData || null,
    // 业务动作标识（聚合键组成：role+actionKey，区分同 actionType 的不同业务域）
    actionKey: data.actionKey || null,
    // 数据上下游标注（E2：待办项标注数据流，如「组织者上传考勤 → 纪检确认 → 考勤明细」；无则列表不显示）
    flow: data.flow || null,
  };
}

// ════════════════════════════════════════════════════════════════
//  TodoStore — 待办 CRUD + 派生触发
// ════════════════════════════════════════════════════════════════

// ── 组/域聚合私有工具（C1 Task3：getGroupedByAction 与按域视图共享组聚合与排序）────

/**
 * actionKey 组聚合核心（getGroupedByAction 原逻辑抽出）：role 视角 todos → 组数组
 * （组含 groupKey/actionKey/title/category/actionType/actionData/deadline/flow/count/items；
 *  组内条目过期置顶、截止升序）。
 */
export function _aggregateByAction(role, todos, today) {
  const map = new Map();
  for (const t of todos) {
    // 聚合键 = role:actionKey，actionKey 缺省时按 actionType 兜底
    const key = `${role}:${t.actionKey || t.actionType || t.category || 'other'}`;
    if (!map.has(key)) {
      map.set(key, {
        groupKey: key,
        actionKey: t.actionKey || t.actionType || 'other',
        title: t.title,
        category: t.category,
        actionType: t.actionType,
        actionData: t.actionData,
        deadline: t.deadline,
        flow: t.flow,
        // 持久化组标记（`#1`/`D-742`）：本聚合只可能由落库待办产出 ⇒ `persisted:true`。
        // 渲染层据此判定「行尾『作废/删除』只对落库待办有意义」（实时组无 id、无 voidPending，
        // 现按此隐藏其硬删键——修正了实时组点删除恒空转的旧观感）。
        persisted: true,
        count: 0,
        items: [],
      });
    }
    const g = map.get(key);
    g.count++;
    g.items.push(t);
    if (t.deadline && (!g.deadline || t.deadline < g.deadline)) g.deadline = t.deadline;
  }
  const groups = [...map.values()];
  // 组内排序：过期优先、截止升序
  groups.forEach(g => {
    g.items.sort((a, b) => {
      const aExp = isTodoExpired(a, today);
      const bExp = isTodoExpired(b, today);
      if (aExp !== bExp) return aExp ? -1 : 1;
      return (a.deadline || '9999').localeCompare(b.deadline || '9999');
    });
  });
  return groups;
}

/** 组是否含逾期条目（域内组排序「先逾期」用；判定收敛 isTodoExpired） */
export function _groupHasExpired(g, today) {
  return Array.isArray(g.items) && g.items.some(it => isTodoExpired(it, today));
}

/** 组内逾期条数（并入域级 expiredCount 用；判定收敛 isTodoExpired） */
export function _groupExpiredCount(g, today) {
  if (!Array.isArray(g.items)) return 0;
  return g.items.filter(it => isTodoExpired(it, today)).length;
}

/** 域内组排序：先逾期组、再 deadline（无 deadline 末位）、最后 actionKey 稳定兜底（跨调用确定性） */
export function _compareDomainGroups(a, b, today) {
  const aExp = _groupHasExpired(a, today);
  const bExp = _groupHasExpired(b, today);
  if (aExp !== bExp) return aExp ? -1 : 1;
  const dc = (a.deadline || '9999').localeCompare(b.deadline || '9999');
  if (dc !== 0) return dc;
  return String(a.actionKey || '').localeCompare(String(b.actionKey || ''));
}

/**
 * 域折组核心聚合（P0 提速批 2026-09-07 抽出，供 getDomainsWithGroups 与
 * mergeRealtimeDomains 复用——同轮多方法共享一次全扫结果，消除各自全扫）：
 * role 视角 todos 一次扫描 → 域折组数组（域序=DOMAIN_ORDER、无活域不出、NONE 不入列；
 * 域内 groups=actionKey 组聚合，组序=先逾期 → deadline → actionKey 稳定）。
 */