// role: [工程师]+[AI]
// entries/tabs/org/taskforce-tab-blocks.js — 专班详情九个写块（S4 批次 667 自 taskforce-tab.js 切出）
// 边界：只渲染 / 绑定 #tf-sec-* 容器；共享 helper / 定位态经 core，解散弹窗经 cards。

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
import { loadTaskforceReviews, addTaskforceReview, updateReviewById } from '../../../services/governance/review.js?v=20261120a';
import { TodoStore, TodoSourceType, TodoCategory, TodoActionType, TodoStatus } from '../../../services/governance/todo.js?v=20261120a';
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
import { recordFormShell, textInput, selectInput, textareaField } from '../../../components/ui/forms.js?v=20261120a';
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

import { getTfOpenId, getTfDetailCtx, _tfById, _tfAssignsOf, _tfLegacyRowsOf, _tfAllRowsOf, _tfContribTextOf, _tfContribMetaOf, _tfContribStatusOf, _tfSubsData, _tfSaveSubs, _tfSubTableHtml } from './taskforce-tab-core.js?v=20261120a';
import { _showTaskforceDissolutionDialog } from './taskforce-tab-cards.js?v=20261120a';

let _tfContribPicker = null; // 专班详情：成员贡献录入多选（立项③阶段b）

export const _TASK_STATUS_LABEL = { open: '待开始', in_progress: '进行中', completed: '已完成', cancelled: '已取消' };
export const _OUTPUT_STATUS_LABEL = { draft: '待登记', pending: '待处理', submitted: '已登记', accepted: '已确认', archived: '已归档' };

export async function _tfRenderTasksBlock(panel, tf, ctx = {}) {
  const mount = panel.querySelector('#tf-sec-tasks');
  if (!mount) return;
  mount.innerHTML = '<div class="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-500">正在读取登记任务与产出…</div>';
  try {
    const [tasks, outputs] = await Promise.all([
      TaskForceRecordStore.listWorkgroupTasks(tf.id),
      TaskForceRecordStore.listWorkgroupOutputs(tf.id),
    ]);
    if (getTfOpenId() !== tf.id || !mount.isConnected) return;
    const taskById = new Map(tasks.map((task) => [task.id, task]));
    const closedCount = tasks.filter((task) => TASK_TERMINAL_STATUSES.includes(task.status)).length;
    const closedOutputCount = outputs.filter((output) => OUTPUT_TERMINAL_STATUSES.includes(output.status)).length;
    const packageEnabled = ctx.taskforcePackageEnabled !== false;
    const unfinishedTasks = tasks.filter((task) => ['open', 'in_progress'].includes(task.status));
    const unfinishedOutputs = outputs.filter((output) => !OUTPUT_TERMINAL_STATUSES.includes(output.status));
    const closureReady = tasks.length > 0 && unfinishedTasks.length === 0 && unfinishedOutputs.length === 0;
    const pendingDissolution = tf.committeeRequest?.kind === 'dissolve' && tf.committeeRequest.status === 'pending';
    const needsPurposeRepair = tf.status === 'active' && tasks.length === 0;
    mount.innerHTML = `
      <section aria-labelledby="tf-task-output-title">
        <div class="flex items-start justify-between gap-3 mb-2">
          <div>
            <h4 id="tf-task-output-title" class="font-title-cn text-sm font-semibold text-gray-700">任务清单与产出记录</h4>
            <p class="mt-1 text-xs leading-5 text-gray-500">结束前须闭合所有登记任务与产出；历史记录保留。纪检考察仅在事项明确要求时办理。</p>
          </div>
          <span class="text-[11px] text-gray-500 flex-shrink-0">任务 ${closedCount}/${tasks.length} · 产出 ${closedOutputCount}/${outputs.length}</span>
        </div>
        ${tasks.length ? `<ul class="space-y-2">${tasks.map((task) => `
          <li class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
            <div class="min-w-0 flex-1">
              <p class="text-xs text-gray-700">${esc(task.title)}${task.isPurpose ? '<span class="ml-1 text-[11px] text-gray-500">工作组主任务</span>' : ''}</p>
              <p class="mt-0.5 text-xs text-gray-500">${_TASK_STATUS_LABEL[task.status] || '状态待核'}${task.completedAt ? ` · ${String(task.completedAt).slice(0, 10)}完成` : ''}</p>
            </div>
            ${tf.status === 'active' && ['open', 'in_progress'].includes(task.status) ? `<div class="flex gap-1.5">
              ${task.status === 'open' ? `<button type="button" class="btn-outline tf-task-status-btn text-xs px-2 py-1" data-task-id="${esc(task.id)}" data-status="in_progress">开始办理</button>` : ''}
              <button type="button" class="btn-accent-soft tf-task-status-btn text-xs px-2 py-1" data-task-id="${esc(task.id)}" data-status="completed">标记完成</button>
            </div>` : ''}
          </li>`).join('')}</ul>` : emptyStateHtml({ text: '暂无登记任务', variant: 'inline' })}
        ${tf.status === 'active' && (packageEnabled || needsPurposeRepair) ? `<form id="tf-new-task-form" class="mt-2 flex flex-wrap gap-2">
          <label class="sr-only" for="tf-new-task-title">新增任务名称</label>
          ${textInput({
            id: 'tf-new-task-title',
            placeholder: needsPurposeRepair ? '核对并补登记工作组主任务' : '登记一项新任务',
            className: 'min-w-0 flex-1',
            attrs: 'name="title" required maxlength="160"',
          })}
          <button class="btn-outline px-3 py-1.5 text-xs" type="submit">${needsPurposeRepair ? '补登记主任务' : '添加任务'}</button>
        </form>` : ''}
        <div class="mt-3">
          <h5 class="mb-1.5 text-xs font-semibold text-gray-600">产出记录（${outputs.length}）</h5>
          ${outputs.length ? `<ul class="space-y-1">${outputs.map((output) => `<li class="rounded-lg border border-gray-100 px-3 py-2 text-[11px] text-gray-600">${esc(output.title)}${output.taskId && taskById.has(output.taskId) ? ` · ${esc(taskById.get(output.taskId).title)}` : ''} · ${_OUTPUT_STATUS_LABEL[output.status] || '状态待核'}</li>`).join('')}</ul>` : '<p class="text-xs text-gray-500">尚无登记产出</p>'}
        </div>
        ${tf.status === 'active' ? `<div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2">
          <p class="text-xs text-gray-600">${pendingDissolution ? '收尾事项已提交支委会，等待表决。' : closureReady ? '任务与产出均已闭合，可以结束工作组。' : '全部任务与产出闭合后，才可以结束工作组。'}</p>
          ${pendingDissolution ? '<span class="text-[11px] text-[var(--status-warning-text)]">待事项表决</span>' : `<button type="button" id="btn-dissolve-tf" class="btn-md btn-md-red" ${closureReady ? '' : 'disabled title="请先闭合全部登记任务与产出"'}>结束工作组</button>`}
        </div>` : ''}
        ${tf.status === 'active' && (packageEnabled || unfinishedTasks.length > 0) ? `<form id="tf-new-output-form" class="mt-2 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
          <label class="sr-only" for="tf-new-output-title">新增产出名称</label>
          ${textInput({ id: 'tf-new-output-title', placeholder: '登记已提交的工作产出', className: 'min-w-0', attrs: 'name="title" required maxlength="160"' })}
          <label class="sr-only" for="tf-new-output-task">关联任务</label>
          ${selectInput({
            id: 'tf-new-output-task',
            options: [
              ...(packageEnabled ? [{ value: '', label: '不关联具体任务' }] : []),
              ...(packageEnabled ? tasks : unfinishedTasks).map((task) => ({ value: task.id, label: task.title })),
            ],
            attrs: packageEnabled ? 'name="taskId"' : 'name="taskId" required',
          })}
          <button class="btn-outline px-3 py-1.5 text-xs" type="submit">登记产出</button>
        </form>` : ''}
        ${tf.status === 'active' && !packageEnabled ? `<p class="mt-2 text-xs text-[var(--status-warning-text)]">本支部已停用专班工作组：不再登记新任务；可完成既有任务，并为在办任务登记收尾产出。${needsPurposeRepair ? '该历史工作组缺少主任务，请核对原记录后补登记。' : ''}</p>` : ''}
      </section>`;
    mount.querySelector('#tf-new-task-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const input = form.elements.title;
      const title = input.value.trim();
      if (!title) return;
      const button = form.querySelector('button'); button.disabled = true;
      try {
        await TaskForceRecordStore.createWorkgroupTask(tf.id, { title, isPurpose: needsPurposeRepair });
        showToast('success', needsPurposeRepair ? '主任务已补登记' : '任务已登记');
        _refreshTfBlock('tf-sec-tasks');
      } catch (error) {
        button.disabled = false;
        showToast('error', `任务登记失败：${describeWriteError(error)}`);
      }
    });
    mount.querySelector('#tf-new-output-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const title = form.elements.title.value.trim();
      if (!title) return;
      const button = form.querySelector('button'); button.disabled = true;
      try {
        await TaskForceRecordStore.createWorkgroupOutput(tf.id, {
          title, taskId: form.elements.taskId.value || null,
        });
        showToast('success', '产出已登记并保留历史');
        _refreshTfBlock('tf-sec-tasks');
      } catch (error) {
        button.disabled = false;
        showToast('error', `产出登记失败：${describeWriteError(error)}`);
      }
    });
    mount.querySelectorAll('.tf-task-status-btn').forEach((button) => button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await TaskForceRecordStore.updateWorkgroupTask(tf.id, button.dataset.taskId, { status: button.dataset.status });
        showToast('success', button.dataset.status === 'completed' ? '任务已标记完成' : '任务已进入办理中');
        _refreshTfBlock('tf-sec-tasks');
      } catch (error) {
        button.disabled = false;
        showToast('error', `任务状态更新失败：${describeWriteError(error)}`);
      }
    }));
    mount.querySelector('#btn-dissolve-tf')?.addEventListener('click', () => _showTaskforceDissolutionDialog(tf));
  } catch (error) {
    if (getTfOpenId() !== tf.id || !mount.isConnected) return;
    console.warn('[taskforce-tab] 登记任务读取失败：', error);
    mount.innerHTML = emptyStateHtml({
      text: '登记任务读取失败',
      variant: 'inline',
      actionHtml: '<button type="button" class="btn-outline" data-tf-tasks-retry>重新载入</button>',
    });
    mount.querySelector('[data-tf-tasks-retry]')?.addEventListener('click', () => _refreshTfBlock('tf-sec-tasks'));
  }
}

// ── 写块①工作组成员（统一列表与权限编辑器；保存走事务式成员/授权接口） ──
export async function _tfRenderRolesBlock(panel, tf, ctx) {
  const mount = panel.querySelector('#tf-sec-roles');
  if (!mount) return;
  const workgroupId = tf.workgroupId || `wg-taskforce-${tf.id}`;
  const isClosedHistory = isTaskforceTerminalStatus(tf.status);
  const isDisabledHistory = ctx.taskforcePackageEnabled === false && isClosedHistory;
  const canEdit = !isClosedHistory;
  const legacyRows = _tfLegacyRowsOf(tf);
  mount.innerHTML = '<div class="text-xs text-gray-500">正在读取工作组成员与授权…</div>';
  let grants = [];
  let grantsError = '';
  try {
    grants = await getAdapter().workgroups.grants.list(workgroupId);
  } catch (error) {
    grantsError = error?.message || '读取工作组授权失败';
  }
  if (getTfOpenId() !== tf.id || !mount.isConnected) return;
  const storedMembers = mockDB.workgroupMembers.filter((row) => row.workgroupId === workgroupId && row.status !== 'removed');
  const members = storedMembers.length ? workgroupMembers(storedMembers) : _tfAssignsOf(tf);
  const _meId = AuthStore.getCurrentUser()?.personId;
  // A03：转交要求「先有现任组织者」（写口否则必然失败）⇒ 无组织者时不渲染「转交」，
  //   改为提示在下方工作组成员编辑中指定（复用现有编辑面）。
  const _organizerId = organizerOf('taskforce', tf.id);
  const _canInitiateTransfer = canTransferOrganizer('taskforce', tf.id, _meId);
  const _canTransfer = _canInitiateTransfer && !!_organizerId;
  const editorCanEdit = canEdit && !grantsError;
  mount.innerHTML = `
    ${isClosedHistory ? `<p class="mb-2 text-xs text-gray-500">工作组已结束，成员与授权记录只读保留。${isDisabledHistory ? '本支部已停用该能力包。' : ''}</p>` : ''}
    ${_canTransfer && !isClosedHistory ? '<div class="mt-4 flex justify-end"><button id="btn-transfer-tf-org" type="button" class="btn-outline min-h-10 px-3 text-sm">转交组织者</button></div>' : ''}
    ${_canInitiateTransfer && !_organizerId && !isClosedHistory ? '<p class="mt-4 text-xs text-gray-500">本专班尚未指定组织者：请在下方工作组成员中把一人设为组织者。</p>' : ''}
    ${renderWorkgroupMemberEditor({ workgroupId, kind: 'taskforce', canEdit: editorCanEdit, members, grants, legacyRows })}
    ${grantsError ? `<p class="mt-2 text-xs text-red-700" role="status">${esc(grantsError)}。${canEdit ? '为避免覆盖现有授权，成员编辑暂不可用。' : '授权明细暂不可读取。'}</p>` : ''}`;

  bindWorkgroupMemberEditor(mount, { onSaved: async () => {
    // 保留原专班赋权完成待办的联动；事务接口成功后刷新服务端镜像。
    TodoStore.completeBySource(TodoSourceType.TASKFORCE, tf.id);
    persist();
    try {
      await settleWrites();
    } catch (error) {
      showToast('error', '成员与授权已保存，但专班待办同步失败；页面未刷新，请刷新后核对待办。');
      console.warn('[org-taskforce] 专班成员已保存，但待办快照未结算：', error);
      return;
    }
    // 语义 API 已原子保存成员与授权；重载工作区以从服务端重新读取名单和角色镜像。
    window.location.reload();
  } });

  // 转交组织者（2026-10-01 批次 327 · SOP-G-2-② · 支书裁「乙：直接转交 ＋ 留痕」）：
  //   与「保存角色」并列但**语义更窄**——只换组织者（旧人退出、新人接手），立即生效并留痕；
  //   判据 / 写口 / 弹窗全在 organizer-transfer.js（单一源）。
  mount.querySelector('#btn-transfer-tf-org')?.addEventListener('click', () => {
    openOrganizerTransfer({
      subject: 'taskforce', scopeRef: tf.id, subjectName: tf.name,
      onDone: () => setState({}),
    });
  });
}

// ── 写块②历史分工（只读历史工作量；逐条核验独立为写块②b，代录独立为写块③） ──
export function _tfRenderWorkBlock(panel, tf) {
  const mount = panel.querySelector('#tf-sec-work');
  if (!mount) return;
  let html = '';
  if (tf.status === 'active' || tf.status === 'completed' || tf.status === 'archived') {
    // 只在解散事项已有明确表决依据并已提交时显示待表决状态；收尾操作在任务/产出区展示。
    const tfPendReq = (tf.committeeRequest && tf.committeeRequest.status === 'pending') ? tf.committeeRequest : null;
    html += (tfPendReq && tfPendReq.kind === 'dissolve')
      ? `<div class="mb-2 flex items-center justify-end gap-2">
          <span class="text-xs px-2 py-1 rounded-full bg-amber-50 text-[var(--status-warning-text)]">待事项表决</span>
          <span class="text-xs text-gray-500">${tfPendReq.by ? getPersonName(tfPendReq.by) : '组织委员'} ${String(tfPendReq.at || '').slice(0, 16).replace('T', ' ')} 已报送支委会表决</span>
        </div>`
      : '';
    html += `
      <p class="mb-2 text-[13px] leading-5 text-gray-500">历史分工记录：旧版成员贡献字段中的历史记录，与「任务与过程」中的工作产出分别保存、不自动迁移；待核条目在「贡献核验」下方逐条处理。</p>
      <div class="rounded-lg px-3 py-1" id="tf-work-host"></div>`;
  }
  mount.innerHTML = html;

  // 工作量汇总：接引擎实例（行 HTML 原样；首列＝人，按规矩配姓名搜索）
  const workHost = mount.querySelector('#tf-work-host');
  if (workHost) {
    renderFilteredList(workHost, {
      stateKey: `org-taskforce-work-${tf.id}`,
      rows: _tfAllRowsOf(tf).filter((member) => (member.contributions || []).length > 0 || member.role !== 'participant'),
      keyword: { keys: ['personId'], placeholder: '搜索成员姓名…', get: (m) => getPersonName(m.personId) },
      countUnit: '人',
      listClass: 'space-y-0',
      emptyMessage: '暂无成员',
      rowHtml: (m) => {
        const contribCount = (m.contributions || []).length;
        const contribList = (m.contributions || []).length > 0
          ? `<ul class="mt-1 space-y-0.5">${m.contributions.map(c =>
              `<li class="text-[12px] text-gray-500 pl-2">${_tfContribTextOf(c)}<span class="text-xs text-gray-500">${_tfContribMetaOf(c)}</span><span class="ml-1 align-middle">${_tfContribStatusOf(c)}</span></li>`
            ).join('')}</ul>`
          : emptyStateHtml({ text: '暂无贡献记录', variant: 'inline', className: 'pl-2' });
        return `
        <div class="py-2 border-b border-gray-50 last:border-b-0">
          <div class="flex items-center justify-between">
            <a href="${getBasePath()}person.html?id=${encodeURIComponent(m.personId)}" class="text-xs font-medium text-gray-700 hover:text-[var(--app-accent-soft-text)] transition-colors" title="查看完整档案">${esc(getPersonName(m.personId))}</a>
            <div class="flex items-center gap-2">
              ${badgeHtml(m.role === 'participant' ? '历史记录待核' : (m.role || '深度参与者'), m.role === 'participant' ? 'warning' : 'neutral')}
              <span class="text-xs text-gray-500">贡献 ${contribCount} 项</span>
            </div>
          </div>
          ${contribList}
        </div>`;
      },
    });
  }
}

// ── 写块②b逐条核验（独立顶层区；代录表单独立为写块③） ──
export function _tfRenderVerifyBlock(panel, tf) {
  const mount = panel.querySelector('#tf-sec-verify');
  if (!mount) return;
  if (tf.status !== 'active') { mount.innerHTML = ''; return; }
  const currentUserId = AuthStore.getCurrentUser()?.personId || '';
  const contribVerifyRows = [];
  // B批 R3-3：成员贡献=成员填报 → 组织委员逐条核（同意入档 / 退回补料，留痕）
  (tf.members || []).forEach(m => {
    if (!m || !m.personId) return;
    (m.contributions || []).forEach(c => {
      if (c && typeof c === 'object' && c.id) contribVerifyRows.push({ ...c, _memberName: getPersonName(m.personId) });
    });
  });
  mount.innerHTML = `
    <div class="mb-2 flex items-center justify-between gap-2">
      <h4 class="font-title-cn text-sm font-semibold text-gray-700">逐条核验 <span class="text-xs font-normal text-gray-500">· 核验旧版贡献记录；新工作产出在「任务与过程」登记</span></h4>
      <span class="text-xs text-gray-500">共 ${contribVerifyRows.length} 条</span>
    </div>
    <div class="rounded-lg bg-gray-50 p-2.5"><div id="tf-verify-host"></div></div>`;

  // 逐条核验：接引擎实例（行 HTML 原样；原空态文案迁为 emptyMessage；行内含成员姓名，按规矩配姓名搜索）
  const verifyHost = mount.querySelector('#tf-verify-host');
  if (!verifyHost) return;
  renderFilteredList(verifyHost, {
    stateKey: `org-taskforce-verify-${tf.id}`,
    rows: contribVerifyRows,
    keyword: { keys: ['_memberName'], placeholder: '搜索成员姓名…' },
    countUnit: '条',
    listClass: 'space-y-2',
    emptyMessage: '暂无待核条目',
    rowHtml: (c) => {
      const actions = c.verifiedStatus ? '' : `
            <button class="btn-action-green tf-contrib-verify-btn px-2.5 py-1 flex-shrink-0" data-contrib-id="${c.id}" data-decision="approve">同意入档</button>
            <button class="btn-outline tf-contrib-verify-btn px-2.5 py-1 flex-shrink-0" data-contrib-id="${c.id}" data-decision="reject">退回补料</button>`;
      return `
            <div class="flex items-start gap-2 rounded-lg bg-white px-2.5 py-1.5">
              <div class="flex-1 min-w-0">
                <p class="text-xs text-gray-700 leading-snug">${_tfContribTextOf(c)}</p>
                <p class="text-xs text-gray-500 mt-0.5">${c._memberName}${_tfContribMetaOf(c)}</p>
                ${c.rejectNote ? `<p class="text-xs text-red-600 mt-0.5">退回原因：${c.rejectNote}</p>` : ''}
              </div>
              <div class="flex items-center gap-1.5 flex-shrink-0">${_tfContribStatusOf(c)}${actions}</div>
            </div>`;
    },
  });
  // 逐条核验（同意入档 / 退回补料，留痕）——事件委托挂宿主（引擎翻页/筛选会重绘行，行内直接绑定会失效）
  verifyHost.addEventListener('click', (e) => {
    const btn = e.target.closest('.tf-contrib-verify-btn');
    if (!btn) return;
    const contribId = btn.dataset.contribId;
    const decision = btn.dataset.decision;
    if (decision === 'approve') {
      const res = TaskForceRecordStore.verifyContributions(tf.id, { contributionIds: [contribId], decision: 'approve', by: currentUserId });
      if (!res || res.updated === 0) { showToast('info', '该条目已核验或不存在'); return; }
      showToast('success', '已同意入档');
    } else {
      // 退回补料需填原因（与 vote-summary-panel 的 window.prompt 先例一致）
      const reason = window.prompt('请填写退回原因（必填，将随留痕展示给成员）：', '');
      if (reason === null) return; // 取消
      if (!String(reason || '').trim()) { showToast('error', '请填写退回原因'); return; }
      const res = TaskForceRecordStore.verifyContributions(tf.id, { contributionIds: [contribId], decision: 'reject', by: currentUserId, note: String(reason).trim() });
      if (!res || res.updated === 0) { showToast('info', '该条目已核验或不存在'); return; }
      showToast('success', '已退回补料（留痕含原因）');
    }
    _refreshTfBlock('tf-sec-verify');
    _refreshTfBlock('tf-sec-work');
  });
}

// ── 写块③组织委员代录（独立容器：核验/其他写块操作不触碰本块未提交草稿） ──
export function _tfRenderContribBlock(panel, tf, ctx) {
  const mount = panel.querySelector('#tf-sec-contrib');
  if (!mount) return;
  const { accent, accentBorder } = ctx;
  const currentUserId = AuthStore.getCurrentUser()?.personId || '';
  if (_tfContribPicker) { _tfContribPicker.destroy(); _tfContribPicker = null; }
  if (tf.status !== 'active') { mount.innerHTML = ''; return; }

  mount.innerHTML = `
    <!-- 组织委员代录（兜底）：单条 desc + 选人（B批 R3-3，代录后仍需逐条核） -->
    <div class="mt-3 rounded-lg bg-white p-2.5 border border-dashed border-gray-200">
      <h4 class="font-title-cn text-sm font-semibold text-gray-700 mb-1">组织委员代录（兜底）<span class="text-xs font-normal text-gray-500">· 单条代录成员产出，代录后仍需逐条核</span></h4>
      <div class="flex flex-col md:flex-row gap-2">
        <div id="tf-contrib-picker" class="w-48 flex-shrink-0"></div>
        <textarea id="tf-contrib-desc" rows="1" placeholder="贡献说明，如：完成活动策划与执行排期…" class="input-flat flex-1 min-w-[160px] resize-none"></textarea>
        <button id="btn-add-tf-contrib" class="btn-accent-soft text-xs px-3 py-2 flex-shrink-0" >代录</button>
      </div>
    </div>`;

  const tfAssigns = _tfAssignsOf(tf);
  const contribEl = mount.querySelector('#tf-contrib-picker');
  if (contribEl) {
    const contribMemberIds = tfAssigns.map(m => m.personId);
    _tfContribPicker = new PersonPicker({
      mode: 'single',
      placeholder: '选择成员',
      accentColor: accent,
      initialIds: [],
      filter: (person) => contribMemberIds.includes(person.id),
      onSelect: () => {},
    });
    _tfContribPicker.render(contribEl);
  }

  // 代录提交：成功仅重置自身（选人/说明清空），另刷新写块②（新增待核条目与工作量计数）
  mount.querySelector('#btn-add-tf-contrib')?.addEventListener('click', async () => {
    const desc = (mount.querySelector('#tf-contrib-desc')?.value || '').trim();
    if (!desc) { showToast('error', '请填写贡献说明'); return; }
    const ids = _tfContribPicker ? _tfContribPicker.getSelected() : [];
    if (ids.length === 0) { showToast('error', '请选择要代录的成员'); return; }
    // 本位 nudge（2026-09-23 支书裁定 · 单一源 `components/ui/modal.js::confirmNudge`）：
    //   **专班的承担人（组织者）**是这一步的本位（本台是「组织委员代录（兜底）」位，代录属**例外代办**）
    //   ⇒ 操作人不是该专班组织者时，**写库前**弹一次确认（点「仍由我继续」才继续）。
    //   弹窗**必须点按钮才能关**（不点遮罩 / 不按 Esc / 不自动超时）；「取消」＝放弃本次代录。
    if (!isTaskforceOrganizer(currentUserId, tf.id)) {
      const _homeOk = await confirmNudge({ nudgeKey: 'taskforce-upload', context: tf.name });
      if (!_homeOk) return;
    }
    // R9 Task 4.2：addContributions 已改为异步（先写工作组主源 workgroup_outputs，再回镜像）——
    //   成功提示必须等主源写入完成，避免「界面说代录成功、产出表没写」。
    const res = await TaskForceRecordStore.addContributions(tf.id, { personIds: ids, desc, by: currentUserId });
    if (!res) { showToast('error', '代录失败：贡献说明为空或所选人员非该专班成员'); return; }
    showToast('success', `已代录 ${res.added} 名成员产出，请逐条核验`);
    _refreshTfBlock('tf-sec-verify');
    _refreshTfBlock('tf-sec-work');
    _refreshTfBlock('tf-sec-contrib');
  });
}

// ── 写块④报名区（报名/审核写主源与名额 → 整页刷新，行为不变） ──
export function _tfRenderSignupBlock(panel, tf, ctx) {
  const mount = panel.querySelector('#tf-sec-signup');
  if (!mount) return;
  const { accent, accentBorder } = ctx;
  const currentUserId = AuthStore.getCurrentUser()?.personId || '';
  if (!isTaskforceActiveStatus(tf.status)) { mount.innerHTML = ''; return; }
  const filled = _tfAssignsOf(tf).length;

  const tfSignups = SignupStore.getAll().filter(s => s.sourceType === 'taskforce' && s.sourceId === tf.id);
  const tfReviewerId = resolveSignupReviewer('taskforce', tf.id);
  const isTfReviewer = !!currentUserId && tfReviewerId === currentUserId;
  const approvedSignups = tfSignups.filter(s => s.status === SignupStatus.APPROVED);
  const pendingSignups = tfSignups.filter(s => s.status === SignupStatus.PENDING);
  const rejectedSignups = tfSignups.filter(s => s.status === SignupStatus.REJECTED);
  const cancelledSignups = tfSignups.filter(s => s.status === SignupStatus.CANCELLED);
  const otherSignupTxt = [
    ...rejectedSignups.map(s => `${getPersonName(s.personId)}（已拒绝）`),
    ...cancelledSignups.map(s => `${getPersonName(s.personId)}（已取消）`),
  ].join('、');

  const _roleText = (r) => (r === 'participant' ? '历史身份待核' : r === 'organizer' ? '组织者' : '深度参与');
  // 统一检索引擎行数据：已通过 + （审批人视角）待审核，按人；≤8 行引擎自动不渲染检索条
  const signupListRows = [
    ...approvedSignups.map(s => ({ ...s, name: getPersonName(s.personId), role: _roleText(s.role), _pendingRow: false })),
    ...(isTfReviewer ? pendingSignups.map(s => ({ ...s, name: getPersonName(s.personId), role: _roleText(s.role), _pendingRow: true })) : []),
  ];
  mount.innerHTML = `
    <div>
      <div class="flex items-center justify-between mb-2">
        <h4 class="font-title-cn text-sm font-semibold text-gray-700">工作组申请记录（${approvedSignups.length}）<span class="text-xs font-normal text-gray-500">· 成员 ${filled}/${tf.capacity}</span></h4>
      </div>
      <div id="tf-signup-list"></div>
      ${otherSignupTxt ? `<p class="text-[11px] text-gray-500 mt-1">${otherSignupTxt}</p>` : ''}
    </div>`;

  const signupHost = mount.querySelector('#tf-signup-list');
  renderFilteredList(signupHost, {
    stateKey: `org-taskforce-signup-${tf.id}`,
    rows: signupListRows,
    keyword: personKeyword(),
    facets: personFacets({ roleLabel: roleLabelOf }),
    countUnit: '人',
    listClass: 'space-y-0',
    emptyMessage: '暂无报名',
    rowHtml: (s) => `
      <div class="flex items-center gap-2 py-1.5">
        <a href="${getBasePath()}person.html?id=${encodeURIComponent(s.personId)}" class="text-xs font-medium text-gray-700 hover:text-[var(--app-accent-soft-text)] transition-colors" title="查看完整档案">${esc(getPersonName(s.personId))}</a>
        <span class="text-[11px] text-gray-500">${esc(s.role)}</span>
        ${s.note ? `<span class="text-[11px] text-gray-500 truncate max-w-[120px]">${esc(s.note)}</span>` : ''}
        ${s._pendingRow
          ? `<span class="ml-auto flex items-center gap-1.5">
              ${s.role === 'participant' ? '<span class="text-[11px] text-[var(--status-warning-text)]">历史身份待核，不得转为成员</span>' : '<button type="button" class="btn-accent-soft btn-sm tf-signup-review-btn" data-signup-id="' + esc(s.id) + '" data-approve="1">通过</button>'}
              <button type="button" class="btn-outline btn-sm tf-signup-review-btn" data-signup-id="${esc(s.id)}" data-approve="0">拒绝</button>
            </span>`
          : badgeHtml('已通过', 'success')}
      </div>`,
  });

  // 专班的新申请从专班详情页选择组织者/深度参与者；本台只处理已有申请。
  // 审核按钮事件委托（引擎筛选重渲染后仍可点）
  signupHost.addEventListener('click', async (e) => {
    const btn = e.target.closest('.tf-signup-review-btn');
    if (!btn) return;
    const res = await SignupStore.review(btn.dataset.signupId, { approve: btn.dataset.approve === '1', reviewer: currentUserId });
    if (!res.ok) { showToast('error', res.reason || '操作失败'); return; }
    showToast('success', btn.dataset.approve === '1' ? '已通过该报名' : '已拒绝该报名');
    setState({});
  });
}

// ── 写块⑤子记录（考察只读展示 + 材料记录添加/删除；写口仅材料） ──

export function _tfRenderSubsBlock(panel, tf, ctx) {
  const mount = panel.querySelector('#tf-sec-subs');
  if (!mount) return;
  const { accent, accentBorder } = ctx;
  const currentUserId = AuthStore.getCurrentUser()?.personId || '';
  const tfSubs = _tfSubsData(tf.id);
  const ins = _tfSubTableHtml('inspection', tfSubs.inspection, true);
  const mat = _tfSubTableHtml('materials', tfSubs.materials);
  const inspectionHtml = tfSubs.inspection.length ? ins.shellHtml : '';

  mount.innerHTML = `
    <div class="mt-3">
      <h4 class="font-title-cn text-sm font-semibold text-gray-700 mb-2">子记录</h4>
      ${inspectionHtml /* 仅有明确事项并已有记录时展示；新事项不被误导成必须考察 */}
      ${mat.shellHtml}
    </div>`;

  // 考察仅是按事项要求产生的记录；有记录时保留只读查询，没有时不展示空的流程入口。
  if (tfSubs.inspection.length) {
    renderFilteredList(mount.querySelector('#tf-sub-host-inspection'), {
      stateKey: `org-taskforce-subs-inspection-${tf.id}`,
      rows: tfSubs.inspection,
      keyword: { keys: ['person', 'content'], placeholder: '搜索被考察人 / 考察内容…' },
      countUnit: '条',
      table: ins.table,
      emptyMessage: '暂无记录',
      rowHtml: ins.rowHtml,
    });
  }
  const matHost = mount.querySelector('#tf-sub-host-materials');
  renderFilteredList(matHost, {
    stateKey: `org-taskforce-subs-materials-${tf.id}`,
    rows: tfSubs.materials,
    keyword: { keys: ['name', 'author'], placeholder: '搜索材料名称 / 提交人…' },
    countUnit: '条',
    table: mat.table,
    emptyMessage: '暂无记录',
    rowHtml: mat.rowHtml,
  });

  // 材料记录添加（内联表单）——成功仅刷新本容器
  mount.querySelectorAll('.sub-add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type; // 仅 materials（attendance/inspection 只读无此按钮）
      const panelEl = btn.closest('.mt-3');
      const existing = panelEl?.querySelector('.record-form-shell');
      if (existing) { existing.remove(); return; }

      const formHtml = recordFormShell({
        title: '添加材料记录',
        saveText: '保存',
        accent,
        accentBorder,
        body: `
          ${textInput({ className: 'f-name w-full mb-2', placeholder: '材料名称', ariaLabel: '材料名称', attrs: 'required aria-required="true"' })}
          ${textInput({ className: 'f-author w-full mb-2', placeholder: '提交人', ariaLabel: '提交人' })}
          ${textInput({ className: 'f-note w-full mb-2', placeholder: '备注', ariaLabel: '备注' })}`,
      });
      panelEl.insertAdjacentHTML('beforeend', formHtml);
      const form = panelEl.querySelector('.record-form-shell');

      form.querySelector('.record-cancel-btn').addEventListener('click', () => {
        form.remove();
      });

      form.querySelector('.record-save-btn').addEventListener('click', async () => {
        const name = form.querySelector('.f-name').value.trim();
        if (!name) { showToast('error', '请填写材料名称'); return; }
        // 本位 nudge（2026-09-23 支书裁定 · 单一源 `components/ui/modal.js::confirmNudge`）：
        //   **材料上传主体一律组织者**——专班材料的一般写入人是**该专班的组织者**；本台由组织委员
        //   代加材料属**例外代办** ⇒ 操作人不是该专班组织者时，**写库前**弹一次确认。
        //   弹窗**必须点按钮才能关**；「取消」＝放弃本次添加（表单保留）。
        if (!isTaskforceOrganizer(currentUserId, tf.id)) {
          const _homeOk = await confirmNudge({ nudgeKey: 'taskforce-upload', context: tf.name });
          if (!_homeOk) return;
        }
        const cur = _tfSubsData(tf.id);
        if (!currentUserId) { showToast('error', '登录状态已失效，请重新登录后重试'); return; }
        cur.materials.push({
          name,
          author: form.querySelector('.f-author').value.trim(),
          note: form.querySelector('.f-note').value.trim(),
          recordedBy: currentUserId,
          recordedAt: new Date().toISOString(),
        });
        _tfSaveSubs(tf.id, cur);
        showToast('success', '已添加');
        _refreshTfBlock('tf-sec-subs');
      });
    });
  });

  // 材料记录删除——事件委托挂材料表宿主（引擎翻页/筛选会重绘行，行内直接绑定会失效）
  matHost?.addEventListener('click', (e) => {
    const btn = e.target.closest('.sub-del-btn');
    if (!btn) return;
    const type = btn.dataset.type;
    const idx = parseInt(btn.dataset.idx, 10);
    const cur = _tfSubsData(tf.id);
    cur[type].splice(idx, 1);
    _tfSaveSubs(tf.id, cur);
    _refreshTfBlock('tf-sec-subs');
  });
}

// ── 写块⑥中间进度（时间线 + 添加/删除） ──
export function _tfRenderProgressBlock(panel, tf, ctx) {
  const mount = panel.querySelector('#tf-sec-progress');
  if (!mount) return;
  const { accent, accentBorder } = ctx;
  const currentUserId = AuthStore.getCurrentUser()?.personId || '';
  const tfProgressList = Array.isArray(tf.progressList) ? tf.progressList : [];
  if (tfProgressList.length === 0 && tf.status !== 'active') { mount.innerHTML = ''; return; }

  const fmtTpAt = (iso) => (iso || '').slice(0, 16).replace('T', ' ') || '-';
  const tfProgressRows = tfProgressList.map(p => {
    const stageTag = p.stage
      ? badgeHtml(esc(p.stage), 'success')
      : '';
    // 本人可删：仅填报人本人可见删除入口（旧数据无 by 时给组织委员兜底可删）
    const canDel = currentUserId && (!p.by || p.by === currentUserId);
    const delBtn = canDel
      ? `<button class="btn-outline btn-sm tf-progress-del-btn" data-progress-id="${p.id}">删除</button>`
      : '';
    return `
      <div class="py-2 border-b border-gray-50 last:border-b-0 flex items-start gap-2">
        <span class="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style="background:var(--status-success);"></span>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            ${stageTag}
            <span class="text-[11px] text-gray-500">${fmtTpAt(p.at)}</span>
            <span class="text-[11px] text-gray-500">${p.by ? getPersonName(p.by) : ''}</span>
            <span class="ml-auto">${delBtn}</span>
          </div>
          <p class="text-body-sm text-gray-600 mt-0.5">${p.note || ''}</p>
        </div>
      </div>`;
  }).join('');

  // 有记录即渲染只读时间线；active 专班额外渲染填报表单（本 tab 属组织委员工作台独占 → 写仅组织委员）
  const progressFormHtml = tf.status === 'active' ? `
    <div class="mt-2 rounded-lg bg-gray-50 p-2.5">
      <div class="flex flex-wrap items-center gap-2">
        ${selectInput({
          id: 'tf-progress-stage',
          options: ['筹备中', '执行中', '攻坚中', '收尾'].map(s => ({ value: s, label: s })),
          className: 'w-28 flex-shrink-0',
        })}
        <textarea id="tf-progress-note" rows="1" placeholder="进度说明…" class="input-flat flex-1 min-w-[160px] resize-none"></textarea>
        <button id="btn-add-tf-progress" class="btn-accent-soft text-xs px-3 py-2 flex-shrink-0" >添加进度</button>
      </div>
    </div>` : '';

  mount.innerHTML = `
    <div>
      <div class="flex items-center justify-between mb-1">
        <h4 class="font-title-cn text-sm font-semibold text-gray-700">中间进度 <span class="text-xs font-normal text-gray-500">· 运行期分阶段进展</span></h4>
        ${tfProgressList.length > 0 ? `<span class="text-[11px] text-gray-500">${tfProgressList.length} 条</span>` : ''}
      </div>
      ${tfProgressList.length === 0
        ? emptyStateHtml({ text: '暂无中间进度记录', variant: 'inline', className: 'pl-2 mb-1' })
        : `<div class="mt-1">${tfProgressRows}</div>`}
      ${progressFormHtml}
    </div>`;

  // 添加进度——成功仅刷新本容器（本块自身重置）
  mount.querySelector('#btn-add-tf-progress')?.addEventListener('click', () => {
    const noteEl = mount.querySelector('#tf-progress-note');
    const note = (noteEl?.value || '').trim();
    if (!note) { showToast('error', '请填写进度说明'); return; }
    const stage = mount.querySelector('#tf-progress-stage')?.value || '';
    const updated = TaskForceRecordStore.addTaskforceProgress(tf.id, { stage, note, by: currentUserId });
    if (!updated) { showToast('error', '添加失败，专班记录不存在'); return; }
    showToast('success', '中间进度已记录');
    _refreshTfBlock('tf-sec-progress');
  });

  // 删除进度——成功仅刷新本容器
  mount.querySelectorAll('.tf-progress-del-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const removed = TaskForceRecordStore.removeTaskforceProgress(tf.id, btn.dataset.progressId, currentUserId);
      if (!removed) { showToast('error', '删除失败：仅填报人本人可删除'); return; }
      showToast('success', '已删除该条进度记录');
      _refreshTfBlock('tf-sec-progress');
    });
  });
}

// ── 写块⑦专班复盘（提交 → 纪检委员批注闭环；未提交 / 被打回时含 textarea 草稿） ──
const TF_REVIEW_STATUS_META = {
  [ReviewStatus.UPLOADED]: { label: '待纪检批注', cls: 'bg-amber-50 text-[var(--status-warning-text)]' },
  [ReviewStatus.ANNOTATING]: { label: '批注中', cls: 'bg-amber-50 text-[var(--status-warning-text)]' },
  [ReviewStatus.CONFIRMED]: { label: '已确认', cls: 'bg-green-50 text-[var(--status-success-text)]' },
  [ReviewStatus.REJECTED]: { label: '已打回', cls: 'text-[var(--status-error-text)]' },
};

/** 提交 / 重新提交后给纪检委员派生一条待批注待办（同源已有未完成条则不重复建） */
function _ensureTaskforceReviewTodo(tf) {
  const open = TodoStore.getBySource(TodoSourceType.TASKFORCE, tf.id)
    .some((t) => !t.voided && t.status !== TodoStatus.COMPLETED
      && (t.actionKey || t.actionType) === 'taskforce-review');
  if (open) return;
  TodoStore.create({
    title: `批注专班复盘「${tf.name}」`,
    description: '组织委员已提交专班复盘，请批注后确认或打回。',
    role: 'disc-commissioner',
    category: TodoCategory.REVIEW,
    priority: 'normal',
    deadline: null,
    sourceType: TodoSourceType.TASKFORCE,
    sourceId: tf.id,
    actionType: TodoActionType.REVIEW,
    actionKey: 'taskforce-review',
    actionData: { taskforceId: tf.id, sourceName: tf.name },
    flow: '专班复盘 → 纪检委员批注',
  });
}

export function _tfRenderReviewBlock(panel, tf, ctx) {
  const mount = panel.querySelector('#tf-sec-review');
  if (!mount) return;
  if (tf.status !== 'active') { mount.innerHTML = ''; return; }

  const currentUserId = AuthStore.getCurrentUser()?.personId || '';
  const tfReviewRecord = loadTaskforceReviews().find(r => r.sourceType === 'taskforce' && r.sourceName === tf.name) || null;
  const tfHasReview = !!tfReviewRecord && (tfReviewRecord.reviewContent || tfReviewRecord.reviewStatus !== ReviewStatus.NOT_SUBMITTED);

  // 提交复盘（T-209：组织委员提交 → 纪检委员批注全栈闭环）——成功仅刷新本容器。
  // 被打回后的「重新提交」走同一入口：有记录则按 id 更新并清空上轮批注，不新增重复记录。
  const submitReview = () => {
    const contentEl = mount.querySelector('#tf-review-content');
    const content = (contentEl?.value || '').trim();
    if (!content) { showToast('error', '请填写专班复盘内容'); return; }
    // P1-11：复盘组织者必须是真实登录人；失效会话不写（原 u_org 是幽灵系统账号）。
    if (!currentUserId) { showToast('error', '登录态已失效，请重新登录'); return; }
    const issues = (mount.querySelector('#tf-review-issues')?.value || '').split(/[；;]/).map(s => s.trim()).filter(Boolean);
    if (tfReviewRecord) {
      const updated = updateReviewById(tfReviewRecord.id, {
        reviewContent: content,
        issues,
        reviewStatus: ReviewStatus.UPLOADED,
        submittedAt: new Date().toISOString(),
        annotation: '',
      });
      if (!updated) { showToast('error', '复盘记录不存在'); return; }
    } else {
      addTaskforceReview({
        id: generateId('tfrev'),
        sourceType: 'taskforce',
        sourceName: tf.name,
        // P1-05/M2：专班复盘必须落稳定父键（改名不断链）。
        workgroupId: tf.workgroupId || `wg-taskforce-${tf.id}`,
        taskforceId: tf.id,
        organizerId: currentUserId,
        progress: '进行中',
        overdue: false,
        reviewStatus: ReviewStatus.UPLOADED,
        reviewContent: content,
        issues,
        submittedAt: new Date().toISOString(),
      });
    }
    _ensureTaskforceReviewTodo(tf);
    showToast('success', '专班复盘已提交，待纪检委员批注');
    _refreshTfBlock('tf-sec-review');
  };

  if (tfHasReview) {
    const statusMeta = TF_REVIEW_STATUS_META[tfReviewRecord.reviewStatus]
      || { label: tfReviewRecord.reviewStatus || '已提交', cls: 'bg-green-50 text-[var(--status-success-text)]' };
    const rejected = tfReviewRecord.reviewStatus === ReviewStatus.REJECTED;
    const annotation = (tfReviewRecord.annotation || '').trim();
    mount.innerHTML = `
      <div class="mt-3">
        <div class="flex items-center justify-between mb-2">
          <h4 class="font-title-cn text-sm font-semibold text-gray-700">专班复盘</h4>
          <span class="text-xs px-1.5 py-0.5 rounded-full ${statusMeta.cls}">${statusMeta.label}</span>
        </div>
        <p class="text-body-sm text-gray-600">${esc(tfReviewRecord.reviewContent || '（已提交，待纪检委员批注）')}</p>
        ${tfReviewRecord.issues?.length ? `<p class="text-[11px] text-[var(--status-warning-text)] mt-1">问题：${esc(tfReviewRecord.issues.join('；'))}</p>` : ''}
        ${annotation ? `<div class="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-100">
          <div class="text-[11px] text-[var(--status-warning-text)] font-bold mb-1">纪检委员批注${tfReviewRecord.annotatedBy ? ` · ${esc(getPersonName(tfReviewRecord.annotatedBy))}` : ''}</div>
          <div class="text-xs text-[var(--status-warning-text)]">${esc(annotation)}</div>
        </div>` : ''}
        ${rejected ? `
        <div class="mt-2 text-xs text-[var(--status-error-text)]">纪检委员已打回，请修改后重新提交。</div>
        ${textareaField({ id: 'tf-review-content', label: '复盘内容', value: tfReviewRecord.reviewContent || '', placeholder: '专班任务完成情况、工作成果与不足', rows: 3, compact: true })}
        <div class="flex items-center gap-2 mt-2">
          ${textInput({ id: 'tf-review-issues', placeholder: '待改进问题（选填，多条用；分隔）', className: 'flex-1', value: (tfReviewRecord.issues || []).join('；') })}
          <button id="btn-submit-tf-review" class="btn-accent-soft text-xs px-3 py-2 flex-shrink-0">重新提交复盘</button>
        </div>` : ''}
      </div>`;
    mount.querySelector('#btn-submit-tf-review')?.addEventListener('click', submitReview);
    return;
  }

  mount.innerHTML = `
    <div class="mt-3">
      <div class="flex items-center justify-between mb-2">
        <h4 class="font-title-cn text-sm font-semibold text-gray-700">专班复盘</h4>
        <span class="text-xs px-1.5 py-0.5 rounded-full bg-amber-50 text-[var(--status-warning-text)]">未提交</span>
      </div>
      <textarea id="tf-review-content" rows="3" placeholder="专班任务完成情况、工作成果与不足" class="input-flat w-full resize-none"></textarea>
      <div class="flex items-center gap-2 mt-2">
        ${textInput({ id: 'tf-review-issues', placeholder: '待改进问题（选填，多条用；分隔）', className: 'flex-1' })}
        <button id="btn-submit-tf-review" class="btn-accent-soft text-xs px-3 py-2 flex-shrink-0" >提交复盘</button>
      </div>
    </div>`;

  mount.querySelector('#btn-submit-tf-review')?.addEventListener('click', submitReview);
}

export function _refreshTfBlock(blockId) {
  const tf = getTfOpenId() ? _tfById(getTfOpenId()) : null;
  const panel = document.getElementById('tf-detail-panel');
  if (!panel || !tf || !getTfDetailCtx()) return;
  if (!panel.querySelector('#' + blockId)) return;
  const ctx = getTfDetailCtx();
  if (blockId === 'tf-sec-roles') _tfRenderRolesBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-tasks') _tfRenderTasksBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-work') _tfRenderWorkBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-verify') _tfRenderVerifyBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-contrib') _tfRenderContribBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-signup') _tfRenderSignupBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-subs') _tfRenderSubsBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-progress') _tfRenderProgressBlock(panel, tf, ctx);
  else if (blockId === 'tf-sec-review') _tfRenderReviewBlock(panel, tf, ctx);
}
