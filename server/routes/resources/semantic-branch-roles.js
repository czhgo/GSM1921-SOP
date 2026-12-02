// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/semantic-branch-roles.js —— 支部级语义写口（S3 抽取 · 批次 657 · D-942）
//  自 `semantic-routes.js` **原样切出**（逐行机械搬迁）：
//    · 支书任命 `POST /branches/:id/appointments`（branches / 双方 users / 任期记录同一事务；可选乐观锁；同 appointmentId 幂等）；
//    · 支委身份配置 `POST /branches/:id/branch-commissioners`（users.role 与 auth_audit 同一事务；判据单一源 `branchCommissionerWriteDeny`）。
//  由 `semantic-routes.js::registerExtraSemanticRoutes` 在原注册点调用 `registerBranchRoleRoutes(router, db)` ⇒ 路由集合与注册顺序不变。
//  边界：任命只允许 `party-staff`；支委配置只允许本支部现任支书 / 副支书（跨支部靶标 403）。
// ════════════════════════════════════════════════════════════════
import { randomUUID } from 'node:crypto';
import { requireRole } from '../auth.js';
import { BRANCH_COMMISSIONER_ASSIGNABLE_ROLES, BRANCH_COMMISSIONER_FALLBACK_ROLE, branchCommissionerWriteDeny, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { listTable, getRow, writeRow } from '../../data/store.js';
import { PARTY_STAFF_ROLE, SECRETARY_AND_DEPUTY_ROLE_SET } from '../../security/gates/gates.js';
import { today as todayLocal } from '../../services/reporting.js';

export function registerBranchRoleRoutes(router, db) {
  // ── 支书任命（B-499-9）：branches / 双方 users / 任期记录同一事务 ──
  // 与前端 services/branch/appointment.js 一次语义调用对应；appointedBy/from/id 由服务端生成，
  // expectedSecretaryId 为可选乐观锁（与库中现值不一致 ⇒ 409）。重复提交同一 appointmentId ⇒ 幂等。
  router.post('/branches/:id/appointments', requireRole(db, PARTY_STAFF_ROLE), (req, res) => {
    const branchId = String(req.params.id);
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const result = db.transaction(() => {
      const branch = getRow(db, 'branches', branchId);
      if (!branch) return { status: 404, body: { error: '支部不存在' } };

      const personId = body.secretaryId !== undefined ? body.secretaryId : body.personId;
      const nextSecretaryId = personId ? String(personId) : null;
      const requestedId = body.appointmentId ? String(body.appointmentId) : '';
      if (requestedId) {
        const existing = listTable(db, 'appointment_records').find((row) => row.id === requestedId);
        if (existing) {
          if (existing.branchId === branchId && (existing.secretaryId || null) === nextSecretaryId) {
            return {
              status: 200,
              body: { ok: true, branch, appointment: existing, appointmentRecords: [existing], users: [] },
            };
          }
          return { status: 409, body: { error: '该任命 id 已用于其他任命' } };
        }
      }
      if (Object.prototype.hasOwnProperty.call(body, 'expectedSecretaryId')
        && (branch.secretaryId || null) !== (body.expectedSecretaryId || null)) {
        return { status: 409, body: { error: '支部现任支书已被他人变更，请刷新后重试' } };
      }

      let nextSecretary = null;
      if (nextSecretaryId) {
        nextSecretary = getRow(db, 'users', nextSecretaryId);
        if (!nextSecretary) return { status: 400, body: { error: '被任命人不存在' } };
        if (nextSecretary.transferOut === true) return { status: 400, body: { error: '被任命人已转出，不能任命' } };
        if (nextSecretary.role === 'party-staff') return { status: 400, body: { error: '党委账号不能担任支部书记' } };
        if (nextSecretary.branchId === null) return { status: 400, body: { error: '被任命人尚未归属支部，不能任命' } };
      }

      const now = new Date().toISOString();
      const previousSecretaryId = branch.secretaryId || null;
      const changedUsers = [];
      const writeUserRole = (userId, role) => {
        if (!userId || userId === nextSecretaryId && userId === previousSecretaryId) return;
        const user = getRow(db, 'users', userId);
        if (!user || user.role === role) return;
        const next = { ...user, role };
        writeRow(db, 'users', next);
        changedUsers.push(next);
      };

      const nextBranch = { ...branch, secretaryId: nextSecretaryId };
      writeRow(db, 'branches', nextBranch);
      if (previousSecretaryId && previousSecretaryId !== nextSecretaryId) writeUserRole(previousSecretaryId, 'participant');
      if (nextSecretaryId) writeUserRole(nextSecretaryId, 'secretary');

      const touchedRecords = [];
      for (const record of listTable(db, 'appointment_records')) {
        if (record.branchId !== branchId || record.to) continue;
        const closed = { ...record, to: now };
        writeRow(db, 'appointment_records', closed);
        touchedRecords.push(closed);
      }
      let appointment = null;
      if (nextSecretaryId) {
        appointment = {
          id: requestedId || `appt-${randomUUID().slice(0, 8)}`,
          branchId,
          secretaryId: nextSecretaryId,
          appointedBy: req.actor.id,
          note: typeof body.note === 'string' ? body.note.trim() : '',
          from: now,
          to: null,
        };
        writeRow(db, 'appointment_records', appointment);
        touchedRecords.push(appointment);
      }
      const openCount = listTable(db, 'appointment_records')
        .filter((record) => record.branchId === branchId && !record.to).length;
      if (openCount > 1) throw new Error('任命事务校验失败：同一支部存在多条未封口任期记录');

      return {
        status: 200,
        body: { ok: true, branch: nextBranch, appointment, appointmentRecords: touchedRecords, users: changedUsers },
      };
    })();
    res.status(result.status).json(result.body);
  });

  // ── 本支部支委身份配置（B-499-9）：users.role 与 auth_audit 同一事务 ──
  // grant：授予/改派组织、宣传、纪检委员；revoke：回落普通参与者。判据单一源 = branchCommissionerWriteDeny。
  // 审计 authorizedBy/authorizedAt 由服务端生成；仅本支部现任支书/副支书（跨支部靶标 403）。
  router.post('/branches/:id/branch-commissioners', requireRole(db, SECRETARY_AND_DEPUTY_ROLE_SET), (req, res) => {
    const branchId = String(req.params.id);
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const branch = getRow(db, 'branches', branchId);
    if (!branch) return res.status(404).json({ error: '支部不存在' });
    const targetId = body.personId ? String(body.personId) : '';
    const requestedRole = body.role ? String(body.role) : '';
    if (!targetId) return res.status(400).json({ error: '缺少被配置人（personId）' });
    const target = getRow(db, 'users', targetId);
    if (!target) return res.status(404).json({ error: '成员不存在（users 表中无该 id）' });

    const action = body.action === 'revoke' || requestedRole === BRANCH_COMMISSIONER_FALLBACK_ROLE ? 'revoke' : 'grant';
    const gateRole = action === 'revoke' ? BRANCH_COMMISSIONER_FALLBACK_ROLE : requestedRole;
    const deputy = branch.deputySecretaryId
      ? getRow(db, 'users', String(branch.deputySecretaryId))
      : listTable(db, 'users').find((user) => user.role === 'deputy-secretary' && (user.branchId || DEFAULT_BRANCH_ID) === branchId);
    const deny = branchCommissionerWriteDeny({
      actorRole: req.actor.role,
      actorId: req.actor.id,
      actorBranchId: branchId,
      targetId,
      targetRole: target.role,
      targetBranchId: target.branchId === null ? null : (target.branchId || branchId),
      secretaryId: branch.secretaryId,
      deputySecretaryId: deputy?.id || null,
      role: gateRole,
    });
    if (deny) return res.status(403).json({ error: deny });

    if (action === 'grant' && !BRANCH_COMMISSIONER_ASSIGNABLE_ROLES.includes(requestedRole)) {
      return res.status(400).json({ error: 'role 须为组织 / 宣传 / 纪检委员之一' });
    }
    if (action === 'revoke' && target.role === BRANCH_COMMISSIONER_FALLBACK_ROLE) {
      return res.json({ ok: true, user: target, audits: [] });
    }
    if (action === 'revoke' && !BRANCH_COMMISSIONER_ASSIGNABLE_ROLES.includes(target.role)) {
      return res.status(400).json({ error: '该成员当前没有可撤销的支委身份' });
    }
    const nextRole = action === 'revoke' ? BRANCH_COMMISSIONER_FALLBACK_ROLE : requestedRole;
    if (target.role === nextRole) return res.json({ ok: true, user: target, audits: [] });

    const now = todayLocal();
    const branchOfTarget = target.branchId || branchId;
    const audits = [];
    const result = db.transaction(() => {
      const nextUser = { ...target, role: nextRole };
      writeRow(db, 'users', nextUser);
      if (action === 'grant' && BRANCH_COMMISSIONER_ASSIGNABLE_ROLES.includes(target.role)) {
        const revoke = {
          id: `auth-${randomUUID().slice(0, 8)}`,
          branchId: branchOfTarget,
          targetPersonId: targetId,
          role: target.role,
          scopeRef: null,
          authorizedBy: req.actor.id,
          authorizedAt: now,
          action: 'revoke',
        };
        writeRow(db, 'auth_audit', revoke);
        audits.push(revoke);
      }
      const audit = {
        id: `auth-${randomUUID().slice(0, 8)}`,
        branchId: branchOfTarget,
        targetPersonId: targetId,
        role: nextRole === BRANCH_COMMISSIONER_FALLBACK_ROLE ? target.role : nextRole,
        scopeRef: null,
        authorizedBy: req.actor.id,
        authorizedAt: now,
        action,
      };
      writeRow(db, 'auth_audit', audit);
      audits.push(audit);
      return { user: nextUser, audits };
    })();
    res.json({ ok: true, ...result });
  });
}
