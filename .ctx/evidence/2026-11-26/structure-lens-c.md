---
title: "结构审查 lens C：文档与治理对账"
type: audit_evidence
role: "[AI]"
date: "2026-11-26"
batch: 643
status: active
---

# 结构审查 lens C —— 文档与治理

> 只做事实取证；AI 已对 3 条做复核（见末列）。被 `content/03_doc_system/STRUCTURE_TARGET.md` 与 `D-942` 引用。

| # | 事实 | 证据 | 类型 | AI 复核 |
|---|---|---|---|---|
| C1 | `.ctx` 白名单写 7 项，实际 10 项 | `ARCHITECTURE.md:201,215` vs `CLAUDE.md H26.3`；`doc-lifecycle-guard.test.mjs:29-40` | 数值不符 | 确认；本批修 |
| C2 | 结构树 `.ctx/` 子树缺 `ACTIVE_CONTEXT.md` / `README.md` / `AGENTS.md` | `ARCHITECTURE.md:201-212` | 磁盘有文档无 | 确认；本批修 |
| C3 | `05_ai_coding/` 树列 8 项，磁盘 17 项 | `ARCHITECTURE.md:187-195` | 磁盘有文档无 | 确认；改为「清单见 05/README」指针 |
| C4 | `docs/` 根页列 13 个，磁盘 18 个；`assets/data/scripts/superpowers` 四目录未列 | `ARCHITECTURE.md:121-132` | 磁盘有文档无 | 确认；改为「18 根页，清单见 README-server §3.1」指针 |
| C5 | `03` 树缺 `CASES_INDEX` / `NUMBERING_REGISTRY` / `SSOT_REGISTRY` / `TERMINOLOGY` / `INFORMATION_COMPUTATION`；`02` 缺 `CASES.md` / `QR_ATTENDANCE_POLICY_DRAFT.md`；`04` 缺 `PRODUCT_IA.md` / `AGENTS.md`；`insights` 缺 `工程与AI协作的全栈实践.md` | `ARCHITECTURE.md:160-199` | 磁盘有文档无 | 确认；改为目录 README 指针 |
| C6 | 「`docs/workspace` 七个」实际 8 个（含 `branch-readonly.html`） | `DOC_MAP.md:308` | 数值不符 | 确认；本批修 |
| C7 | `docs/src/` 只列 5 个，实为 8 个（缺 `capabilities` / `config` / `data`） | `DOC_MAP.md:307` | 数值不符 | 确认；本批修 |
| C8 | §五 目录表缺 `04/contracts/`、`04/evolution/archive/`、`03/工作模板/` 三行 | `DOC_MAP.md:290-318` | 文档缺行 | 确认；本批补 |
| C9 | 11 份 content README 七字段全齐；5 个子目录无 README（`01/references/*3`、`03/工作模板`、`04/evolution/archive`），未进 §五 | `doc-lifecycle-guard.test.mjs:904` | 边界 | 确认；§五 标「无」 |
| C10 | CASES 总数 64（design 47 标题含 DATA-001；索引 design 46 / data 1 / inst 5 / ai 12）；「data 域归属」两套口径 | `CASES.md:545`；`NUMBERING_REGISTRY.md:222` | 口径双写 | 数值相符；归属口径在 ADR 记一句 |
| C11 | NUMBERING §一「下一号」与 §五 一致 | `NUMBERING_REGISTRY.md:25-27 vs :220-227` | 一致 | — |
| C12 | GUARD_INVENTORY 四处件数不同（68/64/65/107 文件·848 条），实际 81 文件 / 915 | `GUARD_INVENTORY.md:19,30,131,327,399` | 数值不符 | **部分误判**：§一 是历史快照，`:399` 明写「以 registry 为唯一事实源」；但 `:399` 自身数字陈旧 → 本批改为无数字指针 |
| C13 | `run-changed.mjs` 的 DOC_GUARD 仍匹配 `docs-governance` / `ctx-hygiene`（已并入 `doc-lifecycle-guard`）⇒ 改 content 时不会选中合并后的文档守卫 | `server/scripts/run-changed.mjs:32`；`doc-lifecycle-guard.test.mjs:3` | 规则缺守卫（选择器失真） | **确认，真缺陷**；本批补正则 |
| C14 | `numbering-audit` / `ssot-audit` 未在 registry 分层登记 | `NUMBERING_REGISTRY.md:41`；`test-tier-registry.mjs` 无命中 | 规则缺守卫 | **误判**：二者由 `doc-consistency::S22/S23` 在 daily 内执行，已覆盖；不另登记 |
| C15 | SSOT 匹配式会命中登记表自身、且逐行双向相等不成立 | `SSOT_REGISTRY.md:36-40` | 数值不符（可疑） | **误判**：`ssot-audit.mjs` 已排除登记表自身（脚本第 47 行）；对账按文件级集合 |

## 跨目录重复主题
- `04/data/DATA_MODEL` ↔ `05/DATA_CONSISTENCY_CHECKLIST §0.2`：前者管字段与单一源（权威），后者管质检流程；DCC 有回指。
- `ARCHITECTURE §五` ↔ `DOC_MAP §五`：都描述目录与 README 归属；**未写「谁权威」的一句话指针**（`ARCHITECTURE:15` 只把「文档导航」指给 DOC_MAP）。
- `04/DS_*` ↔ `05/UI_REVIEW_CHECKLIST`：DS 为权威，UI_REVIEW 逐行带 `DS_03 §x · SD-nnn` 指针，已合规。

## 规则—守卫对照
- `H26.3` 白名单 10 项 → `doc-lifecycle-guard.test.mjs:69-76`（真）。
- `H30` 一改具改 / 落点单一 → 仅 R6 覆盖「文档指代码」，**无「搬迁零残留」守卫**。
- `H31` 组件单一出口 → 棘轮守卫只守存量，不守出口唯一。
- `H32` 只经 adapter 门面 → `mock-import-guard` / `data-lifecycle-guard` 覆盖读口，未守「兜底不造事实」。
- `H40` 文件修改检查清单 → 纯人工流程，无守卫。

## 未覆盖
未执行 `numbering-audit` / `ssot-audit`；未读 `PRODUCT_IA` / `QR_ATTENDANCE_POLICY_DRAFT` / `INFORMATION_COMPUTATION` 正文；未核 `archive/` 与 `.trae/`。

## 证据条数
15 行发现 ＋ 3 条重复主题 ＋ 5 条规则对照；复核后：**确认 11 条、误判 2 条、部分 1 条、一致 1 条**。
