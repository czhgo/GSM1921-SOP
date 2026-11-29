// role: [工程师]+[AI]
// 支部治理（信息 / 变更记录 / 工作台默认顺序）（S4 批次 670 自 settings-entry.js 切出）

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
import { GOV_NO_BRANCH_TEXT } from './settings-entry-model.js?v=20261120a';

// ═══════════════ 支部治理（批3）：支部信息与向导 + 工作台默认顺序 ═══════════════
// 可见角色 = SECRETARY_GOV（支书/副支书）；副书同权（2026-09-09 支书批）：config 写权同现任支书。
// 数据链：当前人 → 有效归属支部（branch.getBoundBranch，2026-09-09 归属显式化——不再 getBranchIdOfPerson
//       回退示例支部；无归属 → 统一「未找到您所属支部」提示卡）→ config 各读/写口。




export const GOV_ROLES = new Set(['secretary', 'deputy-secretary']); // 支部治理分组可见角色（与 buildGroups 同源）

export function govEmptyHtml(text) {
  return `<div class="card rounded-xl card-standard">${renderCardHeader({ title: `支部治理` })}<p class="text-xs text-gray-500 mt-2 mb-0">${text}</p></div>`;
}

/** 区块分发：支部信息与向导 / 工作台默认顺序 */
export async function renderBranchGovSection(panel, sectionId) {
  const seq = ++SETTINGS_STATE.govSeq;
  const { role, personId } = SETTINGS_STATE.session;
  if (!role || !personId || !GOV_ROLES.has(role)) {
    panel.innerHTML = govEmptyHtml('支书 / 副支书登录后可用（其它角色无支部治理分组）。');
    return;
  }
  panel.innerHTML = govEmptyHtml('加载支部配置…');
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    const branch = br.getBoundBranch(personId);
    if (!branch) {
      panel.innerHTML = govEmptyHtml(GOV_NO_BRANCH_TEXT);
      return;
    }
    if (seq !== SETTINGS_STATE.govSeq) return; // 已切区块
    SETTINGS_STATE.govBranchId = branch.id;
    if (sectionId === 'branch-info-wizard') {
      if (SETTINGS_STATE.sectionId !== 'branch-info-wizard') return;
      renderBranchInfoCard(panel, br, branch);
    } else if (SETTINGS_STATE.sectionId === 'branch-config-history') {
      if (SETTINGS_STATE.sectionId !== 'branch-config-history') return;
      renderConfigHistorySection(panel, br, branch);
    } else if (SETTINGS_STATE.sectionId === 'branch-default-tab-order') {
      // 2026-09-09 冒烟修复：先注册支书工作台能力模块（buildBranchOrderModel 读注册表取 tab 清单；
      // 设置页独立加载，不先经 workspace-shell/我的工作台则能力未注册 → 误显「未能读取…页签清单」）
      await import('../../capabilities/secretary-workspace.js?v=20261120a');
      if (seq !== SETTINGS_STATE.govSeq) return;
      const model = buildBranchOrderModel(br, branch);
      if (!model) { panel.innerHTML = govEmptyHtml('未能读取该支部工作台页签清单。'); return; }
      SETTINGS_STATE.bwsModel = model;
      panel.innerHTML = branchOrderCardHtml(model);
      bindBranchOrderDnD(panel);
      bindBranchGovDelegates(panel);
    }
  } catch (e) {
    console.warn('[settings] 支部治理加载失败', e);
    if (seq === SETTINGS_STATE.govSeq) panel.innerHTML = govEmptyHtml('加载失败，请刷新页面重试。');
  }
}

// ── 支部信息与向导（info）──────────────────────────────────────────
export function renderBranchInfoCard(panel, br, branch) {
  const org = br.getBranchOrg(branch.id);
  const kv = [
    ['支部名称', org.name || '—'],
    ['类别', org.type || '—'],
    ['页眉显示名', org.headerTitle || org.name || '—'],
    ['支部自述', org.desc || '—'],
  ].map(([k, v]) => `<div class="kv-row"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  panel.innerHTML = `
    <div class="card rounded-xl card-standard">
      ${renderCardHeader({ title: `支部信息与向导`, meta: badgeHtml('档案 · 只读展示', 'neutral') })}
      <p class="text-xs text-gray-500 mb-4">支部基础档案只读；要改支部信息、模块、分工或术语，用换组织向导。</p>
      <dl class="kv-list">${kv}</dl>
      <div class="hint-box mt-3.5">
        <b>改名 / 改自述，去哪改</b>：官方名与类别归党委（党委台「支部管理」）；页眉名、自述、主题与模块组合在本页「打开换组织向导」内改。
      </div>
    </div>
    <div class="card rounded-xl p-4 mt-4 flex flex-col sm:flex-row sm:items-center gap-4">
      <span class="w-[42px] h-[42px] shrink-0 flex items-center justify-center rounded-xl bg-[var(--app-accent-soft-bg)] text-[var(--app-accent-soft-text)]">${icon('flag', { className: 'icon-base w-5 h-5' })}</span>
      <div class="flex-1 min-w-0">
        <b class="block text-sm text-gray-800 leading-snug">换组织向导（支部信息 / 模块组合 / 分工 / 术语）</b>
        <span class="block mt-1 text-xs leading-relaxed text-gray-500">把支部配置收进 4 步引导：填写支部信息 → 组合模块 → 定分工 → 校准术语。支书 / 副支书（副书同权）限本支部；党委组织员可切任意支部。</span>
      </div>
      <button type="button" class="btn-accent text-sm px-4 py-1.5 shrink-0" data-gov="wizard-open">打开换组织向导（内嵌）</button>
    </div>`;
  bindBranchGovDelegates(panel);
}

/** 打开换组织向导（内嵌，同源 embed：branch-config-tab 原宿主逻辑等价落地） */
export async function openWizardEmbed(panel) {
  const { role, personId } = SETTINGS_STATE.session;
  const seq = ++SETTINGS_STATE.govSeq;
  panel.innerHTML = `
    <div class="flex items-center gap-3 flex-wrap mb-3">
      <button type="button" class="btn-action btn-action-gray" data-gov="wizard-close">${icon('arrowLeft', { className: 'icon-base w-3.5 h-3.5' })} 返回支部信息</button>
      <span class="text-xs text-gray-500">换组织向导 · 内嵌（同源组件；改动即时生效并记录变更）</span>
    </div>
    <div id="settings-wizard-host"></div>`;
  const host = panel.querySelector('#settings-wizard-host');
  try {
    const { mountOrgSetupWizard } = await import('../../components/governance/wizard/org-setup-wizard.js?v=20261120a');
    if (seq !== SETTINGS_STATE.govSeq || !host) return;
    mountOrgSetupWizard(host, { actor: { personId, role }, branchId: SETTINGS_STATE.govBranchId, embed: true });
  } catch (e) {
    console.warn('[settings] 换组织向导加载失败', e);
    if (host) host.innerHTML = '<p class="text-sm text-gray-500">换组织向导加载失败，请刷新页面重试。</p>';
  }
}

// ═══════════════ 配置变更记录（2026-09-09 审计内核 B3：支部治理新增只读列表 + 单键回滚）═══════════
// 数据源 = branch.config.configChangeHistory（{by,at,what,from,to,why?}；上限 100，见 config-clean 共享常量）。
// 展示：人 / 时间（格式化）/ 键（what 标签）/ 前后值摘要 / 依据 why；what ∈ CONFIG_ROLLBACK_KEYS 的
// 单键变更可「回滚此更改」（支书/副支书副书同权；party-staff 在党委台治理，本设置页无此路径）。
export const CONFIG_HISTORY_LABELS = {
  modules: '工作台模块', blocks: '产出块', workforce: '支部分工', policyOverrides: '职责参数',
  headerTitle: '页眉显示名', desc: '支部自述', themePreset: '主题',
  name: '支部名', 'branch-created': '创建支部', 'config-copied': '复制配置',
  'config-overwrite': '配置覆盖', 'config-package-import': '导入配置包',
  rollback: '回滚',
};

/** 历史值摘要（null/undefined=默认；字符串截断；数组/对象 JSON 压缩） */
export function _cfgBrief(v) {
  if (v === null || v === undefined) return '默认';
  if (typeof v === 'string') return v.length > 60 ? `${v.slice(0, 60)}…` : v;
  if (Array.isArray(v)) return `[${v.join('、')}]`;
  if (typeof v === 'object') {
    try {
      const s = JSON.stringify(v);
      return s.length > 80 ? `${s.slice(0, 80)}…` : s;
    } catch (_) { return '[对象]'; }
  }
  return String(v);
}

/** ISO 时间本地格式化（YYYY-MM-DD HH:mm；非法输入原样返回） */
export function _cfgFmtAt(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(+d)) return iso || '';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  } catch (_) { return iso || ''; }
}

/** 单条留痕行（记录块 + 可回滚按钮；what 属聚合/回滚/非追踪键 → 不提供回滚） */
export function _cfgHistoryRowHtml(h) {
  const whatLabel = CONFIG_HISTORY_LABELS[h.what] || h.what || '—';
  const who = (h.by && getPersonName(h.by)) || '系统 / 迁移前记录';
  const when = _cfgFmtAt(h.at);
  const rollbackable = CONFIG_ROLLBACK_KEYS.includes(h.what);
  const isRollback = h.what === 'rollback';
  const brief = isRollback
    ? `回滚前：${esc(_cfgBrief(h.from))}　→　恢复为：${esc(_cfgBrief(h.to))}`
    : `从：${esc(_cfgBrief(h.from))}　→　到：${esc(_cfgBrief(h.to))}`;
  const whyHtml = h.why ? `<div class="mt-0.5"><span class="text-xs text-gray-500">依据/出处：</span><span class="text-xs text-[var(--app-accent-soft-text)]">${esc(h.why)}</span></div>` : '';
  return `
    <li class="flex items-start gap-2.5 p-3 border border-[var(--neutral-200)] rounded-xl bg-[var(--surface-card)]">
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1.5 flex-wrap">
          ${badgeHtml(esc(whatLabel), 'neutral')}
          ${isRollback ? badgeHtml('已回滚', 'warning') : ''}
          <span class="text-xs font-medium text-gray-700">${esc(who)}</span>
          <span class="text-xs text-gray-500">${esc(when)}</span>
        </div>
        <div class="text-[12px] text-gray-600 mt-1 break-all">${brief}</div>
        ${whyHtml}
      </div>
      ${rollbackable ? `<button type="button" class="btn-accent text-xs px-3 py-1.5 shrink-0" data-gov="rollback" data-at="${esc(h.at)}" title="将该项恢复到本次变更前的值并记录变更">回滚此更改</button>` : ''}
    </li>`;
}

/** 渲染「配置变更记录」卡（只读列表；最新在前，展示最近 CONFIG_HISTORY_DISPLAY_MAX 条；0 条给空态） */
export function renderConfigHistorySection(panel, br, branch, statusMsg) {
  const { role } = SETTINGS_STATE.session;
  const roleLabel = role === 'deputy-secretary' ? '副支书' : '支书';
  const history = Array.isArray(branch.config && branch.config.configChangeHistory)
    ? branch.config.configChangeHistory
    : [];
  const rowsHtml = history.length
    ? [...history].slice(-CONFIG_HISTORY_DISPLAY_MAX).reverse().map(_cfgHistoryRowHtml).join('')
    : emptyStateHtml({ text: "暂无配置变更记录", variant: 'inline' });
  panel.innerHTML = `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `配置变更记录` })}
        ${badgeHtml(`${esc(roleLabel)} · 本支部 · 审计`, 'neutral')}
      </div>
      <p class="text-xs text-gray-500 mb-4">每次保存自动记账（谁 / 何时 / 改了哪一项 / 前后值 / 依据）；单键改动可回滚，回滚本身再记一条。迁移前记录无操作人。</p>
      <ul class="flex flex-col gap-2 mt-3 p-0 list-none">${rowsHtml}</ul>
      <p class="status-line" data-cfg-hist-status aria-live="polite"></p>
    </div>`;
  bindBranchGovDelegates(panel);
  if (statusMsg) showCfgHistStatus(panel, statusMsg);
}

export function showCfgHistStatus(panel, msg, isErr = false) {
  const el = panel.querySelector('[data-cfg-hist-status]');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('is-err', isErr);
  clearTimeout(el._cfghT);
  el._cfghT = setTimeout(() => { el.textContent = ''; }, 3600);
}

/** 回滚此更改（confirm 确认 → rollbackBranchConfig → 重绘并提示「已回滚并留痕」） */
export async function runConfigHistoryRollback(panel, entryAt) {
  const { role, personId } = SETTINGS_STATE.session;
  if (!personId || !GOV_ROLES.has(role)) return;
  if (!await confirmDanger({ id: 'config-rollback', title: '回滚这条配置更改', bodyHtml: '<p class="text-sm text-gray-700">把该项配置恢复到本次变更前的值。<br>影响：本支部对应设置立即回到旧值，并追加一条回滚记录。<br>可恢复：回滚记录可查；如需改回，只能再改一次配置。</p>', confirmLabel: '回滚' })) return;
  const seq = ++SETTINGS_STATE.govSeq;
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    const res = await br.rollbackBranchConfig(SETTINGS_STATE.govBranchId, { by: personId, targetEntryAt: entryAt });
    if (!res.ok) {
      if (SETTINGS_STATE.sectionId === 'branch-config-history' && seq === SETTINGS_STATE.govSeq) showCfgHistStatus(panel, res.reason || '回滚失败。', true);
      return;
    }
    if (SETTINGS_STATE.sectionId !== 'branch-config-history' || seq !== SETTINGS_STATE.govSeq) return;
    const branch = br.getBranchById(SETTINGS_STATE.govBranchId);
    if (!branch) { panel.innerHTML = govEmptyHtml(GOV_NO_BRANCH_TEXT); return; }
    renderConfigHistorySection(panel, br, branch, '已回滚并记录变更');
  } catch (e) {
    console.warn('[settings] 配置回滚失败', e);
    if (SETTINGS_STATE.sectionId === 'branch-config-history' && seq === SETTINGS_STATE.govSeq) showCfgHistStatus(panel, '回滚失败，请刷新页面重试。', true);
  }
}

// ── 工作台默认顺序（branch-default-tab-order）────────────────────────
/**
 * 构建顺序编辑模型（纯本地构造；保存/恢复后由本函数基于服务最新 config 重建）
 * 有效 tab = applyTabPolicyPure（同 workspace-shell 支部策略口径）；核心组锁定置前不参与排序。
 */
export function buildBranchOrderModel(br, branch) {
  // 能力目录 = 支书工作台 tab（支书/副支书共台；同 org-setup-wizard _branchTabs / workspace-shell）
  const cap = getCapabilities({ scope: 'workspace:secretary' }).find(c => c.id === 'secretary-workspace');
  const rawTabs = cap && typeof cap.tabs === 'function' ? cap.tabs() : [];
  if (!rawTabs.length) return null;
  const modules = branch.config?.modules ?? null;
  const effective = br.applyTabPolicyPure(rawTabs, modules);
  const coreIds = new Set(coreTabIdsOf(rawTabs));
  const coreRows = effective.filter(t => coreIds.has(t.id));
  const bizRows = effective.filter(t => !coreIds.has(t.id));
  const bizIds = bizRows.map(t => t.id);
  return {
    branchId: branch.id,
    rawTabs,
    modules,
    coreIds,
    coreRows,
    bizRows,
    bizIds,
    savedDisplay: [...bizIds], // 加载/上次保存时的有效业务顺序（徽标与 dirty 基准）
    baseBizIds: rawTabs.filter(t => !coreIds.has(t.id)).map(t => t.id), // 注册序业务清单（系统默认）
  };
}

/** 行徽标：核心锁定 / 相对当前支部默认顺序 默认 or 调整中 */
export function bwsRowBadgeHtml(model, tab, i) {
  if (model.coreIds.has(tab.id)) {
    return badgeHtml(`${icon('lock', { className: 'icon-base w-3 h-3' })} 核心固定`, 'neutral', { extraClass: 'gap-1' });
  }
  const savedIdx = model.savedDisplay.indexOf(tab.id);
  const moved = savedIdx !== i;
  return moved
    ? badgeHtml('调整中', 'warning')
    : badgeHtml('默认', 'success');
}

export function branchOrderCardHtml(model) {
  const { role } = SETTINGS_STATE.session;
  const roleLabel = role === 'deputy-secretary' ? '副支书' : '支书';
  const coreNames = model.coreRows.map(t => t.label).filter(Boolean);
  const coreHint = coreNames.length
    ? `核心页签「${coreNames.join(' / ')}」为支部固定项，全员始终保留，锁定置前、不可拖动或排序。`
    : '';
  // 业务行按 pending 顺序（bizIds）渲染；核心行（locked）始终置前
  const bizById = new Map(model.bizRows.map(t => [t.id, t]));
  const bizDisplay = model.bizIds.map(id => bizById.get(id)).filter(Boolean);
  const rows = [...model.coreRows, ...bizDisplay].map((tab) => {
    const id = tab.id;
    const locked = model.coreIds.has(id);
    const bizIdx = locked ? -1 : model.bizIds.indexOf(id);
    const bizLen = model.bizIds.length;
    const acts = locked ? '' : `
      <button type="button" class="btn-action px-1.5 text-gray-500 hover:bg-[var(--surface-hover)] hover:text-gray-900 disabled:opacity-30" data-bws="move" data-id="${id}" data-dir="-1" title="上移" aria-label="上移 ${tab.label || id}" ${bizIdx === 0 ? 'disabled' : ''}>${icon('chevronUp', { className: 'icon-base w-4 h-4' })}</button>
      <button type="button" class="btn-action px-1.5 text-gray-500 hover:bg-[var(--surface-hover)] hover:text-gray-900 disabled:opacity-30" data-bws="move" data-id="${id}" data-dir="1" title="下移" aria-label="下移 ${tab.label || id}" ${bizIdx === bizLen - 1 ? 'disabled' : ''}>${icon('chevronDown', { className: 'icon-base w-4 h-4' })}</button>`;
    const gripCls = locked
      ? 'shrink-0 flex items-center text-gray-300 cursor-not-allowed'
      : 'shrink-0 flex items-center text-gray-500 cursor-grab active:cursor-grabbing touch-none';
    return `
      <li class="myws-row${locked ? ' is-locked' : ''}" draggable="${!locked}" data-id="${id}" data-locked="${locked ? '1' : '0'}">
        <span class="${gripCls}" title="${locked ? '核心固定，不可拖动' : '拖拽排序'}">${icon('grip', { className: 'icon-base w-4 h-4' })}</span>
        <span class="flex-1 min-w-0 text-sm font-semibold text-gray-800 leading-snug">${esc(tab.label || id)}</span>
        ${badgeHtml(esc(tab.groupLabel || '页签'), 'neutral')}
        <span class="flex items-center gap-1.5 shrink-0">${bwsRowBadgeHtml(model, tab, bizIdx)}</span>
        <span class="flex items-center gap-0.5 shrink-0">${acts}</span>
      </li>`;
  }).join('');
  const modulesNull = !model.modules;
  const dirty = !sameIdOrder(model.bizIds, model.savedDisplay);
  return `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `工作台默认顺序` })}
        <span class="ml-auto flex items-center gap-2">
          <button type="button" class="btn-accent-soft text-xs px-3 py-1.5 disabled:opacity-45" data-bws="reset-all" title="恢复系统默认顺序（默认全开 + 注册序）" ${modulesNull ? 'disabled' : ''}>${icon('undo', { className: 'icon-base w-[13px] h-[13px]' })}恢复默认</button>
          <button type="button" class="btn-accent text-xs px-3 py-1.5" data-bws="save" title="保存为支部默认顺序" ${dirty ? '' : 'disabled'}>保存</button>
        </span>
      </div>
      <p class="text-xs text-gray-500 mb-4">${roleLabel}设定支部工作台默认页签顺序 —— 保存后<strong>全体成员下一刷新按新默认</strong>；成员仍可在「个人设置 → 我的工作台」做个人调整。</p>
      <div class="hint-box mb-3">${icon('bell', { className: 'icon-base w-3.5 h-3.5 mt-0.5 text-gray-500' })}<span>影响全体成员：此处变更写入支部默认配置，全员工作台随之生效；行徽标「默认」表示与当前支部默认一致，「调整中」表示有未保存的位置调整。</span></div>
      <ul class="myws-list" data-bws-list="1">${rows}</ul>
      <p class="status-line" data-bws-status aria-live="polite"></p>
      ${coreHint ? `<div class="hint-box mt-3.5">${coreHint}</div>` : ''}
    </div>`;
}

export function showBwsStatus(panel, msg, isErr = false) {
  const el = panel.querySelector('[data-bws-status]');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('is-err', isErr);
  clearTimeout(el._bwsT);
  el._bwsT = setTimeout(() => { el.textContent = ''; }, 3200);
}

/** 保存当前 pending 顺序为支部默认（与系统默认等效 → 归一为 modules=null） */
export async function saveBranchOrder(panel) {
  const m = SETTINGS_STATE.bwsModel;
  if (!m) return;
  const cur = [...m.bizIds];
  const hidden = Array.isArray(m.modules?.hiddenTabIds) ? m.modules.hiddenTabIds : [];
  const canNull = !hidden.length && sameIdOrder(cur, m.baseBizIds);
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    await br.updateBranchModules(m.branchId, canNull ? null : { hiddenTabIds: hidden, tabOrder: cur }, m.rawTabs);
    await refreshBranchOrder(panel, canNull
      ? '已恢复系统默认顺序 —— 全体成员下一刷新按默认全开 · 注册顺序。'
      : '支部默认顺序已保存 —— 全体成员下一刷新按新默认生效。');
  } catch (e) {
    console.warn('[settings] 默认顺序保存失败', e);
    showBwsStatus(panel, '保存失败，请刷新后重试。', true);
  }
}

/** 恢复默认：modules 置 null（= 默认全开 + 全内置注册序，同系统默认语义） */
export async function resetBranchOrder(panel) {
  const m = SETTINGS_STATE.bwsModel;
  if (!m) return;
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    await br.updateBranchModules(m.branchId, null, m.rawTabs);
    await refreshBranchOrder(panel, '已恢复系统默认顺序 —— 全体成员下一刷新按默认全开 · 注册顺序。');
  } catch (e) {
    console.warn('[settings] 恢复默认失败', e);
    showBwsStatus(panel, '恢复失败，请刷新后重试。', true);
  }
}

/** 重读服务最新 config 并重绘顺序卡（保存/恢复默认后调用） */
export async function refreshBranchOrder(panel, msg) {
  const seq = ++SETTINGS_STATE.govSeq;
  try {
    const br = await import('../../services/branch/branch.js?v=20261120a');
    const branch = br.getBranchById(SETTINGS_STATE.govBranchId);
    if (!branch || seq !== SETTINGS_STATE.govSeq) return;
    const model = buildBranchOrderModel(br, branch);
    if (!model) return;
    SETTINGS_STATE.bwsModel = model;
    panel.innerHTML = branchOrderCardHtml(model);
    bindBranchOrderDnD(panel);
    if (msg) showBwsStatus(panel, msg);
  } catch (e) {
    console.warn('[settings] 默认顺序刷新失败', e);
  }
}

/** 顺序编辑重绘（本地 pending 已变，未落库） */
export function paintBranchOrderCard(panel, msg) {
  const m = SETTINGS_STATE.bwsModel;
  if (!m) return;
  panel.innerHTML = branchOrderCardHtml(m);
  bindBranchOrderDnD(panel);
  if (msg) showBwsStatus(panel, msg);
}

/** 支部治理区面板级委托（wizard 开/关 + 配置回滚 + bws 按钮；绑定一次，DOM 重绘不失效） */
export function bindBranchGovDelegates(panel) {
  if (panel._govBound) return;
  panel._govBound = true;
  panel.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-gov="wizard-open"]');
    if (openBtn) { openWizardEmbed(panel); return; }
    if (e.target.closest('[data-gov="wizard-close"]')) {
      renderBranchGovSection(panel, 'branch-info-wizard');
      return;
    }
    const rbBtn = e.target.closest('[data-gov="rollback"]');
    if (rbBtn) { runConfigHistoryRollback(panel, rbBtn.dataset.at); return; }
    const btn = e.target.closest('button[data-bws]');
    if (!btn) return;
    const m = SETTINGS_STATE.bwsModel;
    if (!m) return;
    const act = btn.dataset.bws;
    if (act === 'move') {
      const cur = m.bizIds;
      const i = cur.indexOf(btn.dataset.id);
      const j = i + (parseInt(btn.dataset.dir, 10) || 0);
      if (i < 0 || j < 0 || j >= cur.length) return;
      [cur[i], cur[j]] = [cur[j], cur[i]];
      paintBranchOrderCard(panel, '有未保存的顺序调整 —— 点击「保存」后全体成员下一刷新按新默认。');
      return;
    }
    if (act === 'save') { saveBranchOrder(panel); return; }
    if (act === 'reset-all') { resetBranchOrder(panel); }
  });
}

/** 行内拖拽换序（HTML5 drag；核心行 locked 不可拖/不可作落点；仅更新 pending，不自动落库） */
export function bindBranchOrderDnD(panel) {
  const list = panel.querySelector('[data-bws-list]');
  if (!list) return;
  let dragRow = null;
  const finishDrag = () => {
    if (!dragRow) return;
    dragRow.classList.remove('dragging');
    const ids = Array.from(list.querySelectorAll('.myws-row'))
      .filter(r => r.dataset.locked !== '1')
      .map(r => r.dataset.id);
    dragRow = null;
    const m = SETTINGS_STATE.bwsModel;
    if (!m || sameIdOrder(ids, m.bizIds)) return; // 无实际变动（丢弃到列表外等）
    m.bizIds = ids;
    paintBranchOrderCard(panel, '有未保存的顺序调整 —— 点击「保存」后全体成员下一刷新按新默认。');
  };
  list.addEventListener('dragstart', (e) => {
    const row = e.target.closest('.myws-row');
    if (!row || row.dataset.locked === '1') return;
    dragRow = row;
    row.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', row.dataset.id); } catch { /* 忽略 */ }
  });
  list.addEventListener('dragover', (e) => {
    if (!dragRow) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const over = e.target.closest('.myws-row');
    if (!over || over === dragRow || over.dataset.locked === '1') return;
    const r = over.getBoundingClientRect();
    const before = e.clientY < r.top + r.height / 2;
    if (before) list.insertBefore(dragRow, over);
    else list.insertBefore(dragRow, over.nextSibling);
  });
  list.addEventListener('drop', (e) => { if (!dragRow) return; e.preventDefault(); finishDrag(); });
  list.addEventListener('dragend', (e) => { if (e.target.closest('.myws-row')) finishDrag(); });
}
