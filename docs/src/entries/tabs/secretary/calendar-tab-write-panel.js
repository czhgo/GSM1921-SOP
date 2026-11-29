// role: [工程师]+[AI]
// entries/tabs/secretary/calendar-tab-write-panel.js — 活动写入浮窗的渲染与事件（S4 批次 666 自 calendar-tab.js 切出）
// 边界：两步式浮窗（选模板 → 填表单）/ 页脚动作路由 / 表单内控件绑定。依赖 core（状态）与 form（表单区块 + 提交）。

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

import { wp, WRITE_MODAL_ID, _accentHex, _currentBranchId, _branchPartyGroups, _orgCommissionerId, _selectedHostGroup, _pendingAuthCrossGroup, _renderOrganizingScopeSection, _syncOrganizingScopeUI, _myBranchBlocks, _enabledWorkflowBlocks, _themeField, _currentBlockId, _currentFieldPolicy, _currentBlockField, _effectiveParticipantPolicy, _agendaRowHTML, AGENDA_TARGET_STAGES, AGENDA_KIND_CHIPS, THEME_DAY_BLOCK_ID, THREE_MEETING_BLOCK_IDS, _getWritePanelContainer, _getWriteFooter, _writeFooterHtml, _syncWriteFooter, _resetWriteState, _getBrandList, _addAgendaRow, _refreshAgendaRelationControls, _bindRowKindChips, _initRowPersonPicker, _hydrateDraftDocs, _setWriteSubmitBtn, setWriteActionHandler } from './calendar-tab-write-core.js?v=20261120a';
import { renderThemeDayDimensions, renderVoteConfigSection, handleSubmitActivity } from './calendar-tab-write-form.js?v=20261120a';

// ════════════════════════════════════════════════════════════════
//  活动写入面板（2 步：模板选择 → 表单填写）
//  2026-07-30 重新设计：取消原 5 步决策树，改为更直观的 2 步式
//  决策树状态 `wp` 已随 S4 批次 666 落在 `calendar-tab-write-core.js`（本件只读）。
// ════════════════════════════════════════════════════════════════

/**
 * 活动模板配置（2 步式 Step 1 使用）
 * 两类：三会一课（党建红）/ 主题党日（党建金）
 */
const WRITE_TEMPLATES = [
  {
    category: 'three-meetings',
    categoryLabel: '三会一课',
    color: '#CE1126',
    /* 2026-11-04 批次 534（Task 5.4）：彩色 rgba → color-mix（值逐字等价；色值只来自 styles.css 令牌）。 */
    bg: 'color-mix(in srgb, var(--party-red) 8%, transparent)',
    border: 'color-mix(in srgb, var(--party-red) 25%, transparent)',
    // P2b（2026-09-03）：四子会写入选项目录 = SCENARIO_WRITE_IDS/LABELS 派生（与决策树同源，勿手写）
    subtypes: SCENARIO_WRITE_IDS['three-meetings'].filter((scenarioId) => scenarioId !== 'party-group-meeting').map((scenarioId) => ({
      value: scenarioId, label: SCENARIO_LABELS[scenarioId], scenarioId,
    })),
  },
  {
    category: 'theme-day',
    categoryLabel: '主题党日',
    color: '#FFD700',
    bg: 'color-mix(in srgb, var(--party-gold) 12%, transparent)',
    border: 'color-mix(in srgb, var(--party-gold) 35%, transparent)',
    scenarioId: 'theme-party',
    // 主题党日无固定子分类，采用正交维度（Step 2 表单中呈现：共建性质/是否外出/活动载体）
    subtypes: [],
  },
];

export function openWriteModal(prefillDate = '', opts = {}) {
  // B1（2026-09-12）提交处显式拒绝兜底：党委下钻只读视图不得打开写入表单
  if (isReadonlyBranchDrilldown()) {
    showToast('error', '党委视角：不可写入活动（写操作按角色权限拒绝）');
    return;
  }
  openModal({
    id: WRITE_MODAL_ID,
    title: '写入活动',
    width: '720px',
    accentColor: _accentHex(),
    // R3-10：取消 / 提交固定在页脚（sticky），长表单滚到任何位置都能点
    footerHtml: _writeFooterHtml(),
    // R3-02：Esc / 遮罩 / × / 取消四条关闭路径统一「放弃本次编辑」——清 pendingAuth 与选人器
    onCancel: _resetWriteState,
    onMount: (panel) => {
      // 打开即重置：上次取消后若还有残留（旧版本状态 / 异常关闭），从这里兜底
      _resetWriteState();
      // 右栏「新建活动（带日期）」入口把日期带进来；顶栏常规入口传空串 ⇒ 表单仍默认今天。
      wp.prefillDate = prefillDate || '';
      // 2026-10-25 IA 62→45：「+ 新建党小组活动」预置发起方向（原独立列表的新建按钮同一诉求）。
      wp.prefillDirection = opts.direction || '';
      // 页脚动作委托绑定（页脚内容随步骤重渲染，委托不会累积监听）
      panel.querySelector('[data-modal-footer]')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (btn) handleWritePanelAction({ currentTarget: btn });
      });
      renderWritePanel(panel.querySelector('.modal-body'));
    },
  });
}

// 右栏空日「新建活动（带日期）」→ 本页唯一写入浮窗（事件由 inspector 共享件派发，
// 避免共享件反向 import 支书台模块形成环）。
document.addEventListener('inspector:new-activity', (e) => openWriteModal(e.detail?.date || ''));

/** 写入表单内「项目赋权」待提交名单（`wp.pendingAuth`）的 chips 渲染 —— 2026-09-30 批次 303 内嵌赋权。
 *  名单只暂存，**写入活动成功后才逐条落库**（见 `handleWritePanelAction` 的 wp-submit 分支）。
 *  ⚠ 删除按钮**就地绑定**（chips 每次都重建），不走容器级委托——容器可能被重复 bind，委托会累积重复监听。 */
function _renderPendingAuth(container) {
  const host = container.querySelector('#wp-auth-list');
  if (!host) return;
  const list = wp.pendingAuth || [];
  host.innerHTML = list.length
    ? `<div class="flex flex-wrap gap-1.5">${list.map((x, i) => `
        <span class="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">
          ${esc(getPersonName(x.personId) || x.personId)} · ${esc(ROLE_LABELS[x.role] || x.role)}
          <button type="button" data-wp-auth-del="${i}" class="btn-outline btn-icon text-gray-400 hover:text-red-600" aria-label="从名单移除">✕</button>
        </span>`).join('')}</div>`
    : '';
  host.querySelectorAll('[data-wp-auth-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.wpAuthDel);
      if (Number.isInteger(i)) {
        (wp.pendingAuth || []).splice(i, 1);
        _renderPendingAuth(container);
        _syncOrganizingScopeUI(container);
      }
    });
  });
  _syncOrganizingScopeUI(container);
}

/** 主渲染入口（2 步：模板选择 → 表单填写）*/
function renderWritePanel(container) {
  let html = '';

  // 面包屑（替代原 5 步指示器）
  const step1Active = wp.step === 1;
  html += `<div class="flex items-center gap-2 mb-5 text-xs">`;
  html += `<span class="${step1Active ? 'text-accent font-semibold' : 'text-gray-500'}">① 选模板</span>`;
  html += `<span class="text-gray-500">›</span>`;
  html += `<span class="${!step1Active ? 'text-accent font-semibold' : 'text-gray-500'}">② 填表单</span>`;
  html += `</div>`;

  // 当前步骤内容
  if (wp.step === 1) {
    html += renderTemplateStep();
  } else {
    html += renderFormStep();
  }

  // 返回按钮（step 2 时显示，返回 step 1 重选模板）
  if (wp.step > 1) {
    html += `<button data-action="wp-back" class="btn-outline btn-sm mt-4 flex items-center gap-1">`;
    html += icon('chevronLeft', { className: 'w-3 h-3' });
    html += `返回选模板</button>`;
  }

  // 清理上次会话遗留的议程行 PersonPicker（防 DOM 泄漏；重渲染前销毁）
  (wp.agendaPickers || []).forEach(({ picker }) => { try { picker.destroy(); } catch (_) {} });
  wp.agendaPickers = [];

  container.innerHTML = html;
  // 步骤切换后同步页脚：Step 1 只有「取消」，Step 2 才出现「创建活动」（动作不随 body 滚动）
  _syncWriteFooter();
  bindWritePanelEvents(container);
}

/** Step 1 · 选模板（一屏卡片选择）*/
function renderTemplateStep() {
  let html = `<div>`;
  html += `<p class="font-title-cn text-sm font-bold text-gray-700 mb-3">选择活动模板</p>`;
  html += `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">`;

  // L3 S4 入口守卫：支部停用工作流块 → 模板卡 / 模板按钮消失（manifest 目录 − workflowBlocks 隐藏）
  const enabledBlocks = _enabledWorkflowBlocks();
  const themeBlockOn = enabledBlocks.has(THEME_DAY_BLOCK_ID);
  // 无对应块的场景不受管辖（`_scenarioBlockOn` 对目录外场景恒 true ⇒ 新块未铺开时行为不变）
  const _scenarioBlockOn = (scenarioId) => !THREE_MEETING_BLOCK_IDS.has(scenarioId) || enabledBlocks.has(scenarioId);
  const visibleTemplates = WRITE_TEMPLATES.filter(tpl => tpl.category !== 'theme-day' || themeBlockOn);
  visibleTemplates.forEach(tpl => {
    const isUnique = tpl.subtypes.length === 0; // 主题党日：无子类型=唯一选项 → 整卡可点（点击热区=全卡）
    // 2026-09-03 支书澄清：仍须【点击】进入，只是点击热区扩至整卡（不必精准命中文字按钮）——
    // 绝不是 hover 自动进入。卡内按钮区域直接点击走按钮；其余区域点击由 data-tpl-click 委托触发。
    html += `<div class="rounded-xl border border-gray-200 overflow-hidden transition-colors hover:border-gray-300" data-tpl-click="${isUnique ? '1' : ''}" style="${isUnique ? 'cursor:pointer;' : ''}" title="${isUnique ? `选择${tpl.categoryLabel}` : ''}">`;
    // 类别标题色块
    html += `<div class="px-3 py-2" style="background:${tpl.bg};border-bottom:1px solid ${tpl.border};">`;
    html += `<span class="text-sm font-semibold" style="color:${tpl.color};">${tpl.categoryLabel}</span>`;
    html += `</div>`;
    // 子类型按钮列表
    html += `<div class="p-2 space-y-1">`;
    if (isUnique) {
      // 主题党日无固定子类型，直接选择模板（正交维度在 Step 2 表单中填写）
      // 点击由 bindWritePanelEvents 委托（整卡 data-tpl-click；按钮自身 data-action 不受影响）
      const isSelected = wp.selections.L1 === tpl.category;
      html += `<button data-action="select-template" data-category="${tpl.category}" data-subtype="" data-scenario-id="${tpl.scenarioId || 'theme-party'}" data-activity-type="" data-color="${tpl.color}" class="btn-tab w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${isSelected ? 'sel-accent-on' : 'text-gray-700 hover:bg-[var(--surface-hover)]'}">`;
      html += `选择${tpl.categoryLabel}`;
      html += `</button>`;
    } else {
      const onSubs = tpl.subtypes.filter(sub => _scenarioBlockOn(sub.scenarioId));
      if (!onSubs.length) {
        html += `<p class="px-3 py-2 text-xs text-gray-500">本类目下的工作流块均已由支部配置停用。</p>`;
      }
      onSubs.forEach(sub => {
        const isSelected = wp.selections.L1 === tpl.category && wp.selections.L1Sub === sub.value;
        html += `<button data-action="select-template" data-category="${tpl.category}" data-subtype="${sub.value}" data-scenario-id="${sub.scenarioId}" data-activity-type="${sub.activityType || ''}" data-color="${tpl.color}" class="btn-tab w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${isSelected ? 'sel-accent-on' : 'text-gray-700 hover:bg-[var(--surface-hover)]'}">`;
        html += sub.label;
        html += `</button>`;
      });
    }
    html += `</div>`;
    html += `</div>`;
  });

  html += `</div>`;
  html += `</div>`;
  // 停用提示：主题党日块 ＋ 三会一课各场景块（同一条提示句，避免新增小字号档）
  const offBlockNames = [];
  if (!themeBlockOn) offBlockNames.push(THEME_PARTY_DAY_MANIFEST.name);
  (WRITE_TEMPLATES.find(t => t.category === 'three-meetings')?.subtypes || [])
    .forEach(sub => { if (!_scenarioBlockOn(sub.scenarioId)) offBlockNames.push(`${sub.label}块`); });
  if (offBlockNames.length) {
    html += `<p class="mt-3 text-xs text-gray-500">工作流块「${offBlockNames.join('」「')}」已由支部配置停用——党委台「支部配置 · 工作流块」可恢复。</p>`;
  }
  return html;
}

/** Step 2 · 填表单（一屏完成）*/
function renderFormStep() {
  // 找到当前选中模板
  const tpl = WRITE_TEMPLATES.find(t => t.category === wp.selections.L1);
  if (!tpl) {
    // 未选模板时回退到 Step 1
    wp.step = 1;
    return renderTemplateStep();
  }
  // 三会一课需选子类；主题党日无固定子类
  const sub = tpl.subtypes.find(s => s.value === wp.selections.L1Sub);
  if (tpl.subtypes.length > 0 && !sub) {
    wp.step = 1;
    return renderTemplateStep();
  }

  const scenarioTitle = wp.getScenarioTitle();
  const scenarioId = wp.selections._scenarioId || wp.getScenarioId?.() || '';
  const today = todayLocal();

  let html = `<div>`;
  // 已选模板提示
  html += `<div class="mb-4 px-3 py-2 rounded-lg" style="background:${tpl.bg};border:1px solid ${tpl.border};">`;
  html += `<p class="text-xs font-medium" style="color:${tpl.color};">已选模板：${tpl.categoryLabel}${sub ? ' · ' + sub.label : ''}</p>`;
  if (scenarioTitle) {
    html += `<p class="text-[12px] text-gray-500 mt-0.5">场景：${scenarioTitle}（写入后自动生成后续待办）</p>`;
  }
  // SOP-B-18 乙档（2026-09-21 批次 137）：本组活动一律先报备——随表单出现、**不设门槛**（未报备仍可写入）。
  html += `</div><div class="mb-3 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50/60 text-xs text-gray-700 leading-5"><b class="text-gray-800">本组活动一律先报备</b>——把活动方案发到支委扩大群（有意见在群里交流），<b>报备通过后方才写入活动</b>。</div>`;
  // ② 表单条目轴（契约 §8.2，2026-09-29 批次 275）：本屏字段策略——无块 = 全开/无覆盖
  //   ⇒ 逐字渲染与既有完全一致（默认零影响）；只在支部显式配置后隐藏/改必填。
  const fp = _currentFieldPolicy();
  const fReq = (fid, dflt) => (Object.prototype.hasOwnProperty.call(fp.requiredOverrides, fid) ? !!fp.requiredOverrides[fid] : dflt);
  const fHidden = (fid) => fp.hidden.has(fid);

  // 标题（必填）—— L3 S4：主题党日 title 字段 label/required/hint 以 manifest 声明为单一源（其余模板维持原样）
  const titleField = tpl.category === 'theme-day' ? _themeField('title') : null;
  const titleLabel = titleField?.label || '活动名称';
  const titleRequired = fReq('title', titleField ? !!titleField.required : true);
  const titleHint = titleField?.hint || '';
  if (!fHidden('title')) {
    html += `<div class="mb-3">`;
    html += `<label for="wp-title" class="text-xs text-gray-500 mb-1.5 block font-medium">${titleLabel} ${titleRequired ? '<span class="text-red-600">*</span>' : ''}</label>`;
    html += textInput({ id: 'wp-title', placeholder: titleLabel, className: 'w-full' });
    if (titleHint) html += `<p class="text-xs text-gray-500 mt-1">${titleHint}</p>`;
    html += `</div>`;
  }

  // 日期 + 时间（② §8.2：日期原由 Step2 直渲 ⇒ 现改走 manifest 读取；label/required/hint 缺省等价原硬编码）
  const dateField = _currentBlockField('date');
  const dateLabel = dateField?.label || '日期';
  const dateRequired = fReq('date', true);
  const showDate = !fHidden('date');
  const showTime = !fHidden('time');
  if (showDate || showTime) {
    html += (showDate && showTime) ? `<div class="modal-form-grid mb-3">` : `<div class="mb-3">`;
    if (showDate) {
      html += `<div>`;
      html += `<label for="wp-date" class="text-xs text-gray-500 mb-1.5 block font-medium">${dateLabel} ${dateRequired ? '<span class="text-red-600">*</span>' : '<span class="text-gray-500"></span>'}</label>`;
      html += textInput({ id: 'wp-date', type: 'date', value: wp.prefillDate || today, className: 'w-full' });
      html += `</div>`;
    }
    if (showTime) {
      html += `<div>`;
      html += `<label for="wp-time" class="text-xs text-gray-500 mb-1.5 block font-medium">时间 <span class="text-gray-500"></span></label>`;
      html += textInput({ id: 'wp-time', placeholder: '如 14:00-16:00', className: 'w-full' });
      html += `</div>`;
    }
    html += `</div>`;
  }

  // 地点（必填）
  if (!fHidden('location')) {
    const locRequired = fReq('location', true);
    html += `<div class="mb-3">`;
    html += `<label for="wp-location" class="text-xs text-gray-500 mb-1.5 block font-medium">地点 ${locRequired ? '<span class="text-red-600">*</span>' : '<span class="text-gray-500"></span>'}</label>`;
    html += textInput({ id: 'wp-location', placeholder: '活动地点', className: 'w-full' });
    html += `</div>`;
  }

  // 主题党日正交维度（共建性质 / 是否外出 / 活动载体）
  if (tpl.category === 'theme-day') {
    html += renderThemeDayDimensions();
  }

  // 组织落点（2026-10-21 批次 499）：非支部级会议必须选责任党小组；跨组招募需组织委员协调
  html += _renderOrganizingScopeSection(scenarioId);

  // 主持人（默认当前用户）
  if (!fHidden('host')) {
    html += `<div class="mb-3">`;
    html += `<label for="wp-host" class="text-xs text-gray-500 mb-1.5 block font-medium">主持人 <span class="text-gray-500"></span></label>`;
    html += textInput({ id: 'wp-host', placeholder: '默认为当前用户', className: 'w-full' });
    html += `</div>`;
  }

  // 会议形式（2026-09-02 线上异步表决泛化 A 期：仅决策类场景——支委会/支部党员大会；
  // 默认线下开会保持现状；选「线上异步表决」后展开参与范围配置，见 renderVoteConfigSection）
  // 写侧约束（2026-09-02，T-2026-09-006）：本写入面板仅在支书/副支书工作台（secretary.html）
  // 呈现——组长等其它角色工作台写活动无表决配置入口，voteConfig 只能由支书/副支书配置。
  if (isDecisionScenario(scenarioId)) {
    html += renderVoteConfigSection(scenarioId);
  }

  // 会议议程（T-283：三会一课专用；逐条议题 + 可选主持人，行内编辑最少点击）
  // 2026-09-21 批次 127（SOP-B-33 取乙档）：上面加**一个统一入口**「从拟上会清单勾选」——先归集一张清单，勾谁上会（不按来源各做导入口）
  if (tpl.category === 'three-meetings') {
    html += `<div class="mb-3 card rounded-xl p-4">`;
    html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">会议议程 <span class="text-gray-500">（选填；类型可多选）</span></label>`;
    html += `<button type="button" data-action="agenda-candidates-toggle" class="btn-outline mb-2 text-xs px-3 py-1.5">从拟上会清单勾选</button>`;
    html += `<div id="wp-agenda-candidates" class="hidden mb-2 rounded-lg border border-gray-100 bg-white p-2.5"></div>`;
    html += `<div id="wp-agenda-list" class="space-y-2">`;
    // 初始 1 行空议程（HTML 内嵌，减少首条输入点击；添加/删除由 bindWritePanelEvents 事件处理）
    html += _agendaRowHTML();
    html += `</div>`;
    html += `<div class="flex flex-wrap gap-2">
      <button type="button" data-action="agenda-add" class="btn-outline text-xs px-3 py-1.5">+ 添加议题</button>
      <button type="button" data-action="agenda-add-vote-pair" class="btn-outline text-xs px-3 py-1.5">+ 添加讨论＋表决事项</button>
    </div>`;
    html += `<p class="text-xs text-gray-500 mt-1.5">先讨论后表决时分成两条；表态和最终结果记录在表决项。</p>`;
    html += `</div>`;
  }

  // 品牌族名称（2026-08-07 支书原始意图：看是否延续旧品牌 / 创建新品牌）
  // 2026-09-19（SOP-B-24② / D-340）：品牌字段放宽到任何活动——原「仅主题党日适用」的类型闸门已废
  // 2026-09-21 批次 132（支书口径二「品牌认定＝支委/党小组组长提案 → 支委会通过后确定」）：
  //   本处只填**品牌族名称**（认定后延续 / 补录用，见 DATA_MODEL `brandName`），**不再由写入即置 `isBrand`**
  //   ——品牌认定只能由支委会议程项「记录结果 · 通过」产生（`services/activity/activity.js::applyBrandDesignationResult`）。
  const brandNames = [...new Set((_getBrandList() || []).map(a => a.brandName).filter(Boolean))];
  html += `<div class="mb-3">`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">品牌族名称 <span class="text-gray-500">（选填；品牌认定由支委会审议通过后确定，此处只填名称）</span></label>`;
  html += `<div class="flex gap-2">`;
  html += `<button type="button" data-wp-brand="none" class="btn-tab wp-brand-chip wp-brand-on text-xs px-3 py-1.5">非品牌</button>`;
  html += `<button type="button" data-wp-brand="inherit" class="btn-tab wp-brand-chip text-xs px-3 py-1.5">延续已有品牌</button>`;
  html += `<button type="button" data-wp-brand="create" class="btn-tab wp-brand-chip text-xs px-3 py-1.5">创建新品牌</button>`;
  html += `</div>`;
  html += `<div id="wp-brand-inherit" class="hidden mt-2">`;
  html += selectInput({ id: 'wp-brand-select', options: brandNames.map(n => ({ value: n, label: n })), className: 'w-full' });
  html += `</div>`;
  html += `<div id="wp-brand-create" class="hidden mt-2">`;
  html += textInput({ id: 'wp-brand-input', placeholder: '品牌名称，如：人生回望录', className: 'w-full' });
  html += `</div>`;
  html += `</div>`;

  // 备注
  if (!fHidden('desc')) {
    html += `<div class="mb-3">`;
    html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">备注 <span class="text-gray-500"></span></label>`;
    html += `<textarea id="wp-desc" rows="2" class="input-flat w-full" placeholder="活动内容/目标等"></textarea>`;
    html += `</div>`;
  }

  // 参与人选择（选填，多选，2026-08-05 与「发布专班招募」表单对齐）
  html += `<div class="mb-3">`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">参与人 <span class="text-gray-500">（选填，可多选）</span></label>`;
  html += `<div id="wp-participants-slot"></div>`;
  html += `</div>`;

  // 项目赋权（组织者 / 深度参与者）——2026-09-30 批次 303 支书裁定：
  //   「**在写入的时候直接就可以进行赋权了**，也就是 这个信息应该是**内嵌在 活动/专班 字段中的**！
  //    **单独把赋权拎出来未必高效**！」⇒ 写入活动时即可赋项目角色（写入后逐条落 `AuthStore.authorize`，
  //   与独立赋权块**同一写口**；不新造第二套赋权机制）。
  html += `<div class="mb-3">`;
  html += `<label class="text-xs text-gray-500 mb-1.5 block font-medium">项目赋权 <span class="text-gray-500">（选填：组织者 / 深度参与者）</span></label>`;
  html += `<div class="flex flex-wrap items-center gap-2">`;
  html += `<div class="flex-1 min-w-[200px]" id="wp-auth-slot"></div>`;
  html += `<div class="flex items-center gap-3 shrink-0">`;
  html += PROJECT_ROLES.map(r => `<label class="flex items-center gap-2 text-xs whitespace-nowrap"><input type="radio" name="wp-auth-role" value="${r}" class="radio-accent"><span>${ROLE_LABELS[r] || r}</span></label>`).join('');
  html += `</div>`;
  html += `<button type="button" data-action="wp-auth-add" class="btn-outline text-xs px-3 py-1.5 shrink-0">+ 加入名单</button>`;
  html += `</div>`;
  html += `<div id="wp-auth-list" class="mt-2"></div>`;
  // 2026-10-21 批次 499：组织者候选默认限责任党小组；关闭后才显示全部成员（跨组深参由此入口招募）。
  html += `<label class="flex items-start gap-2 text-xs text-gray-600 mt-2"><input type="checkbox" id="wp-auth-same-group" class="checkbox-accent mt-0.5" checked><span>只显示承办党小组成员<span class="text-gray-500">（关闭后显示全部成员；组织者一般本组，跨组深参须由组织委员协调）</span></span></label>`;
  html += renderWorkgroupPermissionEditor('secretary-activity');
  html += `</div>`;

  // 自动发布通知（选填，2026-08-05 支书裁决「表单内预拟通知·只跑一次」）
  // 2026-10-25 Task 3：阅读型折叠统一为原生 details（本文件不再出现第二种折叠原语）
  const noticeBodyHtml = `
    <div>
      <label class="text-xs text-gray-500 mb-1.5 block font-medium">通知标题</label>
      ${textInput({ id: 'wp-notice-title', placeholder: '默认使用活动名称', className: 'w-full' })}
    </div>
    <div>
      <label class="text-xs text-gray-500 mb-1.5 block font-medium">通知内容</label>
      <textarea id="wp-notice-content" rows="3" class="input-flat w-full" placeholder="如：本周五 14:00 在光华1号楼101报告厅举行暑期实践总结分享，请全体成员准时参加。"></textarea>
    </div>`;
  html += `<div class="mb-4">${renderDisclosure({
    id: 'wp-notice',
    title: '自动发布通知',
    meta: '创建活动后立即通知全体成员',
    open: false,
    level: 4,
    bodyHtml: `<div class="space-y-3">${noticeBodyHtml}</div>`,
  })}</div>`;

  // 高级选项（折叠）
  const advancedBodyHtml = `
    <div>
      <label class="text-xs text-gray-500 mb-1.5 block font-medium">发起方向</label>
      ${selectInput({
        id: 'wp-direction',
        options: [{ value: '', label: '不指定' }, { value: 'top-down', label: '自上而下' }, { value: 'bottom-up', label: '自下而上' }],
        value: wp.prefillDirection || '',
        className: 'w-full',
      })}
    </div>
    <div>
      <label class="text-xs text-gray-500 mb-1.5 block font-medium">时长</label>
      ${selectInput({
        id: 'wp-duration',
        options: [{ value: '', label: '不指定' }, { value: 'short', label: '短期' }, { value: 'long', label: '长期' }],
        className: 'w-full',
      })}
    </div>`;
  html += `<div class="mb-4">${renderDisclosure({
    id: 'wp-advanced',
    title: '高级选项',
    meta: '发起方向 / 时长',
    open: false,
    level: 4,
    bodyHtml: `<div class="modal-form-grid">${advancedBodyHtml}</div>`,
  })}</div>`;

  // 动作行统一在浮窗页脚（R3-10）：body 只留表单，不再随内容滚出视口
  html += `</div>`;
  return html;
}

function bindWritePanelEvents(container) {
  container.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', handleWritePanelAction);
  });
  // 折叠项（2026-10-25 Task 3）：通知 / 高级选项改原生 details，开合由浏览器承担，无需再绑脚本。
  // 会议议程初始行（T-283：三会一课模板默认 1 行空议程，减少首条输入点击）
  // 置于最前：避免后续参与人选择器（PersonPicker）初始化异常导致议程行被跳过
  const agendaList = container.querySelector('#wp-agenda-list');
  if (agendaList && agendaList.children.length === 0) _addAgendaRow(container);
  if (agendaList) {
    if (!agendaList.dataset.relationEventsBound) {
      agendaList.dataset.relationEventsBound = '1';
      agendaList.addEventListener('change', (event) => {
        if (event.target.matches('.wp-agenda-step, .wp-agenda-discussion-ref')) _refreshAgendaRelationControls(agendaList);
      });
      agendaList.addEventListener('input', (event) => {
        if (event.target.matches('.wp-agenda-item')) _refreshAgendaRelationControls(agendaList);
      });
    }
    agendaList.querySelectorAll('.wp-agenda-row').forEach((row) => {
      _hydrateDraftDocs(row);
      _initRowPersonPicker(row);
    });
    _refreshAgendaRelationControls(agendaList);
  }
  // 议程类型 chips（2026-09-01：多选不互斥；初始行绑定，新增行在 _addAgendaRow 内绑定）
  container.querySelectorAll('.wp-agenda-row').forEach((row) => _bindRowKindChips(row));
  // 主题党日模板：整卡可点（2026-09-03 支书澄清——点击热区=全卡，仍须点击进入；绝非 hover 自动进入）。
  // 卡内按钮区域直接点击走按钮自身（data-action）；其余区域（如标题色块）点击由本委托触发选择。
  container.querySelectorAll('[data-tpl-click="1"]').forEach((card) => {
    if (card.dataset.bound) return;
    card.dataset.bound = '1';
    card.addEventListener('click', (e) => {
      const btn = card.querySelector('[data-action="select-template"]');
      if (!btn) return;
      if (e.target.closest('button')) return; // 已由按钮自身处理，避免双击触发
      btn.click();
    });
  });
  // 参与人选择（PersonPicker 多选 + 按阶段批量；重渲染时保留已选，销毁旧实例防泄漏）
  // 2026-09-01：三会一课不强制积极分子参加但鼓励列席——阶段批量选择提供「积极分子」快捷项
  const participantsSlot = container.querySelector('#wp-participants-slot');
  if (participantsSlot) {
    const prevSelected = wp.personPicker ? wp.personPicker.getSelected() : [];
    if (wp.personPicker) wp.personPicker.destroy();
    wp.personPicker = new PersonPicker({
      mode: 'multi',
      placeholder: '选择参与人（选填，可多选）',
      accentColor: _accentHex(),
      initialIds: prevSelected,
      stageBatch: true,
      onSelect: () => {},
    });
    wp.personPicker.render(participantsSlot);
  }
  // 项目赋权（内嵌）：被赋权人选择器（单选）＋ 名单 chips 回显 ＋「加入名单」/「移除」
  const authSlot = container.querySelector('#wp-auth-slot');
  const buildAuthPicker = () => {
    if (!authSlot) return;
    if (wp.authPicker) wp.authPicker.destroy();
    const sameGroupOnly = container.querySelector('#wp-auth-same-group')?.checked !== false;
    const group = _selectedHostGroup();
    const filter = sameGroupOnly && group
      ? (person) => (person?.partyGroup || '') === group.name
      : null;
    wp.authPicker = new PersonPicker({
      mode: 'single',
      placeholder: sameGroupOnly && group ? `搜索${group.name}成员` : '搜索姓名或学号选择被赋权人',
      accentColor: _accentHex(),
      filter,
      onSelect: () => {},
    });
    wp.authPicker.render(authSlot);
  };
  buildAuthPicker();
  container.querySelector('#wp-auth-same-group')?.addEventListener('change', buildAuthPicker);
  _renderPendingAuth(container);
  container.querySelector('[data-action="wp-auth-add"]')?.addEventListener('click', () => {
    const personId = (wp.authPicker?.getSelected() || [])[0] || '';
    const role = container.querySelector('input[name="wp-auth-role"]:checked')?.value;
    if (!personId) { showToast('error', '请选择被赋权人'); return; }
    if (!role) { showToast('error', '请选择项目角色'); return; }
    wp.pendingAuth = wp.pendingAuth || [];
    if (wp.pendingAuth.some(x => x.personId === personId && x.role === role)) {
      showToast('warn', '该同志在此角色已在名单中'); return;
    }
    wp.pendingAuth.push({ personId, role });
    showToast('success', `已加入名单：${getPersonName(personId) || personId} · ${ROLE_LABELS[role] || role}`);
    _renderPendingAuth(container);
    _syncOrganizingScopeUI(container);
  });
  // 组织落点（2026-10-21 批次 499）：责任组 / 跨组招募 / 组织者跨组说明
  container.querySelector('#wp-host-group')?.addEventListener('change', () => {
    _syncOrganizingScopeUI(container);
    buildAuthPicker();
  });
  container.querySelector('#wp-cross-recruit')?.addEventListener('change', () => _syncOrganizingScopeUI(container));
  container.querySelector('#wp-organizer-exception')?.addEventListener('input', (e) => {
    wp.organizerExceptionReason = e.target.value;
  });
  // 主题党日正交维度按钮（单选组互斥 / 载体多选）
  container.querySelectorAll('[data-wp-dim]').forEach(el => {
    el.addEventListener('click', () => {
      const group = el.dataset.wpGroup;
      const multi = el.dataset.wpMulti === 'true';
      if (multi) {
        el.classList.toggle('wp-dim-on');
      } else {
        container.querySelectorAll(`[data-wp-group="${group}"]`).forEach(o => o.classList.remove('wp-dim-on'));
        el.classList.add('wp-dim-on');
      }
    });
  });
  // 品牌选择（T229：非品牌 / 延续已有品牌 / 创建新品牌）
  container.querySelectorAll('[data-wp-brand]').forEach(el => {
    el.addEventListener('click', () => {
      container.querySelectorAll('[data-wp-brand]').forEach(o => o.classList.remove('wp-brand-on'));
      el.classList.add('wp-brand-on');
      const mode = el.dataset.wpBrand;
      container.querySelector('#wp-brand-inherit')?.classList.toggle('hidden', mode !== 'inherit');
      container.querySelector('#wp-brand-create')?.classList.toggle('hidden', mode !== 'create');
    });
  });
  // 会议形式（2026-09-02 泛化：决策类场景选「线上异步表决」展开参与范围配置区）
  // I1：组级事件委托——handler 内统一查询组内选中态决定 toggle，不依赖单个 radio 的
  // change 分发顺序（切换时被取消选中与被选中的 radio 都会触发 change，旧逐 radio 实现结果相反）
  const voteConfigArea = container.querySelector('#wp-vote-config');
  if (voteConfigArea && !container.dataset.meetingFormBound) {
    container.dataset.meetingFormBound = '1';
    container.addEventListener('change', (e) => {
      if (e.target?.name !== 'wp-meeting-form') return;
      const isAsync = container.querySelector('input[name="wp-meeting-form"]:checked')?.value === 'async';
      voteConfigArea.classList.toggle('hidden', !isAsync);
    });
  }
}

function handleWritePanelAction(e) {
  const btn = e.currentTarget;
  const action = btn.dataset.action;

  switch (action) {
    case 'select-template': {
      // 2 步式：选择模板后直接进入 Step 2（表单填写）
      wp.selections.L1 = btn.dataset.category;
      wp.selections.L1Sub = btn.dataset.subtype;
      // 兼容旧字段：L2 = 'meeting'（三会一课）/ activityType（主题党日）
      wp.selections.L2 = btn.dataset.activityType || 'meeting';
      // 携带模板色（用于 Step 2 提示条）
      wp.selections._tplColor = btn.dataset.color || '';
      wp.selections._scenarioId = btn.dataset.scenarioId || '';
      wp.step = 2;
      break;
    }

    case 'wp-back': {
      // Step 2 → Step 1（重选模板）
      wp.step = 1;
      // 保留 L1/L1Sub 以便 Step 1 显示选中态
      break;
    }

    case 'wp-cancel': {
      // 取消写入 = 放弃本次编辑：清掉待提交赋权名单 / 选人器后再关窗（R3-02）
      _resetWriteState();
      closeModal(WRITE_MODAL_ID);
      return;
    }

    case 'agenda-add': {
      _addAgendaRow(_getWritePanelContainer());
      return; // 不重渲染面板
    }

    case 'agenda-add-vote-pair': {
      const container = _getWritePanelContainer();
      const discussion = _addAgendaRow(container, '', '', [], '', '', [], '', { agendaStep: 'discussion' });
      if (!discussion) return;
      _addAgendaRow(container, '', '', [], '', '', [], '', {
        agendaStep: 'vote', discussionAgendaItemId: discussion.dataset.agendaId,
      });
      showToast('info', '已添加一组讨论项和表决项，请分别填写议题内容');
      return;
    }

    case 'agenda-remove': {
      const list = btn.closest('#wp-agenda-list');
      const row = btn.closest('.wp-agenda-row');
      if (row) {
        if (list && list.children.length > 1) row.remove();
        else row.querySelectorAll('input, select').forEach(i => { i.value = ''; });
        _refreshAgendaRelationControls(list);
      }
      return;
    }

    case 'wp-submit': {
      handleSubmitActivity();
      return; // 不重新渲染面板
    }

    default:
      return;
  }

  // 重新渲染悬浮面板（T-217 §3：容器改为从悬浮内部定位）
  const container = _getWritePanelContainer();
  if (container) renderWritePanel(container);
}

// 行内按钮（议程行删除等）由 core 的 `_addAgendaRow` 绑定；这里注册动作处理器（模块加载即完成，防漏绑）。
setWriteActionHandler(handleWritePanelAction);
