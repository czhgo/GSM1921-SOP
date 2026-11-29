// role: [工程师]+[AI]
// entries/pages/settings-entry.js — 设置页入口（S4 批次 670 拆件后的装配与 init）
// 边界：只做页头 + init + 装配；左分组模型 / 渲染骨架 / 三个区块各自在同目录模块。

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
import { loadAuth, initialSectionFromHash } from './settings-entry-model.js?v=20261120a';
import { renderGroups, renderPanel } from './settings-entry-core.js?v=20261120a';

export function renderHeaderArea(subEl) {
  const label = SETTINGS_STATE.role ? (ROLE_LABELS[SETTINGS_STATE.role] || SETTINGS_STATE.role) : '访客';
  subEl.innerHTML = `当前身份：<strong>${label}</strong>`;
}

export async function init() {
  // 登录态感知（同 sidebar staticShell 模式）：轻量读快照，确已登录才加载 auth 取常设角色
  let role = '';
  if (readLoginSnapshot()) {
    try {
      const { AuthStore } = await loadAuth();
      const user = AuthStore.getCurrentUser();
      role = user ? AuthStore.getUserRole(user.personId) : '';
      SETTINGS_STATE.session = { role: role || '', personId: user ? (user.personId || user.id || '') : '' };
    } catch (e) {
      console.warn('[settings] auth 加载失败，降级为访客视图', e);
    }
  }
  SETTINGS_STATE.role = role || '';

  // 主题色注入本页：静态页不跑 bootstrap，与 bootstrap.js 同口径调用 applyAccentThemeTokens
  // （只写 8 token × 亮/暗的 16 个原始变量；亮/暗选边由 styles.css 别名承担，不在 JS 里判模式）。
  // 生效强调色 = resolveAppliedAccentRole（登录 person 覆盖 / 访客全局覆盖，绝不跨空间回落，
  // 无覆盖=角色默认），替代只读全局键的 constants resolveAccentRole 调用）
  applyAccentThemeTokens(document.documentElement, resolveAppliedAccentRole(SETTINGS_STATE.role));

  renderHeaderArea(document.getElementById('settings-sub'));
  // 就近深链：起始分区由 #<分区 id> 决定（非法/无权回落「外观」），见 initialSectionFromHash
  SETTINGS_STATE.sectionId = initialSectionFromHash(SETTINGS_STATE.role);
  renderGroups(document.getElementById('settings-groups'));
  renderPanel(document.getElementById('settings-panel'));
  // 5.5（2026-10-22 第九轮）：首帧渲染完成 → 撤掉首屏骨架的 aria-busy 标记
  for (const id of ['settings-groups', 'settings-panel']) {
    document.getElementById(id)?.setAttribute('aria-busy', 'false');
  }

  renderSidebar('settings', { staticShell: true });
  renderHeader('settings', { staticShell: true });
}

// 数据层初始化（P0-2 2026-09-23 收敛）：判定唯一源＝data/data-adapter.js::hydrateDataSource——
// 有 token 走 api、**失败即失败**（「无法连接服务器」错误态 + 重试，不再静默回退可写 mock＝静默丢单）；
// 无 token 走本地 mock（同 search/wizard 独立页口径——BranchService.loadDB 含 reset/init 触发链与 init 态种子过滤）。
try {
  await hydrateDataSource({
    apiAdapter: ApiAdapter,
    loadMock: () => { try { BranchService.loadDB(); } catch (e) { console.warn('[settings] mock 数据加载失败', e); } },
  });
} catch (e) {
  console.warn('[settings] 数据层初始化异常', e);
}

init();
