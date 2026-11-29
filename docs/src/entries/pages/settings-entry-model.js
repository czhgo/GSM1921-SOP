// role: [工程师]+[AI]
// 左分组模型 / 区块元数据 / 形态卡（S4 批次 670 自 settings-entry.js 切出）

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

export const GOV_NO_BRANCH_TEXT = '未找到您所属支部——请先由党委在『支部管理』中确认归属。';

// ── 数据层按需加载（同 sidebar staticShell 模式：确已登录才动态 import auth）──
export let _authModule = null;
export function loadAuth() {
  if (!_authModule) _authModule = import('../../services/core/auth.js?v=20261120a');
  return _authModule;
}

// ═══════════════ 左分组模型（角色 × 分组显隐矩阵）═══════════════
export const WORKSPACE_ROLES = new Set(Object.keys(ROLE_PAGE_MAP.workspace)); // 有工作台页面 → 显示「我的工作台」

export const SECRETARY_GOV = [
  { id: 'branch-info-wizard', label: '支部信息与向导' },
  { id: 'branch-default-tab-order', label: '工作台默认顺序' },
  { id: 'branch-policy-params', label: '支部制度参数' },
  { id: 'branch-config-history', label: '配置变更记录' },
];
// 支部治理分组按角色（键=常设角色；未列出角色 = 无该分组）
export const GOVERNANCE_BY_ROLE = {
  'secretary': SECRETARY_GOV,
  'deputy-secretary': SECRETARY_GOV,
  'disc-commissioner': [{ id: 'domain-disc', label: '纪检职责参数' }],
  'org-commissioner': [{ id: 'domain-org', label: '组织职责参数' }],
  leader: [{ id: 'domain-leader', label: '组长职责参数' }],
  'party-staff': [{ id: 'party-staff-shortcut', label: '支部治理 · 快捷块说明' }],
};

/** 构建左分组栏：个人设置（外观/我的工作台）+ 支部治理（按角色） */
export function buildGroups(role) {
  const personal = [{ id: 'appearance', label: '外观' }];
  if (WORKSPACE_ROLES.has(role)) personal.push({ id: 'my-workspace', label: '我的工作台' });
  const groups = [{ caption: '个人设置', items: personal }];
  const gov = GOVERNANCE_BY_ROLE[role];
  if (gov && gov.length) groups.push({ caption: '支部治理', items: gov });
  return groups;
}

// 就近深链（2026-09-17 支书已裁「只做就近深链」）：工作台里「本域参数 → 设置」按 #<分区 id> 直接落在
// 对应分区（不落设置首页）。哈希不是本角色本次可见的分区（含非法/手输）一律回落「外观」——本函数只决定
// 初始选中区，不改分区清单、不改各区分发条件（发牌仍由 buildGroups 单一源决定）。
export function initialSectionFromHash(role) {
  let id = '';
  try { id = decodeURIComponent(String(location.hash || '').replace(/^#/, '')); } catch { id = ''; }
  if (!id) return 'appearance';
  return buildGroups(role).some(g => g.items.some(it => it.id === id)) ? id : 'appearance';
}

// 各区元数据（占位文案写明所属批次与功能口径，避免"空白页面"）
export const SECTION_META = {
  'appearance': { title: '外观', batch: '', badge: '', desc: '', html: null },
  'my-workspace': {
    title: '我的工作台', batch: '批 2', badge: '',
    desc: '个人工作台标签顺序：默认沿用工作台默认顺序；个人调整仅作用于当前账号。核心组「工作台」页签（今天/待办/工作概况等）固定、不可隐藏或排序。',
    note: '拖拽或上移/下移调整顺序，可逐行或一键恢复默认；调整即时保存。',
  },
  'branch-info-wizard': {
    title: '支部信息与向导', batch: '批 3', badge: '',
    desc: '支部档案信息查看与「更换组织向导」入口（在本页直接打开组织配置向导）。',
    note: '支书 / 副支书（副书同权）在本页进入组织配置向导。',
  },
  'branch-default-tab-order': {
    title: '工作台默认顺序', batch: '批 3', badge: '',
    desc: '由支书 / 副支书设定支部工作台默认标签顺序；核心功能组只读带锁，个人覆盖在「我的工作台」中调整。',
    note: '保存后全体成员下一刷新按新默认；恢复默认即回到系统默认（全部开启 + 系统默认排序）。',
  },
  'branch-policy-params': {
    title: '支部制度参数', batch: '批 4', badge: '',
    desc: '支部级制度参数（票决门槛 / 应到名单核对 / 会议考勤类型与不考勤的会议类型 / 考勤记录人 / 请假缺席标因）制度默认只读展示；参数不在设置页直改（改须支书/党委裁决后在系统层变更）。职责参数由各域负责人在专用卡片中调整。',
    note: '制度刚性锁定展示 + 职责参数按角色分发。',
  },
  'branch-config-history': {
    title: '配置变更记录', batch: '', badge: '',
    desc: '支部配置每次保存自动记账（谁 / 何时 / 改了哪一项 / 前后值 / 依据）；单键改动可回滚，回滚本身再记一条。',
    note: `只读列表（最新在前，展示最近 ${CONFIG_HISTORY_DISPLAY_MAX} 条；历史保留最近 ${CONFIG_HISTORY_MAX} 条）；回滚仅限单键变更。`,
  },
  'domain-disc': {
    title: '纪检职责参数', batch: '批 4', badge: '',
    desc: '纪检职责参数（考察超期 / 考勤与复盘时限 / 补课范围与时限）——纪检委员可调，纪检台与支书台提醒、判定随参数生效。',
    note: '参数卡片编辑 + 恢复默认。',
  },
  'domain-org': {
    title: '组织职责参数', batch: '批 4', badge: '',
    desc: '组织职责参数（学期末滞留复核窗口 / 思想汇报篇幅字数）——组织委员可调，支书待办窗口与提交页字数提示随参数生效。',
    note: '参数卡片编辑 + 恢复默认。',
  },
  'domain-leader': {
    title: '组长职责参数', batch: '批 4', badge: '',
    desc: '组长职责参数（学期组员进展自动归集提醒开关）——组长可调，组长台开学周提醒随参数生效。',
    note: '开关编辑 + 恢复默认。',
  },
  'party-staff-shortcut': {
    title: '支部治理 · 快捷块说明', batch: '批 3/4', badge: '建设中',
    desc: '党委组织员视角：跨支部治理的快捷块说明（支部治理面集中监控入口说明）。',
    note: '规划：随支部治理迁移批次补充快捷块内容。',
  },
};

// ═══════════════ 当前形态 · 归属判定（2026-09-23 支书批「判别依据可感」）═══════════════
// 支书原话：「我并不理解 有的地方显示成 示例组织，有的光华管理学院本科生党支部。这个判别依据/判别代码能
// 不能做得更加可感一点。因为我无法测试 api 模式！」→ 本卡把「顶栏那个组织名从哪来」摊开：
//   当前数据源（api/mock）+ 依据（sessionStorage 有无 API token，只判有/无、不显示原文）/
//   归属判定命中的段（1–5，业务语言 + 顶栏最终组织名）/ 所属支部 id / 登录人与角色 / 代码版本戳。
// 数据与判定单一源 = branch.getAffiliationShape（不复制判定）。
// 落点：挂在「外观」区（唯一全角色+访客都可见的分区）——不新增左栏分区，因分区数被
// S14 文档一致性锁定为 10（README-server.md / help.html §5.4 同源），故未登录也能自查形态。
/** 活动代码版本戳（取页面脚本的 ?v=；CODE_VERSION 未导出，故取能读到的那个） */
export function _activeCodeStamp() {
  try {
    for (const s of document.querySelectorAll('script[src]')) {
      const m = /[?&]v=([\w.-]+)/.exec(s.getAttribute('src') || '');
      if (m) return m[1];
    }
  } catch (_) { /* 忽略 */ }
  return '未知';
}

/** 「当前归属」卡（2026-09-29 批次 295 · 支书裁「**精简：只留「组织名 + 归属依据」**」）——
 *  只呈现**人话可感的两个事实**；**不呈现**数据源（mock/api）· sessionStorage token 有无 · 段号 ·
 *  支部 id · 版本戳（那些是**实现态**，属「真实应用表达」之外）。同一裁定也适用于段标签本身：
 *  `HEADER_SEGMENT_LABELS` 已改为不含代码标识符的人话。 */
export function shapeCardHtml() {
  const { personId } = SETTINGS_STATE.session;
  const shape = getAffiliationShape(personId || undefined);
  const rows = [
    ['组织名', esc(shape.title)],
    ['归属依据', esc(shape.segmentLabel)],
  ].map(([k, v]) => `<div class="kv-row"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('');
  return `
    <div class="card rounded-xl card-standard mt-4">
      ${renderCardHeader({ title: `当前归属` })}
      <dl class="kv-list">${rows}</dl>
    </div>`;
}
