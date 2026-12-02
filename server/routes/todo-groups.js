// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/todo-groups.js — 待办「实时派生组」服务端只读端点（批次 532 · B-500-7 最小 Plan B）
//
//  端点：GET /api/v1/todo-groups?role=<role>&personId=<id>（只读 GET；鉴权沿用 router 级 requireAuth）。
//  2026-12-02 批次 690：11 类实时组的装配与支部作用域读取原样下沉
//    `services/governance/todo-group-service.js`；本文件只留注册与两道读权限门。
// ════════════════════════════════════════════════════════════════

import { requireAuth } from './auth.js';
import { branchSelectionError } from '../data/branch-scope.js';
// 待办行读权限单一源（读口 `GET /todos` 与派生口 `GET /todo-groups` 共用；批次 541）
import { canReadTodoRow } from '../security/todo-read-policy.mjs';
import {
  _scopeBranchId, _deriveGroups, _dedupeByGroupKey, _normalizeScopeRole, UNSUPPORTED_GROUP_KEYS,
} from '../services/governance/todo-group-service.js';

/** 待办行读权限（单一源 = `security/todo-read-policy.mjs`，本文件只再导出）。 */
export { canReadTodoRow };

/**
 * 挂载 `GET /api/v1/todo-groups`（只读）。
 * 装配点：`server/routes/resources/index.js` 的 `registerExtraSemanticRoutes(router, db)` **同一行**。
 */
export function registerTodoGroupRoutes(router, db) {
  router.get('/todo-groups', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    const actor = req.actor;
    const scopeRole = _normalizeScopeRole(String(req.query.role || actor.role || ''), actor);
    // 读权限门（同 `_canReadTodoRow`）：角色视图只给本角色；到人视图只给本人。
    if (!canReadTodoRow({ role: scopeRole }, actor)) {
      return res.status(403).json({ error: '无权限：只能读取本角色的待办视图' });
    }
    const scopePersonId = req.query.personId ? String(req.query.personId) : String(actor.id);
    if (!canReadTodoRow({ personId: scopePersonId }, actor)) {
      return res.status(403).json({ error: '无权限：不得读取他人的个人待办视图' });
    }
    const branchId = _scopeBranchId(actor, req.query.branchId);
    const groups = _deriveGroups(db, { actor, role: scopeRole, personId: scopePersonId, branchId });
    return res.json({
      role: scopeRole,
      personId: scopePersonId,
      generatedAt: new Date().toISOString(),
      groups: _dedupeByGroupKey(groups),
      unsupported: UNSUPPORTED_GROUP_KEYS.slice(),
    });
  });
}
