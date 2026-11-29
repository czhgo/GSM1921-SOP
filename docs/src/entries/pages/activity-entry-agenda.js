// role: [工程师]+[AI]
// entries/pages/activity-entry-agenda.js — 活动详情「议程」段渲染（S4 批次 671 自 activity-entry.js 切出）
// 边界：只出议程正文 HTML 与「议程条数 / 是否表决形态」两个读数；投票挂载与事件绑定仍在入口（renderActivity 尾部）。

import { badgeHtml } from '../../components/ui/badges.js?v=20261120a';
import { escHtml as esc } from '../../core/base/utils.js?v=20261120a';

/**
 * 会议议程区（2026-09-06 点验修复①）：渲染条件放宽为「activity.agenda 存在且 length>0」——
 * 此前议程只随线上异步表决区（voteConfig.mode==='async'）渲染，导致「支部党员大会」等
 * 线下活动的议程在 activity.html 完全不显示。现两种形态：
 *  ① 表决形态（async + 已登录 + 议程含 id 项）→ 保留现有逐条表决挂载（canVote 由固化
 *     应到名单 voteConfig.voterIds 判定，名单外登录人由表决组件提示「仅应到表决人可表态」）；
 *  ② 只读形态（线下活动 / async 但未登录或议程无 id 项）→ 只读议程列表，不渲染投票。
 * 空议程不显示。
 * @returns {{ agendaList: Array, isAsyncVote: boolean, html: string }}
 */
export function agendaSectionBody(act, { readOnly, currentUser }) {
  const agendaList = Array.isArray(act.agenda) ? act.agenda.filter(a => a && a.item) : [];
  const voteAgenda = agendaList.filter(a => a && a.id && a.agendaStep !== 'discussion');
  const isAsyncVote = !readOnly && !!currentUser && act.voteConfig?.mode === 'async' && voteAgenda.length > 0;
  const agendaResultBadge = (r) => (r
    ? badgeHtml(r === 'passed' ? '已通过' : '未通过', r === 'passed' ? 'success' : 'danger')
    : '');
  const agendaStepBadge = (a) => a.agendaStep === 'discussion'
    ? badgeHtml('讨论项', 'info')
    : (a.agendaStep === 'vote' ? badgeHtml('表决项', 'warning') : '');
  const relatedDiscussionLabel = (a) => {
    const discussion = a.discussionAgendaItemId ? agendaList.find((item) => item.id === a.discussionAgendaItemId) : null;
    return discussion ? `对应讨论：${esc(discussion.item)}` : '';
  };

  // 批次 540 波次 4：议程区只出**正文**，分区标题由主体「议程」段的 H3 承担（避免同学段出现两个同名标题）。
  if (isAsyncVote) {
    return {
      agendaList,
      isAsyncVote,
      html: `
    <!-- 议程与表决（AV4.5：线上异步表决） -->
    <div id="async-vote-section">
      <p class="mb-3 flex items-center gap-2 flex-wrap text-xs text-gray-500">逐条表态
        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium text-[var(--status-warning-text)] bg-amber-50">线上异步表决</span>
      </p>
      <div class="space-y-3">
        ${agendaList.map((a, i) => `
          <div class="card rounded-xl p-4">
            <div class="flex items-start gap-2 text-sm">
              <span class="text-xs text-gray-500 flex-shrink-0 w-5 pt-0.5">${i + 1}.</span>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-medium text-gray-700">${esc(a.item)}</span>
                  ${agendaStepBadge(a)}
                  ${a.result ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium ${a.result === 'passed' ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'}">${a.result === 'passed' ? '已通过' : '未通过'}</span>` : ''}
                </div>
                ${a.host || relatedDiscussionLabel(a) ? `<div class="text-xs text-gray-500 mt-0.5">${a.host ? `（主持人：${esc(a.host)}）` : ''}${relatedDiscussionLabel(a) ? `${a.host ? ' · ' : ''}${relatedDiscussionLabel(a)}` : ''}</div>` : ''}
              </div>
            </div>
            ${a.agendaStep === 'discussion'
              ? `<div class="text-xs text-gray-500 mt-2">讨论过程项；表态与决议结果记录在关联表决项</div>`
              : (a.id ? `<div class="vote-widget-slot" data-vote-item-id="${esc(a.id)}"></div>` : '<div class="text-[11px] text-gray-500 mt-2">该条无表决编号，仅作议程记录。</div>')}
          </div>`).join('')}
      </div>
    </div>`,
    };
  }
  if (agendaList.length > 0) {
    return {
      agendaList,
      isAsyncVote,
      html: `
    <!-- 会议议程（只读列表：线下活动 / async 未达表决挂载条件） -->
    <div id="agenda-readonly-section">
      <div class="space-y-3">
        ${agendaList.map((a, i) => `
          <div class="card rounded-xl p-4">
            <div class="flex items-start gap-2 text-sm">
              <span class="text-xs text-gray-500 flex-shrink-0 w-5 pt-0.5">${i + 1}.</span>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-medium text-gray-700">${esc(a.item)}</span>
                  ${agendaStepBadge(a)}
                  ${agendaResultBadge(a.result)}
                </div>
                ${a.host || relatedDiscussionLabel(a) ? `<div class="text-xs text-gray-500 mt-0.5">${a.host ? `（主持人：${esc(a.host)}）` : ''}${relatedDiscussionLabel(a) ? `${a.host ? ' · ' : ''}${relatedDiscussionLabel(a)}` : ''}</div>` : ''}
                ${a.agendaStep === 'discussion' ? '<div class="text-xs text-gray-500 mt-1">讨论过程项；表态与决议结果记录在关联表决项</div>' : ''}
              </div>
            </div>
          </div>`).join('')}
      </div>
    </div>`,
    };
  }
  return { agendaList, isAsyncVote, html: '' };
}
