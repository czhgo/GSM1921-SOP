// role: [工程师]+[AI]
// entries/tabs/secretary/calendar-tab.js — 支书工作台·活动管理 tab（懒加载模块）
// 2026-08-07 自 ws-secretary-entry.js 拆分：统计条 + 活动日历 + 写入活动悬浮表单 + 活动查询。
// D4 裁决批二（2026-09-08）：「考勤概况」独立卡移除 → 考勤作为活动字段入「活动查询」行内只读摘要。
// S4 批次 666：写入浮窗（core / form / panel）与渲染后装饰（tail）切到同目录四个模块；本件只留日历与筛选。

import { getAppState, setState } from '../../../core/base/state.js?v=20261120a';
import { showToast, escHtml as esc, todayLocal, describeWriteError } from '../../../core/base/utils.js?v=20261120a';
import { renderDisclosure } from '../../../components/ui/disclosure.js?v=20261120a';
import { populateMonthSelector, renderCalendarByActivities } from '../../../components/record/calendar.js?v=20261120a';
import { renderInspectorFromState, _draftMaterialCount } from '../../../components/record/inspector.js?v=20261120a';
// 2026-11-01 批次 524（#7）：待办深链消费（PendingTarget）+ 复用既有活动锚点定位
import { PendingTarget } from '../../../core/session/pending-target.js?v=20261120a';
import { focusActivityAnchor } from '../../../components/ui/detail-anchor.js?v=20261120a';
// Task 6：支书「活动管理」内的条目走 locate——同页 inspector 预览 + 「打开完整页」。
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { computeSecretaryStats } from '../../../services/core/roles.js?v=20261120a';
import { PersonPicker } from '../../../components/governance/pickers/pickers.js?v=20261120a';
import { renderWorkgroupPermissionEditor, readWorkgroupPermissionEditor } from '../../../components/governance/panels/workgroup-permissions.js?v=20261120a';
import { openModal, closeModal, confirmNudge, confirmWriteWithoutGrant, confirmAction } from '../../../components/ui/modal.js?v=20261120a';
// 批次 524（F · 输入单一源）：布局中立的控件积木（只出控件本体，不套 label / 外边距）
import { textInput, selectInput } from '../../../components/ui/forms.js?v=20261120a';
import { DecisionTreeState, renderWorkflowPanel, writeActivityWithSOP } from '../../../services/activity/decision-tree.js?v=20261120a';
import { loadActivities, listBrandProposals } from '../../../services/activity/activity.js?v=20261120a';
import { icon } from '../../../core/base/icons.js?v=20261120a';
import { liveMembers, PersonStore, getPersonName } from '../../../services/member/person.js?v=20261120a';
// 数据域接线收口（2026-09-03）：支部成员名单经 services/member/person.js 获取（原直连 mock PEOPLE）
// 实时视图（非快照）：成员增删即时可见——见 services/member/person.js liveMembers 说明
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
import { NoticeStore } from '../../../services/governance/notice.js?v=20261120a';
import { BranchService } from '../../../services/core/runtime.js?v=20261120a';
import { DEFAULT_BRANCH_ID, ACTIVITY_CLASSIFICATION, classifyActivityType, normalizeActivityType, dotDarkVars, SCENARIO_WRITE_IDS, SCENARIO_LABELS, ROLE_LABELS, PROJECT_ROLES, ACTIVITY_SCOPES, isBranchLevelScenario } from '../../../core/domain/constants.js?v=20261120a';
// 责任党小组清单唯一来源（2026-10-21 批次 499：活动必须落到唯一责任党小组）
import { loadPartyGroups } from '../../../services/member/party-group.js?v=20261120a';
// R1-A 点⑤（2026-09-09）：强调色渲染统一 person-aware 动态解析（替代模块级 resolveAccentRole 快照）
import { getAppliedAccentColors } from '../../../core/boot/theme.js?v=20261120a';
import { collectAgendaRows, buildAgendaCandidates, AGENDA_CANDIDATE_GROUPS } from './agenda-form.js?v=20261120a';
import { defaultVoteConfig, isDecisionScenario, resolveVoterIds, resolveParticipantIds, isAnonymousForced } from '../../../services/activity/vote-config.js?v=20261120a';
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { getBranchIdOfPerson, getBranchById, getBranchOutputBlocks, applyWorkflowBlockPolicy, getWorkflowBlockFieldPolicy, getWorkflowBlockParticipantPolicy } from '../../../services/branch/branch.js?v=20261120a';
import { generateId } from '../../../core/base/id.js?v=20261120a';
import { validateAgendaStructure } from '../../../services/activity/agenda-relations.js?v=20261120a';
// 支部文件读侧收敛点（2026-09-10）：会前草案下拉经 branch-doc 服务读取（按归属支部过滤，跨支部不可见）
import { listDocs as listBranchDocs, isAgendaDraftDoc } from '../../../services/branch/branch-doc.js?v=20261120a';
// L3 S4（2026-09-03）：主题党日工作流块 manifest 驱动试点（入口守卫 + 表单元数据单一源）
import { BLOCK_MANIFESTS, THEME_PARTY_DAY_MANIFEST, THREE_MEETINGS_MANIFESTS } from '../../../workflow/blocks/manifests.js?v=20261120a';
// B1（2026-09-12）：党委下钻支部的演示只读视图判定（单一源 = services/core/branch-demo-nav.js）
import { isReadonlyBranchDrilldown } from '../../../services/core/branch-demo-nav.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 党委活动（院级内容 · 批次 534 · Task 9）：院级 / 源自党委标识 + 未采用时的采用入口。
// 判据与语义端点组装单一源＝services/activity/committee-activity.js。
import { badgeHtml, badgeVariantClass } from '../../../components/ui/badges.js?v=20261120a';
import { isCommitteeActivity, isCommitteeCopy, canAdopt, adoptActivity } from '../../../services/activity/committee-activity.js?v=20261120a';
// 2026-10-25 IA 62→45：本页**只承担活动生命周期**——原「活动查询」折叠区（`renderQueryView`）与
//   「党小组活动」独立卡已删：关键词 / 类别 / 品牌 / 党小组活动统一为日历工具栏的筛选控件（同一屏、一次点击）；
//   项目赋权整卡（`mountActivityProjectAuth`）已移出——专班赋权回组织台「专班管理」，活动赋权在活动详情
//   （工作组组织者 / 深度参与者编辑器），本页不再同时承担「生命周期」与「权限分配」。

// 各 Tab 内容骨架模板（复用原 HTML 静态容器结构，由 render 函数按需注入）
// 2026-10-25 IA 62→45（单屏纵向一致 + 生命周期单一职责）：
//   · 「活动查询」折叠区与「党小组活动」独立卡已删 —— 关键词 / 类别 / 品牌 / 党小组活动改为**日历工具栏**的
//     四个筛选控件（同一行、同形 `.input-flat`），活动列表即日历（点日期看当日、点条目进详情）；
//   · 「+ 新建党小组活动」保留在日历卡头（写口单一源仍是写入浮窗，且预置 direction='bottom-up'）；
//   · 项目赋权整卡移出（专班赋权回组织台「专班管理」；活动赋权在活动详情）。
const CALENDAR_TAB_HTML = `
  ${renderTabHeader({
    title: '活动管理',
    description: '全支部活动日历：筛选、写入与台账。',
    // 批次 525（#2）：月/周/日/列表视图切换移出筛选条，与页头同一行（页头右侧）。
    actions: '<div id="cal-view-switcher"></div>',
  })}
  <!-- 统计条（紧凑文本概览） -->
  <div id="secretary-stats" class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500 mb-4 py-2 border-b border-gray-100"></div>
  <!-- F-18：取数失败不再只落 console——页面内可见错误条（role=status，复用既有提示样式） -->
  <div id="cal-data-error" role="status" hidden></div>
  <!-- 活动日历（2026-08-05：「写入活动」并入日历卡片头部，删除原独立活动写入卡片） -->
  <div class="card rounded-xl card-standard mb-4">
    <!-- 2026-10-01 批次 317（支书 V-3「功能钮提台顶栏全局固定位」）：原在本行的「写入活动」按钮
         已提到顶栏（ws-secretary-entry.js 经 header.js 的 mountHeaderCta 挂载）；
         id ws-sec-write-btn 一字未改 ⇒ 台账 / 守卫 / 真机选择器零改签。
         ⚠ 本块是模板字面量：注释里**不得出现反引号**（会截断模板串，批次 317 现场踩过）。 -->
    ${renderCardHeader({
      title: '活动日历',
      actions: '<button type="button" id="cal-new-group-activity" class="btn-accent-soft">+ 新建党小组活动</button>',
    })}
    <!-- 院级活动待采用（批次 534 · Task 9）：同一张日历卡内的行内动作，不新开顶层区块。 -->
    <div id="committee-activity-strip" class="mb-3" hidden></div>
    <div id="calendar-view-section" class="grid grid-cols-1 lg:grid-cols-5 gap-4">
      <div class="lg:col-span-3">
        <!-- P3 四段（批次 525 · #2 定版两行）：第 1 行＝月份＋搜索，第 2 行＝3 分面＋清除；
             视图切换（月/周/日/列表）已移出筛选条，挂在页头右侧。 -->
        <div class="lf-bar mb-3">
          <div class="lf-bar__row" data-seg="scope">
            ${selectInput({ id: 'month-selector', className: 'lf-select', attrs: 'style="min-width:120px;"' })}
          </div>
          <div class="lf-bar__row" data-seg="search">
            ${textInput({ id: 'cal-kw', placeholder: '搜索活动名称…', ariaLabel: '搜索活动名称', className: 'lf-kw' })}
          </div>
          <div class="lf-bar__row" data-seg="facet" data-break-before="1">
            ${selectInput({ id: 'cal-cat', ariaLabel: '活动类别筛选', className: 'lf-select' })}
            ${selectInput({
              id: 'cal-brand',
              options: [{ value: '', label: '品牌：全部' }, { value: '1', label: '只看品牌' }],
              ariaLabel: '品牌筛选',
              className: 'lf-select',
            })}
            ${selectInput({
              id: 'cal-scope',
              options: [{ value: '', label: '范围：全部活动' }, { value: 'bottom-up', label: '党小组活动' }],
              ariaLabel: '活动范围筛选',
              className: 'lf-select',
            })}
          </div>
          <div class="lf-bar__row" data-seg="reset">
            <button type="button" id="cal-filter-clear" class="btn-tab lf-btn">清除</button>
          </div>
        </div>
        <p id="cal-filter-note" class="text-xs text-gray-500 mb-2"></p>
        <div id="cal-main-grid"></div>
        <div id="calendar-legend" class="mt-3"></div>
      </div>
      <div id="inspector-container" class="lg:col-span-2 rounded-xl bg-gray-50/50 border border-gray-100 p-3">
        <div id="inspector-default" class="text-sm text-gray-500 text-center py-8">未选择日期</div>
        <div id="inspector-content" class="hidden">
          <h4 id="inspector-date-title" class="text-sm font-bold text-gray-800 mb-3"></h4>
          <div id="inspector-cards"></div>
        </div>
      </div>
    </div>
    <p class="text-xs text-gray-500 mt-3">活动赋权在活动详情、专班赋权在组织台。</p>
  </div>
`;

/** 渲染活动管理 tab：统计条 + 筛选工具栏 + 日历 + 写入浮窗（增量刷新，写入面板防重渲染） */
// F-18：本页取数失败的可见汇总（页面内错误条 + 保留 console 诊断）

export function renderContent(state) {
  const tc = document.getElementById('secretary-tab-content');
  // 2026-10-25 Task 1.3：容器缺失不再静默 return——抛出后由 tab-bar 的渲染生命周期落可见错误卡（含重试）。
  if (!tc) throw new Error('[calendar-tab] 缺少内容容器 #secretary-tab-content');
  // F-18：每次完整渲染重置错误汇总（数据重新读取的失败会再次写入）
  resetCalendarDataErrors();
  if (tc.dataset.currentTab !== 'calendar') {
    tc.innerHTML = CALENDAR_TAB_HTML;
    tc.dataset.currentTab = 'calendar';
  }

  // 2026-11-01 批次 524（#7）：待办跳转深链——只消费属于本页签的目标；非本页目标保持原样，
  //   避免误清其它页签的待处理目标（PendingTarget 为一次性消费）。
  const pending = PendingTarget.peek();
  const navTarget = pending && pending.tab === 'calendar' ? PendingTarget.consume() : null;
  const navActId = navTarget && navTarget.kind === 'activity' ? navTarget.id : null;
  // 深链目标优先当作「选中活动」，使月份选择器先切到该活动所在月（与 URL selectedActivityId 同口径）
  const view = (navActId && state && !state.selectedActivityId)
    ? { ...state, selectedActivityId: navActId }
    : state;

  const activities = view.activities || [];
  renderSecretaryStats(activities);
  renderCalendarFilterOptions();

  // 2026-10-25 IA 62→45：筛选（关键词 / 类别 / 品牌 / 党小组活动）在**同一屏工具栏**上完成，
  //   过滤结果直接驱动日历与右栏详情（原「活动查询」折叠区已删，不再有第二套列表）。
  const displayActivities = filterActivities(activities);
  const filteredState = { ...view, activities: displayActivities };
  // 月份一致性：以月份选择器为准（含"默认跟随当前月"规则），避免与 state.displayMonth 分叉
  // URL 直达（首页跳转落点 2026-08-08）：携带 selectedActivityId 时优先定位该活动所在月
  const targetAct = view.selectedActivityId
    ? activities.find(a => a.id === view.selectedActivityId)
    : null;
  const targetMonth = targetAct?.date?.slice(0, 7) || view.displayMonth || undefined;
  const displayMonth = populateMonthSelector(displayActivities, targetMonth);
  renderCalendarByActivities(filteredState, displayMonth);
  // 批次 534 · Task 9：院级活动标识 / 待采用入口（渲染后装饰，不改共享日历组件）。
  _renderCommitteeStrip();
  _bindCommitteeStrip();
  _decorateCommitteeRows();
  _watchCommitteeRows();
  renderInspectorFromState(filteredState); _decorateInspectorActivityLinks();
  bindMonthSelector();
  bindCalendarFilters();
  bindGroupActivityNew();

  const noteEl = document.getElementById('cal-filter-note');
  if (noteEl) {
    const on = _activeFilterCount();
    noteEl.textContent = on
      ? `筛选后 ${displayActivities.length} / ${activities.length} 场`
      : '';
  }

  // 2026-11-01 批次 524（#7）：深链定位——目标活动卡片渲染后滚动 + 高亮（复用既有锚点手法）；
  //   目标在折叠/隐藏区或当前筛选外时，不硬造动画，只提示「已到页但未找到」。
  if (navActId) {
    let attempts = 0;
    const locate = () => {
      if (focusActivityAnchor(tc, navActId)) return;
      if (attempts++ < 20) setTimeout(locate, 150);
      else showToast('info', '已到活动管理；当前筛选或月份中未找到该活动');
    };
    setTimeout(locate, 150);
  }

  // 写入活动 → 悬浮表单（T-217 §3：原内联 #write-form-area 迁移至 modal）
  // 2026-10-01 批次 317（支书 V-3）：按钮**已移出本 tab** ⇒ 其绑定与「党委下钻只读 ⇒ 不挂入口」
  //   的门**同批移出**（挂载点＝`ws-secretary-entry.js`，用的仍是服务层同一份 `isReadonlyBranchDrilldown()`，
  //   且 `openWriteModal()` 内的写口门照旧兜底 ⇒ 单一源不变、只换落点）。
}

// ── 活动管理 tab 子模块 ──────────────────────────────────

/** 类别下拉（大类 + 子类合并为单层选项，值带前缀：`三会一课/||子类`） */
const CAL_CATEGORY_PREFIX = { '三会一课': '三会一课/', '主题党日': '主题党日/' };

/** 渲染类别下拉（只在骨架内一次；选项由活动类型单一源派生，不手写类型清单） */
function renderCalendarFilterOptions() {
  const el = document.getElementById('cal-cat');
  if (!el || el.dataset.built === '1') return;
  el.dataset.built = '1';
  const groups = [
    { label: '三会一课', items: ACTIVITY_CLASSIFICATION['three-meetings'].subtypes },
    { label: '主题党日', items: ACTIVITY_CLASSIFICATION['theme-party'].carriers },
  ];
  el.innerHTML = '<option value="">活动类别：全部</option>'
    + groups.map((g) => `<optgroup label="${esc(g.label)}">${g.items.map((s) => `<option value="${esc(CAL_CATEGORY_PREFIX[g.label] + s)}">${esc(s)}</option>`).join('')}</optgroup>`).join('');
}

/** 当前是否有筛选（用于页内计数说明） */
function _activeFilterCount() {
  return ['cal-kw', 'cal-cat', 'cal-brand', 'cal-scope']
    .filter((id) => (document.getElementById(id)?.value || '').trim()).length;
}

/** 按工具栏筛选活动（关键词 = 标题；类别 = 大类或子类；品牌 = isBrand；范围 = bottom-up） */
function filterActivities(activities) {
  const kw = (document.getElementById('cal-kw')?.value || '').trim().toLowerCase();
  const cat = document.getElementById('cal-cat')?.value || '';
  const brandOn = (document.getElementById('cal-brand')?.value || '') === '1';
  const scope = document.getElementById('cal-scope')?.value || '';
  return (activities || []).filter((a) => {
    if (!a) return false;
    if (kw && !String(a.title || '').toLowerCase().includes(kw)) return false;
    if (brandOn && !a.isBrand) return false;
    // 党小组活动判据单一源＝活动 direction==='bottom-up'（原独立列表同一判据）
    if (scope === 'bottom-up' && a.direction !== 'bottom-up') return false;
    if (cat) {
      const [groupLabel, sub] = cat.includes('/') ? cat.split('/') : [cat, ''];
      if (groupLabel === '三会一课') {
        if (sub) return a.type === sub;
        return classifyActivityType(a.type) === 'three-meetings';
      }
      if (groupLabel === '主题党日') {
        if (sub) return (a.carriers || []).includes(sub);
        return classifyActivityType(a.type) === 'theme-party';
      }
    }
    return true;
  });
}

/** 日历筛选控件事件（2026-10-25 Task 1.5：绑定标记挂在**控件自身**，不挂持久容器
 *  `#secretary-tab-content`——骨架被重建后新控件仍会重新绑定；离开再回来筛选照常生效）。 */
function bindCalendarFilters() {
  const rerender = () => renderContent(getAppState());
  ['cal-kw'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el || el.dataset.bound === '1') return;
    el.dataset.bound = '1';
    el.addEventListener('input', rerender);
  });
  ['cal-cat', 'cal-brand', 'cal-scope'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el || el.dataset.bound === '1') return;
    el.dataset.bound = '1';
    el.addEventListener('change', rerender);
  });
  const clear = document.getElementById('cal-filter-clear');
  if (clear && clear.dataset.bound !== '1') {
    clear.dataset.bound = '1';
    clear.addEventListener('click', () => {
      ['cal-kw', 'cal-cat', 'cal-brand', 'cal-scope'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      rerender();
    });
  }
}

/** 统计条：紧凑文本概览（圆点+数字+标签） */
function renderSecretaryStats(activities) {
  const stats = computeSecretaryStats(activities);
  const statsEl = document.getElementById('secretary-stats');
  if (!statsEl) return;
  const items = [
    { label: '待赋权活动', value: stats.pendingAuth, color: _accentHex() },
    { label: '活跃活动', value: stats.activeEvents, color: _accentHex() },
    { label: '本月活动', value: stats.monthEvents, color: _accentHex() },
  ];
  statsEl.innerHTML = items.map(s => `
    <span class="inline-flex items-center gap-1.5">
      <span class="inline-block w-1.5 h-1.5 rounded-full" style="${dotDarkVars(s.color)}background:${s.color};"></span>
      <span class="font-semibold text-gray-700">${s.value}</span>
      <span>${s.label}</span>
    </span>
  `).join('');
}

/** 月份选择器事件绑定（防重复） */
function bindMonthSelector() {
  const sel = document.getElementById('month-selector');
  if (sel && !sel.dataset.bound) {
    sel.dataset.bound = '1';
    sel.addEventListener('change', e => setState({ displayMonth: e.target.value }));
  }
}

// ── 党小组活动（2026-10-25 IA 62→45：由独立卡改为日历筛选 `cal-scope=bottom-up`）──
// 判据单一源仍是活动 `direction==='bottom-up'`（未引入第二判据）；原只读列表由日历承载。

/** 「+ 新建党小组活动」入口（绑定一次，防重复；复用既有「写入活动」浮窗，**预置 direction='bottom-up'**） */
function bindGroupActivityNew() {
  const btn = document.getElementById('cal-new-group-activity');
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = '1';
  btn.addEventListener('click', () => openWriteModal('', { direction: 'bottom-up' }));
}

/** 打开「写入活动」悬浮表单：Step1 选模板 → Step2 填表单（含正交维度），重新打开回到 Step1 */
/** 「写入活动」浮窗的**单一开窗口**（2026-10-01 批次 317：按钮提到顶栏后，由顶栏 CTA 与
 *  `group-progress-tab.js::openActivityWriteEntry` 共同消费；**表单唯一定义处仍是本文件**）。
 *  ⚠ 只转调 `openWriteModal()` ——**党委下钻只读门在那个函数里**，故本出口天然受同一门约束。 */
export function openActivityWriteForm() { openWriteModal(); }

// ── S4 批次 666：拆分模块的消费面（导入面不变，页面装配仍只 import 本件）──
import { _reportCalendarDataError, _renderCalendarDataError, _accentHex, resetCalendarDataErrors } from './calendar-tab-write-core.js?v=20261120a';
import { openWriteModal } from './calendar-tab-write-panel.js?v=20261120a';
import { setPageRefresh } from './calendar-tab-write-form.js?v=20261120a';
import { _renderCommitteeStrip, _bindCommitteeStrip, _decorateCommitteeRows, _watchCommitteeRows, _decorateInspectorActivityLinks } from './calendar-tab-tail.js?v=20261120a';

// 提交成功后整页刷新（form 注册回调；保持「创建后立即可见」的既有行为）
setPageRefresh(renderContent);
