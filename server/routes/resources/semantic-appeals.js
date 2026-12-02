// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/semantic-appeals.js —— 申诉队列语义端点（S3 抽取 · 批次 653 · D-942）
//  出勤 / 考察申诉两条队列（各 GET 读 / POST 提交 / PATCH 处置）。自 `semantic-routes.js` **原样切出**，
//  由 `registerExtraSemanticRoutes` 在原注册点调用 `registerAppealRoutes(router, db)` ⇒ 路由集合与注册顺序不变。
//  边界：本文件自带 `readScoped` 等闭包（与语义路由的读作用域同口径），不依赖也不导出其它语义组的内部闭包。
// ════════════════════════════════════════════════════════════════
import { randomUUID } from 'node:crypto';
import { requireAuth, requireRole } from '../auth.js';
import { BRANCH_COMMISSION_ROLES, PARTY_GROUP_LEADER_ROLES, DEFAULT_BRANCH_ID, isBranchPendingUser } from '../../../docs/src/core/domain/constants.js';
import { listTable, getRow, writeRow } from '../../data/store.js';
import { actorBranchId, branchSelectionError, recordBranchWriteDeny, resourceRowsForActor } from '../../data/branch-scope.js';

export function registerAppealRoutes(router, db) {
  const APPEAL_STATUSES = ['pending', 'returned', 'closed'];
  const APPEAL_PATCH_KEYS = ['status', 'note'];
  // 申诉处置位＝支委层（纪检/支书/组织/宣传）+ 党小组组长/副组长（「交组织方重新确认」的重确认位）——
  //   角色集由 constants.js::BRANCH_COMMISSION_ROLES / PARTY_GROUP_LEADER_ROLES 单一源派生，勿手写角色字符串
  const APPEAL_DISPOSITION_ROLE_SET = new Set([...BRANCH_COMMISSION_ROLES, ...PARTY_GROUP_LEADER_ROLES]);
  const readScoped = (req, table, name = table) => resourceRowsForActor(db, name, listTable(db, table), req.actor, req.query.branchId);
  // 申诉读（可按支部 / 状态过滤）
  const readAppeals = (req, table) => {
    let rows = readScoped(req, table);
    if (req.query.status) rows = rows.filter((r) => r.status === req.query.status);
    return rows;
  };
  // 申诉提交（当事人本人；防冒名：personId 必须＝登录人）
  const submitAppeal = (req, res, table, idPrefix) => {
    // T11（2026-11-16）：待归属账号（`branchId` 显式为 null）没有支部上下文 ⇒ fail-closed，
    //   不提交申诉、不读 `activityId` 指向的活动行。理由：缺支部时 `recordBranchWriteDeny` 的
    //   `own` 为 null，支部归属与 activityId 归属校验全部失效，行会落到默认支部。
    if (isBranchPendingUser(req.actor)) {
      return res.status(403).json({ error: '无权限：账号尚未归属支部，请先选择支部并等待支部确认' });
    }
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const personId = body.personId ? String(body.personId) : '';
    const activityId = body.activityId ? String(body.activityId) : '';
    if (!personId || !activityId) return res.status(400).json({ error: '缺少必要字段：personId/activityId' });
    if (personId !== String(req.actor.id)) return res.status(403).json({ error: '无权限：申诉仅可由当事人本人提交' });
    const id = body.id ? String(body.id) : `${idPrefix}-${randomUUID().slice(0, 8)}`;
    if (db.prepare(`SELECT id FROM ${table} WHERE id = ?`).get(id)) return res.status(409).json({ error: '该申诉 id 已存在' });
    const row = {
      id,
      branchId: actorBranchId(req.actor) || DEFAULT_BRANCH_ID,
      personId,
      activityId,
      note: typeof body.note === 'string' ? body.note.trim() : '',
      status: 'pending',
      createdAt: body.createdAt || new Date().toISOString(),
    };
    const scopeDeny = recordBranchWriteDeny(db, table, row, req.actor);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    writeRow(db, table, row);
    res.status(201).json(row);
  };
  // 申诉处置（纪检核实后关闭 / 打回；组织方重新确认后关闭）——仅 pending 可处置、终态幂等拒绝
  const disposeAppeal = (req, res, table) => {
    const row = getRow(db, table, req.params.id);
    if (!row) return res.status(404).json({ error: '申诉不存在' });
    if (recordBranchWriteDeny(db, table, row, req.actor, { requireBranch: false })) return res.status(403).json({ error: '无权限：不能处置其他支部申诉' });
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const bad = Object.keys(body).find((k) => !APPEAL_PATCH_KEYS.includes(k));
    if (bad) return res.status(400).json({ error: `字段 ${bad} 不在白名单（本端点仅可写 ${APPEAL_PATCH_KEYS.join(' / ')}）` });
    const status = body.status === undefined ? 'closed' : String(body.status);
    if (!APPEAL_STATUSES.includes(status)) return res.status(400).json({ error: `status 须为：${APPEAL_STATUSES.join(' / ')}` });
    if (row.status !== 'pending') return res.status(400).json({ error: `当前状态 ${row.status} 不可再处置` });
    const at = new Date().toISOString();
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    const next = status === 'returned'
      ? { ...row, status, returnedBy: req.actor.id, returnedAt: at, returnNote: note }
      : { ...row, status, decidedBy: req.actor.id, decidedAt: at, ...(note ? { decisionNote: note } : {}) };
    writeRow(db, table, next);
    res.json(next);
  };
  // ── 出勤申诉队列（SOP-B-42 / D-456；前端 services/activity/attendance.js）──
  router.get('/attendance-appeals', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    return res.json(readAppeals(req, 'attendance_appeals'));
  });
  router.post('/attendance-appeals', requireAuth(db), (req, res) => submitAppeal(req, res, 'attendance_appeals', 'appeal'));
  router.patch('/attendance-appeals/:id', requireRole(db, APPEAL_DISPOSITION_ROLE_SET), (req, res) => disposeAppeal(req, res, 'attendance_appeals'));
  // ── 考察申诉队列（SOP-B-10；前端 services/activity/inspection.js）──
  router.get('/inspection-appeals', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    return res.json(readAppeals(req, 'inspection_appeals'));
  });
  router.post('/inspection-appeals', requireAuth(db), (req, res) => submitAppeal(req, res, 'inspection_appeals', 'inspAppeal'));
  router.patch('/inspection-appeals/:id', requireRole(db, APPEAL_DISPOSITION_ROLE_SET), (req, res) => disposeAppeal(req, res, 'inspection_appeals'));
}
