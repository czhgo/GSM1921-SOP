// role: [工程师]+[AI]
// server/test/policy-config.test.mjs — 批4 域参数 policyOverrides（支书 2026-09-09 批）防止未同步的情况的单测
// 纯 Node 测试（无浏览器、不起 server；mock 形态 + localStorage 内存桩，做法同 member-confirmation.test）：
//   ① policy-defaults 批4 新节结构与默认值（memberConfirmation 窗 / leader 学期提醒 / attendance·review 阈值）
//   ② sanitizeConfigPolicyOverrides 白名单/类型校验/数值范围钳制（天数 1..90、布尔严格、窗口合法月日/去重/限 2 窗）
//   ③ 读侧注入 applyBranchPolicyOverrides：覆盖生效 / 无覆盖=保持默认 / 跨支部切换先复位不残留
//   ④ savePolicyOverrides 角色守卫（支书/副/party-staff 全量；域负责人仅本域）+ 域保存/恢复默认落库
//   ⑤ 组长学期提醒纯判定（leaderSemesterReportTermKey / isLeaderSemesterRemindWindow）
//   ⑥ 窗口文案单一源 semesterDetainedWindowsLabel（与政策窗一致）
//   ⑦ HTTP 域：PATCH /branches/:id/config 支持 policyOverrides（支书全量 / 域负责人本域 / 普通成员 403）
//
// 2026-09-15 批次 47-F 第二组：**纳入同域另一半**（原 `policy-defaults-sync.test.mjs`，5 条 → 下方 **T1–T5**）。
//   同域＝「制度默认值」：本文件原覆盖**支部覆盖**（overrides 的净化/守卫/落库/HTTP），并入部分覆盖
//   **出厂默认 ↔ 消费点同源**（policy-defaults.js 与 attendance/workforce/inspection 导出面一致）。
//   ⚠ **顺序敏感（合并时必须置于最前）**：T1–T5 断言的是**出厂默认值**（如 `inspection.overdueDays === 7`），
//   而 ③ 会注入 `overdueDays: 12` 再复位——若把 T1–T5 排在 ③ 之后，会读到被前序用例改过的单例状态。
//   故它们**固定在最前**（`node --test` 按文件内声明序执行）。
//   **未并入**（同前缀但形态/域不同，按 47-F 纪律不合）：`preferences.test.mjs`（**真机** chromium，与本文件
//   纯 node 形态冲突）、`theme-pref.test.mjs`（偏好域，非制度域）。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { mockDB } from '../../docs/src/core/domain/domain.js?v=20261120a';
import { MockAdapter } from '../../docs/src/data/adapters/mock-adapter.js?v=20261120a';
import { setDataSource, registerMockAdapter } from '../../docs/src/data/data-adapter.js?v=20261120a';
import {
  POLICY_DEFAULTS, POLICY_OVERRIDABLE, POLICY_FIXED, POLICY_OVERRIDE_SECTIONS, activityApprovalMode,
  isAttendanceOverdue, isReviewOverdue,
} from '../../docs/src/core/domain/policy-defaults.js?v=20261120a';
// ⑧ 活动批准门（2026-09-22 批次 150）：判据/写口/状态单一源 = services/activity/activity.js
import {
  pendingApprovalPatchOnWrite, canApproveActivity, PENDING_APPROVAL_STATUS,
  // ⑨ 批次 151（启用端：待批可见性 / 支委会档复用线上表决）
  activityApprovalVoteOf, openCommitteeVoteForActivity, applyActivityApprovalResult,
} from '../../docs/src/services/activity/activity.js?v=20261120a';
// ⑨ 待批可见性单一源（2026-09-22 批次 151 · 支书裁定「只支委层可见」）
import {
  canSeePendingApprovalActivities, isActivityVisibleTo, filterActivitiesForViewer,
} from '../../docs/src/services/core/visibility.js?v=20261120a';
// 批次 47-F 第二组并入：消费点导出面（原 policy-defaults-sync.test.mjs 的导入）
import { MEETING_ATTENDANCE_TYPES } from '../../docs/src/services/activity/attendance.js?v=20261120a';
import { WORKFORCE_VOTE_DEFAULT } from '../../docs/src/services/branch/workforce.js?v=20261120a';
import { getOverdueRecords } from '../../docs/src/services/activity/inspection.js?v=20261120a';
import {
  sanitizeConfigPolicyOverrides, applyBranchPolicyOverrides,
} from '../../docs/src/services/branch/config-clean.js?v=20261120a';
import {
  savePolicyOverrides, canManagePolicyOverrides, getBranchById,
} from '../../docs/src/services/branch/branch.js?v=20261120a';
import {
  semesterDetainedWindowsLabel,
} from '../../docs/src/services/member/member-confirmation.js?v=20261120a';
// ⑪ 2026-09-27「补入口」批：补课范围/时限 call-time 消费点（makeup.js 读 POLICY_DEFAULTS）
import {
  makeupDefaultActivityTypes, makeupDeadlineDays, isMakeupRequired, autoGenerateMakeupTask,
} from '../../docs/src/services/activity/makeup.js?v=20261120a';
import {
  leaderSemesterReportTermKey, isLeaderSemesterRemindWindow,
} from '../../docs/src/entries/tabs/today/today-tab.js?v=20261120a';
// HTTP 域（PATCH /branches/:id/config policyOverrides 写口与 server 同源校验）
import { createApp } from '../app.js';
import { seedDatabase } from '../seed.js';

// ── localStorage 内存桩 + mock 适配器注册 ──
const _store = new Map();
globalThis.localStorage = {
  getItem: (k) => (_store.has(String(k)) ? _store.get(String(k)) : null),
  setItem: (k, v) => _store.set(String(k), String(v)),
  removeItem: (k) => { _store.delete(String(k)); },
  clear: () => { _store.clear(); },
  key: (i) => [..._store.keys()][i] ?? null,
  get length() { return _store.size; },
};
globalThis.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
registerMockAdapter(MockAdapter);
setDataSource('mock');

/** 每例独立现场：清业务域 + 清存储 → 恢复 seed（branches br-b1 等） */
function beginMockCase() {
  _store.clear();
  for (const k of [
    'activities', 'tasks', 'attendances', 'inspections', 'taskforces', 'notices', 'todos',
    'assignments', 'signups', 'activityReviews', 'taskforceReviews', 'agendaVotes',
    'memberChangeRequests', 'committeeBroadcasts', 'thoughtReports', 'branchDocs',
    'appointmentRecords', 'reviewRequests', 'archiveRecords', 'pendingMemberConfirmations',
  ]) {
    mockDB[k] = [];
  }
  mockDB.branches = [];
  mockDB._loaded = false;
  MockAdapter.loadDB();
  // 复位有效默认（防跨用例注入残留）
  applyBranchPolicyOverrides({ config: {} });
}

const BR = () => getBranchById('br-b1');
const po = (b = BR()) => (b && b.config && b.config.policyOverrides) || null;

// ── T1–T5（原 policy-defaults-sync，批次 47-F 并入）：出厂默认 ↔ 消费点同源 ──────
// ⚠ 固定在**最前**：这些断言读的是出厂默认值，而 ③/④ 会注入并复位单例（详见文件头顺序说明）。
test('T1 policy 单一源：考察超期默认天数 = 7（branch-default 可覆盖）', () => {
  assert.equal(POLICY_DEFAULTS.inspection.overdueDays, 7);
});

test('T2 attendance 消费点：MEETING_ATTENDANCE_TYPES 深等于 policy attendance.meetingTypes（导出去重冻结导出面）', () => {
  assert.deepEqual(MEETING_ATTENDANCE_TYPES, POLICY_DEFAULTS.attendance.meetingTypes);
  // 派生拷贝而非同一引用：消费点数组被改不穿透 policy 单一源
  assert.notEqual(MEETING_ATTENDANCE_TYPES, POLICY_DEFAULTS.attendance.meetingTypes);
});

test('T3 attendance 消费点：支书/副支书例外角色数组与 policy attendance.uploaderExceptions.secretaryDeputy 一致', () => {
  assert.deepEqual(
    POLICY_DEFAULTS.attendance.uploaderExceptions.secretaryDeputy,
    ['secretary', 'deputy-secretary'],
  );
});

test('T4 workforce 消费点：WORKFORCE_VOTE_DEFAULT 与 policy voteThreshold 一致（quorum/vetoOnObject）', () => {
  assert.deepEqual(WORKFORCE_VOTE_DEFAULT, POLICY_DEFAULTS.workforce.voteThreshold);
  assert.equal(WORKFORCE_VOTE_DEFAULT.quorum, 2 / 3);
  assert.equal(WORKFORCE_VOTE_DEFAULT.vetoOnObject, true);
});

test('T5 inspection 消费点：getOverdueRecords 缺省调用可运行（默认参数引用 policy 单一源）且与显式 7 天口径一致', () => {
  assert.equal(typeof getOverdueRecords, 'function');
  // 缺省参数求值路径 = POLICY_DEFAULTS.inspection.overdueDays（若引用断裂会在此抛错）
  assert.doesNotThrow(() => getOverdueRecords());
  // 默认阈值与显式 7 天结果一致（默认行为零变化）
  assert.deepEqual(getOverdueRecords(), getOverdueRecords(7));
});

// ── ① policy-defaults 批4 结构 ────────────────────────────────────────────
test('① policy-defaults 批4：新节结构与默认值（memberConfirmation/leader/attendance/review）', () => {
  assert.deepEqual(
    POLICY_DEFAULTS.memberConfirmation.semesterDetainedWindows,
    [[6, 15, 7, 15], [12, 15, 1, 15]],
    '滞留复核半年窗默认 [[06-15,07-15],[12-15,次年01-15]]'
  );
  assert.deepEqual(
    POLICY_DEFAULTS.leader.semesterReportReminder,
    { enabled: true, frequency: 'semester' },
    '组长学期组员进展提醒：默认开 + 学期制'
  );
  // 2026-09-20 批次 115（`D-536`）：两个默认值取齐母本数字（24h → 1 天、48h → 2 天；此前 3 / 5）。
  assert.equal(POLICY_DEFAULTS.attendance.entryRemindDays, 1, '考勤录入提醒阈值 1 天（母本 24h）');
  assert.equal(POLICY_DEFAULTS.attendance.summaryDeadlineDays, 2, '考勤 deadline +2 天（母本 48h）');
  assert.equal(POLICY_DEFAULTS.inspection.overdueDays, 7, '考察超期默认 7 天（保留）');
  assert.equal(POLICY_DEFAULTS.review.overdueDays, 7, '复盘提醒阈值 7 天');
  assert.equal(POLICY_DEFAULTS.review.deadlineDays, 10, '复盘 deadline +10 天');
  // 白名单表与顶层节一致（覆盖写口/净化共用同一表）
  assert.deepEqual(
    [...new Set(POLICY_OVERRIDABLE.map(o => o.path[0]))],
    POLICY_OVERRIDE_SECTIONS,
  );
  // 2026-09-27 支书裁定「补入口，让它们真可调」：白名单由 4 节扩到 8 节（顺序＝表内声明序）。
  //   纪检域＝inspection / attendance / review / makeup；组织域＝memberConfirmation / thoughtReport；
  //   组长域＝leader；支书域＝activityApproval。
  assert.deepEqual(
    POLICY_OVERRIDE_SECTIONS,
    ['archive', 'inspection', 'memberConfirmation', 'member', 'role', 'leader', 'activityApproval', 'attendance', 'review', 'makeup', 'thoughtReport'],
  );
});

// ── ⑧ 活动批准门（2026-09-22 批次 150 · 支书裁定「可开关的制度参数（默认关）」）───────
test('⑧ 批准门：默认关 + 三态白名单净化 + 关时写入补丁为 null（零行为变化）', () => {
  applyBranchPolicyOverrides({ config: {} });
  assert.equal(POLICY_DEFAULTS.activityApproval.mode, 'off', '默认关闭');
  assert.equal(activityApprovalMode(), 'off');
  // 净化：只收三态白名单取值，非法/未知档丢弃
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ activityApproval: { mode: 'secretary' } }),
    { activityApproval: { mode: 'secretary' } },
  );
  assert.deepEqual(sanitizeConfigPolicyOverrides({ activityApproval: { mode: 'on' } }), {}, '非白名单档位丢弃');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ activityApproval: { mode: 1 } }), {}, '非字符串丢弃');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ activityApproval: { unknown: 'secretary' } }), {}, '未知叶丢弃');
  // 读侧注入：开启档位随参数生效；复位回关
  applyBranchPolicyOverrides({ config: { policyOverrides: { activityApproval: { mode: 'branch-committee' } } } });
  assert.equal(activityApprovalMode(), 'branch-committee');
  applyBranchPolicyOverrides({ config: {} });
  assert.equal(activityApprovalMode(), 'off');
  // 写入补丁：关闭/非法档 ⇒ null（原样写入＝零行为变化）；开启 ⇒ 待批 + 轨迹
  assert.equal(pendingApprovalPatchOnWrite('off'), null);
  assert.equal(pendingApprovalPatchOnWrite(undefined), null);
  const p = pendingApprovalPatchOnWrite('secretary', '2026-09-22T00:00:00.000Z');
  assert.equal(p.status, PENDING_APPROVAL_STATUS);
  assert.equal(p.status, 'pending-approval');
  assert.deepEqual(p.approval, { required: true, mode: 'secretary', state: 'pending', at: '2026-09-22T00:00:00.000Z' });
  // 谁能批：secretary=支书/副；branch-committee=支委层；off=无人
  assert.equal(canApproveActivity('secretary', 'secretary'), true);
  assert.equal(canApproveActivity('deputy-secretary', 'secretary'), true);
  assert.equal(canApproveActivity('org-commissioner', 'secretary'), false);
  assert.equal(canApproveActivity('org-commissioner', 'branch-committee'), true);
  assert.equal(canApproveActivity('secretary', 'off'), false);
});

test('⑧ 批准门：开启档位可经支书落库（savePolicyOverrides），关回去复原', async () => {
  beginMockCase();
  const r1 = await savePolicyOverrides('br-b1', { activityApproval: { mode: 'secretary' } }, { actor: { personId: '2300010001', role: 'secretary' } });
  assert.equal(r1.ok, true);
  assert.equal(r1.changed, true);
  assert.deepEqual(po().activityApproval, { mode: 'secretary' });
  // 域负责人（纪检）不可写支书域的活动批准门
  const r2 = await savePolicyOverrides('br-b1', { activityApproval: { mode: 'off' } }, { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.equal(po().activityApproval.mode, 'secretary', '纪检不可改支书域参数');
  // 关回去：置 null 删该节 → 回制度默认（关闭）
  const r3 = await savePolicyOverrides('br-b1', { activityApproval: null }, { actor: { personId: '2300010001', role: 'secretary' } });
  assert.equal(r3.ok, true);
  assert.ok(!po() || po().activityApproval === undefined, '唯一覆盖删除后归一（该节消失）');
  applyBranchPolicyOverrides({ config: BR().config || {} });
  assert.equal(activityApprovalMode(), 'off', '关回去 ⇒ 复原为关闭');
});

// ── ② sanitizeConfigPolicyOverrides：白名单/钳制 ───────────────────────────
test('② 净化：天数 int 钳 1..90、非整数/越界丢弃、未知键丢弃', () => {
  assert.equal(sanitizeConfigPolicyOverrides(null), null, 'null=无 overrides（删除语义）');
  assert.equal(sanitizeConfigPolicyOverrides(undefined), null);
  assert.deepEqual(sanitizeConfigPolicyOverrides({ inspection: { overdueDays: 10 } }), { inspection: { overdueDays: 10 } });
  assert.deepEqual(sanitizeConfigPolicyOverrides({ inspection: { overdueDays: 150 } }), { inspection: { overdueDays: 90 } }, '上界钳制');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ inspection: { overdueDays: 0 } }), { inspection: { overdueDays: 1 } }, '下界钳制');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ inspection: { overdueDays: 3.5 } }), {}, '非整数丢弃');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ inspection: { overdueDays: '7' } }), {}, '字符串丢弃（类型校验）');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ inspection: { overdueDays: 7, unknownLeaf: 1 } }), { inspection: { overdueDays: 7 } }, '未知叶丢弃');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ unknownSection: { overdueDays: 7 } }), {}, '未知节丢弃');
});

test('② 净化：组长开关 boolean 严格、嵌套结构保留', () => {
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ leader: { semesterReportReminder: { enabled: false } } }),
    { leader: { semesterReportReminder: { enabled: false } } },
  );
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ leader: { semesterReportReminder: { enabled: 'false' } } }),
    {},
    '字符串/1 非严格布尔 → 丢弃',
  );
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ leader: { semesterReportReminder: { frequency: 'weekly' } } }),
    {},
    'frequency 不在白名单 → 丢弃（固定学期制）',
  );
});

test('② 净化：窗口数组合法月日、去重、限 2 窗、非法整体丢弃', () => {
  const ok = { memberConfirmation: { semesterDetainedWindows: [[6, 15, 7, 15], [12, 15, 1, 15]] } };
  assert.deepEqual(sanitizeConfigPolicyOverrides(ok), ok);
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ memberConfirmation: { semesterDetainedWindows: [[13, 1, 7, 15]] } }),
    {},
    '月 13 非法 → 该窗丢弃 → 空节',
  );
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ memberConfirmation: { semesterDetainedWindows: [[6, 32, 7, 15]] } }),
    {},
    '日 32 非法 → 丢弃',
  );
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ memberConfirmation: { semesterDetainedWindows: [[6, 15, 7, 15], [6, 15, 7, 15], [12, 15, 1, 15]] } }),
    { memberConfirmation: { semesterDetainedWindows: [[6, 15, 7, 15], [12, 15, 1, 15]] } },
    '去重 + 至多保留 2 窗',
  );
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ memberConfirmation: { semesterDetainedWindows: '[[6,15,7,15]]' } }),
    {},
    '非数组丢弃',
  );
});

// ── ③ 读侧注入 applyBranchPolicyOverrides ────────────────────────────────
test('③ 读侧注入：覆盖生效；无覆盖=保持默认；跨支部切换先复位不残留', () => {
  applyBranchPolicyOverrides({ config: { policyOverrides: { inspection: { overdueDays: 12 } } } });
  assert.equal(POLICY_DEFAULTS.inspection.overdueDays, 12, '注入后纪检超期=12');
  assert.equal(POLICY_DEFAULTS.leader.semesterReportReminder.enabled, true, '其它域保持默认');

  applyBranchPolicyOverrides({ config: {} });
  assert.equal(POLICY_DEFAULTS.inspection.overdueDays, 7, '无 overrides → 复位出厂默认');
  assert.deepEqual(
    POLICY_DEFAULTS.memberConfirmation.semesterDetainedWindows,
    [[6, 15, 7, 15], [12, 15, 1, 15]],
  );

  // 切到「另一支部」：有 leader 覆盖但无 inspection → inspection 不得残留上一支部值
  applyBranchPolicyOverrides({ config: { policyOverrides: { inspection: { overdueDays: 20 } } } });
  applyBranchPolicyOverrides({ config: { policyOverrides: { leader: { semesterReportReminder: { enabled: false } } } } });
  assert.equal(POLICY_DEFAULTS.inspection.overdueDays, 7, '跨支部切换先复位（上一支部 20 不残留）');
  assert.equal(POLICY_DEFAULTS.leader.semesterReportReminder.enabled, false, '新支部 leader 覆盖生效');
  assert.equal(applyBranchPolicyOverrides({ config: { policyOverrides: { inspection: { overdueDays: 30 } } } }), true, '有覆盖返回 true');
  assert.equal(applyBranchPolicyOverrides({ config: {} }), false, '无覆盖返回 false');
});

// ── ④ savePolicyOverrides 角色守卫 + 落库 ─────────────────────────────────
test('④ 角色守卫：支书/副/party-staff 全量；纪检/组织/组长仅本域；普通成员拒绝', () => {
  beginMockCase();
  const perm = (actor) => canManagePolicyOverrides(actor, 'br-b1');
  assert.equal(perm({ personId: '2300010001', role: 'secretary' }).ok, true);
  assert.equal(perm({ personId: '2300010001', role: 'secretary' }).scope, 'all');
  assert.equal(perm({ personId: '2300010002', role: 'deputy-secretary' }).ok, true, '副书同权');
  assert.equal(perm({ personId: '9000000001', role: 'party-staff' }).ok, true);
  assert.deepEqual(perm({ personId: '2400012354', role: 'disc-commissioner' }).scope, ['inspection', 'attendance', 'review', 'makeup'], '纪检域＝考察超期 / 考勤与复盘时限 / 补课范围与时限');
  assert.deepEqual(perm({ personId: '2400012355', role: 'org-commissioner' }).scope, ['memberConfirmation', 'member', 'thoughtReport'], '组织域＝滞留复核窗口 / 发展党员考察期 / 思想汇报篇幅');
  assert.deepEqual(perm({ personId: '2400012345', role: 'leader' }).scope, ['leader']);
  assert.equal(perm({ personId: '2400012347', role: 'participant' }).ok, false, '普通成员无权');
});

test('④ 域保存：纪检保存 overdueDays → 落库 policyOverrides.inspection；恢复默认=删该域键', async () => {
  beginMockCase();
  const r1 = await savePolicyOverrides('br-b1', { inspection: { overdueDays: 10 } }, { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.equal(r1.ok, true);
  assert.equal(r1.changed, true);
  assert.deepEqual(po().inspection, { overdueDays: 10 }, '纪检覆盖写入 config.policyOverrides');
  // 保存无实质变化 → changed=false（不产生冗余留痕）
  const r1b = await savePolicyOverrides('br-b1', { inspection: { overdueDays: 10 } }, { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.equal(r1b.changed, false);
  // 纪检不能把自己的包捎带组织域（域负责人仅本域键；其它节被忽略）
  await savePolicyOverrides('br-b1', { memberConfirmation: { semesterDetainedWindows: [[3, 1, 3, 7]] } }, { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.equal(po().memberConfirmation, undefined, '纪检不可写组织域');
  // 恢复默认：inspection 节置 null → 删除；全空 → policyOverrides null
  const r2 = await savePolicyOverrides('br-b1', { inspection: null }, { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.equal(r2.ok, true);
  assert.equal(r2.changed, true);
  assert.equal(po(), null, '唯一覆盖删除后 policyOverrides 归一 null');
  // 钳制路径（写口走同一净化）：0 → 1
  await savePolicyOverrides('br-b1', { inspection: { overdueDays: 0 } }, { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.deepEqual(po().inspection, { overdueDays: 1 });
});

test('④ 域保存：组织窗口 / 组长开关 / party-staff 全量（含 leader 节）', async () => {
  beginMockCase();
  const rOrg = await savePolicyOverrides('br-b1', { memberConfirmation: { semesterDetainedWindows: [[6, 20, 7, 10], [12, 20, 1, 10]] } }, { actor: { personId: '2400012355', role: 'org-commissioner' } });
  assert.equal(rOrg.ok, true);
  assert.deepEqual(po().memberConfirmation.semesterDetainedWindows, [[6, 20, 7, 10], [12, 20, 1, 10]]);

  const rLeader = await savePolicyOverrides('br-b1', { leader: { semesterReportReminder: { enabled: false } } }, { actor: { personId: '2400012345', role: 'leader' } });
  assert.equal(rLeader.ok, true);
  assert.equal(po().leader.semesterReportReminder.enabled, false);

  // party-staff 全量写（保留既有节 + 新增 inspection）
  const rStaff = await savePolicyOverrides('br-b1', { inspection: { overdueDays: 9 } }, { actor: { personId: '9000000001', role: 'party-staff' } });
  assert.equal(rStaff.ok, true);
  assert.equal(po().inspection.overdueDays, 9);
  assert.equal(po().leader.semesterReportReminder.enabled, false, 'party-staff 全量不丢其它节');
  // 支书（副书同权同测一例）
  const rSec = await savePolicyOverrides('br-b1', { inspection: null }, { actor: { personId: '2300010001', role: 'secretary' } });
  assert.equal(rSec.ok, true);
  assert.equal(po().inspection, undefined);
});

test('④ 守卫拒绝：普通成员与支部外域负责人不可写（写口不落地）', async () => {
  beginMockCase();
  const r = await savePolicyOverrides('br-b1', { inspection: { overdueDays: 6 } }, { actor: { personId: '2400012347', role: 'participant' } });
  assert.equal(r.ok, false, '普通成员拒绝');
  assert.equal(r.reason.includes('无权限') || r.reason.includes('管理权'), true);
  assert.equal(po(), null, '未落地');
});

// ── ⑤ 组长学期提醒纯判定 ──────────────────────────────────────────────────
test('⑤ 组长学期提醒：开学月学期键 + 首周窗口判定', () => {
  assert.equal(leaderSemesterReportTermKey('2026-03-05T00:00:00'), '2026-H1');
  assert.equal(leaderSemesterReportTermKey('2026-09-01T00:00:00'), '2026-H2');
  assert.equal(leaderSemesterReportTermKey('2026-06-15T00:00:00'), null, '非开学月无学期键');
  assert.equal(isLeaderSemesterRemindWindow('2026-03-01T00:00:00'), true);
  assert.equal(isLeaderSemesterRemindWindow('2026-03-07T00:00:00'), true, '首周含 7 日');
  assert.equal(isLeaderSemesterRemindWindow('2026-03-08T00:00:00'), false, '次周起不提醒');
  assert.equal(isLeaderSemesterRemindWindow('2026-09-05T00:00:00'), true);
  assert.equal(isLeaderSemesterRemindWindow('2026-02-28T00:00:00'), false);
  assert.equal(isLeaderSemesterRemindWindow('2026-10-01T00:00:00'), false);
});

// ── ⑥ 窗口文案单一源 ───────────────────────────────────────────────────────
test('⑥ 窗口文案单一源：semesterDetainedWindowsLabel 与 policy 默认一致', () => {
  assert.equal(
    semesterDetainedWindowsLabel(),
    semesterDetainedWindowsLabel(POLICY_DEFAULTS.memberConfirmation.semesterDetainedWindows),
    '缺省参数引用当前有效窗口',
  );
  assert.equal(semesterDetainedWindowsLabel(), '6/15–7/15、12/15–次年1/15', '默认窗口人类可读文案');
  assert.equal(semesterDetainedWindowsLabel([]), '', '空窗口 → 空文案');
});

// ── ⑦ HTTP 域：PATCH /branches/:id/config 支持 policyOverrides（server 同源校验）────────
let _httpServer = null;
let _httpBase = '';
before(async () => {
  const app = createApp({ dbPath: ':memory:' });
  await seedDatabase(app.locals.db);
  _httpServer = app.listen(0);
  _httpBase = `http://127.0.0.1:${_httpServer.address().port}`;
});
after(() => {
  _httpServer?.closeAllConnections?.();
  return new Promise((resolve) => _httpServer?.close(resolve));
});
async function _login(personId) {
  const r = await fetch(`${_httpBase}/api/v1/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ personId }),
  });
  assert.equal(r.status, 200, `登录失败 ${personId}`);
  return (await r.json()).token;
}
async function _patchConfig(token, body) {
  return fetch(`${_httpBase}/api/v1/branches/br-b1/config`, {
    // 批次 564：整行写口要求 If-Match；本文件只验域参数写权与净化，用 `*` 显式强制写（版本冲突另见 if-match.test.mjs）
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'If-Match': '*' },
    body: JSON.stringify(body),
  });
}

test('⑦ HTTP：支书可写 policyOverrides（合并/整清）；域负责人仅本域节（越域 400、modules 403）', async () => {
  const sec = await _login('2300010001');
  const r1 = await _patchConfig(sec, { config: { policyOverrides: { inspection: { overdueDays: 12 } } } });
  assert.equal(r1.status, 200, '现任支书可写 policyOverrides');
  assert.equal((await r1.json()).config.policyOverrides.inspection.overdueDays, 12);
  const r2 = await _patchConfig(sec, { config: { policyOverrides: null } });
  assert.equal(r2.status, 200, '支书可整体恢复默认（null）');
  assert.equal((await r2.json()).config.policyOverrides, null);

  const orgc = await _login('2400012355');
  const r3 = await _patchConfig(orgc, { config: { policyOverrides: { memberConfirmation: { semesterDetainedWindows: [[6, 20, 7, 10], [12, 20, 1, 10]] } } } });
  assert.equal(r3.status, 200, '组织委员可写自己组织域节');
  const b3 = await r3.json();
  assert.deepEqual(b3.config.policyOverrides.memberConfirmation.semesterDetainedWindows, [[6, 20, 7, 10], [12, 20, 1, 10]]);
  assert.equal(b3.config.policyOverrides.inspection, undefined, '组织委员不能捎带纪检域节');
  const r4 = await _patchConfig(orgc, { config: { policyOverrides: { inspection: { overdueDays: 9 } } } });
  assert.equal(r4.status, 400, '域负责人越域写被拒（仅本域）');
  const r5 = await _patchConfig(orgc, { config: { modules: { hiddenTabIds: [] } } });
  assert.equal(r5.status, 403, '域负责人不可写 modules（保持原门控）');
});

test('⑦ HTTP：普通成员 403；本支部组长可写自己 leader 节', async () => {
  const mem = await _login('2400012349');
  const r1 = await _patchConfig(mem, { config: { policyOverrides: { inspection: { overdueDays: 5 } } } });
  assert.equal(r1.status, 403, '普通成员不可写 policyOverrides');
  const leader = await _login('2400012345');
  const r2 = await _patchConfig(leader, { config: { policyOverrides: { leader: { semesterReportReminder: { enabled: false } } } } });
  assert.equal(r2.status, 200, '本支部组长可写 leader 节');
  assert.equal((await r2.json()).config.policyOverrides.leader.semesterReportReminder.enabled, false);
});

test('⑦ HTTP：党委可代支部启停功能与回滚（D-825）；支书可自治选择并留痕', async () => {
  const staff = await _login('9000000001');
  // 2026-10-22 批次 501（`D-825`）：党委即管理后台，代配置（含回滚）放开，留痕带 byRole；支部仍可自行覆盖。
  const staffModules = await _patchConfig(staff, { config: { modules: { hiddenTabIds: ['calendar'], tabOrder: [] } } });
  assert.equal(staffModules.status, 200, 'D-825：党委可代支部改变工作台能力选配');
  assert.equal((await staffModules.json()).config.configChangeHistory.at(-1).byRole, 'party-staff', '留痕标明党委代配置');
  const staffBlocks = await _patchConfig(staff, { config: { blocks: { workflowBlocks: { hiddenBlockIds: ['taskforce'] } } } });
  assert.equal(staffBlocks.status, 200, 'D-825：党委可代支部启停流程块');

  const secretary = await _login('2300010001');
  const selected = await _patchConfig(secretary, { config: { modules: { hiddenTabIds: ['calendar'], tabOrder: [] } } });
  assert.equal(selected.status, 200, '本支部支书可调整本支部能力选配');
  const selectedBranch = await selected.json();
  assert.deepEqual(selectedBranch.config.modules.hiddenTabIds, ['calendar']);
  const moduleEntry = [...(selectedBranch.config.configChangeHistory || [])].reverse().find((entry) => entry.what === 'modules');
  assert.ok(moduleEntry, '支部模块选配应有可复核的变更留痕');
  const rollback = await fetch(`${_httpBase}/api/v1/branches/br-b1/config/rollback`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staff}` },
    body: JSON.stringify({ targetEntryAt: moduleEntry.at }),
  });
  assert.equal(rollback.status, 200, 'D-825：党委可代支部回滚工作台模块选配');
});

// ── ⑨ 活动批准门「启用端」（2026-09-22 批次 151 · 支书三条裁定）────────────────────────
// ① 待批可见性＝只支委层可见；② 服务端门（PATCH 上判状态转移）；③ 支委会档复用线上表决。
test('⑨ 待批可见性：只支委层可见；非待批活动恒可见（关闭档位时过滤为空转）', () => {
  const pending = { id: 'act-2400012345', status: PENDING_APPROVAL_STATUS };
  const published = { id: 'act-2400012346', status: 'published' };
  // 支委层＝BRANCH_COMMISSION_ROLES（单一源）
  ['secretary', 'deputy-secretary', 'org-commissioner', 'prop-commissioner', 'disc-commissioner']
    .forEach((r) => assert.equal(canSeePendingApprovalActivities(r), true, `${r} 属支委层`));
  ['leader', 'participant', 'party-staff', null, undefined]
    .forEach((r) => assert.equal(canSeePendingApprovalActivities(r), false, `${r} 非支委层`));
  assert.equal(isActivityVisibleTo(pending, 'participant'), false, '普通成员看不到待批活动');
  assert.equal(isActivityVisibleTo(pending, 'secretary'), true, '支委层看得到待批活动');
  assert.equal(isActivityVisibleTo(published, 'participant'), true, '非待批活动沿用既有可见性');
  assert.deepEqual(filterActivitiesForViewer([pending, published], 'participant').map((a) => a.id), ['act-2400012346']);
  assert.deepEqual(filterActivitiesForViewer([pending, published], 'secretary').map((a) => a.id), ['act-2400012345', 'act-2400012346']);
  // 三档之②：组织者本人（2026-09-22 批次 152）——他可见、别人不可见（组织者按实际字段 organizer / assignments）
  const mine = { id: 'act-p3b', status: PENDING_APPROVAL_STATUS, organizer: '2400012349' };
  const other = { id: 'act-p3c', status: PENDING_APPROVAL_STATUS, organizer: '2400012353', assignments: [{ personId: '2400012353', role: 'organizer' }] };
  assert.equal(isActivityVisibleTo(mine, 'leader', '2400012349'), true, '组织者本人（非支委层）看得到自己组织的待批活动');
  assert.equal(isActivityVisibleTo(mine, 'participant', '2400012351'), false, '同一场待批活动，别人仍看不到');
  assert.equal(isActivityVisibleTo(other, 'participant', '2400012353'), true, '组织者身份按 assignments[].role=organizer 也认');
  assert.deepEqual(filterActivitiesForViewer([mine, other], 'participant', '2400012349').map((a) => a.id), ['act-p3b']);
  assert.deepEqual(filterActivitiesForViewer([mine, other], 'participant', '2400012351').map((a) => a.id), []);
  // 关闭（默认）档位：系统里不存在 pending-approval 活动 ⇒ 过滤对任何清单恒等（零行为变化）
  const plain = [published, { id: 'act-2400012347', status: 'draft' }, { id: 'act-2400012348', status: 'completed' }];
  assert.deepEqual(filterActivitiesForViewer(plain, 'participant'), plain);
});

test('⑨ 支委会档：提请表决＝挂 activity-approval 议程项＋支委会档 voteConfig；通过⇒发布、未通过⇒退回待批', async () => {
  beginMockCase();
  mockDB.activities = [{
    id: 'act-ap1', title: '共建活动', status: PENDING_APPROVAL_STATUS,
    approval: { required: true, mode: 'branch-committee', state: 'pending', at: '2026-09-22T00:00:00.000Z' },
  }];
  // 放行复算：非支委层不可提请；非 branch-committee 档不适用
  assert.equal((await openCommitteeVoteForActivity({ activityId: 'act-ap1', by: '2400012347', role: 'participant', mode: 'branch-committee' })).ok, false);
  assert.equal((await openCommitteeVoteForActivity({ activityId: 'act-ap1', by: '2300010001', role: 'secretary', mode: 'secretary' })).ok, false);
  const r = await openCommitteeVoteForActivity({ activityId: 'act-ap1', by: '2300010001', role: 'secretary', mode: 'branch-committee' });
  assert.equal(r.ok, true);
  const act = mockDB.activities.find((a) => a.id === 'act-ap1');
  assert.equal(act.status, PENDING_APPROVAL_STATUS, '提请表决本身不改状态（不发布）');
  assert.equal(act.voteConfig.mode, 'async', '挂的是既有线上异步表决');
  assert.equal(act.voteConfig.optionSet, 'deliberative', '支委会档＝交流式表态（vote-config 单一源）');
  assert.equal(act.voteConfig.voterScope, 'committee');
  assert.ok(act.voteConfig.voterIds.length > 0, '应到名单＝resolveVoterIds(committee) 固化快照');
  const vote = activityApprovalVoteOf(act);
  assert.ok(vote && vote.agendaItemId, '本活动上已挂承载表决的议程项');
  assert.equal(act.agenda.find((x) => x.id === vote.agendaItemId).approvalActivityId, 'act-ap1', '议程项回指被表决的活动');
  assert.equal((await openCommitteeVoteForActivity({ activityId: 'act-ap1', by: '2300010001', role: 'secretary', mode: 'branch-committee' })).already, true, '幂等：不重复挂');
  // 通过 ⇒ 发布
  const pass = applyActivityApprovalResult({ activity: act, decision: 'passed', by: '2300010001', at: '2026-09-22T01:00:00.000Z', agendaItemId: vote.agendaItemId });
  assert.equal(pass.ok, true);
  assert.equal(pass.patch.status, 'published');
  assert.equal(pass.patch.approval.state, 'approved');
  // 未通过 ⇒ 退回待批（`D-885` / SOP-F-4）：状态不变、留退回结论
  const fail = applyActivityApprovalResult({ activity: act, decision: 'rejected', by: '2300010001' });
  assert.equal(fail.ok, true);
  assert.equal(fail.patch.status, PENDING_APPROVAL_STATUS, '未通过＝退回待批，不终止');
  assert.equal(fail.patch.approval.state, 'rejected');
  // 退回后：已出结论的旧的议程项留作历史，不再充当「待表决项」⇒ 可再次提请
  const afterReject = {
    ...act,
    status: fail.patch.status,
    approval: fail.patch.approval,
    agenda: act.agenda.map((x) => (x.id === vote.agendaItemId ? { ...x, result: 'rejected' } : x)),
  };
  assert.equal(activityApprovalVoteOf(afterReject), null, '退回后旧议程项不再充当待表决项（可重新提请）');
  // 非待批 / 非支委会档 ⇒ 本段不动（别的路径不误伤）
  assert.equal(applyActivityApprovalResult({ activity: { status: 'published', approval: { mode: 'branch-committee' } } }).ok, false);
  assert.equal(applyActivityApprovalResult({ activity: { status: PENDING_APPROVAL_STATUS, approval: { mode: 'secretary' } } }).ok, false);
  mockDB.activities = [];
});

test('⑨ HTTP：服务端门——待批活动改状态必须带批准语义且角色符合该活动固化的档位', async () => {
  const sec = await _login('2300010001');
  const post = (token, body) => fetch(`${_httpBase}/api/v1/activities`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ organizingScope: 'party-group', hostGroupId: 'pg-1', hostGroup: '第一党小组', ...body }),
  });
  const patch = (token, id, body) => fetch(`${_httpBase}/api/v1/activities/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'If-Match': '*' }, body: JSON.stringify(body),
  });
  // 造一条「待批」活动（档位＝secretary，由支书写入）
  const mk = await post(sec, {
    title: '待批活动甲', type: '主题党日', status: PENDING_APPROVAL_STATUS,
    approval: { required: true, mode: 'secretary', state: 'pending', at: '2026-09-22T00:00:00.000Z' },
  });
  assert.equal(mk.status, 201);
  const id = (await mk.json()).id;
  // ① 直调：无批准语义把待批改成发布 ⇒ 403（这正是批次 150 登记的缺口）
  const r1 = await patch(sec, id, { status: 'published' });
  assert.equal(r1.status, 403);
  assert.match((await r1.json()).error, /待批/);
  // ② 普通成员：先被既有角色门拦住 ⇒ 403
  const mem = await _login('2400012349');
  assert.equal((await patch(mem, id, { status: 'published', approval: { state: 'approved', mode: 'secretary' } })).status, 403);
  // ③ 支委层但档位不符：档位固化＝secretary ⇒ 组织委员不可批；且补丁自述 mode 不采信（仍 403）
  const orgc = await _login('2400012355');
  assert.equal((await patch(orgc, id, { status: 'published', approval: { state: 'approved', mode: 'secretary' } })).status, 403);
  const r3 = await patch(orgc, id, { status: 'published', approval: { state: 'approved', mode: 'branch-committee' } });
  assert.equal(r3.status, 403, '不采信补丁自述的档位（否则支委可自选档位放行自己）');
  // ④ 合法：支书带批准语义 ⇒ 200 且转 published
  const r4 = await patch(sec, id, { status: 'published', approval: { required: true, mode: 'secretary', state: 'approved', by: '2300010001', at: '2026-09-22T02:00:00.000Z' } });
  assert.equal(r4.status, 200, JSON.stringify(await r4.clone().json()));
  assert.equal((await r4.json()).status, 'published');
  // ⑤ 非待批活动不受本门约束（既有行为不变）：draft → published 直改仍放行
  const mk2 = await post(sec, { title: '普通活动乙', type: '主题党日', status: 'draft' });
  const id2 = (await mk2.json()).id;
  assert.equal((await patch(sec, id2, { status: 'published' })).status, 200, '非待批活动不拦');
  // ⑥ 终止同理：待批 → cancelled 须带 rejected 语义
  const mk3 = await post(sec, { title: '待批活动丙', type: '主题党日', status: PENDING_APPROVAL_STATUS, approval: { required: true, mode: 'secretary', state: 'pending' } });
  const id3 = (await mk3.json()).id;
  assert.equal((await patch(sec, id3, { status: 'cancelled' })).status, 403);
  assert.equal((await patch(sec, id3, { status: 'cancelled', approval: { required: true, mode: 'secretary', state: 'rejected' } })).status, 200);
});

// ── ⑩ 活动批准门的两条绕行路径收口（2026-09-22 批次 152 · 支书裁定「一并堵上」）────────
// ① 快照口（`POST /snapshot`）**只拦「不该发生的状态迁移」**——判据与 PATCH 门同源（逐行复用）；
// ② 直建口（`POST /activities`）——开启档落「待批」（同写入链）、关闭档照旧。
test('⑩ HTTP：快照口只拦不该发生的状态迁移（其余整表写入照旧放行）；直建口开启档落待批、关闭档照旧', async () => {
  const sec = await _login('2300010001');
  const mem = await _login('2400012349');
  const snapshot = (token, body) => fetch(`${_httpBase}/api/v1/snapshot`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body),
  });
  const post = (token, body) => fetch(`${_httpBase}/api/v1/activities`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ organizingScope: 'party-group', hostGroupId: 'pg-1', hostGroup: '第一党小组', ...body }),
  });
  const listAll = async (token) => (await (await fetch(`${_httpBase}/api/v1/activities`, { headers: { Authorization: `Bearer ${token}` } })).json());
  // T5（2026-09-23 批次 163）：`/snapshot` 拒收**缺集合版本号**的集合（整批 428）⇒ 直连调用须自带 `_versions`
  // （基线取自 GET /api/v1/snapshot/versions；集合在 payload 里出现就必须有版本）
  const versioned = async (token, payload) => {
    const v = (await (await fetch(`${_httpBase}/api/v1/snapshot/versions`, { headers: { Authorization: `Bearer ${token}` } })).json()).versions;
    const _versions = {};
    for (const k of Object.keys(payload)) _versions[k] = v[k] || 0;
    return { ...payload, _versions };
  };
  const setMode = (token, mode) => _patchConfig(token, { config: { policyOverrides: mode ? { activityApproval: { mode } } : null } });

  // 开启档（secretary）
  assert.equal((await setMode(sec, 'secretary')).status, 200);
  // ② 直建口：直调创建一条「已发布」⇒ 落「待批」（同写入链口径，档位固化在行上）
  const mk = await post(sec, { title: '直建活动甲', type: '主题党日', status: 'published' });
  assert.equal(mk.status, 201);
  const created = await mk.json();
  assert.equal(created.status, PENDING_APPROVAL_STATUS, '开启档时直建不再落 published');
  assert.equal(created.approval.state, 'pending');
  assert.equal(created.approval.mode, 'secretary');

  const all = await listAll(sec);
  const forged = all.map((a) => (a.id === created.id ? { ...a, status: 'published', approval: undefined } : a));
  // ①-a 偷改（无批准语义）⇒ 403，且库内该行**未变**（整表写入未落）
  const r1 = await snapshot(sec, await versioned(sec, { activities: forged }));
  assert.equal(r1.status, 403);
  assert.match((await r1.json()).error, /待批/);
  assert.equal((await listAll(sec)).find((a) => a.id === created.id).status, PENDING_APPROVAL_STATUS, '被拦后库内仍是待批');
  // ①-b 普通成员伪造批准语义 ⇒ 403（角色不符该活动固化档位，不采信行内自述）
  assert.equal((await snapshot(mem, await versioned(mem, { activities: forged.map((a) => (a.id === created.id ? { ...a, approval: { required: true, mode: 'secretary', state: 'approved' } } : a)) }))).status, 403);
  // ①-c 未变行（待批照旧待批）⇒ 照旧放行（正常同步不被拦）；带 `_versions` ⇒ 200 + {versions}
  assert.equal((await snapshot(sec, await versioned(sec, { activities: all }))).status, 200);
  // ①-d 不含 activities 键的整表写入 ⇒ 照旧放行（无集合要写，也就无版本要求）
  assert.equal((await snapshot(sec, {})).status, 204);
  // ①-e 合法批准（支书 ＋ 批准语义）⇒ 放行且转 published
  const approved = all.map((a) => (a.id === created.id
    ? { ...a, status: 'published', approval: { required: true, mode: 'secretary', state: 'approved', by: '2300010001', at: '2026-09-22T03:00:00.000Z' } }
    : a));
  assert.equal((await snapshot(sec, await versioned(sec, { activities: approved }))).status, 200);
  assert.equal((await listAll(sec)).find((a) => a.id === created.id).status, 'published');

  // 关闭档（默认）⇒ 直建口照旧（原样写入）
  assert.equal((await setMode(sec, null)).status, 200);
  const mk2 = await post(sec, { title: '直建活动乙', type: '主题党日', status: 'published' });
  assert.equal(mk2.status, 201);
  assert.equal((await mk2.json()).status, 'published', '关闭档时直建原样写入（零行为变化）');
});

// ── ⑪ 白名单扩表（2026-09-27 支书裁定「补入口，让它们真可调」）─────────────────
// 三族制度可调项入白名单：时限类（attendance/review）· 补课范围与时限（makeup）→ 纪检域；
//   篇幅字数类（thoughtReport）→ 组织域。判据＝净化值域 + 域负责人落库 + 域外拒绝 + 读侧真生效。
test('⑪ 时限 / 补课 / 篇幅三族入白名单：净化值域 + 域负责人落库 + 域外拒绝 + 读侧生效', async () => {
  // 净化：三族取值合法保留、越界钳制、类型不符丢弃
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ attendance: { entryRemindDays: 3, summaryDeadlineDays: 2, lowRateHint: 80 } }),
    { attendance: { entryRemindDays: 3, summaryDeadlineDays: 2, lowRateHint: 80 } },
  );
  assert.deepEqual(sanitizeConfigPolicyOverrides({ attendance: { lowRateHint: 150 } }), { attendance: { lowRateHint: 100 } }, '出勤率提示线钳 0–100');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ review: { overdueDays: 7, deadlineDays: 10 } }), { review: { overdueDays: 7, deadlineDays: 10 } });
  assert.deepEqual(
    sanitizeConfigPolicyOverrides({ makeup: { branchAssembly: false, partyClass: true, deadlineDays: 7 } }),
    { makeup: { branchAssembly: false, partyClass: true, deadlineDays: 7 } },
  );
  assert.deepEqual(sanitizeConfigPolicyOverrides({ makeup: { branchAssembly: 'no' } }), {}, '布尔严格（字符串丢弃）');
  assert.deepEqual(sanitizeConfigPolicyOverrides({ thoughtReport: { wordHint: 1500, wordSoftMin: 1200 } }), { thoughtReport: { wordHint: 1500, wordSoftMin: 1200 } });
  assert.deepEqual(sanitizeConfigPolicyOverrides({ thoughtReport: { wordHint: 999999 } }), { thoughtReport: { wordHint: 10000 } }, '篇幅上界钳制');

  // 域负责人落库 + 域外拒绝
  beginMockCase();
  const r1 = await savePolicyOverrides('br-b1',
    { attendance: { entryRemindDays: 3 }, review: { overdueDays: 5 }, makeup: { partyClass: false, deadlineDays: 10 } },
    { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.equal(r1.ok, true);
  assert.deepEqual(po().attendance, { entryRemindDays: 3 }, '纪检可写 attendance 节');
  assert.deepEqual(po().review, { overdueDays: 5 });
  assert.deepEqual(po().makeup, { partyClass: false, deadlineDays: 10 });
  const r2 = await savePolicyOverrides('br-b1', { thoughtReport: { wordHint: 2000, wordSoftMin: 1500 } }, { actor: { personId: '2400012355', role: 'org-commissioner' } });
  assert.equal(r2.ok, true);
  assert.deepEqual(po().thoughtReport, { wordHint: 2000, wordSoftMin: 1500 });
  // 纪检不可写组织域 thoughtReport（域外节被忽略，未落地）
  await savePolicyOverrides('br-b1', { thoughtReport: { wordHint: 3000 } }, { actor: { personId: '2400012354', role: 'disc-commissioner' } });
  assert.deepEqual(po().thoughtReport, { wordHint: 2000, wordSoftMin: 1500 }, '纪检不可改组织域 thoughtReport');

  // 读侧注入 + 新开放项真生效（补课范围/时限随参数走；makeup.js call-time 读 POLICY_DEFAULTS）
  applyBranchPolicyOverrides({ config: BR().config });
  assert.equal(POLICY_DEFAULTS.attendance.entryRemindDays, 3, '考勤录入提醒随覆盖生效');
  assert.equal(POLICY_DEFAULTS.review.overdueDays, 5);
  assert.deepEqual(POLICY_DEFAULTS.makeup, { branchAssembly: true, partyClass: false, deadlineDays: 10 }, '补课覆盖生效（未覆盖叶保持默认 branchAssembly=true）');
  assert.deepEqual(makeupDefaultActivityTypes(), ['支部党员大会'], '关掉党课后：制度硬要求类型仅剩支部党员大会');
  assert.equal(isMakeupRequired({ type: '党课' }), false, '党课不再要求补课（支部级参数生效）');
  assert.equal(isMakeupRequired({ type: '支部党员大会' }), true, '支部党员大会仍要求补课');
  assert.equal(makeupDeadlineDays(), 10, '补课时限随覆盖生效');
  assert.equal(POLICY_DEFAULTS.thoughtReport.wordHint, 2000);
  // 复位：回出厂默认
  applyBranchPolicyOverrides({ config: {} });
  assert.equal(POLICY_DEFAULTS.attendance.entryRemindDays, 1);
  assert.deepEqual(makeupDefaultActivityTypes(), ['支部党员大会', '党课']);
  assert.equal(makeupDeadlineDays(), 7);
});

// ── R1–R3（2026-09-28 批次 238 · G3-2「全量 config 引擎」收口）：**「不能调」也有台账** ──────
// 病灶：白名单（POLICY_OVERRIDABLE）之外此前是一片**模糊**——「未登记项」既可能是「制度裁决固定」
//   （本就不该放开），也可能只是「还没登记」（属于该放开）⇒ 无人能在代码近旁回答
//   「这个参数能不能调、为什么」，G3-2 因此卡在「未登记项仍写死在源码」。
// 收口：把「不能调」的一类**逐项写成数据**（`POLICY_FIXED`：kind ＋ why ＋ src），并常驻断言
//   **每个叶键恰属两类之一** ⇒ 「未登记」这个第三态被消灭（判据＝台账恒等式，不是注释）。

/** 展平 POLICY_DEFAULTS 的全部叶键路径（判据与 POLICY_FIXED / POLICY_OVERRIDABLE 同形：`.` 连接） */
function leafPaths(obj, prefix = [], out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) leafPaths(v, [...prefix, k], out);
    else out.push([...prefix, k].join('.'));
  }
  return out;
}

test('R1 每个 policy 叶键恰属「白名单」或「固定台账」两类之一（无「未登记」第三态）', () => {
  const leaves = leafPaths(POLICY_DEFAULTS);
  const white = new Set(POLICY_OVERRIDABLE.map((o) => o.path.join('.')));
  const fixed = new Set(POLICY_FIXED.map((o) => o.path.join('.')));
  const unregistered = leaves.filter((p) => !white.has(p) && !fixed.has(p));
  const ghost = [...white, ...fixed].filter((p) => !leaves.includes(p));
  assert.deepEqual(unregistered, [],
    `以下 policy 叶键**既不在白名单、也不在固定台账**（＝「未登记」，正是 G3-2 要消灭的模糊态）：\n  ${unregistered.join('\n  ')}\n` +
    '  处置：能放开的走放行程序移入 POLICY_OVERRIDABLE（须支书裁决出处）；不能放开的入 POLICY_FIXED 并写明 kind/why/src。');
  assert.deepEqual(ghost, [],
    `以下路径**在台账里但已不在 POLICY_DEFAULTS**（台账漂移，须同批删条目）：\n  ${ghost.join('\n  ')}`);
  assert.deepEqual(leaves.filter((p) => white.has(p) && fixed.has(p)), [],
    '同一叶键不得同时出现在白名单与固定台账（两表互相冒充）');
});

test('个人自我描述查阅范围是全组织统一的制度固定项', () => {
  assert.equal(POLICY_DEFAULTS.profile.selfProfileReadScope, 'self-and-branch-committee');
  const entry = POLICY_FIXED.find((item) => item.path.join('.') === 'profile.selfProfileReadScope');
  assert.equal(entry?.kind, 'institutional');
  assert.ok(entry?.why && entry?.src);
  assert.ok(!POLICY_OVERRIDABLE.some((item) => item.path.join('.') === 'profile.selfProfileReadScope'));
});

test('R2 固定台账每项写全 kind / why / src；institutional 不得混入白名单', () => {
  const KINDS = ['institutional', 'branch-default', 'display'];
  for (const o of POLICY_FIXED) {
    assert.ok(KINDS.includes(o.kind), `POLICY_FIXED 条目 ${o.path.join('.')} 的 kind 非法：${o.kind}`);
    assert.ok(o.why && o.why.length >= 8, `POLICY_FIXED 条目 ${o.path.join('.')} 缺「为什么」（why）`);
    assert.ok(o.src && o.src.length >= 4, `POLICY_FIXED 条目 ${o.path.join('.')} 缺出处（src）`);
  }
  const inst = POLICY_FIXED.filter((o) => o.kind === 'institutional').map((o) => o.path.join('.'));
  const white = new Set(POLICY_OVERRIDABLE.map((o) => o.path.join('.')));
  assert.deepEqual(inst.filter((p) => white.has(p)), [],
    'institutional（制度裁决固定）一律不得进可覆盖白名单——那属「制度项放行」，须先有支书裁决并改本节 kind');
  for (const o of POLICY_OVERRIDABLE) {
    assert.ok(o.type, `POLICY_OVERRIDABLE 条目 ${o.path.join('.')} 缺 type（净化/钳制要用）`);
    assert.ok(o.domain, `POLICY_OVERRIDABLE 条目 ${o.path.join('.')} 缺 domain（谁能改）`);
  }
});

test('R3 非空转：叶键规模与两栏条数满足恒等式（防解析写坏后断言恒真）', () => {
  const leaves = leafPaths(POLICY_DEFAULTS);
  assert.ok(leaves.length >= 24, `只解析到 ${leaves.length} 个叶键（基线 24）：展平判据可能写坏`);
  assert.ok(POLICY_OVERRIDABLE.length >= 10, `白名单只解析到 ${POLICY_OVERRIDABLE.length} 条（基线 10）`);
  assert.ok(POLICY_FIXED.length >= 8, `固定台账只解析到 ${POLICY_FIXED.length} 条（基线 8）`);
  assert.equal(POLICY_OVERRIDABLE.length + POLICY_FIXED.length, leaves.length,
    `恒等式不成立：白名单 ${POLICY_OVERRIDABLE.length} ＋ 固定台账 ${POLICY_FIXED.length} ≠ 叶键 ${leaves.length}` +
    '（R1 已逐项报差集，本式是它的量纲复核）');
  const kinds = POLICY_FIXED.reduce((m, o) => ((m[o.kind] = (m[o.kind] || 0) + 1), m), {});
  assert.ok(kinds.institutional >= 5,
    `固定台账里 institutional 只 ${kinds.institutional} 条（G3-2 判定表结论应为 7）——判据可能被改松`);
});

// ── R7-33（2026-10-22 第七轮）：考勤 / 复盘超期改为「日期 + policy」现算，不再依赖存储快照 ──
test('⑫ R7-33 考勤超期现算：历史 overdue:false 但已过补课时限 ⇒ 超期；已补课/线上参会不判', () => {
  const policy = { makeup: { deadlineDays: 7 } };
  // 存储快照写 false（历史遗留），日期已过 ⇒ 现算必须为 true
  const historical = { id: 'att-x', status: 'absent', overdue: false, recordedAt: '2026-07-01T18:00:00Z' };
  assert.equal(isAttendanceOverdue(historical, { today: '2026-07-09', policy }), true,
    '活动日 07-01 + 7 天 = 07-08；07-09 已过 ⇒ 超期（不看存储 overdue）');
  assert.equal(isAttendanceOverdue(historical, { today: '2026-07-08', policy }), false, '期限当日不算超期');
  assert.equal(isAttendanceOverdue({ ...historical, status: 'made_up' }, { today: '2026-07-09', policy }), false, '已补课不判超期');
  assert.equal(isAttendanceOverdue({ ...historical, status: 'present' }, { today: '2026-07-09', policy }), false, '已出勤不判超期');
  assert.equal(isAttendanceOverdue({ ...historical, status: 'leave', onlineAttend: true }, { today: '2026-07-09', policy }), false, '线上参会免补课 ⇒ 不判超期');
  // 天数随制度参数走：同一记录在 30 天时限下不超期
  assert.equal(isAttendanceOverdue(historical, { today: '2026-07-20', policy: { makeup: { deadlineDays: 30 } } }), false,
    '补课时限改为 30 天后，07-20 未超期');
});

test('⑬ R7-33 复盘超期现算：未提交 / 已打回按期限判；已提交、已确认不判', () => {
  const policy = { review: { deadlineDays: 10 } };
  const notSubmitted = { id: 'rev-x', activityId: 'act-x', date: '2026-07-19', overdue: false, reviewStatus: '未提交' };
  assert.equal(isReviewOverdue(notSubmitted, { today: '2026-07-30', policy }), true,
    '活动日 07-19 + 10 天 = 07-29；07-30 已过 ⇒ 超期（存储 overdue:false 不再生效）');
  assert.equal(isReviewOverdue(notSubmitted, { today: '2026-07-29', policy }), false, '期限当日不算超期');
  assert.equal(isReviewOverdue({ ...notSubmitted, submittedAt: '2026-07-20T10:00:00Z', reviewStatus: '已上传' },
    { today: '2026-07-30', policy }), false, '已提交（已上传）不判超期');
  assert.equal(isReviewOverdue({ ...notSubmitted, submittedAt: '2026-07-20T10:00:00Z', reviewStatus: '批注中' },
    { today: '2026-07-30', policy }), false, '批注中不判超期');
  assert.equal(isReviewOverdue({ ...notSubmitted, confirmedAt: '2026-07-21T10:00:00Z' },
    { today: '2026-07-30', policy }), false, '已确认不判超期');
  assert.equal(isReviewOverdue({ ...notSubmitted, submittedAt: '2026-07-20T10:00:00Z', reviewStatus: '已打回' },
    { today: '2026-07-30', policy }), true, '已打回且未重交 ⇒ 超期');
});

// ── 补课截止日按本地日（跨层正确性 1.3）─────────────────────────────
test('补课截止日 = 活动日 + 7 天（本地日）：2026-06-30 → 2026-07-07', () => {
  beginMockCase();
  const activity = { id: 'act-mk-localday', title: '补课本日口径', date: '2026-06-30', type: '支部党员大会' };
  mockDB.activities = [activity];
  mockDB.makeupTasks = [];
  const task = autoGenerateMakeupTask({
    id: 'att-mk-localday', activityId: activity.id, personId: '2400012345', status: 'absent',
  });
  assert.ok(task, '缺席 + 制度补课类型 ⇒ 生成补课任务');
  assert.equal(task.absentDate, '2026-06-30');
  assert.equal(task.deadline, '2026-07-07', '截止日按本地日 T+7，不得因 UTC 回切早一天');
});
