// role: [工程师]+[AI]
// data/adapters/api-adapter-helpers.js — API 适配器 HTTP 底座（超时 / 冲突 / 读取与写入请求 / 水合窗口）
// S4 批次 683 自 api-adapter.js 切出：本文件不依赖资源分组，entry 与两个资源片都从本文件取工具。

import { getApiBaseUrl, getAuthToken, advanceVersionBaselineAfterWrite } from '.././data-adapter.js?v=20261120a';

export const REQUEST_TIMEOUT_MS = 8000;

/**
 * keepalive 请求体上限（字节）——**T2（2026-09-23 批次 163）的择路阈值**。
 * 取值来源：Fetch 规范的 `keepalive` 标志对请求体有配额，浏览器实现（Chrome / Firefox）**统一为 64 KiB（65536B）**；
 * 本处取 **64KiB − 8KiB = 57344B**，余量留给请求头与序列化差异（宁保守，超限即回退普通请求，见 snapshot()）。
 */
export const KEEPALIVE_BODY_LIMIT = 64 * 1024 - 8 * 1024;

/**
 * gzip 压缩字符串（快照 payload 压缩传输；Chrome 80+ / 现代浏览器支持 CompressionStream）
 * @param {string} str
 * @returns {Promise<ArrayBuffer>}
 */
export async function _gzip(str) {
  const stream = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

/**
 * 行版本表（批次 564 Task 17）：`资源名:id` → 本机读到的 `updatedAt`。
 * 是「全资源 If-Match」的客户端单一源——写口在这里取戳注入，表单文件一律不改。
 * 登记点只有两处：集合装载 / 重拉（`recordRowVersions`）与本机写成功后返回行（`_writeRequest`）。
 */
export const ROWS = new Map();

/** 行版本冲突回调（由 `data-adapter.js` 注册：收到 409 时刷新该集合） */
let _conflictHandler = null;

/** 注册 409 版本冲突回调：`cb(资源名)`（可返回 Promise，本模块等它完成再抛错） */
export function onVersionConflict(cb) {
  _conflictHandler = typeof cb === 'function' ? cb : null;
}

/**
 * 登记一个集合的行版本（集合装载 / 重拉后调用；聚合根 `__root__` 单行没有按行戳，跳过）。
 * @param {string} name 资源名（与 URL 资源段同名，如 `todos` / `branches`）
 * @param {Array} rows 服务端返回的行数组
 */
export function recordRowVersions(name, rows) {
  if (!name || !Array.isArray(rows)) return;
  for (const row of rows) {
    if (row && row.id && row.updatedAt) ROWS.set(`${name}:${row.id}`, row.updatedAt);
  }
}

/**
 * 从写路径认出「单行资源」，返回 { name, id, key }；不是单行 PATCH 则返回 null。
 * 覆盖两档形状：`/api/v1/<资源>/<id>`，以及支部配置 `/api/v1/branches/<id>/config`（落在 `branches` 行上）。
 */
export function _rowVersionKeyFor(path) {
  const clean = String(path || '').split('?')[0];
  const config = /^\/api\/v1\/branches\/([^/]+)\/config$/.exec(clean);
  if (config) return { name: 'branches', id: config[1], key: `branches:${config[1]}` };
  const m = /^\/api\/v1\/([A-Za-z][A-Za-z-]*)\/([^/?]+)$/.exec(clean);
  if (!m) return null;
  return { name: m[1], id: m[2], key: `${m[1]}:${m[2]}` };
}

/**
 * 发送认证 HTTP 请求
 * @param {string} path - API 路径（不含 base URL）
 * @param {RequestInit} [options] - fetch 选项
 * @returns {Promise<any>} 响应 JSON
 */
export async function _request(path, options = {}) {
  const url = `${getApiBaseUrl()}${path}`;
  const headers = {
    'Content-Type': 'application/json', ...(_hydrateDepth > 0 ? { 'X-Hydrate': '1' } : null), // 水合窗口（仅 init 全量灌库）：服务端整集合不截断（行数不变：保 README-server 的行号取证）
    ...options.headers,
  };
  // 批次 564 Task 17：全资源乐观锁的**客户端单点注入**——PATCH 单行时带上本机读到的该行 `updatedAt`。
  //   取不到（表单从没读过这一行）就不带，交给服务端 428 逻辑；`If-Match` 也可由调用方显式覆盖（如 `*`）。
  if (String(options.method || '').toUpperCase() === 'PATCH') {
    const rowRef = _rowVersionKeyFor(path);
    const stamp = rowRef ? ROWS.get(rowRef.key) : null;
    if (stamp && !headers['If-Match']) headers['If-Match'] = stamp;
  }
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // M2：请求超时兜底——服务器"接受但不响应"时，避免 bootstrap 的 await init()
  // 永久阻塞首屏（白屏）。仅对普通请求启用 8s 超时；keepalive 请求（pagehide
  // 兜底快照）在导航卸载期间由浏览器接管发送，超时 abort 会干扰切页写穿，
  // 故 keepalive 请求不设超时（浏览器导航本身会终结该请求）。
  let controller = null;
  let timer = null;
  if (!options.keepalive) {
    controller = new AbortController();
    timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  }

  let response;
  try {
    response = await fetch(url, { ...options, headers, signal: options.signal || controller?.signal });
  } catch (e) {
    if (controller && e?.name === 'AbortError') {
      const error = new Error(`API 请求超时(${REQUEST_TIMEOUT_MS}ms): ${path}`);
      error.status = 408;
      error.type = 'TimeoutError';
      throw error;
    }
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (!response.ok) {
    // P0-1（2026-09-23）：409 版本冲突需读**结构化 body**（conflicts 清单）——调用方据它决定「重拉哪些集合」。
    // 读不出 JSON（非本仓服务端/无 body）时不吞错：error.body 留 null，仅凭 status 判。
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    // B05 / B08：服务端给了业务原因（body.error）就优先用它作 message，
    // 调用方（describeWriteError）据此给出「发生了什么」；status / type / body 一并保留。
    const serverError = body && typeof body.error === 'string' ? body.error.trim() : '';
    const error = new Error(serverError || `API 请求失败: ${response.status} ${response.statusText}`);
    error.status = response.status;
    error.type = response.status === 404 ? 'NotFoundError' :
                 response.status === 403 ? 'PermissionError' :
                 response.status === 409 ? 'ConflictError' :
                 response.status === 401 ? 'AuthError' : 'ApiError';
    error.body = body;
    // 批次 564 Task 17：整行版本冲突（与快照 `conflicts` 是两种 409）——先刷新该集合再抛，
    //   文案直接给「已被他人修改，已刷新」，既有 toast / 错误提示无需改动。
    if (error.status === 409 && body && body.code === 'VERSION_CONFLICT') {
      const rowRef = _rowVersionKeyFor(String(path).split('?')[0]);
      if (_conflictHandler && rowRef) {
        try { await _conflictHandler(rowRef.name, body.latest || null); } catch (e) { console.warn('[ApiAdapter] 版本冲突后刷新集合失败（不阻断提示）：', e); }
      }
      error.message = '已被他人修改，已刷新';
      error.code = 'VERSION_CONFLICT';
      error.latest = body.latest || null;
      error.collection = rowRef ? rowRef.name : '';
    }
    throw error;
  }
  if (response.status === 204) return null;
  return response.json();
}

/**
 * B-552-2（2026-11-18 批次 566）：`GET /api/v1/:resource` 的列表响应形状归一。
 * 同一读口两种形状：默认（不传 `page` / `cursor`）返回裸数组；带分页参数时返回
 * `{ rows, total, pageSize, nextCursor, hasMore }`。归一点选**读口**而非服务端：
 * 服务端改成恒为对象会让 `init()` 水合与既有数组消费者（data-adapter 集合替换）同时失效。
 * 判据只看 `rows` 是否为数组：游标分页（`{ rows, nextCursor, hasMore }`）不带数字 `total`，
 * 旧判据会把游标分支原样漏给数组消费者。归一为 `rows` 数组，并把 `nextCursor` / `hasMore`
 * 挂在同一数组上（元信息不丢，调用方仍可 `Array.isArray`）。
 * @param {any} payload 服务端 JSON
 * @returns {any} 分页对象取 `rows`；其余（裸数组 / 非分页对象）原样返回
 */
export function normalizeListPayload(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object' && Array.isArray(payload.rows)) {
    const rows = payload.rows;
    if (payload.nextCursor !== undefined) rows.nextCursor = payload.nextCursor;
    if (payload.hasMore !== undefined) rows.hasMore = payload.hasMore;
    return rows;
  }
  return payload;
}

/** 单段资源列表读口（`/api/v1/<name>`）：只有这一类 GET 应用列表形状归一 */
export function _isResourceListPath(path) {
  return /^\/api\/v1\/[A-Za-z][A-Za-z0-9]*$/.test(String(path || '').split('?')[0]);
}

/** 为党委已选中的支部附加统一读取范围，避免各资源漏传 branchId。 */
export function _withSelectedBranch(path) {
  if (typeof window === 'undefined') return path;
  const branchId = new URLSearchParams(window.location.search).get('branchId');
  if (!branchId) return path;
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  if (!params.has('branchId')) params.set('branchId', branchId);
  const serialized = params.toString();
  return serialized ? `${pathname}?${serialized}` : pathname;
}

/** 附件属于所选支部时，下载路径沿用页面的治理范围，避免二进制接口成为跨支部旁路。 */
export function withSelectedBranchScope(path) {
  if (typeof window === 'undefined' || typeof path !== 'string' || !path.startsWith('/api/v1/uploads/')) return path;
  const branchId = new URLSearchParams(window.location.search).get('branchId');
  if (!branchId) return path;
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  params.set('branchId', branchId);
  return `${pathname}?${params.toString()}`;
}

/** GET 请求 */
export async function _get(path) {
  const payload = await _request(_withSelectedBranch(path), { method: 'GET' });
  // B-552-2：资源列表读口归一（分页对象 → 数组），非列表端点原样返回
  return _isResourceListPath(path) ? normalizeListPayload(payload) : payload;
}

/** POST 请求 */
export function _post(path, data) {
  return _writeRequest(path, 'POST', data);
}

/** PATCH 请求 */
export function _patch(path, data) {
  return _writeRequest(path, 'PATCH', data);
}

/** PUT 请求（语义整表替换，如支部名册导入） */
export function _put(path, data) {
  return _request(path, { method: 'PUT', ...(data !== undefined ? { body: JSON.stringify(data) } : {}) });
}

/** DELETE 请求 */
export function _delete(path) {
  return _writeRequest(path, 'DELETE');
}

/**
 * 直连写口 → 快照集合名（批次 504 · R10-D02）。
 *
 * 服务端自本批起让语义写口也推进集合版本；直连写完一行后，页面防抖快照仍会整表上传同一集合
 * ⇒ 不推进本地基线就会「被自己刚写的那一版挡住」（409）。这里把 URL 资源段映射成快照键
 * （绝大多数同名；`system-notices` 落 `notices`），其余（auth / 语义域）返回空串＝不处理。
 * 只有「服务端版本＝基线＋1」时才推进（见 `advanceVersionBaselineAfterWrite`）。
 */
export const WRITE_COLLECTION_ALIAS = { 'system-notices': 'notices' };
export function _writeCollectionName(path) {
  const m = /^\/api\/v1\/([A-Za-z][A-Za-z-]*)/.exec(String(path || ''));
  if (!m || m[1] === 'auth' || m[1] === 'snapshot') return '';
  return WRITE_COLLECTION_ALIAS[m[1]] || m[1];
}

/** 写请求统一入口：成功后再推进该集合的本地版本基线（失败不推进，保持「宁可下次再拒」） */
export async function _writeRequest(path, method, data) {
  const out = await _request(path, {
    method,
    ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
  });
  // 批次 564 Task 17：写成功返回的整行带着新 `updatedAt` ⇒ 就地登记，下一次 PATCH 自动带对新戳
  //   （否则同一会话连改两次，第二次会被自己的旧戳拦成 409）。
  const rowRef = _rowVersionKeyFor(path);
  if (rowRef && out && typeof out === 'object' && out.updatedAt) ROWS.set(rowRef.key, out.updatedAt);
  const name = _writeCollectionName(path);
  if (name) {
    try { await advanceVersionBaselineAfterWrite(name); } catch (e) {
      console.warn(`[ApiAdapter] 直连写后推进 ${name} 版本基线失败（下次快照会走冲突恢复）：`, e);
    }
  }
  return out;
}

// ════════════════════════════════════════════════════════════════
//  ApiAdapter — DataAdapter 接口的 REST API 实现
//
//  接口规范与 MockAdapter 完全一致，满足 DataAdapter 接口定义。
//  每个方法对应一条或多条 REST API 调用。
//
//  API 路由设计：
//  ─────────────────────────────────────────────────────────
//  | 资源        | 路径                    | 方法       |
//  |------------|-------------------------|-----------|
//  | 活动        | /api/v1/activities      | GET/POST  |
//  | 活动(单)    | /api/v1/activities/:id  | GET/PATCH/DELETE |
//  | 活动归档    | /api/v1/activities/:id/archive | POST |
//  | 活动品牌    | /api/v1/activities/:id/brand   | POST |
//  | 任务        | /api/v1/tasks           | GET/POST  |
//  | 任务(单)    | /api/v1/tasks/:id       | PATCH     |
//  | 考勤        | /api/v1/attendances     | GET/POST  |
//  | 考勤(单)    | /api/v1/attendances/:id | PATCH     |
//  | 考察        | /api/v1/inspections     | GET/POST  |
//  | 专班        | /api/v1/taskforces      | GET/POST  |
//  | 专班(单)    | /api/v1/taskforces/:id  | PATCH/DELETE |
//  | 通知        | /api/v1/notices         | GET/POST  |
//  | 通知(单)    | /api/v1/notices/:id     | PATCH     |
//  | 待办        | /api/v1/todos           | GET/POST  |
//  | 待办(单)    | /api/v1/todos/:id       | PATCH/DELETE |
//  | 分工        | /api/v1/assignments     | GET/POST  |
//  | 补课        | /api/v1/makeupTasks    | GET/POST  |
//  | 补课(单)    | /api/v1/makeupTasks/:id| PATCH     |
//  | 文件空间    | /api/v1/fileSpaceRecords | GET/POST |
//  | 图片        | /api/v1/imageRecords      | GET/POST |
//  | 经验沉淀    | /api/v1/experienceDeposits | GET/POST |
//  | 认证登录    | /api/v1/auth/login      | POST      |
//  | 认证注销    | /api/v1/auth/logout     | POST      |
//  ─────────────────────────────────────────────────────────
// ════════════════════════════════════════════════════════════════

/** 水合窗口深度（0 ＝ 关；只在 _request 里被读） */
let _hydrateDepth = 0;

export function hydrateBegin() {
  _hydrateDepth += 1;
}

export function hydrateEnd() {
  _hydrateDepth = Math.max(0, _hydrateDepth - 1);
}
