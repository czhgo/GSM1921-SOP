// role: [工程师]+[AI]
// server/scripts/test/harness-run.mjs — 写库 harness 的「跑完必清」包装器（批次 703）
//
// 用法：
//   node scripts/test/harness-run.mjs -- node path/to/one-off-script.mjs
//   node scripts/test/harness-run.mjs --db data.review.db -- <command...>
//
// 责任：启动前记录 activities / notices / taskforces 的 id 基线；命令结束后只删「本次新增且标题带
//   [HARNESS] 标记」的活动及其派生行；随后做残留校验。未标记的新增行只报告、不删除（防误删真实业务）。
// 退出码：命令失败 → 命令退出码；清理 / 校验失败 → 1；全部成功 → 0。
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { HARNESS_TITLE_PREFIX, isHarnessTitle } from '../../test/harness-markers.mjs';
import { planTestResidue, applyTestResidue } from '../ops/cleanup.mjs';

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function parse(argv) {
  const split = argv.indexOf('--');
  const own = split >= 0 ? argv.slice(0, split) : argv;
  const command = split >= 0 ? argv.slice(split + 1) : [];
  let db = process.env.DB_PATH || path.join(SERVER_DIR, 'data.review.db');
  for (let i = 0; i < own.length; i++) {
    if (own[i] === '--db') { db = own[++i]; continue; }
    throw new Error(`未知参数：${own[i]}（用法：-- [--db <path>] -- <command...>）`);
  }
  if (!command.length) throw new Error('缺少要执行的命令：node scripts/test/harness-run.mjs -- <command...>');
  return { db: path.resolve(db), command };
}

async function openDb(file) {
  const { default: Database } = await import('better-sqlite3');
  return new Database(file);
}

function idsOf(db, table) {
  try {
    return db.prepare(`SELECT id FROM ${table}`).all().map((row) => row.id);
  } catch {
    return [];
  }
}

function activityTitles(db, ids) {
  if (!ids.length) return new Map();
  const stmt = db.prepare('SELECT id, data FROM activities WHERE id = ?');
  const out = new Map();
  for (const id of ids) {
    const row = stmt.get(id);
    if (!row) continue;
    try { out.set(id, JSON.parse(row.data).title || ''); } catch { out.set(id, ''); }
  }
  return out;
}

async function main() {
  let args;
  try { args = parse(process.argv.slice(2)); } catch (error) {
    console.error(`[harness-run] ✖ ${error.message}`);
    process.exit(1);
  }
  if (!fs.existsSync(args.db)) {
    console.warn(`[harness-run] ⚠ 库不存在，直接运行命令（不做清理）：${args.db}`);
    const direct = spawnSync(args.command[0], args.command.slice(1), { stdio: 'inherit' });
    process.exit(direct.status ?? 1);
  }

  const beforeDb = await openDb(args.db);
  const before = {
    activities: idsOf(beforeDb, 'activities'),
    notices: idsOf(beforeDb, 'notices'),
    taskforces: idsOf(beforeDb, 'taskforces'),
  };
  beforeDb.close();

  console.log(`[harness-run] 开始 · db=${args.db} · 基线 activities=${before.activities.length} notices=${before.notices.length} taskforces=${before.taskforces.length}`);
  const child = spawnSync(args.command[0], args.command.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, HARNESS_RUN: '1' },
  });

  const afterDb = await openDb(args.db);
  const after = {
    activities: idsOf(afterDb, 'activities'),
    notices: idsOf(afterDb, 'notices'),
    taskforces: idsOf(afterDb, 'taskforces'),
  };
  const beforeSet = new Set(before.activities);
  const newActivities = after.activities.filter((id) => !beforeSet.has(id));
  const titles = activityTitles(afterDb, newActivities);
  const marked = newActivities.filter((id) => isHarnessTitle(titles.get(id)));
  const unmarked = newActivities.filter((id) => !isHarnessTitle(titles.get(id)));
  if (unmarked.length) {
    console.warn(`[harness-run] ⚠ 本次新增 ${unmarked.length} 条未标记活动（不自动删除）：`);
    for (const id of unmarked) console.warn(`  · ${id} — ${titles.get(id) || '(无标题)'}`);
  }
  console.log(`[harness-run] 本次新增活动 ${newActivities.length} 条（标记 ${marked.length} / 未标记 ${unmarked.length}）`);
  const manifestDir = path.join(SERVER_DIR, '.tmp');
  fs.mkdirSync(manifestDir, { recursive: true });
  const manifest = path.join(manifestDir, `harness-${Date.now()}.json`);
  fs.writeFileSync(manifest, JSON.stringify({
    at: new Date().toISOString(),
    db: args.db,
    marker: HARNESS_TITLE_PREFIX,
    newActivities,
    marked,
    unmarked,
  }, null, 2));
  console.log(`[harness-run] 清单：${manifest}`);

  let cleanupFailed = false;
  if (marked.length) {
    const planDb = await openDb(args.db);
    const plan = planTestResidue(planDb);
    planDb.close();
    // 只应用本次标记命中的活动及其派生；planTestResidue 会带上其它历史残留，
    // 这里再按活动 id 收窄，避免包装器顺手删掉别的批次遗留。
    const allowed = new Set(marked);
    const narrowed = {
      tables: plan.tables
        .map((entry) => ({ ...entry, ids: entry.ids.filter((id) => entry.table !== 'activities' || allowed.has(id)) }))
        .filter((entry) => entry.ids.length),
      total: 0,
    };
    narrowed.total = narrowed.tables.reduce((sum, entry) => sum + entry.ids.length, 0);
    const writeDb = await openDb(args.db);
    let removed = 0;
    try { removed = applyTestResidue(writeDb, narrowed); } catch (error) {
      cleanupFailed = true;
      console.error(`[harness-run] ✖ 清理失败：${error.message}`);
    } finally { writeDb.close(); }
    console.log(`[harness-run] 已清理本次标记行：${removed} 行`);
  }

  const verifyDb = await openDb(args.db);
  const residual = planTestResidue(verifyDb);
  verifyDb.close();
  if (residual.total) {
    cleanupFailed = true;
    console.error(`[harness-run] ✖ 残留校验未通过：${residual.total} 行（见 cleanup --test-residue）`);
  } else {
    console.log('[harness-run] ✔ 残留校验通过：0 行');
  }
  if (child.status) process.exit(child.status);
  process.exit(cleanupFailed ? 1 : 0);
}

await main();
