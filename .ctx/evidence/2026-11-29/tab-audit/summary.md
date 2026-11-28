---
title: "页签审计全站复跑读数（2026-11-29 · 46 页签全维度）"
type: evidence
role: "[工程师]+[AI]"
last_updated: 2026-11-29
status: active
---

# 页签审计全站复跑（2026-11-29 · 批次 652）

- 命令：`cd server; node scripts/audit-tabs.mjs --all`
- 读数：**P0 0 / P1 0 / P2 0** · exception **44**（46 页签；耗时 224.7s；维度 F/D/C/E/M 全跑）
- 超 4 块页签：**14 个**，均有 `TAB_BLOCK_BASELINE` 登记理由（`secretary.overview` 7 · `org/prop/disc/leader/visitor` 的 todo 与 overview · `prop.kanban` · `disc.attendance` · `disc.inspection`）；无未登记超限。
- 跳过项 207：均为 C2「无最小合法请求体配方 / destructive 无 CRUD 配方」，属已知边界，非违规。
- 边界：截图与 `findings.json` 当场删除（`D-905` / `H26.3a`）；本文件只留可复核读数。

用途：体验维 80 复核——**自动审计面无 P0/P1/P2 缺陷**；余项为「真人签收（外部门）」与「14 个超 4 块例外（均有登记理由）」，非可自动修的产品缺陷。
