// role: [工程师]+[AI]
// feedback-entry.js — 意见反馈入口（GitHub Issue 风格）

import { renderSidebar } from '../../components/shell/sidebar.js?v=20261120a';
import { renderHeader } from '../../components/shell/header.js?v=20261120a';
import { BranchService } from '../../services/core/runtime.js?v=20261120a';
// D-486（2026-09-18 批次 88）：本页必须先 hydrate API 数据源再取数——与 activity / archive 独立页同款标准形。
// 此前本页连 runtime.js 都未 import ⇒ api 形态下 getDataSource() 仍是 mock，意见列表读的是本地
// issues.json / localStorage（种子能开、服务端新数据打不开）。本批与评论写链（issue-detail.js 改走
// 服务层）一并处置——只补 hydrate 而写链没接，会把「评论落本机、自见」变成「评论静默丢失」。
import { hydrateDataSource, notifyDataLoaded } from '../../data/data-adapter.js?v=20261120a';
import { ApiAdapter } from '../../data/adapters/api-adapter.js?v=20261120a';
import { IssueStore } from '../../services/governance/issues.js?v=20261120a';
import { MilestoneStore } from '../../services/governance/milestones.js?v=20261120a';
import { showToast, getBasePath } from '../../core/base/utils.js?v=20261120a';
import { pageHref } from '../../core/base/page-url.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { renderIssueList } from '../../components/feedback/issue-list.js?v=20261120a';
import { renderIssueDetail } from '../../components/feedback/issue-detail.js?v=20261120a';
import { scrollDetailIntoView } from '../../components/ui/detail-anchor.js?v=20261120a';
import { renderIssueForm } from '../../components/feedback/issue-form.js?v=20261120a';

renderSidebar('feedback');
renderHeader('feedback');

/** 数据 hydrate（批次 88 · D-486）：API 会话走 data-adapter init（服务端权威）；否则本地 loadDB。
 *  P0-2（2026-09-23）：判定收敛到 data/data-adapter.js::hydrateDataSource——有 token 时 init() 失败即
 *  **显式失败**（「无法连接服务器」错误态 + 重试），不再回退可写 mock（那会把「评论落本机」变成静默丢单）。 */
async function _hydrateData() {
  try {
    const r = await hydrateDataSource({ apiAdapter: ApiAdapter, loadMock: () => BranchService.loadDB() });
    if (!r.ok) return; // 错误态已由共享实现渲染
  } catch (e) {
    console.warn('[feedback-entry] 数据加载异常（仍尝试内存兜底）', e);
  } finally {
    try { notifyDataLoaded(); } catch (_) { /* 静默 */ }
  }
}

// ── URL 路由 ──
function getRouteParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

async function initRoute() {
  const actor = AuthStore.getCurrentUser();
  if (!actor) {
    window.location.replace(pageHref(getBasePath() + 'login.html'));
    return;
  }
  if (actor.role === 'party-staff') {
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = `
      <section class="max-w-2xl mx-auto mt-12 rounded-lg border border-gray-200 bg-white p-4 text-center" aria-labelledby="feedback-party-staff-title">
        <h2 id="feedback-party-staff-title" class="font-title-cn text-lg font-semibold text-gray-800">此事项在支部内处理</h2>
        <p class="mt-2 text-sm text-gray-600">匿名反馈不是向党委上报的入口。党委工作台不读取反馈内容或提交人身份。</p>
      </section>`;
    return;
  }

  // 旧数据迁移（一次性）
  const migrated = IssueStore.migrateFromFeedbackStore();
  if (migrated > 0) {
    showToast('info', `已自动迁移 ${migrated} 条旧反馈到新数据格式`);
  }

  // 加载数据
  await IssueStore.loadAll();
  await MilestoneStore.loadAll();

  const id = getRouteParam('id');
  const isNew = getRouteParam('new') === '1';

  if (id) {
    showDetailView(id);
  } else if (isNew) {
    // L2 功能门控：提交反馈需登录（支书 2026-08-18 裁决），未登录跳登录页
    if (!AuthStore.getCurrentUser()) {
      window.location.href = pageHref(getBasePath() + 'login.html');
      return;
    }
    showNewView();
  } else {
    showListView();
  }
}

function showListView() {
  document.getElementById('issue-list-view')?.classList.remove('hidden');
  document.getElementById('issue-detail-view')?.classList.add('hidden');
  document.getElementById('issue-new-view')?.classList.add('hidden');
  renderIssueList();
}

function showDetailView(id) {
  document.getElementById('issue-list-view')?.classList.add('hidden');
  document.getElementById('issue-detail-view')?.classList.remove('hidden');
  document.getElementById('issue-new-view')?.classList.add('hidden');
  renderIssueDetail(id);
  // 触点即落点（全局 UX 反思批次 2026-09-13）：列表被详情视图替换、详情 DOM 在列表上方，
  // 点靠下的条目后用户需「反向向上」寻找 → 打开后把详情滚入视野
  scrollDetailIntoView(document.getElementById('issue-detail-view'));
}

function showNewView() {
  document.getElementById('issue-list-view')?.classList.add('hidden');
  document.getElementById('issue-detail-view')?.classList.add('hidden');
  document.getElementById('issue-new-view')?.classList.remove('hidden');
  renderIssueForm();
}

// 暴露给子组件调用（避免循环依赖）
window.__issueRouter = { showListView, showDetailView, showNewView };

// 初始渲染：先 hydrate 数据源，再路由 / 取数（IssueStore.loadAll / MilestoneStore.loadAll 在 initRoute 内）
(async () => {
  const actor = AuthStore.getCurrentUser();
  if (!actor || actor.role === 'party-staff') {
    await initRoute();
    return;
  }
  // 首屏三态（2026-11-21 批次 590 · UI ⑤.1）：先出骨架，成功再渲染；失败落可重试错误态。
  const listHost = document.getElementById('issue-list-container');
  if (listHost) {
    listHost.setAttribute('aria-busy', 'true');
    listHost.innerHTML = `<div class="space-y-3" data-feedback-skeleton>${[72, 72, 72].map((h) => `<div class="rounded-lg bg-gray-100 animate-pulse" style="height:${h}px"></div>`).join('')}</div>`;
  }
  try {
    await _hydrateData();
    if (listHost) { listHost.removeAttribute('aria-busy'); listHost.innerHTML = ''; }
    await initRoute();
  } catch (err) {
    console.error('[feedback] 首屏数据加载失败：', err);
    if (listHost) {
      listHost.removeAttribute('aria-busy');
      listHost.innerHTML = `<div class="card card-standard flex items-center justify-between gap-2" role="alert">
        <span class="text-sm text-[var(--status-error-text)]">意见反馈加载失败</span>
        <button type="button" class="btn-outline btn-sm" data-feedback-retry>重新载入</button>
      </div>`;
      listHost.querySelector('[data-feedback-retry]')?.addEventListener('click', () => window.location.reload());
    }
  }
})();
