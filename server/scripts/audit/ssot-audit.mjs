// SSOT 事实登记表核对：登记集合 ≡ 实测出现处，且唯一源 / 对账守卫真实存在（批次 640 · D-939）
// 用法：
//   node server/scripts/audit/ssot-audit.mjs [--check]   只检（默认；红即退出 1）
//   node server/scripts/audit/ssot-audit.mjs --json      机读输出
//   node server/scripts/audit/ssot-audit.mjs --root <dir> 指定仓库根（守卫反例自证用）
// 判据见 content/03_doc_system/SSOT_REGISTRY.md §二 / §三 / §五。
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : null;
};
const ROOT = opt('--root') ? join(opt('--root')) : join(import.meta.dirname, '..', '..', '..');
const JSON_OUT = argv.includes('--json');
const REGISTRY = join(ROOT, 'content', '03_doc_system', 'SSOT_REGISTRY.md');

const EXCLUDE_DIRS = new Set(['.git', 'node_modules', 'archive', 'logs', 'evidence', '.trae', 'dist', 'uploads']);
const rel = (p) => relative(ROOT, p).replace(/\\/g, '/');

/** 活动面：content/** ＋ 根 md ＋ .ctx 顶层 md（排除 logs / archive / evidence） */
function activeFiles() {
  const out = [];
  const walk = (dir) => {
    if (!existsSync(dir) || !statSync(dir).isDirectory()) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (EXCLUDE_DIRS.has(e.name)) continue;
        walk(p);
      } else if (extname(e.name) === '.md') out.push(p);
    }
  };
  walk(join(ROOT, 'content'));
  for (const f of ['README.md', 'README-server.md', 'docs/MEMBERS_GUIDE.md', 'CLAUDE.md']) {
    const p = join(ROOT, f);
    if (existsSync(p)) out.push(p);
  }
  const ctx = join(ROOT, '.ctx');
  if (existsSync(ctx)) {
    for (const e of readdirSync(ctx, { withFileTypes: true })) {
      if (!e.isDirectory() && e.name.endsWith('.md')) out.push(join(ctx, e.name));
    }
  }
  // 登记表自身是「声明源」：表内引用的数字不算复述
  return out.filter((p) => rel(p) !== 'content/03_doc_system/SSOT_REGISTRY.md');
}

/** 解析 §三 登记表：| 事实 | `regex` | `src::sym` | `p1`、`p2` | `test::label` | active | */
function parseRegistry() {
  if (!existsSync(REGISTRY)) return null;
  const src = readFileSync(REGISTRY, 'utf8');
  const rows = [];
  for (const line of src.split(/\r?\n/)) {
    const m = line.match(/^\|\s*([^|]+?)\s*\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*(active|legacy)\s*\|\s*$/);
    if (!m) continue;
    const places = [...m[4].matchAll(/`([^`]+)`/g)].map((x) => x[1].trim());
    const guard = [...m[5].matchAll(/`([^`]+)`/g)].map((x) => x[1].trim())[0] || '';
    const source = [...m[3].matchAll(/`([^`]+)`/g)].map((x) => x[1].trim())[0] || '';
    rows.push({ fact: m[1], pattern: m[2], source, places, guard, status: m[6] });
  }
  return { rows, raw: src };
}

const problems = [];
const reg = parseRegistry();
const files = activeFiles();

if (!reg) {
  problems.push({ cls: 'ssotRegistryMissing', where: rel(REGISTRY), msg: 'SSOT 登记表不存在' });
} else if (reg.rows.length === 0) {
  problems.push({ cls: 'ssotRegistryMissing', where: rel(REGISTRY), msg: '§三 解析到 0 行（表格结构被写坏）' });
} else {
  for (const row of reg.rows) {
    // ① 匹配式可编译
    let re;
    try {
      re = new RegExp(row.pattern);
    } catch (e) {
      problems.push({ cls: 'ssotBadPattern', where: `【${row.fact}】`, msg: `匹配式无法编译：${e.message}` });
      continue;
    }

    // ② 唯一源 ＋ 对账守卫真实存在（legacy 不核守卫）
    if (row.status === 'active') {
      const [srcFile, sym] = row.source.split('::');
      if (!srcFile || !sym) {
        problems.push({ cls: 'ssotSourceMissing', where: `【${row.fact}】`, msg: `唯一源须写成 文件::符号，实为「${row.source}」` });
      } else if (!existsSync(join(ROOT, srcFile))) {
        problems.push({ cls: 'ssotSourceMissing', where: `【${row.fact}】`, msg: `唯一源文件不存在：${srcFile}` });
      } else if (!readFileSync(join(ROOT, srcFile), 'utf8').includes(sym)) {
        problems.push({ cls: 'ssotSourceMissing', where: `【${row.fact}】`, msg: `唯一源文件里找不到符号 ${sym}` });
      }

      const [testFile, label] = row.guard.split('::');
      if (!testFile) {
        problems.push({ cls: 'ssotGuardMissing', where: `【${row.fact}】`, msg: '对账守卫列为空（active 行必须有守卫）' });
      } else if (!existsSync(join(ROOT, testFile))) {
        problems.push({ cls: 'ssotGuardMissing', where: `【${row.fact}】`, msg: `对账守卫文件不存在：${testFile}` });
      } else {
        const tag = (label || '').match(/【[^】]+】/);
        const body = readFileSync(join(ROOT, testFile), 'utf8');
        const name = tag ? tag[0].slice(1, -1) : '';
        if (!name) {
          problems.push({ cls: 'ssotGuardMissing', where: `【${row.fact}】`, msg: `守卫标签须含【事实名】，实为「${label}」` });
        } else if (!body.includes(name)) {
          problems.push({ cls: 'ssotGuardMissing', where: `【${row.fact}】`, msg: `守卫文件里找不到对账标签「${name}」` });
        }
      }
    }

    // ③ 实测出现处 ≡ 登记集合（双向）
    const actual = new Set(files.filter((f) => re.test(readFileSync(f, 'utf8'))).map(rel));
    const declared = new Set(row.places);
    for (const p of actual) {
      if (!declared.has(p)) {
        problems.push({ cls: 'ssotUnregisteredOccurrence', where: p, msg: `【${row.fact}】新增复述未登记（补进 SSOT_REGISTRY §三，或改成指针）` });
      }
    }
    for (const p of declared) {
      if (!actual.has(p)) {
        problems.push({ cls: 'ssotStaleRegistration', where: p, msg: `【${row.fact}】登记过期：该文件已不再出现此事实` });
      }
    }
  }
}

const CLASSES = ['ssotRegistryMissing', 'ssotBadPattern', 'ssotSourceMissing', 'ssotGuardMissing', 'ssotUnregisteredOccurrence', 'ssotStaleRegistration'];

if (JSON_OUT) {
  console.log(JSON.stringify({ rows: reg ? reg.rows.length : 0, files: files.length, problems }, null, 2));
} else {
  console.log(`[ssot-audit] 登记 ${reg ? reg.rows.length : 0} 条事实 · 扫描 ${files.length} 个 md`);
  for (const cls of CLASSES) {
    const list = problems.filter((p) => p.cls === cls);
    if (!list.length) continue;
    console.log(`\n✖ ${cls} ${list.length}`);
    for (const p of list.slice(0, 12)) console.log(`  ${p.where}  ${p.msg}`);
    if (list.length > 12) console.log(`  … 另有 ${list.length - 12} 条`);
  }
  console.log(problems.length ? `\n✖ 合计 ${problems.length} 条（判据见 SSOT_REGISTRY §二）` : '✔ 登记 ≡ 实测，守卫与唯一源均存在');
}

if (problems.length) process.exit(1);
