// role: [工程师]+[AI]
// entries/tabs/org/taskforce-tab-cards.js — 专班卡片与解散流程（S4 批次 667 自 taskforce-tab.js 切出）
// 边界：看板卡片 HTML、解散确认弹窗；只 import core（不反向依赖 blocks）。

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

import { _tfAssignsOf, _tfLegacyRowsOf } from './taskforce-tab-core.js?v=20261120a';

// ════════════════════════════════════════════════════════════════
//  专班解散流程（P1-5）
// ════════════════════════════════════════════════════════════════

export async function _dissolveTaskforce(tf) {
  if (!tf || tf.status !== 'active') return;
  // 已有事项待表决时不可重复报送。
  if (tf.committeeRequest && tf.committeeRequest.status === 'pending') {
    showToast('info', '该工作组已有待审议事项');
    return;
  }

  _showTaskforceDissolutionDialog(tf);
}

export function _showTaskforceDissolutionDialog(tf) {
  const MODAL_ID = 'tf-dissolve';
  openModal({
    id: MODAL_ID,
    title: `结束工作组：${tf.name || ''}`,
    width: '480px',
    bodyHtml: `
      <p class="text-xs leading-5 text-gray-600">登记任务闭合后即可结束，工作组与产出历史会保留。纪检考察只在该事项明确要求时办理；只有制度或议程明确要求表决时，才提交表决。</p>
      <label class="mt-4 flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-xs text-gray-700">
        <input id="tf-dissolve-vote" type="checkbox" class="mt-0.5 accent-red-600">
        <span>本事项有明确的制度或议程表决依据</span>
      </label>
      <div id="tf-dissolve-basis-wrap" class="mt-3 hidden">
        <label for="tf-dissolve-basis" class="mb-1 block text-xs font-medium text-gray-600">制度条款或议程事项 <span class="text-red-600">*</span></label>
        <textarea id="tf-dissolve-basis" rows="2" class="input-flat w-full" placeholder="写明要求支委会表决的具体依据"></textarea>
      </div>
      <div class="mt-3">
        <label for="tf-dissolve-note" class="mb-1 block text-xs font-medium text-gray-600">收尾说明 <span class="font-normal text-gray-500"></span></label>
        <textarea id="tf-dissolve-note" rows="2" class="input-flat w-full" placeholder="记录事项完成情况或后续交接"></textarea>
      </div>`,
    footerHtml: `
      <button type="button" id="tf-dissolve-cancel" data-modal-cancel="${MODAL_ID}" class="btn-outline text-xs px-3 py-2">返回</button>
      <button type="button" id="tf-dissolve-submit" class="btn-md btn-md-red">直接结束工作组</button>`,
    onMount: (card) => {
      const vote = card.querySelector('#tf-dissolve-vote');
      const basisWrap = card.querySelector('#tf-dissolve-basis-wrap');
      const basis = card.querySelector('#tf-dissolve-basis');
      const submit = card.querySelector('#tf-dissolve-submit');
      const cancelBtn = card.querySelector('#tf-dissolve-cancel');
      // 提交中：主/次按钮禁用 + aria-busy；Esc / 遮罩 / × / 取消四条路径由 modal.js 统一挂起
      const setBusy = (busy) => {
        setModalBusy(MODAL_ID, busy, '#tf-dissolve-submit');
        if (submit) submit.disabled = busy;
        if (cancelBtn) cancelBtn.disabled = busy;
      };
      vote.addEventListener('change', () => {
        basisWrap.classList.toggle('hidden', !vote.checked);
        basis.required = vote.checked;
        submit.textContent = vote.checked ? '提交支委会表决' : '直接结束工作组';
        if (vote.checked) basis.focus();
      });
      submit.addEventListener('click', async () => {
        const governanceReason = basis.value.trim();
        if (vote.checked && !governanceReason) {
          showToast('error', '请写明制度或议程表决依据');
          basis.focus();
          return;
        }
        setBusy(true);
        const currentUserId = AuthStore.getCurrentUser()?.personId || '';
        try {
          const updated = await TaskForceRecordStore.dissolve(tf.id, {
            requiresCommitteeVote: vote.checked,
            governanceReason,
            note: card.querySelector('#tf-dissolve-note').value.trim(),
            by: currentUserId,
          });
          if (!updated) {
            showToast('error', '工作组收尾失败：请刷新后检查状态与权限');
            setBusy(false);
            return;
          }
          if (!vote.checked) {
            // 任务和产出均闭合后直接结束，才销掉收尾待办并归档配套通知。
            TodoStore.completeBySource(TodoSourceType.TASKFORCE, tf.id);
            NoticeStore.archiveBySource('taskforce', tf.id);
          }
          closeModal(MODAL_ID);
          showToast('success', vote.checked
            ? `工作组「${tf.name}」已提交支委会表决`
            : `工作组「${tf.name}」已结束，历史记录保留`);
          setState({});
        } catch (error) {
          setBusy(false);
          showToast('error', error?.message || '工作组收尾失败，请稍后重试');
        }
      });
    },
  });
}

/** 看板卡片点击 / 键盘同权（事件委托挂各桶宿主；引擎翻页/筛选会重绘行）。
 *  S4 批次 667 自 taskforce-tab.js 移入本件：`role="button"` 标记与键盘处理同文件，a11y 守卫可按文件核对。
 *  `onOpen(tfId, card)` 由主模块传入（详情抽屉的打开口在 drawer，不反向 import 到本件）。 */
export function bindTfCardClicks(host, onOpen) {
  host.addEventListener('click', (e) => {
    if (e.target.closest('button')) return; // 行内按钮由 bindStatusButtons 处理
    const card = e.target.closest('.tf-store-card');
    if (card) onOpen(card.dataset.tfId, card);
  }, true);
  // 键盘同权（R3-F04/B04）：卡片 role=button + tabindex=0，Enter / Space 与点击同路；
  // 卡内状态按钮 / 链接 / 表单控件自行处理，不由整卡劫持。
  host.addEventListener('keydown', (e) => {
    if (e.target.closest('button,a,input,textarea,select')) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('.tf-store-card');
    if (!card) return;
    e.preventDefault();
    onOpen(card.dataset.tfId, card);
  }, true);
}

export function _renderTfCard(t, statusLabel) {
  const filled = _tfAssignsOf(t).length;
  // B批 R3-1/R3-2：committeeRequest（pending）优先表达「待支委会表决/待解散表决」，状态字面值不变
  const pendReq = (t.committeeRequest && t.committeeRequest.status === 'pending') ? t.committeeRequest : null;
  const pendText = pendReq ? (pendReq.kind === 'dissolve' ? '待解散表决' : '待支委会表决') : null;
  // 卡片状态徽标 → 固定语义 tone（不随主题）
  const pendTone = pendReq ? (pendReq.kind === 'dissolve' ? 'amber' : 'purple') : null;
  const STATUS_TONE = { pending_review: 'purple', recruiting: 'amber', active: 'green', completed: 'info', archived: 'neutral', dissolved: 'danger', draft: 'neutral' };
  const tone = pendTone || STATUS_TONE[t.status] || 'neutral';
  // 卡片状态徽标：待表决（committeeRequest pending）> draft（表决未通过退回）特判 > 状态映射
  const badgeText = pendText
    || ((t.status === 'draft' && t.approvalStatus === 'rejected') ? '未通过·草稿' : (statusLabel[t.status] || t.status));
  // 招募状态流转按钮：recruiting → active；运行中工作组从详情统一办理收尾
  let statusBtn = '';
  if (t.status === 'recruiting') {
    // B 档 CRUD 补全：招募中可撤销（彻底删除），误建/取消招募的专班可清理
    statusBtn = `<div class="flex gap-2 mt-2">
      <button class="btn-accent-soft tf-start-btn text-xs px-3 py-1.5" data-tf-id="${t.id}" onclick="event.stopPropagation();">启动专班</button>
      <button class="btn-danger tf-delete-btn text-xs px-3 py-1.5" data-tf-id="${t.id}" onclick="event.stopPropagation();" style="cursor:pointer;">撤销并删除</button>
    </div>`;
  } else if (t.status === 'pending_review') {
    // B批 R3-1：pending_review=已报送发起、待支委会表决；无启动按钮，可撤销删除
    statusBtn = `<div class="flex gap-2 mt-2">
      <button class="btn-danger tf-delete-btn text-xs px-3 py-1.5" data-tf-id="${t.id}" onclick="event.stopPropagation();" style="cursor:pointer;">撤销并删除</button>
    </div>`;
  } else if (t.status === 'draft') {
    // B批 R3-1：draft=表决未通过退回草稿（可修改重报）；已重新报送等待审议时仅可撤销
    const resubmitBtn = pendReq ? '' : `<button class="btn-accent-soft tf-resubmit-btn text-xs px-3 py-1.5" data-tf-id="${t.id}" onclick="event.stopPropagation();">重新报送支委会表决</button>`;
    const deleteText = pendReq ? '撤销并删除' : '删除';
    statusBtn = `<div class="flex gap-2 mt-2">${resubmitBtn}
      <button class="btn-danger tf-delete-btn text-xs px-3 py-1.5" data-tf-id="${t.id}" onclick="event.stopPropagation();" style="cursor:pointer;">${deleteText}</button>
    </div>`;
  }
  const scopeLabel = t.organizingScope === 'branch'
    ? '支部级（支委会）'
    : (t.organizingScope === 'party-group'
      ? (listActiveGroups().find((g) => g.id === t.hostGroupId)?.name || '党小组')
      : '待补');
  return `
    <div class="kanban-card p-4 rounded-xl bg-white cursor-pointer tf-store-card" data-tf-id="${t.id}" role="button" tabindex="0" aria-label="查看专班：${esc(t.name)}" data-nested-actions="true">
      <div class="flex items-start justify-between gap-2 mb-2">
        <span class="text-sm font-semibold text-gray-800 leading-snug">${t.name}</span>
        <span class="tint-pill" data-tone="${tone}">${badgeText}</span>
      </div>
      <p class="text-xs text-gray-500 mb-2 line-clamp-2">${t.task}</p>
      <div class="text-xs text-gray-500 mb-2">承办方：${esc(scopeLabel)}${!t.organizingScope
        ? ` <button type="button" class="btn-outline px-2 py-1 tf-scope-fill-btn" data-tf-id="${t.id}" onclick="event.stopPropagation();">补选</button>`
        : ''}</div>
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
        <span>${filled}/${t.capacity}</span>
        ${t.deadline ? `<span>${t.deadline}</span>` : ''}
      </div>
      ${statusBtn}
    </div>`;
}
