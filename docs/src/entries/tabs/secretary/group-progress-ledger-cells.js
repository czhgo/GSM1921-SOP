// role: [工程师]+[AI]
// entries/tabs/secretary/group-progress-ledger-cells.js — 党小组「活动台账」数据格与复盘详情插行（S4 批次 674 自 group-progress-tab.js 切出）
// 边界：纯渲染；展开态（expandedReviewId）由入口传入，本模块不持状态。

import { escHtml as esc, todayLocal } from '../../../core/base/utils.js?v=20261120a';
import { AttendanceStatus, ReviewStatus, REVIEW_STATUS_LABELS } from '../../../core/domain/domain.js?v=20261120a';
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';
import { getMeetingRosterIds } from '../../../services/member/roster.js?v=20261120a';
import { GROUP_REVIEW_TONE } from '../../../services/member/group-view.js?v=20261120a';
import { reviewDetailHtml } from './group-progress-reports.js?v=20261120a';

/** 展开详情插行（契约 §三）：`height:auto` + colspan 占满全行，不与数据格混排 */
export function reviewDetailRowHtml(rev, actId) {
  return `<tr class="dt-detail"><td colspan="4" id="gp-review-detail-${esc(actId)}">${reviewDetailHtml(rev)}</td></tr>`;
}

/** 复盘状态格：状态徽标；已复盘可展开复盘详情（沿用既有 `_reviewDetailHtml`，不新增口径）
 *  2026-11-04 Task 3.8：活动日期晚于今天 ⇒ 标「未开始 · 未到日期」，不再把「未提交」当成已逾期缺口。
 *  2026-11-10 批次 540：展开改**插行**（见 `reviewDetailRowHtml`）⇒ 开关仍是原生 `<details>` / `<summary>`，
 *    但**详情不再放在 details 内**：details 只承担开关语义，明细由 colspan 插行渲染（契约 §三）。 */
export function reviewStatusCellHtml(act, rev, today = todayLocal(), expandedReviewId = null) {
  if (act.date && today && act.date > today) {
    return '<span class="text-xs px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 shrink-0 whitespace-nowrap">未开始 · 未到日期</span>';
  }
  const status = rev?.reviewStatus || ReviewStatus.NOT_SUBMITTED;
  const label = REVIEW_STATUS_LABELS[status] || '未提交';
  const tone = GROUP_REVIEW_TONE[status] || 'neutral';
  const badge = badgeHtml(`${label}${status === ReviewStatus.REJECTED ? ' · 需修改' : ''}`, tone);
  const expandable = !!rev && status !== ReviewStatus.NOT_SUBMITTED && status !== ReviewStatus.REJECTED;
  if (!expandable) return badge;
  const isExpanded = expandedReviewId === act.id;
  // 开关＝原生 `<details>` / `<summary>`（可聚焦、与页内其它折叠同一原语）；**详情不放在 details 内**——
  //   详情由 `reviewDetailRowHtml` 以 colspan 插行渲染，避免把明细塞进数据格（契约 §三）。
  return `<details class="gp-review-toggle gp-review-item" data-act-id="${esc(act.id)}"${isExpanded ? ' open' : ''}>
      <summary class="inline-flex items-center gap-1.5">
        ${badge}<span class="text-xs text-gray-500">${isExpanded ? '收起' : '详情'}</span>
      </summary>
    </details>`;
}

/** 应到·实到：仅「党小组会」有；其余活动为「—」。口径同既有（roster 组口径应到 + attendance 实到）
 *  2026-11-10 批次 540 灰字分层：有值＝主值档（13 / 500 / neutral-800）；空值「—」＝neutral-400。 */
export function attendanceCellHtml(act, group, branchId, attRecords, today) {
  if (act.type !== '党小组会' || !act.date || act.date > today) return '<span class="text-xs text-gray-500">—</span>';
  const expected = getMeetingRosterIds({ type: '党小组会', groupId: group.groupName, branchId }).length;
  const recs = (attRecords || []).filter(r => r.activityId === act.id);
  const num = (v) => `<span class="font-medium text-gray-800 tabular-nums">${v}</span>`;
  if (!recs.length) return `<span class="tabular-nums">应到 ${num(expected)} · 实到 <span class="text-xs text-gray-500">—</span></span>`;
  const present = recs.filter(r => r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.MADE_UP).length;
  return `<span class="tabular-nums">应到 ${num(expected)} · 实到 ${num(present)}</span>`;
}
