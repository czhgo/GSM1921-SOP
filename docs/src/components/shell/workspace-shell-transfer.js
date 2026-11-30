// role: [工程师]+[AI]
// components/shell/workspace-shell-transfer.js — 能力未开放提示 + 归属可转移页签（S4 批次 674 自 workspace-shell.js 切出）
// 边界：只做页签集合派生与提示卡渲染；壳实例状态、导航与渲染仍留在 workspace-shell.js。

import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { getBranchIdOfPerson, getBranchWorkforce } from '../../services/branch/branch.js?v=20261120a';
import { TRANSFERABLE_TAB_ROWS, transferRowOf, transferTabDecision, expandWorkforce } from '../../core/domain/work-map.js?v=20261120a';
import { ORG_WORKSPACE_TAB_DECLS } from '../../capabilities/org-workspace.js?v=20261120a';
import { DISC_WORKSPACE_TAB_DECLS } from '../../capabilities/disc-workspace.js?v=20261120a';
import { LEADER_WORKSPACE_TAB_DECLS } from '../../capabilities/leader-workspace.js?v=20261120a';

/** 台 → 页签声明（归属可转移迁入取用；单一源＝各台能力模块的声明常量） */
const TRANSFER_HOME_DECLS = {
  org: ORG_WORKSPACE_TAB_DECLS,
  disc: DISC_WORKSPACE_TAB_DECLS,
  leader: LEADER_WORKSPACE_TAB_DECLS,
};

/** 取该行「原台」的**同一份**页签声明（单一源复用，勿在本处另写 render） */
function homeTabDef(row) {
  const decls = TRANSFER_HOME_DECLS[row.page];
  if (!Array.isArray(decls)) {
    console.warn(`[ws-shell] 归属可转移：未登记原台「${row.page}」的页签声明（须同批补 TRANSFER_HOME_DECLS）`);
    return null;
  }
  return decls.find((t) => t && t.id === row.id) || null;
}

/**
 * 能力未对当前身份开放时的**显式提示卡**（G1 第①项，2026-09-28）。
 * 不静默渲染空工作台：正常路径由 `core/boot/bootstrap.js` 的页门先行拦截，本卡是**组合后授权收窄**
 * （能力未对身份开放 / 能力被 config 收起）的兜底——判据落在事实上，不留静默（R-75）。
 */
export function renderCapabilityDenied(containerId, { capId, scope, role }) {
  const root = document.getElementById(containerId);
  if (!root) return;
  root.innerHTML = `
    <div class="card rounded-xl card-standard max-w-xl">
      <h2 class="font-title-cn text-base font-bold text-gray-800 mb-2">该工作台未对你的身份开放</h2>
      <p class="text-xs text-gray-600 leading-relaxed mb-1">你的身份不在该工作台的可达角色内，页面未渲染。</p>
      <p class="text-xs text-gray-500">如需访问，请联系管理员调整你的身份或工作台组合。</p>
    </div>`;
  console.warn(`[ws-shell] 能力 ${capId}（scope=${scope}）未对角色 ${role || '(未登录)'} 开放——已渲染显式提示卡`);
}

/**
 * （丁）归属可转移 · 真转移：按**模块主责快照**派生「本台该不该有这个页签」（2026-10-05 批次 379 · `D-771`）。
 * 判据单一源＝`core/domain/work-map.js`（`TRANSFERABLE_TAB_ROWS` ＋ `transferTabDecision`）；
 *   **只作用于已入表的 triples（模块 × 台 × 页签 id）**——未入表的页签一律原样保留。
 * ① 撤下：本台已注册、但该模块主责已改派给**别的登录主体** ⇒ 本台撤下；
 * ② 迁入：它台的可转移页签、本查看者**已是主责** ⇒ 追加到本台（页签定义**取自其原台的能力注册**＝同一份，不复制实现）；
 *    ⚠ 同 id 已在本台在位时**不追加**（如组长台自有「考勤管理」上传位）。
 * @param {Array} tabs 注册表页签（已过 config.modules / 个人顺序）
 * @param {string} pageKey 本台（`workspace:<page>` 的 `<page>`）
 * @returns {Array} 定稿后的页签
 */
export function applyTabTransfer(tabs, pageKey) {
  if (!pageKey || !Array.isArray(tabs) || !TRANSFERABLE_TAB_ROWS.length) return tabs;
  const me = (() => {
    try { return (typeof AuthStore?.getCurrentUser === 'function' && AuthStore.getCurrentUser()) || null; } catch (_) { return null; }
  })();
  const viewer = { role: (me && me.role) || null, personId: (me && (me.personId || me.id)) || null };
  let snapshot = null;
  try {
    const branchId = viewer.personId ? getBranchIdOfPerson(viewer.personId) : null;
    if (branchId) snapshot = expandWorkforce(getBranchWorkforce(branchId));
  } catch (_) { snapshot = null; }
  const decide = (row) => transferTabDecision(row, viewer, snapshot);

  // ① 撤下
  let out = tabs.filter((t) => {
    const row = t && transferRowOf(pageKey, t.id);
    return !row || decide(row) !== 'revoked';
  });

  // ② 迁入（页签定义取自其原台的能力注册；同 id 已在位则不追加）
  for (const row of TRANSFERABLE_TAB_ROWS) {
    if (row.page === pageKey) continue;
    if (decide(row) !== 'granted') continue;
    if (out.some((t) => t && t.id === row.id)) continue;
    const def = homeTabDef(row);
    if (def) out = [...out, def];
  }
  return out;
}
