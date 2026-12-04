---
title: "nightly 片 1 本机实跑（2026-12-04）"
type: evidence
role: "[工程师]+[AI]"
last_updated: 2026-12-04
status: active
---

# nightly 片 1 本机实跑（批次 698）

## 运行口径

- 命令：`cd server; $env:DISABLE_PASSWORD_CHECK='1'; $env:DEMO_READONLY='0'; $env:SWEEP_SHARD='1'; node run-suite.mjs`
- 片 1 覆盖工作台：`secretary`（`server/test/sweep-shard.mjs::SHARD_PAGES[1]`）；非 e2e 用例每片全跑
- 库 / 上传：`%TEMP%\gsm-nightly-shard1.db` / `%TEMP%\gsm-nightly-shard1-uploads`（一次性，跑完即弃）
- 用时：**895s**（`H25` 单片上限 1200s 内）
- 边界：本机实跑只证明片 1 覆盖面；真实四片 run id 仍属外部门（需 push 后由 GitHub Actions 产出）

## 首轮红项 / 归因 / 处置

| 红项 | 归因 | 处置 |
|---|---|---|
| `link-integrity`：8 页 19 处 `modulepreload` 全部 404 | 陈旧路径：仍指 S4 前的 `components/governance/*.js` | 改到实际路径（`panels/` / `pickers/` / `views/` / `wizard/`） |
| `form-loop-sweep::S6`：7 处台账行号漂移 | 陈旧行号 | 按实测改签：`group-progress-tab` 708；`feedback-tab` 613/624/634；`archive-tab-act` 317/321；`activity-entry-widgets` 408 |
| `version-stamp::S3/S6/S7`：活动版本戳实测 2 个 | 批次 694 只把 6 个 `todo-tab` 的 shell import 改成 `20261202a`，全仓其余仍是 `20261120a` ⇒ 同一模块出现两个 URL 实例 | 6 处改回 `20261120a`（单一戳） |
| `doc-lifecycle::N2`：TIMESTAMPS 备注预算 9035 > 9000 | 本批台账 | 压缩备注 |
| `doc-lifecycle::S13`：`CLAUDE` / `EA` / `ACTIVE_CONTEXT` frontmatter 日期落后 | 本批台账 | 三份改 2026-12-04 |
| `doc-lifecycle::S14`：决策日志计数漂移 | 本批台账 | `D-827…D-952` 共 126 条，下一条 `D-953` |
| `evidence-hygiene::②`：证据未引用 / 引用缺文件 | 本批证据 | 引用补 `.ctx/` 前缀；`deploy-l02` 读数补回；本文件补齐 |
| `capability-registry` / `publicity-static-guard` / `schema-split-gate` / `scene-write-sync` / `structural-round3` / `todo-urgency` / `todo-void` 7 文件红 | 陈旧断言：S4 下沉、`D-949` 待办合卡、`D-950` About 隔离后判据未随实现改签 | 按当前单一源改签判据（不删断言、不改产品行为） |
| `server-base` 上传断言 | 环境：单文件直跑未带 `DISABLE_PASSWORD_CHECK=1` | 带 env 单跑 12/12 绿；`run-suite` 已注入该变量 |

## 红项修复后单跑复验

| 文件 | 读数 |
|---|---|
| `version-stamp` | **21/21**（S3 单戳、S6 干跑零改写、S7 发版预演全绿） |
| `link-integrity` | **5/5** |
| `form-loop-sweep`（`FORM_LOOP_TABS=通知发布` 降频，S0–S7 全跑） | **12/12**（S6 行号绿；台账 135 / 59 / 17 与基线一致） |
| `doc-lifecycle` | **54/54**（N2 / S13 / S14 / 证据双向引用全绿） |

## 结论

- 片 1 首轮红项全部归因为「陈旧路径 / 陈旧行号 / 陈旧断言 / 本批台账漂移」，无产品行为回归；逐文件单跑复验绿。
- 按 `H25`「红项先单跑定位」未重跑整片；全片复跑留给 push 前 / 夜间四片。
