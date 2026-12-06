# consolidate-ia-terms-and-components

> 原目录 `2026-10/specs/consolidate-ia-terms-and-components/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 信息架构收敛、组件契约与术语体系 Spec

## Why

支书指出四类「不自觉地设计」：① 上批探索的长期结论没有全部落进文档体系，`DATA_MODEL` 仍写着旧消息模型；② 同一折叠功能存在 `<details>` 与 `<button>` 两套实现，`button` 里嵌 `h3`、`summary` 里嵌 `span[role=heading]`；③ 62 个页签中约 20 个是同一渲染器重复注册，支书台「活动管理」把日历、查询、党小组活动、项目赋权四件事塞在一页；④ 「工作组 / 专班 / 其他组」把协作结构、业务对象、党小组三个层级并列成一排按钮，而全仓没有单一术语表。

四份独立审计（文档落地 / 组件语义 / 62 页签 IA / 术语）确认了这些问题，并给出可执行的收敛路径。支书裁定：组件按我的判断定契约；IA 全面重组 62→45；术语可新建唯一文件，但必须与 `OPERATIONS_GUIDE` 的关系用 Harness 钉死；知情查看改为「对象切换 + 独立区」。

## What Changes

- **BREAKING**：新建 `content/03_doc_system/TERMINOLOGY.md` 作为全仓唯一术语权威；`OPERATIONS_GUIDE §19`、`sop/INDEX.md` 的术语段改为指针，禁止二次定义。
- **BREAKING**：组件契约三分——折叠＝原生 `<details>/<summary>`；菜单＝`MenuButton`（`button` + `aria-expanded` + `aria-controls`）；浮窗＝`Modal`。标题永远不进入交互元素，必须是兄弟节点。
- **BREAKING**：页签 62 → 45；删除/降级的页签必须有明确新落点、深链重定向、help 同步与守卫更新。
- **BREAKING**：知情查看一级分段只放同层对象「活动工作组 / 专班工作组」；「其他党小组」独立成区，不与工作组同排。
- `DATA_MODEL` 的消息模型重写为 `kind / targetType+targetId / reads[] / archivedBy[] / archived / replyTo`，删除 `targetModule` 与全局 `read`。
- `DESIGN_SYSTEM` 同步四组页签名「总览 / 我的职责 / 协作与知情 / 制度与答复」，补 SD-37（知情查看分段）、SD-38（折叠契约）、SD-39（标题不得进入交互元素），SD-34 补「已读≠回执」三条判据。
- `content/04_web_design/PRODUCT_IA.md` 新建为派生索引（页签功能地图），由 `catalog-sync` 守卫与 `function-catalog.js` 对齐。
- 上批遗留的 `help.html` 口径漂移（分组名、默认视图、知情查看分段、活动管理页头）同批修正。

## Impact

- Affected specs：`OPERATIONS_GUIDE §19/§32`、`ARCHITECTURE`（SSOT 与页面清单）、`DESIGN_SYSTEM`（§4/§10.7/§12.15）、`DATA_MODEL §2.9/§2.19/§2.30`、`DOC_MAP`、`help.html`。
- Affected code：
  - 折叠与菜单：`docs/src/components/ui/`（新增 Disclosure/MenuButton 封装）、`docs/src/components/record/todo-tab-shell.js`、`docs/src/components/governance/work-overview.js`、`docs/src/components/dashboard/gallery.js`、`docs/src/entries/tabs/{secretary,visitor,leader}/**`
  - IA：`docs/src/capabilities/*-workspace.js`、`docs/src/core/domain/function-catalog.js`、`docs/src/entries/tabs/secretary/{calendar-tab,assign-tab,group-progress-tab}.js`、`docs/src/components/record/insight-view.js`
  - 术语：新增 `content/03_doc_system/TERMINOLOGY.md`；`docs/help.html`、`docs/src/**` 的用户可见并列标签
  - 守卫：`server/test/doc-lifecycle-guard.test.mjs`、`component-ratchet-guard.test.mjs`、`frontend-foundations-guard.test.mjs`、`catalog-sync.test.mjs`、`copy-*`、`page-title-guard`
- 环境假设：`npx skills check` 发现 18 个技能更新与若干高星 IA 技能，但 git 克隆被网络拒绝；本批以本地 `frontend-design` / `web-design-guidelines` 为准，并在日志登记该限制。

## ADDED Requirements

### Requirement: 单一术语权威
系统 SHALL 以 `content/03_doc_system/TERMINOLOGY.md` 为唯一术语定义源，每条含词条、定义、层级、上位/下位、允许并列集、禁用写法、权威文档、代码键、合法别名。

#### Scenario: 工作组与专班不得并列
- **WHEN** UI 在同一按钮组/表头/筛选行里展示「工作组」与「专班」
- **THEN** 守卫判红；合法写法只能是「活动工作组 / 专班工作组」（同属工作组，按业务对象分）或「活动 / 专班」（同属项目）

#### Scenario: 旧术语文件只留指针
- **WHEN** 打开 `OPERATIONS_GUIDE §19` 或 `sop/INDEX.md` 术语段
- **THEN** 只看到指向 `TERMINOLOGY.md` 的指针，不出现第二份词条定义；重复定义由 Harness 判红

### Requirement: 知情查看分层
系统 SHALL 用一层按钮切换「活动工作组 / 专班工作组」；「其他党小组」SHALL 作为独立区域/二级入口，不与工作组同排。

#### Scenario: 支书打开知情查看
- **WHEN** 进入「协作与知情 · 知情查看」
- **THEN** 只看到「活动工作组」「专班工作组」两枚同级按钮；「其他党小组」在独立分区，读屏可分辨三者层级

### Requirement: 折叠组件唯一
系统 SHALL 以原生 `<details>/<summary>` 承担所有「阅读型折叠」；菜单 SHALL 使用 `MenuButton`；浮窗 SHALL 使用 `Modal`。

#### Scenario: 活动查询折叠
- **WHEN** 用户打开「活动管理」
- **THEN** 查询区由 `<details>` 承担，`summary` 内只有文本/`span`，未读状态可由 `open` 属性静态读出

#### Scenario: 禁止标题进入交互元素
- **WHEN** 任一 `button` / `summary` / `role=button` 的直接内容里出现 `h1..h6` 或 `role=heading`
- **THEN** 守卫判红（标题必须是兄弟节点，用 `aria-labelledby` 关联）

### Requirement: 同一屏纵向一致
系统 SHALL 对同一页面内的分区头、折叠头、按钮、计数、说明使用同一套组件与字号档位；同类元素不得一屏多套。

#### Scenario: 活动管理单屏
- **WHEN** 审查「活动管理」首屏
- **THEN** 所有折叠头同形（同字号/同 chevron/同内边距）、所有行内动作同档、说明一律后置

### Requirement: 62 → 45 的 IA 收敛
系统 SHALL 把页签收敛到 45 个；每个被删除/降级的页签必须有新落点、深链重定向与 help 更新。

#### Scenario: 删除页签后入口仍可达
- **WHEN** 用户从旧深链或书签进入已删除页签
- **THEN** 重定向到新落点并给出可见说明，不出现空页

### Requirement: 产品 IA 派生索引
系统 SHALL 维护 `content/04_web_design/PRODUCT_IA.md`，逐台逐页签写「一句话职责 / 主对象 / 主操作 / 所属分组 / 新落点」；页签集合必须与 `function-catalog.js` 一致。

#### Scenario: 页签漂移
- **WHEN** 新增/删除页签但未更新 `PRODUCT_IA.md`
- **THEN** `catalog-sync` 判红

## MODIFIED Requirements

### Requirement: 消息对象数据模型
`DATA_MODEL §2.9` SHALL 改为消息对象：`kind`、`audience/audiencePersons`、`targetType/targetId`、`reads[]`、`archivedBy[]`、`archived`、`replyTo`、有效期派生；删除 `targetModule` 与全局 `read`。

### Requirement: 页签分组轴
`DESIGN_SYSTEM §4`、`ARCHITECTURE`、`MODULE_UI_DESIGN`、`help.html` SHALL 统一为「总览 / 我的职责 / 协作与知情 / 制度与答复」。

### Requirement: 活动管理
支书台「活动管理」SHALL 只承担活动生命周期：查询并入日历工具栏；党小组活动改为筛选并修复「新建不预置方向」；项目赋权移出（活动赋权留活动行内，专班赋权回组织台）。

### Requirement: 守卫口径
`docs-governance-guard` SHALL 增加「术语表覆盖率 / 禁止并列集 / 交互元素内无标题 / 折叠可回读」；`catalog-sync` SHALL 校验 IA 地图与页签集合；`ui-control-system-guard` SHALL 校验同一屏同类元素同组件。

## REMOVED Requirements

### Requirement: `insight-view` 的 `workgroup / taskforce / group` 同排
**Reason**：三者分属协作结构、业务对象、组织单元，不能并列。
**Migration**：改为「活动工作组 / 专班工作组」；「其他党小组」独立区。

### Requirement: 支书台「成员流动」与组织台重复注册
**Reason**：同一文件两个页签位，组织台为本位。
**Migration**：支书台删除，入口改指组织台并保留只读深链。

### Requirement: 各台独立「我的处置」页签
**Reason**：与待办同属「我的待处理」，只是对象为反馈。
**Migration**：并入待办页「我经办的反馈」组，深链 `?tab=todo&filter=dispatch` 重定向。

---

## tasks

# Tasks

> 边界：本批是**体系收敛**，不是再加一套。顺序：先把文档与术语立住，再改组件，最后动页签。
> 并行边界：Task 1（文档）与 Task 3（组件）文件不重叠，可并行；Task 2 依赖 Task 1 的术语表；Task 5 依赖 Task 1/2；Task 4 依赖 Task 3；Task 6 最后。

- [x] Task 1: 上批结论补账 + IA 索引 + 术语表骨架
  - [x] SubTask 1.1 重写 `content/04_web_design/data/DATA_MODEL.md §2.9` 为消息对象（`kind`、`audience/audiencePersons`、`targetType/targetId`、`reads[]`、`archivedBy[]`、`archived`、`replyTo`、有效期派生），删除 `targetModule` 与全局 `read`；同步 §2.19 的已读字段与待办幂等键（含收件人维度）。
  - [x] SubTask 1.2 修正四组页签名：`DESIGN_SYSTEM §4`、`ARCHITECTURE`、`MODULE_UI_DESIGN`、`help.html` 统一为「总览 / 我的职责 / 协作与知情 / 制度与答复」；同步 §10.7 承载面表增「消息」行（列表 `messages.html`、全貌 `notice.html?id=`）。
  - [x] SubTask 1.3 `DESIGN_SYSTEM §12.15` 新增 SD-37（知情查看分层）、SD-38（折叠契约）、SD-39（标题不得进入交互元素）；SD-34 补三条布尔判据：进入详情即已读、回执区不因已读隐藏、导航前不预写已读。
  - [x] SubTask 1.4 新建 `content/04_web_design/PRODUCT_IA.md`：派生索引（来源 `function-catalog.js` + `capabilities/*`），逐台逐页签写「一句话职责 / 主对象 / 主操作 / 分组 / 新落点」；`DOC_MAP §二/§五/§六` 与 `content/04_web_design/README.md` 登记「派生索引，不承担规范，禁止手改」。
  - [x] SubTask 1.5 新建 `content/03_doc_system/TERMINOLOGY.md` 骨架：词条 / 定义 / 层级 / 上位下位 / 允许并列集 / 禁用写法 / 权威文档 / 代码键 / 合法别名；首批收录活动、专班、项目、工作组、活动工作组、专班工作组、党小组、组织者、深度参与者、分工、考察、能力包、模块、流程块、产出块、授权、报名、会议。`OPERATIONS_GUIDE §19` 与 `sop/INDEX.md` 术语段改为指针。

- [x] Task 2: 术语对照 Harness
  - [x] SubTask 2.1 `docs-governance-guard` 增 H-T1「并列组层级一致」：解析 `insight-view` 分段与各台 `views`，同一容器标签的术语层级必须全同；`{workgroup,taskforce,group}` 判红，`{activity,taskforce}` 合法。
  - [x] SubTask 2.2 H-T2「页签名覆盖段集合」：页签 label 必须覆盖其内部分段对象；「专班动态」含工作组段判红。
  - [x] SubTask 2.3 H-T3「结构性标签登记」：tab label / 分段 label / `<th>` / facet label / option 文本必须命中术语表（首轮存量收基线，新增即红）；排除人名、编号、动态拼接、长句正文。
  - [x] SubTask 2.4 H-T4「废弃写法零残留」：`项目组`、`协作组`、`活动项目赋权`、`专班负责人`、`会议活动` 全仓 grep=0（否定句与判例正文豁免）；基线只降不升。
  - [x] SubTask 2.5 关系钉死：守卫同时断言 `TERMINOLOGY.md` 存在、`OPERATIONS_GUIDE §19` 只含指针、`sop/INDEX.md` 只含指针；重复定义（同一词条在别处出现定义句）判红。

- [x] Task 3: 组件契约与横向迁移
  - [x] SubTask 3.1 新增 `components/ui/disclosure.js`（`details/summary` 封装：标题兄弟节点、`aria-labelledby`、统一 chevron、`toggle` 钩子）与 `components/ui/menu-button.js`（`aria-haspopup/menu`、`aria-expanded`、`aria-controls`、Esc/焦点归还）；`Modal` 沿用现有 `modal.js`。
  - [x] SubTask 3.2 修 4 处标题嵌套：`secretary/calendar-tab.js:311`（button>h3）、`work-overview.js:539`（summary>h3）、`todo-tab-shell.js:387`（summary>role=heading）、`gallery.js:126`（role=button>h3）——标题移到兄弟节点。
  - [x] SubTask 3.3 4 个 `div` 伪开关升级为原生 button/summary：`visitor/review-tab.js:131`、`leader/review-tab.js:101`、`secretary/group-progress-tab.js:606`、`leader/write-tab.js:732`；保证 Tab 可达。
  - [x] SubTask 3.4 24 个无 ARIA 的 class/data 折叠：阅读型改 `Disclosure`，动作型改 `MenuButton`；删除重复的 `_xxxOpen` 模块变量与手写 chevron。
  - [x] SubTask 3.5 `ui-control-system-guard` 增「交互元素内无 `h1..h6`/`role=heading`」「折叠状态可静态回读（`open` 或 `aria-expanded`）」「同一文件同类折叠只用一种原语」。

- [x] Task 4: 同屏纵向一致
  - [x] SubTask 4.1 选三屏做样板：支书「活动管理」、支书「知情查看」、支书「支部分工」。逐屏列出分区头/折叠头/按钮/计数/说明的组件与字号，统一到同一套。
  - [x] SubTask 4.2 活动管理：所有折叠头同形（同字号/同 chevron/同内边距）、行内动作同档、说明后置；统计条拆掉「党小组组长」这个组织域指标。
  - [x] SubTask 4.3 写一份「一屏元素清单」进 `PRODUCT_IA.md` 的样板节（只作检查清单，不写规范条文），并把可机检项（同文件只用一种折叠原语、同屏标题档位）交给 Task 5/6 的守卫。

- [x] Task 5: IA 62 → 45
  - [x] SubTask 5.1 先落目标地图（`PRODUCT_IA.md` 附录）：62 → 45，逐条写「删除/降级 / 新落点 / 深链重定向 / help 段落」。任何删除必须三件齐备才允许动代码。
  - [x] SubTask 5.2 活动管理收敛：查询并入日历工具栏（删 `#query-toggle/#query-collapsible` 与 `bindQueryToggle/renderQueryPanel`）；党小组活动改筛选；修「+ 新建党小组活动 不预置 `direction:'bottom-up'`」；深链 `?apage=` 迁移。
  - [x] SubTask 5.3 赋权归位：专班赋权回组织台「专班管理」；活动赋权留活动行内/详情；支书活动管理删 `#cal-activity-auth-host`；同步 `#tf-auth-panel` 待办深链与 `secretary-assign-project-auth` 流程。
  - [x] SubTask 5.4 知情查看：支书删除页签（入口改工作概况卡）；组长「其他党小组」并入组员进展；成员「专班动态」并入项目分工；`insight-view` 分段改「活动工作组 / 专班工作组」。
  - [x] SubTask 5.5 其余降级（按 62→45 名单）：支书成员流动收口组织台；四台活动日历降为工作概况入口；五台「我的处置」并入待办「我经办的反馈」组；宣传任务并入项目看板；组长考察管理降为组员进展页内动作；成员思想汇报/我的考察/我的复盘合并为「我的成长」（三个子区）。
  - [x] SubTask 5.6 每删一个页签同步：`function-catalog.js`、`PRODUCT_IA.md`、`help.html`、`doc-consistency` 页签计数、`page-sweep`、深链重定向与 e2e 选择器。

- [x] Task 6: 守卫、日志与验证
  - [x] SubTask 6.1 守卫以扩展为主：`catalog-sync` 校验 IA 地图与页签集合；`docs-governance-guard` 承载 Task 2 的四条术语断言与 Task 3 的标题/折叠断言；`page-title-guard` 增「标题不得在交互元素内」。新增守卫文件 ≤1。
  - [x] SubTask 6.2 判例：`CASES.md` 增 CASE-DESIGN-017（工作组/专班并列）、018（button>h3）、019（62 页签重复注册）；`CASES_INDEX` 同步。
  - [x] SubTask 6.3 sample-diff：把支书 4 条反馈逐条写「样本 / AI 假设 / 人类意图 / 泛化规则 / 守卫」，落判例库与执行日志。
  - [x] SubTask 6.4 验证三通道：定向（术语/组件/IA/doc）→ `npm run test:daily` → `SWEEP_SHARD=all`；版本戳 bump；中文提交（不 push）。

# Task Dependencies

- Task 2 依赖 Task 1.5 的术语表；Task 5 依赖 Task 1.4 的 IA 地图与 Task 2 的命名裁决。
- Task 4 依赖 Task 3 的 Disclosure/MenuButton；Task 3 可与 Task 1/2 并行（文件不重叠）。
- Task 5.1 的目标地图未落盘前，禁止改 `capabilities/*`。
- Task 6 最后写，避免与 Task 2/3/5 的断言重复。

## 附：62 → 45 目标名单（基线，Task 5.1 可微调，但总数必须 45）

| 台 | 删除/降级 | 新落点 | 台内变化 |
|---|---|---|---:|
| 支书 12 | 知情查看 | 工作概况页内卡 | 11 |
| 支书 12 | 成员流动 | 组织台「成员流动」 | 10 |
| 组织 10 | 活动日历 | 工作概况入口 | 9 |
| 组织 10 | 我的处置 | 待办「我经办的反馈」 | 8 |
| 宣传 8 | 活动日历 | 工作概况入口 | 7 |
| 宣传 8 | 我的处置 | 待办「我经办的反馈」 | 6 |
| 宣传 8 | 宣传任务（并入项目看板） | 项目看板泳道「宣传任务」 | 5 |
| 纪检 8 | 活动日历 | 工作概况入口 | 7 |
| 纪检 8 | 我的处置 | 待办「我经办的反馈」 | 6 |
| 组长 10 | 活动日历 | 工作概况入口 | 9 |
| 组长 10 | 我的处置 | 待办「我经办的反馈」 | 8 |
| 组长 10 | 知情查看 | 组员进展「其他党小组」区 | 7 |
| 组长 10 | 考察管理 | 组员进展页内「上传考察」 | 6 |
| 成员 11 | 我的处置 | 待办「我经办的反馈」 | 10 |
| 成员 11 | 专班动态 | 项目分工「专班」区 | 9 |
| 成员 11 | 思想汇报 + 我的考察 + 我的复盘 | 合并为「我的成长」三子区（−2） | 7 |
| 党委 3 | — | — | 3 |
| **合计** | **−17** | | **45** |

---

## checklist

# Checklist

## 文档落地（对应支书第 1 条）

- [x] `DATA_MODEL §2.9` 与现行实现一致：`kind` / `targetType+targetId` / `reads[]` / `archivedBy[]` / `archived` / `replyTo`；全文无 `targetModule` 与全局 `read` 残留
- [x] `DATA_MODEL §2.19` 的已读字段与待办幂等键（含 `role/personId`）与代码一致
- [x] 四组页签名在 `DESIGN_SYSTEM` / `ARCHITECTURE` / `MODULE_UI_DESIGN` / `help.html` 全部为「总览 / 我的职责 / 协作与知情 / 制度与答复」，无旧名残留
- [x] `DESIGN_SYSTEM §10.7` 承载面表含「消息」行（列表 `messages.html`、全貌 `notice.html?id=`）
- [x] SD-37 / SD-38 / SD-39 存在，且每条都有守卫或人工检查点；SD-34 含「已读≠回执」三条判据
- [x] `PRODUCT_IA.md` 存在，页签集合与 `function-catalog.js` 完全一致，且 `DOC_MAP` / `04 README` 登记为派生索引
- [x] `help.html` 的分组名、默认视图、知情查看分段、活动管理页头四处漂移已修正

## 术语体系（对应支书第 4 条）

- [x] `TERMINOLOGY.md` 是唯一术语定义源；每条含 9 字段（词条/定义/层级/上位下位/允许并列集/禁用写法/权威文档/代码键/合法别名）
- [x] 首批 18 个词条齐备：活动、专班、项目、工作组、活动工作组、专班工作组、党小组、组织者、深度参与者、分工、考察、能力包、模块、流程块、产出块、授权、报名、会议
- [x] `OPERATIONS_GUIDE §19` 与 `sop/INDEX.md` 术语段只含指针，不含第二份定义
- [x] H-T1 并列组层级一致：`{workgroup,taskforce,group}` 判红，`{activity,taskforce}` 与 `{workgroup(activity),workgroup(taskforce)}` 合法
- [x] H-T2 页签名覆盖段集合：「专班动态」含工作组段判红
- [x] H-T3 结构性标签登记：tab/分段/表头/facet/option 中文名词命中术语表；存量收基线，新增即红
- [x] H-T4 废弃写法零残留：`项目组`、`协作组`、`活动项目赋权`、`专班负责人`、`会议活动` grep=0（否定句/判例豁免）
- [x] 四条 Harness 均能故障注入报红（手工改一处验证），不是空转

## 组件契约（对应支书第 2 条）

- [x] `Disclosure`（details/summary）与 `MenuButton`（button+aria-expanded+aria-controls）组件存在并被调用
- [x] 交互元素内标题为 0：`button` / `summary` / `role=button` 内无 `h1..h6` 与 `role=heading`
- [x] 4 处标题嵌套已修：活动查询、work-overview「我已处理」、待答复与未读通知、活动风采卡
- [x] 4 个 `div` 伪开关全部升级为原生可聚焦控件：成员复盘、组长复盘、组内复盘、动态高级筛选
- [x] 所有阅读型折叠状态可静态回读（`open`）；所有菜单有 `aria-expanded` + `aria-controls`
- [x] 同一文件同类折叠只用一种原语（守卫可判）
- [x] 菜单、折叠、浮窗三类各有唯一实现，不再出现「同一动作 button 与 summary 各写一套」

## 同屏一致（对应支书第 2、4 条）

- [x] 三个样板屏（活动管理 / 知情查看 / 支部分工）的折叠头同字号、同 chevron、同内边距
- [x] 三屏的分区头、行内动作、计数、说明各自只有一档样式
- [x] 说明文字一律后置；同一句 ≥15 字不在同屏出现两次
- [x] 活动管理统计条不再混入「党小组组长」这个组织域指标

## IA 62 → 45（对应支书第 3 条）

- [x] 页签总数精确为 **45**（`function-catalog.js`、`PRODUCT_IA.md`、`help.html`、`doc-consistency` 四处一致）
- [x] 活动管理：查询并入日历工具栏；无 `#query-toggle` / `#query-collapsible`；「新建党小组活动」预置 `direction:'bottom-up'`
- [x] 赋权：活动管理无 `#cal-activity-auth-host`；专班赋权在组织台；`#tf-auth-panel` 深链有重定向
- [x] 知情查看：一级只出现「活动工作组 / 专班工作组」；「其他党小组」独立区；支书/组长/成员三处无同层混排
- [x] 5 台「我的处置」已并入待办「我经办的反馈」，旧深链重定向且有可见说明
- [x] 成员「我的成长」含思想汇报 / 我的考察 / 我的复盘三个子区，旧深链可达
- [x] 每个删除页签都满足三件齐备：新落点 + 深链重定向 + help 更新
- [x] 无空页、无死入口（page-sweep / link-integrity 全绿）

## 守卫与文档

- [x] 新增守卫文件 ≤1；其余为扩展
- [x] `catalog-sync` 能因 IA 地图与页签集合不一致而红
- [x] `page-title-guard` 能因标题进入交互元素而红
- [x] `docs-governance-guard` 承载术语四条与折叠断言，且非空转
- [x] `CASES.md` 增 CASE-DESIGN-017/018/019；`CASES_INDEX` 同步
- [x] sample-diff 五列（样本 / AI 假设 / 人类意图 / 泛化规则 / 守卫）已写入判例库与执行日志
- [x] 技能更新限制已如实登记（18 个更新、网络克隆失败），未把旧版技能当最新

## 验证

- [x] 定向守卫全绿（术语 / 组件 / IA / doc / link / page-sweep）
- [x] `npm run test:daily` 全绿
- [x] `SWEEP_SHARD=all` 三通道 0 失败，墙钟 ≤1200s
- [x] 版本戳 bump；中文提交（不 push）
