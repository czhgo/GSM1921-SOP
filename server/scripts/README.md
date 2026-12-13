---
title: "server/scripts — 运行脚本索引"
type: index
role: "[工程师]+[AI]"
last_updated: "2026-12-13"
status: active
---

# server/scripts — 运行脚本索引

> **准入**：本目录只放「可执行入口」。顶层只允许 `README.md` ＋ `test/` / `ops/` / `data/` / `audit/` 四组（守卫 `doc-lifecycle-guard::A9`）；新增脚本必须进四组之一，并在本表登记一行。
> **命令**：一律从 `server/` 起跑 —— `cd server && node scripts/<group>/<name>.mjs`；`server/package.json` 的 npm scripts 已指向新路径。

| 组 | 职责 | 入口 |
|---|---|---|
| `test/` | 测试四层 runner、改动面选跑、探针与验收台 | `run-daily.mjs` · `run-guards.mjs` · `run-precommit.mjs` · `run-smoke.mjs` · `run-changed.mjs` · `run-coverage.mjs` · `tier-runner.mjs` · `with-env.mjs` · `test-full-safe.mjs` · `probe-stage.mjs` · `harness-run.mjs` · `acceptance-server.mjs` |
| `ops/` | 服务启停、备份恢复、账号与邮件 | `start-review.mjs` · `ensure-service.mjs` · `backup.mjs`（＋ `backup.ps1` / `backup-daily.ps1`） · `restore.mjs` · `restore-drill.mjs` · `cleanup.mjs` · `set-password.mjs` · `readonly-smoke.mjs` · `verify-smtp.mjs` · `smtp-sink.mjs` |
| `data/` | 数据导入导出、演示库重建、存量迁移 | `import-all.mjs` · `import-branch.mjs` · `export-all.mjs` · `rebuild-demo.mjs` · `migrate-notice-audience.mjs` |
| `audit/` | 页签审计、换轨体检、死码 / 编号 / SSOT / 文案机检（含审计实现件如 `catalog.mjs` / `checks-*.mjs`） | `audit-tabs.mjs` · `preflight-cutover.mjs` · `check-batch-commits.mjs` · `dead-code-audit.mjs` · `copy-parens-audit.mjs` · `case-guard-coverage.mjs` · `ia-inventory.mjs` · `numbering-audit.mjs`（＋ `numbering-fingerprint.json`） · `ssot-audit.mjs` · `probe-scale.mjs` · `schema-split-readiness.mjs` · `touch-target-audit.mjs` |

> 备份 / 恢复口径与定时任务见 `server/README.md`「备份与恢复」；四层测试的判据与预算见 `server/test-tier-registry.mjs` 与 `CLAUDE.md H25`。
