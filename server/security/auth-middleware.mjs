// role: [工程师]+[AI]
// server/security/auth-middleware.mjs —— 会话中间件（token → actor）
// 2026-12-02 批次 688（S4 收口）：从 `routes/auth.js` 下沉，供 security/gates 与各路由共用；
//   auth.js 再导出同名符号，调用点路径不变。

import { BRANCH_COMMISSION_ROLES } from '../../docs/src/core/domain/constants.js';
import { stripPasswordHash } from './password.mjs';

export function getSessionUser(db, req) { // 2026-10-24 批次 508：导出供公开归档读口做「可选登录」（有 token 按登录口径，无 token 按匿名公开口径）
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const session = token ? db.prepare('SELECT * FROM sessions WHERE token = ?').get(token) : null;
  if (!session || _sessionExpired(db, session)) return null;
  const userRow = db.prepare('SELECT data FROM users WHERE id = ?').get(session.person_id);
  if (!userRow) return null;
  const user = JSON.parse(userRow.data);
  // 会话固化支部优先（批次 576 · `D-888`）；历史会话无值 ⇒ 回落用户行支部（单支部逐字节一致）
  if (session.branch_id !== undefined && session.branch_id !== null) user.branchId = session.branch_id;
  // 2026-09-14 批次 25：停用账号（成员已流出）的在途会话一并失效
  if (user.transferOut === true) return null;
  return { session, user: stripPasswordHash(user) };
}

// token 校验中间件（保护资源写接口）
export function requireAuth(db) {
  return (req, res, next) => {
    const actor = getSessionUser(db, req);
    if (!actor) return res.status(401).json({ error: '未登录' });
    req.session = actor.session;
    req.actor = actor.user;
    next();
  };
}

export function requireRole(db, roles) {
  return (req, res, next) => {
    const actor = getSessionUser(db, req);
    if (!actor) return res.status(401).json({ error: '未登录' });
    if (!roles.has(actor.user.role)) return res.status(403).json({ error: '无权限' });
    req.session = actor.session;
    req.actor = actor.user;
    next();
  };
}

// 支委授权角色集合（含支书/副支书；授权语义，与前端 AuthStore.isCommissioner 口径一致）
// P2c（2026-09-03）：单一源 = constants.js BRANCH_COMMISSION_ROLES（勿在此手写）
const COMMISSIONER_ROLES = new Set(BRANCH_COMMISSION_ROLES);

// 支委写权限中间件（requireAuth + 角色校验，保护支部文件等需支委写入的资源）
export function requireCommissioner(db) {
  return requireRole(db, COMMISSIONER_ROLES);
}

// ════════════════════════════════════════════════════════════════
//  会话 TTL（2026-11-03 Task 4）
//  为什么：login 已写 `sessions.created_at`，但旧 getSessionUser 只查 token 存在与否 ⇒
//    token 永久有效。这里按 created_at 现算过期，过期即删该会话行并视为未登录。
//  · SESSION_TTL_HOURS 缺省 3（支书 2026-11-03 裁定）；非法值回落 3；兼容 SESSION_TTL_DAYS。
// ════════════════════════════════════════════════════════════════
function _sessionTtlHours() {
  const hours = Number(process.env.SESSION_TTL_HOURS);
  if (Number.isFinite(hours) && hours > 0) return hours;
  const days = Number(process.env.SESSION_TTL_DAYS);
  if (Number.isFinite(days) && days > 0) return days * 24;
  return 3;
}

function _sessionExpired(db, session) {
  const created = Date.parse(session && session.created_at);
  if (!Number.isFinite(created)) return false;
  if (Date.now() - created <= _sessionTtlHours() * 60 * 60 * 1000) return false;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(session.token);
  return true;
}
