// role: [工程师]+[AI]
// agenda-quorum.test.mjs — AV4 正式表决硬校验（spec §3.4）红测试（fast 层，纯前端逻辑，不开服务器）：
//   支部党员大会（voteConfig.quorumCheck=true）记录「通过」前硬校验
//     (a) 实到严格超过应到人数一半；(b) 赞成票严格超过应到人数一半。
//   校验不通过抛错中止（不写 result）；弃权计入出席不计赞成；quorumCheck=false 不拦截。
//   经 recordAgendaResultForActivity 走完整校验链（与 agenda-closure-core 同入口），
//   表态数据注入 mockDB.agendaVotes —— 须与 committee-vote.js 内部同一 mockDB 实例
//   （模块缓存键含 ?v= 查询串，故此处同样带 ?v= 导入）。
// 运行：node --test server/test/agenda-quorum.test.mjs
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mockDB } from '../../docs/src/core/domain/domain.js?v=20261120a';
import { recordAgendaResultForActivity } from '../../docs/src/services/activity/agenda-follow-up.js?v=20261120a';
import { defaultVoteConfig, isVoterOutOfRoster } from '../../docs/src/services/activity/vote-config.js?v=20261120a';
import { quorumConditionHint, frozenVoterCounts } from '../../docs/src/components/governance/panels/vote-summary-panel.js?v=20261120a';
import { committeeTotalCount } from '../../docs/src/services/activity/committee-vote.js?v=20261120a';
import { bumpToken } from '../../docs/src/core/base/version-token.js?v=20261120a';

const ACT_ID = 'act-quorum';
const AGENDA_ITEM_ID = 'a1';
const ORIGINAL_VOTES = mockDB.agendaVotes;

afterEach(() => {
  mockDB.agendaVotes = ORIGINAL_VOTES;
});

/** 应到 voterIds = 2400012345..pN 的党员大会 fixture（formal/quorumCheck 可配） */
function makeActivity(total, { quorumCheck = true } = {}) {
  const voterIds = Array.from({ length: total }, (_, i) => `p${i + 1}`);
  return {
    id: ACT_ID,
    voteConfig: { mode: 'async', optionSet: 'formal', voterScope: 'formal-only', voterIds, quorumCheck },
    agenda: [{ id: AGENDA_ITEM_ID, item: '审议发展党员事项', host: '支书', result: null }],
  };
}

function vote(personId, position) {
  return { activityId: ACT_ID, agendaItemId: AGENDA_ITEM_ID, personId, position };
}

// 无记名（2026-09-12 支书裁定）行形态：参与记录（无 position）+ 计数行 tally（无 personId）
function anonParticipation(personId) {
  return { activityId: ACT_ID, agendaItemId: AGENDA_ITEM_ID, personId, votedAt: '2026-09-12T00:00:00.000Z', ballotMode: 'anonymous' };
}
function anonTally(tally) {
  return { id: `avt-${ACT_ID}-${AGENDA_ITEM_ID}`, activityId: ACT_ID, agendaItemId: AGENDA_ITEM_ID, ballotMode: 'anonymous', tally };
}

const BASE_CALL = { agendaItemId: AGENDA_ITEM_ID, result: 'passed', adapter: {}, db: {}, actorId: '2300010001' };

test('投票门槛按场景分开：党员大会正式门槛、普通支委会讨论、分工提案专用门槛', () => {
  const partyMeeting = defaultVoteConfig('branch-party-meeting');
  const committeeMeeting = defaultVoteConfig('branch-committee');
  assert.deepEqual(
    { optionSet: partyMeeting.optionSet, voterScope: partyMeeting.voterScope, quorumCheck: partyMeeting.quorumCheck },
    { optionSet: 'formal', voterScope: 'formal-only', quorumCheck: true },
  );
  assert.deepEqual(
    { optionSet: committeeMeeting.optionSet, voterScope: committeeMeeting.voterScope, quorumCheck: committeeMeeting.quorumCheck },
    { optionSet: 'deliberative', voterScope: 'committee', quorumCheck: false },
  );
  assert.equal(defaultVoteConfig('party-lecture'), null, '非决策活动不配置线上表决门槛');
});

test('quorumCheck=true：出席不足拦截（1/4 表态，未严格超过应到人数一半），抛错且不写 result', async () => {
  mockDB.agendaVotes = [vote('2400012345', 'approve')];
  const activity = makeActivity(4);
  await assert.rejects(
    recordAgendaResultForActivity({ activity, ...BASE_CALL }),
    (e) => e instanceof Error
      && e.message.includes('过半数出席方可表决（当前 1/4 已表态）')
      && e.message.includes('可督促未表态党员表态'),
  );
  assert.equal(activity.agenda[0].result, null, '拦截时不得写入 result');
});

test('quorumCheck=true：偶数应到恰好半数出席仍须拦截', async () => {
  mockDB.agendaVotes = [vote('2400012345', 'approve'), vote('2400012346', 'approve')];
  const activity = makeActivity(4);
  await assert.rejects(
    recordAgendaResultForActivity({ activity, ...BASE_CALL }),
    (e) => e instanceof Error
      && e.message.includes('过半数出席方可表决（当前 2/4 已表态）'),
  );
  assert.equal(activity.agenda[0].result, null, '恰好半数出席时不得记录通过');
});

test('quorumCheck=true：出席达标但赞成不足拦截（2 approve + 1 abstain / 4）', async () => {
  mockDB.agendaVotes = [vote('2400012345', 'approve'), vote('2400012346', 'approve'), vote('2400012347', 'abstain')];
  const activity = makeActivity(4);
  await assert.rejects(
    recordAgendaResultForActivity({ activity, ...BASE_CALL }),
    (e) => e instanceof Error
      && e.message.includes('赞成未超过应到会有表决权党员的半数（2/4）')
      && e.message.includes('可继续沟通争取赞成票'),
  );
  assert.equal(activity.agenda[0].result, null, '拦截时不得写入 result');
});

test('quorumCheck=true：弃权计入出席（不计入赞成）——abstain 使出席过线，赞成仍不足按赞成拦截', async () => {
  // 应到 5：出席需 ≥ ceil(5/2)=3。2 approve + 2 abstain → 出席 4 达标（弃权不计入则 2<3 会按出席拦截）、
  // 赞成 2 ≤ 2.5 不足（abstain 误计赞成则 4>2.5 会放行）→ 命中赞成不足分支即双向证明。
  mockDB.agendaVotes = [
    vote('2400012345', 'approve'), vote('2400012346', 'approve'),
    vote('2400012347', 'abstain'), vote('2400012348', 'abstain'),
  ];
  const activity = makeActivity(5);
  await assert.rejects(
    recordAgendaResultForActivity({ activity, ...BASE_CALL }),
    (e) => e instanceof Error
      && e.message.includes('赞成未超过')
      && !e.message.includes('过半数出席方可表决'),
  );
});

test('quorumCheck=true：出席与赞成均达标放行（2 approve + 1 abstain / 3，弃权不计赞成）', async () => {
  // 应到 3：出席需 ≥ 2、赞成需 > 1.5（≥ 2）。2 approve + 1 abstain → 出席 3 达标、赞成 2 达标。
  mockDB.agendaVotes = [
    vote('2400012345', 'approve'), vote('2400012346', 'approve'), vote('2400012347', 'abstain'),
  ];
  const updated = await recordAgendaResultForActivity({ activity: makeActivity(3), ...BASE_CALL });
  assert.equal(updated.agenda[0].result, 'passed', '达标应放行并记录通过');
  assert.equal(updated.agenda[0].recordedBy, '2300010001');
});

test('quorumCheck=false：不拦截（无任何表态也放行）', async () => {
  mockDB.agendaVotes = [];
  const updated = await recordAgendaResultForActivity({
    activity: makeActivity(4, { quorumCheck: false }),
    ...BASE_CALL,
  });
  assert.equal(updated.agenda[0].result, 'passed', 'quorumCheck=false 不做门禁');
});

// ── 无记名（2026-09-12 支书裁定）：门槛/结果按 应到/实到 + tally 计算，不依赖逐人选项 ──
test('无记名：赞成取自 tally（无逐人 position 亦放行）', async () => {
  // 应到 3：实到需 ≥2、赞成需 >1.5。2 条参与记录 + tally{approve:2} → 放行；
  // 若误按逐人 position 计（无 position）则赞成 0 → 会被赞成门禁拦截，此断言即证明取自 tally。
  mockDB.agendaVotes = [anonParticipation('2400012345'), anonParticipation('2400012346'), anonTally({ approve: 2 })];
  const updated = await recordAgendaResultForActivity({ activity: makeActivity(3), ...BASE_CALL });
  assert.equal(updated.agenda[0].result, 'passed', '无记名赞成取自 tally 应放行');
});

test('无记名：弃权计入实到、不计赞成（tally abstain）', async () => {
  // 应到 3：2 参与（tally approve 1 + abstain 1）→ 实到 2 达标、赞成 1 ≤1.5 不足 → 按赞成拦截。
  mockDB.agendaVotes = [
    anonParticipation('2400012345'), anonParticipation('2400012346'), anonTally({ approve: 1, abstain: 1 }),
  ];
  await assert.rejects(
    recordAgendaResultForActivity({ activity: makeActivity(3), ...BASE_CALL }),
    (e) => e instanceof Error && e.message.includes('赞成未超过') && !e.message.includes('过半数出席方可表决'),
  );
});

test('无记名：实到按参与记录判定（出席不足拦截，含可督促提示）', async () => {
  // 应到 4：仅 1 条参与记录（tally 记 approve 1）→ 实到 1 未严格超过 2 → 出席门禁拦截。
  mockDB.agendaVotes = [anonParticipation('2400012345'), anonTally({ approve: 1 })];
  await assert.rejects(
    recordAgendaResultForActivity({ activity: makeActivity(4), ...BASE_CALL }),
    (e) => e instanceof Error
      && e.message.includes('过半数出席方可表决（当前 1/4 已表态）')
      && e.message.includes('可督促未表态党员表态'),
  );
});

// ── 汇总卡提示 ↔ 执行判据同口径（跨层正确性 1.4）─────────────────────
test('通过条件提示与执行判据一致：应到 6 人 ⇒ 出席 / 赞成均需 ≥ 4（> 应到/2）', () => {
  const hint = quorumConditionHint(6);
  assert.equal((hint.match(/≥ 4 人/g) || []).length, 2, '两处门槛都是 ≥4（floor(6/2)+1）');
  assert.ok(!/≥ 3/.test(hint), '不得沿用 ceil(6/2)=3 的旧口径');
  assert.match(quorumConditionHint(10), /≥ 6 人/g, '偶数应到同样取 floor(total/2)+1');
});

// ── T8（2026-11-16 支书裁定）：分母冻结 / 已转出单列 / 支委总数缓存版本戳 ─────────
test('T8 冻结应到名单：C 已转出 ⇒ 分母 3 / 未表态 2 / 已转出 1', () => {
  const counts = frozenVoterCounts({
    voterIds: ['A', 'B', 'C'], votedIds: [], excludedOf: (id) => id === 'C',
  });
  assert.equal(counts.total, 3, '分母 = 开会时冻结的名单，不因成员转出变小');
  assert.equal(counts.pending, 2, '未表态 = 冻结名单 − 已表态 − 已转出 / 滞留');
  assert.deepEqual(counts.excluded, ['C'], '已转出者单列，不混进未表态');
});

test('T8 已表态后才转出 ⇒ 不进「已转出，不计」（只从未表态里移出，不重复扣减）', () => {
  const counts = frozenVoterCounts({
    voterIds: ['A', 'B', 'C'], votedIds: ['A', 'C'], excludedOf: (id) => id === 'C',
  });
  assert.equal(counts.voted, 2, '已表态计数不变');
  assert.deepEqual(counts.excluded, [], '已表态的转出者不再进「已转出，不计」');
  assert.equal(counts.pending, 1, '仅 B 未表态');
});

test('T8 已转出 / 滞留判据只用人员档案既有事实（离开在册读链 / 在册状态滞留）', () => {
  const previous = mockDB.users;
  mockDB.users = [
    { id: 'v8-a', name: '甲' },
    { id: 'v8-d', name: '滞留丁', residenceStatus: '滞留' },
  ];
  try {
    assert.equal(isVoterOutOfRoster('v8-a'), false, '仍在册 ⇒ 计入未表态');
    assert.equal(isVoterOutOfRoster('v8-c'), true, '已不在在册读链（转出＝软标记移出）⇒ 不计');
    assert.equal(isVoterOutOfRoster('v8-d'), true, '在册状态滞留 ⇒ 不计');
  } finally {
    mockDB.users = previous;
  }
});

test('T8 支委总数缓存按版本戳失效：成员变动 / 表态后重算（不用 TTL 猜）', () => {
  const previous = mockDB.users;
  const before = committeeTotalCount();
  try {
    mockDB.users = [...(Array.isArray(previous) ? previous : []),
      { id: 'v8-committee', name: '缓存测试委员', role: 'secretary' }];
    assert.equal(committeeTotalCount(), before, '未 bump 前命中缓存（证明确有缓存，不是恒算）');
    bumpToken('member');
    assert.equal(committeeTotalCount(), before + 1, '成员变动后按版本戳重算');
    mockDB.users = previous;
    bumpToken('agendaVotes');
    assert.equal(committeeTotalCount(), before, '表态版本戳同样触发重算（名单已复原）');
  } finally {
    mockDB.users = previous;
  }
});
