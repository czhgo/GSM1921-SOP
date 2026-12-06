// deploy/maintain.mjs —— 便携版数据生命周期维护（被 launcher 在启动前调用，也可手动跑）
// 只清缓存 / 日志 / 备份 / 旧版本 / review 测试数据；业务归档与软删除不自动物理删。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const DAY = 24 * 60 * 60 * 1000;
const DEFAULTS = { logKeepDays: 14, backupKeep: 7, appKeepVersions: 2, reviewResetDays: 7, distKeep: 3, dataWarnMB: 500, uploadsWarnMB: 2048 };

const olderThan = (file, days) => {
  try { return Date.now() - fs.statSync(file).mtimeMs > days * DAY; } catch (_) { return false; }
};
const listDirs = (dir) => {
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(dir, e.name)); } catch (_) { return []; }
};
const sizeOf = (target) => {
  try {
    const st = fs.statSync(target);
    if (st.isFile()) return st.size;
    return fs.readdirSync(target).reduce((sum, name) => sum + sizeOf(path.join(target, name)), 0);
  } catch (_) { return 0; }
};

function pruneLogs(root, days) {
  for (const mode of ['prod', 'review']) {
    const dir = path.join(root, 'data', mode, 'logs');
    for (const name of (() => { try { return fs.readdirSync(dir); } catch (_) { return []; } })()) {
      const file = path.join(dir, name);
      if (olderThan(file, days)) fs.rmSync(file, { force: true });
    }
  }
}

function pruneBackups(root, keep) {
  for (const mode of ['prod', 'review']) {
    const dir = path.join(root, 'data', mode, 'backups');
    const entries = (() => { try { return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(dir, e.name)); } catch (_) { return []; } })();
    entries.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    for (const old of entries.slice(keep)) fs.rmSync(old, { recursive: true, force: true });
  }
}

function pruneAppVersions(root, keep) {
  const versionsDir = path.join(root, 'app', 'versions');
  let current = '';
  try { current = fs.readFileSync(path.join(root, 'app', 'current.txt'), 'utf8').trim(); } catch (_) { /* 无 */ }
  const dirs = listDirs(versionsDir).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  const keepSet = new Set(dirs.filter((d) => path.basename(d) === current));
  for (const d of dirs) { if (keepSet.size >= keep) break; keepSet.add(d); }
  for (const d of dirs) if (!keepSet.has(d)) fs.rmSync(d, { recursive: true, force: true });
}

function pruneDist(root, keep) {
  const dir = path.join(root, 'dist', 'portable');
  const files = (() => { try { return fs.readdirSync(dir).filter((n) => /\.(zip|tar\.gz)$/.test(n)).map((n) => path.join(dir, n)); } catch (_) { return []; } })();
  files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  for (const old of files.slice(keep)) fs.rmSync(old, { force: true });
}

function maybeResetReview(root, days) {
  const data = path.join(root, 'data', 'review');
  const marker = path.join(data, '.last-reset');
  if (!fs.existsSync(marker) || !olderThan(marker, days)) return;
  const db = path.join(data, 'data.review.db');
  if (!fs.existsSync(db)) { fs.writeFileSync(marker, new Date().toISOString()); return; }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = path.join(data, 'backups', `review-auto-${stamp}`);
  fs.mkdirSync(backup, { recursive: true });
  for (const f of [db, db + '-wal', db + '-shm']) if (fs.existsSync(f)) fs.copyFileSync(f, path.join(backup, path.basename(f)));
  for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (_) { /* 忽略 */ } }
  fs.rmSync(path.join(data, 'uploads'), { recursive: true, force: true });
  fs.rmSync(path.join(data, 'cache'), { recursive: true, force: true });
  fs.mkdirSync(path.join(data, 'uploads'), { recursive: true });
  fs.mkdirSync(path.join(data, 'cache'), { recursive: true });
  fs.writeFileSync(marker, new Date().toISOString());
  console.log('[maintain] review 数据已按 7 天策略归档重置：' + backup);
}

function maybeVacuum(root) {
  const candidates = ['prod', 'review'].map((mode) => ({
    mode,
    db: path.join(root, 'data', mode, mode === 'prod' ? 'data.db' : 'data.review.db'),
    marker: path.join(root, 'data', mode, '.last-vacuum'),
  }));
  for (const c of candidates) {
    if (!fs.existsSync(c.db) || (fs.existsSync(c.marker) && !olderThan(c.marker, 30))) continue;
    try {
      const requireFromApp = createRequire(path.join(root, 'app', 'node_modules', '_maintain.cjs'));
      const Database = requireFromApp('better-sqlite3');
      const db = new Database(c.db);
      try { db.pragma('wal_checkpoint(TRUNCATE)'); db.exec('VACUUM'); } finally { db.close(); }
      fs.writeFileSync(c.marker, new Date().toISOString());
      console.log(`[maintain] ${c.mode} 库已 VACUUM + WAL checkpoint`);
    } catch (e) {
      console.warn(`[maintain] ${c.mode} 库回收跳过：${e.message}`);
    }
  }
}

function warnQuota(root, cfg) {
  const dataMB = sizeOf(path.join(root, 'data')) / 1048576;
  const uploadMB = ['prod', 'review'].reduce((sum, mode) => sum + sizeOf(path.join(root, 'data', mode, 'uploads')) / 1048576, 0);
  if (dataMB > cfg.dataWarnMB) console.warn(`[maintain] ⚠ data 目录 ${dataMB.toFixed(1)}MB > ${cfg.dataWarnMB}MB`);
  if (uploadMB > cfg.uploadsWarnMB) console.warn(`[maintain] ⚠ uploads ${uploadMB.toFixed(1)}MB > ${cfg.uploadsWarnMB}MB`);
}

/**
 * 启动前维护（失败不阻断启动）。
 * @param {{root:string, mode:'prod'|'review', dataDir?:string, config?:object}} opts
 */
export function runMaintenance(opts = {}) {
  const root = opts.root;
  if (!root || !fs.existsSync(root)) return;
  const cfg = { ...DEFAULTS, ...(opts.config || {}) };
  try { pruneLogs(root, cfg.logKeepDays); } catch (e) { console.warn('[maintain] logs:', e.message); }
  try { pruneBackups(root, cfg.backupKeep); } catch (e) { console.warn('[maintain] backups:', e.message); }
  try { pruneAppVersions(root, cfg.appKeepVersions); } catch (e) { console.warn('[maintain] app versions:', e.message); }
  try { pruneDist(root, cfg.distKeep); } catch (e) { console.warn('[maintain] dist:', e.message); }
  try { maybeResetReview(root, cfg.reviewResetDays); } catch (e) { console.warn('[maintain] review reset:', e.message); }
  try { maybeVacuum(root); } catch (e) { console.warn('[maintain] vacuum:', e.message); }
  try { warnQuota(root, cfg); } catch (e) { console.warn('[maintain] quota:', e.message); }
}
