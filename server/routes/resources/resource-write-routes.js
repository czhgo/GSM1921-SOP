// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/resource-write-routes.js —— **通用资源写口**（S3 抽取 · 批次 664 · D-942）
//  2026-12-02 批次 692：三条写循环的处理器原样下沉
//    `services/governance/resource-write-handlers.js`；本文件只留写门装配与注册。
// ════════════════════════════════════════════════════════════════
import { requireAuth, requireCommissioner } from '../auth.js';
import { RESOURCE_TABLES } from '../../data/store.js';
import { COMMISSIONER_WRITE_RESOURCES, PARTY_STAFF_ROLE } from '../../security/gates/gates.js';
import {
  handleResourceCreate, handleResourcePatch, handleResourceDelete, _publicFaceWriteDeny,
} from '../../services/governance/resource-write-handlers.js';

export function registerResourceWriteRoutes(router, db) {
  const COMMISSIONER_WRITE = COMMISSIONER_WRITE_RESOURCES;
  for (const [name, table] of Object.entries(RESOURCE_TABLES)) {
    const writeAuth = [(req, res, next) => { if (req.method !== 'POST' && req.method !== 'PATCH') return next(); const deny = _publicFaceWriteDeny(req.actor, name, req.body); return deny ? res.status(deny.status).json({ error: deny.error }) : next(); }, COMMISSIONER_WRITE.has(name) ? requireCommissioner(db) : requireAuth(db)];

    if (name !== 'branches') {
      router.post(`/${name}`, writeAuth, (req, res) => handleResourceCreate(db, name, table, req, res));
    }
    router.patch(`/${name}/:id`, writeAuth, (req, res) => handleResourcePatch(db, name, table, req, res));
    router.delete(`/${name}/:id`, writeAuth, (req, res) => handleResourceDelete(db, name, table, req, res));
  }
}
