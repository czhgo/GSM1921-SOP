// role: [工程师]+[AI]
// 渲染骨架（分组 / 面板分发）（S4 批次 670 自 settings-entry.js 切出）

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
import { buildGroups, SECTION_META, shapeCardHtml } from './settings-entry-model.js?v=20261120a';
import { renderMyWorkspacePanel } from './settings-entry-myws.js?v=20261120a';
import { renderBranchGovSection } from './settings-entry-branch.js?v=20261120a';
import { renderPolicySection } from './settings-entry-policy.js?v=20261120a';

// ═══════════════ 渲染 =═══════════════



export function renderGroups(container) {
  const groups = buildGroups(SETTINGS_STATE.role);
  container.innerHTML = groups.map(g => `
    <div class="flex flex-col gap-1.5">
      <div class="mx-1 text-xs font-bold tracking-wide text-gray-500">${g.caption}</div>
      <div class="flex flex-col gap-0.5">
        ${g.items.map(it => `
          <button type="button" class="btn-tab settings-group-item ${it.id === SETTINGS_STATE.sectionId ? 'active' : ''}" data-section="${it.id}">
            <span>${it.label}</span>
            ${SECTION_META[it.id]?.badge ? badgeHtml('建设中', 'neutral') : ''}
          </button>
        `).join('')}
      </div>
    </div>
  `).join('') + `
    ${location.hash ? '<a href="#" id="settings-back-link" class="mx-1 text-xs font-semibold text-[var(--app-accent-soft-text)]">← 返回上一页</a>' : ''}`;
  container.querySelectorAll('.settings-group-item').forEach(btn => {
    btn.addEventListener('click', () => {
      SETTINGS_STATE.sectionId = btn.dataset.section;
      renderGroups(container);
      renderPanel(document.getElementById('settings-panel'));
    });
  });
  // 就近深链进来自带「返回上一页」（随左栏组一起渲染，位置在固定页眉之下、必定可点）
  const back = container.querySelector('#settings-back-link');
  if (back) back.addEventListener('click', (e) => { e.preventDefault(); history.back(); });
}

export function renderPanel(panel) {
  const meta = SECTION_META[SETTINGS_STATE.sectionId] || SECTION_META['appearance'];
  if (SETTINGS_STATE.sectionId === 'appearance') {
    const loggedIn = !!SETTINGS_STATE.role;
    const scopeNote = loggedIn
      ? '外观偏好随当前账号保存，切换登录人互不影响；未登录访客的外观保存在本浏览器。支部治理台与党委台固定党建红，主题色只影响个人台与访客台。'
      : '当前为访客浏览：外观偏好保存在本浏览器；登录后外观将随账号独立保存。支部治理台与党委台固定党建红。';
    panel.innerHTML = `
      <div class="card rounded-xl card-standard">
        <div class="flex items-center gap-2.5 mb-2">
          ${renderCardHeader({ title: `外观` })}
          ${badgeHtml('即时生效', 'success')}
        </div>
        <p class="text-xs text-gray-500 mb-4">字号、明暗主题与主题色的个人偏好设置 —— 保存后全站即时生效。</p>
        <div id="appearance-controls-host" class="mt-2"></div>
      </div>
      ${shapeCardHtml()}
    `;
    const host = panel.querySelector('#appearance-controls-host');
    host.innerHTML = appearanceControlsHTML({ accentFallbackRole: SETTINGS_STATE.role, scopeNote });
    bindAppearanceControls(host);
    return;
  }

  if (SETTINGS_STATE.sectionId === 'my-workspace') {
    renderMyWorkspacePanel(panel);
    return;
  }

  if (SETTINGS_STATE.sectionId === 'branch-info-wizard' || SETTINGS_STATE.sectionId === 'branch-default-tab-order'
    || SETTINGS_STATE.sectionId === 'branch-config-history') {
    renderBranchGovSection(panel, SETTINGS_STATE.sectionId);
    return;
  }

  // 批4（2026-09-09 支书批「域参数」）：支部制度参数（L3 锁定展示）+ 域参数三卡（L2 按角色可调）
  if (SETTINGS_STATE.sectionId === 'branch-policy-params' || SETTINGS_STATE.sectionId === 'domain-disc'
    || SETTINGS_STATE.sectionId === 'domain-org' || SETTINGS_STATE.sectionId === 'domain-leader') {
    renderPolicySection(panel, SETTINGS_STATE.sectionId);
    return;
  }

  panel.innerHTML = `
    <div class="card rounded-xl card-standard">
      ${renderCardHeader({ title: meta.title, meta: meta.badge ? badgeHtml(meta.badge, 'neutral') : '' })}
      <p class="text-xs text-gray-500 mb-4">${meta.desc}</p>
      <div class="hint-box">
        <span class="hint-dot"></span>
        建设中 · 随后续批次开放。${meta.note}
      </div>
    </div>
  `;
}
