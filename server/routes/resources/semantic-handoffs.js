// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/semantic-handoffs.js —— 三委数据交接 / 名册成员确认 / 里程碑（S3 抽取 · 批次 655 · D-942）
//  自 `semantic-routes.js` **原样切出**（逐行机械搬迁）：handoffs（交接 + 接收方确认）、member-confirmations（发起 + 决策）、milestones（只读）。
//  由 `registerExtraSemanticRoutes` 在原注册点调用 `registerHandoffRoutes(router, db)` ⇒ 路由集合与顺序不变。
//  边界：自带 readScoped（与语义路由读作用域同口径）；不依赖其它语义组内部闭包。
// ════════════════════════════════════════════════════════════════
import { randomUUID } from 'node:crypto';
import { requireAuth, requireRole } from '../auth.js';
import { HANDOFF_TYPES as HANDOFF_TYPES_SRC, AUTO_CONFIRM_TYPES } from '../../../docs/src/services/governance/handoff.js';
import { DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { listTable, getRow, writeRow } from '../../data/store.js';
import { ORG_COMMISSIONER_ROLE_SET, SECRETARY_AND_DEPUTY_ROLE_SET } from '../../security/gates/gates.js';
import { aliasMemberChangeRow } from '../../data/domain-contract.mjs';
import { branchSelectionError, branchForNewResource, recordBranchWriteDeny, resourceRowsForActor } from '../../data/branch-scope.js';

export function registerHandoffRoutes(router, db) {
  const readScoped = (req, table, name = table) => resourceRowsForActor(db, name, listTable(db, table), req.actor, req.query.branchId);
  // ── 三委数据交接（T-304 C2 §E.2）──
  // 类型元数据单一源 = `docs/src/services/governance/handoff.js::HANDOFF_TYPES`（from/to 由类型派生，**不采信客户端自述**）。
  router.get('/handoffs', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    let rows = readScoped(req, 'handoffs', 'handoffs');
    if (req.query.to) rows = rows.filter((h) => h.to === req.query.to);
    if (req.query.status) rows = rows.filter((h) => h.status === req.query.status);
    res.json(rows);
  });
  router.post('/handoffs', requireAuth(db), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const meta = HANDOFF_TYPES_SRC[body.type];
    if (!meta) return res.status(400).json({ error: '未知交接类型' });
    if (req.actor.role !== meta.from) return res.status(403).json({ error: '无权限：本类数据交接须由发起方角色发起' });
    const id = body.id ? String(body.id) : `ho-${randomUUID().slice(0, 8)}`;
    if (db.prepare('SELECT id FROM handoffs WHERE id = ?').get(id)) return res.status(409).json({ error: '该交接 id 已存在' });
    // 2026-09-29 批次 295（支书裁「**需要自动交接的 都要实现自动交接才对！不需要额外费口舌**」）：
    //   **数据交接类**（考勤统计 / 考察记录提交，见 `AUTO_CONFIRM_TYPES`）**发起即落定**——
    //   与前端 mock 形态同源（同一份 `AUTO_CONFIRM_TYPES`，不得各写一份）；
    //   留痕仍在（`confirmedAt` ＝ 发起时刻、`confirmedBy: 'system'`）。
    //   `material-shortage`（补课需求回执）是**待办**（要纪检去补课、不是收下存档）⇒ 仍 `pending`。
    const auto = AUTO_CONFIRM_TYPES.includes(body.type);
    const now = new Date().toISOString();
    const row = {
      id,
      ...(branchForNewResource(db, 'handoffs', body, req.actor) ? { branchId: branchForNewResource(db, 'handoffs', body, req.actor) } : {}),
      type: body.type,
      from: meta.from,
      to: meta.to,
      refType: String(body.refType || ''),
      refLabel: String(body.refLabel || ''),
      refId: String(body.refId || ''),
      note: typeof body.note === 'string' ? body.note : '',
      status: auto ? 'done' : 'pending',
      createdAt: body.createdAt || now,
      confirmedAt: auto ? now : null,
      confirmedBy: auto ? 'system' : null,
    };
    const scopeDeny = recordBranchWriteDeny(db, 'handoffs', { ...row, ...body }, req.actor);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    writeRow(db, 'handoffs', row);
    res.status(201).json(row);
  });
  // 接收方确认（销项状态落库）：仅该行的 `to` 角色可确认；非 pending ⇒ 幂等原样返回
  router.post('/handoffs/:id/confirm', requireAuth(db), (req, res) => {
    const row = getRow(db, 'handoffs', req.params.id);
    if (!row) return res.status(404).json({ error: '交接记录不存在' });
    if (recordBranchWriteDeny(db, 'handoffs', row, req.actor, { requireBranch: false })) return res.status(403).json({ error: '无权限：不能确认其他支部交接' });
    if (row.to !== req.actor.role) return res.status(403).json({ error: '无权限：仅接收方可确认该交接' });
    if (row.status !== 'pending') return res.json(row);
    const next = { ...row, status: 'done', confirmedAt: new Date().toISOString(), confirmedBy: req.actor.role };
    writeRow(db, 'handoffs', next);
    res.json(next);
  });
  // ── 名册成员变更确认请求队列（附录⑩ S4）──
  // 发起＝组织委员（与 services/member/member-confirmation.js::submitMemberChange 同口径：阶段/在册滞留下方写权）；
  // 决策＝支书/副支书（副书同权，单一源 constants.js::SECRETARY_AND_DEPUTY_ROLES，与本文件既有集合同源）。
  router.get('/member-confirmations', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    let rows = readScoped(req, 'member_confirmations', 'member_confirmations').map(aliasMemberChangeRow); // 读时别名：from/to→fromStage/toStage；只写本表
    if (req.query.status) rows = rows.filter((r) => r.status === req.query.status);
    res.json(rows);
  });
  router.post('/member-confirmations', requireRole(db, ORG_COMMISSIONER_ROLE_SET), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const { id: rawId, personId, kind, action, to } = body;
    if (!personId || !action || !to) return res.status(400).json({ error: '缺少必要字段：personId/action/to' });
    const person = getRow(db, 'users', personId);
    if (!person) return res.status(400).json({ error: '待确认成员不存在' });
    const id = rawId ? String(rawId) : `mc-${randomUUID().slice(0, 8)}`;
    if (db.prepare('SELECT id FROM member_confirmations WHERE id = ?').get(id)) return res.status(409).json({ error: '该请求 id 已存在' });
    const row = {
      ...body,
      id,
      branchId: person.branchId || DEFAULT_BRANCH_ID,
      kind: kind || 'change',
      personId,
      action,
      to,
      status: 'pending', decidedBy: null, createdAt: new Date().toISOString(),
      decidedAt: null,
      rejectNote: '',
    };
    const scopeDeny = recordBranchWriteDeny(db, 'member_confirmations', row, req.actor);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    writeRow(db, 'member_confirmations', row);
    res.status(201).json(row);
  });
  router.post('/member-confirmations/:id/decide', requireRole(db, SECRETARY_AND_DEPUTY_ROLE_SET), (req, res) => {
    const row = getRow(db, 'member_confirmations', req.params.id);
    if (!row) return res.status(404).json({ error: '待确认请求不存在' });
    if (recordBranchWriteDeny(db, 'member_confirmations', row, req.actor, { requireBranch: false })) return res.status(403).json({ error: '无权限：不能决定其他支部的成员请求' });
    const { decision, note } = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    if (decision !== 'approved' && decision !== 'rejected') return res.status(400).json({ error: 'decision 须为 approved 或 rejected' });
    if (row.status !== 'pending') return res.status(400).json({ error: `当前状态 ${row.status} 不可再决策` });
    const at = new Date().toISOString();
    const next = decision === 'rejected'
      ? { ...row, status: 'rejected', decidedBy: req.actor.id, decidedAt: at, rejectNote: (typeof note === 'string' && note.trim()) ? note.trim() : '支书未确认生效，请求已退回' }
      : { ...row, status: 'approved', decidedBy: req.actor.id, decidedAt: at };
    writeRow(db, 'member_confirmations', next);
    res.json(next);
  });
  // ── 批次里程碑（只读；内容单一源 = docs/data/milestones.json，由 seed.js 播种）──
  router.get('/milestones', requireAuth(db), (req, res) => res.json(listTable(db, 'milestones')));
}
