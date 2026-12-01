// role: [工程师]+[AI]
// components/record/todo-tab-shell.js — 待办 tab 公共壳（T-304 代码减负 2026-08-30；IA-C1 Task4 域化重构 2026-09-07）
// 背景：6 个工作台 todo-tab 骨架逐字重复（选中首条 / renderTodoList / 两栏 HTML / 删除 / 详情按钮绑定），
//       支书 2026-08-30：「模块化只见代码增多少见代码减少」→ 共性抽壳。
// 设计：createTodoTab(opts) 工厂，每个角色一个实例（状态自持，与原模块级私有状态等价）。
// 2026-10-19 最小三成本 Task 5 / harden-mobile-and-primary-actions Task 3（首屏与去重）：
//   输出区 = ① 页顶「待答复与未读通知」折叠条（原生 details，**默认展开**；
//             展开后待答复只露前 2 条，其余经「查看全部待答复」展开；
//             未读通知为二级折叠，默认收起，摘要「未读通知 N」）
//          ② 我的待办卡：四数摘要「逾期 / 今日 / 本周 / 待处理」——与列表共用
//             buildUrgencySections 的同一批分组数据，不另算口径；
//             下方四档列表「逾期 / 今日 / 本周 / 以后」（domains 展平为组后按截止日/状态归类；
//             业务域降为行内标签；实时组经 mergeRealtimeDomains 照旧并入）；
//             组头只留组名 + 状态点，计数只在摘要出现；
//          ③ 右栏详情（各角色自定义 renderDetail/extraTopHtml/bindExtras 照旧挂载）
//   角色差异经参数注入：containerId/prefix/role/onAction/buildRealtimeGroups/renderDetail/
//       onBeforeRender/onAfterRender/extraTopHtml/bindExtras/emptyHint/detailTitle/
//       detailBtnClass/detailBtnStyle/onDeleteTodo。
// 视觉沿用 card/rounded 既有体系（四档列表渲染在 components/record/todo-list.js renderUrgencyTodoList）。
// 设计权威源：content/04_web_design/evolution/ARCHITECTURE_EVOLUTION.md §六 M6（共性抽象净减）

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

import {
  _comboKeyOf, _moduleCycleGroupsFor, collectRealtimeGroups,
  _urgencySummaryHtml, _dispatchSectionHtml, _mountDispatchSection, _openVoidModal,
} from './todo-tab-realtime.js?v=20261120a';
// 兼容既有 import 面（各角色 todo-tab / 守卫仍从本文件取这些符号）。
export {
  collectRealtimeGroups, createUrgeController, SERVER_OWNED_ACTION_KEYS, deriveFallbackCount,
} from './todo-tab-realtime.js?v=20261120a';

function _isTodoDesktopLayout() {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia(TODO_DESKTOP_QUERY).matches;
  } catch (_) {
    return true;
  }
}

/** 把域视图展平为待办组（业务域标签随组带出，供行内 12px 次级标签使用） */
function _flattenDomainGroups(domains) {
  const groups = [];
  for (const d of domains || []) {
    for (const g of d.groups || []) {
      groups.push({ ...g, domain: g.domain || d.domain, domainLabel: g.domainLabel || d.label });
    }
  }
  return groups;
}

/**
 * 通知深链 highlight 读取（F03/F07 · 2026-10-20 IA 修复）。
 * 工作台壳在首个渲染前已把 `?highlight=` 读进 `ctx.navTarget` 并清掉 URL 参数 ——
 * tab 内再读 `location.search` 恒为空。故优先 `ctx.navTarget.hl`，URL 仅作未经壳时的兜底。
 */
function _resolveNavHighlightId(ctx) {
  let fromUrl = '';
  try { fromUrl = new URLSearchParams(window.location.search).get('highlight') || ''; } catch (_) { /* 非浏览器环境忽略 */ }
  return fromUrl || ctx?.navTarget?.hl || '';
}

/**
 * 待办页内定位选择器（按 PendingTarget.kind 分派；契约 §三 report / member / group / inspection / attendance）。
 * 顺序＝业务锚点优先、`data-id` 兜底；同一个 id 在别的语义里串味时由业务锚点先命中。
 */
const PENDING_KIND_SELECTORS = {
  report: (id) => [`#rep-inbox-detail-${id}`, `[data-report-id="${id}"]`, `[data-rq-id="${id}"]`],
  member: (id) => [`[data-person-id="${id}"]`, `[data-mc-request-id="${id}"]`, `[data-mc-card="${id}"]`, `[data-id="${id}"]`],
  group: (id) => [`[data-group-key="${id}"]`, `[data-tf-id="${id}"]`, `[data-id="${id}"]`],
  inspection: (id) => [`[data-inspection-id="${id}"]`, `[data-person-id="${id}"]`, `[data-group-key="${id}"]`, `[data-id="${id}"]`],
  attendance: (id) => [`[data-att-record-row="${id}"]`, `[data-att-record-id="${id}"]`, `[data-id="${id}"]`],
};
const PENDING_DEFAULT_SELECTORS = (id) => [
  `[data-group-key="${id}"]`,
  `[data-mc-request-id="${id}"]`,
  `[data-mc-card="${id}"]`,
  `[data-id="${id}"]`,
];

/** 在容器顶部插入一条显式提示（`kind` 一律 `data-*`，不写死文案到调用点） */
function _insertTargetHint(container, text) {
  if (!container) return;
  container.querySelectorAll('[data-nav-target-missing]').forEach((el) => el.remove());
  const hint = document.createElement('div');
  hint.dataset.navTargetMissing = '1';
  hint.setAttribute('role', 'status');
  hint.className = 'card rounded-xl p-3 mb-4 text-xs text-[var(--status-warning-text)] bg-amber-50 border border-amber-200';
  hint.textContent = text;
  container.prepend(hint);
}

/**
 * 深链定位：按 kind / id 找 DOM 锚点（纯查找，不产生副作用；未命中返回 null）。
 * 顺序＝业务锚点优先、`data-id` 兜底；同一个 id 在别的语义里串味时由业务锚点先命中。
 * @param {HTMLElement} container 待办容器
 * @param {string} id 深链 highlight 值
 * @param {string} [kind] PendingTarget.kind（缺省＝全选择器兜底）
 * @returns {HTMLElement|null}
 */
function _findNavAnchor(container, id, kind = '') {
  const selectors = (PENDING_KIND_SELECTORS[kind] || PENDING_DEFAULT_SELECTORS)(id);
  for (const sel of selectors) {
    let target = null;
    try { target = container.querySelector(sel); } catch (_) { target = null; }
    if (target) return target;
  }
  return null;
}

/** 锚点命中后的落地：展开所在折叠区 + 滚动到视口中央 + 一次高亮 */
function _settleNavAnchor(target) {
  // 折叠区内的目标先展开（如页顶「待答复与未读通知」条、复盘收件箱）
  const details = target.closest('details');
  if (details && !details.open) details.open = true;
  if (target.classList && target.classList.contains('hidden')) target.classList.remove('hidden');
  const row = target.closest('[data-group-key]') || target;
  smoothScroll(row, { block: 'center' });
  flashHighlight(target);
}

/**
 * 深链定位执行（F03/F07 ＋ 批次 540 PendingTarget）：按 kind / id 找 DOM 锚点。
 * 命中 → 展开所在折叠区 + 滚动 + 闪烁；未命中 → 页内可见提示（不得静默落默认列表）。
 * @param {HTMLElement} container 待办容器
 * @param {string} id 深链 highlight 值
 * @param {Object|null} matchedGroup 数据侧匹配到的聚合组（用于更准确的失败文案）
 * @param {string} [kind] PendingTarget.kind（缺省＝全选择器兜底）
 * @returns {boolean} 是否命中
 */
function _applyNavHighlight(container, id, matchedGroup, kind = '') {
  const target = _findNavAnchor(container, id, kind);
  if (target) {
    _settleNavAnchor(target);
    return true;
  }
  _insertTargetHint(container, matchedGroup
    ? `未定位到具体条目：「${matchedGroup.title}」下的该条明细已处理或已移出列表。`
    : '未定位到具体条目：未找到该待办（可能已处理）。该条可能已移出列表。');
  return false;
}

/**
 * PendingTarget 一次性消费（批次 540 波次 1·下沉到壳）：
 *   · 目标不属于本页（tab !== 'todo'）→ 原样留给目标页；
 *   · 缺 id → 落页顶并显示「未定位到具体条目」（契约 §二 末条：禁止静默、禁止只 toast）；
 *   · 有 id → 先按 kind 找业务锚点，再**壳内 `id → groupKey` 反查**（待办页以「组」为行：
 *     组内条目 id / 待办本体 id 都收敛到所属组键再高亮）；未命中同样给显式提示。
 * 取后即清（`consume`），重渲染不再重复定位。
 */
function _consumePendingTarget(container, allGroups) {
  const pending = PendingTarget.peek();
  if (!pending || pending.tab !== 'todo') return false;
  const target = PendingTarget.consume();
  if (!target) return false;
  if (!target.id) {
    _insertTargetHint(container, '未定位到具体条目（本次跳转未带对象编号），已落到待办页顶部。');
    return true;
  }
  const matchedGroup = (allGroups || []).find(g => g.groupKey === target.id)
    || (allGroups || []).find(g => Array.isArray(g.items) && g.items.some(it => it && (it.id === target.id || it.groupKey === target.id)))
    || (allGroups || []).find(g => typeof g.bulkHtml === 'string' && g.bulkHtml.includes(target.id))
    || null;
  // ① 业务锚点优先（report / member / group / inspection / attendance 各自的 DOM 语义）
  let anchor = _findNavAnchor(container, target.id, target.kind);
  // ② 反查兜底：条目 id → 所属聚合组键（今天页 / 待办页传组键时也在此收敛）
  if (!anchor && matchedGroup && matchedGroup.groupKey) {
    anchor = _findNavAnchor(container, matchedGroup.groupKey, 'group');
  }
  if (anchor) {
    container.querySelectorAll('[data-nav-target-missing]').forEach((el) => el.remove());
    _settleNavAnchor(anchor);
    return true;
  }
  _applyNavHighlight(container, target.id, matchedGroup, target.kind);
  return true;
}

export function createTodoTab(opts) {
  const {
    containerId,
    prefix,
    role,
    onAction,
    buildRealtimeGroups,
    decorateServerGroups,
    renderDetail,
    onBeforeRender,
    onAfterRender,
    extraTopHtml = '',
    extraTopCount = 0,
    bindExtras,
    urgeStateOf,
    onUrgeTodo,
    emptyHint = '暂无待办',
    detailTitle = '详情',
    detailBtnClass = `${prefix}-todo-detail-action`,
    detailBtnStyle,
    onDeleteTodo,
    onVoidTodo,
    pageTitle = '待办',
  } = opts;

  // 是否支委层（支书 / 副支书 / 组织 / 宣传 / 纪检）——决定「作废」是直接生效还是走审批门，
  // 以及是否保留硬删（`#1`/`D-742`）。集合单一源 = constants.js::BRANCH_COMMISSION_ROLES。
  const isCommittee = BRANCH_COMMISSION_ROLES.includes(role);

  // 私有状态（随壳实例自持，不污染入口——与原模块级私有状态等价）
  let _selectedTodoId = null;
  // P0 组合点记忆化（每实例自持：复合键未变 → 复用上次组合数据对象；只读契约，见 _comboKeyOf 注释）
  let _lastComboKey = null;
  let _lastCombo = null; // { domains, allGroups, unreadNotices, realtimeError }
  let _stripOpen = true; // 页顶折叠条展开态（默认展开；重渲染后保留用户折叠）
  let _navHighlightDone = false; // 深链 highlight 一次性消费（重渲染不再重复定位/提示）
  let _retrySeq = 0; // 服务端派生组读取失败后的「重试」次数（入复合键 ⇒ 绕过缓存重新取数）

  /** U3（2026-09-07）待办两栏等高骨架（await onBeforeRender/数据聚合期间占位；styles.css 禁改不碰）
   *  阶段一 Task 1：源码顺序＝列表 → 详情，窄屏骨架同样先列表（不再 order-first 把详情提到首屏）。 */
  function _todoShellSkeletonHtml() {
    const row = '<div class="h-9 rounded-lg bg-gray-100 animate-pulse"></div>';
    return `
      <div data-ws-todo-skeleton class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="lg:col-span-2 card rounded-xl card-standard" style="min-height:340px;">
          <div class="h-4 w-20 rounded bg-gray-100 animate-pulse mb-4"></div>
          <div class="space-y-2">${row}${row}${row}${row}${row}</div>
        </div>
        <div class="lg:col-span-1 card rounded-xl card-standard" style="min-height:220px;">
          <div class="h-4 w-12 rounded bg-gray-100 animate-pulse mb-4"></div>
          <div class="h-24 rounded-lg bg-gray-100 animate-pulse"></div>
        </div>
      </div>`;
  }

  /**
   * 详情渲染（内置缺省：聚合组 = 概要 + 处理入口；单项 = 状态 + 描述 + 处理）。
   * 角色自定义详情经 opts.renderDetail 覆盖（如支书 confirm/remind/成员变更确认逐项面板）。
   */
  function _renderTodoDetail(todo, ctx) {
    // 2026-10-19 Task 5：右栏主行动改用紧凑档（四类按钮 + 两档尺寸）；
    // 角色自定义强调样式（如成员端金色）仍经 detailBtnStyle 内联生效，不再默认注入实底样式。
    const btnStyleAttr = detailBtnStyle ? ` style="${detailBtnStyle}"` : '';
    if (todo.groupKey) {
      // 组详情只渲染**区别于行尾主行动**的下一步（2026-10-18 繁专项 Task 14；2026-10-27 Task 5）：
      //   · group.detailAction → 渲染真实落点（如「去录入考察」跳人才库并展开考察位）；
      //   · 无 detailAction → **不渲染按钮**——行尾已有唯一主行动，详情再放「去处理」是同义并排。
      const action = todo.detailAction;
      const actionLabel = action && action.label ? action.label : '';
      const actionBtn = actionLabel
        ? `<button type="button" class="btn-accent-soft btn-sm ${detailBtnClass}"${btnStyleAttr} aria-label="${escHtml(actionLabel)}：${escHtml(todo.title || '')}">${escHtml(actionLabel)}</button>`
        : '';
      return `
        <div class="space-y-3">
          ${todo.priority === 'urgent' ? `<div class="flex items-center gap-2">${badgeHtml('紧急', 'warning')}</div>` : ''}
          <p class="font-title-cn text-base font-semibold text-gray-800">${todo.title}</p>
          <dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <div>
              <dt class="text-gray-500">条数</dt>
              <dd class="text-gray-700 tabular-nums">${todo.count} 条</dd>
            </div>
            ${todo.deadline ? `<div>
              <dt class="text-gray-500">最早截止</dt>
              <dd class="text-gray-700 tabular-nums">${todo.deadline}</dd>
            </div>` : ''}
          </dl>
          ${todo.flow ? `<p class="text-body-sm text-gray-600">${todo.flow}</p>` : ''}
          ${actionBtn ? `<div class="pt-3 border-t border-gray-100 flex gap-2">${actionBtn}</div>` : ''}
        </div>
      `;
    }

    const statusLabel = {
      pending: '待处理',
      in_progress: '进行中',
      completed: '已完成',
      expired: '已过期',
    }[todo.status] || todo.status;

    const statusVariant = {
      pending: 'neutral',
      in_progress: 'info',
      completed: 'success',
      expired: 'warning',
    }[todo.status] || 'neutral';

    return `
      <div class="space-y-3">
        <div>
          ${todo.priority === 'urgent' ? `<div class="flex items-center gap-2 mb-2">${badgeHtml('紧急', 'warning')}</div>` : ''}
          <p class="font-title-cn text-base font-semibold text-gray-800">${todo.title}</p>
        </div>
        <dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <div>
            <dt class="text-gray-500">状态</dt>
            <dd>${badgeHtml(statusLabel, statusVariant)}</dd>
          </div>
          ${todo.deadline ? `<div>
            <dt class="text-gray-500">截止</dt>
            <dd class="text-gray-700 tabular-nums">${todo.deadline}</dd>
          </div>` : ''}
          <div class="col-span-2">
            <dt class="text-gray-500">创建</dt>
            <dd class="text-gray-700 tabular-nums">${(todo.createdAt || '').slice(0, 16).replace('T', ' ')}</dd>
          </div>
        </dl>
        ${todo.description ? `<p class="text-body-sm text-gray-600">${todo.description}</p>` : ''}
        <div class="pt-3 border-t border-gray-100 flex gap-2">
          ${todo.actionType ? `<button type="button" class="btn-accent-soft btn-sm ${detailBtnClass}">处理</button>` : ''}
        </div>
      </div>
    `;
  }

  /** 未读通知行（2026-10-19 Task 5 / Task 3：作为页顶折叠条的二级折叠，默认收起）。
   *  与首页通知列表共用 `.notice-row` 视觉语言；每行一个主行动「阅读」，阅读详情即已读。 */
  function _unreadRowsHtml(notices) {
    const rows = notices.map(n => {
      const timeText = n.deadline
        ? `截止 ${n.deadline}`
        : (n.expireDate ? `截止 ${n.expireDate}` : (n.publishDate || String(n.createdAt || '').slice(0, 16).replace('T', ' ')));
      const priorityBadge = n.priority === 'urgent'
        ? badgeHtml('紧急', 'gold')
        : (n.priority === 'normal' ? badgeHtml('重要', 'info') : '');
      return `
        <div class="notice-row">
          ${priorityBadge}
          <span class="notice-row__main">
            <span class="notice-row__title block">${n.title || '未命名通知'}</span>
            <span class="notice-row__meta block">${timeText}</span>
          </span>
          <div class="notice-row__actions">
            <button type="button" class="btn-accent-soft btn-sm ${prefix}-unread-open-btn" data-notice-id="${n.id}">阅读</button>
          </div>
        </div>`;
    }).join('');
    return `
      <details class="todo-strip__section todo-strip__section--unread mt-1">
        <summary class="cursor-pointer select-none py-2">
          <span class="text-xs font-medium text-gray-500">未读通知 <span class="tabular-nums">${notices.length}</span></span>
        </summary>
        <div class="divide-y divide-gray-100">${rows}</div>
      </details>`;
  }

  /** 页顶折叠条：默认展开——首屏直接露出前 2 条待答复；未读通知在条内做二级折叠。
   *  主对象「我的待办」紧随其后，不被全部未读撑高。
   *  Task 3（2026-10-25）：分区标题移出 `summary`（标题不得进入交互元素），
   *  summary 只用 `aria-labelledby` 关联兄弟 H3；折叠态仍在 `open` 属性上。 */
  function _todoStripHtml(extraHtml, unreadHtml, count) {
    if (!extraHtml && !unreadHtml) return '';
    return `
      <div class="disclosure-host card rounded-xl mb-4 card--static">
        <!-- 2026-10-31 支书补充（折叠头）：标题与计数同基线；标题行走 .disclosure__title
             （min-height 44），summary 空内容覆盖整行 ⇒ 整行任意位置可点，展开 / 收起看右侧 chevron。
             2026-11-01（折叠头单一语法）：标题字号/字重/字族由 .disclosure__title 统一给出
             （16/600/24 ＋ 标题字族），调用点只留内边距，不再用 font-title-cn / text-sm 覆盖；
             计数是附注（14px 常规字重）。 -->
        <h3 class="disclosure__title text-base px-4" id="todo-strip-title">
          待答复与未读通知
          ${count > 0 ? `<span class="text-sm font-normal text-gray-500 tabular-nums">${count}</span>` : ''}
        </h3>
        <details class="todo-strip" id="todo-strip"${_stripOpen ? ' open' : ''}>
          <summary class="disclosure__summary" id="todo-strip-toggle" aria-labelledby="todo-strip-title"></summary>
          <div class="px-4 pb-3">
            ${extraHtml}
            ${unreadHtml}
          </div>
        </details>
      </div>`;
  }

  /** 窄屏选中待办后把详情卡滚入视野（详情卡渲染在列表之后，选中才出现） */
  function _scrollDetailIntoView() {
    smoothScroll(document.getElementById(containerId)?.querySelector('[data-ws-todo-detail]'), { block: 'start' });
  }

  /**
   * 选行后的焦点归还（2026-11-04 批次 534）：整行重建会把焦点扔回 BODY，键盘用户丢失位置。
   * 重渲染后把焦点还给新选中行（`preventScroll` —— 宽屏不因聚焦而跳动）；
   * 宽屏不再把右栏详情滚入视野，窄屏详情在列表下方且选中才出现 ⇒ 仍滚一次。
   * @param {string} groupKey 本次选中的组键
   */
  function _settleSelection(groupKey) {
    const container = document.getElementById(containerId);
    if (container && groupKey) {
      let row = null;
      try {
        row = container.querySelector(`.${prefix}-todo-item[data-group-key="${String(groupKey).replace(/["\\]/g, '\\$&')}"]`);
      } catch (_) { row = null; }
      if (row && typeof row.focus === 'function') row.focus({ preventScroll: true });
    }
    if (!_isTodoDesktopLayout()) _scrollDetailIntoView();
  }

  async function renderContent(ctx) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // U3（2026-09-07）：onBeforeRender（seedTodos/异步预载）挂起期间若容器仍为壳骨架/空 →
    // 先换为待办两栏等高骨架（防 await 期 0 高与整块弹出）；已有真实内容（重渲染）保留由 tab-bar 置灰过渡
    // P2（2026-09-07）：此处分支会整体替换内容为骨架（非上次真实产物）→ 清 memoKey，
    //   渲染守卫随之落入重建路径（不会对骨架误命中跳过、留下无内容骨架）
    if (!container.innerHTML.trim() || container.querySelector('[data-ws-tab-loading-bar]')) {
      container.innerHTML = _todoShellSkeletonHtml();
      delete container.dataset.memoKey;
    }

    // 渲染前钩子（支书：seedTodos + 异步预载待答复汇报等）
    if (onBeforeRender) await onBeforeRender(ctx);

    // 刷新过期状态（P0 渲染链去重后唯一入口：各 todo-tab 的 onBeforeRender 不再重复调用；
    // 有实际变更 → TodoStore 写版本 +1 → 聚合缓存/组合键随之失效重算）
    TodoStore.refreshExpiredStatus();

    // P0 组合点记忆化：域视图数据（realtimeGroups 并入 + 未读通知）复合键未变 → 直接复用
    const comboKey = _comboKeyOf(role, _retrySeq);
    let combo;
    if (comboKey === _lastComboKey && _lastCombo) {
      combo = _lastCombo;
    } else {
      // 批次 534（Task 9）：实时组**默认来源＝服务端**（api 形态）；客户端只补服务端不产出的展示组。
      //   mock 形态 / 服务端读取失败 ⇒ 客户端派生兜底（同一份已拉取业务数据，不新造事实），
      //   失败时回 `error`，由列表卡顶部给可见提示与「重试」（见 collectRealtimeGroups）。
      const rt = await collectRealtimeGroups({
        role, ctx, buildRealtimeGroups, decorateServerGroups, moduleCycleGroups: _moduleCycleGroupsFor,
      });
      // 「到人」定向（批次 428 · `R-29⑤` 余项收口）：把「本人 personId」传进读链 ⇒ `personId` 非空的待办只给本人看
      const meNow = AuthStore.getCurrentUser && AuthStore.getCurrentUser();
      const domains = TodoStore.mergeRealtimeDomains(role, rt.groups, { personId: meNow && (meNow.personId || meNow.id) });
      // 全部组（选中态查找；含持久化聚合组与并入的实时组）
      const allGroups = [];
      for (const d of domains) {
        if (Array.isArray(d.groups)) allGroups.push(...d.groups);
      }
      const unreadNotices = NoticeStore.list({ activeOnly: true }).filter(n => !n.read);
      combo = { domains, allGroups, unreadNotices, realtimeError: rt.error };
      _lastComboKey = comboKey;
      _lastCombo = combo;
    }
    const { domains, allGroups, unreadNotices, realtimeError } = combo;

    // F03/F07：通知深链 ?highlight=<groupKey|条目 id> —— 壳已清 URL，只能从 ctx.navTarget.hl 读。
    // 先按数据侧命中（groupKey 或组内条目 id），把目标组置于选中态；DOM 命中在重建后执行。
    const navHlId = _navHighlightDone ? '' : _resolveNavHighlightId(ctx);
    let navMatchedGroup = null;
    if (navHlId) {
      navMatchedGroup = allGroups.find(g => g.groupKey === navHlId)
        || allGroups.find(g => Array.isArray(g.items) && g.items.some(it => it && (it.id === navHlId || it.groupKey === navHlId)))
        // 批量块（成员变更等）的行 id 只存在于 bulkHtml 字符串里，也据此选中其所属组
        || allGroups.find(g => typeof g.bulkHtml === 'string' && g.bulkHtml.includes(navHlId))
        || null;
      if (navMatchedGroup) _selectedTodoId = navMatchedGroup.groupKey;
    }

    // 四档分组单一源：域视图展平 → buildUrgencySections；摘要与列表共用此结果
    const urgencyGroups = _flattenDomainGroups(domains);
    const urgency = buildUrgencySections(urgencyGroups);

    // 自动选中首条（支书 2026-08-10 裁定推广）：桌面双栏下进入待办即见首屏第一条，减一次点击。
    // 阶段一 Task 1（spec「移动端待办列表优先」）：<lg 不自动选中——390 首屏先列表，
    //   用户点选后才在列表下方渲染详情。
    const isDesktopLayout = _isTodoDesktopLayout();
    const firstVisible = urgency.sections.find(s => s.groups.length > 0)?.groups[0];
    if (!_selectedTodoId && firstVisible && isDesktopLayout) {
      _selectedTodoId = firstVisible.groupKey;
    }
    const selectedTodo = _selectedTodoId
      ? (allGroups.find(g => g.groupKey === _selectedTodoId) || TodoStore.getById(_selectedTodoId) || null)
      : null;

    // ── P2 渲染守卫（2026-09-07 · spec §四.1/§四.2）─────────────────
    // 数据与视图参数未变 → 跳过整卡 HTML 拼装 / DOM 重建 / 事件绑定 / 异步面板重跑，
    // 现 DOM 原样保留（域折组折叠/组行选中/面板内交互状态不丢，旧事件绑定仍在）。
    // key = P0 组合复合键 comboKey（各域 token+length 指纹 + todo/member + 日期 + role）
    //   + 本卡自持交互状态（选中项 _selectedTodoId：换行选中须走重建）
    //   + issue 版本（支书 extraTopHtml「待答复收件箱/汇报时间线」依赖 IssueStore，
    //     其写口 bumpToken('issue') 见 services/governance/issues.js——保证 extraTopHtml 内容随键覆盖；
    //     命中跳过时 bindExtras/onAfterRender/extraTopHtml 不再重跑，内容仍正确）。
    const renderKey = `${comboKey}|sel=${_selectedTodoId || ''}|issue=${tokenOf('issue')}`;

    // 折叠条摘要计数（待答复等额外区块 + 未读通知）；额外区块数量由角色注入，缺省只看未读
    const extraCount = typeof extraTopCount === 'function' ? extraTopCount(ctx) : extraTopCount;
    const stripCount = (Number(extraCount) || 0) + unreadNotices.length;

    const api = {
      renderContent: () => renderContent(ctx),
      clearSelection: () => { _selectedTodoId = null; },
      selectedTodo,
    };

    /** 整卡重建（仅守卫未命中时执行；产物含 data-ws-memo="todo-shell" 标记防跨 tab 误命中） */
    const rebuild = () => {
      // 删除处理：`#1`/`D-742` 起——**硬删只留支委层**；opts.onDeleteTodo=null → 禁删；函数 → 自定义；
      // 缺省 → 支委层内置确认硬删，**非支委层不再渲染硬删**（改走下面的「作废」审批门）
      let deleteHandler = null;
      if (onDeleteTodo === null) {
        deleteHandler = null;
      } else if (typeof onDeleteTodo === 'function') {
        deleteHandler = (todo) => onDeleteTodo(todo, ctx);
      } else if (isCommittee) {
        deleteHandler = async (todo) => {
          const items = todo.items && todo.items.length ? todo.items : [todo];
          const label = items.length === 1 ? items[0].title : `${items[0].title} 等 ${items.length} 条`;
          if (!await confirmDanger({ id: 'todo-delete', title: `删除待办「${label}」`, bodyHtml: `<p class="text-sm text-gray-700">删除${items.length === 1 ? '这条待办' : `这 ${items.length} 条待办`}。<br>影响：相关人员的待办清单各少一条，源头的活动 / 通知不变。<br><b>不可恢复</b>。</p>`, confirmLabel: '删除' })) return;
          items.forEach(t => TodoStore.delete(t.id));
          showToast('success', '待办已删除');
          renderContent(ctx);
        };
      }

      // 作废处理（`#1`/`D-742`）：缺省＝支委层直接生效（confirmVoid）／其余走审批门（requestVoid）
      let voidHandler = null;
      if (onVoidTodo === null) {
        voidHandler = null;
      } else if (typeof onVoidTodo === 'function') {
        voidHandler = (todo) => onVoidTodo(todo, ctx);
      } else {
        voidHandler = (todo) => _openVoidModal(todo, { isCommittee, onDone: () => renderContent(ctx) });
      }

      const { html: listHtml, bindEvents } = renderUrgencyTodoList({
        prefix,
        sections: urgency.sections,
        selectedTodoId: _selectedTodoId,
        onSelectTodo: (todo) => {
          _selectedTodoId = todo.groupKey || todo.id;
          const selectedKey = _selectedTodoId;
          renderContent(ctx).then(() => _settleSelection(selectedKey));
        },
        onActionTodo: (todo) => {
          onAction(todo, ctx);
        },
        onDeleteTodo: deleteHandler,
        onVoidTodo: voidHandler,
        urgeStateOf,
        onUrgeTodo: typeof onUrgeTodo === 'function' ? (g) => onUrgeTodo(g, ctx) : null,
        emptyHint,
      });

      // 页顶折叠条：待答复收件箱（默认露 2 条）+ 未读通知二级折叠（数据来自 P0 组合点记忆化结果）
      const extraHtml = typeof extraTopHtml === 'function' ? extraTopHtml(ctx) : extraTopHtml;
      const unreadHtml = unreadNotices.length > 0 ? _unreadRowsHtml(unreadNotices) : '';
      const stripHtml = _todoStripHtml(extraHtml, unreadHtml, stripCount);

      const detailHtml = selectedTodo
        ? (renderDetail ? renderDetail(selectedTodo, ctx) : _renderTodoDetail(selectedTodo, ctx))
        : `
          <div class="text-center py-12 text-gray-500">
            <p class="text-sm">选择一条待办查看详情</p>
          </div>
        `;

      // 首屏顺序（todo-urgency ⑧ / ui-first-screen-order F4）：页头与页顶折叠条先于「我的待办」。
      const headerAndStripHtml = `${renderTabHeader({ title: pageTitle })}
        ${stripHtml}`;

      // 服务端派生组读取失败的可见提示（Task 9）：不得静默空页、不得写成成功；
      // 「重试」按 _retrySeq 入复合键 ⇒ 绕过组合缓存与渲染守卫重新取数。
      const hasAnyGroup = urgency.sections.some(s => s.groups.length > 0);
      const realtimeNoticeHtml = realtimeError
        ? `<div class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 mb-3 flex items-center justify-between gap-3" role="status" data-ws-todo-realtime-notice>
            <span class="text-xs text-[var(--status-warning-text)]">${escHtml(realtimeError)}${hasAnyGroup ? '，已按本地数据展示' : '，请重试'}</span>
            <button type="button" class="btn-outline btn-sm" data-ws-todo-retry>重试</button>
          </div>`
        : '';

      const listCardHtml = `
        <div class="card rounded-xl card-standard card--static">
          <div class="flex items-center justify-between mb-4">
            ${renderCardHeader({ title: `我的待办` })}
          </div>
          ${realtimeNoticeHtml}
          ${_urgencySummaryHtml(urgency.summary)}
          ${listHtml}
        </div>`;

      const detailCardHtml = `
        <div class="card rounded-xl card-standard lg:sticky lg:top-20 card--static" data-ws-todo-detail aria-live="polite">
          ${renderCardHeader({ title: detailTitle })}
          ${detailHtml}
        </div>`;

      // 详情列渲染条件（阶段一 Task 1 · 首屏单一重心）：
      //   · 窄屏只在「已选中」时渲染——未选中不出现「选择一条待办查看详情」占位，列表独占首屏；
      //   · 桌面双栏保留「列表存在但未选中」时的选择提示；列表为空则不出详情列（空态只留一处）。
      const showDetail = !!selectedTodo || (hasAnyGroup && isDesktopLayout);

      // 列顺序：源码恒为「列表 → 详情」，两种宽度都按源码顺序落位（窄屏单列 ⇒ 列表在前）。
      // `order-last` / `order-first` 是既有结构守卫（structural-round3 S1）锁定的历史类名；
      // 实际排序以 inline `order:0` 中和，避免窄屏被 order-first 拉到列表之前。
      const listColHtml = showDetail
        ? `<div class="lg:col-span-2 order-last lg:order-none" style="order:0">${listCardHtml}</div>`
        : `<div class="lg:col-span-3">${listCardHtml}</div>`;
      const detailColHtml = showDetail
        ? `<div class="lg:col-span-1 order-first lg:order-none" style="order:0">${detailCardHtml}</div>`
        : '';

      container.innerHTML = `
        ${headerAndStripHtml}
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4" data-ws-memo="todo-shell">
          ${listColHtml}
          ${detailColHtml}
        </div>
        ${_dispatchSectionHtml(role)}
      `;

      // 域折组折叠 / 组行选中 / 行动按钮 / 删除
      bindEvents(container);

      // 服务端派生组读取失败后的「重试」：序号入复合键 ⇒ 下一次渲染重新取数（不猜、不静默）
      container.querySelector('[data-ws-todo-retry]')?.addEventListener('click', () => {
        _retrySeq += 1;
        renderContent(ctx);
      });

      // 页顶折叠条：记住折叠态（默认展开；数据变化重建后保留用户折叠）
      container.querySelector('.todo-strip')?.addEventListener('toggle', (e) => {
        _stripOpen = !!e.target.open;
      });

      // 未读通知行：阅读即已读（折叠由外层 <details> 统一承担，不再有第二套展开按钮）
      container.querySelectorAll(`.${prefix}-unread-open-btn`).forEach(btn => {
        btn.addEventListener('click', () => {
          const notice = unreadNotices.find(x => x.id === btn.dataset.noticeId);
          if (!notice) return;
          // 直达通知详情页（T-234 F1 同款）；notice 页内已读自动销「通知阅读」待办
          const noticeId = notice.actionData?.noticeId || notice.sourceId || notice.id;
          window.location.href = resolveDocumentUrl('notice.html', { searchParams: { id: noticeId } });
        });
      });

      // 详情面板按钮事件（内置概要详情 / 支书 remind·seed 详情共用 detailBtnClass）
      container.querySelector(`.${detailBtnClass}`)?.addEventListener('click', () => {
        if (!_selectedTodoId) return;
        const group = allGroups.find(g => g.groupKey === _selectedTodoId);
        if (group) {
          // 组提供 detailAction → 执行真实落点；否则沿用角色 onAction（与行尾同一入口）
          if (group.detailAction && typeof group.detailAction.run === 'function') {
            group.detailAction.run(group, ctx);
            return;
          }
          onAction(group, ctx);
          return;
        }
        const todo = TodoStore.getById(_selectedTodoId);
        if (todo) onAction(todo, ctx);
      });

      // 角色扩展（handoff / 成员变更面板 / 自定义详情按钮如一键确认·逐项确认/退回 等）
      bindExtras?.(container, ctx, api);

      // 「我经办的反馈」区（2026-10-25 IA 62→45）：五台统一，本页内一段；实现单一源见上。
      _mountDispatchSection(container, role, ctx);
    };

    // 命中（返回 false）→ 整卡保留、异步面板不再重跑（其内容随 renderKey 未变而正确）
    if (!memoizeRender(container, renderKey, rebuild, { marker: '[data-ws-memo="todo-shell"]' })) {
      if (navHlId) { _navHighlightDone = true; _applyNavHighlight(container, navHlId, navMatchedGroup); }
      // 批次 540：PendingTarget 消费与重建与否无关（命中也要定位，且必须一次性清理）
      _consumePendingTarget(container, allGroups);
      return;
    }
    if (onAfterRender) await onAfterRender(container, ctx, api);
    // F03/F07：重建后定位（失败给页内可见提示；一次性消费，换 tab/重渲染不再重复）
    if (navHlId) { _navHighlightDone = true; _applyNavHighlight(container, navHlId, navMatchedGroup); }
    _consumePendingTarget(container, allGroups);
  }

  return { renderContent };
}

// ════════════════════════════════════════════════════════════════
//  作废流程（`#1` 支书 2026-10-02 三条答复 · `D-742`；本批 `D-743` 落地）
//  手续：**作废为主 · 硬删只留支委**；**责任人可作废但需报支委会**（取**甲 审批门**）。
//   · 支委层（`isCommittee`）：填原因 → `TodoStore.confirmVoid` **直接生效**（落 `voided`、留痕、出列）；
//   · 其余：填原因 → `TodoStore.requestVoid` **先不消失**、标 `voidPending`（挂「待支委会确认」胶囊）
//     ＋派生一条到支书台待办 → **支委确认后才 `voided`**（同族先例＝成员变更申请 → 确认）。
//  原因必填（无原因不得作废——这是与「完成」的分野）。
// ════════════════════════════════════════════════════════════════

/** 打开作废原因弹窗并执行（聚合组=逐条；单条=1 条）。 */
