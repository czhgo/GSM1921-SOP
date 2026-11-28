// server/test/notice-audience.test.mjs
// ════════════════════════════════════════════════════════════════
//  「通知受众 sentinel ↔ 消费端可见性」守卫（2026-09-13 Q-22-1 立）
// ════════════════════════════════════════════════════════════════
//  起因（真机实测 + 代码亲验）：支书经 UI 发布的任何通知，详情页都打不开
//   （notice.html?id=<该 id> 显示「通知不存在或已过期」）。两处互为因果：
//   ① 受众口径分裂：发布侧写 sentinel（['all'|'leaders'|'activists'|'candidates']），
//      消费端受众门却拿角色键（secretary/leader…）直比 → ['all'] 永不命中 →
//      「全体党员」实际等于**无人可见**；
//   ② 取数口误用可见性门：NoticeStore.getById 走 list({activeOnly:false,includeArchived:true})
//      把「消费端可见性过滤」套在「按 id 取数」上 → 连发布者都取不到自己发的通知。
//
//  修复契约（本守卫锁死）：
//    · 受众判定单一源 = core/domain/constants.js 的 NOTICE_AUDIENCE_SENTINELS（发布侧↔消费端同源）；
//    · list() 受众门按 sentinel 判定，并对历史裸角色键回退直比；
//    · canReadNotice(notice, viewer) = 详情页读取权限单一源；
//    · getById(id) 只按 id 取数，不再套可见性门。
//
//  两层法风格（与 id-uniqueness.test.mjs 同构）：
//    N1~N4 list() 受众门（广播 / 角色 sentinel / 发展阶段 sentinel / 裸角色键兼容）
//    N5    getById 取数契约（脱离可见性门——本缺陷核心回归位）
//    N6    canReadNotice 读取权限规则
//    N7    无受众（audience:null）广播语义
//    N8    actionRoles 既有路径不受影响
//
//  ⚠️ 对 docs/src 的相对 import 必须带与源码一致的 `?v=`；bump 版本后本文件戳须同步。
//  运行：node --test test/notice-audience.test.mjs（server 目录）
// ════════════════════════════════════════════════════════════════

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { mockDB } from '../../docs/src/core/domain/domain.js?v=20261120a';
import { MockAdapter } from '../../docs/src/data/adapters/mock-adapter.js?v=20261120a';
import { setDataSource, registerMockAdapter } from '../../docs/src/data/data-adapter.js?v=20261120a';
import { MOCK_NOTICES } from '../../docs/src/data/mock/index.js?v=20261120a';
import { NOTICE_AUDIENCE_OPTIONS } from '../../docs/src/core/domain/constants.js?v=20261120a';
import { NoticeStore, canReadNotice } from '../../docs/src/services/governance/notice.js?v=20261120a';

// ── localStorage 内存桩 + sessionStorage 空桩（与 thought-report-panel.test.mjs 同做法）──
// getCurrentUser 走 localStorage；A-11 防串扰仅在登录对象带 tabId 时才校验，本桩不带 tabId → 直取。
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

const LOGIN_KEY = 'gsm1921-login-user';
/** 以某身份登录（写 localStorage 登录键，无 tabId → getCurrentUser 直取） */
function loginAs(personId, role) { _store.set(LOGIN_KEY, JSON.stringify({ personId, role })); }
/** 退出登录（无会话） */
function logout() { _store.delete(LOGIN_KEY); }

const BASE = {
  title: '受众守卫用例', content: '正文', priority: 'normal',
  publishDate: '2026-09-01', expireDate: null, targetModule: 'workspace', read: false,
};

/** 重置到 mock 数据源并把给定通知作为权威数据（mockDB.notices 优先于内存态，见 NoticeStore._current） */
function beginCase(notices) {
  _store.clear();
  delete globalThis.window;
  mockDB.notices = [];
  mockDB.todos = [];
  mockDB._loaded = false;
  setDataSource('mock');
  MockAdapter.loadDB();
  mockDB.notices = notices.map((n) => ({ ...n }));
  NoticeStore._notices = []; // 清内存态，迫使 list()/getById 经 _current() 读 mockDB.notices
}

/** 当前会话下 list() 可见的通知 id 集 */
const visibleIds = () => NoticeStore.list().map((n) => n.id);

// ════════════════════════════════════════════════════════════════
//  N1~N4 list() 受众门
// ════════════════════════════════════════════════════════════════

test('N1 sentinel all（全体党员）= 广播：登录角色可见；无会话不可见（fail-closed）', () => {
  // 受众选项单一源声明序锁死（发布表单 5 项，顺序不得变动；2026-10-23 批次 504 补 committee）
  assert.deepEqual(NOTICE_AUDIENCE_OPTIONS.map((o) => o.value), ['all', 'committee', 'leaders', 'activists', 'candidates'],
    '受众选项须派生自 NOTICE_AUDIENCE_SENTINELS（单一源）且保持声明序');
  assert.deepEqual(NOTICE_AUDIENCE_OPTIONS.map((o) => o.label), ['全体党员', '支委层', '党小组组长', '入党积极分子', '发展对象']);

  beginCase([{ ...BASE, id: 'notice-n1', audience: ['all'], audienceLabel: '全体党员' }]);
  loginAs('2300010001', 'secretary');  assert.ok(visibleIds().includes('notice-n1'), '支书可见（广播）');
  loginAs('2400012345', 'leader');      assert.ok(visibleIds().includes('notice-n1'), '组长可见（广播）');
  loginAs('2400012347', 'participant'); assert.ok(visibleIds().includes('notice-n1'), '普通成员可见（广播）');
  logout();                     assert.ok(!visibleIds().includes('notice-n1'), '无会话不可见（2026-11-07 起 fail-closed）');
});

test('N2 sentinel leaders：组长可见；非 leader 的成员/支书不可见', () => {
  beginCase([{ ...BASE, id: 'notice-n2', audience: ['leaders'], audienceLabel: '党小组组长' }]);
  loginAs('2400012345', 'leader');      assert.ok(visibleIds().includes('notice-n2'), '组长可见');
  loginAs('2400012347', 'participant'); assert.ok(!visibleIds().includes('notice-n2'), '普通成员不可见');
  loginAs('2300010001', 'secretary');  assert.ok(!visibleIds().includes('notice-n2'), '支书不可见（list 受众门无签发人特权）');
});

test('N3 sentinel activists/candidates：按 developStage 命中；无关阶段不可见', () => {
  beginCase([
    { ...BASE, id: 'notice-act', audience: ['activists'], audienceLabel: '入党积极分子' },
    { ...BASE, id: 'notice-cand', audience: ['candidates'], audienceLabel: '发展对象' },
  ]);
  loginAs('2400012351', 'participant'); // developStage = 积极分子
  assert.ok(visibleIds().includes('notice-act'), '积极分子可见 activists');
  assert.ok(!visibleIds().includes('notice-cand'), '积极分子不可见 candidates');

  loginAs('2400012350', 'participant'); // developStage = 发展对象
  assert.ok(visibleIds().includes('notice-cand'), '发展对象可见 candidates');
  assert.ok(!visibleIds().includes('notice-act'), '发展对象不可见 activists');

  loginAs('2400012347', 'participant'); // developStage = 正式党员（无关阶段）
  assert.ok(!visibleIds().includes('notice-act'), '无关阶段不可见 activists');
  assert.ok(!visibleIds().includes('notice-cand'), '无关阶段不可见 candidates');
});

test('N4 裸角色键兼容：audience:[org-commissioner] 仅组织委员可见（回退判定生效）', () => {
  beginCase([{ ...BASE, id: 'notice-n4', audience: ['org-commissioner'] }]);
  loginAs('2400012355', 'org-commissioner'); assert.ok(visibleIds().includes('notice-n4'), '组织委员可见');
  loginAs('2300010001', 'secretary');        assert.ok(!visibleIds().includes('notice-n4'), '支书不可见');
  loginAs('2400012347', 'participant');       assert.ok(!visibleIds().includes('notice-n4'), '普通成员不可见');
});

// ════════════════════════════════════════════════════════════════
//  N5 getById 取数契约（本缺陷核心回归位）
// ════════════════════════════════════════════════════════════════

test('N5 getById 契约：按 id 取数不受可见性门限制（签发人也能取到）', () => {
  beginCase([
    { ...BASE, id: 'notice-n5-all', audience: ['all'], audienceLabel: '全体党员', publishedBy: '支书' },
    { ...BASE, id: 'notice-n5-dir', audience: ['leaders'], audienceLabel: '党小组组长', publishedBy: '支书' },
  ]);
  loginAs('2300010001', 'secretary');
  assert.ok(NoticeStore.getById('notice-n5-all'),
    "audience:['all'] 的通知，发布者（支书）经 getById 必须取到（修复前此处为 null → 详情页打不开）");
  assert.ok(NoticeStore.getById('notice-n5-dir'),
    '定向通知的取数同样不受可见性门限制（可见性交由 canReadNotice 判定）');
  logout();
  assert.ok(NoticeStore.getById('notice-n5-all'), '无会话（待办/铃铛跳转）也能取到广播通知正文');
});

// ════════════════════════════════════════════════════════════════
//  N6 canReadNotice 读取权限规则
// ════════════════════════════════════════════════════════════════

test('N6 canReadNotice：发布者/命中受众可读；定向行不被支委层越读；广播登录可读；无会话一律不可读', () => {
  beginCase([]);
  const secretary = { personId: '2300010001', role: 'secretary' };
  const leader = { personId: '2400012345', role: 'leader' };
  const member = { personId: '2400012347', role: 'participant' };

  // 发布者恒可读：组长发布的定向通知（受众=支书），组长本人非受众但仍可读
  const byLeader = { ...BASE, id: 'n6-pub', audience: ['secretary'], publishedBy: '党小组组长' };
  assert.equal(canReadNotice(byLeader, leader), true, '发布者恒可读（签发人不被自己的定向通知挡在门外）');

  const toLeaders = { ...BASE, id: 'n6-leaders', audience: ['leaders'] };
  assert.equal(canReadNotice(toLeaders, leader), true, '命中受众（组长）可读');
  assert.equal(canReadNotice(toLeaders, member), false, '无关成员不可读');
  // 批次 541 · S-2：定向行只有受众本人 / 发布者可读；支委层身份不构成越读理由（与 list() 受众门 N2 同口径）
  assert.equal(canReadNotice(toLeaders, secretary), false, '支委层不越读「发给党小组组长」的定向通知');

  const broadcast = { ...BASE, id: 'n6-all', audience: ['all'] };
  assert.equal(canReadNotice(broadcast, member), true, '广播登录成员可读');
  assert.equal(canReadNotice(broadcast, null), false, '广播：无登录会话也不可读（fail-closed）');
  assert.equal(canReadNotice(toLeaders, null), false, '定向通知：无登录会话不可读');
});

// ════════════════════════════════════════════════════════════════
//  N7 无受众：公告按支部广播；系统通知不可读（2026-11-07 批次 535 改准）
// ════════════════════════════════════════════════════════════════

test('N7 无受众：公告登录可见、系统通知不可读、无会话一律不可见', () => {
  const seed101 = MOCK_NOTICES.find((n) => n.id === 'notice-101');
  beginCase([{ ...BASE, id: 'notice-n7', audience: null }, { ...seed101 }]);

  loginAs('2400012347', 'participant');
  assert.ok(visibleIds().includes('notice-n7'), '无受众公告：普通成员可见（历史广播兼容）');
  assert.ok(NoticeStore.list({ activeOnly: false }).map((n) => n.id).includes('notice-101'),
    '无受众公告：种子 notice-101 对普通成员可见');
  logout();
  assert.ok(!visibleIds().includes('notice-n7'), '无受众公告：无会话不可见（fail-closed）');

  const fromStore = NoticeStore.getById('notice-101');
  assert.ok(fromStore, 'notice-101 可取到（取数不套可见性门）');
  assert.equal(canReadNotice(fromStore, { personId: '2400012347', role: 'participant' }), true, '无受众公告：成员可读');
  assert.equal(canReadNotice(fromStore, null), false, '无受众公告：无登录会话不可读');

  const sysNoAudience = { ...BASE, id: 'n7-sys', kind: 'system', audience: null };
  assert.equal(canReadNotice(sysNoAudience, { personId: '2400012347', role: 'participant' }), false,
    '无受众系统通知：不可读（不得当广播）');
});

// ════════════════════════════════════════════════════════════════
//  N8 actionRoles 既有路径不受影响
// ════════════════════════════════════════════════════════════════

test('N8 actionRoles 路径不受影响：仅 actionRoles:[leader] 的通知，组长可见、非组长不可见', () => {
  beginCase([{ ...BASE, id: 'notice-n8', actionRoles: ['leader'], targetUrl: 'workspace/leader.html' }]);
  loginAs('2400012345', 'leader');      assert.ok(visibleIds().includes('notice-n8'), '目标角色（组长）可见');
  loginAs('2400012347', 'participant'); assert.ok(!visibleIds().includes('notice-n8'), '普通成员不可见');
  loginAs('2300010001', 'secretary');  assert.ok(!visibleIds().includes('notice-n8'), '非目标角色（支书）不可见');
});

// ════════════════════════════════════════════════════════════════
//  N13~N16 消息对象模型 / 逐人状态机（Task 3 · 2026-10-25）
// ════════════════════════════════════════════════════════════════

test('N13 逐人归档：只影响本人；可恢复；系统归档不可恢复', () => {
  beginCase([
    { ...BASE, id: 'n13-a', audience: ['all'] },
    { ...BASE, id: 'n13-sys', audience: ['all'], archived: true },
  ]);
  loginAs('2300010001', 'secretary');
  assert.equal(NoticeStore.archiveForViewer('n13-a', true), true, '本人可归档');
  assert.ok(!NoticeStore.list().some((n) => n.id === 'n13-a'), '归档后退出本人默认列表');
  assert.equal(mockDB.notices.find((n) => n.id === 'n13-a').archivedBy.includes('2300010001'), true,
    '归档写入 archivedBy（不改全局 archived）');

  loginAs('2400012345', 'leader');
  assert.ok(NoticeStore.list().some((n) => n.id === 'n13-a'), '其他收件人不受影响');
  assert.ok(NoticeStore.listMessages({ viewerId: '2400012345', box: 'all' }).items.some((n) => n.id === 'n13-a'),
    '他人「全部」仍可见');

  loginAs('2300010001', 'secretary');
  assert.ok(NoticeStore.listMessages({ viewerId: '2300010001', box: 'archived' }).items.some((n) => n.id === 'n13-a'),
    '本人「已归档」可查');
  assert.equal(NoticeStore.restoreForViewer('n13-a'), true, '用户归档可恢复');
  assert.ok(NoticeStore.list().some((n) => n.id === 'n13-a'), '恢复后回到「全部」');
  assert.equal(NoticeStore.restoreForViewer('n13-sys'), false, '系统归档不可恢复');
});

test('N14 countUnread 与 listMessages 同源；markAllRead 只作用于未归档未读', () => {
  beginCase([
    { ...BASE, id: 'n14-a', audience: ['all'], publishDate: '2026-09-01' },
    { ...BASE, id: 'n14-b', audience: ['all'], publishDate: '2026-09-02', reads: ['2300010001'] },
    { ...BASE, id: 'n14-expired', audience: ['all'], publishDate: '2026-09-03', expireDate: '2026-01-01' },
  ]);
  loginAs('2300010001', 'secretary');
  const unreadBox = NoticeStore.listMessages({ viewerId: '2300010001', box: 'unread' });
  assert.equal(NoticeStore.countUnread('2300010001'), 1, '未读读数＝未归档未读（过期与已读不计）');
  assert.equal(unreadBox.total, 1, '列表未读数与 countUnread 同源');
  assert.deepEqual(unreadBox.items.map((n) => n.id), ['n14-a']);

  // 归档一条未读 → 「全部」不再包含它；「全部已读」不得把它标成已读。
  NoticeStore.archiveForViewer('n14-a', true);
  NoticeStore.markAllRead('2300010001');
  assert.equal(NoticeStore.countUnread('2300010001'), 0, '归档的未读不参与全部已读');
  assert.equal(mockDB.notices.find((n) => n.id === 'n14-a').reads.includes('2300010001'), false,
    '已归档消息不被 markAllRead 改写');
  assert.equal(mockDB.notices.find((n) => n.id === 'n14-expired').reads.includes('2300010001'), false,
    '过期（系统归档）消息不被 markAllRead 改写');
  assert.equal(NoticeStore.listMessages({ viewerId: '2300010001', box: 'archived' }).total, 2,
    '「已归档」= 用户归档 ＋ 过期系统归档');
});

test('N15 筛选语义：all＝未归档（未读＋已读）、read＝已读且未归档', () => {
  beginCase([
    { ...BASE, id: 'n15-a', audience: ['all'], publishDate: '2026-09-01' },
    { ...BASE, id: 'n15-b', audience: ['all'], publishDate: '2026-09-02', reads: ['2300010001'] },
    { ...BASE, id: 'n15-sys', audience: ['all'], publishDate: '2026-09-03', archived: true },
  ]);
  loginAs('2300010001', 'secretary');
  const all = NoticeStore.listMessages({ viewerId: '2300010001', box: 'all' }).items.map((n) => n.id).sort();
  const read = NoticeStore.listMessages({ viewerId: '2300010001', box: 'read' }).items.map((n) => n.id);
  assert.deepEqual(all, ['n15-a', 'n15-b'], '全部＝未归档（含已读）');
  assert.deepEqual(read, ['n15-b'], '已读＝已读且未归档');
  const archived = NoticeStore.listMessages({ viewerId: '2300010001', box: 'archived' }).items.map((n) => n.id);
  assert.deepEqual(archived, ['n15-sys'], '已归档＝系统归档 / 用户归档');
});

test('N16 私信会话：同一 replyTo 链按时间升序成线程', () => {
  beginCase([
    { ...BASE, id: 'n16-root', noticeType: 'message', fromPersonId: '2300010001', audiencePersons: ['2400012349'], createdAt: '2026-10-01T08:00:00.000Z' },
    { ...BASE, id: 'n16-reply', noticeType: 'message', fromPersonId: '2400012349', audiencePersons: ['2300010001'], replyTo: 'n16-root', createdAt: '2026-10-01T09:00:00.000Z' },
  ]);
  loginAs('2300010001', 'secretary');
  const thread = NoticeStore.messageThreadOf('n16-reply').map((n) => n.id);
  assert.deepEqual(thread, ['n16-root', 'n16-reply'], '线程含根信与回复，按时间升序');
  loginAs('2400012349', 'participant');
  assert.deepEqual(NoticeStore.messageThreadOf('n16-root').map((n) => n.id), ['n16-root', 'n16-reply'],
    '收件人视角同一线程');
});

// ════════════════════════════════════════════════════════════════
//  N9 党委台铃铛视野（Task 28 · 2026-10-18）
//  口径：party-staff 传 scope:'committee' 只取党委级通知（党委下发 / 系统通知 / 本人私信），
//  支部内部广播不返回、不计入角标；其它角色传或不传 scope 行为不变。
// ════════════════════════════════════════════════════════════════

test('N9 scope committee：党委台铃铛只取党委级与本人私信，支部广播不返回', () => {
  beginCase([
    { ...BASE, id: 'n9-source', source: 'committee', audience: ['all'] },
    { ...BASE, id: 'n9-aud-str', audience: 'committee', branchId: 'br-b1' },
    { ...BASE, id: 'n9-aud-arr', audience: ['committee'], branchId: 'br-b1' },
    { ...BASE, id: 'n9-dm-me', noticeType: 'message', audiencePersons: ['9000000001'], fromPersonId: '2300010001' },
    { ...BASE, id: 'n9-dm-other', noticeType: 'message', audiencePersons: ['2400012347'], fromPersonId: '2300010001' },
    { ...BASE, id: 'n9-broadcast', audience: ['all'] },
    { ...BASE, id: 'n9-role', audience: ['leaders'] },
  ]);

  loginAs('9000000001', 'party-staff');
  const ids = NoticeStore.list({ scope: 'committee' }).map((n) => n.id);
  for (const id of ['n9-source', 'n9-aud-str', 'n9-aud-arr', 'n9-dm-me']) {
    assert.ok(ids.includes(id), `党委台应保留党委级通知 ${id}`);
  }
  for (const id of ['n9-dm-other', 'n9-broadcast', 'n9-role']) {
    assert.ok(!ids.includes(id), `党委台不应出现非党委级通知 ${id}`);
  }

  // 普通支部角色：传 scope 或不传 scope 行为不变（scope 仅对 party-staff 生效）
  loginAs('2300010001', 'secretary');
  assert.deepEqual(
    NoticeStore.list({ scope: 'committee' }).map((n) => n.id).sort(),
    NoticeStore.list().map((n) => n.id).sort(),
    '普通支部角色传 scope 与不传 scope 结果必须一致',
  );
});

test('N10 顶栏源码：party-staff 分支给铃铛与角标传 scope:committee', () => {
  const src = readFileSync(join(import.meta.dirname, '..', '..', 'docs', 'src', 'components', 'shell', 'header.js'), 'utf8');
  assert.match(src, /readLoginSnapshot\(\)\?\.role === 'party-staff'/, 'header 须按登录快照判定 party-staff');
  assert.match(src, /scope:\s*'committee'/, 'header 须向 NoticeStore.list 传 scope:committee');
  const uses = (src.match(/_noticeListFilter\(/g) || []).length;
  assert.ok(uses >= 3, `铃铛下拉与角标须共用 _noticeListFilter（实得 ${uses} 处，含定义至少 3 处）`);
});

// ════════════════════════════════════════════════════════════════
//  N11~N12 逐人已读（R2-49，2026-10-20）
//  共享通知行只存 reads: personId[]；read 是观看者投影，不再是共享布尔。
// ════════════════════════════════════════════════════════════════

test('N11 已读按人：A 点开广播后，B 仍为未读且共享行不写全局 read', () => {
  beginCase([{ ...BASE, id: 'notice-read-per-person', audience: ['all'] }]);
  loginAs('2300010001', 'secretary');
  assert.equal(NoticeStore.list().find(n => n.id === 'notice-read-per-person').read, false, '初始未读');
  NoticeStore.markRead('notice-read-per-person');

  const row = mockDB.notices.find(n => n.id === 'notice-read-per-person');
  assert.ok(Array.isArray(row.reads) && row.reads.includes('2300010001'), '已读写入当前人的 reads');
  assert.equal(Object.hasOwn(row, 'read'), false, '共享行不得再写全局 read 布尔');
  assert.equal(NoticeStore.list().find(n => n.id === 'notice-read-per-person').read, true, 'A 视角已读');

  loginAs('2400012345', 'leader');
  assert.equal(NoticeStore.list().find(n => n.id === 'notice-read-per-person').read, false, 'B 视角仍未读');
});

test('N12 旧全局 read 一次性回填当前登录人；其他人按未读', () => {
  beginCase([{ ...BASE, id: 'notice-legacy-read', audience: ['all'], read: true }]);
  loginAs('2300010001', 'secretary');
  const mine = NoticeStore.list().find(n => n.id === 'notice-legacy-read');
  assert.equal(mine.read, true, '旧 read=true 回填给当前登录人');
  assert.deepEqual(mine.reads, ['2300010001'], '回填口径 = 当前登录人');
  const row = mockDB.notices.find(n => n.id === 'notice-legacy-read');
  assert.equal(Object.hasOwn(row, 'read'), false, '迁移后删除旧全局 read');

  loginAs('2400012345', 'leader');
  assert.equal(NoticeStore.list().find(n => n.id === 'notice-legacy-read').read, false, '其他人不继承旧全局已读');
});
