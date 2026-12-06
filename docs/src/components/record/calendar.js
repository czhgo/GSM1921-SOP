// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  calendar.js — 日历渲染引擎（P2-7 多视图升级）
//  包含：renderCalendarByActivities, populateMonthSelector
//  视图模式：月/周/日/列表 四种切换
// ════════════════════════════════════════════════════════════════

import { getAppState, setState } from '../../core/base/state.js?v=20261120a';
import { ROLE_COLORS, getActivityColor, ACTIVITY_CATEGORY_COLORS, ACTIVITY_TYPE_LABELS, ACTIVITY_TYPE_SHORT, activityTypeTone, DASHBOARD_LIMITS } from '../../core/domain/constants.js?v=20261120a';
import { _fmtDate, _currentYearMonth, showToast } from '../../core/base/utils.js?v=20261120a';
// 2026-10-25 Task 1.3：节点缺失 / 页内失败统一走「错误卡 + 重试」单一源（tab-bar 同款）。
import { mountTabFailure } from '../shell/tab-bar.js?v=20261120a';
import { tokenOf } from '../../core/base/version-token.js?v=20261120a'; // P2 视图渲染守卫数据版本（spec §四.2）
import { filterTasksByManagementRole, activityLifecycleBadgeHtml } from './inspector.js?v=20261120a';
// 活动「已完成 / 已取消」闭环判据单一源（R7-16）：替代手写 ['completed','cancelled']
import { isActivityClosed } from '../../core/domain/domain.js?v=20261120a';
import { displayTodayDate } from '../../data/data-adapter-state.js?v=20261120a'; // 批次 704 · A9：展示口径「今天」

import { emptyStateHtml } from '../ui/empty-state.js?v=20261120a';
// 月视图格子条数上限（批次 530 · B-520-3）：条数单一源＝core/domain/constants.js::DASHBOARD_LIMITS
const MAX_DAY_ACTIVITIES = DASHBOARD_LIMITS.calendarDayActivities;
const MAX_DAY_TASKS = DASHBOARD_LIMITS.calendarDayTasks;
// ── 固定语义色 tone（不随主题）──
// 2026-10-24 批次 508：活动类别色改由单一源 activityTypeTone 判定——
//   主题党日（scenarioId=theme-party）→ gold；其余类别（三会一课等）→ party-red；无 type → neutral。
// 原实现「任意其它 scenarioId 一律 danger」会把除主题党日外的所有活动都涂成危险红，
//   与「三会一课=党建红、主题党日=党徽金」的类别语义不符（danger 仅用于错误/危险语义）。
const _activityTone = (act) => {
  const sid = act && act.scenarioId;
  if (sid === 'theme-party') return 'gold';
  return (act && act.type) ? activityTypeTone(act.type) : 'neutral';
};
// 角色色 → 固定 tone（与 ROLE_COLORS 同族；见 DESIGN_SYSTEM §2.8 角色识别层）
// 2026-10-24 批次 508：本表是**角色/任务** tone，与活动类别无关，其中的 danger 保持不变。
const _ROLE_TONE = {
  'deputy-secretary': 'danger', secretary: 'danger', leader: 'green',
  commissioner: 'amber', 'disc-commissioner': 'amber', 'org-commissioner': 'cyan', organizer: 'cyan',
  'prop-commissioner': 'info', deep: 'purple', initiator: 'purple', participant: 'neutral', all: 'cyan',
};
const _roleTone = (role) => _ROLE_TONE[role] || 'neutral';
// 圆点仍用实色提亮变量（--acc-dot-dark 只管圆点背景，不属于固定语义色标记）
const _accDot = (c) => `--acc-dot-dark:${c.textDark};`;

const VIEW_LABELS = { month: '月', week: '周', day: '日', list: '列表' };

// 响应式：窗口宽度变化时重新渲染日历
// 注意：首页使用紧凑渲染器（renderCalendarForDashboard），resize 时必须复用，否则会被 8rem 高格子覆盖（支书 2026-08-01 发现）。
// P1（2026-09-07）：typeof 守卫使本模块可在 node 直导（等价测试 import 纯分组 helper）
let _resizeTimer = null;
if (typeof window !== 'undefined') {
window.addEventListener('resize', () => {
  clearTimeout(_resizeTimer);
  _resizeTimer = setTimeout(() => {
    const appState = getAppState();
    if (!appState) return;
    const view = appState.calendarView || 'month';
    if (view !== 'month') return;
    const month = appState.displayMonth || _currentYearMonth(displayTodayDate());
    if (document.getElementById('activity-calendar-view')) {
      renderCalendarForDashboard(appState, month);
    } else {
      renderCalendarByActivities(appState, month);
    }
  }, 250);
});
}

// ════════════════════════════════════════════════════════════════
//  P1（2026-09-07 · spec §三.2）：按 date 一次分组的「日索引」
//  月/周/紧凑视图渲染前建一次（O(A+T)），逐格 O(1) 取——
//  消除「31 格 × 全量 activeActivities.filter(a.date===k)」与逐格
//  tasks.filter(!t.date && activityId∈当日) 的 O(D·A) 嵌套；hover 复用本索引。
//  等价性：与逐格扫描同数据同结果集合——
//   - acts：date → 当日活动数组（保持原数组序；无 date 活动不入桶，
//     与原 filter(a.date===k) 一致）；
//   - viaTasksByDate：date → 无 date 但 activityId 属该日活动的任务数组
//     （单遍保序入桶，等于原 tasks.filter(!t.date && activityId ∈ 当日活动 id 集)）。
//  纯函数（无 DOM）→ 导出供 server/test/perf-index-equivalence 等价断言。
//  @param {Array} activeActivities 非归档活动数组（调用方已过滤）
//  @param {Array} tasks 任务数组
//  @returns {{ acts: Map<string,Array>, viaTasksByDate: Map<string,Array> }}
export function buildCalendarDayIndex(activeActivities, tasks) {
  const acts = new Map();
  for (const a of activeActivities || []) {
    if (!a || typeof a.date !== 'string' || !a.date) continue;
    const k = a.date;
    if (!acts.has(k)) acts.set(k, []);
    acts.get(k).push(a);
  }
  const actDateById = new Map();
  for (const a of activeActivities || []) {
    if (a && a.id && typeof a.date === 'string' && a.date) actDateById.set(a.id, a.date);
  }
  const viaTasksByDate = new Map();
  for (const t of tasks || []) {
    if (!t || t.date || !t.activityId) continue; // 仅无 date 任务经其活动落日桶
    const ad = actDateById.get(t.activityId);
    if (!ad) continue;
    if (!viaTasksByDate.has(ad)) viaTasksByDate.set(ad, []);
    viaTasksByDate.get(ad).push(t);
  }
  return { acts, viaTasksByDate };
}

// ════════════════════════════════════════════════════════════════
//  P2（2026-09-07 · spec §四.2）：视图渲染结果缓存（月/周/日/list/首页紧凑月）
//  key 覆盖影响格网的一切版本：
//   - 月份/日期范围（month：月/list 标题与区间；周/日经 sel=selectedDate 表达基准，
//     导航 prev/next 均改 selectedDate → 键变重建）
//   - view（calendarView 视图模式）+ viewType/managementRole（格内容角色口径）
//   - selectedActivityId（周视图 _renderCellContent 任务聚焦）+ selectedDate（选中格高亮）
//   - 当天 day（今日格高亮跨日刷新）+ isMobile mob（移动/桌面布局分支）
//   - activities 数据版本：tokenOf('activity') + activeActivities.length
//     （活动写口 bump；归档软删不改 length 的禁改直写路径由 length+token 惯例兜底，
//     与 P0 服务层缓存同一失效模型）
//   - tasks 内容签名（task 写口无 token、updateTask 不改 length → 逐条指纹兜底：
//     id/date/activityId/status/executor，任务格/日视图内容即时正确）
//  命中 → calendarGridNeedsRebuild 返回 false，调用方保留现格网（已绑 hover/点击/nav
//  事件均在，DOM 不重建）；数据/切月/切视图任一变化 → 重建（与 buildCalendarDayIndex
//  P1 分组配合——命中时连分组与整格拼装都省）。
//  纯函数（无 DOM 顶导）→ 导出供 server/test/perf-render-guard 直测。
export function calendarMemoKey(state, month, activeActivities, tasks) {
  const st = state || {};
  const isMobile = typeof window !== 'undefined' ? (window.innerWidth < 768 ? 1 : 0) : 0;
  const taskSig = (tasks || []).map(t =>
    `${(t && t.id) || ''}|${(t && t.date) || ''}|${(t && t.activityId) || ''}|${(t && t.status) || ''}|${(t && t.executor) || ''}`
  ).join('~');
  return [
    `view=${st.calendarView || 'month'}`,
    `month=${month || ''}`,
    `sel=${st.selectedDate || ''}`,
    `actSel=${st.selectedActivityId || ''}`,
    `vt=${st.viewType || ''}`,
    `mr=${st.managementRole || ''}`,
    `mob=${isMobile}`,
    `day=${_fmtDate(new Date())}`,
    `act=${tokenOf('activity')}+${(activeActivities || []).length}`,
    `task=${taskSig}`,
  ].join('|');
}

/** 格网是否需要重建：false=键命中且格网有内容 → 跳过重建（保留现 DOM） */
export function calendarGridNeedsRebuild(grid, memoKey) {
  return !(grid && grid.dataset && grid.dataset.memoKey === memoKey && grid.firstElementChild);
}

// ════════════════════════════════════════════════════════════════
//  主渲染入口 — 根据 calendarView 分发到对应视图
// ════════════════════════════════════════════════════════════════

/**
 * R4-F07：日历空态 / 图例槽兜底——调用方骨架未必同时提供 `#cal-main-empty` 与 `#legend-items`，
 * 渲染器在缺失时就地补建，避免「有活动却无图例」或「无活动却整块空白」。
 */
function _ensureCalendarSlots(grid) {
  let empty = document.getElementById('cal-main-empty');
  if (!empty && grid?.parentNode) {
    empty = document.createElement('div');
    empty.id = 'cal-main-empty';
    empty.className = 'hidden';
    empty.innerHTML = emptyStateHtml({ text: '本月暂无活动', variant: 'panel' });
    grid.parentNode.insertBefore(empty, grid);
  }
  let legend = document.getElementById('calendar-legend');
  if (!legend && grid?.parentNode) {
    legend = document.createElement('div');
    legend.id = 'calendar-legend';
    legend.className = 'mt-3';
    grid.parentNode.insertBefore(legend, grid.nextSibling);
  }
  let items = document.getElementById('legend-items');
  if (!items && legend) {
    items = document.createElement('div');
    items.id = 'legend-items';
    items.className = 'flex flex-wrap items-center gap-3';
    legend.appendChild(items);
  }
  return { empty, legend, items };
}

export function renderCalendarByActivities(state, targetMonth) {
  const grid  = document.getElementById('cal-main-grid');
  // 2026-10-25 Task 1.3：日历容器缺失时**不再静默 return**——在日历分区内落错误卡 + 重试；
  //   分区也不可用时退到 toast（不能只剩 console / unhandledrejection）。
  if (!grid) {
    const host = document.getElementById('calendar-view-section');
    const shown = mountTabFailure(host, {
      message: '日历加载失败，重试',
      onRetry: () => renderCalendarByActivities(getAppState() || {}, targetMonth),
    });
    if (!shown) showToast('error', '日历加载失败，请重试');
    // 2026-11-02 批次 526：无日历宿主是「本页未挂载日历」，不是异常；不再写 console.error
    //   （活动动态等复用页因此产生 F8 P1 噪声）。
    return;
  }
  const { empty } = _ensureCalendarSlots(grid);

  const { activities: rawActivities, tasks: rawTasks, viewType, managementRole, viewArchived, calendarView } = state || {};
  const activities = rawActivities || [];
  const tasks = rawTasks || [];
  const view = calendarView || 'month';

  const activeActivities = activities.filter(a => !a.archived);
  const month = targetMonth || _currentYearMonth(displayTodayDate());

  if (activeActivities.length === 0) {
    grid.classList.add('hidden');
    if (empty) empty.classList.remove('hidden');
    const legend = document.getElementById('calendar-legend');
    if (legend) legend.classList.add('hidden');
    return;
  }

  // P2（2026-09-07 · spec §四.2）：视图渲染守卫——月份/日期范围 + view + activities 数据版本
  // 未变 → 保留现格网（已绑 hover/点击/周·日导航事件均在，用户交互态不丢），跳过整格
  // HTML 拼装与 DOM 重建；切月/切视图/数据变化才重建。与 buildCalendarDayIndex（P1）配合。
  const memoKey = calendarMemoKey(state, month, activeActivities, tasks);
  if (!calendarGridNeedsRebuild(grid, memoKey)) return;
  grid.dataset.memoKey = memoKey;

  _renderLegend(activeActivities);
  _renderViewSwitcher(view);

  if (empty) empty.classList.add('hidden');
  grid.classList.remove('hidden');

  switch (view) {
    case 'week':  _renderWeekView(grid, activeActivities, tasks, month, state); break;
    case 'day':   _renderDayView(grid, activeActivities, tasks, month, state); break;
    case 'list':  _renderListView(grid, activeActivities, tasks, month, state); break;
    default:      _renderMonthView(grid, activeActivities, tasks, month, state); break;
  }
}

// ════════════════════════════════════════════════════════════════
//  视图切换器
// ════════════════════════════════════════════════════════════════
function _renderViewSwitcher(currentView) {
  let switcher = document.getElementById('cal-view-switcher');
  if (!switcher) {
    const grid = document.getElementById('cal-main-grid');
    if (!grid) return;
    switcher = document.createElement('div');
    switcher.id = 'cal-view-switcher';
    switcher.style.marginBottom = '12px'; // fallback（无工具行槽，如活动查看页）保持与格网间距
    grid.parentNode.insertBefore(switcher, grid);
  }

  // 支书 2026-09-07：视图切换与月份选择器并排（calendar-tab 已把两者放同一工具行）；
  // 无槽时（fallback，如首页紧凑月）仍插到网格前。
  // 2026-10-25 Task 4（同屏纵向一致）：分段控件只走 `.btn-tab`（32px / 13px）＋ `.active`
  //   单一源，不再在本行手写 padding / 圆角 / 边框与两套选中色。
  switcher.innerHTML = `
    <div class="flex items-center gap-1.5">
      ${Object.entries(VIEW_LABELS).map(([key, label]) => `
        <button class="btn-tab cal-view-btn${key === currentView ? ' active' : ''}" data-view="${key}">${label}</button>
      `).join('')}
    </div>
  `;

  switcher.querySelectorAll('.cal-view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setState({ calendarView: btn.dataset.view });
      const appState = getAppState();
      renderCalendarByActivities(appState, appState.displayMonth || _currentYearMonth(displayTodayDate()));
    });
  });
}

// ════════════════════════════════════════════════════════════════
//  月视图 — 保持原有实现
// ════════════════════════════════════════════════════════════════
function _renderMonthView(grid, activeActivities, tasks, month, state) {
  const { viewType, managementRole } = state || {};
  const now = displayTodayDate();
  const [y, m] = month.split('-').map(Number);
  const todayKey = _fmtDate(now);
  const MN = ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
  const DN = ['一','二','三','四','五','六','日'];

  const isMobile = window.innerWidth < 768;

  // P1：月视图渲染前按 date 一次分组（date → 当日 activities/viaTasks Map；逐格 O(1) 取，
  // 消除 31 格 × 全量 filter 与逐格 tasks.filter；hover 复用本索引）
  const dayIndex = buildCalendarDayIndex(activeActivities, tasks);
  const { acts, viaTasksByDate } = dayIndex;

  const tasksByDate = {};
  tasks.forEach(t => {
    if (t.date && typeof t.date === 'string' && t.date.startsWith(month)) {
      if (!tasksByDate[t.date]) tasksByDate[t.date] = [];
      tasksByDate[t.date].push(t);
    }
  });

  const rawFirst = new Date(y, m - 1, 1).getDay();
  const firstDow = (rawFirst + 6) % 7;
  const daysInMonth = new Date(y, m, 0).getDate();

  // 2026-10-27 Task 2（阶段一 · 日历键盘模型）：容器 role=grid、按周切 role=row，
  //   行用 display:contents 保持原 7 列网格布局不变；日期格仍是 role=gridcell。
  const dayCells = [];
  for (let i = 0; i < firstDow; i++) {
    dayCells.push('<div class="cal-cell-large cal-cell-compact" aria-hidden="true" style="background:transparent;border-color:transparent;"></div>');
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const k = `${month}-${String(day).padStart(2, '0')}`;
    const isT = k === todayKey;
    const dayActs = acts.get(k) || [];
    const ct = tasksByDate[k] || [];
    const viaTasks = viaTasksByDate.get(k) || [];
    const hasActivity = dayActs.length > 0;
    let cls = isMobile ? 'cal-cell-mobile' : 'cal-cell-large cal-cell-compact';
    if (ct.length > 0 || hasActivity) cls += ' has-tasks';
    if (isT) cls += ' is-today';

    let cellHtml = `<div class="${cls}" data-date="${k}" tabindex="0" role="gridcell">`;
    cellHtml += `<div class=" ${isMobile ? 'text-xs' : 'text-[12px]'} font-semibold mb-1 ${isT ? 'text-red-700' : 'text-gray-600'}">${day}</div>`;
    if (isMobile) {
      cellHtml += _renderMobileDots(dayActs, ct, hasActivity, viaTasks, state);
    } else {
      cellHtml += _renderCompactCellContent(k, dayActs, ct, viaTasks, state);
    }
    cellHtml += '</div>';
    dayCells.push(cellHtml);
  }

  let html = `<div class="mb-6">`;
  html += `<div class=" text-sm font-bold text-gray-700 mb-3 pb-2 border-b border-gray-100">${y}年 ${MN[m - 1]}</div>`;
  html += `<div class="${isMobile ? 'cal-mobile-grid' : ''}" role="grid" aria-label="${y}年${m}月活动日历" style="display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:auto;gap:2px;">`;
  html += `<div role="row" style="display:contents;">`;
  DN.forEach(d => { html += `<div role="columnheader" class=" text-[12px] text-gray-500 text-center pb-1.5 font-semibold">${d}</div>`; });
  html += `</div>`;
  for (let i = 0; i < dayCells.length; i += 7) {
    html += `<div role="row" style="display:contents;">${dayCells.slice(i, i + 7).join('')}</div>`;
  }
  html += '</div></div>';
  grid.innerHTML = html;
  _bindCalendarRoving(grid);

  if (isMobile) {
    _bindMobileCellClicks(grid, activeActivities, tasks, month, state);
  } else {
    _bindCellClicks(grid);
    _bindHoverPreview(grid, dayIndex);
  }
}

// ════════════════════════════════════════════════════════════════
//  月视图格子内容（紧凑方形格：简写常驻 + 最多 3 条活动标签）
//  2026-08-01 统一全站月视图基线：方形格 + 简写 + hover 浮窗
// ════════════════════════════════════════════════════════════════
function _renderCompactCellContent(dateKey, dayActs, ct, viaTasks, state) {
  const { managementRole } = state || {};
  let html = '';
  dayActs.slice(0, MAX_DAY_ACTIVITIES).forEach(act => {
    const color = getActivityColor(act);
    const shortLabel = ACTIVITY_TYPE_SHORT[act.scenarioId] || ACTIVITY_TYPE_SHORT[act.type] || (act.type ? act.type.slice(0, 2) : '活动');
    html += `<div class="cal-activity-tag cal-activity-item tint-fill tint-fill--outline cursor-pointer transition-colors" data-tone="${_activityTone(act)}" data-act-id="${act.id || ''}" data-date="${dateKey}" tabindex="0" role="button" aria-label="查看活动：${act.title || ''}" title="${act.title || ''}">` +
            `<span class="cal-activity-dot" style="${_accDot(color)}background:${color.text};"></span>` +
            `<span>${shortLabel}</span></div>`;
  });
  if (dayActs.length > MAX_DAY_ACTIVITIES) html += `<div class=" text-xs text-gray-500 text-center mt-0.5">+${dayActs.length - MAX_DAY_ACTIVITIES} 项</div>`;
  // 无活动时才显示任务标签（紧凑，最多 2 条，避免挤爆方形格）
  if (dayActs.length === 0) {
    // P1：viaTasks 已由日索引预分组（等价原 tasks.filter(!t.date && activityId∈当日)）
    const allDayTasks = [...ct, ...viaTasks];
    const filteredTasks = filterTasksByManagementRole(allDayTasks, managementRole);
    filteredTasks.slice(0, MAX_DAY_TASKS).forEach(t => {
      const c = ROLE_COLORS[t.executor] || ROLE_COLORS.all;
      html += `<div class="cal-task-tag tint-fill tint-fill--outline" data-tone="${_roleTone(t.executor)}"><span class="task-dot" style="${_accDot(c)}background:${c.text};"></span><span class="truncate">${t.title}</span></div>`;
    });
  }
  return html;
}

// ════════════════════════════════════════════════════════════════
//  周视图 — 显示当前选中日期所在周
// ════════════════════════════════════════════════════════════════
function _renderWeekView(grid, activeActivities, tasks, month, state) {
  const { viewType, managementRole, selectedDate } = state || {};
  const now = displayTodayDate();
  const todayKey = _fmtDate(now);
  const DN = ['周一','周二','周三','周四','周五','周六','周日'];

  // 确定基准日期
  const refDate = selectedDate ? new Date(selectedDate) : now;
  const refDow = (refDate.getDay() + 6) % 7; // 0=周一
  const weekStart = new Date(refDate);
  weekStart.setDate(refDate.getDate() - refDow);

  const tasksByDate = {};
  tasks.forEach(t => {
    if (t.date) {
      if (!tasksByDate[t.date]) tasksByDate[t.date] = [];
      tasksByDate[t.date].push(t);
    }
  });

  // P1：周视图按 date 一次分组（7 格 × 全量 filter → 查表 O(1)）
  const { acts, viaTasksByDate } = buildCalendarDayIndex(activeActivities, tasks);

  let html = `<div class="mb-6">`;
  html += `<div class="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">`;
  html += `<span class=" text-sm font-bold text-gray-700">${weekStart.getFullYear()}年 第${_getWeekNumber(weekStart)}周</span>`;
  // UI-A（2026-09-07）：成对导航连体按钮回退圆角档（保留 h-8 同高、中缝 1px；rounded-l/r-full→lg）
  html += `<div class="inline-flex items-center">`;
  html += `<button id="cal-week-prev" class="btn-outline btn-sm rounded-l-lg">上一周</button>`;
  html += `<button id="cal-week-next" class="btn-outline btn-sm rounded-r-lg">下一周</button>`;
  html += `</div></div>`;

  html += `<div role="grid" aria-label="周视图活动日历" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;">`;
  html += `<div role="row" style="display:contents;">`;
  DN.forEach(d => { html += `<div role="columnheader" class=" text-[12px] text-gray-500 text-center pb-1 font-semibold">${d}</div>`; });
  html += `</div><div role="row" style="display:contents;">`;

  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const k = _fmtDate(d);
    const isT = k === todayKey;
    const dayActs = acts.get(k) || [];
    const ct = tasksByDate[k] || [];
    const viaTasks = viaTasksByDate.get(k) || [];
    const hasActivity = dayActs.length > 0;
    let cls = 'cal-cell-large';
    if (ct.length > 0 || hasActivity) cls += ' has-tasks';
    if (isT) cls += ' is-today';
    if (k === selectedDate) cls += ' selected';

    html += `<div class="${cls}" data-date="${k}" tabindex="0" role="gridcell" style="min-height:8rem;">`;
    html += `<div class=" text-[12px] font-semibold mb-1 ${isT ? 'text-red-700' : 'text-gray-600'}">${d.getDate()}</div>`;
    html += _renderCellContent(k, dayActs, ct, hasActivity, viaTasks, state, 8);
    html += '</div>';
  }
  html += `</div></div></div>`;
  grid.innerHTML = html;
  _bindCalendarRoving(grid);

  _bindCellClicks(grid);

  // 周导航
  document.getElementById('cal-week-prev')?.addEventListener('click', () => {
    const prevWeek = new Date(weekStart);
    prevWeek.setDate(prevWeek.getDate() - 7);
    setState({ selectedDate: _fmtDate(prevWeek), displayMonth: _fmtDate(prevWeek).slice(0, 7) });
    renderCalendarByActivities(getAppState(), getAppState().displayMonth);
  });
  document.getElementById('cal-week-next')?.addEventListener('click', () => {
    const nextWeek = new Date(weekStart);
    nextWeek.setDate(nextWeek.getDate() + 7);
    setState({ selectedDate: _fmtDate(nextWeek), displayMonth: _fmtDate(nextWeek).slice(0, 7) });
    renderCalendarByActivities(getAppState(), getAppState().displayMonth);
  });
}

// ════════════════════════════════════════════════════════════════
//  日视图 — 时间轴 + 任务卡片
// ════════════════════════════════════════════════════════════════
function _renderDayView(grid, activeActivities, tasks, month, state) {
  const { selectedDate } = state || {};
  const now = displayTodayDate();
  const todayKey = _fmtDate(now);
  const targetDate = selectedDate || todayKey;
  const d = new Date(targetDate);
  const WEEKDAY = ['日','一','二','三','四','五','六'];

  const dayActivities = activeActivities.filter(a => a.date === targetDate);
  const dayTasks = tasks.filter(t => t.date === targetDate);
  const dayActIds = new Set(dayActivities.map(a => a.id));
  const indirectTasks = tasks.filter(t => !t.date && t.activityId && dayActIds.has(t.activityId));
  const allTasks = [...dayTasks, ...indirectTasks];

  let html = `<div class="mb-6">`;
  html += `<div class="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">`;
  html += `<span class=" text-sm font-bold text-gray-700">${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日 周${WEEKDAY[d.getDay()]}</span>`;
  // UI-A（2026-09-07）：成对导航连体按钮回退圆角档（保留 h-8 同高、中缝 1px；rounded-l/r-full→lg）
  html += `<div class="inline-flex items-center">`;
  html += `<button id="cal-day-prev" class="btn-outline btn-sm rounded-l-lg">前一天</button>`;
  html += `<button id="cal-day-next" class="btn-outline btn-sm rounded-r-lg">后一天</button>`;
  html += `</div></div>`;

  if (dayActivities.length === 0 && allTasks.length === 0) {
    html += emptyStateHtml({ text: "当日暂无活动或任务", variant: 'panel' });
  } else {
    // 活动卡片
    if (dayActivities.length > 0) {
      html += `<div class="mb-4"><div class="text-xs font-bold text-gray-500 mb-2">活动 (${dayActivities.length})</div>`;
      dayActivities.forEach(act => {
        const color = getActivityColor(act);
        html += `<div class="p-3 rounded-xl mb-2 tint-section tint-section--outlined" data-tone="${_activityTone(act)}">`;
        html += `<div class="flex items-center gap-2 mb-1"><span class="cal-activity-dot" style="${_accDot(color)}background:${color.text};"></span><span class="text-sm font-medium">${act.title || '未命名'}</span></div>`;
        html += `<div class="text-xs text-gray-500">${act.type || ''} ${act.location ? '· ' + act.location : ''}</div>`;
        html += `</div>`;
      });
      html += `</div>`;
    }

    // 任务卡片
    if (allTasks.length > 0) {
      html += `<div><div class="text-xs font-bold text-gray-500 mb-2">任务 (${allTasks.length})</div>`;
      allTasks.forEach(t => {
        const c = ROLE_COLORS[t.executor] || ROLE_COLORS.all;
        html += `<div class="p-3 rounded-xl mb-2 tint-section tint-section--outlined" data-tone="${_roleTone(t.executor)}">`;
        html += `<div class="flex items-center gap-2"><span class="task-dot" style="${_accDot(c)}background:${c.text};"></span><span class="text-sm font-medium">${t.title}</span></div>`;
        if (t.desc) html += `<div class="text-xs text-gray-500 mt-1">${t.desc}</div>`;
        html += `</div>`;
      });
      html += `</div>`;
    }
  }
  html += `</div>`;
  grid.innerHTML = html;

  // 日导航
  document.getElementById('cal-day-prev')?.addEventListener('click', () => {
    const prev = new Date(d);
    prev.setDate(prev.getDate() - 1);
    const prevKey = _fmtDate(prev);
    setState({ selectedDate: prevKey, displayMonth: prevKey.slice(0, 7) });
    renderCalendarByActivities(getAppState(), getAppState().displayMonth);
  });
  document.getElementById('cal-day-next')?.addEventListener('click', () => {
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const nextKey = _fmtDate(next);
    setState({ selectedDate: nextKey, displayMonth: nextKey.slice(0, 7) });
    renderCalendarByActivities(getAppState(), getAppState().displayMonth);
  });
}

// ════════════════════════════════════════════════════════════════
//  列表视图 — 日期降序，活动+任务混合列表
// ════════════════════════════════════════════════════════════════
function _renderListView(grid, activeActivities, tasks, month, state) {
  const [y, m] = month.split('-').map(Number);
  const monthActivities = activeActivities.filter(a => typeof a.date === 'string' && a.date.startsWith(month));
  // T223 排序统一：跨日按 date 降序（新者在前）；同日内未完成在上、已完成在下
  monthActivities.sort((a, b) => {
    if (a.date !== b.date) return (b.date || '').localeCompare(a.date || '');
    const aDone = isActivityClosed(a);
    const bDone = isActivityClosed(b);
    if (aDone !== bDone) return aDone ? 1 : -1;
    return 0;
  });

  let html = `<div class="mb-6">`;
  html += `<div class=" text-sm font-bold text-gray-700 mb-3 pb-2 border-b border-gray-100">${y}年${m}月 活动列表</div>`;

  if (monthActivities.length === 0) {
    html += emptyStateHtml({ text: '本月无活动', variant: 'panel' });
  } else {
    let lastDate = '';
    monthActivities.forEach(act => {
      if (act.date !== lastDate) {
        lastDate = act.date;
        const d = new Date(act.date);
        const WEEKDAY = ['日','一','二','三','四','五','六'];
        html += `<div class=" text-xs font-bold text-gray-500 mt-3 mb-1.5 pb-1 border-b border-gray-100">${d.getMonth()+1}月${d.getDate()}日 周${WEEKDAY[d.getDay()]}</div>`;
      }
      const color = getActivityColor(act);
      html += `<div class="flex items-center gap-2 p-2.5 rounded-lg hover:bg-[var(--surface-hover)] active:bg-[var(--surface-active)] cursor-pointer cal-list-item" role="button" tabindex="0" data-act-id="${act.id}" data-date="${act.date}">`;
      html += `<span class="cal-activity-dot" style="${_accDot(color)}background:${color.text};"></span>`;
      html += `<div class="flex-1 min-w-0">`;
      html += `<div class="text-sm font-medium text-gray-800 truncate">${act.title || '未命名'}</div>`;
      html += `<div class="text-xs text-gray-500">${act.type || ''} ${act.location ? '· ' + act.location : ''}</div>`;
      html += `</div>`;
      // 活动状态徽章：单一源 = 生命周期展示态（草稿/已发布/进行中/待归档/已执行/已归档/已取消）
      // 2026-09-13 收敛：原为本地二档「已发布/草稿」，与 DATA_MODEL §2.1「全站徽章统一」不符
      html += activityLifecycleBadgeHtml(act, getAppState()?.tasks || []);
      html += `</div>`;
    });
  }
  html += `</div>`;
  grid.innerHTML = html;

  // 列表项点击：进入该活动详情
  grid.querySelectorAll('.cal-list-item').forEach(item => {
    item.addEventListener('click', () => {
      setState({ selectedDate: item.dataset.date, selectedActivityId: item.dataset.actId, viewMode: 'detail' });
    });
  });
}

// ════════════════════════════════════════════════════════════════
//  共享工具函数
// ════════════════════════════════════════════════════════════════

function _renderCellContent(dateKey, dayActs, ct, hasActivity, viaTasks, state, maxItems = 4) {
  const { viewType, managementRole } = state || {};
  let html = '';

  if (viewType === 'participant') {
    dayActs.slice(0, maxItems).forEach(act => {
      const color = getActivityColor(act);
      html += `<div class="cal-activity-tag cal-activity-item tint-fill tint-fill--outline cursor-pointer transition-colors" data-tone="${_activityTone(act)}" data-act-id="${act.id || ''}" data-date="${dateKey}" tabindex="0" role="button" aria-label="查看活动：${act.title || ''}" title="${act.title || ''}">` +
              `<span class="cal-activity-dot" style="${_accDot(color)}background:${color.text};"></span>` +
              `<span class="truncate">${act.title || ''}</span></div>`;
    });
    if (dayActs.length > maxItems) html += `<div class=" text-xs text-gray-500 text-center mt-0.5">+${dayActs.length - maxItems} 项活动</div>`;
  } else {
    // 非参与者模式：先渲染活动条目（可点击进入详情）
    if (dayActs.length > 0) {
      dayActs.slice(0, maxItems).forEach(act => {
        const color = getActivityColor(act);
        html += `<div class="cal-activity-tag cal-activity-item tint-fill tint-fill--outline cursor-pointer transition-colors" data-tone="${_activityTone(act)}" data-act-id="${act.id || ''}" data-date="${dateKey}" tabindex="0" role="button" aria-label="查看活动：${act.title || ''}" title="${act.title || ''}">` +
                `<span class="cal-activity-dot" style="${_accDot(color)}background:${color.text};"></span>` +
                `<span class="truncate">${act.title || ''}</span></div>`;
      });
      if (dayActs.length > maxItems) html += `<div class=" text-xs text-gray-500 text-center mt-0.5">+${dayActs.length - maxItems} 项活动</div>`;
    } else if (hasActivity) {
      // 仅有活动标记但无具体活动条目时，保留原角色点指示
      // R2-13（2026-10-20）：活动不再有 executor 字段；颜色按**活动类型**取（getActivityColor），
      //   原 `a.executor` 是 personId，拿去查角色色板只会恒落默认色。
      const dateActRoles = [...new Set(dayActs.map((a) => a.type || 'all'))];
      const sortedRoles = dateActRoles.length ? dateActRoles : ['all'];
      html += '<div style="display:flex;gap:2px;justify-content:center;margin:2px 0;">';
      sortedRoles.forEach((type) => {
        const c = getActivityColor({ type });
        html += `<div style="--acc-dot-dark:${c.textDark};width:6px;height:6px;border-radius:50%;background:${c.text};flex-shrink:0;"></div>`;
      });
      html += '</div>';
    }
    // P1：viaTasks 已由日索引预分组（等价原 tasks.filter(!t.date && activityId∈当日)）
    const dayTasksDirect = ct;
    const allDayTasks = [...dayTasksDirect, ...viaTasks];
    const filteredTasks = filterTasksByManagementRole(allDayTasks, managementRole);
    const focusedTasks = state.selectedActivityId
      ? filteredTasks.filter(t => t.activityId === state.selectedActivityId)
      : filteredTasks;
    focusedTasks.slice(0, maxItems).forEach(t => {
      const c = ROLE_COLORS[t.executor] || ROLE_COLORS.all;
      html += `<div class="cal-task-tag tint-fill tint-fill--outline" data-tone="${_roleTone(t.executor)}">` +
              `<span class="task-dot" style="${_accDot(c)}background:${c.text};"></span>` +
              `<span class="truncate">${t.title}</span></div>`;
    });
    if (focusedTasks.length > maxItems) html += `<div class=" text-xs text-gray-500 mt-0.5">+${focusedTasks.length - maxItems} 项任务</div>`;
  }
  return html;
}

/**
 * 2026-10-27 Task 2（阶段一 · 日历键盘模型）：`role=grid` 的 roving tabindex。
 *   · 整张网格只有 1 个 Tab 停点：当前日（今天不在本视图时退首格）tabindex=0，其余 -1；
 *   · 方向键按「日期 ±1 / ±7」移动，Home/End 到本周周一/周日；Enter/Space 仍由
 *     `_bindDateCellKeys` 走 click（打开活动/当日详情）——两套处理器互不覆盖；
 *   · 格内活动条自身 tabindex=0，保留独立停点，不被本函数修改。
 */
function _applyCalendarRoving(grid) {
  const cells = [...grid.querySelectorAll('[data-date][role="gridcell"]')];
  if (!cells.length) return;
  const initial = cells.find(c => c.classList.contains('is-today')) || cells[0];
  cells.forEach(c => c.setAttribute('tabindex', c === initial ? '0' : '-1'));
}

function _bindCalendarRoving(grid) {
  _applyCalendarRoving(grid);
  // grid 容器本身不随 innerHTML 重建，键位监听只绑一次（格子在每次按键时现取）。
  if (grid.dataset.calRovingBound === '1') return;
  grid.dataset.calRovingBound = '1';
  grid.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    const cell = e.target;
    if (!cell || cell.getAttribute?.('role') !== 'gridcell' || !cell.dataset?.date) return; // 活动条自行处理
    e.preventDefault();
    const [y, mo, day] = cell.dataset.date.split('-').map(Number);
    let delta;
    if (e.key === 'ArrowLeft') delta = -1;
    else if (e.key === 'ArrowRight') delta = 1;
    else if (e.key === 'ArrowUp') delta = -7;
    else if (e.key === 'ArrowDown') delta = 7;
    else {
      const dow = (new Date(y, mo - 1, day).getDay() + 6) % 7; // 0=周一（与表头 DN 一致）
      delta = e.key === 'Home' ? -dow : 6 - dow;
    }
    const target = grid.querySelector(`[data-date="${_fmtDate(new Date(y, mo - 1, day + delta))}"]`);
    if (!target) return; // 越出当前视图范围：不移动
    grid.querySelectorAll('[data-date][role="gridcell"]').forEach(c => c.setAttribute('tabindex', c === target ? '0' : '-1'));
    target.focus();
  });
}

/** R3-F03/B01：日期格键盘选中（Enter/Space 与点击完全等价；不拦截格内活动条目的键盘事件）。
 *  R3-11：统一走 `cell.click()` —— 桌面与移动端同一绑定（移动端还要打开当日详情面板）。
 *  2026-10-28 回归：空白日期格同样绑定——鼠标与键盘都必须能进「列表视图 + 带日期新建」。 */
function _bindDateCellKeys(grid) {
  grid.querySelectorAll('[data-date][role="gridcell"]').forEach(cell => {
    if (cell.dataset.calDateKeyBound) return;
    cell.dataset.calDateKeyBound = '1';
    cell.addEventListener('keydown', (e) => {
      if (e.target !== cell) return; // 活动条目自行处理
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      e.preventDefault();
      cell.click();
    });
  });
}

function _bindCellClicks(grid, mode) {
  // 单元格空白处点击（选中日期，显示该日列表）
  // R3-11（2026-10-20）：原先只绑 `has-tasks` ⇒ 空日期有 tabindex、键盘 Enter 能选，
  //   鼠标却点不动（同一格子两套行为）。日期格一律绑定，空日在右栏给「新建活动（带日期）」出口。
  // 2026-10-28 回归：批次 519 曾按「无内容即不可点」收成 `.has-tasks`，连带移除了这个入口；
  //   现恢复全量绑定，并由 CSS 让空白格显式可点（cursor + hover/active）。
  grid.querySelectorAll('.cal-cell-large[data-date]').forEach(cell => {
    cell.addEventListener('click', (e) => {
      // 如果点击的是活动条目，不触发单元格选中（由活动条目独立处理）
      if (e.target.closest('.cal-activity-item')) return;
      grid.querySelectorAll('.cal-cell-large.selected').forEach(c => c.classList.remove('selected'));
      cell.classList.add('selected');
      setState({ selectedDate: cell.dataset.date, viewMode: 'list', selectedActivityId: null });
    });
  });
  // 活动条目独立 click：直接进入该活动详情（取消"先选日、再选活动"两步）
  // J3（2026-08-08）：首页（dashboard 模式）不绑定独立 handler——
  // 事件冒泡到 main-entry.js 首页委托跳转对应工作台直达活动；工作台场景保持 setState 详情。
  // R3-F03/B01：键盘 Enter/Space 走同一条 click 路径（首页仍由 main-entry 委托消费）。
  grid.querySelectorAll('.cal-activity-item').forEach(item => {
    if (item.dataset.calActivityKeyBound) return;
    item.dataset.calActivityKeyBound = '1';
    item.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      e.preventDefault();
      item.click();
    });
  });
  _bindDateCellKeys(grid);
  if (mode === 'dashboard') return;
  grid.querySelectorAll('.cal-activity-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      const actId = item.dataset.actId;
      const date = item.dataset.date;
      if (!actId) return;
      // 选中该单元格视觉状态
      grid.querySelectorAll('.cal-cell-large.selected').forEach(c => c.classList.remove('selected'));
      const parentCell = item.closest('.cal-cell-large');
      if (parentCell) parentCell.classList.add('selected');
      setState({
        selectedDate: date,
        selectedActivityId: actId,
        viewMode: 'detail',
      });
    });
  });
}

// ════════════════════════════════════════════════════════════════
//  手机端交互式日历 — 圆点指示器 + 点击展开详情面板
// ════════════════════════════════════════════════════════════════
function _renderMobileDots(dayActs, ct, hasActivity, viaTasks, state) {
  const { viewType, managementRole } = state || {};
  let html = '';

  if (viewType === 'participant') {
    if (dayActs.length > 0) {
      html += '<div class="cal-mobile-dots">';
      dayActs.slice(0, MAX_DAY_ACTIVITIES).forEach(act => {
        const color = getActivityColor(act);
        html += `<span class="cal-mobile-dot" style="${_accDot(color)}background:${color.text};"></span>`;
      });
      if (dayActs.length > MAX_DAY_ACTIVITIES) html += `<span class="cal-mobile-dot-more">+${dayActs.length - MAX_DAY_ACTIVITIES}</span>`;
      html += '</div>';
    }
  } else {
    // 非参与者模式：收集所有颜色点
    const dots = [];
    if (hasActivity) {
      // R2-13：活动按类型取色（不再读已下线的 activity.executor personId）。
      dayActs.forEach((act) => {
        const c = getActivityColor(act);
        if (!dots.some(x => x.text === c.text)) dots.push({ text: c.text, dark: c.textDark });
      });
    }
    // P1：viaTasks 已由日索引预分组（等价原 tasks.filter(!t.date && activityId∈当日)）
    const allDayTasks = [...ct, ...viaTasks];
    const filteredTasks = filterTasksByManagementRole(allDayTasks, managementRole);
    filteredTasks.forEach(t => {
      const c = ROLE_COLORS[t.executor] || ROLE_COLORS.all;
      if (!dots.some(x => x.text === c.text)) dots.push({ text: c.text, dark: c.textDark });
    });

    if (dots.length > 0) {
      html += '<div class="cal-mobile-dots">';
      dots.slice(0, 4).forEach(d => {
        html += `<span class="cal-mobile-dot" style="background:${d.text};--acc-dot-dark:${d.dark};"></span>`;
      });
      if (dots.length > 4) html += `<span class="cal-mobile-dot-more">+${dots.length - 4}</span>`;
      html += '</div>';
    }
  }
  return html;
}

function _bindMobileCellClicks(grid, activeActivities, tasks, month, state) {
  // R3-11：原只绑 `.has-tasks` ⇒ 空日期格在手机上点不动（桌面已统一绑定）。
  // 现所有 `[data-date][role=gridcell]` 一律同绑定：点/键盘 Enter 都打开当日详情。
  grid.querySelectorAll('.cal-cell-mobile[data-date][role="gridcell"]').forEach(cell => {
    cell.addEventListener('click', () => {
      // 移除之前的选中状态
      grid.querySelectorAll('.cal-cell-mobile.selected').forEach(c => c.classList.remove('selected'));
      cell.classList.add('selected');
      _showMobileDayDetail(cell.dataset.date, activeActivities, tasks, state);
    });
  });
  _bindDateCellKeys(grid);
}

function _showMobileDayDetail(dateKey, activeActivities, tasks, state) {
  let panel = document.getElementById('cal-mobile-detail');
  if (!panel) {
    const grid = document.getElementById('cal-main-grid');
    if (!grid) return;
    panel = document.createElement('div');
    panel.id = 'cal-mobile-detail';
    panel.className = 'cal-mobile-detail';
    grid.parentNode.insertBefore(panel, grid.nextSibling);
  }

  const { viewType, managementRole } = state || {};
  const d = new Date(dateKey);
  const WEEKDAY = ['日','一','二','三','四','五','六'];

  const dayActivities = activeActivities.filter(a => a.date === dateKey);
  const dayTasks = tasks.filter(t => t.date === dateKey);
  const dayActIds = new Set(dayActivities.map(a => a.id));
  const indirectTasks = tasks.filter(t => !t.date && t.activityId && dayActIds.has(t.activityId));
  const allTasks = [...dayTasks, ...indirectTasks];
  const filteredTasks = filterTasksByManagementRole(allTasks, managementRole);

  let html = `<div class="cal-mobile-detail-header">`;
  html += `<span class=" text-sm font-bold text-gray-700">${d.getMonth()+1}月${d.getDate()}日 周${WEEKDAY[d.getDay()]}</span>`;
  html += `<button id="cal-mobile-detail-close" class="btn-outline btn-icon cal-mobile-detail-close" aria-label="关闭">&times;</button>`;
  html += `</div>`;

  if (dayActivities.length === 0 && filteredTasks.length === 0) {
    html += emptyStateHtml({ text: "当日暂无活动或任务", variant: 'panel' });
  } else {
    if (dayActivities.length > 0) {
      html += `<div class="cal-mobile-detail-section"><div class="text-xs font-bold text-gray-500 mb-2">活动 (${dayActivities.length})</div>`;
      dayActivities.forEach(act => {
        const color = getActivityColor(act);
        html += `<div class="cal-mobile-detail-card">`;
        html += `<div class="text-sm font-medium" style="color:${color.text};">${act.title || '未命名'}</div>`;
        html += `<div class="text-xs text-gray-500 mt-1">${act.type || ''} ${act.location ? '· ' + act.location : ''}</div>`;
        html += `</div>`;
      });
      html += `</div>`;
    }

    if (filteredTasks.length > 0) {
      html += `<div class="cal-mobile-detail-section"><div class="text-xs font-bold text-gray-500 mb-2">任务 (${filteredTasks.length})</div>`;
      filteredTasks.forEach(t => {
        html += `<div class="cal-mobile-detail-card">`;
        html += `<div class="text-sm font-medium tint-text" data-tone="${_roleTone(t.executor)}">${t.title}</div>`;
        if (t.desc) html += `<div class="text-xs text-gray-500 mt-1">${t.desc}</div>`;
        html += `</div>`;
      });
      html += `</div>`;
    }
  }

  const prevFocus = document.activeElement;
  panel.innerHTML = html;
  // 2026-11-21 批次 592（DS_03 §4.27）：移动端日详情是浮层 ⇒ 补 dialog 语义、Esc 关闭与关闭后回焦。
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', '当日详情');
  panel.classList.add('visible');

  const closeDetail = () => {
    panel.classList.remove('visible');
    document.querySelectorAll('.cal-cell-mobile.selected').forEach(c => c.classList.remove('selected'));
    if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus.isConnected) prevFocus.focus();
  };
  const closeBtn = document.getElementById('cal-mobile-detail-close');
  closeBtn?.addEventListener('click', closeDetail);
  closeBtn?.focus();
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closeDetail(); }
  });
}

function _getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// ════════════════════════════════════════════════════════════════
//  月份选择器：提取活动月份并填充 #month-selector
// ════════════════════════════════════════════════════════════════
// 绑定标记挂在**元素自己**身上（`sel.dataset.bound`），不用模块级布尔——页签切换会整体重建容器
// （`#month-selector` 是新元素），模块级布尔让「重建出来的那个选择器」永远绑不上 change。
// （2026-09-30 批次 310 立共享日历页签时按代码路径复核发现；同批 `today-tab.js` 已有同款教训登记：
//   容器标记失配会留下「切走再切回、控件失效」的残留病。）
// 默认月＝**当前自然月**（`_currentYearMonth(now)`；now 仅测试注入，生产调用点不传）。
// 2026-10-28：原实现虽已由 `new Date()` 派生，但无注入口 ⇒ 无法在纯 node 里证明「默认月随 now 变」。
export function populateMonthSelector(activities, targetMonth, now = null) {
  const sel = document.getElementById('month-selector');
  const currentMonth = _currentYearMonth(now || displayTodayDate());
  const appState = getAppState();
  if (!sel) return appState.displayMonth || currentMonth;

  const months = [...new Set(
    activities
      .filter(a => !a.archived && typeof a.date === 'string' && a.date.length >= 7)
      .map(a => a.date.slice(0, 7))
  )].sort().reverse();

  const existing = [...sel.options].slice(1).map(o => o.value);
  const changed = months.length !== existing.length || months.some((m, i) => m !== existing[i]);
  if (changed) {
    const prev = sel.value;
    sel.innerHTML = '<option value="">全部月份</option>';
    months.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      sel.appendChild(opt);
    });
    if (targetMonth && months.includes(targetMonth)) {
      sel.value = targetMonth; // URL 直达月份优先（2026-08-08：首页跳转落点）
    } else if (months.includes(prev)) {
      sel.value = prev;
    } else if (months.includes(currentMonth)) {
      sel.value = currentMonth; // 默认跟随当前月份（支书 2026-08-01：已进入8月，不得停留在旧月）
    } else if (months.includes(appState.displayMonth)) {
      sel.value = appState.displayMonth;
    } else if (months.length > 0) {
      sel.value = months[0];
    }
  } else if (targetMonth && months.includes(targetMonth)) {
    // 选项未变但需切到目标月份（如 URL 直达指定月）
    sel.value = targetMonth;
  }

  if (!sel.dataset.bound) {
    sel.dataset.bound = '1';
    sel.addEventListener('change', () => {
      const selectedMonth = sel.value || currentMonth;
      if (sel.value) {
        const t0 = document.getElementById('t0-input-cal');
        if (t0) t0.value = sel.value + '-01';
      }
      setState({ displayMonth: selectedMonth, selectedDate: null, viewMode: 'list', selectedActivityId: null });
    });
  }

  return sel.value || appState.displayMonth || currentMonth;
}

function _renderLegend(activeActivities) {
  const legend = document.getElementById('calendar-legend');
  const items  = document.getElementById('legend-items');
  if (!legend || !items) return;

  const usedCategories = new Set();
  activeActivities.forEach(a => {
    const color = getActivityColor(a);
    if (color && color !== ACTIVITY_CATEGORY_COLORS.default) {
      usedCategories.add(color.text);
    }
  });

  const seen = new Set();
  const entries = [];
  for (const [key, color] of Object.entries(ACTIVITY_CATEGORY_COLORS)) {
    if (key === 'default') continue;
    if (usedCategories.size > 0 && !usedCategories.has(color.text)) continue;
    if (seen.has(color.text)) continue;
    seen.add(color.text);
    entries.push({ key, label: ACTIVITY_TYPE_LABELS[key] || key, color });
  }

  if (entries.length === 0) {
    legend.classList.add('hidden');
    return;
  }

  legend.classList.remove('hidden');
  items.innerHTML = entries.map(e =>
    `<div class="legend-item">
      <span class="legend-swatch" style="background-color:${e.color.text};opacity:0.85;"></span>
      <span class="legend-label">${e.label}</span>
    </div>`
  ).join('');

  // 2026-10-25 Task 3：原 `#toggle-legend-btn` 折叠钮在全仓无对应 DOM（死选择器），
  // 图例本身已由调用方按需显隐——直接删除该段，不另造第二套折叠。
}

// ════════════════════════════════════════════════════════════════
//  首页专用渲染入口 — 仅月视图 + 精简（maxItems=2）+ 悬停浮窗
// ════════════════════════════════════════════════════════════════

let _hoverPopover = null;
let _hoverTimer = null;

function _bindHoverPreview(grid, dayIndex) {
  if (window.innerWidth < 768) return;
  // 2026-10-23 Task 7：悬停预览只在具备 hover 能力的设备绑定；触屏用点击进入详情。
  const canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;
  const cells = grid.querySelectorAll('.cal-cell-large.has-tasks');
  cells.forEach(cell => {
    const show = () => {
      clearTimeout(_hoverTimer);
      const dateKey = cell.dataset.date;
      // P1：hover 复用渲染前分组的日索引（原 activeActivities.filter 逐格全扫）
      const dayActs = (dayIndex.acts && dayIndex.acts.get(dateKey)) || [];
      if (dayActs.length === 0) return;
      _showHoverPopover(cell, dateKey, dayActs);
    };
    const hide = () => {
      _hoverTimer = setTimeout(() => _hideHoverPopover(), 150);
    };
    if (canHover) {
      cell.addEventListener('mouseenter', show);
      cell.addEventListener('mouseleave', hide);
    }
    // 2026-10-23 Task 7：hover-only 的日历预览补键盘等价（格子本身 tabindex=0）。
    cell.addEventListener('focus', show);
    cell.addEventListener('blur', hide);
  });
}

function _showHoverPopover(anchor, dateKey, dayActs) {
  // 2026-10-26 Task 2.4：**先读后写**——原实现先写 `innerHTML` 再读 `getBoundingClientRect()`，
  //   等于每次 hover 都强制同步一次布局（写脏 DOM → 立刻读几何 = forced reflow），
  //   整块日历重建期间这一下最容易被感知成「鼠标卡一下」。现在所有测量在写入之前完成，
  //   写入阶段只有两个赋值（innerHTML / cssText），中间不再有任何读布局。
  const rect = anchor.getBoundingClientRect();
  const popoverWidth = 280;
  let left = rect.right + window.scrollX + 8;
  let top = rect.top + window.scrollY;

  if (rect.right + popoverWidth + 16 > window.innerWidth) {
    left = rect.left + window.scrollX - popoverWidth - 8;
  }
  if (left < window.scrollX) {
    left = rect.left + window.scrollX;
    top = rect.bottom + window.scrollY + 8;
  }

  if (!_hoverPopover) {
    _hoverPopover = document.createElement('div');
    _hoverPopover.id = 'cal-hover-popover';
    _hoverPopover.addEventListener('mouseenter', () => clearTimeout(_hoverTimer));
    _hoverPopover.addEventListener('mouseleave', () => {
      _hoverTimer = setTimeout(() => _hideHoverPopover(), 150);
    });
    document.body.appendChild(_hoverPopover);
  }

  const d = new Date(dateKey);
  const WEEKDAY = ['日','一','二','三','四','五','六'];
  const maxShow = 5;

  let listHTML = dayActs.slice(0, maxShow).map(act => {
    const color = getActivityColor(act);
    const typeLabel = ACTIVITY_TYPE_LABELS[act.scenarioId] || ACTIVITY_TYPE_LABELS[act.type] || act.type || '';
    return `<div class="flex items-center gap-2 py-1.5 border-b border-gray-50 last:border-b-0">
      <span class="w-2 h-2 rounded-full flex-shrink-0" style="${_accDot(color)}background:${color.text};"></span>
      <span class="text-sm text-gray-700 flex-1">${act.title || '未命名'}</span>
      <span class="text-xs text-gray-500 flex-shrink-0">${typeLabel}</span>
    </div>`;
  }).join('');
  if (dayActs.length > maxShow) {
    listHTML += `<div class="text-xs text-gray-500 text-center py-1">+${dayActs.length - maxShow} 项</div>`;
  }

  _hoverPopover.innerHTML = `
    <div class="px-3 py-2 border-b border-gray-100">
      <span class="font-medium text-sm text-gray-800">${d.getMonth()+1}月${d.getDate()}日 周${WEEKDAY[d.getDay()]}</span>
    </div>
    <div class="px-3 py-1.5 max-h-48 overflow-y-auto">${listHTML}</div>
  `;

  // 阴影降一档（Task 2.4 允许的唯一样式调整）：面积 24px→12px、模糊 8px→4px、透明度 0.12→0.10，
  // 减少 hover 浮窗的绘制成本；层次仍清晰（卡片本身有边框）。
  _hoverPopover.style.cssText = `
    position:absolute;z-index:50;background:var(--surface-card);border-radius:12px;
    box-shadow:0 4px 12px rgba(0,0,0,0.10);border:1px solid var(--neutral-200);
    width:${popoverWidth}px;display:block;
    left:${left}px;top:${top}px;
  `;
}

function _hideHoverPopover() {
  if (_hoverPopover) _hoverPopover.style.display = 'none';
}

function _renderMonthViewCompact(grid, activeActivities, month, state, mode) {
  const now = displayTodayDate();
  const [y, m] = month.split('-').map(Number);
  const todayKey = _fmtDate(now);
  const MN = ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
  const DN = ['一','二','三','四','五','六','日'];

  // P1：紧凑月视图按 date 一次分组（首页模式；逐格 O(1)，hover 复用）
  const dayIndex = buildCalendarDayIndex(activeActivities, []);
  const { acts } = dayIndex;

  const rawFirst = new Date(y, m - 1, 1).getDay();
  const firstDow = (rawFirst + 6) % 7;
  const daysInMonth = new Date(y, m, 0).getDate();

  // 2026-10-27 Task 2（阶段一 · 日历键盘模型）：首页紧凑月视图同样 grid/row + roving。
  const dayCells = [];
  for (let i = 0; i < firstDow; i++) {
    dayCells.push('<div class="cal-cell-large cal-cell-compact" aria-hidden="true" style="background:transparent;border-color:transparent;"></div>');
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const k = `${month}-${String(day).padStart(2, '0')}`;
    const isT = k === todayKey;
    const dayActs = acts.get(k) || [];
    const hasActivity = dayActs.length > 0;
    let cls = 'cal-cell-large';
    if (hasActivity) cls += ' has-tasks';
    if (isT) cls += ' is-today';

    let cellHtml = `<div class="${cls} cal-cell-compact" data-date="${k}" tabindex="0" role="gridcell">`;
    cellHtml += `<div class=" text-[12px] font-semibold mb-1 ${isT ? 'text-red-700' : 'text-gray-600'}">${day}</div>`;
    dayActs.slice(0, MAX_DAY_ACTIVITIES).forEach(act => {
      const color = getActivityColor(act);
      const shortLabel = ACTIVITY_TYPE_SHORT[act.scenarioId] || ACTIVITY_TYPE_SHORT[act.type] || (act.type ? act.type.slice(0, 2) : '活动');
      cellHtml += `<div class="cal-activity-tag cal-activity-item tint-fill tint-fill--outline cursor-pointer transition-colors" data-tone="${_activityTone(act)}" data-act-id="${act.id || ''}" data-date="${k}" tabindex="0" role="button" aria-label="查看活动：${act.title || ''}" title="${act.title || ''}">` +
              `<span class="cal-activity-dot" style="${_accDot(color)}background:${color.text};"></span>` +
              `<span>${shortLabel}</span></div>`;
    });
    if (dayActs.length > MAX_DAY_ACTIVITIES) cellHtml += `<div class=" text-xs text-gray-500 text-center mt-0.5">+${dayActs.length - MAX_DAY_ACTIVITIES} 项</div>`;
    cellHtml += '</div>';
    dayCells.push(cellHtml);
  }

  let html = `<div class="mb-6">`;
  html += `<div class=" text-sm font-bold text-gray-700 mb-3 pb-2 border-b border-gray-100">${y}年 ${MN[m - 1]}</div>`;
  html += `<div role="grid" aria-label="${y}年${m}月活动日历" style="display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:auto;gap:2px;">`;
  html += `<div role="row" style="display:contents;">`;
  DN.forEach(d => { html += `<div role="columnheader" class=" text-[12px] text-gray-500 text-center pb-1.5 font-semibold">${d}</div>`; });
  html += `</div>`;
  for (let i = 0; i < dayCells.length; i += 7) {
    html += `<div role="row" style="display:contents;">${dayCells.slice(i, i + 7).join('')}</div>`;
  }
  html += '</div></div>';
  grid.innerHTML = html;
  _bindCalendarRoving(grid);

  _bindCellClicks(grid, mode);
  _bindHoverPreview(grid, dayIndex);
}

export function renderCalendarForDashboard(state, targetMonth) {
  const grid  = document.getElementById('cal-main-grid');
  if (!grid) return;
  const { empty } = _ensureCalendarSlots(grid);

  const { activities: rawActivities } = state || {};
  const activities = rawActivities || [];
  const activeActivities = activities.filter(a => !a.archived);
  const month = targetMonth || _currentYearMonth(displayTodayDate());

  if (activeActivities.length === 0) {
    grid.classList.add('hidden');
    if (empty) empty.classList.remove('hidden');
    const legend = document.getElementById('calendar-legend');
    if (legend) legend.classList.add('hidden');
    return;
  }

  // P2（2026-09-07 · spec §四.2）：首页紧凑月视图渲染结果缓存（键同 calendarMemoKey；
  // 紧凑模式不含任务 → tasks 空表签名恒定；resize 复用紧凑渲染器防 8rem 格覆盖——命中
  // 时保留现格网与 hover 绑定，仅靠 CSS 响应式重排即可）。
  const memoKey = calendarMemoKey(state, month, activeActivities, []);
  if (!calendarGridNeedsRebuild(grid, memoKey)) return;
  grid.dataset.memoKey = memoKey;

  _renderLegend(activeActivities);

  if (empty) empty.classList.add('hidden');
  grid.classList.remove('hidden');

  // J3（2026-08-08）：首页模式传入 'dashboard'，日历条目点击不再 setState 详情，
  // 而是冒泡到 main-entry.js 首页委托 → 跳转对应工作台直达该活动。
  _renderMonthViewCompact(grid, activeActivities, month, state, 'dashboard');
}
