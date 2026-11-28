// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/semantic-routes.js —— **语义端点装配**
//  SEMANTIC_TABLES 各表独立于 RESOURCE_TABLES ⇒ 不进快照写穿；由 index.js 装配时调用本文件。
//  S3 拆分（`D-942`）：按「一个语义一个出口」切到同目录模块，本文件只留注册调用 ——
//    · semantic-appeals.js::registerAppealRoutes（出勤 / 考察申诉）
//    · semantic-audit-unread.js::registerAuditUnreadRoutes（反馈未读 / 授权审计）
//    · semantic-handoffs.js::registerHandoffRoutes（交接 / 成员确认 / 里程碑）
//    · semantic-committee.js::registerCommitteeRoutes（党委活动内容：创建 / 编辑 / 取消 / 归档 / 发布面 /
//      下发 / 采用 / 同步 / 强调通知）
//    · semantic-committee-multidomain.js::registerCommitteeMultidomainRoutes（院级资料 / 支部档案 /
//      名册提案 / 党委公开通知 / 支部走访 / 跨组汇总）
//  本文件另存两个支部级语义写口（支书任命 / 支委身份配置），待 S3 收口再切。
// ════════════════════════════════════════════════════════════════
import { randomUUID } from 'node:crypto';
import { requireRole } from '../auth.js';
import { BRANCH_COMMISSIONER_ASSIGNABLE_ROLES, BRANCH_COMMISSIONER_FALLBACK_ROLE, branchCommissionerWriteDeny, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { listTable, getRow, writeRow } from './store.js';
import { PARTY_STAFF_ROLE, SECRETARY_AND_DEPUTY_ROLE_SET } from './gates.js';
import { today as todayLocal } from '../../services/reporting.js';
import { registerWorkgroupRoutes } from './workgroup-routes.js';
import { registerAppealRoutes } from './semantic-appeals.js';
import { registerAuditUnreadRoutes } from './semantic-audit-unread.js';
import { registerHandoffRoutes } from './semantic-handoffs.js';
import { registerCommitteeRoutes } from './semantic-committee.js';
import { registerCommitteeMultidomainRoutes } from './semantic-committee-multidomain.js';

// ════════════════════════════════════════════════════════════════
//  语义端点装配（2026-09-24 批次 169 起；2026-11-29 S3 拆分为多模块）
// ════════════════════════════════════════════════════════════════
// 纪律（三条）：① **故意不进快照 payload**——语义写口若走快照会被 800ms 防抖窗口里的陈旧缓存覆盖；
//   ② 写门照既有 `requireRole` 中间件、角色集一律取 constants.js / gates.js 单一源；
//   ③ 表在 `SEMANTIC_TABLES`（独立于 `RESOURCE_TABLES`）⇒ 无通用 CRUD、不参与快照事务。
// 注册顺序＝路由注册顺序：工作组 → 申诉 → 未读/审计 → 任命/支委 → 交接 → 党委内容 → 党委多域。
export function registerExtraSemanticRoutes(router, db) {
  registerWorkgroupRoutes(router, db);
  registerAppealRoutes(router, db);
  registerAuditUnreadRoutes(router, db);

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

  // ── 三委数据交接 / 成员变更确认 / 里程碑（见 `semantic-handoffs.js`）──
  registerHandoffRoutes(router, db);
  // ── 党委内容写口：活动创建 / 编辑 / 取消 / 归档 / 发布面 / 下发 / 采用 / 同步 / 强调通知 ──
  registerCommitteeRoutes(router, db);
  // ── 党委多域写入与查看：院级资料 / 支部档案 / 名册提案 / 公开通知 / 支部走访 / 跨组汇总 ──
  registerCommitteeMultidomainRoutes(router, db);
}
