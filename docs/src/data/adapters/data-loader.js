// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  data-loader.js — 数据加载统一入口
// ════════════════════════════════════════════════════════════════

import { BranchService } from '../../services/core/runtime.js?v=20261120a';
import { getAppState, setState, STATE } from '../../core/base/state.js?v=20261120a';
import { notifyDataLoaded } from '.././data-adapter.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
// 待批活动的可见性单一源（2026-09-22 批次 151 · 支书裁定「只支委层可见」）：`state.activities` 是仪表盘与各
// 工作台 tab 的主读口 ⇒ 在本口按查看者角色收窄一次，覆盖首页活动日历/列表、成员台「活动动态」等全部消费点。
import { filterActivitiesForViewer } from '../../services/core/visibility.js?v=20261120a';

/**
 * 将 mock ACTIVITIES 映射为带完整字段的 fallback 数据
 * 8 个 workspace entry 中完全相同的映射逻辑（模块内兜底用，非对外 API）
 */
function fallbackMapActivities(activities) {
  return activities.map(a => ({
    ...a,
    visibility: 'branch',
    // R2-12：装载兜底不得伪造操作人（原 `|| 'u_exec'` 会把活动记到不存在的账号）；
    // 有组织者则沿用其 personId，缺失保持 null，读侧显示「—」。
    // R2-13：executor/supervisor 已从活动模型下线，兜底映射不再生成这两个字段。
    createdBy: a.createdBy || a.organizer || null,
    createdAt: a.createdAt || a.date || new Date().toISOString(),
  }));
}

/**
 * Workspace 角色页的标准数据加载流程
 *
 * 封装 9 个 workspace entry 中重复的 IIFE 模式：
 *   1. BranchService.loadDB() + 可选 Store.init()
 *   2. setState(LOADING)
 *   3. BranchService.listActivities() + 可选额外并行加载
 *   4. setState(IDLE) 或 fallback
 *
 * @param {Object} opts
 * @param {string} opts.role            — 角色键名
 * @param {string} [opts.selectedRole]  — selectedRole 值（默认同 role，visitor 传 null）
 * @param {Function[]} [opts.storeInits] — Store 初始化函数数组，如 [() => TaskForceRecordStore.init()]
 * @param {Function} [opts.fallbackData] — fallback 数据源函数，如 () => ACTIVITIES；省略则失败时设 ERROR
 * @param {Function[]} [opts.extraLoads] — 额外并行加载函数数组，如 [() => BranchService.listTasks()]
 * @param {string} [opts.logTag]        — 日志标签，如 'ws-secretary'
 */
export async function loadWorkspaceData({
  role,
  selectedRole,
  storeInits = [],
  fallbackData,
  extraLoads = [],
  activeModule = 'workspace',
  logTag = 'workspace',
}) {
  // Step 1: loadDB + Store.init
  // 2026-10-26 Task 2.2：工作台壳已先调过一次；此处由 mock-adapter 的页面级幂等锁复用
  //   （重复调用直接返回，不再重读 localStorage / 重跑种子修复与派生）。
  try {
    if (typeof BranchService.loadDB === 'function') BranchService.loadDB();
    storeInits.forEach(fn => fn());
  } catch (e) {
    console.warn(`[${logTag}] loadDB error`, e);
  }
  // 数据加载完成广播（2026-08-05）：loadDB 恢复持久化数据后派发，
  // 让 header 角标等"加载早期渲染的快照"据实刷新（角标竞态修复），
  // 所有页面共用 loadWorkspaceData，此单点覆盖全部入口。
  notifyDataLoaded();

  // Step 2: setState LOADING
  // U3（2026-09-07）：LOADING 帧保留广播——真异步跨帧时首页/壳层用它渲染骨架占位；
  // IDLE 若同帧立即就绪则由 state.js rAF 合并只广播最终态一次（首帧双渲染去重，
  // 配合 main-entry.js:55-59 与 workspace-shell renderUI 的 LOADING 守卫，不再空数据先渲一遍）。
  setState({
    domain: 'activity',
    role,
    activeModule,
    status: STATE.LOADING,
    selectedRole: selectedRole !== undefined ? selectedRole : role,
  });

  // Step 3: listActivities + extraLoads
  try {
    const loads = [BranchService.listActivities(), ...extraLoads.map(fn => fn())];
    const results = await Promise.all(loads);
    const activities = results[0];

    const stateUpdate = { status: STATE.IDLE, activities: filterActivitiesForViewer(activities, AuthStore.getCurrentUser()?.role) };
    // 额外加载的结果依次放入 state
    if (results.length > 1) {
      stateUpdate.tasks = results[1];
    }
    setState(stateUpdate);
  } catch (err) {
    console.warn(`[${logTag}] load failed`, err);
    if (fallbackData) {
      setState({ status: STATE.IDLE, activities: fallbackMapActivities(filterActivitiesForViewer(fallbackData(), AuthStore.getCurrentUser()?.role)) });
    } else {
      setState({ status: STATE.ERROR, error: err });
    }
  }
}
