// deploy/smoke-portable.mjs —— 便携版真机冒烟（手动运行，不接入 test:daily）
//
// 用法：
//   node deploy/smoke-portable.mjs
//   node deploy/smoke-portable.mjs --dir "dist/portable/GSM1921-SOP-portable-0.1.0-20261206"
//   node deploy/smoke-portable.mjs --prod-port 3200 --review-port 3100
//
// 检查：review 起服务 → 停服务 → 重置 review；prod 起服务 → 首启登录 → 停服务。
// 不删除 prod 数据；review 重置会按产品设计归档到 data/review/backups。
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const argv = process.argv.slice(2);
const valueOf = (flag, fallback) => {
  const i = argv.indexOf(flag);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : fallback;
};

const dir = path.resolve(ROOT, valueOf('--dir', guessDir()));
const exe = path.join(dir, '启动.exe');
const prodPort = Number(valueOf('--prod-port', 3200));
const reviewPort = Number(valueOf('--review-port', 3100));
const env = { ...process.env, GSM_PROD_PORT: String(prodPort), GSM_REVIEW_PORT: String(reviewPort) };
const results = [];
const record = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? '✔' : '✖'} ${name}${detail ? ' · ' + detail : ''}`); };

function guessDir() {
  const base = path.join(ROOT, 'dist', 'portable');
  if (!fs.existsSync(base)) return path.join(base, 'GSM1921-SOP-portable');
  const dirs = fs.readdirSync(base)
    .filter((n) => n.startsWith('GSM1921-SOP-portable') && fs.statSync(path.join(base, n)).isDirectory());
  return path.join(base, dirs.sort().pop() || 'GSM1921-SOP-portable');
}

async function up(port, ms = 40000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/login.html`, { signal: AbortSignal.timeout(800) });
      if (r.status === 200) return true;
    } catch (_) { /* 继续等 */ }
    await new Promise((r) => setTimeout(r, 800));
  }
  return false;
}

function runOnce(args) {
  return new Promise((resolve) => {
    const p = spawn(exe, args, { cwd: dir, env, stdio: 'ignore', windowsHide: true });
    p.on('exit', (code) => resolve(code ?? 1));
  });
}

async function startMode(mode, keep = false) {
  const flag = mode === 'review' ? '--review' : '--prod';
  const port = mode === 'review' ? reviewPort : prodPort;
  const child = spawn(exe, ['--no-open', flag], { cwd: dir, env, stdio: 'ignore', windowsHide: true, detached: true });
  child.unref();
  const ok = await up(port);
  if (!keep) await runOnce(['--stop', flag]);
  return ok;
}

function readLoginFile() {
  const file = path.join(dir, 'data', 'prod', '首启登录.txt');
  if (!fs.existsSync(file)) return null;
  const text = fs.readFileSync(file, 'utf8');
  const id = /学号：(\S+)/.exec(text)?.[1];
  const password = /口令：(\S+)/.exec(text)?.[1];
  return id && password ? { id, password } : null;
}

async function loginWorks() {
  const cred = readLoginFile();
  if (!cred) return { ok: false, detail: '首启登录.txt 缺失或不可解析' };
  try {
    const r = await fetch(`http://127.0.0.1:${prodPort}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ personId: cred.id, password: cred.password }),
      signal: AbortSignal.timeout(5000),
    });
    const body = await r.json().catch(() => ({}));
    return { ok: r.status === 200 && Boolean(body.token), detail: `status=${r.status} user=${body.user?.role || '-'}` };
  } catch (e) {
    return { ok: false, detail: e.message };
  }
}

(async () => {
  console.log(`[smoke] ${dir}`);
  if (!fs.existsSync(exe)) { console.error('✖ 找不到 启动.exe'); process.exit(1); }

  const reviewUp = await startMode('review');
  record('review 起服务（' + reviewPort + '）', reviewUp);
  record('review 库已生成', fs.existsSync(path.join(dir, 'data', 'review', 'data.review.db')));

  const resetCode = await runOnce(['--reset-review']);
  record('--reset-review 退出码 0', resetCode === 0, `exit=${resetCode}`);

  const prodUp = await startMode('prod', true);
  record('prod 起服务（' + prodPort + '）', prodUp);
  record('prod 库已生成', fs.existsSync(path.join(dir, 'data', 'prod', 'data.db')));
  record('secret.env 已生成', fs.existsSync(path.join(dir, 'data', 'prod', 'secret.env')));
  if (prodUp) {
    const login = await loginWorks();
    record('首启账号可登录', login.ok, login.detail);
  }
  await runOnce(['--stop', '--prod']);

  const failed = results.filter((r) => !r.ok);
  console.log(`\n[smoke] ${results.length - failed.length}/${results.length} 通过`);
  scene();
  function scene() {
    if (failed.length) {
      console.log(failed.map((r) => `  ✖ ${r.name} ${r.detail}`).join('\n'));
      process.exitCode = 1;
    }
  }
})().catch((e) => { console.error('[smoke] ✖ ' + e.message); process.exit(1); });
