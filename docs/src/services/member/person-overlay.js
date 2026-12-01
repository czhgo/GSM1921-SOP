// role: [工程师]+[AI]
// services/member/person-overlay.js — 成员档案持久覆盖层与 mock 形态写口（S4 批次 678 自 person.js 切出）
// 边界：只承载「覆盖层读写 / 合并 / 字段净化 / mock 形态保存与移除 / 基底视图」；PersonStore 门面仍在 person.js。
// 调用方仍从 person.js 取（再导出不变）。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { DEFAULT_BRANCH_ID } from '../../core/domain/constants.js?v=20261120a';
import { bumpToken } from '../../core/base/version-token.js?v=20261120a';
import { PEOPLE } from '../../data/mock/people.js?v=20261120a';
import { getDataSource } from '../../data/data-adapter.js?v=20261120a';
import { sanitizeSelfProfile } from '../../core/domain/self-profile.js?v=20261120a';

/** members 持久覆盖层的 localStorage 键（demo 重置集经 gsm1921- 前缀自动纳入） */
export const MEMBER_OVERLAY_KEY = 'gsm1921-members-overlay'; // **mock 形态专属**（api 形态读链不走它、写走 server users ⇒ 无需服务端化；白名单见 DATA_CONSISTENCY_CHECKLIST.md）
const MEMBER_OVERLAY_VERSION = 1;

/** 成员档案允许持久化的字段白名单（防 by/ok 等操作噪音写入档案） */
const MEMBER_FIELDS = [
  'id', 'name', 'studentId', 'enrollYear', 'partyGroup', 'developStage', 'developStageSince', 'role', 'branchId',
  'residenceStatus', 'residenceNote', 'residenceHistory',
  // `D-788`（2026-10-05 · `V-10b`）：成员「自我描述」（问卷字段；本人可填 ＋ 支委层代录）
  'selfProfile',
];

export function loadMemberOverlay() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(MEMBER_OVERLAY_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return null;
    return {
      upserts: Array.isArray(o.upserts) ? o.upserts : [],
      removedIds: Array.isArray(o.removedIds) ? o.removedIds : [],
    };
  } catch (_) { return null; }
}

export function saveMemberOverlay({ upserts, removedIds }) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(MEMBER_OVERLAY_KEY, JSON.stringify({
      version: MEMBER_OVERLAY_VERSION,
      upserts,
      removedIds,
    }));
    bumpToken('member'); // P0：成员档案覆盖层写口 bump（saveMember/removeMember/replaceBranchMembers 汇聚点）
    return true;
  } catch (_) { return false; }
}

/**
 * 移除标记归一（removedIds 兼容）：项为 string（旧数据）→ 原样；对象 {id,name,…} → id
 * @param {string|{id:string}} x
 * @returns {string}
 */
export function removedIdOf(x) {
  return (x && typeof x === 'object' && !Array.isArray(x)) ? String(x.id) : String(x);
}

/**
 * 在 members 覆盖层 removedIds 中定位某成员的移除/转出记录（旧 string 项 → 仅含 id 的等价对象）
 * @param {string} personId
 * @returns {{id:string, name?:string, removedAt?:string, decidedBy?:string, transferOut?:boolean}|null}
 */
export function findRemovedRecord(personId) {
  if (!personId) return null;
  const ov = loadMemberOverlay();
  const hit = (ov?.removedIds || []).find(x => removedIdOf(x) === personId);
  if (hit === undefined) return null;
  if (hit && typeof hit === 'object' && !Array.isArray(hit)) return { ...hit, id: String(hit.id) };
  return { id: String(hit) };
}

/**
 * 合并函数（纯）：基底成员数组 × 覆盖层 → 档案视图（removed 过滤 → upsert 覆盖/追加）
 * @param {Array} base - 静态基底（PEOPLE）
 * @param {{upserts?:Array, removedIds?:Array}|null} overlay - removedIds 兼容 string[]（旧）与对象数组
 * @returns {Array} 新数组（基底顺序 + 新增尾随；不改动入参对象）
 */
export function applyMemberOverlay(base, overlay) {
  const removed = new Set((overlay?.removedIds || []).map(removedIdOf).filter(Boolean));
  const map = new Map(base.filter(p => p && p.id && !removed.has(p.id)).map(p => [p.id, p]));
  for (const u of (overlay?.upserts) || []) {
    if (!u || !u.id || removed.has(u.id)) continue;
    const prev = map.get(u.id);
    map.set(String(u.id), { ...(prev || { id: u.id }), ...u });
  }
  return Array.from(map.values());
}

/**
 * 当前成员档案视图（mock 形态 = PEOPLE 基底 + 覆盖层；api 形态 = 服务端已同步 users 缓存）。
 * getMembers/getAll 的公共基底；本函数读 localStorage（覆盖层）仅 mock 形态生效。
 *
 * ⚠ **api 分支 2026-09-16 批次 47-S 修正（支书裁定「现在补齐 api 读链」，Q-23-45）**：
 *   原为 `return [...PEOPLE]`（注释自述「api 读侧保持现状（服务器权威读回归 C 波）」）——
 *   而**写侧**早已是服务端权威：`saveMember/removeMember` 在 api 形态走 `/api/v1/members*` 语义端点，
 *   随后 `_syncMockDBUsers()` 把结果同步进 `mockDB.users`（api-adapter 初始化也把
 *   `adapter.users.list()` 灌进同一处）。**读侧却写死静态种子** ⇒ 名册的「新增 / 编辑 / 移出」
 *   在 api 形态下**全部读不出效果**：提示说「已新增成员」、名册人数不变、刷新后依旧不变。
 *   真机坐实（批次 47-S 一次性探针）：服务端 users 表确有新行（`branchId=br-b1`），前端名册仍是 50 人。
 *   **修正口径 = 「服务器权威读」的本义：api 形态读服务端同步缓存，不读静态种子**；
 *   `PEOPLE` 退回它本来的角色——**mock 形态的基底**（`getBaseMemberRecords()` 亦同此语义）。
 * ⚠ 不再保留「api 读缓存为空时回退 PEOPLE」的兜底：**静态种子冒充真相正是本次病灶的成因**，
 *   静默兜底会把「服务端没数据」伪装成「有 51 人」。初始化完成前的渲染由壳层 LOADING→IDLE 闸门负责。
 * @returns {Array} 成员数组（未套 org-base-data-preview 预览）
 */
export function baseMemberRecords() {
  // R3-P1（F-08）：移出成员（transferOut 软标记）保留历史行，但不出现在在册名册读链。
  if (getDataSource() === 'api') return (Array.isArray(mockDB.users) ? [...mockDB.users] : []).filter(u => u && u.transferOut !== true);
  return applyMemberOverlay(PEOPLE, loadMemberOverlay()).filter(u => u && u.transferOut !== true);
}

/**
 * 纯档案视图（不含预览叠加；供 MockAdapter.users.list 与读侧旁路消费）
 * 语义 = server users 表在 mock 形态的对应物（PEOPLE 种子 + members 覆盖层）
 * @returns {Array}
 */
export function getBaseMemberRecords() {
  return applyMemberOverlay(PEOPLE, loadMemberOverlay());
}

/** 字段级净化：仅保留成员档案字段白名单 + 强制 id 字符串 */
export function cleanMemberRecord(record) {
  const out = {};
  for (const f of MEMBER_FIELDS) if (record[f] !== undefined) out[f] = record[f];
  if (out.id !== undefined && out.id !== null) out.id = String(out.id);
  // `D-788`：自我描述按叶子净化（白名单键 / 类型归一 / 有限长）；**显式传入即保留**（含空对象 ⇒ 支持「清空自我描述」）
  if (out.selfProfile !== undefined) out.selfProfile = sanitizeSelfProfile(out.selfProfile);
  return out;
}

/** mock 形态保存（upsert 覆盖层；新 id / 缺 id → 以学号为主键，禁止随机 p_ 代理键） */
export function mockSaveMember(updates, opts = {}) {
  const view = baseMemberRecords();
  const rawId = updates.id !== undefined && updates.id !== null && String(updates.id).trim() ? String(updates.id) : null;
  // P1-12（2026-10-20）：新成员 id = 学号（学号即唯一 id）。
  // 为什么不再 generateId('p')：随机 p_<uuid> 与种子学号主键不是同一形态，
  //   迁移后还会继续产生孤儿 id。教工/党委将来用 workNo 作业务键；当前成员模型只有 studentId
  //   （people.js 无 workNo 字段），故先按 studentId 兼容——新增教工时把工号写入该字段即可。
  const studentId = String(updates.studentId ?? '').trim();
  const targetId = rawId || studentId;
  if (!targetId) return { ok: false, reason: '学号不能为空（学号即成员唯一 id）' };
  const existing = view.find(p => p.id === targetId) || null;
  // A01：新成员的发展阶段必须由调用方显式传入（不再默认空串兜底）——空阶段会让成员静默落在
  //   应到 / 表决名单之外。已有成员的局部补丁不在此校验（更新可不带该字段）。
  if (!existing && !opts.restoreFromTransferOut && !String(updates.developStage ?? '').trim()) {
    return { ok: false, reason: '新成员须登记发展阶段（正式党员 / 预备党员 / 发展对象 / 积极分子）' };
  }
  // R2-19（2026-10-20）：新增成员的支部归属取**操作人**所属支部，不再写死 br-b1——
  //   否则非 br-b1 的组织委员新增成员会被静默归到演示支部。操作人缺失/无支部时写 null
  //   （IAAA 待归属语义），由支部确认链补；已有成员保持原 branchId。
  const actorBranchId = opts.by
    ? ((view.find(p => p.id === opts.by) || {}).branchId ?? null)
    : null;
  const base = existing || {
    id: targetId,
    name: '',
    studentId: '',
    partyGroup: '',
    // developStage 不设缺省：新成员必须由调用方传入（见上方 A01 校验）
    role: 'participant',
    branchId: actorBranchId,
  };
  const next = { ...base, ...cleanMemberRecord({ ...updates, id: targetId }) };
  if (!String(next.name || '').trim()) return { ok: false, reason: '成员姓名不能为空' };
  const ov = loadMemberOverlay() || { upserts: [], removedIds: [] };
  const idx = ov.upserts.findIndex(u => u.id === targetId);
  const upserts = [...ov.upserts];
  if (idx >= 0) upserts[idx] = { ...next }; else upserts.push({ ...next });
  // save 即复活：清除历史删除标记（removedIds 中移除该 id；string/对象两种形态均兼容）
  const removedIds = ov.removedIds.filter(x => removedIdOf(x) !== targetId);
  if (!saveMemberOverlay({ upserts, removedIds })) return { ok: false, reason: '本地存储不可用，未保存' };
  return { ok: true, member: { ...next } };
}

/** mock 形态移除（覆盖层删除标记；removedIds 写对象 {id,name,removedAt,decidedBy,transferOut?}——
 *  name 取自档案，保证移出后历史读链仍可解析姓名（不匿名）；transferOut=true 供读链标「已转出」）
 * @param {string} personId
 * @param {{by?:string, transferOut?:boolean}} [opts]
 */
export function mockRemoveMember(personId, opts = {}) {
  const ov = loadMemberOverlay() || { upserts: [], removedIds: [] };
  const removedIds = [...ov.removedIds];
  if (!removedIds.some(x => removedIdOf(x) === personId)) {
    const record = {
      id: personId,
      name: (baseMemberRecords().find(p => p.id === personId) || {}).name || '',
      removedAt: new Date().toISOString(),
      decidedBy: opts.by || null,
    };
    if (opts.transferOut) record.transferOut = true;
    removedIds.push(record);
  }
  const upserts = ov.upserts.filter(u => u.id !== personId);
  if (!saveMemberOverlay({ upserts, removedIds })) return { ok: false, reason: '本地存储不可用，未保存' };
  return { ok: true, id: personId };
}

/**
 * 支部是否已有业务历史（replaceBranchMembers 前置守卫；缺省归属 br-b1 与 monitor-tab 口径一致）
 * 域 = 活动（含其考勤/考察/报名子记录经 activityId 归属）/ 专班 / 思想汇报 / 支部文件 / 支书任期 / 上报审批
 * @param {string} branchId
 * @returns {boolean} true = 有历史（拒绝整支部替换）
 */
export function branchHasHistory(branchId) {
  const own = (r) => r && (r.branchId || DEFAULT_BRANCH_ID) === branchId;
  if ((mockDB.activities || []).some(own)) return true;
  if ((mockDB.taskforces || []).some(own)) return true;
  if ((mockDB.thoughtReports || []).some(own)) return true;
  if ((mockDB.branchDocs || []).some(own)) return true;
  if ((mockDB.appointmentRecords || []).some(own)) return true;
  if ((mockDB.reviewRequests || []).some(own)) return true;
  return false;
}

/** mock 形态整支部替换（覆盖层表达：旧该支部成员删除标记 + 新名单 upsert；removedIds 写对象含 name） */
export function mockReplaceBranchMembers(records, branchId) {
  const ov = loadMemberOverlay() || { upserts: [], removedIds: [] };
  const view = applyMemberOverlay(PEOPLE, ov);
  const oldIds = view.filter(p => p.branchId === branchId).map(p => p.id);
  const removedIds = [...ov.removedIds];
  let upserts = ov.upserts.filter(u => !oldIds.includes(u.id));
  for (const id of oldIds) {
    if (!removedIds.some(x => removedIdOf(x) === id)) {
      removedIds.push({
        id,
        name: (view.find(p => p.id === id) || {}).name || '',
        removedAt: new Date().toISOString(),
        decidedBy: null,
      });
    }
  }
  const baseMap = new Map(view.map(p => [p.id, p]));
  for (const r of records) {
    const rid = String(r.id);
    const base = baseMap.get(rid) || {
      id: rid, name: '', studentId: '', partyGroup: '', developStage: '', role: 'participant', branchId,
    };
    const next = { ...base, ...cleanMemberRecord({ ...r, id: rid }), branchId };
    const ri = removedIds.findIndex(x => removedIdOf(x) === rid);
    if (ri >= 0) removedIds.splice(ri, 1); // 入新名单 → 复活（若此前被删）
    const ui = upserts.findIndex(u => u.id === rid);
    if (ui >= 0) upserts[ui] = { ...next }; else upserts.push({ ...next });
  }
  if (!saveMemberOverlay({ upserts, removedIds })) return { ok: false, reason: '本地存储不可用，未保存' };
  return { ok: true, branchId, count: records.length };
}
