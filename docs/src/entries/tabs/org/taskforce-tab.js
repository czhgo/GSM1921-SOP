// role: [工程师]+[AI]
// 组织委员工作台 Tab：专班管理（T-279 M3 拆分，照 M2 样板）
// 看板式专班全生命周期管理 + 发布招募表单 + 专班详情（活动进展已迁出，见下）。
// 私有状态随模块自持；共享数据（taskforce 分类）经 ctx 传入。
// S4 批次 667：详情抽屉 / 九个写块 / 卡片与解散 / 招募切到同目录四件；本件只留装配与看板主屏。

// role: [工程师]+[AI]
// 组织委员工作台 Tab：专班管理（T-279 M3 拆分，照 M2 样板）
// 看板式专班全生命周期管理 + 发布招募表单 + 专班详情（活动进展已迁出，见下）。
// 私有状态（PersonPicker 实例）随模块自持；共享数据（taskforce 分类）经 ctx 传入。
// 2026-10-20 第三轮 IA 判例④：活动视图已迁至「活动日历」页，本页不再消费 ctx.activities。

import { setState } from '../../../core/base/state.js?v=20261120a';
import { TaskForceRecordStore, isTaskforceOrganizer } from '../../../services/activity/taskforce.js?v=20261120a';
import { legacyParticipantAssignmentRows, workgroupMembers } from '../../../services/activity/workgroup-members.js?v=20261120a';
import { SignupStore, resolveSignupReviewer, SignupStatus, SIGNUP_ROLE_LABELS, SIGNUP_STATUS_LABELS } from '../../../services/activity/signup.js?v=20261120a';
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { loadTaskforceReviews, addTaskforceReview } from '../../../services/governance/review.js?v=20261120a';
import { TodoStore, TodoSourceType, TodoCategory, TodoActionType } from '../../../services/governance/todo.js?v=20261120a';
import { NoticeStore } from '../../../services/governance/notice.js?v=20261120a';
import { mockDB, ReviewStatus, isTaskforceTerminalStatus, isTaskforceActiveStatus, TASKFORCE_TERMINAL_STATUSES, TASK_TERMINAL_STATUSES, OUTPUT_TERMINAL_STATUSES } from '../../../core/domain/domain.js?v=20261120a'; // IA-C3 收敛单写入口 2026-09-06：ParticipationLevel 随考察写入口移除
import { persist } from '../../../data/data-adapter.js?v=20261120a';
import { settleWrites } from '../../../core/session/pending-writes.js?v=20261120a';
import { showToast, escHtml as esc, getBasePath, todayLocal, flashHighlight, smoothScroll, describeWriteError } from '../../../core/base/utils.js?v=20261120a';
import { generateId } from '../../../core/base/id.js?v=20261120a';
import { solidAccentStyle } from '../../../core/domain/constants.js?v=20261120a';
import { PersonPicker } from '../../../components/governance/pickers/pickers.js?v=20261120a';
import { renderWorkgroupPermissionEditor, readWorkgroupPermissionEditor } from '../../../components/governance/panels/workgroup-permissions.js?v=20261120a';
import { renderWorkgroupMemberEditor, bindWorkgroupMemberEditor } from '../../../components/governance/panels/workgroup-member-editor.js?v=20261120a';
import { getAdapter } from '../../../data/data-adapter.js?v=20261120a';
// 批次 524（F · 输入单一源）：recordFormShell ＋ 布局中立的控件积木（只出控件本体，不套 label / 外边距）
import { recordFormShell, textInput, selectInput } from '../../../components/ui/forms.js?v=20261120a';
import { listActiveGroups } from '../../../services/member/party-group.js?v=20261120a';
// 「本位」nudge 确认弹窗（2026-09-23 支书裁定 · 单一源 = components/ui/modal.js::confirmNudge）
// U-05：招募浮窗原为手写 overlay/panel（无 dialog 语义 / 无焦点接管）→ 改走同一组件的 openModal。
import { confirmNudge, confirmWriteWithoutGrant, openModal, closeModal, setModalBusy, confirmDanger } from '../../../components/ui/modal.js?v=20261120a';
// 转交组织者（SOP-G-2-② · 2026-10-01 批次 327 · 支书裁「乙：直接转交 ＋ 留痕」）：判据 / 写口 /
//   弹窗单一源＝`components/governance/panels/organizer-transfer.js`（本台只挂入口，不复制一份实现）。
import { canTransferOrganizer, openOrganizerTransfer, organizerOf } from '../../../components/governance/panels/organizer-transfer.js?v=20261120a';
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';
// 人×项目矩阵单一源（支书 2026-09-14 裁定：把宽表推广到其它二元关系域 → 本批「专班报名」域）
import { renderRelationMatrix } from '../../../components/ui/relation-matrix.js?v=20261120a';
import { getPersonName, PersonStore } from '../../../services/member/person.js?v=20261120a';
// 统一检索引擎（2026-09-13 表格统一化批次 A）：报名名单等按人段落接入关键词 + 分面
import { renderFilteredList, personKeyword, personFacets, roleLabelOf } from '../../../components/ui/list-filter.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 专班赋权（2026-10-25 IA 62→45）：自支书台「活动管理」整卡迁回本位——实现单一源仍是
//   `secretary/assign-tab.js::mountTaskforceProjectAuth`（本页只给落点宿主，不复制表单）。
import { mountTaskforceProjectAuth } from '../secretary/assign-tab.js?v=20261120a';
// Task 6：本台「专班管理」是对象所属工作台 ⇒ locate（同页面板 + 「打开完整页」）。
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
// 私有状态（随模块自持，不污染入口）

let _authDeepLinkConsumed = false;

/**
 * 专班赋权深链定位（2026-10-25 IA 62→45）：旧待办 `#tf-auth-panel` 已改签到本页。
 * 口径：`?filter=auth`（或旧锚点 `#tf-auth-panel`）→ 滚到赋权块并闪烁；`projectId` 预选目标专班。
 * 一次性消费（模块级标记）：本页后续重渲染/筛选不再重复滚动。
 */
function _consumeAuthDeepLink(ctx = {}) {
  if (_authDeepLinkConsumed) return;
  let params;
  try { params = new URLSearchParams(location.search); } catch (_) { params = new URLSearchParams(''); }
  // 壳会把 `?filter=` 收进 ctx.navTarget 并从 URL 清掉 ⇒ 优先读 ctx。
  const filter = ctx?.navTarget?.filter || params.get('filter') || '';
  if (filter !== 'auth' && location.hash !== '#tf-auth-panel') return;
  _authDeepLinkConsumed = true;
  const host = document.getElementById('tf-auth-host');
  const projectId = params.get('projectId') || '';
  const select = document.getElementById('tf-project-select');
  if (select && projectId && [...select.options].some((o) => o.value === projectId)) {
    select.value = projectId;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (host) {
    // Task 6：赋权区改为折叠置后 —— 深链命中时先展开父级 `<details>`，否则滚动 / 闪烁无效。
    const details = host.closest('details');
    if (details) details.open = true;
    smoothScroll(host, { block: 'center' });
    flashHighlight(host);
  }
}

/**
 * 「只看我参与的」判据**单一源**（2026-10-20 IA 修复批次 A04）。
 * 原 `tf-view`（知情查看）页撤页后，其对象级集合口径并入本页，**不另写第二份**：
 *   ① 本人是成员（`workgroupMembers` 中 status !== 'removed'）；
 *   ② 本人被授权（`workgroupGrants` status === 'active'）；
 *   ③ 本人是 manager / initiator。
 * 组织委员在本台有写权，故该筛选只收窄展示集合，不改任何写入口。
 */
function _isMyTaskforce(tf, personId) {
  if (!tf || !personId) return false;
  if (tf.manager === personId || tf.initiator === personId) return true;
  const workgroupId = tf.workgroupId || `wg-taskforce-${tf.id}`;
  const isMember = (mockDB.workgroupMembers || []).some((row) =>
    row && row.workgroupId === workgroupId && row.personId === personId && row.status !== 'removed');
  if (isMember) return true;
  return (mockDB.workgroupGrants || []).some((grant) =>
    grant && grant.workgroupId === workgroupId && grant.personId === personId && grant.status === 'active');
}

export function renderContent(ctx) {
  const container = document.getElementById('org-tab-content');
  if (!container) return;

  const { accent, accentBorder } = ctx;
  const pending = ctx.pending || [];
  const recruiting = ctx.recruiting || [];
  const active = ctx.active || [];

  // 附录⑩ B批（R3-1/R3-2）：状态词对齐「支委会表决」语义——pending_review=待支委会表决；
  // 已完结桶含 completed / archived / dissolved（解散表决通过后置 dissolved，见服务层 applyCommitteeDecision）
  const statusLabel = { pending_review: '待支委会表决', recruiting: '招募中', active: '运行中', completed: '已完结', archived: '已归档', dissolved: '已解散', draft: '草稿' };

  // 获取已完结专班（含 completed / archived 归档 / dissolved 表决通过解散），T223 新者在前
  const completed = TaskForceRecordStore.getAll()
    .filter(t => TASKFORCE_TERMINAL_STATUSES.includes(t.status))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  container.innerHTML = `
    <!-- 2026-10-31 支书补充：页头「标题在左、视图页签组在右」同行。
         Task 6（2026-11-01 页签密度）：视图切换与筛选条一并挂到「专班清单」卡头。 -->
    ${renderTabHeader({
      title: '专班管理',
      description: '专班工作组与报名总表；成员产出与复核在同页。',
    })}
    <!-- Task 6：看板与报名总表合并为「一卡两视图」（互斥显隐，不重绘）；筛选条挂卡头。 -->
    <section class="card rounded-xl p-0 overflow-hidden mb-4" id="org-tf-list-card" aria-labelledby="org-tf-list-title">
      <div class="px-4 pt-4">
        ${renderCardHeader({
          title: '专班清单',
          titleId: 'org-tf-list-title',
          actions: `<div class="flex items-center gap-2" id="org-tf-view-btns" role="group" aria-label="专班工作视图">
            <button type="button" class="btn-tab org-tf-view-btn px-3 py-1.5 text-xs font-medium [color:var(--app-accent-soft-text)]" data-view="workgroups" aria-pressed="true">专班工作组</button>
            <button type="button" class="btn-tab org-tf-view-btn px-3 py-1.5 text-xs font-medium" data-view="matrix" aria-pressed="false">报名总表</button>
          </div>`,
        })}
        <!-- P3 四段：范围（只看我参与的）→ 检索；分面 / 重置为空段（不输出空行）。
             A04：原「知情查看」页的对象级只读集合并入本页；默认关闭，不改变原有看板口径。 -->
        <div class="lf-bar pb-3" id="org-tf-search-bar">
          <div class="lf-bar__row" data-seg="scope">
            <label class="inline-flex items-center gap-2 text-xs text-gray-600" for="org-tf-only-mine">
              <input id="org-tf-only-mine" type="checkbox" class="accent-[var(--app-accent)]">
              <span>只看我参与的</span>
            </label>
          </div>
          <div class="lf-bar__row" data-seg="search">
            ${textInput({ id: 'org-tf-search', placeholder: '搜索专班名称或任务...', className: 'lf-kw' })}
          </div>
        </div>
      </div>
      <div class="px-4 pb-4">
        <div id="org-tf-kanban"></div>
        <div id="org-tf-matrix-area" class="hidden">
          <!-- R3-14：工具行只留一个转置开关（按人 ⇄ 按项目），不再与页级视图钮平级铺两个按钮 -->
          <div class="flex items-center gap-2 mb-3" id="org-tf-mode-btns">
            <button type="button" id="org-tf-mode-toggle" class="btn-outline px-3 py-1.5 text-xs font-medium" data-mode-toggle aria-pressed="false" aria-label="切换报名总表视角">按项目</button>
          </div>
          <div id="org-tf-signup-matrix"></div>
        </div>
      </div>
    </section>
    <!-- Task 6：详情改为右侧抽屉（默认隐藏，不占清单流；关闭＝关闭按钮 / Esc）。 -->
    <aside id="tf-detail-panel" hidden role="dialog" aria-modal="false" aria-labelledby="tf-detail-title" tabindex="-1" style="position:fixed;top:0;right:0;bottom:0;z-index:400;width:min(560px,100vw);overflow-y:auto;background:var(--surface-card);border-left:1px solid var(--neutral-200);box-shadow:-8px 0 24px rgba(0,0,0,0.12);padding:20px;"></aside>
    <!-- 项目赋权 · 专班（2026-10-25 IA 62→45）：本位承接支书台移出的情景③；宿主编排单一源见上方 import。
         Task 6：低频动作折叠置后，默认收起。 -->
    <details id="tf-auth-block" class="card rounded-xl p-0 overflow-hidden mt-4">
      <summary class="px-4 py-3 font-title-cn text-sm font-bold cursor-pointer select-none tint-section tint-section--head" data-tone="neutral">赋权记录（专班组织者 / 深度参与者）</summary>
      <div id="tf-auth-host" class="p-4"></div>
    </details>
  `;

  // 专班赋权（本位）：挂载后按深链 `?filter=auth[&projectId=]` / `#tf-auth-panel` 定位一次（不重复打扰）。
  mountTaskforceProjectAuth(document.getElementById('tf-auth-host'));
  _consumeAuthDeepLink(ctx);

  // Task 6：抽屉的关闭路径 —— Esc（Esc 有浮窗时让浮窗先处理）。
  _bindTfDrawerEsc();
  resetTfDetailState();

  function renderKanban() {
    const kb = document.getElementById('org-tf-kanban');
    if (!kb) return;
    // 详情锚定后 `#tf-detail-panel` 会紧贴被点卡片（位于看板内）；看板整体重建前先移出，
    // 避免搜索/筛选把已打开的详情面板一并覆盖（2026-10-18 Task 14）。
    // Task 6：详情是「清单」之后的独立块，移出时落到清单卡之后（不再排到赋权记录之后）。
    const openPanel = document.getElementById('tf-detail-panel');
    if (openPanel && kb.contains(openPanel)) {
      const listCard = document.getElementById('org-tf-list-card');
      if (listCard) listCard.insertAdjacentElement('afterend', openPanel);
      else container.appendChild(openPanel);
    }
    const q = (document.getElementById('org-tf-search')?.value || '').trim().toLowerCase();
    // A04：原「知情查看」对象级集合＝本人成员 / 受权 / 负责人或发起人；筛选默认关闭（不改变原口径）。
    const onlyMine = !!document.getElementById('org-tf-only-mine')?.checked;
    const meId = AuthStore.getCurrentUser()?.personId || AuthStore.getCurrentUser()?.id || '';
    const inScope = (list) => (onlyMine ? list.filter((t) => _isMyTaskforce(t, meId)) : list);
    const pendingScope = inScope(pending);
    const recruitingScope = inScope(recruiting);
    const activeScope = inScope(active);
    const completedScope = inScope(completed);
    const fp = q ? pendingScope.filter(t => (t.name || '').toLowerCase().includes(q) || (t.task || '').toLowerCase().includes(q)) : pendingScope;
    const fr = q ? recruitingScope.filter(t => (t.name || '').toLowerCase().includes(q) || (t.task || '').toLowerCase().includes(q)) : recruitingScope;
    const fa = q ? activeScope.filter(t => (t.name || '').toLowerCase().includes(q) || (t.task || '').toLowerCase().includes(q)) : activeScope;
    const fc = q ? completedScope.filter(t => (t.name || '').toLowerCase().includes(q) || (t.task || '').toLowerCase().includes(q)) : completedScope;
    // 过拟合修正（2026-09-13 支书裁定「专班只是工作的一部分」）：专班＝本支部自创工作方法
    //（workflow/blocks/manifests.js: provenance='branch-custom'），看板**空分桶不保留常驻占位卡**
    //（原三桶恒渲染、空桶显「暂无…专班」并撑 min-h-[120px]）。改为只渲染**有内容**的分桶，列数随桶数自适应。
    const BUCKETS = [
      { key: 'pending', title: '待支委会表决', list: fp, tone: 'purple' },
      { key: 'recruiting', title: '招募中', list: fr, tone: 'amber' },
      { key: 'active', title: '运行中', list: fa, tone: 'green' },
    ].filter((b) => b.list.length > 0);
    const colsClass = BUCKETS.length >= 3 ? 'md:grid-cols-3' : BUCKETS.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-1';
    const emptyAll = BUCKETS.length === 0 && fc.length === 0;
    kb.innerHTML = `
      ${BUCKETS.length ? `<div class="grid grid-cols-1 ${colsClass} gap-4 mb-4">
        ${BUCKETS.map((b) => `
        <div class="card rounded-xl p-0 overflow-hidden">
          <div class="px-4 py-3 font-title-cn text-sm font-bold tint-section tint-section--head" data-tone="${b.tone}">${b.title} (${b.list.length})</div>
          <div class="p-3" id="tf-bucket-${b.key}"></div>
        </div>`).join('')}
      </div>` : ''}
      ${fc.length > 0 ? `
      <details class="card rounded-xl p-0 overflow-hidden">
        <summary class="px-4 py-3 font-title-cn text-sm font-bold cursor-pointer select-none tint-section tint-section--head" data-tone="neutral">已完结 (${fc.length})</summary>
        <div class="p-3" id="tf-bucket-completed"></div>
      </details>` : ''}
      ${emptyAll ? (onlyMine
        ? `${emptyStateHtml({
          variant: 'panel',
          text: '暂无我参与的专班',
          actionHtml: '<button type="button" class="btn-outline text-xs px-3 py-1.5" data-tf-show-all>查看全部</button>',
        })}`
        : emptyStateHtml({ text: '暂无专班', variant: 'panel' })) : ''}
    `;

    kb.querySelector('[data-tf-show-all]')?.addEventListener('click', () => {
      const onlyMineEl = document.getElementById('org-tf-only-mine');
      if (onlyMineEl) onlyMineEl.checked = false;
      renderKanban();
    });

    // 各桶各接一个引擎实例：keyword null + facets [] → 引擎不渲染检索条，只出分页
    //（≤8 条不出翻页控件，三桶观感与卡片 HTML 零改动；行内状态按钮/整卡点击改事件委托，挂各桶宿主）
    const bucketDefs = [
      ...BUCKETS.map((b) => ({ id: `tf-bucket-${b.key}`, stateKey: `org-taskforce-bucket-${b.key}`, rows: b.list, emptyMessage: `暂无${b.title}专班` })),
      ...(fc.length > 0 ? [{ id: 'tf-bucket-completed', stateKey: 'org-taskforce-bucket-completed', rows: fc, emptyMessage: '暂无已完结专班' }] : []),
    ];
    bucketDefs.forEach(({ id, stateKey, rows, emptyMessage }) => {
      const host = kb.querySelector(`#${id}`);
      if (!host) return;
      renderFilteredList(host, {
        stateKey,
        rows,
        keyword: null,
        facets: [],
        countUnit: '个',
        listClass: 'space-y-3',
        emptyMessage,
        rowHtml: (t) => _renderTfCard(t, statusLabel),
      });
      bindCardClicks(host);
      bindStatusButtons(host);
    });
  }

  document.getElementById('org-tf-search')?.addEventListener('input', renderKanban);
  document.getElementById('org-tf-only-mine')?.addEventListener('change', renderKanban);
  renderKanban();

  // A04：组织入口的 ?taskforceId= 深链经 ctx.highlightTfId 落到本页（原「知情查看」已撤页）。
  if (ctx?.highlightTfId) _focusTaskforce(ctx.highlightTfId, { accent, accentBorder });

  // ── 报名总表（批次 39 · 2026-09-14）：人×专班宽表，与看板并列的**新增**子视图 ──
  //  人维＝支部成员（沿用组织台成员名册口径：PersonStore.getMembers() 取 branchId 非空者，同 roster/talent tab）；
  //  项目维＝专班（getAll() 按 createdAt 倒序传入，列先后＝新旧）；
  //  值＝该人在该专班的报名记录（SignupStore.getAll()，键 sourceType/sourceId/personId）。
  //  表格/横向滚动/首列吸附/列上限展开/人维分页一律由 renderRelationMatrix 单一源产出（本处不自造矩阵标记）。
  let matrixMode = 'byPerson'; // byPerson（行=人，列=专班）| byItem（行=专班，列=人）——互为转置，仅换视角
  function renderSignupMatrix() {
    const host = document.getElementById('org-tf-signup-matrix');
    if (!host) return;
    const persons = PersonStore.getMembers()
      .filter(p => p.branchId !== null && p.branchId !== undefined)
      .map(p => ({ id: p.id, name: p.name }));
    const tfList = TaskForceRecordStore.getAll()
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const signups = SignupStore.getAll();
    renderRelationMatrix(host, {
      stateKey: 'org-taskforce-signup-matrix',
      mode: matrixMode,
      persons,
      items: tfList.map(t => ({ id: t.id, title: t.name, sub: statusLabel[t.status] || '' })),
      cell: (personId, tfId) => {
        // 同一 (专班, 人) 可存在多条历史报名（拒绝/取消后可再报），取 createdAt 最新一条为准
        const rec = signups
          .filter(s => s.sourceType === 'taskforce' && s.sourceId === tfId && s.personId === personId)
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
        if (!rec) return null; // 无报名 → 组件渲染灰色「—」
        const variant = rec.status === SignupStatus.APPROVED ? 'success'
          : rec.status === SignupStatus.PENDING ? 'warning'
            : rec.status === SignupStatus.REJECTED ? 'danger' : 'neutral';
        return `<span class="inline-flex flex-col items-center gap-0.5">${badgeHtml(SIGNUP_STATUS_LABELS[rec.status] || rec.status, variant)}<span class="text-[11px] text-gray-500">${esc(SIGNUP_ROLE_LABELS[rec.role] || rec.role || '')}</span></span>`;
      },
      personLabel: '成员',
      itemLabel: '专班',
      // colLimit 不传＝组件缺省 6（MATRIX_COL_LIMIT）：专班会随年份无限累积，列必须封顶；
      // 「显示全部 N 项 / 只看最近 6 项」展开钮由组件自带
      emptyText: '暂无报名记录',
      hintText: '最近 6 个',
    });
  }

  // 子视图切换：「看板」（缺省，现有看板 DOM 只做显隐、不重绘 → 行为/外观不变）|「报名总表」
  const kbViewEl = document.getElementById('org-tf-kanban');
  const searchBarEl = document.getElementById('org-tf-search-bar');
  const matrixAreaEl = document.getElementById('org-tf-matrix-area');
  const viewBtnsEl = document.getElementById('org-tf-view-btns');
  viewBtnsEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.org-tf-view-btn');
    if (!btn) return;
    // 激活态＝主题浅底+主题色字/边框（沿用考勤矩阵/考察总表既有写法）
    viewBtnsEl.querySelectorAll('.org-tf-view-btn').forEach(b => {
      const on = b === btn;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('bg-[var(--app-accent-soft-bg)]', on);
      b.classList.toggle('border-[var(--app-accent)]', on);
      b.classList.toggle('[color:var(--app-accent-soft-text)]', on);
      b.classList.toggle('bg-white', !on);
      b.classList.toggle('border-neutral-200', !on);
      b.classList.toggle('text-gray-600', !on);
    });
    const view = btn.dataset.view;
    const isWorkgroups = view === 'workgroups';
    const isMatrix = view === 'matrix';
    kbViewEl?.classList.toggle('hidden', !isWorkgroups);
    // 检索条只服务工作组看板；宽表自带查询维度。
    searchBarEl?.classList.toggle('hidden', !isWorkgroups);
    matrixAreaEl?.classList.toggle('hidden', !isMatrix);
    if (isMatrix) renderSignupMatrix();
  });
  const modeBtnsEl = document.getElementById('org-tf-mode-btns');
  modeBtnsEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode-toggle]');
    if (!btn) return;
    matrixMode = matrixMode === 'byPerson' ? 'byItem' : 'byPerson';
    // 单开关：按钮文字＝切换后的目标视角；aria-pressed 表示是否已转置（行＝项目）
    btn.textContent = matrixMode === 'byItem' ? '按人' : '按项目';
    btn.setAttribute('aria-pressed', matrixMode === 'byItem' ? 'true' : 'false');
    renderSignupMatrix();
  });

  // ── 招募状态流转按钮事件委托（仅 recruiting → active；运行中工作组统一走语义收尾） ──
  function bindStatusButtons(host) {
    host.addEventListener('click', async (e) => {
      // 启动专班：recruiting → active
      const startBtn = e.target.closest('.tf-start-btn');
      if (startBtn) {
        const tfId = startBtn.dataset.tfId;
        const tf = TaskForceRecordStore.getAll().find(r => r.id === tfId);
        if (!tf || tf.status !== 'recruiting') return;
        const confirmed = await confirmDanger({ id: 'taskforce-start', title: '启动专班', bodyHtml: `<p class="text-sm text-gray-700">启动专班「${escHtml(tf.name)}」。<br>影响：状态由「招募中」转为「运行中」，报名入口关闭，成员进入执行。` + '<br><b>不可恢复</b>：启动后不能退回「招募中」。' + '</p>', confirmLabel: '启动' });
        if (!confirmed) return;
        const updated = TaskForceRecordStore.updateStatus(tf.id, 'active');
        if (updated) {
          showToast('success', `专班「${tf.name}」已启动`);
          setState({});
        } else {
          showToast('error', '启动失败，状态流转不合法');
        }
        return;
      }
      // 撤销/删除专班（B6③ 2026-09-12：文案改「撤销并删除」+ 二次确认 + 软删除留痕）
      // 覆盖状态：recruiting（撤销招募）/ pending_review（待支委会表决撤销）/ draft（未通过草稿删除）
      const deleteBtn = e.target.closest('.tf-delete-btn');
      if (deleteBtn) {
        const tfId = deleteBtn.dataset.tfId;
        const tf = TaskForceRecordStore.getAll().find(r => r.id === tfId);
        if (!tf) return;
        if (tf.status !== 'recruiting' && tf.status !== 'pending_review' && tf.status !== 'draft') return;
        // 撤销/删除不可恢复：影响与「不可恢复」写进同一确认面（不再连弹两次原生确认）
        const confirmed = await confirmDanger({
          id: 'taskforce-remove',
          title: `撤销并删除专班「${tf.name}」`,
          bodyHtml: `<p class="text-sm text-gray-700">影响：该专班及其关联报名 / 待办从工作区移除（保留删除留痕${tf.status === 'pending_review' ? '；仍在待支委会表决的申请一并撤回' : ''}）。<br><b>不可恢复</b>。</p>`,
          confirmLabel: '撤销并删除',
        });
        if (!confirmed) return;
        TaskForceRecordStore.softRemove(tfId, { by: AuthStore.getCurrentUser()?.personId || '' });
        // 清理关联报名（统一走 SignupStore 写口——2026-10-02 批次 343 `D-744` D 档：
        //   原先在此直接改 `SignupStore._signups` 私有字段 ＋ 手写 `mockDB.signups` ＋ `persist()`，
        //   绕过了其 `_saveSignups` 的 `bumpToken('signup')` ⇒ 报名域缓存不失效）
        SignupStore.deleteBySource('taskforce', tfId);
        TodoStore.deleteBySource(TodoSourceType.TASKFORCE, tfId);
        persist();
        showToast('success', `专班「${tf.name}」已撤销并删除（保留删除留痕）`);
        setState({});
        return;
      }
      // D-868：历史专班承办方待补 → 就地补选（一次性，补选后锁死）
      const scopeFillBtn = e.target.closest('.tf-scope-fill-btn');
      if (scopeFillBtn) {
        const tfId = scopeFillBtn.dataset.tfId;
        const tf = TaskForceRecordStore.getAll().find(r => r.id === tfId);
        if (tf) _openTaskforceScopeFill(tf, ctx);
        return;
      }
      // 附录⑩ B批（R3-1）：被驳回专班（draft，表决未通过退回草稿）→ 修改后重新报送支委会表决
      // （组织侧无编辑表单，最小合理改法=清理表决痕迹后重新报送；内容修改可先删除重建）
      const resubmitBtn = e.target.closest('.tf-resubmit-btn');
      if (resubmitBtn) {
        const tfId = resubmitBtn.dataset.tfId;
        const tf = TaskForceRecordStore.getAll().find(r => r.id === tfId);
        if (!tf || tf.status !== 'draft') return;
        if (tf.committeeRequest && tf.committeeRequest.status === 'pending') { showToast('info', '该专班已报送支委会表决，等待审议'); return; }
        const currentUserId = AuthStore.getCurrentUser()?.personId || '';
        const confirmed = await confirmDanger({ id: 'taskforce-resubmit', title: '重新报送支委会表决', bodyHtml: `<p class="text-sm text-gray-700">重新报送专班「${escHtml(tf.name)}」。<br>影响：本专班再次进入支委会表决（kind=发起），表决通过前不启动。` + '<br><b>不可恢复</b>：报送之后不能撤回，结果由支委会记录。' + '</p>', confirmLabel: '重新报送' });
        if (!confirmed) return;
        const updated = TaskForceRecordStore.submitForCommittee(tf.id, { kind: 'initiate', by: currentUserId, note: '表决未通过退回草稿后，修改重新报送' });
        if (!updated) { showToast('error', '重新报送失败，专班记录不存在或状态不允许'); return; }
        showToast('success', `专班「${tf.name}」已重新报送支委会表决`);
        setState({});
      }
    }, true);
  }

  // 整卡点击跳详情：事件委托挂各桶宿主（引擎翻页/筛选会重绘行）；
  // 捕获阶段 + 按钮守卫：行内状态按钮自带 inline stopPropagation，冒泡阶段拦不到宿主。
  function bindCardClicks(host) {
    bindTfCardClicks(host, (tfId, card) => _openTfDetail(tfId, { accent, accentBorder }, card));
  }
}

/**
 * A04：`?taskforceId=` 定位（替代已撤的「知情查看」页）。
 * 复用现有 `.tf-store-card[data-tf-id]` 锚点：卡片可能在「已完结」折叠区内，先展开 details；
 * 详情面板未打开时才调用 `_openTfDetail`，避免与入口 `onNavTarget` 的轮询点击重复重建。
 */
function _focusTaskforce(tfId, ctx) {
  let attempts = 0;
  const locate = () => {
    const card = document.querySelector(`.tf-store-card[data-tf-id="${tfId}"]`);
    if (!card) {
      if (attempts++ < 20) { setTimeout(locate, 200); return; }
      // Task 6：约 4 秒（20 × 200ms）仍定位不到 → 可见提示，不再静默（深链可能指向已删除/他支部专班）。
      showToast('info', '未找到该专班（可能已删除、已解散或不在本支部）；请刷新列表后重试');
      return;
    }
    const details = card.closest('details');
    if (details) details.open = true;
    if (getTfOpenId() !== tfId) _openTfDetail(tfId, ctx, card);
    else card.setAttribute('aria-current', 'true');
    flashHighlight(card);
    smoothScroll(card, { block: 'center' });
  };
  setTimeout(locate, 0);
}


// ── S4 批次 667：拆分模块的消费面（导入面不变，页面装配仍只 import 本件）──
import { getTfOpenId } from './taskforce-tab-core.js?v=20261120a';
import { _openTfDetail, _bindTfDrawerEsc, resetTfDetailState } from './taskforce-tab-drawer.js?v=20261120a';
import { _renderTfCard, bindTfCardClicks } from './taskforce-tab-cards.js?v=20261120a';
import { _openTaskforceScopeFill, setTaskforceRefresh } from './taskforce-tab-recruit.js?v=20261120a';

// 承办方补选完成后整页刷新（保持既有「补选即见结果」行为）
setTaskforceRefresh(renderContent);

export { openRecruitForm } from './taskforce-tab-recruit.js?v=20261120a';
