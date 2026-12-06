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

import { TodoCategory, TodoSourceType, TodoActionType, TodoStatus } from './todo-enums.js?v=20261120a';
import { _loadTodos, _saveTodos, _addDays } from './todo-core.js?v=20261120a';
import { TodoStore } from './todo-store.js?v=20261120a';

// ════════════════════════════════════════════════════════════════
//  通知→待办派生机制
//  Source: content/04_web_design/data/DATA_ARCHITECTURE.md §2.19
// ════════════════════════════════════════════════════════════════

export const NoticeTodoDeriver = {
  /**
   * 通知发布时，若 actionable=true，自动为 actionRoles 中的每个角色生成待办
   * @param {Object} notice - 通知对象（含 actionable/actionRoles/actionTask/actionDeadline 等扩展字段）
   */
  deriveFromNotice(notice) {
    if (!notice || notice.archived) return []; // 2026-08-08 归档闭环：已归档通知不派生待办
    if (!notice.actionable) return [];
    if (!Array.isArray(notice.actionRoles) || notice.actionRoles.length === 0) return [];

    const items = notice.actionRoles.map(role => ({
      title: notice.actionTask || notice.title,
      description: notice.content || '',
      role,
      category: TodoCategory.NOTICE,
      priority: notice.priority || 'normal',
      deadline: notice.actionDeadline || notice.expireDate || null,
      sourceType: TodoSourceType.NOTICE,
      sourceId: notice.id,
      actionType: this._inferActionType(notice),
      // IA-C1 Task2：通知阅读稳定键（domain=NONE，轻量未读不入业务域；Task5 展示死键清理以本键为生产者）
      actionKey: 'notice-read',
      actionData: { noticeId: notice.id },
      flow: this._inferFlow(notice),
    }));

    return TodoStore.createBatch(items);
  },

  /** 根据通知 targetModule 推断行动类型 */
  _inferActionType(notice) {
    const moduleMap = {
      attendance: TodoActionType.REVIEW,
      party: TodoActionType.REVIEW,
      activity: TodoActionType.READ,
      workspace: TodoActionType.READ,
    };
    return moduleMap[notice.targetModule] || TodoActionType.READ;
  },

  /** 根据通知 targetModule 推断数据流（E2：无明确上下游的通知不标注） */
  _inferFlow(notice) {
    const flowMap = {
      attendance: '考勤上传 → 纪检确认 → 考勤明细',
      party: '发展材料 → 组织委员建档 → 人才库',
    };
    return flowMap[notice.targetModule] || null;
  },

  /** 通知取消/过期时，关联待办标记为 expired */
  expireByNotice(noticeId) {
    const todos = _loadTodos();
    let changed = false;
    const updated = todos.map(t => {
      if (t.sourceType === TodoSourceType.NOTICE && t.sourceId === noticeId && t.status === TodoStatus.PENDING) {
        changed = true;
        return { ...t, status: TodoStatus.EXPIRED };
      }
      return t;
    });
    if (changed) _saveTodos(updated);
    return updated;
  },
};

// ════════════════════════════════════════════════════════════════
//  活动/专班生命周期→待办派生
//  Source: content/04_web_design/data/DATA_ARCHITECTURE.md §2.18.3
// ════════════════════════════════════════════════════════════════

/**
 * 赋权待办收件人（**联动赋权** · 2026-10-06 批次 423 · `R-29⑤` · `D-804`）
 * 口径：**收件人取模块主责**（分工快照 `config.workforce` 命中即支部实际改派；缺省＝模块 `defaultOwner`）
 *   ——判据单一源＝`core/domain/work-map.js`，**不新造第二份映射**（`D-803②`）。
 * 三档：
 *   · 主责＝**角色键** ⇒ 收件人＝该角色（`role`），**待办落到该角色台**；
 *   · 主责＝**具体人** ⇒ 补 `personId`（定向），但 `role` 仍回退本台固定角色（**待办只有 `role` 索引**，
 *     见 `TodoStore.getByRole` ⇒ 不写 `role` 会让待办**不可见**）——**如实登记为余项**（待「按人索待办」）；
 *   · 主责＝**组织型主体** / 无模块（活动无 `type`）/ 已停用 ⇒ **回退固定角色**（既有行为，一字不改）。
 * @param {string} fallbackRole 回退角色（活动＝`leader`；专班＝`org-commissioner`）
 * @param {string|null} moduleId 模块 id（活动按 `type` 归一；专班固定 `taskforce`）
 * @param {Record<string,{ownerType,ownerId}>|null} [snapshot] 分工快照
 * @returns {{role:string, personId:string|null, ownerType:string|null, ownerId:string|null}}
 */
export function _authzRecipient(fallbackRole, moduleId, snapshot) {
  // 快照接受「`config.workforce` 原样」或「`expandWorkforce` 展开后」——展开幂等，故一律再展开一次
  const owner = moduleId ? ownerOfModule(moduleId, expandWorkforce(snapshot)) : null;
  if (!owner) return { role: fallbackRole, personId: null, ownerType: null, ownerId: null };
  if (owner.ownerType === 'person') {
    return { role: fallbackRole, personId: owner.ownerId, ownerType: 'person', ownerId: owner.ownerId };
  }
  if (owner.ownerType === 'role') {
    return { role: owner.ownerId, personId: null, ownerType: 'role', ownerId: owner.ownerId };
  }
  // 组织型主体（支委会 / 党委 / 支委扩大会）不是登录身份 ⇒ 无台可落，回退固定角色
  return { role: fallbackRole, personId: null, ownerType: owner.ownerType, ownerId: owner.ownerId };
}

// ════════════════════════════════════════════════════════════════
//  制度草案 → 对应主体待办（2026-11-19 批次 574 · `D-886` / `SOP-B-25` ①）
//  口径：制度草案（`purpose='institution' && status='draft'`）按「制度内容领域 → 对应主体」
//    的**既有判据**（`core/domain/work-map.js::institutionSubjectOfDomain`，勿另写映射）派生一条
//    推进待办，收件人＝该领域的对应主体（角色键）；领域未登记 ⇒ 落支书。
//  改派（`SOP-B-25` ②）：草案编辑面改「制度内容领域」后，`branch-doc.js` 先撤旧条再按新领域派生
//    ⇒ 待办随主体换人，不改任何审批流。
//  销项：草案离开草案态（审议通过 / 报送党员大会）即撤除派生条（与其他派生同法：来源消失则条消失）。
// ⚠ 边界：本条属「按人 / 按角色的提醒」，与既有 `LifecycleTodoDeriver` 同层（客户端派生）；
//    服务端 `todo-groups` 只接管实时组，本条不在其面内。
// ════════════════════════════════════════════════════════════════
export const InstitutionTodoDeriver = {
  /**
   * 草案 → 待办载荷（**纯函数**；不是草案 / 非草案态 → null）。
   * @param {Object} doc 支部文件行（`purpose='institution'`）
   * @returns {Object|null}
   */
  payloadFor(doc) {
    if (!doc || doc.purpose !== 'institution' || doc.status !== 'draft') return null;
    const role = institutionSubjectOfDomain(doc.domain) || 'secretary';
    return {
      title: `推进制度草案「${doc.title || '未命名制度'}」`,
      description: '请按制度内容领域的分工起草与监督；定稿后提交支委会审议。',
      role,
      category: TodoCategory.SUBMIT,
      priority: 'normal',
      deadline: null,
      sourceType: TodoSourceType.INSTITUTION,
      sourceId: doc.id,
      actionType: TodoActionType.SUBMIT,
      actionKey: 'institution-draft',
      actionData: { scope: 'institution', sourceId: doc.id, sourceName: doc.title || '' },
      flow: '制度草案 → 对应主体起草与监督 → 支委会审议',
    };
  },

  /** 按草案派生（幂等：同草案已有未完成条 ⇒ 不重复追加） */
  deriveFromDraft(doc) {
    const payload = this.payloadFor(doc);
    if (!payload) return [];
    const dup = TodoStore.getBySource(TodoSourceType.INSTITUTION, doc.id)
      .some((t) => !t.voided && t.status !== TodoStatus.COMPLETED
        && (t.actionKey || t.actionType) === 'institution-draft');
    if (dup) return [];
    return TodoStore.createBatch([payload]);
  },

  /** 草案离开草案态 / 改派时撤除旧派生条（派生提醒随来源变化，不保留悬空条） */
  retireForDoc(docId) {
    if (!docId) return;
    TodoStore.deleteBySource(TodoSourceType.INSTITUTION, docId);
  },
};

export const LifecycleTodoDeriver = {
  /**
   * 活动创建后，自动派生**赋权待办**（收件人＝该活动所属模块的主责，见 `_authzRecipient`）
   * @param {Object} activity - 活动对象
   * @param {{snapshot?:Record<string,{ownerType,ownerId}>|null}} [opts] 分工快照（缺省＝缺省分工）
   */
  deriveFromActivityCreate(activity, opts = {}) {
    if (!activity || !activity.id) return [];
    const moduleId = moduleIdOfActivity(activity);
    const to = _authzRecipient('leader', moduleId, opts.snapshot);

    return TodoStore.createBatch([{
      title: `为活动「${activity.title || '未命名'}」赋权组织者/深度参与者`,
      description: `活动日期：${activity.date || '未设定'}。请选择人员授予组织者或深度参与者角色。`,
      role: to.role,
      personId: to.personId,
      category: TodoCategory.AUTH,
      priority: 'urgent',
      deadline: activity.date || null,
      sourceType: TodoSourceType.ACTIVITY,
      sourceId: activity.id,
      actionType: TodoActionType.AUTHORIZE,
      // 稳定业务动作键（IA-C1 Task2：聚合键 = role+actionKey，不再依赖 actionType 兜底）
      actionKey: 'activity-authorize',
      actionData: {
        scope: 'activity', sourceId: activity.id, sourceName: activity.title,
        // IA-C1 Task2：源活动 scenarioId 落 actionData → domain 判定点（三会→会务，theme-party 等→活动/项目）
        scenarioId: activity.scenarioId || activity.type || null,
        // 联动赋权（`R-29⑤`）：落模块 + 主责，供界面显示「本活动对应哪个模块、主责是谁」
        moduleId: moduleId || null,
        ownerType: to.ownerType, ownerId: to.ownerId,
      },
      // E2 数据上下游标注
      flow: '活动创建 → 模块主责赋权 → 组织者/深度参与者执行',
    }]);
  },

  /**
   * 专班创建后，自动派生**赋权待办**（模块固定 `taskforce`，收件人＝其主责）
   * @param {Object} taskforce - 专班对象
   * @param {{snapshot?:Record<string,{ownerType,ownerId}>|null}} [opts] 分工快照（缺省＝缺省分工）
   */
  deriveFromTaskforceCreate(taskforce, opts = {}) {
    if (!taskforce || !taskforce.id) return [];
    const to = _authzRecipient('org-commissioner', 'taskforce', opts.snapshot);

    return TodoStore.createBatch([{
      title: `为专班「${taskforce.name || '未命名'}」赋权组织者/深度参与者`,
      // 契约（server/data/domain-contract.mjs taskforces 段）只有 `deadline` / `createdAt`；
      //   原读 `startDate` / `endDate` 属字段漂移 ⇒ 描述恒为「? ~ ?」、截止恒 null。
      description: `专班周期：${fmtLocalDate(taskforce.createdAt) || '未设定'} ~ ${fmtLocalDate(taskforce.deadline) || '未设定'}. 请选择人员授予组织者或深度参与者角色。`,
      role: to.role,
      personId: to.personId,
      category: TodoCategory.AUTH,
      priority: 'urgent',
      deadline: taskforce.deadline || null,
      sourceType: TodoSourceType.TASKFORCE,
      sourceId: taskforce.id,
      actionType: TodoActionType.AUTHORIZE,
      // IA-C1 Task2：稳定业务动作键（专班赋权 → 专班域聚合）
      actionKey: 'taskforce-authorize',
      actionData: {
        scope: 'taskforce', sourceId: taskforce.id, sourceName: taskforce.name,
        moduleId: 'taskforce', ownerType: to.ownerType, ownerId: to.ownerId,
      },
      // E2 数据上下游标注
      flow: '专班创建 → 模块主责赋权 → 成员执行',
    }]);
  },

  /**
   * 「待归档」阶段派生归档材料待办（Task 2.3 · 2026-10-25 语义变更）。
   * 旧口径是「归档完成后新建一条」，活动已离开待归档面、无人能销项；现改为活动**结束**即生成，
   * 由归档动作 `TodoStore.completeByAction('activity', id, 'activity-archive')` 销项。
   * 幂等：同活动已有未作废的在办归档待办 → 不再新增；已归档 / 已取消活动不生成。
   * @param {Object} activity - 活动对象（进入待归档阶段）
   * @returns {Array} 新建的待办（已存在时为空数组）
   */
  deriveFromActivityArchive(activity) {
    if (!activity || !activity.id) return [];
    if (activity.archived === true) return [];
    if (activity.status === 'cancelled' || activity.cancelled === true) return [];
    const dup = TodoStore.getBySource(TodoSourceType.ACTIVITY, activity.id)
      .some((t) => !t.voided && t.status !== TodoStatus.COMPLETED
        && (t.actionKey || t.actionType) === 'activity-archive');
    if (dup) return [];

    return TodoStore.createBatch([{
      title: `归档活动「${activity.title || '未命名'}」材料`,
      description: `请上传活动归档材料（照片、新闻稿、总结等）。`,
      role: 'prop-commissioner',
      category: TodoCategory.ARCHIVE,
      priority: 'normal',
      deadline: null,
      sourceType: TodoSourceType.ACTIVITY,
      sourceId: activity.id,
      actionType: TodoActionType.ARCHIVE,
      // IA-C1 Task2：稳定业务动作键（活动材料归档 → 归档宣传域；同遗留种子 activity-archive 键）
      actionKey: 'activity-archive',
      actionData: { scope: 'activity', sourceId: activity.id, sourceName: activity.title },
      // E2 数据上下游标注
      flow: '宣传材料 → 宣传委员归档 → 产出物区',
    }]);
  },

  /**
   * 全量扫描「活动结束且关闭条件已齐 → 待归档」并派生归档材料待办（hydrate / seed 时调用，幂等）。
   * 2026-10-25 批次 510：原口径「活动结束」即生成（实测 34 条），多数活动产出未齐、归档动作无从落手；
   *   现加 `checkActivityCloseConditions(...).canClose` 门，产出齐备才生成（归档面与关闭条件同源）。
   * API 形态只允许收件人本人（宣传委员）触发，避免客户端替其他角色播种（B-499-3）。
   * @returns {Array} 新建的待办
   */
  derivePendingArchiveTodos() {
    const me = AuthStore.getCurrentUser();
    if (getDataSource() === 'api' && (!me || me.role !== 'prop-commissioner')) return [];
    const created = [];
    for (const activity of Array.isArray(mockDB.activities) ? mockDB.activities : []) {
      if (!activity || !activity.id) continue;
      if (activity.archived === true || activity.status === 'cancelled' || activity.cancelled === true) continue;
      if (activity.status === 'draft' || activity.status === PENDING_APPROVAL_STATUS) continue;
      if (!isActivityEnded(activity)) continue;
      if (!checkActivityCloseConditions(activity).canClose) continue;
      created.push(...this.deriveFromActivityArchive(activity));
    }
    return created;
  },

  /** 活动删除时，联动删除关联待办 */
  deleteByActivity(activityId) {
    TodoStore.deleteBySource(TodoSourceType.ACTIVITY, activityId);
  },

  /** 专班删除时，联动删除关联待办 */
  deleteByTaskforce(taskforceId) {
    TodoStore.deleteBySource(TodoSourceType.TASKFORCE, taskforceId);
  },
};

// ════════════════════════════════════════════════════════════════
//  Visitor 待办派生（普通成员/访客）
//  通知待阅读（未读·未过期·受众相关）+ 活动待参与（未来·本人参与）
//  幂等：按 sourceType+sourceId 去重，可安全重复调用
// ════════════════════════════════════════════════════════════════

// 待办聚合键 'visitor' 与角色键 participant 的映射（S9 文档登记，支书 2026-08-30 裁定：不改代码）
// 语义：'visitor' 是「普通参与者工作台（participant.html）」的待办聚合键，对应角色 participant；
// 与「访客（未登录）」无关。设计文档 ROLE_PERMISSION_DESIGN.md S9 已登记映射，保留 'visitor' 键不动。
export const VisitorTodoDeriver = {
  /**
   * 派生全部 visitor 待办（通知待阅读 + 活动待参与）
   * @param {Object} opts
   * @param {string} opts.personId — 当前用户 personId
   * @param {Object} [opts.person] — 当前用户人员对象（用于受众匹配）
   * @param {Array}  opts.notices  — NoticeStore.getAll() 结果
   * @param {Array}  opts.activities — 已映射的活动列表（含 assignments/organizer）
   */
  deriveAll({ personId, person, notices, activities, signups }) {
    const created = [];
    created.push(...this.deriveFromNotices({ personId, person, notices }));
    created.push(...this.deriveFromActivities({ personId, activities, signups }));
    return created;
  },

  /**
   * 通知待阅读：未读、未过期、受众相关的通知
   * 受众规则：attendance（纪检考勤）不派给普通成员；party（发展党员）只派给非正式党员
   */
  deriveFromNotices({ personId, person, notices }) {
    if (!personId) return [];
    const today = todayLocal();
    const items = [];
    for (const n of notices || []) {
      if (n.archived) continue; // 2026-08-08 归档闭环：已归档通知不派生阅读待办
      if (n.read) continue;
      if (n.expireDate && n.expireDate < today) continue;
      const module = n.targetModule;
      if (module === 'attendance') continue;
      if (module === 'party' && person && person.developStage === '正式党员') continue;
      // 去重按人收敛：同一通知的其他角色 / 其他人待办不得阻止本人派生（B-499-3）
      const dup = TodoStore.getBySource(TodoSourceType.NOTICE, n.id)
        .some(t => String(t.personId || '') === String(personId) && t.status !== TodoStatus.COMPLETED);
      if (dup) continue;
      items.push({
        title: `阅读通知「${n.title}」`,
        description: n.content || '',
        role: 'visitor',
        // 到人归属：服务端 todo-row 门只认 personId 或本角色（participant ≠ visitor，必须带 personId）
        personId,
        category: TodoCategory.NOTICE,
        priority: n.priority || 'normal',
        deadline: n.expireDate || null,
        sourceType: TodoSourceType.NOTICE,
        sourceId: n.id,
        actionType: TodoActionType.READ,
        // IA-C1 Task2：通知阅读稳定键（与 NoticeTodoDeriver 同键聚合；domain=NONE）
        actionKey: 'notice-read',
        actionData: { noticeId: n.id },
      });
    }
    return TodoStore.createBatch(items);
  },

  /**
   * 活动待参与：未来、未归档/未取消/非草稿、本人参与的活动
   * 同时清理已取消/已过期的残留待办，避免孤儿项
   */
  deriveFromActivities({ personId, activities, signups = [] }) {
    if (!personId) return [];
    const today = todayLocal();
    const applicableIds = new Set();
    const items = [];
    for (const a of activities || []) {
      if (!a || !a.id) continue;
      if (a.archived || a.status === 'cancelled' || a.status === 'draft') continue;
      if (a.status === PENDING_APPROVAL_STATUS) continue; // 待批 ≠ 待参与（2026-09-22 批次 151）
      if (!a.date || a.date < today) continue;
      // T233：approved 报名也是参与事实（报名即加入/审核通过后）
      const approvedMine = (signups || []).some(s =>
        s.sourceType === 'activity' && s.sourceId === a.id &&
        s.personId === personId && s.status === 'approved'
      );
      const mine = a.organizer === personId ||
        (Array.isArray(a.assignments) && a.assignments.some(x => x.personId === personId)) ||
        approvedMine;
      if (!mine) continue;
      applicableIds.add(a.id);
      // dup 仅限「参与」类待办，且按人收敛：其他参与者的参与待办不得阻止本人派生（B-499-3）
      const dup = TodoStore.getBySource(TodoSourceType.ACTIVITY, a.id)
        .some(t => String(t.personId || '') === String(personId)
          && t.actionType === TodoActionType.PARTICIPATE
          && t.status !== TodoStatus.COMPLETED);
      if (dup) continue;
      items.push({
        title: `参与活动「${a.title || '未命名'}」`,
        description: `活动日期：${a.date}。请按时参与并配合考勤。`,
        role: 'visitor',
        // 到人归属：行级写门只认本人 personId（visitor 聚合键不是登录角色）
        personId,
        category: TodoCategory.TRACK,
        priority: 'normal',
        deadline: a.date,
        sourceType: TodoSourceType.ACTIVITY,
        sourceId: a.id,
        actionType: TodoActionType.PARTICIPATE,
        // IA-C1 Task2：稳定业务动作键（visitor 参与统一 participate；与 signup 报名渠道同键聚合）
        actionKey: 'participate',
        actionData: {
          activityId: a.id,
          // IA-C1 Task2：源活动 scenarioId 落 actionData → domain 判定点（三会参与→会务，theme-party 等→活动/项目）
          scenarioId: a.scenarioId || a.type || null,
        },
      });
    }
    // 清理：本人已不适用（取消/过期/归档）的活动待办 → 移除
    // 严格按 personId 收敛：不得把其他参与者的 visitor 行 / 历史无主行当作本次清理对象（B-499-3）
    const stale = _loadTodos().filter(t =>
      t.role === 'visitor' &&
      String(t.personId || '') === String(personId) &&
      t.sourceType === TodoSourceType.ACTIVITY &&
      t.status !== TodoStatus.COMPLETED &&
      !applicableIds.has(t.sourceId)
    );
    if (stale.length > 0) {
      const remaining = _loadTodos().filter(t => !stale.some(s => s.id === t.id));
      _saveTodos(remaining);
    }
    return TodoStore.createBatch(items);
  },

  /**
   * 专班参与待办：approved 报名或已是成员的未来招募专班（T233 报名渠道）
   * 与 deriveFromActivities 同模式：未来/未截止、本人参与、去重、清理过期残留
   */
  deriveFromTaskforceSignups({ personId, taskforces, signups = [] }) {
    if (!personId) return [];
    const today = todayLocal();
    const applicableIds = new Set();
    const items = [];
    for (const tf of taskforces || []) {
      if (!tf || !tf.id) continue;
      // 在办专班 = canonical 单一源（recruiting/active）；草稿/待表决不派生参与待办。
      if (!isTaskforceActiveStatus(tf.status)) continue;
      if (tf.deadline && tf.deadline < today) continue;
      const isMember = (tf.members || []).some(m => m.personId === personId);
      const approved = (signups || []).some(s =>
        s.sourceType === 'taskforce' && s.sourceId === tf.id &&
        s.personId === personId && s.status === 'approved'
      );
      if (!isMember && !approved) continue;
      applicableIds.add(tf.id);
      // dup 仅限「参与」类待办，且按人收敛：其他成员的参与待办不得阻止本人派生（B-499-3）
      const dup = TodoStore.getBySource(TodoSourceType.TASKFORCE, tf.id)
        .some(t => String(t.personId || '') === String(personId)
          && t.actionType === TodoActionType.PARTICIPATE
          && t.status !== TodoStatus.COMPLETED);
      if (dup) continue;
      items.push({
        title: `参与专班「${tf.name || '未命名'}」`,
        description: tf.task || '',
        role: 'visitor',
        // 到人归属：行级写门只认本人 personId（visitor 聚合键不是登录角色）
        personId,
        category: TodoCategory.TRACK,
        priority: 'normal',
        deadline: tf.deadline || null,
        sourceType: TodoSourceType.TASKFORCE,
        sourceId: tf.id,
        actionType: TodoActionType.PARTICIPATE,
        // IA-C1 Task2：稳定业务动作键（专班参与与活动参与同键 participate；domain 按 sourceType 归专班）
        actionKey: 'participate',
        actionData: { taskforceId: tf.id },
      });
    }
    // 清理：本人已不适用（取消/过期/归档）的专班待办 → 移除
    // 严格按 personId 收敛：不得跨人清理（B-499-3）
    const stale = _loadTodos().filter(t =>
      t.role === 'visitor' &&
      String(t.personId || '') === String(personId) &&
      t.sourceType === TodoSourceType.TASKFORCE &&
      t.status !== TodoStatus.COMPLETED &&
      !applicableIds.has(t.sourceId)
    );
    if (stale.length > 0) {
      const remaining = _loadTodos().filter(t => !stale.some(s => s.id === t.id));
      _saveTodos(remaining);
    }
    return TodoStore.createBatch(items);
  },
};

// ════════════════════════════════════════════════════════════════
//  种子数据 — mock 待办示例
// ════════════════════════════════════════════════════════════════

export const SEED_TODOS = [
  // 宣传委员待办
  {
    id: 'todo_seed_6',
    branchId: DEFAULT_BRANCH_ID,
    title: '提交"红色徒步·香山行"活动新闻稿',
    description: '请撰写并提交"红色徒步·香山行"（纪念长征胜利 90 周年）活动新闻稿。',
    role: 'prop-commissioner',
    category: TodoCategory.SUBMIT,
    priority: 'normal',
    status: TodoStatus.PENDING,
    // R2-34（2026-10-20）：原 deadline 12/31、sourceId:null ⇒ 与活动无派生关系，活动归档也不会自动销项。
    //   改为挂真实活动 act-37；截止 = 活动日 + 制度复盘/宣传归档时限（R10-B03：读 review.deadlineDays，现算不存死）。
    deadline: _addDays((ACTIVITIES.find(a => a.id === 'act-37') || {}).date, POLICY_DEFAULTS.review.deadlineDays),
    // Task 5（2026-10-26）：createdAt 随演示窗口（2026-08-01~2026-11-30）落到 act-37 通知发布日。
    createdAt: '2026-10-08T08:00:00',
    sourceType: TodoSourceType.ACTIVITY,
    sourceId: 'act-37',
    actionKey: 'activity-archive',
    actionType: TodoActionType.SUBMIT,
    actionData: { activityId: 'act-37' },
    // E2 数据上下游标注
    flow: '宣传材料 → 宣传委员归档 → 产出物区',
  },
  // 支书待办
  // R2-33（2026-10-20）：删除「设置第三党小组组长」种子——p4 已是第三党小组组长（people.js role:'leader'），
  //   这条待办点「去赋权」只会看到「已设置」，且每次 seed 补齐都会把它加回来 ⇒ 永远无法正确销项的假待办。
  //   不另造「第四组待任命」：本支部只有三个党小组（party-groups.js），伪造第四组同样是假数据。
  // 2026-11-02 批次 527（数据契约 Wave 2）：原种子只有 pending 一种状态 ⇒ 「进行中 / 已过期」无样本。
  //   补两条真实业务待办（进行中＝组织委员在办；已过期＝支书漏办后进入逾期口径），
  //   状态枚举来自 TodoStatus 单一源；deadline / createdAt 均落在演示窗口（2026-08~11）。
  {
    id: 'todo_seed_8',
    branchId: DEFAULT_BRANCH_ID,
    title: '整理 10 月党小组会考勤',
    description: '汇总 10 月各党小组会考勤并提交纪检委员确认。',
    role: 'org-commissioner',
    category: TodoCategory.SUBMIT,
    priority: 'normal',
    status: TodoStatus.IN_PROGRESS,
    deadline: '2026-11-15',
    createdAt: '2026-10-20T08:00:00',
    sourceType: TodoSourceType.ACTIVITY,
    sourceId: 'act-17',
    actionKey: 'attendance-upload',
    actionType: TodoActionType.SUBMIT,
    actionData: { activityId: 'act-17' },
    flow: '考勤汇总 → 纪检确认 → 考勤总表',
  },
  {
    id: 'todo_seed_9',
    branchId: DEFAULT_BRANCH_ID,
    title: '审核 11 月党小组会考察记录',
    description: '11 月党小组会考察记录待支书审核（演示逾期口径；批次 706 换到 11 月活动，避免 9 月旧条目常驻今天）。',
    role: 'secretary',
    category: TodoCategory.REVIEW,
    priority: 'urgent',
    status: TodoStatus.EXPIRED,
    deadline: '2026-11-25',
    createdAt: '2026-11-20T08:00:00',
    sourceType: TodoSourceType.ACTIVITY,
    sourceId: 'act-39',
    actionKey: 'inspection-review',
    actionType: TodoActionType.REVIEW,
    actionData: { activityId: 'act-39' },
    flow: '考察记录 → 纪检确认 → 支书审核',
  },
];

/** 已废弃种子（T232 闭环化移除：虚假/过期且来源与销项动作不匹配，改由业务数据动态派生） */
// R2-33：todo_seed_7 同属假待办（组长早已任命），并入废弃清单以便老 localStorage 残留被清掉。
export const OBSOLETE_SEED_IDS = new Set(['todo_seed_1', 'todo_seed_2', 'todo_seed_3', 'todo_seed_4', 'todo_seed_5', 'todo_seed_7']);

/**
 * 一次性迁移（Task 2.3 · 2026-10-25）：旧口径在「归档完成后」新建的「归档材料」待办，
 * 其活动已归档、早已离开待归档面，永远无法再被销项 ⇒ 统一作废（留痕，不硬删）。
 * 幂等：已 `voided` 的行跳过；活动仍在待归档（未归档）的行保留。
 * API 形态只处理本人角色的行（B-499-3：客户端不得替他人作废）。
 * @returns {number} 本次作废条数
 */
export function migrateStaleArchiveTodos() {
  const me = AuthStore.getCurrentUser();
  if (getDataSource() === 'api' && !me) return 0;
  const activities = Array.isArray(mockDB.activities) ? mockDB.activities : [];
  const archivedIds = new Set(activities
    .filter((a) => a && a.archived === true)
    .map((a) => String(a.id)));
  const todos = _loadTodos();
  let count = 0;
  const at = new Date().toISOString();
  const updated = todos.map((t) => {
    if (!t || t.voided || t.status === TodoStatus.COMPLETED) return t;
    if (t.sourceType !== TodoSourceType.ACTIVITY) return t;
    if ((t.actionKey || t.actionType) !== 'activity-archive') return t;
    if (!archivedIds.has(String(t.sourceId))) return t;
    if (getDataSource() === 'api' && t.role && t.role !== me.role) return t;
    count += 1;
    return {
      ...t,
      voided: {
        reason: '迁移：活动已归档，归档待办改由「活动结束 → 待归档」生成（Task 2.3）',
        byPersonId: '',
        at,
        confirmedBy: '',
        confirmedAt: at,
      },
    };
  });
  if (count > 0) _saveTodos(updated);
  return count;
}

/**
 * 初始化种子数据（幂等：按 id 补齐缺失种子；同时清理已废弃种子，避免残留叠加）
 * 批次 500（B-499-3）：~~API 形态只补「当前登录角色匹配」的种子~~
 * Task 3（2026-10-26，spec「api 形态禁止 mock 回退」）改准：
 *  · **mock / 显式演示形态**保留演示能力——补齐全部种子；
 *  · **API 形态一律不补种子、不落库**（空库由页面显示空态）；只保留对真实业务的派生
 *    （`LifecycleTodoDeriver` 按活动结束派生待归档待办），不写任何 `todo_seed_*` 行。
 * Task 2.3（2026-10-25）：先作废「活动已归档」的历史归档待办（一次性迁移），
 *   再按「活动结束 → 待归档」派生当前应存在的归档待办（Task 2.4 幂等键保证不叠加）。
 */
export function seedTodos() {
  if (getDataSource() === 'api') {
    // API 形态：禁止空表回退演示种子；也不 persist() 任何种子行。
    // 仅派生「真实业务应存在」的归档待办（其写口走快照，属正常业务写）。
    LifecycleTodoDeriver.derivePendingArchiveTodos();
    return;
  }
  let existing = _loadTodos();
  // 清理已废弃种子（用户 localStorage 可能残留旧版本种子）
  const purged = existing.filter(t => !OBSOLETE_SEED_IDS.has(t.id));
  if (purged.length !== existing.length) {
    _saveTodos(purged);
    existing = purged;
  }
  migrateStaleArchiveTodos();
  const seeds = SEED_TODOS;
  const existingIds = new Set(_loadTodos().map(t => t.id));
  const missing = seeds.filter(t => !existingIds.has(t.id));
  if (missing.length > 0) _saveTodos([..._loadTodos(), ...missing]);
  LifecycleTodoDeriver.derivePendingArchiveTodos();
}
