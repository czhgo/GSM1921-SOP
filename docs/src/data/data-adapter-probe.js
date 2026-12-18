// role: [工程师]+[AI]
// data-adapter-probe.js — 多标签 / 多设备「远端变更探测」（S4 批次 672 自 data-adapter.js 切出）
// 边界：只读探测 + 按集合重拉；不改写链（persist / 快照）行为。跨标签频道由 state 模块持有，本文件只注册收信回调。

import { getAdapter, getDataSource, notifyDataChanged, onDataChangedBroadcast } from './data-adapter-state.js?v=20261120a';
import { canReadAuthAudit } from './data-adapter-aux.js?v=20261120a';
import {
  getCachedMockDB, hasPendingWrite, collectDirty, getCollectionVersions, refreshCollections, serKey,
} from './data-adapter-sync.js?v=20261120a';

/** 远端变更探测的间隔（ms）。取 60s：多标签/多设备「别人刚写的」容忍度以分钟计。 */
const REMOTE_PROBE_INTERVAL_MS = 60 * 1000;

/** 探测开关的 localStorage 偏好键（**默认开**；运维置 `off` 即关掉轮询 + 广播触发的探测） */
export const REMOTE_PROBE_PREF_KEY = 'gsm1921-remote-probe';

/**
 * 语义端点域探测清单（handoffs / 成员变更确认 / milestones 等无版本号的域）。
 * 不塞进快照版本全集（保持「语义端点域不进快照集合」的既有不变量）⇒ 直接重拉 + 内容比对。
 */
const REMOTE_PROBE_AUX = [
  { group: 'handoffs', key: 'handoffs' },
  { group: 'memberConfirmations', key: 'pendingMemberConfirmations' },
  { group: 'milestones', key: 'milestones' },
  { group: 'attendanceAppeals', key: 'attendanceAppeals' },
  { group: 'inspectionAppeals', key: 'inspectionAppeals' },
  { group: 'issueUnread', key: 'issueUnread' },
  { group: 'authAudit', key: 'authAudit' },
];

/** 探测开关读取（缺省 / 存储不可用 ⇒ 开）。每次现读 ⇒ 运维改键立即生效。 */
export function isRemoteProbeEnabled() {
  try {
    if (typeof localStorage === 'undefined') return false;
    const v = localStorage.getItem(REMOTE_PROBE_PREF_KEY);
    return v !== 'off' && v !== '0' && v !== 'false';
  } catch (_) { return true; }
}

/** 探测开关写入（`on=false` ⇒ 关；`on=true` ⇒ 删除偏好键＝回到默认开）。 */
export function setRemoteProbeEnabled(on) {
  try {
    if (typeof localStorage === 'undefined') return false;
    if (on) localStorage.removeItem(REMOTE_PROBE_PREF_KEY);
    else localStorage.setItem(REMOTE_PROBE_PREF_KEY, 'off');
    return true;
  } catch (_) { return false; }
}

let _remoteProbeInFlight = false;
let _remoteProbeTimer = null;

/**
 * 三域探测结果的采用口径：服务端为权威，但保留「本机独有」的行（服务端没有该 id 的行）。
 * 理由见原 `data-adapter.js` 注释：成员变更确认队列有「迁移前存量请求不做迁移」的保留路径。
 */
function mergeAuxRows(localRows, serverRows) {
  if (!Array.isArray(localRows)) return serverRows;
  const seen = new Set(serverRows.map((r) => r && r.id));
  const localOnly = localRows.filter((r) => r && r.id && !seen.has(r.id));
  return localOnly.length ? [...serverRows, ...localOnly] : serverRows;
}

/**
 * 探测一次「远端是否已变」（单一源）。返回结构仅用于测试与诊断。
 * skipped 取值：mock / disabled / in-flight / pending-write / not-ready / no-versions / unreachable / bad-response。
 * @returns {Promise<{skipped?:string, changed?:string[]}>}
 */
export async function probeRemoteChanges() {
  if (getDataSource() !== 'api') return { skipped: 'mock' };
  if (!isRemoteProbeEnabled()) return { skipped: 'disabled' };
  if (_remoteProbeInFlight) return { skipped: 'in-flight' };
  // ① 本机有未提交的写（防抖窗口内的排程 / 未结算的 flush）⇒ 整次跳过
  if (hasPendingWrite()) return { skipped: 'pending-write' };
  const mockDB = getCachedMockDB();
  if (!mockDB || mockDB._loaded !== true) return { skipped: 'not-ready' };
  const adapter = getAdapter();
  if (typeof adapter.versions !== 'function') return { skipped: 'no-versions' };
  _remoteProbeInFlight = true;
  try {
    let remote = null;
    try {
      const resp = await adapter.versions();
      remote = (resp && resp.versions && typeof resp.versions === 'object') ? resp.versions : null;
    } catch (e) {
      console.warn('[DataAdapter] 远端变更探测：版本查询失败（静默降级，不影响使用）：', e);
      return { skipped: 'unreachable' };
    }
    if (!remote) return { skipped: 'bad-response' };
    // ② 本机仍脏的集合逐个排除（与 flush 同一口径）
    const versions = getCollectionVersions();
    const dirty = collectDirty(mockDB) || {};
    const names = [];
    for (const name of Object.keys(remote)) {
      if (name in dirty) continue;
      const rv = Number(remote[name]);
      const lv = Number(versions[name] === undefined ? 0 : versions[name]);
      if (Number.isFinite(rv) && rv !== lv) names.push(name);
    }
    const changed = names.length ? await refreshCollections(names, mockDB, { notify: false }) : [];
    // ③ 语义端点域：无版本号 ⇒ 直接重拉 + 内容比对
    for (const { group, key } of REMOTE_PROBE_AUX) {
      // 2026-12-19 批次 715：授权审计与 init 同门（支委层 ∪ 党委）——非该角色不探测，
      // 否则成员 / 组长页每 60s 探一次吃 403（真机普查记成未捕获脚本错误）。
      if (group === 'authAudit' && !canReadAuthAudit()) continue;
      const g = adapter[group];
      if (!g || typeof g.list !== 'function') continue;
      try {
        const rows = await g.list();
        if (!Array.isArray(rows)) continue;
        const next = mergeAuxRows(mockDB[key], rows);
        if (serKey(next) !== serKey(mockDB[key])) { mockDB[key] = next; changed.push(key); }
      } catch (e) {
        console.warn(`[DataAdapter] 远端变更探测：${group} 重拉失败（静默降级）：`, e);
      }
    }
    if (changed.length) notifyDataChanged(changed);
    return { changed };
  } finally {
    _remoteProbeInFlight = false;
  }
}

/**
 * 挂上低频定时器（幂等）。缺省周期＝REMOTE_PROBE_INTERVAL_MS；**隐藏态不探测**。
 * @returns {boolean} 本次是否真的挂上（已挂着 ⇒ false）
 */
export function startRemoteChangeProbe(intervalMs = REMOTE_PROBE_INTERVAL_MS) {
  if (_remoteProbeTimer !== null) return false;
  if (typeof setInterval !== 'function') return false;
  _remoteProbeTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    probeRemoteChanges().catch(() => {});
  }, intervalMs);
  return true;
}

/** 卸下定时器（关闭轮询；不影响页面其余行为） */
export function stopRemoteChangeProbe() {
  if (_remoteProbeTimer === null) return false;
  clearInterval(_remoteProbeTimer);
  _remoteProbeTimer = null;
  return true;
}

// 跨标签频道收信：由 state 模块持频道；本文件只注册「去探测一次」的回调（限浏览器）。
if (typeof window !== 'undefined') {
  onDataChangedBroadcast(() => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    probeRemoteChanges().catch(() => {});
  });
  // 自动挂表：任意页面只要加载了本模块即具备低频探测能力；mock 形态下每次 tick 直接返回（零网络）。
  startRemoteChangeProbe();
}
