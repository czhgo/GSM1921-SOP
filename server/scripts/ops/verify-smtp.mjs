// server/scripts/ops/verify-smtp.mjs —— 邮件通道演练（真实 SMTP 协议会话，非 mock）
// 批次 607 外部门 `SMTP`：起本地 sink → 调真实 `services/mailer.js` 三个样本：
//   ① 正常投递（AUTH LOGIN 通过，sink 收到 1 封）
//   ② 认证失败（错口令，535）
//   ③ 连接超时（不可达地址 ＋ 短超时）
// 失败样本通过 `MAIL_RETRY_DELAYS_MS=0,0,0` 跳过 1/5/30 分钟退避；缺省行为不变。
// 输出：控制台读数 ＋ `.ctx/evidence/YYYY-MM-DD/smtp.md`。
import { startSink } from './smtp-sink.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { today as todayLocal } from '../../services/reporting.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const today = todayLocal();
const OUT = path.join(REPO, '.ctx', 'evidence', today, 'smtp.md');

// ── `--remote`：第三方服务商实投（批次 698 补；EA 早已写「加 --remote 复跑」）──
// 缺任一变量直接非 0 退出并打印清单——不假发、不写「通过」。
const REMOTE = process.argv.includes('--remote');
if (REMOTE) {
  const NEED = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_TO'];
  const missing = NEED.filter((key) => !String(process.env[key] || '').trim());
  if (missing.length) {
    console.error(`[verify-smtp] --remote 缺少环境变量：${missing.join(', ')}`);
    console.error('  例：SMTP_HOST=smtp.example.edu.cn SMTP_PORT=465 SMTP_USER=... SMTP_PASS=... SMTP_FROM="支部系统 <noreply@example.edu.cn>" SMTP_TO=secretary@example.edu.cn');
    process.exit(2);
  }
  process.env.MAIL_ENABLED = 'true';
  const started = Date.now();
  const mailer = await import(`../services/mailer.js?remote=${Date.now()}`);
  const sent = await mailer.sendMail({
    to: process.env.SMTP_TO,
    subject: '上线前 SMTP 实投验证',
    text: `这是一封上线前通道验证邮件（${new Date().toISOString()}）。收到即表示第三方 SMTP 实投可用。`,
  });
  const elapsed = Date.now() - started;
  const ok = sent.ok === true;
  const lines = [
    '',
    `## 远端实投（${today}）`,
    '',
    `- 命令：\`cd server; node scripts/ops/verify-smtp.mjs --remote\``,
    `- 结果：**${ok ? '通过' : '未通过'}** · 收件 ${String(process.env.SMTP_TO).replace(/^(.{2}).*(@.*)$/, '$1***$2')} · ${elapsed}ms`,
    `- 服务端：${process.env.SMTP_HOST}:${process.env.SMTP_PORT} · TLS=${process.env.SMTP_TLS || '(缺省)'}`,
    `- 错误：${ok ? '无' : (sent.error || '未知')}`,
    '',
  ];
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.appendFileSync(OUT, lines.join('\n'));
  console.log(`[verify-smtp] 远端实投 ${ok ? '通过' : '未通过'} · ${elapsed}ms · 证据 ${path.relative(REPO, OUT)}`);
  process.exit(ok ? 0 : 1);
}

const sink = await startSink({ user: 'ci', pass: 'ci-pass' });

function setEnv(extra) {
  process.env.MAIL_ENABLED = 'true';
  process.env.SMTP_FROM = '支部系统 <noreply@test.local>';
  process.env.MAIL_RETRY_DELAYS_MS = '0,0,0';
  process.env.SMTP_CONNECTION_TIMEOUT_MS = '1200';
  Object.assign(process.env, extra);
}

const results = [];

// ① 正常投递
setEnv({ SMTP_HOST: '127.0.0.1', SMTP_PORT: String(sink.port), SMTP_TLS: 'false', SMTP_USER: 'ci', SMTP_PASS: 'ci-pass' });
const okMailer = await import(`../services/mailer.js?case=ok&t=${Date.now()}`);
const okResult = await okMailer.sendMail({ to: 'secretary@test.local', subject: '演练：正常投递', text: 'smtp drill ok' });
results.push({
  name: '① 正常投递', ok: okResult.ok === true && sink.messages.length === 1,
  detail: `ok=${okResult.ok} · 收到 ${sink.messages.length} 封 · rcpt=${sink.messages[0]?.to?.join(',') || '-'}`,
});

// ② 认证失败
setEnv({ SMTP_HOST: '127.0.0.1', SMTP_PORT: String(sink.port), SMTP_TLS: 'false', SMTP_USER: 'ci', SMTP_PASS: 'wrong-pass' });
const badMailer = await import(`../services/mailer.js?case=auth&t=${Date.now()}`);
const badResult = await badMailer.sendMail({ to: 'secretary@test.local', subject: '演练：认证失败', text: 'should fail' });
results.push({
  name: '② 认证失败', ok: badResult.ok === false && /535|auth/i.test(String(badResult.error)),
  detail: `ok=${badResult.ok} · error=${badResult.error || '-'}`,
});

// ③ 连接超时
setEnv({ SMTP_HOST: '10.255.255.1', SMTP_PORT: '2525', SMTP_TLS: 'false', SMTP_USER: 'ci', SMTP_PASS: 'ci-pass' });
const timeoutMailer = await import(`../services/mailer.js?case=timeout&t=${Date.now()}`);
const started = Date.now();
const timeoutResult = await timeoutMailer.sendMail({ to: 'secretary@test.local', subject: '演练：超时', text: 'should timeout' });
results.push({
  name: '③ 连接超时', ok: timeoutResult.ok === false && Boolean(timeoutResult.error),
  detail: `ok=${timeoutResult.ok} · error=${timeoutResult.error || '-'} · ${Date.now() - started}ms`,
});

await sink.close();

const pass = results.every((row) => row.ok);
const lines = [
  '---',
  `title: "SMTP 演练读数（${today}）"`,
  'type: evidence',
  'role: "[工程师]+[AI]"',
  `last_updated: ${today}`,
  'status: active',
  '---',
  '',
  `# SMTP 演练（批次 607 · 外部门 \`SMTP\`）`,
  '',
  `- 命令：\`cd server; node scripts/ops/verify-smtp.mjs\``,
  `- 口径：真实 SMTP 协议会话（本地 sink，AUTH LOGIN），**非第三方邮件服务商实投**；失败样本以 \`MAIL_RETRY_DELAYS_MS=0,0,0\` 跳过退避。`,
  `- 结果：**${pass ? '通过' : '未通过'}**（${results.filter((r) => r.ok).length}/${results.length}）`,
  '',
  '| 样本 | 判定 | 读数 |',
  '|---|---|---|',
  ...results.map((row) => `| ${row.name} | ${row.ok ? '✅' : '❌'} | ${row.detail} |`),
  '',
  `- 服务商实投复跑：提供 \`SMTP_HOST/PORT/USER/PASS/FROM\` 与 \`SMTP_TO\` 后执行 \`node scripts/ops/verify-smtp.mjs --remote\`（结果追加本页「远端实投」段）。`,
  '',
];
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'));
for (const row of results) console.log(`${row.ok ? '✔' : '✖'} ${row.name} · ${row.detail}`);
console.log(`[verify-smtp] ${pass ? '通过' : '未通过'} · 证据 ${path.relative(REPO, OUT)}`);
process.exit(pass ? 0 : 1);
