// role: [工程师]+[AI]
// entries/tabs/org/taskforce-tab-drawer.js — 专班详情抽屉（S4 批次 667 自 taskforce-tab.js 切出）
// 边界：Esc 关闭 / 打开与分块刷新；编排 blocks 的渲染函数；定位态经 core 存取器。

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

import { getTfOpenId, setTfOpenId, getTfDetailCtx, setTfDetailCtx, _tfById, _tfAssignsOf, _tfLegacyRowsOf } from './taskforce-tab-core.js?v=20261120a';
import { _tfRenderRolesBlock, _tfRenderTasksBlock, _tfRenderWorkBlock, _tfRenderVerifyBlock, _tfRenderContribBlock, _tfRenderSignupBlock, _tfRenderSubsBlock, _tfRenderProgressBlock } from './taskforce-tab-blocks.js?v=20261120a';
import { _tfRenderReviewBlock } from './taskforce-tab-review.js?v=20261120a';

let _tfEscBound = false;
let _tfDetailTrigger = null;

// 原 renderContent 顶部两行赋值（状态已上收 core，此处统一复位）
export function resetTfDetailState() {
  setTfOpenId(null);
  _tfDetailTrigger = null;
}

// ════════════════════════════════════════════════════════════════
//  E-1 专班详情分块刷新（2026-09-09 乙部评议待办 E-1）
//  判例：#wf-form-zone 表单区独立于列表容器（workforce-panel）；纪检考勤录入 CSS 保态。
//  详情面板 = 只读信息/状态区（壳层）+ 各写块独立容器（#tf-sec-*）。
//  任一写块操作成功只刷新对应容器（_refreshTfBlock），不再 card.click() 整详情重建——
//  其它写块内未提交草稿（专班复盘内容/进度说明/代录说明/材料表单/角色选择）不被清除；
//  写块提交成功仅重置自身。数据回写与留痕走既有服务层（TaskForceRecordStore /
//  addTaskforceReview / mockDB.tfSubRecords + persist），不与后端写冲突，服务层零改动。
// ════════════════════════════════════════════════════════════════


/** 抽屉 Esc 关闭（只挂一次；有浮窗时让浮窗先处理，避免 Esc 双层关闭）。 */
export function _bindTfDrawerEsc() {
  if (_tfEscBound) return;
  _tfEscBound = true;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const panel = document.getElementById('tf-detail-panel');
    if (!panel || panel.hidden) return;
    if (document.querySelector('[id^="modal-overlay-"]')) return;
    _closeTfDetail();
  });
}

/** 关闭右侧抽屉：清空内容、还焦点给触发卡片（详情不再是常驻块）。 */
export function _closeTfDetail() {
  const panel = document.getElementById('tf-detail-panel');
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  panel.innerHTML = '';
  const trigger = _tfDetailTrigger;
  _tfDetailTrigger = null;
  setTfOpenId(null);
  document.querySelectorAll('.tf-store-card[aria-current]').forEach((card) => card.removeAttribute('aria-current'));
  if (trigger && trigger.isConnected) {
    try { trigger.focus({ preventScroll: true }); } catch (_) { /* 旧浏览器无 preventScroll 时忽略 */ }
  }
}

/**
 * 打开专班详情：右侧抽屉（2026-11-01 Task 6 页签密度收敛）。
 * 六段内容不删，收敛为五块可折叠区：
 *   ① 成员与授权（默认展开）② 任务与产出（任务 / 进度 / 复盘，默认展开）
 *   ③ 贡献核验（历史分工 + 逐条核验 + 代录，同一 contributions 源；仅运行中显示，默认折叠）
 *   ④ 报名与记录（默认折叠）⑤ 收尾与复盘（考察 / 材料，默认折叠）。
 * 详情只在点卡片后浮出，不占清单流；分区标题统一 h3 / 16px，正文 12–13px。
 */
export function _openTfDetail(tfId, ctx, triggerEl = null) {
  const panel = document.getElementById('tf-detail-panel');
  const tf = _tfById(tfId);
  if (!panel || !tf) return;
  setTfOpenId(tfId);
  setTfDetailCtx(ctx);
  _tfDetailTrigger = triggerEl || null;
  panel.hidden = false;

  const filled = _tfAssignsOf(tf).length;
  const legacyRows = _tfLegacyRowsOf(tf);
  const fullHref = objectDetailHref('taskforce', tf.id, { entry: 'owner-workspace' });
  const sectionHead = (id, label) => `<h3 id="${id}" class="disclosure__title font-title-cn text-base font-semibold text-gray-800 mb-2">${label}</h3>`;
  // 折叠区：标题是 details 的兄弟节点（与 disclosure.js 同构），summary 只承载右侧 chevron 热区。
  const foldSection = ({ id, label, open = false, blocks = [], intro = '', when = true }) => (when ? `
    <section class="mt-5 pt-4 border-t border-gray-100" aria-labelledby="${id}" data-tf-section>
      <div class="disclosure-host">
        ${sectionHead(id, label)}
        <details class="disclosure"${open ? ' open' : ''}>
          <summary class="disclosure__summary" aria-labelledby="${id}"></summary>
          <div class="disclosure__body">
            ${intro}
            ${blocks.map((blockId) => `<div id="${blockId}"></div>`).join('')}
          </div>
        </details>
      </div>
    </section>` : '');
  panel.innerHTML = `
    <div class="flex items-start justify-between gap-3 mb-2">
      <div class="min-w-0">
        <h3 id="tf-detail-title" class="font-title-cn text-base font-semibold text-gray-800">${esc(tf.name)}</h3>
        <p class="mt-1 text-[13px] leading-5 text-gray-500">${esc(tf.task)}</p>
      </div>
      <button type="button" id="tf-detail-close" class="btn-outline px-3 py-1.5 text-xs flex-shrink-0" aria-label="关闭专班详情">关闭</button>
    </div>
    <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
      <span>${filled}/${tf.capacity}</span>
      ${tf.deadline ? `<span>${tf.deadline}</span>` : ''}
      <span>发起: ${getPersonName(tf.initiator)}</span>
      ${fullHref ? `<a href="./${fullHref}" class="link text-xs" title="打开专班完整详情页">打开完整页 →</a>` : ''}
    </div>
    <div class="text-[13px] leading-5 text-gray-500">工作组成员：${_tfAssignsOf(tf).map(m => getPersonName(m.personId)).join('、') || '暂无'}</div>
    ${legacyRows.length ? `<details class="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2">
      <summary class="cursor-pointer text-xs font-medium text-[var(--status-warning-text)]">历史普通参与记录待核（${legacyRows.length}）</summary>
      <p class="mt-1 text-xs text-[var(--status-warning-text)]">专班不设普通参与成员；旧记录保留查看，不计入成员与名额。</p>
      <p class="mt-1 text-xs text-gray-600">${legacyRows.map((member) => esc(getPersonName(member.personId))).join('、')}</p>
    </details>` : ''}

    <!-- E-1 分块刷新：写块容器 id 全部保留；操作成功仅刷对应容器（折叠态 DOM 仍在，刷新有效）。 -->
    ${foldSection({ id: 'tf-section-roles', label: '成员与授权', open: true, blocks: ['tf-sec-roles'] })}
    ${foldSection({ id: 'tf-section-tasks', label: '任务与产出', open: true, blocks: ['tf-sec-tasks', 'tf-sec-progress', 'tf-sec-review'] })}
    ${foldSection({
      id: 'tf-section-contrib',
      label: '贡献核验',
      when: tf.status === 'active',
      intro: '<p class="mb-2 text-[13px] leading-5 text-gray-500">历史分工只读保留；成员填报的贡献逐条核（同意入档 / 退回补料），代录为兜底入口。</p>',
      blocks: ['tf-sec-work', 'tf-sec-verify', 'tf-sec-contrib'],
    })}
    ${foldSection({ id: 'tf-section-records', label: '报名与记录', blocks: ['tf-sec-signup'] })}
    ${foldSection({ id: 'tf-section-close', label: '收尾与复盘', blocks: ['tf-sec-subs'] })}
  `;

  _tfRenderRolesBlock(panel, tf, ctx);
  _tfRenderTasksBlock(panel, tf, ctx);
  _tfRenderWorkBlock(panel, tf, ctx);
  _tfRenderVerifyBlock(panel, tf, ctx);
  _tfRenderContribBlock(panel, tf, ctx);
  _tfRenderSignupBlock(panel, tf, ctx);
  _tfRenderSubsBlock(panel, tf, ctx);
  _tfRenderProgressBlock(panel, tf, ctx);
  const refreshReview = () => _tfRenderReviewBlock(panel, tf, ctx, refreshReview);
  _tfRenderReviewBlock(panel, tf, ctx, refreshReview);
  _syncTfSections(panel);
  panel.querySelector('#tf-detail-close')?.addEventListener('click', _closeTfDetail);

  // 触点即落点：被点卡片标 aria-current；抽屉浮出后接管焦点（Esc 可直接关闭）。
  if (triggerEl) {
    triggerEl.parentElement?.querySelectorAll('.tf-store-card[aria-current]').forEach((card) => card.removeAttribute('aria-current'));
    triggerEl.setAttribute('aria-current', 'true');
  }
  try { panel.focus({ preventScroll: true }); } catch (_) { /* 旧浏览器无 preventScroll 时忽略 */ }
}

/** 空分区不占标题：折叠区渲染后整段无内容则隐藏该 section（保持「有活才显」）。 */
export function _syncTfSections(panel) {
  panel.querySelectorAll('[data-tf-section]').forEach((section) => {
    const bodies = section.querySelectorAll('[id^="tf-sec-"]');
    const has = [...bodies].some((el) => el.children.length > 0 || String(el.textContent || '').trim());
    section.hidden = !has;
  });
}

/** 只重渲染指定写块容器（数据源重读 store，保证与服务层落库一致） */
