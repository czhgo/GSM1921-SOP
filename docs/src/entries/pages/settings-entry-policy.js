// role: [工程师]+[AI]
// 支部制度参数与域参数（S4 批次 670 自 settings-entry.js 切出）

// role: [工程师]+[AI]
// entries/pages/settings-entry.js — 设置中心页（批1骨架，支书 2026-09-09 批准设计 v3）
// 左分组栏依据当前登录角色显隐（本批即生效）：
//   访客                    → 仅「外观」
//   支书 / 副支书             → 个人设置(外观/我的工作台) + 支部治理(支部信息与向导/工作台默认顺序/支部制度参数)
//   纪检(dis)/组织(org)/组长  → 个人设置 + 支部治理(域参数·纪检/组织/组长)
//   宣传(prop)/成员(participant等) → 个人设置（无支部治理分组）
//   党委(party-staff)        → 个人设置 + 支部治理(快捷块说明)
// 右内容区随左栏选中切换：外观（批1）/ 我的工作台（批2）/ 支部治理（批3：支部信息与向导 + 工作台默认顺序，
// 副书同权 2026-09-09 支书批；批4：支部制度参数只读卡 + 域参数三卡）已功能开放；仅党委台
// 「支部治理·快捷块说明」仍建设中（分组结构可见性即角色化验收点）。
// 登录态：非纯静态——readLoginSnapshot() + 动态 import auth（同 sidebar.js 模式）。

import { renderSidebar } from '../../components/shell/sidebar.js?v=20261120a';
import { renderHeader } from '../../components/shell/header.js?v=20261120a';
import { readLoginSnapshot } from '../../core/session/login-snapshot.js?v=20261120a';
import { ROLE_LABELS, ROLE_PAGE_MAP } from '../../core/domain/constants.js?v=20261120a';
import { resolveAppliedAccentRole, applyAccentThemeTokens } from '../../core/boot/theme.js?v=20261120a';
import { appearanceControlsHTML, bindAppearanceControls } from '../../components/shell/appearance-controls.js?v=20261120a';
import { icon } from '../../core/base/icons.js?v=20261120a';
import { badgeHtml } from '../../components/ui/badges.js?v=20261120a';
import { escHtml as esc } from '../../core/base/utils.js?v=20261120a';
// 2026-10-24 批次 508：支部制度参数区仍有原生 `select.input-flat`（活动批准门 / 归档周期）
//   ⇒ 渲染后统一接入统一自定义下拉（同全站 S2 下拉口径）
import { enhanceSelects } from '../../components/ui/custom-select.js?v=20261120a';
import { textInput, selectInput } from '../../components/ui/forms.js?v=20261120a';
import { normalizeDeputyPolicy, DEPUTY_ACTIONS, DEPUTY_ACTION_LABELS } from '../../core/domain/deputy-capability.js?v=20261120a';
import { confirmDanger } from '../../components/ui/modal.js?v=20261120a';
import { getCapabilities } from '../../core/boot/registry.js?v=20261120a';
import {
  coreTabIdsOf, sameIdOrder, applyPersonalTabOrder, readPersonalTabOrder,
  savePersonalTabOrder, resetPersonalTabOrder,
} from '../../services/core/preferences.js?v=20261120a';
// 批4（2026-09-09 支书批「域参数」）：制度默认单一源 = policy-defaults（设置页展示「制度默认」行与域参数默认值）
import { POLICY_DEFAULTS, ACTIVITY_APPROVAL_MODES, ACTIVITY_APPROVAL_MODE_LABELS, policyRange, POLICY_WINDOW_RANGE } from '../../core/domain/policy-defaults.js?v=20261120a';
// 数据层初始化（2026-09-09 冒烟修复，同 wizard/search 独立页模式）：设置页治理区（支部信息/默认顺序/
// 制度参数/域参数）与「我的工作台」需读支部配置——注册适配器并恢复本地 mock 数据（或 API 模式 init），
// 否则整页加载后 mockDB 恒空 → 治理区误显「未找到您所属支部」且写口（保存默认顺序/域参数）不可达。
import { BranchService } from '../../services/core/runtime.js?v=20261120a';
import { hydrateDataSource } from '../../data/data-adapter.js?v=20261120a';
import { ApiAdapter } from '../../data/adapters/api-adapter.js?v=20261120a';

// 2026-09-09 支部归属显式化/审计内核：变更记录展示与回滚按钮需要操作者姓名、单键回滚白名单
import { getPersonName } from '../../services/member/person.js?v=20261120a';
import { CONFIG_ROLLBACK_KEYS, CONFIG_HISTORY_MAX, CONFIG_HISTORY_DISPLAY_MAX } from '../../services/branch/config-clean.js?v=20261120a';
// 2026-09-23 支书批「判别依据可感」：「当前形态 · 归属判定」卡的数据源 = branch.getAffiliationShape
// （数据源/判定段/支部 id 单一源，判定逻辑不在此复制第二遍）
import { getAffiliationShape } from '../../services/branch/branch.js?v=20261120a';
// R10-B04：补课范围/时限文案与判定同源（makeup.js，勿在页面写死「T+7」）。
import { makeupScopeHint } from '../../services/activity/makeup.js?v=20261120a';

import { emptyStateHtml } from '../../components/ui/empty-state.js?v=20261120a';
import { renderCardHeader } from '../../components/shell/page-frame.js?v=20261120a';
// 支部治理区归属缺失统一文案（2026-09-09 支书批「未绑定支部」口径：支部语境一律 getBoundBranch 判定，
// 不再回退示例支部 br-b1；由党委在『支部管理』中确认归属后才可见本支部治理内容）
import { SETTINGS_STATE } from './settings-entry-state.js?v=20261120a';
import { GOV_NO_BRANCH_TEXT, SECTION_META } from './settings-entry-model.js?v=20261120a';

// ═══════════════ 批4 支部制度参数 + 域参数（policy 收编接线，2026-09-09 支书批）═══════════════
// 分层：支部制度参数（L3）= 制度默认只读锁定展示（票决门槛/应到口径/会议考勤类型/记录人/标因），
//   改须支书/党委裁决（本设置页不开放直改）；域参数（L2）= 纪检/组织/组长各自可见可调自己域，
//   保存走 branch.savePolicyOverrides（白名单净化 + 角色守卫：支书/副/party-staff 全量、域负责人本域）。
// 数据链：制度默认与输入默认值 = POLICY_DEFAULTS（工厂值，本页不注入覆盖 → 展示「制度默认」）；
//   当前生效覆盖 = branch.config.policyOverrides；保存后写入 config（留痕同 configChangeHistory）。
export const DOMAIN_CARD_META = {
  'domain-disc': { role: 'disc-commissioner', roleLabel: '纪检委员', sections: ['inspection', 'attendance', 'review', 'makeup'], sectionLabel: '纪检域' },
  'domain-org': { role: 'org-commissioner', roleLabel: '组织委员', sections: ['memberConfirmation', 'thoughtReport', 'member'], sectionLabel: '组织域' },
  'domain-leader': { role: 'leader', roleLabel: '党小组组长', sections: ['leader'], sectionLabel: '组长域' },
};
export const LOCKED_POLICY_ROLES = new Set(['secretary', 'deputy-secretary']); // 制度锁定展示 = 支书/副视角

export function policyEmptyHtml(title, text) {
  return `<div class="card rounded-xl card-standard">${renderCardHeader({ title: title })}<p class="text-xs text-gray-500 mt-2 mb-0">${text}</p></div>`;
}

/** 统一入口：支部制度参数（支书/副）/ 域参数卡（域负责人）——可见角色不匹配给提示 */
export async function renderPolicySection(panel, sectionId) {
  const seq = ++SETTINGS_STATE.govSeq;
  const { role, personId } = SETTINGS_STATE.session;
  if (!role || !personId) {
    panel.innerHTML = policyEmptyHtml(SECTION_META[sectionId]?.title || '设置', '登录后可用。');
    return;
  }
  if (sectionId === 'branch-policy-params') {
    if (!LOCKED_POLICY_ROLES.has(role)) {
      panel.innerHTML = policyEmptyHtml('支部制度参数', '支书 / 副支书（副书同权）可查看本区块；其它角色无此分组。');
      return;
    }
  } else {
    const meta = DOMAIN_CARD_META[sectionId];
    if (!meta || role !== meta.role) {
      panel.innerHTML = policyEmptyHtml(SECTION_META[sectionId]?.title || '职责参数', '仅该域负责人登录后可见可调（可管则见）。');
      return;
    }
  }
  panel.innerHTML = policyEmptyHtml(SECTION_META[sectionId]?.title || '设置', '加载支部配置…');
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    // 2026-09-09 归属显式化：支部语境用 getBoundBranch（无归属 → 统一提示，不兜底示例支部）
    const branch = br.getBoundBranch(personId);
    if (!branch) {
      panel.innerHTML = policyEmptyHtml('支部治理', GOV_NO_BRANCH_TEXT);
      return;
    }
    if (seq !== SETTINGS_STATE.govSeq || SETTINGS_STATE.sectionId !== sectionId) return; // 已切区块
    SETTINGS_STATE.govBranchId = branch.id;
    if (sectionId === 'branch-policy-params') {
      panel.innerHTML = branchPolicySectionHtml(branch);
    } else {
      const meta = DOMAIN_CARD_META[sectionId];
      panel.innerHTML = domainCardHtml(meta, branch, POLICY_DEFAULTS);
    }
    bindPolicyPanel(panel);
  } catch (e) {
    console.warn('[settings] 支部制度/域参数加载失败', e);
    if (seq === SETTINGS_STATE.govSeq) panel.innerHTML = policyEmptyHtml('支部治理', '加载失败，请刷新页面重试。');
  }
}

// ── 支部制度参数（L3 锁定展示 · 支书/副视角）──────────────────────────
export function _quorumLabel() {
  const t = POLICY_DEFAULTS.workforce.voteThreshold;
  const strict = Math.round(t.quorum * 100);
  return `应到会人数严格超过 ${strict}%（出席/应到 > ${t.quorum === 2 / 3 ? '2/3' : strict + '%'}），且无反对（异议/反对均否决；弃权计出席不计赞否）`;
}

export function _rosterLabel() {
  const r = POLICY_DEFAULTS.attendance.roster;
  const stages = (r.partyStages || []).join(' + ');
  return `${stages}（组织关系在册）· ${r.excludeDetained ? '剔除滞留党员' : '含滞留党员'}；党课列席（积极分子/发展对象）不计应到`;
}

export function _recorderLabel() {
  const m = POLICY_DEFAULTS.attendance.recorderByType || {};
  const parts = Object.entries(m).map(([type, roles]) => {
    const names = roles.map(rc => ({ secretary: '支书', 'deputy-secretary': '副支书', 'disc-commissioner': '纪检', leader: '组长' }[rc] || rc)).join('/');
    return `${type}→${names}`;
  });
  return parts.join('；') + '（组织者位活动：记录人=该活动组织者）';
}

/** 不考勤的会议类型（2026-09-21 批次 132 · 支书口径一「三会，支委会规模小可以不考勤」） */
export function _noAttendanceLabel() {
  const list = POLICY_DEFAULTS.attendance.noAttendanceTypes || [];
  return list.length === 0 ? '无' : `${list.join(' / ')}（规模小，不设考勤）`;
}

export function branchPolicyLockedCardHtml(branch) {
  const meetingChips = (POLICY_DEFAULTS.attendance.meetingTypes || []).map(t =>
    `<span class="tint-pill" style="--tint:var(--app-accent)">${esc(t)}</span>`).join('');
  const reasonChips = (POLICY_DEFAULTS.attendance.reasons || []).map(r =>
    `<span class="tint-pill" style="--tint:var(--neutral-500)">${esc(r.label)}</span>`).join('');
  const rows = [
    ['个人自我描述查阅范围', POLICY_DEFAULTS.profile?.selfProfileReadScope === 'self-and-branch-committee'
      ? '本人 + 本支部支委（组织统一；经制度裁定后方可修改）'
      : '当前策略未识别，请核对制度配置'],
    ['票决通过门槛', _quorumLabel()],
    ['会议应到名单核对', _rosterLabel()],
    ['会议考勤类型', `<span class="flex flex-wrap gap-1.5 pt-0.5">${meetingChips}</span>`],
    ['不考勤的会议类型', _noAttendanceLabel()],
    ['考勤记录人', _recorderLabel()],
    ['请假/缺席标因', `<span class="flex flex-wrap gap-1.5 pt-0.5">${reasonChips}</span>`],
  ].map(([k, v]) => `<div class="kv-row"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('');
  return `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `支部制度参数` })}
        ${badgeHtml('制度默认 · 只读', 'neutral')}
      </div>
      <p class="text-xs text-gray-500 mb-4">下面制度项的当前取值集中摆出，供核对；本卡不放控件，改动要走制度裁决与放行程序（见下）。</p>
      <dl class="kv-list">${rows}</dl>
      <div class="hint-box mt-3.5">
        <b>为什么只读</b>：这些口径关系组织统一的权力边界、票决、应到与考勤判定，故不随支部各自调整。
      </div>
      <div class="hint-box mt-3.5">
        <b>要改，去哪改（放行程序）</b>：① 支书出裁决与依据 → ② 由工程侧登记进可覆盖白名单并改消费点 → ③ 随版本部署生效。本页不提供入口，各支部也不各改一套。参见 <a href="./help.html#card-admin-settings-sections" class="text-accent">帮助 · 设置中心分区一览</a>。
      </div>
      <div class="hint-box mt-3.5">
        <b>本区可直改：「活动批准门」</b>：支部自选开关，支书 / 副支书在本区直接调。
      </div>
      <div class="hint-box mt-3.5">
        <b>时限类 / 篇幅字数类 / 补课范围：现已可调</b>——在左栏「纪检职责参数」「组织职责参数」卡里改，不在本卡。
      </div>
    </div>`;
}

// ── 活动批准门卡（支部制度参数 · 支书可调；2026-09-22 批次 150 · 支书裁定）──────
// 支书裁定（2026-09-22，逐字）：「把它做成一个可开关的支部制度参数（默认关），想要这道门的支部自己打开。」
// 落法（判据）：**落进真正可改的那一层**——config.policyOverrides（白名单 = POLICY_OVERRIDABLE 的
//   activityApproval.mode，归支书域 ⇒ 支书/副支书/party-staff 可改），写口走 branch.savePolicyOverrides；
//   本卡与同区「支部制度参数」只读卡并列展示（那张卡的「制度刚性锁定」口径不变，本项是**支部自选开关**）。
// 三件（2026-09-22 依母本推；支书未答）：写入即待批 / 支书批准（可改支委会）/
//   批准后才发布、不批准则终止。
export function branchPolicySectionHtml(branch) {
  return branchPolicyLockedCardHtml(branch)
    + activityApprovalCardHtml(branch, POLICY_DEFAULTS)
    + deputyPolicyCardHtml(branch)
    + periodicArchivePolicyCardHtml(branch, POLICY_DEFAULTS);
}

/** 副支书操作权（2026-11-20 批次 579）：主责在支书，本卡只开关副支书能否代操作。 */
export function deputyPolicyCardHtml(branch) {
  const { role } = SETTINGS_STATE.session;
  const roleLabel = role === 'deputy-secretary' ? '副支书' : '支书';
  const po = _overridesOf(branch);
  const raw = po.role?.deputySecretary;
  const p = normalizeDeputyPolicy(raw);
  const hasOverride = !!raw;
  const modes = [
    ['full', '同权（四类均可代操作）'],
    ['standard', '仅日常执行（四类均不可代操作）'],
    ['custom', '自定义（逐项开关）'],
  ];
  const opts = modes.map(([v, label]) => ({ value: v, label }));
  const checks = DEPUTY_ACTIONS.map((action) => `
    <label class="flex items-center gap-2 text-body-sm text-gray-600">
      <input type="checkbox" data-deputy-allow="${action}" ${p.allow[action] ? 'checked' : ''} ${p.mode === 'custom' ? '' : 'disabled'}>
      <span>${DEPUTY_ACTION_LABELS[action]}</span>
    </label>`).join('');
  return `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `副支书操作权` })}
        ${badgeHtml(`${esc(roleLabel)} · 本支部可调`, 'neutral')}
      </div>
      <p class="text-body-sm text-gray-500 mb-4">主责仍在支书：任务、提醒、统计与逾期归属不随本项变化；本项只决定副支书能否代操作下列四类动作。</p>
      <dl class="kv-list">
        <div class="kv-row">
          <dt>代操作档位</dt>
          <dd>
            ${selectInput({ id: 'pol-deputy-mode', options: opts, value: p.mode, ariaLabel: '副支书代操作档位', className: 'w-64' })}
            <div class="text-body-sm text-gray-500 mt-1">制度默认：同权 · 当前${hasOverride ? '已按本支部调整值生效' : '为制度默认（同权）'}。</div>
          </dd>
        </div>
        <div class="kv-row">
          <dt>逐项开关</dt>
          <dd class="space-y-1.5">${checks}</dd>
        </div>
      </dl>
      <div class="pt-3 border-t border-gray-100 flex items-center gap-2">
        <button type="button" class="btn-accent text-body-sm px-3 py-1.5" data-deputy-save>保存</button>
        <button type="button" class="btn-accent-soft text-body-sm px-3 py-1.5 disabled:opacity-45" data-deputy-reset ${hasOverride ? '' : 'disabled'}>恢复默认</button>
      </div>
      <p class="status-line" data-pol-status aria-live="polite"></p>
    </div>`;
}

export function activityApprovalCardHtml(branch, P) {
  // 2026-09-26 批次 206：「支书」原先写死（副支书登录亦显示「支书」，文案与实现不符）⇒ 按既有单一源
  //   （同 renderBranchInfoCard / renderConfigHistorySection / branchOrderCardHtml 的 roleLabel 体例）渲染真实角色
  const { role } = SETTINGS_STATE.session;
  const roleLabel = role === 'deputy-secretary' ? '副支书' : '支书';
  const po = _overridesOf(branch);
  const def = (P.activityApproval && P.activityApproval.mode) || 'off';
  const cur = ACTIVITY_APPROVAL_MODES.includes(po.activityApproval?.mode) ? po.activityApproval.mode : def;
  const hasOverride = !!po.activityApproval;
  const opts = ACTIVITY_APPROVAL_MODES.map(m =>
    `<option value="${m}" ${m === cur ? 'selected' : ''}>${esc(ACTIVITY_APPROVAL_MODE_LABELS[m] || m)}</option>`).join('');
  return `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `活动批准门` })}
        ${badgeHtml(`${esc(roleLabel)} · 本支部可调`, 'info')}
      </div>
      <p class="text-xs text-gray-500 mb-4">开启后活动须批准才能推进。</p>
      <dl class="kv-list">
        <div class="kv-row">
          <dt>批准门档位</dt>
          <dd>
            <select id="pol-approval-mode" class="input-flat text-xs w-56" aria-label="批准门档位">${opts}</select>
            <div class="text-xs text-gray-500 mt-1">制度默认：关闭 · 当前${hasOverride ? '已按本支部调整值生效' : '为制度默认（关闭）'}。</div>
          </dd>
        </div>
      </dl>
      <div class="pt-3 border-t border-gray-100 flex items-center gap-2">
        <button type="button" class="btn-accent text-xs px-3 py-1.5" data-approval-save>保存</button>
        <button type="button" class="btn-accent-soft text-xs px-3 py-1.5 disabled:opacity-45" data-approval-reset ${hasOverride ? '' : 'disabled'}>恢复默认</button>
      </div>
      <p class="status-line" data-pol-status aria-live="polite"></p>
    </div>`;
}

export function periodicArchivePolicyCardHtml(branch, P) {
  const po = _overridesOf(branch);
  const unit = po.archive?.periodic?.unit || P.archive.periodic.unit;
  const hasOverride = !!po.archive?.periodic?.unit;
  return `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `周期归档规则` })}
        ${badgeHtml('支部制度参数', 'info')}
      </div>
      <p class="text-xs text-gray-500 mb-3">调整只影响之后新建和提交的期次，已提交记录保留原规则。</p>
      <dl class="kv-list">
        <div class="kv-row">
          <dt>归档周期</dt>
          <dd><select id="pol-archive-unit" class="input-flat text-xs w-56" aria-label="归档周期">
            <option value="week" ${unit === 'week' ? 'selected' : ''}>按周</option>
            <option value="month" ${unit === 'month' ? 'selected' : ''}>按自然月</option>
          </select></dd>
        </div>
      </dl>
      <div class="pt-3 border-t border-gray-100 flex items-center gap-2">
        <button type="button" class="btn-accent text-xs px-3 py-1.5" data-archive-policy-save>保存</button>
        <button type="button" class="btn-accent-soft text-xs px-3 py-1.5 disabled:opacity-45" data-archive-policy-reset ${hasOverride ? '' : 'disabled'}>恢复默认</button>
      </div>
      <p class="status-line" data-pol-status aria-live="polite"></p>
    </div>`;
}

export async function runPeriodicArchivePolicyAction(panel, action) {
  const { role, personId } = SETTINGS_STATE.session;
  if (!personId) return;
  const unit = panel.querySelector('#pol-archive-unit')?.value || 'week';
  if (action === 'save' && !['week', 'month'].includes(unit)) {
    showPolicyStatus(panel, '周期取值无效。', true);
    return;
  }
  const patch = action === 'reset' ? { archive: null } : { archive: { periodic: { unit } } };
  const seq = ++SETTINGS_STATE.govSeq;
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    const res = await br.savePolicyOverrides(SETTINGS_STATE.govBranchId, patch, { actor: { personId, role } });
    if (!res.ok) {
      if (SETTINGS_STATE.sectionId === 'branch-policy-params') showPolicyStatus(panel, res.reason || '保存失败（无权限或参数非法）。', true);
      return;
    }
    if (SETTINGS_STATE.sectionId !== 'branch-policy-params' || seq !== SETTINGS_STATE.govSeq) return;
    const branch = br.getBranchById(SETTINGS_STATE.govBranchId);
    panel.innerHTML = branchPolicySectionHtml(branch);
    bindPolicyPanel(panel);
    showPolicyStatus(panel, action === 'reset'
      ? '已恢复按周归档；后续提交按默认周期生成。'
      : (res.changed ? '周期规则已保存；后续提交将记录新规则版本。' : '周期与当前规则一致，无需保存。'));
  } catch (e) {
    console.warn('[settings] 周期归档规则保存失败', e);
    if (SETTINGS_STATE.sectionId === 'branch-policy-params') showPolicyStatus(panel, '保存失败，请刷新页面重试。', true);
  }
}

/** 保存 / 恢复默认活动批准门（走 branch.savePolicyOverrides；写后重绘本区并给状态） */
export async function runActivityApprovalAction(panel, action) {
  const { role, personId } = SETTINGS_STATE.session;
  if (!personId) return;
  const sel = panel.querySelector('#pol-approval-mode');
  const mode = sel ? sel.value : 'off';
  if (action === 'save' && !ACTIVITY_APPROVAL_MODES.includes(mode)) {
    showPolicyStatus(panel, '档位取值非法。', true);
    return;
  }
  const patch = action === 'reset' ? { activityApproval: null } : { activityApproval: { mode } };
  const seq = ++SETTINGS_STATE.govSeq;
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    const res = await br.savePolicyOverrides(SETTINGS_STATE.govBranchId, patch, { actor: { personId, role } });
    if (!res.ok) {
      if (SETTINGS_STATE.sectionId === 'branch-policy-params') showPolicyStatus(panel, res.reason || '保存失败（无权限或参数非法）。', true);
      return;
    }
    if (SETTINGS_STATE.sectionId !== 'branch-policy-params' || seq !== SETTINGS_STATE.govSeq) return;
    const branch = br.getBranchById(SETTINGS_STATE.govBranchId);
    panel.innerHTML = branchPolicySectionHtml(branch);
    bindPolicyPanel(panel);
    showPolicyStatus(panel, action === 'reset'
      ? '已恢复制度默认（关闭）——活动写入回到原样。'
      : (res.changed ? '已保存 —— 全站判定随参数生效（成员工作台下次加载即用）。' : '档位与当前一致，无需保存。'));
  } catch (e) {
    console.warn('[settings] 活动批准门保存失败', e);
    if (SETTINGS_STATE.sectionId === 'branch-policy-params') showPolicyStatus(panel, '保存失败，请刷新后重试。', true);
  }
}

/**
 * 保存 / 恢复默认副支书操作权（2026-11-20 批次 579）。
 * 写 `role.deputySecretary`；主责不随参数变化（任务 / 提醒 / 统计仍归支书）。
 */
export async function runDeputyPolicyAction(panel, action) {
  const { role, personId } = SETTINGS_STATE.session;
  if (!personId) return;
  const modeSel = panel.querySelector('#pol-deputy-mode');
  const mode = modeSel ? modeSel.value : 'full';
  if (action === 'save' && !['full', 'standard', 'custom'].includes(mode)) {
    showPolicyStatus(panel, '档位取值非法。', true);
    return;
  }
  const allow = {};
  for (const actionKey of DEPUTY_ACTIONS) {
    const box = panel.querySelector(`[data-deputy-allow="${actionKey}"]`);
    allow[actionKey] = box ? box.checked : true;
  }
  const patch = action === 'reset'
    ? { role: null }
    : { role: { deputySecretary: { mode, allow } } };
  const seq = ++SETTINGS_STATE.govSeq;
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    const res = await br.savePolicyOverrides(SETTINGS_STATE.govBranchId, patch, { actor: { personId, role } });
    if (!res.ok) {
      if (SETTINGS_STATE.sectionId === 'branch-policy-params') showPolicyStatus(panel, res.reason || '保存失败（无权限或参数非法）。', true);
      return;
    }
    if (SETTINGS_STATE.sectionId !== 'branch-policy-params' || seq !== SETTINGS_STATE.govSeq) return;
    const branch = br.getBranchById(SETTINGS_STATE.govBranchId);
    panel.innerHTML = branchPolicySectionHtml(branch);
    bindPolicyPanel(panel);
    showPolicyStatus(panel, action === 'reset'
      ? '已恢复制度默认（同权）。'
      : (res.changed ? '已保存 —— 副支书代操作范围随参数生效（下次加载生效）。' : '档位与当前一致，无需保存。'));
  } catch (e) {
    console.warn('[settings] 副支书操作权保存失败', e);
    if (SETTINGS_STATE.sectionId === 'branch-policy-params') showPolicyStatus(panel, '保存失败，请刷新后重试。', true);
  }
}


// ── 域参数卡（L2 编辑 · 纪检/组织/组长各自可见）───────────────────────
export function _overridesOf(branch) {
  const po = branch?.config?.policyOverrides;
  return (po && typeof po === 'object' && !Array.isArray(po)) ? po : {};
}

export function domainCardHtml(meta, branch, P) {
  const po = _overridesOf(branch);
  const hasOverride = meta.sections.some((s) => !!po[s]);
  const statusHtml = `<p class="status-line" data-pol-status aria-live="polite"></p>`;
  const curState = `当前${hasOverride ? '已按本支部调整值生效' : '与制度默认一致'}。`;
  if (meta.role === 'disc-commissioner') {
    const def = P.inspection.overdueDays;
    const cur = (Number.isInteger(po.inspection?.overdueDays) ? po.inspection.overdueDays : def);
    const ad = P.attendance; const rd = P.review; const mk = P.makeup;
    const numIn = (sec, leaf, dflt) => (Number.isInteger(po[sec]?.[leaf]) ? po[sec][leaf] : dflt);
    const cEntry = numIn('attendance', 'entryRemindDays', ad.entryRemindDays);
    const cSum = numIn('attendance', 'summaryDeadlineDays', ad.summaryDeadlineDays);
    const cLow = numIn('attendance', 'lowRateHint', ad.lowRateHint);
    const cRev = numIn('review', 'overdueDays', rd.overdueDays);
    const cRevD = numIn('review', 'deadlineDays', rd.deadlineDays);
    const cMkD = numIn('makeup', 'deadlineDays', mk.deadlineDays);
    const mkAsm = typeof po.makeup?.branchAssembly === 'boolean' ? po.makeup.branchAssembly : mk.branchAssembly;
    const mkCls = typeof po.makeup?.partyClass === 'boolean' ? po.makeup.partyClass : mk.partyClass;
    const numField = (id, v, min, max, pre, post) => `
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600">${pre}</span>
              <input type="number" id="${id}" class="input-flat text-xs w-20 text-center" min="${min}" max="${max}" value="${v}" inputmode="numeric">
              <span class="text-xs text-gray-600">${post}</span>
            </label>`;
    // 批次 530（B-520-3）：范围数字单一源＝policy-defaults.js::policyRange（与写口钳制同表）。
    const rg = (path) => policyRange(path) || { min: 1, max: 90 };
    const r = {
      inspection: rg(['inspection', 'overdueDays']),
      entry: rg(['attendance', 'entryRemindDays']),
      summary: rg(['attendance', 'summaryDeadlineDays']),
      lowRate: rg(['attendance', 'lowRateHint']),
      review: rg(['review', 'overdueDays']),
      reviewDeadline: rg(['review', 'deadlineDays']),
      makeup: rg(['makeup', 'deadlineDays']),
    };
    const span = (x, unit = '天') => `范围 ${x.min}–${x.max}${unit ? ' ' + unit : ''}；`;
    const row = (label, field, hint) => `
        <div class="kv-row">
          <dt>${label}</dt>
          <dd>${field}
            <div class="text-xs text-gray-500 mt-1">${hint}</div>
          </dd>
        </div>`;
    return `
      <div class="card rounded-xl card-standard">
        <div class="flex items-center gap-2.5 mb-2">
          ${renderCardHeader({ title: `纪检职责参数` })}
          ${badgeHtml(`${esc(meta.roleLabel)} 可调`, 'info')}
        </div>
        <p class="text-xs text-gray-500 mb-4">考察超期、考勤与复盘时限、补课范围与时限。保存后：纪检台判定、支书台提醒与补课判据同源生效。</p>
        <div class="space-y-3">
          ${row('考察确认超期', numField('pol-inp-disc-days', cur, r.inspection.min, r.inspection.max, '超过', '天未确认判超期'), `${span(r.inspection, '天')}默认 ${def} 天。${curState}`)}
          ${row('考勤录入提醒', numField('pol-disc-entry-remind', cEntry, r.entry.min, r.entry.max, '活动结束超过', '天未录入判提醒'), `${span(r.entry, '天')}默认 ${ad.entryRemindDays} 天（母本 24h）。`)}
          ${row('考勤汇总期限', numField('pol-disc-summary-days', cSum, r.summary.min, r.summary.max, '截止 = 活动日 +', '天'), `${span(r.summary, '天')}默认 ${ad.summaryDeadlineDays} 天（母本 48h）。`)}
          ${row('出勤率提示线', numField('pol-disc-low-rate', cLow, r.lowRate.min, r.lowRate.max, '低于', '% 仅提示本人'), `${span(r.lowRate, '')}默认 ${ad.lowRateHint}%。只提示、不触发处置。`)}
          ${row('复盘提醒', numField('pol-disc-review-remind', cRev, r.review.min, r.review.max, '活动结束超过', '天未交复盘判提醒'), `${span(r.review, '天')}默认 ${rd.overdueDays} 天。`)}
          ${row('复盘提交期限', numField('pol-disc-review-deadline', cRevD, r.reviewDeadline.min, r.reviewDeadline.max, '截止 = 活动日 +', '天'), `${span(r.reviewDeadline, '天')}默认 ${rd.deadlineDays} 天。`)}
          <div class="kv-row">
            <dt>补课范围</dt>
            <dd>
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="pol-disc-makeup-assembly" class="w-4 h-4 accent-[var(--app-accent)]" ${mkAsm ? 'checked' : ''}>
                <span class="text-xs text-gray-700">支部党员大会须补课</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer mt-1">
                <input type="checkbox" id="pol-disc-makeup-class" class="w-4 h-4 accent-[var(--app-accent)]" ${mkCls ? 'checked' : ''}>
                <span class="text-xs text-gray-700">党课须补课</span>
              </label>
            </dd>
          </div>
          ${row('补课时限', numField('pol-disc-makeup-deadline', cMkD, r.makeup.min, r.makeup.max, '活动后', '天内闭环'), `范围 ${r.makeup.min}–${r.makeup.max} 天；${makeupScopeHint()}`)}
        </div>
        <div class="pt-3 border-t border-gray-100 flex items-center gap-2">
          <button type="button" class="btn-accent text-xs px-3 py-1.5" data-pol-save="domain-disc">保存</button>
          <button type="button" class="btn-accent-soft text-xs px-3 py-1.5 disabled:opacity-45" data-pol-reset="domain-disc" ${hasOverride ? '' : 'disabled'}>恢复默认</button>
        </div>
        ${statusHtml}
      </div>`;
  }
  if (meta.role === 'org-commissioner') {
    const cur = Array.isArray(po.memberConfirmation?.semesterDetainedWindows) && po.memberConfirmation.semesterDetainedWindows.length
      ? po.memberConfirmation.semesterDetainedWindows : P.memberConfirmation.semesterDetainedWindows;
    const win = (idx) => cur[idx] || [6, 15, 7, 15];
    const w1 = win(0); const w2 = win(1);
    // 复核窗口月 / 日范围单一源＝policy-defaults.js::POLICY_WINDOW_RANGE（批次 530 · B-520-3）。
    const num = (v, id, kind = 'day') => `<input type="number" id="${id}" class="input-flat text-xs w-16 text-center" min="${kind === 'month' ? POLICY_WINDOW_RANGE.monthMin : POLICY_WINDOW_RANGE.dayMin}" max="${kind === 'month' ? POLICY_WINDOW_RANGE.monthMax : POLICY_WINDOW_RANGE.dayMax}" value="${v}" inputmode="numeric">`;
    const wHint = policyRange(['thoughtReport', 'wordHint']) || { min: 100, max: 10000 };
    const wSoft = policyRange(['thoughtReport', 'wordSoftMin']) || { min: 100, max: 10000 };
    const cHint = (Number.isInteger(po.thoughtReport?.wordHint) ? po.thoughtReport.wordHint : P.thoughtReport.wordHint);
    const cSoft = (Number.isInteger(po.thoughtReport?.wordSoftMin) ? po.thoughtReport.wordSoftMin : P.thoughtReport.wordSoftMin);
    // 积极分子 → 发展对象最短考察期（`D-887` / `SOP-B-27`；0＝不设期限）
    const mA = policyRange(['member', 'activistMinMonths']) || { min: 0, max: 60 };
    const cAct = (Number.isInteger(po.member?.activistMinMonths) ? po.member.activistMinMonths : P.member.activistMinMonths);
    return `
      <div class="card rounded-xl card-standard">
        <div class="flex items-center gap-2.5 mb-2">
          ${renderCardHeader({ title: `组织职责参数` })}
          ${badgeHtml(`${esc(meta.roleLabel)} 可调`, 'info')}
        </div>
        <div class="space-y-3">
          <div class="kv-row">
            <dt>复核窗口</dt>
            <dd class="space-y-1.5">
              <div class="flex items-center gap-1 flex-wrap">
                <span class="text-xs text-gray-500 w-9 shrink-0">第一段</span>
                ${num(w1[0], 'pol-org-1-sm', 'month')}<span class="text-xs text-gray-500">月</span>${num(w1[1], 'pol-org-1-sd')}<span class="text-xs text-gray-500">日 ～</span>${num(w1[2], 'pol-org-1-em', 'month')}<span class="text-xs text-gray-500">月</span>${num(w1[3], 'pol-org-1-ed')}<span class="text-xs text-gray-500">日</span>
              </div>
              <div class="flex items-center gap-1 flex-wrap">
                <span class="text-xs text-gray-500 w-9 shrink-0">第二段</span>
                ${num(w2[0], 'pol-org-2-sm', 'month')}<span class="text-xs text-gray-500">月</span>${num(w2[1], 'pol-org-2-sd')}<span class="text-xs text-gray-500">日 ～</span>${num(w2[2], 'pol-org-2-em', 'month')}<span class="text-xs text-gray-500">月</span>${num(w2[3], 'pol-org-2-ed')}<span class="text-xs text-gray-500">日</span><span class="text-xs text-gray-500">（跨年）</span>
              </div>
            </dd>
          </div>
          <div class="kv-row">
            <dt>入发展对象前最短考察</dt>
            <dd class="flex items-center gap-2">
              ${textInput({ id: 'pol-org-activist-months', type: 'number', value: String(cAct), ariaLabel: '入发展对象前最短考察月数', className: 'w-24 text-center', attrs: `min="${mA.min}" max="${mA.max}" inputmode="numeric"` })}
              <span class="text-xs text-gray-600">个月（0 ＝ 不设期限）</span>
            </dd>
          </div>
          <div class="kv-row">
            <dt>篇幅建议</dt>
            <dd class="flex items-center gap-2">
              <input type="number" id="pol-org-word-hint" class="input-flat text-xs w-24 text-center" min="${wHint.min}" max="${wHint.max}" value="${cHint}" inputmode="numeric">
              <span class="text-xs text-gray-600">字以上</span>
            </dd>
          </div>
          <div class="kv-row">
            <dt>警告审阅线</dt>
            <dd class="flex items-center gap-2">
              <span class="text-xs text-gray-600">少于</span>
              <input type="number" id="pol-org-word-soft" class="input-flat text-xs w-24 text-center" min="${wSoft.min}" max="${wSoft.max}" value="${cSoft}" inputmode="numeric">
              <span class="text-xs text-gray-600">字</span>
            </dd>
          </div>
        </div>
        <div class="pt-3 border-t border-gray-100 flex items-center gap-2">
          <button type="button" class="btn-accent text-xs px-3 py-1.5" data-pol-save="domain-org">保存</button>
          <button type="button" class="btn-accent-soft text-xs px-3 py-1.5 disabled:opacity-45" data-pol-reset="domain-org" ${hasOverride ? '' : 'disabled'}>恢复默认</button>
          <span class="text-xs text-gray-500 ml-auto">${curState}</span>
        </div>
        ${statusHtml}
      </div>`;
  }
  // leader
  const defOn = !!P.leader.semesterReportReminder?.enabled;
  const curOn = typeof po.leader?.semesterReportReminder?.enabled === 'boolean' ? po.leader.semesterReportReminder.enabled : defOn;
  return `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `组长职责参数` })}
        ${badgeHtml(`${esc(meta.roleLabel)} 可调`, 'info')}
      </div>
      <p class="text-xs text-gray-500 mb-4">学期组员进展自动归集提醒：每学期开学周（3 月 / 9 月首周）在组长工作台提醒一次「逐人归集本组组员进展」。频率固定学期制。</p>
      <div class="kv-row">
        <dt>学期提醒</dt>
        <dd>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" id="pol-leader-enabled" class="w-4 h-4 accent-[var(--app-accent)]" ${curOn ? 'checked' : ''}>
            <span class="text-xs text-gray-700">开启「学期组员进展归集提醒」（默认开）</span>
          </label>
          <div class="text-xs text-gray-500 mt-1">频率：每学期（3 月 / 9 月开学首周提醒一次；首次查看后本学期不再重复弹）。当前${hasOverride ? '已按本支部调整值生效' : '与制度默认一致（开启）'}。</div>
        </dd>
      </div>
      <div class="pt-3 border-t border-gray-100 flex items-center gap-2">
        <button type="button" class="btn-accent text-xs px-3 py-1.5" data-pol-save="domain-leader">保存</button>
        <button type="button" class="btn-accent-soft text-xs px-3 py-1.5 disabled:opacity-45" data-pol-reset="domain-leader" ${hasOverride ? '' : 'disabled'}>恢复默认</button>
      </div>
      ${statusHtml}
    </div>`;
}

export function showPolicyStatus(panel, msg, isErr = false) {
  const el = panel.querySelector('[data-pol-status]');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('is-err', isErr);
  clearTimeout(el._polT);
  el._polT = setTimeout(() => { el.textContent = ''; }, 3600);
}

/** 读域卡当前输入 → 保存 patch（多节；非法输入给出提示并返回 null） */
export function _readDomainPatch(meta, panel) {
  const readInt = (id) => {
    const el = panel.querySelector('#' + id);
    const v = el ? parseInt(el.value, 10) : NaN;
    return v;
  };
  const intField = (id, min, max, label) => {
    const v = readInt(id);
    if (!Number.isInteger(v) || v < min || v > max) {
      showPolicyStatus(panel, `${label}请输入 ${min}–${max} 之间的整数。`, true);
      return null;
    }
    return v;
  };
  if (meta.role === 'disc-commissioner') {
    // 范围单一源＝POLICY_OVERRIDABLE（批次 530 · B-520-3）：校验与输入框 min/max 同表。
    const rg = (path) => policyRange(path) || { min: 1, max: 90 };
    const rI = rg(['inspection', 'overdueDays']);
    const rE = rg(['attendance', 'entryRemindDays']);
    const rS = rg(['attendance', 'summaryDeadlineDays']);
    const rL = rg(['attendance', 'lowRateHint']);
    const rR = rg(['review', 'overdueDays']);
    const rD = rg(['review', 'deadlineDays']);
    const rM = rg(['makeup', 'deadlineDays']);
    const days = intField('pol-inp-disc-days', rI.min, rI.max, '考察确认超期');
    if (days === null) return null;
    const entry = intField('pol-disc-entry-remind', rE.min, rE.max, '考勤录入提醒');
    const summary = intField('pol-disc-summary-days', rS.min, rS.max, '考勤汇总期限');
    const low = intField('pol-disc-low-rate', rL.min, rL.max, '出勤率提示线');
    const rRev = intField('pol-disc-review-remind', rR.min, rR.max, '复盘提醒');
    const rDead = intField('pol-disc-review-deadline', rD.min, rD.max, '复盘提交期限');
    const mkDead = intField('pol-disc-makeup-deadline', rM.min, rM.max, '补课时限');
    if ([entry, summary, low, rRev, rDead, mkDead].some((v) => v === null)) return null;
    const asm = panel.querySelector('#pol-disc-makeup-assembly');
    const cls = panel.querySelector('#pol-disc-makeup-class');
    return {
      inspection: { overdueDays: days },
      attendance: { entryRemindDays: entry, summaryDeadlineDays: summary, lowRateHint: low },
      review: { overdueDays: rRev, deadlineDays: rDead },
      makeup: { branchAssembly: !!asm && asm.checked, partyClass: !!cls && cls.checked, deadlineDays: mkDead },
    };
  }
  if (meta.role === 'org-commissioner') {
    const read = (id) => {
      const el = panel.querySelector('#' + id);
      const v = el ? parseInt(el.value, 10) : NaN;
      return Number.isInteger(v) ? v : NaN;
    };
    const names = [['pol-org-1-sm', 'pol-org-1-sd', 'pol-org-1-em', 'pol-org-1-ed'], ['pol-org-2-sm', 'pol-org-2-sd', 'pol-org-2-em', 'pol-org-2-ed']];
    const windows = names.map(ids => ids.map(read));
    const { monthMin, monthMax, dayMin, dayMax } = POLICY_WINDOW_RANGE;
    for (const [sm, sd, em, ed] of windows) {
      if (!(sm >= monthMin && sm <= monthMax && em >= monthMin && em <= monthMax && sd >= dayMin && sd <= dayMax && ed >= dayMin && ed <= dayMax)) {
        showPolicyStatus(panel, `窗口请填合法月日：月 ${monthMin}–${monthMax}、日 ${dayMin}–${dayMax}。`, true);
        return null;
      }
    }
    const hint = read('pol-org-word-hint');
    const soft = read('pol-org-word-soft');
    // 范围单一源＝POLICY_OVERRIDABLE（与输入框 min/max 同表；批次 530 · B-520-3）。
    const hintRg = policyRange(['thoughtReport', 'wordHint']) || { min: 100, max: 10000 };
    const softRg = policyRange(['thoughtReport', 'wordSoftMin']) || { min: 100, max: 10000 };
    if (!(hint >= hintRg.min && hint <= hintRg.max)) { showPolicyStatus(panel, `建议篇幅请输入 ${hintRg.min}–${hintRg.max} 之间的整数。`, true); return null; }
    if (!(soft >= softRg.min && soft <= softRg.max)) { showPolicyStatus(panel, `警告审阅线请输入 ${softRg.min}–${softRg.max} 之间的整数。`, true); return null; }
    const actRg = policyRange(['member', 'activistMinMonths']) || { min: 0, max: 60 };
    const act = read('pol-org-activist-months');
    if (!(act >= actRg.min && act <= actRg.max)) { showPolicyStatus(panel, `最短考察月数请输入 ${actRg.min}–${actRg.max} 之间的整数。`, true); return null; }
    return {
      memberConfirmation: { semesterDetainedWindows: windows },
      thoughtReport: { wordHint: hint, wordSoftMin: soft },
      member: { activistMinMonths: act },
    };
  }
  const el = panel.querySelector('#pol-leader-enabled');
  return { leader: { semesterReportReminder: { enabled: !!el && el.checked } } };
}

/** 统一动作：保存 / 恢复默认（走 branch.savePolicyOverrides；完成后重绘本卡并给状态） */
export async function runPolicyAction(panel, cardId, action) {
  const meta = DOMAIN_CARD_META[cardId];
  const { role, personId } = SETTINGS_STATE.session;
  if (!meta || !personId) return;
  const patch = action === 'reset'
    ? Object.fromEntries(meta.sections.map((s) => [s, null]))
    : _readDomainPatch(meta, panel);
  if (action === 'save' && !patch) return; // 输入非法已提示
  const seq = ++SETTINGS_STATE.govSeq;
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    const res = await br.savePolicyOverrides(SETTINGS_STATE.govBranchId, patch, { actor: { personId, role } });
    if (!res.ok) {
      if (SETTINGS_STATE.sectionId === cardId) showPolicyStatus(panel, res.reason || '保存失败（无权限或参数非法）。', true);
      return;
    }
    if (SETTINGS_STATE.sectionId !== cardId || seq !== SETTINGS_STATE.govSeq) return;
    // 重绘本卡（刷新「恢复默认」可用态），再给状态文案
    const branch = br.getBranchById(SETTINGS_STATE.govBranchId);
    panel.innerHTML = domainCardHtml(meta, branch, POLICY_DEFAULTS);
    bindPolicyPanel(panel);
    showPolicyStatus(panel, action === 'reset'
      ? '已恢复该域默认 —— 全站判定回到制度默认值。'
      : (res.changed ? '已保存 —— 全站判定随参数生效（成员工作台下次加载即用）。' : '数值与当前一致，无需保存。'));
  } catch (e) {
    console.warn('[settings] 域参数保存失败', e);
    if (SETTINGS_STATE.sectionId === cardId) showPolicyStatus(panel, '保存失败，请刷新后重试。', true);
  }
}

/** 域参数卡/制度卡的面板级委托（保存/恢复默认；面板持久，绑定一次） */
export function bindPolicyPanel(panel) {
  // 2026-10-24 批次 508：制度参数区两张卡各有一枚原生 `select.input-flat`（活动批准门 / 归档周期），
  //   本函数是它们**每次重绘后的必经点** ⇒ 在此统一增强（enhanceSelects 依 data-cs-enhanced 幂等）。
  enhanceSelects(panel);
  if (panel._polBound) return;
  panel._polBound = true;
  panel.addEventListener('click', (e) => {
    const saveBtn = e.target.closest('button[data-pol-save]');
    if (saveBtn) { runPolicyAction(panel, saveBtn.dataset.polSave, 'save'); return; }
    const resetBtn = e.target.closest('button[data-pol-reset]');
    if (resetBtn) { runPolicyAction(panel, resetBtn.dataset.polReset, 'reset'); return; }
    // 活动批准门（2026-09-22 批次 150）：本区独有的两枚按钮（与域参数卡的 data-pol-* 分开）
    const aprSave = e.target.closest('button[data-approval-save]');
    if (aprSave) { runActivityApprovalAction(panel, 'save'); return; }
    const aprReset = e.target.closest('button[data-approval-reset]');
    if (aprReset) { runActivityApprovalAction(panel, 'reset'); return; }
    const archiveSave = e.target.closest('button[data-archive-policy-save]');
    if (archiveSave) { runPeriodicArchivePolicyAction(panel, 'save'); return; }
    const archiveReset = e.target.closest('button[data-archive-policy-reset]');
    if (archiveReset) runPeriodicArchivePolicyAction(panel, 'reset');
    const deputySave = e.target.closest('button[data-deputy-save]');
    if (deputySave) { runDeputyPolicyAction(panel, 'save'); return; }
    const deputyReset = e.target.closest('button[data-deputy-reset]');
    if (deputyReset) runDeputyPolicyAction(panel, 'reset');
  });
  panel.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'pol-deputy-mode') {
      const custom = e.target.value === 'custom';
      panel.querySelectorAll('[data-deputy-allow]').forEach((box) => { box.disabled = !custom; });
    }
  });
}
