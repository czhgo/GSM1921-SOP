// role: [工程师]+[AI]
// data-adapter-aux.js — 语义域装载 / 工作组首页辅助装载 / 只读演示判据（S4 批次 672 自 data-adapter.js 切出）
// 边界：只读服务端适配器取数并回填 mockDB；不持有快照状态、不发快照请求。

import { BRANCH_COMMISSION_ROLES, PARTY_STAFF_ROLE, DASHBOARD_LIMITS } from '../core/domain/constants.js?v=20261120a';
import { isTaskforceActiveStatus } from '../core/domain/domain.js?v=20261120a';
import { DEMO_READONLY } from '../core/config/deploy.js?v=20261120a';
import { getAdapter, getDataSource, getRecordRowVersions } from './data-adapter-state.js?v=20261120a';

/**
 * 党委账号是否「未选支部」（本轮无支部写范围）。
 * 服务端 `snapshotScopeDeny` 对无支部的党委写口一律 403（批次 498 裁定，不回落 br-b1）⇒
 * 客户端也就不该发这次快照：业务写走语义端点，缓存等选支后由读口刷新。
 */
export function isPartyStaffWithoutBranch() {
  try {
    const raw = localStorage.getItem('gsm1921-login-user');
    const role = raw ? JSON.parse(raw)?.role : null;
    if (!PARTY_STAFF_ROLE.includes(role)) return false;
    return !new URLSearchParams(window.location.search).get('branchId');
  } catch (_) {
    return false;
  }
}

/**
 * 授权审计留痕的读权限：支委层 ∪ 党委（与服务端 `GET /auth-audit` 同门）。
 * 读登录痕迹里的角色即可，不引 AuthStore（本文件不静态引业务服务，防环依赖）。
 */
export function canReadAuthAudit() {
  try {
    const raw = localStorage.getItem('gsm1921-login-user');
    const role = raw ? JSON.parse(raw)?.role : null;
    return !!role && (BRANCH_COMMISSION_ROLES.includes(role) || PARTY_STAFF_ROLE.includes(role));
  } catch (_) {
    return false;
  }
}

/**
 * T1（2026-09-23 批次 163）：三个**语义端点域**的 init 拉取（handoffs / 成员变更确认 / milestones）
 * 及申诉队列 / 反馈未读 / 授权审计等无快照对源的域。
 * 失败语义：**逐域独立兜底、不抛**（拉取失败保留本地既有值，不阻断 init 主流程）。
 * @param {Object} mockDB 缓存对象（`core/domain/domain.js::mockDB`）
 */
export async function loadAuxCollections(mockDB) {
  const adapter = getAdapter();
  const recordRowVersions = getRecordRowVersions();
  const pull = async (group, key, fallback, method = 'list') => {
    try {
      const service = group.split('.').reduce((value, part) => value?.[part], adapter);
      if (!service || typeof service[method] !== 'function') return;
      const rows = await service[method]();
      if (Array.isArray(rows)) { mockDB[key] = rows; recordRowVersions?.(key, rows); } // 批次 564 Task 17：语义域同样登记行版本
    } catch (e) {
      console.warn(`[DataAdapter] init: ${group} 拉取失败，保留本地值：`, e);
    }
    if (mockDB[key] === undefined) mockDB[key] = fallback;
  };
  await pull('handoffs', 'handoffs', []); await pull('attendanceAppeals', 'attendanceAppeals', []);
  await pull('memberConfirmations', 'pendingMemberConfirmations', []); await pull('inspectionAppeals', 'inspectionAppeals', []);
  await pull('milestones', 'milestones', []); await pull('issueUnread', 'issueUnread', []);
  // 授权审计留痕只对支委层 / 党委可读（服务端 `GET /auth-audit` 同一道门，见 semantic-routes.js）。
  // 2026-10-21 批次 500：按角色跳过——否则组长 / 成员 / 访客每开一页都吃一次 403，
  // 真机普查把它记成「未捕获脚本错误」，连带同屏的成功提示被当成静默失败。
  if (canReadAuthAudit()) await pull('authAudit', 'authAudit', []);
  else if (mockDB.authAudit === undefined) mockDB.authAudit = [];
  await pull('workgroups', 'workgroups', []);
  await pull('workgroups.members', 'workgroupMembers', []);
  await pull('workgroups.grants', 'workgroupGrants', [], 'listMine');
  await pull('attendanceRosters', 'attendanceRosters', []); await loadWorkgroupAux(mockDB);
}

/**
 * R9 Task 4.4：装载工作组的任务与产出（首屏一次批量）。
 * 服务端只有 `GET /workgroups/:id/tasks|outputs`（按组读口）⇒ 按已装载的工作组批量拉；
 * 全部成功才在缓存标记 `workgroupAuxLoaded`——首页据此区分「无任务（0/—）」与「尚未装载（加载中）」。
 * @param {Object} mockDB
 */
export async function loadWorkgroupAux(mockDB) {
  const adapter = getAdapter();
  // D10：与首页 `components/dashboard/taskforce-list.js` **完全一致**的过滤 / 排序 / 上限：
  //   ① 状态只取 active / recruiting（isTaskforceActiveStatus）；
  //   ② 活动工作组要排除「活动已归档 / 已取消」（状态是建组时投影，业务记录才是真相）；
  //   ③ 按 createdAt 倒序、同名按名称升序；
  //   ④ 两类各前 3。原实现用 `!isWorkgroupClosed` 会预载首页根本不显示的组，
  //   导致首页显示「任务 加载中」而预载结果落不到它 → 永久加载中。
  const activitiesById = new Map((mockDB.activities || []).map((row) => [row.id, row]));
  const active = (Array.isArray(mockDB.workgroups) ? mockDB.workgroups : [])
    .filter((group) => group && group.id && isTaskforceActiveStatus(group.status))
    .filter((group) => {
      if (group.kind !== 'activity') return true;
      const source = activitiesById.get(group.sourceId);
      return !!source && !source.archived && source.status !== 'cancelled';
    })
    .slice()
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
      || String(a.name || '').localeCompare(String(b.name || '')));
  // 只拉首页可见组（每类前 N，N = DASHBOARD_LIMITS.groupPreview，与 taskforce-list.js 同口径）——
  //   不为整库工作组逐组发请求；未拉到的组在首页显示「加载中」，不冒充「无任务」。
  const visible = [
    ...active.filter((group) => group.kind === 'activity').slice(0, DASHBOARD_LIMITS.groupPreview),
    ...active.filter((group) => group.kind === 'taskforce').slice(0, DASHBOARD_LIMITS.groupPreview),
  ];
  if (visible.length === 0) {
    mockDB.workgroupTasks = Array.isArray(mockDB.workgroupTasks) ? mockDB.workgroupTasks : [];
    mockDB.workgroupOutputs = Array.isArray(mockDB.workgroupOutputs) ? mockDB.workgroupOutputs : [];
    mockDB.workgroupAuxLoaded = { tasks: [], outputs: [] };
    return;
  }
  const requests = visible.flatMap((group) => ([
    Promise.resolve()
      .then(() => adapter.workgroups?.tasks?.list?.(group.id))
      .then((rows) => ({ kind: 'tasks', groupId: group.id, rows }))
      .catch((e) => { console.warn(`[DataAdapter] init: ${group.id} 任务装载失败（首页显示加载中）：`, e); return null; }),
    Promise.resolve()
      .then(() => adapter.workgroups?.outputs?.list?.(group.id))
      .then((rows) => ({ kind: 'outputs', groupId: group.id, rows }))
      .catch((e) => { console.warn(`[DataAdapter] init: ${group.id} 产出装载失败（首页显示加载中）：`, e); return null; }),
  ]));
  const results = await Promise.all(requests);
  const tasks = [];
  const outputs = [];
  const loaded = { tasks: [], outputs: [] };
  for (const result of results) {
    if (!result || !Array.isArray(result.rows)) continue;
    if (result.kind === 'tasks') { tasks.push(...result.rows); loaded.tasks.push(result.groupId); }
    else { outputs.push(...result.rows); loaded.outputs.push(result.groupId); }
  }
  if (tasks.length || !Array.isArray(mockDB.workgroupTasks)) mockDB.workgroupTasks = tasks;
  if (outputs.length || !Array.isArray(mockDB.workgroupOutputs)) mockDB.workgroupOutputs = outputs;
  mockDB.workgroupAuxLoaded = loaded;
}

// ── 演示形态只读（2026-09-28 支书裁定）：单一判据 + 提示文案单一源 ──────────────
// 口径：`core/config/deploy.js::DEMO_READONLY`（唯一逃逸门＝环境变量 `DEMO_READONLY=0`）**且**数据源是 mock。
/** 只读演示的提示文案（单一源；成功提示侧与各写口复用同一句） */
export const DEMO_READONLY_MESSAGE = '当前为浏览模式：数据不会保存到本机，请登录后使用服务器数据。';

/**
 * 是否处于「只读演示」形态（**唯一判据**，测试与运维据此断言）。
 * @returns {boolean} true = mock（无 API 会话）且 `DEMO_READONLY` 未放行 ⇒ 写操作应被拒绝
 */
export function isDemoReadOnly() {
  return DEMO_READONLY === true && getDataSource() === 'mock';
}

/** 只读演示的提示文案（供 UI 侧构造可读提示，避免各处自写一句） */
export function demoReadOnlyMessage() {
  return DEMO_READONLY_MESSAGE;
}
