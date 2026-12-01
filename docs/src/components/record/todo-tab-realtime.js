// role: [工程师]+[AI]
// components/record/todo-tab-realtime.js — 待办实时组组合键 / 反馈区 / 催办控制器
// S4 批次 681 自 todo-tab-shell.js 切出：本文件只做组合数据与附属面板，createTodoTab 主壳留在 shell。

import { TodoStore, urgeRolesOf, WORK_DOMAIN, WORK_DOMAIN_LABELS, realtimeGroupDomainOf, buildModuleCycleRemindGroup } from '../../services/governance/todo.js?v=20261120a';
// S3②（2026-09-12）：未读通知计数单一来源——与顶栏角标/首页同源（NoticeStore activeOnly+read 过滤），
// 不再用「通知类待办」现算（口径不同致三处不一致）。
import { NoticeStore, NOTICE_MODULE_ROLE_PAGES } from '../../services/governance/notice.js?v=20261120a';
import { buildUrgencySections, renderUrgencyTodoList } from './todo-list.js?v=20261120a';
import { badgeHtml } from '../ui/badges.js?v=20261120a';
import { icon } from '../../core/base/icons.js?v=20261120a';
import { showToast, escHtml, todayLocal, flashHighlight, getBasePath, smoothScroll } from '../../core/base/utils.js?v=20261120a';
import { ROLE_LABELS, BRANCH_COMMISSION_ROLES } from '../../core/domain/constants.js?v=20261120a';
import { openModal, closeModal, confirmDanger } from '../ui/modal.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { tokenOf } from '../../core/base/version-token.js?v=20261120a'; // P0 域写版本戳（spec §二.4）
import { resolveDocumentUrl } from '../../core/base/page-url.js?v=20261120a';
import { memoizeRender } from '../ui/memoize-render.js?v=20261120a'; // P2 渲染守卫（spec §四.1）
import { renderTabHeader } from '../shell/page-frame.js?v=20261120a'; // 页题单一源（H2）
// 批次 540 波次 1：PendingTarget 消费下沉到本壳（report / member / group / inspection / attendance 统一），
//   清理时机与「?highlight=」深链一致——渲染完成即一次性消费，重渲染不再残留。
import { PendingTarget } from '../../core/session/pending-target.js?v=20261120a';
// 模块周期提醒（`R-29⑤` · `D-804`）：分工快照取法与 `components/governance/panels/workforce-duty-card.js` 同口径
import { getBranchIdOfPerson, getBranchWorkforce } from '../../services/branch/branch.js?v=20261120a';
// 待办「实时派生组」服务端只读端点（批次 532 · B-500-7 最小 Plan B）：
//   批次 534（B-500-7b-1 Task 9）起**服务端为默认来源**——api 形态取服务端派生组，客户端只做展示派生
//   （分档 / 排序 / 格式化 / 筛选 / 折叠）；mock 形态 / 服务端读取失败才回落客户端派生（兜底）。
import { getAdapter, getDataSource } from '../../data/data-adapter.js?v=20261120a';
// 7 键实时组映射（服务端 Task 8 同源消费）：用于声明「服务端已接管」的动作键集合
import { DERIVE_GROUP_DOMAIN } from '../../core/domain/todo-derive.js?v=20261120a';

// ── 「我经办的反馈」区（2026-10-25 IA 62→45 · spec Task 5）──────────────
// 五台原「我的处置」页签已删（与待办同属「我的待处理」，只是对象为反馈）⇒ 并入本页成一段。
// 实现单一源＝`components/feedback/issue-dispatch-view.js`（embedded 形态：不渲染第二张页头 H2，
// 列表 / 详情 / 评论 / 提交处置结果一字未改，不复制第二套）。
// 旧深链 `?tab=my-dispatch` 由工作台壳落 `todo&filter=dispatch`（本区据此滚到视野）。
import { emptyStateHtml } from '../ui/empty-state.js?v=20261120a';
import { renderCardHeader } from '../shell/page-frame.js?v=20261120a';

const DISPATCH_SECTION_BY_ROLE = {
  'org-commissioner': { roleKey: 'org-commissioner', opts: {} },
  'prop-commissioner': { roleKey: 'prop-commissioner', opts: {} },
  'disc-commissioner': { roleKey: 'disc-commissioner', opts: {} },
  leader: { roleKey: 'leader', opts: { myIssuesFirst: true } },
  visitor: { roleKey: 'participant', opts: { myIssuesFirst: true } },
};

// ── P0 组合数据复合键（2026-09-07 · spec §二.4）──────────────────
// 组合点（buildRealtimeGroups + mergeRealtimeDomains + getUnreadNotices）以
// 「各域写版本戳 tokenOf + 各源数组 length + todo 写版本 + 日期」为键记忆化：
// 未写 → 直接复用上次组合结果（⚠️ 返回对象只读契约——调用方仅读渲染）；
// 数据变化经写口 bump / 源数组长度指纹触发键变重算（含禁改 adapter 直写路径的 length 兜底）。
// role 每壳固定（createTodoTab 单角色实例）仍纳入键，防未来同壳复用。
const _COMBO_LEN_KEYS = [
  ['attendance', 'attendances'],
  ['activity', 'activities'],
  ['inspection', 'inspections'],
  ['activityReview', 'activityReviews'],
  ['archiveRecord', 'archiveRecords'],
  ['taskforce', 'taskforces'],
  ['resolution', null], // 决议 = 活动 agenda 内嵌：activities 长度 + activity/resolution 令牌已覆盖
  ['signup', 'signups'],
  ['handoff', 'handoffs'],
  ['memberConfirmation', 'pendingMemberConfirmations'],
  // 2026-09-08 顶卡同步化：成员变更申请（member-change-panel 产物内容源）并入守卫键。
  //   · 长度指纹覆盖 议程记录通过/组织委员建档 等直写新建（adapter.create，mock-adapter 禁改无 bump）；
  //   · approve/confirm 仅改 status、长度不变 → 由 member-change-panel 写口成功后显式
  //     bumpToken('memberChangeRequests') 兜底（见该组件头注）→ 支书确认/组织审批后重建而非命中跳过。
  ['memberChangeRequests', 'memberChangeRequests'],
  ['notice', 'notices'],
];

export function _comboKeyOf(role, retrySeq = 0) {
  const parts = _COMBO_LEN_KEYS.map(([tok, arr]) => {
    const len = arr ? (Array.isArray(mockDB[arr]) ? mockDB[arr].length : '') : '';
    return len === '' ? `${tok}=${tokenOf(tok)}` : `${tok}=${tokenOf(tok)}+${len}`;
  });
  parts.push(`todo=${tokenOf('todo')}`);
  parts.push(`member=${tokenOf('member')}`);
  parts.push(`day=${todayLocal()}`);
  parts.push(`role=${role}`);
  // 失败兜底后的「重试」（Task 9）：键内加序号 ⇒ 绕过组合缓存与渲染守卫，重新取服务端派生组
  parts.push(`retry=${retrySeq}`);
  // 「到人」定向（批次 428）：本人身份入复合键 —— 同一 tab 内换登录身份（开发身份卡）不得命中上一位的组合缓存
  const _me = AuthStore.getCurrentUser && AuthStore.getCurrentUser();
  parts.push(`p=${(_me && (_me.personId || _me.id)) || ''}`);
  return parts.join(',');
}

/**
 * 模块周期提醒组（2026-10-06 批次 423 · `R-29⑤` · `D-804`）——**各台通用、不逐台接线**。
 * 口径：本台主体（登录角色键 ＋ 本人 personId）名下、**有制度固定周期**的支部分工模块
 *   （`core/domain/work-map.js::WORK_MAP_MODULES[].cycle`），**本期未见对应活动** ⇒ 出一张组卡。
 * **纯读**：不落库、不改数据、不派任务（体例同组织台「半年考察提醒」）。
 * 分工快照取法照 `components/governance/panels/workforce-duty-card.js`（同一口径，勿另写）；
 * 无登录人 / 无相关模块 ⇒ 空数组（**不产生空组卡**）。
 * @param {string} role 本壳角色键（`createTodoTab` 的 `role`）
 * @returns {Array<Object>} 实时组数组（0 或 1 个）
 */
export function _moduleCycleGroupsFor(role) {
  const me = AuthStore.getCurrentUser && AuthStore.getCurrentUser();
  const personId = me && (me.personId || me.id);
  const branchId = personId ? getBranchIdOfPerson(personId) : null;
  const snapshot = branchId ? getBranchWorkforce(branchId) : null;
  const group = buildModuleCycleRemindGroup({
    activities: [...(mockDB.activities || [])],
    subjectIds: [(me && me.role) || role, personId].filter(Boolean),
    snapshot,
  });
  return group ? [group] : [];
}

// ── 窄屏布局判据（spec 阶段一 Task 1：390 待办列表优先）──────────────
// 与 Tailwind `lg` 断点同值（1024px）：<lg = 单列「列表在前、详情在后」；
// ≥lg = 现有双栏（列表 2/3 + 详情 1/3）。只用于「是否自动选中 / 是否渲染详情列」，
// 不改数据与查询链。
const TODO_DESKTOP_QUERY = '(min-width: 1024px)';
/** 服务端实时组取用告警（每页只 warn 一次；失败后回落客户端派生，不把页面打空） */
let _serverRealtimeGroupsWarned = false;

/**
 * 服务端已接管的实时组动作键（批次 534 · B-500-7b-1 Task 9；批次 539 增纪检确认队列）。
 * 单一源：7 类＝`core/domain/todo-derive.js::DERIVE_GROUP_DOMAIN`（服务端 Task 8 同源消费）；
 *   另 3 类（发展节点 / 半年考察 / 模块周期）＝批次 532 起服务端已算，键名见 `server/routes/todo-groups.js`；
 *   纪检「考勤 / 考察待确认」＝批次 539 起服务端派生（`deriveAttendanceConfirmGroup` / `deriveInspectionConfirmGroup`）。
 * 服务端成功时这些键**只以服务端结果为准**：客户端不再派生、也不并入同键组（防同组双卡 / 计数失真）。
 */
export const SERVER_OWNED_ACTION_KEYS = new Set([
  ...Object.keys(DERIVE_GROUP_DOMAIN),
  'develop-node-remind',
  'half-year-inspection-remind',
  'module-cycle-remind',
  'attendance-confirm',
  'inspection-confirm',
]);

/**
 * 服务端实时派生组读取（批次 532 · B-500-7；Task 9 起为**默认来源**）。
 * 三种状态：`ok`（拿到响应，含空数组）/ `unavailable`（mock 数据源 / 无登录人 / 适配器无该方法，
 *   属正常形态，不算失败）/ `failed`（api 形态请求抛错 ⇒ 回落客户端兜底 + 可见失败提示）。
 * 失败只 `console.warn` 一次（每页），不抛错、不把页面打空。
 * @param {string} role 本壳角色键
 * @returns {Promise<{status:'ok'|'unavailable'|'failed', groups:Array<Object>}>}
 */
async function _fetchServerRealtimeGroups(role) {
  if (getDataSource() !== 'api') return { status: 'unavailable', groups: [] };
  const me = AuthStore.getCurrentUser && AuthStore.getCurrentUser();
  const personId = me && (me.personId || me.id);
  if (!personId) return { status: 'unavailable', groups: [] };
  let adapter = null;
  try { adapter = getAdapter(); } catch (_) { return { status: 'unavailable', groups: [] }; }
  const api = adapter && adapter.todoGroups;
  if (!api || typeof api.get !== 'function') return { status: 'unavailable', groups: [] };
  try {
    const payload = await api.get({ role, personId });
    const groups = payload && Array.isArray(payload.groups) ? payload.groups : [];
    return { status: 'ok', groups: groups.filter((g) => g && g.groupKey) };
  } catch (e) {
    if (!_serverRealtimeGroupsWarned) {
      _serverRealtimeGroupsWarned = true;
      console.warn('[todo-tab] 服务端实时组读取失败，已回落客户端派生：', (e && e.message) || e);
    }
    return { status: 'failed', groups: [] };
  }
}

/**
 * 服务端组的**展示派生**：7 类实时组在客户端原本 `hideActionBtn`（无行尾直接动作，
 *   动作承载于详情 / 批量块）——服务端载荷只带业务字段，这里按同口径补回。
 * 不碰 groupKey / count / items / domain（业务事实一律以服务端为准）。
 * @param {Object} group 服务端组
 * @returns {Object}
 */
export function _decorateServerGroup(group) {
  if (!group || typeof group !== 'object') return group;
  const key = group.actionKey || String(group.groupKey || '').split(':').pop();
  return DERIVE_GROUP_DOMAIN[key] ? { ...group, hideActionBtn: true } : group;
}

/** 同 groupKey 只留首条（服务端在前 ⇒ 服务端优先），防同组双卡 / 重复计数 */
export function _dedupeByGroupKey(groups) {
  const seen = new Set();
  const out = [];
  for (const g of groups || []) {
    if (!g || typeof g !== 'object') continue;
    if (g.groupKey) {
      if (seen.has(g.groupKey)) continue;
      seen.add(g.groupKey);
    }
    out.push(g);
  }
  return out;
}

// 2026-11-21 批次 589 · B-500-7b-2：客户端派生兜底计数（只读仪表）。
//   默认路径（服务端 ok）不得自增；仅 mock 数据源 / 服务端失败时自增。真机可读 `window.__TODO_DERIVE_FALLBACK__()`。
let _deriveFallbackCount = 0;
export function deriveFallbackCount() { return _deriveFallbackCount; }
try {
  if (typeof window !== 'undefined') window.__TODO_DERIVE_FALLBACK__ = deriveFallbackCount;
} catch (_) { /* 非浏览器环境忽略 */ }

/**
 * 实时组收集（Task 9：**服务端默认 + 客户端仅失败兜底**）。
 *  ① 服务端成功（含空组）：业务组只取服务端；客户端只补「服务端不产出」的展示用组
 *     （如归档缺口 / 复盘缺口 / 各台确认队列 / 作废待确认），并以 `skipActionKeys` 声明
 *     **不必再派生服务端已接管的键**（默认路径不调用 7 类业务 builder）。
 *  ② mock 数据源 / 服务端读取失败：客户端派生兜底——只用**同一份已拉取业务数据**
 *     （mockDB / 适配器缓存），不新造业务事实；失败时回 `error` 供页面显示可见提示（不得静默空页）。
 * @param {Object} opts
 * @param {string} opts.role
 * @param {Object} [opts.ctx] 渲染上下文
 * @param {(ctx:Object, opts:Object)=>Array} [opts.buildRealtimeGroups] 各台客户端派生（兜底 + 非接管组）
 * @param {(ctx:Object, groups:Array)=>Array} [opts.decorateServerGroups] 各台展示补充（bulkHtml / detailAction 等）
 * @param {(role:string)=>Promise<{status:string, groups:Array}>} [opts.fetchServerGroups] 测试注入用
 * @param {(role:string)=>Array} [opts.moduleCycleGroups] 测试注入用（缺省＝本壳模块周期提醒）
 * @returns {Promise<{groups:Array<Object>, source:'server'|'client', error:string|null}>}
 */
export async function collectRealtimeGroups({
  role,
  ctx,
  buildRealtimeGroups,
  decorateServerGroups,
  fetchServerGroups = _fetchServerRealtimeGroups,
  moduleCycleGroups = _moduleCycleGroupsFor,
} = {}) {
  const server = await fetchServerGroups(role);
  if (server.status === 'ok') {
    const decorated = (server.groups || []).map(_decorateServerGroup);
    const withDisplay = typeof decorateServerGroups === 'function'
      ? (decorateServerGroups(ctx, decorated) || decorated)
      : decorated;
    // 客户端只补服务端不产出的组（展示用）；服务端已接管的键一律不并入
    const clientGroups = buildRealtimeGroups
      ? (buildRealtimeGroups(ctx, { skipActionKeys: SERVER_OWNED_ACTION_KEYS }) || [])
      : [];
    const supplements = clientGroups.filter((g) => g && !SERVER_OWNED_ACTION_KEYS.has(g.actionKey));
    return { groups: _dedupeByGroupKey([...withDisplay, ...supplements]), source: 'server', error: null };
  }
  // 兜底：客户端派生（原路径不删；Task 10 才登记删除）
  _deriveFallbackCount += 1; // 仅此一处自增（守卫 `todo-derive-instrument-guard` 锁定）
  const clientGroups = buildRealtimeGroups ? (buildRealtimeGroups(ctx) || []) : [];
  const cycle = typeof moduleCycleGroups === 'function' ? (moduleCycleGroups(role) || []) : [];
  return {
    groups: _dedupeByGroupKey([...clientGroups, ...cycle]),
    source: 'client',
    error: server.status === 'failed' ? '待办实时信息暂时加载失败' : null,
  };
}



/**
 * 顶部摘要（逾期 / 今日 / 本周 ＋ 待处理合计）——数字组单一语法（2026-10-29 P2）：
 * 图标块在左 ＋ 数值/标签在右两行，四列栅格（≤1024 两列）。
 * 数值由 buildUrgencySections 与列表共用同一批分组数据算出，不另立口径。
 * 只读卡：不挂 role=button / tabindex / card--interactive；
 * **仅逾期件数 > 0 时**加 `stat-card__value--warning`，0 件时保持中性
 * （颜色只表状态，不得恒加警示类）。
 *
 * 2026-11-04 Task 3.6：前三格是**互斥桶**（逾期 / 今日 / 本周），第四格是**合计**——
 *   合计格不挂图标、并在标签下写明关系「＝逾期＋今日＋本周＋以后 N」，不再与三个桶同形并排。
 */
export function _urgencySummaryHtml(summary) {
  const item = (iconName, tint, label, value, tone) => `
    <div class="card rounded-xl p-4 stat-card">
      <span class="stat-icon-tint" style="--tint:${tint};" aria-hidden="true">${icon(iconName, { strokeWidth: 1.8, className: 'w-5 h-5' })}</span>
      <div class="stat-card__body">
        <p class="stat-card__value${tone ? ` stat-card__value--${tone}` : ''}">${value || 0}</p>
        <p class="stat-card__label">${label}</p>
      </div>
    </div>`;
  const overdueTone = (Number(summary.overdue) || 0) > 0 ? 'warning' : '';
  const overdue = Number(summary.overdue) || 0;
  const today = Number(summary.today) || 0;
  const week = Number(summary.week) || 0;
  const pending = Number(summary.pending) || 0;
  const later = Math.max(0, pending - overdue - today - week);
  return `
    <div class="stat-grid mb-4" role="group" aria-label="待办摘要" aria-live="polite">
      ${item('warning', 'var(--status-warning-text)', '逾期', overdue, overdueTone)}
      ${item('clock', 'var(--status-info-text)', '今日', today, '')}
      ${item('calendar', 'var(--app-accent-soft-text)', '本周', week, '')}
      <div class="card rounded-xl p-4 stat-card" title="合计＝逾期＋今日＋本周＋以后 ${later}">
        <div class="stat-card__body">
          <p class="stat-card__value">${pending}</p>
          <p class="stat-card__label">待处理</p>
        </div>
      </div>
    </div>`;
}

/**
 * 创建待办 tab 壳实例
 * @param {Object} opts
 * @param {string} opts.containerId         工作台内容容器 id（如 'org-tab-content'）
 * @param {string} opts.prefix              事件/选择器前缀（如 'org'）
 * @param {string} opts.role                待办角色键（getByRole/getUnreadNotices 用）
 * @param {(todo:Object, ctx:Object)=>void} opts.onAction  角色特有动作处理（必填）
 * @param {(ctx:Object, opts:Object)=>Array} [opts.buildRealtimeGroups] 各台自定义「不落库」实时聚合组
 *        （支书 SecretaryTodoDeriver 组/决议逾期/成员变更/纪检队列等；壳统一
 *        mergeRealtimeDomains 并入对应业务域；缺省=[] 纯持久化域视图）
 *        ——2026-09-08 裁决批一（D1/D3）：实时组可携带 bulkHtml（组行批量块，见 todo-list.js
 *        组行渲染扩展；勾选批量与详情逐项并行）与 hideActionBtn（批量组无行尾单键）；
 *        写口均须 bumpToken 对应域（memberChangeRequests/memberConfirmation 等）使
 *        _comboKeyOf 复合键变化 → 批量块内容随重建刷新。
 *        ——2026-11-04 Task 9：服务端成功时第二个入参 `{ skipActionKeys }`（服务端已接管的键集合）
 *        ⇒ 各台**不再派生这些键**，只返回服务端不产出的展示组；mock / 失败兜底时不传该参数。
 * @param {(ctx:Object, groups:Array)=>Array} [opts.decorateServerGroups] 服务端组的**展示补充**
 *        （如成员变更组的 bulkHtml、考察组的 detailAction；不得改 groupKey / count / items）
 * @param {(todo:Object, ctx:Object)=>string} [opts.renderDetail] 自定义详情渲染
 *        （支书按 kind/groupKey 分发；缺省=壳内置概要，主行动只留在行尾，详情不重复）
 * @param {async (ctx:Object)=>void} [opts.onBeforeRender] 渲染前钩子（seedTodos/异步预载；await）
 * @param {async (container:Element, ctx:Object, api:Object)=>void} [opts.onAfterRender] 渲染后钩子
 *        （异步面板挂载，如支书成员变更确认面板；api={renderContent,clearSelection,selectedTodo}）
 * @param {string|(ctx:Object)=>string} [opts.extraTopHtml] 折叠条展开后的额外区块 HTML（数据交接/收件箱/专班区等）
 * @param {number|(ctx:Object)=>number} [opts.extraTopCount] 折叠条摘要计数（缺省 0；与未读通知数相加）
 * @param {(container:Element, ctx:Object, api:Object)=>void} [opts.bindExtras] 额外绑定
 *        （handoff/成员变更/详情自定义按钮等；api 见 onAfterRender）
 * @param {string} [opts.emptyHint]         空态提示文案（缺省=通用）
 * @param {string} [opts.detailTitle]       右侧详情卡标题（缺省='详情'）
 * @param {string} [opts.detailBtnClass]    内置详情按钮 class（缺省=prefix-todo-detail-action）
 * @param {string} [opts.detailBtnStyle]    内置详情按钮内联强调样式（缺省不注入；按钮走 .btn-accent-soft .btn-sm）
 * @param {null|(todo:Object, ctx:Object)=>void} [opts.onDeleteTodo] null=不渲染删除键（支书等实时组台）；
 *        函数=自定义；缺省=**仅支委层**内置硬删（`#1`/`D-742`：硬删只留支委层；非支委层不再渲染硬删）
 * @param {null|(todo:Object, ctx:Object)=>void} [opts.onVoidTodo] 作废入口（`#1`/`D-742`）；
 *        null=不渲染；函数=自定义；缺省=内置「作废」流程——**支委层**直接生效（`confirmVoid`），
 *        **其余**填原因后走**审批门**（`requestVoid` → 报支委会确认）。仅落库待办组渲染本键。
 * @param {(group:Object)=>({state:'available'|'urged',label:string,title?:string}|null)} [opts.urgeStateOf]
 *        逐条「催办」入口状态（2026-09-10 支书/副支书待办页；opt-in，缺省不渲染）；
 *        null=该条无催办入口（无责任人或责任人即本人）
 * @param {(group:Object, ctx:Object)=>void} [opts.onUrgeTodo] 催办按钮回调（需与 urgeStateOf 同传）
 */
/**
 * 「我经办的反馈」区骨架（2026-10-25 IA 62→45）：仅五台有（支书台用「反馈管理」承载反馈）。
 * 标题是兄弟节点（不进 `<summary>`/按钮），区内容由 `issue-dispatch-view.js` 渲染。
 */
export function _dispatchSectionHtml(role) {
  if (!DISPATCH_SECTION_BY_ROLE[role]) return '';
  return `<div class="card rounded-xl card-standard mt-4 card--static" id="ws-dispatch-section"
    data-todo-dispatch="1">
    <div class="flex items-center justify-between mb-2">
      ${renderCardHeader({ title: `我经办的反馈` })}
    </div>
    <p class="text-xs text-gray-500 mb-3">支部派发的汇报与反馈在此处理；处理结果可回看。</p>
    <div id="ws-dispatch-host"></div>
  </div>`;
}

/** 挂载「我经办的反馈」区（实现单一源＝issue-dispatch-view；embedded 不重复页头） */
export function _mountDispatchSection(container, role, ctx) {
  const cfg = DISPATCH_SECTION_BY_ROLE[role];
  const host = container?.querySelector('#ws-dispatch-host');
  if (!cfg || !host) return;
  const uid = AuthStore.getCurrentUser()?.personId;
  if (!uid) {
    host.innerHTML = emptyStateHtml({ variant: 'panel', text: '请先登录后使用', actionHtml: `<a class="btn-outline" href="${getBasePath()}login.html">去登录</a>` });
    return;
  }
  import('../feedback/issue-dispatch-view.js?v=20261120a').then((m) => {
    if (!host.isConnected) return;
    host.innerHTML = m.renderMyDispatchTab(cfg.roleKey, uid, { ...cfg.opts, embedded: true });
    m.bindMyDispatchEvents(host, cfg.roleKey, uid, cfg.opts);
  });
  // 深链 `?filter=dispatch`（旧 `?tab=my-dispatch`）：滚到本区并闪烁。
  let filter = ctx?.navTarget?.filter || '';
  if (!filter) {
    try { filter = new URLSearchParams(window.location.search).get('filter') || ''; } catch (_) { /* 非浏览器环境 */ }
  }
  if (filter === 'dispatch') {
    smoothScroll(container.querySelector('#ws-dispatch-section'), { block: 'start' });
    flashHighlight(container.querySelector('#ws-dispatch-section'));
  }
}


export function _openVoidModal(group, { isCommittee, onDone } = {}) {
  const items = (group && group.items && group.items.length) ? group.items : (group ? [group] : []);
  if (!items.length) return;
  const me = AuthStore.getCurrentUser() || {};
  const label = items.length === 1 ? items[0].title : `${items[0].title} 等 ${items.length} 条`;
  const pend = items.length === 1 ? items[0].voidPending : null;
  const prefill = (pend && pend.reason) || '';
  openModal({
    id: 'todo-void-modal',
    title: isCommittee ? '作废待办' : '申请作废（报支委会）',
    accentColor: 'var(--status-error)',
    bodyHtml: `
      <p class="text-sm text-gray-700 mb-1">${isCommittee
        ? `确认作废「${escHtml(label)}」？作废＝不办了（留痕、可追溯），与「完成」不同。`
        : `申请作废「${escHtml(label)}」？须填写原因；提交后报支委会确认，确认前该待办仍在。`}</p>
      <textarea id="todo-void-reason" class="input-flat text-xs w-full mt-2" rows="3" maxlength="200" placeholder="作废原因">${escHtml(prefill)}</textarea>
      <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:16px;">
        <button type="button" data-todo-void-cancel class="btn-outline" style="cursor:pointer;">取消</button>
        <button type="button" data-todo-void-ok class="btn-neutral">${isCommittee ? '确认作废' : '提交申请'}</button>
      </div>`,
    onMount: (panel) => {
      panel.querySelector('[data-todo-void-cancel]')?.addEventListener('click', () => closeModal('todo-void-modal'));
      panel.querySelector('[data-todo-void-ok]')?.addEventListener('click', () => {
        const reason = (panel.querySelector('#todo-void-reason')?.value || '').trim();
        if (!reason) { showToast('error', '请填写作废原因'); return; }
        closeModal('todo-void-modal');
        let ok = 0;
        for (const t of items) {
          const r = isCommittee
            ? TodoStore.confirmVoid(t.id, { byPersonId: me.personId, note: reason })
            : TodoStore.requestVoid(t.id, { reason, byPersonId: me.personId });
          if (r) ok++;
        }
        if (ok) showToast('success', isCommittee ? '已作废（已归档留痕）' : '已提交作废申请，报支委会确认');
        else showToast('error', isCommittee ? '作废失败：请填写原因' : '提交失败：原因必填');
        if (typeof onDone === 'function') onDone();
      });
    },
  });
}

// ════════════════════════════════════════════════════════════════
//  逐条催办控制器（2026-09-18 批次 88 · SOP-B-29 / D-391）
//  口径来源（**判据未改**）：`urgeRolesOf`（services/governance/todo.js 单一源）——「这件事谁来跟进」由它定；
//  本工厂只承载「**催办主位**」的呈现与发起动作——支书台与组织委员台**共用同一实现**
//  （原私有实现在 secretary/todo-tab.js，本批抽到共享壳以便组织台复用；行为逐字保持）。
//  · 责任人 = urgeRolesOf；无责任人，或责任人即本人（`selfRoles`）→ 不渲染入口
//  · 动作：按责任角色经 NoticeStore 发定向通知（复用既有通知链路，不改数据模型；通知记录即留痕）
//  · 节流：会话内同 groupKey 冷却 5 分钟（按钮呈「已催办 hh:mm」禁用态），冷却后可再次催办
// ════════════════════════════════════════════════════════════════
const URGE_COOLDOWN_MS = 5 * 60 * 1000;

/** A④：催办主文 = 〈业务域 · 待办事项〉 */
export function _urgeSubject(group) {
  const label = WORK_DOMAIN_LABELS[realtimeGroupDomainOf(group)] || '';
  return label ? `${label} · ${group.title}` : group.title;
}

/** A④：截止时间文案（取条目常见时限字段；无则空串 → 显示「无明确时限」） */
export function _urgeDueText(group) {
  const first = (group.items && group.items[0]) || {};
  const raw = first.dueAt || first.deadline || first.due || group.dueAt;
  if (!raw) return '';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return String(raw);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 催办通知跳转目标模块（按责任域；目标角色经 `NOTICE_MODULE_ROLE_PAGES` 角色感知映射落地） */
export function _urgeTargetModule(group) {
  const d = realtimeGroupDomainOf(group);
  if (d === WORK_DOMAIN.ATTENDANCE) return 'attendance';
  if (d === WORK_DOMAIN.INSPECTION || d === WORK_DOMAIN.MEMBER_DEV) return 'party';
  if (d === WORK_DOMAIN.ACTIVITY || d === WORK_DOMAIN.MEETING) return 'activity';
  return 'workspace';
}

/** 时间戳 → HH:MM */
export function _hhmm(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * 创建逐条催办控制器（各工作台一个实例，状态自持）
 * @param {Object} opts
 * @param {string[]} [opts.selfRoles] 本台「本人」角色键（责任人属于本集合 → 入口隐藏；缺省空集）
 * @param {()=>({activities?:Array, people?:Array})} [opts.context] 到人 / 复盘责任人解析所需（缺省空）
 * @param {(ctx:Object)=>void} [opts.onDone] 催办成功后的重渲染回调（缺省不重渲染）
 * @param {string} [opts.titleSuffix] 入口 title 后缀（如支书台标注「催办一般归组织委员 · 本条为例外」，缺省空）
 * @returns {{urgeStateOf:(group:Object)=>({state:'available'|'urged',label:string,title?:string}|null),
 *            onUrgeTodo:(group:Object, ctx:Object)=>void}}
 */
export function createUrgeController({ selfRoles = [], context, onDone, titleSuffix = '' } = {}) {
  const state = new Map(); // groupKey → 最近催办时间戳（会话内，不落库）
  const selfSet = new Set(selfRoles);

  /** 当前用户是否本台「本人」角色（显式自守，防越权渲染）；非本人 → 不催 */
  const _canUrge = () => {
    const me = AuthStore.getCurrentUser();
    return !!me && selfSet.has(me.role);
  };

  /** 责任角色（过滤「责任人即本人」） */
  const _urgeRoles = (group) =>
    urgeRolesOf(group, context ? context() : {}).filter(r => !selfSet.has(r));

  /** 催办入口状态：available=可催办（含再次催办）｜urged=冷却中（节流）｜null=不渲染 */
  function urgeStateOf(group) {
    if (!group || !group.groupKey || !_canUrge()) return null;
    const roles = _urgeRoles(group);
    if (!roles.length) return null; // 无责任人或责任人即本人 → 隐藏
    const at = state.get(group.groupKey);
    if (at && Date.now() - at < URGE_COOLDOWN_MS) {
      return { state: 'urged', label: `已催办 ${_hhmm(at)}`, title: '催办冷却中（5 分钟后可再次催办）' };
    }
    return {
      state: 'available',
      label: at ? '再次催办' : '催办',
      title: `提醒责任人：${roles.map(r => ROLE_LABELS[r] || r).join('、')}${titleSuffix}`,
    };
  }

  /** 催办动作：按责任角色发定向通知；成功后按钮转「已催办」态（会话内） */
  function onUrgeTodo(group, ctx) {
    if (!group || !group.groupKey) return;
    const at = state.get(group.groupKey);
    if (at && Date.now() - at < URGE_COOLDOWN_MS) {
      showToast('info', '该待办刚已催办，请稍后再试');
      return;
    }
    const roles = _urgeRoles(group);
    if (!roles.length) { showToast('info', '该待办无明确责任人，无法催办'); return; }
    const targetModule = _urgeTargetModule(group);
    // A① 对象级深链（2026-09-10）：按责任人角色复用 notice.js 同源模块→页面映射，落到该角色待办 tab
    // 并高亮被催办聚合组（data-group-key）；页面缺省时退 targetModule 角色自适应兜底。
    const roleMap = NOTICE_MODULE_ROLE_PAGES[targetModule] || {};
    const hlId = group.groupKey || ((group.items && group.items[0]) || {}).id;
    // 签发人取当前真实角色（2026-09-13 彻查批次：此前正文写死「支书提醒：」且 actorRole 传 'secretary'
    //   → 副支书催办被记为支书；正文改为裁定原定的中性事务式，签发人落到 publishedBy）
    const _me = AuthStore.getCurrentUser() || {};
    const _actorRole = _me.role || (selfSet.values().next().value || 'secretary');
    for (const role of roles) {
      const page = roleMap[role] || roleMap['*'];
      NoticeStore.add({
        title: '待办催办',
        // A④ 文案定稿（2026-09-10 支书裁定：中性事务式）——「关于〈业务域 · 事项〉，请及时跟进（截止 <时限/无>）」
        content: `关于「${_urgeSubject(group)}」，请及时跟进${_urgeDueText(group) ? `（截止 ${_urgeDueText(group)}）` : '（无明确时限）'}。`,
        priority: 'urgent',
        targetModule,
        // F07（IA-F07）：只有 `workspace/*.html` 消费 `?tab=`；`index.html`（映射 `'*'`）不消费，
        //   拼上 `?tab=todo` 只会制造假深链（highlight 也无人消费）⇒ 非工作台页只给裸页面。
        targetUrl: page
          ? (page.startsWith('workspace/')
            ? `${page}?tab=todo${hlId ? `&highlight=${encodeURIComponent(hlId)}` : ''}`
            : page)
          : undefined,
        // 催办只增通知、不派生新待办（Task 2.4）：被催办人本来就持有该聚合组待办，
        //   再按每条催办通知派生「阅读通知」会让连续催办无限叠加待办。
        actionable: false,
        actionRoles: [role],
        actionTask: group.title,
        publishedBy: ROLE_LABELS[_actorRole] || '支书',
      }, _actorRole);
    }
    state.set(group.groupKey, Date.now());
    showToast('success', `已向${roles.map(r => ROLE_LABELS[r] || r).join('、')}发送催办通知`);
    if (typeof onDone === 'function') onDone(ctx);
  }

  return { urgeStateOf, onUrgeTodo };
}

