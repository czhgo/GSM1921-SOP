#!/usr/bin/env node
'use strict';
// ════════════════════════════════════════════════════════════════════
//  deploy/portable/launcher.cjs —— 根目录便携启动器（Node SEA）
//
//  产品形态：本地 Web 应用。双击“启动.exe”＝起本地 Node 服务 + 开默认浏览器；
//  不是 Electron，也不把应用塞进 exe。exe 同时兼作脚本运行时：
//  `db.js` 迁移前会 spawn(process.execPath, [脚本, ...])，这里透传执行。
//
//  目录（相对启动.exe 所在目录）：
//    app/current.txt         当前版本号
//    app/versions/<v>/       docs + server
//    app/node_modules/       共用生产依赖
//    data/prod|review/       DB / uploads / logs / backups / cache
//    config/launcher.json    端口与保留期
// ════════════════════════════════════════════════════════════════════

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const LAUNCHER_VERSION = '0.1.0';
const DEFAULTS = {
  host: '127.0.0.1',
  prodPort: 3000,
  reviewPort: 3100,
  logKeepDays: 14,
  backupKeep: 7,
  appKeepVersions: 2,
  reviewResetDays: 7,
  dataWarnMB: 500,
  uploadsWarnMB: 2048,
};
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const valueOf = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};

const isSea = /\.exe$/i.test(process.execPath) && !/node\.exe$/i.test(process.execPath);
const ROOT = process.env.GSM_PORTABLE_ROOT
  || (isSea ? path.dirname(process.execPath) : path.resolve(__dirname, '..', '..'));

const log = (...a) => console.log('[启动器]', ...a);
const fail = (msg) => { console.error('[启动器] ✖ ' + msg); process.exitCode = 1; };

/** SEA 脚本透传：SEA 下 argv[1] 是第一个参数；node 下 argv[2] 是脚本。 */
function passthroughScript() {
  for (const p of [process.argv[1], process.argv[2]]) {
    if (!p || !/\.(mjs|cjs|js)$/i.test(p)) continue;
    if (path.resolve(p) === path.resolve(__filename)) continue;
    if (fs.existsSync(p)) return path.resolve(p);
  }
  return null;
}

function loadConfig() {
  let cfg = { ...DEFAULTS };
  try {
    // 兼容记事本 / PowerShell 写出的 UTF-8 BOM：带 BOM 时 JSON.parse 会失败并静默退回默认端口。
    const text = fs.readFileSync(path.join(ROOT, 'config', 'launcher.json'), 'utf8').replace(/^\uFEFF/, '');
    cfg = { ...cfg, ...JSON.parse(text) };
  } catch (_) { /* 无配置或损坏时用默认值 */ }
  // 测试 / 端口冲突时的显式覆盖（不写回配置文件）
  if (process.env.GSM_PROD_PORT) cfg.prodPort = Number(process.env.GSM_PROD_PORT);
  if (process.env.GSM_REVIEW_PORT) cfg.reviewPort = Number(process.env.GSM_REVIEW_PORT);
  return cfg;
}

function readEnvFile(file) {
  const out = {};
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
      if (m) out[m[1]] = m[2];
    }
  } catch (_) { /* 文件不存在 */ }
  return out;
}

function currentVersion() {
  if (process.env.GSM_APP_VERSION) return process.env.GSM_APP_VERSION;
  return fs.readFileSync(path.join(ROOT, 'app', 'current.txt'), 'utf8').trim();
}

function dirsFor(mode, cfg) {
  const data = path.join(ROOT, 'data', mode);
  return {
    data,
    db: path.join(data, mode === 'prod' ? 'data.db' : 'data.review.db'),
    uploads: path.join(data, 'uploads'),
    logs: path.join(data, 'logs'),
    backups: path.join(data, 'backups'),
    cache: path.join(data, 'cache'),
    pid: path.join(data, 'server.pid'),
    port: mode === 'prod' ? cfg.prodPort : cfg.reviewPort,
  };
}

function ensureDirs(d) {
  for (const dir of [d.data, d.uploads, d.logs, d.backups, d.cache]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function isUp(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/login.html`, { signal: AbortSignal.timeout(900) });
    return res.status === 200;
  } catch (_) {
    return false;
  }
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    } else {
      spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch (e) {
    console.warn('[启动器] ⚠ 无法自动打开浏览器：' + e.message);
  }
}

function teeLogs(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `launcher-${new Date().toISOString().slice(0, 10)}.log`);
  for (const key of ['log', 'error', 'warn']) {
    const original = console[key].bind(console);
    console[key] = (...parts) => {
      original(...parts);
      // 同步追加：进程被 SIGTERM 停止时也不丢最后几行（流缓冲会来不及 flush）。
      try { fs.appendFileSync(file, parts.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))).join(' ') + '\n'); } catch (_) { /* 写入失败不阻断 */ }
    };
  }
}

function ensureProdSecret(d, mode) {
  if (mode !== 'prod' || process.env.LOGIN_PASSWORD) return;
  const secretFile = path.join(d.data, 'secret.env');
  let env = readEnvFile(secretFile);
  if (!env.LOGIN_PASSWORD) {
    const password = crypto.randomBytes(9).toString('base64url');
    fs.writeFileSync(secretFile, `LOGIN_PASSWORD=${password}\n`, { mode: 0o600 });
    const staffId = process.env.BASELINE_PARTY_STAFF_ID || '9000000001';
    fs.writeFileSync(path.join(d.data, '首启登录.txt'),
      `光华党支部管理引擎 · 首次登录\n\n学号：${staffId}\n口令：${password}\n入口：http://127.0.0.1:${d.port}/login.html\n\n`
      + `首启同时建立角色账号 9000000002–9000000007（支书 / 副支书 / 组织 / 宣传 / 纪检 / 组长），初始口令同上。\n`
      + `正式使用前请逐个改成真实学号与个人口令（设置中心或 scripts/ops/set-password.mjs）。\n`
      + `生产口令保存在同目录 secret.env；修改后重启生效。\n`, 'utf8');
    env = { LOGIN_PASSWORD: password };
    log('已生成首启口令 → ' + path.join(d.data, '首启登录.txt'));
  }
  process.env.LOGIN_PASSWORD = env.LOGIN_PASSWORD;
}

function copyLegacy(d, mode) {
  if (fs.existsSync(d.db)) return;
  const legacy = mode === 'prod'
    ? [path.join(ROOT, 'server', 'data.db'), path.join(ROOT, 'legacy', 'data.db')]
    : [path.join(ROOT, 'server', 'data.review.db'), path.join(ROOT, 'legacy', 'data.review.db')];
  const src = legacy.find((p) => fs.existsSync(p));
  if (!src) return;
  // 生产库可能是演示库：默认不自动搬，避免被“生产含演示种子”闸门拒绝。
  if (mode === 'prod' && !has('--migrate-legacy')) {
    console.log(`[启动器] 检测到旧库 ${src}；如需迁移到 data/prod，请执行：启动.exe --migrate-legacy`);
    return;
  }
  fs.copyFileSync(src, d.db);
  const uploads = path.join(path.dirname(src), 'uploads');
  if (fs.existsSync(uploads)) fs.cpSync(uploads, d.uploads, { recursive: true });
  fs.writeFileSync(path.join(d.data, 'MIGRATED.txt'),
    `来源：${src}\n时间：${new Date().toISOString()}\n说明：复制，未移动；旧文件保留。\n`, 'utf8');
  log(`已从旧库复制：${src}`);
}

async function runMaintenance(d, mode, cfg) {
  const tool = [path.join(ROOT, 'tools', 'maintain.mjs'), path.join(ROOT, 'deploy', 'maintain.mjs')]
    .find((p) => fs.existsSync(p));
  if (!tool) return;
  try {
    const mod = await import(pathToFileURL(tool).href);
    if (typeof mod.runMaintenance === 'function') {
      await Promise.race([
        mod.runMaintenance({ root: ROOT, mode, dataDir: d.data, config: cfg }),
        new Promise((resolve) => setTimeout(resolve, 10000)),
      ]);
    }
  } catch (e) {
    console.warn('[启动器] ⚠ 维护未完成（不阻断启动）：' + e.message);
  }
}

function stopServer(d) {
  let pid = 0;
  try { pid = Number(fs.readFileSync(d.pid, 'utf8').trim()); } catch (_) { /* 无 pid */ }
  if (!pid) {
    console.log('[启动器] 未发现运行中的服务（无 pid 文件）。');
    return 0;
  }
  try { process.kill(pid, 'SIGTERM'); } catch (_) { /* 进程已退出 */ }
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try { process.kill(pid, 0); } catch (_) { break; }
    spawnSync(process.platform === 'win32' ? 'powershell' : 'sh',
      process.platform === 'win32'
        ? ['-NoProfile', '-Command', 'Start-Sleep -Milliseconds 250']
        : ['-c', 'sleep 0.25'], { stdio: 'ignore' });
  }
  try { process.kill(pid, 0); spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' }); } catch (_) { /* 已退出 */ }
  try { fs.unlinkSync(d.pid); } catch (_) { /* 忽略 */ }
  console.log('[启动器] 已停止服务。');
  return 0;
}

async function resetReview(d) {
  if (await isUp(d.port)) {
    console.error('[启动器] ✖ review 服务正在运行，请先执行“停止服务.cmd”。');
    return 1;
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = path.join(d.backups, `review-reset-${stamp}`);
  fs.mkdirSync(backup, { recursive: true });
  for (const f of [d.db, d.db + '-wal', d.db + '-shm']) {
    if (fs.existsSync(f)) fs.copyFileSync(f, path.join(backup, path.basename(f)));
  }
  for (const f of [d.db, d.db + '-wal', d.db + '-shm']) { try { fs.unlinkSync(f); } catch (_) { /* 忽略 */ } }
  fs.rmSync(d.uploads, { recursive: true, force: true });
  fs.rmSync(d.cache, { recursive: true, force: true });
  fs.mkdirSync(d.uploads, { recursive: true });
  fs.mkdirSync(d.cache, { recursive: true });
  fs.writeFileSync(path.join(d.data, '.last-reset'), new Date().toISOString(), 'utf8');
  console.log(`[启动器] review 数据已重置；旧库备份在 ${backup}`);
  return 0;
}

async function runUpdate(d, mode) {
  const zip = valueOf('--update', '');
  if (!zip || !fs.existsSync(zip)) { fail('--update 需要一个存在的更新包路径'); return 1; }
  if (await isUp(d.port)) { fail('服务正在运行，请先停止再更新'); return 1; }
  const tool = [path.join(ROOT, 'tools', 'update-portable.mjs'), path.join(ROOT, 'deploy', 'update-portable.mjs')]
    .find((p) => fs.existsSync(p));
  if (!tool) { fail('缺少 tools/update-portable.mjs'); return 1; }
  const mod = await import(pathToFileURL(tool).href);
  if (typeof mod.runUpdate !== 'function') { fail('更新模块未导出 runUpdate'); return 1; }
  return mod.runUpdate({ root: ROOT, zip, mode });
}

async function start(d, mode, cfg) {
  if (await isUp(d.port)) {
    log(`服务已在 http://127.0.0.1:${d.port} 运行，直接打开浏览器。`);
    if (!has('--no-open')) openBrowser(`http://127.0.0.1:${d.port}/login.html`);
    return 0;
  }
  const version = currentVersion();
  const appDir = path.join(ROOT, 'app', 'versions', version);
  const serverEntry = path.join(appDir, 'server', 'server.js');
  if (!fs.existsSync(serverEntry)) { fail(`找不到应用入口：${serverEntry}（app/current.txt=${version}）`); return 1; }

  ensureDirs(d);
  teeLogs(d.logs);
  copyLegacy(d, mode);
  ensureProdSecret(d, mode);
  // 首启基线账号写入个人口令散列（生产只认个人密码，见 server/seed-baseline.js）。
  if (mode === 'prod' && process.env.LOGIN_PASSWORD) process.env.BASELINE_PASSWORD = process.env.LOGIN_PASSWORD;
  await runMaintenance(d, mode, cfg);

  process.env.APP_ENV = mode === 'prod' ? 'production' : 'review';
  process.env.PORT = String(d.port);
  process.env.HOST = cfg.host;
  process.env.DB_PATH = d.db;
  process.env.UPLOAD_DIR = d.uploads;
  process.env.DATA_HOME = d.data;
  process.env.LOG_DIR = d.logs;
  process.env.BACKUP_DIR = d.backups;
  process.env.SEED_FALLBACK = mode === 'review' ? '1' : '0';
  process.env.GSM_MODE = mode;
  process.env.GSM_PORTABLE_ROOT = ROOT;
  fs.writeFileSync(d.pid, String(process.pid), 'utf8');

  process.chdir(path.join(appDir, 'server'));
  log(`启动 ${mode} · v${version} · http://127.0.0.1:${d.port}`);
  try {
    await import(pathToFileURL(serverEntry).href);
  } catch (e) {
    console.error('[启动器] ✖ 应用启动失败：', e);
    try { fs.unlinkSync(d.pid); } catch (_) { /* 忽略 */ }
    return 1;
  }
  for (let i = 0; i < 30; i += 1) {
    if (await isUp(d.port)) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (!(await isUp(d.port))) { fail('服务 30s 内未就绪，请查看 data/' + mode + '/logs'); return 1; }
  log('服务已就绪。关闭此窗口即停止服务。');
  if (!has('--no-open')) openBrowser(`http://127.0.0.1:${d.port}/login.html`);
  return 0;
}

(async () => {
  const script = passthroughScript();
  if (script) {
    await import(pathToFileURL(script).href);
    return;
  }
  const cfg = loadConfig();
  const mode = has('--review') ? 'review' : 'prod';
  const d = dirsFor(mode, cfg);

  if (has('--version')) {
    let version = '';
    try { version = currentVersion(); } catch (_) { /* 尚未安装 */ }
    console.log(JSON.stringify({ launcher: LAUNCHER_VERSION, app: version, mode, port: d.port, root: ROOT, isSea, node: process.versions.node, abi: process.versions.modules }, null, 2));
    return;
  }
  if (has('--stop')) { process.exitCode = stopServer(d); return; }
  if (has('--reset-review')) { process.exitCode = await resetReview(d); return; }
  if (has('--update')) { process.exitCode = await runUpdate(d, mode); return; }

  ensureDirs(d);
  process.exitCode = await start(d, mode, cfg);
})().catch((e) => {
  console.error('[启动器] ✖ 未捕获错误：', e);
  process.exit(1);
});
