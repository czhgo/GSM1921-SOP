// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  services/governance/notice-access.js — 通知受众判定 / 行归一化 / 已读投影 / 发布权 / 详情读权限
//  S4 批次 680 自 notice.js 切出：本文件无存储写口（只读判定 + 行规范化），存储与 CRUD 在 notice.js。
// ════════════════════════════════════════════════════════════════

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { persist } from '../../data/data-adapter.js?v=20261120a';
import { bumpToken } from '../../core/base/version-token.js?v=20261120a';
import { todayLocal, fmtLocalDate } from '../../core/base/utils.js?v=20261120a';
import { AuthStore } from '../core/auth.js?v=20261120a';
import { getPersonById } from '../member/person.js?v=20261120a';
import { TodoStatus } from './todo.js?v=20261120a';
import { getOrganizedActivities } from '../activity/activity.js?v=20261120a';
import {
  NOTICE_PUBLISH_ROLES, NOTICE_MANAGE_ROLES, BRANCH_COMMISSION_ROLES,
  NOTICE_AUDIENCE_SENTINELS, ROLE_LABELS, DEFAULT_BRANCH_ID,
} from '../../core/domain/constants.js?v=20261120a';

/** 消息种类（单一源）：显式 kind 优先；私信 → message；系统来源 → system；其余 → announcement */
export function kindOf(n) {
  if (!n) return 'announcement';
  if (n.kind === 'announcement' || n.kind === 'system' || n.kind === 'message') return n.kind;
  if (n.noticeType === 'message') return 'message';
  if (n.sourceType || n.systemKind || n.derivedFromSystem === true) return 'system';
  return 'announcement';
}

/** 逐人归档名单（旧行无 archivedBy = 未归档） */
export function _archivedByOf(n) {
  return Array.isArray(n && n.archivedBy) ? n.archivedBy.filter(Boolean) : [];
}

/** 逐人归档：系统归档（archived）不可恢复；用户归档（archivedBy）可恢复 */
export function isArchivedFor(n, viewerId) {
  if (!n) return false;
  if (n.archived === true) return true;
  return !!viewerId && _archivedByOf(n).includes(viewerId);
}

export function _isExpired(n, today = todayLocal()) {
  return !!(n && n.expireDate && n.expireDate < today);
}

/** 列表口径的「已归档」：用户归档 / 系统归档 / 自然过期（过期即系统归档，见 spec「消息过期」） */
export function _archivedForViewer(n, viewerId) {
  return isArchivedFor(n, viewerId) || _isExpired(n);
}

export function _isReadBy(n, viewerId) {
  return !!(viewerId && _readsOf(n).includes(viewerId));
}

/** 私信对当前人是否为「发出」（自己发给自己以外的人）——自己的发件不计未读 */
export function _isOwnOutboundMessage(n, viewerId, ctx) {
  if (kindOf(n) !== 'message' || !viewerId) return false;
  if (!ctx) ctx = _noticeViewerCtx(AuthStore.getCurrentUser());
  return !!n.fromPersonId && n.fromPersonId === viewerId && !_audiencePersonsHit(n, ctx);
}

/** 从落点 URL 解析对象坐标（历史行规范化用；不改变 targetUrl 本身的兜底地位） */
export function _coordsFromUrl(url) {
  if (typeof url !== 'string' || !url) return null;
  const grab = (key) => {
    const m = new RegExp(`[?&]${key}=([^&]+)`).exec(url);
    return m ? decodeURIComponent(m[1]) : null;
  };
  if (/thought-report\.html/.test(url)) {
    const id = grab('id');
    return id ? { targetType: 'thoughtReport', targetId: id } : null;
  }
  if (/taskforce\.html/.test(url)) {
    const id = grab('id');
    return id ? { targetType: 'taskforce', targetId: id } : null;
  }
  if (/activity\.html/.test(url)) {
    const id = grab('id');
    return id ? { targetType: 'activity', targetId: id } : null;
  }
  const activityId = grab('activityId');
  if (activityId) return { targetType: 'activity', targetId: activityId };
  return null;
}

/** 历史行规范化（幂等）：补 reads / archivedBy / kind / 坐标；不改业务字段 */
export function _normalizeNotice(n, viewerId) {
  const row = { ...n, archived: n.archived === true };
  if (!Array.isArray(row.reads)) {
    row.reads = row.read === true && viewerId ? [viewerId] : [];
  }
  delete row.read;
  if (!Array.isArray(row.archivedBy)) row.archivedBy = [];
  if (!row.kind) row.kind = kindOf(row);
  if (!row.targetType || !row.targetId) {
    const coords = _coordsFromUrl(row.targetUrl)
      || (row.meetingActivityId ? { targetType: 'activity', targetId: row.meetingActivityId } : null);
    if (coords) {
      row.targetType = row.targetType || coords.targetType;
      row.targetId = row.targetId || coords.targetId;
    }
  }
  // 「非公告必须有 targetType+targetId」只约束系统通知；私信没有对象坐标是合法形态。
  if (row.kind === 'system' && !(row.targetType && row.targetId)) {
    row.kind = 'announcement';
  }
  return row;
}

export function _loadNotices() {
  try {
    // 2026-08-08 归档闭环：统一归一化 archived 字段（旧数据缺省视为未归档）
    // R2-49（2026-10-20）：已读改为逐人 `reads: personId[]`；旧全局 `read` 只做一次性回填——
    //   只回填给**当前登录人**（无会话则按未读），随后删除该字段；不把「某人读过」扩散成全站已读。
    const viewerId = _viewerPersonId();
    return (mockDB.notices || []).map(n => _normalizeNotice(n, viewerId));
  } catch (e) {
    console.warn('[NoticeStore] 加载失败：', e);
    return [];
  }
}

export function _saveNotices(notices) {
  try {
    mockDB.notices = [...notices];
    bumpToken('notice'); // P0：通知写口统一 bump（发布/编辑/删除/归档/标记已读）
    persist();
  } catch (e) {
    console.warn('[NoticeStore] 保存失败：', e);
  }
}

// ════════════════════════════════════════════════════════════════
//  逐人已读（R2-49，2026-10-20）
//  为什么：通知是共享行，全局 `read` 布尔会让「广播通知任一人点开 ⇒ 所有人未读清零」。
//  现口径：通知本体仍只有一行；已读写在行内 `reads: personId[]`（不改表结构，随 JSON 行持久化）。
//  读侧投影：list()/getAll()/getById() 返回的每条通知都带**当前人**的 `read` 布尔，
//  既有消费点（铃铛/首页/待办未读条）无需各自再算。
// ════════════════════════════════════════════════════════════════

/** 通知的逐人已读名单（旧行无 reads = 无人已读） */
export function _readsOf(n) {
  return Array.isArray(n && n.reads) ? n.reads.filter(Boolean) : [];
}

/** 当前登录人 personId（无会话 = null；不得猜人） */
export function _viewerPersonId() {
  return AuthStore.getCurrentUser()?.personId || null;
}

/** 给通知副本投影当前人的 read / kind / 归档（不修改源行，避免把观看者信息写回共享记录） */
export function _withViewerRead(n, viewerId) {
  return {
    ...n,
    kind: kindOf(n),
    read: _isReadBy(n, viewerId),
    archivedForViewer: _archivedForViewer(n, viewerId),
  };
}

// ════════════════════════════════════════════════════════════════
//  S1（2026-09-12）：通知 id 兜底重建——通知类待办未持久化到 NoticeStore 时，
//  按 id（noticeId / sourceId / todo.id）从待办现算重建一条只读通知，
//  使 notice.html?id=<id> 对任一入口都取得到正文（不新增第二份存储）。
// ════════════════════════════════════════════════════════════════

/** 待办 → 通知视图对象（正文重建；read=待办已办结） */
export function _noticeFromTodo(todo, id) {
  if (!todo) return null;
  return {
    id,
    title: todo.title || '通知',
    content: todo.description || '',
    priority: todo.priority || 'normal',
    publishDate: fmtLocalDate(todo.createdAt) || null,
    expireDate: todo.deadline || null,
    read: todo.status === TodoStatus.COMPLETED,
    targetModule: (todo.actionData && todo.actionData.targetModule) || null,
    derivedFromTodo: true, // 标记：正文由待办重建（确认读取=销对应待办）
  };
}

// ════════════════════════════════════════════════════════════════
//  受众判定单一源（Q-22-1，2026-09-13）
//  发布侧写入 NOTICE_AUDIENCE_SENTINELS（core/domain/constants.js）的 sentinel 值，
//  消费端可见性判定（list() 受众门 / canReadNotice() 详情页读取权限）必须走这里，
//  杜绝「发布侧写 sentinel / 消费端比角色键」的口径分裂（`['all']` 永不命中 → 无人可见）。
// ════════════════════════════════════════════════════════════════

/**
 * 观看者上下文（list() 与 canReadNotice 共用）：角色 / 到人 personId / 发展阶段 / 支部
 * 发展阶段从人员档案取（勿新增重依赖；getPersonById 已是本模块既有依赖）。
 * 支部（批次 541 · S-2）：定向通知与「支委层兜底可读」都要比对支部；服务端可用 `branchId` 直接带，
 * 前端缺省按人员档案取（取不到 ⇒ null，由调用方按缺省支部口径 fail-safe）。
 * @param {{ role?:string, personId?:string, developStage?:string, branchId?:string|null }|null} user
 * @returns {{ role:string|null, personId:string|null, developStage:string|null, branchId:string|null }}
 */
export function _noticeViewerCtx(user) {
  if (!user) return { role: null, personId: null, developStage: null, branchId: null };
  const personId = user.personId || null;
  const person = personId ? getPersonById(personId) : null;
  return {
    role: user.role || null,
    personId,
    // 服务端复算受众时可直接带 developStage（避免拿前端 mockDB 人员表猜）；缺省仍按本地人员表取。
    developStage: user.developStage || (person ? (person.developStage || null) : null),
    branchId: user.branchId || (person ? (person.branchId || null) : null),
  };
}

/**
 * audience 数组命中判定（sentinel 单一源 + 裸角色键兼容）
 *  - sentinel broadcast（all）→ 恒命中（全员可见）
 *  - sentinel roles 含当前角色 / developStages 含当前发展阶段 → 命中
 *  - 未登记裸值 → 回退角色键直比（兼容 audience: ['org-commissioner'] 等既有写法）
 * @param {Object} n 通知
 * @param {{ role:string|null, developStage:string|null }} ctx
 * @returns {boolean}
 */
export function _audienceHit(n, ctx) {
  if (!Array.isArray(n.audience) || !n.audience.length) return false;
  // 裸角色键兼容（含既有 audience: ['org-commissioner'] 等写法；sentinel 值不会与真实角色键冲突）
  if (ctx.role && n.audience.includes(ctx.role)) return true;
  return n.audience.some((s) => {
    // committee＝「本支部支委层」受众：须带支部比对，由 list() 的专用分支判定；
    //   此处不做全局角色命中，避免跨支部支委越权读到别的支部支委会通知。
    if (s === 'committee') return false;
    const def = NOTICE_AUDIENCE_SENTINELS[s];
    if (!def) return false;
    if (def.broadcast) return true;
    if (Array.isArray(def.roles) && ctx.role && def.roles.includes(ctx.role)) return true;
    if (Array.isArray(def.developStages) && ctx.developStage && def.developStages.includes(ctx.developStage)) return true;
    return false;
  });
}

/** audience 是否含指定 sentinel（裸字符串或数组；R10-B11：committee 判定统一查 NOTICE_AUDIENCE_SENTINELS） */
export function _audienceSentinelPresent(n, sentinel) {
  const a = n && n.audience;
  return Array.isArray(a) ? a.includes(sentinel) : a === sentinel;
}

/** 指定 sentinel 的受众命中（按 NOTICE_AUDIENCE_SENTINELS 的 roles/developStages/broadcast 判定） */
export function _audienceSentinelHit(n, sentinel, ctx) {
  if (!_audienceSentinelPresent(n, sentinel)) return false;
  const def = NOTICE_AUDIENCE_SENTINELS[sentinel];
  if (!def) return false;
  if (def.broadcast) return true;
  if (Array.isArray(def.roles) && ctx.role && def.roles.includes(ctx.role)) return true;
  if (Array.isArray(def.developStages) && ctx.developStage && def.developStages.includes(ctx.developStage)) return true;
  return false;
}

/** audiencePersons 到人定向命中（既有口径，不改） */
export function _audiencePersonsHit(n, ctx) {
  return !!(ctx.personId && Array.isArray(n.audiencePersons) && n.audiencePersons.includes(ctx.personId));
}

/** actionRoles 行动角色命中（既有口径，不改） */
export function _audienceActionRolesHit(n, ctx) {
  return !!(ctx.role && Array.isArray(n.actionRoles) && n.actionRoles.includes(ctx.role));
}

/**
 * 该通知是否为**定向行**（批次 541 · S-2）：
 *   到人定向（`audiencePersons`）/ 行动角色（`actionRoles`）/ 角色或发展阶段受众（sentinel roles·developStages、
 *   裸角色键）都算定向——只有命中者（或发布者）可读，支委层身份不构成越读理由。
 *   例外：`committee` sentinel 是「本支部支委层」通栏，不算定向（另由支部比对把关）。
 * @param {Object} n 通知
 * @returns {boolean}
 */
export function _isTargetedNotice(n) {
  if (Array.isArray(n.audiencePersons) && n.audiencePersons.length > 0) return true;
  if (Array.isArray(n.actionRoles) && n.actionRoles.length > 0) return true;
  const raw = n.audience;
  const list = Array.isArray(raw) ? raw : (raw ? [raw] : []);
  return list.some((sentinel) => {
    if (sentinel === 'committee') return false;
    const def = NOTICE_AUDIENCE_SENTINELS[sentinel];
    if (def) return def.broadcast !== true;
    return true; // 未登记裸值 → 按角色键定向处理
  });
}

/**
 * 该通知是否「有受众」（四类受众源任一非空）。
 * sentinel 值（含 audience 为裸字符串 sentinel 的历史写法）也视为有受众——
 * 但 broadcast sentinel（all）语义是广播，仍对所有人可见（见 _isBroadcastAudience）。
 */
export function _hasAudience(n) {
  return (Array.isArray(n.audience) && n.audience.length > 0)
    || !!NOTICE_AUDIENCE_SENTINELS[n.audience]
    || (Array.isArray(n.audiencePersons) && n.audiencePersons.length > 0)
    || (Array.isArray(n.actionRoles) && n.actionRoles.length > 0);
}

/** audience 是否含广播 sentinel（all）→ 全员可见（含无登录会话） */
export function _isBroadcastAudience(n) {
  const a = n.audience;
  if (!a) return false;
  const list = Array.isArray(a) ? a : [a];
  return list.some((s) => NOTICE_AUDIENCE_SENTINELS[s] && NOTICE_AUDIENCE_SENTINELS[s].broadcast === true);
}

/** 观看者是否该通知的发布者（签发人恒可读自己的通知） */
export function _isPublisher(n, ctx) {
  if (!ctx || !ctx.role) return false;
  // 站内信（批次 348）：**发件人到人**（`fromPersonId`）——先判，不与角色标签口径混用
  if (n.fromPersonId && ctx.personId && n.fromPersonId === ctx.personId) return true;
  // UI 发布口径：publishedBy 存角色标签（ROLE_LABELS[角色]），无 personId；按其比对
  if (n.publishedBy && ROLE_LABELS[ctx.role] && n.publishedBy === ROLE_LABELS[ctx.role]) return true;
  // 显式签发人 id（数据若带则优先）
  return !!(ctx.personId && (n.publisherId === ctx.personId || n.createdBy === ctx.personId));
}

// ════════════════════════════════════════════════════════════════
//  §D4 权限控制 — 通知发布/编辑/删除必须对接到角色白名单
// ════════════════════════════════════════════════════════════════

// dogfood 权限专项 2026-09-13：改引 constants.js 单一源（NOTICE_PUBLISH_ROLES / NOTICE_MANAGE_ROLES）——
// server routes/resources.js 的 notices 写门同源，杜绝「前端放行、后端全开」的前后端不一致。
const MANAGE_NOTICE_ROLES = new Set(NOTICE_MANAGE_ROLES);
const PUBLISH_NOTICE_ROLES = new Set(NOTICE_PUBLISH_ROLES);

export const NoticePermission = {
  /**
   * 发布权（2026-09-19 批次 91 · SOP-B-17 / `D-308` · `D-309`）：
   *   ① 角色白名单（支书 / 副支书 / 组织委员 / 宣传委员）——全支部通知与治理通知；
   *   ② **本组通知**：此人**被指定为某场活动的组织者**（按活动身份，不是角色）⇒ 该场的发布口就在他台上。
   *      指定即赋权、解除即收回（判据单一源 = `services/activity/activity.js::getOrganizedActivities`）。
   * @param {string} role 常设角色键
   * @param {string} [personId] 当前人（缺省＝只按角色白名单判定，保持既有调用点行为）
   * @param {Object|null} [notice] 待发布通知；给定则组织者例外只放行「**本场**活动通知」
   *   （与服务端 `routes/resources/gates/gates.js::_isActivityOrganizer` 同一判据，R4-F03）
   */
  canPublish(role, personId, notice = null) {
    if (PUBLISH_NOTICE_ROLES.has(role)) return true;
    if (!personId) return false;
    const organized = getOrganizedActivities(personId);
    if (organized.length === 0) return false;
    if (!notice) return true; // 无通知上下文（如按钮显隐）保持既有判据
    const activityId = notice.targetType === 'activity' ? notice.targetId : (notice.activityId || null);
    return !!activityId && organized.some((activity) => activity.id === activityId);
  },

  canManage(role) {
    return MANAGE_NOTICE_ROLES.has(role);
  },

  check(role, action = 'read', personId = null, notice = null) {
    if (action === 'publish' || action === 'add') return this.canPublish(role, personId, notice);
    if (action === 'edit' || action === 'update' || action === 'remove') return this.canManage(role);
    return true; // read — 全员可读
  },
};

/**
 * 是否可读某条通知（详情页读取权限，单一源，Q-22-1 2026-09-13）
 *
 * 规则（2026-11-07 批次 535 · CASE-AI-004 改准）：
 *   ① 无登录会话 → 一律不可读（显式广播匿名待公共入口裁定）；
 *   ② 存量 `legacyUnscoped` → 仅发布者可读；
 *   ③ 广播 sentinel（all）→ 登录成员可读；
 *   ④ 无受众：公告按支部广播兼容；系统通知无受众 → 不可读（不得当广播）；
 *   ⑤ 党委组织员（party-staff）可读党委级通知（source/audience 命中 committee）；
 *   ⑥ 发布者恒可读（签发人不应被自己的定向通知挡在门外）；
 *   ⑦ 支委层（BRANCH_COMMISSION_ROLES）可读**非定向行**且**同支部**的行（治理信息，批次 541 收窄）；
 *   ⑧ 命中受众（audience sentinel / 裸角色键 / audiencePersons / actionRoles）可读；
 *   ⑨ 其余不可读。
 * 判定复用 list() 受众门**同一套** sentinel 判定（_audienceHit 等，勿写第二套规则）。
 * 注：本函数与 getById() 分工——getById 只取数、本函数判可见性（详情页渲染前调用）。
 * @param {Object} notice 通知对象
 * @param {{ personId?:string, role?:string, branchId?:string|null }|null} [viewer] 观看者；缺省取当前登录会话
 * @returns {boolean}
 */
export function canReadNotice(notice, viewer) {
  const n = notice;
  if (!n) return false;
  const ctx = _noticeViewerCtx(viewer === undefined ? AuthStore.getCurrentUser() : viewer);
  // ⑥ **站内信（`noticeType:'message'`，点对点 / 点对多人 私信）——批次 348**：
  //    可见性＝**仅发件人 ＋ 收件人**。此判**必须先于**下面的「支委层可读任意通知」兜底——
  //    否则一条两人私信会被全体支委读到，与私信语义直接冲突。
  //    私信以 `audiencePersons` 承载收件人（发送时**逐人 fan-out**成每人一条，故逐人 reads 语义正确）。
  if (n.noticeType === 'message') {
    if (!ctx.role) return false;                       // 无会话 → 不可读（私信不广播）
    return _isPublisher(n, ctx) || _audiencePersonsHit(n, ctx);
  }
  if (!ctx.role) return false;                                  // ① 无登录会话：一律不可读
  if (n.legacyUnscoped === true) return _isPublisher(n, ctx);    // ② 存量无受众：仅发布者
  if (_isBroadcastAudience(n)) return true;                      // ③ 显式广播：登录成员可读
  if (!_hasAudience(n)) return kindOf(n) === 'announcement';     // ④ 系统通知无受众 → 不可读
  // ⑤ 党委组织员（party-staff）可读党委下发通道（audience 含 committee sentinel）——
  //    与 list() 受众门同口径；否则顶栏铃铛可见、点开详情却「不可读」。
  if (ctx.role === 'party-staff'
    && (n.source === 'committee' || _audienceSentinelPresent(n, 'committee'))) return true;
  if (_isPublisher(n, ctx)) return true;                        // ⑥ 发布者恒可读
  // ⑦ 支委层兜底（批次 541 · S-2 改准）：**只对非定向行生效**，且须同支部。
  //    定向行（到人 / 行动角色 / 角色受众）只有受众本人或发布者可读；否则支委层身份会把
  //    「支部发给支书一人的定向通知」读走（越读）。支部比对与 list() 的 committee 受众门同口径。
  if (BRANCH_COMMISSION_ROLES.includes(ctx.role) && !_isTargetedNotice(n)) {
    const viewerBranch = ctx.branchId || DEFAULT_BRANCH_ID;
    const noticeBranch = n.branchId || DEFAULT_BRANCH_ID;
    if (String(noticeBranch) === String(viewerBranch)) return true;
  }
  return _audiencePersonsHit(n, ctx)                            // ⑧ 命中受众可读
    || _audienceHit(n, ctx)
    || _audienceActionRolesHit(n, ctx);
}
