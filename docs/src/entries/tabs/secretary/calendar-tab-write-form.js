// role: [工程师]+[AI]
// entries/tabs/secretary/calendar-tab-write-form.js — 活动写入表单的「数据区」与提交逻辑（S4 批次 666 自 calendar-tab.js 切出）
// 边界：主题党日正交维度 / 表决配置渲染 + 提交（含写入后刷新链）。**只经 core 取状态**，不 import panel（防环）。

import { getAppState, setState } from '../../../core/base/state.js?v=20261120a';
import { showToast, escHtml as esc, todayLocal, describeWriteError } from '../../../core/base/utils.js?v=20261120a';
import { renderDisclosure } from '../../../components/ui/disclosure.js?v=20261120a';
import { populateMonthSelector, renderCalendarByActivities } from '../../../components/record/calendar.js?v=20261120a';
import { renderInspectorFromState, _draftMaterialCount } from '../../../components/record/inspector.js?v=20261120a';
// 2026-11-01 批次 524（#7）：待办深链消费（PendingTarget）+ 复用既有活动锚点定位
import { PendingTarget } from '../../../core/session/pending-target.js?v=20261120a';
import { focusActivityAnchor } from '../../../components/ui/detail-anchor.js?v=20261120a';
// Task 6：支书「活动管理」内的条目走 locate——同页 inspector 预览 + 「打开完整页」。
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { computeSecretaryStats } from '../../../services/core/roles.js?v=20261120a';
import { PersonPicker } from '../../../components/governance/pickers/pickers.js?v=20261120a';
import { renderWorkgroupPermissionEditor, readWorkgroupPermissionEditor } from '../../../components/governance/panels/workgroup-permissions.js?v=20261120a';
import { openModal, closeModal, confirmNudge, confirmWriteWithoutGrant, confirmAction } from '../../../components/ui/modal.js?v=20261120a';
// 批次 524（F · 输入单一源）：布局中立的控件积木（只出控件本体，不套 label / 外边距）
import { textInput, selectInput } from '../../../components/ui/forms.js?v=20261120a';
import { DecisionTreeState, renderWorkflowPanel, writeActivityWithSOP } from '../../../services/activity/decision-tree.js?v=20261120a';
import { loadActivities, listBrandProposals } from '../../../services/activity/activity.js?v=20261120a';
import { icon } from '../../../core/base/icons.js?v=20261120a';
import { liveMembers, PersonStore, getPersonName } from '../../../services/member/person.js?v=20261120a';
// 数据域接线收口（2026-09-03）：支部成员名单经 services/member/person.js 获取（原直连 mock PEOPLE）
// 实时视图（非快照）：成员增删即时可见——见 services/member/person.js liveMembers 说明
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
import { NoticeStore } from '../../../services/governance/notice.js?v=20261120a';
import { BranchService } from '../../../services/core/runtime.js?v=20261120a';
import { DEFAULT_BRANCH_ID, ACTIVITY_CLASSIFICATION, classifyActivityType, normalizeActivityType, dotDarkVars, SCENARIO_WRITE_IDS, SCENARIO_LABELS, ROLE_LABELS, PROJECT_ROLES, ACTIVITY_SCOPES, isBranchLevelScenario } from '../../../core/domain/constants.js?v=20261120a';
// 责任党小组清单唯一来源（2026-10-21 批次 499：活动必须落到唯一责任党小组）
import { loadPartyGroups } from '../../../services/member/party-group.js?v=20261120a';
// R1-A 点⑤（2026-09-09）：强调色渲染统一 person-aware 动态解析（替代模块级 resolveAccentRole 快照）
import { getAppliedAccentColors } from '../../../core/boot/theme.js?v=20261120a';
import { collectAgendaRows, buildAgendaCandidates, AGENDA_CANDIDATE_GROUPS } from './agenda-form.js?v=20261120a';
import { defaultVoteConfig, isDecisionScenario, resolveVoterIds, resolveParticipantIds, isAnonymousForced } from '../../../services/activity/vote-config.js?v=20261120a';
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { getBranchIdOfPerson, getBranchById, getBranchOutputBlocks, applyWorkflowBlockPolicy, getWorkflowBlockFieldPolicy, getWorkflowBlockParticipantPolicy } from '../../../services/branch/branch.js?v=20261120a';
import { generateId } from '../../../core/base/id.js?v=20261120a';
import { validateAgendaStructure } from '../../../services/activity/agenda-relations.js?v=20261120a';
// 支部文件读侧收敛点（2026-09-10）：会前草案下拉经 branch-doc 服务读取（按归属支部过滤，跨支部不可见）
import { listDocs as listBranchDocs, isAgendaDraftDoc } from '../../../services/branch/branch-doc.js?v=20261120a';
// L3 S4（2026-09-03）：主题党日工作流块 manifest 驱动试点（入口守卫 + 表单元数据单一源）
import { BLOCK_MANIFESTS, THEME_PARTY_DAY_MANIFEST, THREE_MEETINGS_MANIFESTS } from '../../../workflow/blocks/manifests.js?v=20261120a';
// B1（2026-09-12）：党委下钻支部的演示只读视图判定（单一源 = services/core/branch-demo-nav.js）
import { isReadonlyBranchDrilldown } from '../../../services/core/branch-demo-nav.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 党委活动（院级内容 · 批次 534 · Task 9）：院级 / 源自党委标识 + 未采用时的采用入口。
// 判据与语义端点组装单一源＝services/activity/committee-activity.js。
import { badgeHtml, badgeVariantClass } from '../../../components/ui/badges.js?v=20261120a';
import { isCommitteeActivity, isCommitteeCopy, canAdopt, adoptActivity } from '../../../services/activity/committee-activity.js?v=20261120a';
// 2026-10-25 IA 62→45：本页**只承担活动生命周期**——原「活动查询」折叠区（`renderQueryView`）与
//   「党小组活动」独立卡已删：关键词 / 类别 / 品牌 / 党小组活动统一为日历工具栏的筛选控件（同一屏、一次点击）；
//   项目赋权整卡（`mountActivityProjectAuth`）已移出——专班赋权回组织台「专班管理」，活动赋权在活动详情
//   （工作组组织者 / 深度参与者编辑器），本页不再同时承担「生命周期」与「权限分配」。

import { wp, WRITE_MODAL_ID, _getWritePanelContainer, _setWriteSubmitBtn, _reportCalendarDataError, _orgCommissionerId, _currentBranchId, _selectedHostGroup, _pendingAuthCrossGroup, _branchPartyGroups, _effectiveParticipantPolicy, _currentBlockId, _currentFieldPolicy, _currentBlockField, _renderOrganizingScopeSection, _syncOrganizingScopeUI, _myBranchBlocks, _enabledWorkflowBlocks, _themeField, AGENDA_TARGET_STAGES, AGENDA_KIND_CHIPS, _agendaRowHTML, _addAgendaRow, _refreshAgendaRelationControls, _bindRowKindChips, _initRowPersonPicker, _hydrateDraftDocs } from './calendar-tab-write-core.js?v=20261120a';

// 提交成功后整页刷新回调（calendar-tab 注册；避免 form → calendar-tab 反向依赖成环）
let _refreshPage = null;
export function setPageRefresh(fn) { _refreshPage = fn; }

/** 主题党日正交维度字段组（共建性质 / 是否外出 / 活动载体多选） */
export function renderThemeDayDimensions() {
  const dims = wp.config?.THEME_PARTY_DIMENSIONS;
  if (!dims) return '';
  let html = `<div class="mb-3 card rounded-xl p-4">`;

  // 维度1 共建性质
  html += `<div class="mb-2.5">`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">共建性质</label>`;
  html += `<div class="flex gap-2">`;
  dims.isJoint.forEach(opt => {
    html += `<button type="button" data-wp-dim data-wp-group="isJoint" data-wp-dim-value="${opt.value}" data-wp-multi="false" class="btn-tab wp-dim-chip text-xs px-3 py-1.5">${opt.label}</button>`;
  });
  html += `</div>`;
  html += `</div>`;

  // 维度2 是否外出
  html += `<div class="mb-2.5">`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">是否外出</label>`;
  html += `<div class="flex gap-2">`;
  dims.isOutdoor.forEach(opt => {
    html += `<button type="button" data-wp-dim data-wp-group="isOutdoor" data-wp-dim-value="${opt.value}" data-wp-multi="false" class="btn-tab wp-dim-chip text-xs px-3 py-1.5">${opt.label}</button>`;
  });
  html += `</div>`;
  html += `</div>`;

  // 维度3 活动载体
  html += `<div>`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">活动载体 <span class="text-gray-500"></span></label>`;
  html += `<div class="flex flex-wrap gap-2">`;
  dims.carriers.forEach(opt => {
    html += `<button type="button" data-wp-dim data-wp-group="carriers" data-wp-dim-value="${opt.value}" data-wp-multi="true" class="btn-tab wp-dim-chip text-xs px-3 py-1.5">${opt.label}</button>`;
  });
  html += `</div>`;
  html += `</div>`;

  html += `</div>`;
  return html;
}

/** 会议形式配置区（2026-09-02 线上异步表决泛化 A 期：仅决策类场景调用）
 *  参与范围按场景预填：支委会固定「支委」只读文案；支部党员大会可切换
 *  正式党员（默认）/ 正式党员+预备党员；人数经 resolveVoterIds 实时解析。
 *  计票方式（2026-09-12 支书裁定「正式表决无记名 + 匿名模式可选」）：
 *    正式表决（optionSet formal——发展党员/转正等）按制度强制无记名，UI 只读不可改；
 *    事务性表决（支委会 deliberative）默认记名，发起人可选无记名。
 *  配置区默认隐藏，选「线上异步表决」后展开（事件见 bindWritePanelEvents）。
 */
export function renderVoteConfigSection(scenarioId) {
  // ③ §8.3：应到名单＝按「生效名单解析模式」解析；创建时指派层为空（组织者/深度参与者在该活动创建后才指派）
  //   ⇒ 与既有 `resolveVoterIds` **逐字一致**（默认零影响）。
  const countOf = (scope) => resolveParticipantIds(scope, _effectiveParticipantPolicy(scenarioId), []).length;
  const forcedAnonymous = isAnonymousForced(defaultVoteConfig(scenarioId)?.optionSet);
  let html = `<div class="mb-3 card rounded-xl p-4">`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">会议形式</label>`;
  html += `<div class="flex gap-4 pt-0.5">`;
  html += `<label class="flex items-center gap-2 text-xs cursor-pointer">`;
  html += `<input type="radio" name="wp-meeting-form" value="onsite" class="radio-accent" checked>线下开会`;
  html += `</label>`;
  html += `<label class="flex items-center gap-2 text-xs cursor-pointer">`;
  html += `<input type="radio" name="wp-meeting-form" value="async" class="radio-accent">线上异步表决`;
  html += `</label>`;
  html += `</div>`;
  // 线上异步表决配置区（默认隐藏；「线上异步表决」选中时展开）
  html += `<div id="wp-vote-config" class="hidden mt-2.5 pt-2.5 border-t border-gray-100">`;
  if (scenarioId === 'branch-committee') {
    // 支委会：参与范围固定支委（只读文案，无选择项）
    html += `<p class="text-xs text-gray-600">参与范围：支委（${countOf('committee')} 人）</p>`;
    html += `<p class="text-xs text-gray-500 mt-1">名单按现时「在校/滞留」状态自动剔除滞留支委；创建时固化快照</p>`;
  } else if (scenarioId === 'branch-party-meeting') {
    html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">参与范围</label>`;
    html += `<div class="flex gap-4 pt-0.5">`;
    html += `<label class="flex items-center gap-2 text-xs cursor-pointer">`;
    html += `<input type="radio" name="wp-vote-scope" value="formal-only" class="radio-accent" checked>正式党员（${countOf('formal-only')} 人）`;
    html += `</label>`;
    html += `<label class="flex items-center gap-2 text-xs cursor-pointer">`;
    html += `<input type="radio" name="wp-vote-scope" value="formal-plus-prep" class="radio-accent">正式党员 + 预备党员（${countOf('formal-plus-prep')} 人）`;
    html += `</label>`;
    html += `</div>`;
    html += `<p class="text-xs text-gray-500 mt-2">表决选项：赞成 / 反对 / 弃权 + 可附言</p>`;
  }
  // 计票方式
  html += `<div class="mt-2.5">`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">计票方式</label>`;
  if (forcedAnonymous) {
    // 制度强制无记名（发展党员/转正等正式表决）：只读锁定，不可改
    html += `<input type="hidden" name="wp-ballot-mode" value="anonymous">`;
    html += `<p class="text-xs text-gray-600">无记名投票（制度强制，不可更改）</p>`;
    html += `<p class="text-xs text-gray-500 mt-1">正式表决按《中国共产党发展党员工作细则》采取无记名投票方式表决；仅记参与情况与汇总票数，不记录个人选项</p>`;
  } else {
    html += `<div class="flex gap-4 pt-0.5">`;
    html += `<label class="flex items-center gap-2 text-xs cursor-pointer">`;
    html += `<input type="radio" name="wp-ballot-mode" value="named" class="radio-accent" checked>记名（逐人可见）`;
    html += `</label>`;
    html += `<label class="flex items-center gap-2 text-xs cursor-pointer">`;
    html += `<input type="radio" name="wp-ballot-mode" value="anonymous" class="radio-accent">无记名（只计汇总）`;
    html += `</label>`;
    html += `</div>`;
    html += `<p class="text-xs text-gray-500 mt-1">无记名仅计汇总票数；同场表决口径统一</p>`;
  }
  html += `</div>`;
  html += `</div>`;
  html += `</div>`;
  return html;
}

// ── 写入活动逻辑 ──────────────────────────────────────────────


export async function handleSubmitActivity() {
  if (wp.submitting) return; // 提交进行中防重复点击（2026-09-08 保态：按钮就地禁用，无整面板重建）
  const dateEl = document.getElementById('wp-date');
  const locationEl = document.getElementById('wp-location');
  const titleEl = document.getElementById('wp-title');
  const descEl = document.getElementById('wp-desc');
  const timeEl = document.getElementById('wp-time');
  const hostEl = document.getElementById('wp-host');
  const directionEl = document.getElementById('wp-direction');
  const durationEl = document.getElementById('wp-duration');

  const date = dateEl?.value?.trim();
  const location = locationEl?.value?.trim();
  const title = titleEl?.value?.trim();
  const desc = descEl?.value?.trim();
  const time = timeEl?.value?.trim() || '';
  const host = hostEl?.value?.trim() || '';
  const direction = directionEl?.value || '';
  const duration = durationEl?.value || '';

  // 参与人（多选；须在 wp.submitting 触发重渲染前读取）
  const participants = wp.personPicker ? wp.personPicker.getSelected() : [];

  // 会议议程（T-283：三会一课逐条议题 + 主持人；2026-09-01：类型 chips 多选 + 待讨论名单多选，collectAgendaRows 规范化）
  const agenda = [];
  {
    const formArea = _getWritePanelContainer();
    if (formArea) {
      const rows = [...formArea.querySelectorAll('.wp-agenda-row')];
      const incompleteStep = rows.find((row) => {
        const step = row.querySelector('.wp-agenda-step')?.value || '';
        return step && !row.querySelector('.wp-agenda-item')?.value?.trim();
      });
      if (incompleteStep) {
        showToast('error', `${incompleteStep.querySelector('.wp-agenda-step')?.selectedOptions?.[0]?.textContent || '议程项'}请填写议题内容`);
        incompleteStep.querySelector('.wp-agenda-item')?.focus();
        return;
      }
      agenda.push(...collectAgendaRows(rows.map(row => {
        const kinds = [...row.querySelectorAll('.wp-agenda-kind.wp-agenda-kind-on')].map(c => c.dataset.kind);
        const pickerEntry = (wp.agendaPickers || []).find(entry => entry.row === row);
        const personIds = pickerEntry ? pickerEntry.picker.getSelected() : [];
        // S-2：逐人当前阶段快照（界面不再让人选「从什么」，由系统按各对象现值推导）
        const personStages = {};
        if (kinds.includes('attendee-list')) {
          for (const pid of personIds) {
            const stage = PersonStore.getById(pid)?.developStage;
            if (stage) personStages[pid] = stage;
          }
        }
        return {
          id: row.dataset.agendaId || '',
          item: row.querySelector('.wp-agenda-item')?.value || '',
          host: row.querySelector('.wp-agenda-host')?.value || '',
          agendaStep: row.querySelector('.wp-agenda-step')?.value || '',
          discussionAgendaItemId: row.querySelector('.wp-agenda-discussion-ref')?.value || '',
          kinds,
          branchDocId: row.querySelector('.wp-agenda-doc')?.value || '', brandActivityId: row.dataset.brandActivityId || '',
          personIds,
          personStages,
          toStage: row.querySelector('.wp-agenda-to')?.value || '',
        };
      })));
    }
  }
  const agendaStructure = validateAgendaStructure(agenda);
  if (!agendaStructure.ok) {
    showToast('error', agendaStructure.error);
    return;
  }
  // S-2 校验：待讨论名单须选目标阶段（否则无法派生成员变更申请）
  if (agenda.some(a => Array.isArray(a.personIds) && a.personIds.length > 0 && !a.toStage)) {
    showToast('error', '待讨论名单请选择目标阶段（转为发展对象 / 转为预备党员 / 转为正式党员）');
    return;
  }

  // 预拟通知（选填，2026-08-05 支书裁决「表单内预拟通知·只跑一次」）
  const noticeTitle = document.getElementById('wp-notice-title')?.value?.trim();
  const noticeContent = document.getElementById('wp-notice-content')?.value?.trim();

  // 主题党日正交维度（共建性质 / 是否外出 / 活动载体多选）
  let dimIsJoint = '';
  let dimIsOutdoor = '';
  let dimCarriers = [];
  if (wp.selections.L1 === 'theme-day') {
    const formArea = _getWritePanelContainer();
    if (formArea) {
      const picked = [...formArea.querySelectorAll('[data-wp-dim].wp-dim-on')];
      dimIsJoint = picked.find(o => o.dataset.wpGroup === 'isJoint')?.dataset.wpDimValue || '';
      dimIsOutdoor = picked.find(o => o.dataset.wpGroup === 'isOutdoor')?.dataset.wpDimValue || '';
      dimCarriers = picked.filter(o => o.dataset.wpGroup === 'carriers').map(o => o.dataset.wpDimValue);
    }
  }

  // 品牌（T229：非品牌 / 延续已有品牌 / 创建新品牌）
  let brandMode = 'none';
  let brandName = '';
  {
    const formArea = _getWritePanelContainer();
    const on = formArea?.querySelector('[data-wp-brand].wp-brand-on');
    if (on) {
      brandMode = on.dataset.wpBrand;
      if (brandMode === 'inherit') brandName = document.getElementById('wp-brand-select')?.value || '';
      if (brandMode === 'create') brandName = document.getElementById('wp-brand-input')?.value?.trim() || '';
    }
  }

  // 校验必填项（② §8.2：被支部隐藏的字段不校验；必填以 requiredOverrides 覆盖为准，缺省等价原硬编码）
  const sfp = _currentFieldPolicy();
  const sReq = (fid, dflt) => (Object.prototype.hasOwnProperty.call(sfp.requiredOverrides, fid) ? !!sfp.requiredOverrides[fid] : dflt);
  if (!sfp.hidden.has('title') && sReq('title', true) && !title) { showToast('error', '请填写活动名称'); titleEl?.focus(); return; }
  if (!sfp.hidden.has('date') && sReq('date', true) && !date) { showToast('error', '请选择日期'); dateEl?.focus(); return; }
  if (!sfp.hidden.has('location') && sReq('location', true) && !location) { showToast('error', '请填写活动地点'); locationEl?.focus(); return; }

  const scenarioId = wp.selections._scenarioId || wp.getScenarioId?.();
  if (!scenarioId) { showToast('error', '场景信息缺失，请重新选择模板'); return; }

  // 组织落点（2026-10-21 批次 499）：跨组只是参与/招募范围，活动必须有唯一责任党小组；
  //   支部级法定会议（支委会 / 党员大会 / 党课）单列 branch，不塞党小组。
  const branchLevel = isBranchLevelScenario(scenarioId);
  let hostGroupId = '';
  let hostGroupName = '';
  if (!branchLevel) {
    const hostSelect = document.getElementById('wp-host-group');
    hostGroupId = hostSelect?.value || wp.hostGroupId || '';
    const group = _branchPartyGroups().find((g) => g.id === hostGroupId);
    if (!group) { showToast('error', '请选择承办党小组'); hostSelect?.focus(); return; }
    hostGroupName = group.name;
    wp.hostGroupId = hostGroupId;
  }
  const crossRecruit = !branchLevel && !!document.getElementById('wp-cross-recruit')?.checked;
  wp.crossRecruit = crossRecruit;
  const crossAuth = _pendingAuthCrossGroup();
  if (crossAuth.deep.length && !crossRecruit) {
    showToast('error', '名单中有跨党小组深度参与者：请标记「跨组招募」，由组织委员协调');
    return;
  }
  if (crossRecruit && !_orgCommissionerId()) {
    showToast('error', '本支部未配置组织委员，暂不能跨组招募深度参与者');
    return;
  }
  const organizerExceptionReason = (document.getElementById('wp-organizer-exception')?.value
    || wp.organizerExceptionReason || '').trim();
  if (crossAuth.organizers.length) {
    // 组织者一般由责任党小组承担；他组同志属例外——软提示不阻断，但须留说明。
    const ok = await confirmNudge({
      nudgeKey: 'activity-write',
      who: '承办党小组',
      verb: '承担组织者',
      why: '组织者一般由本组承担，跨组承担属例外；确认后将随活动留存说明。',
      context: title,
    });
    if (!ok) { document.getElementById('wp-organizer-exception')?.focus(); return; }
    if (!organizerExceptionReason) {
      showToast('error', '请填写组织者跨组说明（将随活动留存）');
      document.getElementById('wp-organizer-exception')?.focus();
      return;
    }
  }

  // 会议形式（2026-09-02 线上异步表决泛化：决策类场景选「线上异步表决」→ 写入 voteConfig，
  // 参与范围按用户选择解析固化应到名单 voterIds；线下开会不写 voteConfig）
  // ②批（2026-09-06）：resolveVoterIds 已按现时居住状态剔滞留（roster 口径）→ 此处生成的
  //   voterIds = 应到名单快照；已创建活动（历史快照）不回改
  const voteFormArea = _getWritePanelContainer();
  const meetingForm = voteFormArea?.querySelector('input[name="wp-meeting-form"]:checked')?.value || 'onsite';
  let voteConfig = null;
  if (meetingForm === 'async') {
    const vc = defaultVoteConfig(scenarioId);
    if (vc) {
      const voterScope = voteFormArea?.querySelector('input[name="wp-vote-scope"]:checked')?.value || vc.voterScope;
      const picked = voteFormArea?.querySelector('input[name="wp-ballot-mode"]:checked')?.value;
      // 计票方式（2026-09-12 支书裁定）：正式表决制度强制无记名——UI 只读且此处兜底拦截；
      // 事务性表决默认记名，发起人可选无记名（口径同场统一，固化写入活动 voteConfig）。
      if (isAnonymousForced(vc.optionSet) && picked === 'named') {
        showToast('error', '正式表决须采用无记名投票，不可改为记名');
        return;
      }
      const ballotMode = isAnonymousForced(vc.optionSet)
        ? 'anonymous'
        : ((picked === 'anonymous' || picked === 'named') ? picked : vc.ballotMode);
      // ③ §8.3：应到名单快照按「生效名单解析模式」解析（创建时指派层为空 ⇒ 等同既有角色全集口径）
      voteConfig = { ...vc, ballotMode, voterScope, voterIds: resolveParticipantIds(voterScope, _effectiveParticipantPolicy(scenarioId), []) };
    }
  }

  // 本位 nudge（2026-09-23 支书裁定 · 单一源 `components/ui/modal.js::confirmNudge`）：
  //   **活动由党小组组长写入**（母本《党小组组长工作手册》「创建活动仅限支书、副支书和党小组组长」＋
  //   《常见工作场景快速指南》「活动由党小组组长写入——写入时同时指定该次活动的组织者」）⇒ 本台登录人
  //   （支书 / 副支书）写入属**例外代办** ⇒ **提交前**弹一次确认（点「仍由我继续」才继续写入）。
  //   ⚠ 位置在**全部校验之后、真正写链之前**：校验不通过仍即时报错、不弹（既有真机闭环普查不变）。
  //   ⚠ 弹窗**必须点按钮才能关**（不点遮罩 / 不按 Esc / 不自动超时）；「取消」＝放弃本次写入
  //     （浮窗与已填内容保留，便于改由组长写入）。
  const _writeRole = AuthStore.getCurrentUser()?.role;
  // 未赋权判据（2026-10-01 批次 326 · 支书裁定 `SOP-G-2-①` ＝ 乙）：内嵌赋权名单为空 ⇒ 本场未指定组织者
  //   （＝尚未完成赋权），偏离母本「写入活动时同时指定该次活动的组织者」⇒ **提交前软提示一次**、
  //   **可继续提交**。⚠ 若写入人不是本位（另有「本位」nudge），把本段**折进那一窗**（`noGrant`），
  //   避免同一次提交连弹两个窗。
  const _noGrant = !(wp.pendingAuth || []).length;
  if (_writeRole !== 'leader' && _writeRole !== 'deputy-leader') {
    const _homeOk = await confirmNudge({
      nudgeKey: 'activity-write', context: title,
      noGrant: _noGrant ? { subject: '活动', context: title } : null,
    });
    if (!_homeOk) return;
  } else if (_noGrant) {
    const _grantOk = await confirmWriteWithoutGrant({ subject: '活动', context: title });
    if (!_grantOk) return;
  }

  wp.submitting = true;
  _setWriteSubmitBtn(true); // 保态 2026-09-08：就地禁用提交按钮，不再 renderWritePanel 整面板重建（保留已填内容）

  try {
    const activityData = {
      title,
      // 活动类型写入权威子类中文名（ACTIVITY_SUBTYPES 成员）——normalizeActivityType 兜底，
      // 避免写入 '大类·子类' 形式（2026-09-13 口径收敛）
      type: normalizeActivityType(
        wp.selections.L1 === 'three-meetings'
          ? (wp.config?.L1Sub?.['three-meetings']?.find(o => o.value === wp.selections.L1Sub)?.label
            || SCENARIO_LABELS[scenarioId] || '三会一课')
          : '主题党日',
      ),
      subtype: wp.selections.L1Sub || '',
      status: 'draft',
      visibility: 'branch',
      date,
      targetDate: date,
      time,
      location,
      description: desc || '',
      host: host || '',
      scenarioId,
      domain: 'activity',
      executor: 'secretary',
      supervisor: null,
      // 2026-09-13 dogfood 同类彻查：创建人审计取真实登录成员（原写死占位 ID 'u_sec'）
      createdBy: AuthStore.getCurrentUser()?.personId || null,
      branchId: AuthStore.getCurrentUser()?.branchId || getBranchIdOfPerson(AuthStore.getCurrentUser()?.personId),
      // 2026-10-21 批次 502：组织落点只有两档（支部级 / 承办党小组）；「跨组」只由招募范围表达。
      organizingScope: branchLevel ? ACTIVITY_SCOPES.BRANCH : ACTIVITY_SCOPES.PARTY_GROUP,
      hostGroupId: branchLevel ? null : hostGroupId,
      hostGroup: branchLevel ? '' : hostGroupName,
      recruitmentScope: crossRecruit ? 'cross-group' : 'group',
      ...(crossRecruit ? { crossGroupCoordinatorId: _orgCommissionerId() } : {}),
      ...(organizerExceptionReason ? { organizerExceptionReason } : {}),
      // 2 步式元数据（替代旧 _dt_L3/L4）
      _dt_L1: wp.selections.L1,
      _dt_L1Sub: wp.selections.L1Sub || '',
      _dt_L2: wp.selections.L2 || '',
      _dt_direction: direction,
      _dt_duration: duration,
      // 主题党日正交维度（业务首类字段，见 DATA_ARCHITECTURE.md §2.1.2）
      isJoint: dimIsJoint,
      isOutdoor: dimIsOutdoor,
      carriers: dimCarriers,
      // 品牌族名称（延续旧品牌 / 创建新品牌）——2026-09-21 批次 132：**只记名称、不置 isBrand**
      // （品牌认定＝提案 → 支委会通过后确定；写入即认定属「点一下直接认定」的后门，本批收掉）
      brandName: brandMode !== 'none' ? brandName : '',
      // 参与人（内联赋权：非空则 createActivity 不再派生组长赋权待办）
      assignments: participants.map(pid => ({ personId: pid, role: 'participant' })),
      // 会议议程（T-283：三会一课）
      agenda,
    };
    if (voteConfig) activityData.voteConfig = voteConfig;
    // 2026-09-06 点验修复③：取 create 返回值拿刚创建的活动 id（预拟通知绑定 targetType/targetId）
    const { activity, taskCount } = await writeActivityWithSOP(activityData, scenarioId, date);
    showToast('success', `活动写入成功，已生成 ${taskCount} 项后续待办`);

    // 3.5 项目赋权（内嵌写入，批次 303）：活动创建成功后逐条落库——写口与独立赋权块同源
    const _pendingAuth = wp.pendingAuth || [];
    if (_pendingAuth.length && activity?.id) {
      let _okCount = 0;
      const _permissionRoot = document.querySelector('#modal-overlay-write-activity .modal-body');
      const permissionKeysByRole = readWorkgroupPermissionEditor(_permissionRoot, 'secretary-activity', { includeDefaults: true });
      for (const _a of _pendingAuth) {
        const _r = await AuthStore.authorize(AuthStore.getCurrentUser()?.personId, _a.personId, _a.role, {
          projectId: activity.id, permissionKeys: permissionKeysByRole[_a.role],
        });
        if (_r?.ok) _okCount += 1;
      }
      if (_okCount) showToast('success', `已随活动写入项目赋权 ${_okCount} 条`);
      wp.pendingAuth = [];
    }

    // 4. 渲染工作流可视化面板
    const definitionId = wp.mapToDefinitionId();
    renderWorkflowPanel('secretary-workflow', 'secretary-write', definitionId, title);

    // 5. 预拟通知「只跑一次」（2026-08-05）：仅在表单填写了标题时发布一条通知，单次调用不重复发。
    // R-22（2026-09-13）：系统派生通知改由服务端生成（kind 注册表复算授权 + 落点；标题/正文为发布人所填）
    if (noticeTitle) {
      NoticeStore.addSystem('activity-notice-draft', activity.id, {
        title: noticeTitle,
        content: noticeContent,
        expireDate: date,
        activityTitle: title,
      });
      showToast('success', '已自动发布通知');
    }

    // 6. 重置面板状态
    wp.reset();

    // 7. 清理参与人选择器（防 DOM 泄漏）
    if (wp.personPicker) { wp.personPicker.destroy(); wp.personPicker = null; }

    // 8. 刷新活动列表（反馈闭环：创建后立即可见）
    // 2026-08-27 T-283 修复：setState 触发链在本场景偶发不刷新日历（实测需手动切 tab 才可见），
    // 加 renderContent 直接兜底重渲染——创建成功即见成果，无需用户二次操作。
    try {
      const activities = await BranchService.listActivities();
      setState({ activities });
    } catch (_) { /* 列表刷新失败不影响写入结果*/ }
    try {
      _refreshPage?.(getAppState());
    } catch (e) { _reportCalendarDataError('[calendar] 创建后页面刷新失败', e); }

    // 9. 成功后关闭悬浮（T-217 §3 全悬浮化）
    closeModal(WRITE_MODAL_ID);

  } catch (err) {
    console.error('[WritePanel] 写入失败', err);
    showToast('error', describeWriteError(err));
    wp.submitting = false;
    // 失败：保留悬浮与已填内容（保态 2026-09-08：仅提交成功才重置面板），就地恢复提交按钮
    _setWriteSubmitBtn(false);
  }
}

