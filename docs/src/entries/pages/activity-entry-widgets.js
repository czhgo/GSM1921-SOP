// role: [工程师]+[AI]
// entries/pages/activity-entry-widgets.js — 详情页对话框 / 下一步 / 徽章 / 工作分工（S4 批次 670 自 activity-entry.js 切出）

// role: [工程师]+[AI]
// activity-entry.js — 活动/专班统一详情页入口（T233 报名渠道）
//  URL 前缀分流：act-* 渲染活动详情，tf-* 渲染专班详情。
//  报名区仅在「可报名」时展示（活动 published/ongoing 且日期未过、专班 recruiting 且未截止）。
import { renderSidebar } from '../../components/shell/sidebar.js?v=20261120a';
import { renderHeader } from '../../components/shell/header.js?v=20261120a';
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
import { renderCardHeader } from '../../components/shell/page-frame.js?v=20261120a';

// ── 活动详情页的二次确认 / 单句输入（R3-D07）────────────────────
// 原生 window.confirm / prompt 依赖浏览器样式、不可无障碍定制。
// ⚠ C-01（2026-10-28）：危险动作一律走 modal.js::confirmDanger（三段式、不可遮罩 / Esc 关闭）；
//   本函数只留给**非危险**确认（可撤回 / 可重做），调用点须显式传 dismissable: true。
export let _activityDialogSeq = 0;

/** 非危险二次确认：标题 + 后果句 + 取消/确认（**非危险**专用；危险动作走 confirmDanger） */
export function _openConfirm({ title, message, consequence = '', confirmLabel = '确认', dismissable = true, onConfirm }) {
  const id = `activity-confirm-${++_activityDialogSeq}`;
  openModal({
    id,
    title,
    width: '440px',
    dismissable,
    bodyHtml: `
      <p style="margin:0;font-size:0.85rem;line-height:1.75;color:var(--neutral-800);">${esc(message)}</p>
      ${consequence ? `<p style="margin:8px 0 0;font-size:0.78rem;line-height:1.7;color:var(--neutral-500);">${esc(consequence)}</p>` : ''}`,
    footerHtml: `
      <button type="button" data-act-cancel class="btn-outline text-sm px-4 py-1.5" style="cursor:pointer;">取消</button>
      <button type="button" data-act-ok class="btn-accent text-sm px-4 py-1.5 font-medium">${esc(confirmLabel)}</button>`,
    onMount: (panel) => {
      panel.querySelector('[data-act-cancel]')?.addEventListener('click', () => closeModal(id));
      panel.querySelector('[data-act-ok]')?.addEventListener('click', () => {
        closeModal(id);
        onConfirm();
      });
    },
  });
}

/** 单句输入：textarea 必填校验（空值就地报错并聚焦，不关闭浮窗） */
/** 单句输入（2026-11-25 批次 638 起走 openFormModal：统一错误行 / 提交态 / 取消语义） */
export function _openNotePrompt({ title, label, placeholder, confirmLabel, onConfirm }) {
  const id = `activity-note-${++_activityDialogSeq}`;
  openFormModal({
    id,
    title,
    size: 'sm',
    fields: [{ key: 'note', label, type: 'textarea', required: true, placeholder }],
    submitLabel: confirmLabel,
    onSubmit: async ({ note }) => {
      const value = String(note || '').trim();
      if (!value) return { ok: false, errors: { note: '请写明一句要求内容' } };
      onConfirm(value);
      return true;
    },
  });
}

/** 强调通知正文（标题 / 正文均可留空，留空由服务端写默认标题与正文） */
export function _openEmphasisComposer({ onConfirm }) {
  const id = `activity-emphasis-${++_activityDialogSeq}`;
  openModal({
    id,
    title: '发送强调通知',
    width: '520px',
    dismissable: true,
    bodyHtml: `
      <p class="text-xs text-gray-500" style="margin:0 0 10px;">可不填；留空由系统写默认标题与正文（含活动日期、地点与到场要求）。</p>
      ${textField({ id: 'emphasis-notice-title', label: '通知标题', placeholder: '留空使用默认标题' })}
      <div class="mt-3">${textareaField({ id: 'emphasis-notice-content', label: '通知正文', rows: 4, placeholder: '留空使用默认正文' })}</div>`,
    footerHtml: `
      <button type="button" data-emphasis-cancel class="btn-outline btn-sm">取消</button>
      <button type="button" data-emphasis-ok class="btn-accent btn-sm">发送</button>`,
    onMount: (panel) => {
      panel.querySelector('[data-emphasis-cancel]')?.addEventListener('click', () => closeModal(id));
      panel.querySelector('[data-emphasis-ok]')?.addEventListener('click', () => {
        const title = String(panel.querySelector('#emphasis-notice-title')?.value || '').trim();
        const content = String(panel.querySelector('#emphasis-notice-content')?.value || '').trim();
        closeModal(id);
        onConfirm({ title, content });
      });
    },
  });
}

// 数据 hydrate 由入口 `activity-entry.js::_hydrateData` 负责（S4 批次 670 迁回入口，
//   让「activity.html / taskforce.html 装配数据源」可被 E2/E4 静态核到）；widgets 不再持有数据源初始化。

// HTML 转义统一走 core/base/utils.js escHtml（2026-09-03 去重收口）


/** 活动详情「下一步」：1 个主行动 + 至多 2 个次行动（材料 / 复盘 / 转交按角色取）。
 *  动作本体均复用既有入口（材料页 / 各台复盘页 / 页面下方转交按钮），本行只做导航。
 *  2026-10-27 Task 3：复盘只对**本场组织者 / 深度参与者**开放——成员台复盘清单也只列本人
 *  担任这两种角色的活动；其余人给报名 / 议程 / 无待办，并在无待办时说明原因。 */
export function _nextStepRowHtml(act, { role, isOrganizer, isReviewParticipant, showSignup, canTransfer, agendaHref }) {
  const id = encodeURIComponent(act.id || '');
  // 2026-10-24 批次 508：「复盘」只保留**真有复盘承载面**的角色落点——
  //   `disc` 的「复盘」页签与成员台「我的复盘」是仅有的两处复盘收件面；
  //   原表里 org→人才库页签、prop→档案归档页签、secretary→党小组页签、leader→组员进展页签
  //   都不是复盘面 ⇒ 一律不渲染该入口（不造「点进去不是复盘」的假入口）。
  //   `reviewHrefOf` 为空串时下方 `review` 直接为 null，渲染处不会再输出按钮。
  //   ⚠ 也不拿「相近页签」顶替（宁少一枚按钮，不给错落点）。
  const reviewHrefOf = {
    'disc-commissioner': 'workspace/disc.html?tab=review',
    // 2026-10-25 IA 62→45：成员台「我的复盘」页签已并入「我的成长 · 复盘子区」。
    'participant': 'workspace/visitor.html?tab=growth&section=review',
  }[role] || '';
  const committee = ['secretary', 'deputy-secretary', 'org-commissioner', 'prop-commissioner', 'disc-commissioner'].includes(role);
  const materials = (committee || isOrganizer)
    ? { key: 'materials', label: '材料与归档', href: `${getBasePath()}activity-materials.html?id=${id}` }
    : null;
  // 落点判据与复盘清单同源：本人须是本场组织者 / 深度参与者；已归档或取消的活动
  // 已退出工作台复盘清单 ⇒ 不再给入口，避免点进无关列表。
  const reviewReady = !!reviewHrefOf && isReviewParticipant === true && isActivityLive(act);
  const review = reviewReady
    ? { key: 'review', label: '复盘', href: `${getBasePath()}${reviewHrefOf}${reviewHrefOf.includes('?') ? '&' : '?'}focusActivityId=${id}` }
    : null;
  const signup = showSignup
    ? { key: 'signup', label: '报名参加', href: '#activity-signup-section' }
    : null;
  const agenda = agendaHref ? { key: 'agenda', label: '会议议程', href: agendaHref } : null;
  const transfer = canTransfer ? { key: 'transfer', label: '转交组织者' } : null;

  const primary = (!isOrganizer && signup) || materials || review || agenda;
  const pool = [materials, review, transfer, agenda, signup].filter((a) => a && a.key !== primary?.key);
  const secondary = pool.slice(0, 2);
  const linkOf = (a, cls) => `<a class="${cls}" href="${a.href}" title="${esc(a.label)}">${esc(a.label)}</a>`;
  // 复盘入口未命中时说明原因（只在没有其他动作时露出，避免每条活动都挂一句解释）。
  const reviewMissedReason = !reviewHrefOf
    ? ''
    : (!isReviewParticipant
      ? '复盘只对本场组织者或深度参与者开放'
      : (!isActivityLive(act) ? '本场已归档或取消，复盘不再在工作台列出' : ''));
  const emptyNote = (!primary && secondary.length === 0)
    ? `<span class="text-xs text-gray-500">无待办${reviewMissedReason ? ` · ${reviewMissedReason}` : ''}</span>`
    : '';
  return `
    <div class="mt-3 flex flex-wrap items-center gap-2" data-next-step-row>
      <span class="text-xs text-gray-500">下一步</span>
      ${primary ? (primary.key === 'transfer'
        ? '<button type="button" class="btn-accent btn-sm" data-next-transfer>转交组织者</button>'
        : linkOf(primary, 'btn-accent btn-sm')) : ''}
      ${secondary.map((a) => (a.key === 'transfer'
        ? '<button type="button" class="btn-outline btn-sm" data-next-transfer>转交组织者</button>'
        : linkOf(a, 'btn-outline btn-sm'))).join('')}
      ${emptyNote}
    </div>`;
}

// HTML 转义统一走 core/base/utils.js escHtml（2026-09-03 去重收口）

/** 活动状态 → 徽章（2026-09-13 收敛：活动一律走生命周期展示态单一源 components/record/inspector.js，
 *  不再本地另写中文状态映射；专班保留本页映射 —— 词表 = 运行中/已完结） */
export const TF_STATUS_BADGE = {
  recruiting: ['组建中', 'info'],
  active: ['运行中', 'info'],
  completed: ['已完结', 'neutral'],
  dissolved: ['已解散', 'danger'],
  archived: ['已归档', 'neutral'],
};
export function statusBadge(act, kind) {
  if (kind === 'tf') {
    const cfg = TF_STATUS_BADGE[act.status];
    return cfg ? badgeHtml(cfg[0], cfg[1]) : badgeHtml(act.status || '—', 'neutral');
  }
  return activityLifecycleBadgeHtml(act, getAppState()?.tasks || []);
}

// 参与三视图的当前视图键（批次 540 波次 4 · A 方案）：状态本体在
//   `activity-entry-context.js::ACTIVITY_PAGE_STATE`，由入口模块读写；本文件不持有该状态。

/** 收口 stepper（材料 → 考勤 → 复盘 → 归档）：
 *  与 `activity-materials-entry.js` 的三步条同一形状（单调：已归档 ⇒ 四步全 done；否则 current＝第一个未完成项）。
 *  只读展示，不承载写口——写口在材料与归档页（`activity-materials.html`）。 */
export function _closureStepperHtml({ photos, attendance, reviews, archived }) {
  const doneFlags = [photos > 0, attendance > 0, reviews > 0, archived === true];
  const currentIdx = doneFlags.indexOf(false);
  const steps = [
    { n: '①', label: '材料', hint: photos > 0 ? `照片 ${photos} 张` : '待补宣传材料' },
    { n: '②', label: '考勤', hint: attendance > 0 ? `记录 ${attendance} 条` : '待上传考勤' },
    { n: '③', label: '复盘', hint: reviews > 0 ? `复盘 ${reviews} 份` : '待交复盘' },
    { n: '④', label: '归档', hint: archived ? '已归档' : '未归档' },
  ].map((s, i) => ({ ...s, state: doneFlags[i] ? 'done' : (i === currentIdx ? 'current' : 'pending') }));
  const cls = {
    done: 'bg-green-50 border-green-200 text-green-800',
    current: 'bg-[var(--app-accent-soft-bg)] border-[var(--app-accent)] text-gray-800',
    pending: 'bg-white border-neutral-200 text-gray-500',
  };
  return `
    <ol class="grid grid-cols-1 gap-2 sm:grid-cols-4" aria-label="收口步骤：材料 · 考勤 · 复盘 · 归档">
      ${steps.map((s) => `
        <li class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${cls[s.state]}"${s.state === 'current' ? ' aria-current="step"' : ''}>
          <span class="text-xs font-semibold">${s.n} ${s.label}</span>
          <span class="text-[11px]">${s.state === 'done' ? s.hint : s.state === 'current' ? '进行中' : '待开始'}</span>
        </li>`).join('')}
    </ol>`;
}


// ════════════════════════════════════════════════════════════════
export let _waEditing = null;
/** 负责人选人器（每次渲染重建一份；`PersonPicker` 是「选名单成员」的单一源 —— `filter-row::S9`） */
export let _waPicker = null;

/** 新增 / 编辑共用表单（`row` 为空＝新增态；否则为编辑态且多一格「状态」）
 *  ⚠ 负责人**不用下拉**：`filter-row::S9` 只放行「任命 / 指派到人」四处例外、且明禁新代码长出第 5 处 ⇒ 走 `PersonPicker`。 */
export function _waFormHtml(row) {
  const r = row || {};
  const statusCell = row
    ? `<label for="wa-status" class="visually-hidden">状态</label><select id="wa-status" class="input-flat text-xs" data-wa-field="status">${Object.entries(WORK_ASSIGNMENT_STATUS_LABELS)
      .map(([v, t]) => `<option value="${v}"${r.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`
    : '<span></span>';
  return `
    <div class="rounded-xl border border-neutral-200 bg-white p-3 mb-2">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
        <label for="wa-work-name" class="visually-hidden">工作名称</label>
        <input id="wa-work-name" class="input-flat text-xs" placeholder="工作名称" value="${esc(r.workName || '')}" data-wa-field="workName">
        <label for="wa-ddl" class="visually-hidden">截止日期</label>
        <input id="wa-ddl" type="date" class="input-flat text-xs" value="${esc(r.ddl || '')}" data-wa-field="ddl">
        <label for="wa-work-description" class="visually-hidden">工作说明</label>
        <input id="wa-work-description" class="input-flat text-xs md:col-span-2" placeholder="工作说明" value="${esc(r.workDescription || '')}" data-wa-field="workDescription">
        <div class="wa-assignee-host" style="min-height:38px;"></div>
        ${statusCell}
      </div>
      <div class="flex items-center justify-end gap-2 mt-2">
        <button type="button" class="btn-outline wa-cancel-btn text-xs px-3 py-1.5" style="cursor:pointer;">取消</button>
        <button type="button" class="btn-accent wa-save-btn text-xs px-3 py-1.5" data-row-id="${row ? esc(row.id) : ''}">${row ? '保存' : '新增'}</button>
      </div>
    </div>`;
}

/** 把「负责人」选人器挂进当前表单（表单不在位时清空引用） */
export function _mountWaPicker(scope, row) {
  _waPicker = null;
  const box = scope?.querySelector('.wa-assignee-host');
  if (!box) return;
  _waPicker = new PersonPicker({
    mode: 'single',
    placeholder: '负责人（选名单成员）',
    initialIds: (row && row.assigneeId) ? [row.assigneeId] : [],
  });
  _waPicker.render(box);
}

/** 只读行（工作名 / 负责人 · 截止 · 说明 / 状态；管理键按 `canManage` 显隐） */
export function _waRowHtml(row, canManage, canRevealNames = true) {
  const who = row.assigneeId ? (canRevealNames ? (getPersonById(row.assigneeId)?.name || row.assigneeId) : '负责人已登记') : '未指定';
  const st = WORK_ASSIGNMENT_STATUS_LABELS[row.status] || row.status;
  const stClass = row.status === WORK_ASSIGNMENT_STATUS.COMPLETED ? 'text-green-700 bg-green-50'
    : (row.status === WORK_ASSIGNMENT_STATUS.IN_PROGRESS ? 'text-blue-700 bg-blue-50' : 'text-[var(--status-warning-text)] bg-amber-50');
  return `
    <div class="flex items-start gap-2 py-2 border-b border-gray-50" data-wa-row="${esc(row.id)}">
      <span class="text-xs px-1.5 py-0.5 rounded-full flex-shrink-0 ${stClass}">${esc(st)}</span>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-medium text-gray-800 truncate">${esc(row.workName)}</p>
        <p class="text-xs text-gray-500 truncate">${esc(who)}${row.ddl ? ' · 截止 ' + esc(String(row.ddl).slice(0, 10)) : ''}${row.workDescription ? ' · ' + esc(row.workDescription) : ''}</p>
      </div>
      ${canManage ? `
      <span class="flex items-center gap-1.5 flex-shrink-0">
        ${row.status !== WORK_ASSIGNMENT_STATUS.COMPLETED ? `<button type="button" class="btn-outline wa-advance-btn text-xs px-2 py-0.5" data-row-id="${esc(row.id)}" style="cursor:pointer;">${row.status === WORK_ASSIGNMENT_STATUS.PENDING ? '开工' : '完成'}</button>` : ''}
        <button type="button" class="btn-outline wa-edit-btn text-xs px-2 py-0.5" data-row-id="${esc(row.id)}" style="cursor:pointer;">编辑</button>
        <button type="button" class="btn-danger wa-del-btn text-xs px-2 py-0.5" data-row-id="${esc(row.id)}" style="cursor:pointer;">删除</button>
      </span>` : ''}
    </div>`;
}

/** 整块 HTML（宿主为 `#work-assignments-host`） */
export function _renderWorkAssignments(rows, canManage, canRevealNames = true) {
  const formOpen = _waEditing === 'new';
  return `
    <div class="flex items-center justify-between mb-2">
      ${renderCardHeader({ title: `工作分工（${rows.length}）`, variant: 'panel' })}
      ${canManage && !formOpen ? '<button type="button" class="btn-tab wa-new-btn text-xs px-3 py-1.5" style="cursor:pointer;">新增分工</button>' : ''}
    </div>
    ${formOpen ? _waFormHtml(null) : ''}
    ${rows.length === 0 && !formOpen ? '<p class="text-sm text-gray-500">本场尚未安排工作分工。</p>' : ''}
    ${rows.map((r) => (_waEditing === r.id ? _waFormHtml(r) : _waRowHtml(r, canManage, canRevealNames))).join('')}
  `;
}

/** 事件委托（宿主上的 `dataset.waBound` 防重复绑定；块内重渲染不影响委托） */
export function _bindWorkAssignments(cardEl, act, myId, role, canRevealNames = true) {
  const host = cardEl.querySelector('#work-assignments-host');
  if (!host || host.dataset.waBound) return;
  host.dataset.waBound = '1';
  const rerender = () => {
    const rows = listWorkAssignments(act.id);
    host.innerHTML = _renderWorkAssignments(rows, canManageWorkAssignments(act, myId, role), canRevealNames);
    enhanceSelects(host);
    // 「负责人」选人器随表单重建（`_waEditing` 为某行 id 时预选该行现有负责人）
    _mountWaPicker(host, rows.find((r) => r.id === _waEditing) || null);
  };
  const rowOf = (id) => listWorkAssignments(act.id).find((r) => r.id === id);
  host.addEventListener('click', async (e) => {
    if (e.target.closest('.wa-new-btn')) { _waEditing = 'new'; rerender(); return; }
    if (e.target.closest('.wa-cancel-btn')) { _waEditing = null; rerender(); return; }
    const editBtn = e.target.closest('.wa-edit-btn');
    if (editBtn) { _waEditing = editBtn.dataset.rowId; rerender(); return; }
    const advBtn = e.target.closest('.wa-advance-btn');
    if (advBtn) {
      const row = rowOf(advBtn.dataset.rowId);
      if (!row) return;
      const next = row.status === WORK_ASSIGNMENT_STATUS.PENDING
        ? WORK_ASSIGNMENT_STATUS.IN_PROGRESS : WORK_ASSIGNMENT_STATUS.COMPLETED;
      await updateWorkAssignment(row.id, { status: next });
      showToast('success', `「${row.workName}」已标记为「${WORK_ASSIGNMENT_STATUS_LABELS[next]}」`);
      rerender();
      return;
    }
    const delBtn = e.target.closest('.wa-del-btn');
    if (delBtn) {
      const row = rowOf(delBtn.dataset.rowId);
      if (!row) return;
      // 危险：删除不可恢复 ⇒ 走 confirmDanger 三段式，不可点遮罩 / Esc 关闭
      if (!await confirmDanger({
        id: 'work-assignment-delete',
        title: '删除工作分工',
        bodyHtml: `<p class="text-sm text-gray-700">删除工作「${esc(row.workName)}」。<br>影响：本场工作分工少一条；活动本身与参与人员不变。<br><b>不可恢复</b>。</p>`,
        confirmLabel: '删除',
      })) return;
      await removeWorkAssignment(row.id);
      showToast('success', '已删除该条工作分工');
      rerender();
      return;
    }
    const saveBtn = e.target.closest('.wa-save-btn');
    if (saveBtn) {
      const form = saveBtn.closest('div.rounded-xl');
      const val = (k) => form?.querySelector(`[data-wa-field="${k}"]`)?.value ?? '';
      const workName = String(val('workName') || '').trim();
      if (!workName) {
        showToast('error', '请填写工作名称');
        form?.querySelector('#wa-work-name')?.focus();
        return;
      }
      const payload = { workName, workDescription: val('workDescription'), ddl: val('ddl'), assigneeId: (_waPicker?.getSelected() || [])[0] || '' };
      const rowId = saveBtn.dataset.rowId;
      if (rowId) {
        await updateWorkAssignment(rowId, { ...payload, status: val('status') });
        showToast('success', '已保存该条工作分工');
      } else {
        await createWorkAssignment({ activityId: act.id, ...payload, createdBy: myId });
        showToast('success', '已新增一条工作分工');
      }
      _waEditing = null;
      rerender();
    }
  });
}