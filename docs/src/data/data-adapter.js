// role: [工程师]+[AI]
// data-adapter.js — 数据层**唯一门面**（S4 批次 672 拆分为 state / aux / sync / probe 后只留装配与运行时错误态）
// 边界：81 个调用方只认本路径；本文件原样再导出拆分模块的对外符号，符号面与拆前逐字相同。
//   持有：init()（全量灌库）/ persist()（写汇聚点）/ 形态可断言与错误态（getRuntimeMode / hydrateDataSource 等）。
//   不持有：数据源取值、适配器实例、快照引擎状态、远端探测状态——分别在 data-adapter-state / -sync / -probe。

import { trackWrite } from '../core/session/pending-writes.js?v=20261120a';
import { resolveDocumentUrl } from '../core/base/page-url.js?v=20261120a';
import { DEPLOY_MODE } from '../core/config/deploy.js?v=20261120a';
import { NICHE_COLLECTION_NAMES } from './adapters/cache-registry.js?v=20261120a';
import {
  setDataSource, getDataSource, registerApiAdapter, getAdapter, getMockAdapter,
  setRecordRowVersions, notifyDataChanged,
} from './data-adapter-state.js?v=20261120a';
import {
  loadAuxCollections, isDemoReadOnly, DEMO_READONLY_MESSAGE,
} from './data-adapter-aux.js?v=20261120a';
import {
  unwrapRootRows, recordAllRowVersions, captureBase, setCachedMockDB, getCachedMockDB,
  loadCollectionVersions, refreshCollections, scheduleSnapshot, getCollectionVersions,
} from './data-adapter-sync.js?v=20261120a';
// 远端探测模块：import 即注册跨标签收信 + 自动挂低频轮询（mock 形态零网络）。
import './data-adapter-probe.js?v=20261120a';

/**
 * DataAdapter Interface — 统一数据访问接口
 *
 * 所有数据操作通过此接口进行，mock 和 API 实现各自满足此接口。
 * UI 层只依赖接口，不依赖实现——切换后端时 UI 零改动。
 *
 * 接口按资源分组，每组包含 CRUD 方法：
 * - activities / tasks / attendances / inspections / taskforces / notices / todos /
 *   assignments / makeupTasks / fileSpaceRecords / imageRecords / experienceDeposits /
 *   signups / activityReviews / taskforceReviews / propTasks / periodicArchives /
 *   archiveRecords / externalDispatches / actSubRecords / tfSubRecords
 *
 * 每个方法返回 Promise，统一异步接口（即使是同步的 mock 操作也包装为 Promise）。
 *
 * @typedef {Object} DataAdapter
 */

// ── 初始化与持久化（写穿透缓存核心方法）────────────────────────

/**
 * 初始化数据层：从当前数据源预加载数据到 mockDB 缓存
 *
 * - Mock 模式：从 localStorage 恢复数据到 mockDB
 * - API 模式：从后端 API 拉取所有资源到 mockDB（用于后续同步读取）
 *
 * 必须在页面渲染前调用（data-loader.js 中执行）
 *
 * @returns {Promise<void>}
 */
export async function init() {
  const adapter = getAdapter();

  if (getDataSource() === 'mock') {
    adapter.loadDB();
    console.info('[DataAdapter] init: mock 模式，已从 localStorage 恢复数据');
  } else {
    try {
      const rowVersionApi = await import('./adapters/api-adapter.js?v=20261120a'); // 批次 564 Task 17：行版本回路（动态导入，避免与 api-adapter 形成静态循环依赖）
      setRecordRowVersions(rowVersionApi.recordRowVersions);
      rowVersionApi.onVersionConflict(async (name) => {
        const cache = getCachedMockDB();
        if (cache && name) await refreshCollections([name], cache, { notify: false });
      });
      adapter.beginHydrate?.(); await loadCollectionVersions(adapter); // 水合窗口开启 ＋ P0-1：取集合版本基线（乐观锁）——不可得即抛
      const [
        users, activities, tasks, attendances, inspections,
        taskforces, notices, todos, assignments,
        makeupTasks,
      ] = await Promise.all([
        adapter.users.list(),
        adapter.activities.list(),
        adapter.tasks.list(),
        adapter.attendances.list(),
        adapter.inspections.list(),
        adapter.taskforces.list(),
        adapter.notices.list(),
        adapter.todos.list(),
        adapter.assignments.list(),
        adapter.makeupTasks.list(),
      ]);

      // 填充 mockDB 缓存（供服务层同步读取）
      const { mockDB } = await import('../core/domain/domain.js?v=20261120a');
      // 缓存引用：pagehide 同步冲刷时不能再 await 动态 import（文档卸载中挂起），必须同步读取。
      setCachedMockDB(mockDB);
      mockDB.users = users || [];
      mockDB.activities = activities || [];
      mockDB.tasks = tasks || [];
      mockDB.attendances = attendances || [];
      mockDB.inspections = inspections || [];
      mockDB.taskforces = taskforces || [];
      mockDB.notices = notices || [];
      mockDB.todos = todos || [];
      mockDB.assignments = assignments || [];
      mockDB.makeupTasks = makeupTasks || [];

      // T-218 / T-209：niche 集合与 7 个数组域 + 2 个聚合域（__root__ 单行）从后端拉取填充。
      try {
        const [
          experienceDeposits,
          fileSpaceRecords, imageRecords,
          signups, activityReviews, taskforceReviews,
          propTasks, periodicArchives, archiveRecords,
          externalDispatches,
          branchDocs,
          branches,
          memberChangeRequests, committeeBroadcasts, agendaVotes,
          appointmentRecords,
          reviewRequests,
          thoughtReports,
          partyGroups,
          memberFlows,
          actSubRecordsRows, tfSubRecordsRows,
        ] = await Promise.all([
          adapter.experienceDeposits.list(),
          adapter.fileSpaceRecords.list(),
          adapter.imageRecords.list(),
          adapter.signups.list(),
          adapter.activityReviews.list(),
          adapter.taskforceReviews.list(),
          adapter.propTasks.list(),
          adapter.periodicArchives.list(),
          adapter.archiveRecords.list(),
          adapter.externalDispatches.list(),
          adapter.branchDocs.list(),
          adapter.branches.list(),
          adapter.memberChangeRequests.list(),
          adapter.committeeBroadcasts.list(),
          adapter.agendaVotes.list(),
          adapter.appointmentRecords.list(),
          adapter.reviewRequests.list(),
          adapter.thoughtReports.list(),
          adapter.partyGroups.list(),
          adapter.memberFlows.list(),
          adapter.actSubRecords.list(),
          adapter.tfSubRecords.list(),
        ]);
        mockDB.experienceDeposits    = experienceDeposits || [];
        mockDB.fileSpaceRecords      = fileSpaceRecords || [];
        mockDB.imageRecords          = imageRecords || [];
        mockDB.signups               = signups || [];
        mockDB.activityReviews       = activityReviews || [];
        mockDB.taskforceReviews      = taskforceReviews || [];
        mockDB.propTasks             = propTasks || [];
        mockDB.periodicArchives      = periodicArchives || [];
        mockDB.archiveRecords        = archiveRecords || [];
        mockDB.externalDispatches    = externalDispatches || [];
        mockDB.branchDocs            = branchDocs || [];
        mockDB.branches              = branches || [];
        mockDB.appointmentRecords    = appointmentRecords || [];
        mockDB.reviewRequests        = reviewRequests || [];
        mockDB.thoughtReports        = thoughtReports || [];
        mockDB.partyGroups           = partyGroups || [];
        mockDB.memberFlows           = memberFlows || [];
        mockDB.memberChangeRequests  = memberChangeRequests || [];
        mockDB.committeeBroadcasts    = committeeBroadcasts || [];
        mockDB.agendaVotes           = agendaVotes || [];
        mockDB.actSubRecords         = unwrapRootRows(actSubRecordsRows, {});
        mockDB.tfSubRecords          = unwrapRootRows(tfSubRecordsRows, {});
      } catch (e) {
        console.warn('[DataAdapter] init: niche/新域集合拉取失败，回退本地备份：', e);
        try {
          const { restoreNicheCollections } = await import('./adapters/mock-adapter.js?v=20261120a');
          if (!restoreNicheCollections({ expectedVersions: getCollectionVersions() })) await refreshCollections(NICHE_COLLECTION_NAMES, mockDB);
        } catch (e2) {
          console.warn('[DataAdapter] init: 本地 niche 备份恢复失败：', e2);
        }
      }

      console.info('[DataAdapter] init: API 模式，已从后端拉取数据到缓存');
      // 基线捕获必须在任何 `await` 之前（批次 197/201）：就绪信号 `_loaded === true` 不等于 init 已完成。
      recordAllRowVersions(mockDB); // 批次 564 Task 17：装载完成后登记每行 updatedAt（写口据此注入 If-Match）
      captureBase(mockDB);
      // T1（批次 163）：三域语义端点拉取先于解锁（`_loaded === true` 是「缓存已完整」的可观测判据）。
      await loadAuxCollections(mockDB); mockDB._loaded = true; adapter.endHydrate?.();
    } catch (e) {
      console.error('[DataAdapter] init: API 模式初始化失败：', e); adapter.endHydrate?.(); // 失败路径也关窗
      throw e;
    }
  }
}

/**
 * 持久化当前 mockDB 状态到存储
 *
 * - Mock 模式：序列化 mockDB 到 localStorage（等价于原 saveDB）
 * - API 模式：防抖全量快照写穿服务器（POST /api/v1/snapshot）+ 本地备份双保险
 *
 * 服务层写操作后调用此方法替代原 saveDB()
 */
export function persist() {
  if (getDataSource() === 'mock') {
    // 无 API 会话（mock 形态）= 只读演示：不落库，并登记失败让成功提示侧改报失败。
    if (isDemoReadOnly()) { trackWrite(Promise.reject(Object.assign(new Error(DEMO_READONLY_MESSAGE), { type: 'DemoReadOnlyError' }))); return; }
    try {
      getMockAdapter()?.saveDB();
    } catch (e) {
      console.error('[DataAdapter] mock 落库失败：', e);
      trackWrite(Promise.reject(e));
    }
  } else {
    // API 模式：本地备份（服务器瞬时不可达不丢数据）+ 防抖全量快照写穿
    try {
      getMockAdapter()?.setBackupVersions?.(getCollectionVersions()); getMockAdapter()?.saveDB(); // Task 2.3：本地备份随盘带集合版本
    } catch (e) {
      console.warn('[DataAdapter] API 模式本地备份失败（不影响快照写穿）：', e);
      trackWrite(Promise.reject(e));
    }
    scheduleSnapshot();
  }
  // 数据变更广播：persist() 是全部业务写路径的汇聚点，统一派发事件。
  notifyDataChanged();
}

// ── P0-2：形态可断言 + 有 token 时禁止静默降级 ──────────────────────

/**
 * 运行时形态查询（**单一源**）：测试与运维据此断言「当前到底是什么形态」，不再靠猜。
 * @returns {{source:'mock'|'api', hasToken:boolean, branchId:string|null, stage:'server'|'static'}}
 */
export function getRuntimeMode() {
  let hasToken = false;
  try { hasToken = Boolean(sessionStorage.getItem('gsm1921-api-token')); } catch (_) { hasToken = false; }
  let branchId = null;
  try {
    const raw = localStorage.getItem('gsm1921-login-user');
    if (raw) {
      const u = JSON.parse(raw);
      branchId = u.branchId || (u.user && u.user.branchId) || null;
    }
  } catch (_) { branchId = null; }
  return { source: getDataSource(), hasToken, branchId, stage: DEPLOY_MODE };
}

/**
 * 渲染「无法连接服务器」错误态（P0-2 共享实现，唯一一处建这个浮层）。
 * 全屏遮罩 + 可读文案 + 一个动作按钮（缺省「重试」＝重载当前页，重走 init）。
 * @param {string} [detail] 附加说明（只进控制台，不展示给终端用户）
 * @param {Object} [opts] 文案/动作覆盖（T3 会话失效态复用同一样式）
 */
export function renderDataSourceError(detail, opts = {}) {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.getElementById('data-source-error')) return; // 幂等：不叠层
  const wrap = document.createElement('div');
  wrap.id = 'data-source-error';
  wrap.setAttribute('role', 'alert');
  wrap.style.cssText = [
    'position:fixed', 'inset:0', 'z-index:10000',
    'display:flex', 'align-items:center', 'justify-content:center',
    'background:rgba(17,24,39,0.55)', 'padding:1.5rem',
  ].join(';');
  const box = document.createElement('div');
  box.style.cssText = [
    'max-width:26rem', 'width:100%', 'background:var(--surface-card)', 'border-radius:12px',
    'padding:1.5rem', 'box-shadow:0 12px 40px rgba(0,0,0,0.2)', 'text-align:center',
  ].join(';');
  const title = document.createElement('h2');
  title.textContent = opts.title || '无法连接服务器';
  title.style.cssText = 'font-size:1.0625rem;font-weight:600;color:var(--neutral-900);margin:0 0 0.5rem';
  const p1 = document.createElement('p');
  p1.textContent = opts.message || '当前会话需要服务器数据，但连接失败，页面未加载。请稍后重试；若持续失败，请联系管理员。';
  p1.style.cssText = 'font-size:0.875rem;color:var(--neutral-700);line-height:1.6;margin:0 0 0.5rem';
  const p2 = document.createElement('p');
  p2.textContent = opts.note !== undefined ? opts.note : '（为避免你误以为已保存，系统不会退回本地数据。）';
  p2.style.cssText = 'font-size:0.8125rem;color:var(--neutral-500);margin:0 0 1rem';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = opts.actionLabel || '重试';
  btn.style.cssText = [
    'padding:0.5rem 1.25rem', 'border-radius:8px', 'border:1px solid var(--neutral-300)',
    'background:#F9FAFB', 'font-size:0.875rem', 'cursor:pointer',
  ].join(';');
  btn.addEventListener('click', () => {
    if (typeof opts.onAction === 'function') { try { opts.onAction(); } catch (_) { /* 忽略 */ } return; }
    try { window.location.reload(); } catch (_) { /* 忽略 */ }
  });
  box.appendChild(title); box.appendChild(p1); box.appendChild(p2); box.appendChild(btn);
  if (detail) {
    // 原始异常只进控制台，不再作为「技术详情」展示给终端用户（DS_04 §5.9）
    try { console.error('[data-source]', detail); } catch (_) { /* 忽略 */ }
  }
  wrap.appendChild(box);
  document.body.appendChild(wrap);
}

/**
 * 渲染「会话已失效」提示态（T3 专用，复用上面同一浮层样式）。
 */
export function renderSessionExpiredError() {
  renderDataSourceError(null, {
    title: '会话已失效，请重新登录',
    message: '你在本机的登录会话已失效（例如清除了浏览器会话数据，或换到了一个新的标签页）。为避免把数据误写到本机浏览器，页面没有加载。请重新登录后继续。',
    note: '（你的数据保存在服务器上，重新登录即可恢复。）',
    actionLabel: '去登录页',
    onAction: () => { window.location.href = resolveDocumentUrl('login.html'); },
  });
}

/**
 * 「本机存在失效的服务端会话痕迹」判据（T3 单一判据，2026-09-23 批次 163）。
 * 三条同时成立才为真：① 本机有登录痕迹；② 本标签页无会话快照；③ 部署形态是 server。
 * @returns {boolean}
 */
function isStaleServerSession() {
  if (DEPLOY_MODE !== 'server') return false;
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('gsm1921-api-token')) return false;
    const hasLoginTrace = typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('gsm1921-login-user'));
    if (!hasLoginTrace) return false;
    const hasTabSession = typeof sessionStorage !== 'undefined' && Boolean(sessionStorage.getItem('gsm1921-session-snap'));
    return !hasTabSession;
  } catch (_) { return false; }
}

/**
 * 数据层初始化（**P0-2 的唯一收敛点**）：有 token ⇒ 切 api 数据源 + `init()`；
 * init() 失败 ⇒ **显式失败**（错误态 + 重试），**绝不**切到可写的 mock；
 * 无 token ⇒ 本机有失效会话痕迹则提示「会话已失效」（T3），否则本地演示形态（调用方钩子）。
 * @returns {Promise<{ok:boolean, source:'api'|'mock', hasToken:boolean, error?:Error}>}
 */
export async function hydrateDataSource({ apiAdapter, loadMock } = {}) {
  if (apiAdapter) registerApiAdapter(apiAdapter);
  let hasToken = false;
  try { hasToken = Boolean(sessionStorage.getItem('gsm1921-api-token')); } catch (_) { hasToken = false; }
  if (!hasToken) {
    if (isStaleServerSession()) {
      console.warn('[DataAdapter] 检测到本机登录痕迹但本标签页无会话（token 失效/换标签）——按 T3 给提示态，不回落可写 mock');
      renderSessionExpiredError();
      return { ok: false, source: 'mock', hasToken: false };
    }
    setDataSource('mock');
    if (typeof loadMock === 'function') loadMock();
    return { ok: true, source: 'mock', hasToken: false };
  }
  setDataSource('api', { apiBaseUrl: '', authToken: sessionStorage.getItem('gsm1921-api-token') });
  try {
    await init();
    return { ok: true, source: 'api', hasToken: true };
  } catch (error) {
    console.error('[DataAdapter] API 数据加载失败——按 P0-2 显式失败（不回落可写 mock，避免静默丢单）：', error);
    renderDataSourceError(error && error.message);
    return { ok: false, source: 'api', hasToken: true, error };
  }
}

// ── 对外符号面（拆分后原样再导出；调用方路径不变）────────────────────
export {
  migrateLegacyPersonId, getApiBaseUrl, getAuthToken, registerMockAdapter,
  DATA_CHANGED_EVENT, DATA_LOADED_EVENT, notifyDataLoaded,
} from './data-adapter-state.js?v=20261120a';
export { setDataSource, getDataSource, getAdapter, registerApiAdapter, notifyDataChanged };
export { isDemoReadOnly, demoReadOnlyMessage } from './data-adapter-aux.js?v=20261120a';
export {
  flushSnapshot, adoptCollectionFromServer, advanceVersionBaselineAfterWrite, refreshRemoteCollections,
  suspendSnapshotScheduling, resumeSnapshotScheduling,
} from './data-adapter-sync.js?v=20261120a';
export {
  REMOTE_PROBE_PREF_KEY, isRemoteProbeEnabled, setRemoteProbeEnabled,
  probeRemoteChanges, startRemoteChangeProbe, stopRemoteChangeProbe,
} from './data-adapter-probe.js?v=20261120a';
