// role: [工程师]+[AI]
// server/services/committee/committee-notice-service.js —— 党委公开通知的发布面判定
// 2026-12-02 批次 692：从 `routes/resources/committee-notices.js` 原样切出。

import { getRow } from '../../data/store.js';
import { COMMITTEE_OWNER_ID } from '../../../docs/src/core/domain/constants.js';

export const COMMITTEE_NOTICE_SCOPES = Object.freeze(['login', 'public']);
export const COMMITTEE_NOTICE_PATCH_FIELDS = Object.freeze([
  'title', 'content', 'priority', 'publishScope', 'publishExpiresAt',
]);

/** 发布面快照（留痕 oldValue / newValue 用；缺省范围＝login） */
export function publicationSnapshot(row) {
  return {
    publishScope: (row && row.publishScope) || 'login',
    publishExpiresAt: row && row.publishExpiresAt !== undefined ? row.publishExpiresAt : null,
  };
}

/** 发布面校验：范围枚举 + public 须未来有效期（通过 → null） */
export function publicationError(row) {
  const scope = (row && row.publishScope) || 'login';
  if (!COMMITTEE_NOTICE_SCOPES.includes(scope)) {
    return `publishScope 须为 ${COMMITTEE_NOTICE_SCOPES.join(' / ')} 之一`;
  }
  if (scope !== 'public') return null;
  const raw = row.publishExpiresAt;
  const ts = typeof raw === 'string' && raw.trim() ? Date.parse(raw) : NaN;
  if (!Number.isFinite(ts) || ts <= Date.now()) {
    return 'public 可见须设置未来的 publishExpiresAt（ISO 时间）';
  }
  return null;
}

/** 发布面变化：无变化 → null；否则给出留痕动作与旧值 / 新值 */
export function publicationChange(prev, next) {
  const before = publicationSnapshot(prev);
  const after = publicationSnapshot(next);
  if (JSON.stringify(before) === JSON.stringify(after)) return null;
  let action = 'update-scope';
  if (before.publishScope !== 'public' && after.publishScope === 'public') action = 'publish';
  else if (before.publishScope === 'public' && after.publishScope !== 'public') action = 'unpublish';
  return { action, oldValue: before, newValue: after };
}

/** 读取一条党委通知；不存在 → null，非党委通知 → `false`（区分 404 与 403） */
export function readCommitteeNotice(db, id) {
  const row = getRow(db, 'notices', String(id));
  if (!row) return null;
  return (row.branchId === COMMITTEE_OWNER_ID && row.source === 'committee') ? row : false;
}
