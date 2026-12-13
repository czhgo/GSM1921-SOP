// role: [工程师]+[AI]
// server/scripts/test/run-changed.mjs — 按改动面选跑（2026-11-08 批次 537；2026-12-02 `D-947` 升级）
//
//  为什么升级：原规则「任一 server/** 改动 → 全部 daily」等于没有按需调用；
//  任一 content/** 改动 → 全部文档守卫。批次越密，验证成本越高。
//
//  新口径：
//   · `--since <ref>`：取整批改动（`git diff --name-only <ref>`），缺省仍为 HEAD ＋ 未跟踪；
//   · `--dry-run`：只打印选中文件与理由，不执行；
//   · `DOMAIN_RULES`：按前缀 → 相关测试（daily / guards 均可）；
//   · `GLOBAL_FILES`：真正的全局件（store / gates / db / seed / styles / constants）命中即回落全量；
//   · 未命中映射：server → 全量 daily（宁可多跑，不漏）；docs → UI 守卫；content → 文档守卫。
//
//  用法：cd server && npm run test:changed [-- --since <ref>] [-- --dry-run]
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { dailyFiles, guardsFiles } from '../../test-tier-registry.mjs';
import { runTier, TEST_DIR } from './tier-runner.mjs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const sinceIdx = args.indexOf('--since');
const since = sinceIdx >= 0 ? args[sinceIdx + 1] : null;
if (sinceIdx >= 0 && (!since || since.startsWith('--'))) {
  console.error('[changed] --since 需要一个 git ref（如 693 / HEAD~3 / origin/main）');
  process.exit(2);
}

const git = (argv) => {
  try {
    return execFileSync('git', argv, { encoding: 'utf8', cwd: import.meta.dirname }).split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
};

const normalized = (list) => list.map((f) => f.replace(/\\/g, '/'));
const changed = [...new Set([
  ...normalized(git(['diff', '--name-only', since || 'HEAD'])),
  ...(since ? [] : normalized(git(['ls-files', '--others', '--exclude-standard']))),
])];

const has = (prefix) => changed.some((f) => f.startsWith(prefix));

if (!changed.length) {
  console.log(`[changed] ${since ? `自 ${since} 起` : ''}无改动；跑 daily 兜底`);
  if (dryRun) process.exit(0);
  process.exit(await runTier('daily', dailyFiles));
}

// ── 全局件：命中即回落全量（这些文件被几乎所有结果判据依赖）──────────────────
const GLOBAL_SERVER = [
  /^server\/data\/store\.js$/,
  /^server\/security\/gates\/gates\.js$/,
  /^server\/db\.js$/,
  /^server\/seed\.js$/,
];
const GLOBAL_DOCS = [
  /^docs\/src\/styles\.css$/,
  /^docs\/src\/core\/domain\/constants\.js$/,
];

// ── 域映射：前缀 → 已登记测试（daily / guards 都可；最终按 registry 过滤）────
const DOMAIN_RULES = [
  // 测试文件自身：只跑自己（编辑断言时最快）
  // 工具 / 登记类：无直接结果判据，收尾由 daily 兜底，不在这里回落全量
  { match: /^server\/(scripts\/|package\.json$|run-suite\.mjs$|test-tier-registry\.mjs$)/, tests: [] },
  { match: /^server\/routes\/auth\.js$/, tests: ['auth.test.js', 'personal-password.test.mjs', 'session-ttl.test.mjs', 'security-hardening.test.mjs'] },
  {
    match: /^server\/routes\/member\.js$/,
    tests: ['member-persist.test.mjs', 'permission-gate.test.mjs', 'r3-data-permission-regression.test.mjs',
      'member-flow.test.mjs', 'member-confirmation.test.mjs', 'member-progress.test.mjs', 'member-roster-api-read.test.mjs'],
  },
  {
    match: /^server\/routes\/committee\.js$/,
    tests: ['committee-activities.test.mjs', 'committee-public-notices.test.mjs', 'committee-multidomain.test.mjs',
      'committee-owner-scope.test.mjs', 'committee-adoption-ui.test.mjs', 'committee-content-tab.test.mjs'],
  },
  { match: /^server\/routes\/health\.js$|^server\/services\/core\/health-service\.js$/, tests: ['health-alerts.test.mjs', 'observability.test.mjs'] },
  { match: /^server\/routes\/iaaa\.js$|^server\/services\/core\/iaaa-service\.js$/, tests: ['iaaa-onboarding.test.mjs'] },
  {
    match: /^server\/security\//,
    tests: ['write-policy-matrix.test.mjs', 'permission-gate.test.mjs', 'r3-data-permission-regression.test.mjs',
      'security-redteam.test.mjs', 'security-hardening.test.mjs', 'public-write-closure.test.mjs', 'audit-write-version-guard.test.mjs'],
  },
  {
    match: /^server\/data\//,
    tests: ['data-contract.test.mjs', 'db-integrity-guard.test.mjs', 'multi-branch-read-filter.test.mjs', 'branch-resource-isolation.test.mjs'],
  },
  { match: /^server\/db\.js$|^server\/seed\.js$/, tests: ['data-contract.test.mjs', 'db-integrity-guard.test.mjs', 'db-migration.test.mjs', 'seed-contract-guard.test.mjs'] },
  {
    match: /^server\/services\/governance\/todo|^server\/routes\/todo-groups\.js$/,
    tests: ['todo-groups-api.test.mjs', 'todo-derive-parity.test.mjs', 'todo-jump-contract.test.mjs', 'todo-derive-instrument-guard.test.mjs'],
  },
  {
    match: /^server\/services\/member\//,
    tests: ['member-persist.test.mjs', 'member-flow.test.mjs', 'member-confirmation.test.mjs', 'member-progress.test.mjs', 'member-roster-api-read.test.mjs'],
  },
  {
    match: /^server\/services\/(committee|governance)\//,
    tests: ['committee-activities.test.mjs', 'committee-public-notices.test.mjs', 'committee-multidomain.test.mjs',
      'committee-owner-scope.test.mjs', 'institution-todo-derive.test.mjs'],
  },
  { match: /^server\/services\/activity\//, tests: ['activity-adoption.test.mjs', 'activity-member-privacy.test.mjs', 'member-persist.test.mjs'] },
  { match: /^server\/services\/core\//, tests: ['observability.test.mjs', 'health-alerts.test.mjs'] },
  // 未细分的路由至少跑写门结果（通用兜底，不回落全量）
  { match: /^server\/routes\//, tests: ['permission-gate.test.mjs', 'write-policy-matrix.test.mjs'] },
  // 前端待办域
  { match: /^docs\/src\/components\/record\/todo|^docs\/src\/entries\/tabs\/.*todo/, tests: ['todo-jump-contract.test.mjs', 'todo-derive-parity.test.mjs', 'ui-first-screen-order.test.mjs'] },
  { match: /^docs\/src\/services\/(governance\/)?todo/, tests: ['todo-derive-parity.test.mjs', 'todo-jump-contract.test.mjs'] },
];

const UI_GUARD = /^(ui-|hex-|theme-|motion-|type-scale-|spacing-|density-|copy-|filter-row|page-title|link-|hover-state|touch-target|status-color|container-width|lf-bar|card-summary|nested-interaction|row-markup|responsive-cards|activity-tone|field-shell|loading-experience|no-underline|no-about|ux-guard|committee-.*density|person-picker-density|party-workbench-layout|work-overview-layers)/;
const DOC_GUARD = /^(doc-consistency|doc-lifecycle-guard|claude-parallel-audit|about-freeze|data-lifecycle|demo-window|date-canon)/;

const picked = new Set();
const unmatchedServer = [];
const reasons = [];

if (changed.some((f) => GLOBAL_SERVER.some((re) => re.test(f)))) {
  dailyFiles.forEach((f) => picked.add(f));
  reasons.push('命中全局 server 件 → 全量 daily');
}
if (changed.some((f) => GLOBAL_DOCS.some((re) => re.test(f)))) {
  guardsFiles.forEach((f) => picked.add(f));
  reasons.push('命中全局 docs 件 → 全量 guards');
}

for (const file of changed) {
  // 测试文件自身：只跑自己
  const testSelf = /^server\/test\/([^/]+\.test\.(?:js|mjs))$/.exec(file);
  if (testSelf) {
    picked.add(testSelf[1]);
    reasons.push(`${file} → 自身`);
    continue;
  }
  const matched = DOMAIN_RULES.filter((rule) => rule.match.test(file));
  if (matched.length) {
    matched.forEach((rule) => rule.tests.forEach((t) => picked.add(t)));
    const count = matched.reduce((n, r) => n + r.tests.length, 0);
    reasons.push(`${file} → ${count ? `${count} 个域测试` : '工具 / 登记类（不跑结果判据）'}`);
    continue;
  }
  if (file.startsWith('server/')) { unmatchedServer.push(file); continue; }
  if (file.startsWith('docs/')) {
    guardsFiles.filter((f) => UI_GUARD.test(f)).forEach((f) => picked.add(f));
    reasons.push(`${file} → UI 守卫`);
    continue;
  }
  if (file.startsWith('content/')) {
    guardsFiles.filter((f) => DOC_GUARD.test(f)).forEach((f) => picked.add(f));
    reasons.push(`${file} → 文档守卫`);
  }
}

if (unmatchedServer.length) {
  dailyFiles.forEach((f) => picked.add(f));
  reasons.push(`未映射 server 件 ${unmatchedServer.length} 个（${unmatchedServer.slice(0, 3).join(' / ')}…）→ 全量 daily 兜底`);
}

if (!picked.size) {
  dailyFiles.forEach((f) => picked.add(f));
  reasons.push('未命中任何规则 → daily 兜底');
}

const known = new Set([...dailyFiles, ...guardsFiles]);
const existsTest = (f) => existsSync(join(TEST_DIR, f));
const dropped = [...picked].filter((f) => !known.has(f) && !existsTest(f));
// 测试文件自身（precommit / full 层）不在 daily/guards 清单里，但文件真实存在即可跑
const files = [...picked].filter((f) => known.has(f) || existsTest(f));

console.log(`[changed] ${since ? `自 ${since} 起` : ''}改动 ${changed.length} 个文件 → 选中 ${files.length} 个测试`);
reasons.slice(0, 12).forEach((r) => console.log(`  · ${r}`));
if (dropped.length) console.log(`  · ⚠ 未登记测试已忽略：${dropped.join(' / ')}`);
if (dryRun) {
  console.log(`[changed] dry-run：\n  ${files.join('\n  ')}`);
  process.exit(0);
}
process.exit(await runTier('changed', files));
