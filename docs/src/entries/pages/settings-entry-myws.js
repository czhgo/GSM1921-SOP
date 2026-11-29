// role: [工程师]+[AI]
// 我的工作台（个人 tab 顺序）（S4 批次 670 自 settings-entry.js 切出）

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
import { WORKSPACE_ROLES } from './settings-entry-model.js?v=20261120a';

// ═══════════════ 我的工作台（批2）：个人 tab 顺序 ═══════════════
// 数据链：capability 注册表（当前角色工作台 tab）→ 支部策略（与 workspace-shell 同口径）→
//       preferences.applyPersonalTabOrder（个人顺序仅作用业务组；核心组置前锁定、不参与排序）。




export function _workspaceStemOf(role) {
  const page = (ROLE_PAGE_MAP.workspace || {})[role];
  return page ? page.replace(/\.html$/, '') : '';
}

export async function buildMyWorkspaceModel(role, personId) {
  const stem = _workspaceStemOf(role);
  if (!stem) return null;
  const scope = `workspace:${stem}`;
  // 能力模块副作用导入即注册（同 ws-*-entry 模式）；branch.js 数据链较重，随用随载
  // ⚠ 路径深度＝`../../capabilities/`（本文件在 `entries/pages/` 下）：P5 目录分层时**模板字面量动态 import** 被漏改，
  //   曾写成 `../modules/…` ⇒ 解析到不存在的 `src/entries/modules/…` ⇒ 404、「我的工作台」面板恒显「加载失败」
  //   （2026-09-29 批次 262 定根因并修；`preferences.test.mjs::真实拖拽` 长期红的根因即此）。
  //   2026-09-29 批次 267：`modules/capabilities/` 上提为顶层 `capabilities/`，深度不变（同批已改）。
  await import(`../../capabilities/${stem}-workspace.js?v=20261120a`);
  const cap = getCapabilities({ scope }).find(c => c.id === `${stem}-workspace`);
  const rawTabs = cap && typeof cap.tabs === 'function' ? cap.tabs() : [];
  if (!rawTabs.length) return null;
  const { applyTabPolicy, getBranchIdOfPerson } = await import('../../services/branch/branch.js?v=20261120a');
  // 支部策略口径与 workspace-shell 一致：支部层工作台应用 config.modules；党委台不受支部配置影响
  let base = rawTabs;
  if (scope !== 'workspace:party-committee' && role !== 'party-staff') {
    base = applyTabPolicy(rawTabs, getBranchIdOfPerson(personId), role);
  }
  const coreIds = new Set(coreTabIdsOf(base));
  const effective = applyPersonalTabOrder(base, personId, scope);
  return { scope, role, personId, base, coreIds, effective };
}

export function _businessOf(model) {
  return model.effective.filter(t => !model.coreIds.has(t.id));
}

export function _defaultBizIds(model) {
  return model.base.filter(t => !model.coreIds.has(t.id)).map(t => t.id);
}

export function mywsCardHtml(model) {
  const { role, effective, coreIds } = model;
  const label = ROLE_LABELS[role] || role;
  const biz = _businessOf(model);
  const curIdx = new Map(biz.map((t, i) => [t.id, i]));
  const defBizIds = _defaultBizIds(model);
  const defIdx = new Map(defBizIds.map((id, i) => [id, i]));
  const hasPref = readPersonalTabOrder(model.personId, model.scope) != null;
  const coreNames = effective.filter(t => coreIds.has(t.id)).map(t => t.label).filter(Boolean);
  const hint = coreNames.length
    ? `提示：排序与恢复默认仅对当前账号（${label}）生效，不影响支部默认顺序与他人。核心固定页签「${coreNames.join(' / ')}」为全员必有，不可拖动、隐藏或排序；新页签由支部统一配置后出现，默认排于业务页签之后。`
    : `提示：排序与恢复默认仅对当前账号（${label}）生效，不影响支部默认顺序与他人；新页签由支部统一配置后出现，默认排于末尾。`;
  const rows = effective.map(tab => {
    const id = tab.id;
    const locked = coreIds.has(id);
    const i = curIdx.get(id);
    const isMine = !locked && i !== undefined && i !== defIdx.get(id);
    const statusTag = locked
      ? badgeHtml(`${icon('lock', { className: 'icon-base w-3 h-3' })} 核心固定`, 'neutral', { extraClass: 'gap-1' })
      : (isMine
        ? badgeHtml('我的调整', 'warning')
        : badgeHtml('默认', 'success'));
    const actCls = 'btn-action px-1.5 text-gray-500 hover:bg-[var(--surface-hover)] hover:text-gray-900 disabled:opacity-30';
    const acts = locked ? '' : `
      <button type="button" class="btn-action ${actCls}" data-myws="move" data-id="${id}" data-dir="-1" title="上移" aria-label="上移 ${tab.label || id}" ${i === 0 ? 'disabled' : ''}>${icon('chevronUp', { className: 'icon-base w-4 h-4' })}</button>
      <button type="button" class="btn-action ${actCls}" data-myws="move" data-id="${id}" data-dir="1" title="下移" aria-label="下移 ${tab.label || id}" ${i === biz.length - 1 ? 'disabled' : ''}>${icon('chevronDown', { className: 'icon-base w-4 h-4' })}</button>
      ${isMine ? `<button type="button" class="btn-action ${actCls}" data-myws="restore-row" data-id="${id}" title="恢复该行默认位置" aria-label="恢复 ${tab.label || id} 默认位置">${icon('undo', { className: 'icon-base w-4 h-4' })}</button>` : ''}`;
    const gripCls = locked
      ? 'shrink-0 flex items-center text-gray-300 cursor-not-allowed'
      : 'shrink-0 flex items-center text-gray-500 cursor-grab active:cursor-grabbing touch-none';
    return `
      <li class="myws-row${locked ? ' is-locked' : ''}" draggable="${!locked}" data-id="${id}" data-locked="${locked ? '1' : '0'}">
        <span class="${gripCls}" title="${locked ? '核心固定，不可拖动' : '拖拽排序'}">${icon('grip', { className: 'icon-base w-4 h-4' })}</span>
        <span class="flex-1 min-w-0 text-sm font-semibold text-gray-800 leading-snug">${tab.label || id}</span>
        ${badgeHtml(tab.groupLabel || '页签', 'neutral')}
        <span class="flex items-center gap-1.5 shrink-0">${statusTag}</span>
        <span class="flex items-center gap-0.5 shrink-0">${acts}</span>
      </li>`;
  }).join('');
  return `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center gap-2.5 mb-2">
        ${renderCardHeader({ title: `我的工作台` })}
        <span class="ml-auto flex items-center gap-2">
          <button type="button" class="btn-accent-soft text-xs px-3 py-1.5 disabled:opacity-45" data-myws="reset-all" title="恢复全部默认（清除本账号顺序调整）" ${hasPref ? '' : 'disabled'}>${icon('undo', { className: 'icon-base w-[13px] h-[13px]' })}恢复全部默认</button>
        </span>
      </div>
      <p class="text-xs text-gray-500 mb-4">${label}工作台页签顺序 · 拖拽或按钮调整，即时保存（仅对当前账号生效）。</p>
      <ul class="myws-list" data-myws-list="1">${rows}</ul>
      <p class="status-line" data-myws-status aria-live="polite"></p>
      <div class="hint-box mt-3.5">${hint}</div>
    </div>`;
}

export function mywsEmptyHtml(text) {
  return `<div class="card rounded-xl card-standard">${renderCardHeader({ title: `我的工作台` })}<p class="text-xs text-gray-500 mt-2 mb-0">${text}</p></div>`;
}

export function showMywsStatus(panel, msg, isErr = false) {
  const el = panel.querySelector('[data-myws-status]');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('is-err', isErr);
  clearTimeout(el._mywsT);
  el._mywsT = setTimeout(() => { el.textContent = ''; }, 2600);
}

export function commitMywsOrder(model, bizIds, savedMsg) {
  const saved = savePersonalTabOrder(model.personId, model.scope, bizIds, _defaultBizIds(model));
  refreshMyWorkspace(saved ? savedMsg : '已恢复为工作台默认顺序');
}

export function bindMyWorkspace(panel, model) {
  SETTINGS_STATE.mywsModel = model;
  // 委托点击只绑一次（refresh 会整体替换 panel 内容但 panel 元素持久）
  if (!panel._mywsBound) {
    panel._mywsBound = true;
    panel.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-myws]');
      if (!btn) return;
      const m = SETTINGS_STATE.mywsModel;
      if (!m) return;
      const act = btn.dataset.myws;
      if (act === 'reset-all') {
        resetPersonalTabOrder(m.personId, m.scope);
        refreshMyWorkspace('已恢复为工作台默认顺序');
        return;
      }
      const cur = _businessOf(m).map(t => t.id);
      const id = btn.dataset.id;
      if (act === 'move') {
        const i = cur.indexOf(id);
        const j = i + (parseInt(btn.dataset.dir, 10) || 0);
        if (i < 0 || j < 0 || j >= cur.length) return;
        [cur[i], cur[j]] = [cur[j], cur[i]];
        commitMywsOrder(m, cur, '页签顺序已保存（仅对您生效）');
        return;
      }
      if (act === 'restore-row') {
        const i = cur.indexOf(id);
        if (i < 0) return;
        cur.splice(i, 1);
        const di = _defaultBizIds(m).indexOf(id);
        const before = di < 0 ? 0 : _defaultBizIds(m).slice(0, di).filter(x => cur.includes(x)).length;
        cur.splice(before, 0, id);
        commitMywsOrder(m, cur, '已将该页签恢复默认位置');
      }
    });
  }
  const list = panel.querySelector('[data-myws-list]');
  if (!list) return;
  // 行内拖拽换序（HTML5 drag；核心行 locked 不可拖/不可作为落点）
  let dragRow = null;
  const finishDrag = () => {
    if (!dragRow) return;
    dragRow.classList.remove('dragging');
    const ids = Array.from(list.querySelectorAll('.myws-row'))
      .filter(r => r.dataset.locked !== '1')
      .map(r => r.dataset.id);
    dragRow = null;
    const cur = _businessOf(SETTINGS_STATE.mywsModel).map(t => t.id);
    if (sameIdOrder(ids, cur)) return; // 无实际变动（丢弃到列表外等）
    commitMywsOrder(SETTINGS_STATE.mywsModel, ids, '页签顺序已保存（仅对您生效）');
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
  list.addEventListener('dragend', finishDrag);
}

export async function refreshMyWorkspace(msg) {
  const panel = document.getElementById('settings-panel');
  const { role, personId } = SETTINGS_STATE.session;
  if (SETTINGS_STATE.sectionId !== 'my-workspace' || !panel || !personId) return;
  try {
    const model = await buildMyWorkspaceModel(role, personId);
    if (SETTINGS_STATE.sectionId !== 'my-workspace') return;
    if (!model) { panel.innerHTML = mywsEmptyHtml('未能读取该工作台页签清单。'); return; }
    panel.innerHTML = mywsCardHtml(model);
    bindMyWorkspace(panel, model);
    if (msg) showMywsStatus(panel, msg);
  } catch (e) {
    console.warn('[settings] 我的工作台刷新失败', e);
    if (SETTINGS_STATE.sectionId === 'my-workspace') panel.innerHTML = mywsEmptyHtml('加载失败，请刷新页面重试。');
  }
}

export async function renderMyWorkspacePanel(panel) {
  const { role, personId } = SETTINGS_STATE.session;
  if (!role || !personId || !WORKSPACE_ROLES.has(role)) {
    panel.innerHTML = mywsEmptyHtml('工作台角色登录后可用（访客视图不含本区块）。');
    return;
  }
  const seq = ++SETTINGS_STATE.mywsLoadSeq;
  panel.innerHTML = mywsEmptyHtml('加载工作台页签清单…');
  try {
    const model = await buildMyWorkspaceModel(role, personId);
    if (seq !== SETTINGS_STATE.mywsLoadSeq || SETTINGS_STATE.sectionId !== 'my-workspace') return; // 已切区块/重复加载
    if (!model) { panel.innerHTML = mywsEmptyHtml('未能读取该工作台页签清单。'); return; }
    panel.innerHTML = mywsCardHtml(model);
    bindMyWorkspace(panel, model);
  } catch (e) {
    console.warn('[settings] 我的工作台加载失败', e);
    if (seq === SETTINGS_STATE.mywsLoadSeq) panel.innerHTML = mywsEmptyHtml('加载失败，请刷新页面重试。');
  }
}
