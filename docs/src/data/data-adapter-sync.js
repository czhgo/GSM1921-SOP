// role: [工程师]+[AI]
// data-adapter-sync.js — 快照写穿 / 集合版本乐观锁 / 冲突与缺版本恢复 / 集合重拉（S4 批次 672 自 data-adapter.js 切出）
// 边界：持有快照引擎的全部可变状态（基线 / 版本 / 缓存引用 / 防抖排程 / waiter）；
//   数据源与适配器实例仍由 data-adapter-state.js 持有，本文件只读（经 getter）。
//   门面 data-adapter.js 原样再导出对外符号，调用方路径不变。

import { trackWrite, recordOutboxFailure, clearOutbox, listOutbox, registerOutboxRetry } from '../core/session/pending-writes.js?v=20261120a';
import {
  getAdapter, getDataSource, getMockAdapter, getRecordRowVersions, notifyDataChanged, postDataChangedBroadcast,
} from './data-adapter-state.js?v=20261120a';
import { isPartyStaffWithoutBranch } from './data-adapter-aux.js?v=20261120a';
import {
  SNAPSHOT_COVERED_COLLECTIONS, SEMANTIC_SYNC_COLLECTIONS, LOCAL_ONLY_COLLECTIONS,
} from './adapters/cache-registry.js?v=20261120a';

/**
 * 聚合域解包（T-209 全栈同步）：actSubRecords/tfSubRecords 在服务端
 * 以「__root__ 单行」模式存储（{ id:'__root__', body:<原对象> }），init() 拉取时
 * 解包回原对象；空表回退默认值。
 */
export function unwrapRootRows(rows, fallback) {
  if (!Array.isArray(rows) || rows.length === 0) return fallback;
  const row = rows.find((r) => r && r.id === '__root__');
  return row && row.body !== undefined ? row.body : fallback;
}

// ── 防抖快照 + 增量 / 乐观锁状态 ─────────────────────────────
let _snapshotTimer = null;
/** 当前排程对应的结算器（批次 49）：flush 落地/失败时结算，供成功提示侧等待 */
let _flushDeferred = null;
/** 本防抖窗口内**每一次** `persist()` 的结算器（R11 P0-03 动作作用域）。 */
let _flushWaiters = new Set();
/** 快照写穿防抖间隔（ms）：多次连续写合并为一次全量快照 */
const SNAPSHOT_DEBOUNCE_MS = 800;
/** 防抖排程暂停计数（批次 697）：>0 时 `scheduleSnapshot` 只登记 waiter、不排程；
 *  供「语义写 + 系统通知」这类多步写入链在收口前显式 `flushSnapshot()`，避免防抖定时器
 *  在链路中途用旧版本基线抢先上传（实测：活动创建成功却弹「已被他人更新」假失败）。 */
let _snapshotSuspended = 0;

/** 暂停防抖排程（可重入；必须与 `resumeSnapshotScheduling` 成对，见调用方 try/finally） */
export function suspendSnapshotScheduling() { _snapshotSuspended += 1; }
/** 恢复防抖排程（幂等下限 0） */
export function resumeSnapshotScheduling() { if (_snapshotSuspended > 0) _snapshotSuspended -= 1; }
/** domain.js mockDB 的缓存引用（init()/_flushSnapshot 加载后回写）：供 pagehide 同步冲刷使用 */
let _cachedMockDB = null;

// 基线（_base）= init() 拉取完成时 + 每次 flush 成功后，各集合的序列化缓存；flush 时逐域比较 → 只 POST 脏集合。
let _base = {};
// 集合版本（乐观锁）：init() 从 GET /api/v1/snapshot/versions 取；flush 随 payload 带 `_versions`。
let _versions = {};

/** 缓存引用写入（init 取得 mockDB 后调用）。 */
export function setCachedMockDB(mockDB) { _cachedMockDB = mockDB; }
/** 缓存引用读取（远端探测 / 卸载冲刷共用）。 */
export function getCachedMockDB() { return _cachedMockDB; }
/** 是否有未结算的写（防抖排程 / 未结算 flush）：远端探测据此避让。 */
export function hasPendingWrite() { return _snapshotTimer !== null || _flushDeferred !== null; }
/** 当前集合版本基线（只读引用；调用方不得替换对象）。 */
export function getCollectionVersions() { return _versions; }
/** 序列化比较键（探针与脏集合判定共用）。 */
export function serKey(v) { return JSON.stringify(v === undefined ? null : v); }

/** 脏集合的判定范围＝快照域 ∪ 语义写域 ∪ 只应本机域（显式清单，见 cache-registry.js） */
function dirtyUniverse() {
  return [...SNAPSHOT_COVERED_COLLECTIONS, ...SEMANTIC_SYNC_COLLECTIONS, ...LOCAL_ONLY_COLLECTIONS];
}

/** 以当前 mockDB 建立基线（init 拉取完成态 / 显式重建）。 */
export function captureBase(mockDB) {
  const base = {};
  for (const k of dirtyUniverse()) base[k] = serKey(mockDB[k]);
  _base = base;
}

/** flush 成功后把上传过的集合推进为新基线（失败不推进 → 下次 flush 自动重试同脏集合） */
function commitBase(mockDB, keys) {
  for (const k of keys) _base[k] = serKey(mockDB[k]);
}

/** 显式失败：带 collection 名（成功提示侧据此改报失败；outbox 记录集合名） */
function collectionError(message, collections) {
  return Object.assign(new Error(message), {
    type: 'UnsyncedCollectionError',
    collections: [...new Set(collections || [])],
    outbox: true,
    syncState: 'unsynced',
  });
}

/** 键差异（own keys，值比较；仅用于行级标注白名单判定） */
function changedKeys(prev, next) {
  const out = [];
  for (const k of new Set([...Object.keys(prev || {}), ...Object.keys(next || {})])) {
    if (serKey(prev ? prev[k] : undefined) !== serKey(next ? next[k] : undefined)) out.push(k);
  }
  return out;
}

function rowsById(rows) {
  const map = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row && row.id) map.set(String(row.id), row);
  }
  return map;
}

function parseBaseRows(serialized) {
  try {
    const parsed = JSON.parse(serialized || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) { return []; }
}

/** 行版本登记入口（批次 564 Task 17）：把缓存里每个数组集合的行版本登记进 `ROWS`。 */
export function recordAllRowVersions(mockDB) {
  const recordRowVersions = getRecordRowVersions();
  if (!recordRowVersions || !mockDB) return;
  for (const [name, rows] of Object.entries(mockDB)) recordRowVersions(name, rows);
}

/**
 * 计算脏集合：与基线有差异的集合才纳入；无差异返回 null（跳过上传）。
 * ⚠ 范围是 dirtyUniverse() 的**显式清单**，不是「快照 payload 里有什么」。
 */
export function collectDirty(mockDB) {
  const payload = buildSnapshotPayload(mockDB);
  const full = { ...payload };
  for (const k of [...SEMANTIC_SYNC_COLLECTIONS, ...LOCAL_ONLY_COLLECTIONS]) full[k] = mockDB[k];
  const dirty = {};
  for (const k of Object.keys(full)) {
    if (!(k in _base) || _base[k] !== serKey(mockDB[k])) dirty[k] = full[k];
  }
  return Object.keys(dirty).length ? dirty : null;
}

/**
 * 非快照业务域的**语义写落库**（Task 3）。
 * 只支持登记的行级标注：`agendaVotes.transferredOutAt`、`memberChangeRequests` 的
 * `transferredOutAt` / `cancelledAt` / `status='cancelled'`；其余形状显式失败。
 */
async function flushSemanticCollections(mockDB, keys) {
  const adapter = getAdapter();
  for (const name of keys) {
    const baseRows = parseBaseRows(_base[name]);
    const nextRows = Array.isArray(mockDB[name]) ? mockDB[name] : [];
    const baseMap = rowsById(baseRows);
    const nextMap = rowsById(nextRows);
    const removed = [...baseMap.keys()].filter((id) => !nextMap.has(id));
    if (removed.length) {
      throw collectionError(`「${name}」的删除没有语义端点，本次改动未同步`, [name]);
    }
    const changed = [];
    for (const [id, row] of nextMap) {
      const prev = baseMap.get(id);
      if (!prev) throw collectionError(`「${name}」的新增没有语义端点，本次改动未同步`, [name]);
      if (serKey(prev) !== serKey(row)) changed.push({ prev, row });
    }
    if (!changed.length) { commitBase(mockDB, [name]); continue; }

    if (name === 'agendaVotes') {
      for (const { prev, row } of changed) {
        const bad = changedKeys(prev, row).filter((k) => k !== 'transferredOutAt');
        if (bad.length) {
          throw collectionError(`「agendaVotes」字段 ${bad.join(' / ')} 没有语义端点，本次改动未同步`, [name]);
        }
        const fn = adapter.agendaVotes && adapter.agendaVotes.annotate;
        if (typeof fn !== 'function') throw collectionError('「agendaVotes」语义端点未实现，本次改动未同步', [name]);
        await fn.call(adapter.agendaVotes, row.id, { transferredOutAt: row.transferredOutAt || null });
      }
    } else if (name === 'memberChangeRequests') {
      const allowed = new Set(['status', 'cancelledAt', 'transferredOutAt']);
      for (const { prev, row } of changed) {
        const bad = changedKeys(prev, row).filter((k) => !allowed.has(k));
        const cancelling = row.status === 'cancelled' && prev.status !== 'cancelled';
        const statusChanged = row.status !== prev.status;
        if (bad.length || (statusChanged && !cancelling)) {
          throw collectionError('「memberChangeRequests」字段/状态变更没有语义端点，本次改动未同步', [name]);
        }
        const fn = adapter.memberChangeRequests && adapter.memberChangeRequests.annotate;
        if (typeof fn !== 'function') throw collectionError('「memberChangeRequests」语义端点未实现，本次改动未同步', [name]);
        await fn.call(adapter.memberChangeRequests, row.id, {
          ...(cancelling ? { status: 'cancelled', cancelledAt: row.cancelledAt || null } : {}),
          transferredOutAt: row.transferredOutAt || null,
        });
      }
    } else {
      throw collectionError(`「${name}」不在任何可证路径内，本次改动未同步`, [name]);
    }
    commitBase(mockDB, [name]);
  }
}

/** 只应本机域的可见提示（「本机未同步」；不阻断本机写入，也不冒充服务端成功） */
function notifyLocalOnly(collections) {
  if (!collections.length) return;
  recordOutboxFailure({
    collections,
    message: '本机未同步：该存量域只保存在这台设备',
    kind: 'local-only',
  });
  if (typeof document === 'undefined' || typeof document.body === 'undefined') return;
  import('../core/base/utils.js?v=20261120a')
    .then(({ showToast }) => showToast('info', `本机未同步：${collections.join('、')}只保存在这台设备`))
    .catch(() => {});
}

/**
 * 调度一次防抖快照写穿（已有排程则合并）：排程即登记（批次 49「存好了才报成功」）。
 */
export function scheduleSnapshot() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  const waiter = { resolve, reject };
  _flushWaiters.add(waiter);
  if (!_snapshotTimer) _flushDeferred = waiter;
  trackWrite(promise);
  if (_snapshotSuspended > 0) return;   // 暂停期：由调用方在链路收口时显式 flush
  if (_snapshotTimer) return;
  _snapshotTimer = setTimeout(() => { flushSnapshotInternal().catch(() => {}); }, SNAPSHOT_DEBOUNCE_MS);
}

/** 结算**本次 flush 开始时**已登记的全部 waiter */
function settleFlushWaiters(waiters, error) {
  for (const w of waiters) {
    if (error) w.reject(error); else w.resolve();
  }
}

/** 构造全量快照 payload（覆盖 25 个快照域，不含 users 与 branchDocs 等按纪律排除项）。 */
function buildSnapshotPayload(mockDB) {
  return {
    activities:  mockDB.activities,
    tasks:       mockDB.tasks,
    attendances: mockDB.attendances,
    inspections: mockDB.inspections,
    taskforces:  mockDB.taskforces,
    notices:     mockDB.notices,
    todos:       mockDB.todos,
    assignments: mockDB.assignments,
    makeupTasks: mockDB.makeupTasks,
    experienceDeposits:   mockDB.experienceDeposits,
    fileSpaceRecords:     mockDB.fileSpaceRecords,
    imageRecords:         mockDB.imageRecords,
    signups:        mockDB.signups,
    activityReviews: mockDB.activityReviews,
    taskforceReviews: mockDB.taskforceReviews,
    propTasks:      mockDB.propTasks,
    periodicArchives: mockDB.periodicArchives,
    archiveRecords: mockDB.archiveRecords,
    externalDispatches: mockDB.externalDispatches,
    thoughtReports: mockDB.thoughtReports,
    partyGroups: mockDB.partyGroups,
    memberFlows: mockDB.memberFlows,
    actSubRecords:  [{ id: '__root__', body: mockDB.actSubRecords || {} }],
    tfSubRecords:   [{ id: '__root__', body: mockDB.tfSubRecords || {} }],
  };
}

/** 执行全量快照写穿（失败：先结算 waiter 再抛出，见原注释）。 */
async function flushSnapshotInternal() {
  _snapshotTimer = null;
  const deferred = _flushDeferred;
  _flushDeferred = null;
  const waiters = [..._flushWaiters];
  _flushWaiters = new Set();
  if (getDataSource() !== 'api') { deferred?.resolve(); settleFlushWaiters(waiters); return; }
  if (isPartyStaffWithoutBranch()) { deferred?.resolve(); settleFlushWaiters(waiters); return; }
  let dirtyKeys = [], outboxPayload = null;
  try {
    const { mockDB } = await import('../core/domain/domain.js?v=20261120a');
    _cachedMockDB = mockDB;
    const dirty = collectDirty(mockDB);
    if (!dirty) { deferred?.resolve(); settleFlushWaiters(waiters); return; }
    const allKeys = Object.keys(dirty);
    const semanticKeys = allKeys.filter((k) => SEMANTIC_SYNC_COLLECTIONS.includes(k));
    const localKeys = allKeys.filter((k) => LOCAL_ONLY_COLLECTIONS.includes(k));
    const snapshotKeys = allKeys.filter((k) => SNAPSHOT_COVERED_COLLECTIONS.includes(k));
    dirtyKeys = allKeys.filter((k) => !localKeys.includes(k));
    const unknownKeys = allKeys.filter((k) => !semanticKeys.includes(k) && !localKeys.includes(k) && !snapshotKeys.includes(k));
    if (unknownKeys.length) {
      throw collectionError(`集合 ${unknownKeys.join('、')} 不在快照/语义/本机任何可证路径内，本次改动未同步`, unknownKeys);
    }
    if (semanticKeys.length) {
      await flushSemanticCollections(mockDB, semanticKeys);
      dirtyKeys = snapshotKeys;
    }
    if (snapshotKeys.length) {
      const snapshotDirty = {};
      for (const k of snapshotKeys) snapshotDirty[k] = dirty[k];
      // P0-1：随 payload 带 `_versions`（各脏集合的基线版本）→ 服务端逐集合乐观锁比对
      const { keys, payload } = withVersions(snapshotDirty);
      outboxPayload = { collections: keys, rows: snapshotDirty, _versions: payload._versions };
      const resp = await getAdapter().snapshot(payload);
      commitVersions(keys, resp);          // 服务端回传的新版本 → 推进本地基线版本
      commitBase(mockDB, keys);            // 上传成功 → 数据基线推进
      postDataChangedBroadcast(keys);      // P1-1：同源其它标签**零网络**即知（不必等轮询周期）
      dirtyKeys = [];
    }
    clearOutbox([...semanticKeys, ...snapshotKeys]);
    if (localKeys.length) {
      notifyLocalOnly(localKeys);          // 可见提示「本机未同步」，不冒充服务端成功
      commitBase(mockDB, localKeys);       // 本机域推进基线，避免每次 flush 重复提示
    }
    deferred?.resolve();
    settleFlushWaiters(waiters);
  } catch (e) {
    console.warn('[DataAdapter] 增量快照写穿失败（已保留本地备份，下次 flush 自动重试）：', e);
    // ── 失败 outbox（Task 3）：持久队列 + 可见「未同步」；成功提示必须等 ack，不得在失败时报成功 ──
    const collections = [...new Set([
      ...((e && Array.isArray(e.collections)) ? e.collections : []),
      ...(Array.isArray(dirtyKeys) ? dirtyKeys : []),
    ])];
    const status = Number(e && e.status) || 0;
    if (status !== 409 && status !== 428) { try { e.syncState = 'unsynced'; } catch (_) { /* 不可写则只走文案 */ } }
    // 409 / 428 有各自的「刷新后重试」指引 ⇒ 不进 outbox；其余失败进入可重试队列。
    if (status !== 409 && status !== 428) {
      try {
        recordOutboxFailure({
          collections,
          message: (e && e.message) || '写入未确认',
          status,
          kind: (e && e.type === 'UnsyncedCollectionError') ? 'unsupported' : 'snapshot',
          payload: outboxPayload,
        });
      } catch (_) { /* outbox 写失败不得覆盖原始写失败 */ }
    }
    deferred?.reject(e);
    settleFlushWaiters(waiters, e);
    if (e && e.status === 409) {
      await recoverFromConflict(e).catch((err) => console.warn('[DataAdapter] 版本冲突后刷新失败：', err));
    }
    if (e && e.status === 428) {
      await recoverFromMissingVersions(e).catch((err) => console.warn('[DataAdapter] 缺版本基线后刷新失败：', err));
    }
    throw e;
  }
}

/** 立即冲刷待发送的快照（R-23）：调用方 await 后确保本次写已落服务端。 */
export async function flushSnapshot() {
  if (_snapshotTimer) {
    clearTimeout(_snapshotTimer);
    _snapshotTimer = null;
  }
  await flushSnapshotInternal();
}

/** 采用服务端某集合的权威数据（直连语义写口用）。 */
export async function adoptCollectionFromServer(name, opts = {}) {
  if (getDataSource() !== 'api' || !name) return false;
  const adapter = getAdapter();
  const group = adapter[name];
  if (!group || typeof group.list !== 'function') return false;
  const { mockDB } = await import('../core/domain/domain.js?v=20261120a');
  let versionResp = null;
  try { versionResp = await adapter.versions(); } catch (e) {
    console.warn(`[DataAdapter] 采用 ${name}：版本基线重取失败（保持旧值，下次快照会再拒一次）：`, e);
  }
  let serverRows = null;
  try { serverRows = await group.list(); } catch (e) {
    console.warn(`[DataAdapter] 采用 ${name}：服务端数据拉取失败（保持本地数据，不推进基线）：`, e);
    return false;
  }
  const server = Array.isArray(serverRows) ? serverRows : [];
  if (opts.keepLocal) {
    const byId = new Map(server.filter((r) => r && r.id).map((r) => [r.id, r]));
    for (const row of (Array.isArray(mockDB[name]) ? mockDB[name] : [])) {
      if (row && row.id) byId.set(row.id, row);
    }
    mockDB[name] = [...byId.values()];
  } else {
    mockDB[name] = server;
  }
  _base[name] = serKey(server);
  const v = versionResp && versionResp.versions ? versionResp.versions[name] : undefined;
  if (typeof v === 'number') _versions[name] = v;
  return true;
}

/** 直连资源写口成功后推进本地版本基线（仅当服务端版本恰＝基线＋1）。 */
export async function advanceVersionBaselineAfterWrite(name) {
  if (getDataSource() !== 'api' || !name) return false;
  const adapter = getAdapter();
  if (typeof adapter.versions !== 'function') return false;
  let resp = null;
  try { resp = await adapter.versions(); } catch (e) {
    console.warn('[DataAdapter] 直连写后取版本失败（保持旧基线，下次快照会再拒一次）：', e);
    return false;
  }
  const v = resp && resp.versions ? resp.versions[name] : undefined;
  if (typeof v !== 'number') return false;
  const base = _versions[name] === undefined ? 0 : Number(_versions[name]);
  if (v !== base + 1) return false;
  _versions[name] = v;
  return true;
}

/** pagehide 同步冲刷（I1）：防抖窗口内切页时同步发起快照请求。 */
function flushSnapshotSync() {
  if (getDataSource() !== 'api') return;
  if (!_cachedMockDB) {
    flushSnapshotInternal().catch(() => {});
    return;
  }
  const waiters = [..._flushWaiters];
  _flushWaiters = new Set();
  try {
    const dirty = collectDirty(_cachedMockDB);
    if (!dirty) { _flushDeferred?.resolve(); _flushDeferred = null; settleFlushWaiters(waiters); return; }
    const snapshotDirty = {};
    for (const k of Object.keys(dirty)) if (SNAPSHOT_COVERED_COLLECTIONS.includes(k)) snapshotDirty[k] = dirty[k];
    const semanticKeys = Object.keys(dirty).filter((k) => SEMANTIC_SYNC_COLLECTIONS.includes(k));
    if (semanticKeys.length) {
      try {
        recordOutboxFailure({ collections: semanticKeys, message: '页面关闭时该标注未能同步', kind: 'snapshot' });
      } catch (_) { /* 记录失败不阻断卸载 */ }
    }
    _flushDeferred?.resolve();
    _flushDeferred = null;
    settleFlushWaiters(waiters);
    if (!Object.keys(snapshotDirty).length) return;
    const { payload } = withVersions(snapshotDirty);
    getAdapter().snapshot(payload, { keepalive: true }).catch((e) => {
      console.warn('[DataAdapter] 增量快照写穿失败（pagehide，已保留本地备份）：', e);
    });
  } catch (e) {
    _flushDeferred?.resolve();
    _flushDeferred = null;
    settleFlushWaiters(waiters);
    console.warn('[DataAdapter] pagehide 快照发起失败（已保留本地备份）：', e);
  }
}

// ── pagehide / online 兜底（模块加载即注册；仅浏览器）────────────
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pagehide', () => {
    if (_snapshotTimer) {
      clearTimeout(_snapshotTimer);
      _snapshotTimer = null;
      flushSnapshotSync();
    }
  });
  window.addEventListener('online', () => {
    if (!listOutbox().filter((e) => e && e.kind !== 'local-only').length) return;
    flushSnapshot().catch(() => { /* 失败已入 outbox；不产生未处理拒绝 */ });
  });
}

// ── 集合版本乐观锁（P0-1）────────────────────────────────────
/**
 * 取集合版本基线（乐观锁的起点）：`GET /api/v1/snapshot/versions` → `{ 集合名: 版本 }`。**失败即抛**。
 */
export async function loadCollectionVersions(adapter) {
  if (typeof adapter.versions !== 'function') {
    throw new Error('[DataAdapter] API 适配器未实现 versions()：无法取得集合版本基线（服务端须为 P0-1 版）');
  }
  const resp = await adapter.versions();
  const v = resp && resp.versions;
  if (!v || typeof v !== 'object') {
    throw new Error('[DataAdapter] 集合版本基线响应异常（缺 versions 字段）');
  }
  _versions = { ...v };
  getMockAdapter()?.setBackupVersions?.(_versions); // Task 2.3：版本基线同源注入本地备份
}

/** 给脏集合 payload 挂上 `_versions`；返回 keys（供基线推进用，不含 `_versions` 本身） */
function withVersions(dirty) {
  const keys = Object.keys(dirty);
  const versions = {};
  for (const k of keys) versions[k] = (_versions[k] === undefined ? 0 : _versions[k]);
  return { keys, payload: { ...dirty, _versions: versions } };
}

/** 上传成功后推进本地版本基线 */
function commitVersions(keys, resp) {
  const next = resp && resp.versions;
  if (!next || typeof next !== 'object') return;
  getMockAdapter()?.setBackupVersions?.(_versions);
  for (const k of keys) {
    if (typeof next[k] === 'number') _versions[k] = next[k];
  }
}

/** 把「服务端拉回来的某集合」写回 mockDB（聚合域按 __root__ 单行解包）。 */
function assignCollection(mockDB, name, rows) {
  getRecordRowVersions()?.(name, rows);
  if (name === 'actSubRecords' || name === 'tfSubRecords') {
    mockDB[name] = unwrapRootRows(rows, {});
    return;
  }
  mockDB[name] = Array.isArray(rows) ? rows : [];
}

/** 409 冲突恢复：重拉冲突集合并采用服务端权威数据。 */
async function recoverFromConflict(e) {
  const raw = (e && e.body && Array.isArray(e.body.conflicts)) ? e.body.conflicts : [];
  const names = [...new Set(raw.map((c) => c && c.collection).filter((n) => typeof n === 'string' && n))];
  if (!names.length) {
    console.warn('[DataAdapter] 409 冲突但未给出冲突集合清单，无法定向刷新');
    return;
  }
  const { mockDB } = await import('../core/domain/domain.js?v=20261120a');
  await refreshCollections(names, mockDB);
  try {
    const { showToast } = await import('../core/base/utils.js?v=20261120a');
    showToast('info', '数据已被他人更新，已为你刷新');
  } catch (err) {
    console.warn('[DataAdapter] 冲突提示渲染失败：', err);
  }
}

/** 428 缺 `_versions` 的可见失败 + 重拉。 */
async function recoverFromMissingVersions(e) {
  const missing = (e && e.body && Array.isArray(e.body.missingVersions)) ? e.body.missingVersions : [];
  const names = [...new Set(missing.filter((n) => typeof n === 'string' && n))];
  try { await loadCollectionVersions(getAdapter()); } catch (err) {
    console.warn('[DataAdapter] 428 后重取版本基线失败：', err);
  }
  const covered = names.filter((n) => SNAPSHOT_COVERED_COLLECTIONS.includes(n));
  if (covered.length) {
    const { mockDB } = await import('../core/domain/domain.js?v=20261120a');
    await refreshCollections(covered, mockDB);
  }
  try {
    const { showToast } = await import('../core/base/utils.js?v=20261120a');
    showToast('error', '页面版本过旧：本次改动未同步，已重拉最新数据，请刷新后重试');
  } catch (err) {
    console.warn('[DataAdapter] 缺版本提示渲染失败：', err);
  }
}

/**
 * 按集合名重拉服务端权威数据并采用（409 冲突恢复 / 远端探测 / init 回退共用）。
 * 顺序**有意为之**：先取版本、再拉数据（版本只会偏旧，安全方向）；只对真拉到的集合推进基线。
 */
export async function refreshCollections(names, mockDB, opts = {}) {
  const adapter = getAdapter();
  let versionResp = null;
  try { versionResp = await adapter.versions(); } catch (err) { console.warn('[DataAdapter] 集合重拉：版本基线重取失败（保持旧值，下次上传会再拒一次）：', err); }
  const refreshed = [];
  adapter.beginHydrate?.();
  for (const name of names) {
    const group = adapter[name];
    if (!group || typeof group.list !== 'function') continue;
    try {
      assignCollection(mockDB, name, await group.list());
      refreshed.push(name);
    } catch (err) {
      console.warn(`[DataAdapter] 集合重拉：${name} 失败（保持本地数据，不推进基线）：`, err);
    }
  }
  adapter.endHydrate?.();
  if (refreshed.length) {
    commitBase(mockDB, refreshed);
    const next = versionResp && versionResp.versions;
    if (next && typeof next === 'object') {
      for (const name of refreshed) {
        if (typeof next[name] === 'number') _versions[name] = next[name];
      }
    }
    if (opts.notify !== false) notifyDataChanged(refreshed);
  }
  return refreshed;
}

/** API 写口完成服务端级联操作后，重拉受影响集合并推进对应乐观锁基线。 */
export async function refreshRemoteCollections(names, opts = {}) {
  if (getDataSource() !== 'api') throw new Error('[DataAdapter] refreshRemoteCollections 仅用于 API 数据源');
  const uniqueNames = [...new Set((Array.isArray(names) ? names : []).filter((name) => typeof name === 'string'))];
  const { mockDB } = await import('../core/domain/domain.js?v=20261120a');
  return refreshCollections(uniqueNames, mockDB, opts);
}

// Wave 3（2026-11-02 批次 527）：失败 outbox 的重试钩子。
registerOutboxRetry(async (entries = []) => {
  if (getDataSource() !== 'api') throw new Error('当前为浏览模式，无法同步到服务器');
  for (const entry of Array.isArray(entries) ? entries : []) {
    const rows = entry && entry.payload && entry.payload.rows;
    if (!rows || typeof rows !== 'object' || !Object.keys(rows).length) continue;
    await getAdapter().snapshot({ ...rows, _versions: (entry.payload && entry.payload._versions) || {} });
    clearOutbox(entry.collections);
  }
  await flushSnapshot();
});
