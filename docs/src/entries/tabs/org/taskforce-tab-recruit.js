// role: [工程师]+[AI]
// entries/tabs/org/taskforce-tab-recruit.js — 发布招募 / 承办方补选（S4 批次 667 自 taskforce-tab.js 切出）
// 边界：招募浮窗全部字段与写链；补选后整页刷新经注册回调（避免 recruit → 主模块成环）。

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

import { _tfById, _tfAssignsOf } from './taskforce-tab-core.js?v=20261120a';

// 补选完成后整页刷新回调（taskforce-tab 注册）
let _refreshPage = null;
export function setTaskforceRefresh(fn) { _refreshPage = fn; }

let _recruitOrganizerPicker = null;
let _recruitDeepPicker = null;

// ════════════════════════════════════════════════════════════════
//  发布招募表单面板（入口 extraRightHtml「发布招募」按钮消费）
// ════════════════════════════════════════════════════════════════

export function openRecruitForm(ctx) {
  const { accent } = ctx;

  // 移除已有面板
  _closeRecruitForm();

  // U-05：原手写 overlay/panel 无 `role="dialog"` / `aria-modal` / Esc / 焦点接管与回还，
  // 背景仍可 Tab。改走项目内通用浮窗（单一源 components/ui/modal.js），自带上述行为。
  openModal({
    id: 'recruit-form-modal',
    title: '发布专班招募',
    width: '560px',
    accentColor: accent,
    // 统一表单基建（2026-08-05 支书裁决「统一表单基建」）：与「写入活动」表单对齐
    // input-flat / text-xs 标签 / 红色必填星号 / 同规格按钮
    bodyHtml: `
    <form id="recruit-form" autocomplete="off" novalidate>
      <fieldset class="modal-fieldset">
        <legend class="modal-fieldset__legend">基本信息</legend>
        <div class="modal-fieldset__body">
      <div class="mb-3">
        <label for="rf-name" class="text-xs text-gray-500 mb-1.5 block font-medium">专班名称 <span class="text-red-600">*</span></label>
        ${textInput({ id: 'rf-name', placeholder: '如：宣传专班（第三期）', className: 'w-full', attrs: 'required aria-describedby="rf-name-err"' })}
        <p id="rf-name-err" data-field-error hidden class="mt-1 text-xs text-red-600" role="alert"></p>
      </div>

      <div class="mb-3">
        <label for="rf-task" class="text-xs text-gray-500 mb-1.5 block font-medium">任务描述 <span class="text-red-600">*</span></label>
        <textarea id="rf-task" required rows="3" placeholder="描述专班的核心任务与目标" class="input-flat w-full" aria-describedby="rf-task-err"></textarea>
        <p id="rf-task-err" data-field-error hidden class="mt-1 text-xs text-red-600" role="alert"></p>
      </div>

      <div class="mb-3">
        <label for="rf-scope" class="text-[11px] text-gray-500 mb-2 block font-medium">承办方 <span class="text-red-600">*</span></label>
        ${selectInput({
          id: 'rf-scope',
          options: [
            { value: '', label: '请选择承办方' },
            { value: 'branch', label: '支部级（支委会）' },
            ...listActiveGroups().map((g) => ({ value: `group:${g.id}`, label: g.name })),
          ],
          className: 'w-full',
          attrs: 'required aria-describedby="rf-scope-err"',
        })}
        <p id="rf-scope-err" data-field-error hidden class="mt-1 text-body-sm text-red-600" role="alert"></p>
      </div>

      <div class="mb-3 rounded-lg border border-gray-200 p-3">
        <label class="flex items-start gap-2 text-xs text-gray-700 cursor-pointer">
          <input id="rf-governance-vote" type="checkbox" class="mt-0.5 accent-red-600">
          <span><b>本事项需支委会表决</b>（仅在制度或议程明确要求时勾选）</span>
        </label>
        <textarea id="rf-governance-reason" rows="2" class="input-flat w-full mt-2 hidden" placeholder="写明对应制度条款或议程事项" aria-describedby="rf-governance-reason-err"></textarea>
        <p id="rf-governance-reason-err" data-field-error hidden class="mt-1 text-xs text-red-600" role="alert"></p>
      </div>

      <div class="modal-form-grid mb-3">
        <div>
          <label for="rf-capacity" class="text-xs text-gray-500 mb-1.5 block font-medium">所需人数 <span class="text-red-600">*</span></label>
          ${textInput({ id: 'rf-capacity', type: 'number', placeholder: '如：5', className: 'w-full', attrs: 'required min="1" max="50" aria-describedby="rf-capacity-err"' })}
          <p id="rf-capacity-err" data-field-error hidden class="mt-1 text-xs text-red-600" role="alert"></p>
        </div>
        <div>
          <label for="rf-deadline" class="text-xs text-gray-500 mb-1.5 block font-medium">截止日期 <span class="text-red-600">*</span></label>
          ${textInput({ id: 'rf-deadline', type: 'date', className: 'w-full', attrs: 'required aria-describedby="rf-deadline-err"' })}
          <p id="rf-deadline-err" data-field-error hidden class="mt-1 text-xs text-red-600" role="alert"></p>
        </div>
      </div>

      <div class="mb-3">
        <label for="rf-skills" class="text-xs text-gray-500 mb-1.5 block font-medium">技能要求 <span class="text-gray-500"></span></label>
        ${textInput({ id: 'rf-skills', placeholder: '如：视频剪辑、文案撰写', className: 'w-full' })}
      </div>

      <div class="modal-form-grid mb-3">
        <div>
          <label for="rf-period-start" class="text-xs text-gray-500 mb-1.5 block font-medium">周期起始 <span class="text-gray-500"></span></label>
          ${textInput({ id: 'rf-period-start', type: 'date', className: 'w-full' })}
        </div>
        <div>
          <label for="rf-period-end" class="text-xs text-gray-500 mb-1.5 block font-medium">周期结束 <span class="text-gray-500"></span></label>
          ${textInput({ id: 'rf-period-end', type: 'date', className: 'w-full' })}
        </div>
      </div>
        </div>
      </fieldset>

      <fieldset class="modal-fieldset">
        <legend class="modal-fieldset__legend">工作组成员与职责</legend>
        <div class="modal-fieldset__body">
      <div class="mb-3">
        <div class="modal-form-grid">
          <div><div class="text-[12px] text-gray-500 mb-1">组织者</div><div id="rf-organizers-picker"></div></div>
          <div><div class="text-[12px] text-gray-500 mb-1">深度参与者</div><div id="rf-deep-picker"></div></div>
        </div>
        ${renderWorkgroupPermissionEditor('taskforce-create', 'taskforce')}
      </div>
        </div>
      </fieldset>

      <fieldset class="modal-fieldset">
        <legend class="modal-fieldset__legend">通知与说明</legend>
        <div class="modal-fieldset__body">
      <div class="mb-3">
        <label for="rf-notes" class="text-xs text-gray-500 mb-1.5 block font-medium">说明 <span class="text-gray-500"></span></label>
        <textarea id="rf-notes" rows="2" placeholder="补充说明" class="input-flat w-full"></textarea>
      </div>

      <div class="mb-4">
        <label class="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
          <input id="rf-notice-check" type="checkbox" class="accent-red-600">
          <span>同时发布通知</span>
        </label>
        <div id="rf-notice-body" class="mt-2 space-y-3 hidden">
          <div>
            <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="rf-notice-title">通知标题</label>
            ${textInput({ id: 'rf-notice-title', placeholder: '默认使用专班名称', className: 'w-full' })}
          </div>
          <div>
            <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="rf-notice-content">通知内容</label>
            <textarea id="rf-notice-content" rows="3" class="input-flat w-full" placeholder="如：宣传专班（第三期）招募中，截止本月底，欢迎报名参与。"></textarea>
          </div>
        </div>
      </div>
        </div>
      </fieldset>
    </form>
  `,
    // 动作固定在 sticky footer（R3-10）：15 个字段滚到哪里，取消 / 发布都在视口内
    footerHtml: `
      <button type="button" data-modal-cancel="recruit-form-modal" class="btn-outline text-sm px-4 py-1.5">取消</button>
      <button type="submit" form="recruit-form" data-modal-submit="recruit-form-modal" class="btn-accent text-sm px-4 py-1.5 font-medium">发布</button>`,
    // 取消 = 放弃本次编辑：Esc / 遮罩 / × / 取消都销毁两个选人器（R3 关闭路径完整化）
    onCancel: () => {
      _recruitOrganizerPicker?.destroy();
      _recruitDeepPicker?.destroy();
      _recruitOrganizerPicker = null;
      _recruitDeepPicker = null;
    },
    onMount: (panel) => {
      // 工作组成员身份与操作权限分开配置。
      const organizerContainer = panel.querySelector('#rf-organizers-picker');
      _recruitOrganizerPicker = new PersonPicker({
        mode: 'multi',
        placeholder: '选择组织者',
        accentColor: accent,
        onSelect: () => {},
      });
      _recruitOrganizerPicker.render(organizerContainer);
      const deepContainer = panel.querySelector('#rf-deep-picker');
      _recruitDeepPicker = new PersonPicker({ mode: 'multi', placeholder: '选择深度参与者', accentColor: accent, onSelect: () => {} });
      _recruitDeepPicker.render(deepContainer);
      const voteRequired = panel.querySelector('#rf-governance-vote');
      const voteReason = panel.querySelector('#rf-governance-reason');
      voteRequired?.addEventListener('change', () => {
        voteReason?.classList.toggle('hidden', !voteRequired.checked);
        if (voteReason) voteReason.required = voteRequired.checked;
      });

      // 紧凑勾选（R3-27）：勾选即展开通知标题 / 内容；与「需支委会表决」同款写法
      const noticeCheck = panel.querySelector('#rf-notice-check');
      const noticeBody = panel.querySelector('#rf-notice-body');
      noticeCheck?.addEventListener('change', () => {
        noticeBody?.classList.toggle('hidden', !noticeCheck.checked);
      });

      // 表单提交：提交中禁用按钮并显示进度；失败留在浮窗内（不关窗、不丢已填）
      const submitBtn = panel.querySelector('[data-modal-submit="recruit-form-modal"]');
      const cancelBtn = panel.querySelector('[data-modal-cancel="recruit-form-modal"]');
      panel.querySelector('#recruit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (submitBtn?.disabled) return;
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '发布中…'; submitBtn.classList.add('opacity-50'); }
        if (cancelBtn) cancelBtn.disabled = true;
        // 提交中：四条关闭路径（Esc / 遮罩 / × / 取消）统一由 modal.js 挂起
        setModalBusy('recruit-form-modal', true, '[data-modal-submit="recruit-form-modal"]');
        let ok = false;
        try {
          ok = await _submitRecruitForm(ctx);
        } finally {
          setModalBusy('recruit-form-modal', false);
          if (!ok && panel.isConnected) {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '发布'; submitBtn.classList.remove('opacity-50'); }
            if (cancelBtn) cancelBtn.disabled = false;
          }
        }
      });
    },
  });
}

function _closeRecruitForm() {
  _recruitOrganizerPicker?.destroy();
  _recruitDeepPicker?.destroy();
  _recruitOrganizerPicker = null;
  _recruitDeepPicker = null;
  closeModal('recruit-form-modal');
}

/** D-868：历史专班承办方一次性补选（补选后服务端锁死）。 */
export function _openTaskforceScopeFill(tf, ctx) {
  const options = [
    { value: '', label: '请选择承办方' },
    { value: 'branch', label: '支部级（支委会）' },
    ...listActiveGroups().map((g) => ({ value: `group:${g.id}`, label: g.name })),
  ];
  openModal({
    id: 'tf-scope-fill',
    title: '补选专班承办方',
    width: '480px',
    bodyHtml: `
      <p class="text-sm text-gray-700 mb-3">专班「${esc(tf.name)}」的承办方待补。补选后不可修改。</p>
      <label for="tf-scope-fill-select" class="text-[11px] text-gray-500 mb-2 block font-medium">承办方 <span class="text-red-600">*</span></label>
      ${selectInput({ id: 'tf-scope-fill-select', options, className: 'w-full' })}
      <div class="form-actions justify-end mt-4">
        <button type="button" class="btn-outline" id="tf-scope-fill-cancel">取消</button>
        <button type="button" class="btn-accent-soft" id="tf-scope-fill-save">保存</button>
      </div>`,
  });
  document.getElementById('tf-scope-fill-cancel')?.addEventListener('click', () => closeModal('tf-scope-fill'));
  document.getElementById('tf-scope-fill-save')?.addEventListener('click', () => {
    const value = document.getElementById('tf-scope-fill-select')?.value || '';
    if (!value) { showToast('error', '请选择承办方'); return; }
    const updated = TaskForceRecordStore.update(tf.id, {
      organizingScope: value === 'branch' ? 'branch' : 'party-group',
      hostGroupId: value === 'branch' ? null : value.replace(/^group:/, ''),
      scopeFilledBy: AuthStore.getCurrentUser()?.personId || null,
      scopeFilledAt: new Date().toISOString(),
    });
    if (!updated) { showToast('error', '补选失败，请刷新后重试'); return; }
    closeModal('tf-scope-fill');
    showToast('success', '承办方已补选');
    _refreshPage?.(ctx);
  });
}

// ── 专班工作组发起（仅明确要求表决的事项才报送支委会） ──

/** 字段级错误（就地）：错误文本贴到字段旁，并同时写 aria-invalid / aria-describedby（R5A-11） */
export function _showRecruitFieldError(input, errId, msg) {
  const errEl = errId ? document.getElementById(errId) : null;
  if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
  if (input) {
    input.setAttribute('aria-invalid', 'true');
    if (errId) input.setAttribute('aria-describedby', errId);
    if (typeof input.focus === 'function') input.focus();
  }
  return false;
}

async function _submitRecruitForm(ctx) {
  const name = document.getElementById('rf-name')?.value?.trim();
  const task = document.getElementById('rf-task')?.value?.trim();
  const scopeValue = document.getElementById('rf-scope')?.value || '';
  const capacity = parseInt(document.getElementById('rf-capacity')?.value, 10);
  const deadline = document.getElementById('rf-deadline')?.value || '';
  const skills = document.getElementById('rf-skills')?.value?.trim() || '';
  const periodStart = document.getElementById('rf-period-start')?.value || '';
  const periodEnd = document.getElementById('rf-period-end')?.value || '';
  const notes = document.getElementById('rf-notes')?.value?.trim() || '';
  const requiresCommitteeVote = !!document.getElementById('rf-governance-vote')?.checked;
  const governanceReason = document.getElementById('rf-governance-reason')?.value?.trim() || '';

  // 预拟通知（选填，2026-08-05 支书裁决「表单内预拟通知·只跑一次」）
  const noticeWanted = !!document.getElementById('rf-notice-check')?.checked;
  const noticeTitle = document.getElementById('rf-notice-title')?.value?.trim();
  const noticeContent = document.getElementById('rf-notice-content')?.value?.trim();

  // 校验必填项（失败留在浮窗内，返回 false 让按钮恢复）
  if (!name) return _showRecruitFieldError(document.getElementById('rf-name'), 'rf-name-err', '请填写专班名称');
  if (!task) return _showRecruitFieldError(document.getElementById('rf-task'), 'rf-task-err', '请填写任务描述');
  if (!scopeValue) return _showRecruitFieldError(document.getElementById('rf-scope'), 'rf-scope-err', '请选择专班承办方');
  if (!capacity || capacity < 1 || capacity > 50) return _showRecruitFieldError(document.getElementById('rf-capacity'), 'rf-capacity-err', '请填写 1–50 之间的所需人数');
  if (!deadline) return _showRecruitFieldError(document.getElementById('rf-deadline'), 'rf-deadline-err', '请选择截止日期');
  if (requiresCommitteeVote && !governanceReason) return _showRecruitFieldError(document.getElementById('rf-governance-reason'), 'rf-governance-reason-err', '请写明要求支委会表决的制度或议程依据');

  // 获取初始成员（统一英文编码 role: 'deep'，T-190 修复 P1-2 中英文混用）
  const organizers = _recruitOrganizerPicker?.getSelected() || [];
  const deepParticipants = _recruitDeepPicker?.getSelected() || [];
  const members = [
    ...organizers.map((personId) => ({ personId, role: 'organizer', contributions: [] })),
    ...deepParticipants.filter((personId) => !organizers.includes(personId)).map((personId) => ({ personId, role: 'deep', contributions: [] })),
  ];

  // 未赋权软提示（2026-10-01 批次 326 · 支书裁定 `SOP-G-2-①` ＝ 乙）：初始成员里没有组织者
  //   ⇒ 本专班尚未完成赋权（专班组织者也可在后续「定人定责定岗」中指定）⇒ 提交前软提示一次，
  //   **可继续提交**。机制同「本位」nudge（单一源 `components/ui/modal.js::confirmWriteWithoutGrant`）。
  if (!members.some(m => m.role === 'organizer')) {
    const _grantOk = await confirmWriteWithoutGrant({ subject: '专班', context: name });
    if (!_grantOk) return false;
  }

  // 构建专班记录
  // 普通事项直接进入招募；只有勾选明确表决依据时才进入 pending_review。
  const record = {
    name,
    task,
    organizingScope: scopeValue === 'branch' ? 'branch' : 'party-group',
    hostGroupId: scopeValue === 'branch' ? null : scopeValue.replace(/^group:/, ''),
    status: requiresCommitteeVote ? 'pending_review' : 'recruiting',
    manager: AuthStore.getCurrentUser()?.personId || null,
    initiator: AuthStore.getCurrentUser()?.personId || null,
    governanceRequired: requiresCommitteeVote,
    governanceReason: requiresCommitteeVote ? governanceReason : '',
    members,
    capacity,
    deadline,
    activityId: null, // T-190 修复：招募表单无活动关联字段，原 activityId 未声明抛 ReferenceError
    createdAt: todayLocal(),
  };

  // 附加可选字段
  if (skills) record.skills = skills;
  if (periodStart && periodEnd) record.period = `${periodStart} ~ ${periodEnd}`;
  if (notes) record.notes = notes;

  try {
    const actorId = AuthStore.getCurrentUser()?.personId;
    const created = await TaskForceRecordStore.create(record);
    // 做事即销待办：专班创建即完成赋权 → 销组织委员「专班赋权」待办
    if (created) TodoStore.completeBySource(TodoSourceType.TASKFORCE, created.id);
    // T-190 同步赋权：追加审计快照 + 通知初始成员（主源已由招募写入，原则7 不重复填写）
    if (created && members.length > 0) {
      const permissionKeysByRole = readWorkgroupPermissionEditor(document.getElementById('recruit-form'), 'taskforce-create', { includeDefaults: true, kind: 'taskforce' });
      await AuthStore.recordProjectGrants(created.id, members, actorId, { permissionKeysByRole });
    }
    // 治理按事项而定：只有表单记录了制度/议程依据时才报送支委会；其余事项直接进入招募。
    let submitOk = !requiresCommitteeVote;
    if (created && requiresCommitteeVote) {
      const submitted = TaskForceRecordStore.submitForCommittee(created.id, { kind: 'initiate', by: actorId, note: '' });
      submitOk = !!submitted;
      if (!submitOk) showToast('error', `专班「${name}」已创建，但提交明确表决事项失败，请稍后重试`);
    }
    if (created && submitOk) showToast('success', requiresCommitteeVote
      ? `专班「${name}」已报送支委会表决`
      : `专班「${name}」已创建并进入招募`);

    // 预拟通知「只跑一次」（2026-08-05）：勾选即发布一条；未填标题时用专班名称兜底。
    // R-22（2026-09-13）：系统派生通知改由服务端生成（kind 注册表复算授权 + 落点；标题/正文为发布人所填）
    if (created && noticeWanted) {
      NoticeStore.addSystem('taskforce-notice-draft', created.id, {
        title: noticeTitle || `专班招募：${name}`,
        content: noticeContent,
        deadline,
        taskforceName: name,
      });
      showToast('success', '已发布通知');
    }

    _closeRecruitForm();
    // 刷新看板
    setState({});
    return true;
  } catch (err) {
    console.error('[recruit-form] 创建专班失败：', err);
    showToast('error', '发布失败，请重试');
    return false;
  }
}

// ── 活动进度区块已迁出（2026-10-20 第三轮 IA 判例④）──
// 原 `_renderActivityProgress` 在此渲染全部活动查询 + 材料出口 + 确认完成；
// 它属于「活动」对象而非「专班」，与组织台「活动日历」重复，且「确认完成」是绕过归档闸门的假归档。
// 现承载面＝`entries/tabs/org/activity-calendar-tab.js` 的「活动进展」分段
// （组件单一源 `components/governance/views/activity-progress.js`，文案改为「标记完成」）。
// ⚠ 不得在本文件重新长出活动查询 / 活动收尾按钮。
