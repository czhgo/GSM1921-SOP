// deploy/build-portable.mjs —— 构建根目录便携版（SEA 启动器 + app/versions + 共用依赖）
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'package.json'), 'utf8'));
const STAMP = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const VERSION = `${PKG.version}-${STAMP}`;
const OUT = path.join(ROOT, 'dist', 'portable', `GSM1921-SOP-portable-${VERSION}`);
const EXE = path.join(OUT, '启动.exe');
const EXCLUDE = /(^|[\\/])(\.browsers|\.tmp|\.screenshots|node_modules|test|uploads|backups|data\.db|data\.review\.db|\.env)([\\/]|$)|\.db(-wal|-shm)?$/i;

function say(msg) { console.log('[portable] ' + msg); }
function copyTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, e.name);
    const rel = path.relative(ROOT, from).split(path.sep).join('/');
    if (EXCLUDE.test(rel) || EXCLUDE.test(e.name)) continue;
    const to = path.join(dst, e.name);
    if (e.isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
}
function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // 先归一再转 CRLF，避免已带 \r\n 的文本变成 \r\r\n（Windows 批处理会报错）。
  fs.writeFileSync(file, text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n'), 'utf8');
}
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} 失败（exit ${r.status}）`);
}

// ① 清空输出，建立目录
fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['app/versions', 'app/node_modules', 'config', 'data/prod', 'data/review', 'tools']) {
  fs.mkdirSync(path.join(OUT, d), { recursive: true });
}
const appVer = path.join(OUT, 'app', 'versions', VERSION);
say(`版本 ${VERSION} → ${path.relative(ROOT, OUT)}`);

// ② 程序文件（docs + server，排除测试/数据/缓存）
copyTree(path.join(ROOT, 'docs'), path.join(appVer, 'docs'));
copyTree(path.join(ROOT, 'server'), path.join(appVer, 'server'));
write(path.join(OUT, 'app', 'current.txt'), VERSION);

// ③ 共用生产依赖 + 运维脚本
fs.cpSync(path.join(ROOT, 'server', 'node_modules'), path.join(OUT, 'app', 'node_modules'), { recursive: true });
for (const f of ['maintain.mjs', 'update-portable.mjs']) {
  fs.copyFileSync(path.join(ROOT, 'deploy', f), path.join(OUT, 'tools', f));
}

// ④ SEA：launcher.cjs → 启动.exe
const seaConfig = path.join(OUT, 'sea-config.json');
const blob = path.join(OUT, 'sea-prep.blob');
fs.writeFileSync(seaConfig, JSON.stringify({
  main: path.join(ROOT, 'deploy', 'portable', 'launcher.cjs'),
  output: blob,
  disableExperimentalSEAWarning: true,
  useSnapshot: false,
  useCodeCache: false,
}, null, 2));
run(process.execPath, ['--experimental-sea-config', seaConfig]);
fs.copyFileSync(process.execPath, EXE);
const postjectArgs = [EXE, 'NODE_SEA_BLOB', blob, '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'];
if (process.platform === 'darwin') postjectArgs.push('--macho-segment-name', 'NODE_SEA');
if (process.platform === 'win32') {
  run('cmd.exe', ['/c', 'npx.cmd', '--yes', 'postject@1.0.0-alpha.6', ...postjectArgs], { cwd: OUT });
} else {
  run('npx', ['--yes', 'postject@1.0.0-alpha.6', ...postjectArgs], { cwd: OUT });
}
fs.rmSync(seaConfig, { force: true });
fs.rmSync(blob, { force: true });

// ⑤ 配置 / 数据空目录 / 双击脚本 / 说明
fs.writeFileSync(path.join(OUT, 'config', 'launcher.json'), JSON.stringify({
  host: '127.0.0.1', prodPort: 3000, reviewPort: 3100,
  logKeepDays: 14, backupKeep: 7, appKeepVersions: 2, reviewResetDays: 7,
  dataWarnMB: 500, uploadsWarnMB: 2048,
}, null, 2));
for (const d of ['data/prod', 'data/review']) {
  for (const sub of ['uploads', 'logs', 'backups', 'cache']) fs.mkdirSync(path.join(OUT, d, sub), { recursive: true });
  fs.writeFileSync(path.join(OUT, d, '.keep'), '');
}
write(path.join(OUT, '启动测试版.cmd'), '@echo off\r\ncd /d "%~dp0"\r\n"%~dp0启动.exe" --review\r\npause\r\n');
write(path.join(OUT, '停止服务.cmd'), '@echo off\r\ncd /d "%~dp0"\r\n"%~dp0启动.exe" --stop\r\npause\r\n');
write(path.join(OUT, 'README-启动.txt'), `光华党支部管理引擎 · 便携版\n\n1) 双击“启动.exe”：启动本地服务并打开浏览器（http://127.0.0.1:3000）。\n2) 测试：双击“启动测试版.cmd”：使用 data/review 与 3100 端口，不碰真实数据。\n3) 停止：双击“停止服务.cmd”，或在启动窗口按 Ctrl+C。\n4) 首次生产登录：见 data/prod/首启登录.txt（学号 + 随机口令）。\n5) 数据：data/prod（真实）与 data/review（测试）完全分开；升级只换 app/，data/ 不动。\n6) 升级：启动.exe --update <更新包.zip>；失败会自动回滚。\n7) 维护：日志 14 天、备份 7 份、旧版本 2 个；review 数据 7 天归档重置。\n`);

// ⑥ 自检 + 打包
const ver = spawnSync(EXE, ['--version'], { cwd: OUT, encoding: 'utf8' });
if (ver.status !== 0) throw new Error('启动.exe --version 自检失败：' + (ver.stderr || ver.stdout));
say('SEA 自检通过：' + (ver.stdout || '').replace(/\s+/g, ' ').slice(0, 180));
const zip = path.join(ROOT, 'dist', 'portable', `GSM1921-SOP-portable-${VERSION}.zip`);
try {
  run('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${OUT.replace(/'/g, "''")}\\*' -DestinationPath '${zip.replace(/'/g, "''")}' -Force`]);
  say('已打包 ' + path.relative(ROOT, zip));
} catch (e) {
  console.warn('[portable] ⚠ 打包 zip 失败（目录仍可直接使用）：' + e.message);
}
say(`完成：${path.relative(ROOT, OUT)}（启动.exe ${(fs.statSync(EXE).size / 1048576).toFixed(1)}MB）`);
