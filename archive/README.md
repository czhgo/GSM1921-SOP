---
title: "归档根目录说明"
type: index
role: "[工程师]+[AI]"
last_updated: "2026-12-07"
status: active
---

# 归档根目录说明

本目录只放**非日志类归档**。归档件不承担现行规范效力，规范正文回到 `content/03`、`content/04`、`content/05` 对应权威文件。

| 子目录 | 放什么 | 不放什么 |
|---|---|---|
| `about/` | 已隔离的“关于”页设计稿与实现（2026-12-03 批次 699 起，`D-950`） | 现行页面、导航入口 |
| `design/` | 已落地的设计论证档案（原 `content/04_web_design/evolution/archive/`） | 现行设计规范（回 `content/04_web_design/design-system/`） |
| `plans/` | 已完成批次计划（原 `.trae/documents/`，本地文件转入库） | 待执行计划（仍放 `.trae/documents/`） |

## 唯一例外：历史日志

历史执行 / 决策日志**仍在 `.ctx/logs/archive/`**，不搬入本目录。原因：

1. `.ctx` 是 provenance（历史原文）的既定存放处，`H26` 与多个守卫按该路径读取；
2. 历史日志正文不可改写（`H26.1`），搬移会产生大量死链；
3. 本目录只负责“设计 / 计划 / 页面”归档，不接管日志。

## 相关规则

- `CLAUDE.md H26.1 / H26.3`
- `content/03_doc_system/DOC_MAP.md` 目录表
- `server/test/doc-lifecycle-guard.test.mjs`（目录结构断言）
