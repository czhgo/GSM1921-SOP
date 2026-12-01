// role: [工程师]+[AI]
// services/branch/branch-policy.js — 支部读口 / 模块·产出·工作流·能力包启停 / 策略覆盖读写
// S4 批次 681 自 branch.js 切出：本文件只做支部配置的读与判定，支部建档 / 成员归属 / header 留在 branch.js。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { getPersonById } from '../member/person.js?v=20261120a';
import { PARTY_COMMITTEE, DEFAULT_BRANCH_DISPLAY_NAME } from '../../data/mock/branches.js?v=20261120a';
import { getAdapter, persist, getDataSource } from '../../data/data-adapter.js?v=20261120a';
import { listCapabilities } from '../../core/boot/registry.js?v=20261120a';
// P1a 单向权威（2026-09-03）：config 净化唯一实现 = services/branch/config-clean.js（server PATCH /branches/:id/config 同源）
import { sanitizeConfigBlocks, sanitizeConfigModules, sanitizeConfigWorkforce, sanitizeConfigOrg, sanitizeConfigPolicyOverrides, sanitizeConfigCapabilityPackages, applyBranchPolicyOverrides } from './config-clean.js?v=20261120a';
import { CAPABILITY_PACKAGES, disabledCapabilityChildIds } from '../../core/domain/capability-packages.js?v=20261120a';
// 审计内核共享常量（2026-09-09 支书批）：why 透传/单键回滚白名单/历史上限单一源 = config-clean
// （server resources.js 同源 import，双形态防止未同步的情况）
import { CONFIG_HISTORY_MAX, CONFIG_ROLLBACK_WHAT, CONFIG_ROLLBACK_KEYS } from './config-clean.js?v=20261120a';
// L4（2026-09-03）：支部工作地图模块目录单一源 = core/domain/work-map.js（14 模块/缺省分工/快照展开）
import { expandWorkforce } from '../../core/domain/work-map.js?v=20261120a';
// 批4（2026-09-09 支书批「域参数」）：policyOverrides 顶层节白名单（覆盖写口校验用）
import { POLICY_DEFAULTS, POLICY_OVERRIDE_SECTIONS, effectivePolicyWith, policySectionsByRole } from '../../core/domain/policy-defaults.js?v=20261120a';
import { randomHex } from '../../core/base/id.js?v=20261120a';
// 核心组判定单一源（2026-09-14 支书裁定·tab 全盘重设）：由「显示标签反推」改为「注册表 coreTab 显式声明」
import { DEFAULT_BRANCH_ID, isCoreTab } from '../../core/domain/constants.js?v=20261120a';

export function getBranchById(branchId) {
  return (mockDB.branches || []).find(b => b.id === branchId) || null;
}

/**
 * 补取支部完整档案（api 形态；D-825 批次 501）
 * 党委目录行（GET /branches 未选中支部）只投影 id/name/type/status + config.headerTitle，
 * 向导要读写 modules/blocks/capabilityPackages——必须换成该支部完整行，否则「保存成功 → 重进向导」读不到配置。
 * mock 形态全量在内存，直接返回。
 */
export async function ensureBranchConfigLoaded(branchId) {
  const row = getBranchById(branchId);
  if (!branchId || getDataSource() !== 'api') return row;
  // 已有 headerTitle 之外的配置键 = 完整行（如页面 URL 带 branchId 由全量快照恢复）
  if (Object.keys(row?.config || {}).some((k) => k !== 'headerTitle')) return row;
  try {
    const rows = await getAdapter().branches.list({ branchId });
    const full = (rows || []).find((r) => r && r.id === branchId);
    if (!full) return getBranchById(branchId);
    const patch = { ...full };
    delete patch.summary; // 目录统计不是支部档案字段
    const list = mockDB.branches || (mockDB.branches = []);
    const idx = list.findIndex((b) => b.id === branchId);
    if (idx >= 0) list[idx] = { ...list[idx], ...patch };
    else list.push(patch);
  } catch (e) {
    console.warn('[branch] 支部完整配置读取失败（沿用目录行）', branchId, e);
  }
  return getBranchById(branchId);
}

// ── 工作流模块配置 L2（2026-09-03 支书裁定：支部自治/支书操作/清单+画布并用/tab 级/核心固定）──
// config.modules = { hiddenTabIds: string[], tabOrder: string[] }；null = 默认全开（兼容现有演示）。
// 核心组 tab（注册表显式声明 coreTab: true：今天/待办/概况等，支书 2026-08-10 裁定全员必有）固定显示、
// 不可隐藏、不参与排序；业务组（我的职责/知情查看/制度与答复…）可隐藏、可按画布顺序调整。
// （2026-09-14 前以「显示标签 groupLabel 内容为『工作台』」反推，现改显式声明，见 core/domain/constants.js::isCoreTab）

/** 支部可勾选的工作流能力目录（派生自能力注册表 workspace:* 能力 + 其 tab 元数据；画布/清单数据源） */
export function listBranchModuleCatalog() {
  const { items } = listCapabilities({});
  return items
    .filter(cap => Array.isArray(cap.scope) && cap.scope.some(s => String(s).startsWith('workspace:')))
    .map(cap => ({
      capId: cap.id,
      name: cap.name,
      tabs: (typeof cap.tabs === 'function' ? cap.tabs() : [])
        .map(t => ({ id: t.id, label: t.label, groupLabel: t.groupLabel, coreTab: t.coreTab === true })),
    }));
}

/** 由 config.modules 解析策略：{ hidden:Set(tabId), order:string[]|null }（null order=沿用注册顺序） */
export function getTabPolicy(modules) {
  return {
    hidden: new Set(Array.isArray(modules?.hiddenTabIds) ? modules.hiddenTabIds : []),
    order: Array.isArray(modules?.tabOrder) && modules.tabOrder.length ? [...modules.tabOrder] : null,
  };
}

/** 支部工作流模块策略（读 mockDB.branches；纯判定见 getTabPolicy） */
export function getBranchTabPolicy(branchId) {
  return getTabPolicy(getBranchById(branchId)?.config?.modules);
}

/** 支部选用的业务能力包；旧配置未显式记录时按兼容默认启用。 */
export function getBranchCapabilityPackageState(branchId) {
  const saved = getBranchById(branchId)?.config?.capabilityPackages?.packages || {};
  return Object.fromEntries(CAPABILITY_PACKAGES.map((definition) => [
    definition.id, saved[definition.id]?.enabled !== false,
  ]));
}

/** tab 分类：核心组（注册表显式声明 coreTab）固定；业务组可配置 */
export function _splitTabs(tabs) {
  const core = tabs.filter(isCoreTab);
  const coreIds = new Set(core.map(t => t.id));
  const business = tabs.filter(t => !coreIds.has(t.id));
  return { core, business };
}

/**
 * 纯函数：按 config.modules 过滤/排序工作台 tab（不读全局状态，便于单测与复用）
 * 核心组保持注册顺序置于前；业务组过滤 hidden 后按 tabOrder 排序（新注册 tab 若不在 order → 尾部）。
 */
export function applyTabPolicyPure(tabs, modules) {
  const { hidden, order } = getTabPolicy(modules);
  const { core, business } = _splitTabs(tabs);
  const visible = business.filter(t => !hidden.has(t.id));
  if (order && order.length) {
    const idxMap = new Map(order.map((id, i) => [id, i]));
    visible.sort((a, b) => {
      const ia = idxMap.has(a.id) ? idxMap.get(a.id) : Infinity;
      const ib = idxMap.has(b.id) ? idxMap.get(b.id) : Infinity;
      return ia - ib;
    });
  }
  return [...core, ...visible];
}

/**
 * 按支部策略过滤/排序工作台 tab（渲染侧收敛点：workspace-shell 构建 tab bar 前调用一次）
 */
export function applyTabPolicy(tabs, branchId, role = null) {
  const branch = getBranchById(branchId);
  const modules = branch?.config?.modules;
  // 停用能力包只停止新建；页签仍承载在办事项的完成与历史查阅，不能随开关一起隐藏。
  // `role` 保留为调用兼容参数；页面级新建入口与服务端写口各自检查包状态。
  return applyTabPolicyPure(tabs, modules);
}

// ── 活动产出块策略（块画布 v0，2026-09-03）────────────────────────────────────
// config.blocks = { outputBlocks: { hiddenBlockIds, blockOrder } }；null=默认全开。
// 目录单一源：core/constants OUTPUT_BLOCK_DEFS（attendance/inspection/publicity/materials）。

/** 解析产出块策略：{ hidden:Set, order:string[]|null }（纯） */
export function getOutputBlockPolicy(blocks) {
  const cfg = blocks?.outputBlocks;
  return {
    hidden: new Set(Array.isArray(cfg?.hiddenBlockIds) ? cfg.hiddenBlockIds : []),
    order: Array.isArray(cfg?.blockOrder) && cfg.blockOrder.length ? [...cfg.blockOrder] : null,
  };
}

/** 读支部产出块配置（null=全开） */
export function getBranchOutputBlocks(branchId) {
  const raw = getBranchById(branchId)?.config?.blocks ?? null;
  const state = getBranchCapabilityPackageState(branchId);
  const hiddenOutputIds = disabledCapabilityChildIds(state, 'outputBlockIds');
  const hiddenWorkflowIds = disabledCapabilityChildIds(state, 'workflowBlockIds');
  if (!hiddenOutputIds.length && !hiddenWorkflowIds.length) return raw;
  const blocks = raw && typeof raw === 'object' ? raw : {};
  const outputHidden = new Set(blocks.outputBlocks?.hiddenBlockIds || []);
  const workflowHidden = new Set(blocks.workflowBlocks?.hiddenBlockIds || []);
  hiddenOutputIds.forEach((id) => outputHidden.add(id));
  hiddenWorkflowIds.forEach((id) => workflowHidden.add(id));
  return {
    ...blocks,
    outputBlocks: { ...(blocks.outputBlocks || {}), hiddenBlockIds: [...outputHidden] },
    workflowBlocks: { ...(blocks.workflowBlocks || {}), hiddenBlockIds: [...workflowHidden] },
  };
}

/**
 * 按支部自定义 order 重排 id 列表（纯）——产出块 / 工作流块**共用单一实现**。
 * 语义：order 内出现的靠前，未出现的保持传入原序、统一排在已列出者之后
 * （Infinity 同值 ⇒ 依赖 Array.sort 稳定性保持原序）。
 * @param {string[]} defIds - 注册目录顺序的 id 列表
 * @param {string[]|null} order - 支部自定义顺序（null/空 ⇒ 原样返回）
 */
export function orderByIds(defIds, order) {
  if (!Array.isArray(order) || !order.length) return defIds.slice();
  const idx = new Map(order.map((id, i) => [id, i]));
  return defIds.slice().sort((a, b) => {
    const ia = idx.has(a) ? idx.get(a) : Infinity;
    const ib = idx.has(b) ? idx.get(b) : Infinity;
    return ia - ib;
  });
}

/** 按支部产出块策略过滤/排序块 id 列表（纯：传 defIds + config.blocks） */
export function applyOutputBlockPolicy(defIds, blocks) {
  const { hidden, order } = getOutputBlockPolicy(blocks);
  return orderByIds(defIds.filter(id => !hidden.has(id)), order);
}

// ── 工作流块策略（L3 S3，2026-09-03 支书裁定：config.blocks 增 workflowBlocks）──────
// config.blocks.workflowBlocks = { hiddenBlockIds: string[], blockOrder?: string[] }；null/缺省=全开、注册顺序。
// L3「流程组合」（2026-09-28 批次 246，支书定「块差异＝流程组合」）：**启停 ＋ 顺序** 两个面都归支部可配——
//   顺序复用上方 orderByIds 单一实现（与产出块同口径，不再另写排序）。
// 目录单一源：workflow/blocks/manifests.js BLOCK_MANIFESTS（主题党日/专班等整条 SOP 入口块）。

/** 解析工作流块策略：{ hidden:Set, order:string[]|null }（纯） */
export function getWorkflowBlockPolicy(blocks) {
  const cfg = blocks?.workflowBlocks;
  return {
    hidden: new Set(Array.isArray(cfg?.hiddenBlockIds) ? cfg.hiddenBlockIds : []),
    order: Array.isArray(cfg?.blockOrder) && cfg.blockOrder.length ? cfg.blockOrder : null,
  };
}

/** 按支部工作流块策略过滤 / 排序块 id 列表（纯：传 defIds + config.blocks） */
export function applyWorkflowBlockPolicy(defIds, blocks) {
  const { hidden, order } = getWorkflowBlockPolicy(blocks);
  return orderByIds(defIds.filter(id => !hidden.has(id)), order);
}

// ── ② 表单条目轴：块级「字段策略」（契约 §8.2，2026-09-29 批次 275）──────────────
// config.blocks.workflowBlocks.fieldPolicies ＝ { [blockId]: { hiddenFieldIds, requiredOverrides } }
// 读侧与 `getWorkflowBlockPolicy` **同族**（同取 config.blocks.workflowBlocks 段）；净化单一实现
//   ＝ `services/branch/config-clean.js::cleanFieldPolicies`（勿在别处另写净化）。
// 语义：支部可配面**只开两类**——字段启停 ＋ 必填覆盖；第三类（重命名/重排/新增）不开。

/** 解析某块的字段策略：{ hidden:Set, requiredOverrides:Object }（纯；无配置=全开、维持 manifest 必填） */
export function getWorkflowBlockFieldPolicy(blockId, blocks) {
  const pol = blocks?.workflowBlocks?.fieldPolicies?.[blockId];
  return {
    hidden: new Set(Array.isArray(pol?.hiddenFieldIds) ? pol.hiddenFieldIds : []),
    requiredOverrides: (pol?.requiredOverrides && typeof pol.requiredOverrides === 'object' && !Array.isArray(pol.requiredOverrides))
      ? pol.requiredOverrides : {},
  };
}

/**
 * 按字段策略对齐一份 manifest 声明字段（纯）：过滤被隐藏项、按 requiredOverrides 覆盖必填。
 * `carrier:'template-card'` 条目**本就不在 Step2 呈现**（由 Step1 模板卡承担），一律不进结果——
 * 这正是 §8.2「声明 ↔ 实现不再有第三态」的落点。
 * @param {Array} fields manifest.inputs.fields
 * @param {string} blockId
 * @param {Object|null} blocks config.blocks
 */
export function applyWorkflowBlockFieldPolicy(fields, blockId, blocks) {
  const { hidden, requiredOverrides } = getWorkflowBlockFieldPolicy(blockId, blocks);
  return (Array.isArray(fields) ? fields : [])
    .filter((f) => f && f.carrier !== 'template-card' && !hidden.has(f.fieldId))
    .map((f) => (Object.prototype.hasOwnProperty.call(requiredOverrides, f.fieldId)
      ? { ...f, required: !!requiredOverrides[f.fieldId] } : f));
}

// ── ③ 参与人范围轴：块级「名单解析模式」（契约 §8.3，2026-09-29 批次 275）──────────
// config.blocks.workflowBlocks.participantPolicies ＝ { [blockId]: { mode?, orgMode? } }
// 读侧与字段策略同族；净化单一实现 ＝ `services/branch/config-clean.js::cleanParticipantPolicies`。
// ⚠ 本轴**只配「解析模式」，具体人名一律不落 config**（§8.3）；缺省（无覆盖）= 取 manifest 声明。
/** 解析某块的「名单解析模式」覆盖：{ mode?, orgMode? }（纯；无覆盖 ⇒ {}） */
export function getWorkflowBlockParticipantPolicy(blockId, blocks) {
  const pol = blocks?.workflowBlocks?.participantPolicies?.[blockId];
  if (!pol || typeof pol !== 'object' || Array.isArray(pol)) return {};
  const out = {};
  if (pol.mode === 'fixed' || pol.mode === 'configurable') out.mode = pol.mode;
  if (pol.orgMode === 'none' || pol.orgMode === 'organizer-deep') out.orgMode = pol.orgMode;
  return out;
}

/** 产出块配置净化（outputBlocks/workflowBlocks；null=恢复默认）——单一实现 = services/branch/config-clean.js sanitizeConfigBlocks（2026-09-03 P1a 收口，勿另写） */
export function _sanitizeBlocks(blocks) {
  return sanitizeConfigBlocks(blocks);
}

/** 保存支部产出块配置（支书/副支书操作，副书同权 2026-09-09 支书批；blocks=null=恢复默认；opts.why=依据出处） */
export async function updateBranchBlocks(branchId, blocks, opts = {}) {
  return updateBranchModules(branchId, undefined, [], blocks, opts);
}

/** 核心 tab id 集合（供配置 UI 展示「固定」与隐藏校验） */
export function getCoreTabIds(tabs) {
  return _splitTabs(tabs).core.map(t => t.id);
}

// ── 配置变更留痕（2026-09-06 换组织向导支书 R4：即时生效 + 留痕，低频可回滚）─────────
// config.configChangeHistory: Array<{ by, at, what, from?, to?, why? }>——谁/何时/改了什么配置键。
// 2026-09-09 支书批「审计内核」：why=依据/出处（可选，来源页回填如 REVIEW_QUEUE 附录编号；
//   默认 undefined 不写、向后兼容）；保留上限 CONFIG_HISTORY_MAX（追加即裁剪最早）；
//   what ∈ CONFIG_ROLLBACK_KEYS（单一源 = config-clean）的单键留痕可回滚（见 rollbackBranchConfig）。
// 现有审计风格对照：roster.saveResidenceChange.residenceHistory（{from,to,updatedBy,updatedAt}）
// 与 auth 赋权快照（authorizedBy/authorizedAt）——本域取 {by,at,what,from,to}（任务口径）。
// 操作者取登录快照 personId：与 services/core/auth.js LOGIN_KEY 同键（跨模块约定，避免 import auth 循环依赖）。
export function _actorId() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem('gsm1921-login-user');
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d.personId || d.userId || d.id || null;
  } catch (_) { return null; }
}

/** 配置键等值比较（undefined/null 归一；对象按 JSON 序） */
export function _sameConfigVal(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** 裁剪留痕至 CONFIG_HISTORY_MAX（保留最近 N 条、丢弃最早；返回新数组） */
export function _trimHistory(history) {
  return history.length > CONFIG_HISTORY_MAX ? history.slice(-CONFIG_HISTORY_MAX) : history;
}

/** 单条留痕构造（可选 why 透传；空串/undefined 不写键） */
export function _historyRow(by, at, what, from, to, why) {
  const row = { by, at, what, from, to };
  if (why !== undefined && why !== null && String(why).trim()) row.why = String(why).trim();
  return row;
}

/** 统一写配置（modules/blocks/workforce 共用：adapter 落库 + mock 同步 + persist；opts.why=依据出处） */
export async function _saveBranchConfig(branchId, payload, opts = {}) {
  const cur = getBranchById(branchId);
  const prev = cur?.config || {};
  const at = new Date().toISOString();
  const by = _actorId();
  const why = (opts && opts.why) || undefined;
  let history = Array.isArray(prev.configChangeHistory) ? [...prev.configChangeHistory] : [];
  // 留痕：payload 各配置键相对旧值有实质变化才追加（重复保存不产生冗余条目）
  for (const [key, to] of Object.entries(payload)) {
    if (key === 'configChangeHistory') continue;
    const from = prev[key] ?? null;
    const next = to ?? null;
    if (!_sameConfigVal(from, next)) history.push(_historyRow(by, at, key, from, next, why));
  }
  history = _trimHistory(history);
  const withHistory = { ...payload, configChangeHistory: history };
  // why 一并透传适配器（api 形态 → PATCH body.why，由 server /branches/:id/config 落到服务端留痕行）
  const next = await getAdapter().branches.updateConfig(branchId, withHistory, { why });
  const idx = (mockDB.branches || []).findIndex(b => b.id === branchId);
  if (idx >= 0) {
    mockDB.branches = [...mockDB.branches.slice(0, idx), next, ...mockDB.branches.slice(idx + 1)];
  } else if (next) {
    mockDB.branches = [...mockDB.branches, next];
  }
  persist();
  return next;
}

// ── 配置回滚原语（2026-09-09 支书批「审计内核」B2：单键回滚 + 回滚留痕 + 上限裁剪）────────
// 定位历史一条单键变更 → 将其 to→from 写回该配置键（跨键不动）→ 追加 {what:'rollback', from:回滚前该键
// 现值, to:回滚值, by, why?} 并裁剪至 CONFIG_HISTORY_MAX。mock（本地直写）与 server
// （PATCH /branches/:id/config/rollback）两形态同源语义（同 CONFIG_ROLLBACK_KEYS 白名单与行结构）。
// 角色门（同 config 写权口径，2026-09-09 副书同权支书批）：party-staff / 本支部现任支书 / 本副支书。
export function _syncBranchRecord(branchId, next) {
  const idx = (mockDB.branches || []).findIndex(b => b.id === branchId);
  if (idx >= 0) {
    mockDB.branches = [...mockDB.branches.slice(0, idx), next, ...mockDB.branches.slice(idx + 1)];
  } else if (next) {
    mockDB.branches = [...mockDB.branches, next];
  }
  persist();
  return next;
}

/** 纯判定：某人能否回滚该支部 config（party-staff / 本支部现任支书 / 本副支书；供 UI 可见性共用） */
export function canRollbackBranchConfig(actor, branchId) {
  const personId = actor && actor.personId;
  const branch = getBranchById(branchId);
  if (!personId || !branch) return { ok: false, reason: '目标支部不存在或未登录' };
  const role = _actorRoleOf(actor);
  if (role === 'party-staff') return { ok: true, reason: '' };
  if (role === 'secretary') {
    if (branch.secretaryId && branch.secretaryId === personId) return { ok: true, reason: '' };
    return { ok: false, reason: '仅本支部现任支书/副支书或党委组织员可回滚配置' };
  }
  if (role === 'deputy-secretary') {
    if (getBranchIdOfPerson(personId) === branch.id) return { ok: true, reason: '' };
    return { ok: false, reason: '仅本支部现任支书/副支书或党委组织员可回滚配置' };
  }
  return { ok: false, reason: '无该配置回滚权（仅支书/副支书或党委组织员可调）' };
}

/**
 * 回滚该支部一条单键配置变更（B2 原语）。
 * @param {string} branchId
 * @param {{ by?: string, targetEntryAt?: string, index?: number }} target
 *   定位方式二选一：targetEntryAt=历史条目的 at；index=历史数组序号（0 起）。
 *   by 缺省取登录快照（mock 直写留痕 by）；api 形态操作者以服务端会话为准。
 * @param {string} [why] 回滚依据/出处（可选）
 * @returns {Promise<{ok:boolean, branch?:Object, reason?:string}>}
 *   约束：仅 支书/副支书/party-staff 可调；单键写回（what ∈ CONFIG_ROLLBACK_KEYS，
 *   跨键/聚合留痕如 branch-created/config-copied 拒绝）；回滚后裁剪至历史上限。
 */
export async function rollbackBranchConfig(branchId, { by = null, targetEntryAt, index } = {}, why) {
  const branch = getBranchById(branchId);
  if (!branch) return { ok: false, reason: '目标支部不存在' };
  const actorId = by || _actorId();
  if (!actorId) return { ok: false, reason: '未登录（无法记录操作者）' };
  const perm = canRollbackBranchConfig({ personId: actorId }, branchId);
  if (!perm.ok) return { ok: false, reason: perm.reason };

  const history = Array.isArray(branch.config && branch.config.configChangeHistory)
    ? [...branch.config.configChangeHistory]
    : [];
  let entry = null;
  if (typeof targetEntryAt === 'string' && targetEntryAt) {
    entry = history.find(e => e && e.at === targetEntryAt) || null;
  } else if (Number.isInteger(index) && index >= 0 && index < history.length) {
    entry = history[index];
  }
  if (!entry) return { ok: false, reason: '未找到该条变更记录（须提供 targetEntryAt 或 index）' };
  if (!CONFIG_ROLLBACK_KEYS.includes(entry.what)) {
    return { ok: false, reason: `该条为「${entry.what}」留痕（跨键/聚合/回滚），不支持单键回滚` };
  }

  // 单键写回：将该条 to→from 写回目标配置键（from 为旧值归一形态，直接回写等价旧态）
  const revert = entry.from === undefined ? null : entry.from;
  const liveVal = (branch.config || {})[entry.what] ?? null; // 回滚前该键实际现值（留痕 from 口径）

  // api 形态：语义交服务端 /branches/:id/config/rollback（服务端角色门+同规则回滚，返回权威分支）
  if (getDataSource() === 'api') {
    try {
      const { ApiAdapter } = await import('../../data/adapters/api-adapter.js?v=20261120a');
      const updated = await ApiAdapter.branches.rollbackConfig(branchId, {
        ...(typeof targetEntryAt === 'string' && targetEntryAt ? { targetEntryAt } : {}),
        ...(Number.isInteger(index) ? { index } : {}),
        ...(why !== undefined && why !== null && String(why).trim() ? { why: String(why).trim() } : {}),
      });
      _syncBranchRecord(branchId, updated);
      return { ok: true, branch: updated };
    } catch (e) {
      console.error('[branch] 回滚失败', e);
      return { ok: false, reason: (e && (e.reason || e.message)) || '回滚失败（服务端拒绝）' };
    }
  }

  // mock 形态：本地同规则写回（to→from）+ 追加回滚留痕 + 裁剪上限
  const at = new Date().toISOString();
  const nextHistory = _trimHistory([...history, _historyRow(actorId, at, CONFIG_ROLLBACK_WHAT, liveVal, revert, why)]);
  const prevConfig = { ...(branch.config || {}) };
  const nextConfig = { ...prevConfig, [entry.what]: revert, configChangeHistory: nextHistory };
  const next = await getAdapter().branches.updateConfig(branchId, nextConfig);
  _syncBranchRecord(branchId, next);
  return { ok: true, branch: next };
}

/**
 * 保存支部工作流配置（UI 供本支部支书/副支书使用；最终写权由 server PATCH /branches/:id/config 校验。
 * 2026-10-21 批次 501（D-825）：**党委（party-staff）可代支部配置** modules / blocks / capabilityPackages，
 *   每次写入进 `config.configChangeHistory` 并带 `byRole`（标明是党委代配）；支部可自行覆盖。
 *   modules —— config.modules：模块/业务 tab 配置（null=恢复默认全开；undefined=不改）；
 *   blocks  —— config.blocks：活动产出块配置（null=恢复默认；undefined=不改）
 * tabs 仅用于防御核心 tab 不可隐藏。
 * @param {Object} [opts] opts.why=依据/出处（可选，来源页回填；undefined 不写留痕行）
 */
export async function updateBranchModules(branchId, modules, tabs = [], blocks, opts = {}) {
  const payload = {};
  if (modules !== undefined) {
    if (modules === null) {
      payload.modules = null;
    } else {
      // 核心 tab 不可隐藏/不参与排序（配置 UI 只读展示）；限长与严格字符串口径见 services/branch/config-clean.js
      const coreIds = new Set(getCoreTabIds(tabs));
      payload.modules = sanitizeConfigModules(modules, { coreIds });
    }
  }
  if (blocks !== undefined) payload.blocks = _sanitizeBlocks(blocks);
  return _saveBranchConfig(branchId, payload, opts);
}

/** 支部自主采用能力目录中的 optional/local 包；目录与版本由党委维护。 */
export async function updateBranchCapabilityPackages(branchId, selected, opts = {}) {
  const payload = selected === null ? { capabilityPackages: null } : {
    capabilityPackages: sanitizeConfigCapabilityPackages({
      schemaVersion: 1,
      packages: Object.fromEntries(CAPABILITY_PACKAGES
        .filter((definition) => ['optional', 'local'].includes(definition.applicability))
        .map((definition) => [definition.id, {
          version: definition.version,
          enabled: selected?.[definition.id] !== false,
        }])),
    }),
  };
  return _saveBranchConfig(branchId, payload, opts);
}

// ── L4 支部分工（workforce）───────────────────────────────────
// config.workforce = { [moduleId]: { ownerType:'role'|'person', ownerId } }；null=缺省分工。
// 模块目录单一源 = core/domain/work-map.js（WORK_MAP_MODULES 14 项）；分工调整走支委会议题（M2）。

/** 读取支部分工快照（纯）：config.workforce 覆盖 + 未覆盖模块按缺省主责（expandWorkforce 兜底） */
export function getBranchWorkforce(branchId) {
  const branch = getBranchById(branchId);
  return expandWorkforce(branch?.config?.workforce);
}

/** 保存支部分工（支书/副支书操作，副书同权 2026-09-09 支书批/议题通过后落库；workforce=null 恢复缺省分工；opts.why=依据出处） */
export async function updateBranchWorkforce(branchId, workforce, opts = {}) {
  const payload = workforce === null
    ? { workforce: null }
    : { workforce: sanitizeConfigWorkforce(workforce) };
  return _saveBranchConfig(branchId, payload, opts);
}

// ── 批4 域参数 policyOverrides（2026-09-09 支书批「域参数」L2 下放；config 独立域）────────
// config.policyOverrides = { 节: { 叶: 值 } }（节/叶白名单单一源 = policy-defaults POLICY_OVERRIDABLE；
// 净化唯一实现 = services/branch/config-clean.js sanitizeConfigPolicyOverrides，与 server PATCH /branches/:id/config 同源）。
// 角色守卫（批3 副书同权谓词同口径扩展）：
//   · party-staff / 本支部现任支书 / 本副支书 → 全量 policyOverrides；
//   · 本支部域负责人（纪检=inspection/attendance/review/makeup · 组织=memberConfirmation/thoughtReport ·
//     组长=leader）→ 仅自己域节（含 null=恢复该域默认）。
// 消费点：设置中心「支部治理 · 域参数」卡（L2）保存/恢复默认；读侧注入 = applyEffectivePolicyDefaultsForPerson。

/** 域负责人角色 → 可管域节集合（R10-B10：由 policy-defaults.js::POLICY_OVERRIDABLE 的 domain 字段派生，
 *  与 server 侧 policySectionsByRole() 同源；勿再手写第二份清单） */
export const POLICY_SECTION_BY_DOMAIN_ROLE = policySectionsByRole();

/**
 * 某支部的有效策略（R10-D06 单一源）：出厂基准 + 该支部 config.policyOverrides（白名单净化后）合并。
 * 纯读：不改 POLICY_DEFAULTS 全局，按支部 id 取——报送/提示文案都从这里取值，不直读 POLICY_DEFAULTS。
 * @param {string} [branchId]
 * @returns {Object} 有效策略（独立副本）
 */
export function getEffectivePolicy(branchId) {
  const branch = getBranchById(branchId);
  const clean = branch?.config ? sanitizeConfigPolicyOverrides(branch.config.policyOverrides) : null;
  return effectivePolicyWith(clean);
}


/** 操作者角色解析（actor.role 优先；缺省回退档案角色） */
export function _actorRoleOf(actor) {
  const role = (actor && actor.role) || (actor && actor.personId ? (getPersonById(actor.personId) || {}).role : '') || '';
  return role;
}

/**
 * 人 → 所属支部 id ——【数据解析兜底】（2026-09-09 支书批 A1 定位说明）：
 * 无档案/档案缺 branchId（含党委级 party-staff）→ 兜底 'br-b1'（演示/存量兼容惰性维度迁移用，
 * 如 withinBranch 行过滤、工作流策略按支部读取等纯数据读写位）。
 * ⚠️ 支部语境判定（"是否存在我的支部 / header 归属 / 治理区是否可达"）一律用 getBoundBranch，
 * 勿用本函数兜底判定归属——否则无归属者会被误判为 br-b1 成员（泄漏示例支部）。
 */
export function getBranchIdOfPerson(personId) {
  if (!personId) return DEFAULT_BRANCH_ID;
  const person = getPersonById(personId);
  return person?.branchId || DEFAULT_BRANCH_ID;
}
