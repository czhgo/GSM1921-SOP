// 编号审计：全仓唯一编号的「定义 / 引用 / 范围 / 下一号」机检（批次 639 · D-938）
// 用法：
//   node server/scripts/audit/numbering-audit.mjs [--check]   只检（默认；红即退出 1）
//   node server/scripts/audit/numbering-audit.mjs --json      机读输出
//   node server/scripts/audit/numbering-audit.mjs --write     重写注册表 §三「定义位置实测」生成段
//   node server/scripts/audit/numbering-audit.mjs --rebaseline D-939  重写语义指纹（R1 唯一改义通道），§七 追加流水
//   node server/scripts/audit/numbering-audit.mjs --root <dir> 指定仓库根（守卫反例自证用）
// 判据与边界见 content/03_doc_system/NUMBERING_REGISTRY.md §四 / §六。
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : null;
};
const ROOT = opt('--root') ? join(opt('--root')) : join(import.meta.dirname, '..', '..', '..');
const REGISTRY = join(ROOT, 'content', '03_doc_system', 'NUMBERING_REGISTRY.md');
const WRITE = argv.includes('--write');
const JSON_OUT = argv.includes('--json');
const REBASELINE = opt('--rebaseline');

const EXCLUDE_DIRS = new Set(['.git', 'node_modules', 'archive', 'logs', 'evidence', '.trae']);
const SKIP_FILES = new Set(['package-lock.json', 'numbering-audit.mjs', 'numbering-migrate-sd.mjs']);
const TEXT_EXTS = new Set(['.md', '.js', '.mjs', '.html', '.css', '.json']);
const DEF_CARRIER = join('content', '04_web_design');

const rel = (p) => relative(ROOT, p).replace(/\\/g, '/');

function walk(dir, out = []) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (EXCLUDE_DIRS.has(e.name)) continue;
      walk(p, out);
    } else if (TEXT_EXTS.has(extname(e.name)) && !SKIP_FILES.has(e.name)) out.push(p);
  }
  return out;
}

function activeFiles() {
  const files = [];
  for (const d of ['content', 'docs', 'server']) walk(join(ROOT, d), files);
  for (const f of ['CLAUDE.md', 'README.md', 'docs/MEMBERS_GUIDE.md', 'README-server.md']) {
    const p = join(ROOT, f);
    if (existsSync(p)) files.push(p);
  }
  const ctx = join(ROOT, '.ctx');
  if (existsSync(ctx)) {
    for (const e of readdirSync(ctx, { withFileTypes: true })) {
      if (!e.isDirectory() && e.name.endsWith('.md')) files.push(join(ctx, e.name));
    }
  }
  return files;
}

/** 定义点：① 表格行 | SD-nnn | ② 标题 ### SD-nnn ③ 粗体 **SD-nnn…**；只在 content/04_web_design/** 内认 */
function definitionSites(files) {
  const sites = new Map(); // id -> Set(`文件#节`)
  for (const f of files) {
    const r = rel(f);
    if (!r.startsWith(DEF_CARRIER.replace(/\\/g, '/') + '/')) continue;
    if (!r.endsWith('.md')) continue;
    const lines = readFileSync(f, 'utf8').split(/\r?\n/);
    let sec = '';
    lines.forEach((line, idx) => {
      const h = line.match(/^#{1,6}\s+(.*)/);
      if (h) sec = h[1].replace(/`/g, '').slice(0, 40).trim();
      const ids = new Set();
      if (/^\|\s*SD-\d{3}\s*\|/.test(line)) ids.add(line.match(/SD-\d{3}/)[0]);
      const hd = line.match(/^#{1,6}\s+(SD-\d{3})\b/);
      if (hd) ids.add(hd[1]);
      for (const m of line.matchAll(/\*\*(SD-\d{3})(?!\d)/g)) ids.add(m[1]);
      for (const id of ids) {
        if (!sites.has(id)) sites.set(id, new Set());
        sites.get(id).add(`${r}#${sec || `L${idx + 1}`}`);
      }
    });
  }
  return sites;
}

/** 注册表解析 */
function parseRegistry() {
  if (!existsSync(REGISTRY)) return null;
  const src = readFileSync(REGISTRY, 'utf8');
  const lines = src.split(/\r?\n/);
  const out = { list: new Map(), range: null, next: null, families: new Map(), retired: new Set(), ledger: [], raw: src };

  for (const line of lines) {
    // §二 清单行：| SD-101 | 2 | 一句话 | — |
    const m = line.match(/^\|\s*(SD-\d{3})\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*$/);
    if (m) out.list.set(m[1], { old: m[2], text: m[3], dual: m[4] });
  }

  // §一 SD 行：现行区间 ＋ 下一号
  const sdRow = lines.find((l) => /^\|\s*`SD-nnn`\s*\|/.test(l));
  if (sdRow) {
    const r = sdRow.match(/SD-(\d{3})…SD-(\d{3})/);
    if (r) out.range = [Number(r[1]), Number(r[2])];
    const ticks = [...sdRow.matchAll(/`(SD-\d{3})`/g)].map((x) => x[1]);
    if (ticks.length) out.next = ticks[ticks.length - 1];
  }

  // §五 家族行：| `CASE-DESIGN` | 046 | 047 | 说明 |
  for (const line of lines) {
    const m = line.match(/^\|\s*`?([A-Z][A-Z-]*)`?\s*\|\s*(\d{3})\s*\|\s*(\d{3})\s*\|/);
    if (m) out.families.set(m[1], { max: m[2], next: m[3] });
  }

  // 退役号声明：<!-- retired-ids: 无 --> 或 <!-- retired-ids: SD-900, SD-901 -->
  const ret = src.match(/<!--\s*retired-ids:\s*([^>]*?)-->/);
  if (ret) {
    for (const m of ret[1].matchAll(/SD-\d{1,3}/g)) out.retired.add(m[0]);
  }

  // §六 退役表（优先于注释）＋ §七 分配流水
  let sec = '';
  for (const line of lines) {
    const h = line.match(/^##\s+([一二三四五六七八九十]+)、/);
    if (h) sec = h[1];
    if (sec === '六') {
      const m = line.match(/^\|\s*(SD-\d{3})\s*\|/);
      if (m) out.retired.add(m[1]);
    }
    if (sec === '七') {
      const m = line.match(/^\|\s*(\d{3})\s*\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/);
      if (m) out.ledger.push({ batch: m[1], date: m[2], ids: m[3], action: m[4], d: m[5] });
    }
  }
  return out;
}

/** 分配流水的「号」列：支持 `SD-101…SD-115` 区间、单号与逗号 / 顿号并列 */
function expandIds(text) {
  const ids = new Set();
  for (const part of String(text).split(/[，,、；;]/)) {
    const p = part.trim();
    if (!p) continue;
    const r = p.match(/SD-(\d{3})\s*…\s*(?:SD-)?(\d{3})/);
    if (r) {
      for (let i = Number(r[1]); i <= Number(r[2]); i += 1) ids.add('SD-' + String(i).padStart(3, '0'));
      continue;
    }
    for (const m of p.matchAll(/SD-\d{3}/g)) ids.add(m[0]);
  }
  return ids;
}

/** CASE / H / D 的实测最大号（D 只认 .ctx/logs/*DECISION_LOG.md 的 `## D-nnn` 条目标题） */
function familyMaxima(files) {
  const max = { CASE: new Map(), H: 0, D: 0 };
  const scan = (f, r) => {
    for (const l of readFileSync(f, 'utf8').split(/\r?\n/)) {
      const c = l.match(/^#{2,4}\s+CASE-([A-Z]+)-(\d{3})\b/);
      if (c) max.CASE.set(`CASE-${c[1]}`, Math.max(max.CASE.get(`CASE-${c[1]}`) || 0, Number(c[2])));
      const h = l.match(/^#{2,3}\s+H(\d{2,3})\b/);
      if (h && r === 'CLAUDE.md') max.H = Math.max(max.H, Number(h[1]));
      const d = l.match(/^##\s+D-(\d{3})\b/);
      if (d) max.D = Math.max(max.D, Number(d[1]));
    }
  };
  for (const f of files) if (rel(f).endsWith('.md')) scan(f, rel(f));
  // 决策日志在 .ctx/logs/ 下（被活动面排除），单独补扫
  const logsDir = join(ROOT, '.ctx', 'logs');
  if (existsSync(logsDir)) {
    for (const e of readdirSync(logsDir, { withFileTypes: true })) {
      if (!e.isDirectory() && /DECISION_LOG\.md$/.test(e.name)) scan(join(logsDir, e.name), rel(join(logsDir, e.name)));
    }
  }
  return max;
}

const files = activeFiles();
const defs = definitionSites(files);
const reg = parseRegistry();
const problems = [];

if (!reg) {
  problems.push({ cls: 'registryMissing', where: rel(REGISTRY), msg: '注册表不存在' });
}

// ── 语义指纹重基线（R1 的唯一合法改义通道）───────────────────────────────────
const FP_PATH = join(ROOT, 'server', 'scripts', 'audit', 'numbering-fingerprint.json');
const fpOf = (id, row) => createHash('sha256').update(`${id}|${row.old}|${row.text}`.replace(/\s+/g, '')).digest('hex').slice(0, 12);

if (REBASELINE && reg) {
  const d = REBASELINE;
  if (!/^D-\d{3}$/.test(d)) {
    console.error('--rebaseline 需要 D 号（如 --rebaseline D-939）');
    process.exit(2);
  }
  const dup = reg.ledger.find((r) => /建立基线|改义/.test(r.action) && r.d.includes(d));
  if (dup) {
    console.error(`同批只允许一次重基线：${d} 已用于「${dup.action.trim()}」`);
    process.exit(2);
  }
  const first = !existsSync(FP_PATH);
  const fp = {};
  for (const [id, row] of reg.list) fp[id] = fpOf(id, row);
  writeFileSync(FP_PATH, JSON.stringify(fp, null, 2) + '\n', 'utf8');

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const batch = process.env.BATCH_NO || '640';
  const lines = readFileSync(REGISTRY, 'utf8').split(/\r?\n/);
  let sec = '';
  let lastRow = -1;
  lines.forEach((l, i) => {
    const h = l.match(/^##\s+([一二三四五六七八九十]+)、/);
    if (h) sec = h[1];
    if (sec === '七' && /^\|\s*\d{3}\s*\|/.test(l)) lastRow = i;
  });
  if (lastRow < 0) {
    console.error('注册表 §七 未找到流水表，无法登记重基线');
    process.exit(2);
  }
  lines.splice(lastRow + 1, 0, `| ${batch} | ${today} | 全部 ${reg.list.size} 条 | ${first ? '建立基线' : '改义重基线'} | ${d} |`);
  writeFileSync(REGISTRY, lines.join('\n'), 'utf8');
  console.log(`[numbering-audit] 语义指纹已${first ? '建立' : '重'}基线（${reg.list.size} 条）· §七 追加一行 · ${d}`);
  process.exit(0);
}

// ── zeroPad ─────────────────────────────────────────────────────────────────
// 注册表自身是「声明源」：§一 下一号 / §四 规则举例不算引用，故跳过；其完整性由 §二 × 定义点比对保证。
const REG_REL = 'content/03_doc_system/NUMBERING_REGISTRY.md';
const ZERO_PAD = /(?<![0-9A-Za-z-])SD-(\d{1,2}|0\d{3})(?![0-9])/g;
for (const f of files) {
  const r = rel(f);
  if (r === REG_REL) continue;
  const src = readFileSync(f, 'utf8');
  const lines = src.split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const m of line.matchAll(ZERO_PAD)) {
      problems.push({ cls: 'zeroPad', where: `${r}:${i + 1}`, msg: `前导零 / 两位数写法 ${m[0]}（须三位 SD-nnn）` });
    }
  });
}

// ── undefined / unregistered ────────────────────────────────────────────────
const REF = /(?<![0-9A-Za-z-])SD-\d{3}(?![0-9])/g;
const refCount = new Map();
for (const f of files) {
  const r = rel(f);
  if (r === REG_REL) continue;
  const lines = readFileSync(f, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const m of line.matchAll(REF)) {
      const id = m[0];
      refCount.set(id, (refCount.get(id) || 0) + 1);
      if (!defs.has(id)) {
        problems.push({ cls: 'undefined', where: `${r}:${i + 1}`, msg: `引用了无定义点的编号 ${id}` });
      }
      if (reg && !reg.list.has(id)) {
        problems.push({ cls: 'unregistered', where: `${r}:${i + 1}`, msg: `${id} 未登记进注册表 §二` });
      }
    }
  });
}
if (reg) {
  for (const id of reg.list.keys()) {
    if (!defs.has(id)) problems.push({ cls: 'undefined', where: '注册表 §二', msg: `${id} 已登记但正文无定义点` });
  }
}

// ── duplicate ───────────────────────────────────────────────────────────────
for (const [id, where] of defs) {
  if (where.size <= 1) continue;
  const dual = reg && reg.list.get(id) ? reg.list.get(id).dual : '';
  const declared = /摘要＋正文|正文＋摘要/.test(dual || '');
  if (!declared) {
    problems.push({ cls: 'duplicate', where: [...where].join(' ; '), msg: `${id} 有 ${where.size} 个定义点，且 §二「双登记」未声明` });
  }
}

// ── retiredReuse ────────────────────────────────────────────────────────────
if (reg) {
  for (const id of reg.retired) {
    if (defs.has(id)) problems.push({ cls: 'retiredReuse', where: [...defs.get(id)].join(' ; '), msg: `${id} 已退役，不得再定义` });
  }
}

// ── rangeMismatch / nextFreeStale ───────────────────────────────────────────
if (reg) {
  // 范围口径：声明区间必须等于「清单 ∪ 实测定义点」的最小 / 最大号
  const nums = [
    ...[...reg.list.keys()].map((k) => Number(k.slice(3))),
    ...[...defs.keys()].filter((k) => /^SD-\d{3}$/.test(k)).map((k) => Number(k.slice(3))),
  ];
  if (nums.length) {
    const lo = Math.min(...nums);
    const hi = Math.max(...nums);
    if (reg.range && (reg.range[0] !== lo || reg.range[1] !== hi)) {
      problems.push({ cls: 'rangeMismatch', where: '注册表 §一', msg: `声明区间 SD-${reg.range[0]}…SD-${reg.range[1]}，实为 SD-${lo}…SD-${hi}` });
    }
    const nextNum = reg.next ? Number(reg.next.slice(3)) : 0;
    if (nextNum <= hi) {
      problems.push({ cls: 'nextFreeStale', where: '注册表 §一', msg: `SD 下一号 ${reg.next || '（缺）'} ≤ 现行最大 SD-${hi}` });
    }
  }

  const fam = familyMaxima(files);
  const pairs = [
    ...['CASE-DESIGN', 'CASE-INST', 'CASE-DATA', 'CASE-AI'].map((k) => [k, fam.CASE.get(k) || 0]),
    ['H', fam.H],
    ['D', fam.D],
  ];
  for (const [name, actual] of pairs) {
    const decl = reg.families.get(name);
    if (!decl) {
      // 该家族当前没有条目时不强制登记（新增第一条时由「未登记」路径逼着补 §五）
      if (actual === 0) continue;
      problems.push({ cls: 'rangeMismatch', where: '注册表 §五', msg: `${name} 未在 §五 登记下一号` });
      continue;
    }
    if (Number(decl.max) !== actual) {
      problems.push({ cls: 'rangeMismatch', where: '注册表 §五', msg: `${name} 声明最大 ${decl.max}，实测 ${String(actual).padStart(3, '0')}` });
    }
    if (Number(decl.next) <= actual) {
      problems.push({ cls: 'nextFreeStale', where: '注册表 §五', msg: `${name} 下一号 ${decl.next} ≤ 实测最大 ${String(actual).padStart(3, '0')}` });
    }
  }
}

// ── semanticsDrift（R1 只增不改）──────────────────────────────────────────────
if (reg && existsSync(FP_PATH)) {
  const baseline = JSON.parse(readFileSync(FP_PATH, 'utf8'));
  for (const [id, row] of reg.list) {
    if (!baseline[id]) {
      problems.push({ cls: 'semanticsDrift', where: '注册表 §二', msg: `${id} 未进语义指纹（新号须跑 --rebaseline <D号>）` });
    } else if (baseline[id] !== fpOf(id, row)) {
      problems.push({ cls: 'semanticsDrift', where: '注册表 §二', msg: `${id} 的「旧号｜一句话」被改动；改语义须裁定后跑 --rebaseline <D号>` });
    }
  }
  for (const id of Object.keys(baseline)) {
    if (!reg.list.has(id)) problems.push({ cls: 'semanticsDrift', where: '语义指纹', msg: `${id} 在指纹里但 §二 清单已无此号` });
  }
}

// ── assignmentGap（R7 分配流水）──────────────────────────────────────────────
if (reg && reg.ledger.length) {
  const assigned = new Set();
  for (const row of reg.ledger) {
    if (/改义/.test(row.action)) continue;
    for (const id of expandIds(row.ids)) {
      if (assigned.has(id)) problems.push({ cls: 'assignmentGap', where: '注册表 §七', msg: `${id} 被重复分配（同号两条流水）` });
      assigned.add(id);
    }
  }
  for (const id of assigned) {
    if (!reg.list.has(id)) problems.push({ cls: 'assignmentGap', where: '注册表 §七', msg: `${id} 出现在流水但 §二 无此号` });
  }
  for (const id of reg.list.keys()) {
    if (!assigned.has(id)) problems.push({ cls: 'assignmentGap', where: '注册表 §七', msg: `${id} 在 §二 但流水没有分配记录` });
  }
}

// ── 输出 ────────────────────────────────────────────────────────────────────
const CLASSES = ['zeroPad', 'undefined', 'unregistered', 'duplicate', 'retiredReuse', 'semanticsDrift', 'assignmentGap', 'rangeMismatch', 'nextFreeStale', 'registryMissing'];
const summary = Object.fromEntries(CLASSES.map((c) => [c, problems.filter((p) => p.cls === c)]));

if (WRITE && reg) {
  const rows = [...defs.keys()]
    .map((k) => Number(k.slice(3)))
    .sort((a, b) => a - b)
    .map((n) => {
      const id = `SD-${n}`;
      const where = [...defs.get(`SD-${n}`)].join(' · ');
      return `| ${id} | ${where} | ${defs.get(id).size} |`;
    });
  const block = [
    '<!-- BEGIN GENERATED: SD 定义位置 -->',
    '| 编号 | 定义点（文件 # 节） | 处数 |',
    '|---|---|---|',
    ...rows,
    '<!-- END GENERATED -->',
  ].join('\n');
  const src = reg.raw.replace(/<!-- BEGIN GENERATED: SD 定义位置 -->[\s\S]*?<!-- END GENERATED -->/, block);
  writeFileSync(REGISTRY, src, 'utf8');
}

if (JSON_OUT) {
  console.log(JSON.stringify({ defs: defs.size, refs: [...refCount.values()].reduce((a, b) => a + b, 0), files: files.length, problems }, null, 2));
} else {
  const total = problems.length;
  console.log(`[numbering-audit] SD 定义 ${defs.size} · 引用 ${[...refCount.values()].reduce((a, b) => a + b, 0)} 处 · 扫描文件 ${files.length}`);
  for (const cls of CLASSES) {
    const list = summary[cls];
    if (!list.length) continue;
    console.log(`\n✖ ${cls} ${list.length}`);
    const shown = list.slice(0, 12);
    for (const p of shown) console.log(`  ${p.where}  ${p.msg}`);
    if (list.length > shown.length) console.log(`  … 另有 ${list.length - shown.length} 条`);
  }
  console.log(total ? `\n✖ 合计 ${total} 条（五类判据见 NUMBERING_REGISTRY §四）` : '✔ 五类判据全绿');
}

if (problems.length && !WRITE) process.exit(1);
