---
title: "P-13 支部目录行内任命真机读数"
type: evidence
role: "[工程师]+[AI]"
last_updated: 2026-12-05
status: active
---

# P-13 行内任命真机读数（批次 700 · `D-954`）

- 环境：review 档 `http://127.0.0.1:3000`；党委组织员账号 `9000000001`（API 形态）。
- 页面：`/workspace/party-committee?tab=branches`。
- 脚本：Playwright（一次性，Temp，不入库）。

## 读数

| 步骤 | 读数 |
|---|---|
| 目录行操作列 | 运行中支部出现「任命」；停用支部不渲染该按钮（代码条件 `isActive`） |
| 打开任命浮窗 | `[data-branch-appoint-picker]` 就位；本支部候选 50 人 |
| 未选人直接确认 | toast「请选择新任支书」 |
| 选人 + 说明 + 确认 | 二次确认浮窗出现（`[data-nudge-confirm]`） |
| 确认后 | toast「已任命 罗文杰，任期记录已更新」 |
| 恢复原支书 | toast「已任命 储子禾，任期记录已更新」 |

## 结论

- 目录行内任命可用；写链仍为 `appointSecretary`（未复制第二套）。
- 验证后已把 br-b1 支书恢复为原账号 `2300010001`，review 库未留测试态。
- 未选人校验已登记 `form-loop-registry` 的 `pc-branch-appoint-inline`；真机闭环通过。
