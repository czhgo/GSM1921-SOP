// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/resource-read-routes.js —— **通用资源读口**（S3 抽取 · 批次 663 · D-942）
//  2026-12-02 批次 691：SQL 下推 / 游标 / 行级投影 / 公共归档判定下沉
//    `services/governance/resource-read-service.js`；本文件只留读门与响应装配。
// ════════════════════════════════════════════════════════════════
import { requireAuth } from '../auth.js';
import { RESOURCE_TABLES } from '../../data/store.js';
import { LIST_PAGE_ROW_LIMIT, hydrateReadMode } from '../../security/gates/write-validation.js';
import { branchSelectionError } from '../../data/branch-scope.js';
import {
  PUBLIC_READ_RESOURCES, PUBLIC_ARCHIVED_RESOURCES, _isPublicArchiveRead,
  _resourceRowsForActor, _paginateRows,
} from '../../services/governance/resource-read-service.js';
import { viewContextForRequest } from '../../branch-view.js';

// 对外符号面不变（`index.js` 仍从本文件取 `_isPublicArchiveRead`）。
export { PUBLIC_READ_RESOURCES, PUBLIC_ARCHIVED_RESOURCES, _isPublicArchiveRead };

export function registerResourceReadRoutes(router, db) {
  // 每个资源 GET list
  for (const [name, table] of Object.entries(RESOURCE_TABLES)) {
    const readAuth = (PUBLIC_READ_RESOURCES.has(name) || PUBLIC_ARCHIVED_RESOURCES.has(name))
      // 双保险：即使 router 级放行判据将来被改，路由内仍按同一 `_isPublicArchiveRead` 复核。
      ? [(req, res, next) => (_isPublicArchiveRead(req) ? next() : requireAuth(db)(req, res, next))]
      : [requireAuth(db)];
    router.get(`/${name}`, ...readAuth, (req, res) => {
      const deny = branchSelectionError(req.actor, req.query.branchId);
      if (deny) return res.status(403).json({ error: deny });
      // 2026-10-24 批次 508：未登录的公共归档读口走 SQL 过滤（activities=archived、archiveRecords 排除待归档），
      //   并标记数据模式，供前端标注「公开归档数据」。
      const publicArchive = !req.actor && _isPublicArchiveRead(req);
      const rows = _resourceRowsForActor(db, name, table, req.actor, req.query.branchId, {
        query: req.query, includeTransferredOut: req.query.includeTransferredOut, publicArchive,
      });
      if (publicArchive) res.set('X-Data-Mode', 'public-archive');
      // v11 可选分页：带 page 才分页；不带 page 仍是原数组。T12：未分页最多 LIST_PAGE_ROW_LIMIT 行，
      //   响应头 X-Total-Count / X-Has-More 给出可判定信号；`hydrate=1` / `X-Hydrate: 1` 仅登录后返回整集合。
      const hydrate = hydrateReadMode(req, name, rows.length); if (hydrate === 'deny') return res.status(403).json({ error: '水合读口须登录后使用' });
      res.set('X-Total-Count', String(rows.length)).set('X-Has-More', hydrate === 'allow' ? 'false' : rows.length > LIST_PAGE_ROW_LIMIT ? 'true' : 'false');
      if (hydrate === 'allow') return res.json(rows); if (req.query.page !== undefined || req.query.cursor !== undefined) return res.json(_paginateRows(rows, req.query));
      const limited = rows.slice(0, LIST_PAGE_ROW_LIMIT); return res.json(limited);
    });
  }
}

export function registerBootstrapRoute(router, db) {
  router.get('/bootstrap', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const out = {};
    for (const [name, table] of Object.entries(RESOURCE_TABLES)) {
      out[name] = _resourceRowsForActor(db, name, table, req.actor, req.query.branchId);
    }
    out.viewContext = viewContextForRequest(db, req); res.json(out);
  });
}
