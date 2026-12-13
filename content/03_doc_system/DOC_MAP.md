---
title: "全局文档导航映射"
type: governance
role: "[工程师]+[AI]"
last_updated: "2026-12-14"
version: "2.7"
status: active
related_files: [OPERATIONS_GUIDE.md, CLAUDE.md, ARCHITECTURE.md, .ctx/REVIEW_QUEUE.md, .ctx/ENGINEERING_ASSESSMENT.md, content/insights/README.md]
---

# 文档导航映射

> **本文档为导航图**：按 5 类知识类型组织，标注每个文件的受众。
> **权威层级定义**（5 类知识类型、裁决规则）见 [OPERATIONS_GUIDE.md §1.1](OPERATIONS_GUIDE.md#11-文档权威层级5-类知识类型)。
> **母本子本关系注册表**见 [ARCHITECTURE.md §十](ARCHITECTURE.md#十单一事实源注册表与权威源治理)。
> 三者关系：§1.1 定义层级 → DOC_MAP 标注层级 → ARCHITECTURE §十 注册关系。
> **受众：** [工程师]+[AI]

---

## §〇.1 常读文件职能速查（2026-09-17 立）

> **本表是什么**：**常读文件**（每次会话必读 / 每次开工必扫 / 每次收尾必核者）**各自唯一要回答的那一个问题**。规范见 [OPERATIONS_GUIDE.md §5.1](OPERATIONS_GUIDE.md)。每份文件头下都有一段**完整职能声明**（含「不回答什么 + 去向」与「谁什么时候读」），本表只是**索引**。
> **为什么单列**：审查一处改动该写进哪个文件、或某句话该不该留在某文件时，**先看本表**——「一文件一职能」的纪律在这里一眼可核。

| 常读文件 | 回答什么问题（唯一职责） | 读的时机 | 读取策略 |
|---|---|---|---|
| `CLAUDE.md` | AI 每次开工**必须遵守什么**（甲部 Harness / 乙部执行 / 丙部待裁；甲部按热 / 温 / 冷三层组织，温层含触发式任务表） | 每次会话 | **active** |
| `.ctx/ACTIVE_CONTEXT.md` | **现在该知道什么 / 下一步做什么**（active 投影；≤300 行 / 30KB） | 每次会话 | **active** |
| `content/05_ai_coding/CONTEXT_MANAGEMENT.md` | 上下文怎么管、防失忆怎么做 | 每次会话 | **active** |
| `.ctx/ACTIVE_RULINGS.md` | **某条现行口径到哪找**（规则索引，正文在 content） | 需要分域裁定 | on-demand |
| `.ctx/REVIEW_QUEUE.md` | **哪些评议与裁定还没闭环** | 每批开工前必扫 | on-demand |
| `.ctx/ENGINEERING_ASSESSMENT.md` | 现在工程化到几成、**下一步该改哪里** | 定「下一批做什么」前 | on-demand |
| `.ctx/SNAPSHOT.md` | **这个系统现在长什么样** | 新会话开局 / 换人接手 | on-demand |
| `.ctx/TIMESTAMPS.md` | 各文件**何时动过** + 周期性任务到期没 | 批次收尾核对 / M2 任务 | on-demand |
| `.ctx/logs/YYYY-MM-EXECUTION_LOG.md` | **当时到底做了什么**（不可变时间胶囊；**已闭环评议项与逐批沿革的唯一归处**） | 追溯成因、复核授权 | on-demand |
| `README.md` / `docs/MEMBERS_GUIDE.md` | 系统是什么、怎么用（产品入口 / 成员使用视角） | 首次接触 / 对外说明 | on-demand |
| `README-server.md` | **后端契约版**：字段 / 接口 / 限制（行号锚定，正文冻结；新版另立批次） | 对接后端 / 查字段与接口 | on-demand |
| `docs/README.md` | **前端实现索引**：页面、目录、权威源与维护触发器 | 找前端代码 / 改页面 | on-demand |
| `CONTRIBUTING.md` | **开发、测试、发版**的唯一入口（含原 docs/README 工程段） | 开始开发 / 提交前 | on-demand |
| `CHANGELOG.md` | **用户可见变更**（Keep a Changelog；发版前维护） | 发版前 / 看变了什么 | on-demand |

**文件命名规则**：`README.md` 只做目录入口；`AGENTS.md` 只允许既有 6 份；`CHANGELOG.md` / `CONTRIBUTING.md` / `CLAUDE.md` 只在根目录；`README-server.md` 是唯一登记在册的根级 README 变体（行号锚定）；其他 `README-*` 变体不再新增，确有版本化需求时先在本表登记。

> ⚠ **本表 2026-09-17 才立，此前不存在**——所以四份 `.ctx` 文件的职能声明此前**无处可指**。本表的建立与那四份声明**同批**完成（否则就是**死指针**：声明写着「见 DOC_MAP 职能列」而那一列并不存在）。

---

## §〇 文件角色分类

本仓库文件按三类角色标记：`[用户]` / `[工程师]` / `[AI]`，支持复合标记（如 `[用户]+[AI]`）。

定义见 [OPERATIONS_GUIDE.md §24 三分类定义](./OPERATIONS_GUIDE.md)。

**废弃概念**：`[人]`/`[人机]` 已于 2026-07-11 废弃，详见 OPERATIONS_GUIDE.md §24。

---

## 一、快速导航（按受众）

| 受众 | 入口文件 | 说明 |
|------|---------|------|
| [用户] | `README.md`（根目录） | 项目门面，一句话说清是什么 |
| [工程师]+[AI] | `content/03_doc_system/ARCHITECTURE.md` | 架构与单一事实源，技术全景 |
| [工程师]+[AI] | `CLAUDE.md`（根目录） | Harness（甲乙丙三部）、AI 执行依据 |
| [用户]+[AI] | `content/01_strategy/SECRETARY_DIRECTIVES.md` | 党支书工作交接文档（项目顶级战略文档） |

---

## 二、文件总览（按 5 类知识类型）

> **层级定义见 [OPERATIONS_GUIDE.md §1.1](OPERATIONS_GUIDE.md#11-文档权威层级5-类知识类型)**：5 类知识类型（战略/制度/文档系统/网站设计/AI coding）。
> 知识类型之间互补，互不覆盖；冲突裁决以母本优先于衍生为原则。

### 知识类型 1：支部发展和管理的战略（content/01_strategy/）

> 回答"支部为什么存在、根本目标、战略路线"。

| 文件 | 受众 | 内容 | 被引用方 |
|------|------|------|---------|
| `content/01_strategy/SECRETARY_DIRECTIVES.md` | [用户]+[AI] | 党支书工作交接文档（项目顶级战略文档，元命题 + 战略路线级 + 制度设计级论断） | CLAUDE.md H90/H100 |
| `content/01_strategy/DEVELOPMENT_PATH.md` | [用户]+[AI] | 发展路径（从入党申请人到正式党员的完整叙事） | SECRETARY_DIRECTIVES.md |
| `content/01_strategy/README.md` | [工程师]+[AI] | 战略层目录索引 | — |
| `content/01_strategy/references/合规文件/` | [用户] | 党章、党支部工作规范、党员教育管理条例等（T1 制度原文） | content/02_institution/sop/（母本溯源） |
| `content/01_strategy/references/历史会议材料/` | [用户] | 历次党小组会议记录、支委工作手册等存档 | 无（历史档案） |
| `content/01_strategy/references/建设探索/` | [用户]+[AI] | 党建工作知识特点与优化路径等建设探索 | — |

### 知识类型 2：支部发展和管理的制度（content/02_institution/）

> 回答"组织架构、分工、SOP"；内部区分制度设计文件与方法指引 SOP 文件（合并参考）。

| 文件 | 受众 | 内容 | 被引用方 |
|------|------|------|---------|
| `content/02_institution/COMMISSIONER_DUTY_FRAMEWORK.md` | [用户]+[AI] | 支部组织与委员体系（支部组织形态 + 委员系统设计 + 工作组与专班、授权关系链 + §G 扁平化设计〔组织者 / 深度参与者〕+ §审批流程规范；2026-09-26 原 `FLAT_ORGANIZATION_DESIGN.md` 全文并入 §G） | SECRETARY_DIRECTIVES.md |
| `content/02_institution/SYSTEM_ROLE_PERMISSION.md` | [工程师]+[AI] | 系统角色权限矩阵（角色键全表 9a0 + 权限矩阵/授权链〔历史称赋权链〕，代码键级权威；§9a.1 党委内容写权与支部采用权〔D-858〕；2026-09-05 自 `ROLE_CLASSIFICATION.md` §九 迁出——该文件已于 2026-09-26 批次 202 并入 [OPERATIONS_GUIDE.md](./OPERATIONS_GUIDE.md) §24–§31） | ARCHITECTURE.md §十一、DATA_MODEL.md、COMMISSIONER_DUTY_FRAMEWORK.md |
| `content/02_institution/sop/INDEX.md` | [用户]+[AI] | SOP 导航目录 | ARCHITECTURE.md |
| `content/02_institution/sop/常见工作场景快速指南.md` | [用户]+[AI] | 快速使用指南 | INDEX |
| `content/02_institution/sop/支委与党小组定人定责定岗说明.md` | [用户]+[AI] | 职责分工文档 | INDEX |
| `content/02_institution/sop/宣传委员工作流程指南.md` | [用户]+[AI] | 宣传委员 SOP | INDEX |
| `content/02_institution/sop/组织委员工作流程指南.md` | [用户]+[AI] | 组织委员 SOP | INDEX |
| `content/02_institution/sop/纪检委员工作流程指南.md` | [用户]+[AI] | 纪检委员 SOP | INDEX |
| `content/02_institution/sop/党小组组长工作手册.md` | [用户]+[AI] | 党小组组长专用操作指南 | INDEX |
| `content/02_institution/README.md` | [工程师]+[AI] | 制度层目录索引 | — |

### 知识类型 3：全仓库文档系统管理的技术方法（content/03_doc_system/）

> 回答"文档怎么治理、术语怎么用、运行标准"。

| 文件 | 受众 | 内容 | 被引用方 |
|------|------|------|---------|
| `content/03_doc_system/OPERATIONS_GUIDE.md` | [工程师]+[AI] | **《运行与协作规范》**（§1–§14 文档规范类：权威层级 §1、术语 §2、文档关系 §3、文件角色 §4、YAML §5、编码 §6、排版 §7、有机性 §8、编号 §9、日志 §10、反论 §11、命名 §12、面向用户表述 §13、角色操作 §14 ＋ §15–§18 流程机制类 ＋ §19–§23 使用规范类〔术语使用规则/AI 展开/Emoji/决策记录/词典〕 ＋ §24–§31 文件角色分类体系；**2026-09-26 批次 202 四份合一并迁入 `02_institution/ROLE_CLASSIFICATION`**：原 `PROCESS_GUIDE` / `USAGE_POLICY` / `ROLE_CLASSIFICATION` 已并入并删除） | CLAUDE.md（H40/H60/H70/H90 指针）、全仓库 |
| `content/03_doc_system/TERMINOLOGY.md` | [工程师]+[AI] | **术语表（全仓唯一术语定义源）**：首批 18 条的词条 / 定义 / 层级 / 上位下位 / 允许并列集 / 禁用写法 / 权威文档 / 代码键 / 合法别名；`OPERATIONS_GUIDE §19` 与 `sop/INDEX.md` 只留指针 | OPERATIONS_GUIDE.md §2/§19、ARCHITECTURE.md、DESIGN_SYSTEM.md |
| `content/03_doc_system/DOC_MAP.md` | [工程师]+[AI] | 本文档：全局导航中心 | 所有文件 |
| `content/03_doc_system/NUMBERING_REGISTRY.md` | [工程师]+[AI] | **编号注册表（全仓唯一分配器）**：SD / CASE / H / D / B / L 的命名空间、清单与「下一号」＋分配流水；SD 旧号→新号全量映射；**规则正文在 `OPERATIONS_GUIDE §9.6/§9.7`**；机检 `numbering-audit.mjs`（并入 `doc-consistency::S22`） | 各部门编号使用方（`DS_0*`、`CASES.md`、`GUARD_INVENTORY.md`、`CLAUDE.md`） |
| `content/03_doc_system/SSOT_REGISTRY.md` | [工程师]+[AI] | **SSOT 事实登记表**：哪条事实可以在多处出现、出现在哪、由谁对账；允许重复的唯一条件＝「有对账守卫 ∧ 已登记」；机检 `ssot-audit.mjs`（并入 `doc-consistency::S23`）；原则见 `OPERATIONS_GUIDE §1.5` | 写计数 / 枚举 / 阈值的文档作者、台账维护者 |
| `content/03_doc_system/ARCHITECTURE.md` | [工程师]+[AI] | 架构与单一事实源（分层架构、仓库结构、数据模型、变更流水线 + 单一事实源注册表 + 统一服务目录） | README.md（架构图引用） |
| `content/03_doc_system/工作模板/经验沉淀辅助提示词.md` | [用户]+[AI] | 经验沉淀辅助提示词模板 | content/04_web_design/module/SOP_WEBSITE_GUIDE.md |
| `content/03_doc_system/README.md` | [工程师]+[AI] | 文档系统管理层目录索引 | — |
| `content/03_doc_system/CASES_INDEX.md` | [工程师]+[AI] | 判例总索引（各域 `CASES.md` 的入口，不承担规范效力） | 各域 `CASES.md` |
| `content/03_doc_system/INFORMATION_COMPUTATION.md` | [工程师]+[AI] | 信息计算口径（页面上的计数 / 派生值怎么算、以谁为准） | `DESIGN_SYSTEM.md`、各工作台服务 |

### 知识类型 4：网站系统的设计想法（content/04_web_design/）

> 回答"网站功能与视觉设计"。

| 文件 | 受众 | 内容 | 被引用方 |
|------|------|------|---------|
| `content/04_web_design/data/DATA_MODEL.md` | [工程师]+[AI] | 数据模型与数据流（数据权威：§2.x 静态模型 20 类字段定义 + §写入数据验证 + 待办/通知派生 + 归档扩展字段；§1.x·§3.x·§4.x 数据流：数据架构总览 + 参与者数据流 + 前端数据流：状态管理/持久化/数据源边界/DataAdapter/写穿透） | SECRETARY_DIRECTIVES.md、ARCHITECTURE.md、CLAUDE.md |
| `content/04_web_design/design-system/DESIGN_SYSTEM.md` | [工程师]+[AI] | 设计系统父索引（§零 阅读指南 / §一 设计哲学 / 编目索引：六编分工 ＋ 我要找什么 → 去哪一编） | 六编 `DS_01`…`DS_06`、`docs/src/styles.css`、`docs/src/components/*` |
| `content/04_web_design/design-system/DS_01_COLOR_AND_THEME.md` | [工程师]+[AI] | 第一编 色彩与主题（§二 色彩系统：四层色板 / 色盘 / 主题色板 / 颜色四问；§七 深色模式） | `docs/src/styles.css`、`docs/src/core/domain/constants.js` |
| `content/04_web_design/design-system/DS_02_TYPE_AND_SIZE.md` | [工程师]+[AI] | 第二编 排版与尺寸（§三 排版系统：字体 / 字号 / 字重 / 行高 / 文本档位；§3.4 栅格与容器档 P4） | `docs/src/styles.css` |
| `content/04_web_design/design-system/DS_03_COMPONENTS.md` | [工程师]+[AI] | 第三编 组件（§四 组件规范：按钮 / 卡片 / 输入 / 导航 / 数据展示 / 间距 / 浮窗 / 筛选；§4.29–§4.30；§十二 组件层执行口径 SD-101…SD-605（六段），SD-509…SD-511 见 DS_06） | `docs/src/styles.css`、`docs/src/components/*` |
| `content/04_web_design/design-system/DS_04_INTERACTION_AND_RESPONSIVE.md` | [工程师]+[AI] | 第四编 交互与响应式（§五 交互反馈：动效 / 反馈模式 / 焦点总则 §5.8；§六 响应式：断点 / 布局适配 / 窄屏） | `docs/src/styles.css`、`docs/src/components/*` |
| `content/04_web_design/design-system/DS_05_MAP_AND_REFERENCE.md` | [工程师]+[AI] | 第五编 地图与速查（§八 设计资产 / §九 快速参考 / §十 点击落点映射含 §10.7 承载面唯一性 / §十一 边界与引用） | `docs/src/core/session/cross-page-state.js`（buildURL 统一出口） |
| `content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md` | [工程师]+[AI] | 第六编 布局与密度（§一 设计原则 / §二 SD-509 页签密度 · SD-510 筛选条两行 · SD-511 建议输入无系统图标 / §三 判定流程 / §四 边界 / §五 审计映射） | `server/test/style-baseline.mjs::TAB_BLOCK_BASELINE`、`filter-row::S14–S15`、`field-shell-guard::R4–R5`、`server/scripts/audit/audit-tabs.mjs` |
| `content/04_web_design/module/AGENDA_AND_REFERENCE_DESIGN.md` | [工程师]+[AI] | 会议议程与资料查询联动设计（会前草案关联/会后少重复录入/单一数据源） | —（草案·待实施 2026-08-31） |
| `content/04_web_design/module/MODULE_UI_DESIGN.md`（已落地 2026-09-03） | [工程师]+[AI] | 模块界面设计（合并原 PAFFAIRS_UI/CALENDAR：「党建」Tab 分组+日历功能，已落地、设计论证档案） | docs/src/components/record/calendar.js |
| `archive/design/ROLE_PERMISSION_DESIGN.md`（已落地 2026-09-03） | [工程师]+[AI] | 权限功能合一收敛设计（角色权限四处分散声明 → 单一事实源 ROLE_KEYS + 派生；S1~S10 已验收达成、设计论证档案） | 权威源 SYSTEM_ROLE_PERMISSION.md §9a0/§9b/§9c + 代码 ROLE_KEYS |
| `content/04_web_design/module/SOP_WEBSITE_GUIDE.md` | [工程师]+[AI] | SOP 系统优化与同步指南 | CLAUDE.md H30.2 |
| `content/04_web_design/deploy/DEPLOYMENT_GUIDE.md` | [工程师]+[AI] | 部署与对外对接（系统形态速览 + 四条落地路径与决策矩阵 + 学校/党校对接总叙事与决策矩阵 + 认证与登录门控 + 微信协同与小程序 + 北大党校与智慧党建对接） | DATA_MODEL.md、SYSTEM_ROLE_PERMISSION.md、DESIGN_SYSTEM.md、ARCHITECTURE.md |
| `content/04_web_design/evolution/ARCHITECTURE_EVOLUTION.md` | [工程师]+[AI] | 架构演进（2026-09-03 精简：组件化落地评估历史结论 + §八 拖拽编排远期愿景 + §九 性能与交付形态 + §十 多支部同实例与党委内容域〔Phase 1–4，开关保持关闭〕；评估承接见 .ctx/ENGINEERING_ASSESSMENT.md「工程化评估与改造行动线」） | .ctx/ENGINEERING_ASSESSMENT.md、DATA_MODEL.md、SOP_WEBSITE_GUIDE.md |
| `content/04_web_design/evolution/OBJECT_MODEL_AND_COMMITTEE_FLOW.md` | [工程师]+[AI] | 对象模型与支委会议事流（`D-866` 已裁、未实现：三层挂靠判据、党小组组长权限矩阵、上会回执状态机、URL 无后缀方案） | DATA_MODEL.md、SYSTEM_ROLE_PERMISSION.md、COMMISSIONER_DUTY_FRAMEWORK.md |
| `.ctx/ENGINEERING_ASSESSMENT.md`（2026-09-08 自 content/04_web_design/evolution 迁入 .ctx/；2026-09-09 更名自 MODULARIZATION_ASSESSMENT；逐批沿革由月度日志承接） | [工程师]+[AI] | 工程化评估与改造行动线——**回答「当前风险在哪里、下一步先改什么」**：业务与数据正确性、安全与权限、最小三成本体验、架构复杂度与变更成本、测试与发布质量、运行/部署/跨组织复用六维评分；**不设综合均分**，阻断风险单列。各维证据、残项和行动顺序以本文为准。 | ARCHITECTURE_EVOLUTION.md、CLAUDE.md、content/insights/README.md |
| `.ctx/REVIEW_QUEUE.md`（2026-09-17 收敛：已闭环项迁入月度日志，本体只留未闭环；此前**未登记于本表**，2026-09-17 补登） | [工程师]+[AI] | 支书评议队列——**回答「哪些评议与裁定还没闭环」**：待裁 / 待登记 / 进行中 / 待落地事项 + W4 专项评议循环承接区（全局评估总表 / 评议方法总索引 / 附录 ①–⑪） | CLAUDE.md H60/H60.6、各批次执行日志 |
| `content/04_web_design/contracts/WORKFLOW_BLOCK_CONTRACT.md` | [工程师]+[AI] | 契约类：L3 工作流块封装契约 v1.1（块差异化三维度 + 契约总则 + manifest 字段定义；2026-09-03 定稿） | docs/src/workflow/blocks/*、server/test/block-*（契约源） |
| `content/04_web_design/contracts/PARTY_COMMITTEE_DESIGN.md` | [工程师]+[AI] | 契约类：院系党委后台设计定案（支部多实例两级治理：P1 支部实例+台账 / P2 支书任命 / P3 支部上报+下发；§5.2 院级内容作者与下发链路 / §5.3 公开与审计；支书逐段批准） | docs/src/capabilities/party-committee-workspace.js |
| `content/04_web_design/contracts/README.md` | [工程师]+[AI] | 契约类载体入口：契约定义、状态词（active / approved-by-secretary / landed）、变更规则、守卫映射 | `contract-doc-guard`、各契约文件 |
| `content/04_web_design/module/PUBLIC_ENTRANCE.md`（approved-by-secretary） | [工程师]+[AI] | 学院党委公共门厅：未登录入口显示范围、登录后读面、公开权限与审计边界（V-11 裁 D-858） | docs/index.html、docs/src/entries/pages/main-entry.js、SYSTEM_ROLE_PERMISSION.md §9a.1 |
| `archive/design/BRANCH_WORK_MAP.md`（已落地 2026-09-04） | [工程师]+[AI] | L4 支部工作地图设计稿 v2.1（平铺模块清单 + 按人双视图，已落地、设计论证档案；支书 2026-09-03 放行编码） | docs/src/entries/tabs/secretary/work-map-tab.js + workforce-panel.js（server/test/work-map.test.mjs） |
| `archive/design/DESIGN_METHODOLOGY.md` | [工程师]+[AI] | 设计理念与方法论承接（设计论证与方法档案：系统/工作台/前端实现方法论与判例、打卡化底线、叙述性人读方法论；2026-09-04 承接自 insights [4] 标签小节，出处注记保留） | DESIGN_SYSTEM.md（论证档案去向）；规范权威源 = DESIGN_SYSTEM / DATA_MODEL / SOP_WEBSITE_GUIDE |
| `content/04_web_design/README.md` | [工程师]+[AI] | 网站设计层目录索引 | — |
| `content/04_web_design/PRODUCT_IA.md` | [工程师]+[AI] | **派生索引**：逐台逐页签的组 / 渲染入口 / 一句话职责 / 主对象 / 主操作 / 新落点（当前 46）；不承担规范、禁止手改 | `docs/src/capabilities/*`、`docs/src/core/domain/function-catalog.js` |
| `content/04_web_design/AGENTS.md` | [工程师]+[AI] | 04 目录协作说明：进入本目录前读什么、改什么、禁什么、怎么验 | — |
| `content/04_web_design/data/DATA_SEED_CONTRACT.md` | [工程师]+[AI] | 种子契约（哪些字段归种子、哪些归运行时；drift 修复边界） | `server/seed.js`、`docs/src/data/seed/seed-manifest.js` |
| `content/04_web_design/design-system/CASES.md` | [工程师]+[AI] | 设计域判例（不产生规范效力，规范回六编；文末含三份迁移登记） | `DESIGN_SYSTEM.md` 编目索引 |
| `content/04_web_design/deploy/SERVER_DEPLOY_MANUAL.md` | [工程师]+[AI] | 服务端部署手册（安装、更新、备份恢复的操作层步骤） | `deploy/*.sh`、`deploy/*.mjs` |

### 知识类型 5：网站系统的 AI coding 技术方法（content/05_ai_coding/）

> 回答"AI 编码的经验教训与陷阱"。

| 文件 | 受众 | 内容 | 被引用方 |
|------|------|------|---------|
| `content/05_ai_coding/README.md` | [工程师]+[AI] | AI 协作方法论层目录索引（层索引表 + 分流来源声明；2026-09-04 原 19 条总篇拆分为 5 分篇） | CLAUDE.md H90 |
| `content/05_ai_coding/FILE_OPERATION_RULES.md` | [工程师]+[AI] | 文件操作纪律分篇（持久化/临时文件/工具选择/版本参数/连续编辑/沙箱脚本 + 删除三铁律/架构迁移四步/仓库卫生；原 KNOWN §1/§3/§6/§13/§14/§18 + insights §2.3/§5.1/§5.11；read_strategy: on-demand） | CLAUDE.md H90 |
| `content/05_ai_coding/TEST_AND_VERIFICATION.md` | [工程师]+[AI] | 测试验证纪律分篇（Subagent 虚假确认/同一套数据盲区/受限视觉三件套/版本分裂/e2e 写穿 + 模拟数据一致性/人工检查写法/修复前 Grep 定位/排序覆盖下拉/兜底模式/CSS 注释陷阱/**承载形态守卫〔浮窗/筛选/承载面〕**；原 KNOWN §11/§12/§15/§16/§17/§19 + insights §4.12.2/§5.10/§6.17/§6.25/§6.26/§6.29；read_strategy: on-demand） | DATA_CONSISTENCY_CHECKLIST.md（配套手册） |
| `content/05_ai_coding/DOCUMENT_GOVERNANCE.md` | [工程师]+[AI] | 文档治理与一改具改分篇（一改具改执行/分层体系冲突/遗漏场景 + 命名/SSOT/单一表达/历史不可变/文件归置/工具隔离/文件夹治理/阶段适应性/spec 全流程/治理审计/全仓验证/被否决残留；原 KNOWN §2/§7/§10 + insights §1.1/§1.2/§1.3/§3.6/§4.8/§4.18/§5.2-§5.4/§5.9/§6.4/§6.15/§6.27；read_strategy: on-demand） | OPERATIONS_GUIDE.md §1.4 |
| `content/05_ai_coding/CONTEXT_MANAGEMENT.md` | [工程师]+[AI] | 上下文管理与防失忆分篇（上下文丢失/制度推断/对话总结虚假 + 减负/只留当前/决策三分/看板归档/交接协议/核心原则三分层/上下文工程/轮值推定/丙部触发 + 支书裁决落活层闭环规则；原 KNOWN §4/§8/§9 + insights §2.1/§2.2/§2.5/§2.6/§3.1/§3.2/§3.3/§6.1/§6.5/§6.11；**read_strategy: active**） | CLAUDE.md H90 + H26 |
| `content/05_ai_coding/REVIEW_AND_EXPRESSION.md` | [工程师]+[AI] | 评议与表达纪律分篇（沉淀位置 + 内容归属/沉淀闭环/复盘理念/提级机制/Skill 检验/正反两面论/反论审核/尺度三分类/消歧写法/总分并列/打破重组/孤段落/叙述表达/零补丁/讲解三层/AI 概括层级/T3 行话；原 KNOWN §5 + insights §1.6/§3.4/§3.7/§4.5/§4.6/§4.7/§4.8/§4.12.6/§4.15/§5.10/§6.2/§6.18/§7.1-§7.5；read_strategy: on-demand） | insights/ |
| `content/05_ai_coding/PARALLEL_SKILL_AUDIT.md` | [工程师]+[AI] | 多代理独立审查操作手册（H21 详版：提示词模板 / 输出 schema / 汇总模板 / 决策记录 / 反模式 / 四轮路线图；§11 批判性 IA 审查；§12 全局性审查五问与触发清单 / 判例登记；**§13 三阶段 UI 专项与三道门禁**；read_strategy: on-demand） | CLAUDE.md H21、`DESIGN_SYSTEM.md` §4.27/§4.28/§10.7 |
| `content/05_ai_coding/DATA_CONSISTENCY_CHECKLIST.md` | [工程师]+[AI] | 数据同源一致性校验手册（工程质检流程，按数据类别逐步检查；机器检查+人工检查分工；2026-09-04 自 04 evolution 迁入，AI 方法论归 05） | DATA_MODEL.md、ARCHITECTURE.md |
| `content/05_ai_coding/GUARD_INVENTORY.md` | [工程师]+[AI] | 守卫清单与断言台账（按域分组；新增 / 合并 / 归并候选的唯一登记处） | `server/test/**`、`server/package.json` |
| `content/05_ai_coding/TAB_AUDIT_PLAYBOOK.md` | [工程师]+[AI] | 页签审计手册（五维检查表 / P0–P2 / 例外口径 / 怎么跑 / 怎么加检查与页签 / 报告字段） | `server/scripts/audit/audit-tabs.mjs`、`server/scripts/audit/*`、DS_06 §五 |
| `content/05_ai_coding/UI_REVIEW_CHECKLIST.md` | [工程师]+[AI] | 温层 UI 审查清单（按 8 组任务组织；每条带判据 + DS 节 / SD 编号 + 何时读；read_strategy: on-demand） | CLAUDE.md H40.2、DS_03 / DS_06 |
| `content/05_ai_coding/REVIEW_QUESTION_SET.md` | [工程师]+[AI] | 审查问题集（Q-01…Q-22 布尔判据与审查方法，每轮开工逐条回答） | `QUESTION_HIT_MATRIX.md` |
| `content/05_ai_coding/QUESTION_HIT_MATRIX.md` | [工程师]+[AI] | 问题集命中矩阵（spec × 问题的命中记录，派生不承担规范） | `REVIEW_QUESTION_SET.md` |
| `content/05_ai_coding/CASES.md` | [工程师]+[AI] | AI 协作域判例（不产生规范效力，规范回五个分篇） | 五个分篇 |
| `content/05_ai_coding/AGENTS.md` | [工程师]+[AI] | 05 目录协作说明：分层裁决（不写规范判据）、验证命令与常见坑 | — |

### 跨多类：经验沉淀（content/insights/）

> insights 面向人类读者，负责把跨域经验讲清、把学习路径连起来；其中的解释性文章不取代 03/04/05 的规范权威源。2026-09-04 的工程方法论分流仍是规范与判例的归属依据；新的全栈实践文章是学习入口与经验串讲，详见 [content/insights/README.md](../insights/README.md)。

| 文件 | 受众 | 内容 | 被引用方 |
|------|------|------|---------|
| `content/insights/README.md` | [用户]+[工程师] | 前后端、数据库、权限、测试、部署、架构和 AI 协作的学习入口；指向权威规范与经验文 | DOC_MAP、content/03_doc_system/、content/04_web_design/、content/05_ai_coding/ |
| `content/insights/党支部管理与实务经验沉淀.md` | [用户]+[AI] | 经验沉淀（组织性/管理事服务人、条块二元结构、支委角色设计、活动分类体系、专班） | AI（经验提炼） |
| `content/insights/工程与AI协作的全栈实践.md` | [用户]+[工程师] | 面向人的全栈工程方法：业务路径、数据权威源、权限、测试、运行及 AI 协作；含**经验各得其所（原则/方法/判例/解释四去向）**与**全局性审查优先于角落补丁**；规范细节回链 03/04/05 权威源 | insights/README.md、.ctx/ENGINEERING_ASSESSMENT.md |

### 跨多类：根目录 + 审计底座 + 实现层

| 文件 | 受众 | 内容 | 被引用方 |
|------|------|------|---------|
| `CLAUDE.md`（根目录） | [工程师]+[AI] | Harness（甲乙丙三部）、执行路线图、AI 协作规则、授权机制 | ARCHITECTURE.md §十、README |
| `README.md`（根目录） | [用户] | 项目门面，一句话说清是什么 | — |
| `.ctx/TIMESTAMPS.md` | [工程师] | 文件时间戳注册表（含周期性任务追踪表） | CLAUDE.md |
| `.ctx/SNAPSHOT.md` | [AI] | 系统快照、AI 快速同步入口（审计追溯层） | ARCHITECTURE.md、CLAUDE.md |
| `.ctx/REVIEW_QUEUE.md` | [工程师]+[AI] | 评议队列（未闭环事项与评议规则） | CLAUDE.md H60/H60.6 |
| `.ctx/ACTIVE_RULINGS.md` | [工程师]+[AI] | 现行有效裁定速查（权威源为月度决策日志） | CLAUDE.md H26 |
| `.ctx/ENGINEERING_ASSESSMENT.md` | [工程师]+[AI] | 工程化评估与改造行动线 | CLAUDE.md、DOC_MAP §二 |
| `.ctx/logs/YYYY-MM-EXECUTION_LOG.md` | [工程师] | 月度执行日志 | ARCHITECTURE.md、CLAUDE.md |
| `.ctx/logs/DECISION_LOG.md` | [工程师] | 决策日志 | ARCHITECTURE.md、CLAUDE.md |
| `.ctx/logs/archive/YYYY-MM/` | [工程师]+[AI] | 一次性审计原文与已完成轮次报告归档 | CLAUDE.md H26.3 |
| `.ctx/evidence/YYYY-MM-DD/` | [工程师]+[AI] | 真机截图与读数证据 | 执行日志对应条目 |
| `docs/src/*` | [工程师] | 代码实现（workflow/services/entries/core/components/styles） | ARCHITECTURE.md |
| `docs/help.html` | [用户] | 系统帮助与操作说明；章节阅读、全文搜索、按角色/任务进入 | Help 章节正文、FUNCTION_CATALOG、docs/src/components/sections/help-navigation.js |

> **归档规则（`.ctx` 顶层准入）**：`.ctx` 顶层只列白名单 **10 项**——`logs/`、`evidence/`、`TIMESTAMPS.md`、`SNAPSHOT.md`、`REVIEW_QUEUE.md`、`ACTIVE_RULINGS.md`、`ENGINEERING_ASSESSMENT.md`、`ACTIVE_CONTEXT.md`、`README.md`、`AGENTS.md`。一次性审计报告 / 脚本生成产物在结论沉淀后移入 `.ctx/logs/archive/YYYY-MM/`，不得在顶层新增；准入与三去向见 `CLAUDE.md H26.3`。

---

## 三、content 分层治理方法

### 3.1 content/ 梳理方法论（原 insights §5.6 并入）

> **确立日期**：2026-09-04（insights 分流归位）。原 §5.6 写于 content/ 旧目录结构时代（design/、governance/、sop/、insights/ 四目录），现按现行结构转写——design/ ≈ 04_web_design/（网站设计想法）、governance/ ≈ 03_doc_system/（文档系统治理）、sop/ = 02_institution/sop/（制度操作流程）。

大规模文件夹梳理采用「5 维度审查 + 分批执行 + 精简合并」相结合。

**5 维度审查清单**：

1. **层级归位**：文件是否放在与其知识类型匹配的目录（对照 §二 5 类知识类型）
2. **术语合规**：是否符合 [OPERATIONS_GUIDE.md §19](OPERATIONS_GUIDE.md) 当前定义，是否含废弃术语
3. **写作风格**：是否避免生硬排比、程式化格式，是否有人话表述
4. **版块裁剪**：是否含越界内容——实施路径/时限表/检查清单/表单 → 02_institution/sop/；代码块/伪代码 → 删除（设计文档不是代码仓库）；AI 编码方法论 → 05_ai_coding/；通用方法论沉淀 → insights/
5. **一致性**：文件间交叉引用是否断裂，是否有 `../../../` 等破损路径

**分批流程**（按依赖顺序，先改上层再改下层，避免下游文件引用尚未稳定的上游路径）：04_web_design/ + 03_doc_system/（设计理念与治理规范）→ 01_strategy/ → 02_institution/（含 sop/ 操作流程）→ insights/ + 05_ai_coding/（经验沉淀与方法论）。

**精简合并策略**：合并时仅合并核心独有章节，重叠章节以链接替代——控制合并后文件长度，避免「合并即变大」；合并前判断文件定位：若文件内部存在主题分裂（如"当前打桩实现"与"未来系统设计"），应拆分为两个独立文件而非强行合并。

**为什么不是"逐文件审查"？** 逐文件审查缺乏全局视角，无法发现跨文件的一致性问题（引用断裂、术语未同步）；5 维度审查以"维度"为单位扫描整个目录，能系统性发现同类问题。

**为什么不是"一次性全部改"？** content/ 各知识类型目录存在依赖——上游路径变更后下游引用都要跟着改；同时全改会使一改具改的搜索范围爆炸、遗漏概率上升。分批执行让每批完成后形成稳定基线，下一批基于稳定基线工作。

**为什么合并时只合并核心独有章节？** 全量合并导致文件膨胀（两个 200 行文件合并为一个 400 行文件，违背"精简"初衷）；重叠章节以链接替代，既消除内容重复，又控制文件长度。

**生效条件**：适用于 content/ 目录下文件数量超过 10 个、或文件平均行数超过 300 行的大规模梳理场景；小规模调整（单文件修订、单个新增）不需要启动此流程。

### 3.2 2026-09-04 insights 分流来源声明（原 insights §7.6 并入）

> **确立日期**：2026-09-04 | **拆分维度**：知识类型（T127 insights 拆分操作经验）

insights 单文件膨胀后（10+ 章 / 1000+ 行），按**知识类型**拆分为多个文件（§二「跨多类：经验沉淀」）：

- **文件 1（content/insights/党支部管理与实务经验沉淀.md）**：党支部管理与实务 + 共识性组织智慧——面向"管理事，服务人"叙事
- **文件 2（content/insights/工程演进与设计方法论.md）**：工程演进 + 设计方法论 + 架构迁移方法论 + 共识性组织智慧——面向 AI-driven 仓库工作流

**2026-09-04 二次分流（工程方法论 → 各知识类型权威文件）**：文件 2 中属仓库级系统治理规范与制度判例的章节，按知识类型归并至既有权威文件——03_doc_system/（PROCESS_GUIDE、USAGE_POLICY、DOC_MAP、ARCHITECTURE.md §十、OPERATIONS_GUIDE；**2026-09-26 批次 202 起 `PROCESS_GUIDE` / `USAGE_POLICY` 已并入 `OPERATIONS_GUIDE.md` 的 §15–§18 / §19–§23**）与 02_institution/（COMMISSIONER_DUTY_FRAMEWORK）承接各自同题章节，并入文本均保留出处注「（原 insights §N）」，去重融合、不产生双份；源文件已删除（2026-09-04，承接声明见 [content/insights/README.md](../insights/README.md)）。

**拆分条件**（什么条件下用知识类型拆分）：① 单文件已膨胀到 10+ 章或 1000+ 行——跨主题切换上下文成本已高于拆分成本；② 知识类型存在明确的理论边界——同一类知识的内部细分不构成拆分依据；③ 拆分后每个文件都能独立承载完整的知识子体系。

**拆分粒度的边界**：以"文件能独立承载完整知识子体系"为界——共识性组织智慧横跨"管理事"与"AI-driven"两类工作，须在两文件中都存在；面向同一叙事、强耦合的知识（管理事类；工程演进/设计方法论/架构迁移类）不继续细分——拆分会切断耦合、增加跨文件引用成本。

**操作要点**：拆分前完成知识类型分类 + 母本子本关系梳理；拆分后按一改具改同步（`CLAUDE.md H30.1`），并核验双文件内容无重叠、章节编号连续。

---

## 四、按任务分类的快速入口

| 我想做什么 | 先读哪里 | 再读哪里 |
|-----------|---------|---------|
| 了解项目全貌 | README.md | content/03_doc_system/ARCHITECTURE.md |
| 查看待办任务 | CLAUDE.md 乙部（具体执行事项） | .ctx/logs/DECISION_LOG.md |
| 查 SOP 流程 | content/02_institution/sop/INDEX.md | 对应功能委员 SOP |
| 使用 Skill 工作流 | content/05_ai_coding/README.md | 对应 Skill 定义 |
| 提交改进反馈 | content/04_web_design/module/SOP_WEBSITE_GUIDE.md §E | content/02_institution/sop/对应文件 |
| 了解角色分类体系 | content/03_doc_system/OPERATIONS_GUIDE.md §24–§31 | （含可扩展性评估 §30） |
| 了解系统角色权限矩阵 | content/02_institution/SYSTEM_ROLE_PERMISSION.md | （角色键全表 §9a0 + 权限矩阵 §9b/§9c + 赋权链 §9e；双轨见 §9f） |
| 查看设计系统规范 | content/04_web_design/design-system/DESIGN_SYSTEM.md | docs/src/styles.css |
| 了解 Emoji 使用规范 | content/03_doc_system/OPERATIONS_GUIDE.md §21 | CLAUDE.md 钩稽矩阵 |
| 查看日历功能规划（设计论证档案） | content/04_web_design/module/MODULE_UI_DESIGN.md（已落地 2026-09-03） | docs/src/components/record/calendar.js |
| 查看品牌标签设计 | content/04_web_design/data/DATA_MODEL.md | CLAUDE.md |
| 查官方合规 | content/01_strategy/references/合规文件/ | content/02_institution/sop/溯源 |
| 查看执行日志 | .ctx/logs/EXECUTION_LOG_INDEX.md | 对应月份日志 |
| 查看 SOP 系统优化 | content/04_web_design/module/SOP_WEBSITE_GUIDE.md | content/02_institution/sop/对应 SOP |
| 了解支委系统设计 | content/02_institution/COMMISSIONER_DUTY_FRAMEWORK.md | content/04_web_design/module/MODULE_UI_DESIGN.md（已落地 2026-09-03） |
| 了解登录系统设计前置 | content/04_web_design/data/DATA_MODEL.md §3.4（已实现登录态：AuthStore/账号体系/存储键） | content/04_web_design/deploy/DEPLOYMENT_GUIDE.md §四（登录场景模型与门控） |
| 查看服务清单与权限矩阵 | content/03_doc_system/ARCHITECTURE.md §十一 | content/02_institution/SYSTEM_ROLE_PERMISSION.md（系统角色权限矩阵） |
| 运行/编写测试 | [server/README.md](../../server/README.md) 测试说明 | CLAUDE.md H25（AI 必知测试命令） |
| 理解架构变更 | content/03_doc_system/ARCHITECTURE.md §八 | content/03_doc_system/ARCHITECTURE.md §十 |
| 了解三类文件角色规范 | content/03_doc_system/OPERATIONS_GUIDE.md §14 | content/03_doc_system/OPERATIONS_GUIDE.md §24–§31 |
| 查看文档权威层级 | content/03_doc_system/OPERATIONS_GUIDE.md §1.1 | 本文档 §二 |
| 查看母本子本关系 | content/03_doc_system/ARCHITECTURE.md §十 | content/03_doc_system/OPERATIONS_GUIDE.md §1.1 |
| 查看支书重要论断 | content/01_strategy/SECRETARY_DIRECTIVES.md | CLAUDE.md H90 |

---

## 五、目录作用表（2026-10-24 立）

> **本表回答什么**：一个目录**为什么存在、有没有自己的 README、权威源在哪、是否保留原始材料**。
> **不回答什么**：规范条文与判例正文——分职规则见 [OPERATIONS_GUIDE.md §32](OPERATIONS_GUIDE.md#32-文档分职与判例编号2026-10-24-立)；判例见 [CASES_INDEX.md](CASES_INDEX.md)。
> **AGENTS 列口径（2026-10-24 批次 509 更新）**：全仓现有 6 份 `AGENTS.md`（`docs/src` / `server` / `server/test` / `content/04_web_design` / `content/05_ai_coding` / `.ctx`），用于「进入该目录前读什么、改什么、禁什么、怎么验」；根 `CLAUDE.md` 仍承担全局纪律。其余目录记「无」。

| 路径 | 作用一句话 | README 是否已有 | AGENTS | 权威源 | 是否保留原始材料 |
|---|---|---|---|---|---|
| `content/` | 五类知识类型的权威源总目录（01–05 ＋ insights） | 有（`content/README.md`） | 无 | 本文件 §二 ＋ 各层 README | 是（`01_strategy/references/` 存原文） |
| `content/01_strategy/` | 支部战略、支书论断与发展路径 | 有 | 无 | `SECRETARY_DIRECTIVES.md` / `DEVELOPMENT_PATH.md` | 是（`references/` 存合规与会议原文） |
| `content/01_strategy/references/` | 合规文件、历史会议材料、建设探索原文存档 | 有 | 无 | 原文本身（T1 制度原文） | 是（只存不改） |
| `content/02_institution/` | 支部组织、角色权限、SOP 与制度判例 | 有 | 无 | `SYSTEM_ROLE_PERMISSION.md` / `COMMISSIONER_DUTY_FRAMEWORK.md` / `sop/INDEX.md`；判例 `CASES.md` | 否 |
| `content/02_institution/sop/` | 各委员与党小组组长的操作流程 | 有 | 无 | `sop/*.md` 本身（母本） | 否 |
| `content/03_doc_system/` | 文档治理、运行规范、导航与判例总索引 | 有 | 无 | `OPERATIONS_GUIDE.md`（§32 分职与编号）/ `ARCHITECTURE.md` / 本文件 / `CASES_INDEX.md` | 否 |
| `content/03_doc_system/工作模板/` | 经验沉淀辅助提示词模板 | 无 | 无 | 模板本身（不是规范） | 否 |
| `content/04_web_design/contracts/` | 实现须遵守的结构 / 版本 / 兼容 / 验收契约 | 有 | 无 | `contracts/README.md` ＋ 各契约文件 | 否 |
| `archive/` | 非日志归档根：设计档案 / 已完成计划 / 关于页实现 | 有（`archive/README.md`） | 无 | 归档原文；规范回 `content/03–05` | 是（只存不改） |
| `archive/design/` | 已落地的设计档案（只读） | 无 | 无 | 归档原文 | 是（只存不改） |
| `archive/plans/` | 已完成批次计划（原 `.trae/documents/`） | 无 | 无 | 归档原文 | 是（只存不改） |
| `archive/about/` | 已隔离的“关于”页设计稿与实现（`D-950`） | 无 | 无 | 归档原文 | 是（只存不改） |
| `content/04_web_design/` | 网站设计、数据模型、部署与设计演进；含派生索引 `PRODUCT_IA.md`（页签功能地图，不承担规范） | 有 | **有** | `design-system/DESIGN_SYSTEM.md` / `data/DATA_MODEL.md` / `deploy/DEPLOYMENT_GUIDE.md` | 否 |
| `content/04_web_design/design-system/` | 设计系统正文与 design 域判例 | 有 | 无 | `DESIGN_SYSTEM.md`；判例 `CASES.md` | 否 |
| `content/04_web_design/data/` | 数据模型与数据流 | 有 | 无 | `DATA_MODEL.md` | 否 |
| `content/04_web_design/deploy/` | 部署路径、认证门控与对外对接 | 有 | 无 | `DEPLOYMENT_GUIDE.md` / `SERVER_DEPLOY_MANUAL.md` | 否 |
| `content/04_web_design/module/` | 页面与模块设计、SOP-系统联动 | 有 | 无 | `SOP_WEBSITE_GUIDE.md`；其余为论证档案 | 否 |
| `content/04_web_design/evolution/` | 架构演进、对象模型与议事流设计 | 有 | 无 | `ARCHITECTURE_EVOLUTION.md` / `OBJECT_MODEL_AND_COMMITTEE_FLOW.md` | 否 |
| `content/05_ai_coding/` | AI 协作方法论五个分篇与 ai-coding 判例 | 有 | **有** | `README.md`（索引）＋五个分篇；判例 `CASES.md` | 否 |
| `content/insights/` | 面向人的经验沉淀与学习入口 | 有 | 无 | 不承担规范；规范回 03 / 04 / 05 | 否 |
| `docs/` | 前端实现（页面、组件、服务、样式、数据适配）＋ 成员指南 `MEMBERS_GUIDE.md` | 有 | 无 | `content/04_web_design/**` ＋ `content/03_doc_system/ARCHITECTURE.md §十一` | 是（源码） |
| `docs/src/` | 前端代码：core（base / domain / boot / session / config） / data（门面 ＋ adapters / seed / mock） / services / components（governance 分 wizard / pickers / panels / views） / capabilities / entries / workflow | 无 | 无 | 设计规范在 04，代码为子本 | 是 |
| `docs/workspace/` | 八个角色工作台壳页面（七台 ＋ 支部只读视图） | 无 | 无 | `docs/src/entries/workspace/**` | 是 |
| `deploy/` | 部署、安装、体检与打包脚本 | 有 | 无 | `content/04_web_design/deploy/DEPLOYMENT_GUIDE.md` | 是（脚本与模板） |
| `server/` | 服务端 API、种子、迁移与运行脚本 | 有 | 无 | `README-server.md` / `server/README.md` | 是（服务端源码与种子） |
| `server/scripts/` | 运行脚本，按用途分 `test/`（四层 runner 与探针）/ `ops/`（启动、备份、恢复、账号、邮件）/ `data/`（导入导出与重建）/ `audit/`（页签、换轨、死码、编号、SSOT 等审计）；顶层只留 `README.md` 索引 | 有（`server/scripts/README.md`） | 无 | 各脚本头注释 ＋ `README-server.md` | 是 |
| `server/test/` | 测试与守卫（`.test.js` / `.test.mjs`） | 无（见 `server/README.md`） | 无 | `README-server.md`「测试」＋ `DATA_CONSISTENCY_CHECKLIST.md §0.2` | 是 |
| `server/routes/` | 路由装配与权限门（含 `resources/`；纯装配，≤6k 行，判定在 `services/` / `security/`） | 无 | 无 | `SYSTEM_ROLE_PERMISSION.md` ＋ `README-server.md` | 是 |
| `server/data/` | 数据原语与支部作用域（`store` / `branch-scope` / `snapshot-versions` / `workgroup-access` / `paths` / `migrations/`） | 无 | 无 | `README-server.md` | 是 |
| `server/security/` | 写门与安全判定（`gates/` / `auth-middleware` / `deputy-policy` / `write-policy-matrix`） | 无 | 无 | `README-server.md` ＋ `SYSTEM_ROLE_PERMISSION.md` | 是 |
| `server/services/` | 业务服务（core / activity / governance / member / committee / branch） | 无 | 无 | `README-server.md` | 是 |
| `.ctx/` | 审计底座：日志、证据、快照、评议、裁定 | 有 | **有** | `logs/*-DECISION_LOG.md`（裁定权威）/ `TIMESTAMPS.md` | 是（日志与证据原文） |
| `.ctx/logs/` | 执行日志、决策日志与归档审计 | 无 | 无 | `EXECUTION_LOG_INDEX.md` / `DECISION_LOG.md` | 是 |
| `.ctx/logs/archive/` | 已闭环的一次性审计与轮次报告 | 无 | 无 | 归档原文 | 是（只存不改） |
| `.ctx/evidence/` | 真机截图与量测读数 | 无 | 无 | 对应执行日志条目 | 是 |
| `.trae/specs/` | 临时 spec / 任务清单（**用后即删**）；已完成专项归档在 `.ctx/logs/archive/2026-10/specs/*.md` | 无 | 无 | 任务本身；结论回流 content / `.ctx` | 否（不长期保留） |

---

## 六、五类载体索引（2026-10-24 立；2026-11-08 增「契约」）

> 分职规则（五类载体各写什么、禁止什么）见 [OPERATIONS_GUIDE.md §32](OPERATIONS_GUIDE.md#32-文档分职与判例编号2026-10-24-立)。本表只给入口。

| 载体 | 入口 | 承载什么 |
|---|---|---|
| 规范 ① | [SECRETARY_DIRECTIVES.md](../01_strategy/SECRETARY_DIRECTIVES.md) | 战略与支书论断（元命题 / 战略路线级） |
| 规范 ② | [SYSTEM_ROLE_PERMISSION.md](../02_institution/SYSTEM_ROLE_PERMISSION.md) | 角色权限矩阵与制度参数（键级权威） |
| 规范 ③ | [OPERATIONS_GUIDE.md](OPERATIONS_GUIDE.md) | 文档治理、运行标准、分职与判例编号（§32） |
| 规范 ④ | [DESIGN_SYSTEM.md](../04_web_design/design-system/DESIGN_SYSTEM.md) | 前端视觉、组件与点击落点（数据侧见 [DATA_MODEL.md](../04_web_design/data/DATA_MODEL.md)） |
| 规范 ⑤ | [content/05_ai_coding/README.md](../05_ai_coding/README.md) ＋五个分篇 | AI 协作方法（分篇为规范，README 为索引） |
| 契约入口 | [contracts/README.md](../04_web_design/contracts/README.md) | 实现必须遵守的结构 / 版本 / 兼容 / 验收（`WORKFLOW_BLOCK_CONTRACT` / `PARTY_COMMITTEE_DESIGN`） |
| 判例库入口 | [CASES_INDEX.md](CASES_INDEX.md) | 全部判例的编号、一句话、所属域、文件链接、对应规范编号 |
| 索引入口 | 本文件 ＋ 各层 `README.md` | 目录作用、文件一句话、权威源指针 |
| 派生索引入口 | [PRODUCT_IA.md](../04_web_design/PRODUCT_IA.md) | 页签功能地图（由 `capabilities/*` 与 `function-catalog.js` 派生，**不承担规范、禁止手改**） |
| 过程记录入口 | [.ctx/logs/EXECUTION_LOG_INDEX.md](../../.ctx/logs/EXECUTION_LOG_INDEX.md) → 月度执行日志；[.ctx/logs/DECISION_LOG.md](../../.ctx/logs/DECISION_LOG.md) → 月度决策日志 | 当时做了什么、什么时候定了什么 |

---

## 七、重复主题的权威句位置（2026-10-27 立）

> **本表回答什么**：同一条规则在多处被复述时，**哪一句是权威、其余该指向它**。本表**只给指针、不复制条文**（`OPERATIONS_GUIDE.md`「索引不得承载条文」）。
> **用法**：写新文档引用这些主题时，引权威句所在篇名与节，不再复述一遍；清理重复表达到时以本表为锚。

| 主题 | 权威句位置 | 常见复述面（引用即可，不必重写） |
|---|---|---|
| 一改具改（改一处须全仓同步并零残留） | `CLAUDE.md H30.1` ＋ `OPERATIONS_GUIDE.md` 变更流水线节 | `05_ai_coding/DOCUMENT_GOVERNANCE.md`、`ARCHITECTURE.md`、`DOC_MAP.md`、各层 `README.md` |
| 单一源 / 唯一源（同一概念只在一处表达） | `05_ai_coding/DOCUMENT_GOVERNANCE.md` SSOT 四层与单一表达节 | `DESIGN_SYSTEM.md`（令牌）、`DATA_MODEL.md`（数据单一源清单）、`DATA_CONSISTENCY_CHECKLIST.md`、`REVIEW_QUESTION_SET.md` Q-01/Q-02 |
| 判例不产生规范效力 | `OPERATIONS_GUIDE.md` 五类载体判据节 | 各域 `CASES.md` 抬头、`CASES_INDEX.md`、各层 `README.md` |
| 索引 / README 只做索引、不承载条文 | `OPERATIONS_GUIDE.md` 索引与条文分职节 | 各层 `README.md`「不负责什么」、本文件 §六 |
| 五类知识类型定义 | `OPERATIONS_GUIDE.md` 知识类型表 | 六份 `README.md` 首段、`ARCHITECTURE.md`、本文件 §二 |
| 历史记录不可变 / 归档不改写 | `05_ai_coding/DOCUMENT_GOVERNANCE.md` 历史记录不可变节 | `DOC_MAP.md`、`OPERATIONS_GUIDE.md` 历史章 |
