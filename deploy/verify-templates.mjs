#!/usr/bin/env node
// deploy/verify-templates.mjs —— 部署模板的**契约机检**（批次 647）
//
// 为什么：`install.sh` 的 systemd unit、`nginx.sample.conf`、`backup-cron.example`、`logrotate.sample.conf`
//   是「抄到服务器上就生效」的模板。它们写错一个字（少 `Restart=`、少 `client_max_body_size`、
//   nginx 漏放行 `/src/core/config/deploy.js`）在容器里不会报错，只在真机出事——且很难回查。
//   本脚本把这些模板的**必填项**变成可机检断言：CI 与本机都能跑（不依赖 systemd / nginx / root）。
//
// 口径（与 `deploy/README.md`「能在一个非 root ubuntu 容器里真实跑通并给出读数的，必须进 CI 机检」一致）：
//   · 只做**静态契约**校验，不假装等价于 `systemd-analyze verify` / `nginx -t`；
//   · unit 的唯一权威是 `install.sh` 内联段（不另存第二份 .service，避免双源漂移）；
//   · 真机生效仍属「仅真机可验证」（`EA §四` 外部门）。
//
// 用法：node deploy/verify-templates.mjs        # 仓库根或任意目录执行；退出码 0 全通过 / 1 有失败
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

const problems = [];
const okList = [];
const must = (label, file, text, re, hint) => {
  if (!re.test(text)) problems.push(`【${label}】${file} 缺 ${hint}`);
  else okList.push(`${label}：${hint}`);
};

// ── ① systemd unit（唯一权威＝install.sh 内联 heredoc）────────────────
const install = read('deploy/install.sh');
const unitStart = install.indexOf('[Unit]');
const unitEnd = install.indexOf('[Install]', unitStart);
if (unitStart < 0 || unitEnd < 0) {
  problems.push('【systemd unit】deploy/install.sh 找不到内联 unit 段（[Unit] … [Install]）');
} else {
  const unit = install.slice(unitStart, unitEnd + 200);
  must('systemd unit', 'deploy/install.sh', unit, /^\[Unit\]$/m, '[Unit] 段');
  must('systemd unit', 'deploy/install.sh', unit, /^\[Service\]$/m, '[Service] 段');
  must('systemd unit', 'deploy/install.sh', unit, /^ExecStart=/m, 'ExecStart=');
  must('systemd unit', 'deploy/install.sh', unit, /^WorkingDirectory=/m, 'WorkingDirectory=（相对路径会让 server.js 找不到库）');
  must('systemd unit', 'deploy/install.sh', unit, /^EnvironmentFile=/m, 'EnvironmentFile=（否则生产口令注入不到进程）');
  must('systemd unit', 'deploy/install.sh', unit, /^Restart=/m, 'Restart=（缺了崩了不自起）');
  must('systemd unit', 'deploy/install.sh', unit, /^User=/m, 'User=（不得以 root 跑业务进程）');
  must('systemd unit', 'deploy/install.sh', unit, /^\[Install\]$/m, '[Install] 段');
  must('systemd unit', 'deploy/install.sh', unit, /WantedBy=/, 'WantedBy=（否则 enable 无效）');
}

// ── ② nginx 反代（两条硬要求见 deploy/nginx.sample.conf 头注）──────────
const nginx = read('deploy/nginx.sample.conf');
must('nginx', 'deploy/nginx.sample.conf', nginx, /client_max_body_size\s+(\d+)([mM])/, 'client_max_body_size ≥ 10m');
{
  const m = /client_max_body_size\s+(\d+)([mM])/.exec(nginx);
  if (m && Number(m[1]) < 10) problems.push(`【nginx】client_max_body_size 写 ${m[1]}m，低于上传上限 10m`);
}
must('nginx', 'deploy/nginx.sample.conf', nginx, /location\s*=\s*\/src\/core\/config\/deploy\.js/, 'location = /src/core/config/deploy.js 单独放行到 Node（否则 DEPLOY_MODE 判错）');
must('nginx', 'deploy/nginx.sample.conf', nginx, /proxy_pass\s+http:\/\/127\.0\.0\.1:\d+/, 'proxy_pass 指向本机 Node');

// ── ③ 备份 cron ──────────────────────────────────────────────────
const cron = read('deploy/backup-cron.example');
must('backup-cron', 'deploy/backup-cron.example', cron, /^SHELL=\/bin\/sh$/m, 'SHELL=/bin/sh（cron 默认 sh 不含 bash 语法）');
must('backup-cron', 'deploy/backup-cron.example', cron, /backup\.mjs/, '调用 server/scripts/ops/backup.mjs');
must('backup-cron', 'deploy/backup-cron.example', cron, /\.log/, '输出重定向到日志文件（否则失败无痕）');

// ── ④ logrotate（批次 647 新增）────────────────────────────────────
const LR = 'deploy/logrotate.sample.conf';
if (!existsSync(join(ROOT, LR))) {
  problems.push(`【logrotate】缺 ${LR}`);
} else {
  const lr = read(LR);
  must('logrotate', LR, lr, /^\s*(daily|weekly)\s*$/m, '轮转周期 daily|weekly');
  must('logrotate', LR, lr, /^\s*rotate\s+\d+/m, 'rotate N（保留份数）');
  must('logrotate', LR, lr, /^\s*compress\s*$/m, 'compress');
  must('logrotate', LR, lr, /^\s*missingok\s*$/m, 'missingok（文件不存在时不报错）');
  must('logrotate', LR, lr, /^\s*(copytruncate|create)\b/m, 'copytruncate|create（轮转后新文件怎么来）');
  must('logrotate', LR, lr, /backups\/backup\.log/, '至少覆盖 backups/backup.log');
}

// ── ⑤ env 模板赋值行：不得带行内注释（批次 698）────────────────────
// 为什么：systemd `EnvironmentFile=` 不支持行内 `#`，值会把空格与注释一起算进去；
//   在 shell 里 source 却会把它当注释 ⇒ 这种写法只在真机出错、CI 全绿。
for (const file of ['deploy/install.sh', 'deploy/env.production.example']) {
  const lines = read(file).split(/\r?\n/);
  lines.forEach((line, index) => {
    if (/^[A-Za-z_][A-Za-z0-9_]*=.*\s#/.test(line)) {
      problems.push(`【env 模板】${file}:${index + 1} 赋值行含行内注释（systemd EnvironmentFile 会算进值）`);
    }
  });
  okList.push(`env 模板：${file} 无行内注释`);
}

// ── ⑥ systemd 备份定时器 ─────────────────────────────────────────
for (const f of ['deploy/systemd/gsm-backup.service', 'deploy/systemd/gsm-backup.timer']) {
  if (!existsSync(join(ROOT, f))) problems.push(`【systemd backup】缺 ${f}`);
}
if (existsSync(join(ROOT, 'deploy/systemd/gsm-backup.timer'))) {
  must('systemd backup', 'deploy/systemd/gsm-backup.timer', read('deploy/systemd/gsm-backup.timer'), /OnCalendar=/, 'OnCalendar=');
}

// ── 结论 ─────────────────────────────────────────────────────────
if (problems.length) {
  console.error(`✖ 部署模板契约 ${problems.length} 条不满足：`);
  for (const p of problems) console.error(`  · ${p}`);
  process.exit(1);
}
console.log(`✔ 部署模板契约 ${okList.length} 项全通过（unit 内联 / nginx / cron / logrotate / backup timer）`);
console.log('  · 仅真机可验证（不在本脚本）：systemd 起停、useradd、cron 实跑、nginx 实转发、真实域名与 HTTPS。');
