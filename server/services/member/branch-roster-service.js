// role: [工程师]+[AI]
// server/services/member/branch-roster-service.js —— 名册整表导入的字段净化与历史判定
// 2026-12-02 批次 692：从 `routes/branch-roster.js` 原样切出。

import { DEFAULT_BRANCH_ID, ROLE_KEYS } from '../../../docs/src/core/domain/constants.js';
import { DEVELOP_STAGE_OPTIONS } from '../../../docs/src/services/branch/org-base-data-preview.js';

export const MEMBER_FIELDS = [
  'id', 'name', 'studentId', 'role', 'partyGroup', 'developStage', 'developStageSince',
  'residenceStatus', 'residenceNote', 'email', 'phone',
];
export const HISTORY_TABLES = ['activities', 'taskforces', 'thought_reports', 'branch_docs', 'appointment_records', 'review_requests'];
const ROLE_SET = new Set(ROLE_KEYS);
const DEVELOP_STAGE_SET = new Set(DEVELOP_STAGE_OPTIONS);

export const jsonRows = (db, table) => db.prepare(`SELECT id, data FROM ${table}`).all()
  .map((row) => ({ id: String(row.id), ...JSON.parse(row.data) }));

export function branchHasHistory(db, branchId) {
  for (const table of HISTORY_TABLES) {
    const hit = db.prepare(
      `SELECT 1 FROM ${table} WHERE IFNULL(json_extract(data,'$.branchId'),'${DEFAULT_BRANCH_ID}') = ? LIMIT 1`,
    ).get(branchId);
    if (hit) return true;
  }
  return false;
}

export function cleanMemberRow(raw, branchId, existing = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: '成员行须为对象' };
  }
  const id = String(raw.id ?? '').trim();
  const name = String(raw.name ?? '').trim();
  if (!id) return { error: '成员行缺少 id（学号/工号）' };
  if (!name) return { error: `成员 ${id} 缺少姓名` };
  const role = raw.role === undefined || raw.role === null || String(raw.role).trim() === ''
    ? (existing?.role || 'participant') : String(raw.role).trim();
  if (!ROLE_SET.has(role)) return { error: `成员 ${id} 的角色无效：${role}` };
  if (role === 'party-staff') return { error: `成员 ${id} 不能是党委组织员（组织级角色不属于支部）` };
  if (raw.developStage !== undefined && raw.developStage !== null && String(raw.developStage).trim() !== ''
    && !DEVELOP_STAGE_SET.has(String(raw.developStage).trim())) {
    return {
      error: `成员 ${id} 的发展阶段无效：${String(raw.developStage).trim()}（须为 ${DEVELOP_STAGE_OPTIONS.join(' / ')}）`,
      status: 422,
    };
  }
  const out = { id, name, role };
  for (const key of MEMBER_FIELDS) {
    if (key === 'id' || key === 'name' || key === 'role') continue;
    if (raw[key] !== undefined) out[key] = raw[key];
  }
  if (!out.studentId) out.studentId = existing?.studentId || id;
  out.branchId = branchId;
  return { row: out, base: existing };
}
