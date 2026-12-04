---
title: "SMTP 演练读数（2026-12-04）"
type: evidence
role: "[工程师]+[AI]"
last_updated: 2026-12-04
status: active
---

# SMTP 演练（批次 607 · 外部门 `SMTP`）

- 命令：`cd server; node scripts/verify-smtp.mjs`
- 口径：真实 SMTP 协议会话（本地 sink，AUTH LOGIN），**非第三方邮件服务商实投**；失败样本以 `MAIL_RETRY_DELAYS_MS=0,0,0` 跳过退避。
- 结果：**通过**（3/3）

| 样本 | 判定 | 读数 |
|---|---|---|
| ① 正常投递 | ✅ | ok=true · 收到 1 封 · rcpt=secretary@test.local |
| ② 认证失败 | ✅ | ok=false · error=Invalid login: 535 Authentication failed |
| ③ 连接超时 | ✅ | ok=false · error=Connection timeout · 4861ms |

- 服务商实投复跑：提供 `SMTP_HOST/PORT/USER/PASS/FROM` 与 `SMTP_TO` 后执行 `node scripts/verify-smtp.mjs --remote`（结果追加本页「远端实投」段）。
