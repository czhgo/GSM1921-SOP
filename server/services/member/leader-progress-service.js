// role: [工程师]+[AI]
// server/services/member/leader-progress-service.js —— 组长进展汇总的 SQL 预筛工具
// 2026-12-02 批次 692：从 `routes/leader-progress.js` 原样切出。

export const PERSON_IDS_MAX = 200;
const MAX_PARAMS = 500;

export const placeholders = (n) => new Array(n).fill('?').join(', ');

export function chunksFor(values, columns) {
  const size = Math.max(1, Math.floor(MAX_PARAMS / columns.length));
  const out = [];
  for (let i = 0; i < values.length; i += size) out.push(values.slice(i, i + size));
  return out;
}

export function rowsMatching(db, table, columns, values) {
  if (!values.length) return [];
  const keyed = [];
  for (const chunk of chunksFor(values, columns)) {
    const where = columns.map((column) => `${column} IN (${placeholders(chunk.length)})`).join(' OR ');
    const sql = `SELECT rowid AS rid, data FROM ${table} WHERE ${where} ORDER BY rowid`;
    const params = columns.flatMap(() => chunk);
    for (const row of db.prepare(sql).all(...params)) keyed.push(row);
  }
  keyed.sort((a, b) => a.rid - b.rid);
  return keyed.map((row) => JSON.parse(row.data));
}

export const usersByIds = (db, personIds) => new Map(
  rowsMatching(db, 'users', ['id'], personIds).map((user) => [user.id, user]),
);
