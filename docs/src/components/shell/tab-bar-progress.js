// role: [工程师]+[AI]
// components/shell/tab-bar-progress.js — 页签加载骨架 / 失败错误卡 / 壳层路由进度条
// S4 批次 682 自 tab-bar.js 切出（设计口径随代码一并搬迁；tab-bar.js 只留页签渲染与激活）。
//
// 角色识别层（原 tab-bar 头注）：tab 激活态 = 主题色三件套渲染（支书 2026-08-08 三审定稿）。
//   前三轮把 tab 强行为品牌金（半透明 0.14/0.30 → 实色 #FFD700），支书全部否决——
//   金是品牌合规色，含义多、受对比度牵制反复变色。回归「每个人各自的主题色」：
//   各工作台 bootstrapPage 传入 accentColor，统一渲染 = 浅底 rgba(X,0.1) + 边框 rgba(X,0.3) + X 文字。
//
// U3a（2026-09-07）壳层内容区加载占位 ——「卡片先占位不弹跳」；2026-10-27 Task 10 改口径：
//   1) 空容器 → 立即铺 3 条卡形骨架 +「正在加载…」，固定 min-height 防 0 高弹跳；
//   2) 已有旧内容 → 旧内容先原样保留，超过 120ms 仍未完成才淡出并换骨架；<120ms 直接淡入；
//   3) 新内容淡入 180ms + 8px 位移；不整块压暗、不插「加载中」文本行；
//   4) 动效编排预算 ≤1s（数据等待由 8s 超时错误卡兜底）；5) reduced-motion 只淡入 80ms、无位移。
//   样式在 ./tab-loading.css（组件单独文件，styles.css 不改；由本模块动态注入 <link>）。

import { pageHref } from '../../core/base/page-url.js?v=20261120a';

export const TAB_LOADING_SKELETON_DELAY_MS = 120;

/** 旧内容淡出时长（与 --motion-fast 同档） */

export const TAB_CONTENT_FADE_OUT_MS = 120;

/** 新内容淡入时长（150–200ms 区间） */

export const TAB_CONTENT_FADE_IN_MS = 180;

/** 新内容淡入时的位移（自下而上 8px） */

export const TAB_CONTENT_SHIFT_PX = 8;

/** 减少动效时只淡入的时长（无位移） */

export const TAB_CONTENT_FADE_IN_REDUCED_MS = 80;

/** 加载动效编排预算上限：骨架脉冲在 1s 后收敛（数据等待仍由 8s 超时兜底） */

export const TAB_LOADING_SKELETON_MAX_MS = 1000;



/** 内容区加载骨架 HTML（首帧 / import 完成前注入；3 条卡形 + 「正在加载…」，固定 min-height 防弹跳）
 *  2026-11-03 批次 531（F-15）：骨架形态跟页签载体走——`_paintSkeleton` 按上一帧内容选
 *  `list` / `table`，缺省（首帧 / 壳期 / 非列表页）仍是 3 条卡形，不动既有输出。 */

export function tabContentSkeletonHtml(text = '正在加载…') {

  const shape = _skeletonShapeHtml();

  return `

    <div data-ws-tab-loading-bar class="ws-tab-skeleton" role="status" aria-live="polite" aria-busy="true" style="min-height:clamp(320px, 52vh, 560px)">

      <div class="ws-tab-skeleton-head">

        <span class="ws-tab-skeleton-spinner" aria-hidden="true"></span>

        <span class="ws-tab-skeleton-text">${text}</span>

      </div>

      ${shape}

    </div>`;

}

/** 当前页签首帧骨架形态（缺省 `card`；由 `_paintSkeleton` 按上一帧内容临时改写后复位） */
let _skeletonVariant = 'card';

/** 骨架占位形态：list＝行式明细 / table＝表格 / card＝既有 3 条卡形 */
export function _skeletonShapeHtml() {
  if (_skeletonVariant === 'list' || _skeletonVariant === 'table') {
    const cellW = _skeletonVariant === 'table';
    const row = () => (cellW
      ? `<div class="flex items-center gap-3">${'<div class="skeleton-line h-4 flex-1 animate-pulse"></div>'.repeat(4)}</div>`
      : `<div class="flex items-center gap-3">
          <div class="skeleton-line h-4 w-8 animate-pulse"></div>
          <div class="skeleton-line h-4 flex-1 animate-pulse"></div>
          <div class="skeleton-line h-4 w-16 animate-pulse"></div>
        </div>`);
    return `<div class="flex flex-col gap-2" aria-hidden="true">${Array.from({ length: 5 }, row).join('')}</div>`;
  }
  return `
      <div class="ws-tab-skeleton-row ws-tab-skeleton-row--tall" aria-hidden="true"></div>

      <div class="ws-tab-skeleton-row" aria-hidden="true"></div>

      <div class="ws-tab-skeleton-row" aria-hidden="true"></div>
`;
}

/** 按页签上一帧的真实载体判定骨架形态（无旧内容 ⇒ card，保持原样） */
export function _skeletonVariantFor(el) {
  try {
    if (!el || typeof el.querySelector !== 'function') return 'card';
    if (el.querySelector('table')) return 'table';
    if (el.querySelector('.list-row')) return 'list';
  } catch (_) { /* 非浏览器环境忽略 */ }
  return 'card';
}

/** 骨架 HTML 出口：按目标容器挑形态，改写在内部完成并复位（调用方不持有内部 variant 状态） */
export function skeletonHtmlFor(el) {
  _skeletonVariant = _skeletonVariantFor(el);
  const html = tabContentSkeletonHtml();
  _skeletonVariant = 'card';
  return html;
}

/** 2026-11-01：页签模块加载失败的文案（说明「为什么 + 怎么办」；不暴露模块文件名 / 版本戳，也不用「请刷新」）。
 *  组件只有一行正文，故说明句并入主文案第二句。 */
export const TAB_MODULE_FAILURE_COPY = '这个页签没打开，页面可能刚更新过。数据没有丢失，重新载入一下就好';

/** reload 分支按钮文案（与自动自愈动作同一句话） */
export const TAB_RELOAD_LABEL = '重新载入';

/** R3-U03：页签加载 / 刷新失败统一错误卡（**单一源**：tab-bar 切页签失败 与 workspace-shell
 *  数据刷新失败 渲染同一张卡；重试按钮标记 `data-ws-tab-retry`，绑定由各自调用方负责）。 */
export function tabErrorCardHtml(message = '这个页签暂时没加载出来', { action = 'retry' } = {}) {
  return `
      <div class="card rounded-xl card-standard text-center" data-ws-tab-error role="alert">
        <p class="text-sm text-gray-600">${message}</p>
        ${action === 'reload' ? `<button type="button" class="btn-outline text-xs px-3 py-1.5 mt-3" data-ws-tab-reload>${TAB_RELOAD_LABEL}</button>` : '<button type="button" class="btn-outline text-xs px-3 py-1.5 mt-3" data-ws-tab-retry>重试</button>'}
      </div>`;
}

/**
 * 页内失败态（2026-10-25 Task 1.3）：容器 / 节点缺失、页内动态 import 失败统一走这一处——
 * 错误卡 + 重试，替代「静默 return」。宿主不可用时返回 false（调用方再退 toast）。
 * @param {Element|null} host 承载错误卡的容器
 * @param {{ onRetry?: Function, message?: string, action?: 'retry'|'reload' }} [opts]
 * @returns {boolean} 是否已渲染
 */
export function mountTabFailure(host, { onRetry, message = '加载失败，重试', action = 'retry' } = {}) {
  if (!host) return false;
  host.innerHTML = tabErrorCardHtml(message, { action });
  if (action === 'reload') {
    host.querySelector('[data-ws-tab-reload]')?.addEventListener('click', () => {
      try { window.location.reload(); } catch (e) { console.error('[tab-bar] 刷新失败', e); }
    });
    return true;
  }
  host.querySelector('[data-ws-tab-retry]')?.addEventListener('click', () => {
    try { onRetry?.(); } catch (e) { console.error('[tab-bar] 重试失败', e); }
  });
  return true;
}

/** 2026-10-25 Task 1.4：loading 占位上限（≤8s）。promise 永不落定时解除 pointer-events:none / 灰化，
 *  停止 animate-pulse / animate-spin，并给出可见「加载超时」与重试入口——不得永久灰化。 */
export const TAB_LOADING_TIMEOUT_MS = 8000;

export const FALLBACK_ACCENT = {

  accent: '#B91C1C',                  // 党建红（默认兜底，与支书主题色同源）

};

// 2026-11-04 批次 534（Task 5.4）：渲染层彩色 rgba 清零，改 color-mix（值逐字等价）；
// 色值只在上面写一次，避免同一 hex 在本文件重复。
FALLBACK_ACCENT.accentRgba = `color-mix(in srgb, ${FALLBACK_ACCENT.accent} 10%, transparent)`;
FALLBACK_ACCENT.accentBorder = `color-mix(in srgb, ${FALLBACK_ACCENT.accent} 30%, transparent)`;



// ════════════════════════════════════════════════════════════════
//  组件样式 / 跨文档跳转过渡（2026-10-27 Task 10）
//   · 样式单独落 `./tab-loading.css`（styles.css 禁改），模块加载时注入 <link>；
//   · 页面跳转：顶部 2px 品牌色进度条 + 内容淡出 120ms；落地首屏 skeleton 由 workspace-shell
//     复用 `tabContentSkeletonHtml()` 铺出，新内容统一走 180ms 淡入（见 `_playContentEnter`）。
// ════════════════════════════════════════════════════════════════

/** 离开当前文档前的淡出时长（与 TAB_CONTENT_FADE_OUT_MS 同档） */
export const ROUTE_LEAVE_MS = 120;

const TAB_LOADING_CSS_URL = new URL('./tab-loading.css?v=20261120a', import.meta.url).href;

const ROUTE_PROGRESS_ID = 'ws-route-progress';

let _loadingStylesInjected = false;

/** 注入组件样式（幂等；非浏览器环境静默跳过） */
export function _ensureTabLoadingStyles() {
  if (_loadingStylesInjected || typeof document === 'undefined') return;
  _loadingStylesInjected = true;
  try {
    if (document.getElementById('ws-tab-loading-css')) return;
    const link = document.createElement('link');
    link.id = 'ws-tab-loading-css';
    link.rel = 'stylesheet';
    link.href = TAB_LOADING_CSS_URL;
    (document.head || document.documentElement).appendChild(link);
  } catch (_) { /* 样式加载失败不阻断页签切换 */ }
}

/** 是否声明了「减少动效」偏好（无 window 的 node 环境一律 false） */
export function _prefersReducedMotion() {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (_) {
    return false;
  }
}

/** 顶部进度条节点（懒创建；非浏览器环境返回 null） */
export function _routeProgressEl() {
  if (typeof document === 'undefined') return null;
  let el = document.getElementById(ROUTE_PROGRESS_ID);
  if (el) return el;
  el = document.createElement('div');
  el.id = ROUTE_PROGRESS_ID;
  el.className = 'ws-route-progress';
  el.setAttribute('role', 'presentation');
  el.setAttribute('aria-hidden', 'true');
  (document.body || document.documentElement).appendChild(el);
  return el;
}

/** 离开前显示顶部 2px 进度条（品牌色；reduced-motion 下静默为静态条） */
export function _showRouteProgress() {
  const el = _routeProgressEl();
  if (!el) return;
  delete el.dataset.done;
  el.dataset.active = '1';
  if (typeof el.getBoundingClientRect === 'function') void el.getBoundingClientRect();
}

/** 页面主内容容器（淡出用；取第一个可用的壳/主区） */
export function _pageStageEl() {
  if (typeof document === 'undefined') return null;
  return document.querySelector('main')
    || document.getElementById('app')
    || document.querySelector('.app-main')
    || document.querySelector('.ws-shell-root')
    || document.body
    || null;
}

/** 离开前淡出当前内容 120ms（不白屏硬跳；reduced-motion 时直接跳转） */
export function _fadeOutPage() {
  const stage = _pageStageEl();
  if (!stage || !stage.classList) return;
  stage.dataset.wsRouteLeaving = '1';
  stage.classList.add('ws-tab-stage', 'is-leaving');
}

/** 重置跳转视觉（pageshow / bfcache 回退） */
export function _resetRouteVisuals() {
  if (typeof document === 'undefined') return;
  const bar = document.getElementById(ROUTE_PROGRESS_ID);
  if (bar) { delete bar.dataset.active; delete bar.dataset.done; }
  document.querySelectorAll('[data-ws-route-leaving]').forEach((n) => {
    n.classList.remove('is-leaving');
    delete n.dataset.wsRouteLeaving;
  });
}

/** 同源文档跳转拦截：显示进度条 + 淡出后落地（仅左键、无修饰键、非新窗口 / 下载 / 纯锚点） */
export function _onRouteClick(event) {
  if (!event || event.defaultPrevented) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = event.target;
  const anchor = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
  if (!anchor) return;
  if (anchor.target && anchor.target !== '_self') return;
  if (anchor.hasAttribute('download')) return;
  const raw = anchor.getAttribute('href');
  if (!raw || raw.startsWith('#')) return;
  let url;
  try { url = new URL(anchor.href, window.location.href); } catch (_) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== window.location.origin) return;
  const here = new URL(window.location.href);
  if (url.hash && url.pathname === here.pathname && url.search === here.search) return; // 仅锚点
  if (url.href === here.href) return;
  event.preventDefault();
  _showRouteProgress();
  _fadeOutPage();
  window.setTimeout(() => { window.location.assign(pageHref(url.href)); }, _prefersReducedMotion() ? 0 : ROUTE_LEAVE_MS);
}

let _routeHooked = false;

/** 安装页面跳转进度条（幂等；tab-bar 模块加载时自动调用） */
export function installNavigationProgress() {
  if (_routeHooked || typeof document === 'undefined' || typeof window === 'undefined') return;
  _routeHooked = true;
  _ensureTabLoadingStyles();
  try {
    document.addEventListener('click', _onRouteClick);
    // JS 主动跳转（location.href=）无法拦截点击：至少离开前亮出进度条
    window.addEventListener('pagehide', _showRouteProgress);
    window.addEventListener('pageshow', _resetRouteVisuals);
  } catch (_) { /* 宿主不支持事件绑定时静默降级 */ }
}

/**
 * 渲染 Tab 栏并绑定切换事件

 *

 * 统一 9 个 entry 中重复的 Tab 切换逻辑：

 *   - 生成 Tab 按钮组 HTML

 *   - 绑定点击切换事件（样式切换 + 内容渲染）

 *   - 自动激活默认 Tab

 *

 * @param {Object} opts

 * @param {string} opts.prefix           — 命名前缀，用于生成 CSS 类名 / data 属性 / 容器 ID

 *                                         如 'leader' → .leader-tab-btn / data-leader-tab / #leader-tab-content

 * @param {Array<{id: string, label: string, render: Function}>} opts.tabs — Tab 定义

 * @param {{ accent: string, accentRgba: string, accentBorder: string }} opts.accentColor — 强调色三件套

 * @param {string} [opts.defaultTab]     — 默认激活的 Tab ID（默认取 tabs[0].id）

 * @param {string} [opts.extraRightHtml] — Tab 栏右侧额外 HTML（如"发布招募"按钮）

 * @param {Object} [opts.renderCtx]      — 传递给 render 函数的上下文对象

 * @param {Function} [opts.onTabChange]  — Tab 切换回调 (tabId: string, tab: Object) => void

 * @param {string} [opts.priorityTab]    — 优先激活的 Tab ID（覆盖 localStorage 记忆）。

 *                                        语义 = "有待办必见待办"（支书 2026-08-10 裁定）：

 *                                        调用方仅在首次渲染时传入（一次性消费），

 *                                        避免 setState 重渲染反复覆盖用户正在看的 Tab。

 *

 * @returns {{ html: string, activate: (tabId: string, ctx?: Object) => void }}

 *   - html: Tab 栏 + 内容容器的 HTML 字符串

 *   - activate: 手动激活指定 Tab 的方法

 *   - currentTab: 当前激活的 Tab ID（getter）

 *   - tabs: Tab 定义数组（懒加载场景下供外部按 id 查找并渲染当前 Tab）

 */

