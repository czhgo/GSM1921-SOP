// role: [工程师]+[AI]
// main-entry.js — 主页入口（调度层，方案 B 入口拆分 2026-08-29）
// index.html 专属，处理 dashboard 全量数据渲染；
// 各区块渲染已拆至 components/dashboard/：stats（统计卡+考勤弹窗）/ activity-panel（活动日历+列表）/ taskforce-list / gallery。
// 本文件仅保留：bootstrap、工作台链接修正、renderUI 调度、renderDashboard 组装+导航委托、数据变更即时刷新。

import { BranchService } from '../../services/core/runtime.js?v=20261120a';
import { STATE, setState, registerRenderCallback, getAppState } from '../../core/base/state.js?v=20261120a';
import { NoticeStore } from '../../services/governance/notice.js?v=20261120a';
// 视图层独立：renderNoticeList 属「通知视图层」（G1 第③项服务层不产 UI，2026-09-28 迁出）
import { renderNoticeList } from '../../components/governance/views/notice-view.js?v=20261120a';
import { TaskForceRecordStore } from '../../services/activity/taskforce.js?v=20261120a';
import { getBasePath, escHtml } from '../../core/base/utils.js?v=20261120a';
import { loadAttendanceRecords, loadActiveAttendanceRecords } from '../../services/activity/attendance.js?v=20261120a';
import { loadActivities } from '../../services/activity/activity.js?v=20261120a';
import { CrossPageState } from '../../core/session/cross-page-state.js?v=20261120a';
// Task 6：首页活动/专班行 → 完整详情页（首页是跨对象聚合面，不属对象工作台 ⇒ direct）。
import { objectDetailHref } from '../../core/domain/object-route.js?v=20261120a';
import { bootstrapPage } from '../../core/boot/bootstrap.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { getHeaderTitle } from '../../services/branch/branch.js?v=20261120a';
import { loadWorkspaceData } from '../../data/adapters/data-loader.js?v=20261120a';
import { DATA_CHANGED_EVENT, probeRemoteChanges } from '../../data/data-adapter.js?v=20261120a';
import '../../capabilities/activity-calendar.js?v=20261120a'; // 副作用导入：注册首页活动日历能力
// ── 方案 B 入口拆分：dashboard 区块渲染模块 ──
import { renderDashboardStats } from '../../components/dashboard/stats.js?v=20261120a';
import { renderActivityList, renderActivityCalendar, initActivityTabs, getInitialActivityView } from '../../components/dashboard/activity-panel.js?v=20261120a';
import { renderWorkgroupProgress } from '../../components/dashboard/taskforce-list.js?v=20261120a';
import { renderGallery } from '../../components/dashboard/gallery.js?v=20261120a';
// ── 未登录公共门厅（2026-11-08 批次 536 · Task 7）──
// 门厅只读匿名接口，不经 data-adapter / 不读 token；空态与骨架沿用共享单一源。
import { emptyStateHtml, skeletonHtml } from '../../components/ui/empty-state.js?v=20261120a';
import { loadPublicPortal, publicDocumentDownloadUrl } from '../../data/adapters/public-portal-client.js?v=20261120a';

// ── 时序修复（2026-09-10「归属显示不一致」；正确先例 settings-entry.js:1236-1244）──
// header 品牌标题经 getHeaderTitle 读 mockDB.branches，必须先完成 BranchService.loadDB()
// 再进 bootstrapPage（其内 renderHeader），否则首页首帧 h1 落在「数据未加载」兜底名。
// loadDB 幂等（下方 loadWorkspaceData Step1 再调一次无副作用）。
try {
  BranchService.loadDB();
} catch (e) {
  console.warn('[main] loadDB 预加载失败，header 标题待数据到达后刷新', e);
}

const { user } = await bootstrapPage({ module: 'dashboard' });

// 2026-10-19 支书裁定：恢复首页「抬头式」品牌块（党徽 + 工作台标题）；
// 标题按登录态写 getHeaderTitle —— 未登录用支部显示名，已登录用本人支部品牌名，HTML 不写死示例支部名。
// 只写带 id 的 `#dashboard-hero-title`，不碰区块标题（勿用 `#view-dashboard h2.font-title-cn`，会误伤首个区块）。
const heroTitleEl = document.getElementById('dashboard-hero-title');
if (heroTitleEl) {
  heroTitleEl.textContent = user ? getHeaderTitle(user.personId) : getHeaderTitle();
}

// 2026-10-31 支书补充裁定（hero 特例）：首页 `#dashboard-hero` **恒为居中整幅**——
// 48px 党徽 ＋ 居中标题，不再按「登录且有待办」降级为左对齐 / 24px。
// 依据与白名单登记：DS_05 §10.5.1「首页 hero 特例」；守卫 hero-center-whitelist 判「改回左对齐即红」。

// 根据用户角色更新 dashboard 中的 workspace 链接
// T-284：未登录统一直达登录页，消除「公开页→工作台→门控踢→login」的绕路跳转
// 2026-09-30 批次 310：带 `data-ws-tab` 的入口落**该工作台的指定页签**（复用既有 `?tab=` 深链通道，
//   不新增协议）；页签 id 在该台不存在时由壳的 R6 守卫回退首个可见 tab。
// 2026-10-04 批次 371（支书裁「**活动日历 应该放在 活动动态中 作为一个 视图**」）：再加一档
//   `data-ws-view` —— 「完整日历 →」落「活动动态」的**日历视图**（`?tab=activities&subview=calendar`）。
//   ⚠ **参数名用 `subview` 而非 `view`**：`view` 是**工作台壳的既有协议参数**（`view=activities` 表示
//   「旧导航落点」，见 `components/shell/workspace-shell.js:512-522`，壳会**消费并清掉**它）——
//   用 `view` 会被壳吃掉、承载页读不到。视图名由承载页自行消费（`visitor/activities-tab.js`）。
// 2026-10-18 Spec Task 8：首页两个入口按**登录角色真实页签**落点，不再写死单台 id——
//   锚点用 `data-ws-tab-<page>`（page = `secretary/org/prop/disc/leader/visitor/party-committee`）
//   覆盖默认 `data-ws-tab`；解析后必定命中该台注册页签（守卫 test/ui-home-deeplink.test.mjs），
//   因此不会静默清空 `?tab=` 回「今天」。`subview` 只在目标页签为成员台 `activities` 时附加。
const wsLinks = document.querySelectorAll('a[href*="workspace/"]');
/** 未登录登录链接（C09）：带上 next＝当前页 URL，登录成功后按 next 回跳。 */
const _loginHrefFor = (next) => `${getBasePath()}login.html?next=${encodeURIComponent(next)}`;
if (user) {
  const wsPage = AuthStore.getPageForRole('workspace', user.role) || 'visitor.html';
  const wsBase = getBasePath() + 'workspace/' + wsPage;
  const pageKey = wsPage.replace(/\.html$/, '');
  // data-ws-tab-visitor → dataset.wsTabVisitor；data-ws-tab-party-committee → dataset.wsTabPartyCommittee
  const pageSuffix = pageKey.replace(/(^|-)([a-z])/g, (_, _sep, ch) => ch.toUpperCase());
  wsLinks.forEach(a => {
    const tab = a.dataset[`wsTab${pageSuffix}`] || a.dataset.wsTab || '';
    const view = a.dataset.wsView && tab === 'activities'
      ? `&subview=${encodeURIComponent(a.dataset.wsView)}`
      : '';
    // 2026-10-25 IA 62→45：页内落点（旧「活动日历」页签在 org/prop/disc/leader 已降为工作概况折叠卡）
    //   ——`data-ws-section-<page>` 覆盖 `data-ws-section`，拼成 `?tab=overview&section=calendar`。
    const section = a.dataset[`wsSection${pageSuffix}`] || a.dataset.wsSection || '';
    const sectionParam = section ? `&section=${encodeURIComponent(section)}` : '';
    a.href = tab ? `${wsBase}?tab=${encodeURIComponent(tab)}${view}${sectionParam}` : wsBase;
  });
} else {
  // C09：未登录入口保留 next（当前页），登录后回到原页而不是笼统进工作台。
  wsLinks.forEach(a => { a.href = _loginHrefFor(window.location.href); });
}

function renderUI(state) {
  document.querySelectorAll('.module-tab[data-module]').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.module === 'dashboard');
  });

  if (state.activeModule === 'dashboard') {
    renderDashboard(state);
  }
}

function renderDashboard(state) {
  const activities = state.activities || [];
  const taskforces = TaskForceRecordStore.getAll();
  const notices = NoticeStore.getAll();
  const isLoading = state.status === STATE.LOADING && activities.length === 0;

  renderDashboardStats({ activities, taskforces, notices, attendanceRecords: loadAttendanceRecords(), user, isLoading });

  if (isLoading) return; // 等数据就绪再渲染其余区域，避免"暂无"→实际数据闪烁

  renderNoticeList('dashboard-notice-list', 5, { groupSystem: true, footerCountId: 'dashboard-notice-count' });
  const noticeCount = document.getElementById('dashboard-notice-count');
  if (noticeCount) {
    const activeUnread = NoticeStore.list({ activeOnly: true }).filter(n => !n.read).length;
    // 2026-09-29 批次 283（支书评议：「后面的 系统派生已按类归并 我认为是不该有的！」）：
    //   **计数只报未读数，不加任何解释性后缀**——说明口径属界面不该背的负担；归并事实由列表自身呈现。
    noticeCount.textContent = activeUnread > 0 ? `${activeUnread} 条未读` : '';
  }

  renderWorkgroupProgress();
  renderActivityList(activities, user);
  // 考勤概况已迁移至支书+纪检工作区，首页不再渲染
  renderGallery(activities);

  // ── 近期活动卡片渲染（日历/列表 + URL 同步 + 日历能力挂载）──
  renderActivityCalendar(state);

  const dashContainer = document.getElementById('view-dashboard');
  if (!dashContainer || dashContainer.dataset.navBound === 'true') return;

  dashContainer.dataset.navBound = 'true';

  dashContainer.addEventListener('click', (e) => {
    // T-304 方案B 修复：user 判空——未登录时点击直达登录页（T-284 意图），消除 user.role 空引用 TypeError
    const wsBase = user
      ? getBasePath() + 'workspace/' + (AuthStore.getPageForRole('workspace', user.role) || 'visitor.html')
      : '';
    // Task 6（2026-10-26）：首页活动/专班行按「direct」直达完整详情页。
    // 首页是跨对象聚合面，不属于对象工作台 ⇒ 不落各台再定位（locate 只用于对象所属工作台内的入口）。
    // 缺 id 时退回工作台/登录入口，不生成空 id 链接。
    /** 活动行落点：未登录 → 登录页（next＝活动详情，登录后回对象） */
    const activityUrl = (actId) => {
      const href = objectDetailHref('activity', actId, { entry: 'home' });
      if (!href) return user ? wsBase : _loginHrefFor(window.location.href);
      return user ? `${getBasePath()}${href}` : _loginHrefFor(`${getBasePath()}${href}`);
    };
    /** 专班行落点：同上（直接到 taskforce.html?id=） */
    const taskforceUrl = (tfId) => {
      const href = objectDetailHref('taskforce', tfId, { entry: 'home' });
      if (!href) return user ? wsBase : _loginHrefFor(window.location.href);
      return user ? `${getBasePath()}${href}` : _loginHrefFor(`${getBasePath()}${href}`);
    };

    const actItem = e.target.closest('[data-activity-id]');
    if (actItem) {
      window.location.href = activityUrl(actItem.dataset.activityId);
      return;
    }
    const tfItem = e.target.closest('[data-tf-id]');
    if (tfItem) {
      window.location.href = taskforceUrl(tfItem.dataset.tfId);
      return;
    }
    const galleryItem = e.target.closest('[data-gallery-activity-id]');
    if (galleryItem) {
      window.location.href = activityUrl(galleryItem.dataset.galleryActivityId);
      return;
    }
    // 日历活动条目点击：跳转到对应工作台
    const calItem = e.target.closest('.cal-activity-item');
    if (calItem) {
      window.location.href = activityUrl(calItem.dataset.actId);
      return;
    }
  });

  // 活动风采卡（2026-10-25 Task 3）：标题改为原生链接（H3 > A），键盘 Enter 由浏览器承担；
  // 原 div[role=button] + keydown 补救已删除（标题不再进入交互元素）。
}

// ════════════════════════════════════════════════════════════════
// 登录态分流（2026-11-08 批次 536 · Task 7 · spec「未登录公共门厅」）
//   已登录：现有工作台全流程原样保留（只包进 initDashboard）；
//   未登录：只渲染公共门厅——不调 loadWorkspaceData、不绑工作台深链、
//           不请求统计 / 工作组 / 活动风采 / 通知。
// ════════════════════════════════════════════════════════════════
function initDashboard() {
  registerRenderCallback(renderUI);

  // T223 修复：活动 tab 在模块初始化即绑定（tab 按钮为静态 HTML），
  // 避免异步数据加载期间用户点击「列表」时监听器尚未绑定而丢失点击。
  initActivityTabs();

  loadWorkspaceData({
    role: 'all',
    selectedRole: null,
    activeModule: 'dashboard',
    fallbackData: () => loadActivities(),
    storeInits: [() => NoticeStore.init(), () => TaskForceRecordStore.init()],
    extraLoads: [() => typeof BranchService.listTasks === 'function' ? BranchService.listTasks() : Promise.resolve([])],
    logTag: 'initApp'
  });

  // ── 数据变更即时刷新（2026-08-05，响应支书"计算需手动刷新"）──────
  // 任何业务写（通知已读、待办完成、考勤确认等）经 persist() 派发 DATA_CHANGED_EVENT，
  // 首页订阅后即时重算统计卡/通知列表/我的考勤，无需手动刷新页面。
  function _refreshDashboardSnapshot() {
    const state = getAppState();
    const activities = state.activities || [];
    const taskforces = TaskForceRecordStore.getAll();
    const notices = NoticeStore.getAll();

    renderDashboardStats({ activities, taskforces, notices, attendanceRecords: loadActiveAttendanceRecords(), user });
    if (state.status === STATE.LOADING && activities.length === 0) return;

    renderNoticeList('dashboard-notice-list', 5, { groupSystem: true, footerCountId: 'dashboard-notice-count' });
    const noticeCount = document.getElementById('dashboard-notice-count');
    if (noticeCount) {
      const activeUnread = NoticeStore.list({ activeOnly: true }).filter(n => !n.read).length;
      // 2026-09-29 批次 283（支书评议：「后面的 系统派生已按类归并 我认为是不该有的！」）：
      //   **计数只报未读数，不加任何解释性后缀**——说明口径属界面不该背的负担；归并事实由列表自身呈现。
      noticeCount.textContent = activeUnread > 0 ? `${activeUnread} 条未读` : '';
    }

    renderWorkgroupProgress();
    renderActivityList(activities, user);
    renderGallery(activities);
  }

  document.addEventListener(DATA_CHANGED_EVENT, () => {
    if (getAppState().activeModule !== 'dashboard') return;
    _refreshDashboardSnapshot();
  });

  const _lastDataVersion = CrossPageState.getDataVersion();

  window.addEventListener('storage', (e) => {
    if (e.key === 'sop_org_os_data_version') {
      const newVersion = CrossPageState.getDataVersion();
      if (newVersion !== _lastDataVersion) {
        BranchService.listActivities().then(activities => {
          setState({ activities });
        }).catch(() => {});
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      // P1-1（2026-09-24 批次 164）：**远端变更探测**——切回本页时立刻查一次「别人是否刚写过」
      // （跨标签/跨设备；逐集合版本比对，只重拉差异集合）。探测失败静默，不影响本页任何功能。
      // ⚠ 刻意复用本监听器（不另挂第二个 visibilitychange）：本页的「可见即探测」只有这一处入口。
      probeRemoteChanges().catch(() => {});
      const newVersion = CrossPageState.getDataVersion();
      if (newVersion !== _lastDataVersion) {
        BranchService.listActivities().then(activities => {
          setState({ activities });
        }).catch(() => {});
      }
    }
  });
}

// ── 公共门厅（未登录）─────────────────────────────────────────────
// 三块共用一次 `GET /api/public/portal`；每块各自有骨架 / 空态 / 失败重试。
// 全部字段经 escHtml 转义（匿名接口仍不可信），下载走原生 <a href> 落浏览器。
const PORTAL_BLOCKS = [
  { id: 'public-portal-notices', label: '公开通知', lines: 3 },
  { id: 'public-portal-activities', label: '公开活动', lines: 2 },
  { id: 'public-portal-documents', label: '公开资料', lines: 2 },
];

function _portalBlock(id) {
  return document.getElementById(id);
}

function _setPortalBusy(busy) {
  const value = busy ? 'true' : 'false';
  PORTAL_BLOCKS.forEach(({ id }) => {
    const el = _portalBlock(id);
    if (el) el.setAttribute('aria-busy', value);
  });
}

function _renderPortalSkeletons() {
  PORTAL_BLOCKS.forEach(({ id, label, lines }) => {
    const el = _portalBlock(id);
    if (el) el.innerHTML = skeletonHtml(lines, { ariaText: `正在加载${label}…` });
  });
}

function _renderPortalEmpty(id, text) {
  const el = _portalBlock(id);
  if (el) el.innerHTML = emptyStateHtml({ text, variant: 'inline' });
}

function _renderPortalError(err) {
  const message = (err && err.message) ? err.message : '加载失败，请重试';
  PORTAL_BLOCKS.forEach(({ id }) => {
    const el = _portalBlock(id);
    if (!el) return;
    el.innerHTML = emptyStateHtml({
      text: message,
      variant: 'panel',
      actionHtml: '<button type="button" class="btn-outline" data-public-retry>重试</button>',
    });
  });
}

/** 元信息行：只拼非空项，逐项转义 */
function _portalMeta(parts) {
  return parts.filter(Boolean).map((part) => escHtml(String(part))).join(' · ');
}

function _renderPublicNotices(notices) {
  if (!notices.length) { _renderPortalEmpty('public-portal-notices', '暂无公开通知'); return; }
  const html = notices.map((n) => `
    <div class="public-portal-item">
      <p class="public-portal-item__title">${escHtml(n.title || '未命名通知')}</p>
      ${n.publishDate ? `<p class="public-portal-item__meta">${escHtml(n.publishDate)}</p>` : ''}
      <p class="public-portal-item__body">${escHtml(n.content || '')}</p>
    </div>`).join('');
  const el = _portalBlock('public-portal-notices');
  if (el) el.innerHTML = html;
}

function _renderPublicActivities(activities) {
  if (!activities.length) { _renderPortalEmpty('public-portal-activities', '暂无公开活动'); return; }
  const html = activities.map((a) => {
    const meta = _portalMeta([a.date, a.location]);
    return `
      <div class="public-portal-item">
        <p class="public-portal-item__title">${escHtml(a.title || '未命名活动')}</p>
        ${meta ? `<p class="public-portal-item__meta">${meta}</p>` : ''}
        ${a.publicSummary ? `<p class="public-portal-item__body">${escHtml(a.publicSummary)}</p>` : ''}
      </div>`;
  }).join('');
  const el = _portalBlock('public-portal-activities');
  if (el) el.innerHTML = html;
}

/** 文件大小（展示派生，不改业务事实） */
function _formatFileSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function _renderPublicDocuments(documents) {
  if (!documents.length) { _renderPortalEmpty('public-portal-documents', '暂无公开资料'); return; }
  const html = documents.map((d) => {
    const title = d.title || d.fileName || '未命名资料';
    const meta = _portalMeta([String(d.format || '').toUpperCase(), _formatFileSize(d.fileSize), d.updatedAt]);
    return `
      <div class="public-portal-item">
        <p class="public-portal-item__title">${escHtml(title)}</p>
        ${meta ? `<p class="public-portal-item__meta">${meta}</p>` : ''}
        ${d.summary ? `<p class="public-portal-item__body">${escHtml(d.summary)}</p>` : ''}
        <a class="public-portal-download" href="${escHtml(publicDocumentDownloadUrl(d.id))}">${escHtml(`下载「${title}」`)}</a>
      </div>`;
  }).join('');
  const el = _portalBlock('public-portal-documents');
  if (el) el.innerHTML = html;
}

let _portalLoading = false;

async function loadPortal() {
  if (_portalLoading) return;
  _portalLoading = true;
  _setPortalBusy(true);
  _renderPortalSkeletons();
  try {
    const data = await loadPublicPortal();
    _renderPublicNotices(data.notices);
    _renderPublicActivities(data.activities);
    _renderPublicDocuments(data.documents);
  } catch (err) {
    _renderPortalError(err);
  } finally {
    _portalLoading = false;
    _setPortalBusy(false);
  }
}

function initPublicPortal() {
  const dashboardEl = document.getElementById('view-dashboard');
  const portalEl = document.getElementById('view-public-portal');
  if (dashboardEl) dashboardEl.classList.add('hidden');
  if (portalEl) {
    portalEl.classList.remove('hidden');
    // 三块共用同一次拉取 ⇒ 重试按钮委托到本区块一次
    portalEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-public-retry]')) loadPortal();
    });
  }
  const loginBtn = document.getElementById('public-portal-login');
  if (loginBtn) loginBtn.href = _loginHrefFor(window.location.href);
  loadPortal();
}

if (user) {
  initDashboard();
} else {
  initPublicPortal();
}
