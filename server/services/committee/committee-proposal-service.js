// role: [工程师]+[AI]
// server/services/committee/committee-proposal-service.js —— 支委提案（统一上会事项）纯逻辑
// 2026-12-02 批次 691：从 `routes/committee-proposals.js` 原样切出（路由只留注册与响应）。

import { randomUUID } from 'node:crypto';
import { BRANCH_COMMISSION_ROLES, SECRETARY_AND_DEPUTY_ROLES, isPartyGroupLeaderRole } from '../../../docs/src/core/domain/constants.js';
import { PROPOSAL_SOURCE_TYPES } from '../../../docs/src/core/domain/committee-proposal.js';
import { bumpCollectionVersion } from '../../db.js';
import { SYSTEM_NOTICE_KINDS } from '../../system-notice-kinds.js';
import { todayLocal } from '../../../docs/src/core/base/utils.js';

export const COMMITTEE = new Set(BRANCH_COMMISSION_ROLES);
export const SECRETARY = new Set(SECRETARY_AND_DEPUTY_ROLES);
export const SOURCE_TABLE = { activity: 'activities', taskforce: 'taskforces', member: 'users', institution: 'branch_docs' };

export const rows = (db, table) => db.prepare(`SELECT data FROM ${table}`).all().map((r) => JSON.parse(r.data));
export const row = (db, table, id) => {
  const found = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(String(id));
  return found ? JSON.parse(found.data) : null;
};
export const put = (db, table, value) => db.prepare('INSERT OR REPLACE INTO ' + table + ' (id, data) VALUES (?, ?)')
  .run(value.id, JSON.stringify(value));
export const now = () => new Date().toISOString();

export function appendEvent(db, proposal, action, from, to, actor, note = '') {
  const event = {
    id: `cpe-${randomUUID().slice(0, 8)}`,
    branchId: proposal.branchId,
    proposalId: proposal.id,
    from: from || '',
    to,
    action,
    by: actor?.id || '',
    at: now(),
    note: String(note || '').trim(),
  };
  put(db, 'committee_proposal_events', event);
  bumpCollectionVersion(db, 'committee_proposal_events');
  return event;
}

export function notify(db, actor, kind, proposal, payload = {}) {
  const def = SYSTEM_NOTICE_KINDS[kind];
  if (!def?.build) return null;
  let built;
  try {
    built = def.build({ actor, sourceId: proposal.id, payload, db });
  } catch (_) {
    return null;
  }
  const notice = {
    ...built,
    id: `ntc-${randomUUID().slice(0, 8)}`,
    kind: 'system',
    systemKind: kind,
    branchId: proposal.branchId,
    publishDate: todayLocal(),
  };
  db.prepare('INSERT OR REPLACE INTO notices (id, data) VALUES (?, ?)').run(notice.id, JSON.stringify(notice));
  bumpCollectionVersion(db, 'notices');
  return notice;
}

export function sourceRowOf(db, sourceType, sourceId) {
  const table = SOURCE_TABLE[sourceType];
  return table && sourceId ? row(db, table, sourceId) : null;
}

export function affectedOf(db, proposal) {
  const ids = new Set(Array.isArray(proposal.affectedPersonIds) ? proposal.affectedPersonIds : []);
  if (proposal.sourceId) {
    const source = sourceRowOf(db, proposal.sourceType, proposal.sourceId) || {};
    const people = proposal.sourceType === 'activity'
      ? (source.assignments || []).filter((m) => m?.role === 'organizer').map((m) => m.personId)
      : proposal.sourceType === 'taskforce'
        ? [source.manager, source.initiator]
        : proposal.sourceType === 'member'
          ? [proposal.sourceId]
          : [source.createdBy || source.ownerId];
    for (const id of people) if (id) ids.add(String(id));
  }
  return [...ids].filter(Boolean);
}

export function canRead(actor, proposal) {
  if (!actor) return false;
  if (COMMITTEE.has(actor.role)) return true;
  if (String(proposal.proposedBy) === String(actor.id)) return true;
  return Array.isArray(proposal.affectedPersonIds) && proposal.affectedPersonIds.includes(String(actor.id));
}

export function validateCreate(db, actor, body) {
  if (!actor?.branchId) return '无权限：请先选择支部';
  if (!COMMITTEE.has(actor.role) && !isPartyGroupLeaderRole(actor.role)) {
    return '无权限：只有党小组组长或支委可以提交提案';
  }
  const title = String(body.title || '').trim();
  const reason = String(body.reason || '').trim();
  const sourceType = String(body.sourceType || '');
  if (!title) return '请填写提案标题';
  if (!reason) return '请填写提案事由';
  if (!PROPOSAL_SOURCE_TYPES.includes(sourceType)) return '提案来源类型无效';
  const sourceId = body.sourceId ? String(body.sourceId) : null;
  if (sourceId) {
    const source = sourceRowOf(db, sourceType, sourceId);
    if (!source) return '提案来源对象不存在';
    if ((source.branchId || actor.branchId) !== actor.branchId) return '无权限：不能引用其他支部的对象';
    return null;
  }
  if (!['activity', 'taskforce'].includes(sourceType)) return '新建事项提案只支持活动或专班';
  const draft = body.draft && typeof body.draft === 'object' ? body.draft : null;
  if (!draft || !(draft.title || draft.name)) return '新建事项提案须填写标题 / 名称';
  return null;
}

export function scheduleDeny(db, actor, proposal, body) {
  if (!SECRETARY.has(actor.role)) return '无权限：只有支书 / 副支书可以排期';
  const meetingId = String(body.meetingActivityId || '');
  if (!meetingId) return '请选择要排入的支委会会议';
  const meeting = row(db, 'activities', meetingId);
  if (!meeting) return '会议不存在';
  if ((meeting.branchId || actor.branchId) !== proposal.branchId) return '无权限：不能跨支部排期';
  if (meeting.type !== '支委会') return '只能排入「支委会」会议';
  return null;
}
