// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/semantic-audit-unread.js —— 反馈未读标记 ＋ 授权审计留痕（S3 抽取 · 批次 654 · D-942）
//  自 `semantic-routes.js` **原样切出**（逐行机械搬迁）：意见反馈「逐人未读标记」写门 ＋ 授权审计留痕写门。
//  由 `registerExtraSemanticRoutes` 在原注册点调用 `registerAuditUnreadRoutes(router, db)` ⇒ 路由集合与顺序不变。
//  边界：自带 readScoped（与语义路由读作用域同口径）；不依赖其它语义组内部闭包。
// ════════════════════════════════════════════════════════════════
import { randomUUID } from 'node:crypto';
import { requireAuth, requireRole } from '../auth.js';
import { BRANCH_COMMISSION_ROLES, BRANCH_COMMISSIONER_ASSIGNABLE_ROLES, BRANCH_COMMISSIONER_FALLBACK_ROLE, branchCommissionerWriteDeny, PARTY_GROUP_LEADER_ROLES, SECRETARY_AND_DEPUTY_ROLES, DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { listTable, getRow, writeRow } from '../../data/store.js';
import { SECRETARY_AND_DEPUTY_ROLE_SET } from '../../security/gates/gates.js';
import { today as todayLocal } from '../../services/reporting.js';
import { canManageWorkgroup, hasWorkgroupPermission } from './workgroup-routes.js';
import { actorBranchId, branchSelectionError, selectedBranchRequiredError, recordBranchWriteDeny, resourceRowsForActor } from '../../data/branch-scope.js';

export function registerAuditUnreadRoutes(router, db) {
  const readScoped = (req, table, name = table) => resourceRowsForActor(db, name, listTable(db, table), req.actor, req.query.branchId);
  // ── 意见反馈「逐人未读标记」（前端 services/governance/issues.js::IssueNotify）──
  // 行＝{ id: `${assigneeId}:${issueId}`, assigneeId, issueId, unread:true, at }；销项＝unread:false（保留行便于审计）
  // ⚠ 写门＝requireAuth + `issueUnreadWriteDeny`（2026-11-03 Task 4 收口）：标记是「指派 / 答复」写链的副产品——
  //   **由派发位**替被指派人落未读（见 docs/src/services/governance/issues.js::assignIssue / requestReport）；
  //   本人可清自己的已读；事项当事人可写 `secretary-review`。普通成员不再能替他人写/清未读。
  const issueUnreadId = (assigneeId, issueId) => `${assigneeId}:${issueId}`;
  const UNREAD_WRITE_KEYS = ['assigneeId', 'issueId', 'unread'];
  /**
   * 未读标记写门（2026-11-03 Task 4）：先查清前端真实语义——**不是**纯 self-service：
   *   · `IssueNotify.markRead(本人 personId)`：本人清自己的已读；
   *   · `assignIssue` / `requestReport`：**派发位**（支委层、党小组组长）替被指派人落未读；
   *   · `markSecretaryReviewPending`：事项当事人（汇报人/被指派人）写角色保留键 `secretary-review`。
   * 因此按「本人 ∪ 派发位角色 ∪ 事项当事人」收口；普通成员不再能替他人写/清未读。
   * 注：`requestReport` 的 issue 只在本地新建（未同步服务端），故不能强依赖 issues 行存在；
   *     仅当服务端能读到该事项时，额外校验 `assignee` 与标记对象一致（防伪造指派）。
   * @returns {string|null} 403 文案；放行 → null
   */
  const issueUnreadWriteDeny = (actor, assigneeId, issueId, unread) => {
    if (!actor || !actor.id) return '未登录';
    const self = String(actor.id);
    if (String(assigneeId) === self) return null; // 本人标记本人（已读/未读）
    const issue = getRow(db, 'issues', issueId);
    if (issue) {
      const issueBranch = issue.branchId || DEFAULT_BRANCH_ID;
      const actorBranch = actorBranchId(actor);
      if (actorBranch && issueBranch !== actorBranch) return '无权限：不能标记其他支部事项';
    }
    // 角色保留键：只有事项提交人 / 被指派人可把「待终审」推给支书；
    // 但「清掉支书自己的待办角标」是支书 / 副支书的读后动作，允许其写 `unread:false`。
    if (assigneeId === 'secretary-review') {
      if (unread === false && SECRETARY_AND_DEPUTY_ROLE_SET.has(actor.role)) return null;
      if (!issue) return null; // 历史实现允许（汇报链的 issue 可能尚未同步），保持兼容
      return (String(issue.submittedBy || '') === self || String(issue.assignee || '') === self)
        ? null
        : '无权限：仅事项提交人或被指派人可标记待终审';
    }
    // 派发位：支委层 / 党小组组长 / 党委
    // L-09（2026-11-08 波次 B）：派发位写未读时必须与事项行的 `assignee` 一致——否则 403，
    //   防「给同支部任意成员写未读」。事项未同步（无 issue 行）时保持原兼容口径。
    const dispatchRole = BRANCH_COMMISSION_ROLES.includes(actor.role)
      || PARTY_GROUP_LEADER_ROLES.includes(actor.role)
      || actor.role === 'party-staff';
    if (!dispatchRole) return '无权限：只能标记本人或本人有权派发事项的未读';
    if (issue && String(issue.assignee || '') !== String(assigneeId)) {
      return '无权限：未读标记对象须为事项当前被指派人';
    }
    return null;
  };
  router.get('/issue-unread', requireAuth(db), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    let rows = readScoped(req, 'issue_unread', 'issue_unread');
    if (req.query.assigneeId) rows = rows.filter((r) => r.assigneeId === req.query.assigneeId);
    if (req.query.open === '1') rows = rows.filter((r) => r.unread === true);
    res.json(rows);
  });
  router.post('/issue-unread', requireAuth(db), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const bad = Object.keys(body).find((k) => !UNREAD_WRITE_KEYS.includes(k));
    if (bad) return res.status(400).json({ error: `字段 ${bad} 不在白名单（本端点仅可写 ${UNREAD_WRITE_KEYS.join(' / ')}）` });
    const assigneeId = body.assigneeId ? String(body.assigneeId) : '';
    const issueId = body.issueId ? String(body.issueId) : '';
    if (!assigneeId || !issueId) return res.status(400).json({ error: '缺少必要字段：assigneeId/issueId' });
    const id = issueUnreadId(assigneeId, issueId);
    // 角色级未读（2026-10-21 批次 498 · 修 F-17）：「支书待终审/待答复」用保留键 `secretary-review`，
    // 它不对应某个 users 行。原实现要求 users 表存在该 id ⇒ 400，前端每次提交汇报都报「未保存成功」。
    // 现按「角色保留键」处理：支部归属取写入人（汇报人）所属支部；读口仍按支部与 assigneeId 过滤。
    const ROLE_UNREAD_KEYS = new Set(['secretary-review']);
    const assignee = getRow(db, 'users', assigneeId);
    const isRoleKey = ROLE_UNREAD_KEYS.has(assigneeId);
    if (!assignee && !isRoleKey) return res.status(400).json({ error: '未读标记对象不存在' });
    const rowBranchId = assignee ? (assignee.branchId || DEFAULT_BRANCH_ID) : (req.actor.branchId || null);
    if (!rowBranchId) return res.status(403).json({ error: '无权限：请先选择支部后再操作' });
    // Task 4：先判「谁能写这条未读」，再落库（支部归属另由 recordBranchWriteDeny 复核）
    const unreadDeny = issueUnreadWriteDeny(req.actor, assigneeId, issueId, body.unread);
    if (unreadDeny) return res.status(403).json({ error: unreadDeny });
    const prev = getRow(db, 'issue_unread', id) || {};
    const row = { ...prev, id, assigneeId, issueId, branchId: rowBranchId, unread: body.unread !== false, at: new Date().toISOString() };
    const scopeDeny = recordBranchWriteDeny(db, 'issue_unread', row, req.actor);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    writeRow(db, 'issue_unread', row);
    res.json(row);
  });
  // ── 授权审计留痕（T-190；前端 services/core/auth.js）──
  // 只增不改的治理档案：身份和时间由服务端生成；每条留痕必须能对应授权者实际完成的同支部授权变更。
  const AUTH_AUDIT_KEYS = ['id', 'targetPersonId', 'role', 'scopeRef', 'authorizedBy', 'authorizedAt', 'action', 'branchId'];
  router.get('/auth-audit', requireRole(db, new Set([...BRANCH_COMMISSION_ROLES, 'party-staff'])), (req, res) => {
    const deny = branchSelectionError(req.actor, req.query.branchId);
    if (deny) return res.status(403).json({ error: deny });
    return res.json(readScoped(req, 'auth_audit', 'auth_audit'));
  });
  router.post('/auth-audit', requireAuth(db), (req, res) => {
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const bad = Object.keys(body).find((k) => !AUTH_AUDIT_KEYS.includes(k));
    if (bad) return res.status(400).json({ error: `字段 ${bad} 不在白名单（本端点仅可写 ${AUTH_AUDIT_KEYS.join(' / ')}）` });
    const targetPersonId = body.targetPersonId ? String(body.targetPersonId) : '';
    const role = body.role ? String(body.role) : '';
    const scopeRef = body.scopeRef !== undefined && body.scopeRef !== null ? String(body.scopeRef) : '';
    const action = body.action;
    if (!targetPersonId || !role || !['grant', 'revoke'].includes(action)) {
      return res.status(400).json({ error: '授权留痕须提供 targetPersonId、role 和 grant/revoke action' });
    }
    const targetUser = getRow(db, 'users', targetPersonId);
    if (!targetUser) return res.status(400).json({ error: '授权对象不存在' });
    const targetBranchId = targetUser.branchId || DEFAULT_BRANCH_ID;
    const partyStaffSelection = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (partyStaffSelection) return res.status(400).json({ error: partyStaffSelection });
    if (req.actor.role === 'party-staff' && req.query.branchId !== targetBranchId) {
      return res.status(403).json({ error: '无权限：授权留痕对象不属于当前选中的支部' });
    }
    if (body.branchId && String(body.branchId) !== targetBranchId) {
      return res.status(403).json({ error: '无权限：提交的支部与授权对象归属不一致' });
    }
    const id = body.id ? String(body.id) : `auth-${randomUUID().slice(0, 8)}`;
    const existing = getRow(db, 'auth_audit', id);
    if (existing) {
      const sameEvent = existing.targetPersonId === targetPersonId && existing.role === role
        && (existing.scopeRef || '') === scopeRef && existing.action === action && existing.authorizedBy === req.actor.id;
      return sameEvent ? res.json(existing) : res.status(409).json({ error: '该授权留痕 id 已用于其他事件' });
    }

    let mutationProven = false;
    if (scopeRef && ['organizer', 'deep'].includes(role)) {
      const workgroup = listTable(db, 'workgroups').find((row) => String(row.sourceId || '') === scopeRef);
      if (!workgroup || workgroup.branchId !== targetBranchId) return res.status(403).json({ error: '无权限：工作组不存在或不属于授权对象所在支部' });
      if (actorBranchId(req.actor) !== workgroup.branchId) return res.status(403).json({ error: '无权限：只能记录本支部工作组授权' });
      const member = listTable(db, 'workgroup_members').find((row) => row.workgroupId === workgroup.id && row.personId === targetPersonId);
      const actorCanManage = canManageWorkgroup(db, req.actor, workgroup)
        || hasWorkgroupPermission(db, workgroup.id, req.actor.id, 'workgroup.members.manage');
      const latest = listTable(db, 'auth_audit')
        .filter((row) => row.targetPersonId === targetPersonId && row.role === role && row.scopeRef === scopeRef)
        .at(-1);
      if (!member || (action === 'grant' && latest?.action !== 'revoke' && latest)
        || (action === 'revoke' && latest?.action !== 'grant')) {
        return res.status(403).json({ error: '无权限：工作组成员变更与授权留痕不匹配' });
      }
      mutationProven = action === 'grant'
        ? member.status === 'active' && member.role === role && (member.updatedBy === req.actor.id || member.createdBy === req.actor.id)
        : (member.status === 'removed' && member.removedBy === req.actor.id)
          || (member.status === 'active' && member.role !== role && member.updatedBy === req.actor.id);
      if (!mutationProven || (!actorCanManage && !(action === 'revoke' && member.removedBy === req.actor.id))) {
        return res.status(403).json({ error: '无权限：当前操作者没有完成这项工作组成员变更' });
      }
    } else if (scopeRef && ['leader', 'deputy-leader'].includes(role)) {
      const group = listTable(db, 'party_groups').find((row) => String(row.id || '') === scopeRef || row.name === scopeRef);
      if (!group || group.branchId !== targetBranchId || targetUser.partyGroup !== group.name) {
        return res.status(403).json({ error: '无权限：党小组长授权对象与党小组归属不一致' });
      }
      if (!SECRETARY_AND_DEPUTY_ROLES.includes(req.actor.role) || actorBranchId(req.actor) !== group.branchId) {
        return res.status(403).json({ error: '无权限：党小组长身份只能由本支部支书或副书记配置' });
      }
      const latest = listTable(db, 'auth_audit')
        .filter((row) => row.targetPersonId === targetPersonId && row.role === role && row.scopeRef === scopeRef)
        .at(-1);
      mutationProven = action === 'grant' ? latest?.action !== 'grant' : latest?.action === 'grant';
      if (!mutationProven) return res.status(403).json({ error: '无权限：党小组长授权状态与留痕动作不匹配' });
    } else if (!scopeRef && BRANCH_COMMISSIONER_ASSIGNABLE_ROLES.includes(role)) {
      const branch = getRow(db, 'branches', targetBranchId);
      if (!branch) return res.status(403).json({ error: '授权对象所属支部不存在' });
      const expectedCurrentRole = action === 'grant' ? role : null;
      if ((action === 'grant' && targetUser.role !== expectedCurrentRole)
        || (action === 'revoke' && targetUser.role === role)) {
        return res.status(403).json({ error: '无权限：支委身份变更尚未发生或与留痕动作不一致' });
      }
      const deny = branchCommissionerWriteDeny({
        actorRole: req.actor.role, actorId: req.actor.id, actorBranchId: actorBranchId(req.actor) || req.query.branchId,
        targetId: targetPersonId, targetRole: targetUser.role, targetBranchId,
        secretaryId: branch.secretaryId,
        deputySecretaryId: branch.deputySecretaryId || listTable(db, 'users').find((user) => user.role === 'deputy-secretary' && (user.branchId || DEFAULT_BRANCH_ID) === targetBranchId)?.id,
        role: action === 'grant' ? role : BRANCH_COMMISSIONER_FALLBACK_ROLE,
      });
      if (deny) return res.status(403).json({ error: deny });
      mutationProven = true;
    } else {
      return res.status(403).json({ error: '无权限：该授权范围或角色不能通过通用审计接口写入' });
    }
    if (!mutationProven) return res.status(403).json({ error: '无权限：未检测到已授权的对应变更' });
    const row = {
      id, branchId: targetBranchId, targetPersonId, role, scopeRef,
      authorizedBy: req.actor.id, authorizedAt: todayLocal(), action,
    };
    const scopeDeny = recordBranchWriteDeny(db, 'auth_audit', row, req.actor);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    writeRow(db, 'auth_audit', row);
    res.status(201).json(row);
  });
}
