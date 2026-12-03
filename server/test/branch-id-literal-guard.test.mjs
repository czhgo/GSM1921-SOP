// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/test/branch-id-literal-guard.test.mjs —— 缺省支部 id **字面量**守卫（2026-10-22 第七轮 P2）
// ════════════════════════════════════════════════════════════════
// 由来：缺省支部 `'br-b1'` 曾以 `|| 'br-b1'` 形式内联散落在前端 21 个文件 / 服务端 16 个文件；
//   换默认支部或多支部部署要逐处改，漏一处即产生跨支部归属（R2-17 已立单一源
//   `docs/src/core/domain/constants.js::DEFAULT_BRANCH_ID`，本守卫负责让它**不被重新写回字面量**）。
//
// 判据：
//   B1 生产代码（`docs/src/**/*.js` + `server/**/*.js`，**排除 `server/test/**`** 与 node_modules）
//      中 `'br-b1'` / `"br-b1"` 字面量一律判红；**唯一例外**＝常量定义行本身
//      （`export const DEFAULT_BRANCH_ID = 'br-b1';`）。
//   B2 注释行（`//` 整行、`/* … */` 块）不参与扫描——说明性文字可保留，不强制改写。
//   B3 非空转：扫描文件数 / 常量定义必须有下限；并现场用**内存副本**注入一条字面量证明判据真会判
//      （不在盘上造文件，避免与并行守卫互相干扰）。
//
// 覆盖边界（如实标注）：只扫 `.js`（`.env.example` 这类非代码示例不在面内）；不扫 `content/**` 文档；
//   `server/test/**` 属测试夹具，显式不在扫描面。
// 运行：`node --test server/test/branch-id-literal-guard.test.mjs`（纯 node）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..');
const SCAN_ROOTS = [join(ROOT, 'docs', 'src'), join(ROOT, 'server')];
const CONST_REL = 'docs/src/core/domain/constants.js';
const DEFINITION = /^export const DEFAULT_BRANCH_ID = 'br-b1';$/;
const LITERAL = /['"]br-b1['"]/;

/** 收集扫描面：docs/src 全量 .js；server 全量 .js 但跳过顶层 `test/` 与 node_modules */
export function collectFiles() {
  const out = [];
  const walk = (dir, depth) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name === 'node_modules' || name === '.git' || name === '.tmp') continue;
        if (name === 'test' && depth === 1 && dir === join(ROOT, 'server')) continue;
        walk(full, depth + 1);
      } else if (name.endsWith('.js')) {
        out.push(full);
      }
    }
  };
  for (const root of SCAN_ROOTS) walk(root, 1);
  return out;
}

/**
 * 单文件判据（纯函数，守卫与自检共用）：
 * 逐行扫描，跳过整行注释与 `/* … *​/` 块；命中字面量即记 { line, text }。
 * 常量定义文件只放行唯一那行定义。
 */
export function literalViolations(rel, text) {
  const out = [];
  let inBlock = false;
  const isConstFile = rel.replace(/\\/g, '/').endsWith(CONST_REL);
  text.split(/\r?\n/).forEach((raw, i) => {
    const t = raw.trim();
    if (inBlock) {
      if (t.includes('*/')) inBlock = false;
      return;
    }
    if (t.startsWith('//')) return;
    if (t.startsWith('/*')) {
      if (!t.includes('*/')) inBlock = true;
      return;
    }
    if (!LITERAL.test(raw)) return;
    if (isConstFile && DEFINITION.test(t)) return;
    out.push({ line: i + 1, text: t });
  });
  return out;
}

test('B1/B2 生产代码中的 br-b1 字面量除常量定义行外一律判红（注释行跳过）', () => {
  const files = collectFiles();
  const problems = [];
  for (const file of files) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    for (const v of literalViolations(rel, readFileSync(file, 'utf8'))) {
      problems.push(`${rel}:${v.line}  ${v.text}`);
    }
  }
  assert.deepEqual(problems, [],
    `以下生产代码仍内联缺省支部字面量 'br-b1'（应改用 constants.js::DEFAULT_BRANCH_ID）：\n  ${problems.join('\n  ')}`);
});

test('B3 非空转：扫描面有规模、常量定义仍在，且判据真会判（内存副本注入反例）', () => {
  const files = collectFiles();
  assert.ok(files.length >= 300, `只扫到 ${files.length} 个生产 .js（基线 300）——扫描面被改坏`);
  const constFile = files.find((f) => relative(ROOT, f).replace(/\\/g, '/') === CONST_REL);
  assert.ok(constFile, `扫描面缺少常量定义文件 ${CONST_REL}`);

  // 反例 1：代码行内联字面量 ⇒ 必须判红
  const probe = "const fallback = value || 'br-b1';";
  const caught = literalViolations('docs/src/probe.js', probe);
  assert.equal(caught.length, 1, '注入的代码字面量未被判出 ⇒ 判据恒真');
  assert.equal(caught[0].line, 1);

  // 反例 2：同样内容写在注释里 ⇒ 不判（说明文字允许保留）
  const commentOnly = [
    "// 缺省支部 'br-b1'（说明性文字，允许保留）",
    '/* 块注释里的 \'br-b1\' 也不判 */',
    'const ok = DEFAULT_BRANCH_ID;',
  ].join('\n');
  assert.deepEqual(literalViolations('docs/src/probe.js', commentOnly), [], '注释行被误判 ⇒ 判据过严');

  // 反例 3：常量定义文件只有定义行放行，第二处同样判红
  const constText = "export const DEFAULT_BRANCH_ID = 'br-b1';\nconst again = 'br-b1';";
  const constCaught = literalViolations(CONST_REL, constText);
  assert.equal(constCaught.length, 1, '常量定义文件里的第二处字面量未被判出');
  assert.equal(constCaught[0].line, 2);
});
// ═══ 源件：branch-resolve-single-source-guard（批次 696 合并；断言不减）═══
await (async () => {
  const { test } = await import('node:test');
  const assert = (await import('node:assert/strict')).default;
  const { readFileSync, readdirSync, statSync } = await import('node:fs');
  const { join, relative } = await import('node:path');
  const { LEGACY_DEFAULT_BRANCH_FALLBACK, resolveBranchIdForActor, resolveRowBranchId } = await import('../data/branch-scope.js');
const ROOT = join(import.meta.dirname, '..', '..');
const ROUTES = join(ROOT, 'server', 'routes');
const FALLBACK = /\|\|\s*DEFAULT_BRANCH(_ID)?\b/;

/**
 * 存量基线（T13 · 2026-11-15 实测值；只减不增）。
 * 语义：该文件「缺字段回落缺省支部」的处数。修一处就同批减一；新增处数必须先改成
 *   `branch-scope.js` 的解析入口，不得直接写 `|| DEFAULT_BRANCH`。
 */
const BRANCH_FALLBACK_BASELINE = Object.freeze({
  'server/routes/branch-roster.js': 2,
  'server/routes/committee.js': 10,
  'server/routes/iaaa.js': 2,
  'server/routes/leader-progress.js': 1,
  'server/routes/member.js': 2,
  'server/routes/resources/branch-config-routes.js': 3,
  'server/routes/resources/index.js': 1,
  'server/routes/resources/issues-routes.js': 4,
  'server/routes/resources/semantic-appeals.js': 1,
  'server/routes/resources/semantic-audit-unread.js': 4,
  'server/routes/resources/semantic-branch-roles.js': 1,
  'server/routes/resources/semantic-committee-multidomain.js': 2,
  'server/routes/resources/semantic-handoffs.js': 1,
  // 2026-12-01 批次 682（S4）：写门谓词切到 workgroup-policy.js；2026-12-02 批次 689 该件下沉 services ⇒ 路由侧只余 10 处。
  'server/routes/resources/workgroup-routes.js': 10,
});

/** 扫描面：`server/routes/**` 全部 `.js`（递归；跳过 node_modules 与测试目录） */
function collectRouteFiles(dir = ROUTES, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === 'node_modules' || name === 'test') continue;
      collectRouteFiles(full, out);
    } else if (name.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

/**
 * 单文件判据（纯函数，守卫与自检共用）：逐行计回落处数；整行注释与块注释不判
 *   （说明性文字可保留）。返回 `{ count, lines }`，行号用于报红定位。
 */
function fallbackHits(text) {
  const lines = [];
  let inBlock = false;
  text.split(/\r?\n/).forEach((raw, i) => {
    const t = raw.trim();
    if (inBlock) { if (t.includes('*/')) inBlock = false; return; }
    if (t.startsWith('//')) return;
    if (t.startsWith('/*')) { if (!t.includes('*/')) inBlock = true; return; }
    if (!FALLBACK.test(raw)) return;
    lines.push({ line: i + 1, text: t });
  });
  return { count: lines.length, lines };
}

/** 扫描全部路由文件 → { rel → count }（只保留有命中的文件） */
function scanRoutes(files = collectRouteFiles()) {
  const out = {};
  for (const file of files) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    const { count } = fallbackHits(readFileSync(file, 'utf8'));
    if (count) out[rel] = count;
  }
  return out;
}

test('R1 server/routes 的 `|| DEFAULT_BRANCH(_ID)` 处数等于基线（新增即红，删存量须同批下调基线）', () => {
  const actual = scanRoutes();
  const grew = Object.entries(actual)
    .filter(([rel, n]) => n > (BRANCH_FALLBACK_BASELINE[rel] ?? 0))
    .map(([rel, n]) => `${rel}: 实测 ${n} 处，基线 ${BRANCH_FALLBACK_BASELINE[rel] ?? 0} 处`);
  assert.deepEqual(grew, [],
    '以下路由新增了「缺字段回落缺省支部」的解析（应改走 branch-scope.js 的解析入口）：\n  ' + grew.join('\n  '));

  const shrank = Object.entries(BRANCH_FALLBACK_BASELINE)
    .filter(([rel, n]) => (actual[rel] ?? 0) < n)
    .map(([rel, n]) => `${rel}: 实测 ${actual[rel] ?? 0} 处，基线 ${n} 处`);
  assert.deepEqual(shrank, [],
    '以下路由的回落已减少：请同批下调 BRANCH_FALLBACK_BASELINE（基线只减不增）：\n  ' + shrank.join('\n  '));
});

test('R2 单源入口与历史兼容白名单可审计（两条解析函数仍导出、每条白名单有 reason）', () => {
  assert.equal(typeof resolveRowBranchId, 'function', 'branch-scope.js 必须导出 resolveRowBranchId（行级唯一入口）');
  assert.equal(typeof resolveBranchIdForActor, 'function', 'branch-scope.js 必须导出 resolveBranchIdForActor（请求级唯一入口）');

  const domains = Object.keys(LEGACY_DEFAULT_BRANCH_FALLBACK);
  assert.ok(domains.length >= 10, `历史兼容白名单只登记 ${domains.length} 域（下限 10）：白名单被清空，N=1 存量行会突然不可见`);
  const badReason = domains.filter((key) => !LEGACY_DEFAULT_BRANCH_FALLBACK[key] || String(LEGACY_DEFAULT_BRANCH_FALLBACK[key]).trim().length < 8);
  assert.deepEqual(badReason, [], `白名单条目缺 reason（守卫审计不可用）：${badReason.join(' / ')}`);

  // 未登记域 fail-closed 的判据落点：回落必须经白名单，不得出现无条件 `|| DEFAULT_BRANCH` 返回值
  const src = readFileSync(join(ROOT, 'server', 'data', 'branch-scope.js'), 'utf8');
  assert.match(src, /LEGACY_DEFAULT_BRANCH_FALLBACK\[name\]/,
    'branch-scope.js 的缺字段回落必须经 LEGACY_DEFAULT_BRANCH_FALLBACK 判定（不得无条件回落缺省支部）');
  assert.match(src, /export function resolveBranchIdForActor/, '请求级解析入口被改名 / 移走');
});

test('R3 非空转：扫描面有规模，内存样本的新增回落必须判红、注释行不判', () => {
  const files = collectRouteFiles();
  assert.ok(files.length >= 15, `只扫到 ${files.length} 个路由文件（基线 15）：扫描面被改坏`);
  const actual = scanRoutes(files);
  assert.ok(Object.keys(actual).length >= 10, `只有 ${Object.keys(actual).length} 个文件命中基线（基线 10）：判据或扫描面被写坏`);

  const bad = "const branchId = row.branchId || DEFAULT_BRANCH_ID;";
  assert.equal(fallbackHits(bad).count, 1, '注入的回落未被判出 ⇒ 判据恒真');
  const okComments = [
    "// 说明：历史写法 `|| DEFAULT_BRANCH` 已废弃",
    '/* 块注释里的 || DEFAULT_BRANCH_ID 不判 */',
    'const branchId = resolveRowBranchId(db, name, row);',
  ].join('\n');
  assert.equal(fallbackHits(okComments).count, 0, '注释行被误判 ⇒ 判据过严');
  const two = `${bad}\n${bad}`;
  assert.equal(fallbackHits(two).count, 2, '多处回落未逐处计数');
});

})();
