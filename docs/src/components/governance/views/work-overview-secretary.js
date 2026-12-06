// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  work-overview-secretary.js — 支书 / 副支书工作概况的「待办＋动态」版式
//  2026-12-05 批次 701：按支书「每台独立版式」口径，支书/副支书单独组合；
//  共享原子（结论带 / 条线表 / 已处理）仍在 work-overview.js，不复制第二套页面。
// ════════════════════════════════════════════════════════════════

import { listRowHtml, listGroupHtml } from '../../ui/list-row.js?v=20261120a';
import { emptyStateHtml } from '../../ui/empty-state.js?v=20261120a';
import { badgeHtml } from '../../ui/badges.js?v=20261120a';
import { escHtml as esc, todayLocal, docAnchorHref } from '../../../core/base/utils.js?v=20261120a';
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { resolveDocumentUrl } from '../../../core/base/page-url.js?v=20261120a';
import { NoticeStore } from '../../../services/governance/notice.js?v=20261120a';
import { renderCardHeader } from '../../shell/page-frame.js?v=20261120a';
import { readonlyMeta } from '../../../core/domain/view-capability.js?v=20261120a';
import { buildActivityRows } from './work-overview-role-info.js?v=20261120a';

/** 结论带下方的「下位角色」条：组织 / 宣传 / 纪检 / 党小组，四等分小卡，点锚点跳到待办分组。
 *  2026-12-06 批次 706：旧胶囊（在办/逾期塞在小圆角条里）改为与指标带同栅格的小卡。 */
export function renderSubordinateStrip(groups = []) {
  if (!groups.length) return '';
  const cards = groups.map((group) => {
    const overdue = group.overdueCount
      ? ` <span class="text-[var(--status-warning-text)]">逾期 ${group.overdueCount}</span>` : '';
    return `<a class="card card--interactive stat-card min-w-0" href="${esc(docAnchorHref(`#wo-sub-${group.role}`))}" aria-label="查看${esc(group.label)}待办，在办 ${group.openCount}${group.overdueCount ? `，逾期 ${group.overdueCount}` : ''}">
      <div class="stat-card__body">
        <p class="stat-card__label">${esc(group.label)}</p>
        <p class="stat-card__value tabular-nums">在办 ${group.openCount}${overdue}</p>
      </div>
      <span class="metric-band__jump" aria-hidden="true">›</span>
    </a>`;
  }).join('');
  return `<div class="subordinate-strip stat-grid mt-3" data-wo-layer="subordinate-strip" aria-label="下位角色待办概览">${cards}</div>`;
}

function _subordinateRows(group) {
  return (group.items || []).slice(0, 3).map((item) => {
    const overdue = item.overdueDays
      ? badgeHtml(`逾期 ${item.overdueDays} 天`, 'warning', { extraClass: 'tabular-nums' })
      : '';
    const meta = [group.label, item.deadline ? `截止 ${item.deadline}` : '无截止', item.flow || '']
      .filter(Boolean).join(' · ');
    // 只有能定位到对象来源的待办才可点；无来源的保持展示行，文案不再承诺“点标题可到”。
    const data = item.actionData || {};
    const href = (data.scope === 'activity' || data.scope === 'taskforce') && data.sourceId
      ? objectDetailHref(data.scope, data.sourceId, { entry: 'workspace-aggregate' })
      : '';
    return listRowHtml({
      rowType: href ? 'nav' : 'display',
      href: href || undefined,
      leading: `<span class="w-2 h-2 rounded-full flex-shrink-0" style="background:${item.overdueDays ? 'var(--status-warning)' : 'var(--neutral-300)'};"></span>`,
      title: item.title || '未命名待办',
      meta,
      trailing: overdue,
    });
  });
}

function _subordinateGroupsHtml(groups = []) {
  if (!groups.length) return '';
  const readOnly = readonlyMeta('insight', { role: 'secretary' });
  const intro = `<p class="text-xs text-[var(--neutral-500)] mt-4 mb-1">下位待办${esc(readOnly)}督办：不代替该角色处理；有对象来源的条目可点开详情，最多显示 3 条。</p>`;
  return intro + groups.map((group) => {
    const rows = _subordinateRows(group);
    const body = rows.length
      ? listGroupHtml(rows)
      : emptyStateHtml({ text: `${group.label}暂无待办`, variant: 'inline' });
    return `<div class="mt-4" id="wo-sub-${esc(group.role)}" data-wo-sub-role="${esc(group.role)}">
      <div class="flex items-center justify-between gap-2 mb-1">
        <h4 class="text-sm font-semibold text-[var(--neutral-800)]">${esc(group.label)}</h4>
        <span class="text-xs text-[var(--neutral-500)]">共 ${group.openCount} 条${group.overdueCount ? ` · 逾期 ${group.overdueCount}` : ''}（显示前 3）</span>
      </div>
      ${body}
    </div>`;
  }).join('');
}

function _localIso(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function _activityRows(ctx) {
  const today = todayLocal();
  const end = new Date(`${today}T00:00:00`);
  if (Number.isNaN(end.getTime())) return [];
  const start = new Date(end);
  start.setDate(start.getDate() - 7);
  // 本地日期加减后直接拼 YYYY-MM-DD；不用 toISOString（Asia/Shanghai 会把零点回退到前一天，窗口变 8 天）。
  const startIso = _localIso(start);
  const recent = (ctx.activities || [])
    .filter((a) => a && a.date && a.date >= startIso && a.date <= today)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return buildActivityRows(recent, 3);
}

function _infoFlowHtml(ctx, personId, extraSections) {
  const activityRows = _activityRows(ctx);
  const activityHtml = activityRows.length
    ? listGroupHtml(activityRows)
    : emptyStateHtml({ text: '近 7 天暂无活动 / 会议', variant: 'inline' });

  let unread = 0;
  try {
    unread = NoticeStore.countUnread(personId);
  } catch (_) {
    unread = 0;
  }
  const noticeHref = resolveDocumentUrl('messages.html');
  const noticeRow = listRowHtml({
    rowType: noticeHref ? 'nav' : 'display',
    href: noticeHref || undefined,
    title: unread ? `未读通知 ${unread} 条` : '通知已读完',
    meta: unread ? '去消息中心查看' : '消息中心',
  });

  const infoExtras = (extraSections || [])
    .filter((section) => section?.slot === 'info')
    .map((section) => section.html || '')
    .join('');
  // 知情查看是低频只读面：默认折叠，避免首屏被工作组逐行文案淹没（copy-screen C4）。
  const infoExtrasWrapped = infoExtras
    ? `<details class="mt-3"><summary class="text-xs font-medium text-[var(--neutral-700)] cursor-pointer">知情查看（活动 / 专班工作组）</summary><div class="mt-2">${infoExtras}</div></details>`
    : '';

  return `<section class="card rounded-xl card-standard" aria-labelledby="wo-info-title" data-wo-layer="info">
    ${renderCardHeader({ title: '动态', titleId: 'wo-info-title', meta: '近 7 天' })}
    <div class="text-xs text-[var(--neutral-500)] mb-1">活动 / 会议</div>
    ${activityHtml}
    <div class="mt-3">${listGroupHtml([noticeRow])}</div>
    ${infoExtrasWrapped}
  </section>`;
}

/**
 * 支书 / 副支书的待办＋动态。
 * @param {{ myActionsHtml: string, subordinateGroups: Array, extraSections: Array, ctx: Object, personId: string }} o
 */
export function renderSecretaryTaskInfo({ myActionsHtml, subordinateGroups = [], extraSections = [], ctx, personId }) {
  const taskExtras = (extraSections || [])
    .filter((section) => section?.slot === 'task')
    .map((section) => section.html || '')
    .join('');
  return `<div class="stack-section" data-wo-layer="task-info">
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
      <section id="wo-actions" class="card rounded-xl card-standard" data-wo-layer="actions" aria-labelledby="wo-task-title">
        ${renderCardHeader({ title: '待办', titleId: 'wo-task-title', meta: '我的 + 下位' })}
        <div class="text-xs text-[var(--neutral-500)] mb-1">我的待办</div>
        ${myActionsHtml}
        ${taskExtras}
        ${_subordinateGroupsHtml(subordinateGroups)}
      </section>
      ${_infoFlowHtml(ctx, personId, extraSections)}
    </div>
  </div>`;
}
