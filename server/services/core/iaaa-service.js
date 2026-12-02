// role: [工程师]+[AI]
// server/services/core/iaaa-service.js —— IAAA 适配器与入站审批留痕
// 2026-12-02 批次 692：从 `routes/iaaa.js` 原样切出（路由只留端点）。

import { randomUUID } from 'node:crypto';
import { SECRETARY_AND_DEPUTY_ROLES, ORG_COMMISSIONER_ROLES, PARTY_STAFF_ROLE } from '../../../docs/src/core/domain/constants.js';
import { today as todayLocal } from '../reporting.js';

export const MOCK = process.env.IAAA_MOCK === '1';
export const AUTH_URL = process.env.IAAA_AUTH_URL || 'https://iaaa.pku.edu.cn/iaaa/oauth.jsp';   // 授权页（公开实证）
export const VERIFY_URL = process.env.IAAA_VERIFY_URL || 'https://iaaa.pku.edu.cn/iaaa/oauthlogin.do'; // 换学号/姓名（⚠ 待技术文档确认）
export const APP_ID = process.env.IAAA_APP_ID || '';
export const APP_NAME = process.env.IAAA_APP_NAME || '党支部管理系统';
export const REDIRECT_URI = process.env.IAAA_REDIRECT_URI || '';

export const listUsers = (db) => db.prepare('SELECT data FROM users').all().map((r) => JSON.parse(r.data));
export const putUser = (db, u) => db.prepare('INSERT OR REPLACE INTO users (id, data) VALUES (?, ?)').run(u.id, JSON.stringify(u));
export const findById = (db, id) => { const r = db.prepare('SELECT data FROM users WHERE id = ?').get(String(id)); return r ? JSON.parse(r.data) : null; };
export const findByStudentId = (db, sid) => listUsers(db).find((u) => String(u.studentId) === String(sid)) || null;
export const branchExists = (db, id) => !!db.prepare('SELECT id FROM branches WHERE id = ?').get(String(id));

/** 入站审批留痕（形状＝`semantic-routes.js::AUTH_AUDIT_KEYS` 的单一源；不另造第二套形状） */
export function audit(db, { targetPersonId, branchId, actorId, action }) {
  const row = {
    id: `auth-${randomUUID().slice(0, 8)}`,
    branchId: String(branchId),
    targetPersonId: String(targetPersonId),
    role: 'participant',            // 入站者按成员（participant）归入支部
    scopeRef: String(branchId),     // 「归入哪个支部」
    authorizedBy: actorId ? String(actorId) : null,
    authorizedAt: todayLocal(),
    action,                         // 'join-approve' / 'join-reject'
  };
  db.prepare('INSERT OR REPLACE INTO auth_audit (id, data) VALUES (?, ?)').run(row.id, JSON.stringify(row));
  return row;
}

/**
 * **IAAA 适配器**：拿凭证换「学号 ＋ 姓名」。
 * ⚠ 真实解析待计算中心接口文档确认；此处同时兼容 JSON（`{success,userName,name}`）与 XML 两种返回。
 */
export async function _verifyWithIaaa(token) {
  if (MOCK) return { studentId: String(token), name: process.env.IAAA_MOCK_NAME || '（IAAA 测试用户）' };
  if (!VERIFY_URL) throw new Error('未配置 IAAA_VERIFY_URL');
  const url = `${VERIFY_URL}?appid=${encodeURIComponent(APP_ID)}&token=${encodeURIComponent(token)}`
    + (REDIRECT_URI ? `&redirUrl=${encodeURIComponent(REDIRECT_URI)}` : '');
  const r = await fetch(url);
  const text = await r.text();
  let studentId = '', name = '';
  try {
    const j = JSON.parse(text);
    if (j.success === false) throw new Error(j.msg || j.error || 'IAAA 校验失败');
    // ← 可能要改：以下字段名按「常见形态」兼容；若《技术文档》里的字段名不同，**只改这两行**
    studentId = j.userName || j.userid || j.userId || j.studentId || '';
    name = j.name || j.trueName || j.realName || '';
  } catch (e) {
    if (e && e.message && !/Unexpected|JSON/.test(e.message)) throw e;
    const pick = (tag) => (text.match(new RegExp(`<${tag}>([^<]*)</${tag}>`)) || [])[1] || '';
    studentId = pick('userName') || pick('userid');
    name = pick('name') || pick('trueName');
  }
  if (!studentId) throw new Error('IAAA 未返回学号（解析口径待《技术文档》确认；原始返回前 200 字：'
    + text.slice(0, 200) + '）');
  return { studentId: String(studentId), name: name || String(studentId) };
}

/** 门：支书 / 副支书 / 组织委员（与「成员流动登记」同口径，不新造角色口径） */
export const canConfirm = (actor) => !!actor && (
  SECRETARY_AND_DEPUTY_ROLES.includes(actor.role)
  || ORG_COMMISSIONER_ROLES.includes(actor.role)
  || PARTY_STAFF_ROLE.includes(actor.role));
