// role: [工程师]+[AI]
// data/adapters/../data-adapter-state.js — 数据适配器**共享状态与门面注册表**（S4 批次 672 自 data-adapter.js 切出）
// 边界：数据源取值 / API 地址 / token / 适配器实例 / 数据变更事件总线 / 行版本登记回调。
//   本文件**不引业务服务、不碰 DOM 渲染**；`data-adapter.js` 原样再导出这些符号，调用方路径不变。

import { isLegacyPersonId, mapPersonId } from './seed/legacy-person-ids.js?v=20261120a';
import { demoTodayDate } from './mock/demo-window.js?v=20261120a';

// ── 切换配置 ──────────────────────────────────────────────────

/** 数据源模式：'mock' = 本地 mockDB + localStorage；'api' = REST API + JWT。 */
let DATA_SOURCE = 'mock';
/** API 基础地址（api 模式下生效） */
let API_BASE_URL = '';
/** JWT Token 存储（api 模式下生效） */
let _authToken = '';

/**
 * 设置数据源
 * @param {'mock'|'api'} source - 数据源模式
 * @param {Object} [options] - 配置选项
 * @param {string} [options.apiBaseUrl] - API 基础地址
 * @param {string} [options.authToken] - JWT Token
 */
export function setDataSource(source, options = {}) {
  DATA_SOURCE = source;
  if (options.apiBaseUrl) API_BASE_URL = options.apiBaseUrl;
  if (options.authToken) _authToken = options.authToken;
  // ── **装配标记**（2026-09-28 批次 241 · 收 `H-3` / `SOP-B-44` 方案 C）───────────────
  // 把「运行时究竟装配成哪种数据源」写成一条**真机（真实浏览器）可读**的属性：守卫此前只能做**静态**断言
  //   （页入口源码里有没有『装配形』），而「源码里有装配调用」≠「运行时真装配成功」——`getDataSource() === 'api'` 那一维
  //   **至今没有守卫**。写进 DOM 而非直接调它：本模块取值在**模块实例内部**，另一个 URL `import()` 会读到**另一实例**
  //   （默认 'mock'）⇒ 假红；故 DOM 属性是**跨模块实例、跨脚本**都能读到的落点（`module-load.test.mjs::E4` 据此断言）。
  // ⚠ **读法边界**（2026-09-29 批次 259 实测补，`REVIEW_QUEUE H-14`）：落定值可信，但**必须钉在目标页读**——
  //   只注 token、无登录态时工作台页会**重定向到 `login.html`**，而登录页上 runtime.js 写的是 `mock` ⇒ **读晚即读错页**；
  //   无副作用：只读标记、非浏览器（Node）自动跳过。
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.dataSource = source;
  }
  console.info(`[DataAdapter] 数据源切换为: ${source}` +
    (source === 'api' ? `，API_BASE_URL=${API_BASE_URL}` : ''));
}

/** 获取当前数据源 */
export function getDataSource() {
  return DATA_SOURCE;
}

/**
 * 展示口径的「今天」：演示态（mock）取演示窗口末日，API 形态取系统日期。
 * 批次 704 · A9：日历默认月与「今天」格必须同源；与 `services/governance/today-summary.js` 的
 * `_defaultNow` 同口径（P-9 · `D-934`），只影响展示派生，不参与种子 / 业务判定。
 */
export function displayTodayDate() {
  return getDataSource() === 'api' ? new Date() : demoTodayDate();
}

/** 获取 API 基础地址 */
export function getApiBaseUrl() {
  return API_BASE_URL;
}

/** 获取当前认证 Token */
export function getAuthToken() {
  return _authToken;
}

// ── 适配器实例缓存 ──────────────────────────────────────────

let _mockAdapter = null;
let _apiAdapter = null;

/**
 * 获取当前数据适配器实例（按 DATA_SOURCE 返回对应实现）。
 * @returns {DataAdapter}
 */
export function getAdapter() {
  if (DATA_SOURCE === 'api') {
    if (!_apiAdapter) {
      throw new Error(
        '[DataAdapter] API 适配器尚未实现。请先实现 docs/src/data/adapters/api-adapter.js'
      );
    }
    return _apiAdapter;
  }
  if (!_mockAdapter) {
    throw new Error(
      '[DataAdapter] Mock 适配器尚未注入。请确保 runtime.js 已初始化'
    );
  }
  return _mockAdapter;
}

/** 注册 Mock 适配器实例（由 runtime.js 在初始化时调用） */
export function registerMockAdapter(adapter) {
  _mockAdapter = adapter;
}

/** 注册 API 适配器实例 */
export function registerApiAdapter(adapter) {
  _apiAdapter = adapter;
}

/** 取当前注册的 Mock 适配器（可为 null；只给持久化 / 版本备份用，不替代 getAdapter 的失败语义）。 */
export function getMockAdapter() {
  return _mockAdapter;
}

// ── 行版本登记回调（批次 564 Task 17）─────────────────────────
// `init()` 里从 `api-adapter.js` 动态取到后登记；缺省 null（mock 形态零影响）。
let _recordRowVersions = null;

/** 登记行版本注入函数（由 data-adapter-sync 在 init 时调用）。 */
export function setRecordRowVersions(fn) {
  _recordRowVersions = fn;
}

/** 取行版本注入函数（未登记返回 null）。 */
export function getRecordRowVersions() {
  return _recordRowVersions;
}

// ── 数据变更事件总线（2026-08-05，响应支书"计算需手动刷新"）────────
// persist() 已覆盖 mockDB 系全部写路径；Issues/Milestones/Auth 审计等
// 独立 localStorage 域不经过 persist，需在其写方法内显式调用 notifyDataChanged()。

/** 数据变更事件名（订阅方：header 角标 / 首页统计卡 / 通知列表等） */
export const DATA_CHANGED_EVENT = 'gsm1921:data-changed';
/** 数据加载完成事件名（loadDB/init 恢复持久化数据后派发，用于修正加载早期渲染的快照） */
export const DATA_LOADED_EVENT = 'gsm1921:data-loaded';

let _pendingCollections = [];
let _notifyScheduled = false;

/**
 * 广播数据变更（微任务去重合并：连续多次写只派发一次）
 * @param {string[]} [collections] - 变更的资源分组名（如 ['notices']），可选
 */
export function notifyDataChanged(collections) {
  if (collections) _pendingCollections.push(...collections);
  if (_notifyScheduled) return;
  _notifyScheduled = true;
  queueMicrotask(() => {
    _notifyScheduled = false;
    const detail = { collections: [...new Set(_pendingCollections)] };
    _pendingCollections = [];
    if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function') {
      document.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT, { detail }));
    }
  });
}

/** 广播数据加载完成（loadDB/init 完成后调用，订阅方据此刻画刷新初始快照） */
export function notifyDataLoaded() {
  if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function') {
    document.dispatchEvent(new CustomEvent(DATA_LOADED_EVENT));
  }
}

// ── 跨标签即时通知（BroadcastChannel；同源多标签专用，零网络）──────────────
// 频道**模块加载即建**（只读标签同样要收到别人的广播）。收信侧只当唤醒信号。
// ⚠ 必须限浏览器：Node ≥18 也有全局 BroadcastChannel，开着的频道会钉住事件循环。
const REMOTE_PROBE_CHANNEL = 'gsm1921-data-changed';
let _dataChangedChannel = null;
let _broadcastHandler = null;

if (typeof window !== 'undefined' && typeof BroadcastChannel === 'function') {
  try {
    _dataChangedChannel = new BroadcastChannel(REMOTE_PROBE_CHANNEL);
    _dataChangedChannel.onmessage = (event) => {
      if (typeof _broadcastHandler === 'function') _broadcastHandler(event);
    };
  } catch (e) {
    _dataChangedChannel = null;
    console.warn('[DataAdapter] 跨标签通知通道创建失败（退化为低频轮询）：', e);
  }
}

/** 广播「本标签刚写成功」（携带集合名，供接收侧日志 / 诊断）。 */
export function postDataChangedBroadcast(collections) {
  if (!_dataChangedChannel) return;
  try {
    _dataChangedChannel.postMessage({ type: 'data-changed', collections: collections || [], at: Date.now() });
  } catch (e) {
    console.warn('[DataAdapter] 跨标签通知广播失败（不影响本标签）：', e);
  }
}

/** 注册广播接收回调（远端探测模块在加载时注册；只当「去探测一次」的唤醒信号）。 */
export function onDataChangedBroadcast(handler) {
  _broadcastHandler = handler;
}

/**
 * 老学号 → 新 personId 映射（保留在 state 以便 data-adapter 再导出；实现见 seed/legacy-person-ids.js）。
 * @param {string} id
 */
export function migrateLegacyPersonId(id) {
  return isLegacyPersonId(id) ? mapPersonId(id) : id;
}
