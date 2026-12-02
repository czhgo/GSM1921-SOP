// role: [工程师]+[AI]
// server/services/member/member-route-helpers.js —— 成员域角色集 / 表原语 / 支部参数
// 2026-12-02 批次 692：从 `routes/member.js` 原样切出。

import { ORG_COMMISSIONER_ROLES as ORG_COMMISSIONER_ROLE_KEYS, MEMBER_FLOW_ROLES as MEMBER_FLOW_ROLE_KEYS } from '../../../docs/src/core/domain/constants.js';

export const ORG_COMMISSIONER_ROLES = new Set(ORG_COMMISSIONER_ROLE_KEYS);
export const MEMBER_FLOW_ROLES = new Set(MEMBER_FLOW_ROLE_KEYS);

export function listTable(db, table) {
  return db.prepare(`SELECT data FROM ${table}`).all().map((r) => JSON.parse(r.data));
}

export function getRow(db, table, id) {
  const row = db.prepare(`SELECT data FROM ${table} WHERE id = ?`).get(id);
  return row ? JSON.parse(row.data) : null;
}

export function writeRow(db, table, row) {
  db.prepare(`INSERT OR REPLACE INTO ${table} (id, data) VALUES (?, ?)`).run(row.id, JSON.stringify(row));
}

/** 支部可调参数：积极分子 → 发展对象最短考察月数（缺省 12；0＝不设期限） */
export function policyActivistMinMonths(db, branchId) {
  try {
    const row = db.prepare('SELECT data FROM branches WHERE id = ?').get(branchId);
    const cfg = row ? JSON.parse(row.data).config : null;
    const v = cfg && cfg.policyOverrides && cfg.policyOverrides.member
      && cfg.policyOverrides.member.activistMinMonths;
    return (Number.isInteger(v) && v >= 0 && v <= 60) ? v : 12;
  } catch (_) { return 12; }
}
