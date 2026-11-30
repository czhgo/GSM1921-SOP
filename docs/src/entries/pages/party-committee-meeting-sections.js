// role: [工程师]+[AI]
// entries/pages/party-committee-meeting-sections.js — 支委会会议页的议程区段渲染（S4 批次 675 自 party-committee-meeting-entry.js 切出）
// 边界：只产 HTML（提取议程 / 议程与纪要 / 汇总位）与议程来源类型判定；页面装配、写入绑定与导航仍在入口。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { SECRETARY_AND_DEPUTY_ROLES } from '../../core/domain/constants.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { getPersonName } from '../../services/member/person.js?v=20261120a';
import { resolveVoterIds, optionSetOf, isAnonymousActivity } from '../../services/activity/vote-config.js?v=20261120a';
import { tallyForItem } from '../../services/activity/committee-vote.js?v=20261120a';
import { agendaDecisionSource } from '../../services/activity/agenda-relations.js?v=20261120a';
import { isInstitutionDraftAgendaItem } from '../../services/branch/branch-doc.js?v=20261120a';
import { AGENDA_CANDIDATE_GROUPS } from '../tabs/secretary/agenda-form.js?v=20261120a';
import { classifyAgendaItem, isPartyMeetingPendingDoc, AGENDA_TYPE_BADGE_VARIANT } from '../../core/domain/agenda-classify.js?v=20261120a';
import { badgeHtml } from '../../components/ui/badges.js?v=20261120a';
import { emptyStateHtml } from '../../components/ui/empty-state.js?v=20261120a';
import { escHtml as esc } from '../../core/base/utils.js?v=20261120a';

/** 「拟上会」清单分组 → 议程项 `sourceRef.kind`（唯一映射；勾入议程与「已在议程中」判重共用） */
export const CANDIDATE_REF_KIND = {
  taskforce: 'taskforce-proposal', issue: 'issue', draftDoc: 'branch-doc',
  partyVote: 'branch-doc', recommend: 'member', brand: 'activity',
};

/** 支委名单（单一源 = services/activity/vote-config.js::resolveVoterIds('committee')） */
function committeeIds() { return resolveVoterIds('committee'); }

/** 登录人是否在本支部支委名单内（判据单一源＝`resolveVoterIds('committee')`） */
export function isCommitteeMember(personId) {
  return !!personId && committeeIds().includes(personId);
}

function isSecretaryOrDeputy() {
  const r = AuthStore.getCurrentUser()?.role;
  return SECRETARY_AND_DEPUTY_ROLES.includes(r);
}

/** 议程项 → { source, refId }（手写项返回 null；只认来源引用与既有 kinds，不猜） */
function agendaSourceOf(item) {
  const kinds = Array.isArray(item.kinds) ? item.kinds : [];
  if (kinds.includes('brand-designation')) {
    return { source: 'brand-proposal', refId: item.brandActivityId || (item.sourceRef && item.sourceRef.id) || '' };
  }
  if (kinds.includes('activity-approval')) {
    return { source: 'activity-approval', refId: item.approvalActivityId || (item.sourceRef && item.sourceRef.id) || '' };
  }
  const ref = item.sourceRef;
  if (!ref || !ref.id) return null;
  if (ref.kind === 'branch-doc') {
    const doc = (mockDB.branchDocs || []).find((d) => d && d.id === ref.id);
    return { source: isPartyMeetingPendingDoc(doc) ? 'party-meeting-pending' : 'institution-draft', refId: ref.id };
  }
  const source = {
    'taskforce-proposal': 'taskforce-pending',
    issue: 'issue-committee',
    member: 'activist-recommend',
    activity: 'brand-proposal',
  }[ref.kind];
  return source ? { source, refId: ref.id } : null;
}

/** 议程项类型徽章（无来源引用 → 空串：手写项不判类型） */
function agendaItemTypeBadgeHtml(item) {
  const hit = agendaSourceOf(item);
  if (!hit || !hit.refId) return '';
  const c = classifyAgendaItem({ source: hit.source, ref: { id: hit.refId } });
  return badgeHtml(esc(c.typeLabel), AGENDA_TYPE_BADGE_VARIANT[c.type] || 'neutral', { title: esc(c.expected) });
}

/** 清单行类型徽章（候选行自带 type / typeLabel，由 buildAgendaCandidates 给出） */
function candidateTypeBadgeHtml(c) {
  if (!c || !c.type) return '';
  return badgeHtml(esc(c.typeLabel || ''), AGENDA_TYPE_BADGE_VARIANT[c.type] || 'neutral', { title: esc(c.expected || '') });
}

/** 议程提取区（**一张「拟上会」清单**：按类目分组，勾谁上会；已在议程中的置灰） */
export function extractSectionHtml(act, candidates = [], step = 1) {
  // 提取议程＝支委侧的写入位（**既有渲染条件不变**）：被扩大进本场的人只表态与查阅，
  //   这里不呈现「加入本场议程」的入口——本次改动不得让新放行的这一类拿到它。
  if (!isCommitteeMember(AuthStore.getCurrentUser()?.personId)) return '';
  const usedRefs = new Set((act.agenda || []).filter((x) => x && x.sourceRef).map((x) => `${x.sourceRef.kind}:${x.sourceRef.id}`));
  const row = (c) => {
    const used = usedRefs.has(`${CANDIDATE_REF_KIND[c.group]}:${c.refId}`);
    return `
    <label class="flex items-start gap-2 p-2.5 rounded-lg border border-gray-100 ${used ? 'opacity-60' : 'hover:bg-surface-hover cursor-pointer'}">
      <input type="checkbox" class="pcm-cand mt-0.5" value="${esc(c.refId)}" data-group="${esc(c.group)}"${used ? ' disabled' : ''}>
      <span class="flex-1 min-w-0">
        <span class="block text-body-sm font-medium text-gray-700">${candidateTypeBadgeHtml(c)} ${esc(c.text)}</span>
        <span class="block text-body-sm text-gray-500 mt-0.5">${esc(c.meta)}${used ? ' · 已在议程中' : ''}</span>
      </span>
    </label>`;
  };
  const groupsHtml = candidates.length
    ? AGENDA_CANDIDATE_GROUPS.map((g) => {
      const list = candidates.filter((c) => c.group === g.key);
      if (!list.length) return '';
      return `<div>
          <p class="text-xs font-medium text-gray-600 mb-1.5">${esc(g.label)} · ${list.length}<span class="text-xs text-gray-500 font-normal ml-1.5">${esc(g.hint)}</span></p>
          <div class="space-y-1.5">${list.map(row).join('')}</div>
        </div>`;
    }).join('')
    : emptyStateHtml({ text: "暂无可上会事项。", variant: 'inline' });
  return `
    <div>
      <p class="text-sm font-semibold text-gray-700 mb-1">提取议程</p>
      <p class="help-note mb-3">勾选后加入本场议程，不改动来源本身。<a href="./help.html#card-dom31-vote" class="help-note__link">见帮助 · 线上异步表决</a></p>
      <div class="space-y-3">${groupsHtml}</div>
      <div class="mt-3 flex items-center gap-3">
        <button id="pcm-extract" type="button" class="btn-outline" data-pcm-primary="${step === 1 ? '1' : '0'}">加入本场议程</button>
        <span class="text-xs text-gray-500">勾选后可一次加入多条</span>
      </div>
    </div>`;
}

/** 议程主列（2026-11-25 批次 638 · D-937）：议程与纪要同卡——每项议程展开即「会议纪要」；
 *  提取议程收为本卡内的折叠动作（committee 才渲染）。 */
export function agendaSectionHtml(act, { extractHtml = '', resultMap = new Map() } = {}) {
  const me = AuthStore.getCurrentUser();
  const voterIds = Array.isArray(act.voteConfig?.voterIds) ? act.voteConfig.voterIds : [];
  const canVote = !!me && voterIds.includes(me.personId);
  const items = (act.agenda || []).filter((a) => a && a.item);
  const stepBadge = (a) => a.agendaStep === 'discussion'
    ? badgeHtml('讨论项', 'info')
    : (a.agendaStep === 'vote' ? badgeHtml('表决项', 'warning') : '');
  const head = `
      <p class="text-sm font-semibold text-gray-700 mb-1">议程 · 表态 · 纪要留存</p>
      <p class="help-note mb-3">${canVote ? '你是本场应到表决人，可就表决项表态。<a href="./help.html#card-dom31-vote" class="help-note__link">见帮助 · 线上异步表决</a>' : '你不在本场应到表决名单内，以下为只读议程。'}</p>
      ${extractHtml ? `<details class="rounded-lg border border-gray-100 px-3 py-2 mb-3">
        <summary class="cursor-pointer select-none text-xs font-semibold text-gray-700">从来源提取议程（拟上会清单）</summary>
        <div class="mt-3">${extractHtml}</div>
      </details>` : ''}`;
  if (!items.length) {
    return `
      <div class="card rounded-xl card-standard">
        ${head}
        <p class="text-sm text-gray-500">本场议程为空：先在上方「从来源提取议程」加入条目。</p>
      </div>`;
  }
  const rows = items.map((a, i) => {
    const resultRow = resultMap.get(a.id);
    return `
    <div class="rounded-xl border border-gray-100 p-4">
      <div class="flex items-start gap-2 text-sm">
        <span class="text-xs text-gray-500 flex-shrink-0 w-5 pt-0.5">${i + 1}.</span>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-sm font-medium text-gray-700">${esc(a.item)}</span>
            ${stepBadge(a)}
            ${agendaItemTypeBadgeHtml(a)}
            ${a.result ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${a.result === 'passed' ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'}">${a.result === 'passed' ? '已通过' : (a.result === 'partial' ? '部分通过' : '未通过')}</span>` : ''}
          </div>
          ${a.host || a.discussionAgendaItemId ? `<div class="text-xs text-gray-500 mt-0.5">${a.host ? `（主持人：${esc(a.host)}）` : ''}${a.discussionAgendaItemId ? `${a.host ? ' · ' : ''}对应讨论：${esc(items.find((item) => item.id === a.discussionAgendaItemId)?.item || '议程关系无效')}` : ''}</div>` : ''}
        </div>
      </div>
      ${a.agendaStep === 'discussion'
        ? '<div class="text-xs text-gray-500 mt-2">讨论过程项；表态与决议结果记录在关联表决项</div>'
        : (a.id ? `<div class="vote-widget-slot mt-2" data-vote-item-id="${esc(a.id)}"></div>` : '<div class="text-xs text-gray-500 mt-2">该条无表决编号，仅作议程记录。</div>')}
      ${resultRow ? `<details class="mt-2 rounded-lg border border-gray-100 px-3 py-2">
        <summary class="cursor-pointer select-none text-xs text-gray-600">会议纪要（第 ${i + 1} 项）</summary>
        <div class="mt-2">${resultRow}</div>
      </details>` : ''}
    </div>`;
  }).join('');
  return `
    <div class="card rounded-xl card-standard">
      ${head}
      <div class="space-y-3" id="pcm-agenda">${rows}</div>
    </div>`;
}

/** 汇总与截止（支书/副支书；复用既有汇总矩阵组件） */
export function summarySectionHtml() {
  if (!isSecretaryOrDeputy()) return '';
  return `
    <div class="card rounded-xl card-standard">
      <p class="text-sm font-semibold text-gray-700 mb-1">截止 · 汇总与截止</p>
      <div id="pcm-summary"></div>
    </div>`;
}

/** 单项议程的纪要行（2026-11-25 批次 638 · D-937：并入议程项展开，不再单独成块） */
function resultRowHtml(act, a, votes, i) {
  const os = optionSetOf(act);
  const anonymous = isAnonymousActivity(act);
  const labelOf = (pos) => (os.labels && os.labels[pos]) || pos;
  const canRecord = isSecretaryOrDeputy();
  const isDiscussion = a.agendaStep === 'discussion';
  const decisionSource = agendaDecisionSource(act.agenda, a);
  const rows = (votes || []).filter((v) => v && v.agendaItemId === a.id);
  const ballots = rows.filter((v) => v.personId);
  let detail;
  if (isDiscussion) {
    detail = '讨论过程项不单独表态';
  } else if (anonymous) {
    const t = tallyForItem(votes, a.id);
    const parts = Object.entries(t).map(([k, n]) => `${labelOf(k)} ${n}`).join(' · ');
    detail = `${parts || '暂无人表态'}（无记名：${ballots.length} 人已表态，不展示个人选项）`;
  } else {
    detail = ballots.length
      ? ballots.map((v) => `${getPersonName(v.personId) || v.personId}：${labelOf(v.position)}${v.note ? '（' + v.note + '）' : ''}`).join('；')
      : '暂无人表态';
  }
  const resultLabel = isDiscussion ? '过程项；决议结果在关联表决项记录'
    : a.result === 'passed' ? '已记录：通过'
    : a.result === 'rejected' ? '已记录：未通过'
      : a.result === 'partial' ? '已记录：部分通过' : '尚未记录结果';
  const recorder = a.recordedBy ? `${getPersonName(a.recordedBy) || a.recordedBy}${a.recordedAt ? ' · ' + String(a.recordedAt).slice(0, 16).replace('T', ' ') : ''}` : '';
  // 2026-09-21 批次 129（制度链）：支委会审议**制度草案**时，在记录结果处定「是否报送党员大会表决」
  // （母本「在审议时确定」）——判据单一源在 branch-doc.js::isInstitutionDraftAgendaItem。
  const instDraft = canRecord && !isDiscussion && isInstitutionDraftAgendaItem(decisionSource, mockDB.branchDocs || []);
  return `
      <div class="rounded-xl border border-gray-100 p-4">
        <div class="flex items-start gap-2">
          <span class="text-xs text-gray-500 flex-shrink-0 w-5 pt-0.5">${i + 1}.</span>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-gray-700">${esc(a.item)}</p>
            ${a.agendaStep === 'discussion' ? badgeHtml('讨论项', 'info') : (a.agendaStep === 'vote' ? badgeHtml('表决项', 'warning') : '')}
            ${agendaItemTypeBadgeHtml(a)}
            ${a.discussionAgendaItemId ? `<p class="text-body-sm text-gray-500 mt-1">对应讨论：${esc((act.agenda || []).find((item) => item.id === a.discussionAgendaItemId)?.item || '议程关系无效')}</p>` : ''}
            <p class="text-body-sm text-gray-500 mt-1">表态记录：${esc(detail)}</p>
            <p class="text-body-sm text-gray-500 mt-0.5">讨论结果：${esc(resultLabel)}${a.reportToPartyMeeting ? '（报送党员大会表决）' : ''}${recorder ? '（记录人 ' + esc(recorder) + '）' : ''}</p>
            ${canRecord && !isDiscussion ? `<div class="mt-2 flex items-center gap-2 flex-wrap">
              <button type="button" class="btn-outline pcm-record text-xs px-2.5 py-1" data-item-id="${esc(a.id)}" data-result="passed">记录通过</button>
              <button type="button" class="btn-outline pcm-record text-xs px-2.5 py-1" data-item-id="${esc(a.id)}" data-result="rejected">记录未通过</button>
              ${instDraft ? `<label class="text-xs text-gray-500 flex items-center gap-1"><input type="checkbox" class="pcm-report-party" data-item-id="${esc(a.id)}" style="cursor:pointer;">报送党员大会表决</label>` : ''}
            </div>` : ''}
          </div>
        </div>
      </div>`;
}

/** 议程项 → 纪要行（Map：itemId → row html） */
export function resultMapOf(act, votes) {
  const map = new Map();
  (act.agenda || []).filter((a) => a && a.id).forEach((a, i) => map.set(a.id, resultRowHtml(act, a, votes, i)));
  return map;
}
