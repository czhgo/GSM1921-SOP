// server/test/permission-gate.test.mjs — 资源级写角色门（P3 上线前收紧，2026-09-03）
// design §7 登记项落地验证：
//   branches/appointmentRecords/users 写 → 仅 party-staff（403 for 支部成员）
//   reviewRequests POST → 本支部支委层（同支部）；PATCH/DELETE → party-staff（防自批）
//   activities 写门（2026-09-13 dogfood 权限专项）：支委层可写、组长限党小组会/主题党日、其余 403
//   notices 写门（2026-09-13 dogfood 权限专项）：发布=支书/副支书/组织/宣传；管理=发布者+纪检
//
// 自包含：createApp(:memory:) + seedDatabase；HTTP 直连（无浏览器）。

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed.js';
import { ACTIVITIES } from '../../docs/src/data/mock/activities.js?v=20261120a';

const ACT6_TITLE = ACTIVITIES.find((a) => a.id === 'act-6').title;

let server, base;

before(async () => {
  const app = createApp({ dbPath: ':memory:' });
  await seedDatabase(app.locals.db);
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.closeAllConnections?.();
  return new Promise((resolve) => server.close(resolve));
});

/** 登录拿 token + user（user 含 role/branchId） */
async function login(personId) {
  const res = await fetch(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ personId }),
  });
  assert.equal(res.status, 200, `登录失败 ${personId}`);
  return res.json();
}

function authHeaders(token) {
  // 批次 564：整行写口要求 If-Match；本文件只验权限门，用 `*` 显式强制写（版本冲突另见 if-match.test.mjs）
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'If-Match': '*' };
}

test('资源写角色门：治理档案写仅限 party-staff，支部成员一律 403', async () => {
  const { token: secToken } = await login('2300010001');   // 储子禾 支书（支部 br-b1）
  const { token: pcToken } = await login('9000000001');   // 党委组织员

  // 支部成员建支部 → 403
  const r1 = await fetch(`${base}/api/v1/branches`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({ name: '越权支部' }),
  });
  assert.equal(r1.status, 403, '支部成员不得创建支部');
  // 支部成员改任命记录 → 403
  const r2 = await fetch(`${base}/api/v1/appointmentRecords/x-1`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ to: 'x' }),
  });
  assert.equal(r2.status, 403, '支部成员不得写任期记录');
  // 支部成员改 users（自封角色）→ 403
  const r3 = await fetch(`${base}/api/v1/users/2300010001`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: 'secretary' }),
  });
  assert.equal(r3.status, 403, '支部成员不得直接改写用户角色');
  // 党委组织员建支部 → 201
  const r4 = await fetch(`${base}/api/v1/branches`, {
    method: 'POST', headers: authHeaders(pcToken),
    body: JSON.stringify({ name: '党委权限测试支部', type: '测试' }),
  });
  assert.equal(r4.status, 201, '党委组织员可创建支部');
});

test('reviewRequests：本支部支委可提交，党委可审批，异支部/非支委/普通成员被拒', async () => {
  const { token: secToken } = await login('2300010001');    // br-b1 支书
  const { token: pcToken } = await login('9000000001');    // 党委组织员
  const { token: p5Token } = await login('2400012349');      // 普通成员（非支委）

  // ① 本支书提交 → 201（payload 镜像 services/governance/review-request.js：status/createdAt 由服务层补）
  const create = await fetch(`${base}/api/v1/reviewRequests`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({ branchId: 'br-b1', type: 'develop-node', title: '权限门测试上报', content: '内容', status: 'pending', submittedBy: '2300010001', createdAt: new Date().toISOString() }),
  });
  assert.equal(create.status, 201, '本支部支委层可提交上报');
  const row = await create.json();
  assert.ok(row.id, '返回记录含 id');
  assert.equal(row.status, 'pending');

  // ② 支书不得自己审批（PATCH）→ 403（防自批）
  const selfApprove = await fetch(`${base}/api/v1/reviewRequests/${row.id}`, {
    method: 'PATCH', headers: authHeaders(secToken),
    body: JSON.stringify({ status: 'approved', decidedBy: '2300010001' }),
  });
  assert.equal(selfApprove.status, 403, '支书不得自批上报');

  // ③ 普通成员提交 → 403（非支委）
  const memberSubmit = await fetch(`${base}/api/v1/reviewRequests`, {
    method: 'POST', headers: authHeaders(p5Token),
    body: JSON.stringify({ branchId: 'br-b1', type: 'activity-report', title: '普通成员越权上报', content: 'x' }),
  });
  assert.equal(memberSubmit.status, 403, '普通成员不得提交上报');

  // ④ 党委组织员审批 → 200（状态闭环）
  const approve = await fetch(`${base}/api/v1/reviewRequests/${row.id}`, {
    method: 'PATCH', headers: authHeaders(pcToken),
    body: JSON.stringify({ status: 'approved', decidedBy: '9000000001', decidedAt: new Date().toISOString(), decisionNote: '同意' }),
  });
  assert.equal(approve.status, 200, '党委组织员可审批上报');
  const approved = await approve.json();
  assert.equal(approved.status, 'approved');
});

// dogfood 权限专项（2026-09-13）：activities 已设写门——非支委层一律 403（此前「未设门＝登录即可创建」，
// 真机探针实测普通成员可 POST 建「支委会」活动、可 PATCH 篡改 voteConfig.voterIds）；组长限党小组会/主题党日。
test('活动写门：支委层可建；普通成员 403；组长限党小组会/主题党日；未登录 401', async () => {
  const { token } = await login('2300010001'); // 支书（支委层）
  const ok = await fetch(`${base}/api/v1/activities`, {
    method: 'POST', headers: authHeaders(token),
    body: JSON.stringify({ title: '权限门回归活动', date: '2026-09-10', type: '主题党日', organizingScope: 'party-group', hostGroupId: 'pg-1', hostGroup: '第一党小组' }),
  });
  assert.equal(ok.status, 201, '支书（支委层）可创建活动');

  const { token: partToken } = await login('2400012347'); // 普通成员
  const memberTry = await fetch(`${base}/api/v1/activities`, {
    method: 'POST', headers: authHeaders(partToken),
    body: JSON.stringify({ title: '普通成员越权建支部党员大会', date: '2026-09-20', type: '支部党员大会' }),
  });
  assert.equal(memberTry.status, 403, '普通成员不得创建活动');

  const memberPatch = await fetch(`${base}/api/v1/activities/act-31`, {
    method: 'PATCH', headers: authHeaders(partToken),
    body: JSON.stringify({ voteConfig: { optionSet: 'formal', ballotMode: 'anonymous', voterIds: ['2400012347'] } }),
  });
  assert.equal(memberPatch.status, 403, '普通成员不得篡改活动（含表决名单）');

  const { token: leaderToken } = await login('2400012345'); // 党小组组长
  const leaderBad = await fetch(`${base}/api/v1/activities`, {
    method: 'POST', headers: authHeaders(leaderToken),
    body: JSON.stringify({ title: '组长越权建支委会', date: '2026-09-20', type: '支委会' }),
  });
  assert.equal(leaderBad.status, 403, '组长不得创建支委会（限党小组会/主题党日）');
  const leaderOk = await fetch(`${base}/api/v1/activities`, {
    method: 'POST', headers: authHeaders(leaderToken),
    body: JSON.stringify({ title: '组长建党小组会', date: '2026-09-20', type: '党小组会', organizingScope: 'party-group', hostGroupId: 'pg-1' }),
  });
  assert.equal(leaderOk.status, 201, '组长可创建党小组会');

  const anon = await fetch(`${base}/api/v1/activities`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'x' }),
  });
  assert.equal(anon.status, 401, '未登录仍被拒');
});

// dogfood 权限专项（2026-09-13）：notices 写门——发布=支书/副支书/组织/宣传；管理（编辑/删除）=发布者+纪检；
// 此前仅 requireAuth → 任一登录成员可直连写通知（前端有白名单、后端全开的前后端不一致），现同源 constants.js。
test('通知写门：支书/副支书/组织/宣传可发布；纪检仅可管理；普通成员 403；未登录 401', async () => {
  const { token: secTok } = await login('2300010001');
  const { token: depTok } = await login('2300010002');
  const { token: orgTok } = await login('2400012355');
  const { token: propTok } = await login('2400012356');
  const { token: discTok } = await login('2400012354');
  const { token: partTok } = await login('2400012347');
  const payload = JSON.stringify({ title: '权限门-通知', content: 'x', priority: 'normal' });
  const cases = [
    ['支书', secTok, 201], ['副支书', depTok, 201], ['组织委员', orgTok, 201],
    ['宣传委员', propTok, 201], ['纪检委员', discTok, 403], ['普通成员', partTok, 403],
  ];
  for (const [who, tok, expect] of cases) {
    const r = await fetch(`${base}/api/v1/notices`, { method: 'POST', headers: authHeaders(tok), body: payload });
    assert.equal(r.status, expect, `${who}发布通知应为 ${expect}`);
  }

  // 纪检：管理位（编辑）应放行
  const list = await (await fetch(`${base}/api/v1/notices`, { headers: authHeaders(secTok) })).json();
  const target = list.find((n) => n.title === '权限门-通知');
  assert.ok(target, '通知已写入');
  const patch = await fetch(`${base}/api/v1/notices/${target.id}`, {
    method: 'PATCH', headers: authHeaders(discTok), body: JSON.stringify({ title: '权限门-通知（纪检改名）' }),
  });
  assert.equal(patch.status, 200, '纪检委员可管理（编辑）通知');
  // 普通成员：删除应被拒
  const del = await fetch(`${base}/api/v1/notices/${target.id}`, { method: 'DELETE', headers: authHeaders(partTok) });
  assert.equal(del.status, 403, '普通成员不得删除通知');
  const okDel = await fetch(`${base}/api/v1/notices/${target.id}`, { method: 'DELETE', headers: authHeaders(orgTok) });
  assert.equal(okDel.status, 204, '组织委员（发布者层）可删除通知（204 No Content）');

  const anon = await fetch(`${base}/api/v1/notices`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload,
  });
  assert.equal(anon.status, 401, '未登录仍被拒');

  // R-22（2026-09-13）：旧「系统派生」放行通道已关闭——客户端自述 systemDerived 不再放行。
  // 任一登录成员伪造该标记发广播通知一律 403（生成权改由服务端注册表 + POST /api/v1/system-notices）。
  const forged = await fetch(`${base}/api/v1/notices`, {
    method: 'POST', headers: authHeaders(partTok),
    body: JSON.stringify({ title: '伪造系统派生-思想汇报已提交', content: 'x', systemDerived: true, targetUrl: 'workspace/org.html?tab=thought-review' }),
  });
  assert.equal(forged.status, 403, '伪造 systemDerived 标记不再放行（403）');
});

// R-22（2026-09-13）：系统派生通知生成权收归服务端 —— POST /api/v1/system-notices
//   · 合法 kind 且 actor 有资格 → 201（标题/落点来自服务端 build，不采信客户端 payload 同名伪造值）
//   · 同 kind 但 actor 无资格 → 403；未知 kind → 400；未登录 → 401
//   · 授权基于「业务对象是否存在 + actor 与该对象的关系」服务端复算（不信客户端）
test('系统派生通知端点：合法 kind 201（服务端生成文案/落点）；无资格 403；未知 kind 400；未登录 401', async () => {
  const { token: partTok } = await login('2400012347');    // 普通成员（思想汇报提交人本人）
  const { token: orgTok } = await login('2400012355');    // 组织委员（有权阅处角色）
  const { token: discTok } = await login('2400012354');   // 纪检委员（非提交人/非阅处角色）

  // R-23（2026-09-13）：思想汇报已建服务端表 thought_reports → authorize 按表复算（不再采信客户端自述）。
  // 先写入汇报行（随快照同步的同一张表；此处用通用资源写口落一行做授权对象）。
  const trId = 'tr-20260913-1';
  const createTr = await fetch(`${base}/api/v1/thoughtReports`, {
    method: 'POST', headers: authHeaders(partTok),
    body: JSON.stringify({ id: trId, personId: '2400012347', personName: '普通成员', title: '思想汇报', reviewStatus: 'pending' }),
  });
  assert.equal(createTr.status, 201, '思想汇报落服务端表 thought_reports');

  // ① 提交人本人 + 表内存在该汇报 → 201，且文案/落点取服务端模板（不采信客户端伪造 title/targetUrl）
  const okRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(partTok),
    body: JSON.stringify({
      kind: 'thought-report-submitted',
      sourceId: trId,
      payload: { personId: '2400012347', personName: '普通成员', title: '伪造标题', targetUrl: 'evil.html' },
    }),
  });
  assert.equal(okRes.status, 201, '提交人本人可触发思想汇报系统通知（表内存在该汇报）');
  const okNotice = await okRes.json();
  assert.equal(okNotice.title, '思想汇报已提交', '标题来自服务端 build（不采信 payload 的 title）');
  assert.equal(okNotice.targetUrl, `thought-report.html?id=${trId}`, '落点由服务端按 sourceId 派生（F02：直达思想汇报详情页）');
  assert.deepEqual(okNotice.audience, ['org-commissioner'], 'R-23：受众锁定组织委员（阅处功能位），不再全站广播');
  // 落库核对（非仅响应）——R3-P1（F-06）：该通知受众为组织委员，读回须用阅处角色账号
  const list2 = await (await fetch(`${base}/api/v1/notices`, { headers: authHeaders(orgTok) })).json();
  const stored = list2.find((n) => n.id === okNotice.id);
  assert.ok(stored, '通知已落库 notices 表');
  assert.equal(stored.title, '思想汇报已提交', '落库标题为服务端生成');

  // ①b 组织委员（有权阅处角色）+ 表内存在该汇报 → 201
  const orgRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(orgTok),
    body: JSON.stringify({ kind: 'thought-report-submitted', sourceId: trId, payload: {} }),
  });
  assert.equal(orgRes.status, 201, '组织委员（有权阅处角色）可触发（表内存在该汇报）');

  // ② 表内存在该汇报，但 actor 既非提交人也非阅处角色（纪检委员）→ 403
  const denyRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(discTok),
    body: JSON.stringify({ kind: 'thought-report-submitted', sourceId: trId, payload: { personId: '2400012347', personName: 'x' } }),
  });
  assert.equal(denyRes.status, 403, '非提交人/非阅处角色不得触发该 kind');

  // ②b R-23 收紧：服务端表中**无**该汇报 → 403（即便自述 personId 等于本人，杜绝凭空伪造）
  const ghostRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(partTok),
    body: JSON.stringify({ kind: 'thought-report-submitted', sourceId: 'tr-does-not-exist', payload: { personId: '2400012347', personName: '普通成员' } }),
  });
  assert.equal(ghostRes.status, 403, '服务端无该汇报 → 403（不再采信客户端自述 personId）');

  // ③ db 类 kind（考勤确认）：纪检对存在的活动（act-31，organizer=2400012355）→ 201；普通成员 → 403
  const attOk = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(discTok),
    body: JSON.stringify({ kind: 'attendance-confirmed', sourceId: 'act-31', payload: { activityTitle: '被伪造的活动名' } }),
  });
  assert.equal(attOk.status, 201, '纪检委员可触发考勤确认系统通知（活动存在）');
  const attNotice = await attOk.json();
  assert.equal(attNotice.targetType, 'activity');
  assert.equal(attNotice.targetId, 'act-31', '落点 targetId 由服务端 sourceId 派生');
  const attDeny = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(partTok),
    body: JSON.stringify({ kind: 'attendance-confirmed', sourceId: 'act-31', payload: {} }),
  });
  assert.equal(attDeny.status, 403, '普通成员不得触发考勤确认系统通知');

  // ④ 未知 kind → 400（附可懂文案）
  const unknown = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(partTok),
    body: JSON.stringify({ kind: 'no-such-kind', sourceId: 'x', payload: {} }),
  });
  assert.equal(unknown.status, 400, '未知 kind → 400');
  assert.match((await unknown.json()).error, /未知/);

  // ⑤ 未登录 → 401
  const anon = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'thought-report-submitted', sourceId: 'tr-3', payload: {} }),
  });
  assert.equal(anon.status, 401, '未登录 → 401');
});

// V-7（2026-10-01 批次 324 · 支书裁甲）：纪检侧「催当事人」——服务端 kind `makeup-remind`
//   · 授权＝**仅纪检委员**（补课闭环责任人）＋ 补课任务存在（表 `makeup_tasks`）；展示值按表复算；
//   · 受众＝**到人定向**（`audiencePersons`=当事人一人）——不发角色广播（全支部不该看到「催某人」），
//     与 V-7 裁定「当事人本人是补课主体」一致。
test('补课催办通知（V-7 裁甲）：纪检委员可触发且受众到人定向；非纪检 403；任务不存在 403', async () => {
  const { token: discTok } = await login('2400012354');   // 纪检委员（补课闭环责任人）
  const { token: secTok } = await login('2300010001');    // 支书（非纪检——V-7 裁定该链责任在纪检）

  const mkId = 'mk-v7-1';
  const createMk = await fetch(`${base}/api/v1/makeupTasks`, {
    method: 'POST', headers: authHeaders(discTok),
    body: JSON.stringify({
      id: mkId, personId: '2400012347', personName: '普通成员', activityId: 'act-31',
      activityName: '支部党员大会', deadline: '2026-10-08', status: 'pending',
    }),
  });
  assert.equal(createMk.status, 201, '补课任务落服务端表 makeup_tasks');

  // ① 纪检 + 任务存在 → 201；标题/受众/正文由服务端 build（不采信 payload 同名伪造值）
  const okRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(discTok),
    body: JSON.stringify({ kind: 'makeup-remind', sourceId: mkId, payload: { personId: 'p99', title: '伪造标题' } }),
  });
  assert.equal(okRes.status, 201, '纪检委员可催当事人（补课任务存在）');
  const notice = await okRes.json();
  assert.equal(notice.title, '补课材料待补齐', '标题来自服务端 build（不采信 payload 的 title）');
  assert.deepEqual(notice.audiencePersons, ['2400012347'], '受众＝到人定向（当事人一人，取表内 personId，不采信 payload）');
  assert.equal(notice.audience, undefined, '不设角色广播（该通知只给当事人）');
  assert.ok(String(notice.content).includes('支部党员大会'), '正文按表复算缺席活动名');

  // ② 非纪检（支书）→ 403（V-7：组织委员不承担该链任何动作、支书也不代发）
  const denyRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(secTok),
    body: JSON.stringify({ kind: 'makeup-remind', sourceId: mkId, payload: {} }),
  });
  assert.equal(denyRes.status, 403, '非纪检委员不得触发补课催办');

  // ③ 服务端无该补课任务 → 403（杜绝凭空催办）
  const ghostRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(discTok),
    body: JSON.stringify({ kind: 'makeup-remind', sourceId: 'mk-does-not-exist', payload: {} }),
  });
  assert.equal(ghostRes.status, 403, '服务端无该补课任务 → 403');
});

// 批次 330（2026-10-01 · 支书裁「补：通知原组织者」）：转交组织者**生效后**知会被退出的原组织者
//   —— 服务端 kind `organizer-transferred`
//   · 授权：① **支委层**（转交可发起人＝支书 / 副支书 / 组织委员）；
//           ② **被退出的原组织者本人**（`payload.removedPersonId === actor.id`）⇒ 受众＝他自己，
//              只可能伤及本人 ⇒ 不构成「给任意人发『你被换下了』」的面；
//   · 展示值：**项目名按表复算**（`activities.title`）——不采信 payload 同名伪造值；
//   · 受众：**到人定向**（`audiencePersons`＝被退出的原组织者一人），**不设角色广播**。
test('转交组织者通知（批次 330 裁）：支委层可触发且项目名按表复算；非支委且非本人 403；对象不存在 403', async () => {
  const { token: secTok } = await login('2300010001');  // 支书（支委层 → 可触发）
  const { token: memTok } = await login('2400012347');   // 普通成员（非支委）

  // ① 支委层 + 活动存在 → 201；标题/受众/正文由服务端 build（不采信 payload 同名伪造值）
  const okRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(secTok),
    body: JSON.stringify({
      kind: 'organizer-transferred', sourceId: 'act-6',
      payload: { removedPersonId: '2400012345', projectName: '伪造项目名', fromName: '甲', toName: '乙' },
    }),
  });
  assert.equal(okRes.status, 201, '支委层可发「组织者已转交」知会');
  const notice = await okRes.json();
  assert.equal(notice.title, '组织者已变更');
  assert.deepEqual(notice.audiencePersons, ['2400012345'], '受众＝到人定向（被退出的原组织者一人）');
  assert.equal(notice.audience, undefined, '不设角色广播（不该让全支部看到「某人被换下」）');
  assert.ok(String(notice.content).includes(ACT6_TITLE),
    '项目名按表复算（不采信 payload 的伪造 projectName；标题取种子 act-6）');
  assert.equal(notice.targetType, 'activity', '活动 → targetType=activity');

  // ② 普通成员 + 把「被退出者」写成别人 → 403（非支委且非本人）
  const denyRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(memTok),
    body: JSON.stringify({ kind: 'organizer-transferred', sourceId: 'act-6', payload: { removedPersonId: '2400012345' } }),
  });
  assert.equal(denyRes.status, 403, '普通成员不得给他人生成该知会');

  // ③ 普通成员 + 被退出者＝自己 → 201（受众＝他自己）
  const selfRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(memTok),
    body: JSON.stringify({ kind: 'organizer-transferred', sourceId: 'act-6', payload: { removedPersonId: '2400012347' } }),
  });
  assert.equal(selfRes.status, 201, '原组织者本人可触发（受众＝本人）');

  // ④ 服务端无该活动 → 403（杜绝凭空知会）
  const ghostRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(secTok),
    body: JSON.stringify({ kind: 'organizer-transferred', sourceId: 'act-does-not-exist', payload: { removedPersonId: '2400012345' } }),
  });
  assert.equal(ghostRes.status, 403, '服务端无该活动 → 403');
});

// 批次 573（2026-11-19 · `D-885` / SOP-B-17）：**解除**组织者指定（无接手人）⇒ 给被解除者发「更正」
//   —— 服务端 kind `organizer-designation-corrected`（与「转交」分列，防两种语义混用）
test('解除组织者指定通知（D-885）：支委层可触发且项目名按表复算；非支委且非本人 403；对象不存在 403', async () => {
  const { token: secTok } = await login('2300010001');  // 支书（支委层 → 可触发）
  const { token: memTok } = await login('2400012347');   // 普通成员（非支委）

  const okRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(secTok),
    body: JSON.stringify({
      kind: 'organizer-designation-corrected', sourceId: 'act-6',
      payload: { removedPersonId: '2400012345', projectName: '伪造项目名', removedName: '甲' },
    }),
  });
  assert.equal(okRes.status, 201, '支委层可发「组织者指定已解除」更正');
  const notice = await okRes.json();
  assert.equal(notice.title, '组织者指定已解除');
  assert.deepEqual(notice.audiencePersons, ['2400012345'], '受众＝到人定向（被解除者本人）');
  assert.equal(notice.audience, undefined, '不设角色广播');
  assert.ok(String(notice.content).includes(ACT6_TITLE), '项目名按表复算（不采信 payload 伪造值）');
  assert.equal(notice.targetType, 'activity', '活动 → targetType=activity');

  const denyRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(memTok),
    body: JSON.stringify({ kind: 'organizer-designation-corrected', sourceId: 'act-6', payload: { removedPersonId: '2400012345' } }),
  });
  assert.equal(denyRes.status, 403, '普通成员不得给他人生成该更正');

  const ghostRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(secTok),
    body: JSON.stringify({ kind: 'organizer-designation-corrected', sourceId: 'act-does-not-exist', payload: { removedPersonId: '2400012345' } }),
  });
  assert.equal(ghostRes.status, 403, '服务端无该活动 → 403');
});

// 批次 575（2026-11-19 · `D-887` / `SOP-B-27`）：进入「发展对象」的服务端硬门
//   ① 无支委会讨论通过留痕 ⇒ 422；② 有留痕但培养考察期未满（默认 12 个月）⇒ 422；③ 有留痕且满期 ⇒ 200。
test('推荐发展对象服务端硬门（D-887）：无决议 422 / 未满一年 422 / 满一年 200', async () => {
  const { token } = await login('2300010001'); // 支书
  const postStage = (body) => fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(token), body: JSON.stringify(body),
  });
  const monthsAgo = (n) => {
    const d = new Date(); d.setMonth(d.getMonth() - n);
    const pad = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  // ① 无讨论留痕 ⇒ 422
  const noRecord = await postStage({ developStage: '发展对象', developStageSince: monthsAgo(20) });
  assert.equal(noRecord.status, 422, '无支委会讨论通过留痕必须拒绝');

  // 造一条「讨论通过」留痕（服务端口径：recordAgendaResult 只对通过者建，meetingResult=passed）
  const rec = await fetch(`${base}/api/v1/member-change-requests`, {
    method: 'POST', headers: authHeaders(token),
    body: JSON.stringify({
      activityId: 'act-6', agendaItemId: 'ag-gate-test', personId: '2400012345',
      fromStage: '积极分子', toStage: '发展对象', meetingResult: 'passed',
    }),
  });
  assert.ok([200, 201].includes(rec.status), `讨论留痕应可写入，实测 ${rec.status}`);

  // ② 有留痕但未满 12 个月 ⇒ 422
  const tooShort = await postStage({ developStage: '发展对象', developStageSince: monthsAgo(1) });
  assert.equal(tooShort.status, 422, '培养考察期未满必须拒绝');

  // ③ 有留痕且满 12 个月 ⇒ 200
  const ok = await postStage({ developStage: '发展对象', developStageSince: monthsAgo(13) });
  assert.equal(ok.status, 200, '有决议且满一年应放行');
  assert.equal((await ok.json()).developStage, '发展对象');
});

// C-2 方案 B（2026-09-11 支书批）：名册成员变更确认链「支书阶段写入」语义端点权限边界
// POST /api/v1/members/:id/develop-stage —— 仅支书（SECRETARY_ROLES）+ 同支部；字段仅 developStage。
test('成员变更确认链阶段端点：支书/副支书本支部 200 且落库；非支书侧 403；跨支部 403；白名单/枚举 422', async () => {
  const { token: secToken } = await login('2300010001');      // br-b1 支书
  const { token: depToken } = await login('2300010002');      // br-b1 副支书（副书同权 2026-09-11）
  const { token: orgToken } = await login('2400012355');      // br-b1 组织委员（非支书侧）
  const { token: partToken } = await login('2400012347');      // br-b1 普通成员
  const { token: pcToken } = await login('9000000001');      // 党委组织员（组织级，非支书侧）
  const getStage = async (uid) => {
    const res = await fetch(`${base}/api/v1/users`, { headers: authHeaders(secToken) });
    return (await res.json()).find((u) => u.id === uid)?.developStage;
  };

  // ① 支书本支部推进 2400012345 阶段 → 200 + 实际落库
  const ok = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({ developStage: '预备党员' }),
  });
  assert.equal(ok.status, 200, '支书本支部可推进阶段');
  const okRow = await ok.json();
  assert.equal(okRow.id, '2400012345');
  assert.equal(okRow.developStage, '预备党员');
  assert.equal(okRow.name, '罗文杰', '返回完整成员对象（未提供字段保留）');
  assert.equal(await getStage('2400012345'), '预备党员', 'users.developStage 实际变更落库');

  // ①b 副支书本支部推进 2400012346 阶段 → 200 + 实际落库（副书同权）
  const depOk = await fetch(`${base}/api/v1/members/2400012346/develop-stage`, {
    method: 'POST', headers: authHeaders(depToken),
    body: JSON.stringify({ developStage: '预备党员' }),
  });
  assert.equal(depOk.status, 200, '副支书本支部可推进阶段（副书同权）');
  assert.equal((await depOk.json()).developStage, '预备党员');
  assert.equal(await getStage('2400012346'), '预备党员', '副支书推进实际落库');

  // ② 非支书侧（组织委员 / 普通成员 / 党委组织员）→ 403（requireRole(SECRETARY_AND_DEPUTY_ROLES)）
  const org = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(orgToken), body: JSON.stringify({ developStage: '正式党员' }),
  });
  assert.equal(org.status, 403, '组织委员不得走支书侧阶段端点');
  const part = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(partToken), body: JSON.stringify({ developStage: '正式党员' }),
  });
  assert.equal(part.status, 403, '普通成员不得走支书侧阶段端点');
  const pc = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(pcToken), body: JSON.stringify({ developStage: '正式党员' }),
  });
  assert.equal(pc.status, 403, '党委组织员非支书侧亦 403（不扩大越权面）');
  assert.equal(await getStage('2400012345'), '预备党员', '越权请求未改动落库值');

  // ③ 跨支部：党委组织员建 br-x + 成员 p70 归属 br-x；br-b1 支书写 p70 → 403
  await fetch(`${base}/api/v1/branches`, {
    method: 'POST', headers: authHeaders(pcToken),
    body: JSON.stringify({ name: '跨支部校验测试支部', type: '测试' }),
  });
  await fetch(`${base}/api/v1/users`, {
    method: 'POST', headers: authHeaders(pcToken),
    body: JSON.stringify({ id: 'p70', name: '跨支部成员', developStage: '积极分子', role: 'participant', branchId: 'br-x' }),
  });
  const cross = await fetch(`${base}/api/v1/members/p70/develop-stage`, {
    method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ developStage: '预备党员' }),
  });
  assert.equal(cross.status, 403, '支书不得推进异支部成员阶段');
  assert.match((await cross.json()).error, /本支部/);
  const crossDep = await fetch(`${base}/api/v1/members/p70/develop-stage`, {
    method: 'POST', headers: authHeaders(depToken), body: JSON.stringify({ developStage: '预备党员' }),
  });
  assert.equal(crossDep.status, 403, '副支书不得推进异支部成员阶段');

  // ④ 字段白名单硬挡：含 role/branchId → 422（字段值不合法；支书/副支书同挡）
  const roleInj = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({ developStage: '正式党员', role: 'secretary' }),
  });
  assert.equal(roleInj.status, 422, '含治理字段 role 一律 422');
  const brInj = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({ developStage: '正式党员', branchId: 'br-x' }),
  });
  assert.equal(brInj.status, 422, '含治理字段 branchId 一律 422');
  const depInj = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(depToken),
    body: JSON.stringify({ developStage: '正式党员', role: 'secretary' }),
  });
  assert.equal(depInj.status, 422, '副支书注入 role 亦 422');

  // ⑤ 枚举外阶段 → 422；成员不存在 → 404（支书 token 已过门）
  const badStage = await fetch(`${base}/api/v1/members/2400012345/develop-stage`, {
    method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ developStage: '神秘阶段' }),
  });
  assert.equal(badStage.status, 422);
  const ghost = await fetch(`${base}/api/v1/members/p_ghost/develop-stage`, {
    method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ developStage: '预备党员' }),
  });
  assert.equal(ghost.status, 404);
});

// R-10（2026-09-11 支书裁定）：名册三条写链语义端点权限边界
// POST /members/:id/residence-status（支书/副支书副书同权）· PATCH /members/:id/profile + POST /members（组织委员）
// · POST /members/:id/transfer-out（组织委员发起 / 支书·副支书确认）——均 + 同支部 + 字段白名单。
test('R-10 名册写链端点：授权 200 落库；越权 403；注入 400；枚举/空字段 400；成员不存在 404；跨支部 403', async () => {
  const { token: secToken } = await login('2300010001');   // br-b1 支书
  const { token: depToken } = await login('2300010002');   // br-b1 副支书（副书同权）
  const { token: orgToken } = await login('2400012355');   // br-b1 组织委员
  const { token: pcToken } = await login('9000000001');   // 党委组织员（组织级）
  const { token: partToken } = await login('2400012345');   // br-b1 普通成员（党小组组长）
  const usersOf = async (t) => (await fetch(`${base}/api/v1/users`, { headers: authHeaders(t) })).json();

  // ① 组织委员新增（POST /members）→ 201 落库 + 强制归本支部 + 默认普通成员角色
  const created = await fetch(`${base}/api/v1/members`, {
    method: 'POST', headers: authHeaders(orgToken),
    body: JSON.stringify({ id: 'p80', name: 'R10新增成员', partyGroup: '第一党小组', developStage: '积极分子' }),
  });
  assert.equal(created.status, 201, '组织委员可新增成员');
  const cRow = await created.json();
  assert.equal(cRow.branchId, 'br-b1', '强制归操作人支部');
  assert.equal(cRow.role, 'participant', '默认普通成员角色');
  assert.equal((await usersOf(orgToken)).find(u => u.id === 'p80')?.name, 'R10新增成员', '新增落库');

  // ② 组织委员名册行内改字段（PATCH /members/:id/profile）→ 200 落库
  const prof = await fetch(`${base}/api/v1/members/p80/profile`, {
    method: 'PATCH', headers: authHeaders(orgToken), body: JSON.stringify({ name: 'R10成员改', partyGroup: '第三党小组' }),
  });
  assert.equal(prof.status, 200, '组织委员可改名册档案');
  const pRow = (await usersOf(orgToken)).find(u => u.id === 'p80');
  assert.equal(pRow.name, 'R10成员改');
  assert.equal(pRow.partyGroup, '第三党小组');

  // ③ 组织委员行内维护在册属性（roster 即时字段）→ 200 落库
  const resInline = await fetch(`${base}/api/v1/members/p80/profile`, {
    method: 'PATCH', headers: authHeaders(orgToken), body: JSON.stringify({ residenceStatus: '滞留', residenceNote: '备注' }),
  });
  assert.equal(resInline.status, 200);
  assert.equal((await usersOf(orgToken)).find(u => u.id === 'p80').residenceStatus, '滞留');

  // ④ 支书在册状态镜像（POST /members/:id/residence-status）→ 200 落库
  const mirror = await fetch(`${base}/api/v1/members/2400012345/residence-status`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({ residenceStatus: '滞留', residenceNote: '交换', residenceHistory: [{ from: '在校', to: '滞留', updatedBy: '2300010001', updatedAt: new Date().toISOString() }] }),
  });
  assert.equal(mirror.status, 200, '支书可写在册状态镜像');
  assert.equal((await usersOf(secToken)).find(u => u.id === '2400012345').residenceStatus, '滞留', '在册镜像落库');

  // ④b 副支书在册状态镜像（POST /members/:id/residence-status）→ 200 落库（副书同权）
  const mirrorDep = await fetch(`${base}/api/v1/members/2400012346/residence-status`, {
    method: 'POST', headers: authHeaders(depToken),
    body: JSON.stringify({ residenceStatus: '滞留', residenceNote: '副支书核录' }),
  });
  assert.equal(mirrorDep.status, 200, '副支书可写在册状态镜像（副书同权）');
  assert.equal((await usersOf(depToken)).find(u => u.id === '2400012346').residenceStatus, '滞留', '副支书在册镜像落库');

  // ⑤ 移出软标记：组织委员发起 200（R3-P1 / F-08：历史行保留，但不再出现在在册名册读口）
  const outOrg = await fetch(`${base}/api/v1/members/p80/transfer-out`, { method: 'POST', headers: authHeaders(orgToken), body: '{}' });
  assert.equal(outOrg.status, 200, '组织委员可发起移出');
  const oRow = (await usersOf(orgToken)).find(u => u.id === 'p80');
  assert.equal(oRow, undefined, '移出后不在在册名册读口出现（刷新不复活）');

  // ⑤b 移出软标记：副支书确认 200（副书同权；行保留不匿名）
  const depCreated = await fetch(`${base}/api/v1/members`, {
    method: 'POST', headers: authHeaders(orgToken),
    body: JSON.stringify({ id: 'p82', name: 'R10副支书移出', partyGroup: '第一党小组' }),
  });
  assert.equal(depCreated.status, 201, '组织委员新增待移出成员');
  const outDep = await fetch(`${base}/api/v1/members/p82/transfer-out`, { method: 'POST', headers: authHeaders(depToken), body: '{}' });
  assert.equal(outDep.status, 200, '副支书可确认移出（副书同权）');
  const oDepRow = (await usersOf(depToken)).find(u => u.id === 'p82');
  assert.equal(oDepRow, undefined, '移出后不在在册名册读口出现');

  // ⑤c 撤销流出（POST /members/:id/undo-transfer-out；2026-09-14 批次 29，Q-23-5）：
  //     清 transferOut 软标记 → 账号方可恢复（原仅走 profile 补丁不清标记，撤销后 /login 仍 401）
  const undoDep = await fetch(`${base}/api/v1/members/p82/undo-transfer-out`, { method: 'POST', headers: authHeaders(depToken), body: '{}' });
  assert.equal(undoDep.status, 200, '副支书可撤销流出（副书同权）');
  const uRow = (await usersOf(depToken)).find(u => u.id === 'p82');
  assert.equal(uRow.transferOut, undefined, 'transferOut 软标记已清除');
  assert.equal(uRow.removedAt, undefined, 'removedAt 一并清除');
  assert.equal(uRow.transferredOutAt, undefined, 'transferredOutAt 一并清除');
  assert.equal(uRow.name, 'R10副支书移出', '档案字段不受影响（原行保留）');
  const undoAgain = await fetch(`${base}/api/v1/members/p82/undo-transfer-out`, { method: 'POST', headers: authHeaders(orgToken), body: '{}' });
  assert.equal(undoAgain.status, 200, '幂等：本就在册再撤销 → 200 不改写');

  // ⑤d 流入登记端点（POST /members/intake；2026-09-14 批次 30 裁定 Q-23-10 闭环）：
  //     成员流动登记写权 = 组织委员 + 支书/副支书（§9i）；而名册新增 /members 仍守 R-10 专属。
  //     修复前：支书/副支书登记流入只能走 /members → 403（两条裁定在 api 形态冲突）。
  const intakeOrg = await fetch(`${base}/api/v1/members/intake`, {
    method: 'POST', headers: authHeaders(orgToken),
    body: JSON.stringify({ id: 'p83', name: '流入登记83', studentId: '2699000083', enrollYear: '2026' }),
  });
  assert.equal(intakeOrg.status, 201, '组织委员可经 /members/intake 登记流入（原路径不回归）');
  const intakeSec = await fetch(`${base}/api/v1/members/intake`, {
    method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ id: 'p84', name: '流入登记84' }),
  });
  assert.equal(intakeSec.status, 201, '★ 支书亦可登记流入（修复点：原经 /members 被 403 阻断）');
  const iRow = (await usersOf(secToken)).find(u => u.id === 'p84');
  assert.equal(iRow.branchId, 'br-b1', '流入登记强制归操作人支部');
  assert.equal(iRow.role, 'participant', '流入登记默认普通成员角色（防注入治理字段）');
  // 名册新增仍守 R-10（不因新增流入端点而放宽）
  const secMemberStill = await fetch(`${base}/api/v1/members`, {
    method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ name: '支书名册新增' }),
  });
  assert.equal(secMemberStill.status, 403, '名册新增 /members 仍为组织委员专属（R-10 未被放宽）');

  // ⑥ 越权 403 —— ⚠ 2026-10-05 `D-788`：`PATCH /members/:id/profile` 增设「**本人自填**」靶向例外
  //   （靶标＝本人 ⇒ 仅可写 `selfProfile`）⇒ 普通成员对**自己**的非 `selfProfile` 字段为 **400**（非 403），
  //   对**别人**的档案仍 **403**。两条分别断言，避免「例外」被误读为「放宽了名册维护」。
  const denyPartSelf = await fetch(`${base}/api/v1/members/2400012345/profile`, {
    method: 'PATCH', headers: authHeaders(partToken), body: JSON.stringify({ partyGroup: '第一党小组' }),
  });
  assert.equal(denyPartSelf.status, 400, '普通成员对自己：非 selfProfile 字段 400（本人仅可写「自我描述」· D-788）');
  const denyPartOther = await fetch(`${base}/api/v1/members/2400012346/profile`, {
    method: 'PATCH', headers: authHeaders(partToken), body: JSON.stringify({ partyGroup: '第一党小组' }),
  });
  assert.equal(denyPartOther.status, 403, '普通成员对别人的档案：403（名册维护未放宽）');
  const denyPc = await fetch(`${base}/api/v1/members/2400012345/profile`, {
    method: 'PATCH', headers: authHeaders(pcToken), body: JSON.stringify({ partyGroup: '第一党小组' }),
  });
  assert.equal(denyPc.status, 403, '党委组织员非组织委员 403（不扩大越权面）');
  const denyRes = await fetch(`${base}/api/v1/members/2400012345/residence-status`, {
    method: 'POST', headers: authHeaders(orgToken), body: JSON.stringify({ residenceStatus: '在校' }),
  });
  assert.equal(denyRes.status, 403, '组织委员不得走支书在册镜像端点');
  const denyCreate = await fetch(`${base}/api/v1/members`, {
    method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ name: '支书越权新增' }),
  });
  assert.equal(denyCreate.status, 403, '支书非组织委员不得走名册新增端点');
  const denyOut = await fetch(`${base}/api/v1/members/2400012345/transfer-out`, { method: 'POST', headers: authHeaders(partToken), body: '{}' });
  assert.equal(denyOut.status, 403, '普通成员不得移出');
  const denyUndo = await fetch(`${base}/api/v1/members/p80/undo-transfer-out`, { method: 'POST', headers: authHeaders(partToken), body: '{}' });
  assert.equal(denyUndo.status, 403, '普通成员不得撤销流出');
  const denyIntake = await fetch(`${base}/api/v1/members/intake`, {
    method: 'POST', headers: authHeaders(partToken), body: JSON.stringify({ name: '越权流入' }),
  });
  assert.equal(denyIntake.status, 403, '普通成员不得登记流入');
  const denyIntakePc = await fetch(`${base}/api/v1/members/intake`, {
    method: 'POST', headers: authHeaders(pcToken), body: JSON.stringify({ name: '党委越权流入' }),
  });
  assert.equal(denyIntakePc.status, 403, '党委组织员非成员流动登记角色 403（不扩大越权面）');
  const denyDepProf = await fetch(`${base}/api/v1/members/2400012345/profile`, {
    method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ partyGroup: '第一党小组' }),
  });
  assert.equal(denyDepProf.status, 403, '副支书非组织委员不得走名册档案端点（组织委员口径不变）');
  const denyDepCreate = await fetch(`${base}/api/v1/members`, {
    method: 'POST', headers: authHeaders(depToken), body: JSON.stringify({ name: '副支书越权新增' }),
  });
  assert.equal(denyDepCreate.status, 403, '副支书非组织委员不得走名册新增端点（组织委员口径不变）');

  // ⑦ 注入字段 400（role/branchId；profile 另拒 developStage——阶段唯一写位 = develop-stage）
  const injectCases = [
    ['profile role', await fetch(`${base}/api/v1/members/2400012345/profile`, { method: 'PATCH', headers: authHeaders(orgToken), body: JSON.stringify({ role: 'secretary' }) })],
    ['profile branchId', await fetch(`${base}/api/v1/members/2400012345/profile`, { method: 'PATCH', headers: authHeaders(orgToken), body: JSON.stringify({ branchId: 'br-x' }) })],
    ['profile developStage', await fetch(`${base}/api/v1/members/2400012345/profile`, { method: 'PATCH', headers: authHeaders(orgToken), body: JSON.stringify({ developStage: '预备党员' }) })],
    ['create role', await fetch(`${base}/api/v1/members`, { method: 'POST', headers: authHeaders(orgToken), body: JSON.stringify({ name: 'x', role: 'secretary' }) })],
    ['residence role', await fetch(`${base}/api/v1/members/2400012345/residence-status`, { method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ residenceStatus: '在校', role: 'secretary' }) })],
    ['residence role (deputy)', await fetch(`${base}/api/v1/members/2400012345/residence-status`, { method: 'POST', headers: authHeaders(depToken), body: JSON.stringify({ residenceStatus: '在校', role: 'secretary' }) })],
    // 撤销流出端点不接收任何字段（白名单为空 → 任何字段均 400）
    ['undo-transfer-out note', await fetch(`${base}/api/v1/members/p82/undo-transfer-out`, { method: 'POST', headers: authHeaders(orgToken), body: JSON.stringify({ note: 'x' }) })],
    ['undo-transfer-out transferOut', await fetch(`${base}/api/v1/members/p82/undo-transfer-out`, { method: 'POST', headers: authHeaders(orgToken), body: JSON.stringify({ transferOut: false }) })],
    ['intake role', await fetch(`${base}/api/v1/members/intake`, { method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ name: 'x', role: 'secretary' }) })],
    ['intake branchId', await fetch(`${base}/api/v1/members/intake`, { method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ name: 'x', branchId: 'br-x' }) })],
  ];
  for (const [label, res] of injectCases) assert.equal(res.status, 400, `${label} 注入应 400`);

  // ⑧ 枚举非法 / 空字段 / 成员不存在
  const badRes = await fetch(`${base}/api/v1/members/2400012345/residence-status`, { method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ residenceStatus: '神秘状态' }) });
  assert.equal(badRes.status, 400, '在册枚举非法 400');
  const emptyProf = await fetch(`${base}/api/v1/members/2400012345/profile`, { method: 'PATCH', headers: authHeaders(orgToken), body: '{}' });
  assert.equal(emptyProf.status, 400, '无可更新字段 400');
  const ghost = await fetch(`${base}/api/v1/members/p_ghost2/profile`, { method: 'PATCH', headers: authHeaders(orgToken), body: JSON.stringify({ name: 'x' }) });
  assert.equal(ghost.status, 404, '成员不存在 404');
  const ghostUndo = await fetch(`${base}/api/v1/members/p_ghost2/undo-transfer-out`, { method: 'POST', headers: authHeaders(orgToken), body: '{}' });
  assert.equal(ghostUndo.status, 404, '撤销流出：成员不存在 404');

  // ⑨ 跨支部 403：党委组织员建 br-x 成员 p81 → br-b1 组织委员/支书写均 403
  await fetch(`${base}/api/v1/users`, {
    method: 'POST', headers: authHeaders(pcToken),
    body: JSON.stringify({ id: 'p81', name: '跨支部成员81', role: 'participant', branchId: 'br-x' }),
  });
  const crossProf = await fetch(`${base}/api/v1/members/p81/profile`, { method: 'PATCH', headers: authHeaders(orgToken), body: JSON.stringify({ name: 'x' }) });
  assert.equal(crossProf.status, 403, '组织委员不得改异支部成员档案');
  const crossRes = await fetch(`${base}/api/v1/members/p81/residence-status`, { method: 'POST', headers: authHeaders(secToken), body: JSON.stringify({ residenceStatus: '在校' }) });
  assert.equal(crossRes.status, 403, '支书不得改异支部成员在册');
  const crossOut = await fetch(`${base}/api/v1/members/p81/transfer-out`, { method: 'POST', headers: authHeaders(orgToken), body: '{}' });
  assert.equal(crossOut.status, 403, '组织委员不得移出异支部成员');
  const crossResDep = await fetch(`${base}/api/v1/members/p81/residence-status`, { method: 'POST', headers: authHeaders(depToken), body: JSON.stringify({ residenceStatus: '在校' }) });
  assert.equal(crossResDep.status, 403, '副支书不得改异支部成员在册');
  const crossOutDep = await fetch(`${base}/api/v1/members/p81/transfer-out`, { method: 'POST', headers: authHeaders(depToken), body: '{}' });
  assert.equal(crossOutDep.status, 403, '副支书不得移出异支部成员');
  const crossUndo = await fetch(`${base}/api/v1/members/p81/undo-transfer-out`, { method: 'POST', headers: authHeaders(orgToken), body: '{}' });
  assert.equal(crossUndo.status, 403, '组织委员不得撤销异支部成员的流出');
  const crossUndoDep = await fetch(`${base}/api/v1/members/p81/undo-transfer-out`, { method: 'POST', headers: authHeaders(depToken), body: '{}' });
  assert.equal(crossUndoDep.status, 403, '副支书不得撤销异支部成员的流出');
});

// 副书同权（2026-09-11 支书裁定）：成员变更确认端点一并纳入
// POST /member-change-requests/:id/confirm —— requireRole(SECRETARY_AND_DEPUTY_ROLES) + 同支部校验；
// 组织委员/普通成员/党委组织员一律 403（不扩大越权面），跨支部 403。
test('成员变更确认端点：副支书本支部 200 且落库；组织委员/普通成员 403；跨支部 403', async () => {
  const { token: secToken } = await login('2300010001');   // br-b1 支书
  const { token: depToken } = await login('2300010002');   // br-b1 副支书（副书同权）
  const { token: orgToken } = await login('2400012355');   // br-b1 组织委员（审批角色，非确认角色）
  const { token: partToken } = await login('2400012350');   // br-b1 普通成员
  const { token: pcToken } = await login('9000000001');   // 党委组织员

  const post = (path, token) => fetch(`${base}${path}`, { method: 'POST', headers: authHeaders(token) });
  const usersOf = async (t) => (await fetch(`${base}/api/v1/users`, { headers: authHeaders(t) })).json();
  // 造一条 pending-secretary：支书创建 → 组织委员审批
  const makePending = async (personId, agendaItemId, fromStage, toStage) => {
    const create = await fetch(`${base}/api/v1/member-change-requests`, {
      method: 'POST', headers: authHeaders(secToken),
      body: JSON.stringify({ activityId: 'act-27', agendaItemId, personId, fromStage, toStage, meetingResult: 'passed' }),
    });
    assert.equal(create.status, 201, `创建申请（${personId}）`);
    const row = await create.json();
    assert.equal((await post(`/api/v1/member-change-requests/${row.id}/approve`, orgToken)).status, 200, `组织委员审批（${personId}）`);
    return row.id;
  };

  // ① 副支书本支部确认 → 200 + 实际落库（副书同权）
  const depId = await makePending('2400012350', 'agenda-confirm-deputy', '发展对象', '预备党员');
  const depConfirm = await post(`/api/v1/member-change-requests/${depId}/confirm`, depToken);
  assert.equal(depConfirm.status, 200, '副支书可确认成员变更（副书同权）');
  assert.equal((await depConfirm.json()).status, 'completed');
  assert.equal((await usersOf(secToken)).find((u) => u.id === '2400012350').developStage, '预备党员', '副支书确认后阶段落库');

  // ② 支书本支部确认 → 200（口径不回归）
  const secId = await makePending('2400012346', 'agenda-confirm-secretary', '预备党员', '正式党员');
  assert.equal((await post(`/api/v1/member-change-requests/${secId}/confirm`, secToken)).status, 200, '支书本支部可确认');

  // ③ 组织委员 / 普通成员 → 403（不扩大越权面）
  const denyId = await makePending('2400012347', 'agenda-confirm-deny', '积极分子', '发展对象');
  assert.equal((await post(`/api/v1/member-change-requests/${denyId}/confirm`, orgToken)).status, 403, '组织委员不得确认成员变更');
  assert.equal((await post(`/api/v1/member-change-requests/${denyId}/confirm`, partToken)).status, 403, '普通成员不得确认成员变更');

  // ④ 跨支部 403：党委组织员建 br-xc 成员 p90；br-b1 支书/副支书确认 → 403（同支部校验）
  const mkUser = await fetch(`${base}/api/v1/users`, {
    method: 'POST', headers: authHeaders(pcToken),
    body: JSON.stringify({ id: 'p90', name: '跨支部确认成员', developStage: '积极分子', role: 'participant', branchId: 'br-xc' }),
  });
  assert.equal(mkUser.status, 201, '党委组织员建跨支部成员');
  const crossId = await makePending('p90', 'agenda-confirm-cross', '积极分子', '发展对象');
  const crossSec = await post(`/api/v1/member-change-requests/${crossId}/confirm`, secToken);
  assert.equal(crossSec.status, 403, '支书不得确认异支部成员变更');
  assert.match((await crossSec.json()).error, /本支部/);
  const crossDep = await post(`/api/v1/member-change-requests/${crossId}/confirm`, depToken);
  assert.equal(crossDep.status, 403, '副支书不得确认异支部成员变更');
  // 2026-10-19 口径同步：支部账号的 GET /users 按本支部过滤；党委未选支部时 users 返回空，
  // 跨支部成员的落库态须用党委账号 + 明确 branchId 回读。
  const crossUser = await (await fetch(`${base}/api/v1/users?branchId=br-xc`, { headers: authHeaders(pcToken) })).json();
  assert.equal(crossUser.find((u) => u.id === 'p90').developStage, '积极分子', '越权确认未改动阶段');
});

test('分工自动传递（2026-09-13 支书裁定）：分工生效通知的受众与行动计划由服务端按 extras.proposal 复算', async () => {
  const { token: secToken } = await login('2300010001');   // br-b1 支书

  // ① 造一条「支部分工调整」支委会议题活动：一个到人负责人（2400012347）+ 一个角色负责人（leader）
  const actRes = await fetch(`${base}/api/v1/activities`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({
      title: '支部分工调整（测试）', date: '2026-09-13', type: '支委会', status: 'in-progress',
      organizingScope: 'branch', hostGroupId: null,
      extras: {
        proposal: [
          { moduleId: 'taskforce', to: { ownerType: 'person', ownerId: '2400012347' } },
          { moduleId: 'theme-party', to: { ownerType: 'role', ownerId: 'leader' } },
        ],
      },
    }),
  });
  assert.equal(actRes.status, 201, '支书可创建支委会分工议题活动');
  const act = await actRes.json();

  // ② 触发「分工调整已生效」系统通知——payload 故意伪造受众/行动计划，验证服务端**不采信客户端自述**
  const nRes = await fetch(`${base}/api/v1/system-notices`, {
    method: 'POST', headers: authHeaders(secToken),
    body: JSON.stringify({
      kind: 'workforce-proposal-adopted', sourceId: act.id,
      payload: { activityTitle: act.title, audiencePersons: ['伪造'], actionRoles: ['伪造'] },
    }),
  });
  assert.equal(nRes.status, 201, '支书可触发分工生效通知');
  const n = await nRes.json();
  assert.equal(n.audience, 'committee', '受众锁定本支部支委层（支部内政）');
  assert.deepEqual(n.audiencePersons, ['2400012347'], '到人负责人按 personId 定向送达（覆盖客户端自述）');
  assert.deepEqual(n.actionRoles, ['leader'], '角色负责人进 actionRoles（覆盖客户端自述）→ 派生履职待办');
  assert.equal(n.actionable, true, '标记可行动（供待办派生）');
  // F06（2026-10-20）：`targetType+targetId` 优先 ⇒ 原固定支书台 targetUrl 已删除（写了也永不生效）；
  //   支委层各角色按活动详情直达，不跨台。
  assert.equal(n.targetUrl, undefined, '不再保留永不生效的固定支书台 targetUrl');
  assert.equal(n.targetType, 'activity', '按活动详情页落点');
  assert.equal(n.targetId, act.id, '对象 id 由 sourceId 派生');
});

// 2026-09-23 支书裁定（情景①）：「赋权给党小组组长/支委（最初的人员配置只有党委给支书配置，剩下的身份
//   由书记来配置）」⇒ `users` 写门对**本支部现任支书 / 副支书**开一格：配置本支部成员的支委身份
//   （组织 / 宣传 / 纪检委员；撤销＝回落普通参与者）。**副书同权**——2026-09-23 支书追裁「副支书也可配」
//   （与本仓通例 `SECRETARY_AND_DEPUTY_ROLES`「支书/副支书同页同权」一致）。本测试逐条钉住「放宽的边界」
//   与「仍然 403 的几类」。
// 判据单一源＝`docs/src/core/domain/constants.js::branchCommissionerWriteDeny`（服务端 `_branchCommissionerGateDeny`
//   只做取行搬运、同源同一判据，勿在两处各判一次）。
test('支委身份写门：本支部现任支书 / 副支书可配本支部成员为组织/宣传/纪检委员（含改派与撤销位）；越权一律 403', async () => {
  const { token: secToken } = await login('2300010001');   // br-b1 现任支书（branches.secretaryId='2300010001'）
  const { token: depToken } = await login('2300010002');   // br-b1 副支书（副书同权 ⇒ 与支书同权）
  const { token: orgToken } = await login('2400012355');   // br-b1 组织委员（非一把手层 ⇒ 403）
  const { token: partToken } = await login('2400012349');   // br-b1 普通成员（⇒ 403）
  const { token: pcToken } = await login('9000000001');   // 党委组织员（users 写门原口径，仍放行）
  const roleOf = async (uid) => (await (await fetch(`${base}/api/v1/users`, { headers: authHeaders(secToken) })).json()).find((u) => u.id === uid)?.role;

  // ① 支书把本支部普通成员 2400012347 配为宣传委员 → 200 + 实际落库
  const ok = await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: 'prop-commissioner' }),
  });
  assert.equal(ok.status, 200, '★ 本支部现任支书可授予本支部成员支委身份');
  assert.equal((await ok.json()).role, 'prop-commissioner');
  assert.equal(await roleOf('2400012347'), 'prop-commissioner', 'users.role 实际变更落库');

  // ①b 改派到另一支委身份（宣传 → 纪检）→ 200
  const reassign = await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: 'disc-commissioner' }),
  });
  assert.equal(reassign.status, 200, '改派到另一支委身份放行');
  assert.equal(await roleOf('2400012347'), 'disc-commissioner');

  // ①c 撤销位（回落 participant）→ 200（撤销不是「授予」，故单独放行）
  const revoke = await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: 'participant' }),
  });
  assert.equal(revoke.status, 200, '撤销（回落普通参与者）放行');
  assert.equal(await roleOf('2400012347'), 'participant');

  // ①d 副书同权（2026-09-23 支书追裁「副支书也可配」）：副支书把 2400012347 配为宣传委员 → 200 + 实际落库
  const depOk = await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ role: 'prop-commissioner' }),
  });
  assert.equal(depOk.status, 200, '★ 本支部现任副支书同权：可授予本支部成员支委身份');
  assert.equal((await depOk.json()).role, 'prop-commissioner');
  assert.equal(await roleOf('2400012347'), 'prop-commissioner', '副支书写入实际落库');

  // ①e 副支书的改派与撤销位 → 200（同一判据、同一白名单）
  const depReassign = await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ role: 'disc-commissioner' }),
  });
  assert.equal(depReassign.status, 200, '副支书改派放行');
  const depRevoke = await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ role: 'participant' }),
  });
  assert.equal(depRevoke.status, 200, '副支书撤销（回落普通参与者）放行');
  assert.equal(await roleOf('2400012347'), 'participant');

  // ② 改自己支书身份 → 403（一把手层归党委，`D-585`）
  const selfTry = await fetch(`${base}/api/v1/users/2300010001`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: 'secretary' }),
  });
  assert.equal(selfTry.status, 403, '支书不得改自己的支书身份');
  assert.equal(await roleOf('2300010001'), 'secretary', '越权请求未改动落库值');

  // ②b 改副支书身份（靶标现任 deputy-secretary）→ 403
  const targetDeputy = await fetch(`${base}/api/v1/users/2300010002`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: 'prop-commissioner' }),
  });
  assert.equal(targetDeputy.status, 403, '支书不得改副支书身份（一把手层归党委）');
  assert.equal(await roleOf('2300010002'), 'deputy-secretary');

  // ②c 白名单外的角色键 → 403（逐键；靶标＝本支部普通成员 2400012347）
  for (const r of ['secretary', 'deputy-secretary', 'party-staff', 'leader', 'organizer', 'deep']) {
    const bad = await fetch(`${base}/api/v1/users/2400012347`, {
      method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: r }),
    });
    assert.equal(bad.status, 403, `支书不得把本支部成员配成白名单外角色「${r}」`);
  }
  assert.equal(await roleOf('2400012347'), 'participant', '白名单外的越权请求未改动落库值');

  // ②d 一把手层靶标仍归党委：党委先建一位 br-b1 的副支书行 p72（另一人的副支书身份）
  const mkDeputy = await fetch(`${base}/api/v1/users`, {
    method: 'POST', headers: authHeaders(pcToken),
    body: JSON.stringify({ id: 'p72', name: '支部副支书72', role: 'deputy-secretary', branchId: 'br-b1' }),
  });
  assert.equal(mkDeputy.status, 201, '党委组织员可建本支部副支书行');
  // 副支书改支书靶标 → 403
  const depToSec = await fetch(`${base}/api/v1/users/2300010001`, {
    method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ role: 'prop-commissioner' }),
  });
  assert.equal(depToSec.status, 403, '副支书不得改支书身份（一把手层归党委）');
  assert.equal(await roleOf('2300010001'), 'secretary');
  // 副支书改另一人的副支书靶标 → 403（一把手层归党委）
  const depToDep = await fetch(`${base}/api/v1/users/p72`, {
    method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ role: 'prop-commissioner' }),
  });
  assert.equal(depToDep.status, 403, '副支书不得改副支书身份（含另一人的副支书靶标；一把手层归党委）');
  assert.equal(await roleOf('p72'), 'deputy-secretary', '越权请求未改动落库值');
  // 副支书改白名单外的角色键 → 403
  for (const r of ['secretary', 'deputy-secretary', 'party-staff', 'leader', 'organizer', 'deep']) {
    const bad = await fetch(`${base}/api/v1/users/2400012347`, {
      method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ role: r }),
    });
    assert.equal(bad.status, 403, `副支书不得把本支部成员配成白名单外角色「${r}」`);
  }
  assert.equal(await roleOf('2400012347'), 'participant', '副支书的白名单外越权请求未改动落库值');

  // ③ 跨支部 → 403（党委组织员建 br-x 成员 p71；br-b1 的支书 / 副支书改 → 403）
  const mkCross = await fetch(`${base}/api/v1/users`, {
    method: 'POST', headers: authHeaders(pcToken),
    body: JSON.stringify({ id: 'p71', name: '跨支部成员71', role: 'participant', branchId: 'br-x' }),
  });
  assert.equal(mkCross.status, 201, '党委组织员可建跨支部成员');
  const cross = await fetch(`${base}/api/v1/users/p71`, {
    method: 'PATCH', headers: authHeaders(secToken), body: JSON.stringify({ role: 'prop-commissioner' }),
  });
  assert.equal(cross.status, 403, '支书不得配置异支部成员的支委身份');
  // 2026-10-19 口径同步：跨支部成员用党委账号 + 明确 branchId 回读。
  const roleOfCross = async () => (await (await fetch(`${base}/api/v1/users?branchId=br-x`, { headers: authHeaders(pcToken) })).json()).find((u) => u.id === 'p71')?.role;
  assert.equal(await roleOfCross(), 'participant', '跨支部越权请求未改动落库值');
  const crossDep = await fetch(`${base}/api/v1/users/p71`, {
    method: 'PATCH', headers: authHeaders(depToken), body: JSON.stringify({ role: 'prop-commissioner' }),
  });
  assert.equal(crossDep.status, 403, '副支书不得配置异支部成员的支委身份');
  assert.equal(await roleOfCross(), 'participant', '跨支部越权请求未改动落库值（副支书）');

  // ④ 一把手层以外的身份者尝试改 → 403（组织委员 / 普通成员同一靶标 2400012347）
  for (const [who, tok] of [['组织委员', orgToken], ['普通成员', partToken]]) {
    const deny = await fetch(`${base}/api/v1/users/2400012347`, {
      method: 'PATCH', headers: authHeaders(tok), body: JSON.stringify({ role: 'prop-commissioner' }),
    });
    assert.equal(deny.status, 403, `${who}不得配置支委身份`);
  }
  assert.equal(await roleOf('2400012347'), 'participant', '非一把手层的越权请求未改动落库值');

  // ⑤ 党委侧原口径**未收窄**：party-staff 仍可写 users（本次是放宽、不是收窄）
  const pcOk = await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(pcToken), body: JSON.stringify({ role: 'org-commissioner' }),
  });
  assert.equal(pcOk.status, 200, '党委组织员的 users 写门原样（未被本次放宽收窄）');
  await fetch(`${base}/api/v1/users/2400012347`, {
    method: 'PATCH', headers: authHeaders(pcToken), body: JSON.stringify({ role: 'participant' }),
  }); // 复原演示种子，避免影响同文件后续用例
  assert.equal(await roleOf('2400012347'), 'participant', '演示种子角色已复原');
});

// ── 2026-10-05 批次 393（发送权面于批次 406 · `D-793` 放开到全体成员）：站内信（私信）**服务端写门**的 api 面实证 ──
// 判据落点：`server/routes/resources/gates/gates.js::_snapshotNoticeMessageGateDeny`（快照口复算）；纯判定另有
//   单元件 `notice-message.test.mjs::N3/N4`。本件证「接线」——直连 `POST /snapshot` **代他人**发私信须 403。
test('站内信写门（api 面）：代他人伪造私信 → 403；本人发（任何角色）→ 放行', async () => {
  const { token: memToken } = await login('2400012351');    // br-b1 普通成员（participant）
  // ① 普通成员**代他人**发（fromPersonId ≠ 本人）→ 该门在版本校验之前命中 ⇒ 403（而非 428）
  const forged = { id: 'ntc-forge-1', title: '越权私信', content: 'x', noticeType: 'message', fromPersonId: '2400012349', audiencePersons: ['2400012349'], read: false };
  const r1 = await fetch(`${base}/api/v1/snapshot`, {
    method: 'POST', headers: authHeaders(memToken), body: JSON.stringify({ notices: [forged] }),
  });
  assert.equal(r1.status, 403, '代他人发私信不得写（服务端复算，非仅前端）');
  // ② 普通成员**本人**发私信 → 放行（批次 406 · `D-793`：发送权已放开到全体成员；带基线版本，整表写穿 notices）
  const baseVersions = await (await fetch(`${base}/api/v1/snapshot/versions`, { headers: authHeaders(memToken) })).json();
  const mine = { ...forged, id: 'ntc-mine-1', fromPersonId: '2400012351' };
  const r2 = await fetch(`${base}/api/v1/snapshot`, {
    method: 'POST', headers: authHeaders(memToken),
    body: JSON.stringify({ notices: [mine], _versions: { notices: baseVersions.versions.notices } }),
  });
  assert.equal(r2.status, 200, '普通成员本人发私信 → 放行');
});

// ── Task 7.4（2026-10-26）：只读演练模式 READ_ONLY=1 ──────────────────────────
// 判据：读口正常、认证域放行；**所有写口**（snapshot / 通用 CRUD / 语义写 / 名册导入）统一 403 + 可读文案。
// 故障注入：临时置 READ_ONLY=1（try/finally 复原）⇒ 同一进程内同一 app 的写口立刻转 403，证明判据在读时生效。
test('READ_ONLY=1：读口与登录正常；snapshot / CRUD / 语义写 / 名册导入一律 403 + 只读文案', async () => {
  const { token } = await login('2300010001'); // br-b1 支书（有读权）
  const saved = process.env.READ_ONLY;
  process.env.READ_ONLY = '1';
  try {
    // 认证域放行：只读模式下仍可登录
    const relogin = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ personId: '2300010001' }),
    });
    assert.equal(relogin.status, 200, '只读模式必须放行 /auth/login（否则无法演练）');

    // 六台读口正常
    for (const name of ['activities', 'attendances', 'inspections', 'notices', 'signups', 'todos']) {
      const got = await fetch(`${base}/api/v1/${name}`, { headers: authHeaders(token) });
      assert.equal(got.status, 200, `只读模式读口 ${name} 应 200`);
    }

    const writes = [
      ['snapshot', await fetch(`${base}/api/v1/snapshot`, {
        method: 'POST', headers: authHeaders(token), body: JSON.stringify({ activities: [], _versions: { activities: 0 } }),
      })],
      ['generic POST', await fetch(`${base}/api/v1/notices`, {
        method: 'POST', headers: authHeaders(token), body: JSON.stringify({ title: '只读', content: 'x' }),
      })],
      ['generic PATCH', await fetch(`${base}/api/v1/users/2400012347`, {
        method: 'PATCH', headers: authHeaders(token), body: JSON.stringify({ role: 'participant' }),
      })],
      ['generic DELETE', await fetch(`${base}/api/v1/activities/act-1`, { method: 'DELETE', headers: authHeaders(token) })],
      ['semantic POST', await fetch(`${base}/api/v1/members`, {
        method: 'POST', headers: authHeaders(token), body: JSON.stringify({ id: 'readonly1', name: '只读' }),
      })],
      ['roster PUT', await fetch(`${base}/api/v1/branches/br-b1/roster`, {
        method: 'PUT', headers: authHeaders(token), body: JSON.stringify({ members: [{ id: 'readonly1', name: '只读' }] }),
      })],
    ];
    for (const [label, res] of writes) {
      assert.equal(res.status, 403, `只读模式写口 ${label} 应 403`);
      const body = await res.json();
      assert.equal(body.readOnly, true, `${label} 响应应标记 readOnly`);
      assert.match(String(body.error), /只读/, `${label} 应给出可读的只读文案`);
    }
  } finally {
    if (saved === undefined) delete process.env.READ_ONLY; else process.env.READ_ONLY = saved;
  }
});
