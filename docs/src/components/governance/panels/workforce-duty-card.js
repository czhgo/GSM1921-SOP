// role: [工程师]+[AI]
// components/governance/panels/workforce-duty-card.js — 支部安排·我的分工（L4 M2 生效消费端，2026-09-05）
// 常驻履职卡：读 config.workforce 快照（getBranchWorkforce 实时），列出当前用户
// （角色位 role 命中 / 到人位 personId 命中）名下负责的工作模块。
// 行内「去履职」= 切到本工作台对应 tab（映射见 DUTY_TAB，tab id 须真实存在于该台能力清单；
// 缺映射/被支部配置隐藏的模块仅展示，不硬跳）。
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { getBranchIdOfPerson, getBranchWorkforce } from '../../../services/branch/branch.js?v=20261120a';
import { WORK_MAP_MODULES } from '../../../core/domain/work-map.js?v=20261120a';
import { escHtml as esc } from '../../../core/base/utils.js?v=20261120a';

/** 模块 → 各工作台 tab 跳转（key = 页面 prefix：secretary/org/prop/disc/leader/visitor）
 *  2026-09-22 批次 145：原「three-meetings」单模块按形式拆为 4 个模块（见 core/domain/work-map.js），
 *  三台各补 4 条同 tab 映射。
 *  2026-09-22 批次 149：`joint-event`（共建活动）缺省主责改归**本组组长** ⇒ 组长台补 1 条同 tab 映射
 *  （按主题党日承载 ⇒ 与 `theme-party` 同落 `write`）；支书台那一条保留（改派回头仍要用）。
 *  同批：支书台补 1 条 `democratic-review` → `calendar`（民主评议以党员大会 / 党小组会形式召开，
 *  与同为人民大会的会议类模块同落 `calendar`；此前无映射 ⇒ 支书台该枚只显不回跳）。 */
const DUTY_TAB = {
  secretary: {
    'branch-party-meeting': 'calendar', 'branch-committee-meeting': 'calendar',
    'party-group-meeting': 'calendar', 'party-lecture': 'calendar',
    'theme-party': 'calendar', 'joint-event': 'calendar',
    'democratic-review': 'calendar',
  },
  // R2-30（2026-10-20）：`develop-party-member` 原落已摘除的 `development` 页签；职责的真实写位
  //   是人才库（阶段推进入口在个人总表，由人才库卡片直达）⇒ 映射改为 `talent`，不再由 org 外壳
  //   渲染后改 DOM 属性（文本/DOM 一变就静默失效）。
  org: { taskforce: 'taskforce', 'develop-party-member': 'talent', 'democratic-review': 'talent' },
  // 2026-10-20 批次 489（IA-A01/A03）：专班知情改由 taskforce.html 承载，纪检/组长履职卡不再硬跳
  //   「知情查看」（纪检页签已删、组长页签已不出专班段）；两台的 `taskforce` 保持无映射，仅展示。
  // 2026-10-25 IA 62→45：`feedback-handling` 落待办「我经办的反馈」区（原 my-dispatch 页签已删）。
  disc: { 'attendance-inspection': 'attendance', 'feedback-handling': 'todo' },
  // 2026-10-25 IA 62→45：`info-platform` 落项目看板（原「宣传任务」页签已并入其泳道）。
  prop: { 'info-platform': 'kanban', 'theme-party': 'kanban' },
  leader: {
    'branch-party-meeting': 'write', 'branch-committee-meeting': 'write',
    'party-group-meeting': 'write', 'party-lecture': 'write',
    'theme-party': 'write', 'joint-event': 'write', 'attendance-inspection': 'attendance',
  },
  visitor: {
    'branch-party-meeting': 'activities', 'branch-committee-meeting': 'activities',
    'party-group-meeting': 'activities', 'party-lecture': 'activities',
    'theme-party': 'activities', taskforce: 'projects',
  },
};

// 事件委托：点击 .wfd-duty（仅一次挂载，模块首次 import 时生效；node 环境无 document 跳过）
let _bound = false;
function _bind() {
  if (_bound || typeof document === 'undefined') return;
  _bound = true;
  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('.wfd-duty[data-tab]') : null;
    if (!btn || btn.hasAttribute('disabled')) return;
    const prefix = btn.getAttribute('data-prefix');
    const tab = btn.getAttribute('data-tab');
    if (!prefix || !tab) return;
    const tabBtn = document.querySelector(`[data-${prefix}-tab="${tab}"]`);
    if (tabBtn) tabBtn.click(); // 点击既有 tab 按钮，走原 tab-bar 绑定（含激活/记忆/渲染）
  });
}
_bind();

/**
 * 生成履职卡 HTML（无本人分工或非登录态返回空串；卡片仅在有分工时出现）
 * @param {'secretary'|'org'|'prop'|'disc'|'leader'|'visitor'} prefix 当前工作台页面前缀
 * @returns {string}
 */
export function dutyCardHtml(prefix) {
  const me = AuthStore.getCurrentUser && AuthStore.getCurrentUser();
  const personId = me && (me.personId || me.id);
  if (!personId) return '';
  const role = me.role;
  const branchId = getBranchIdOfPerson(personId);
  if (!branchId) return '';
  const wf = getBranchWorkforce(branchId);
  const landing = DUTY_TAB[prefix] || {};
  const items = WORK_MAP_MODULES.filter((m) => {
    const a = wf[m.id];
    return a && ((a.ownerType === 'role' && a.ownerId === role) || (a.ownerType === 'person' && a.ownerId === personId));
  });
  if (items.length === 0) return '';

  const chips = items.map((m) => {
    const tab = landing[m.id] || '';
    const sub = m.sub && m.sub.length ? `<span class="text-xs text-gray-500">（${esc(m.sub.join('·'))}）</span>` : '';
    return tab
      ? `<button type="button" class="btn-outline wfd-duty inline-flex items-center gap-1 text-xs px-2 py-1" data-prefix="${esc(prefix)}" data-tab="${esc(tab)}" title="去履职">${esc(m.name)}${sub} · 去履职</button>`
      : `<span class="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-gray-50 border border-gray-100 text-gray-500">${esc(m.name)}${sub}</span>`;
  }).join('');

  return `
    <div class="card rounded-xl p-4">
      <div class="flex items-center gap-2 mb-2">
        <p class="font-title-cn text-sm font-bold text-gray-800">支部安排 · 我的分工</p>
        <span class="text-xs px-1.5 py-0.5 rounded-full bg-amber-50 text-[var(--status-warning-text)] border border-amber-100">经支委会议题生效</span>
      </div>
      <div class="flex flex-wrap gap-1.5">${chips}</div>
    </div>`;
}
