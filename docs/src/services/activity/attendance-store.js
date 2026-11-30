// role: [工程师]+[AI]
// services/activity/attendance-store.js — 考勤记录存取（S4 批次 677 自 attendance.js 切出）
// 边界：只做读口与整表写回（mockDB 优先 ＋ api 空态 ＋ init 态不回落种子）；业务判定仍在 attendance.js。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { persist, getDataSource } from '../../data/data-adapter.js?v=20261120a';
import { bumpToken } from '../../core/base/version-token.js?v=20261120a'; // P0 域缓存失效（spec §二.3）
import { ATTENDANCE_RECORDS } from '../../data/mock/index.js?v=20261120a';
import { isInitStateActive } from '../core/init-reset.js?v=20261120a'; // C2 修复（2026-09-08）：init 态空态不回退演示种子
import { loadActivities } from './activity-read.js?v=20261120a';

export function loadAttendanceRecords() {
  if (mockDB.attendances.length > 0) return [...mockDB.attendances];
  // Task 3（2026-10-26）：api 形态禁止 mock 回退——空库显示空态，不返回演示种子。
  if (getDataSource() === 'api') return [];
  // C2 修复（2026-09-08）：init 态下 mockDB 空 = 合法空支部态，不回退演示种子（同 loadActivities）。
  return isInitStateActive() ? [] : [...ATTENDANCE_RECORDS];
}

/**
 * 读取活跃活动的考勤记录（2026-08-08 归档闭环）
 * 已归档活动的考勤随活动退出工作区展示。
 * ⚠️ 写流程（确认考勤等读取→修改→整表写回）必须使用 loadAttendanceRecords 原始版，
 *    否则整表写回会丢失已归档活动的考勤记录。
 */
export function loadActiveAttendanceRecords() {
  const activeIds = new Set(loadActivities().filter(a => !a.archived).map(a => a.id));
  return loadAttendanceRecords().filter(r => activeIds.has(r.activityId));
}

/** 读取活动创建时冻结的应到名单；矩阵需要用它区分“应到未录”和“不适用”。 */
export function loadAttendanceRosterSnapshots() {
  return Array.isArray(mockDB.attendanceRosters) ? [...mockDB.attendanceRosters] : [];
}

export function saveAttendanceRecords(records) {
  mockDB.attendances = [...records];
  bumpToken('attendance'); // P0：考勤写口统一 bump（纪检确认/组织者上传/纪检录入等均经本函数落库）
  persist();
}
