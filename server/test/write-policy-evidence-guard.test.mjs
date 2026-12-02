// role: [工程师]+[AI]
// write-policy-evidence-guard.test.mjs — 写门矩阵 evidence 符号锚守卫（2026-12-02 `D-948` 改准）
//
// 病灶：evidence 原用「文件#L行」取证；实现文件每次上下移动都要重定位行号（批次 687–692 反复改签）。
// 判据：
//   · evidence 只允许 `文件::符号` 锚，**行号引用必须为 0**（`#L` / `:行号` 命中即红）；
//   · `::符号` 必须在目标文件中真实存在（防函数被删 / 改名后矩阵僵尸）；
//   · 符号锚总数 ≥ 基线（防把 evidence 写成空串或只留文件路径）；
//   · 反例自证：合成 `#L` 行号必须被判出，合成符号缺失必须判红。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WRITE_POLICY_MATRIX } from '../security/write-policy-matrix.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LINE_REF = /([A-Za-z0-9_./-]+\.(?:js|mjs))(?:::|#L|:)(\d+)(?:(?:-L?)(\d+))?/g;

/** 证据里的 `file.js::fn` 配对（逐对校验，禁止把首个文件与后续所有函数名错配） */
function symbolPairs(evidence) {
  return [...evidence.matchAll(/([A-Za-z0-9_./-]+\.(?:js|mjs))::([A-Za-z_$][\w$]*)/g)]
    .map((m) => ({ rel: m[1], sym: m[2] }));
}

/** 统计 evidence 里的行号引用（`#L` / `:行号`）；只算 server / docs 源码 */
function lineRefsOf(evidence) {
  return [...evidence.matchAll(LINE_REF)]
    .map((m) => ({ rel: m[1], line: m[2] }))
    .filter(({ rel }) => rel.startsWith('server/') || rel.startsWith('docs/'));
}

test('写门矩阵 evidence 只用 ::符号锚：行号引用 0 条、符号锚 ≥35 且真实存在', () => {
  const problems = [];
  let lineRefs = 0;
  let symbols = 0;
  for (const row of WRITE_POLICY_MATRIX) {
    const evidence = String(row.evidence || '');
    const lineHits = lineRefsOf(evidence);
    lineRefs += lineHits.length;
    for (const hit of lineHits) {
      problems.push(`${hit.rel}#L${hit.line} 仍是行号引用（${row.method} ${row.path}）：请改 \`::符号\``);
    }
    for (const { rel, sym } of symbolPairs(evidence)) {
      if (!rel.startsWith('server/') && !rel.startsWith('docs/')) continue;
      symbols += 1;
      const abs = join(ROOT, rel);
      if (!existsSync(abs)) {
        problems.push(`${rel} 文件不存在（${row.method} ${row.path}）`);
      } else if (!readFileSync(abs, 'utf8').includes(sym)) {
        problems.push(`${rel} 已不含 \`::${sym}\`（${row.method} ${row.path}）`);
      }
    }
  }
  assert.equal(lineRefs, 0, `evidence 仍有 ${lineRefs} 条行号引用：实现移动后必漂移，须改 \`::符号\``);
  assert.ok(symbols >= 35, `evidence 符号锚只有 ${symbols} 条（下限 35）：取证面可能被写坏`);
  assert.deepEqual(problems, [], `写门矩阵 evidence 失配：\n  ${problems.join('\n  ')}`);
});

test('反例自证：合成行号引用必须被判出，合成符号缺失必须判红', () => {
  assert.equal(lineRefsOf('server/routes/member.js#L75').length, 1, '行号引用未被判出');
  assert.equal(lineRefsOf('server/routes/member.js::createMemberRouter').length, 0, '符号锚被误判成行号');
  const missing = symbolPairs('server/routes/member.js::__symbol_that_does_not_exist__');
  assert.equal(missing.length, 1, '符号对未解析');
  const text = readFileSync(join(ROOT, 'server/routes/member.js'), 'utf8');
  assert.equal(text.includes(missing[0].sym), false, '合成符号不应存在于目标文件');
});
