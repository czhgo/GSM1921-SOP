// role: [工程师]+[AI]
// services/governance/issues.js → issues-helpers.js（S4 批次 684 切出：反馈域纯函数与工具）
// 边界：只放无状态工具 / 常量 / 净化与视图判定；存储写口在 IssueStore 两片，通知在 issues-notify.js。

// role: [工程师]+[AI]
// issues.js — GitHub Issue 风格意见反馈数据服务
// 权威源 docs/data/issues.json（mock）/ 服务端 issues 表（api） + localStorage 个人草稿
// ⚠ 2026-09-24 批次 169：**逐人未读标记**（`IssueNotify`）原只存本机键 `gsm1921-issue-unread-<assigneeId>`
//   ⇒ 清缓存即清零、换设备读不到。现 api 形态落服务端表 `issue_unread`（端点 `GET/POST /api/v1/issue-unread`，
//   见 server/routes/resources.js 末「反馈未读标记」段），`init()` 拉取填 `mockDB.issueUnread` 供同步读；
//   mock 形态原路径（本机键）一字未改。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { issueCache } from './issues-state.js?v=20261120a';
import { AuthStore } from '../core/auth.js?v=20261120a';
import { PersonStore } from '../member/person.js?v=20261120a';
import { bumpToken } from '../../core/base/version-token.js?v=20261120a'; // P2 渲染守卫失效（spec §四.1）
import { getDataSource, getAdapter, isDemoReadOnly, demoReadOnlyMessage } from '../../data/data-adapter.js?v=20261120a';
import { hashSubmitterToken, BRANCH_COMMISSION_ROLES, PARTY_STAFF_ROLE } from '../../core/domain/constants.js?v=20261120a';
// 2026-09-17 批次 49：处置写链（REST 直连，不走 persist）须自登记进成功提示的统一等待点
import { trackWrite } from '../../core/session/pending-writes.js?v=20261120a';
import { withinBranch, getBranchIdOfPerson } from '../branch/branch.js?v=20261120a';
import { canReadIssue } from '../../core/domain/issue-visibility.js?v=20261120a';
import { generateId, randomHex } from '../../core/base/id.js?v=20261120a';
// 批次 47-M（2026-09-16）：**补上缺失的 showToast 导入**——本文件有 11 处 `showToast(...)`，
//   却从未 import 它，页面也没有任何地方把它挂到 window 上 ⇒ 真机跑到这些行时**一律抛
//   `ReferenceError: showToast is not defined`**。后果（正是支书实报的那类「非闭环」）：
//     · 校验失败那几处（「请我汇报」行内 / 我发起汇报详情 / 待处置详情两处 / 我提交反馈详情）——
//       **抛在 `return` 之前**，于是「点提交后既无提示、也没反应」，用户看到的是一个死按钮，
//       而病灶（缺必填）连一句话都没说；
//     · 成功那几处（汇报已发出 / 评论已添加 / 已确认收到 / 处置结果已提交 / 说明已提交）——
//       **写已经落库，提示却抛在写之后**，于是「事情办成了，但界面一声不吭」，用户会以为没生效而重复提交。
//   之所以长期没被发现：这五处校验点的「载体不在位」旧理由（「需先有议题并进入评论态」等）把它们
//   一直挂在 machine:false 白名单里，**真机从未跑到这些行**（见批 47-M 台账注释）。
import { showToast, todayLocal } from '../../core/base/utils.js?v=20261120a';
// 统一检索引擎（2026-09-14 批次 37）：本 tab 三区各接一个实例（关键词 + 引擎内置分页）

/** 解析人员 ID → 姓名（反馈系统统一走 PersonStore 唯一解析源） */

export function _displayName(id) {
  return id ? PersonStore.getName(id) : '';
}

/**
 * 显示名解析的**公开出口**（G1 第③项，2026-09-28）：视图层
 * `components/feedback/issue-dispatch-view.js` 由服务层搬出后，仍需同一实现——
 * 公开名在此，视图层以 `displayNameOf as _displayName` 别名导入，块内调用零改动。
 */
export function displayNameOf(id) {
  return _displayName(id);
}

export const ISSUES_JSON_PATH = './data/issues.json';
export const DRAFT_KEY = 'gsm1921-issue-drafts'; // 本机草稿（仅本机；匿名身份字段禁止持久化，旧草稿读取时清理；白名单见 DATA_CONSISTENCY_CHECKLIST.md）
// 2026-07-30 v2：新增 dispatchHistory/comments.kind/hidden/mergedInto 字段，需重新加载 mock 数据
// 2026-08-01 v3：反馈数据长 ID（u_org_commissioner 等）统一改短 ID（u_org），强制清旧缓存重拉
// 2026-09-13 v4：反馈指派/审计身份统一改真实成员 ID（u_org→p11 等），缓存版本号 +1 强制清旧缓存重拉
//   （键名保持 v3 不变，仅版本号递进——reset 清理清单与既有测试零改动）
export const CACHE_KEY = 'gsm1921-issue-cache-v3';
export const ISSUE_CACHE_KEY = CACHE_KEY; // 供其它模块（issue-detail 等）写回同一缓存键，防止键名未同步的情况
export const CACHE_VERSION_KEY = 'gsm1921-issue-cache-version';
export const CACHE_VERSION = '4';
export const MIGRATED_KEY = 'gsm1921-feedback-migrated';
// 匿名反馈防刷令牌：客户端首次提交生成随机 token 存本地，提交时只把其哈希（tokenHash）随记录落库，
// 仅用于判重/频率限制——不可反查提交人；API 服务端另按会话保存受保护身份，本机 mock 不留存身份。
export const SUBMITTER_TOKEN_KEY = 'gsm1921-issue-submitter-token';


/** 当前是否 API 形态（mock/api 双形态判定；data-adapter 不静态依赖业务服务） */
export function _isApiMode() {
  return getDataSource() === 'api';
}

/** 读取（缺省则生成）本浏览器的随机提交令牌 */
export function _getSubmitterToken() {
  try {
    let t = localStorage.getItem(SUBMITTER_TOKEN_KEY);
    if (!t) {
      t = randomHex();
      localStorage.setItem(SUBMITTER_TOKEN_KEY, t);
    }
    return t;
  } catch {
    return randomHex();
  }
}

/**
 * **只读**地取本浏览器提交令牌（无则返回 null）。
 * 读路径专用：不得因为「看一眼我的反馈」就给从未提交过的浏览器生成令牌（副作用）。
 */
export function _peekSubmitterToken() {
  try {
    return localStorage.getItem(SUBMITTER_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

// ── 匿名口径（2026-10-16 更新：支部内部闭环）──────────────────────────────
// 匿名反馈必须登录后在所属支部内提交、读取和处置；党委账号不能查看、揭名或代为提交。
// 服务端受保护记录保留真实提交人 `_realPersonId`；本机 mock 不具备受保护存储，因此不留真身。当前无系统揭名入口；
// 支部/党委的任何身份核查方式须另有明确授权，不得从角色习惯或旧版 UI 推定。
// 此规则仅涉及意见反馈，不改变正式表决「真无记名」的独立数据边界。

/** 真身同族键（与 server/routes/resources.js 的 ISSUE_IDENTITY_KEYS 同源同口径）：任何常规读出口都不得带出 */
export const ISSUE_IDENTITY_KEYS = ['_realPersonId', 'realPersonId', 'submitterId'];

/** 本机 mock / 草稿没有服务端访问控制；从其持久化副本递归清除匿名身份字段。 */
export function _stripStoredIdentity(value) {
  if (Array.isArray(value)) return value.map(_stripStoredIdentity);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if (!ISSUE_IDENTITY_KEYS.includes(key)) out[key] = _stripStoredIdentity(child);
  }
  return out;
}

/** 只有登录的支部账号能进入反馈域；党委无支部归属，不是反馈入口。 */
export function _hasBranchFeedbackAccess() {
  const actor = AuthStore.getCurrentUser();
  return !!actor && !PARTY_STAFF_ROLE.includes(actor.role);
}

/**
 * **脱敏序列化（默认出口）**：拷贝后剥掉真身同族键——一切常规读都走它。
 * 只剥不外泄、不回写（与 server 同名同口径实现一致）。
 */
export function _sanitizeIssue(rec) {
  if (!rec || typeof rec !== 'object') return rec;
  const out = { ...rec };
  for (const k of ISSUE_IDENTITY_KEYS) delete out[k];
  return out;
}

export const _sanitizeIssues = (list) => (list || []).map(_sanitizeIssue);

/** 草稿脱敏（兼容旧草稿中的身份字段） */
export function _sanitizeDraft(d) {
  if (!d || typeof d !== 'object') return d;
  return { ...d, payload: d.payload ? _sanitizeIssue(d.payload) : d.payload };
}

/** 原始草稿：写链与审核内部专用；加载时清理旧身份字段，对外出口一律经 _sanitizeDraft */
export function _rawDrafts() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY) || '[]';
    const parsed = JSON.parse(raw);
    const cleaned = _stripStoredIdentity(parsed);
    if (JSON.stringify(cleaned) !== JSON.stringify(parsed)) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch { return []; }
}

/** 原始记录：写链内部专用；mock 中不保存真身，API 缓存来自服务端脱敏响应。 */
export function _rawById(id) {
  return (issueCache.value || []).find(i => i.id === id);
}

// 旧版揭名审计键保留兼容读取；2026-10-16 起没有系统揭名入口，不再新增前端揭名留痕。
export const ISSUE_REVEALS_KEY = 'issue_reveals';
export const ISSUE_REVEALS = ISSUE_REVEALS_KEY;

export function _readRevealTraces() {
  try { return JSON.parse(localStorage.getItem(ISSUE_REVEALS_KEY) || '[]'); } catch { return []; }
}

/**
 * 处置写口双形态同步：API 形态下把变更后的 issue 处置字段 PATCH 回服务端（fire-and-forget）。
 * mock 形态为本地 localStorage，无需同步。
 *
 * 2026-09-17 批次 49：这条链**不走 persist()**（feedback 域是独立 localStorage 域，写链直连 REST），
 * 故必须**自己登记进 pending-writes** —— 否则紧随其后的成功提示在它上面看不见等待对象，
 * 仍会「先报成功、PATCH 还在飞」。登记后：PATCH 失败 ⇒ 成功提示改报失败（原实现只 console.warn）。
 */
export function _syncIssueToApi(issue) {
  if (!_isApiMode() || !issue) return;
  try {
    trackWrite(getAdapter().issues.update(issue.id, {
      status: issue.status,
      closedReason: issue.closedReason ?? null,
      closedAt: issue.closedAt ?? null,
      assignee: issue.assignee ?? null,
      assigneeRole: issue.assigneeRole ?? null,
      dispatchHistory: issue.dispatchHistory || [],
      comments: issue.comments || [],
      commentCount: issue.commentCount || 0,
      participants: issue.participants || [],
      hidden: !!issue.hidden,
      mergedInto: issue.mergedInto ?? null,
      resultPending: !!issue.resultPending,
    }));
  } catch (e) {
    console.warn('[IssueStore] API 处置同步异常：', e);
    trackWrite(Promise.reject(e));
  }
}

/**
 * P2（2026-09-07 · spec §四.1）：汇报/反馈写版本戳 +1。
 * 支书待办页 extraTopHtml「待答复收件箱/汇报时间线」等渲染守卫 key 以 tokenOf('issue')
 * 为数据版本（IssueStore 走 localStorage，不在 mockDB length 指纹覆盖内 → 须写口显式 bump）：
 * 汇报被答复/状态变化后 → 键变 → 渲染守卫落重建，收件箱/时间线即时刷新。
 */
export function _noteIssueChange() {
  bumpToken('issue');
}

/** 获取当前登录用户 personId（plan 中为 AuthStore.getCurrentPersonId，修正为实际 API） */
export function _currentPersonId() {
  return AuthStore.getCurrentUser()?.personId || '匿名';
}

/** 表态展示派生（与服务端出口同口径）：只算计数与「我的表态」，不读他人 personId。 */
export const REACTION_KEYS = ['thumbsUp', 'thumbsDown', 'eyes', 'hooray'];
export function _recomputeReactionView(issue, personId) {
  const counts = {};
  const mine = [];
  for (const k of REACTION_KEYS) {
    const arr = Array.isArray(issue.reactions?.[k]) ? issue.reactions[k] : [];
    counts[k] = arr.length;
    if (personId && arr.includes(personId)) mine.push(k);
  }
  issue.reactionCounts = counts;
  issue.myReactions = mine;
}

// ── 支部归属（支部内闭环）───────────────────────────────────────────────
// 未登录或党委账号没有支部反馈访问权；支部账号按所属支部过滤，服务端对读写再次执行范围校验。
export function _viewerId() {
  return AuthStore.getCurrentUser()?.personId || null;
}

/** 新建 issue 的支部归属候选值；仅已登录的支部账号能调用，服务端会再次校验。 */
export function _writeBranchId() {
  return getBranchIdOfPerson(_viewerId());
}

/** 按 viewer 所属支部过滤 issue 列表（唯一源 withinBranch；缺 branchId 存量按部署默认支部惰性兼容） */
export function _withinViewerBranch(list) {
  if (!_hasBranchFeedbackAccess()) return [];
  return withinBranch(list || [], _viewerId());
}

/** 当前观看者上下文（受众判据的入参；与 server 端 viewer 同形） */
export function _viewerCtx() {
  const user = AuthStore.getCurrentUser();
  return { personId: user?.personId || null, role: user?.role || null };
}

export const PARTY_GROUP_LEADER_ROLES = ['leader', 'deputy-leader'];

/**
 * 组织关系解析（受众判据注入项，与 server `issueAudienceContext` 同口径）：
 *  · 工作组组织者 = 工作组成员中 role='organizer' 的在册成员；存量活动另认 `activity.organizer`；
 *  · 党小组组长 = 观看者为 leader / deputy-leader，且与汇报人同属一个党小组。
 * 只读现有缓存，不改写、不猜人。
 */
export function _audienceAccess(viewer) {
  const personId = viewer?.personId || null;
  const organizerWorkgroups = new Set();
  if (personId) {
    for (const row of (mockDB.workgroupMembers || [])) {
      if (row.personId === personId && row.role === 'organizer' && row.status !== 'removed') {
        organizerWorkgroups.add(row.workgroupId);
      }
    }
    for (const activity of (mockDB.activities || [])) {
      if (activity.organizer === personId) {
        organizerWorkgroups.add(activity.workgroupId || `wg-activity-${activity.id}`);
      }
    }
  }
  const myGroup = personId ? (PersonStore.getById(personId)?.partyGroup || null) : null;
  return {
    isWorkgroupOrganizer: (workgroupId) => !!workgroupId && organizerWorkgroups.has(workgroupId),
    isPartyGroupLeaderOf: (submitterId) => !!myGroup && !!submitterId
      && PARTY_GROUP_LEADER_ROLES.includes(viewer?.role)
      && PersonStore.getById(submitterId)?.partyGroup === myGroup,
  };
}

/**
 * 支部过滤 ＋ 受众投影（单一源 `canReadIssue`）：内部汇报给支委层、当事人、该工作组组织者与
 * 汇报人所在党小组组长；隐藏反馈只给支书层与处置人。前端所有「列表 / 详情 / 统计」读口都经此，
 * 不得各自只做支部过滤。
 */
export function _visibleIssues(list) {
  const viewer = _viewerCtx();
  const access = _audienceAccess(viewer);
  return _withinViewerBranch(list).filter(row => canReadIssue(row, viewer, access));
}

/**
 * 处置审计落款角色（2026-09-13 dogfood 同类彻查）：原 assignIssue/closeIssue/mergeIssues 一律
 * 硬编码 authorRole='secretary'，副支书（副书同权）经手时审计被记成支书——与「催办签发人写死」
 * 同类的身份错位。改为取当前登录用户真实角色；无会话（node 单测）回退 'secretary' 保持既有行为。
 */
export function _currentRole() {
  return AuthStore.getCurrentUser()?.role || 'secretary';
}

/** 是否意见处置侧（写回服务端的处置人；与 server PATCH /issues 的 ISSUE_DISPOSITION_SET 同源单一源＝支委层，2026-09-21 批次 126 · D-550） */
export function _isDispositionRole(role) {
  return !!role && BRANCH_COMMISSION_ROLES.includes(role);
}


/** 通知未读计数（按被指派人 personId 维度；api 形态＝服务端表 issue_unread，mock 形态＝本机键） */
export const UNREAD_KEY_PREFIX = 'gsm1921-issue-unread-';

export const REPORT_CATEGORIES = {
  progress: '进度',
  blocked:  '卡点',
  ask:      '请示',
};

// ════════════════════════════════════════════════════════════════
//  派生显示状态（UI 层使用，数据层不存储）
//  根据 status / assignee / resultPending 派生「开放中 / 已指派 / 处置中 / 待终审 / 已关闭」
// ════════════════════════════════════════════════════════════════

/**
 * 计算反馈的派生显示状态
 * @param {Object} issue
 * @returns {{ key: string, label: string, badgeClass: string }}
 */
