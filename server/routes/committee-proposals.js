// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  routes/committee-proposals.js — 支委提案（统一上会事项）与回执（D-869）
//
//  状态机单一源：docs/src/core/domain/committee-proposal.js
//  生成权 / 受众 / 落点：仍由服务端按 committee_proposals 行复算，不信客户端自述。
//  本 router 挂 /api/v1 下；表由 schema v16 建立，演示种子为空。
// ════════════════════════════════════════════════════════════════
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { requireAuth } from './auth.js';
import { BRANCH_COMMISSION_ROLES, SECRETARY_AND_DEPUTY_ROLES, isPartyGroupLeaderRole } from '../../docs/src/core/domain/constants.js';
import {
  PROPOSAL_SOURCE_TYPES, PROPOSAL_TYPES, normalizeProposal, proposalTransition,
} from '../../docs/src/core/domain/committee-proposal.js';
import { createActivityWorkgroup, createTaskforceWorkgroup } from './resources/workgroup-routes.js';
import { bumpCollectionVersion } from '../db.js';
import { SYSTEM_NOTICE_KINDS } from '../system-notice-kinds.js';
import { todayLocal } from '../../docs/src/core/base/utils.js';

// 2026-12-02 批次 691：状态机外的事件 / 通知 / 读权 / 校验纯逻辑下沉
//   `services/committee/committee-proposal-service.js`（路由只留注册与响应）。
import {
  COMMITTEE, SECRETARY, rows, row, put, now, appendEvent, notify, affectedOf, canRead,
  validateCreate, scheduleDeny,
} from '../services/committee/committee-proposal-service.js';

export function createCommitteeProposalsRouter(db) {
  const router = Router();

  router.get('/committee/proposals', requireAuth(db), (req, res) => {
    const status = String(req.query.status || '');
    const sourceType = String(req.query.sourceType || '');
    const list = rows(db, 'committee_proposals')
      .filter((p) => p.branchId === req.actor.branchId)
      .filter((p) => canRead(req.actor, p))
      .filter((p) => !status || p.status === status)
      .filter((p) => !sourceType || p.sourceType === sourceType)
      .sort((a, b) => String(b.proposedAt || '').localeCompare(String(a.proposedAt || '')));
    res.json(list);
  });

  router.get('/committee/proposals/:id', requireAuth(db), (req, res) => {
    const proposal = row(db, 'committee_proposals', req.params.id);
    if (!proposal || proposal.branchId !== req.actor.branchId) return res.status(404).json({ error: '提案不存在' });
    if (!canRead(req.actor, proposal)) return res.status(403).json({ error: '无权限查看该提案' });
    const events = rows(db, 'committee_proposal_events')
      .filter((e) => e.proposalId === proposal.id)
      .sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
    res.json({ ...proposal, events });
  });

  router.post('/committee/proposals', requireAuth(db), (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const deny = validateCreate(db, req.actor, body);
    if (deny) return res.status(400).json({ error: deny });
    const id = `cp-${randomUUID().slice(0, 8)}`;
    const proposal = normalizeProposal({
      ...body,
      id,
      branchId: req.actor.branchId,
      proposedBy: req.actor.id,
      proposedAt: now(),
      createdAt: now(),
      updatedAt: now(),
      status: 'pending',
    });
    proposal.affectedPersonIds = affectedOf(db, proposal);
    put(db, 'committee_proposals', proposal);
    bumpCollectionVersion(db, 'committee_proposals');
    appendEvent(db, proposal, 'submit', '', 'pending', req.actor, '');
    notify(db, req.actor, 'committee-proposal-submitted', proposal);
    res.status(201).json(proposal);
  });

  router.patch('/committee/proposals/:id', requireAuth(db), (req, res) => {
    let proposal = row(db, 'committee_proposals', req.params.id);
    if (!proposal || proposal.branchId !== req.actor.branchId) return res.status(404).json({ error: '提案不存在' });
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const action = String(body.action || '');
    let to = null;
    let resultProposal = null;
    let skipped = false;

    const isCommitteeAction = action === 'accept' || action === 'reject';
    if (isCommitteeAction && !COMMITTEE.has(req.actor.role)) {
      return res.status(403).json({ error: '无权限：只有支委可以受理 / 驳回' });
    }
    if (!isCommitteeAction && !SECRETARY.has(req.actor.role)) {
      return res.status(403).json({ error: '无权限：只有支书 / 副支书可以排期 / 决议 / 归档' });
    }
    if (action === 'reject' && !String(body.note || '').trim()) return res.status(400).json({ error: '驳回必须填写理由' });
    if (action === 'schedule') {
      const deny = scheduleDeny(db, req.actor, proposal, body);
      if (deny) return res.status(400).json({ error: deny });
    }

    let createdSource = null;
    const run = db.transaction(() => {
      proposal = row(db, 'committee_proposals', req.params.id);
      if (!proposal) throw Object.assign(new Error('提案不存在'), { status: 404 });
      if (proposal.branchId !== req.actor.branchId) throw Object.assign(new Error('提案不存在'), { status: 404 });

      // 排期幂等：同一提案已排入同一会议且议程项仍在 ⇒ 返回现状，不重复追加。
      if (action === 'schedule') {
        const meeting = row(db, 'activities', body.meetingActivityId);
        const agenda = Array.isArray(meeting?.agenda) ? meeting.agenda : [];
        const already = agenda.find((item) => item.id === proposal.agendaItemId || item.proposalId === proposal.id);
        if (already && proposal.status === 'on-agenda') {
          skipped = true;
          resultProposal = { ...proposal, meetingActivityId: meeting.id, agendaItemId: already.id };
          return;
        }
      }

      to = proposalTransition(proposal.status, action);
      if (!to) throw Object.assign(new Error(`不允许的状态流转：${proposal.status} → ${action}`), { status: 400 });
      const from = proposal.status;
      let updated = { ...proposal, status: to, updatedAt: now() };
      if (action === 'schedule') {
        const meeting = row(db, 'activities', body.meetingActivityId);
        const agenda = Array.isArray(meeting.agenda) ? [...meeting.agenda] : [];
        const agendaItem = {
          id: `ag-${randomUUID().slice(0, 8)}`,
          item: proposal.title,
          kinds: ['proposal'],
          proposalId: proposal.id,
          agendaStep: proposal.suggestedType === 'decision' ? 'vote' : 'discussion',
        };
        agenda.push(agendaItem);
        put(db, 'activities', { ...meeting, agenda, updatedAt: now() });
        bumpCollectionVersion(db, 'activities');
        updated = { ...updated, meetingActivityId: meeting.id, agendaItemId: agendaItem.id };
      }
      if (action === 'decide') {
        const result = body.result === 'rejected' ? 'rejected' : 'passed';
        updated = {
          ...updated,
          decision: { result, note: String(body.note || '').trim(), at: now() },
          decidedBy: req.actor.id,
          decidedAt: now(),
        };
        if (result === 'passed' && !proposal.sourceId && ['activity', 'taskforce'].includes(proposal.sourceType)) {
          const draft = proposal.draft || {};
          if (proposal.sourceType === 'activity') {
            const id = `act-${randomUUID().slice(0, 8)}`;
            const created = createActivityWorkgroup(db, req.actor, {
              id,
              branchId: proposal.branchId,
              title: draft.title || proposal.title,
              type: draft.type || '主题党日',
              date: draft.date || todayLocal(),
              description: draft.description || proposal.reason,
              status: 'draft',
              organizingScope: 'branch',
              hostGroupId: null,
              assignments: [],
              createdAt: now(),
              sourceProposalId: proposal.id,
            });
            if (!created.ok) throw Object.assign(new Error(created.error), { status: created.status || 400 });
            createdSource = id;
            bumpCollectionVersion(db, 'activities');
            bumpCollectionVersion(db, 'workgroups');
          } else {
            const id = `tf-${randomUUID().slice(0, 8)}`;
            const created = createTaskforceWorkgroup(db, req.actor, {
              id,
              branchId: proposal.branchId,
              name: draft.name || proposal.title,
              type: draft.type || '专项',
              task: draft.task || proposal.reason,
              status: 'draft',
              organizingScope: 'branch',
              hostGroupId: null,
              members: [],
              createdAt: now(),
              sourceProposalId: proposal.id,
            });
            if (!created.ok) throw Object.assign(new Error(created.error), { status: created.status || 400 });
            createdSource = id;
            bumpCollectionVersion(db, 'taskforces');
            bumpCollectionVersion(db, 'workgroups');
          }
          updated = { ...updated, sourceId: createdSource };
        }
        // 单一事实：会议记录结果与提案决议同值——decide 同事务回写会议议程项。
        if (proposal.meetingActivityId) {
          const meeting = row(db, 'activities', proposal.meetingActivityId);
          if (meeting && Array.isArray(meeting.agenda)) {
            const agenda = meeting.agenda.map((item) => (
              item.id === proposal.agendaItemId || item.proposalId === proposal.id
                ? { ...item, result, note: String(body.note || '').trim(), recordedBy: req.actor.id, recordedAt: now() }
                : item
            ));
            put(db, 'activities', { ...meeting, agenda, updatedAt: now() });
            bumpCollectionVersion(db, 'activities');
          }
        }
      }
      put(db, 'committee_proposals', updated);
      bumpCollectionVersion(db, 'committee_proposals');
      appendEvent(db, updated, action, from, to, req.actor, body.note || '');
      resultProposal = updated;
    });
    try {
      run();
    } catch (err) {
      return res.status(err.status || 500).json({ error: err.message || '提案流转失败' });
    }
    const noticeKind = {
      accept: 'committee-proposal-accepted',
      reject: 'committee-proposal-rejected',
      schedule: 'committee-proposal-scheduled',
      decide: 'committee-proposal-decided',
      close: 'committee-proposal-closed',
    }[action];
    if (noticeKind && !skipped) notify(db, req.actor, noticeKind, resultProposal, { note: body.note || '' });
    res.json(resultProposal);
  });

  router.get('/committee/proposals/:id/events', requireAuth(db), (req, res) => {
    const proposal = row(db, 'committee_proposals', req.params.id);
    if (!proposal || proposal.branchId !== req.actor.branchId) return res.status(404).json({ error: '提案不存在' });
    if (!canRead(req.actor, proposal)) return res.status(403).json({ error: '无权限查看该提案' });
    res.json(rows(db, 'committee_proposal_events')
      .filter((e) => e.proposalId === proposal.id)
      .sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))));
  });

  return router;
}
