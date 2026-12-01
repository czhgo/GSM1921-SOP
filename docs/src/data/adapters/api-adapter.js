// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  api-adapter.js — REST API 数据适配器
//  DataAdapter 的 REST API 实现：资源列表仍供 init() 填充 mockDB 客户端缓存；
//  写入按资源语义分流到 CRUD 或专用 API，snapshot 仅用于仍允许的兼容快照域。
//
//  P1 已实现能力：
//  1. 35 个资源分组的 list()（供 data-adapter init() 拉取全量数据填充 mockDB；= server 资源名映射 30 + issues / members / memberChangeRequests / committeeBroadcasts / agendaVotes 5 个语义端点组）
//     —— 10 主集合 + 8 niche + 新域（报名/复盘/宣传/档案/外发确认/子记录聚合域，T-209 全栈同步）
//  2. snapshot()：全量快照写穿（POST /api/v1/snapshot，认证保护，供 persist() 防抖调度）
//  3. _request()：统一 fetch + Bearer token 认证（token 由 getAuthToken() 提供）
//
//  Source: content/04_web_design/deploy/DEPLOYMENT_GUIDE.md §3.2.4/§3.7.2（与学校对接：API 设计要求与交付清单）
//         content/04_web_design/data/DATA_ARCHITECTURE.md §8.4
// ════════════════════════════════════════════════════════════════

import { getApiBaseUrl, getAuthToken, advanceVersionBaselineAfterWrite } from '.././data-adapter.js?v=20261120a';

// ── HTTP 工具函数 ──────────────────────────────────────────────

/** 请求超时（ms）。keepalive 请求不设超时，见 _request 注释 */

import {
  _gzip, _request, KEEPALIVE_BODY_LIMIT, _get, hydrateBegin, hydrateEnd,
} from './api-adapter-helpers.js?v=20261120a';
import { RESOURCE_ADAPTERS_A } from './api-adapter-resources-a.js?v=20261120a';
import { RESOURCE_ADAPTERS_B } from './api-adapter-resources-b.js?v=20261120a';
// 兼容既有 import 面（页面 / 测试仍从本文件取这些工具）。
export {
  onVersionConflict, recordRowVersions, normalizeListPayload, withSelectedBranchScope,
} from './api-adapter-helpers.js?v=20261120a';

export const ApiAdapter = {
  // ── 全局操作 ──────────────────────────────────────────────

  loadDB() {
    // API 模式下无需预加载，数据按需获取
    console.info('[ApiAdapter] loadDB: API 模式下跳过预加载');
  },

  saveDB() {
    // API 模式下数据自动持久化，无需手动保存
    console.info('[ApiAdapter] saveDB: API 模式下自动持久化');
  },

  /**
   * 全量快照写穿：将当前 mockDB 的快照域整体覆盖写入后端（认证保护）。
   * 由 data-adapter 的 persist() 防抖调度调用；P2 资源级 CRUD 落地前，
   * 这是服务层写入穿透到服务器的唯一通道。
   * P0-1（2026-09-23）：payload 携带 `_versions`（集合名→基线版本）时服务端做乐观锁，
   * 版本不一致 ⇒ 409（error.type='ConflictError'，error.body.conflicts 给出冲突集合）；无冲突 ⇒ 200 + `{ versions }`。
   * **P0-1 收紧（2026-09-23 批次 163）**：payload 里出现而 `_versions` 里没有的集合 ⇒ 服务端**整批 428**
   *   （原「未带版本即无条件写」的旁路已封）⇒ 调用方必须给 payload 里每个集合都带上基线版本。
   * @param {Object} payload - 快照 payload（不含 users，含聚合域 __root__ 单行；须含 `_versions`）
   * @param {Object} [opts]
   * @param {boolean} [opts.keepalive] - **卸载路径专用**（pagehide 同步冲刷）：按体量择路发 keepalive 请求
   * @returns {Promise<{versions:Object}|null>} 带 `_versions` 时 200 + `{versions}`；否则 204 → null
   */
  snapshot(payload, opts = {}) {
    // 2026-09-01 点验修复：全量快照 payload 常超 keepalive 体量上限 ⇒ 原先一律改普通 fetch；
    // 但普通 fetch 在**导航卸载期无完成保证**（T2 病灶：切页瞬间的写入可能整批丢失）。
    // 2026-09-23 批次 163（T2）改为**按体量择路**：
    //   · 调用方声明 keepalive（只有 pagehide 同步冲刷这条路）**且** gzip 后的请求体 ≤ KEEPALIVE_BODY_LIMIT
    //     ⇒ 发 keepalive 请求（浏览器接管完成）；该路径在 _request 里**不挂 AbortController**
    //     （8s 超时 abort 会在切页瞬间掐断在途写）；
    //   · 超限 ⇒ 回退普通 fetch，并**显式告警「本次可能不被送达」**（绝不静默，本地备份仍在，下次 persist 补写）。
    // gzip 压缩保留（66KB → ~10KB）：既规避大请求体传输限制，也让多数快照落进 keepalive 体量以内。
    const wantKeepalive = opts.keepalive === true;
    return _gzip(JSON.stringify(payload)).then((body) => {
      const useKeepalive = wantKeepalive && body.byteLength <= KEEPALIVE_BODY_LIMIT;
      if (wantKeepalive && !useKeepalive) {
        console.warn(`[ApiAdapter] 快照体量 ${body.byteLength}B 超过 keepalive 上限 ${KEEPALIVE_BODY_LIMIT}B，`
          + '已回退普通请求——本次写入可能不被送达（本地备份仍在，下次 persist 会补写）');
      }
      return _request('/api/v1/snapshot', {
        method: 'POST',
        headers: { 'Content-Encoding': 'gzip' },
        body,
        ...(useKeepalive ? { keepalive: true } : {}),
      });
    });
  },

  /** 集合版本号全集（P0-1 乐观锁的**基线**来源）：{ 集合名: 版本 }，未出现过的集合为 0 */
  versions() {
    return _get('/api/v1/snapshot/versions');
  },

  // ── 资源分组接口 ──────────────────────────────────────────


  // S4 批次 683：资源分组按台分两片，入口按原序合并（键序不变）。
  ...RESOURCE_ADAPTERS_A,
  ...RESOURCE_ADAPTERS_B,

  // ── 水合窗口（2026-11-16 · 列表上限 2000 ＋ 全量灌库不截断）────────────────────
  // 开窗方只有两处：data-adapter.js::init() 的 from-server 灌库路径，以及 _refreshCollections。
  beginHydrate() { hydrateBegin(); },
  endHydrate() { hydrateEnd(); },
};
