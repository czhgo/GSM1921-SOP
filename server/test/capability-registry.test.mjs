// role: [工程师]+[AI]
// capability-registry.test.mjs — T-279 M4 能力注册表迭代机制断言
// 验证：①能力按 scope/role/env 过滤 ②unregisterCapability 注销（回滚=注销声明）
//      ③getRegistryVersion 版本聚合 ④resolveDeps 依赖查询 ⑤listCapabilities 一次取齐
//      ⑥data-source / sop-scenarios 能力声明形态（env/deps/apply/list/get）
// 运行：node --test docs/test/capability-registry.test.mjs
// 设计权威源：content/04_web_design/ARCHITECTURE_EVOLUTION.md §五（迭代机制）

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// ── 加载 registry.js（纯 ESM 无内部 import，读源码经 data: URL 导入） ──
let registry;
test.before(async () => {
  const src = await readFile(
    new URL('../../docs/src/core/boot/registry.js', import.meta.url),
    'utf8',
  );
  const b64 = Buffer.from(src, 'utf8').toString('base64');
  registry = await import(`data:text/javascript;base64,${b64}`);
});

test('registerCapability + getCapabilities 按 scope/role/env 过滤', () => {
  registry.registerCapability({
    id: 'test-a', scope: ['dashboard'], requiredRoles: null, env: null, version: '1.0.0',
  });
  registry.registerCapability({
    id: 'test-b', scope: ['workspace'], requiredRoles: ['secretary'], env: ['prod'], version: '1.0.0',
  });

  // scope 过滤
  assert.ok(registry.getCapabilities({ scope: 'dashboard' }).some(c => c.id === 'test-a'));
  assert.ok(!registry.getCapabilities({ scope: 'dashboard' }).some(c => c.id === 'test-b'));
  // role 过滤（requiredRoles 数组应用）
  assert.ok(registry.getCapabilities({ scope: 'workspace', role: 'secretary' }).some(c => c.id === 'test-b'));
  assert.ok(!registry.getCapabilities({ scope: 'workspace', role: 'leader' }).some(c => c.id === 'test-b'));
  // env 过滤（M4 功能开关）
  assert.ok(registry.getCapabilities({ scope: 'workspace', env: 'prod' }).some(c => c.id === 'test-b'));
  assert.ok(!registry.getCapabilities({ scope: 'workspace', env: 'dev' }).some(c => c.id === 'test-b'));
  // null requiredRoles = 无角色限制
  assert.ok(registry.getCapabilities({ scope: 'dashboard', role: 'x' }).some(c => c.id === 'test-a'));

  registry.unregisterCapability('test-a');
  registry.unregisterCapability('test-b');
});

test('unregisterCapability 注销（回滚=注销声明）', () => {
  registry.registerCapability({ id: 'test-rm', scope: ['all'] });
  assert.ok(registry.getCapability('test-rm'));
  assert.equal(registry.unregisterCapability('test-rm'), true);
  assert.equal(registry.getCapability('test-rm'), undefined);
  // 注销未注册能力返回 false
  assert.equal(registry.unregisterCapability('not-exist'), false);
});

test('getRegistryVersion 聚合最大版本', () => {
  registry.registerCapability({ id: 'test-v1', scope: ['all'], version: '1.0.0' });
  registry.registerCapability({ id: 'test-v2', scope: ['all'], version: '20260823a' });
  registry.registerCapability({ id: 'test-v3', scope: ['all'] }); // 缺省 1.0.0
  assert.equal(registry.getRegistryVersion(), '20260823a');
  registry.unregisterCapability('test-v1');
  registry.unregisterCapability('test-v2');
  registry.unregisterCapability('test-v3');
});

test('resolveDeps 返回未注册依赖（不阻断挂载）', () => {
  registry.registerCapability({ id: 'test-dep', scope: ['all'], deps: ['data-adapter', 'ghost-cap'] });
  const missing = registry.resolveDeps('test-dep');
  assert.ok(Array.isArray(missing));
  assert.ok(missing.includes('ghost-cap')); // ghost-cap 未注册 → 列入缺失
  // data-adapter 在此测试环境同样未注册为能力 → 一并列入（仅提示，不阻断）
  assert.ok(missing.includes('data-adapter'));
  assert.deepEqual(registry.resolveDeps('no-such'), []);
  registry.unregisterCapability('test-dep');
});

test('listCapabilities 一次取齐 items/version/count', () => {
  registry.registerCapability({ id: 'test-list', scope: ['dashboard'], version: '20260823b' });
  const { items, version, count } = registry.listCapabilities({ scope: 'dashboard' });
  assert.ok(Array.isArray(items));
  assert.ok(items.some(c => c.id === 'test-list'));
  assert.equal(version, '20260823b');
  assert.equal(count, items.length);
  registry.unregisterCapability('test-list');
});

test('mountCapability 未注册抛错', async () => {
  await assert.rejects(
    () => registry.mountCapability('ghost-mount', null, {}),
    /未注册能力/,
  );
});

// ── data-source / sop-scenarios 能力声明形态（静态断言） ──
test('data-source.js 注册 mock/api 数据源能力（env/deps/apply）', async () => {
  const src = await readFile(
    new URL('../../docs/src/capabilities/data-source.js', import.meta.url),
    'utf8',
  );
  assert.match(src, /id: 'mock-data-source'/);
  assert.match(src, /id: 'api-data-source'/);
  assert.match(src, /scope: \['data-source'\]/);
  assert.match(src, /env: null/);            // mock 全环境
  assert.match(src, /env: \['prod'\]/);      // api 仅生产
  assert.match(src, /deps: \['data-adapter'\]/);
  assert.match(src, /apply: \(ctx\) => setDataSource\('api'/);
  assert.match(src, /registerCapability\(\{[\s\S]*registerCapability\(\{/); // 两次注册
});

test('sop-scenarios.js 注册场景能力（scope/scenario + list/get）', async () => {
  const src = await readFile(
    new URL('../../docs/src/capabilities/sop-scenarios.js', import.meta.url),
    'utf8',
  );
  assert.match(src, /id: 'sop-scenarios'/);
  assert.match(src, /scope: \['scenario'\]/);
  assert.match(src, /list: \(\) => sopDatabase\.scenarios/);
  assert.match(src, /get: \(scenarioId\) => sopDatabase\.scenarios\.find/);
});

test('decision-tree 消费点经注册表读取场景（getScenario 回退 sopDatabase）', async () => {
  const src = await readFile(
    new URL('../../docs/src/services/activity/decision-tree.js', import.meta.url),
    'utf8',
  );
  // 相对深度不写死（(../)+ 兼容任意层级）——2026-09-28 目录分层后 decision-tree.js 在 services/activity/（二级）
  assert.match(src, /import \{ getCapabilities \} from '(\.\.\/)+core\/boot\/registry\.js/);
  assert.match(src, /capabilities\/sop-scenarios\.js/);
  assert.match(src, /function getScenario\(scenarioId\)/);
  assert.match(src, /cap\.get\(scenarioId\)/);
});

test('requiredRoles 门禁被 workspace-shell 消费（先按角色查；两查皆空 ⇒ 显式提示卡，不静默空壳）', async () => {
  // G1 第①项（2026-09-28）：此前 workspace-shell 只 getCapabilities({scope}) 不传 role ⇒
  // requiredRoles（各台 capabilities 由 constants.rolesForPage 派生）形同元数据、组合后授权弱。
  // 本守卫钉住两点：① 按 viewer 角色查（role 过滤＝requiredRoles 的单一源消费）；
  //   ② 两查皆空时渲染显式提示卡（不得静默渲染空工作台——R-75：判据落在事实上）。
  const src = await readFile(
    new URL('../../docs/src/components/shell/workspace-shell.js', import.meta.url),
    'utf8',
  );
  assert.match(src, /getCapabilities\(\{\s*scope,\s*role:\s*_viewerRole\s*\}\)/,
    'workspace-shell 须按 viewer 角色查能力（requiredRoles 的消费点）');
  assert.doesNotMatch(src, /getCapabilities\(\{ scope \}\)\.find\(c => c\.id === capId\)\s*\n\s*;\s*\n\s*const rawTabs/,
    '不得退回「只按 scope 查」的单查写法');
  // 2026-12-04 批次 698：S4（批次 674）已把渲染实现下沉到 `workspace-shell-transfer.js::renderCapabilityDenied`，
  //   本文件只保留调用点；断言随单一源改签（判据不变：两查皆空必须渲染显式提示，不得静默空壳）。
  assert.match(src, /if \(!cap\) \{[\s\S]{0,240}?renderCapabilityDenied\(/,
    '能力两查皆空须渲染显式提示（不得静默空壳）');
  // 兜底放行门须在注释里指名单一源（防后来者误当「绕过门禁」而删）。
  // 2026-10-06 批次 433/436（D-807④ / D-808）：isArchiveFallbackPage 与 isOrganizerFallbackPage
  // 均已随「跨台兜底撤除」撤走（代归档→支书本台浮窗；组织者上传位→成员本人页面）。
  // 2026-10-18：党委演示下钻门 isPartyStaffBranchDemoAllowed 亦已在上游退役，
  // workspace-shell 不再引用；此处改为「不得回潮」断言。
  assert.ok(!src.includes('isPartyStaffBranchDemoAllowed'),
    'isPartyStaffBranchDemoAllowed 已退役——workspace-shell 不得再引用演示下钻放行门');
  assert.ok(!src.includes('isArchiveFallbackPage'), 'isArchiveFallbackPage 已撤（D-807④）——不得残留跨台代归档放行门');
  assert.ok(!src.includes('isOrganizerFallbackPage'), 'isOrganizerFallbackPage 已撤（D-808）——不得残留组织者跨台放行门');
});

test('bootstrap 数据源选择经注册表（行为零变化：有 token 走 api，回退 mock）', async () => {
  const src = await readFile(
    new URL('../../docs/src/core/boot/bootstrap.js', import.meta.url),
    'utf8',
  );
  assert.match(src, /getCapabilities\(\{ scope: 'data-source' \}\)/);
  assert.match(src, /apiCap\.apply\(\{ apiBaseUrl: '', authToken: savedToken \}\)/);
  assert.match(src, /mockCap\.apply\(\)/);
  assert.doesNotMatch(src, /setDataSource\('api'\)/); // 直接切换收敛到能力 apply
});

test('components.js 注册共享组件能力（scope: component，M6）', async () => {
  const src = await readFile(
    new URL('../../docs/src/capabilities/components.js', import.meta.url),
    'utf8',
  );
  assert.match(src, /id: 'component:todo-list'/);
  assert.match(src, /id: 'component:calendar'/);
  assert.match(src, /id: 'component:custom-select'/);
  assert.match(src, /scope: \['component'\]/);
  assert.match(src, /registerCapability\(\{[\s\S]*registerCapability\(\{/); // 多次注册
});

test('M6/M7 功能断言：component scope 过滤 + env 按环境启用', async () => {
  registry.registerCapability({ id: 'component:test-x', name: '测试组件', scope: ['component'], version: '20260830a', deps: ['state'] });
  assert.ok(
    registry.getCapabilities({ scope: 'component' }).some(c => c.id === 'component:test-x'),
    'scope:component 应过滤出组件能力'
  );
  // M7：dev-only 能力在 prod 下不可见（env 开关）
  registry.registerCapability({ id: 'env-dev-only', scope: ['all'], env: ['dev'] });
  assert.ok(registry.getCapabilities({ env: 'dev' }).some(c => c.id === 'env-dev-only'));
  assert.ok(
    !registry.getCapabilities({ env: 'prod' }).some(c => c.id === 'env-dev-only'),
    'prod 下 dev-only 能力不可见'
  );
  registry.unregisterCapability('component:test-x');
  registry.unregisterCapability('env-dev-only');
});
