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

import { DOMAIN_ORDER, _effDomain, WORK_DOMAIN, _aggregateByAction, _compareDomainGroups, WORK_DOMAIN_LABELS, isTodoExpired, realtimeGroupDomainOf, _groupExpiredCount, _aggCacheStats, _loadTodos, TodoStatus, TodoCategory, _findDuplicate, _buildTodo, _saveTodos, _withAggCache, _todayStr, _mergeFp } from './todo-core.js?v=20261120a';

export function _aggregateByRole(role, today, personId) {
  const todos = TodoStore.getByRole(role, { personId });
  const buckets = new Map();
  for (const d of DOMAIN_ORDER) buckets.set(d, []);
  for (const t of todos) {
    const d = _effDomain(t);
    if (d === WORK_DOMAIN.NONE || !buckets.has(d)) continue; // NONE 走未读轻量区；未知域值忽略
    buckets.get(d).push(t);
  }
  const view = [];
  for (const d of DOMAIN_ORDER) {
    const bucket = buckets.get(d);
    if (bucket.length === 0) continue; // 无活域不出
    const groups = _aggregateByAction(role, bucket, today);
    groups.sort((a, b) => _compareDomainGroups(a, b, today));
    view.push({
      domain: d,
      label: WORK_DOMAIN_LABELS[d],
      count: bucket.length,
      expiredCount: bucket.filter(t => isTodoExpired(t, today)).length,
      groups,
    });
  }
  return view;
}

/** 实时组并入基准域视图的实现（P0：基准为共享缓存引用 → 本方法只浅克隆自身要改写的层，不污染缓存） */
export function _mergeRealtimeDomains(role, realtimeGroups, today, personId) {
  // 基准域视图为 TodoStore 聚合缓存共享引用 → 先浅克隆「域记录 + groups 数组」两层（只读契约）
  const view = TodoStore.getDomainsWithGroups(role, { personId }).map(d => ({ ...d, groups: [...(d.groups || [])] }));
  const recByDomain = new Map(view.map(d => [d.domain, d]));
  for (const g of realtimeGroups || []) {
    if (!g || typeof g !== 'object') continue;
    const domain = realtimeGroupDomainOf(g);
    if (domain === WORK_DOMAIN.NONE || !DOMAIN_ORDER.includes(domain)) continue;
    let rec = recByDomain.get(domain);
    if (!rec) {
      rec = { domain, label: WORK_DOMAIN_LABELS[domain], count: 0, expiredCount: 0, groups: [] };
      recByDomain.set(domain, rec);
      view.push(rec); // 追加后再按 DOMAIN_ORDER 统一归位
    }
    // 同 groupKey 已存在（持久化组或前序实时组）→ 去重，避免同组双卡
    if (g.groupKey && rec.groups.some(x => x.groupKey === g.groupKey)) continue;
    // 实时组可能只带条目 deadline（如 _mcConfirmAgg 无组级 deadline）：归一并入副本（不改写入参），
    // 使域内组排序「按 deadline」与持久化组口径一致（组 deadline=组内最早截止）
    const grp = { ...g };
    if (!grp.deadline && Array.isArray(grp.items)) {
      for (const it of grp.items) {
        if (it && it.deadline && (!grp.deadline || it.deadline < grp.deadline)) grp.deadline = it.deadline;
      }
    }
    rec.groups.push(grp);
    const itemLen = Array.isArray(g.items) ? g.items.length : 0;
    rec.count += typeof g.count === 'number' ? g.count : itemLen;
    rec.expiredCount += _groupExpiredCount(g, today);
  }
  // 域序固定（含新增域）+ 域内组按同一排序规则归位
  view.sort((a, b) => DOMAIN_ORDER.indexOf(a.domain) - DOMAIN_ORDER.indexOf(b.domain));
  for (const rec of view) {
    rec.groups.sort((a, b) => _compareDomainGroups(a, b, today));
  }
  return view;
}

export const TodoStore = {
  // ── P0 自检只读暴露（护栏测试 perf-todo-agg-cache 读数：实际聚合执行/缓存命中次数）──
  // S4 批次 668：拆件后 core 与本件存在「活动服务 ↔ todo 桶」的既有循环依赖，
  //   模块初始化期读 core 的 const 会踩 TDZ ⇒ 改为取值器，访问时才读（读数语义不变）。
  get _aggCacheStats() { return _aggCacheStats; },

  // ── 查询 ──────────────────────────────────────────────────

  /** 获取全部待办 */
  getAll() {
    return _loadTodos();
  },

  /** 按 ID 获取待办 */
  getById(id) {
    return _loadTodos().find(t => t.id === id) || null;
  },

  /** 按角色查询待办（可选状态过滤）
   *  `includeVoided`（缺省 false）：**已作废（`voided`）一律不出列**——作废＝不办了、从待办面消失；
   *  回看入口支书 2026-10-02 裁「暂不做」（`D-743`），故各处读默认即过滤（`#1`/`D-742`）。 */
  getByRole(role, options = {}) {
    const { status, includeCompleted = false, includeVoided = false, personId } = options;
    let todos = _loadTodos().filter(t => t.role === role);

    if (!includeVoided) {
      todos = todos.filter(t => !t.voided);
    }

    // 「到人」定向过滤（2026-10-06 批次 428 · `R-29⑤` 余项收口）：
    //   `personId` **非空**的待办（到人主责：`LifecycleTodoDeriver` 到人档 / 决议跟进到人责任人）
    //   **只给本人看**。**仅在调用方给出「本人 personId」时生效**——未给 ⇒ 完全不过滤，
    //   既有调用方（含 node 单测）行为一字不变。
    if (personId) {
      todos = todos.filter(t => !t.personId || t.personId === personId);
    }

    if (!includeCompleted) {
      todos = todos.filter(t => t.status !== TodoStatus.COMPLETED);
    }

    if (status) {
      todos = todos.filter(t => t.status === status);
    }

    return todos;
  },

  /** 按角色+分类查询待办 */
  getByRoleAndCategory(role, category) {
    return _loadTodos().filter(t => t.role === role && t.category === category);
  },

  /** 按来源查询待办（用于来源删除时联动） */
  getBySource(sourceType, sourceId) {
    return _loadTodos().filter(t => t.sourceType === sourceType && t.sourceId === sourceId);
  },

  /** 待支委会确认的作废申请（支书台实时组数据源；`#1`/`D-742`）
   *  口径：已 `requestVoid`（有 `voidPending`）**且**尚未 `voided`；支委确认/驳回后该条即出列。 */
  getVoidPending() {
    return _loadTodos().filter(t => t.voidPending && !t.voided);
  },

  /** 按角色查询待办并按分类分组 */
  getGroupedByCategory(role, options = {}) {
    const todos = this.getByRole(role, options);
    const grouped = {};
    for (const cat of Object.values(TodoCategory)) {
      grouped[cat] = [];
    }
    for (const todo of todos) {
      if (!grouped[todo.category]) grouped[todo.category] = [];
      grouped[todo.category].push(todo);
    }
    // 每类内部排序：过期优先，然后按截止时间升序
    for (const cat of Object.keys(grouped)) {
      grouped[cat].sort((a, b) => {
        const aExpired = this._isExpired(a);
        const bExpired = this._isExpired(b);
        if (aExpired && !bExpired) return -1;
        if (!aExpired && bExpired) return 1;
        const aDeadline = a.deadline || '9999';
        const bDeadline = b.deadline || '9999';
        return aDeadline.localeCompare(bDeadline);
      });
    }
    return grouped;
  },

  // ── 创建 ──────────────────────────────────────────────────

  /** 创建单条待办（幂等：同 `sourceType+sourceId+action+收件人` 已有在办待办时返回原行） */
  create(data) {
    const todos = _loadTodos();
    const dup = _findDuplicate(todos, data);
    if (dup) return dup;
    const todo = _buildTodo(data);

    todos.push(todo);
    _saveTodos(todos);
    return todo;
  },

  /** 批量创建待办（用于通知派生；同键在办待办跳过，重复派生不产生第二条） */
  createBatch(items) {
    const todos = _loadTodos();
    const created = [];
    for (const data of items) {
      if (_findDuplicate(todos, data)) continue;
      const todo = _buildTodo(data);
      todos.push(todo);
      created.push(todo);
    }
    if (created.length > 0) _saveTodos(todos);
    return created;
  },

  // ── 更新 ──────────────────────────────────────────────────

  /** 更新待办状态 */
  updateStatus(id, status) {
    const todos = _loadTodos();
    const idx = todos.findIndex(t => t.id === id);
    if (idx < 0) return null;

    todos[idx] = {
      ...todos[idx],
      status,
      completedAt: status === TodoStatus.COMPLETED ? new Date().toISOString() : todos[idx].completedAt,
    };
    _saveTodos(todos);
    return todos[idx];
  },

  /** 标记为已完成 */
  complete(id) {
    return this.updateStatus(id, TodoStatus.COMPLETED);
  },

  /** 标记为进行中 */
  start(id) {
    return this.updateStatus(id, TodoStatus.IN_PROGRESS);
  },

  /** 重新激活过期待办 */
  reactivate(id) {
    return this.updateStatus(id, TodoStatus.PENDING);
  },

  /** 通用更新 */
  update(id, patch) {
    const todos = _loadTodos();
    const idx = todos.findIndex(t => t.id === id);
    if (idx < 0) return null;
    todos[idx] = { ...todos[idx], ...patch };
    _saveTodos(todos);
    return todos[idx];
  },

  // ── 删除 ──────────────────────────────────────────────────

  /** 删除单条待办 */
  delete(id) {
    const todos = _loadTodos().filter(t => t.id !== id);
    _saveTodos(todos);
  },

  /** 按来源删除待办（来源删除时联动） */
  deleteBySource(sourceType, sourceId) {
    const todos = _loadTodos().filter(
      t => !(t.sourceType === sourceType && t.sourceId === sourceId)
    );
    _saveTodos(todos);
  },

  // ── 作废（`#1` 支书 2026-10-02 三条答复 · `D-742`）──────────────
  // 手续：**作废为主 · 硬删只留支委**；**责任人可作废但需报支委会** ⇒ 取**审批门**：
  //   责任人 `requestVoid` → 该待办**先不消失**、标 `voidPending`（列表照常显示、带「待支委会确认」），
  //   支委层在自己的待办面确认（`confirmVoid` → 落 `voided`）或驳回（`rejectVoid`）；
  //   **支委层**可直接 `confirmVoid`（＝直接作废，跳过申请）。**全程不硬删**、各档皆留痕。

  /** 责任人发起作废申请（审批门第一段；`reason` 必填） */
  requestVoid(id, { reason, byPersonId } = {}) {
    const why = String(reason || '').trim();
    if (!why) return null; // 原因必填——无原因不得作废（与「完成」的分野）
    return this.update(id, {
      voidPending: { reason: why, byPersonId: byPersonId || '', at: new Date().toISOString() },
    });
  },

  /** 确认作废（支委层；可直接对未申请的待办调用＝直接作废） */
  confirmVoid(id, { byPersonId, note } = {}) {
    const todos = _loadTodos();
    const idx = todos.findIndex(t => t.id === id);
    if (idx < 0) return null;
    const pend = todos[idx].voidPending || null;
    const reason = String((pend && pend.reason) || note || '').trim();
    if (!reason) return null; // 同理：无原因不作废
    const row = {
      ...todos[idx],
      voided: {
        reason,
        byPersonId: (pend && pend.byPersonId) || '',
        at: (pend && pend.at) || new Date().toISOString(),
        confirmedBy: byPersonId || '',
        confirmedAt: new Date().toISOString(),
      },
    };
    delete row.voidPending;
    todos[idx] = row;
    _saveTodos(todos);
    return row;
  },

  /** 驳回作废申请（支委层）：撤销 `voidPending`，待办回到原状并留一行驳回记录 */
  rejectVoid(id, { byPersonId, note } = {}) {
    const todos = _loadTodos();
    const idx = todos.findIndex(t => t.id === id);
    if (idx < 0) return null;
    const pend = todos[idx].voidPending || null;
    const row = { ...todos[idx] };
    delete row.voidPending;
    if (pend) {
      row.voidRejected = {
        reason: pend.reason,
        byPersonId: pend.byPersonId,
        at: pend.at,
        rejectedBy: byPersonId || '',
        rejectedAt: new Date().toISOString(),
        note: String(note || ''),
      };
    }
    todos[idx] = row;
    _saveTodos(todos);
    return row;
  },

  // ── 聚合查询与批量销项（2026-08-07 待办闭环化） ─────────────

  /**
   * 按「角色+业务动作」聚合（展示层聚合，同跳转目标合并为一条聚合卡）
   * P0：以 (role, _todoVersion, 日期) 复合键模块级缓存——命中返回缓存引用（只读契约：
   * 返回值仅供只读渲染，禁止调用方修改；需改者先浅拷贝）。
   * @param {string} role
   * @returns {Array<{groupKey, actionKey, title, category, actionType, actionData, deadline, flow, count, items}>}
   */
  getGroupedByAction(role) {
    return _withAggCache(`byAction:${role}:${_todayStr()}`, () =>
      _aggregateByAction(role, this.getByRole(role), _todayStr())
    );
  },

  /**
   * 按业务域聚合视图（IA 收敛 C1 Task3，供 **6 类**域折组）：域序=DOMAIN_ORDER（无活域不出、
   * NONE 通知不入普通域列表）；域内 groups=复用 actionKey 组聚合（含标题/deadline/items），
   * 组排序=先逾期 → deadline → actionKey 稳定。域级 count=该域未完成条数；
   * expiredCount=该域逾期条数。
   * P0：以 (role, _todoVersion, 日期) 复合键模块级缓存——命中返回缓存引用
   * （⚠️ 只读契约：返回值仅供只读渲染，禁止调用方修改；mergeRealtimeDomains 内部已克隆）。
   * @param {string} role
   * @returns {Array<{domain, label, count, expiredCount, groups: Array}>}
   */
  getDomainsWithGroups(role, opts = {}) {
    // 「到人」定向（批次 428）：`opts.personId` 入缓存键 ⇒ 同一角色的不同本人各自成键（不串台）
    return _withAggCache(`domains:${role}:${_todayStr()}:p=${opts.personId || ''}`,
      () => _aggregateByRole(role, _todayStr(), opts.personId));
  },

  /**
   * 未读通知（页顶「未读 N 条」轻量区数据源，C1 Task3/Task4）：domain=NONE 的「通知阅读」
   * 类未完成待办（category=notice），按 deadline（无则 createdAt）倒序——支书规则：带时间字段
   * 列示一律时间倒序（最新在前）；同位次 createdAt 倒序保稳定。
   * P0：同 getDomainsWithGroups 复合键缓存（⚠️ 返回值只读引用契约，禁止调用方修改）。
   * @param {string} role
   * @returns {Array} 未读通知待办（未完成）
   */
  getUnreadNotices(role, opts = {}) {
    return _withAggCache(`unread:${role}:${_todayStr()}:p=${opts.personId || ''}`, () => {
      const notices = this.getByRole(role, { personId: opts.personId }).filter(t =>
        _effDomain(t) === WORK_DOMAIN.NONE && t.category === TodoCategory.NOTICE
      );
      notices.sort((a, b) => {
        const ka = a.deadline || a.createdAt || '';
        const kb = b.deadline || b.createdAt || '';
        const c = kb.localeCompare(ka);
        if (c !== 0) return c;
        const ca = a.createdAt || '';
        const cb = b.createdAt || '';
        if (ca !== cb) return cb.localeCompare(ca);
        return 0;
      });
      return notices;
    });
  },

  /**
   * 实时组并入域视图（C1 Task4 融合点，最小实现）：支书/纪检等不落库的实时聚合组
   * （组对象带 domain 标注，缺省按 realtimeGroupDomainOf 推断）并入 getDomainsWithGroups 输出——
   * 纯实时域按 DOMAIN_ORDER 新增、域内组按同一排序规则归位、同 groupKey 去重、domain=NONE 不入。
   * P0：基准 getDomainsWithGroups 走同轮缓存（不再内部重复全扫）；并入在克隆后的基准上进行
   * （不污染共享缓存）；整体以 (role, 实时组指纹, _todoVersion, 日期) 复合键缓存——命中返回
   * 缓存引用（⚠️ 只读契约：返回值仅供只读渲染，禁止调用方修改）。不改写入参。
   * @param {string} role
   * @param {Array} [realtimeGroups]
   * @returns {Array} 合并后的域视图（结构同 getDomainsWithGroups）
   */
  mergeRealtimeDomains(role, realtimeGroups = [], opts = {}) {
    const today = _todayStr();
    // 实时组指纹（groupKey+计数+截止）+ 来源域指纹（域 token + 源长度）——
    // 写口 bump / 源长度变化均使合并缓存键变化（防止 groupKey/count 不变时内容已变的陈旧命中）
    const rtSig = (realtimeGroups || []).map(g =>
      `${(g && g.groupKey) || ''}:${typeof g === 'object' && typeof g.count === 'number' ? g.count : (g && Array.isArray(g.items) ? g.items.length : 0)}:${(g && g.deadline) || ''}`
    ).join('|');
    return _withAggCache(`merge:${role}:${today}:${_mergeFp()}:${rtSig}:p=${opts.personId || ''}`, () =>
      _mergeRealtimeDomains(role, realtimeGroups || [], today, opts.personId)
    );
  },

  /**
   * 按来源批量标记完成（业务操作联动：纪检确认考勤→销对应待办等）
   * `scope`（可选 `{ personId, role }`）：**只销本人 / 本角色行**（批次 500 · B-499-3）。
   * · 传 `personId` ⇒ 只销 `personId` 相同的行（他人定向行一律不动）；
   * · 只传 `role` ⇒ 只销无 `personId` 的角色行；
   * · 未传 scope ⇒ 取当前登录会话（同一判据）；**无会话时保持既有调用兼容**（node 纯函数 / 历史调用）。
   * 注：不传 scope 也不再「无条件跨角色」——有会话即按会话收窄，避免通知已读等动作销掉他人待办。
   */
  completeBySource(sourceType, sourceId, scope = {}) {
    const me = AuthStore.getCurrentUser();
    const personId = scope && scope.personId !== undefined ? scope.personId : (me ? me.personId : undefined);
    const role = scope && scope.role !== undefined ? scope.role : (me ? me.role : undefined);
    const scoped = personId !== undefined || role !== undefined;
    const isMine = (t) => {
      if (!scoped) return true; // 无会话 / 历史调用：保持既有行为
      if (personId && t.personId) return String(t.personId) === String(personId);
      if (role && !t.personId) return t.role === role;
      return false;
    };
    const todos = _loadTodos();
    let changed = false;
    const updated = todos.map(t => {
      if (t.sourceType === sourceType && t.sourceId === sourceId && t.status !== TodoStatus.COMPLETED && isMine(t)) {
        changed = true;
        return { ...t, status: TodoStatus.COMPLETED, completedAt: new Date().toISOString() };
      }
      return t;
    });
    if (changed) _saveTodos(updated);
    return updated;
  },

  /** 按来源＋业务动作销项（归档等单点动作只销本动作，不误伤同活动的其他待办） */
  completeByAction(sourceType, sourceId, action, scope = {}) {
    const key = String(action || '');
    if (!sourceType || !sourceId || !key) return _loadTodos();
    const me = AuthStore.getCurrentUser();
    const scopedPerson = scope && scope.personId !== undefined ? scope.personId : (me ? me.personId : undefined);
    const todos = _loadTodos();
    let changed = false;
    const updated = todos.map((t) => {
      if (t.sourceType !== sourceType || String(t.sourceId) !== String(sourceId)) return t;
      if (!((t.actionKey || t.actionType) === key)) return t;
      if (t.status === TodoStatus.COMPLETED || t.voided) return t;
      if (scopedPerson && t.personId && String(t.personId) !== String(scopedPerson)) return t;
      changed = true;
      return { ...t, status: TodoStatus.COMPLETED, completedAt: new Date().toISOString() };
    });
    if (changed) _saveTodos(updated);
    return updated;
  },

  /** 按聚合键批量标记完成（completeBySource 的补充：同 role+actionKey 全部销项） */
  completeByGroup(groupKey) {
    const todos = _loadTodos();
    let changed = false;
    const [role, ...rest] = String(groupKey).split(':');
    const actionKey = rest.join(':');
    const updated = todos.map(t => {
      const match = t.role === role && (t.actionKey || t.actionType || t.category || 'other') === actionKey;
      if (match && t.status !== TodoStatus.COMPLETED) {
        changed = true;
        return { ...t, status: TodoStatus.COMPLETED, completedAt: new Date().toISOString() };
      }
      return t;
    });
    if (changed) _saveTodos(updated);
    return updated;
  },

  // ── 过期检查 ──────────────────────────────────────────────

  /** 检查待办是否过期（历史兼容 API：仅 pending 逾期计过期；expired 态由调用方显式 || TodoStatus.EXPIRED 兜底）。
   *  P1：deadline 判定收敛于 isTodoExpired（单一实现），本方法保留 pending 门禁防止语义未同步的情况 */
  _isExpired(todo) {
    if (!todo || todo.status !== TodoStatus.PENDING) return false;
    return isTodoExpired(todo);
  },

  /** 扫描所有待办，将过期未处理标记为 expired（判定收敛 isTodoExpired；仅 pending 可被翻转为 expired） */
  refreshExpiredStatus() {
    const todos = _loadTodos();
    let changed = false;
    const today = todayLocal();
    // 2026-10-21 批次 498：只把**本人待办**（到人 / 本角色）落库为 expired。
    // 原实现替全支部所有角色待办写真——普通成员打开页面即触发他人行的 PATCH，被行级写门 403，
    // 连带同一次 flush 里的成功提示变成「未保存成功」。他人待办的过期态由读侧 isTodoExpired 派生。
    const me = AuthStore.getCurrentUser();
    // 2026-10-21 批次 500（B-499-3）：**无会话不写任何行**——没有「本人」就无从判定归属，
    // 原「isMine=()=>true」会把他人角色待办一并落库（跨角色写）。逾期态仍由读侧 isTodoExpired 派生。
    if (!me) return todos;
    const isMine = (t) => (t.personId
      ? String(t.personId) === String(me.personId || '')
      : (!!t.role && t.role === me.role));
    const updated = todos.map(t => {
      if (isMine(t) && t.status === TodoStatus.PENDING && isTodoExpired(t, today)) {
        changed = true;
        return { ...t, status: TodoStatus.EXPIRED };
      }
      return t;
    });
    if (changed) _saveTodos(updated);
    return updated;
  },

  // ── 统计 ──────────────────────────────────────────────────

  /** 按角色统计待办数量（按分类） */
  getStatsByRole(role) {
    const todos = this.getByRole(role);
    const stats = {};
    for (const cat of Object.values(TodoCategory)) {
      stats[cat] = 0;
    }
    for (const t of todos) {
      if (!stats[t.category]) stats[t.category] = 0;
      stats[t.category]++;
    }
    stats._total = todos.length;
    stats._expired = todos.filter(t => isTodoExpired(t)).length;
    return stats;
  },
};
