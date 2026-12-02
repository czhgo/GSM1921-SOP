// role: [工程师]+[AI]
// server/services/core/system-notice-service.js —— 系统派生通知的来源解析与模型收口
// 2026-12-02 批次 690：从 `routes/system-notices.js` 原样切出（路由只留授权与落库）。

import { RESOURCE_TABLES } from '../../data/store.js';

export const SOURCE_RESOURCE_BY_KIND = Object.freeze({
  'periodic-archive-submitted': 'periodicArchives',
  'weekly-report-submitted': 'periodicArchives',
  'thought-report-submitted': 'thoughtReports',
  'attendance-confirmed': 'activities',
  'activity-agenda-updated': 'activities',
  'workforce-proposal-created': 'activities',
  'workforce-proposal-adopted': 'activities',
  'committee-vote-progress': 'activities',
  'committee-vote-locked': 'activities',
  'external-dispatch-created': 'externalDispatches',
  'review-request-submitted': 'reviewRequests',
  'review-request-decided': 'reviewRequests',
  'activity-created-broadcast': 'activities',
  'taskforce-vote-requested': 'activities',
  'activity-notice-draft': 'activities',
  'taskforce-notice-draft': 'taskforces',
  'makeup-remind': 'makeupTasks',
  'committee-dispatch': 'branches',
  'member-change-approved': 'memberChangeRequests',
  'todo-void-decided': 'todos',
  'committee-proposal-submitted': 'committeeProposals',
  'committee-proposal-accepted': 'committeeProposals',
  'committee-proposal-rejected': 'committeeProposals',
  'committee-proposal-scheduled': 'committeeProposals',
  'committee-proposal-decided': 'committeeProposals',
  'committee-proposal-closed': 'committeeProposals',
});

// Semantic records whose tables are outside the generic resource CRUD registry still need a
// fixed source-table mapping so notice authorization can enforce branch ownership.
export const SEMANTIC_SOURCE_TABLES = Object.freeze({
  memberChangeRequests: 'member_change_requests',
  committeeProposals: 'committee_proposals',
});

export function sourceRow(db, resource, sourceId) {
  const table = RESOURCE_TABLES[resource] || SEMANTIC_SOURCE_TABLES[resource];
  if (!table || !sourceId) return null;
  const found = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(String(sourceId));
  return found ? JSON.parse(found.data) : null;
}

/** 从 targetUrl 解析对象坐标（Task 3：模板只给 URL 时补齐 targetType/targetId；不改 URL 兜底语义） */
export function coordsFromTargetUrl(url) {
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

/** 受众三源是否至少一项非空（空数组不算） */
export function hasAudience(notice) {
  const a = notice && notice.audience;
  const hasA = Array.isArray(a) ? a.length > 0 : (typeof a === 'string' && a.trim() !== '');
  const hasP = Array.isArray(notice && notice.audiencePersons) && notice.audiencePersons.length > 0;
  const hasR = Array.isArray(notice && notice.actionRoles) && notice.actionRoles.length > 0;
  return hasA || hasP || hasR;
}

/** 是否显式广播：audience 为 'all' 或数组含 'all' */
export function isBroadcastNotice(notice) {
  const a = notice && notice.audience;
  return a === 'all' || (Array.isArray(a) && a.includes('all'));
}

/** 系统通知落库前的模型收口：kind='system'、archivedBy 归一；非公告必须带坐标，补不出则降级公告。 */
export function normalizeSystemNotice(built) {
  const notice = {
    ...built,
    kind: built.kind || 'system',
    archivedBy: Array.isArray(built.archivedBy) ? built.archivedBy : [],
  };
  if (!notice.targetType || !notice.targetId) {
    const coords = coordsFromTargetUrl(notice.targetUrl);
    if (coords) {
      notice.targetType = notice.targetType || coords.targetType;
      notice.targetId = notice.targetId || coords.targetId;
    }
  }
  // 「非公告必须有 targetType+targetId」只约束系统通知；私信不在本端点生成。
  if (notice.kind === 'system' && !(notice.targetType && notice.targetId)) {
    notice.kind = 'announcement';
  }
  return notice;
}

export function noticeSource(db, kind, sourceId, payload) {
  if (kind === 'record-void-decided') {
    const resource = payload?.resource;
    const row = sourceRow(db, resource, sourceId);
    return row ? { resource, row } : null;
  }
  if (kind === 'project-auth-granted' || kind === 'organizer-transferred') {
    const hint = payload?.targetType || payload?.sourceType;
    const resource = hint === 'taskforce' ? 'taskforces' : hint === 'activity' ? 'activities' : null;
    if (resource) {
      const row = sourceRow(db, resource, sourceId);
      return row ? { resource, row } : null;
    }
    const candidates = ['activities', 'taskforces']
      .map((name) => ({ resource: name, row: sourceRow(db, name, sourceId) }))
      .filter((item) => item.row);
    return candidates.length === 1 ? candidates[0] : null;
  }
  const mapped = SOURCE_RESOURCE_BY_KIND[kind];
  if (mapped) {
    const row = sourceRow(db, mapped, sourceId);
    return row ? { resource: mapped, row } : null;
  }
  // 未登记 kind 保留兼容读取，但仅在全资源表中唯一命中时采用；ID 冲突不能靠表遍历顺序猜来源。
  const candidates = [...new Set(Object.keys(RESOURCE_TABLES))]
    .map((resource) => ({ resource, row: sourceRow(db, resource, sourceId) }))
    .filter((item) => item.row);
  return candidates.length === 1 ? candidates[0] : null;
}
