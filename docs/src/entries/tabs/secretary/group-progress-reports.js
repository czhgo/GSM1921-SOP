// role: [工程师]+[AI]
// entries/tabs/secretary/group-progress-reports.js — 党小组进展「组员汇报 / 变更记录 / 复盘详情」渲染（S4 批次 674 自 group-progress-tab.js 切出）
// 边界：只产 HTML 与统一检索引擎挂载；数据拉取（IssueStore）与组切换状态仍在入口。

import { escHtml as esc, getBasePath } from '../../../core/base/utils.js?v=20261120a';
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
import { renderFilteredList, personKeyword, personFacets, roleLabelOf } from '../../../components/ui/list-filter.js?v=20261120a';
import { groupReportRowsOf, reportRowStateOf } from '../../../services/member/group-view.js?v=20261120a';
import { getPersonName } from '../../../services/member/person.js?v=20261120a';

/** 组员汇报区块（已载：空宿主交由统一检索引擎渲染；未载：轻量加载行占位） */
export function reportsSectionHtml(hasLeader, issuesLoaded) {
  const inner = issuesLoaded ? '' : reportsLoadingHtml();
  const leaderNote = hasLeader ? '' : '<span class="text-xs text-gray-500">（本组暂无组长，「请组长关注」不可用）</span>';
  return `
    <div class="pt-3 mt-3 border-t border-gray-100">
      <div class="flex items-center justify-between gap-2 mb-1">
        <h4 class="font-title-cn text-sm font-bold text-gray-700">组员汇报（待答复）</h4>
      </div>
      <details class="gp-fold">
        <summary class="text-xs text-gray-500 cursor-pointer">展开 ▾</summary>
        <p class="text-xs text-gray-500 mt-1.5 mb-2.5">对待答复行可「请组长关注」。 ${leaderNote}</p>
        <div id="gp-reports" class="space-y-1.5">${inner}</div>
      </details>
    </div>`;
}

export function reportsLoadingHtml() {
  return `
    <div class="flex items-center gap-1.5 text-xs rounded-lg bg-gray-100 px-3 py-1.5 w-fit" style="color:var(--neutral-400);">
      <span class="inline-block w-3 h-3 rounded-full animate-spin" style="border:2px solid var(--neutral-200);border-top-color:var(--neutral-400);"></span>
      加载汇报…
    </div>`;
}

/** 汇报加载失败：可见错误 ＋ 重试（不静默置空） */
export function renderReportsError(container) {
  const listEl = container.querySelector('#gp-reports');
  if (!listEl) return;
  listEl.innerHTML = `
    <div class="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-amber-50 border border-amber-100">
      <span class="text-xs text-[var(--status-warning-text)]">组员汇报加载失败</span>
      <button type="button" class="gp-reports-retry btn-outline btn-sm">重试</button>
    </div>`;
}

/** 汇报行是否可「请组长关注」（组长存在 + open + 非组长自身发起 + 组长尚未答复） */
export function canAskLeader(issue, leaderIds) {
  if (!leaderIds.length || issue.status !== 'open' || leaderIds.includes(issue.submittedBy)) return false;
  return !(issue.comments || []).some(c => !c.hidden && c.kind === 'reply' && c.authorRole === 'leader');
}

/** 类别色点（progress/blocked/ask，同汇报收件箱）——色值为既有硬编码存量，随本文件在 `hex-hardcode-guard` 基线内。 */
function reportDot(issue) {
  const color = issue.reportCategory === 'blocked' ? '#EF4444'
    : issue.reportCategory === 'ask' ? '#F59E0B' : '#16A34A';
  return `<span class="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style="background:${color};"></span>`;
}

/** 组员汇报（待答复）列表（统一检索引擎：关键词 + 分面；每组 ≤8 行 → 引擎自动不渲染检索条） */
export function renderReportsList(hostEl, group, allIssues, leaderAssign, leaderIdsOf) {
  if (!hostEl) return;
  const leaderIds = leaderIdsOf(leaderAssign, group.groupName);
  renderFilteredList(hostEl, {
    stateKey: `secretary-group-progress-reports-${group.groupName}`,
    rows: groupReportRowsOf(allIssues, group),
    keyword: personKeyword(),
    facets: personFacets({ roleLabel: roleLabelOf }),
    countUnit: '人',
    listClass: 'space-y-1.5',
    emptyMessage: '暂无本组组员汇报，组员汇报答复在组长台完成',
    rowHtml: (r) => {
      const st = reportRowStateOf(r);
      const submitterName = getPersonName(r.submittedBy) || '匿名';
      const askBtn = canAskLeader(r, leaderIds)
        ? `<button type="button" class="btn-accent-soft btn-sm gp-ask-leader shrink-0"
             data-note="${esc(`本组组员汇报待跟进：${submitterName} · ${r.title}`)}">请组长关注</button>`
        : '';
      return `
      <div class="flex items-center gap-2.5 px-3 py-2 rounded-lg">
        ${reportDot(r)}
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 min-w-0">
            <a href="${getBasePath()}person.html?id=${encodeURIComponent(r.submittedBy)}" class="text-sm font-medium text-gray-800 shrink-0 hover:text-[var(--app-accent-soft-text)] transition-colors" title="查看完整档案">${esc(submitterName)}</a>
            <span class="text-xs text-gray-600 flex-1 min-w-0 truncate">${esc(r.title)}</span>
          </div>
          <div class="text-xs text-gray-500">${esc(r.submittedAt || '')}${r.requestedBy ? ' · ' + esc(getPersonName(r.requestedBy)) + ' 请汇报' : ''}</div>
        </div>
        ${badgeHtml(st.label, st.tone)}
        ${askBtn}
      </div>`;
    },
  });
}

/** 变更记录区块（右栏底部文字链接，原地展开） */
export function historySectionHtml(history, open) {
  const rows = history.slice(0, 10);
  return `
    <div class="pt-3 mt-3 border-t border-gray-100">
      <details class="gp-history" id="gp-history"${open ? ' open' : ''}>
        <summary class="gp-history-toggle text-xs text-gray-500 hover:text-[var(--app-accent-soft-text)] transition-colors" id="gp-history-toggle">变更记录（${history.length}）</summary>
        <div class="mt-2 divide-y divide-gray-50">
          ${rows.length
            ? rows.map(historyRowHtml).join('')
            : `<div class="py-1.5">${emptyStateHtml({ variant: 'inline', text: '暂无组级变更' })}</div>`}
        </div>
      </details>
    </div>`;
}

function historyRowHtml(h) {
  const at = String(h.at || '').slice(0, 16).replace('T', ' ');
  const who = h.by ? getPersonName(h.by) : '';
  const what = h.action === 'rename'
    ? `改名：「${String(h.from || '')}」→「${String(h.to || '')}」`
    : h.action === 'dissolve' ? `解散${h.note ? `（${h.note}）` : ''}`
      : h.action === 'create' ? '新增党小组' : String(h.action || '变更');
  return `
    <div class="flex items-center gap-2.5 py-1.5">
      <span class="text-xs text-gray-500 w-32 shrink-0 tabular-nums">${esc(at)}</span>
      <span class="text-xs px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 shrink-0">${esc(h.groupName)}</span>
      <span class="text-xs text-gray-700 flex-1 min-w-0 truncate">${esc(what)}</span>
      <span class="text-xs text-gray-500 shrink-0">${esc(who || '—')}</span>
    </div>`;
}

/** 已复盘展开详情（只读：复盘正文/提出的真问题/纪检批注/时间） */
export function reviewDetailHtml(rev) {
  const issues = Array.isArray(rev.issues) ? rev.issues : [];
  return `
    <div class="mt-3 pt-3 border-t border-gray-100">
      <div class="text-xs text-gray-600 p-2 bg-gray-50 rounded-lg border border-gray-100 whitespace-pre-wrap">${esc(rev.reviewContent || '')}</div>
      ${issues.length ? `<div class="mt-2 p-2 rounded-lg border border-amber-100 bg-amber-50">
        <div class="text-xs text-[var(--status-warning-text)] font-bold mb-1">提出的真问题（${issues.length}）</div>
        <ul class="space-y-0.5">${issues.map(i => `<li class="text-xs text-[var(--status-warning-text)]">· ${esc(i)}</li>`).join('')}</ul>
      </div>` : ''}
      ${rev.submittedAt ? `<div class="text-xs text-gray-500 mt-1">提交时间：${esc(String(rev.submittedAt).slice(0, 16).replace('T', ' '))}</div>` : ''}
      ${rev.annotation ? `
        <div class="mt-2 p-2 rounded-lg bg-blue-50 border border-blue-100">
          <div class="text-xs text-blue-500 font-bold mb-1">纪检委员批注</div>
          <div class="text-xs text-blue-700 whitespace-pre-wrap">${esc(rev.annotation)}</div>
        </div>` : ''}
    </div>`;
}
