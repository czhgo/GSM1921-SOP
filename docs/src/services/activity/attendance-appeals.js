// role: [工程师]+[AI]
// services/activity/attendance-appeals.js — 出勤申诉与「打回」回退态（S4 批次 677 自 attendance.js 切出）
// 边界：只承担申诉队列读写与打回 / 重新确认写口；考勤整表存取在 attendance-store.js。

import { mockDB, AttendanceStatus } from '../../core/domain/domain.js?v=20261120a';
import { getDataSource, getAdapter } from '../../data/data-adapter.js?v=20261120a';
import { generateId } from '../../core/base/id.js?v=20261120a';
import { trackWrite } from '../../core/session/pending-writes.js?v=20261120a';
import { loadAttendanceRecords, saveAttendanceRecords } from './attendance-store.js?v=20261120a';

// ════════════════════════════════════════════════════════════════
//  出勤申诉与「打回」回退态（SOP-B-42 / `D-456`，2026-09-18 批次 85）
// ════════════════════════════════════════════════════════════════
// 制度原文（纪检委员工作流程指南 §1.1）：「确认后数据锁定……如需更正，由纪检委员打回，
//   交活动组织方重新确认，修改痕迹留存。同学反映『出勤了但没记上』时，纪检委员先调查核实，
//   确属漏记的按打回处理。」`D-456`：**打回是「打包确认」里的例外处理路径**。
// 落成：
//   · 申诉队列 = `mockDB.attendanceAppeals`（内存读链）＋ 双形态持久（2026-09-24 批次 169 收口）：
//       - mock 形态：自管 localStorage 键 `gsm1921-attendance-appeals`（`gsm1921-` 前缀 →
//         `?reset=demo` 自动清理；做法同 services/member/member-confirmation.js 的自管键；原路径不变）；
//       - api 形态：服务端表 `attendance_appeals`（端点 `GET/POST/PATCH /api/v1/attendance-appeals`，
//         见 server/routes/resources.js 末「申诉队列」段），`init()` 拉取填 `mockDB.attendanceAppeals`
//         ⇒ **清本机缓存不丢队列**；写在 api 形态同发端点（fire-and-forget，本地已记、下次 init 以服务端为准）。
//   · 「打回」的**回退态**落在考勤记录本体上（`returnedBy / returnedAt / returnReason`）：
//     记录回到「待确认」，且打回留痕**可见**（不再只藏 updatedBy/updatedAt）。
export const ATTENDANCE_APPEALS_KEY = 'gsm1921-attendance-appeals';

/** 是否 api 形态（申诉队列以服务端表为权威） */
function isApiForm() {
  try { return getDataSource() === 'api'; } catch (_) { return false; }
}

/** api 形态：把一次申诉写同步到服务端（R3-P1（F-09）：登记 pending-writes，失败让调用方感知） */
function syncAppealToServer(fn, what) {
  if (!isApiForm()) return;
  try {
    const call = fn(getAdapter());
    if (call && typeof call.then === 'function') {
      trackWrite(call).catch((e) => console.warn(`[AttendanceAppeal] api 形态${what}落服务端失败（本地已记，下次 init 以服务端为准）：`, e));
    }
  } catch (e) {
    console.warn(`[AttendanceAppeal] api 形态${what}落服务端失败（本地已记，下次 init 以服务端为准）：`, e);
    trackWrite(Promise.reject(e));
  }
}

/** 读取出勤申诉队列（api 形态读 init 拉取的服务端缓存；mock 形态读本地键；不可用 / 损坏 → []） */
export function loadAttendanceAppeals() {
  if (Array.isArray(mockDB.attendanceAppeals)) return [...mockDB.attendanceAppeals];
  try {
    if (typeof localStorage === 'undefined') return [];
    const arr = JSON.parse(localStorage.getItem(ATTENDANCE_APPEALS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (_) { return []; }
}

function saveAttendanceAppeals(list) {
  mockDB.attendanceAppeals = [...list]; // 内存读链（两形态同源）
  if (isApiForm()) return;             // api 形态：不落本机（服务端表为权威）
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(ATTENDANCE_APPEALS_KEY, JSON.stringify(list));
  } catch (_) { /* 存储不可用：不阻塞流程 */ }
}

/**
 * 提交出勤申诉（成员侧「我参加了但没记上」）。
 * 同人同活动已有未处理（pending）申诉 → 不重复登记。
 * @param {{personId:string, activityId:string, note?:string}} params
 * @returns {{ok:boolean, reason?:string}}
 */
export function createAttendanceAppeal({ personId, activityId, note } = {}) {
  if (!personId || !activityId) return { ok: false, reason: '缺少活动或申诉人' };
  const all = loadAttendanceAppeals();
  if (all.some(a => a.personId === personId && a.activityId === activityId && a.status === 'pending')) {
    return { ok: false, reason: 'already' };
  }
  all.push({
    id: generateId('appeal'),
    personId,
    activityId,
    note: String(note || '').trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  saveAttendanceAppeals(all);
  // api 形态：同发服务端入队端点（本地已乐观入队；服务端在下一次 init 成为权威）
  syncAppealToServer(a => (a.attendanceAppeals ? a.attendanceAppeals.create(all[all.length - 1]) : null), '申诉提交');
  return { ok: true };
}

/**
 * 关闭申诉（纪检核实后：不属实 / 已另行处理）——留痕可见。
 * @param {string} appealId
 * @param {{by?:string, note?:string, status?:string}} [opts]
 */
export function closeAttendanceAppeal(appealId, { by, note, status = 'closed' } = {}) {
  const all = loadAttendanceAppeals();
  const it = all.find(a => a.id === appealId);
  if (!it) return { ok: false };
  it.status = status;
  it.decidedBy = by || null;
  it.decidedAt = new Date().toISOString();
  if (note) it.decisionNote = String(note);
  saveAttendanceAppeals(all);
  syncAppealToServer(a => (a.attendanceAppeals ? a.attendanceAppeals.patch(appealId, { status, note: note || '' }) : null), '申诉关闭');
  return { ok: true };
}

/**
 * 纪检核实属实 → 打回，交活动组织方确认（`D-456`）。
 * ① 申诉置 `returned`（留痕：谁在何时打回、打回说明）；
 * ② 若该人该场**已有考勤记录**，记录一并置回退态（清确认人 + 写 returnedBy/returnedAt/returnReason）
 *    ——回到「待确认」，由组织者重新确认或更正，修改痕迹留存。
 * @returns {{ok:boolean, hadRecord:boolean}}
 */
export function returnAttendanceAppeal(appealId, { by, note } = {}) {
  const all = loadAttendanceAppeals();
  const it = all.find(a => a.id === appealId);
  if (!it || it.status !== 'pending') return { ok: false, hadRecord: false };
  const at = new Date().toISOString();
  it.status = 'returned';
  it.returnedBy = by || null;
  it.returnedAt = at;
  it.returnNote = String(note || '').trim();
  saveAttendanceAppeals(all);
  syncAppealToServer(a => (a.attendanceAppeals ? a.attendanceAppeals.patch(appealId, { status: 'returned', note: it.returnNote }) : null), '申诉打回');
  const records = loadAttendanceRecords();
  const rec = records.find(r => r.personId === it.personId && r.activityId === it.activityId);
  if (rec) {
    rec.returnedBy = by || null;
    rec.returnedAt = at;
    rec.returnReason = it.returnNote || '出勤申诉核实';
    delete rec.recordedBy;
    delete rec.recordedAt;
    delete rec.confirmed;
    delete rec.confirmedBy;
    delete rec.confirmedAt;
    saveAttendanceRecords(records);
  }
  return { ok: true, hadRecord: !!rec };
}

/**
 * 对单个考勤记录打回（纪检「打包确认」的例外路径）：清确认人 + 写打回留痕 → 回到「待确认」。
 * @returns {{ok:boolean}}
 */
export function returnAttendanceRecord(recordId, { by, note } = {}) {
  const records = loadAttendanceRecords();
  const rec = records.find(r => r.id === recordId);
  if (!rec) return { ok: false };
  rec.returnedBy = by || null;
  rec.returnedAt = new Date().toISOString();
  rec.returnReason = String(note || '').trim() || '纪检打回';
  delete rec.recordedBy;
  delete rec.recordedAt;
  delete rec.confirmed;
  delete rec.confirmedBy;
  delete rec.confirmedAt;
  saveAttendanceRecords(records);
  return { ok: true };
}

/** 组织者确认的公共写口（改状态 + 清打回痕 + 回「待确认」；异常仍待纪检复核，出勤/已补由源头审校自动确认） */
function applyOrganizerReconfirmation(rec, records, { actorId, status, absenceReason } = {}) {
  if (status) rec.status = status;
  if (rec.status === AttendanceStatus.PRESENT || rec.status === AttendanceStatus.MADE_UP) {
    delete rec.absenceReason;
    delete rec.onlineAttend;
  } else if (absenceReason) {
    rec.absenceReason = absenceReason;
  }
  delete rec.returnedBy;
  delete rec.returnedAt;
  delete rec.returnReason;
  rec.submittedBy = actorId || rec.submittedBy;
  delete rec.recordedBy;
  delete rec.recordedAt;
  delete rec.confirmed;
  delete rec.confirmedBy;
  delete rec.confirmedAt;
  saveAttendanceRecords(records);
  return { ok: true };
}

/**
 * 组织者重新确认（打回后可恢复的另一半）：把回退态记录改成组织者认定的状态、清打回痕、回「待确认」。
 * @param {string} recordId
 * @param {{actorId:string, status?:string, absenceReason?:string}} opts
 */
export function reconfirmReturnedRecord(recordId, { actorId, status, absenceReason } = {}) {
  const records = loadAttendanceRecords();
  const rec = records.find(r => r.id === recordId);
  if (!rec) return { ok: false };
  return applyOrganizerReconfirmation(rec, records, { actorId, status, absenceReason });
}

/**
 * 组织者对「出勤申诉」的确认（打回后闭环）：按核实结论写入/更正该场该人的考勤（组织者口径），并关闭申诉。
 * @param {{appealId:string, actorId:string, status?:string, absenceReason?:string, note?:string}} params
 */
export function resolveAttendanceAppeal({ appealId, actorId, status, absenceReason, note } = {}) {
  const all = loadAttendanceAppeals();
  const it = all.find(a => a.id === appealId);
  if (!it) return { ok: false };
  const records = loadAttendanceRecords();
  const rec = records.find(r => r.personId === it.personId && r.activityId === it.activityId);
  if (rec) {
    applyOrganizerReconfirmation(rec, records, { actorId, status, absenceReason });
  } else {
    const next = {
      id: generateId('att'),
      personId: it.personId,
      activityId: it.activityId,
      status: status || AttendanceStatus.PRESENT,
      submittedBy: actorId,
      recordedBy: null,
      overdue: false,
    };
    if (next.status !== AttendanceStatus.PRESENT && next.status !== AttendanceStatus.MADE_UP) {
      next.absenceReason = absenceReason || 'other';
    }
    records.push(next);
    saveAttendanceRecords(records);
  }
  it.status = 'closed';
  it.decidedBy = actorId || null;
  it.decidedAt = new Date().toISOString();
  if (note) it.decisionNote = String(note);
  saveAttendanceAppeals(all);
  syncAppealToServer(a => (a.attendanceAppeals ? a.attendanceAppeals.patch(appealId, { status: 'closed', note: note || '' }) : null), '申诉确认闭环');
  return { ok: true };
}
