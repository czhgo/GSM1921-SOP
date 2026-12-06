// deploy/update-portable.mjs —— 便携版升级：备份 → 解包新版本 → 切 current → 健康检查 → 失败回滚
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');

/** 读 config/launcher.json（容忍 BOM），与启动器同口径取端口。 */
function readPorts(root) {
  const defaults = { prodPort: 3000, reviewPort: 3100 };
  let cfg = defaults;
  try {
    const text = fs.readFileSync(path.join(root, 'config', 'launcher.json'), 'utf8').replace(/^\uFEFF/, '');
    cfg = { ...defaults, ...JSON.parse(text) };
  } catch (_) { /* 用默认 */ }
  // 与启动器同口径：测试 / 端口冲突时的显式覆盖
  if (process.env.GSM_PROD_PORT) cfg.prodPort = Number(process.env.GSM_PROD_PORT);
  if (process.env.GSM_REVIEW_PORT) cfg.reviewPort = Number(process.env.GSM_REVIEW_PORT);
  return cfg;
}

function extract(zip, dest) {
  fs.mkdirSync(dest, { recursive: true });
  let r = spawnSync('tar', ['-xf', zip, '-C', dest], { stdio: 'ignore' });
  if (r.status !== 0) {
    r = spawnSync('powershell', ['-NoProfile', '-Command',
      `Expand-Archive -LiteralPath '${zip.replace(/'/g, "''")}' -DestinationPath '${dest.replace(/'/g, "''")}' -Force`], { stdio: 'ignore' });
  }
  if (r.status !== 0) throw new Error('更新包解压失败（tar / Expand-Archive 均失败）');
}

function findExtractedRoot(tmp) {
  const entries = fs.readdirSync(tmp).map((n) => path.join(tmp, n));
  const dirs = entries.filter((p) => fs.statSync(p).isDirectory());
  if (dirs.length === 1 && fs.existsSync(path.join(dirs[0], 'app'))) return dirs[0];
  if (fs.existsSync(path.join(tmp, 'app'))) return tmp;
  throw new Error('更新包里找不到 app/ 目录');
}

function readVersion(root) {
  return fs.readFileSync(path.join(root, 'app', 'current.txt'), 'utf8').trim();
}

async function waitUp(port, ms = 30000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/login.html`, { signal: AbortSignal.timeout(800) });
      if (res.status === 200) return true;
    } catch (_) { /* 继续等 */ }
    await new Promise((r) => setTimeout(r, 800));
  }
  return false;
}

/**
 * @param {{root:string, zip:string, mode:'prod'|'review'}} opts
 * @returns {Promise<number>} 0 成功 / 1 失败
 */
export async function runUpdate(opts) {
  const root = opts.root;
  const zip = path.resolve(opts.zip);
  const mode = opts.mode === 'review' ? 'review' : 'prod';
  const cfg = readPorts(root);
  const port = mode === 'review' ? cfg.reviewPort : cfg.prodPort;
  const modeFlag = mode === 'review' ? '--review' : '--prod';
  const exe = path.join(root, '启动.exe');
  const currentFile = path.join(root, 'app', 'current.txt');
  const oldVersion = (() => { try { return readVersion(root); } catch (_) { return ''; } })();
  const db = path.join(root, 'data', mode, mode === 'prod' ? 'data.db' : 'data.review.db');
  const backupDir = path.join(root, 'data', mode, 'backups', `pre-update-${stamp()}`);
  const tmp = path.join(root, 'data', mode, 'cache', `update-${stamp()}`);

  const stop = () => spawnSync(exe, ['--stop', modeFlag], { cwd: root, stdio: 'ignore', windowsHide: true });

  console.log(`[update] ${oldVersion || '(未安装)'} → 更新包 ${path.basename(zip)} · ${mode} · 端口 ${port}`);
  fs.mkdirSync(backupDir, { recursive: true });
  if (fs.existsSync(db)) fs.copyFileSync(db, path.join(backupDir, path.basename(db)));
  let switched = false;
  let nextVersion = '';
  try {
    extract(zip, tmp);
    const src = findExtractedRoot(tmp);
    nextVersion = (() => {
      try { return fs.readFileSync(path.join(src, 'app', 'current.txt'), 'utf8').trim(); }
      catch (_) { return JSON.parse(fs.readFileSync(path.join(src, 'app', 'versions', path.basename(src)), 'package.json', 'utf8')).version; }
    })();
    if (!nextVersion) throw new Error('更新包缺少版本号');
    if (nextVersion === oldVersion) throw new Error('更新包版本与当前版本相同，拒绝原地覆盖（请先升版本号）');
    const dst = path.join(root, 'app', 'versions', nextVersion);
    fs.rmSync(dst, { recursive: true, force: true });
    fs.cpSync(path.join(src, 'app', 'versions', nextVersion), dst, { recursive: true });
    if (fs.existsSync(path.join(src, 'tools'))) fs.cpSync(path.join(src, 'tools'), path.join(root, 'tools'), { recursive: true });

    fs.writeFileSync(currentFile, nextVersion, 'utf8');
    switched = true;
    console.log(`[update] 已切到 v${nextVersion}，开始健康检查…`);

    // 必须异步 spawn：启动器会把服务常驻在同一个进程里，spawnSync 会一直阻塞。
    const child = spawn(exe, ['--no-open', modeFlag], { cwd: root, stdio: 'ignore', windowsHide: true, detached: true });
    child.unref();
    const up = await waitUp(port);
    if (!up) throw new Error('新版本 30s 内未通过健康检查');
    stop();
    console.log(`[update] v${nextVersion} 健康检查通过。旧版本保留，维护脚本会按“最近 2 版”清理。`);
    return 0;
  } catch (e) {
    console.error('[update] ✖ 更新失败：' + e.message);
    stop();
    // 失败的新版本目录不留在 app/versions（避免它挤掉仍可用的旧版本）
    if (nextVersion && nextVersion !== oldVersion) {
      fs.rmSync(path.join(root, 'app', 'versions', nextVersion), { recursive: true, force: true });
    }
    if (switched && oldVersion) {
      fs.writeFileSync(currentFile, oldVersion, 'utf8');
      console.error(`[update] 已回滚 current → v${oldVersion}`);
      const backupDb = path.join(backupDir, path.basename(db));
      if (fs.existsSync(backupDb)) fs.copyFileSync(backupDb, db);
      console.error('[update] 已恢复更新前数据库备份');
    }
    return 1;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
