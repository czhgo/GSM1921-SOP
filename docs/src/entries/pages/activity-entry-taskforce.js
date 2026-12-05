// role: [工程师]+[AI]
// entries/pages/activity-entry-taskforce.js — 专班详情渲染（S4 批次 670 自 activity-entry.js 切出）

// role: [工程师]+[AI]
// activity-entry.js — 活动/专班统一详情页入口（T233 报名渠道）
//  URL 前缀分流：act-* 渲染活动详情，tf-* 渲染专班详情。
//  报名区仅在「可报名」时展示（活动 published/ongoing 且日期未过、专班 recruiting 且未截止）。
import { renderSidebar } from '../../components/shell/sidebar.js?v=20261120a';
import { renderHeader } from '../../components/shell/header.js?v=20261120a';
import { BranchService } from '../../services/core/runtime.js?v=20261120a';
import { mockDB, isTaskforceTerminalStatus, SourceType, PARTICIPATION_LEVEL_LABELS } from '../../core/domain/domain.js?v=20261120a';
// A02：正式会议应到名单读取口径——冻结快照优先，未冻结按 roster 现算（不再读 act.assignments）
// 批次 540 波次 4：收口 stepper 读本场考勤记录（与材料页同一份 `loadAttendanceRecords`）。
import { loadAttendanceRosterSnapshots, loadAttendanceRecords } from '../../services/activity/attendance.js?v=20261120a';
import { getMeetingRosterIds } from '../../services/member/roster.js?v=20261120a';
// A04：专班「工作考察」按稳定父键 workgroupId 读 inspection 记录（不再按名称匹配复盘）
import { getRecordsBySource } from '../../services/activity/inspection.js?v=20261120a';
import { TaskForceRecordStore } from '../../services/activity/taskforce.js?v=20261120a';
import { legacyParticipantAssignmentRows, workgroupMembers } from '../../services/activity/workgroup-members.js?v=20261120a';
import { NoticeStore } from '../../services/governance/notice.js?v=20261120a';
import { SignupStore, canCloseActivitySignup, closeActivitySignup, SignupStatus } from '../../services/activity/signup.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { getPersonById } from '../../services/member/person.js?v=20261120a';
// 品牌认定（2026-09-21 批次 132 · 支书口径二「支委/党小组组长均可以提案，支委会通过后确定」）：
// 判据与写口单一源 = services/activity/activity.js；本页**不再有「点一下即认定」**（提案 / 撤回 / 取消认定三种动作）。
import { canProposeBrand, brandProposalOf, proposeBrandDesignation, withdrawBrandProposal, revokeBrandDesignation } from '../../services/activity/activity.js?v=20261120a';
// 转交组织者（SOP-G-2-② · 2026-10-01 批次 327 · 支书裁「乙：直接转交 ＋ 留痕」）：
//   母本《常见工作场景快速指南》`:125`「组织者退出需经支委会确定好接手的组织者并负责地完成工作交接
//   后方可退出」；可发起＝支书 / 副支书 / 组织委员 / **该场现任组织者本人**。判据与写口单一源＝
//   `components/governance/panels/organizer-transfer.js`（本页只挂入口）。
import { canTransferOrganizer, openOrganizerTransfer, organizerOf } from '../../components/governance/panels/organizer-transfer.js?v=20261120a';
// 追加复盘要求（2026-09-21 批次 135 · 裁定二「按推荐档落」）：支委会可额外要求本场组织者完成复盘；
// 判据与写口单一源 = services/activity/activity.js；另有「交回状态」须读该场复盘记录（services/governance/review.js）。
import { reviewRequestOf, isReviewReturned, isReviewRequestEligibleActivity, requestOrganizerReview, withdrawReviewRequest } from '../../services/activity/activity.js?v=20261120a';
import { loadActivityReviews } from '../../services/governance/review.js?v=20261120a';
import { getBasePath, escHtml as esc, showToast, describeWriteError, smoothScroll, fmtLocalDate } from '../../core/base/utils.js?v=20261120a';
import { pageHref } from '../../core/base/page-url.js?v=20261120a';
import { getActivityTypeColors, usesFormalMeetingRoster, SECRETARY_AND_DEPUTY_ROLES, isPartyGroupLeaderRole, isActivityLive } from '../../core/domain/constants.js?v=20261120a';
import { getAppState } from '../../core/base/state.js?v=20261120a';
import { badgeHtml } from '../../components/ui/badges.js?v=20261120a';
// 待批活动的可见性单一源（2026-09-22 批次 151 · 支书裁定「只支委层可见」）：详情页**直按 id 打开**也要守同一判据
// （列表里不出现、但链接/历史记录可直达 ⇒ 只靠列表过滤不够）。
import { isActivityVisibleTo, canRevealActivityMemberNames } from '../../services/core/visibility.js?v=20261120a';
// 活动生命周期展示态单一源（2026-09-13 收敛）：徽章/文案不得本地另写一套中文状态映射
import { activityLifecycleBadgeHtml } from '../../components/record/inspector.js?v=20261120a';
import { enhanceSelects } from '../../components/ui/custom-select.js?v=20261120a';
import { canSignup as _canSignup, renderSignupSection, renderSignupList, bindSignupEvents, roleLabel } from '../../components/governance/panels/signup-panel.js?v=20261120a';
// 工作分工（`assignments` 表 · 2026-10-03 批次 359 · `D-750` 续答「全 CRUD」）：落点＝**活动详情页新增一块**；
//   ⚠ 与活动内联的「参与人员」（`act.assignments`＝**项目角色数组**）**不是同一份数据**；术语用「项目分工 / 事上见」，
//   **不得**称「常备性分工」（支书明令禁用）。判据与写口单一源＝`services/activity/work-assignment.js`。
import { canManageWorkAssignments, listWorkAssignments, createWorkAssignment, updateWorkAssignment, removeWorkAssignment, WORK_ASSIGNMENT_STATUS, WORK_ASSIGNMENT_STATUS_LABELS } from '../../services/activity/work-assignment.js?v=20261120a';
// 选人载体单一源（`DESIGN_SYSTEM §4.13` · `filter-row::S9`）：**「选名单成员」一律 PersonPicker**，
//   **不得**用自建 `<select>` 罗列人名（`S9` 只放行「任命 / 指派到人」四处例外、且明禁新代码长出第 5 处）——
//   本块「负责人」属「选名单成员」⇒ 走 PersonPicker（唯一出口 `components/governance/pickers/pickers.js`）。
import { PersonPicker } from '../../components/governance/pickers/pickers.js?v=20261120a';
import { renderShareButtonHtml, bindShareButton } from '../../components/shell/share-button.js?v=20261120a';
import { renderVoteWidget } from '../../components/governance/panels/vote-widget.js?v=20261120a';
import { fetchVotes } from '../../services/activity/committee-vote.js?v=20261120a';
// 表态权判据单一源（2026-09-30 批次 304）：本页此前**内联**判过一遍 `voterIds.includes(me)`，
//   与 inspector.js 的 `isCommittee` 角色门形成两种口径；现统一消费 `isVoterOf`（角色无关）。
import { isVoterOf } from '../../services/activity/vote-config.js?v=20261120a';
// SOP-B-2（批次 83）：本页必须先 hydrate API 数据源再渲染——见 _hydrateData 注释
import { hydrateDataSource, notifyDataLoaded } from '../../data/data-adapter.js?v=20261120a';
// Task 6：详情页门（跨支部拒绝）+ 已归档只读。判定单一源 = core/domain/object-route.js。
import { canViewObjectDetail, objectDetailHref } from '../../core/domain/object-route.js?v=20261120a';
import { getBranchIdOfPerson, getBranchById } from '../../services/branch/branch.js?v=20261120a';
// 党委活动在支部侧（2026-11-08 批次 536 · Task 9）：院级标识 / 采用 / 副本版本提示 / 手动同步 / 强调通知。
// 判据与语义端点组装单一源＝services/activity/committee-activity.js（服务端仍复算一次）。
import {
  isCommitteeActivity, isCommitteeCopy, canAdopt, canManageCopy, copyForBranch, sourceOf, targetsBranch,
  isSourceOutdated, adoptActivity, syncFromSource, sendEmphasisNotice, emphasisCooldownMs,
} from '../../services/activity/committee-activity.js?v=20261120a';
import { textField, textareaField } from '../../components/ui/forms.js?v=20261120a';
import { ApiAdapter } from '../../data/adapters/api-adapter.js?v=20261120a';
// 批次 123：「关闭报名」后按批次 49「存好了才报成功」同一口径——先结算在途落库再刷新；
// R11 P0-03：关闭报名用**动作作用域**结算，只等本动作自己的写
import { beginWriteScope, endWriteScope } from '../../core/session/pending-writes.js?v=20261120a';
import { getAdapter } from '../../data/data-adapter.js?v=20261120a';
import { renderWorkgroupMemberEditor, bindWorkgroupMemberEditor } from '../../components/governance/panels/workgroup-member-editor.js?v=20261120a';
import { openModal, closeModal, confirmDanger, confirmAction } from '../../components/ui/modal.js?v=20261120a';
import { openFormModal } from '../../components/ui/modal-form.js?v=20261120a';
// 汇报汇总（批次 500 · B-499-2）：活动 / 专班上下文按工作组汇总；渲染复用汇报收件箱，不另造第二套。
import { IssueStore } from '../../services/governance/issues.js?v=20261120a';
import { renderReportInboxHtml, bindReportInbox, filterReportsByScope } from '../../components/record/reporting.js?v=20261120a';

import { emptyStateHtml } from '../../components/ui/empty-state.js?v=20261120a';
import { renderCardHeader, renderSectionHeader } from '../../components/shell/page-frame.js?v=20261120a';
import { cardEl, currentUser, myId, selectedBranchId } from './activity-entry-context.js?v=20261120a';
import { statusBadge } from './activity-entry-widgets.js?v=20261120a';

export async function renderTaskforce(tf) {
  if (!cardEl) return;
  const allMemberRows = Array.isArray(tf.members) ? tf.members : [];
  const legacyRows = legacyParticipantAssignmentRows(allMemberRows);
  const workgroupId = tf.workgroupId || `wg-taskforce-${tf.id}`;
  const workgroup = mockDB.workgroups.find((row) => row.id === workgroupId) || null;
  // Task 6：跨支部直开专班详情 → 同一门（党委/组织员放行）。
  const viewerWithBranch = currentUser
    ? { ...currentUser, branchId: currentUser.branchId || getBranchIdOfPerson(currentUser.personId) }
    : null;
  if (!canViewObjectDetail({ type: 'taskforce', obj: { id: tf.id, branchId: tf.branchId || workgroup?.branchId }, viewer: viewerWithBranch })) {
    cardEl.innerHTML = '<p class="text-sm text-gray-500 text-center py-12">无权查看该对象</p>';
    return;
  }
  const canRevealMemberNames = canRevealActivityMemberNames({ ...tf, branchId: tf.branchId || workgroup?.branchId }, currentUser, selectedBranchId);
  const initiatorName = tf.initiator
    ? (canRevealMemberNames ? (getPersonById(tf.initiator)?.name || tf.initiator) : '组织者 1 人')
    : '—';
  const isClosedTaskforce = isTaskforceTerminalStatus(tf.status);
  const storedMembers = mockDB.workgroupMembers.filter((row) => row.workgroupId === workgroupId && row.status !== 'removed');
  const members = storedMembers.length ? workgroupMembers(storedMembers) : workgroupMembers(allMemberRows);
  // 本工作组汇报汇总（批次 500 · B-499-2）：与活动详情同一读口与同一范围过滤；加载失败显示失败态（Task 7）。
  let reportsError = '';
  try {
    await IssueStore.loadAll();
  } catch (error) {
    console.warn('[activity-entry] 专班汇报数据加载失败：', error);
    reportsError = '加载失败，重试';
  }
  const isCommittee = !!currentUser && AuthStore.isCommissioner(currentUser.role);
  const reportInboxRole = currentUser?.role || 'participant';
  const visibleReports = IssueStore.getVisibleReports();
  const workgroupReports = filterReportsByScope(visibleReports, { workgroupId });
  const canViewWorkgroupReports = isCommittee
    || members.some((row) => row.personId === myId && row.role === 'organizer');
  const reportsSummaryHtml = canViewWorkgroupReports ? `
    <!-- 本工作组汇报汇总：复用汇报收件箱（reporting.js），按 workgroupId 过滤；可展开。 -->
    <details class="mt-4 border-t border-gray-100 pt-4" id="workgroup-reports-summary">
      <summary class="cursor-pointer select-none text-sm font-semibold text-gray-800">本工作组汇报汇总 <span class="tabular-nums text-gray-500">${workgroupReports.length}</span></summary>
      <!-- 2026-10-27 Task 5：先出 H3 再进汇报收件箱（其卡头是 H4），避免 H4 先于 H3。 -->
      ${renderCardHeader({ title: `汇报明细`, variant: 'panel' })}
      <div class="mt-2">
        ${renderReportInboxHtml({
          reports: visibleReports,
          scope: { workgroupId },
          title: '本工作组汇报',
          subtitle: reportsError ? '' : `${workgroupReports.length} 条待答复`,
          role: reportInboxRole,
          errorMsg: reportsError,
          emptyMsg: '本工作组暂无汇报 · 下一步：工作组组织者可在「我经办的反馈」发起汇报，或请成员就本事项汇报',
        })}
      </div>
    </details>` : '';
  const canManageMembers = !!workgroup && !isClosedTaskforce && (SECRETARY_AND_DEPUTY_ROLES.includes(currentUser?.role) || currentUser?.role === 'org-commissioner');
  let grants = [];
  let grantsLoaded = !canManageMembers;
  let grantsError = '';
  if (canManageMembers) {
    try { grants = await getAdapter().workgroups.grants.list(workgroupId); grantsLoaded = true; }
    catch (error) { grantsError = error?.message || '读取工作组授权失败'; }
  }
  let tasks = mockDB.workgroupTasks.filter((row) => row.workgroupId === workgroupId);
  let outputs = mockDB.workgroupOutputs.filter((row) => row.workgroupId === workgroupId);
  let workDataError = '';
  try {
    [tasks, outputs] = await Promise.all([
      TaskForceRecordStore.listWorkgroupTasks(tf.id),
      TaskForceRecordStore.listWorkgroupOutputs(tf.id),
    ]);
  } catch (error) {
    workDataError = error?.message || '任务与产出读取失败';
  }
  const taskStatus = { open: '待开始', in_progress: '进行中', completed: '已完成', cancelled: '已取消' };
  // D17：`accepted / archived` 没有迁移写口（产出写口只产 `submitted`）⇒ 不再展示不可达状态，
  //   历史行统一按「已登记」呈现（不伪造「已采纳 / 已归档」）。
  const outputStatus = { submitted: '已登记', pending: '待处理' };
  // A04：本栏语义是「工作考察」——按稳定父键 workgroupId 读 inspection 记录，
  //   不再按专班名称匹配复盘（名称可改名、可重名，不是判据）。
  const inspectionRecords = getRecordsBySource(SourceType.TASKFORCE, workgroupId);
  // A12：主要任务空态给写入口 / 明确补录落点（组织者 / 组织委员）。
  const canEditTaskforceTask = currentUser?.role === 'org-commissioner';
  const taskforceManageHref = `${getBasePath()}workspace/org.html?taskforceId=${encodeURIComponent(tf.id)}`;
  const taskEmptyActionHtml = canEditTaskforceTask
    ? `<a href="${taskforceManageHref}" class="text-accent">去组织台「专班管理」补录 →</a>`
    : '<span class="text-gray-500">组织委员可在组织台「专班管理」补录</span>';
  const taskEmptyHtml = `尚未登记主要任务 · ${taskEmptyActionHtml}`;

  cardEl.innerHTML = `
    <!-- 标题区 -->
    <div class="mb-5 pb-5 border-b border-gray-100">
      <div class="flex items-center gap-2 mb-2 flex-wrap">
        ${statusBadge(tf, 'tf')}
        <span class="tint-fill inline-flex items-center px-3 py-1 rounded-full text-xs font-medium" data-tone="purple">专班</span>
        <span class="ml-auto" title="对象编号 ${esc(tf.id)} · 复制本页链接">${renderShareButtonHtml()}</span>
      </div>
      <h2 class="font-title-cn text-xl font-bold text-gray-800 leading-snug">${esc(tf.name || '未命名专班')}</h2>
      <p class="text-sm text-gray-500 mt-1">${tf.task ? esc(tf.task) : taskEmptyHtml}</p>
    </div>

    <!-- 基本信息 -->
    <dl class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div class="rounded-xl bg-gray-50 px-4 py-3"><dt class="text-xs text-gray-500">发起人</dt><dd class="mt-1 text-sm font-medium text-gray-800">${esc(initiatorName)}</dd></div>
      <div class="rounded-xl bg-gray-50 px-4 py-3"><dt class="text-xs text-gray-500">创建时间</dt><dd class="mt-1 text-sm font-medium text-gray-800">${esc(tf.createdAt || '—')}</dd></div>
    </dl>

    ${reportsSummaryHtml}

    ${isClosedTaskforce ? '<p class="mb-2 text-xs text-gray-500">工作组已结束，成员与授权记录只读保留。</p>' : ''}
    ${canRevealMemberNames
      ? renderWorkgroupMemberEditor({ workgroupId, kind: 'taskforce', canEdit: canManageMembers && grantsLoaded, members, grants, legacyRows })
      : `<section class="mt-4 border-t border-gray-100 pt-4" aria-label="专班工作组成员数量">${renderCardHeader({ title: `工作组成员`, variant: 'panel' })}<p class="mt-1 text-xs text-gray-600">组织者 ${members.filter((row) => row.role === 'organizer').length} 人、深度参与者 ${members.filter((row) => row.role === 'deep').length} 人；专班成员仅登记工作分工，不纳入活动报名或考勤。</p><p class="mt-1 text-xs text-gray-500">当前无权查看人员名单。</p></section>`}
    ${grantsError ? `<p class="mt-2 text-xs text-red-700" role="status">${esc(grantsError)}。为避免覆盖现有授权，成员编辑暂不可用。</p>` : ''}

    <section class="mt-4 border-t border-gray-100 pt-4" aria-labelledby="taskforce-work-title">
      ${renderSectionHeader({ title: `登记任务（${tasks.length}）`, titleId: 'taskforce-work-title', level: 3 })}
      ${workDataError ? `<p class="mt-2 text-xs text-red-700" role="status">${esc(workDataError)}。下方仅显示当前缓存结果。</p>` : ''}
      ${tasks.length ? `<ul class="mt-2 space-y-2">${tasks.map((task) => `<li class="rounded-lg bg-gray-50 px-3 py-2">
        <div class="flex flex-wrap items-center gap-2"><span class="text-sm font-medium text-gray-800">${esc(task.title || task.name || '未命名任务')}</span><span class="rounded-full bg-white px-2 py-0.5 text-xs text-gray-600">${esc(taskStatus[task.status] || task.status || '未设状态')}</span></div>
        ${task.activityId ? `<p class="mt-1 text-xs text-gray-500">关联活动：${esc(mockDB.activities.find((row) => row.id === task.activityId)?.title || task.activityId)}</p>` : ''}
      </li>`).join('')}</ul>` : emptyStateHtml({ variant: 'inline', text: '暂无登记任务', actionHtml: taskEmptyActionHtml, className: 'mt-2' })}
    </section>
    <section class="mt-4 border-t border-gray-100 pt-4" aria-labelledby="taskforce-output-title">
      ${renderSectionHeader({ title: `工作产出（${outputs.length}）`, titleId: 'taskforce-output-title', level: 3 })}
      ${outputs.length ? `<ul class="mt-2 space-y-2">${outputs.map((output) => `<li class="rounded-lg bg-gray-50 px-3 py-2">
        <div class="flex flex-wrap items-center gap-2"><span class="text-sm font-medium text-gray-800">${esc(output.title || '未命名产出')}</span><span class="rounded-full bg-white px-2 py-0.5 text-xs text-gray-600">${esc(outputStatus[output.status] || '已登记')}</span></div>
        ${output.activityId ? `<p class="mt-1 text-xs text-gray-500">关联活动：${esc(mockDB.activities.find((row) => row.id === output.activityId)?.title || output.activityId)}</p>` : ''}
      </li>`).join('')}</ul>` : emptyStateHtml({ variant: 'inline', text: '暂无登记产出', className: 'mt-2' })}
    </section>
    <section class="mt-4 border-t border-gray-100 pt-4" aria-labelledby="taskforce-appraisal-title">
      ${renderSectionHeader({ title: `工作考察（${inspectionRecords.length}）`, titleId: 'taskforce-appraisal-title', level: 3 })}
      ${inspectionRecords.length ? `<ul class="mt-2 space-y-2">${inspectionRecords.map((record) => `
        <li class="rounded-lg bg-gray-50 px-3 py-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-medium text-gray-800">${esc(getPersonById(record.personId)?.name || record.personId)}</span>
            <span class="rounded-full bg-white px-2 py-0.5 text-xs text-gray-600">${esc(PARTICIPATION_LEVEL_LABELS[record.level] || record.level || record.role || '考察记录')}</span>
            <span class="rounded-full bg-white px-2 py-0.5 text-xs text-gray-500">${record.returnedBy ? '已打回' : (record.status === 'confirmed' ? '已确认' : '待确认')}</span>
          </div>
          ${record.content || record.role ? `<p class="mt-1 whitespace-pre-wrap text-body-sm text-gray-600">${esc(record.content || record.role)}</p>` : ''}
          <p class="mt-1 text-xs text-gray-500">记录人：${esc(getPersonById(record.recordedBy)?.name || record.recordedBy || '—')}${record.recordedAt ? ` · ${esc(fmtLocalDate(record.recordedAt))}` : ''}</p>
        </li>`).join('')}</ul>` : emptyStateHtml({ variant: 'inline', text: '暂无工作考察记录', className: 'mt-2' })}
    </section>
  `;

  bindShareButton(cardEl);
  if (canViewWorkgroupReports) {
    bindReportInbox(cardEl, {
      role: reportInboxRole,
      scope: { workgroupId },
      onAnswered: () => renderTaskforce(tf),
      onRetry: () => renderTaskforce(tf),
    });
  }
  bindWorkgroupMemberEditor(cardEl, { onSaved: async () => {
    // 与活动工作组同口径：落库裁决交给 showToast，失败不刷新、提示可见
    const outcome = await showToast('success', '专班工作组成员与权限已保存');
    if (outcome.ok) window.location.reload();
  } });
}
