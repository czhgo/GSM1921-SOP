// role: [工程师]+[AI]

// components/shell/workspace-shell.js — 工作台入口公共壳（T-304 代码减负 2026-08-30）

// 背景：6 个工作台入口（ws-*-entry.js）骨架重复 ~60%（_ensureTabBar 注册表读取 + renderTabBar、

//       _renderCurrentTab 懒加载渲染、renderXxxUI 的数据兜底 + URL 导航落点 + B1-5 抑制），

//       支书 2026-08-30：「模块化只见代码增多少见代码减少」→ 共性抽壳。

// 设计：createWorkspaceShell(opts) 工厂，每个角色一个实例（导航/抑制/高亮状态随壳实例自持）。

// 角色差异经参数注入：accentRole/scope/capId/containerId/prefix/storageKey/

//       renderCtxExtras/extraRightHtml/bindExtras/onNavTarget/loadOptions/mapFallbackActivities。

// 行为零变化：原各入口的注册表读取、懒加载渲染、导航落点消费、B1-5 抑制逐字保留于壳内。

// 设计权威源：content/04_web_design/evolution/ARCHITECTURE_EVOLUTION.md §六 M6（共性抽象净减）



import { STATE, getAppState, setState, registerRenderCallback } from '../../core/base/state.js?v=20261120a';

import { bootstrapPage } from '../../core/boot/bootstrap.js?v=20261120a';
import { renderTabBar, tabContentSkeletonHtml } from './tab-bar.js?v=20261120a';
import { flashHighlight, escHtml, showToast, smoothScroll } from '../../core/base/utils.js?v=20261120a';
import { pageHref } from '../../core/base/page-url.js?v=20261120a';
import { CrossPageState } from '../../core/session/cross-page-state.js?v=20261120a';
import { getCapabilities } from '../../core/boot/registry.js?v=20261120a';
import { loadWorkspaceData } from '../../data/adapters/data-loader.js?v=20261120a';
// 待批活动的可见性单一源（2026-09-22 批次 151）：种子兜底路径同样按查看者角色收窄（与 data-loader 同判据）
import { filterActivitiesForViewer } from '../../services/core/visibility.js?v=20261120a';

import { TodoStore } from '../../services/governance/todo.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { BranchService } from '../../services/core/runtime.js?v=20261120a';
import { applyTabPolicy, getBranchIdOfPerson, getBranchWorkforce } from '../../services/branch/branch.js?v=20261120a';
// 设置中心批2（2026-09-09 支书批准 v3）：个人 tab 顺序覆盖（个人层；支部层=applyTabPolicy 之上叠加）
import { applyPersonalTabOrder } from '../../services/core/preferences.js?v=20261120a';
// （丁）归属可转移：可转移页签的**判据单一源**（2026-10-05 批次 379 · `D-771`）——模块主责快照派生，
//   禁前端写死「哪个 tab 长在哪个台」。
import { TRANSFERABLE_TAB_ROWS, transferRowOf, transferTabDecision, expandWorkforce } from '../../core/domain/work-map.js?v=20261120a';
// 「归属可转移」**原台页签声明单一源**（迁入时取**同一份声明**，勿在本处复制 render）：
//   ⚠ 台账：`TRANSFERABLE_TAB_ROWS` 的每个 `page` 都必须在此有对应声明（新增行时同批补），
//     由 `server/test/work-map.test.mjs` 断言 `page ∈ {org, disc, leader}` 守住。
//   ⚠ 统一取**声明常量**而非各台 `tabs()`：后者是**查看者上下文相关**的（如组长台按「组织者兜底进入」过滤）。
import { ORG_WORKSPACE_TAB_DECLS } from '../../capabilities/org-workspace.js?v=20261120a';
import { DISC_WORKSPACE_TAB_DECLS } from '../../capabilities/disc-workspace.js?v=20261120a';
import { LEADER_WORKSPACE_TAB_DECLS } from '../../capabilities/leader-workspace.js?v=20261120a';

/** 台 → 页签声明（归属可转移迁入取用；单一源＝各台能力模块的声明常量） */
const TRANSFER_HOME_DECLS = {
  org: ORG_WORKSPACE_TAB_DECLS,
  disc: DISC_WORKSPACE_TAB_DECLS,
  leader: LEADER_WORKSPACE_TAB_DECLS,
};



// B1-5 修复：URL 导航落点后抑制当前 tab 重渲染，防止二次 setState 重建 DOM 冲掉直达高亮。

// 条件抑制：仅当导航目标元素已在 DOM 中（高亮已展示）才抑制；目标缺失（延迟数据）放行补渲染。

const NAV_SUPPRESS_MS = 3000;



/**

 * 创建工作台入口壳实例

 * @param {Object} opts

 * @param {string} opts.accentRole      accent 角色键（resolveAccentRole 个性化）

 * @param {string} opts.scope           能力 scope（如 'workspace:org'）

 * @param {string} opts.capId           能力 id（如 'org-workspace'）

 * @param {string} opts.containerId     内容容器 id（如 'org-content'）

 * @param {string} opts.prefix          事件前缀（如 'org'）

 * @param {string} opts.storageKey      tab 存储键

 * @param {string} [opts.defaultTab]    默认 tab（缺省 'todo'）

 * @param {(state:Object, shell:Object)=>Object} [opts.renderCtxExtras] 渲染上下文扩展（角色特有数据）

 * @param {(state:Object, ctx:Object)=>string} [opts.topHtml] tab 栏上方区块（visitor 欢迎语）

 * @param {(state:Object)=>void} [opts.beforeRender] renderUI 内 _ensureTabBar 前的钩子（visitor 待办派生）

 * @param {(ctx:Object)=>string} [opts.extraRightHtml]  tab 栏右侧按钮区 HTML（汇报入口/发布按钮等）

 * @param {(container:Element, shell:Object)=>void} [opts.bindExtras] 额外绑定（bindReportEntry/招募按钮等）

 * @param {(nav:Object, state:Object, shell:Object)=>Object|void} opts.onNavTarget

 *        导航落点消费。nav={tfId, actId, view}。返回 { tabId, highlightSel, actDetail? }：

 *          tabId       要激活的 tab；highlightSel 高亮选择器（含 setState 详情直达时置空）

 *          返回 void 表示无落点（壳走条件抑制+重渲染路径）

 * @param {Object} opts.loadOptions     loadWorkspaceData 参数（role/storeInits/extraLoads/fallbackData/logTag）

 * @param {(a:Object)=>Object} [opts.mapFallbackActivities] 空表回退映射（缺省=leader 版通用映射）

 * @param {Object} [opts.fallbackExtras] 空表回退时随 activities 一并 setState 的附加状态（如支书 viewType/managementRole）

 */

/**
 * 能力未对当前身份开放时的**显式提示卡**（G1 第①项，2026-09-28）。
 * 不静默渲染空工作台：正常路径由 `core/boot/bootstrap.js` 的页门先行拦截，本卡是**组合后授权收窄**
 * （能力未对身份开放 / 能力被 config 收起）的兜底——判据落在事实上，不留静默（R-75）。
 */
function _renderCapabilityDenied(containerId, { capId, scope, role }) {
  const root = document.getElementById(containerId);
  if (!root) return;
  root.innerHTML = `
    <div class="card rounded-xl card-standard max-w-xl">
      <h2 class="font-title-cn text-base font-bold text-gray-800 mb-2">该工作台未对你的身份开放</h2>
      <p class="text-xs text-gray-600 leading-relaxed mb-1">你的身份不在该工作台的可达角色内，页面未渲染。</p>
      <p class="text-xs text-gray-500">如需访问，请联系管理员调整你的身份或工作台组合。</p>
    </div>`;
  console.warn(`[ws-shell] 能力 ${capId}（scope=${scope}）未对角色 ${role || '(未登录)'} 开放——已渲染显式提示卡`);
}

/**
 * （丁）归属可转移 · 真转移：按**模块主责快照**派生「本台该不该有这个页签」（2026-10-05 批次 379 · `D-771`）。
 * 判据单一源＝`core/domain/work-map.js`（`TRANSFERABLE_TAB_ROWS` ＋ `transferTabDecision`）；
 *   **只作用于已入表的 triples（模块 × 台 × 页签 id）**——未入表的页签一律原样保留。
 * ① 撤下：本台已注册、但该模块主责已改派给**别的登录主体** ⇒ 本台撤下；
 * ② 迁入：它台的可转移页签、本查看者**已是主责** ⇒ 追加到本台（页签定义**取自其原台的能力注册**＝同一份，不复制实现）；
 *    ⚠ 同 id 已在本台在位时**不追加**（如组长台自有「考勤管理」上传位）。
 * @param {Array} tabs 注册表页签（已过 config.modules / 个人顺序）
 * @param {string} pageKey 本台（`workspace:<page>` 的 `<page>`）
 * @param {string} scope 原始 scope（仅用于取能力注册）
 * @returns {Array} 定稿后的页签
 */
function applyTabTransfer(tabs, pageKey) {
  if (!pageKey || !Array.isArray(tabs) || !TRANSFERABLE_TAB_ROWS.length) return tabs;
  const me = (() => {
    try { return (typeof AuthStore?.getCurrentUser === 'function' && AuthStore.getCurrentUser()) || null; } catch (_) { return null; }
  })();
  const viewer = { role: (me && me.role) || null, personId: (me && (me.personId || me.id)) || null };
  let snapshot = null;
  try {
    const branchId = viewer.personId ? getBranchIdOfPerson(viewer.personId) : null;
    if (branchId) snapshot = expandWorkforce(getBranchWorkforce(branchId));
  } catch (_) { snapshot = null; }
  const decide = (row) => transferTabDecision(row, viewer, snapshot);

  // ① 撤下
  let out = tabs.filter((t) => {
    const row = t && transferRowOf(pageKey, t.id);
    return !row || decide(row) !== 'revoked';
  });

  // ② 迁入（页签定义取自其原台的能力注册；同 id 已在位则不追加）
  for (const row of TRANSFERABLE_TAB_ROWS) {
    if (row.page === pageKey) continue;
    if (decide(row) !== 'granted') continue;
    if (out.some((t) => t && t.id === row.id)) continue;
    const def = _homeTabDef(row);
    if (def) out = [...out, def];
  }
  return out;
}

/** 取该行「原台」的**同一份**页签声明（单一源复用，勿在本处另写 render） */
function _homeTabDef(row) {
  const decls = TRANSFER_HOME_DECLS[row.page];
  if (!Array.isArray(decls)) {
    console.warn(`[ws-shell] 归属可转移：未登记原台「${row.page}」的页签声明（须同批补 TRANSFER_HOME_DECLS）`);
    return null;
  }
  return decls.find((t) => t && t.id === row.id) || null;
}

export async function createWorkspaceShell(opts) {

  const {

    accentRole, scope, capId, containerId, prefix, storageKey,

    defaultTab = 'todo',

    renderCtxExtras,

    topHtml,

    beforeRender,

    extraRightHtml,

    bindExtras,

    onNavTarget,

    loadOptions,

    // R2-12：兜底映射不得伪造操作人（原 `|| 'u_exec'`）；缺失保持 null，读侧显示「—」。
    // R2-13：活动模型已下线 executor/supervisor，兜底映射不再生成。
    mapFallbackActivities = (a) => ({ ...a, visibility: 'branch', createdBy: a.createdBy || a.organizer || null, createdAt: a.createdAt || a.date || new Date().toISOString() }),

    fallbackExtras,

  } = opts;



  // R5A-01：工作台 `<base href="../">` 会把裸 `#main-content` 解析到 docs 根。

  // 静态 HTML 已写 `workspace/<page>.html#main-content` 作无 JS 兜底；这里再归一为

  // 「当前路径 + 当前查询串」，确保从带 `?tab=` 的深链进入时 skip link 不丢页签。

  const _skipLink = document.querySelector('a.skip-link[href]');

  if (_skipLink) {

    _skipLink.setAttribute('href', `${window.location.pathname}${window.location.search}#main-content`);

  }



  // ── U3a（2026-09-07）内容容器首帧占位：壳顶层 await（bootstrapPage/数据加载/首 tab import）

  // 期间 #xxx-content 不空载 0 高（原首帧 0 高 → 数据/模块到达时内容整块弹出弹跳）。

  // 注入骨架卡（固定 min-height）；_ensureTabBar 首建 innerHTML 时整体替换为 tab 栏 + 内容占位。

  // 视觉沿用首页骨架做法（dashboard/stats.js）；styles.css 不改、?v= 不动。

  const _shellRoot = document.getElementById(containerId);

  if (_shellRoot && !_shellRoot.dataset.wsShellPh) {

    _shellRoot.dataset.wsShellPh = '1';

    _shellRoot.innerHTML = tabContentSkeletonHtml();

  }



  // ── 壳实例状态（导航/抑制/高亮，等价于原入口模块级私有状态） ──

  let _tabBar = null;

  let _tabBarInited = false;

  // 2026-10-25 Task 1.2：首屏渲染完成信号（activate 已返回 Promise）——壳可据此知道首次渲染结束。
  let _firstRender = Promise.resolve(false);

  let _currentTab = defaultTab;

  let _navTarget = null;         // { tfId, actId } URL 导航目标（跨重渲染保持，定位完成后清除）

  let _highlightId = null;       // 高亮目标 id（快照变量：导航目标清除后仍供懒加载渲染读取）

  let _highlightSel = null;      // 导航目标元素选择器（用于条件抑制判断）

  let _navSuppressUntil = 0;



  // ── 时序修复（2026-09-10「归属显示不一致」；正确先例 settings-entry.js:1236-1244）──
  // header 品牌标题经 getHeaderTitle 读 mockDB.branches；bootstrapPage 内 renderHeader 若先于
  // 分支数据加载，登录人 h1 会落在「数据未加载」兜底名（T-075① 记录的坑）。
  // 故先完成 BranchService.loadDB() 再进入 bootstrapPage。
  // 2026-10-26 Task 2.2：data-loader Step1 的那次调用已由 `data/adapters/mock-adapter.js::loadDB` 的
  //   页面级幂等锁复用（只读一次 localStorage、只做一次种子修复 + applyDerivedFacts），不再双载。
  try {
    if (typeof BranchService.loadDB === 'function') BranchService.loadDB();
  } catch (e) {
    console.warn('[ws-shell] loadDB 预加载失败，header 标题待数据到达后刷新', e);
  }

  const { accent, accentRgba, accentBorder, user } = await bootstrapPage({ module: 'workspace', accentRole });



  /** 渲染上下文（供各 tab 模块使用；高亮目标由导航路径 3s 定时器清除，B1-5） */

  function _renderCtx(state) {

    const ctx = {

      accent, accentRgba, accentBorder,

      navTarget: _navTarget,

      highlightTfId: _highlightId,

      // 材料页深链（2026-10-20 IA 修复）：目标活动 id，各页签渲染后自行滚到对应行 / 卡片。
      // 与 legacy activityId 分开：不被各台 onNavTarget 劫持（只做定位，不切详情）。
      focusActivityId: _navTarget ? (_navTarget.focusActivityId || null) : null,

      // 待办 / 通知深链到「某一条业务记录」：各承载页签渲染后高亮该行；未命中由页签 toast。
      focusRecordId: _navTarget ? (_navTarget.focusRecordId || null) : null,

      onNavLocated: () => { /* 高亮目标存活至抑制窗口结束（B1-5） */ },

    };

    return renderCtxExtras ? { ...ctx, ...renderCtxExtras(state, ctx) } : ctx;

  }

  // A① 对象级深链锚点选择器（2026-09-10）：覆盖各承载 tab 已有的 data-* 锚点，data-id 兜底。
  // F09（2026-10-20）：带 highlightType 时**只匹配该类型的锚点**，避免同一个 id 在别的语义里串味；
  //   未给类型时保持原有全选择器兜底（零行为变化），并补 [data-act-id]（材料页 / 复盘卡需要）。
  const HIGHLIGHT_TYPE_SELECTORS = {
    p: (id) => [`[data-person-id="${id}"]`],
    a: (id) => [`[data-act-id="${id}"]`],
    t: (id) => [`[data-id="${id}"]`, `[data-tf-id="${id}"]`],
    rq: (id) => [`[data-rq-id="${id}"]`, `[data-rq-card="${id}"]`],
    tr: (id) => [`[data-tr-id="${id}"]`],
    mcr: (id) => [`[data-mc-request-id="${id}"]`],
    group: (id) => [`[data-group-key="${id}"]`],
  };

  function _objectHighlightSelector(id, type) {

    const typed = HIGHLIGHT_TYPE_SELECTORS[type];
    if (typed) return typed(id).join(',');

    return [
      `[data-group-key="${id}"]`,
      `[data-mcb-id="${id}"]`,
      `[data-tr-id="${id}"]`,
      `[data-rq-id="${id}"]`,
      `[data-rq-card="${id}"]`,

      `[data-archive-id="${id}"]`,

      `[data-act-id="${id}"]`,

      `[data-person-id="${id}"]`,

      `[data-id="${id}"]`,
    ].join(',');

  }

  // 目标对象可能随 tab 动态 import / 异步数据后到达 → 轮询定位（约 6s），命中即滚动 + 闪烁高亮。
  function _locateHighlightObject(sel, attempts = 20) {

    let el = null;

    try { el = document.querySelector(sel); } catch (_) { return; }

    if (el) {

      const target = el.closest('[data-mcb-row]') || el;

      smoothScroll(target, { block: 'center' });

      flashHighlight(target);

      return;

    }

    if (attempts > 0) setTimeout(() => _locateHighlightObject(sel, attempts - 1), 300);

  }



  /** 初始化 Tab 栏（仅首次构建，state 变化时仅刷新内容） */

  function _ensureTabBar(state) {

    const container = document.getElementById(containerId);

    if (!container || _tabBarInited) return;



    // 有待办必见待办（支书 2026-08-10 裁定）：tab bar 仅构建一次，天然一次性消费

    // R6-3「今天」置首（2026-09-06 支书裁：登录落点=今天、待办降第二页）后：

    // 显式 defaultTab='today' 的工作台不再被旧 priorityTab（任意未处理待办即跳待办）抢占——

    // 「今天」页已内建今天到期+逾期红标露头（待办必见新形态）；其余 defaultTab 语义不变。

    // S2（2026-09-12）：URL ?tab= 深链优先于「持久化记忆/默认 tab」——
    // 初始激活即目标 tab，避免先渲旧 tab 再 activate 目标造成的懒加载竞态覆盖。
    // （navTab/priorityTab 在下方 tabs 定稿后计算，避免 TDZ。）



    // M2e 注册表衔接：tab 清单经能力注册表读取（scope 能力），入口不再硬编码

    // requiredRoles 门禁消费（G1 第①项，2026-09-28）：**先按 viewer 角色查**——`getCapabilities`
    // 的 role 过滤即 requiredRoles 的单一源消费者（core/boot/registry.js:57）；查不到再按 scope **兜底**。
    // 两查皆空 ⇒ **显式拒绝**（渲染可读提示卡），不再静默渲染空壳。党委只读支部视图是独立页面，
    // 不通过支书工作台身份门跨台进入。
    const _viewerRole = (() => {
      try { return (typeof AuthStore?.getCurrentUser === 'function' && AuthStore.getCurrentUser()?.role) || null; } catch (_) { return null; }
    })();
    const cap = getCapabilities({ scope, role: _viewerRole }).find(c => c.id === capId)
      || getCapabilities({ scope }).find(c => c.id === capId);

    if (!cap) {
      _renderCapabilityDenied(containerId, { capId, scope, role: _viewerRole });
      return;
    }

    const rawTabs = typeof cap.tabs === 'function' ? cap.tabs() : [];

    // L2 支部工作流模块配置（2026-09-03 支书裁定：支书操作/tab 级/核心固定）：

    // 本支部 config.modules 决定业务 tab 显隐与顺序；党委工作台（party-committee）不受支部配置影响

    let tabs = rawTabs;
    let me = null;
    let personId = null;
    try {
      me = typeof AuthStore?.getCurrentUser === 'function' ? AuthStore.getCurrentUser() : null;
      personId = me && (me.personId || me.id);
      if (personId && scope !== 'workspace:party-committee' && me.role !== 'party-staff') {
        tabs = applyTabPolicy(rawTabs, getBranchIdOfPerson(personId), me.role);
      }
    } catch (e) {
      console.warn('[ws-shell] 支部工作流模块配置读取失败，按默认全开渲染', e);
    }
    // 个人 tab 顺序偏好（设置中心批2，2026-09-09 支书批准 v3）：个人顺序仅作用于业务组，
    // 核心组（注册表显式声明 coreTab: true，判定单一源 core/domain/constants.js::isCoreTab）保持注册序置前、
    // 不参与排序；无偏好/与默认等效 → 原样（默认零 diff）。
    // 党委工作台（party-committee）无核心组，业务页签同样支持个人顺序（不受支部配置影响）。
    try {
      if (personId) tabs = applyPersonalTabOrder(tabs, personId, scope);
    } catch (e) {
      console.warn('[ws-shell] 个人 tab 顺序偏好读取失败，按默认顺序渲染', e);
    }

    // （丁）归属可转移 · 真转移（2026-10-05 批次 379 · `D-771`）：
    //   支书口径「**主责 / 赋权一变，tab 随之转移到别人那里**」（`D-761` ③「这种调用关系是要 server 学习的！」）。
    //   **谁的模块，写侧页签就长在谁的工作台、原台不再显示**；判据**单一源＝core/domain/work-map.js**
    //   （`TRANSFERABLE_TAB_ROWS` 复合键（模块 × 台 × 页签 id）＋ `transferTabDecision` 按分工快照判），**前端不写死**。
    //   ⚠ 只在**已入表**的页签上生效；未入表者（各台职责/上传位）一律不受影响（缺省分工下零变化）。
    try {
      tabs = applyTabTransfer(tabs, (scope || '').replace(/^workspace:/, ''));
    } catch (e) {
      console.warn('[ws-shell] 归属可转移派生失败，按原注册渲染', e);
    }

    // tab 合并/改名后的旧深链兼容（2026-09-15 纪检台：「补课」并入「考勤管理」）：
    // 旧 ?tab=<旧id> 落到承接 tab；仅当清单不含该 id 时按别名解析（清单命中优先，零影响现行 id）。
    // 已废止的旧 id（如纪检台「制度与文本」mailbox）不设别名。
    // 2026-10-20 IA 修复批次：四台旧 id 一次性补齐（A04 org / A05-A06 党委 / 宣传 tf-view）。
    // 2026-10-25 IA 62→45（spec Task 5）：17 个删/降项的旧深链**全量登记**——值可为
    //   ① 字符串（承接页签 id，零附加落点）；② 对象 `{ tab, section?, filter?, lane? }`
    //   （页内落点参数，见 `_navTarget` 解析）；③ 跨台迁移走 `_legacyPageRedirects`（页面级重定向）。
    const _legacyTabAliases = {
      'workspace:secretary': {
        'tf-view': { tab: 'overview', section: 'insight' },      // 知情查看 → 全局概况页内卡
      },
      'workspace:org': {
        'tf-view': { tab: 'taskforce' },                          // 2026-10-20 A04 既有
        calendar: { tab: 'overview', section: 'calendar' },       // 活动日历 → 工作概况折叠卡
        'my-dispatch': { tab: 'todo', filter: 'dispatch' },       // 我的处置 → 待办「我经办的反馈」
      },
      'workspace:prop': {
        'tf-view': { tab: 'kanban' },                             // 2026-10-20 A02 既有
        calendar: { tab: 'overview', section: 'calendar' },
        'my-dispatch': { tab: 'todo', filter: 'dispatch' },
        tasks: { tab: 'kanban', lane: 'tasks' },                  // 宣传任务 → 项目看板泳道
      },
      'workspace:disc': {
        makeup: { tab: 'attendance' },                            // 2026-09-15 既有
        'tf-view': { tab: 'overview', section: 'calendar' },      // 原落 calendar，页签已降级 ⇒ 落页内卡
        calendar: { tab: 'overview', section: 'calendar' },
        'my-dispatch': { tab: 'todo', filter: 'dispatch' },
      },
      'workspace:leader': {
        calendar: { tab: 'overview', section: 'calendar' },
        'my-dispatch': { tab: 'todo', filter: 'dispatch' },
        'tf-view': { tab: 'members', section: 'groups' },         // 知情查看 → 组员进展「其他党小组」独立区
        inspection: { tab: 'members', section: 'inspection' },    // 考察管理 → 组员进展页内「上传考察」
      },
      'workspace:visitor': {
        'my-dispatch': { tab: 'todo', filter: 'dispatch' },
        'tf-view': { tab: 'projects', section: 'taskforce' },     // 专班动态 → 项目分工「专班」区
        'thought-report': { tab: 'growth', section: 'thought' },  // 三页签合并 → 我的成长
        inspection: { tab: 'growth', section: 'inspection' },
        review: { tab: 'growth', section: 'review' },
      },
      'workspace:party-committee': { monitor: 'branches', 'governance-overview': 'review' },
    }[scope] || {};

    // 跨台迁移（页面级）：旧页签整页收口到别的台（目前仅支书台「成员流动」→ 组织台本位）。
    const _legacyPageRedirects = {
      'workspace:secretary': { 'member-flow': 'org.html?tab=member-flow&legacy=member-flow' },
    }[scope] || {};

    // 旧页签标签（toast 用）——只登记会走重定向的 id。
    const _legacyTabLabels = {
      'tf-view': '知情查看', 'member-flow': '成员流动', calendar: '活动日历', 'my-dispatch': '我的处置',
      tasks: '宣传任务', inspection: '考察管理', 'thought-report': '思想汇报', review: '我的复盘',
    };
    const _aliasOf = (id) => {
      if (tabs.some(t => t && t.id === id)) return null;
      const a = _legacyTabAliases[id];
      if (!a) return null;
      return typeof a === 'string' ? { tab: a } : a;
    };

    // 2026-10-25：跨台重定向（不渲染本页壳，直接换页；落地页 toast 说明）。
    const _requestedId = _navTarget && _navTarget.tab ? _navTarget.tab : '';
    const _pageRedirect = _requestedId ? _legacyPageRedirects[_requestedId] : '';
    if (_pageRedirect) {
      const _cleanRedirect = pageHref(_pageRedirect);
      try { window.location.replace(_cleanRedirect); } catch (_) { window.location = _cleanRedirect; }
      return;
    }

    const _alias = _requestedId ? _aliasOf(_requestedId) : null;
    if (_alias) {
      // 页内落点参数随旧 id 一起改签（URL 显式给出的 section/filter/lane 优先）。
      if (_alias.section && !_navTarget.section) _navTarget.section = _alias.section;
      if (_alias.filter && !_navTarget.filter) _navTarget.filter = _alias.filter;
      if (_alias.lane && !_navTarget.lane) _navTarget.lane = _alias.lane;
    }

    // 跨台迁移落地说明（2026-10-25）：`?legacy=<旧id>` → 一次 toast，指明入口已收口到本台。
    if (!window.__wsLegacyNoticeShown) {
      let legacyId = '';
      try { legacyId = new URLSearchParams(window.location.search).get('legacy') || ''; } catch (_) { /* 非浏览器环境 */ }
      if (legacyId) {
        window.__wsLegacyNoticeShown = true;
        setTimeout(() => showToast('info', `「${_legacyTabLabels[legacyId] || legacyId}」入口已收口到本台，已为你跳转`), 400);
      }
    }
    const _resolveTabId = (id) => {
      if (!id) return id;
      if (tabs.some(t => t && t.id === id)) return id;
      return _aliasOf(id)?.tab || id;
    };

    // S2：tabs 定稿后计算初始激活优先级（URL ?tab= > 有待办必见待办 > 记忆/默认）
    const navTabId = _navTarget && _navTarget.tab ? _resolveTabId(_navTarget.tab) : undefined;
    const navTab = (navTabId && tabs.some(t => t && t.id === navTabId))
      ? navTabId
      : undefined;
    // F08（2026-10-20）：?tab= 在别名解析后仍不在本台可见清单 → **不静默落默认 tab**，
    // 在内容区上方给一条可见提示（否则用户会以为链接坏了）。
    const navTabMissing = !!(navTabId && !navTab);
    // 旧页签深链重定向的可见说明（2026-10-25 IA 62→45）：不静默改道。
    if (_alias && navTab) {
      const from = _legacyTabLabels[_requestedId] || _requestedId;
      const toLabel = (tabs.find(t => t && t.id === navTab) || {}).label || navTab;
      setTimeout(() => showToast('info', `「${from}」已并入「${toLabel}」，已为你跳转`), 400);
    }
    const priorityTab = navTab || (defaultTab === 'today'
      ? undefined
      : (loadOptions.role && TodoStore.getGroupedByAction(loadOptions.role).length > 0 ? 'todo' : undefined));



    _tabBar = renderTabBar({

      prefix,

      tabs,

      accentColor: { accent, accentRgba, accentBorder },

      // 2026-10-25 Task 1.1：传**函数**而非建栏时快照——tab-bar 每次点击 / activate 时取最新 state
      //   （原为 `_renderCtx(state)` 一次性冻结 ⇒ 切月 setState 后切走再切回仍显旧月份）。
      renderCtx: () => _renderCtx(getAppState()),

      storageKey,

      defaultTab,

      priorityTab,

      extraRightHtml: extraRightHtml ? extraRightHtml({ accent, accentRgba, accentBorder }) : '',

      onTabChange: (tabId) => { _currentTab = tabId; },

    });



    container.innerHTML = _tabBar.html;

    _tabBar.bindEvents(container);

    bindExtras?.(container, { accent, accentRgba, accentBorder, renderCtx: _renderCtx, getState: getAppState });

    _firstRender = _tabBar.activate(_tabBar.activeTab);

    _tabBarInited = true;

    _currentTab = _tabBar.currentTab;

    if (navTabMissing) _renderMissingTabNotice(container, _navTarget ? _navTarget.tab : '', tabs);

  }

  /**
   * F08：URL ?tab= 不可用时的可见提示（＋「回今天」）。
   * 提示放在页签栏与内容容器之间——各 tab 的 render 只重写自己的内容容器，不会把提示冲掉。
   */
  function _renderMissingTabNotice(container, requestedTab, tabs) {
    if (!container || container.querySelector('[data-ws-tab-notice]')) return;
    console.warn(`[ws-shell] ?tab=${requestedTab} 不在本台可见页签（含别名解析后），已回退默认页签并显示提示`);
    const fallbackTab = tabs.some(t => t && t.id === 'today') ? 'today' : (tabs[0] && tabs[0].id);
    const html = `<div data-ws-tab-notice role="status" class="card rounded-xl px-4 py-2.5 mb-3 flex items-center justify-between gap-3 flex-wrap">
      <p class="text-xs text-[var(--status-warning-text)]">该页签已调整或对本角色不可用。</p>
      <button type="button" class="btn-outline text-xs px-3 py-1.5" data-ws-tab-notice-home style="cursor:pointer;">回今天</button>
    </div>`;
    const contentEl = container.querySelector(`#${prefix}-tab-content`);
    if (contentEl) contentEl.insertAdjacentHTML('beforebegin', html);
    else container.insertAdjacentHTML('afterbegin', html);
    container.querySelector('[data-ws-tab-notice-home]')?.addEventListener('click', () => {
      container.querySelector('[data-ws-tab-notice]')?.remove();
      if (fallbackTab && _tabBar) _tabBar.activate(fallbackTab, _renderCtx(getAppState()));
    });
  }



  /** 渲染当前激活 Tab 内容（state 变化时增量刷新）。
   *  2026-10-25 Task 1.2：与点击共用 tab-bar 的同一套生命周期（seq / 去重 / **清 `dataset.currentTab`** /
   *  等待 Promise / 失败可见 / 陈旧写回丢弃）——不再直调 `tab.render`、不再只 `.catch` 不等待。 */
  function _renderCurrentTab(state) {

    if (!_tabBarInited || !_tabBar) return Promise.resolve(false);

    return _tabBar.renderCurrent(_renderCtx(state));

  }



  function renderUI(state) {

    let activities = state.activities || [];

    // U3a（2026-09-07）：首载 LOADING 且尚无数据 → 跳过业务 tab 渲染（内容容器保持壳骨架占位），

    // 等数据完成（IDLE）后一次渲染——消除「LOADING 用空数据先渲一遍 → IDLE 数据到达再整块替换」

    // 的二次整块替换/内容闪跳。守卫在 fallback 种子映射之前：LOADING 期不预填数据触发额外渲染轮。

    // 参照正确做法 main-entry.js:55-59（isLoading 守卫；dashboard 因骨架渲染需求保留 LOADING 帧）。

    if (state.status === STATE.LOADING && activities.length === 0) return;

    const { fallbackData } = loadOptions;

    if (activities.length === 0 && fallbackData) {

      const all = typeof fallbackData === 'function' ? fallbackData() : [];

      if (all.length > 0) {

        setState({ activities: filterActivitiesForViewer(all, AuthStore.getCurrentUser()?.role).map(mapFallbackActivities), ...(fallbackExtras || {}) });

        return;

      }

    }



    const container = document.getElementById(containerId);

    if (!container) return;

    // ── S2（2026-09-12）：URL 深链参数必须在首个 tab 初始化之前提取 ──
    // 否则 _ensureTabBar 先按持久化/默认 tab 渲染内容，随后 activate(URL tab) 又触发第二次渲染；
    // 两个懒加载动态 import 的完成顺序不定 → 旧 tab 内容后到、覆盖目标 tab → 「高亮目标、内容仍是旧 tab」。
    // 提前提取后初始 tab 直接 = URL 指定 tab，全程只渲染一次，消除「持久化 tab 渲染」与「URL tab 渲染」竞态。
    if (!_navTarget) {

      const urlParams = CrossPageState.getURLParams();

      const tfId = urlParams.taskforceId;

      const actId = urlParams.activityId;

      // A① 通知对象级深链（2026-09-10）：workspace/<page>.html?tab=<tabId>&highlight=<objectId>。
      // 复用首页导航同一落点通道；未携带时行为零变化（无新协议，tab/highlight 为叠加参数）。
      // 页签条自身写入的 `?tab=`（history.state.tabSync）只用于分享 / 回读当前态，
      //   不得当成「外部导航目标」反复消费——否则每次 setState 都会命中导航抑制、当前 tab 不重渲染。
      const tab = (history.state && history.state.tabSync) ? null : (urlParams.tab || null);

      const hl = urlParams.highlight || null;

      // F09：对象类型（p/a/t/rq/tr/mcr/group）；缺省＝沿用全选择器兜底。
      const highlightType = urlParams.highlightType || null;

      // 材料闭环深链（2026-10-20）：focusActivityId 只做「滚到本场并闪烁」，**不进 legacy 导航分支**，
      // 免得被各台 onNavTarget 当成 activityId 打开详情。
      const focusActivityId = urlParams.focusActivityId || null;

      const focusRecordId = urlParams.focusRecordId || null;

      // 2026-10-25 IA 62→45：页内落点参数（旧页签降级后的落点）——
      //   `section`＝页内分区（insight / calendar / groups / inspection / thought / review / taskforce）、
      //   `filter`＝页内筛选（auth / dispatch）、`lane`＝看板泳道（tasks）。
      const section = urlParams.section || null;

      const filter = urlParams.filter || null;

      const lane = urlParams.lane || null;

      if (tfId || actId || urlParams.view === 'activities' || tab || hl || focusActivityId || focusRecordId || section || filter || lane) {

        _navTarget = { tfId, actId, view: urlParams.view === 'activities', tab, hl, highlightType, focusActivityId, focusRecordId, section, filter, lane };

        CrossPageState.clearParam('activityId');

        CrossPageState.clearParam('taskforceId');

        CrossPageState.clearParam('view');

        CrossPageState.clearParam('tab');

        CrossPageState.clearParam('highlight');

        CrossPageState.clearParam('highlightType');

        CrossPageState.clearParam('focusActivityId');

        CrossPageState.clearParam('focusRecordId');

        CrossPageState.clearParam('section');

        CrossPageState.clearParam('filter');

        CrossPageState.clearParam('lane');

      }

    }

    beforeRender?.(state);

    _ensureTabBar(state);

    if (_navTarget) {

      _navSuppressUntil = Date.now() + NAV_SUPPRESS_MS; // B1-5：抑制后续 setState 重渲染冲掉直达高亮

      // A① ?tab=&highlight=：初始 tab 已由 _ensureTabBar 以 _navTarget.tab 优先激活（见壳内 navTab），
      // 此处仅在「初始激活未落到目标」（如首次渲染缺数据）时兜底补激活；同一 tab 经 tab-bar 去重，不产生双渲染。
      if (_navTarget.tab && _tabBar && Array.isArray(_tabBar.tabs) && _tabBar.tabs.some(t => t.id === _navTarget.tab)
        && _currentTab !== _navTarget.tab) {

        _currentTab = _navTarget.tab;

        _tabBar.activate(_navTarget.tab, _renderCtx(state));

      }

      if (_navTarget.hl) {

        const hlId = _navTarget.hl;

        _highlightId = hlId;

        _highlightSel = _objectHighlightSelector(hlId, _navTarget.highlightType);

        _locateHighlightObject(_highlightSel);

        // F09：高亮只服务首屏定位——3 秒后清掉快照，避免后续重渲染仍把旧对象当落点。
        setTimeout(() => { if (_highlightId === hlId) { _highlightId = null; _highlightSel = null; } }, NAV_SUPPRESS_MS);

      }

      // 既有首页导航落点（activityId/taskforceId/view）：仅旧参数在场时交角色特定 onNavTarget 消费，
      // 避免 tab/highlight 独占时被各台默认落点（如支书台默认 activate('calendar')）覆盖。
      const hasLegacyNav = !!(_navTarget.tfId || _navTarget.actId || _navTarget.view);

      const handled = (hasLegacyNav && typeof onNavTarget === 'function')

        ? onNavTarget(_navTarget, state, {

            activate: (tabId, ctx) => { _currentTab = tabId; return _tabBar.activate(tabId, ctx || _renderCtx(state)); },

            setHighlight: (id, sel) => { _highlightId = id; _highlightSel = sel; if (id) setTimeout(() => { _highlightId = null; _highlightSel = null; }, NAV_SUPPRESS_MS); },

            renderCtx: (s) => _renderCtx(s || state),

            getState: getAppState,

          })

        : null;

      if (handled !== false || _navTarget.tab || _navTarget.hl) {

        if (handled?.tabId) { _currentTab = handled.tabId; }

        if (handled?.highlightSel) { _highlightId = handled.highlightId ?? _highlightId; _highlightSel = handled.highlightSel; if (handled.highlightId) setTimeout(() => { _highlightId = null; _highlightSel = null; }, NAV_SUPPRESS_MS); }

        _navTarget = null;

      }

      return;

    }

    // B1-5 条件抑制：仅当导航目标已在 DOM（高亮已展示）时跳过重渲染；目标缺失放行补渲染

    if (Date.now() < _navSuppressUntil && (!_highlightSel || document.querySelector(_highlightSel))) return;

    // 非落点路径：用最新数据刷新当前 tab（对齐单体版每次 setState 重渲染当前 tab 的行为）

    _renderCurrentTab(state);

  }



  registerRenderCallback(renderUI);



  // 初始化待办种子数据 + 工作台数据加载

  if (loadOptions.seedTodos) loadOptions.seedTodos();

  loadWorkspaceData(loadOptions);



  return { renderUI, get firstRender() { return _firstRender; } };

}

