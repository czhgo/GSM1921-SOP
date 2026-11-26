---
title: "文档系统管理层索引——全仓库文档系统管理的技术方法"
type: index
role: "[工程师]+[AI]"
last_updated: 2026-11-26
status: active
---

# 文档系统管理层索引——全仓库文档系统管理的技术方法

> 目录定位见 [DOC_MAP.md §五 目录作用表](DOC_MAP.md#五目录作用表2026-10-24-立)。

## 作用

本目录存放**知识类型 3：全仓库文档系统管理的技术方法**，回答「文档怎么治理、术语怎么用、导航在哪、判例怎么编号」。

## 不负责什么

- 不写支部战略、制度与 SOP 正文——归 `01_strategy/`、`02_institution/`。
- 不写前端设计、数据模型与部署规范——归 `04_web_design/`。
- 不写 AI 协作方法正文——归 `05_ai_coding/` 五个分篇。
- 不写判例正文——判例在各域 `CASES.md`，本目录只维护总索引。

## 文件清单

| 文件 | 一句话作用 | 权威源？（是/指针） |
|------|-----------|-------------------|
| [OPERATIONS_GUIDE.md](OPERATIONS_GUIDE.md) | 《运行与协作规范》：文档权威层级、术语使用规则、编码排版、日志、命名、文件角色分类（§24–§31）与分职规则（§32） | **是**——文档治理与运行标准唯一权威 |
| [TERMINOLOGY.md](TERMINOLOGY.md) | 术语表：20 条的 9 字段定义（词条 / 定义 / 层级 / 上位下位 / 并列集 / 禁用写法 / 权威文档 / 代码键 / 别名） | **是**——全仓唯一术语定义源 |
| [DOC_MAP.md](DOC_MAP.md) | 全仓库文档导航：按五类知识类型列文件、受众与目录作用表 | **是**——全仓库导航唯一权威（索引类，不复述正文） |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 架构与单一事实源：分层、仓库结构、变更流水线与单一事实源注册表（§十）、服务目录（§十一） | **是**——架构与母本子本注册的唯一权威 |
| [CASES_INDEX.md](CASES_INDEX.md) | 判例库总索引：编号、一句话、所属域、文件链接与对应规范编号 | 指针——判例正文在各域 `CASES.md` |
| [INFORMATION_COMPUTATION.md](INFORMATION_COMPUTATION.md) | 信息计算口径：页面上的计数、派生值与统计口径以谁为准 | **是**——信息计算口径唯一权威 |
| [NUMBERING_REGISTRY.md](NUMBERING_REGISTRY.md) | 编号注册表：全仓唯一分配器——命名空间总表、SD 清单、退役表、分配流水与各家族「下一号」 | **是**——编号分配与清单唯一权威（规则正文在 `OPERATIONS_GUIDE §9.6/§9.7`） |
| [SSOT_REGISTRY.md](SSOT_REGISTRY.md) | SSOT 事实登记表：同一个事实值为什么可在多处出现、出现在哪些文件、由谁对账 | **是**——事实复述准入唯一权威（原则在 `OPERATIONS_GUIDE §1.5`） |
| [STRUCTURE_TARGET.md](STRUCTURE_TARGET.md) | 结构目标 ADR：分层原则、目标目录树、迁移批次（S1–S4）与验收 / 回滚判据 | **是**——目录与文件位置的目标态唯一说明（规则正文在 `ARCHITECTURE` / `CLAUDE.md`） |
| [工作模板/经验沉淀辅助提示词.md](工作模板/经验沉淀辅助提示词.md) | 经验沉淀的辅助提示词模板（把过程材料整理成可复用结论） | 指针——模板本身不是规范 |
| `README.md` | 本层索引（回答什么问题、边界、维护规则） | 指针 → 上述正文与 DOC_MAP |

## 权威源与派生

- **权威源**：`OPERATIONS_GUIDE.md`（规范条文）、`TERMINOLOGY.md`（术语定义）、`ARCHITECTURE.md`（架构与单一事实源）、`DOC_MAP.md`（导航）、`NUMBERING_REGISTRY.md`（编号分配）、`SSOT_REGISTRY.md`（事实复述准入）。
- **派生/索引**：本 README 与 `CASES_INDEX.md` 都是索引；`DOC_MAP §二` 的文件总览从各层正文派生，不反向定义正文。
- **跨目录引用**：各层 `README.md` 与本目录 `DOC_MAP` 互指；判例编号与分职规则以 `OPERATIONS_GUIDE §32` 为准。

## 知识流向

全仓文档与逐批过程（`.ctx/logs/`）→ 治理经验在 `OPERATIONS_GUIDE.md` 沉淀为规则 → 结构变化登记进 `ARCHITECTURE.md §十` → 导航更新 `DOC_MAP.md` → 判例取号登记进 `CASES_INDEX.md` 并落各域 `CASES.md`。

## 是否保留原始材料

不保留。过程原文在 `.ctx/logs/`（月度执行/决策日志），真机证据在 `.ctx/evidence/`；本目录只存规则、导航与索引。

## 维护触发器

- 新增、删除或重命名本层文件；
- 文档权威层级、分职规则或判例编号规则变更（`OPERATIONS_GUIDE`）；
- 目录结构、单一事实源或服务目录变更（`ARCHITECTURE`）；
- 任一层新增/删除文件导致 `DOC_MAP` 导航需要同步。
