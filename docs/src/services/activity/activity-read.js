// role: [工程师]+[AI]
// services/activity/activity-read.js — 活动主读口（S4 批次 676 自 activity.js 切出）
// 边界：只做「mockDB 优先 ＋ init 态空态」读判定；不含任何写口。调用方仍从 activity.js 取（再导出不变）。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { getDataSource } from '../../data/data-adapter.js?v=20261120a';
import { ACTIVITIES } from '../../data/mock/index.js?v=20261120a';
import { isInitStateActive } from '../core/init-reset.js?v=20261120a'; // C2 修复（2026-09-08）：init 态跳过演示种子兜底

/** 读取全部活动（同步接口，供 UI 层使用） */
export function loadActivities() {
  if (mockDB.activities.length > 0) return [...mockDB.activities];
  // Task 3（2026-10-26）：api 形态禁止 mock 回退——空库就是空态（页面显式渲染空态），
  // 不得把演示种子带回真实界面，更不得经 persist() 写进服务器。
  if (getDataSource() === 'api') return [];
  // C2 修复（2026-09-08）：mockDB 空 且处于 init 态 = 合法的空支部态（loadDB 已完成、
  // 业务域被清空），不得回退演示种子——否则 UI 主读口会把 demo 活动带回，init≈demo 依旧存在。
  // 无 init 哨兵（demo/正常演示态）保持原回退（未加载/首屏早期给演示数据）。
  return isInitStateActive() ? [] : [...ACTIVITIES];
}

/** 按 ID 查找活动 */
export function findActivityById(id) {
  if (!id) return null;
  const list = loadActivities();
  return list.find(a => a.id === id) || null;
}
