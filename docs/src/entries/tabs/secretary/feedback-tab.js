// role: [工程师]+[AI]
// entries/tabs/secretary/feedback-tab.js — 支书工作台·反馈管理 tab（懒加载模块）
// 2026-08-07 自 ws-secretary-entry.js 拆分。
// GitHub Issue 风格反馈管理面板：草稿审核（通过/驳回）全部反馈列表 + 导出/清除 + 详情处置（指派/状态/评论/隐藏/合并）。

import { IssueStore, deriveIssueDisplayState, IssueNotify, issueDomainLabel, issueDomainSuggest, issueDomainReplyHint } from '../../../services/governance/issues.js?v=20261120a';
import { showToast, todayLocal, flashHighlight } from '../../../core/base/utils.js?v=20261120a';
import { scrollDetailIntoView } from '../../../components/ui/detail-anchor.js?v=20261120a';
// 2026-11-01 批次 524（#7）：待办深链消费（只认本页签；非本页目标不清除）
import { PendingTarget } from '../../../core/session/pending-target.js?v=20261120a';
import { icon } from '../../../core/base/icons.js?v=20261120a';
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { ROLE_LABELS, DRAFT_TYPE_LABELS } from '../../../core/domain/constants.js?v=20261120a';
import { getPersonName } from '../../../services/member/person.js?v=20261120a';
import { PersonStore } from '../../../services/member/person.js?v=20261120a';
import { badgeHtml, badgeVariantClass } from '../../../components/ui/badges.js?v=20261120a';
// 翻页控件单一源（批次 38：全站手写翻页一律并轨 pagerHtml）
import { pagerHtml } from '../../../components/ui/pager.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
import { confirmDanger } from '../../../components/ui/modal.js?v=20261120a';
import { openFormModal } from '../../../components/ui/modal-form.js?v=20261120a';

import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
// 范围标签单一源（批次 525 · #2：反馈页与意见反馈页同一口径，不另抄一份）
import { SCOPE_LABELS } from '../../../components/feedback/issue-list.js?v=20261120a';
// 布局中立下拉（批次 524 F 输入单一源；新控件不得手写 input-flat 裸标签）
import { selectInput } from '../../../components/ui/forms.js?v=20261120a';
const FEEDBACK_TAB_HTML = `
  ${renderTabHeader({ title: '意见反馈' })}
  <!-- 列表面板 -->
  <div id="issue-list-panel" class="card rounded-xl card-standard">
    ${renderCardHeader({
      title: '反馈列表',
      meta: '本支部 · 全部反馈',
      actions: `<span id="issue-summary-pill" class="badge ${badgeVariantClass('neutral')}">0 条</span>`,
    })}

    <!-- 待审核草稿 -->
    <details class="mb-4 rounded-lg tint-section tint-section--outlined" id="issue-drafts-details" data-tone="warning">
      <summary class="px-3 py-2 cursor-pointer text-sm font-medium text-orange-700 flex items-center justify-between">
        <span>待审核草稿</span>
        <span id="issue-drafts-count" class="badge ${badgeVariantClass('warning')}">0</span>
      </summary>
      <div id="issue-drafts-list" class="px-3 pb-3 space-y-2"></div>
    </details>

    <!-- 筛选条（P3 四段：范围 → 检索 → 分面 → 重置；
         批次 525 · #2 定版两行：第 1 行＝范围＋搜索，第 2 行＝分面＋清除；
         载体 styles.css::.lf-bar/.lf-bar__row，控件统一单档 40px / 13px 字） -->
    <div class="lf-bar mb-3">
      <div class="lf-bar__row" data-seg="scope">
        ${selectInput({
          id: 'issue-filter-scope',
          value: 'all',
          ariaLabel: '范围筛选',
          className: 'lf-select',
          options: [{ value: 'all', label: '范围：全部' }].concat(Object.entries(SCOPE_LABELS).map(([v, l]) => ({ value: v, label: l }))),
        })}
      </div>
      <div class="lf-bar__row" data-seg="search">
        <input type="text" id="issue-filter-keyword" class="input-flat text-xs lf-kw" placeholder="搜索标题或正文">
      </div>
      <div class="lf-bar__row" data-seg="facet" data-break-before="1">
        <select id="issue-filter-status" class="input-flat text-xs lf-select" aria-label="状态筛选">
          <option value="all">状态：全部</option>
          <option value="open">开放中</option>
          <option value="assigned">已指派</option>
          <option value="pending-review">待终审</option>
          <option value="closed">已关闭</option>
        </select>
        <select id="issue-filter-assignee" class="input-flat text-xs lf-select" aria-label="指派筛选">
          <option value="all">指派：全部</option>
          <option value="unassigned">未指派</option>
          <option value="secretary">支书处置中</option>
          <option value="org-commissioner">组织委员</option>
          <option value="prop-commissioner">宣传委员</option>
          <option value="disc-commissioner">纪检委员</option>
          <option value="leader">党小组组长</option>
        </select>
      </div>
      <div class="lf-bar__row" data-seg="reset">
        <button id="issue-filter-clear" type="button" class="btn-tab lf-btn">清除</button>
      </div>
    </div>

    <!-- 全部反馈 -->
    <div id="issue-secretary-list" class="space-y-2"></div>
    <p class="text-xs text-gray-500 mt-3 mb-0">开源讨论集思广益；支书保留处置权（指派/审核/状态/隐藏/合并）</p>

    <!-- 工具区 -->
    <div class="pt-3 mt-3 border-t border-gray-100 text-right space-x-2">
      <button id="btn-export-issues-json" class="btn-outline text-xs px-3 py-1.5">导出反馈数据</button>
      <button id="btn-clear-issue-cache" class="btn-outline text-xs px-3 py-1.5">清除缓存</button>
    </div>
  </div>

  <!-- 详情面板（点击列表项进入，默认 hidden） -->
  <div id="issue-detail-panel" class="hidden"></div>
`;

/** 渲染反馈管理 tab */
export function renderContent() {
  const tc = document.getElementById('secretary-tab-content');
  if (!tc) throw new Error('[feedback-tab] 缺少内容容器 #secretary-tab-content');
  if (tc.dataset.currentTab !== 'feedback') {
    tc.innerHTML = FEEDBACK_TAB_HTML;
    tc.dataset.currentTab = 'feedback';
  }
  // 2026-11-01 批次 524（#7）：待办「去复核」深链——命中 feedback 目标时才消费；
  //   列表里没有对应项（已在其它页/已关闭）时只提示已到页，不硬造定位。
  const pending = PendingTarget.peek();
  const navTarget = pending && pending.tab === 'feedback' ? PendingTarget.consume() : null;
  renderIssueManagement();
  if (navTarget && navTarget.kind === 'review' && navTarget.id) {
    const el = document.querySelector(`[data-issue-id="${navTarget.id}"]`);
    if (el) {
      scrollDetailIntoView(el, { block: 'center', smooth: true });
      flashHighlight(el);
    } else {
      showToast('info', '已到意见反馈；未找到对应反馈项');
    }
  } else if (navTarget && navTarget.kind !== 'review') {
    // 批次 541：本页只承载**反馈项**。考勤 / 考察等复核类目标已改落待办页（`todo-actions.js` 同义落点）；
    //   收到非 review 语义的旧目标时不得断言「未找到反馈项」—— 那是错误事实（该条根本不属于本页）。
    showToast('info', '已到意见反馈；该目标不是反馈项，请从待办页处理');
  }
}

// ════════════════════════════════════════════════════════════════
//  反馈管理 → GitHub Issue 风格反馈管理面板（替代旧 P3-1）
//  功能：草稿审核（通过/驳回） 全部反馈列表 + 导出/清除
// ════════════════════════════════════════════════════════════════

/** 提交人 hover 卡片文本（姓名 · 学号 · 发展阶段 · 党小组；匿名/无记录返回 null） */
function _submitterTip(personId) {
  if (!personId || personId === '匿名') return null;
  const p = PersonStore.getById(personId);
  if (!p) return null;
  return [p.name, p.studentId, p.developStage, p.partyGroup].filter(Boolean).join(' · ');
}

// ── 分页（T-234 F2 分页铁律：反馈无上限增长，每页 10 条 + 页码窗口，搜索/筛选归 1）──
const ISSUE_PAGE_SIZE = 10;
let _issuePageState = 1;

/** 分页控件（单一源 pagerHtml：共 N 条 · 第 x/y 页 + 页码窗口；页数 ≤1 返回空串） */
function _renderFeedbackPager(total) {
  const pages = Math.max(1, Math.ceil(total / ISSUE_PAGE_SIZE));
  return pagerHtml({ page: _issuePageState, pages, total, unit: '条' });
}

function renderIssueManagement() {
  // ── 草稿审核 ──
  const draftsEl = document.getElementById('issue-drafts-list');
  const draftsCountEl = document.getElementById('issue-drafts-count');
  const draftsDetailsEl = document.getElementById('issue-drafts-details');
  if (draftsEl) {
    const drafts = IssueStore.getDrafts().filter(d => d.status === 'pending');
    if (draftsCountEl) draftsCountEl.textContent = drafts.length;
    // C-22：计数为 0 时不显示这条告警条（不渲染只剩标题的空卡）
    if (draftsDetailsEl) draftsDetailsEl.hidden = drafts.length === 0;
    if (drafts.length === 0) {
      draftsEl.innerHTML = emptyStateHtml({ text: "暂无待审核草稿", variant: 'inline' });
    } else {
      draftsEl.innerHTML = drafts.map(d => renderDraftRow(d)).join('');
      bindDraftEvents();
    }
  }

  // ── 全部反馈列表（带派生状态+指派人徽章+筛选） ──
  const listEl = document.getElementById('issue-secretary-list');
  const pillEl = document.getElementById('issue-summary-pill');
  if (listEl) {
    // 支书规则（2026-08-01）：带时间字段的列示按提交时间倒序（最新在前）
    // 纯反馈口径（2026-10-18 繁专项 Task 6）：本页只留匿名/实名反馈，工作汇报（kind='report'）
    // 统一到待办「待答复」/「我的处置」处理，不得混入反馈列表与计数。
    let issues = IssueStore.getAll()
      .filter(i => !i.hidden && !i.mergedInto && i.kind !== 'report')
      .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
    // 筛选
    const filterScope = document.getElementById('issue-filter-scope')?.value || 'all';
    const filterStatus = document.getElementById('issue-filter-status')?.value || 'all';
    const filterAssignee = document.getElementById('issue-filter-assignee')?.value || 'all';
    const filterKeyword = (document.getElementById('issue-filter-keyword')?.value || '').trim().toLowerCase();

    const filtered = issues.filter(i => {
      const ds = deriveIssueDisplayState(i);
      if (filterScope !== 'all' && i.scope !== filterScope) return false;
      if (filterStatus !== 'all') {
        if (filterStatus === 'assigned' && ds.key !== 'assigned') return false;
        if (filterStatus === 'pending-review' && ds.key !== 'pending-review') return false;
        if (filterStatus === 'open' && ds.key !== 'open') return false;
        if (filterStatus === 'closed' && ds.key !== 'closed') return false;
      }
      if (filterAssignee !== 'all') {
        if (filterAssignee === 'unassigned' && i.assignee) return false;
        if (filterAssignee === 'secretary' && i.assigneeRole !== 'secretary') return false;
        if (['org-commissioner', 'prop-commissioner', 'disc-commissioner', 'leader'].includes(filterAssignee) && i.assigneeRole !== filterAssignee) return false;
      }
      if (filterKeyword) {
        const match = (i.title || '').toLowerCase().includes(filterKeyword) || (i.body || '').toLowerCase().includes(filterKeyword);
        if (!match) return false;
      }
      return true;
    });

    // 摘要
    const counts = { open: 0, assigned: 0, 'pending-review': 0, closed: 0 };
    issues.forEach(i => { const ds = deriveIssueDisplayState(i); counts[ds.key] = (counts[ds.key] || 0) + 1; });
    if (pillEl) pillEl.textContent = `${issues.length} 条 · ${counts.open} 开放 · ${counts.assigned} 已指派 · ${counts['pending-review']} 待终审 · ${counts.closed} 已关闭`;

    if (filtered.length === 0) {
      listEl.innerHTML = emptyStateHtml({ text: "无匹配反馈", variant: 'panel' });
    } else {
      // 分页切片（T-234 F2：筛选变化后页码自动收敛）
      const fbPages = Math.max(1, Math.ceil(filtered.length / ISSUE_PAGE_SIZE));
      _issuePageState = Math.min(_issuePageState, fbPages);
      const pageItems = filtered.slice((_issuePageState - 1) * ISSUE_PAGE_SIZE, _issuePageState * ISSUE_PAGE_SIZE);

      listEl.innerHTML = pageItems.map(i => {
        const ds = deriveIssueDisplayState(i);
        const assigneeLabel = i.assigneeRole ? ROLE_LABELS[i.assigneeRole] || i.assigneeRole : null;
        const isReviewUnread = IssueNotify.getSecretaryReviewUnread().includes(i.id);
        const submitterTip = _submitterTip(i.submittedBy);
        return `
          <div class="p-3 rounded-xl bg-white border border-gray-100 hover:border-gray-200 active:bg-[var(--surface-active)] cursor-pointer transition-colors" role="button" tabindex="0" data-issue-action="open-detail" data-issue-id="${i.id}" data-nested-actions="true">
            <div class="flex items-center justify-between mb-1">
              <span class="text-xs text-gray-500 font-mono">#${i.number}</span>
              <div class="flex items-center gap-1.5">
                ${isReviewUnread ? badgeHtml('待终审', 'warning') : ''}
                <span class="text-xs px-1.5 py-0.5 rounded-full ${ds.badgeClass}">${ds.label}</span>
                ${assigneeLabel ? badgeHtml(`→${assigneeLabel}`, 'info') : ''}
              </div>
            </div>
            <p class="text-sm text-gray-800 font-medium">${i.title}</p>
            <div class="text-xs text-gray-500 mt-1">${submitterTip
              ? `<button type="button" class="btn-action tip-trigger" data-tip="${submitterTip}" aria-describedby="submitter-tip-${i.id}">${getPersonName(i.submittedBy)}</button><span id="submitter-tip-${i.id}" class="visually-hidden">${submitterTip}</span>`
              : (getPersonName(i.submittedBy) || '匿名')} · ${i.commentCount || 0} 评论 · ${i.submittedAt}</div>
          </div>
      `;
      }).join('');
      listEl.insertAdjacentHTML('beforeend', _renderFeedbackPager(filtered.length));

      // 绑定点击事件 → 打开详情面板
      listEl.querySelectorAll('[data-issue-action="open-detail"]').forEach(el => {
        el.addEventListener('click', (ev) => {
          // 行内 tip 按钮（提交人）是独立动作：不得连带打开详情。
          if (ev.target.closest('[data-tip]')) return;
          openIssueDetail(el.dataset.issueId);
        });
      });

      // 绑定分页按钮（T-234 F2；标记由统一检索引擎 pagerHtml 单一源产出，读 data-lf-page）
      listEl.querySelectorAll('[data-lf-page]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          _issuePageState = parseInt(btn.dataset.lfPage, 10) || 1;
          renderIssueManagement();
        });
      });
    }
  }

  // 筛选联动（T-234 F2 铁律：搜索/筛选变化页码归 1）
  ['issue-filter-scope', 'issue-filter-status', 'issue-filter-assignee', 'issue-filter-keyword'].forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.dataset.bound) {
      el.dataset.bound = '1';
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => {
        _issuePageState = 1;
        renderIssueManagement();
      });
    }
  });

  // 清除筛选（T-217 §2.5）
  const filterClear = document.getElementById('issue-filter-clear');
  if (filterClear && !filterClear.dataset.bound) {
    filterClear.dataset.bound = '1';
    filterClear.addEventListener('click', () => {
      const scopeSel = document.getElementById('issue-filter-scope');
      const statusSel = document.getElementById('issue-filter-status');
      const assigneeSel = document.getElementById('issue-filter-assignee');
      const keywordInput = document.getElementById('issue-filter-keyword');
      if (scopeSel) scopeSel.value = 'all';
      if (statusSel) statusSel.value = 'all';
      if (assigneeSel) assigneeSel.value = 'all';
      if (keywordInput) keywordInput.value = '';
      _issuePageState = 1;
      renderIssueManagement();
    });
  }

  // 工具按钮
  document.getElementById('btn-export-issues-json')?.addEventListener('click', () => {
    const json = IssueStore.exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `feedback-${todayLocal()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('btn-clear-issue-cache')?.addEventListener('click', async () => {
    if (await confirmDanger({ id: 'issue-cache-clear', title: '清除本地缓存', bodyHtml: '<p class="text-sm text-gray-700">清除本机反馈面板的浏览器缓存与草稿。<br>影响：仅清本机缓存，反馈数据权威源与已提交内容不变。<br>可恢复：刷新页面会从服务端重新读取。</p>', confirmLabel: '清除' })) {
      IssueStore.clearCache();
      renderIssueManagement();
    }
  });
}

// ════════════════════════════════════════════════════════════════
//  反馈详情面板（支书视角：指派/状态/评论/隐藏/合并）
//  2026-07-30 新增：点击列表项 → 隐藏列表面板、显示详情面板
// ════════════════════════════════════════════════════════════════

/**
 * 指派目标选项（动态解析本支部真实成员；2026-09-13 dogfood 同类彻查）
 * 原为写死的演示占位 ID（u_sec/u_org/u_prop/u_disc/u_leader_1~3），与真实登录账号（p13/p11/…）不同源：
 *   ①「了解进展」请求以真实 personId 落库，而「我的处置」按占位 ID 读取 → 委员/组长收不到请求；
 *   ② 三个组长共用 u_leader_1 → 第二/第三组长看到第一组长的指派。
 * 现改为按角色/党小组解析本支部成员（单一源 PersonStore.getMembers），指派与接收两侧同源。
 */
function _assigneeOptions() {
  const all = PersonStore.getMembers();
  const single = (role, label) => {
    const p = all.find((x) => x.role === role);
    return p ? [{ personId: p.id, role, label: `${label}（${p.name}）` }] : [];
  };
  const leaders = all
    .filter((x) => x.role === 'leader')
    .sort((a, b) => String(a.partyGroup || '').localeCompare(String(b.partyGroup || ''), 'zh'))
    .map((p) => ({ personId: p.id, role: 'leader', label: `${p.partyGroup || '党小组'}组长（${p.name}）` }));
  return [
    ...single('secretary', '支书处置'),
    ...single('org-commissioner', '组织委员'),
    ...single('prop-commissioner', '宣传委员'),
    ...single('disc-commissioner', '纪检委员'),
    ...leaders,
  ];
}

/** 关闭理由选项 */
const CLOSE_REASONS = [
  { value: 'completed', label: '已解决' },
  { value: 'duplicate', label: '重复' },
  { value: 'wontfix', label: '不修复' },
  { value: 'not_planned', label: '暂不计划' },
];

/** 打开详情面板 */
function openIssueDetail(issueId) {
  const listPanel = document.getElementById('issue-list-panel');
  const detailPanel = document.getElementById('issue-detail-panel');
  if (!listPanel || !detailPanel) return;

  listPanel.classList.add('hidden');
  detailPanel.classList.remove('hidden');
  renderIssueDetail(issueId);
  // 触点即落点（全局 UX 反思批次 2026-09-13）：详情面板 DOM 在列表上方，点靠下的条目时
  // 用户需「反向向上」才找到 → 打开后把详情滚入视野
  scrollDetailIntoView(detailPanel);
}

/** 返回列表 */
function closeIssueDetail() {
  const listPanel = document.getElementById('issue-list-panel');
  const detailPanel = document.getElementById('issue-detail-panel');
  if (listPanel) listPanel.classList.remove('hidden');
  if (detailPanel) detailPanel.classList.add('hidden');
  renderIssueManagement();
}

/** 渲染详情面板 */
function renderIssueDetail(issueId) {
  const panel = document.getElementById('issue-detail-panel');
  if (!panel) return;

  const issue = IssueStore.getById(issueId);
  if (!issue) {
    panel.innerHTML = '<p class="text-xs text-gray-500 text-center py-8">反馈不存在</p>';
    return;
  }

  // 标记「待终审」已读
  IssueNotify.markSecretaryReviewRead(issueId);

  const ds = deriveIssueDisplayState(issue);
  const assigneeLabel = issue.assigneeRole ? ROLE_LABELS[issue.assigneeRole] || issue.assigneeRole : '未指派';

  let html = `<div class="card rounded-xl card-standard">`;

  // ── Header：返回按钮 + 编号 + 状态徽章 + 操作按钮 ──
  html += `<div class="flex items-center justify-between mb-4">`;
  html += `<div class="flex items-center gap-2">`;
  html += `<button data-detail-action="back" class="btn-outline btn-sm text-xs flex items-center gap-1">`;
  html += icon('chevronLeft', { className: 'w-3.5 h-3.5' });
  html += `返回列表</button>`;
  html += `<span class="text-xs text-gray-500 font-mono">#${issue.number}</span>`;
  html += `</div>`;
  html += `<div class="flex items-center gap-2">`;
  html += `<span class="text-xs px-2 py-0.5 rounded-full ${ds.badgeClass}">${ds.label}</span>`;
  if (issue.assignee) {
    html += badgeHtml(`→${assigneeLabel}`, 'info');
  }
  html += `</div></div>`;

  // ── 标题 ──
  html += `${renderCardHeader({ title: issue.title })}`;

  // ── 正文 ──
  if (issue.body) {
    html += `<p class="text-sm text-gray-600 whitespace-pre-wrap mb-4">${issue.body}</p>`;
  }

  // ── 元信息 ──
  html += `<div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mb-4 pb-4 border-b border-gray-100">`;
  html += `<span>范围：${issue.scope || '—'}</span>`;
  html += `<span>类型：${(issue.types || []).join(', ') || '—'}</span><span>事项领域：${issueDomainLabel(issue.domain) || '未选'}（建议归口：${issueDomainSuggest(issue.domain) || '—'}；反馈时间：${issueDomainReplyHint(issue.domain) || '—'}）</span>`;
  html += `<span>提交人：${getPersonName(issue.submittedBy) || '匿名'}</span>`;
  html += `<span>提交时间：${issue.submittedAt || '—'}</span>`;
  if (issue.closedAt) html += `<span>关闭时间：${issue.closedAt}</span>`;
  html += `</div>`;

  // ── 指派区 ──
  html += `<div class="mb-4 pb-4 border-b border-gray-100">`;
  html += `<div class="flex items-center justify-between mb-2">`;
  html += `<span class="text-xs font-medium text-gray-700">指派</span>`;
  if (issue.status === 'open') {
    html += `<button data-detail-action="show-assign" class="btn-accent-soft text-xs px-3 py-1.5">指派</button>`;
  }
  html += `</div>`;
  // 指派历史时间线
  if (issue.dispatchHistory && issue.dispatchHistory.length > 0) {
    html += `<div class="space-y-1">`;
    issue.dispatchHistory.forEach(d => {
      const toLabel = ROLE_LABELS[d.to] || d.to;
      html += `<div class="text-xs text-gray-500 flex items-start gap-1">`;
      html += `<span class="text-gray-500">●</span>`;
      html += `<span>${d.at} · ${toLabel}${d.note ? '：' + d.note : ''}</span>`;
      html += `</div>`;
    });
    html += `</div>`;
  } else {
    html += `<p class="text-xs text-gray-500">尚未指派</p>`;
  }
  // 指派选择器（默认隐藏）
  html += `<div id="issue-assign-selector" class="hidden mt-2 p-3 rounded-lg tint-section tint-section--outlined" data-tone="info">`;
  html += `<p class="text-xs text-blue-700 mb-2">选择指派目标</p>`;
  html += `<div class="flex flex-wrap gap-2">`;
  _assigneeOptions().forEach(opt => {
    const isCurrent = issue.assignee === opt.personId && issue.assigneeRole === opt.role;
    html += `<button data-detail-action="assign" data-assignee-id="${opt.personId}" data-assignee-role="${opt.role}" class="btn-tab text-xs px-3 py-1.5 rounded-lg transition-colors ${isCurrent ? 'btn-accent' : 'bg-white text-gray-600 border border-gray-200 hover:border-[var(--app-accent-soft-border)]'}">${opt.label}</button>`;
  });
  html += `</div>`;
  html += `<div class="mt-2 flex items-center gap-2">`;
  html += `<input type="text" id="assign-note-input" class="input-flat flex-1" placeholder="指派备注">`;
  html += `</div></div>`;
  html += `</div>`;

  // ── 状态操作 ──
  if (issue.status === 'open') {
    html += `<div class="mb-4 pb-4 border-b border-gray-100">`;
    html += `<span class="text-xs font-medium text-gray-700 block mb-2">操作</span>`;
    html += `<div class="flex flex-wrap gap-2">`;
    html += `<button data-detail-action="close" class="btn-neutral text-xs px-3 py-1.5">关闭反馈</button>`;
    html += `<button data-detail-action="hide" class="btn-neutral text-xs px-3 py-1.5">隐藏</button>`;
    html += `<button data-detail-action="show-merge" class="btn-neutral text-xs px-3 py-1.5">合并到…</button>`;
    html += `</div>`;
    // 关闭理由选择器（默认隐藏）
    html += `<div id="issue-close-selector" class="hidden mt-2 p-3 rounded-lg bg-gray-50 border border-gray-200">`;
    html += `<p class="text-xs text-gray-600 mb-2">选择关闭理由</p>`;
    html += `<div class="flex flex-wrap gap-2 mb-2">`;
    CLOSE_REASONS.forEach(r => {
      html += `<button data-detail-action="confirm-close" data-reason="${r.value}" class="btn-outline text-xs px-3 py-1.5">${r.label}</button>`;
    });
    html += `</div>`;
    html += `<input type="text" id="close-note-input" class="input-flat w-full" placeholder="关闭备注">`;
    html += `</div>`;
    // 合并选择器（默认隐藏）
    html += `<div id="issue-merge-selector" class="hidden mt-2 p-3 rounded-lg bg-gray-50 border border-gray-200">`;
    html += `<p class="text-xs text-gray-600 mb-2">选择合并目标</p>`;
    const mergeTargets = IssueStore.getAll().filter(i => i.id !== issueId && !i.hidden && !i.mergedInto && i.kind !== 'report');
    if (mergeTargets.length > 0) {
      html += `<div class="space-y-1 max-h-32 overflow-y-auto">`;
      mergeTargets.forEach(t => {
        html += `<button data-detail-action="confirm-merge" data-target-id="${t.id}" class="btn-outline w-full text-xs px-3 py-1.5">${t.title} <span class="text-gray-600">#${t.number}</span></button>`;
      });
      html += `</div>`;
    } else {
      html += `<p class="text-xs text-gray-500">无可用合并目标</p>`;
    }
    html += `</div>`;
    html += `</div>`;
  } else {
    // 已关闭 → 重新开放
    html += `<div class="mb-4 pb-4 border-b border-gray-100">`;
    html += `<span class="text-xs font-medium text-gray-700 block mb-2">操作</span>`;
    html += `<div class="flex flex-wrap gap-2">`;
    html += `<button data-detail-action="reopen" class="btn-accent-soft text-xs px-3 py-1.5">重新开放</button>`;
    html += `</div></div>`;
  }

  // ── 评论时间线 ──
  html += `<div class="mb-4">`;
  html += `<span class="text-xs font-medium text-gray-700 block mb-3">评论与事件</span>`;
  const comments = issue.comments || [];
  if (comments.length === 0) {
    html += emptyStateHtml({ text: "暂无评论", variant: 'inline' });
  } else {
    html += `<div class="space-y-3">`;
    comments.forEach(c => {
      if (c.hidden) return; // 支书可看隐藏评论，但默认不显示
      const isReply = c.kind === 'reply';
      const kindIcon = c.kind === 'dispatch' ? '→' : c.kind === 'result' ? '✓' : c.kind === 'verdict' ? '★' : '';
      // 评论类型固定语义 tone（不随主题）：指派=信息 / 结果=成功 / 正式答复=危险 / 判定=提醒 / 其余=中性
      const kindTone = c.kind === 'dispatch' ? 'info' : c.kind === 'result' ? 'success' : isReply ? 'danger' : c.kind === 'verdict' ? 'warning' : 'neutral';
      const authorName = getPersonName(c.author) || '匿名';
      html += `<div class="rounded-lg p-2.5 tint-section" data-tone="${kindTone}">`;
      html += `<div class="flex items-center gap-1.5 mb-1">`;
      html += `<span class="text-xs font-medium text-gray-700">${kindIcon} ${authorName}</span>`;
      if (isReply) {
        html += `<span class="text-xs px-1.5 py-0.5 rounded font-medium" style="background:var(--app-accent-soft-bg);color:var(--app-accent-soft-text);">正式答复</span>`;
      }
      html += `<span class="text-xs text-gray-500">${c.createdAt}</span>`;
      html += `</div>`;
      html += `<p class="text-xs text-gray-600">${c.body}</p>`;
      html += `</div>`;
    });
    html += `</div>`;
  }
  html += `</div>`;

  // ── 评论/批复/正式答复 输入区 ──
  // 颜色层级（支书 2026-08-08 指令 #4）：评论=次级操作(btn-accent-soft)，批复=主操作(btn-accent)，
  // 正式答复=以组织名义的公开回应，独立一行 + 时间线「正式答复」徽标区分。
  if (issue.status === 'open') {
    html += `<div class="pt-3 border-t border-gray-100 space-y-2">`;
    html += `<div class="flex gap-2">`;
    html += `<input type="text" id="issue-comment-input" class="input-flat flex-1" placeholder="添加评论…">`;
    html += `<button data-detail-action="add-comment" class="btn-accent-soft text-xs px-3 py-2">评论</button>`;
    html += `<button data-detail-action="add-verdict" class="btn-accent text-xs px-3 py-2">批复</button>`;
    html += `</div>`;
    html += `<div class="flex gap-2">`;
    html += `<input type="text" id="issue-reply-input" class="input-flat flex-1" placeholder="正式答复（以组织名义回应反馈人）…">`;
    html += `<button data-detail-action="add-reply" class="btn-accent text-xs px-3 py-2 whitespace-nowrap">正式答复</button>`;
    html += `</div>`;
    html += `</div>`;
  }

  html += `</div>`;
  panel.innerHTML = html;
  bindIssueDetailActions(issueId);
}

/** 绑定详情面板操作事件 */
function bindIssueDetailActions(issueId) {
  const panel = document.getElementById('issue-detail-panel');
  if (!panel) return;

  panel.querySelectorAll('[data-detail-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.detailAction;
      switch (action) {
        case 'back':
          closeIssueDetail();
          break;
        case 'show-assign':
          toggleSubPanel('issue-assign-selector');
          break;
        case 'assign': {
          const note = document.getElementById('assign-note-input')?.value || '';
          IssueStore.assignIssue(issueId, btn.dataset.assigneeId, btn.dataset.assigneeRole, note);
          showToast('success', '指派成功');
          renderIssueDetail(issueId);
          break;
        }
        case 'close':
          toggleSubPanel('issue-close-selector');
          break;
        case 'confirm-close': {
          const reason = btn.dataset.reason;
          const note = document.getElementById('close-note-input')?.value || '';
          IssueStore.closeIssue(issueId, reason, note);
          showToast('success', '反馈已关闭');
          renderIssueDetail(issueId);
          break;
        }
        case 'reopen':
          IssueStore.reopenIssue(issueId);
          showToast('success', '反馈已重新开放');
          renderIssueDetail(issueId);
          break;
        case 'hide':
          IssueStore.hideIssue(issueId);
          showToast('success', '反馈已隐藏');
          closeIssueDetail();
          break;
        case 'show-merge':
          toggleSubPanel('issue-merge-selector');
          break;
        case 'confirm-merge': {
          const targetId = btn.dataset.targetId;
          IssueStore.mergeIssue(issueId, targetId);
          showToast('success', '反馈已合并');
          closeIssueDetail();
          break;
        }
        case 'add-comment': {
          const body = document.getElementById('issue-comment-input')?.value?.trim();
          if (!body) { showToast('error', '请输入评论内容'); return; }
          const user = AuthStore.getCurrentUser();
          if (!user?.personId) { showToast('error', '登录状态失效，请重新登录'); return; }
          // 2026-09-13 dogfood 同类彻查：作者身份/角色取真实登录账号（原 personId 兜底 'u_sec'、角色写死 'secretary'）
          IssueStore.addComment(issueId, user.personId, user.role || 'secretary', body, 'comment');
          showToast('success', '评论已添加');
          renderIssueDetail(issueId);
          break;
        }
        case 'add-verdict': {
          const body = document.getElementById('issue-comment-input')?.value?.trim();
          if (!body) { showToast('error', '请输入批复内容'); return; }
          const user = AuthStore.getCurrentUser();
          if (!user?.personId) { showToast('error', '登录状态失效，请重新登录'); return; }
          IssueStore.addComment(issueId, user.personId, user.role || 'secretary', body, 'verdict');
          showToast('success', '批复已添加');
          renderIssueDetail(issueId);
          break;
        }
        case 'add-reply': {
          const body = document.getElementById('issue-reply-input')?.value?.trim();
          if (!body) { showToast('error', '请输入正式答复内容'); return; }
          const user = AuthStore.getCurrentUser();
          if (!user?.personId) { showToast('error', '登录状态失效，请重新登录'); return; }
          IssueStore.addComment(issueId, user.personId, user.role || 'secretary', body, 'reply');
          showToast('success', '正式答复已发布');
          renderIssueDetail(issueId);
          break;
        }
      }
    });
  });
}

/** 切换子面板显隐 */
function toggleSubPanel(id) {
  const el = document.getElementById(id);
  if (!el) return;
  // 关闭其他子面板
  ['issue-assign-selector', 'issue-close-selector', 'issue-merge-selector'].forEach(pid => {
    if (pid !== id) {
      const other = document.getElementById(pid);
      if (other) other.classList.add('hidden');
    }
  });
  el.classList.toggle('hidden');
}

function renderDraftRow(d) {
  if (d.type === 'new-issue') {
    const p = d.payload;
    return `
      <div class="p-3 rounded-lg bg-white border border-orange-200" data-draft-id="${d.draftId}">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs text-orange-700 font-medium">新建反馈草稿</span>
          <span class="text-xs text-gray-500">${getPersonName(d.author)} · ${d.createdAt}</span>
        </div>
        <p class="text-sm font-medium text-gray-800">${p.title}</p>
        <p class="text-xs text-gray-600 mt-1 line-clamp-2">${p.body}</p>
        <div class="flex gap-1 mt-2">
          <button class="btn-accent-soft btn-approve-draft text-xs px-3 py-1.5" data-draft-id="${d.draftId}">通过</button>
          <button class="btn-outline btn-reject-draft text-xs px-3 py-1.5" data-draft-id="${d.draftId}">驳回</button>
        </div>
      </div>
    `;
  }
  if (d.type === 'comment') {
    return `
      <div class="p-3 rounded-lg bg-white border border-blue-200" data-draft-id="${d.draftId}">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs text-blue-700 font-medium">评论草稿 · 目标反馈: ${d.targetIssueId}</span>
          <span class="text-xs text-gray-500">${getPersonName(d.author)} · ${d.createdAt}</span>
        </div>
        <p class="text-sm text-gray-700">${d.payload.body}</p>
        <div class="flex gap-1 mt-2">
          <button class="btn-accent-soft btn-approve-draft text-xs px-3 py-1.5" data-draft-id="${d.draftId}">通过</button>
          <button class="btn-outline btn-reject-draft text-xs px-3 py-1.5" data-draft-id="${d.draftId}">驳回</button>
        </div>
      </div>
    `;
  }
  return `<div class="text-xs text-gray-500">未知草稿类型 ${DRAFT_TYPE_LABELS[d.type] || d.type}</div>`;
}

function bindDraftEvents() {
  document.querySelectorAll('.btn-approve-draft').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.draftId;
      IssueStore.approveDraft(id);
      showToast('success', '草稿已通过，已合并至反馈列表');
      renderIssueManagement();
    });
  });
  document.querySelectorAll('.btn-reject-draft').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.draftId;
      // 2026-10-23：原生 prompt 改统一单行输入浮窗（留空仍按「不符合要求」记录）
      openFormModal({
        id: 'reject-draft',
        title: '驳回草稿',
        fields: [{ key: 'reason', label: '请输入驳回原因', type: 'text', placeholder: '留空按「不符合要求」记录' }],
        submitLabel: '驳回',
        onSubmit: (values) => {
          const reason = String(values.reason || '').trim() || '不符合要求';
          IssueStore.rejectDraft(id, reason);
          showToast('info', '草稿已驳回');
          renderIssueManagement();
          return true;
        },
      });
    });
  });
}
