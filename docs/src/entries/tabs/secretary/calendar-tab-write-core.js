// role: [工程师]+[AI]
// entries/tabs/secretary/calendar-tab-write-core.js — 活动写入共享状态与纯辅助（S4 批次 666 自 calendar-tab.js 切出）
// 边界：`wp` 编辑态单一实例 / 主题色与责任组解析 / 工作流块字段策略 / 议程行 HTML 与行内 helper /
//   写入浮窗容器与页脚 / 数据错误汇总。**不得** import 同目录其它 calendar-tab-* 模块（防环）。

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


// ── 写入动作处理器注入（panel 注册；行内按钮绑定用，避免 core → panel 反向依赖）──
let _writeActionHandler = null;
export function setWriteActionHandler(fn) { _writeActionHandler = fn; }

export const PEOPLE = liveMembers();


// 生效强调色 hex（R1-A 点⑤：登录人强调色=person 键覆盖，禁止模块加载期快照写死——
// 一律渲染时经 getAppliedAccentColors 动态解析，改色后随重渲染/刷新生效，与 --app-accent 同源）
export function _accentHex() {
  return getAppliedAccentColors('secretary').accent;
}

// ── 责任党小组与跨组招募（2026-10-21 批次 499 · 支书补充口径）───────────────
// 跨组只是参与/招募范围，活动仍须落到唯一责任党小组；组织者一般本组，
// 跨党小组深度参与者由组织委员协调。判据与服务端 activityCreationDeny /
// validAssignments 同口径——本处只做表单呈现与提交前软提示，不另立规则。
export function _currentBranchId() {
  const me = AuthStore.getCurrentUser();
  return me?.branchId || getBranchIdOfPerson(me?.personId) || DEFAULT_BRANCH_ID;
}

/** 本支部活组（显示顺序＝组序） */
export function _branchPartyGroups() {
  const branchId = _currentBranchId();
  return loadPartyGroups()
    .filter((g) => g.status === 'active' && (g.branchId || DEFAULT_BRANCH_ID) === branchId)
    .sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0));
}

/** 本支部组织委员（跨组深参的默认协调人） */
export function _orgCommissionerId() {
  const branchId = _currentBranchId();
  return PEOPLE.find((p) => p.role === 'org-commissioner' && (p.branchId || DEFAULT_BRANCH_ID) === branchId)?.id || '';
}

/** 当前表单里已选的责任组 */
export function _selectedHostGroup() {
  const id = wp.hostGroupId || '';
  return _branchPartyGroups().find((g) => g.id === id) || null;
}

/** 赋权名单里跨党小组的深度参与者 / 组织者（用于提交前软提示与留痕） */
export function _pendingAuthCrossGroup() {
  const group = _selectedHostGroup();
  if (!group) return { deep: [], organizers: [] };
  const deep = [];
  const organizers = [];
  for (const item of (wp.pendingAuth || [])) {
    const person = PersonStore.getById(item.personId) || PEOPLE.find((p) => p.id === item.personId);
    if (!person?.partyGroup || person.partyGroup === group.name) continue;
    if (item.role === 'deep') deep.push(person);
    if (item.role === 'organizer') organizers.push(person);
  }
  return { deep, organizers };
}

export function _renderOrganizingScopeSection(scenarioId) {
  const groups = _branchPartyGroups();
  let html = `<div class="mb-3 card rounded-xl p-4" id="wp-organizing-scope">`;
  html += `<p class="text-xs font-medium text-gray-700 mb-1.5">组织落点</p>`;
  if (isBranchLevelScenario(scenarioId)) {
    html += `<p class="text-xs text-gray-600 leading-5">支部级法定会议：由支委会 / 党员大会 / 党课统一组织，<b>不指定承办党小组</b>。</p>`;
    html += `</div>`;
    return html;
  }
  html += `<label for="wp-host-group" class="text-xs text-gray-500 mb-1.5 block font-medium">承办党小组 <span class="text-red-600">*</span></label>`;
  html += selectInput({
    id: 'wp-host-group',
    options: [{ value: '', label: '请选择承办党小组' }, ...groups.map((g) => ({ value: g.id, label: g.name }))],
    value: wp.hostGroupId || '',
    className: 'w-full',
    attrs: 'aria-describedby="wp-host-group-hint"',
  });
  html += `<p id="wp-host-group-hint" class="text-xs text-gray-500 mt-1">跨组只影响招募范围；活动始终落到该承办党小组。</p>`;
  html += `<label class="flex items-start gap-2 text-xs text-gray-700 mt-2.5"><input type="checkbox" id="wp-cross-recruit" class="checkbox-accent mt-0.5"${wp.crossRecruit ? ' checked' : ''}><span>需从其他党小组招募深度参与者<span class="text-gray-500">（由组织委员协调）</span></span></label>`;
  const coordinatorId = _orgCommissionerId();
  html += `<p class="text-xs text-gray-500 mt-1">协调人：${coordinatorId ? esc(getPersonName(coordinatorId) || coordinatorId) + '（组织委员）' : '本支部未配置组织委员，暂不能跨组招募'}</p>`;
  const cross = _pendingAuthCrossGroup();
  const exceptionReason = wp.organizerExceptionReason || '';
  html += `<div class="mt-2.5${cross.organizers.length ? '' : ' hidden'}" id="wp-organizer-exception-slot">`;
  html += `<label for="wp-organizer-exception" class="text-xs text-gray-500 mb-1 block font-medium">组织者跨组说明 <span class="text-red-600">*</span></label>`;
  html += textInput({
    id: 'wp-organizer-exception',
    value: exceptionReason,
    placeholder: '组织者一般由承办党小组承担，请说明本次由他组同志承担的原因',
    className: 'w-full',
  });
  html += `<p class="text-xs text-[var(--status-warning-text)] mt-1">组织者一般由本组承担；确需他组同志时，说明将随活动留存（不阻断）。</p>`;
  html += `</div>`;
  html += `<p id="wp-cross-deep-note" class="text-xs text-[var(--status-warning-text)] mt-2${cross.deep.length ? '' : ' hidden'}">${cross.deep.length ? `已在名单中的跨组深参：${cross.deep.map((p) => esc(p.name || p.id)).join('、')}——提交后由组织台「跨组招募待协调」跟进。` : ''}</p>`;
  html += `</div>`;
  return html;
}

/** 责任组 / 跨组招募与赋权名单联动（不重绘整个面板，避免丢已填内容） */
export function _syncOrganizingScopeUI(container) {
  const hostSelect = container.querySelector('#wp-host-group');
  if (hostSelect) wp.hostGroupId = hostSelect.value || '';
  const recruit = container.querySelector('#wp-cross-recruit');
  if (recruit) wp.crossRecruit = !!recruit.checked;
  const cross = _pendingAuthCrossGroup();
  // 名单里出现跨组深参 ⇒ 自动标记跨组招募（不自动勾选会被服务端拒绝，属假成功）
  if (cross.deep.length && recruit && !recruit.checked) {
    recruit.checked = true;
    wp.crossRecruit = true;
    showToast('warn', '已标记跨组招募：跨党小组深度参与者由组织委员协调');
  }
  const slot = container.querySelector('#wp-organizer-exception-slot');
  if (slot) slot.classList.toggle('hidden', cross.organizers.length === 0);
  const deepNote = container.querySelector('#wp-cross-deep-note');
  if (deepNote) {
    deepNote.classList.toggle('hidden', cross.deep.length === 0);
    deepNote.textContent = cross.deep.length
      ? `已在名单中的跨组深参：${cross.deep.map((p) => p.name || p.id).join('、')}——提交后由组织台「跨组招募待协调」跟进。`
      : '';
  }
}

// L3 S4：主题党日块 id 由 manifest 单一源派生（2026-09-03 去重收口，勿再手写字符串）
export const THEME_DAY_BLOCK_ID = THEME_PARTY_DAY_MANIFEST.blockId;
// L3 铺开（2026-09-28 批次 248）：三会一课四场景各有块（blockId ＝ 场景 id）；
//   入口守卫＝支部停用某块 ⇒ 该场景的模板按钮消失（与主题党日块同判据）。
export const THREE_MEETING_BLOCK_IDS = new Set(THREE_MEETINGS_MANIFESTS.map((m) => m.blockId));
export function _myBranchBlocks() {
  try {
    const me = AuthStore.getCurrentUser();
    return getBranchOutputBlocks(getBranchIdOfPerson(me?.personId));
  } catch { return null; }
}
/** 当前支部可用工作流块 id 集（manifest 目录 − config.blocks.workflowBlocks 隐藏） */
export function _enabledWorkflowBlocks() {
  return new Set(applyWorkflowBlockPolicy(BLOCK_MANIFESTS.map(m => m.blockId), _myBranchBlocks()));
}
/** 主题党日块输入字段元数据（表单条目声明；无块/无字段回退硬编码等价项） */
export function _themeField(fieldId) {
  return THEME_PARTY_DAY_MANIFEST?.inputs?.fields?.find(f => f.fieldId === fieldId) || null;
}

// ② 表单条目轴（契约 §8.2，2026-09-29 批次 275）：当前模板 → 工作流块 id → 字段策略。
//   · 块 id 来源：主题党日 = THEME_DAY_BLOCK_ID；三会一课 = 场景 id（blockId ≡ scenarioId）。
//     其它模板（专班招募 / 表决类等）**无块** ⇒ 策略不生效、面板维持原样（默认零影响）。
//   · 支部可配面只开两类：hiddenFieldIds（字段启停）/ requiredOverrides（必填覆盖）。
export function _currentBlockId() {
  if (wp.selections.L1 === 'theme-day') return THEME_DAY_BLOCK_ID;
  const sid = wp.selections._scenarioId || wp.getScenarioId?.();
  return (sid && THREE_MEETING_BLOCK_IDS.has(sid)) ? sid : null;
}
/** 当前模板对应块的字段策略（无块 ⇒ 全开 / 无覆盖） */
export function _currentFieldPolicy() {
  const blockId = _currentBlockId();
  if (!blockId) return { hidden: new Set(), requiredOverrides: {} };
  return getWorkflowBlockFieldPolicy(blockId, _myBranchBlocks());
}
/** 当前块某字段的 manifest 声明（无块 / 未声明 ⇒ null） */
export function _currentBlockField(fieldId) {
  const blockId = _currentBlockId();
  if (!blockId) return null;
  const m = BLOCK_MANIFESTS.find(b => b.blockId === blockId);
  return m?.inputs?.fields?.find(f => f.fieldId === fieldId) || null;
}

// ③ 参与人范围轴（契约 §8.3，2026-09-29 批次 275）：某块「生效的名单解析模式」＝
//   支部覆盖 ?? manifest 声明（缺省 ⇒ manifest；两者皆无 ⇒ {}＝角色全集口径、默认零影响）。
//   ⚠ 组织者/深度参与者是**项目绑定岗位**（支书「人是人，岗位是岗位」）——不外溢成 tab 或档案角色。
export function _effectiveParticipantPolicy(blockId) {
  if (!blockId) return {};
  const declared = BLOCK_MANIFESTS.find(b => b.blockId === blockId)?.participants || {};
  const override = getWorkflowBlockParticipantPolicy(blockId, _myBranchBlocks());
  return { mode: override.mode ?? declared.mode, orgMode: override.orgMode ?? declared.orgMode };
}

// 成员发展阶段（议程「待讨论名单」类型：与 people.js developStage 口径一致）
// S-2（2026-09-09 支书批）：发展议程曾只留「转为预备党员 / 转为正式党员」两个目标；
// 2026-09-20 批次 103 支书裁定「开门」（B-27 / D-388 落地）——补「发展对象」目标档，
// 使「推荐为发展对象须支委会讨论」有议程位；该裁定**覆盖 S-2「只留两个目标」中
// 「不含发展对象」这一部分**，其余（两档设置精神）不变。裁定 `D-521`。
// 「从什么」由系统按所选对象各自当前阶段自动取（界面不再让人选 fromStage）。
export const AGENDA_TARGET_STAGES = ['发展对象', '预备党员', '正式党员'];

// 议程类型 chips（2026-09-01 支书裁决：类型不互斥，一条议程可多类型；按自增列表思路写入）
// 「待讨论名单」替代原「成员变更」：多选人员 + 名单统一阶段转换（支书 2026-09-01 裁决）
export const AGENDA_KIND_CHIPS = [
  { kind: 'discussion-file', label: '讨论文件' },
  { kind: 'attendee-list', label: '待讨论名单' },
  { kind: 'brand-designation', label: '品牌认定' }, // 2026-09-21 批次 132：品牌认定＝提案 → 支委会通过后确定
];

/** 议程行 HTML（议题步骤与业务类型分别表达；讨论/表决关系用稳定 agenda id 连接） */
export function _agendaRowHTML({ id = '', item = '', host = '', kinds = [], branchDocId = '', toStage = '', brandActivityId = '', agendaStep = '', discussionAgendaItemId = '' } = {}) {
  const kindOn = (k) => (kinds.includes(k) ? ' wp-agenda-kind-on' : '');
  const docVisible = kinds.includes('discussion-file') ? '' : ' hidden';
  const memberVisible = kinds.includes('attendee-list') ? '' : ' hidden';
  const agendaId = esc(id || generateId('ag'));
  const stepOptions = [['', '普通议题'], ['discussion', '讨论项'], ['vote', '表决项']]
    .map(([value, label]) => ({ value, label }));
  const targetOptions = ['', ...AGENDA_TARGET_STAGES]
    .map((s) => ({ value: s, label: s ? `转为${s}` : '选择目标阶段' }));
  return `
    <div class="wp-agenda-row border border-gray-100 rounded-lg p-2 space-y-1.5 bg-white" data-agenda-id="${agendaId}"${brandActivityId ? ` data-brand-activity-id="${esc(brandActivityId)}"` : ''}>
      <div class="flex items-center gap-2">
        ${textInput({ value: item, placeholder: '议题，如：讨论关于 N 名发展对象转为预备党员', className: 'wp-agenda-item w-full' })}
        ${textInput({ value: host, placeholder: '主持人', className: 'wp-agenda-host w-24' })}
        <button type="button" data-action="agenda-remove" class="btn-outline btn-icon shrink-0" aria-label="删除该条议程" title="删除该条">✕</button>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <label class="text-xs text-gray-500 shrink-0" for="${agendaId}-step">步骤</label>
        ${selectInput({ id: `${agendaId}-step`, options: stepOptions, value: agendaStep, ariaLabel: '议程步骤', className: 'wp-agenda-step' })}
        <div class="wp-agenda-discussion-slot flex items-center gap-1.5${agendaStep === 'vote' ? '' : ' hidden'}">
          <label class="text-xs text-gray-500 shrink-0" for="${agendaId}-discussion">对应讨论项</label>
          ${selectInput({ id: `${agendaId}-discussion`, ariaLabel: '表决项对应的讨论项', className: 'wp-agenda-discussion-ref', attrs: `data-selected="${esc(discussionAgendaItemId)}"` })}
        </div>
        <span class="text-xs text-gray-500 shrink-0">类型</span>
        ${AGENDA_KIND_CHIPS.map((c) => `
          <button type="button" data-kind="${c.kind}" class="btn-tab wp-agenda-kind text-xs px-3 py-1.5 rounded-lg text-gray-600 transition-colors${kindOn(c.kind)}">${c.label}</button>
        `).join('')}
      </div>
      <div class="wp-agenda-doc-slot${docVisible}">
        ${selectInput({ options: [{ value: '', label: '加载会前草案…' }], className: 'wp-agenda-doc w-full' })}
        ${emptyStateHtml({ text: '暂无会前草案', variant: 'inline', className: 'wp-agenda-doc-hint mt-1 hidden', actionHtml: '<a href="search.html" target="_blank" rel="noopener noreferrer" class="text-accent">去资料查询写入 →</a>' })}
      </div>
      <div class="wp-agenda-member-slot flex items-center gap-2${memberVisible}">
        ${selectInput({ options: targetOptions, value: toStage || '', className: 'wp-agenda-to w-32 shrink-0' })}
        <div class="wp-agenda-person-slot flex-1"></div>
      </div>
    </div>`;
}

const _calendarDataErrors = [];
export function _reportCalendarDataError(message, error) {
  console.warn(message, error);
  const detail = String(message || '').replace(/^\[[^\]]+\]\s*/, '');
  if (detail && !_calendarDataErrors.includes(detail)) _calendarDataErrors.push(detail);
  _renderCalendarDataError();
}
export function _renderCalendarDataError() {
  const host = document.getElementById('cal-data-error');
  if (!host) return;
  if (!_calendarDataErrors.length) {
    host.hidden = true;
    host.innerHTML = '';
    return;
  }
  host.hidden = false;
  host.innerHTML = `<p class="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">部分数据暂未读取：${_calendarDataErrors.map(esc).join('；')}。其余内容仍可查看，可稍后重试。</p>`;
}

export const wp = new DecisionTreeState('secretary');

// ── 写入活动悬浮表单（T-217 §3 全悬浮化） ──────────────────
export const WRITE_MODAL_ID = 'write-activity';

/** 定位当前悬浮面板内的写入面板容器（悬浮已关闭时返回 null） */
export function _getWritePanelContainer() {
  return document.getElementById(`modal-overlay-${WRITE_MODAL_ID}`)?.querySelector('.modal-body') || null;
}

/** 定位悬浮页脚（动作常驻区；R3-10） */
export function _getWriteFooter() {
  return document.getElementById(`modal-overlay-${WRITE_MODAL_ID}`)?.querySelector('[data-modal-footer]') || null;
}

/** 页脚动作：取消 + 提交（Step 1 只有取消；提交按钮只在 Step 2 出现） */
export function _writeFooterHtml() {
  const cancel = `<button type="button" data-action="wp-cancel" class="btn-outline text-sm px-4 py-1.5">取消</button>`;
  if (wp.step === 1) return cancel;
  const submit = `<button type="button" data-action="wp-submit" class="btn-accent text-sm px-4 py-1.5 font-medium${wp.submitting ? ' opacity-50 cursor-not-allowed' : ''}">${wp.submitting ? '写入中…' : '创建活动'}</button>`;
  return cancel + submit;
}

/** 重渲染后同步页脚（步骤切换 / 提交态变化都走这里，动作不随 body 滚动） */
export function _syncWriteFooter() {
  const footer = _getWriteFooter();
  if (footer) footer.innerHTML = _writeFooterHtml();
}

/** 取消 = 放弃本次编辑：清待提交赋权名单 / 选人器 / 议程行选人器（R3-02） */
export function _resetWriteState() {
  wp.reset(); // 含 pendingAuth
  // 2026-10-21 批次 499：责任组 / 跨组招募 / 组织者例外说明同属临时编辑态
  wp.hostGroupId = '';
  wp.crossRecruit = false;
  wp.organizerExceptionReason = '';
  if (wp.personPicker) { try { wp.personPicker.destroy(); } catch (_) { /* 已销毁则忽略 */ } wp.personPicker = null; }
  (wp.agendaPickers || []).forEach(({ picker }) => { try { picker.destroy(); } catch (_) { /* 忽略 */ } });
  wp.agendaPickers = [];
}

/** 品牌名下拉数据源：当前 state 内全部活动（写入面板仅在 tab 渲染后打开，state 已就绪） */
export function _getBrandList() {
  return getAppState()?.activities || [];
}

/** 添加一条议程输入行；议程 id 在编辑期间稳定，供讨论/表决关系回指。 */
export function _addAgendaRow(container, item = '', host = '', kinds = [], branchDocId = '', toStage = '', personIds = [], brandActivityId = '', step = {}) {
  const list = container.querySelector('#wp-agenda-list');
  if (!list) return null;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = _agendaRowHTML({ id: step.id || generateId('ag'), item, host, kinds, branchDocId, toStage, brandActivityId,
    agendaStep: step.agendaStep || '', discussionAgendaItemId: step.discussionAgendaItemId || '' });
  const row = wrapper.firstElementChild;
  list.appendChild(row);
  // 行内动作（「删除该条」）直绑：`bindWritePanelEvents` 只在渲染那一轮绑**既有**元素，
  // 动态新增的行若不自绑，✕ 就是死按钮（2026-09-21 批次 127 真机实测：点 ✕ 行数 2 → 2 不变）
  row.querySelectorAll('[data-action]').forEach(el => el.addEventListener('click', (e) => _writeActionHandler?.(e)));
  if (branchDocId) row.dataset.docId = branchDocId; if (brandActivityId) row.dataset.brandActivityId = brandActivityId; _hydrateDraftDocs(row);
  _bindRowKindChips(row);
  _initRowPersonPicker(row, personIds);
  _refreshAgendaRelationControls(list);
  return row;
}

/** 表决项只可关联前面已出现的讨论项；议题文字变更时同步下拉选项。 */
export function _refreshAgendaRelationControls(list) {
  if (!list) return;
  const earlierDiscussions = [];
  for (const row of list.querySelectorAll('.wp-agenda-row')) {
    const step = row.querySelector('.wp-agenda-step')?.value || '';
    const slot = row.querySelector('.wp-agenda-discussion-slot');
    const select = row.querySelector('.wp-agenda-discussion-ref');
    if (slot) slot.classList.toggle('hidden', step !== 'vote');
    if (select) {
      const previous = step === 'vote'
        ? (select.options.length ? select.value : (select.dataset.selected || ''))
        : '';
      select.replaceChildren();
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = earlierDiscussions.length ? '选择对应讨论项' : '请先添加前面的讨论项';
      select.appendChild(placeholder);
      for (const discussion of earlierDiscussions) {
        const option = document.createElement('option');
        option.value = discussion.id;
        option.textContent = discussion.label;
        option.selected = discussion.id === previous;
        select.appendChild(option);
      }
      select.disabled = step === 'vote' && earlierDiscussions.length === 0;
      if (!earlierDiscussions.some((discussion) => discussion.id === previous)) select.value = '';
      select.dataset.selected = select.value;
    }
    if (step === 'discussion') {
      const id = row.dataset.agendaId || '';
      const title = row.querySelector('.wp-agenda-item')?.value?.trim() || '';
      earlierDiscussions.push({ id, label: `${earlierDiscussions.length + 1}. ${title || '（尚未填写讨论事项）'}` });
    }
  }
}

/** 绑定单个议程行的类型 chips（多选不互斥；选中展开对应字段区） */
export function _bindRowKindChips(row) {
  if (!row) return;
  row.querySelectorAll('.wp-agenda-kind').forEach(chip => {
    if (chip.dataset.bound) return;
    chip.dataset.bound = '1';
    chip.addEventListener('click', () => {
      chip.classList.toggle('wp-agenda-kind-on');
      if (chip.dataset.kind === 'discussion-file') row.querySelector('.wp-agenda-doc-slot')?.classList.toggle('hidden');
      if (chip.dataset.kind === 'attendee-list') row.querySelector('.wp-agenda-member-slot')?.classList.toggle('hidden');
    });
  });
}

/** 初始化议程行的待讨论名单多选（PersonPicker multi；实例挂 wp.agendaPickers 供收集读取；initialIds＝清单勾入时的预选） */
export function _initRowPersonPicker(row, initialIds = []) {
  const slot = row.querySelector('.wp-agenda-person-slot');
  if (!slot || slot.dataset.bound) return;
  slot.dataset.bound = '1';
  const picker = new PersonPicker({
    mode: 'multi',
    placeholder: '选择待讨论名单',
    accentColor: _accentHex(),
    stageBatch: true,
    initialIds: Array.isArray(initialIds) ? initialIds : [],
    onSelect: () => {},
  });
  picker.render(slot);
  wp.agendaPickers.push({ row, picker });
}

/** 填充议程行「会前草案」下拉（判据＝`branch-doc.js::isAgendaDraftDoc`：普通文件草案 ＋ 制度链上尚未成为现行版的两种态；异步，空态引导去资料查询写入） */
export async function _hydrateDraftDocs(row) {
  const select = row?.querySelector('.wp-agenda-doc');
  if (!select) return;
  const hint = row.querySelector('.wp-agenda-doc-hint');
  try {
    // 经 branch-doc 服务读（按当前归属支部过滤；党委/无归属不过滤）——勿直读 adapter 全量
    const docs = await listBranchDocs();
    const drafts = docs.filter(isAgendaDraftDoc);
    select.innerHTML = `<option value="">${drafts.length ? '选择会前草案…' : '暂无会前草案'}</option>`
      + drafts.map(d => `<option value="${d.id}"${d.id === row.dataset.docId ? ' selected' : ''}>${d.title || d.fileName || '未命名草案'}</option>`).join('');
    if (hint) hint.classList.toggle('hidden', drafts.length > 0);
  } catch (e) {
    _reportCalendarDataError('[calendar] 会前草案加载失败', e);
    // 失败态给可操作重试：下拉只剩一行，点选即重读（Enter / Space 同样触发 click）
    select.innerHTML = '<option value="">草案加载失败，点此重试</option>';
    select.onclick = () => { select.onclick = null; _hydrateDraftDocs(row); };
  }
}

/** 提交按钮就地切换提交态（保态 2026-09-08：不再整面板重建——进行中/失败均保留已填内容与已选，
 *  仅按钮文案/禁用态切换；仅提交成功才 wp.reset() 重置面板（见 handleSubmitActivity 成功分支）） */
export function _setWriteSubmitBtn(submitting) {
  const btn = _getWriteFooter()?.querySelector('[data-action="wp-submit"]');
  if (!btn) return;
  btn.textContent = submitting ? '写入中…' : '创建活动';
  btn.classList.toggle('opacity-50', submitting);
  btn.classList.toggle('cursor-not-allowed', submitting);
  btn.disabled = !!submitting;
}

/** 重置本页取数错误汇总（renderContent 每次整页渲染时调用） */
export function resetCalendarDataErrors() {
  _calendarDataErrors.length = 0;
  _renderCalendarDataError();
}
