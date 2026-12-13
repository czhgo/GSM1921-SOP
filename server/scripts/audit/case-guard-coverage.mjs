// server/scripts/audit/case-guard-coverage.mjs — 判例 ↔ 守卫覆盖审计（2026-11-25 批次 632 · D-930）
//
// 为什么：判例把「为什么」写进了文档，但只要守卫没覆盖到发现问题的那个节点，下一批就会被
//   「优化」掉（CASE-DESIGN-034 只锁外层、D-898 无守卫两例）。本脚本把每条判例声称的守卫
//   逐个拿到 `server/test/**` 里查证，输出三分类：有机检 / 找不到 / 仅人工核。
//
// 口径：解析 `## CASE-…` 小节内的「守卫」行，抽 `guard-id`（含 `guard::X1` 形态）；
//   判据是「该 id 或其源件名出现在某个测试文件里」。找不到 ≠ 无效——可能写在规则正文或人工核，
//   所以只报事实，由人裁决补守卫或降级登记。
// 2026-11-25 批次 637 修订：原用「第一行含『守卫』」取字段，会把场景句里的「守卫」当成守卫行
//   （CASE-046「守卫只锁外层…」⇒ 误判仅人工核）。现只认专属行：`- **守卫**：…` / `守卫：…`。
//
// 用法：node server/scripts/audit/case-guard-coverage.mjs [--json] [--write]

import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const JSON_OUT = process.argv.includes('--json');
const WRITE = process.argv.includes('--write');

// 目录遍历（Dirent，避免额外 stat）
function walk2(dir, filter, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) walk2(p, filter, out);
    else if (filter(ent.name)) out.push(p);
  }
  return out;
}

const caseFiles = walk2(join(ROOT, 'content'), (n) => n === 'CASES.md');
const testFiles = walk2(join(ROOT, 'server', 'test'), (n) => n.endsWith('.test.mjs'));
const testCorpus = testFiles.map((p) => ({ rel: relative(ROOT, p).replace(/\\/g, '/'), text: readFileSync(p, 'utf8') }));

const GUARD_RE = /[a-z][a-z0-9-]*(?:-guard|guard)(?:::[A-Za-z]\d+)?/g;
// 2026-11-25 批次 637：判例里的守卫名不都以 `-guard` 结尾（如 `todo-jump-contract` / `work-map` /
//   `agenda-classify` / `ui-first-screen-order`）。故守卫行内**反引号包裹的标识符**同样入候选，
//   但路径 / 文件名（含 `.` 或 `/`）跳过；判据仍是「该 id 是否出现在 `server/test/**`」。
const TOKEN_RE = /`([a-z][a-z0-9-]{3,}(?:::[A-Za-z]\d+)?)`/g;

const rows = [];
for (const file of caseFiles) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const blocks = readFileSync(file, 'utf8').split(/\n(?=## CASE-)/);
  for (const block of blocks) {
    const head = /^## (CASE-[A-Z]+-\d+)/.exec(block.trim());
    if (!head) continue;
    const guardLine = block.split('\n').find((l) => /^\s*(?:-\s*)?\*\*守卫\*\*\s*[:：]/.test(l) || /^\s*守卫\s*[:：]/.test(l)) || '';
    const idSet = new Set();
    for (const m of guardLine.matchAll(TOKEN_RE)) {
      const token = m[1].toLowerCase();
      if (token.includes('.') || token.includes('/')) continue;
      idSet.add(token);
    }
    for (const id of guardLine.match(GUARD_RE) || []) idSet.add(id.toLowerCase());
    const ids = [...idSet];
    const found = ids.filter((id) => {
      const needle = id.split('::')[0];
      return testCorpus.some((t) => t.text.toLowerCase().includes(needle));
    });
    // 「声称」＝带 -guard 后缀的 id；它们若查不到才判「声称有机检但找不到」。
    const claimedGuardIds = [...new Set((guardLine.match(GUARD_RE) || []).map((s) => s.toLowerCase()))];
    const missingClaimed = claimedGuardIds.filter((id) => !found.includes(id));
    rows.push({
      caseId: head[1],
      file: rel,
      guardField: guardLine.trim().slice(0, 160),
      claimed: ids,
      verified: found,
      verdict: ids.length === 0 ? '仅人工核' : (missingClaimed.length === 0 ? '有机检' : '声称有机检但找不到'),
    });
  }
}

const byVerdict = rows.reduce((acc, r) => { acc[r.verdict] = (acc[r.verdict] || 0) + 1; return acc; }, {});
if (JSON_OUT) {
  console.log(JSON.stringify({ total: rows.length, byVerdict, rows }, null, 2));
} else {
  console.log(`[case-guard] 判例 ${rows.length} 条 · ${Object.entries(byVerdict).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  for (const v of ['声称有机检但找不到', '仅人工核']) {
    for (const r of rows.filter((x) => x.verdict === v)) {
      console.log(`  [${v}] ${r.caseId}：${r.claimed.join('/') || '(未写守卫)'}`);
    }
  }
}

if (WRITE) {
  const dir = join(ROOT, '.ctx', 'evidence', '2026-11-25');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const lines = [
    '# 判例 ↔ 守卫覆盖审计（2026-11-25 批次 632 立 · 637 修订解析）',
    '',
    `- 判例总数：${rows.length}；分类：${Object.entries(byVerdict).map(([k, v]) => `${k} ${v}`).join(' · ')}`,
    '',
    '| 判例 | 分类 | 声称守卫 | 可核 |',
    '|---|---|---|---|',
    ...rows.map((r) => `| ${r.caseId} | ${r.verdict} | ${r.claimed.join(' / ') || '—'} | ${r.verified.join(' / ') || '—'} |`),
    '',
    '> 口径：解析各域 `CASES.md` 的「守卫」专属行（`- **守卫**：`），抽 guard id 与反引号标识符到 `server/test/**` 查证；',
    '> 637 修订：原「第一行含守卫」会把场景句当守卫行、原 id 正则只认 `-guard` 后缀，双重少算——现按专属行 ＋ 反引号标识符。',
  ];
  writeFileSync(join(dir, 'case-guard-coverage.md'), lines.join('\n'), 'utf8');
  console.log(`[case-guard] 已写入 .ctx/evidence/2026-11-25/case-guard-coverage.md`);
}
