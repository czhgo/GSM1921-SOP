// role: [工程师]+[AI]
// services/activity/taskforce-storage.js — 专班记录存取（mockDB 持久化）与治理判定（S4 批次 675 自 taskforce.js 切出）
// 边界：只做存取与「解散是否经支委会通过」的纯判定；不持有业务状态、不产 UI。

import {
  mockDB, TaskforceStatus, TASK_TERMINAL_STATUSES, OUTPUT_TERMINAL_STATUSES,
} from '../../core/domain/domain.js?v=20261120a';
import { persist } from '../../data/data-adapter.js?v=20261120a';
import { bumpToken } from '../../core/base/version-token.js?v=20261120a'; // P0 域缓存失效（spec §二.3）

/** mock 档的结项门：工作组任务与产出全部进入终态（缺工作组时按空集合放行，保持既有语义） */
export function mockTaskforceClosureReady(taskforce) {
  const workgroupId = taskforce?.workgroupId || `wg-taskforce-${taskforce?.id}`;
  const tasks = (Array.isArray(mockDB.workgroupTasks) ? mockDB.workgroupTasks : [])
    .filter((task) => task.workgroupId === workgroupId);
  const outputs = (Array.isArray(mockDB.workgroupOutputs) ? mockDB.workgroupOutputs : [])
    .filter((output) => output.workgroupId === workgroupId);
  return tasks.length > 0
    && tasks.every((task) => TASK_TERMINAL_STATUSES.includes(task.status))
    && outputs.every((output) => OUTPUT_TERMINAL_STATUSES.includes(output.status));
}

/** 是否为「经支委会表决通过后的解散」（须追加一条 kind=dissolve / approved 的决定留痕） */
export function isApprovedDissolution(current, updated) {
  const previousDecisions = Array.isArray(current?.committeeDecision) ? current.committeeDecision : [];
  const nextDecisions = Array.isArray(updated?.committeeDecision) ? updated.committeeDecision : [];
  const decision = nextDecisions.at(-1);
  return current?.status === TaskforceStatus.ACTIVE
    && current.committeeRequest?.kind === 'dissolve'
    && current.committeeRequest?.status === 'pending'
    && updated?.status === TaskforceStatus.DISSOLVED
    && updated.committeeRequest === null
    && nextDecisions.length === previousDecisions.length + 1
    && decision?.kind === 'dissolve'
    && decision?.decision === 'approved'
    && !!decision?.decisionRef;
}

export function loadTaskForces() {
  try {
    return [...mockDB.taskforces];
  } catch (e) {
    console.warn('[TaskForceRecordStore] 加载失败：', e);
    return [];
  }
}

export function saveTaskForces(records) {
  try {
    mockDB.taskforces = [...records];
    bumpToken('taskforce'); // P0：专班写口统一 bump（add/update/remove/表决落果/贡献核验等均经本函数）
    persist();
  } catch (e) {
    console.warn('[TaskForceRecordStore] 保存失败：', e);
  }
}
