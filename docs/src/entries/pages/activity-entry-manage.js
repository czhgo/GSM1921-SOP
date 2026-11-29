// role: [工程师]+[AI]
// entries/pages/activity-entry-manage.js — 活动详情「管理动作」卡与页尾汇报汇总 / 缺失态（S4 批次 671 自 activity-entry.js 切出）
// 边界：只产 HTML 字符串（品牌认定 / 追加复盘 / 转交组织者 / 强调通知 / 关闭报名 / 成员与分工折叠、汇报汇总、活动缺失页）；
//   按钮事件绑定与写口调用仍在入口（renderActivity 尾部），本文件不持有状态、不发请求。

import { escHtml as esc, fmtLocalDate, getBasePath } from '../../core/base/utils.js?v=20261120a';
import { badgeHtml } from '../../components/ui/badges.js?v=20261120a';
import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { objectDetailHref } from '../../core/domain/object-route.js?v=20261120a';
import { getBranchIdOfPerson } from '../../services/branch/branch.js?v=20261120a';
import { getPersonById } from '../../services/member/person.js?v=20261120a';
import {
  canProposeBrand, brandProposalOf, reviewRequestOf, isReviewReturned, isReviewRequestEligibleActivity,
} from '../../services/activity/activity.js?v=20261120a';
import { canTransferOrganizer } from '../../components/governance/panels/organizer-transfer.js?v=20261120a';
import { loadActivityReviews } from '../../services/governance/review.js?v=20261120a';
import { renderReportInboxHtml, filterReportsByScope } from '../../components/record/reporting.js?v=20261120a';
import { renderCardHeader } from '../../components/shell/page-frame.js?v=20261120a';

/** 活动 id 在本地查不到时的缺失态：有本支部副本 ⇒ 只读横幅（指向副本），否则「不存在」。 */
export function missingActivityHtml(id, currentUser) {
  // 有副本后，支部活动列表隐藏党委原件（服务端并集只回本支部行）⇒ 直开原件 id 时本地查不到行。
  // 此时若本支部存在指向它的副本，仍给只读横幅（「本支部已采用」），并指向副本作为维护落点。
  const viewerBranch = currentUser ? (currentUser.branchId || getBranchIdOfPerson(currentUser.personId)) : '';
  const privileged = ['party-staff', 'org-commissioner'].includes(currentUser?.role);
  const copyRow = (mockDB.activities || []).find((row) => row
    && String(row.sourceActivityId || '') === String(id)
    && (privileged || !viewerBranch || String(row.branchId || '') === String(viewerBranch)));
  if (copyRow) {
    const copyHref = objectDetailHref('activity', copyRow.id, { entry: 'home' });
    return `
        <div class="mb-4 flex flex-wrap items-center gap-2">
          ${badgeHtml('院级', 'brand')}
          <h2 class="font-title-cn text-xl font-bold text-gray-800 leading-snug">${esc(copyRow.title || '院级活动')}</h2>
        </div>
        <p class="text-sm text-gray-500">${esc(copyRow.date || '—')}${copyRow.location ? ' · ' + esc(copyRow.location) : ''}</p>
        <div class="mt-3 rounded-xl border border-gray-100 bg-white px-4 py-3" role="note">
          <p class="text-body-sm leading-6 text-gray-600">本支部已采用，请在支部副本中维护执行信息。</p>
          ${copyHref ? `<a class="mt-1 inline-block text-body-sm font-medium text-accent focus-ring rounded" href="${getBasePath()}${copyHref}">打开支部副本 →</a>` : ''}
        </div>`;
  }
  return '<p class="text-sm text-gray-500 text-center py-12">活动不存在。请返回活动列表重新选择。</p>';
}

/**
 * 本工作组汇报汇总（批次 500 · B-499-2）：只对该工作组组织者与支委层呈现；
 * 条数与列表共用 `filterReportsByScope`（单一源），空态给 — 与下一步，不造假入口。
 */
export function buildReportsSummaryHtml({ canViewWorkgroupReports, visibleReports, workgroupId, reportsError, reportInboxRole }) {
  if (!canViewWorkgroupReports) return '';
  const workgroupReports = filterReportsByScope(visibleReports, { workgroupId });
  return `
    <!-- 本工作组汇报汇总：复用汇报收件箱（reporting.js），按 workgroupId 过滤；可展开。
         批次 540 波次 4：随「收口」段（材料 · 考勤 · 复盘 · 归档）一并收尾，不再单独占段。 -->
    <details class="mt-4" id="workgroup-reports-summary">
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
    </details>`;
}

/**
 * 页尾「管理动作」卡（批次 540 波次 4：主路径不被打断，管理项收进折叠）。
 * 卡片顺序＝成员与分工 / 品牌认定 / 追加复盘 / 转交组织者 / 强调通知 / 关闭报名。
 * @param {object} act 活动行
 * @param {object} ctx 判定结果（入口已按单一源算好，本文件只做呈现分流）
 */
export function buildManageCards(act, ctx) {
  const {
    readOnly, isCommittee, myId, myRole, canEditMembers, organizerId, canInitiateTransfer,
    formalRoster, canRevealMemberNames, memberEditorHtml, committeeCopy, canManageThisCopy,
    archivedReadOnly, emphasisMs, canCloseSignup,
  } = ctx;

  // 成员与分工编辑不再占参与区（不同问句：名单 vs 授权），收进页尾管理动作。
  const memberEditorCardHtml = (!formalRoster && canRevealMemberNames && memberEditorHtml)
    ? `<details class="rounded-xl border border-gray-100 bg-white px-4 py-3">
        <summary class="cursor-pointer select-none text-sm font-semibold text-gray-800">成员与分工</summary>
        <div class="mt-3">${memberEditorHtml}</div>
      </details>`
    : '';

  // 品牌认定（2026-09-21 批次 132 · 支书口径二「支委/党小组组长均可以提案，支委会……通过后确定」）：
  //   判据单一源＝AuthStore.isCommissioner（支委层）＋ `services/activity/activity.js::canProposeBrand`（含党小组组长）；
  //   **本页不再有「点一下即认定」**——只渲染 提案 / 撤回提案 / 取消已有认定（支委层，留痕）三种动作。
  let brandCardHtml = '';
  const isBrandActive = act.isBrand === true;
  const brandProposal = brandProposalOf(act);
  if (!readOnly && (isCommittee || canProposeBrand(myRole))) {
    const proposerName = brandProposal && brandProposal.by ? (getPersonById(brandProposal.by)?.name || brandProposal.by) : '';
    const stateText = isBrandActive
      ? `品牌认定（支委会）：本场已认定为品牌活动${act.brandDesignatedAt ? `（${fmtLocalDate(act.brandDesignatedAt)}）` : ''}`
      : (brandProposal
        ? `品牌认定（支委会）：提案待审议（提案人 ${esc(proposerName || '—')}）`
        : '品牌认定（支委会）：本场尚未认定为品牌活动——须由支委 / 党小组组长提案，经支委会审议通过后认定');
    const action = isBrandActive
      ? (isCommittee ? '<button id="brand-revoke-btn" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">取消品牌认定</button>' : '')
      : (brandProposal
        ? ((isCommittee || brandProposal.by === myId) ? '<button id="brand-withdraw-btn" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">撤回提案</button>' : '')
        : (canProposeBrand(myRole) ? '<button id="brand-propose-btn" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">提议认定为品牌活动</button>' : ''));
    brandCardHtml = `
    <!-- 品牌认定（支委会事项；2026-09-21 批次 132）：提案 → 支委会审议通过后确定。
         本块是给**不在支书台**的支委（组织/宣传/纪检委员）与党小组组长的落点；普通成员与访客看不到该动作。 -->
    <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-5 py-3">
      <span class="text-xs text-gray-500">${stateText}</span>
      ${action}
    </div>`;
  }

  // 追加复盘要求（2026-09-21 批次 135 · 裁定二「按推荐档落」）：支委会（支委层）可额外要求本场组织者
  //   完成复盘 ⇒ 进本场活动的关闭判据（**只判到「交回」、不判到「确认」**）；**三会一课不适用**；
  //   **不给组织者自行更新入口**（本块只渲染支委侧的「要求 / 撤回」与交回状态）。
  //   本块的落点＝活动详情页——批次 132 给品牌认定做过同样的「不在支书台的支委也有落点」处理，同款。
  const reviewRequest = reviewRequestOf(act);
  const reviewRequestEligible = isReviewRequestEligibleActivity(act);
  const actReview = loadActivityReviews().find(r => r.activityId === act.id) || null;
  let reviewRequestCardHtml = '';
  if (!readOnly && reviewRequestEligible && (isCommittee || reviewRequest)) {
    const reqByName = reviewRequest && reviewRequest.by ? (getPersonById(reviewRequest.by)?.name || reviewRequest.by) : '';
    const reqAt = reviewRequest && reviewRequest.at ? fmtLocalDate(reviewRequest.at) : '';
    const returned = isReviewReturned(actReview);
    const stateText = reviewRequest
      ? `追加复盘（支委会要求）：已要求组织者完成复盘（${reqAt || '—'} · 发起人 ${esc(reqByName || '—')}）· 交回状态：${returned ? '已交回' : '尚未交回'}`
      : '追加复盘（支委会要求）：本场未追加要求——支委会可额外要求组织者完成复盘（进关闭判据，只判到「交回」）';
    const action = !reviewRequest
      ? (isCommittee ? '<button id="review-request-btn" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">要求组织者复盘</button>' : '')
      : ((isCommittee || reviewRequest.by === myId) ? '<button id="review-request-withdraw-btn" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">撤回要求</button>' : '');
    reviewRequestCardHtml = `
    <!-- 追加复盘要求（2026-09-21 批次 135 · 裁定二）：支委会额外要求组织者复盘 ⇒ 进活动关闭判据，
         只判到「交回」不到「确认」；三会一课不适用；组织者仍走成员端「我的复盘」那张既有表单。 -->
    <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-5 py-3">
      <span class="text-xs text-gray-500">${stateText}</span>
      ${action}
    </div>`;
  }

  // 转交组织者（SOP-G-2-② · 2026-10-01 批次 327 · 支书裁「乙：直接转交 ＋ 留痕」）：
  //   母本 `:125` 要求「经支委会确定好接手的组织者并负责地完成工作交接后方可退出」；支书取**乙档**
  //   （**直接转交 ＋ 留痕**，不走「先上会再转交」）＋ 可发起人取**丙档**（支书 / 副支书 / 组织委员 /
  //   现任组织者本人）。留痕走 `AuthStore.syncProjectRoles` 既有审计（旧组织者 revoke ＋ 新人 grant）。
  // A03：无组织者时**不渲染「转交组织者」**（转交写口要求先有现任组织者，必然失败）——
  //   改为「指定组织者」，复用下方既有的活动工作组成员编辑（把一人设为组织者）。
  let transferCardHtml = '';
  if (canInitiateTransfer && organizerId) {
    transferCardHtml = `
    <!-- 转交组织者（2026-10-01 批次 327 · SOP-G-2-②）：选定接手人即生效；留痕在两处——
         本场 assignments 主源 ＋ 既有角色变更审计（谁转给谁 / 何时）。 -->
    <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-5 py-3">
      <span class="text-xs text-gray-500">转交组织者：选定接手人后立即生效（原组织者退出、新人接手）；更换会记入本场角色变更留痕</span>
      <button id="organizer-transfer-btn" class="btn-outline text-xs px-3 py-1.5 flex-shrink-0" style="cursor:pointer;">转交组织者</button>
    </div>`;
  } else if (canInitiateTransfer && !organizerId && canEditMembers) {
    transferCardHtml = `
    <!-- A03：无组织者 → 走既有成员编辑指定（不提供必然失败的「转交」） -->
    <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-5 py-3">
      <span class="text-xs text-gray-500">本场尚未指定组织者：在下方「活动工作组成员」把一人设为组织者即可</span>
      <button id="organizer-designate-btn" class="btn-outline flex-shrink-0" style="cursor:pointer;">指定组织者</button>
    </div>`;
  }

  const emphasisCardHtml = committeeCopy && canManageThisCopy && !archivedReadOnly ? `
    <!-- 强调通知（批次 534 · Task 4）：本支部副本上由支书 / 副支书发送，受众＝支部内全体党员；
         同一（支部, 党委活动）24 小时内最多一条（EMPHASIS_NOTICE_WINDOW_MS 单一源）。 -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-5 py-3">
      <span class="text-xs text-gray-500">强调通知：向本支部全体党员推送一条提醒；同一活动 24 小时内最多一条${emphasisMs > 0 ? ` · ${Math.ceil(emphasisMs / 3600000)} 小时后可再次发送` : ''}</span>
      <button type="button" id="committee-emphasis-btn" class="btn-accent btn-sm flex-shrink-0"${emphasisMs > 0 ? ' disabled' : ''}>${emphasisMs > 0 ? `${Math.ceil(emphasisMs / 3600000)} 小时后可再次发送` : '发送强调通知'}</button>
    </div>` : '';
  const closeSignupCardHtml = canCloseSignup ? `
    <!-- 报名管理（批次 123）：只对本场组织者 / 支书呈现，非组织者看不到该动作 -->
    <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-5 py-3">
      <span class="text-xs text-gray-500">报名管理</span>
      <button id="signup-close-btn" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">关闭报名</button>
    </div>` : '';

  return [memberEditorCardHtml, brandCardHtml, reviewRequestCardHtml, transferCardHtml, emphasisCardHtml, closeSignupCardHtml].filter(Boolean);
}
