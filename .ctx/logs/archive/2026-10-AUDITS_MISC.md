---
title: "2026-10 其余审计合集"
type: execution_log
role: "[工程师]+[AI]"
last_updated: "2026-10-31"
status: archived
---

# 2026-10 其余审计合集（批次 708 归档压缩）

> 原分散文件已并入本文件；正文原样保留，来源见每节标题。


---

## 原文件：2026-10-WORKBENCH_68_TAB_AUDIT_DRAFT.md

# 工作台 68 个页签结构盘点（临时讨论底稿）

> 退出条件：Round 1 triage 完成、结构结论已并入 README-server / ARCHITECTURE 后删除。

> 状态：进行中。仅保留本轮盘点证据与逐项讨论上下文；不是新的长期规范。确认后的规则归并到现有权威文档后删除本文件。
>
> 基线：隔离工作树 codex/agenda-link-voting，代码与文档基线为批次 448。当前能力注册表和 README-server §3.2 均为 68 个页签，分台数 12 / 11 / 9 / 9 / 10 / 11 / 6。旧执行日志中的“66 个”描述的是当时未完成的盘点范围，不能覆盖当前已增加的页签。

## 盘点判据

- 每个注册页签核对其角色入口、业务对象、主要读写动作、内容层级、展示载体和实际实现模块。
- 业务说明以 README-server §3.2 各行作为索引；角色与载体以 docs/src/capabilities 下的注册声明为准；具体读写链路再追到对应 entry/service/API。文档说法不等于页面已验证。
- 依 CLAUDE.md H10，以信息成本、操作成本、适应学习成本评议；按数据关系选择列表、关系矩阵、时间线、汇总等载体。
- “重复”按业务对象、任务、规则和数据源判断。角色入口可因使用路径或权限而保留；实现应复用共同组件。

## 已完成的样本校准

### 样本 1：活动日历

- 证据：支书、组织、宣传、纪检、组长五台登记独立页签，共用 docs/src/entries/tabs/shared/activity-calendar-tab.js；成员台在“活动动态”中提供列表、日历、查询视图。注册映射见七个 capabilities/*-workspace.js，说明见 README-server §3.2.1–§3.2.6。
- 支书选择：保留角色入口，共享实现。
- 归纳：评议复用时看共同能力的实现与业务职责；不能仅以入口重复认定重复建设。用户路径不同可以保留角色入口，同时共享一个实现。
- 当前结论：保留入口和实现；将成员台的嵌入视图差异列为角色路径差异。没有据此合并页签。

### 样本 2：考勤的人 × 活动关系

- 证据：attendance_rosters 冻结活动原应到名单；attendance facts 以活动 ID × 人员 ID 保存；应到集合为冻结原应到与实际到场去重并集；工作组成员不自动成为应到人。依据 D-816、DATA_MODEL.md §2.5、server/test/attendance-roster-union.test.mjs。
- 现有呈现：纪检考勤的矩阵与总表只从已有考勤记录构造。矩阵空白没有区分“不适用”与“应到但未录入”；汇总模型另有 unrecorded、coverage 和 estimate。页面 comments 仍把“按人/按活动”描述为互为转置，范围窄于完整的应到关系。
- 支书选择：按冻结名单补出未录状态。
- 归纳：关系矩阵须同时表达关系事实与适用集合。空白只有在其是否适用、是否已登记的含义明确时才可阅读；冻结名单给出活动 × 人员的适用范围，考勤事实给出范围内状态，实际到场者可扩入统计并集。
- 当前结论：后续统一实施时，将冻结应到集合纳入分析矩阵，显式显示“应到未录”，并与“未应到、缺勤、请假、到场、已补”区分；现有应到率、覆盖率口径保持。

## 全量标签映射

下表每行记录任务对象、展示/动作轮廓及代码实现入口。完整操作语义以所指 README-server §3.2 行为索引，权限和接口以实现文件及其服务端守卫为准。

### 支书 / 副支书工作台（12）

| ID / 标签 | 对象与任务、展示/动作 | 注册实现 |
|---|---|---|
| today / 今天 | 今日会务、到期项与分工；只读速览并直达处理位 | entries/tabs/today/today-tab.js |
| todo / 待办 | 跨业务待处理事项；按业务域分组并处理 | entries/tabs/secretary/todo-tab.js |
| overview / 全局概况 | 汇报、卡点、在办与待处理；书记全局概览 | entries/tabs/secretary/overview-tab.js |
| calendar / 活动管理 | 活动日历、活动创建、组内活动只读列表与项目赋权 | entries/tabs/secretary/calendar-tab.js |
| committee-meeting / 支委会 | 支委构成、会议议程与线上表态入口 | entries/tabs/secretary/committee-meeting-tab.js |
| group-progress / 党小组 | 党小组建改撤、成员归组、组长任命及组员进展 | entries/tabs/secretary/group-progress-tab.js |
| notification / 通知发布 | 通知受众、发布与催读 | entries/tabs/secretary/notification-tab.js |
| report-up / 上报党委 | 发展节点、活动报备及党委批复 | entries/tabs/secretary/report-up-tab.js |
| member-flow / 成员流动 | 流入/流出登记、对账和撤销；与组织台共用实现 | entries/tabs/org/member-flow-tab.js |
| work-map / 支部分工 | 按模块、按人、按项目查看支部分工 | entries/tabs/secretary/work-map-tab.js |
| tf-view / 知情查看 | 活动/专班只读概览与定位 | components/record/insight-view.js |
| feedback / 反馈管理 | 反馈指派、答复、关闭、隐藏、合并和终审 | entries/tabs/secretary/feedback-tab.js |

### 组织委员工作台（11）

| ID / 标签 | 对象与任务、展示/动作 | 注册实现 |
|---|---|---|
| today / 今天 | 今日事项只读速览 | entries/tabs/today/today-tab.js |
| todo / 待办 | 组织条线待处理事项 | entries/tabs/org/todo-tab.js |
| overview / 工作概况 | 汇报、卡点、在办与条线数据 | entries/tabs/org/overview-tab.js |
| calendar / 活动日历 | 全支部活动只读日历；共享同一实现 | entries/tabs/shared/activity-calendar-tab.js |
| roster / 成员名册 | 成员档案名单和基础维护 | entries/tabs/org/roster-tab.js |
| talent / 人才库 | 成员发展画像、活动参与汇总、录入考察 | entries/tabs/org/talent-tab.js |
| thought-review / 思想汇报 | 人员 × 期次汇报台账、阅读和退回 | entries/tabs/org/thought-review-tab.js |
| taskforce / 专班管理 | 工作组/专班对象、成员、任务、产出及相关授权 | entries/tabs/org/taskforce-tab.js |
| member-flow / 成员流动 | 流动登记台账；与支书台共用实现 | entries/tabs/org/member-flow-tab.js |
| tf-view / 知情查看 | 依据分工下游派生的只读专班视图 | entries/tabs/org/tf-view-tab.js |
| my-dispatch / 我的处置 | 反馈与汇报收件处理 | entries/tabs/org/my-dispatch-tab.js |

### 宣传委员工作台（9）

| ID / 标签 | 对象与任务、展示/动作 | 注册实现 |
|---|---|---|
| today / 今天 | 今日事项只读速览 | entries/tabs/today/today-tab.js |
| todo / 待办 | 宣传条线待处理事项 | entries/tabs/prop/todo-tab.js |
| overview / 工作概况 | 汇报、卡点、在办与条线数据 | entries/tabs/prop/overview-tab.js |
| calendar / 活动日历 | 全支部活动只读日历；共享同一实现 | entries/tabs/shared/activity-calendar-tab.js |
| tasks / 宣传任务 | 宣传任务台账和推进 | entries/tabs/prop/tasks-tab.js |
| kanban / 项目看板 | 活动与专班项目状态、活跃与归档视图 | entries/tabs/prop/kanban-tab.js |
| archive / 档案归档 | 活动/专班档案、宣传材料与周期报送 | entries/tabs/prop/archive-tab.js |
| tf-view / 知情查看 | 依据分工下游派生的只读活动视图 | entries/tabs/prop/tf-view-tab.js |
| my-dispatch / 我的处置 | 反馈与汇报收件处理 | entries/tabs/prop/my-dispatch-tab.js |

### 纪检委员工作台（9）

| ID / 标签 | 对象与任务、展示/动作 | 注册实现 |
|---|---|---|
| today / 今天 | 今日事项只读速览 | entries/tabs/today/today-tab.js |
| todo / 待办 | 纪检条线待处理事项 | entries/tabs/disc/todo-tab.js |
| overview / 工作概况 | 汇报、卡点、在办与条线数据 | entries/tabs/disc/overview-tab.js |
| calendar / 活动日历 | 全支部活动只读日历；共享同一实现 | entries/tabs/shared/activity-calendar-tab.js |
| attendance / 考勤管理 | 异常确认、申诉、录入、矩阵与总表；矩阵/总表在数据查看区 | entries/tabs/disc/attendance-tab.js |
| review / 复盘 | 活动/专班复盘批注、退回和确认 | entries/tabs/disc/review-tab.js |
| inspection / 考察管理 | 考察记录、确认、申诉和组织者代录 | entries/tabs/disc/inspection-tab.js |
| tf-view / 知情查看 | 依据权限派生的只读活动视图 | entries/tabs/disc/tf-view-tab.js |
| my-dispatch / 我的处置 | 反馈与汇报收件处理 | entries/tabs/disc/my-dispatch-tab.js |

### 党小组组长工作台（10）

| ID / 标签 | 对象与任务、展示/动作 | 注册实现 |
|---|---|---|
| today / 今天 | 今日事项只读速览 | entries/tabs/today/today-tab.js |
| todo / 待办 | 本组待处理事项 | entries/tabs/leader/todo-tab.js |
| overview / 工作概况 | 本组汇报、卡点、在办事项 | entries/tabs/leader/overview-tab.js |
| calendar / 活动日历 | 全支部活动只读日历；共享同一实现 | entries/tabs/shared/activity-calendar-tab.js |
| write / 本组活动 | 创建与维护本组活动及分工 | entries/tabs/leader/write-tab.js |
| attendance / 考勤管理 | 组织者上传本组/本人活动考勤 | entries/tabs/leader/attendance-tab.js |
| inspection / 考察管理 | 上传本组活动考察 | entries/tabs/leader/inspection-tab.js |
| members / 组员进展 | 本组成员履职、状态与阻塞事项 | entries/tabs/leader/members-tab.js |
| tf-view / 知情查看 | 本组可见活动及其他党小组只读情况 | entries/tabs/leader/tf-view-tab.js |
| my-dispatch / 我的处置 | 反馈与汇报收件处理 | entries/tabs/leader/my-dispatch-tab.js |

### 成员工作台（11）

| ID / 标签 | 对象与任务、展示/动作 | 注册实现 |
|---|---|---|
| today / 今天 | 本人今日事项只读速览 | entries/tabs/today/today-tab.js |
| todo / 待办 | 本人待处理事项 | entries/tabs/visitor/todo-tab.js |
| overview / 工作概况 | 本人汇报、卡点、在办聚合 | entries/tabs/visitor/overview-tab.js |
| activities / 活动动态 | 活动列表、日历、查询三视图 | entries/tabs/visitor/activities-tab.js |
| projects / 项目分工 | 本人在活动/专班中的角色、任务与完成操作 | entries/tabs/visitor/projects-tab.js |
| attendance / 考勤概况 | 本人考勤与补课入口 | entries/tabs/visitor/attendance-tab.js |
| thought-report / 思想汇报 | 本人提交并归档思想汇报 | entries/tabs/visitor/thought-report-tab.js |
| inspection / 我的考察 | 查阅本人考察与组织者上传位 | entries/tabs/visitor/inspection-tab.js |
| review / 我的复盘 | 组织者/深度参与者提交本人复盘 | entries/tabs/visitor/review-tab.js |
| tf-view / 专班动态 | 全支部专班只读概览及本人产出填报 | entries/tabs/visitor/tf-view-tab.js |
| my-dispatch / 我的处置 | 本人反馈答复 | entries/tabs/visitor/my-dispatch-tab.js |

### 党委工作台（6）

| ID / 标签 | 对象与任务、展示/动作 | 注册实现 |
|---|---|---|
| governance-overview / 治理总览 | 多支部总体状态和近期动态 | entries/tabs/party-committee/governance-overview-tab.js |
| monitor / 支部监控台账 | 多支部治理数据查询 | entries/tabs/party-committee/monitor-tab.js |
| review / 支部上报 | 支部上报事项接收、批复和反馈 | entries/tabs/party-committee/review-tab.js |
| branches / 支部管理 | 支部目录及按需配置与部署 | entries/tabs/party-committee/branches-tab.js |
| issue-review / 匿名反馈核查 | 受限查看匿名反馈提交人并留痕 | entries/tabs/party-committee/issue-review-tab.js |
| dispatch / 下发通知 | 向目标支部支委层发布党委通知 | entries/tabs/party-committee/dispatch-tab.js |

## 跨页复用与候选风险

| 能力/数据 | 当前证据 | 初步评议 |
|---|---|---|
| 今天 | 六个支部角色入口共用 today-tab.js，角色和待办导航通过 ctx 分流 | 组件复用明确；需抽样核对数据是否按角色/支部投影 |
| 活动日历 | 五个支部角色入口共用 activity-calendar-tab.js；成员台把日历放进活动动态 | 用户已选保留路径并共用实现 |
| 成员流动 | 支书、组织委员两个入口调用同一 member-flow-tab.js | 共用读写组件；需确认各入口的权责门与展示数据一致 |
| 我的处置 | 五个角色包装器共用 issue-dispatch-view.js | 同一处理机制按角色传参；需检验视图权限与后端写门一致 |
| 知情查看 | 多个角色包装器调用 insight-view.js，内容分段按角色下游派生 | 组件共用；重点核验角色下游不越权、不漏知情范围 |
| 考勤 | 考勤事实、原应到快照、预期关系和已有记录分别参与矩阵/汇总 | 数据模型正确性与视图语义需联合核验；当前矩阵空白状态待审 |
| 活动/专班成员 | activity.assignments、taskforce.members 与 workgroup_members 并存；DATA_MODEL 将前两者记为兼容镜像，workgroup_members 为标准源 | 当前是迁移兼容形态；需逐条核对创建、改派、撤权、快照恢复的同步路径，避免双写漂移。移除镜像前需单独评估迁移，不擅删字段 |
| 成员与工作组授权撤回 | 撤员 API 把成员状态置为 removed；hasWorkgroupPermission 同时要求成员有效和授权 active；撤员没有改写授权状态，前端只更新本地授权缓存 | 当前撤员后权限暂时失效；同一人重新加入会令旧 active grant 再次生效。现有 API 回归只覆盖未授权成员的移除与重加，未覆盖已有授权。需确认移除成员时是否一并撤回所有授权留痕 |

## 当前验证与边界

- 直接注册清单解析：12 / 11 / 9 / 9 / 10 / 11 / 6，共 68；README-server §3.2 各台计数一致。
- server/test/capability-registry.test.mjs + doc-consistency.test.mjs：31/31 通过。覆盖 Help 页签数、名称、旧名、分组、顺序及能力注册约束。
- server/test/page-sweep.test.mjs：尝试运行，但当前隔离环境缺少 Playwright Chromium 可执行文件；所有浏览器用例在启动 Chromium 阶段失败，不能据此判定页面代码失败。该普查内使用内存 SQLite，未写日常数据。
- 工作树内本地 UI 服务已启动在 3001，使用隔离工作树 server/data.db 的自动演示种子；未连接或修改主工作区数据库。当前浏览器自动化安全门拒绝读取回环 URL，因此后续动态页面观察由用户在已打开的本地浏览器中进行。
- 这份 68 标签映射完成结构盘点，尚不等于每个标签的深层交互、数据权限和响应式行为均已真机复核。下方用户决策样本与高风险路径审查需继续。


---

## 原文件：2026-10-WORKBENCH_INFORMATION_AUDIT.md

# 工作台信息结构复盘台账（临时讨论稿）

> 退出条件：Round 1 triage 完成、可复用结论已并入权威文档后删除；有历史价值才归档。

> 状态：证据盘点完成，候选项待用户逐项确认。本文件是临时审计台账，不是新的长期规范源；结项时只把用户确认的通用规则并入现有权威文档，再删除本文件。
> 范围：七类角色工作台全部 68 个角色专属标签；对高频、信息密集和相似模式页面做桌面深审，并抽查移动端、检查平板断点实现。检查以代码、现有设计规则和只读本地演示数据为证据；未对页面、业务数据或 API 作写操作。

## 1. 评判依据与边界

- 设计标准以 `content/04_web_design/design-system/DESIGN_SYSTEM.md` 为准：最小三成本（信息、操作、学习）、信息密度按职责空间取最小充分、同一数据可多入口但不重复造源、数据形状决定载体（§1、§4.10.1）。
- 每个标签的能力注册来自 `docs/src/capabilities/*-workspace.js`，具体数据源/动作/载体由表内对应 tab 模块实现；共享的 `today`、日历、待办与检索组件按各角色上下文派生数据，不等于独立数据副本。
- 支部日常角色的记录范围按当前登录支部；党委角色按所选支部跨支部汇总/监控。演示库目前只有 1 个支部，因此此轮确认的是界面和代码中的目标边界，未以多支部数据验证运行时隔离。
- “卡片或 div 多”本身不作为缺陷；只有职责、数据来源和业务语义都一致时才建议合并。矩阵、明细表、操作队列可能是同一事实的不同任务投影，应分别论证。

## 2. 全部标签结构清单（68）

范围说明：支部角色页面通常读取本支部成员/活动/任务；个人视图进一步限定“我/本组”；党委页读取党委与所选支部的治理数据。具体读写由对应服务端点与权限守卫决定。本表在每项列出用户任务、主要数据域、动作和视图语义；“模块”是实现入口。

### 纪检委员（9）

| 标签 | 任务、数据与动作 | 展示载体 | 模块 |
|---|---|---|---|
| 今天 | 本角色今日任务、临期事项与活动；查看后直达对应处理页 | 优先任务流＋日程 | `docs/src/entries/tabs/today/today-tab.js` |
| 待办 | 本角色待确认/复核事项；查看、处理或跳转 | 按任务来源分组的待办列表 | `docs/src/entries/tabs/disc/todo-tab.js` |
| 工作概况 | 考勤、考察、复盘与处置汇总；查看异常与进展 | 少量指标＋趋势/状态列表 | `docs/src/entries/tabs/disc/overview-tab.js` |
| 活动日历 | 本支部可见活动及时间；只读查询、打开活动 | 日历与活动列表 | `docs/src/entries/tabs/shared/activity-calendar-tab.js` |
| 考勤管理 | 考勤异常确认、会议考勤录入、复核、矩阵分析、明细导出；读写受活动类型/角色规则限制 | 默认异常队列＋按人/按活动矩阵＋分页总表（党小组会只读筛选） | `docs/src/entries/tabs/disc/attendance-tab.js` |
| 复盘 | 查看活动复盘与问题，提交/审核相应记录 | 活动与复盘分区列表 | `docs/src/entries/tabs/disc/review-tab.js` |
| 考察管理 | 查看/处置成员考察记录和待确认事项 | 成员/记录列表 | `docs/src/entries/tabs/disc/inspection-tab.js` |
| 知情查看 | 读取职责外但有知情权的专班/活动上下文；不赋予写权 | 共享只读详情视图 | `docs/src/components/record/insight-view.js` |
| 我的处置 | 查看分派给本人的事项与答复闭环 | 个人处置列表 | `docs/src/entries/tabs/disc/my-dispatch-tab.js` |

### 党小组组长（10）

| 标签 | 任务、数据与动作 | 展示载体 | 模块 |
|---|---|---|---|
| 今天 | 本组/本人今日任务、临期事项与活动；查看后直达 | 优先任务流＋日程 | `docs/src/entries/tabs/today/today-tab.js` |
| 待办 | 本组组长职责待办；处理或跳转 | 按任务来源分组列表 | `docs/src/entries/tabs/leader/todo-tab.js` |
| 工作概况 | 本组活动、考勤、考察与复盘摘要 | 指标条＋状态/趋势 | `docs/src/entries/tabs/leader/overview-tab.js` |
| 活动日历 | 本支部可见活动时间；只读查询 | 日历与列表 | `docs/src/entries/tabs/shared/activity-calendar-tab.js` |
| 本组活动 | 本人有权发起的本组活动；创建/维护活动，活动列表同时承载可见动态 | 活动表单＋活动列表 | `docs/src/entries/tabs/leader/write-tab.js` |
| 考勤管理 | 本人作为组长/组织者可上传的考勤；默认带入已通过报名人，可调整 | 活动选择＋人员状态录入表 | `docs/src/entries/tabs/leader/attendance-tab.js` |
| 考察管理 | 本组成员考察记录；录入/查看 | 成员记录列表＋表单 | `docs/src/entries/tabs/leader/inspection-tab.js` |
| 组员进展 | 本组成员汇报/任务进展；阅读、跟进 | 成员进展摘要/列表 | `docs/src/entries/tabs/leader/members-tab.js` |
| 知情查看 | 查看但不操作的活动/专班信息 | 共享只读详情视图 | `docs/src/entries/tabs/leader/tf-view-tab.js` |
| 我的处置 | 本人收到的处置、回复与回执 | 个人列表 | `docs/src/entries/tabs/leader/my-dispatch-tab.js` |

### 组织委员（11）

| 标签 | 任务、数据与动作 | 展示载体 | 模块 |
|---|---|---|---|
| 今天 | 组织线今日任务、截止事项及活动；直达处理 | 优先任务流＋日程 | `docs/src/entries/tabs/today/today-tab.js` |
| 待办 | 组织职责内待确认/办理事项 | 分组待办列表 | `docs/src/entries/tabs/org/todo-tab.js` |
| 工作概况 | 名册、考察、思想汇报、专班及成员流动摘要 | 汇总指标＋进展区 | `docs/src/entries/tabs/org/overview-tab.js` |
| 活动日历 | 本支部可见活动；只读查询 | 日历与列表 | `docs/src/entries/tabs/shared/activity-calendar-tab.js` |
| 成员名册 | 本支部成员档案；新增、编辑、登记流出；制度字段走支书确认链 | 桌面重复字段表格；窄屏退化为成员卡 | `docs/src/entries/tabs/org/roster-tab.js` |
| 人才库 | 同一成员集合的考察/发展画像与活动参与；在档案写入位更新成员字段、录入考察 | 人员卡画像＋人×活动参与矩阵/表 | `docs/src/entries/tabs/org/talent-tab.js` |
| 思想汇报 | 成员思想汇报收件、审阅、反馈 | 汇报列表/详情 | `docs/src/entries/tabs/org/thought-review-tab.js` |
| 专班管理 | 专班生命周期、招募、活动进度和专班分工/赋权 | 专班看板＋活动进度列表＋赋权表单 | `docs/src/entries/tabs/org/taskforce-tab.js` |
| 成员流动 | 本支部成员流入/流出登记、对账和撤销 | 流动台账/对账列表 | `docs/src/entries/tabs/org/member-flow-tab.js` |
| 知情查看 | 职责外只读专班/活动视图 | 共享只读详情视图 | `docs/src/entries/tabs/org/tf-view-tab.js` |
| 我的处置 | 分派至本人的事项及回执 | 个人列表 | `docs/src/entries/tabs/org/my-dispatch-tab.js` |

### 党委组织员/党委工作台（6）

| 标签 | 任务、数据与动作 | 展示载体 | 模块 |
|---|---|---|---|
| 治理总览 | 党委下属支部、成员、通知等治理总量；进入监控/管理 | 关键指标＋支部入口 | `docs/src/entries/tabs/party-committee/governance-overview-tab.js` |
| 支部监控台账 | 按支部查看成员、任期、组织生活和上报概况；进入只读支部监控 | 一支部一条记录卡＋展开细节 | `docs/src/entries/tabs/party-committee/monitor-tab.js` |
| 支部上报 | 按支部接收活动报备/发展节点等事项；逐项批准/驳回并留痕 | 支部筛选＋待审/已处理队列＋详情 | `docs/src/entries/tabs/party-committee/review-tab.js` |
| 支部管理 | 创建/改名/任命/停用支部；在所选支部配置组织、模块、分工和术语；查看部署自查 | 支部台账＋支部选择器＋五步向导＋自查清单 | `docs/src/entries/tabs/party-committee/branches-tab.js` + `party-config-tab.js` |
| 匿名反馈核查 | 按反馈议题核查/处置；受党委权限约束 | 议题队列＋详情/处置 | `docs/src/entries/tabs/party-committee/issue-review-tab.js` |
| 下发通知 | 面向所选范围的党委通知发布与状态跟踪 | 编辑表单＋通知列表 | `docs/src/entries/tabs/party-committee/dispatch-tab.js` |

### 宣传委员（9）

| 标签 | 任务、数据与动作 | 展示载体 | 模块 |
|---|---|---|---|
| 今天 | 宣传工作今日任务与活动；直达待办/材料 | 优先任务流＋日程 | `docs/src/entries/tabs/today/today-tab.js` |
| 待办 | 宣传职责待提交/待归档事项 | 分组待办列表 | `docs/src/entries/tabs/prop/todo-tab.js` |
| 工作概况 | 宣传任务、项目与归档进度摘要 | 指标条＋工作进展 | `docs/src/entries/tabs/prop/overview-tab.js` |
| 活动日历 | 本支部活动浏览 | 日历与列表 | `docs/src/entries/tabs/shared/activity-calendar-tab.js` |
| 宣传任务 | 活动相关素材/新闻/排版任务推进；接单、编辑、提交 | 按状态分列看板/任务卡 | `docs/src/entries/tabs/prop/tasks-tab.js` |
| 项目看板 | 活动/专班项目及宣传工作量；查看/更新进展 | 合并的项目卡片 | `docs/src/entries/tabs/prop/kanban-tab.js` |
| 档案归档 | 归档材料、草案、照片与周报特例；上传、关联、归档、留痕 | 材料表/分区＋默认收起的周报区 | `docs/src/entries/tabs/prop/archive-tab.js` |
| 知情查看 | 职责外只读活动/专班详情 | 只读详情视图 | `docs/src/entries/tabs/prop/tf-view-tab.js` |
| 我的处置 | 宣传委员本人处置与答复闭环 | 个人列表 | `docs/src/entries/tabs/prop/my-dispatch-tab.js` |

### 支部书记（12）

| 标签 | 任务、数据与动作 | 展示载体 | 模块 |
|---|---|---|---|
| 今天 | 支书今日待办、日程与应关注信息；进入对应处理 | 优先任务流＋日程 | `docs/src/entries/tabs/today/today-tab.js` |
| 待办 | 支书审核、答复、赋权及确认事项 | 责任分组队列＋详情/行内处理 | `docs/src/entries/tabs/secretary/todo-tab.js` |
| 全局概况 | 活动、考勤、考察、宣传、支部分工与待处理汇总 | 内联指标＋优先队列＋趋势＋阶段条 | `docs/src/entries/tabs/secretary/overview-tab.js` |
| 活动管理 | 本支部活动创建、审批、维护、日历与考勤关联 | 日历/列表＋录入/管理面板 | `docs/src/entries/tabs/secretary/calendar-tab.js` |
| 支委会 | 支委会议程、议题、表决和纪要流程 | 会议阶段/议题表决面板 | `docs/src/entries/tabs/secretary/committee-meeting-tab.js` |
| 党小组 | 小组名册、任务、活动与进度；支书协调/创建 | 小组列表＋进展区＋活动入口 | `docs/src/entries/tabs/secretary/group-progress-tab.js` |
| 通知发布 | 本支部通知创建与阅读/回执跟踪 | 通知编辑＋记录列表 | `docs/src/entries/tabs/secretary/notification-tab.js` |
| 上报党委 | 向上级党委提交需备案/审批事项并跟踪答复 | 上报表单＋状态台账 | `docs/src/entries/tabs/secretary/report-up-tab.js` |
| 成员流动 | 本支部成员流动复核/协调 | 同组织委员流动服务的支书视图 | `docs/src/entries/tabs/org/member-flow-tab.js` |
| 支部分工 | 支部职责与人员角色配置；调整支部内职责分工 | 角色—人员配置列表/关系视图 | `docs/src/entries/tabs/secretary/work-map-tab.js` |
| 知情查看 | 只读查看活动/专班关联上下文 | 共享只读详情视图 | `docs/src/components/record/insight-view.js` |
| 反馈管理 | 群众/成员反馈核查、分派、回复与闭环 | 反馈队列＋详情/处置 | `docs/src/entries/tabs/secretary/feedback-tab.js` |

### 普通成员（11）

| 标签 | 任务、数据与动作 | 展示载体 | 模块 |
|---|---|---|---|
| 今天 | 本人待办、参与活动和提醒；直达参与/汇报 | 优先任务流＋日程 | `docs/src/entries/tabs/today/today-tab.js` |
| 待办 | 指派给本人的执行、阅读/确认事项 | 本人任务列表/分组 | `docs/src/entries/tabs/visitor/todo-tab.js` |
| 工作概况 | 本人参与、汇报、任务和进展摘要 | 摘要条＋个人工作记录 | `docs/src/entries/tabs/visitor/overview-tab.js` |
| 活动动态 | 本支部可见活动、本人可参加活动；查看/报名/参与 | 活动列表/活动卡 | `docs/src/entries/tabs/visitor/activities-tab.js` |
| 项目分工 | 同一组活动/专班分工分别按“我的任务”“我的分工”“全局分工”查询；完成任务/查看负责人 | 任务清单＋关系卡片/筛选视图 | `docs/src/entries/tabs/visitor/projects-tab.js` |
| 考勤概况 | 本人/本人关联活动的考勤与出席记录 | 个人考勤摘要/记录 | `docs/src/entries/tabs/visitor/attendance-tab.js` |
| 思想汇报 | 本人草稿、提交与历史汇报 | 表单＋个人历史列表 | `docs/src/entries/tabs/visitor/thought-report-tab.js` |
| 我的考察 | 本人可见的考察记录/阶段信息 | 个人记录卡/时间顺序 | `docs/src/entries/tabs/visitor/inspection-tab.js` |
| 我的复盘 | 本人提交的活动复盘与历史记录 | 复盘表单＋历史列表 | `docs/src/entries/tabs/visitor/review-tab.js` |
| 专班动态 | 阅读有权限的专班动态与项目详情 | 只读专班列表/详情 | `docs/src/entries/tabs/visitor/tf-view-tab.js` |
| 我的处置 | 本人处置事项与答复确认 | 个人列表 | `docs/src/entries/tabs/visitor/my-dispatch-tab.js` |

## 3. 深审结论与候选项

### A. 可直接证实的显示/计数问题

1. **支书概况的优先队列计数漏项（P1，数据呈现正确性）**：列表 HTML 合并异常 `exceptions`、支书待办/派发 `dispatchRows` 和周报待审 `weeklyRows`；但标题计数只累加 `exceptions.length + pendingDispatches.length`，未计入周报待审行。用户看到的条数可能小于实际列表行数。证据：`docs/src/entries/tabs/secretary/overview-tab.js:347-370,360-406`。建议按实际渲染的可操作行统一计算条数，并把“异常”与普通待办/收件区分，避免标题与口径混淆。
2. **“党员结构”包含非党员发展阶段（P1，文案口径）**：该迷你分布显示“积极分子、发展对象、预备党员、正式党员”，但标题叫“党员结构”。数据来自 `inspection.stageCounts` 并按四阶段总和归一。建议称“成员发展阶段”或“发展阶段”，必要时显示阶段合计；这是标签口径澄清，不应改数据库或成员阶段算法。证据：`docs/src/entries/tabs/secretary/overview-tab.js:338-344,435-440`。
3. **宣传工作台页头残留已下沉页签（P2，低风险文案）**：`prop-workspace.js` 已把周报降为“档案归档”内折叠区，但 `docs/workspace/prop.html` 的 meta description 与可见副标题仍列“周报报送”独立模块。建议改为“档案归档（含周报）”或从副标题删去周报单列。证据：`docs/workspace/prop.html:12,36`；并对照 `docs/src/capabilities/prop-workspace.js:11-14,51-57`、`docs/src/entries/tabs/prop/archive-tab.js:404-430`。

### B. 密集页面：职责可留在同一标签，展示层次值得讨论

4. **纪检考勤管理（P1，高密度但不宜直接合并数据）**：当前一标签含“考勤/补课”分段；考勤区又包含异常确认队列、可写的会议录入、按人/按活动矩阵和分页全量明细。其数据形状不同：队列是需处理事项、矩阵是人×活动关系、明细是导出下钻，既有设计标准也明确分别定位，故矩阵与明细并非重复建设。候选是让“队列/录入/分析/明细”层级更容易扫读、降低长页滚动，同时保持队列进入即见、只读与写入权限标志清晰；具体是否改为互斥子视图，应先确认纪检日常主任务。证据：`docs/src/entries/tabs/disc/attendance-tab.js:2-9,52-54,132-188,400-465,1080-1222`；设计依据 `DESIGN_SYSTEM.md §4.10.1`（矩阵/列表/表格的适用形状）。
5. **纪检批量确认默认选中 8 条（P1，操作成本与误操作成本冲突）**：实际屏幕显示当前队列 15 条、首屏 8 条默认勾选，按钮为“一次确认所选（8）”；全部待办默认进入 `_queueUnchecked` 之外即视为已选。这样减少逐条点击，但一次点击会改写 8 条确认状态。UI 确实显示勾选状态和数量，也提供“清空”；现有 D-455 设计注释把默认整批作为既定规则。**支书 2026-10-15 决定并已实施**：默认不选，主动勾选后批量确认；零选择禁用按钮，清空同时移除折叠隐藏项。证据：只读屏幕“待确认考勤 / 已勾选 8 / 15 / 一次确认所选（8）”；代码 `docs/src/entries/tabs/disc/attendance-tab.js:478-484,521-558`。
6. **考勤主明细与党小组会只读表存在同源子集投影（P2，已裁定并实施 D-814）**：主表显示全量考勤，旧只读表是同一 attendance 事实的党小组会子集，并额外呈现活动日期、缺勤/补录备注、组长与上传人。现已移除重复列表，改为总表“党小组会（只读）”活动类型筛选；保留日期、备注及责任人提示，筛选时不显示打回/队列操作，不改变数据模型/API。浏览器回归覆盖筛选、复位及只读边界。证据：`services/activity/attendance.js` 的 `attendanceToLong` / `listGroupMeetingAttendance`；`docs/src/entries/tabs/disc/attendance-tab.js`；`server/test/attendance-queue-selection-e2e.test.mjs`。
7. **组织委员专班管理混排三类对象（P2，职责/信息层级）**：同一标签里有专班生命周期看板、活动进度列表、专班分工/赋权表单。它们都归组织委员责任域，但实体/动作分别是“专班”“活动”“角色赋权”；强行改成一个看板会混淆对象和权限。建议保持同一工作入口，审视是否将低频赋权与活动追踪收为二级展开/按对象分区，保留支书授权与专班成员边界。证据：`docs/src/entries/tabs/org/taskforce-tab.js:1-4,37-42,239-242,1446-1513`。
8. **党委“支部管理”是部署与治理混合长页（P2，规模风险）**：支部档案操作、组织换届五步配置向导、部署/对接自查同在一个标签；当前已有阶段标题和自查折叠项，但页面初始仍同时呈现多层任务。对目标“一个党委、多个支部”，建议讨论默认首屏显示支部台账，选中支部后再展开配置；部署自查继续独立折叠。当前库只含一个支部，尚不能用多支部运行数据确认列表增长后的信息密度。证据：党委页面 AX 只读检查；实现 `docs/src/entries/tabs/party-committee/branches-tab.js`、`party-config-tab.js:2-10,22-27`。
9. **组织委员人才库筛选器复用正确，但筛选状态刻意独立**：成员画像与活动参与表使用同一 `personFacets()` 筛选定义，但各自 `stateKey` 不同，因此同页能独立检索。它们共同消费本支部成员，却回答不同问题。当前没有重复实现筛选控件；不建议为了表面去重强行同步条件。若用户经常在两个投影间核对同一批人，再评估增加“本页共享筛选”开关。证据：`docs/src/entries/tabs/org/talent-tab.js:240-267`。
10. **组长“本组活动”是本组写入、支部范围可见列表（P3，范围文案）**：实际只读浏览器显示“活动写入”说明本组写入权限，但同页“已有关联活动”列表包含支委会、党员大会等其他类型；来源是全量活动的可见视图，角色写入能力仍按活动方向/创建人单独判定。当前小标题和说明已区分“写入”与“关联活动”，没有证据证明越权；若使用者仍将列表误读成“都归本组管理”，可考虑改 tab/列表标题或加一行可见范围说明。证据：`docs/src/capabilities/leader-workspace.js:54-57`、`docs/src/entries/tabs/leader/write-tab.js:32-43`；只读屏幕的活动写入说明与多类型活动列表。

### C. 有意保留、不要误判成简并的结构

- **考勤矩阵与明细表**：同一 attendance 事实，一个供关系扫描，一个供逐条定位/导出；主从关系已经在纪检页代码注释及设计系统中明示。保留双视图，避免双重写入。
- **名册桌面表/移动卡片**：桌面重复字段适合横向比较；代码在窄屏隐藏列头并退化为单列卡片，符合按设备适配。其新增/编辑/流出为真实不同动作，且制度字段需支书确认，不能为了卡片减少而去掉状态说明。证据 `org/roster-tab.js:138-152,176-200`。
- **成员名册与人才库**：名册主写成员档案，人才库主读发展画像/活动参与并有考察入口；二者同源而职责不同，非独立造两套成员数据。证据 `org/roster-tab.js:32-38`、`org/talent-tab.js:13-18,181-185`。
- **普通成员项目三视图**：“我的任务”按人筛任务，“我的分工/全局分工”按项目查看同一分工关系；既有设计明确它们是关系转置，并保留全局查看。适合按使用场景保留。轻量候选仅是空状态增加“去我的分工”入口；当前空状态文本为“你暂无可承接的项目任务”。证据 `visitor/projects-tab.js:30-32,102-130,173-208`。
- **本组活动的可见/可写边界**：tab 标题采用之前的“按范围改名”裁定；创建权限限本组，已有关联活动列表可展示支部范围活动。页面以“活动写入”和“已有关联活动”分层，暂未发现越权证据，避免把只读知情误判为写权限扩大。证据 `leader-workspace.js:54-57`、`leader/write-tab.js:32-43`。
- **工作台 tab 横向滚动**：窄屏会隐藏一部分 tab，但容器保留末枚露出部分作为横滑提示，键盘支持方向键/Home/End；设计注释记录 2026-10-01 依据支书裁定删除遮罩/滚动提示层，避免覆盖边界按钮。因此这轮不建议恢复渐隐遮罩或强行换行。证据 `docs/src/components/shell/tab-bar.js:257-263,443-453`、`docs/src/styles.css:1680-1698`。
- **宣传台周报**：功能本体和数据链已并入“档案归档”中的折叠区，不建议重新加回独立 tab；目前只是页头文案未同步。

## 4. 响应式与“一个党委、多个支部”边界

- 移动宽度检查（390×844）：全页没有横向溢出；窄屏工作台 tab 条内部横向滚动，名册类列表按窄屏降为卡片。Tab 数量使部分标签首屏不可见，但末枚部分露出提供了滑动线索，且保留键盘切换。已检查 768px CSS 断点定义及名册降级规则，但当前浏览器接口未提供精确视口设置，因此尚未对重点页面实际设置平板视口做视觉复核；如需最终 UI 结项，应补此项。
- 党委台现场显示支部列表、新建/停用、所选支部配置、跨支部监控入口；支部卡上的“进入支部”为只读监控。UI 底座已考虑多支部，而当前演示数据只有“光华管理学院本科生党支部”一个实例。此清单不证明 API/数据库在多支部并行时完全隔离；后续如确认实施 UI 整理，应保留 `branchId`/选中支部上下文，不跨越权限边界。

## 5. 后续未决讨论顺序（已裁项见上文与决策日志）

1. 修正秘书概况两项呈现正确性：队列计数漏项、“党员结构”名称不准（不触及计算/模型/API）。
2. 同步宣传台页头文案，消除“独立周报 tab 仍存在”的误导（不触及周报落盘与权限）。
3. 再讨论纪检考勤的信息层级、党委支部管理与组织委员专班页的渐进展开/二级分区；此类视图改组需在不改变现有业务动作、写口和支部范围的条件下细化方案。
4. 组长“本组活动”目前区分了写入和只读关联列表；如你觉得仍容易误解，再单独讨论更名/补充范围文案。

## 6. 当前不实施项

不改数据库/API、角色权限、制度门槛、对象归属、既有工作流或线上展示。用户逐项确认后，把长期原则并入已有 `DESIGN_SYSTEM.md` / `DATA_MODEL.md` 等权威文件；审计结项时删除此临时台账。

## 7. 架构边界复核（2026-10-15，讨论中）

### 已确认的评议口径
- 支部配置的主单位按“业务能力包”研究；工作台 tab 是入口/视图，工作流块是流程子层，`work-map` 模块是责任分配对象，三者不能混称。
- 面向用户的角色称谓用“书记/支书”，不用“秘书”；“全局概况”改按推倒重做的目标先讨论，不要求支书先在旧卡片合并方案中选。（支书 2026-10-15 已明确）
- “全局概况”首屏要回答书记需要决策、确认或督办什么；责任线卡点属于该主问题的下游视角。排布、组件、颜色、字体都要承担信息分层。（支书 2026-10-15 已明确）
- 会议概念必须分层：正式会议类型仍按“三会”等制度定义；“同步/讨论/决策”是议程条目层面的目的/处理意图，不得改写会议类型。已有逐议题表决逻辑应保留。支书要求以权威党内法规和会议科学研究校准分类，避免过拟合。（支书 2026-10-15 已明确）

### 书记「全局概况」复核
- 支书选定目标：首屏回答“需要书记决策/确认/督办什么”；责任线卡点是这一主问题的子视角，不做平级监控大屏。排布、组件、颜色和字体都需表达信息层次。
- 当前页面已有 5 个指标、行动/确认列表、考勤趋势、滞留成员说明和成员阶段分布。`待归档材料`、`考察积压`等与列表明细、`待办异常`汇总重复出现；数字以纯文本 span 展示，不能直接下钻。原设计规范要求进度数字能进具体任务清单，且信息与操作同地（`DESIGN_SYSTEM.md` §一原则 10/11）。新设计需要决定哪些是主任务、上下文、趋势与按责下钻，避免一件工作看起来像多件。
- 现设计规范把「按维度/按人」列为平级双视图；支书新裁定将责任线下沉到决策/确认/督办主任务内，结项时应合并修订规范，不保留冲突口径。
- 会议领域现有正交维度：活动/制度形式（`type`/`scenarioId`）、召开方式（线下/线上异步表决）、表决规则（正式/事务性）；议程条目目前有稳定 ID 与逐项表决关联，但 `DATA_MODEL` 的 agenda 结构只有 `{item, host?}`，尚无目的/预期产出字段。代码入口：`docs/src/entries/tabs/secretary/agenda-form.js`、`committee-vote.js`、`agenda-follow-up.js`；表决规则：`docs/src/services/activity/vote-config.js`。
- **制度证据**：《中国共产党支部工作条例（试行）》将党员大会定义为议事决策机构、支委会定义为日常工作领导机构，并规定党员大会议题提交表决前应充分讨论；重要事项提交党员大会决定前一般经支委会讨论。该条例规定会议类型、职权和程序，但未规定“同步/讨论/决策”这种通用议程目的分类。来源：财政部页面刊载的中共中央印发条例全文 `https://zbjc.mof.gov.cn/zhengcefabu/202106/t20210608_3716222.htm`，第十一至十三条。
- **学术证据**：Allen 等人在 *Management Research Review* 发表的会议目的实证分类研究，以 491 名在职人员的开放式回答归纳出 16 种目的（DOI `10.1108/MRR-03-2013-0067`）；作者特别指出这些目的并非单场会议互斥标签，且单一主要目的测量可能漏掉多目的。来源 `https://doi.org/10.1108/MRR-03-2013-0067`（全文镜像与摘要可见于 https://www.researchgate.net/publication/265857624_Understanding_workplace_meetings_A_qualitative_taxonomy_of_meeting_purposes）。因此不能把 16 类照搬为本系统枚举，也不能未经验证就把“同步/讨论/决策”视作彼此排斥的制度分类。
- **当前设计判断/已确认**：支书选择将讨论项与表决项拆开呈现，且两项属于同一事项，顺序固定为“讨论→表决”，表决项关联讨论项。条例要求需要表决的党员大会议题在表决前充分讨论；拆分后的数据必须保留事项关系和顺序，不能让会议纪要出现重复或断开的事项。表决资格、法定人数、方式及通过门槛仍由现有会议场景/表决规则决定，新议程分类不能自行改变门槛。
- **实现证据/文档缺口**：`agenda-form.js::collectAgendaRows` 为每条议程生成独立 `id`；`committee-vote.js` 与 `agenda-follow-up.js` 均以 `agendaItemId` 关联票与结果；当前无讨论议程项与表决议程项的关系字段。会议级 `voteConfig` 只配置本场方式/选项集/应到人/门槛，票、决议分别按议程 ID 计。议程行已有可多选的 `kinds`（例：`discussion-file`、`attendee-list`），但它们表达业务动作/对象种类，不是目的/步骤，不能直接复用作“同步/讨论/决策”。`content/04_web_design/data/DATA_MODEL.md` 当前只记 `agenda: {item, host?}`，与真实持久化结构（id、kinds、多个业务回指及逐人结果等）有文档覆盖缺口；需在模型确定后同步权威模型文档，避免只补新字段而继续留下旧结构失真。
- **API 正确性候选（未修）**：`server/routes/committee.js::POST /agenda-votes` 检查活动存在、投票资格、选项与截止状态，但未验证 `agendaItemId` 是否确属该活动的议程；因而可写入无对应议程的孤儿票，甚至把另一活动的议题 ID 写到当前活动下。新关系模型落地前应裁定是否一并补服务端及 mock 写入口的归属校验，并增加定向回归。
- 党委维护能力目录和可复用模板；各支部在目录/模板范围内自主选配。
- 党委发布模板新版后，支部保留当前版本、查看差异并自主采纳；不自动覆盖支部配置（支书 2026-10-15 已确认）。
- 不新建 T1/T2/T3 式功能等级链：T1/T2/T3 仍只表示术语授权层级；L1–L5 表示架构成熟度。能力包候选分别记录制度依据、适用范围/必办性、配置权、依赖关系。
- 支部关闭可选能力包：停止新开，在办可完成，历史保留只读（支书 2026-10-15 已确认）。

### 代码与文档证据
- 当前 `config.modules` 是 `hiddenTabIds/tabOrder`，作用于工作台 tab 呈现；这不等于完整关闭底层业务能力。`listBranchModuleCatalog()` 从静态代码注册表派生目录。
- 当前 `BLOCK_MANIFESTS` 共 6 个工作流块，依赖/互斥声明均为空；`module-compose` 明确为前端纯校验，尚未接入服务端 config 写口。向导支持工作流块启停和 ▲▼ 调序；全流程画布尚未实现。早期块画布只针对活动产出按钮排序，不等于支部业务能力包编排。
- “复制配置”以一个现有支部作为源，复制 modules/blocks/workforce/org 档案；配置 JSON 包是支部配置导出/导入。当前未发现独立、可版本化/审批发布的党委模板目录。
- 多支部数据边界存在文档/实现不一致：设计稿描述核心数据挂 `branchId`、前端 `withinBranch` 过滤；服务端 `GET /api/v1/:resource` 与 `/bootstrap` 直接返回整表，工程评估已登记跨支部读取风险。须作为多支部能力包部署的阻断项。

### 盘点范围核对状态
- 当前能力注册表实数为 7 个工作台定义、68 个标签位置；README 与 `page-sweep::S19` 的当前基线均为 68。原计划的 66 是过期计数，应改准为 68。
- D-754 的旧清单实际列出 7 组角色计数（12/12/10/9/10/12/7，合计 72），虽然标题写“8 台 × 72”；当前 68 与 72 的四项差额已在 Git 中逐一对上，均为既有能力改为同对象承载：组织委员 `inspection` 并入人才库（`7090abe0e`）、党委 `party-config` 并入支部管理（`e9ab9f6f4`）、宣传 `weekly` 并入档案归档（`767425ed4`）、成员 `calendar` 并入活动动态视图（`407a5c7c1`）。四项仍有承载路径，不是功能删除。历史标题的“8 台”与其 7 组明细不一致，审计中不沿用该标题口径。
- D-754 的“同层单一轴；活动/专班为项目内部层次；党小组↔专班承接可调”已重新核实，但本台账原先未显式引用。
- 移动端已检查；平板实际视口检查未完成。候选项已列出，但未按用户要求逐项呈报/确认。


---

## 原文件：2026-10-round1-lens-a.md

# Lens A — web-design-guidelines

> 审查口径：Vercel Web Interface Guidelines（无障碍 / 焦点 / 表单 / 动效 / 排版 / 内容承载 / 导航状态 / 安全区）。
> 输入：`.ctx/AUDIT_ROUND1_WORKBENCH_STRUCTURE.md`、`.ctx/UNFINISHED_AUDIT_BACKLOG.md` 及 15 条深审样本对应代码。
> 本报告只读；未修改任何生产代码、spec 或其他 lens 文件。

## 深审发现

### U-02 「党员结构」口径问题已随概况重构消失，底表证据指针失效
- **现象**：旧 `secretary/overview-tab.js` 已缩为 32 行薄壳，实际渲染改由 `work-overview.js` 承担；全仓已无「党员结构」标题。`secretary-overview.js` 仍计算四阶段 `stageCounts`，但无任何消费点。
- **证据**：`docs/src/entries/tabs/secretary/overview-tab.js:1-32`；`docs/src/components/governance/work-overview.js:486-510`；`docs/src/services/governance/secretary-overview.js:284-300`；全仓检索 `stageCounts` 仅本文件 6 处（定义/累加/返回），无读取方。
- **影响**：按底表去改 `overview-tab.js:338-344` 会改错文件；四阶段死计算留在服务层，存在被重新接回页面的风险。
- **建议方向**：关闭 U-02；删除或标注 `stageCounts` 死代码；Round 2 只核新概况的「待我处理 / 条线」计数口径。
- **严重度**：P2
- **可能冲突**：若 lens B/C 主张恢复「队伍结构」分布卡，将与 Lens A 的「旧口径已下线」结论冲突。

### U-04 考勤页已收为两段，但「确认与录入」仍三卡纵排，且有两处可访问性缺口
- **现象**：「考勤」分段改为「确认与录入 / 数据查看」互斥两段；但「确认与录入」仍纵向叠放待确认队列、出勤申诉、会议考勤录入三张卡（会议卡默认收起）。队列整行是 `div` 点击目标，无 `role`/`tabindex`；会议活动 `<label>` 未与 `<select>` 关联；申诉打回使用 `window.prompt`。
- **证据**：`docs/src/entries/tabs/disc/attendance-tab.js:182-197`（两段切换）、`:514`（会议默认收起）、`:556`（整行可点 div）、`:790-791`（label 无 `for`）、`:242`（`window.prompt`）。
- **影响**：原「矩阵/明细/队列/录入同屏」已缓解；首屏仍需滚过三张卡。键盘与读屏无法获知整行可点；原生 prompt 破坏统一错误/说明样式。
- **建议方向**：保留两段；整行点击仅作鼠标增强，键盘路径保留 checkbox/链接；label 补 `for`；prompt 换项目内确认浮窗。
- **严重度**：P2
- **可能冲突**：lens B 可能要求把「会议录入」再拆一级；Lens A 认为当前两段已够，冲突点在拆分深度。

### U-05 专班三对象已互斥，但视图钮与招募浮窗缺状态/对话框语义
- **现象**：顶部「专班工作组 / 活动工作组 / 报名总表」三视图已互斥；但按钮仅靠 class 表示选中，无 `aria-pressed`；招募浮窗是手写 `div` overlay，无 `role="dialog"` / `aria-modal` / Esc / 焦点接管；「自动发布通知」用 `div onclick` 折叠，无键盘可达与 `aria-expanded`。
- **证据**：`docs/src/entries/tabs/org/taskforce-tab.js:72-75`（视图钮）、`:1373-1385`（自制 overlay）、`:1454`（div onclick 折叠）。
- **影响**：读屏用户不知道当前视图；键盘用户无法展开通知区；模态打开后焦点可逃逸到背后页面。
- **建议方向**：视图钮补 `aria-pressed`；浮窗复用 `components/ui/modal.js`（该组件已有 `role="dialog"` / `aria-modal` / Esc / 焦点回还）；折叠改 `<button aria-expanded>`。
- **严重度**：P2
- **可能冲突**：lens B 可能主张减少顶部按钮；Lens A 不建议删，只要求把选中态暴露给辅助技术。

### U-06 支部管理长页已拆为独立页 + 四段导航；表格字号三档与 page-sweep P7 冲突
- **现象**：党委台「支部管理」现仅保留支部目录；配置、换届向导、部署自查移入独立 `branch-config.html`，并以四段 `aria-current` 导航切换。残留问题：支部对比表实测表头 12px、首列 14px、其余 13px；新建支部输入框无 `name` / `autocomplete`。
- **证据**：`docs/src/capabilities/party-committee-workspace.js:16-30`；`docs/src/entries/tabs/party-committee/branches-tab.js:26-65`、`:36-37`；`docs/branch-config.html:35-68`；`docs/src/styles.css:4494-4508`；`server/test/page-sweep.test.mjs` 实跑输出：`[支部管理] P7 ... TH ... px:12`、`TD ... px:14`。
- **影响**：原「档案/向导/自查叠成长页」在结构层已闭环；但表内三种字号与 page-sweep 的 13px 单档契约冲突，导致全站普查红灯；表单自动填充行为不确定。
- **建议方向**：明确 12/14 是否为新表档并同步 P7 判据；若以 13px 为准则回退；输入补 `name` 与 `autocomplete="off"`。
- **严重度**：P2
- **可能冲突**：lens C 可能为 12/14 的层级设计辩护；冲突本质是「设计档位」与「守卫契约」谁是单一源。

### U-08 已按可写/只读分组，键盘语义齐备
- **现象**：组长「本组活动」已拆为「本组创建 / 承办（可写入）」与「可见活动（只读）」两组，支部级活动不再混进写入列表；活动行 `role="button"` + `tabindex="0"` + `focus-visible` 描边，宿主上有 Enter/Space 委托。
- **证据**：`docs/src/entries/tabs/leader/write-tab.js:170-219`（分组与行模板）、`:518-520`（键盘激活）；`docs/src/capabilities/leader-workspace.js:58-61`（页签名「本组活动」）。
- **影响**：原「范围文案未定、支部其他活动混排」已闭环；未发现新增的键盘/焦点缺陷。
- **建议方向**：关闭 U-08；Round 2 只核「可见活动（只读）」下方是否需再补一句「全支部 / 定向范围」。
- **严重度**：P2
- **可能冲突**：无。

### U-23 活动材料闭环整页缺失，Lens A 无法评审
- **现象**：全仓没有「活动材料闭环」页面或路由；仅在 `workflow/definitions.js` 的任务文案中出现「活动复盘 / 将全部活动材料主动交给宣传委员归档」，没有独立承载面。
- **证据**：`.ctx/REVIEW_QUEUE.md:349`；`docs/src` 检索 `材料闭环` 无命中；`docs/` 页面清单无对应入口。
- **影响**：用户完成活动后没有材料收口页面；入口位置、空态、上传/核对/归档步骤均无法做视觉与无障碍评审。
- **建议方向**：Round 3 先出信息架构与页面骨架（入口挂点、三步流程、空态与失败态），再进入视觉实现。
- **严重度**：P1
- **可能冲突**：lens C 可能认为整页缺失不属视觉审查范围；Lens A 认为没有承载面就无法落地任何界面规范。

### U-52 IAAA 三步 UI 已落地；残留异步提示无 aria-live、焦点不迁移
- **现象**：登录页已有「统一身份认证登录」按钮与说明；选支部面板复用登录页；组织台「成员流动」已有「待确认入站」卡与确认/驳回动作。残留：`#branch-note` 无 `role`/`aria-live`；切到选支部面板时未把焦点移到标题或列表；支部列表是普通按钮组，无单选组语义。
- **证据**：`docs/login.html:104-106`、`:136-141`；`docs/src/entries/pages/login-entry.js:175-221`；`docs/src/entries/tabs/org/member-flow-tab.js:131-174`。
- **影响**：底表「三步 UI 全缺」已过期；读屏听不到「已提交 / 等待确认」；键盘用户切面板后焦点仍在旧控件。
- **建议方向**：关闭 U-52；`#branch-note` 补 `role="status" aria-live="polite"`；面板显示后 `focus()` 标题；支部选择改 `radiogroup` 或至少补 `aria-pressed`。
- **严重度**：P2
- **可能冲突**：lens B 可能主张合并为单屏引导；冲突点在切换模型，不在无障碍要求。

### U-53 块决定 tab + 画布仍不存在，需在方案阶段写死键盘与动效约束
- **现象**：只有 `workflow/blocks/orchestration.js` 的纯函数内核，注释明确「画布 UI 还没做」；没有画布组件、拖拽实现或 tab 注册变更。
- **证据**：`docs/src/workflow/blocks/orchestration.js:7-8`；`docs/src/core/domain/constants.js:826`（仅活动产出块目录）。
- **影响**：结构级能力缺席；若未来只实现拖拽，将直接违反「手势/拖拽需有键盘替代」与 `prefers-reduced-motion` 要求。
- **建议方向**：方案稿先定「清单兜底 + 键盘移动块 + reduced-motion 下关闭位移动画」，再排期实现。
- **严重度**：P2
- **可能冲突**：lens C 可能主张 canvas-first；Lens A 要求必须保留非拖拽路径。

### U-09 空态仍无出口，且空态组件不支持动作插槽
- **现象**：「我的任务」空态只有「你暂无可承接的项目任务」文案；统一检索引擎的空态渲染为纯 `<p>`；`empty-state.js` 提供 `actionHtml` 槽但本页未用。子视图按钮常驻但无 `aria-pressed`；按钮类含 `transition-all`。
- **证据**：`docs/src/entries/tabs/visitor/projects-tab.js:105-119`（子视图常驻）、`:209`（空态文案）、`:114`（`transition-all`）；`docs/src/components/ui/list-filter.js:265`（空态纯文本）；`docs/src/components/ui/empty-state.js:15-22`（有 action 槽）。
- **影响**：用户看到「暂无可承接」时没有下一步；读屏不知当前子视图；`transition-all` 会连带布局属性，违背动效规范。
- **建议方向**：空态加「去我的分工 / 全局分工」按钮（给 `list-filter` 增加 `emptyActionHtml`，或本页自绘）；子视图补 `aria-pressed`；`transition-all` 改为具体属性。
- **严重度**：P2
- **可能冲突**：lens B 可能主张删掉三个子视图；Lens A 不反对删，但在保留方案下必须补空态出口。

### U-35 组长台仍无「我的任务」承载面
- **现象**：组长台 9 个页签中无「我的任务」；全目录检索 `listMyProjectTasks` / `completeMyProjectTask` 只在成员台 `visitor/projects-tab.js` 命中。
- **证据**：`docs/src/capabilities/leader-workspace.js:28-80`（9 个 tab 声明）；`docs/src/entries/tabs/leader/` 检索无「我的任务 / listMyProjectTasks」命中。
- **影响**：组长作为项目组织者时，SOP-B-31 已定的主口径在其主工作面不可见，只能切到成员台；职责与入口错位。
- **建议方向**：在组长台「待办」或「本组活动」内增加「我的任务」分段，复用 `services/activity/activity.js::listMyProjectTasks`，不另造数据源。
- **严重度**：P1
- **可能冲突**：lens B 可能认为「待办」已覆盖；冲突点在「待办聚合」与「按项目身份的任务」是否同一口径。

### U-12 议程归属校验已在服务端闭环
- **现象**：`POST /agenda-votes` 在写库前调用 `validateAgendaVoteTarget`，校验议题存在、唯一，且讨论项不得直接表决；同时校验活动存在与支部归属。
- **证据**：`server/routes/committee.js:13`（导入）、`:75-76`（调用与 400 返回）；`docs/src/services/activity/agenda-relations.js:83-92`（实现）。
- **影响**：跨活动孤儿票风险已消除；底表「未校验」证据过期。
- **建议方向**：关闭 U-12；补一条「用 A 活动 id + B 活动 agendaItemId」的回归用例即可。
- **严重度**：P2
- **可能冲突**：无。

### U-13 多支部读边界已在服务端按 actor/所选支部过滤
- **现象**：`resourceRowsForActor` 对支部账号按本支部过滤；党委未选支部时只返回支部目录与党委下发通知，其余资源返回空；请求他支部 `branchId` 返回 403。
- **证据**：`server/routes/resources/branch-scope.js:61-71`（`actorBranchId` / `branchSelectionError`）、`:180-199`（过滤实现）；`server/routes/resources/index.js:113-117`（list）、`:569-573`（bootstrap）。
- **影响**：「GET 返回整表」已不成立；底表证据过期。
- **建议方向**：关闭 U-13；Round 4 只保留写侧与缓存一致性复核。
- **严重度**：P2
- **可能冲突**：无。

### U-21 撤员已联动撤授权，但界面没有「授权将一并撤销」的确认
- **现象**：服务端移出工作组成员时，把该成员名下 grants 置 `revoked` 并写 `revokedBy/revokedAt/revocationReason`；前端「移出工作组」只是从本地 `memberMap` 删除行，没有确认或说明。
- **证据**：`server/routes/resources/workgroup-routes.js:49-54`（撤授权函数）、`:639-649`（移出事务）；`docs/src/components/governance/workgroup-member-editor.js:150-153`（无确认的移出）。
- **影响**：原「只置 removed、不改授权」已闭环；但操作者以为只是移人，实际连带失去授权，属破坏性动作缺少确认/撤销窗口。
- **建议方向**：关闭原 U-21；UI 在移出时提示「将同时撤销 N 项操作授权」，或提供撤销窗口。
- **严重度**：P2
- **可能冲突**：lens B 可能认为确认框是额外摩擦；冲突点在「告知」形式，不在是否需要告知。

### U-10 平板证据仍缺；样式只有一个 768px 断点，支部表强制 928px 内宽
- **现象**：现有截图只有 390 与 1440 两档；`styles.css` 只有 `@media (max-width: 768px)`；支部对比表 `min-width: 58rem`（928px），在 768–927px 视口只能横向滚动；page-sweep 未设置 viewport。
- **证据**：`docs/src/styles.css:493-494`（`pc-table-scroll` / `min-width: 58rem`）、`:562`（唯一 768px 断点）；`server/_audit_out/` 仅有 `*-390.png` / `*-1440.png`；`server/test/page-sweep.test.mjs` 检索 `setViewportSize` 无命中。
- **影响**：768/1024 平板的层级、焦点与横向滚动行为未取证，Round 1 的视觉结论不能外推；支部表在 iPad 竖屏必然出现内层横向滚动。
- **建议方向**：用 768×1024 与 1024×768 跑 U-04/U-05/U-06/U-08 四页，留存视口参数与截图；把 viewport 固化进 page-sweep。
- **严重度**：P1
- **可能冲突**：lens C 可能接受桌面证据；冲突点在是否把平板作为 Round 1 结项门槛。

### U-22 page-sweep 环境已恢复，但 7/7 工作台全红，失败集中在 P7 尺规与台账解析
- **现象**：`server/node_modules/playwright` 存在，Chromium 148.0.7778.96 可正常启动；实跑 `node --test test/page-sweep.test.mjs` 后 7 个真机普查全部失败，S1 / S19 也失败。P7 报表头 12px、首列 14px，与 `styles.css` 的新表档一致，疑为测试口径未同步；S1 报矩阵样本 2 < 基线 4；S19 报 README 页签句解析失效。
- **证据**：命令 `node --test test/page-sweep.test.mjs`（cwd=`server`）输出；`server/test/page-sweep.test.mjs:34`（import chromium）、`:55`（launch）；`docs/src/styles.css:4494-4508`（表头 `var(--text-sm)` / 首列 0.875rem）。
- **影响**：「缺 Chromium 不能判定」已不成立；当前红灯既可能是页面缺陷，也可能是守卫过期，不能直接当作视觉结论；Round 1 的取证方式已可用但结论尚未可信。
- **建议方向**：Round 1 先把失败分为「口径过期 / 页面缺陷 / 环境差异」三类，逐条归因；P7 与 S19 优先，因为它们影响全站结论。
- **严重度**：P1
- **可能冲突**：lens B/C 若引用 page-sweep 结论，需与 Lens A 的归因保持一致。

## 53 条 disposition

| 编号 | 结论 | 一句话理由 | 归属轮次 |
|---|---|---|---|
| U-01 | 已闭环 | 2026-10-18 概况重构后旧「优先队列」标题已下线，周报待审并入 `reportPending` 与待我处理计数（`work-overview.js:419-432,619`） | Round 2 |
| U-02 | 已闭环 | 「党员结构」标题与四阶段分布卡已随概况重构移除；仅剩 `secretary-overview.js:284-300` 无消费的死计算 | Round 2 |
| U-03 | 已闭环 | 宣传台 `weekly` 页签已于 2026-10-04 摘除，页头改为「档案归档（周/月周期报送）」，不再是独立模块 | Round 1 |
| U-04 | 确认 | 已收为「确认与录入 / 数据查看」两段，但确认段仍三卡纵排，且有 label/可点 div/prompt 三处可访问性缺口 | Round 1 |
| U-05 | 确认 | 三对象已用互斥视图钮分开，但视图钮缺 `aria-pressed`、招募浮窗缺 dialog 语义、折叠用 div onclick | Round 1 |
| U-06 | 已闭环 | 长页已拆为支部目录 + `branch-config.html` 四段导航；残留表档字号冲突与表单 `name` 缺失另记 | Round 1 |
| U-07 | 确认 | 人才库与活动参与仍用独立 `stateKey`（`org-talent-table` / `org-participation-summary`），共享筛选未定 | Round 2 |
| U-08 | 已闭环 | 已按「本组创建/承办（可写）」与「可见活动（只读）」分组，行有 role/tabindex/键盘委托 | Round 2 |
| U-09 | 确认 | 空态仍只有文案，`list-filter.js:265` 不支持动作插槽；子视图常驻但无 `aria-pressed` | Round 3 |
| U-10 | 需补证 | 只有 390/1440 截图，无 768/1024 视口证据；page-sweep 也未设 viewport | Round 1 |
| U-11 | 本轮不适用 | 议程「目的/预期产出」是字段与 DATA_MODEL 缺口，Lens A 无可比对的界面证据 | Round 4 |
| U-12 | 已闭环 | 服务端已用 `validateAgendaVoteTarget` 校验议题归属与讨论/表决类型（`committee.js:75-76`） | Round 4 |
| U-13 | 已闭环 | `resourceRowsForActor` 已按本支部过滤，党委未选支部不再返回整表（`branch-scope.js:180-199`） | Round 4 |
| U-14 | 本轮不适用 | 模板目录版本化/审批发布是制度与数据治理问题，非界面审查对象 | Round 4 |
| U-15 | 本轮不适用 | 考勤应到集合冻结与空白态语义属数据模型，Lens A 不判 | Round 4 |
| U-16 | 本轮不适用 | 「今天」六入口的角色/支部数据投影属数据权限，需真机抽样 | Round 4 |
| U-17 | 本轮不适用 | 成员流动两入口的权责门一致性属权限核对 | Round 4 |
| U-18 | 本轮不适用 | 「我的处置」视图权限与后端写门一致性属权限核对 | Round 4 |
| U-19 | 本轮不适用 | 知情查看下游越权/漏范围属权限核对 | Round 4 |
| U-20 | 本轮不适用 | 活动/专班/工作组成员镜像双写属数据一致性 | Round 4 |
| U-21 | 已闭环 | 服务端移出成员时已联动把 grants 置 revoked；仅 UI 缺「授权将一并撤销」提示 | Round 4 |
| U-22 | 确认 | Chromium 已可用且能实跑，但 7/7 工作台与 S1/S19 全红，需先归因再引用结论 | Round 1 |
| U-23 | 确认 | 全仓无「活动材料闭环」页面/路由，整页缺失，Lens A 无法评审 | Round 3 |
| U-24 | 需补证 | 产出块 chips 启停→保存是操作路径证据，静态代码不能替代真机录屏/E2E | Round 3 |
| U-25 | 本轮不适用 | `getMembers()` 只含种子属数据层缺陷，非视觉审查对象 | Round 4 |
| U-26 | 本轮不适用 | 测试文件整合属工程治理，不影响界面 | Round 4 |
| U-27 | 本轮不适用 | 成功路径覆盖率是测试口径问题 | Round 4 |
| U-28 | 本轮不适用 | 事假提前 1 天的分类边界属制度裁定 | Round 4 |
| U-29 | 本轮不适用 | 「全年/半年」考察口径属制度文本一致性 | Round 4 |
| U-30 | 本轮不适用 | 副职身份键是否兼并属角色数据模型裁定 | Round 4 |
| U-31 | 本轮不适用 | 解除组织者是否发更正通知属流程裁定 | Round 3 |
| U-32 | 本轮不适用 | 工作流状态机标签属流程定义，不是界面文案单点 | Round 4 |
| U-33 | 本轮不适用 | 按制度主体派生待办/改派属工作流能力缺口 | Round 3 |
| U-34 | 本轮不适用 | 服务端门与培养考察期拦人属权限/规则实现 | Round 4 |
| U-35 | 确认 | 组长台 9 个 tab 中仍无「我的任务」，成员台才有 `listMyProjectTasks` 承载面 | Round 3 |
| U-36 | 本轮不适用 | DATA_MODEL issues 补 `domain` 行属文档/数据模型 | Round 4 |
| U-37 | 需补证 | 「拟上会」全空态在演示库不可达，缺真机截图或构造空库证据 | Round 3 |
| U-38 | 本轮不适用 | 运行时「真装配成功」守卫属工程守卫 | Round 4 |
| U-39 | 本轮不适用 | 按角色/工作类型两张查表是否落系统属交互方案裁定 | Round 3 |
| U-40 | 本轮不适用 | 委员↔主题党日/活动写入权属权限设计 | Round 4 |
| U-41 | 本轮不适用 | 支委会档「未通过」处置属状态机裁定 | Round 3 |
| U-42 | 本轮不适用 | 培养联系人考察记录双向联动属流程设计 | Round 3 |
| U-43 | 本轮不适用 | 评测分跨文件口径不一致属文档一致性 | Round 4 |
| U-44 | 本轮不适用 | OPERATIONS_GUIDE 悬空指针属文档链接 | Round 4 |
| U-45 | 本轮不适用 | 「表单条目」轴落地属配置能力 | Round 4 |
| U-46 | 需补证 | `b3-1` 4/5 断言红缺失败日志与根因归因 | Round 4 |
| U-47 | 本轮不适用 | DATA_CONSISTENCY_CHECKLIST 索引未补属文档治理 | Round 4 |
| U-48 | 本轮不适用 | 搬迁盲区是否立常驻守卫属工程守卫 | Round 4 |
| U-49 | 本轮不适用 | 部署前四条限制与权限口径属部署/权限 | Round 4 |
| U-50 | 本轮不适用 | Windows 专有脚本与索引落点属工程/性能 | Round 4 |
| U-51 | 本轮不适用 | IAAA 入站接口与新增表属数据/接口设计 | Round 4 |
| U-52 | 已闭环 | 登录 IAAA 按钮、页内选支部、组织台「待确认入站」均已实现；残留异步提示与焦点问题另记 | Round 4 |
| U-53 | 确认 | 块决定 tab + 画布仍未实现，仅有 orchestration 纯函数内核（`orchestration.js:7-8`） | Round 4 |

## 本轮不适用

- U-11：议程字段与 DATA_MODEL 覆盖缺口，非 Lens A 可比对的界面证据；转 Round 4。
- U-14：党委模板目录版本化/审批发布属制度与数据治理；转 Round 4。
- U-15：考勤应到集合冻结与「应到未录」语义属数据模型；转 Round 4。
- U-16：「今天」六入口的角色/支部数据投影需账号抽样；转 Round 4。
- U-17：成员流动两入口权责门一致性属权限核对；转 Round 4。
- U-18：「我的处置」视图权限与后端写门一致性属权限核对；转 Round 4。
- U-19：知情查看下游越权/漏范围属权限核对；转 Round 4。
- U-20：活动/专班/工作组成员镜像双写属数据一致性；转 Round 4。
- U-25：`getMembers()` 只返回种子、不含 server 新建成员属数据层缺陷；转 Round 4。
- U-26：测试文件整合属工程治理；转 Round 4。
- U-27：成功路径覆盖率是测试口径问题；转 Round 4。
- U-28：事假提前 1 天是否单列属制度裁定；转 Round 4。
- U-29：「全年/半年」考察口径属制度文本一致性；转 Round 4。
- U-30：副职身份键是否兼并属角色数据模型裁定；转 Round 4。
- U-31：解除组织者是否发更正通知属流程裁定；转 Round 3。
- U-32：工作流状态机标签属流程定义；转 Round 4。
- U-33：按制度主体派生待办/改派属工作流能力缺口；转 Round 3。
- U-34：服务端独立门与培养考察期拦人属权限/规则实现；转 Round 4。
- U-36：DATA_MODEL issues 补 `domain` 行属文档/数据模型；转 Round 4。
- U-38：运行时「真装配成功」守卫属工程守卫；转 Round 4。
- U-39：两张查表无同构入口属交互方案裁定；转 Round 3。
- U-40：委员↔主题党日/活动写入权层属权限设计；转 Round 4。
- U-41：支委会档「未通过」处置属状态机裁定；转 Round 3。
- U-42：培养联系人考察记录双向联动属流程设计；转 Round 3。
- U-43：评测分跨文件口径不一致属文档一致性；转 Round 4。
- U-44：OPERATIONS_GUIDE 悬空指针属文档链接；转 Round 4。
- U-45：「表单条目」轴落地属配置能力；转 Round 4。
- U-47：DATA_CONSISTENCY_CHECKLIST §0.2 索引未补属文档治理；转 Round 4。
- U-48：目录搬迁三类盲区是否立常驻守卫属工程守卫；转 Round 4。
- U-49：部署前四条限制及权限口径属部署/权限；转 Round 4。
- U-50：Windows 专有脚本与 S2 索引落点属工程/性能；转 Round 4。
- U-51：IAAA 入站接口信息与新增表属数据/接口设计；转 Round 4。


---

## 原文件：2026-10-round1-lens-b.md

# Lens B — design-with-taste

> 审查口径：Simplicity（主次与渐进披露）/ Fluidity（空间连续与动效）/ Delight（选择性强调与空态）。
> 只判「这一屏应该先看什么、什么该退后」，不复述控件级规范。
> 审查时间：2026-10-19。证据均指向当前工作区代码，不引用 lens A / lens C 结论。

## 深审发现

### U-01 「待我处理」计数不含「待答复」周报
- **现象**：全局概况的「待我处理」区条数与结论带里的「待答复」不是同一集合。`_buildActionItems()` 只收待办组、文件确认、汇报请求/我的汇报、活动、专班、条线缺口；支书待审周报只进入第四个指标「待答复」，没有进入「待我处理」列表。于是标题说「待我处理」，溢出行「共 N 项」却不含周报待审。
- **证据**：`docs/src/components/governance/work-overview.js:128-135`（四指标定义）、`:431-435`（`totals.actions = actionItems.length`）、`:658-772`（actionItems 组装，无 `getSecretaryPendingReports`）、`:612-617`（周报待审只写入 `answerCount`）；`docs/src/entries/tabs/secretary/todo-tab.js:363`（周报待审在待办页另有独立区）。
- **影响**：用户看到「待答复 3」和「共 6 项 · 去待办」会默认这是同一批事；实际两处口径不同。对支书的高频首屏，这会造成「我处理完了，为什么数字还在」的二次核对成本。
- **建议方向**：二选一——把待审周报作为 `kind: 'report'` 纳入 actionItems，或把该区标题改为「待办与缺口」并把「待答复」做成同区筛选；不要继续用两个名字说两套集合。
- **严重度**：P2
- **可能冲突**：lens A（列表/计数一致性）

### U-02 「党员结构」标题口径
- **现象**：审计底表指向的卡片已不存在。`secretary/overview-tab.js` 现仅 32 行，整体委托三层骨架；三层是「结论带 / 条线 / 待我处理」，`docs/src` 已搜不到「党员结构」标题，原四阶段分布也不再出现在概况首屏。
- **证据**：`docs/src/entries/tabs/secretary/overview-tab.js:1-32`；`docs/src/components/governance/work-overview.js:483-511`（三层 DOM，无结构分布卡）；`docs/src` 内 grep「党员结构」0 命中。
- **影响**：原误读入口消失，首屏主次由「逾期 / 待我处理」承担，符合渐进披露；本条不再有视觉风险。
- **建议方向**：结项。若未来把四阶段分布放回概况，标题必须写成「队伍结构（含积极分子 / 发展对象 / 预备党员）」，不得复用「党员结构」。
- **严重度**：P2
- **可能冲突**：无

### U-04 纪检考勤：两级拆分后仍有平权竞争
- **现象**：已拆成「考勤 / 补课」一级分段 + 「确认与录入 / 数据查看」二级视图，方向正确。但「确认与录入」内仍是三张平权卡（待确认考勤、出勤申诉、会议考勤录入），会议卡把「上传位按会议类型分」在同一屏讲了两次；「数据查看」把矩阵与全量总表两张大表纵向串联，矩阵区又用「活动下拉 + 活动名搜索 + 起止日期」四种控件表达三类筛选；表格卡顶部并排 4 个等权低频动作（导出 CSV / 出勤率汇总 / 打印 / 提交支委会），没有唯一主动作。
- **证据**：`docs/src/entries/tabs/disc/attendance-tab.js:181-198`（两级视图与三卡顺序）、`:825-835`（`<p>` 与 `<details>` 重复同一口径）、`:1085-1094`（活动下拉 + 名称搜索 + 两个日期同权）、`:1193-1198`（4 个 `btn-outline` 等权）、`:609-614`（卡头常驻 4 个计数，其中「出勤自动确认」不可操作）。
- **影响**：纪检每天的第一动作应是「确认异常」，现在却要和「录会议考勤」「申诉」「导出」争夺首屏注意力；数据视图的四种筛选用两套方式说同一件事，用户要先猜哪套生效。
- **建议方向**：确认队列设为 process 视图唯一主角；会议录入降为页尾折叠或二级入口；申诉无数据时不渲染；矩阵筛选合并为「活动 + 时间区间」一套并删掉重复的名称搜索；表格卡四个低频动作收进一个「导出 ▾」菜单，主动作只留「提交考勤统计至支委会」。
- **严重度**：P1
- **可能冲突**：lens A（筛选/表单规范）、lens C（视觉层级）

### U-05 专班管理：三视图已拆，详情六分区仍平铺
- **现象**：顶层已拆成「专班工作组 / 活动工作组 / 报名总表」，原三类对象混排大幅缓解。残留问题在详情面板：打开一个专班后同时平铺 6 个同权分区（成员与授权、任务与产出、历史分工、核验与代录、报名与记录、收尾与复盘），其中「历史分工」「核验与代录」是一次性迁移/清理对象，却与核心「任务与产出」同字号同分隔；卡片上「撤销并删除」与「启动专班」并排同重，删除前连弹两次原生 `window.confirm`。
- **证据**：`docs/src/entries/tabs/org/taskforce-tab.js:414-440`（6 分区同权）、`:1331-1334`（主/破坏动作并排）、`:276-283`（两次 `window.confirm`）；就地展开位置见 `:454-464`（这点是对的）。
- **影响**：进入专班后第一眼无法判断「我现在该做什么」；低频治理块占据与核心任务相同的阅读位；删除动作使用浏览器原生对话框，视觉上脱离主题，也打断「这个工作台是一个空间」的感觉。
- **建议方向**：详情首屏只留「任务与产出 + 成员与授权」；历史分工 / 核验与代录折叠为「历史迁移」；破坏动作收进「更多」并与主按钮拉开距离；两次 `window.confirm` 换成既有 `components/ui/modal.js` 的确认弹层。
- **严重度**：P1
- **可能冲突**：lens A（确认弹窗规范）、lens C（按钮主次）

### U-06 支部管理：长页已拆，目录页主色不唯一
- **现象**：原「支部档案 + 换届向导 + 部署自查」长页已拆：`branches-tab.js` 只剩目录表，配置 / 向导 / 部署自查移到独立 `branch-config.html`。目录页残留问题是一屏出现 N+1 个同主色按钮：页头「新建支部」是 `btn-accent`，每行「支部设置」也是 `btn-accent`，旁边再跟一个「查看该支部」。实跑 page-sweep 还读到该表表头 12px、首列 14px（期望统一 13px），说明首列强调是意外的而不是设计的。
- **证据**：`docs/src/entries/tabs/party-committee/branches-tab.js:32`（新建支部 `btn-accent`）、`:60`（行内 `btn-accent` + `btn-outline`）；`docs/src/entries/pages/branch-config-entry.js:167-173`（配置页挂载）；实跑 `node --test test/page-sweep.test.mjs` 的 P7 读数：`支部管理` TH 全部 12px、TD「光华管理学院本科生党支部本科生」14px。
- **影响**：页面级主色不再唯一，用户会犹豫「先点哪一个设置」；表格三级字号（12 / 13 / 14）让「第一列最重要」变成偶然结果。
- **建议方向**：主色只留给页级「新建支部」；行内「支部设置」降为 `btn-outline` 或文字链接，「查看该支部」降为行尾次级链接；表头与数据格统一 13px，靠字重而非字号建立首列层级。
- **严重度**：P2
- **可能冲突**：lens A（一屏一个主按钮 / 字号档）、lens C（视觉层级）

### U-08 组长「本组活动」：范围已说清，筛选仍要筛两次
- **现象**：范围文案已按支书口径改名并拆成两组：「本组创建 / 承办 · 可写入」与「可见活动（只读）· 支部级 / 定向下发」，原「本组活动含支部其他活动」的误读已消除。残留的是同一页两条列表各接一套检索条（同一组 keyword / facets、两个 `stateKey`），数据超过 8 行时上下出现两条几乎相同的筛选行；顶部说明句又与两组标题重复表达同一件事。
- **证据**：`docs/src/entries/tabs/leader/write-tab.js:184`（说明句）、`:190-194`（两组标题）、`:214-219`（两次 `renderFilteredList`，`stateKey` 分别为 `leader-write-activity-list` / `leader-write-activity-readonly-list`）。
- **影响**：用户回答「本月本组有哪些活动」要维护两套筛选状态；首屏三处说同一件事，增加噪音。
- **建议方向**：保留两组语义，但共用一条筛选条，或让只读组默认折叠为「另见 N 条只读活动」；删掉顶部说明句，让分组标题自己说话。
- **严重度**：P2
- **可能冲突**：无

### U-23 活动材料闭环：流程终点没有「房间」
- **现象**：全站页面清单中没有「活动材料闭环」承载面；支委会的「要求组织者复盘」只能进入单场 `activity.html` 操作，跨活动「哪些场次材料 / 复盘未收口」没有一张清单。帮助文档把终点拆给「活动详情 + 宣传台档案归档」，但没有任何一屏能回答「还差哪几场」。
- **证据**：`docs/` 根页面清单（17 个：about / activity / archive / branch-config / feedback / help / index / login / messages / notice / party-committee-meeting / person / search / settings / taskforce / thought-report / wizard + 7 个工作台，无闭环页）；`docs/src/entries/pages/activity-entry.js:247-267`（追加复盘仅嵌在单场详情）；`.ctx/REVIEW_QUEUE.md:349`（B-3 仍未建）。
- **影响**：这是一个「没有房间」的流程终点。支委会知道要收材料，但只能凭记忆逐场打开；低频、高责任的治理动作被推给用户的记忆，而不是界面。
- **建议方向**：Round 3 建轻量「活动闭环台」：活动 / 归档 / 复盘 / 材料 / 缺口 / 下一步；只做清单 + 下钻，不复制复盘表单。入口挂支书台「活动管理」或党委知情面。
- **严重度**：P1
- **可能冲突**：lens A（页面结构与路由）、lens C（新页面视觉）

### U-52 IAAA 三步：主链已闭环，等待态缺少下一步
- **现象**：三步 UI 已落：登录页「统一身份认证登录」→ 回跳 hash 落地 → 未归属时就地「选择支部」→ 支部台「待确认入站」卡（确认 / 驳回）。原「承载面为 0」不成立。残留是失败 / 等待态文案偏技术化（「会话已失效」「HTTP 500」），且选支部提交后只有一行「等待支部确认」，「刷新确认状态」按钮在面板外。
- **证据**：`docs/src/entries/pages/login-entry.js:236-258`（登录按钮）、`:261-276`（回跳落地）、`:174-203`（选择支部面板）、`:206-221`（提交后文案）；`docs/src/entries/tabs/org/member-flow-tab.js:131-186`（待确认入站卡）。
- **影响**：主流程闭环；失败态对非技术用户不可读，等待态没有明确指出「现在我该做什么」。
- **建议方向**：把 `HTTP ${status}` 换成「服务暂时不可用，请稍后重试」；提交后把「刷新确认状态」移到等待提示旁并作为唯一主动作。
- **严重度**：P2
- **可能冲突**：无

### U-53 块决定 tab + 画布：只有内核，没有编辑面
- **现象**：当前可配置的是 tab 级显隐 / 顺序（`config.modules.hiddenTabIds` / `tabOrder`，设置页可拖拽）与活动产出块级启停 / 排序（`config.blocks.outputBlocks`）；「块决定 tab」与画布编辑器只有纯函数内核，没有画布 UI。
- **证据**：`docs/src/services/branch/branch.js:29-30`（tab 级策略）、`:107-118`（产出块策略）；`docs/src/workflow/blocks/orchestration.js:5-8`（自述「L4 拖拽编排此前只有远期愿景」）；`docs/src/entries/pages/settings-entry.js:345`（tab 行拖拽）。
- **影响**：这是结构性能力缺口，不是视觉缺陷。它决定「支部自治」目前只能按页签粒度表达，用户无法把「块」当作一等对象组合自己的工作台。
- **建议方向**：按 Round 4 方案稿推进；若先做最小版，先在设置页以只读清单展示「块 → 所属 tab」的映射，让用户理解关系，再谈拖拽。
- **严重度**：P2
- **可能冲突**：lens C（画布视觉）

### U-09 项目分工空态：第一印象是死胡同
- **现象**：「我的任务」空态只有一行灰字「你暂无可承接的项目任务」；「我的分工」空态是「你暂未参与任何项目」。两处都没有动作，也没有提示可以切到上方另一个子视图。
- **证据**：`docs/src/entries/tabs/visitor/projects-tab.js:209`、`:152`；`docs/src/components/ui/list-filter.js:265`（空态只输出 `<p>`）；`docs/src/components/ui/empty-state.js:19-23`（已有可带动作的空态单一源，但本页未调用）。
- **影响**：空态是首次进入的第一印象。出口其实就在上方三个子视图里，界面却没有指出来，用户会以为「这里没有我的事」。
- **建议方向**：用 `emptyStateHtml('你暂无可承接的项目任务', { actionHtml: ... })`：「我的任务」空态给「去看我的分工」，「我的分工」空态给「查看全局分工」；只给一个动作。
- **严重度**：P2
- **可能冲突**：无

### U-35 组长台缺「我的任务」：角色工作台的空间断裂
- **现象**：组长台 10 个 tab 中没有「我的任务」；`listMyProjectTasks` 只在成员台「项目分工」消费。组长作为某场支部级活动的深度参与者时，被分配的任务在组长台无处可见，只能换到成员台。
- **证据**：`docs/src/capabilities/leader-workspace.js:28-80`（10 个 tab 清单）；`docs/src/entries/tabs/visitor/projects-tab.js:180-213`（任务清单唯一承载面）。
- **影响**：用户以组长身份登录后，自己承担的工作不在「我的职责」里；组长台因此更像一个管理台，而不是「我的工作台」。
- **建议方向**：Round 3 在组长台增加「我的任务」，或在「本组活动」页顶加一条「分给我的任务」，复用 `listMyProjectTasks` 与现有卡片，不新建数据源。
- **严重度**：P1
- **可能冲突**：lens A（页签数量与信息架构）

### U-12 议程归属校验：已闭环
- **现象**：服务端 `POST /agenda-votes` 已在写入前校验 `agendaItemId` 属于该活动议程，并拒绝讨论项直接表决；原「可写孤儿票 / 跨活动议题 ID」不成立。
- **证据**：`server/routes/committee.js:75-76`；`docs/src/services/activity/agenda-relations.js:83-92`。
- **影响**：无可见界面影响；错误表态会得到可读的 400 文案（「议程项不存在或不属于该活动」）。
- **建议方向**：结项。若前端仍有兜底提示，确保把该 error 原文显示在表决卡内，而不是只弹 toast。
- **严重度**：P2
- **可能冲突**：无

### U-13 多支部边界：已闭环
- **现象**：服务端资源读取已统一经 `resourceRowsForActor` 过滤；`GET /api/v1/:resource` 与 `/bootstrap` 都按支部收敛（党委未选支部时只回支部目录摘要 / 党委通知）。原「接口返回整表」不成立。
- **证据**：`server/routes/resources/index.js:116`、`:573`；`server/routes/resources/branch-scope.js:180-200`。
- **影响**：前端「支部筛选」不再是一句空承诺；视觉层没有直接问题。
- **建议方向**：结项。Round 4 可用双支部账号抽样做一次真机确认。
- **严重度**：P2
- **可能冲突**：无

### U-21 撤员与授权：已闭环
- **现象**：工作组撤员时同时把该人的 `workgroup_grants` 置为 `revoked`，写 `revokedBy` / `revokedAt` / `revocationReason: membership-removed`，与成员 `removed` 同一事务落库；「撤员不撤授权」不成立。
- **证据**：`server/routes/resources/workgroup-routes.js:639-648`、`:49-54`。
- **影响**：项目卡片上不会再出现「已移出但仍有组织者徽章」的幽灵成员，权限留痕可追溯。
- **建议方向**：结项。Round 4 可补一条「撤员后前端卡片即时消失」的真机断言。
- **严重度**：P2
- **可能冲突**：无

### U-10 平板与深层交互：没有证据，也没有 769–1023 规则
- **现象**：仓库内只有 1440 与 390 两档截图（`.tmp-ui4/`、`server/_audit_out/`），没有任何 768×1024 或 1024×768 证据；CSS 响应式档位是 640 / 768 / 769 / 820 / 1024，`styles.css` 把 `max-width: 768px` 标成「Tablet」，但 769–1023 没有专门布局规则；`page-sweep` 未传 `viewport`（Playwright 缺省 1280×720）。
- **证据**：`.tmp-ui4/` 与 `server/_audit_out/` 的文件名（仅 1440 / 390）；`docs/src/styles.css:562,571,2763,2813,3198,3959`；`server/test/page-sweep.test.mjs:55`（`chromium.launch` 未设视口）。
- **影响**：Round 1 关于「长页 / 混排」的结论只在桌面与手机成立；平板横屏（1024）恰好是支委最可能的使用姿态，当前无证据。矩阵横向滚动、详情就地展开、页签溢出也没有在触控下验证。
- **建议方向**：补 768×1024 与 1024×768 两档，重点看页签条箭头与末枚 tab 是否被裁、矩阵首列吸附、详情展开后的滚动位置；把视口写进 `page-sweep` 或独立脚本。
- **严重度**：P1
- **可能冲突**：lens A（响应式规则）、lens C（视觉）

### U-22 page-sweep：环境已通，实跑有红
- **现象**：环境层已具备 Playwright Chromium（本机 `ms-playwright/chromium-1234`、`chromium_headless_shell-1234`，`server/node_modules/playwright` 在位），原「缺 Chromium 不能判定页面失败」的障碍已消除。实跑 `node --test test/page-sweep.test.mjs` 退出码 1，至少三处断言红：P7 字号离群（党委台「支部动态 / 支部管理」表头 12px、首列 14px，期望 13px）、S1 矩阵样本 2 条少于基线 4、S19 README 未解析到「各工作台逐枚页签（共 N 个）」。
- **证据**：实跑命令与读数（2026-10-19，`server/` 目录）；`server/test/page-sweep.test.mjs:55`（浏览器启动）、`:341`（P7 断言）、`:500`（S1）、`:560`（S19）。
- **影响**：page-sweep 可以跑，但当前不能作为「页面全绿」的证据；且它只覆盖分页 / 字号 / pageerror，不覆盖本轮的主次与层级判断。
- **建议方向**：先把 P7 / S1 / S19 的红逐一归因（是规范变更还是实现回归）；再把 page-sweep 作为回归基线，另补一条平板视口用例，不要把它扩成视觉审计。
- **严重度**：P1
- **可能冲突**：lens A（字号与规范断言）

## 53 条 disposition

| 编号 | 结论 | 一句话理由 | 归属轮次 |
|---|---|---|---|
| U-01 | 确认 | 「待我处理」的 actionItems 不含支书待审周报，计数与「待答复」不同源（`work-overview.js:431-435,612-617`） | Round 2 |
| U-02 | 已闭环 | 原「党员结构」卡已随 2026-10-18 三层骨架删除，现无该标题与四阶段分布 | Round 1 |
| U-03 | 已闭环 | 页头与能力清单均已改为「档案归档（周/月周期报送）」，周报页签已摘除 | Round 1 |
| U-04 | 确认 | 已做两级拆分，残留会议录入口径重复与四个等权低频动作 | Round 1 |
| U-05 | 确认 | 顶层三视图已拆，详情六分区仍平权，破坏动作与主按钮并排 | Round 1 |
| U-06 | 已闭环 | 支部管理已收敛为目录表，配置移到独立 `branch-config.html` | Round 1 |
| U-07 | 确认 | 人才库与活动参与同页两条筛选（`stateKey` 独立、facet 相同），需重复操作 | Round 2 |
| U-08 | 已闭环 | 已按「可写入 / 只读」分组并改名，范围文案误读消除 | Round 2 |
| U-09 | 确认 | 两处空态都只有灰字，无动作也不指向另一子视图 | Round 3 |
| U-10 | 确认 | 无平板截图、无 769–1023 专项规则、page-sweep 未设视口 | Round 1 |
| U-11 | 本轮不适用 | 议程目的/预期产出属数据模型，视觉层无可判界面 | Round 4 |
| U-12 | 已闭环 | 服务端已校验议题归属并拒绝讨论项直接表决（`committee.js:75`） | Round 4 |
| U-13 | 已闭环 | 资源读取与 bootstrap 均已按支部过滤（`resources/index.js:116,573`） | Round 4 |
| U-14 | 本轮不适用 | 模板目录版本化/审批发布无用户界面 | Round 4 |
| U-15 | 需补证 | 矩阵已有「未录/非应/待冻」三态，但冻结名单覆盖率需真机核 | Round 4 |
| U-16 | 需补证 | 六角色投影需账号抽样，视觉审查无据 | Round 4 |
| U-17 | 需补证 | 两入口权责门与数据一致性需双账号实测 | Round 4 |
| U-18 | 需补证 | 需逐角色读写测试确认视图权限与写门一致 | Round 4 |
| U-19 | 需补证 | 需按知情范围逐角色核对可见条目 | Round 4 |
| U-20 | 需补证 | 三套成员镜像的四条同步路径需集成测试 | Round 4 |
| U-21 | 已闭环 | 撤员与授权撤销已同事务落库并留痕（`workgroup-routes.js:639-648`） | Round 4 |
| U-22 | 确认 | Chromium 已具备；实跑退出码 1，P7/S1/S19 至少三处红 | Round 1 |
| U-23 | 确认 | 全站仍无「活动材料闭环」页，只有单场详情内嵌追加复盘 | Round 3 |
| U-24 | 需补证 | 缺 chips 启停→保存路径的真机录屏 | Round 3 |
| U-25 | 需补证 | api 形态 `getMembers()` 是否仍只回种子未实测（需服务端水合证据） | Round 4 |
| U-26 | 本轮不适用 | 测试文件整合无界面层 | Round 4 |
| U-27 | 本轮不适用 | 成功路径覆盖率无界面层 | Round 4 |
| U-28 | 本轮不适用 | 事假时限归类属制度裁定 | Round 4 |
| U-29 | 本轮不适用 | 考察档案「全年/半年」属文档口径 | Round 4 |
| U-30 | 本轮不适用 | 副职身份键是否兼并属角色定义 | Round 4 |
| U-31 | 本轮不适用 | 更正通知策略属流程裁定 | Round 3 |
| U-32 | 本轮不适用 | 工作流状态机标签属文案/流程层 | Round 4 |
| U-33 | 本轮不适用 | 按主体派生待办/改派属流程能力 | Round 3 |
| U-34 | 本轮不适用 | 服务端独立门与培养期拦人属接口层 | Round 4 |
| U-35 | 确认 | 组长台 10 个 tab 无「我的任务」，任务清单只在成员台 | Round 3 |
| U-36 | 本轮不适用 | DATA_MODEL 字段表属文档 | Round 4 |
| U-37 | 需补证 | 「拟上会」全空场景未真机点检 | Round 3 |
| U-38 | 本轮不适用 | 运行时装配守卫属服务端 | Round 4 |
| U-39 | 本轮不适用 | 两张查表是否落系统未定，无现成界面 | Round 3 |
| U-40 | 本轮不适用 | 委员写入权层属权限模型 | Round 4 |
| U-41 | 本轮不适用 | 支委会档「未通过」处置属状态机裁定 | Round 3 |
| U-42 | 本轮不适用 | 培养联系人双向联动属流程裁定 | Round 3 |
| U-43 | 本轮不适用 | 评测分口径属文档一致性 | Round 4 |
| U-44 | 本轮不适用 | OPERATIONS_GUIDE 悬空指针属文档 | Round 4 |
| U-45 | 本轮不适用 | manifest「表单条目」轴属数据契约 | Round 4 |
| U-46 | 需补证 | `b3-1` 断言红需重跑并保留日志 | Round 4 |
| U-47 | 本轮不适用 | 检查清单索引属文档 | Round 4 |
| U-48 | 本轮不适用 | 目录搬迁守卫属工程 | Round 4 |
| U-49 | 本轮不适用 | 部署前限制属服务端/配置 | Round 4 |
| U-50 | 本轮不适用 | Windows 脚本与 S2 索引属工程 | Round 4 |
| U-51 | 本轮不适用 | IAAA 服务端已落，前端三步由 U-52 覆盖 | Round 4 |
| U-52 | 已闭环 | 登录、选支部、支部确认三步 UI 均已落 | Round 4 |
| U-53 | 确认 | 只有 tab 级与产出块级策略，无「块决定 tab」画布 | Round 4 |

## 本轮不适用

- U-11：会议议程「目的/预期产出」字段属数据模型与持久化，视觉层无法判定；转 Round 4。
- U-14：党委模板目录的版本化/审批发布没有用户界面；转 Round 4。
- U-26：测试文件整合是工程债，不影响任何一屏；转 Round 4。
- U-27：成功路径覆盖率是测试口径；转 Round 4。
- U-28：事假提前 1 天的归类边界属制度裁定；转 Round 4。
- U-29：考察档案「全年 / 半年」属跨文档口径；转 Round 4。
- U-30：副职身份键是否兼并属角色定义；转 Round 4。
- U-31：解除组织者指定是否发更正通知属流程策略；转 Round 3。
- U-32：工作流状态机「待支委扩大会讨论 / 已审批」属文案与流程层，视觉 lens 不裁；转 Round 4。
- U-33：按制度主体派生待办 / 改派属流程能力；转 Round 3。
- U-34：服务端独立门、培养考察期拦人属接口与权限；转 Round 4。
- U-36：DATA_MODEL issues 字段表属文档；转 Round 4。
- U-38：运行时「真装配成功」守卫属服务端；转 Round 4。
- U-39：两张查表是否落系统尚未定，没有现成界面可审；转 Round 3。
- U-40：委员↔主题党日/活动写入权层属权限模型；转 Round 4。
- U-41：支委会档「未通过」处置属状态机裁定；转 Round 3。
- U-42：培养联系人考察记录双向联动属流程裁定；转 Round 3。
- U-43：评测分 85 / 79 / 78 / 97 并存属文档口径；转 Round 4。
- U-44：OPERATIONS_GUIDE 指向不存在的根 README 章节属文档；转 Round 4。
- U-45：manifest「表单条目」轴未落地属数据契约；转 Round 4。
- U-47：DATA_CONSISTENCY_CHECKLIST §0.2 索引属文档；转 Round 4。
- U-48：目录搬迁三类盲区是否立守卫属工程；转 Round 4。
- U-49：部署前四条限制与权限口径属服务端/配置；转 Round 4。
- U-50：Windows 专有脚本与 S2 索引无落点属工程；转 Round 4。
- U-51：IAAA 入站服务端已落，前端三步由 U-52 覆盖；转 Round 4。


---

## 原文件：2026-10-round1-lens-c.md

# Lens C — frontend-design

> 审查时点：2026-10-19（当前 HEAD）。未读取 lens-a / lens-b。
> 取证方式：代码定位 + Chromium 真机量测（1440×900 / 1024×768 / 768×1024 / 390×844）+ `server/test/page-sweep.test.mjs` 实跑。
> 视觉主张：本系统已有明确方向——党建红顶栏、华文中宋标题、哑光中性底、金色单一强调色、纸面式卡片。问题不在「没有风格」，而在**风格在具体页面里没有形成自己的信息主张**：大量页面仍停在「白卡 + 数据表 + 描边按钮」的通用后台句式，类型、色彩与层级没有替场景做决定。

## 深审发现

### U-02 「党员结构」下线后，替换它的结论带把「在办」做成了不可行动的大数
- **现象**：2026-10-18 的六台统一概况已没有「党员结构」，改为「四个数 / 条线表 / 待我处理」三层。但四个数里「230 在办」由纪检 195 条考勤记录 + 补课 + 考察相加而成，视觉上却被压到 18px 灰字；「2 待答复」反而与 67 逾期同为 26px。条线表同一行混用 12px 表头、13px 正文、14px 首列。
- **证据**：`docs/src/components/governance/work-overview.js:127-135,163-168,419-429,437-447`；`docs/src/styles.css:4494-4509`。真机 1440 量测：四个指标块宽 138/119/96/92px，数值字号 26/26/18/26px；`page-sweep` P7 命中 `全局概况` 的 `TH 12px` 与 `TD 14px`（应 13px）。
- **影响**：首屏最大的数字是最不可行动的存量，且它把考勤流水伪装成「工作事项」；条线表的三种字号让首列读起来像标题、其余列像注脚，横向比较不稳定。整体读感接近通用 KPI 看板，而不是支书的工作台。
- **建议方向**：把「在办」改名或拆开（如「在办事项 / 考勤记录」），考勤流水不进「在办」；结论带按「需我处理 / 风险 / 存量」重排视觉权重；表格回到 13px 单档，若要表头更轻就用 12px + 更强的字重/字距，而不是让首列变 14px。
- **严重度**：P1
- **可能冲突**：可能与 lens B 的「结论带已经足够克制」冲突；lens A 可能认为 muted 灰仍满足对比度，不把它当问题。

### U-04 纪检考勤拆成两段后，仍是两排同款小钮 + 每段继续堆多类对象
- **现象**：一级「考勤 / 补课」与二级「确认与录入 / 数据查看」是两排视觉完全相同的 30px `.btn-tab`，没有组标签；「确认与录入」里同时放待确认队列、出勤申诉、会议考勤录入表单；「数据查看」里同时放人×活动矩阵与全量总表。页面仍是一段长滚动，只是把原来的四类对象换成了 2×2 的堆叠。
- **证据**：`docs/src/entries/tabs/disc/attendance-tab.js:52-55,64-72,181-199`；真机 390：三张卡、页面底 1562px，两排钮均 30px；页面 27 个 11px 文本节点，含关键状态「请假 / 超期」；`docs/src/styles.css:4584-4592`（状态徽标 11px/500）。
- **影响**：第一次进入的纪检委员看到两排长得一样的钮，无法从形状判断哪一排改变整个工作面；异常队列与会议录入表单争同一视野；最需要被看见的「请假/超期」反而用全页最小字号承载。
- **建议方向**：只保留一排互斥视图，或把「录入」收成队列旁的明确动作（侧滑/弹窗），不让它常驻页面；「考勤 / 补课」若确实切换整个工作面，应使用更强的分区头而不是第二排小钮；异常状态徽标升到 12px。
- **严重度**：P1
- **可能冲突**：可能与 lens B 的「两段式已足够、少即是多」冲突；lens A 可能更关注 tab 的 ARIA 角色而不是视觉层级。

### U-05 专班管理已按对象分段，但看板三色与页签溢出让它更像通用 Trello
- **现象**：三个视图钮（专班工作组 / 活动工作组 / 报名总表）已经把对象拆开，原「三类对象混排」基本解决。但默认看板给三个状态桶各配一个饱和色头（琥珀 / 紫 / 蓝），与全站金色强调色不同族；同时页签条在 1440 宽屏已宽于容器。
- **证据**：`docs/src/entries/tabs/org/taskforce-tab.js:68-91,108-119`；真机 1440：桶头计算色分别约 `#823F03`、`#53378F`、`#234E93`（6% 同色底），页签滚区 `scrollWidth 1279 / clientWidth 1152`，右箭头已出现。
- **影响**：三色桶头让页面像一张独立的项目管理板，无法复用全站「状态色 = 同一套语义」的学习；1440 桌面就藏起后半段页签，用户要靠箭头猜还有什么。
- **建议方向**：桶头回到「中性底 + 一个状态色点」，或映射既有状态色；视图切换用一个分组标签说明它是「视图」而非「页签」；≥1280 时改两行分组或溢出菜单，不把 12 个页签塞进单行。
- **严重度**：P2
- **可能冲突**：可能与 lens B 认为「三色桶有节奏、能快速分列」冲突；lens A 可能接受当前对比度。

### U-06 党委支部管理已从长页改成独立配置页，但目录本身仍是一张通用数据表
- **现象**：支部管理已只保留「支部目录」，换届向导/部署自查移到 `branch-config.html` 的四个分区，原来的叠长页问题已闭环。但目录是单卡六列表格：1440 下整页在 406px 处结束，下面大片空白；390 下表格宽约 965px，操作列在横向滚动外。
- **证据**：`docs/src/entries/tabs/party-committee/branches-tab.js:26-65`（六列、操作在最后一列）；`docs/src/styles.css:493`（`.pc-table-scroll` 仅负责横滚）；真机 1440 `cardBottom=406`，390 表格 `right=965`、页面 `scrollWidth=390`。配置页分区见 `docs/branch-config.html:35-47`、`docs/src/entries/pages/branch-config-entry.js:167-173`。
- **影响**：手机上唯一能进入支部的「支部设置 / 查看该支部」被推到屏外；桌面上目录没有用空间做支部间比较（活动负荷、名册健康），看起来像数据库后台，而不是党委治理面。
- **建议方向**：窄屏把操作列前置或吸底，避免横向找按钮；桌面增加一个可比较的支部级指标/视觉（如支部卡片 + 名册/活动概览）；目录页承担「选支部」，不要再把配置表单塞回同一页。
- **严重度**：P2
- **可能冲突**：可能与 lens B 的「目录就应该安静」冲突；lens A 会同意操作列不可达属于可用性问题。

### U-08 「本组活动」的范围修正是小字，标题仍在过度承诺
- **现象**：2026-10-18 已把列表拆成「本组创建 / 承办（可写入）」与「可见活动（只读）支部级 / 定向下发」，并加了一句范围说明；但页签名仍是「本组活动」，说明是 12px 灰字，两组列表同处一张卡、仅用虚线分隔。
- **证据**：`docs/src/capabilities/leader-workspace.js:61`；`docs/src/entries/tabs/leader/write-tab.js:178-195`；真机 1440 可见「可写入 · N 条」与「支部级 / 定向下发 · N 条」两组计数，说明文字 12px。
- **影响**：组长扫页签时仍会先理解为「只有本组」，范围纠正要靠读小字；一张卡里出现两组不同权限的数据，容易把只读活动当成可编辑。
- **建议方向**：页签改为「活动（本组可写）」或直接「活动」；把范围说明提升为标题旁的 13px meta；只读组拆成独立 section/card，给它自己的表头与视觉边界。
- **严重度**：P2
- **可能冲突**：可能与 lens B 的「小字说明已经足够」冲突。

### U-23 活动材料闭环仍没有自己的承载面
- **现象**：活动结束后的材料闭环仍散落在组长台活动子记录与宣传台「档案归档」里；没有「活动材料闭环」页、tab 或独立区块，也没有一个面向组织者的「还缺什么 / 交给谁 / 到哪一步」视图。
- **证据**：`docs/src/capabilities/prop-workspace.js:22-72`（9 个页签，无材料闭环）；`docs/src/entries/tabs/prop/archive-tab.js:224-296`（审核、归档推进、外发动作都嵌在归档页）；`docs/` 页面清单无 materials 页面。
- **影响**：组织者完成活动后无法在一个地方确认材料是否齐、该交给谁；闭环靠记忆和多个上传块拼起来。这是当前最像「未成品」的功能缺口，而不是审计表上的一个勾选项。
- **建议方向**：在活动详情内做一个闭环块（材料清单 + 上传/提交 + 接收方状态 + 历史），或建一个跨角色收件页；沿用「档案归档」已有的状态词，不新造第二套。
- **严重度**：P1
- **可能冲突**：无（lens A/B 都会同意这是功能缺口）。

### U-52 IAAA 三步已落地，但登录页仍把「开发模式」和两套登录并排给终端用户
- **现象**：统一身份认证按钮、选支部面板、支部确认队列都已实现，原「UI 全缺」已闭环。但登录页仍同时展示 IAAA 与「学号 + 密码」两条路径，页面底部还公开「开发模式」开关；控件高度为 34 / 36 / 38px 三档；选支部是一次点击即提交，没有确认或撤回。
- **证据**：`docs/login.html:103-120,144-150`；真机 1440：IAAA 钮 34px、输入 38px、提交 36px；`docs/src/entries/pages/login-entry.js:196-198,206-220`（点击支部按钮即 `_bindBranch`）。
- **影响**：红金仪式感的登录页被开发开关和并排的密码表单拉回「内部演示系统」；4px 的控件高度漂移在输入框旁肉眼可见；点错支部会直接发出加入申请，只能等驳回。
- **建议方向**：正式形态只留一条身份路径，账号密码/开发模式收进开发构建或折叠区；支部选择改为「选中 + 确认」并允许待确认期间撤回；控件统一 38px。
- **严重度**：P2
- **可能冲突**：可能与 lens B 的「登录页仪式感已经成立」冲突；lens A 会独立命中控件高度与破坏性操作确认。

### U-53 「块决定 tab」仍不存在，落地面只是一张通用拖拽排序表
- **现象**：当前的支部组合面是「工作台默认顺序」：每行一个拖拽手柄 + 页签名 + 组徽标 + 上下移按钮，保存时只写 `hiddenTabIds` / `tabOrder`。页面没有表达「哪个块产出哪个页签」，也没有画布或组合预览。
- **证据**：`docs/src/entries/pages/settings-entry.js:788-810,826-834`；`docs/src/services/branch/branch.js:29-35`。
- **影响**：产品最有辨识度的想法——支部 = 块组合——在界面上完全不可见；用户看到的是任何后台都有的「排序偏好」，这是全站最像模板的一屏。
- **建议方向**：画布落地前，至少在这张卡里显示每行的「来源块」，并把标题改成「页签顺序（不等于块组合）」；画布落地时用双栏：左块、右结果预览，而不是继续扩这张拖拽表。
- **严重度**：P2
- **可能冲突**：无（这是未实现项，其他 lens 不会给出相反结论）。

### U-09 项目分工空态是一条灰字，没有出口，也没有区分「没派任务」和「没进项目」
- **现象**：成员台默认子视图「我的任务」为空时只渲染一句「你暂无可承接的项目任务」，没有动作、没有解释任务如何到来，也没有指向「我的分工」或活动。
- **证据**：`docs/src/entries/tabs/visitor/projects-tab.js:200-211`；`docs/src/components/ui/list-filter.js:264-266`（空态统一输出 `<p class="text-xs text-gray-500 text-center py-4">`）。
- **影响**：新成员落在默认视图里看到死胡同，只能自己猜上方还有两个子视图；空态也无法告诉他是「尚未被分配」还是「根本不在任何项目」。
- **建议方向**：改用既有空态组件：一句说明 + 一个动作（「看我的分工」或「浏览活动」）；若确实无项目，指向活动动态或联系组长。
- **严重度**：P2
- **可能冲突**：无（lens A 可能同时指出空态缺少语义标题/role）。

### U-35 组长台仍没有「我的任务」承载面，SOP 任务只在成员台可切
- **现象**：成员台已有「项目分工 → 我的任务」，按项目内身份读 `listMyProjectTasks`；组长台的 10 个页签里没有对应面，组长本人作为组织者的 SOP 步骤只能进活动详情逐条看子记录。
- **证据**：`docs/src/capabilities/leader-workspace.js:28-80`（无 my-tasks 页签）；`docs/src/entries/tabs/visitor/projects-tab.js:103-109`；`docs/src/services/activity/activity.js:214-226`（同一服务已存在）。
- **影响**：组长台优化的是「发起活动」，不是「把手上的活动做完」；组长要回答「我下一步欠什么」必须逐活动打开，操作成本与角色职责不匹配。
- **建议方向**：给组长台加「我的任务」块或页签，直接复用同一服务；若不想加页签，就把它做成「本组活动」首块「待我完成」。
- **严重度**：P2
- **可能冲突**：可能与 lens B 的「组长台已经够用、不要再加页签」冲突。

### U-12 跨活动议题写入校验已闭合，前端只剩错误提示落点问题
- **现象**：`POST /agenda-votes` 现在会校验 `agendaItemId` 是否属于该活动，并拒绝讨论项；原「可写孤儿票/跨活动议题」已闭环。前端提交失败仍走全局 toast，没有定位到具体议题。
- **证据**：`server/routes/committee.js:75-76`；`docs/src/services/activity/agenda-relations.js:83-92`；`docs/src/components/governance/vote-widget.js:102-107`。
- **影响**：数据层风险已消除；视觉层没有新的结构问题。唯一残余是错误提示与议题卡脱节，多个议题同屏时用户不知道是哪一条失败。
- **建议方向**：保留单一校验器；把错误文案挂到对应议程卡内（或 toast 中带上议题名），不要只给一句服务端消息。
- **严重度**：P2（残余）
- **可能冲突**：无。

### U-13 资源读口已按支部分域，原「整表返回」不再成立
- **现象**：通用资源 list、`/bootstrap` 与多数语义路由都已走 `resourceRowsForActor`；党委未选支部时只返回支部目录/党委通知，不再返回支部业务整表。原前后端边界不一致的问题已闭环。
- **证据**：`server/routes/resources/index.js:111-117,568-573`；`server/routes/resources/branch-scope.js:66-77,180-200`。
- **影响**：读取路径不再跨支部泄漏；UI 侧党委在未选支部时看到的是目录/汇总，而不是空的业务表，符合「先选支部再进明细」。
- **建议方向**：把 `resourceRowsForActor` 保留为唯一读门；新增路由必须复用，避免重新开一条整表口。
- **严重度**：P2（残余）
- **可能冲突**：无。

### U-21 撤员已联动撤回授权，但界面把「移出工作组」做成了无确认的静默删行
- **现象**：数据层已在移除成员时把其 active grants 置为 `revoked`（原因 `membership-removed`），原「只置 removed 不撤授权」已闭环。但成员编辑器里的「移出工作组」是一颗红色 ghost 按钮，点击后直接从本地列表删行，没有确认、没有「将同时撤回 N 项授权」的说明，也不显示「待保存」状态。
- **证据**：`docs/src/services/core/auth.js:149-156`；`docs/src/components/governance/workgroup-member-editor.js:29,150-154`。
- **影响**：操作者可能以为只是把人移出分工，实际连带撤回全部操作授权；取消表单时删行又不落库，缺少反馈。这是页面上权限后果最重、交互处理最轻的动作。
- **建议方向**：加一次确认，明确「移除 X，并撤回 N 项操作授权」；行进入「待移除」态并提供撤销，保存时再统一提交。
- **严重度**：P1
- **可能冲突**：可能与 lens B 的「红字已经足够警示」冲突；lens A 会同意破坏性操作需要确认。

### U-10 平板/窄屏的真机几何已补：页签藏一半，390 首屏把行动列表推到 1.5 屏以下
- **现象**：768 宽时组织台页签滚区 704px、内容 1279px（约 5 个页签在屏外）；1024 时 960/1279；390 时组织台 358/1279（其余台 358/1203–1267）。只有右侧箭头提示溢出，没有溢出菜单。390 的概况页「条线」表转为卡式后高约 1000px，5 行数据把「待我处理」推到 y≈1517。
- **证据**：`docs/src/components/shell/tab-bar.js:268-271`；`docs/src/styles.css:4721-4746`；`docs/src/components/governance/work-overview.js:449-463,505-510`；上述为 Chromium 768×1024 / 1024×768 / 390×844 实测。
- **影响**：平板是快速查看的高频设备，却要横向滑动才能看到一半功能；手机上「进入即见待处理」被数据表转卡破坏，首屏只剩汇总和条线，行动项在 1.5 屏以下。
- **建议方向**：<1024 改为两行分组或「更多」溢出菜单，不只给箭头；<640 把条线表压成「条线 / 逾期 / 动作」三列紧凑行，或把「待我处理」提到条线表之前。
- **严重度**：P1
- **可能冲突**：可能与 lens A 的「横向滚动可接受、只要可聚焦」冲突；lens B 可能偏好单列长页的安静感。

### U-22 Chromium 已可用，page-sweep 能跑但 7 台全红；它不能再被当作「环境不可用」的豁免
- **现象**：本机 Playwright Chromium 可正常启动；实跑 `node --test test/page-sweep.test.mjs` 得到 16 tests / 7 pass / 9 fail。7 个工作台全部因 P7 字号离群失败（表头 12px、首列 14px，规范要求 13px），另有「支部分工」14 行未分页。
- **证据**：`server/test/page-sweep.test.mjs:13-19,34,55`；`docs/src/styles.css:4494-4509`；本次实跑输出（9 fail / 16）。
- **影响**：U-22 原以为「缺 Chromium，不能判定页面失败」，现在环境已具备，红色结果就是页面/规范的真实回归证据；视觉结论不应再被这条阻塞。
- **建议方向**：先修 13px 单档（或同步改规范与测试，二选一），再补「支部分工」分页；把 page-sweep 保留在默认套件里，不再以环境为由跳过。
- **严重度**：P2（证据/门禁）
- **可能冲突**：无。

## 53 条 disposition

| 编号 | 结论 | 一句话理由 | 归属轮次 |
|---|---|---|---|
| U-01 | 需补证 | 原「优先队列」计数位已随 10-18 统一概况下线；但周期归档「支书待审核」现在没有任何页面承载，需确认是回归还是有意移除。 | Round 1 |
| U-02 | 已闭环 | 「党员结构」模块已下线，标题口径问题消失；替换后的结论带另有新问题（见深审）。 | Round 2（已闭环） |
| U-03 | 已闭环 | `prop.html:12,36` 已改为「档案归档（周/月周期报送）」，不再把周报列为独立模块。 | Round 1（已闭环） |
| U-04 | 确认 | 2026-10-18 已拆成两视图，但两排同款小钮 + 每段继续堆多类对象，长页与层级问题仍在。 | Round 1 |
| U-05 | 已闭环 | 专班/活动/报名总表已拆成三个互斥视图；剩余的是视觉与页签溢出问题（见深审）。 | Round 1（已闭环） |
| U-06 | 已闭环 | 支部目录与配置已拆页，配置页再分四个分区，原「档案+向导+自查」长页不再存在。 | Round 1（已闭环） |
| U-07 | 需补证 | 仍只有 `stateKey` 独立的结构观察，缺真实用户摩擦证据。 | Round 2 |
| U-08 | 已闭环 | 已加范围说明并拆「可写 / 只读」两列表；残余是说明字重不足（见深审）。 | Round 2（已闭环） |
| U-09 | 确认 | 空态仍是纯灰字，无「去我的分工/浏览活动」出口。 | Round 3 |
| U-10 | 需补证 | 已补 768/1024/390 几何证据并确认页签溢出与首屏挤压；触摸/深层交互仍未真机复核。 | Round 1 |
| U-11 | 本轮不适用 | 议程字段与 DATA_MODEL 属数据面，前端 design lens 无独立判据。 | Round 4 |
| U-12 | 已闭环 | `/agenda-votes` 已用 `validateAgendaVoteTarget` 校验议题归属并拒绝讨论项。 | Round 4（已闭环） |
| U-13 | 已闭环 | 通用资源与 `/bootstrap` 均已走 `resourceRowsForActor` 按支部分域。 | Round 4（已闭环） |
| U-14 | 需补证 | 仍缺党委模板目录版本化/审批发布的制度依据与现有 JSON 包使用证据。 | Round 4 |
| U-15 | 已闭环 | 矩阵单元格已区分 `recorded/unrecorded/not-applicable/not-frozen`，对应「未录/非应/待冻」。 | Round 4（已闭环） |
| U-16 | 需补证 | 「今天」六入口的角色/支部投影仍缺抽样结果。 | Round 4 |
| U-17 | 需补证 | 成员流动两入口的权责门与数据一致性仍缺双账号证据。 | Round 4 |
| U-18 | 需补证 | 我的处置五角色的视图权限与后端写门一致性仍缺逐角色测试。 | Round 4 |
| U-19 | 需补证 | 知情查看多角色下游是否越权/漏范围仍缺清单核对。 | Round 4 |
| U-20 | 需补证 | 活动/专班/工作组三套成员镜像的双写同步仍缺四条路径证据。 | Round 4 |
| U-21 | 已闭环 | 撤员已联动把 active grants 置为 revoked；残余是 UI 无确认/后果说明（见深审）。 | Round 4（已闭环） |
| U-22 | 已闭环 | Playwright Chromium 已可用，page-sweep 能跑；原「环境缺 Chromium」阻塞消失（红结果另见深审）。 | Round 1（已闭环） |
| U-23 | 确认 | 活动材料闭环仍无独立页面/入口，流程散在组长子记录与宣传归档页。 | Round 3 |
| U-24 | 需补证 | 产出块 chips 启停→保存仍缺真机操作证据。 | Round 3 |
| U-25 | 需补证 | `getMembers()` 在 api 形态是否仍只返回种子、缺 server 新建成员对照。 | Round 4 |
| U-26 | 需补证 | 测试文件整合剩余组仍缺清单与批次。 | Round 4 |
| U-27 | 需补证 | `Q-23-44` 成功路径覆盖与 `machine:true` 口径仍缺统计。 | Round 4 |
| U-28 | 本轮不适用 | 事假提前 1 天属制度归类，需支书裁定，非视觉/交互判据。 | Round 4 |
| U-29 | 本轮不适用 | 「全年 / 半年」考察口径属制度文本一致性。 | Round 4 |
| U-30 | 本轮不适用 | 「兼并」是否连身份键合一是角色模型裁定。 | Round 4 |
| U-31 | 本轮不适用 | 解除组织者指定是否发更正通知属流程裁定。 | Round 3 |
| U-32 | 本轮不适用 | 工作流状态机标签属定义层，非本轮页面结构。 | Round 4 |
| U-33 | 本轮不适用 | 按制度主体派生待办/改派属工作流能力。 | Round 3 |
| U-34 | 本轮不适用 | 服务端独立门与培养考察期拦人属权限/数据面。 | Round 4 |
| U-35 | 确认 | 组长台仍无「我的任务」承载面，SOP 任务只在成员台可切。 | Round 3 |
| U-36 | 本轮不适用 | DATA_MODEL issues 补 `domain` 行属文档/数据模型。 | Round 4 |
| U-37 | 需补证 | 「拟上会」全空场景仍缺真机点检。 | Round 3 |
| U-38 | 本轮不适用 | 运行时「真装配成功」守卫属工程门禁。 | Round 4 |
| U-39 | 本轮不适用 | 两张查表是否落系统属功能裁定。 | Round 3 |
| U-40 | 本轮不适用 | 委员↔主题党日/活动写入权层属权限模型。 | Round 4 |
| U-41 | 本轮不适用 | 支委会档「未通过」处置属流程裁定。 | Round 3 |
| U-42 | 本轮不适用 | 培养联系人考察记录是否双向联动属流程裁定。 | Round 3 |
| U-43 | 本轮不适用 | 评测分跨文件口径不一致属文档事实核对。 | Round 4 |
| U-44 | 本轮不适用 | OPERATIONS_GUIDE 悬空指针属文档链接。 | Round 4 |
| U-45 | 本轮不适用 | 「表单条目」轴落地属数据/渲染能力。 | Round 4 |
| U-46 | 需补证 | `b3-1-makeup-writeback` 4/5 断言红仍缺根因与处置状态。 | Round 4 |
| U-47 | 本轮不适用 | DATA_CONSISTENCY_CHECKLIST §0.2 索引属文档治理。 | Round 4 |
| U-48 | 本轮不适用 | 目录搬迁盲区是否立常驻守卫属工程治理。 | Round 4 |
| U-49 | 本轮不适用 | 部署前四条限制与权限口径属部署/权限面。 | Round 4 |
| U-50 | 本轮不适用 | Windows 专有脚本与 S2 索引属部署/性能。 | Round 4 |
| U-51 | 已闭环 | IAAA 服务端端点、登录页选支部与支部确认队列均已落地，承载面不再为 0。 | Round 4（已闭环） |
| U-52 | 已闭环 | 登录页 IAAA 按钮、选支部面板、入站确认 UI 均已实现；残余为视觉/交互细节（见深审）。 | Round 4（已闭环） |
| U-53 | 确认 | 「块决定 tab」+ 画布拖拽仍未实现，现有落地面只是 `hiddenTabIds/tabOrder` 拖拽排序。 | Round 4 |

## 本轮不适用

- U-11：会议议程「目的/预期产出」字段与 `DATA_MODEL` 覆盖属数据模型，转 Round 4。
- U-28：事假提前 1 天的归类边界属制度裁定，转 Round 4。
- U-29：考察档案「全年 / 半年」口径属制度文本一致性，转 Round 4。
- U-30：「兼并」是否连身份键合一属角色模型，转 Round 4。
- U-31：解除组织者指定是否发更正通知属流程裁定，转 Round 3。
- U-32：工作流状态机标签仍写「待支委扩大会讨论 / 已审批」属定义层，转 Round 4。
- U-33：按制度主体派生待办/改派属工作流能力，转 Round 3。
- U-34：服务端独立门与培养考察期拦人属权限/数据面，转 Round 4。
- U-36：`DATA_MODEL` issues 补 `domain` 行属文档/数据模型，转 Round 4。
- U-38：运行时「真装配成功」守卫属工程门禁，转 Round 4。
- U-39：按角色/工作类型两张查表是否落系统属功能裁定，转 Round 3。
- U-40：委员↔主题党日/活动写入权层属权限模型，转 Round 4。
- U-41：支委会档「未通过」处置属流程裁定，转 Round 3。
- U-42：培养联系人考察记录是否双向联动属流程裁定，转 Round 3。
- U-43：评测分跨文件口径不一致属文档事实核对，转 Round 4。
- U-44：`OPERATIONS_GUIDE` 指向不存在的根 README 章节属文档链接，转 Round 4。
- U-45：「表单条目」轴未落地属数据/渲染能力，转 Round 4。
- U-47：`DATA_CONSISTENCY_CHECKLIST` §0.2 索引未补属文档治理，转 Round 4。
- U-48：目录搬迁三类盲区是否立常驻守卫属工程治理，转 Round 4。
- U-49：部署前四条限制及权限口径属部署/权限面，转 Round 4。
- U-50：Windows 专有脚本与 S2 索引无落点属部署/性能，转 Round 4。


---

## 原文件：2026-10/2026-10-AUDIT_R10_DATA_LIFECYCLE.md

# 第十轮数据生命周期审查（R10）

> **审查性质**：四路并行只读审查，未修改任何产品代码、测试、schema、种子或文档；所有 `文件:行号` 均按 2026-10-23 当前工作区实际 Read/Grep。
> **四路 lens**：A 空字段与死入口；B 与工作流相关的硬编码；C mock / 种子与代码漂移；D 写—存—读—权限—归属闭环。
> **与旧报告的关系**：R7 已修项只标「已消解 + 证据」，不重开；R9 四条 P1 在本轮做复核（见 §五）。

## 一、总数

| lens | 条数 | P1 | P2 | P3 |
|---|---:|---:|---:|---:|
| A 空字段与死入口 | 15 | 1 | 6 | 8 |
| B 工作流硬编码 | 23 | 3 | 10 | 10 |
| C mock / 种子漂移 | 20 | 5 | 11 | 4 |
| D 读写闭环 | 17 | 4 | 8 | 5 |
| **合计** | **75** | **13** | **35** | **27** |

## 二、五个跨面主题（决定本轮的修法顺序）

1. **种子归类错误会回滚用户编辑（C01–C04，P1）**：`seed-manifest` 把活动标题/日期/地点、通知正文与受众、党小组组名/备注、思想汇报正文与提交时间仍列为 `seedOwnedFields`；而 502/503 已确立「运行时字段不得被 repair 回滚」。这不是演示数据小瑕疵——mock 形态每次加载都执行修复，用户改完刷新即被改回，且会出现「标题回旧、详情保留」的半新半旧记录。
2. **语义写口不推进集合版本（D02、D12、D16，P1/P2）**：系统通知、通用资源 POST/PATCH/DELETE、工作组成员/授权/产出单条写口都只改行、不 bump `collection_versions`；另一台设备用旧 baseline 做整表快照写回时不会 409，能把别人刚写的行整批删掉。这是**跨端丢写**，优先于任何 UI 修复。
3. **SOP 生成的任务与现行制度相反（B01–B03，P1）**：支委会仍生成签到/考勤/汇总（制度：支委会不考勤）；党小组会考勤执行人写死纪检（制度：该场组织者/本组组长）；复盘任务锚点写死 T+7（制度参数：10 天）。任务一生成就不可执行，且会让纪检待确认队列出现死项。
4. **空值/读错源让用户「看不见已写入的事实」（A01–A07）**：流入成员发展阶段为空 → 被排除在应到/表决名单外且无人提示；会议正式名单读的是 `assignments`；组织者、通知收发人、专班工作考察都读了兼容镜像或错误集合。修法以「读对源 + 给出补录入口」为主，不是加文案。
5. **mock 与 API 的能力不对等（C13/C14/C16）**：mock 种子修复只覆盖 11 个集合（服务端覆盖全部 manifest），8 个集合只有服务端种子；mock 适配器缺工作组终态写门（API 409、mock 成功）。演示形态因此会掩盖真实缺陷，也会让「削足适履」的特判活下来（C15：产品为 `u_org/u_prop` 幽灵账号兜底）。

## 三、A 空字段与死入口（15 条）

| 编号 | 级别 | 结论 | 证据 | 修法 |
|---|---|---|---|---|
| A01 | P1 | 流入成员 `developStage` 为空 ⇒ 不算党员，被静默排除在应到/表决名单外 | `org/member-flow-tab.js:296-317`、`services/member/member-flow.js:122`、`services/member/person.js:501-507`、`services/member/roster.js:118-120` | 阶段改必选枚举；历史空值显示「未登记（组织委员可补）」并派生补录待办 |
| A02 | P2 | 「会议正式名单」读 `assignments` 项目角色，不是应到名单 | `entries/pages/activity-entry.js:289-292,573-584`、`mock/activities.js:89` | 优先读冻结应到快照，未冻结按 `getMeetingRosterIds` 现算；文案改「应到名单」 |
| A03 | P2 | 组织者只读 `act.organizer`；为空时「转交组织者」必失败 | `activity-entry.js:296-298,343-344,420-428`、`governance/organizer-transfer.js:43-48` | 从 `assignments/workgroup_members` 派生；无组织者时改「指定组织者」 |
| A04 | P2 | 专班「工作考察」读复盘，且按名称匹配 | `activity-entry.js:824,868-870`、`services/governance/review.js:165-193`、`mock/inspection.js:37` | 按 `taskforceId/workgroupId` 读考察；若语义是复盘则改名 |
| A05 | P2 | 通知详情不读 `publishedBy/audience` ⇒ 副支书显示「支书」、私信显示「全体党员」 | `entries/pages/notice-entry.js:88-110,122-123`、`governance/notice-view.js:221-223`、`services/governance/notice.js:762-766` | 优先真实发布人/受众字段，最后才回退模块推断 |
| A06 | P2 | 党小组卡只读 `g.leaderId`，不合并审计赋权 ⇒ 同屏「已设组长」与「未设置」并存 | `secretary/group-progress-tab.js:427,436` vs `:289-333`、`services/member/group-view.js:56,61` | 卡片与清单行共用同一两源合并判据 |
| A07 | P2 | 活动详情不显示 `time/host/description`（已采集） | `activity-entry.js:523-543`、`components/record/inspector.js:1437-1450` | 标题下补时间/地点/主持人/说明；空值整行不渲染 |
| A08 | P3 | 组长台用 `confirmer === '—'` 判待确认，与纪检台「自动确认」冲突 | `leader/attendance-tab.js:266`、`services/activity/attendance.js:583-584`、`disc/attendance-tab.js:474-475` | 统一 `isAttendanceConfirmed` 与自动确认判据 |
| A09 | P3 | 流入台账「备注」有读无写 | `org/member-flow-tab.js:260,296-317`、`services/member/member-flow.js:107,141` | 表单加选填备注，或删列 |
| A10 | P3 | 归档材料 `uploadedBy` 写入但全站无读取 | `prop/archive-tab.js:1007-1058`、`entries/pages/archive-entry.js:326-340` | 归档行/详情显示上传人 |
| A11 | P3 | 跨组组织者说明 `organizerExceptionReason` 只写不读 | `secretary/calendar-tab.js:1600-1616`、`leader/write-tab.js:1144-1174` | 活动详情与归档详情展示 |
| A12 | P3 | 专班 `tf.task` 空态提示「尚未登记」，但本页无入口 | `activity-entry.js:836,854-859`、`org/taskforce-tab.js:1454,602-604` | 给编辑入口或组织台深链 |
| A13 | P3 | 通知 `expireDate` 有读无写，归档页「自然过期」对新通知永不触发 | `secretary/notification-tab.js:258-273`、`archive-entry.js:183` | 发布加有效期，或删自然过期分支 |
| A14 | P3 | 工作地图停用项显示「未指派」，与「停用/可重新启用」混在一起 | `secretary/work-map-tab.js:89-98` | 显示「已停用」并给启用落点 |
| A15 | P3 | 名册学号表单可留空，但写口强制学号，错误不落字段 | `org/roster-tab.js:459`、`services/member/roster-ui-logic.js:83`、`services/member/person.js:491-493` | 表单标必填 + 字段级 `aria-invalid` |

## 四、B 工作流硬编码（23 条）

| 编号 | 级别 | 结论 | 证据 | 正确来源 / 修法 |
|---|---|---|---|---|
| B01 | P1 | 支委会 SOP 仍生成签到/考勤/汇总任务 | `workflow/sopData.js:82-86`、`core/domain/policy-defaults.js:52-53`、`services/activity/attendance.js:161-173` | 按 `noAttendanceTypes` 过滤；预览同步 |
| B02 | P1 | 党小组会考勤执行人写死纪检 | `sopData.js:57-61`、`policy-defaults.js:81` | 按 `recorderByType` + 组织者生成 |
| B03 | P1 | 复盘 T+7 / `timeOffset:7`，制度 `deadlineDays:10` | `sopData.js:21-29`、`services/governance/todo.js:1632-1633`、`policy-defaults.js:155` | 由 policy 现算（提醒与截止分节点） |
| B04 | P2 | 补课 T+7 文案两处，`makeupScopeHint()` 零消费 | `disc/makeup-tab.js:94`、`settings-entry.js:1283`、`services/activity/makeup.js:60-77` | 接 helper，不再复述天数 |
| B05 | P2 | 任务/产出终态集合服务端与 mock 各一份 | `workgroup-routes.js:168,171`、`mock-adapter.js:2644-2645`、`domain.js:646-678` | 引 `TASK/OUTPUT_TERMINAL_STATUSES` |
| B06 | P2 | 活动历史状态集合含非法 `executed` | `resources/index.js:502`、`domain.js:681-690` | 改 `isActivityClosed()` |
| B07 | P2 | 工作组 id `wg-{kind}-{id}` 至少 5 处内联 | `activity-workgroup-sync.js:17-21`、`workgroup-routes.js:59`、`db.js:270,297` | 导出 `workgroupIdFor()` 单一源 |
| B08 | P2 | 通知提前量 5/2/1 天在文案与 `timeOffset` 各写一份 | `sopData.js:19,24,39,56,81` | 命名常量/现算 |
| B09 | P2 | `definitions.js` 逐字段复制 SOP 任务 | `workflow/definitions.js:202-210`、`sopData.js:16` | 只存 `sopTaskId`，渲染时查表 |
| B10 | P2 | 域参数管理权「角色→可改节」前后端两份 | `services/branch/branch.js:502-507`、`resources/index.js:927` | 由 `POLICY_OVERRIDABLE` 派生 |
| B11 | P2 | `committee` 受众 sentinel 未进单一源 | `constants.js:968-976`、`services/governance/notice.js:164-169,698-705` | 增显式 sentinel |
| B12 | P2 | 应到统计公式三份 | `services/member/roster.js:128-151`、`branch-roster-import.js:59-80`、`org-base-data-preview.js:122-142` | 导出 `computeRosterStats()` |
| B13 | P2 | 流程图写「支委会纪检签到考勤/补课」，与制度相反 | `core/domain/mermaid-sources.js:33-50` | 先修 B01/B02，再由数据派生 |
| B14 | P3 | 专班终态集合手写，归档页与专班页口径不一 | `archive-entry.js:140-142`、`org/taskforce-tab.js:80-82`、`domain.js:113-117` | 引 `TASKFORCE_TERMINAL_STATUSES` |
| B15 | P3 | 「未来 7 天」窗口写死 | `services/governance/today-summary.js:274-278` | 命名常量 |
| B16 | P3 | 两档落点 / `cross-group` 裸字面量 | `org/activity-calendar-tab.js:141-144`、`leader/write-tab.js:1170-1172` | 引 `ACTIVITY_SCOPES`；补 `RECRUITMENT_SCOPES` |
| B17 | P3 | 组长可上传类型重复已有单一源 | `leader/attendance-tab.js:88`、`constants.js:1102` | 引 `LEADER_CREATABLE_ACTIVITY_TYPES` |
| B18 | P3 | 考勤状态白名单字面量 | `workgroup-routes.js:350`、`domain.js:285-290` | 引 `AttendanceStatus` |
| B19 | P3 | 复盘状态中文比较字面量 | `policy-defaults.js:448`、`disc/review-tab.js:145` | 引 `ReviewStatus` |
| B20 | P3 | 角色集合字面量 | `semantic-routes.js:210`、`workflow/definitions.js:13` | 引 `SECRETARY_AND_DEPUTY_ROLES` / `ROLE_KEYS` |
| B21 | P3 | 补课种子固定日期已逾期 36 天 | `mock/seed.js:103-117` | 相对日期生成 |
| B22 | P3 | 下载模板写死三个党小组名 | `services/member/branch-roster-import.js:95`、`org-base-data-preview.js:86` | `groupOptions()` 生成 |
| B23 | P3 | 工作流 SLA 小时数硬编码且无制度出处 | `workflow/definitions.js:22-91`、`engine.js:348-357` | 先裁定可调性，再入 policy/常量 |

## 五、C mock / 种子漂移（20 条）

| 编号 | 级别 | 结论 | 证据 | 修法 |
|---|---|---|---|---|
| C01 | P1 | 党小组名/备注被 seed 修复回滚，组名与成员档案分裂 | `seed-manifest.js:65`、`services/member/party-group.js:146-183`、`mock-adapter.js:784-817` | `name/note` 归 `runtimeFields` |
| C02 | P1 | 思想汇报重交内容/时间被修复撤回 | `seed-manifest.js:266`、`services/governance/thought-report.js:311-316` | `content/submittedAt` 归 runtime |
| C03 | P1 | 活动标题/日期/地点被回滚，详情/主持人保留 | `seed-manifest.js:89-96`、`inspector.js:1458-1473` | 内容字段归 runtime |
| C04 | P1 | 通知编辑被回滚且 `audience` 与 `audienceLabel` 分裂 | `seed-manifest.js:198-202`、`notice.js:511` | 可编辑字段归 runtime |
| C05 | P1 | 取消活动 `act-20` 派生 `active` 工作组 | `mock/activities.js:17`、`workgroup-seed-sync.js:119-136`、`activity-workgroup-sync.js:31-41` | 种子派生复用 `syncActivityWorkgroup()` |
| C06 | P2 | 支委会仍播种考勤，`act-27` 产生待确认死项 | `mock/attendance.js:17-21,126-153`、`policy-defaults.js:53` | 删除新造支委会考勤；历史行标注 |
| C07 | P2 | 报名种子含产品拒绝的状态（专班组 participant、completed 专班 pending） | `mock/seed.js:52-63`、`mock/taskforces.js:14,115`、`services/activity/signup.js:111,357-359` | 改挂 active 专班，只用 organizer/deep |
| C08 | P2 | taskforces 种子缺 typedef 必填 `branchId` | `mock/taskforces.js:8-177`、`domain.js:55` | 补 `DEFAULT_BRANCH_ID` |
| C09 | P2 | 种子派生工作组缺 `createdBy` | `workgroup-seed-sync.js:119-136`、`domain.js:74` | 写 `source.createdBy/organizer` |
| C10 | P2 | 考察种子「已确认」无确认人 | `mock/inspection.js:85-95`、`inspection.js:201-213` | 补 `confirmedBy/At` |
| C11 | P2 | 考勤种子无 `confirmed*` 三件套 | `mock/attendance.js:13-94` | 补确认三字段，`recordedBy` 保上传语义 |
| C12 | P2 | 10 月基线过期：`act-37` 已过仍 published，10 月通知全过期 | `mock/activities.js:119`、`mock/notices.js:135-157` | 收口或整体平移并同步 |
| C13 | P2 | mock 种子修复只覆盖 11 集合，服务端覆盖全部 manifest | `mock-adapter.js:784-817`、`server/seed-repair.js:44-71` | 由 manifest 生成修复源 |
| C14 | P2 | 8 个集合只有服务端种子，mock 恒空 | `server/seed.js:174-187`、`mock-adapter.js:396-433` | 同源播种或标 `api-only` |
| C15 | P2 | 产品为演示账号写死 `u_org/u_prop` 幽灵操作人 | `org/taskforce-tab.js:1116`、`prop/weekly-tab.js:171,210` | fail-closed，要求真实登录 |
| C16 | P2 | mock 缺工作组终态写门（API 409、mock 成功） | `mock-adapter.js:2470-2539`、`workgroup-routes.js:48-51` | 引同一 `isWorkgroupWritableStatus` |
| C17 | P3 | manifest 仍有已下线 `executor/supervisor` | `seed-manifest.js:99` | 删除 |
| C18 | P3 | `runtimeFields` 登记不全，typedef 落后（考勤/考察/专班） | `seed-manifest.js:115-172`、`domain.js:226-237,374-390` | 补齐登记与 typedef |
| C19 | P3 | 僵尸字段 `reviewSummary`、`WEEKLY_REPORTS_SEED`；`taskforces.activityId` 全空 | `seed-manifest.js:117`、`mock/prop.js:29`、`reporting.js:125` | 删除或填真实关联 |
| C20 | P3 | 香山报备内容写「8 月中旬」，活动/通知是 10 月 | `mock/seed.js:82`、`mock/activities.js:119` | 对齐日期 |

## 六、D 读写闭环（17 条）

| 编号 | 级别 | 结论 | 证据 | 修法 | schema |
|---|---|---|---|---|---|
| D01 | P1 | 专班成员移出仍整行删除，历史贡献随之消失 | `workgroup-routes.js:881-883`、`mock-adapter.js:2534-2538`、`taskforce.js:652-657` | tombstone 或贡献独立行（带 `personId`） | 否 |
| D02 | P1 | 语义写口不 bump 集合版本 ⇒ 旧 baseline 整表快照可删别人新行 | `system-notices.js:142`、`resources/index.js:359,625-632,714`、`db.js:127-129` | 所有语义写口统一 bump | 否 |
| D03 | P1 | 周期归档空表在 API 形态注入 `br-b1` 种子 ⇒ 后续快照整批 403 | `prop/weekly-tab.js:30-34`、`mock/prop.js:21-26`、`workgroup-routes.js:396-414` | 回退仅限 mock；API 空就是空 | 否 |
| D04 | P1 | Todo 无 `branchId`，mock 不补、读口回落 `br-b1` | `todo.js:631-654`、`mock-adapter.js:1312-1318`、`branch-scope.js:157-173` | v11 迁移（R9 §5.1） | **是** |
| D05 | P2 | 取消归档（`archived:false`）不回收工作组状态 | `activity-workgroup-sync.js:31-40`、`inspector.js:1241` | 恢复时回写 `active` | 否 |
| D06 | P2 | 周期归档快照用默认周口径，覆盖支部月配置且冻结 | `prop/weekly-tab.js:86,217`、`periodic-archive.js:65-85` | 用合并后的支部策略 | 否 |
| D07 | P2 | 党小组改名不回写 `hostGroup` 名称快照，组长权限错位 | `party-group.js:151-156`、`workgroup-routes.js:330-336` | 读侧按 `hostGroupId` 现取组名 | 否 |
| D08 | P2 | 考勤「已确认」前端把 `recordedBy` 当确认人，服务端只认 `confirmedBy` | `services/activity/attendance.js:54-74`、`workgroup-routes.js:374-384` | 统一 `confirmedBy`，`recordedBy` 只作上传人 | 否 |
| D09 | P2 | 考察快照写穿不复算记录人/确认人，留痕可伪造 | `gates.js:455-465`、`inspection.js:210-214` | 快照写入强制 actor | 否 |
| D10 | P2 | 工作组预载谓词与首页展示谓词不一致 ⇒ 永久「加载中」 | `data-adapter.js:1359-1369`、`dashboard/taskforce-list.js:155-172` | 同谓词同排序同上限 | 否 |
| D11 | P2 | 专班审核通过不刷新 `workgroupMembers` 缓存 | `services/activity/taskforce.js:384-415`、`org/taskforce-tab.js:696-697` | 并入缓存或同时刷新 | 否 |
| D12 | P2 | 成员/授权/产出单条写口不 bump 版本 ⇒ 跨端陈旧 | `workgroup-routes.js:854-858,888-894,987-999,1109-1112` | 统一 bump | 否 |
| D13 | P3 | 通知旧全局 `read` 仍写、读侧已只用 `reads[]` | `system-notice-templates.js:189`、`notice.js:77` | 停写，只留迁移 | 否 |
| D14 | P3 | inspections/archiveRecords 无 `branchId`，孤儿行落 DEFAULT | `branch-scope.js:111-119,169-173`、`archive-tab.js:1042-1045` | 建行补归属；无父键 fail-closed | 否 |
| D15 | P3 | 考勤 `overdue` 仍被补课写口存死，读侧已现算 | `disc/makeup-tab.js:168`、`attendance.js:585-586` | 停写，统一现算 | 否 |
| D16 | P3 | `branches.config` 写后不 bump；通用 PATCH 可旁路净化与留痕 | `resources/index.js:1089-1091,369-440` | bump；禁通用 PATCH 碰 config | 否 |
| D17 | P3 | `workgroup_outputs` 的 `accepted/archived` 无迁移写口 | `workgroup-routes.js:1070-1112`、`activity-entry.js:823,864` | 补迁移端点或删不可达文案 | 否 |

## 七、R9 四条 P1 复核

| R9 项 | 复核结论 | 证据 |
|---|---|---|
| P1-1 归档活动工作组仍可写 | **已消解**（建/改/归档/删/快照五处同事务） | `resources/index.js:353,621,802,903,1402-1417`；`mock-adapter.js:969,1020,1072,1043` |
| P1-2 专班移出丢贡献 | **未闭环**：加入已合并历史贡献，移出仍整行删除 ⇒ D01 | `workgroup-routes.js:719,845` vs `:881-883` |
| P1-3 报名审核绕开主源 | **写入口已消解，同屏可见性未闭环** ⇒ D11 | `signup.js:187-194`、`taskforce.js:384-415` |
| P1-4 Todo 缺 branchId | **未实施**（本轮只登记）⇒ D04 | `todo.js:631-654`、`branch-scope.js:157-173` |
| P1-5 工作组任务首屏 0 | **详情页已闭环；首页谓词错配** ⇒ D10 | `data-adapter.js:1359-1369`、`taskforce-list.js:155-172` |

## 八、已消解（不重开）

R7-01 / R7-02 / R7-03 / R7-04 / R7-12 / R7-14 / R7-19 / R7-29 / R7-33；R9 P1-1 / P1-3（写入口）/ P1-5（详情页）。个人档案 15 个自述字段、届别/党小组空值入口、材料「待补」闭环、逐人已读、逾期现算、工作分工指定、待补承办组补选等均为「已确认不是问题」，证据见各 lens 的「已对齐」清单。

## 九、sample-diff 五样本（AI 假设 → 支书口径）

| # | AI 假设 | 支书/产品口径 | 偏差类型 | 可复用规则（Boolean） |
|---|---|---|---|---|
| 1 | 种子修复覆盖全部字段最「一致」 | 用户能编辑的字段一律归 runtime，修复只重建基底 | definition_mismatch | IF 字段有用户写口 THEN 必须在 `runtimeFields`，否则每次加载都会回滚 |
| 2 | 「已写入」= 闭环 | 写入不 bump 版本，别人一次快照就能删掉它 | evidence_gap | IF 走语义端点改集合 THEN 同事务 bump 该集合版本，否则不算闭环 |
| 3 | SOP 是文案模板，照旧生成即可 | SOP 生成的任务必须可执行，不能与制度参数相反 | priority_inversion | IF 任务执行人/期限来自制度 THEN 从 policy 现算，禁止字面量 |
| 4 | 空字段加一句「未填写」就够 | 有字段无入口＝死信息；空值要给出归属和动作 | symptom_misread | IF 展示空值 THEN 必须有写入口或明确的「谁可补、在哪补」 |
| 5 | mock 只是演示，不必与产品等价 | mock 要跟代码走；产品不得为演示数据写特判 | scope_narrowing | IF 同一操作 mock 与 API 结果不同 THEN 以 API 判据为准补 mock；IF 产品为 `u_*`/演示 id 特判 THEN 删除并 fail-closed |

## 十、只读声明

本报告只汇总四路只读审查，未修改任何文件（除本报告自身）。所有行号以当前工作区为准；后续并行改动若导致位移，以同义代码为准。


---

## 原文件：2026-10/2026-10-AUDIT_R6_FRONTEND.md

# 第六轮前端只读审查：注释与界面文案中的「此地无银」

## 〇、范围、方法、skill 与规模

**范围**：`docs/src/**/*.js`、`server/**/*.js` 的代码注释；`docs/*.html`、`docs/workspace/*.html`、`docs/src/entries/**`、`docs/src/components/**` 的界面文案。按任务约定，`calendar-tab.js`、`leader/write-tab.js`、`workgroup-routes.js`、`activity-progress.js`、`activity-calendar-tab.js` 只审注释，不审其组织落点措辞。

**方法**：
1. 先回读 R2 的 48 条与 R5 三份报告，建立「已修 / 仍存在」清单；
2. 对当前 HEAD 逐条回读，旧句以全仓 grep 复核（0 命中即判已消解，命中即看新位置与新语境）；
3. 对注释按「复述字面 / 防御式自证 / 显而易见的解释 / 设计沿革 / 与代码不一致」五类逐文件抽样；
4. 对界面文案按既有七形态（① title/aria-label 解释；② placeholder 说明句；③ `<details><summary>` 折叠口径；④ 卡片导语/空态；⑤「说明/规则/口径/提示」小标题；⑥ 同义重复；⑦ 帮助页重复）逐屏扫描；
5. 每条只用一条判据收口：**删掉这句，读者是否仍能完成动作或理解代码？** 能 ⇒ 删；不能且句子承载动作 ⇒ 改控件；结构性问题 ⇒ 立项。

**实际加载的 skill 与各自 lens**（4 路，独立判断后交叉）：

| skill | 本轮使用的 lens | 主要命中 | 与其他 lens 的关系 |
|---|---|---|---|
| `frontend-design` | 文案是设计材料，每个元素只做一件事；页面要先给出「这是什么」，而不是解释「为什么这样」 | 卡片导语、页头 description、空态里的旁白 | 与 `design-with-taste` 在「首屏解释过多」上独立同向；与 `better-writing` 在「一句话只干一件事」上互证 |
| `design-with-taste` | Simplicity：渐进披露；解释若出现在动作之前，就是把设计负担转给用户 | 首屏 90–130 字导语、空态「下一步」、帮助卡重复 | 独立判定 P1-01/02/03；与 `frontend-design` 结论一致但理由不同（认知顺序 vs 元素职责） |
| `better-writing` | 标签即说明；placeholder 只给格式示例；空态＝事实＋一个下一步；链接文本自解释 | title 复述按钮、placeholder 写规则、空态指路句 | 与 `web-design-guidelines` 在 title 语义上互证；对「下一步」判得最严 |
| `web-design-guidelines` | `title`/`aria-label` 不能成为规则唯一载体；可访问名不应吞掉可见信息 | `title=` 解释、`aria-label` 重复、按钮 tooltip | 与 `better-writing` 对 title 的结论一致；对 help 长文不判违规（文档页职责） |

**交叉验证口径**：只有至少 2 个 lens 同时判「删/改」才进入 P1/P2；单 lens 命中的进 P3。分歧两处：① `vote-summary-panel.js:65` 的「应到＝有表决权党员」title，上一轮已裁定保留一处，本轮维持，不重复计；② `help.html` 长文本身不判「繁」，只判同卡内段落与列表的逐字重复。

**规模**：**39 条**（代码注释 14 条 / 界面文案 25 条）；其中 **P1 6 条、P2 12 条、P3 21 条**。形态上以 ① title 解释、④ 卡片导语/空态、⑥ 同义重复为主，② placeholder 与 ⑦ 帮助页重复次之，③ `<summary>` 折叠口径本轮未见新例。

---

## 一、与上一轮的关系（R2 48 条逐条回读）

**结论：39 条已消解，6 条部分残留，3 条按既有裁定保留。** 下表「HEAD 证据」均为 2026-10-22 当前代码回读结果；「旧句 0 命中」指对 R2 原文特征句在当前 `docs/`、`server/` 全仓 grep 无命中。

| R2 编号 | 结论 | HEAD 证据 / 现位置 |
|---|---|---|
| R2-01 | 已消解 | `today-tab.js:510` 标题已去「系统汇总」，无同义正文；旧句 0 命中 |
| R2-02 | 已消解 | `org/inspection-tab.js:85` 只留一处卡片脚注；73/95 旧句 0 命中 |
| R2-03 | 已消解 | `leader/inspection-tab.js:146-148` 压成一句 ＋ help；108 字导语 0 命中 |
| R2-04 | 已消解 | `leader/attendance-tab.js:191` 只留打回动作 ＋ help；102 字导语 0 命中 |
| R2-05 | **部分残留** | 标题已去「只读知情」（`:378`），但 `group-progress-tab.js:406` 仍有「支书只读知情」；`work-overview.js:986` 仍有「活动详情 · 只读知情」 |
| R2-06 | 已消解 | `notification-tab.js:65` 为一句状态；「不可发布/编辑/删除」0 命中 |
| R2-07 | 已消解 | `makeup-tab.js:94` 一行范围 ＋ help；折叠区重复规则 0 命中 |
| R2-08 | 已消解 | `talent-tab.js:240` 常驻脚注已删；「† 口径」仅存代码注释 `:249` |
| R2-09 | 保留（既有裁定） | `vote-summary-panel.js:65` 只保留 `.vs-stat` 的一处 `title`，其余 6 处 0 命中 |
| R2-10 | 已消解 | 源码路径与 `npm test` 在产品页 0 命中 |
| R2-11 | 已消解 | `roster-tab.js:176` 只留三个数，无 `branchId` title |
| R2-12 | 已消解 | 「支部应到 N 人」读数保留，公式句 0 命中 |
| R2-13 | 已消解 | `roster-tab.js:176` 常驻移出说明已删；「移出即登记流出」仅存 `member-flow-tab.js:9` 注释 |
| R2-14 | 已消解 | 详情面板流程复述 0 命中 |
| R2-15 | 已消解 | `member-flow-tab.js` 页头三句 0 命中，弹窗只留一句后果 |
| R2-16 | 已消解 | 角色名单句 0 命中，页面只留按钮显隐与「只读」徽章 |
| R2-17 | 保留（压缩为图例） | `talent-tab.js:130` 仅 17 字图例「参与＝出勤 / 已补；请假 / 缺勤不计。」；算法解释只在服务层注释 |
| R2-18 | **部分残留** | 原 `:133` 导语已删，但 `leader/review-tab.js:78` 每行 `title` 仍写「复盘由活动组织者 / 深度参与者提交（成员端「我的复盘」）」；`help.html:617` 同句 |
| R2-19 | **部分残留** | `:250` 已删，但 `group-progress-tab.js:443` 仍是「支书不代组长答复；对待答复行可「请组长关注」」 |
| R2-20 | **部分残留** | 与 R2-19 同一处 `:443`；`:689` 排序说明已删 |
| R2-21 | 已消解 | 表单步骤说明 0 命中，`assign-tab.js:133` 只留 help |
| R2-22 | 已消解 | `assign-tab.js:615` 为「党委配置」徽章，原整句 0 命中 |
| R2-23 | 已消解 | `notification-tab.js:101` 为「仅双方可见」徽章；隐私整句 0 命中 |
| R2-24 | 已消解 | 80 字申诉细则 0 命中 |
| R2-25 | 已消解 | 考勤总表用途句 0 命中 |
| R2-26 | 已消解 | 「查看明细（安全解除…）」0 命中 |
| R2-27 | 保留（确认弹窗后果句） | `todo-tab.js:650` 仅保留一行 `flow` 后果说明，属破坏性确认所需 |
| R2-28 | **部分残留** | `calendar-tab.js` 已改「暂无可上会事项」；`party-committee-meeting-entry.js:334` 仍列六类来源 |
| R2-29 | 已消解 | 剔除滞留说明与无记名重复句 0 命中 |
| R2-30 | 已消解 | `archive-tab.js:121` 折叠标题保留，副标已改「下载」，正文只留 help |
| R2-31 | 已消解 | 「同判据」与 549 重复徽章 0 命中 |
| R2-32 | 已消解 | 两个按钮 title 与长空态 0 命中 |
| R2-33 | 已消解 | 报名关闭两条说明与否定式约定 0 命中 |
| R2-34 | 已消解 | 页面/弹窗逐字复制句 0 命中 |
| R2-35 | 已消解 | URL 判身份 title 0 命中 |
| R2-36 | 已消解 | 折叠区只留「档案编号 + 值」，331/332 0 命中 |
| R2-37 | 已消解 | 四段组说明 0 命中（`person-edit-modal.js:160-162` 仅保留为何折叠） |
| R2-38 | 已消解 | 五处内部模型解释 0 命中 |
| R2-39 | 已消解 | 应到名单说明 0 命中 |
| R2-40 | **部分残留** | 旧源码路径/`npm test` 0 命中，但新位置仍暴露 `config.configChangeHistory`、`docs/src/data/mock/` 等（见 P1-05） |
| R2-41 | 已消解 | 「默认支委层…」与「本场只读」0 命中 |
| R2-42 | 已消解 | 分区定义句 0 命中，效力改为徽章 |
| R2-43 | 已消解 | 160 字两层 0 命中 |
| R2-44 | 已消解 | 参数解释句 0 命中 |
| R2-45 | 已消解 | 「原文（原为…）」0 命中 |
| R2-46 | 已消解 | 「系统说明书」副标与「本章怎么读」0 命中 |
| R2-47 | 已消解 | 四个静态页副标 0 命中；登录说明压成一句 |
| R2-48 | 已消解 | 「支部动态与个人成长一览」0 命中 |

**上一轮已消解项的「同款句式」残留**（不重复计 R2 编号，进入本轮发现表）：R2-05 → P3-01/02；R2-18 → P2-11；R2-19/20 → P3-01；R2-28 → P2-09；R2-40 → P1-05。

---

## 二、发现表

> 判据统一为：**删掉这句，读者是否仍能完成动作或理解代码？** 处置列：删 / 改控件 / 立项。优先级按「是否占首屏、是否跨屏复现、是否误导维护者」定。

### P1（6 条，建议本轮修）

| 编号 | 类别 | 文件:行号 | 原文摘录 | 为什么是此地无银 | 处置 | 优先级 |
|---|---|---|---|---|---|---|
| P1-01 | 界面文案 | `docs/src/entries/tabs/disc/attendance-tab.js:931-932` | 「应到计算规则：预应到 K=…（在册党员 … − 滞留剔除 …；党课列席不计应到）→ 滞留到场补录 L=… → 实际应到 K+L=…（补录者计「到席」，档案按在场展示）」＋「滞留者默认不计应到（候选内灰态可见原因，title 悬浮查看备注）：…不随「全选应到名单」」 | 用户动作只是「勾人 / 确认」；应到读数、滞留灰态、补录勾选框已经在同屏表达。把 K/L 公式、剔除规则、补录归属一次讲完，是把统计算法搬上首屏；第二段还教用户「title 悬浮查看备注」 | 删 | P1 |
| P1-02 | 界面文案 | `docs/src/entries/tabs/disc/inspection-tab.js:614` | 「以人为第一列 · 随记录产生即时更新（没有「本月待汇总的表」）。未闭环＝已有考察记录未确认；超期＝未确认超过 N 天。点姓名去推动闭环——督办不等于接手，建档与核对仍归组织委员；已确认的单条有误可「打回」，交上传方重新确认。」 | 表头、状态徽章、行内按钮已表达列义与可做的动作；「以人为第一列」是设计术语，「督办不等于接手」是防御式自证，「没有本月待汇总的表」是在解释不存在的东西 | 删（只留「点姓名查看 / 推动闭环」或 help 链接） | P1 |
| P1-03 | 界面文案 | `docs/src/entries/tabs/disc/inspection-tab.js:486` | 「考察记录的写入本位是该场活动的组织者——上传方未到位时，纪检可在此代录；记录照常入下方考察总表「待确认」，确认权仍在本页。不是你本位时，提交前会先弹一次确认。」 | 卡片标题「考察代录（代上传方录入）」＋按钮已说明动作；「不是你本位时…会先弹一次确认」是提前替弹窗解释，属防御式自证；90 余字压在表单上方 | 删（后果压成「代录后进入待确认」或徽章） | P1 |
| P1-04 | 界面文案 | `docs/src/components/feedback/issue-dispatch-view.js:116,151` | 「— 暂无待我处理事项 · 下一步：支部派发后会出现在这里」；「— 还没有处理记录 · 下一步：完成一条待我处理后即可在此回看」 | 「下一步」后面不是动作而是系统流程旁白；5 台「我的处置」共用同一组件（org / prop / disc / leader / visitor），每次空态都重复。C6 要求空态 ≤30 字且「为什么空 ＋ 下一步动作」 | 改控件（一句状态；有可行动时给按钮，否则删「下一步」） | P1 |
| P1-05 | 界面文案 | `docs/src/components/governance/org-setup-wizard.js:478-480,811-817,888` | 「不写 mockDB / 种子持久」「正式换数据请按『换壳工作单』落仓库文件」；`docs/src/data/mock/（people.js…）`、`docs/src/core/domain/constants.js` 等 7 行源码路径；「已即时写入支部 config 并记录变更（可查 config.configChangeHistory）」 | 产品页把「数据源 / 源码文件 / 内部字段」摆成用户可读的事实，支书无法据此完成任何业务动作；DESIGN_SYSTEM §4.14「实现态不入产品话面」明确禁止。R2-40 只清了旧位置，新位置仍在 | 删（路径移工程文档；页面只说「已生效 / 需人工替换的项见工作单」） | P1 |
| P1-06 | 界面文案 | `docs/src/entries/tabs/leader/inspection-tab.js:140,148` | 页头 description：「仅本组活动：组织者上传 → 纪检委员确认。」；卡片导语：「仅本组活动：组织者上传 → 纪检委员确认。见帮助 · 考察上传」 | 同一屏两处逐字同句（C3 判红，≥15 字相同块出现 ≥2 次）；页头已经说明范围，卡片里再写一遍只增加首屏高度，不增加信息 | 删卡片导语前半句，只留 help 链接 | P1 |

> P1-05 备注：换组织向导的定位在 R2 已列为待支书拍板项（工程页 vs 支书产品页）。本轮仍按「产品页」判，因为入口在设置中心、文案面向支书；若拍板为工程页，可降为 P2 并保留路径表。

### P2（12 条，建议本轮修）

| 编号 | 类别 | 文件:行号 | 原文摘录 | 为什么是此地无银 | 处置 | 优先级 |
|---|---|---|---|---|---|---|
| P2-01 | 代码注释 | `docs/src/components/governance/person-picker.js:245,366,440,443,548` | 「// 更新触发按钮样式（通过类名切换，CSS 控制具体样式）」下一行 `classList.add('open')`；「// 更新 tab 激活状态（类名切换…）」下一行 `classList.toggle('active')`；「// 渲染人员列表」下一行 `_renderList()`；「// 聚焦搜索框」下一行 `focus()`；「// 绑定点击事件」下一行 `addEventListener` | 五处都在复述下一行代码字面；括号里「CSS 控制具体样式」解释的是浏览器常识。删掉后代码仍完整可读 | 删 | P2 |
| P2-02 | 代码注释 | `docs/src/components/shell/tab-bar.js:501` | 「// 渲染内容」 | 下一行实际是 `_syncTabA11y(tabId)`，内容是别的分支已渲染好的；注释与代码不一致，会误导维护者以为这里负责内容渲染 | 删（或改「同步 tab 可访问状态」） | P2 |
| P2-03 | 代码注释 | `docs/src/workflow/blocks/orchestration.js:15,123` | 「某块若没有既有模板，如实记为 `warning`（不是错误）」；警告字符串「只作声明，无可编译模板（不是错误）」 | 变量已经是 `warnings`、级别已经是 warning，再补「不是错误」是防御式自证；读者不需要被告知「warning 不是 error」 | 删括注（`orchestration.js:15`、`:123`） | P2 |
| P2-04 | 代码注释 | `docs/src/entries/tabs/visitor/tf-view-tab.js:9,14` | 「本页仍是 `readonly` 只读形态（只读指的是「专班记录不可编辑」，与「本人产出填报」不冲突）。」；「2026-10-18 脏专项：本页实际能力＝只读浏览 ＋ 本人产出登记，页头不再写「只读」。」 | 第一句在替「只读」下定义并自证不冲突；第二句是批次/页面沿革，说明「以前写过什么」。两者都不帮助读者理解当前渲染逻辑 | 删（沿革移 DECISION_LOG，保留一句「只读记录 + 本人产出登记」） | P2 |
| P2-05 | 代码注释 | `docs/src/services/core/mock.js:389-391`；`docs/src/workflow/definitions.js:185,364-366`；`server/seed.js:210-216` | 「Deliverable CRUD + Milestone Query 已删除…删除的 API：…删除原因：…」；「品牌活动专用状态已移除…」；「E. 品牌活动模板（已移除…）」（下方为空章节）；「原在此的两个『逐字复刻』常量…已删」 | 都是「墓志铭式」注释：记录已经删除的东西，而不是解释现存代码。`definitions.js` 的 E 段还留下一个空章节标题，读者会以为漏了实现。删掉后代码语义不变 | 删（保留一句「品牌是活动属性标签」即可；历史移决策日志） | P2 |
| P2-06 | 代码注释 | `docs/src/core/domain/constants.js:967-994` | 28 行：支书逐字引语四层 ＋ 落法四条 ＋ 「为什么写在文件末而不写进上方各自的字面量：README-server.md 按行号引用本文件…插行会使那些引用整体漂移」 | 「为什么」有价值，但 28 行引语/批次/行号锁已不是行内注释，而是一篇设计说明；其中「按行号引用，所以只能追加在文件末」是结构性耦合，不该靠注释维持 | 立项（把 README 行号引用改为符号引用）＋ 删逐字引语，只留 4 条不变量 | P2 |
| P2-07 | 代码注释 | `docs/workspace/secretary.html:40`；`docs/index.html:63-70` | 「Tab 栏 + 内容（renderTabBar 统一动态渲染，分组：工作台/党建/反馈）」；8 行 HTML 注释记录「2026-09-30 批次 310…2026-10-04 批次 371…2026-10-18 Spec Task 8…参数名用 `subview`…」 | 前者与当前实际分组（工作台 / 我的职责 / 知情查看 / 制度与答复）不一致，属失效注释；后者是批次变更史 ＋ 协议约定，页面源码不是 ADR，且真正约束（`subview` 不要用 `view`）只需一行 | 删历史、改准分组；协议约束保留一行或移工程文档 | P2 |
| P2-08 | 界面文案 | `docs/help.html:679-683,690-695,702-706` | 每张口径卡的「段落」与「列表」逐条同义：如 690 已写「党课 / 支部党员大会由纪检委员上传…」，692 再写「上台位按会议类型分：党课与支部党员大会归纪检委员…」；702 与 704-706 同理 | 同一张卡内先说一遍、再用 bullet 说一遍；帮助页的长文职责不等于同卡复读。删掉列表或段落之一，读者仍能完成理解 | 删（每卡保留段落；列表只留段落没有的例外/入口） | P2 |
| P2-09 | 界面文案 | `docs/src/entries/pages/party-committee-meeting-entry.js:334,337` | 空态：「当前没有待上会的事项（专班报送 / 归口支委会的意见反馈 / 制度草案 / 待报送党员大会表决的制度 / 待推荐的发展对象 / 品牌认定提案）。」；卡头：「议程 · 提取议程」 | 空态列六类来源，是 R2-28 在另一页已判删的同款；「议程 · 提取议程」同词重复，读者只需知道「提取议程」 | 改（空态「暂无可上会事项」＋可选 help；卡头去重） | P2 |
| P2-10 | 界面文案 | `docs/src/entries/tabs/visitor/attendance-tab.js:53,58`；`docs/src/entries/tabs/visitor/inspection-tab.js:86` | 「本月我的出勤率与活动出勤明细；补课入口在行内。」；「由我组织的活动 · 考勤上传位（会议考勤由组织者上传；此处即你的上传面）」；「…考察上传位（考察记录由组织者上传；此处即你的上传面）」 | 「补课入口在行内」是在告诉用户往哪看，行内按钮本身已表达；「上传位」已在上传位标题里，括号再解释「由谁上传 / 此处即上传面」是同义重复，且两页逐字复制 | 删括号与「补课入口在行内」，保留标题 | P2 |
| P2-11 | 界面文案 | `docs/src/entries/tabs/leader/review-tab.js:78` | 行级 `title="复盘由活动组织者 / 深度参与者提交（成员端「我的复盘」）"` | R2-18 已删卡片导语，但同一句被搬到每一行的 `title` 上；用户 hover 任意一行都看到同一条规则，且行内已显示「待复盘 / 已复盘」与提交入口。属「删了正文、留下 tooltip」的残留 | 删 title（规则留 help） | P2 |
| P2-12 | 代码注释 | `server/system-notice-kinds.js:122,139,156,177,297,372,391` | 同一句「R-23②（2026-10-05 批次 390）：展示值**按表复算**——对象字段不采信客户端 payload」重复 7 次 | 同一文件内 7 个 kind 各贴一遍，读者读到第 4 次就不再获得信息；应上提为文件头的一条不变式（「展示值按源表复算，不采信 payload」），而不是逐 kind 复读 | 删 7 处，文件头留 1 条 | P2 |

### P3（21 条，建议登记）

> 同一屏最多 1 条概括；均不改变可完成性，属「工艺 / 一致性」长尾。

| 编号 | 类别 | 文件:行号 | 原文摘录 / 现象 | 为什么是此地无银 | 处置 | 优先级 |
|---|---|---|---|---|---|---|
| P3-01 | 界面文案 | `docs/src/entries/tabs/secretary/group-progress-tab.js:406,441,443` | 「N 个党小组 · 支书只读知情」；「组员向组长汇报 · 支书只读」；「支书不代组长答复；对待答复行可「请组长关注」」 | 数字与「只读」已由页面权限（无写按钮）表达；「只读知情」是内部词；「支书不代组长答复」是角色边界自证 | 删「只读知情」「组员向组长汇报」「不代答复」，保留「请组长关注」按钮 | P3 |
| P3-02 | 界面文案 | `docs/src/components/governance/work-overview.js:980,986` | 「活动详情 · 只读知情」/「专班详情 · 只读知情」 | 下钻页本来就没有写入口；「只读知情」是内部命名，R2-05 只在另一页清掉 | 改「活动详情 / 专班详情」 | P3 |
| P3-03 | 界面文案 | `docs/src/entries/pages/settings-entry.js:1496` | 「当前身份：X · 个人与支部设置集中在此页」 | 后半句复述页面标题「设置」与左侧分区；用户已在设置页 | 删后半句 | P3 |
| P3-04 | 界面文案 | `docs/src/entries/tabs/org/roster-tab.js:186,217` | 注释「就近深链…就地给去设置该分区的入口」；空态「名册暂无成员，点右上角「新增成员」录入」 | 注释在解释链接为何存在（链接自身已表达）；空态指路句让用户去找右上角按钮，按钮就在同屏 | 删注释；空态改「暂无成员」＋可选按钮 | P3 |
| P3-05 | 界面文案 | `docs/src/entries/tabs/org/member-flow-tab.js:240` | 「台账暂无记录，点上方「登记流入 / 登记流出」录入」 | 同上：把「点上方按钮」写成一句话，属 C-11 的指路句 | 改「暂无台账记录」＋保留按钮 | P3 |
| P3-06 | 界面文案 | `docs/src/entries/tabs/visitor/thought-report-tab.js:88,98` | 「— 暂无思想汇报记录 · 下一步：在上方提交第一篇」 | 「下一步」指向的是同屏按钮，不是动作本身；两处（空容器 + 引擎空态）重复 | 删「下一步」半句 | P3 |
| P3-07 | 界面文案 | `docs/src/components/shell/header.js:280` | `title="我的档案（自己看自己）"` | 按钮已写「我的档案」；括号在解释「自己看自己」这一常识，且顶栏是高频位置 | 删 title | P3 |
| P3-08 | 界面文案 | `docs/src/entries/tabs/today/today-tab.js:409-410` | `title="新建活动（打开既有「写入活动」表单）"`；`title="打开活动日历（日历仍显示全部活动）"` | 前者解释实现路径，后者解释「日历仍显示全部活动」这一非当前动作的信息；按钮文案已足够 | 删括号解释 | P3 |
| P3-09 | 界面文案 | `docs/src/components/governance/workforce-duty-card.js:88` | `title="对应工作页入口待建"` | 把「功能还没做」的实现态塞进 tooltip；用户 hover 只得到一个无法行动的缺口说明 | 删 title；未建入口不渲染为可 hover 项 | P3 |
| P3-10 | 界面文案 | `docs/src/components/governance/signup-panel.js:298` | `title="作废（软 · 留痕）"` | 按钮已写「作废」；「软 / 留痕」是数据实现词，用户不需要知道是软删除 | 删 title（后果进确认弹窗） | P3 |
| P3-11 | 界面文案 | `docs/src/entries/tabs/secretary/todo-tab.js:227,241` | `title="材料清单 → 上传/核对 → 提交归档"`，可见文字「材料闭环」 | title 把三段流程讲一遍，但用户点进去就看到；「材料闭环」本身是内部术语，title 反而在替术语作注 | 统一文案「材料与归档」，删 title | P3 |
| P3-12 | 界面文案 | `docs/src/entries/pages/messages-entry.js:84` | `placeholder="回复 X（回信只你与对方可见）"` | placeholder 应给格式示例；隐私说明属常驻规则，且同页徽章/文案可承载 | 删括号，规则移可见提示 | P3 |
| P3-13 | 界面文案 | `docs/src/components/feedback/issue-form.js:41,46` | `placeholder="一句话说清反馈的核心"`；`placeholder="详细描述：背景/痛点/期望/参考资料"` | 字段已有标签；placeholder 变成写作指导，输入后即消失 | 改格式示例或删 | P3 |
| P3-14 | 界面文案 | `docs/src/entries/tabs/org/taskforce-tab.js:816` | 空态「暂无待核条目——专班成员在本专班详情「我的产出填报」提交产出后，此处逐条核验」 | 37 字解释「这里为什么空」，但用户在当前页没有可执行动作；空态应一句 ＋ 一个出口 | 压成「暂无待核条目」 | P3 |
| P3-15 | 界面文案 | `docs/src/entries/pages/activity-entry.js:519,798` | 「登录并进入所属支部后可查看人员名单。」 | 权限门已让名单不渲染；再写一句「登录后可看」是在解释权限实现，不帮助当前动作 | 删（或改「无权限查看名单」一句） | P3 |
| P3-16 | 代码注释 | `docs/src/core/session/pending-writes.js:8-33` | 26 行「病灶 / 实测 / 根因 / 后果 / 机制 / 为什么不是…」设计说明，含批次 49、175 处、113 处 | 这是 ADR 内容，不是行内注释；模块顶部应只留「登记写 promise；成功提示前 await settleWrites()」这一不变式。长文会随代码漂移 | 立项（移 DESIGN_METHODOLOGY）＋ 模块头压到 5 行 | P3 |
| P3-17 | 代码注释 | `docs/src/components/ui/relation-matrix.js:1-21` | 20 行：支书 2026-09-14 逐字引语 ＋ 「宽表默认」裁定 ＋ 列上限/分页/窄屏沿革 | 引语与批次不帮助理解当前矩阵实现；真正需要保留的是「两视图互为转置」「列封顶 6」「人维分页」三条不变量 | 删引语/沿革，保留 3 条不变量 | P3 |
| P3-18 | 代码注释 | `docs/src/data/mock/attendance.js:85-93` | 9 行为一条种子行辩论：「为什么必须是 9 月」「为什么 recordedBy 是已确认而不是 null」「id 必须是 att + 纯数字」「取 att900 隔离段」 | 这些约束有用，但已写成一篇论证；读者查种子行时被 9 行注释挡住。宜压成 3 条短约束（月份 / recordedBy / id 段） | 删论证，留 3 条 | P3 |
| P3-19 | 代码注释 | `docs/src/capabilities/prop-workspace.js:12-14,45-47,55-60,62-64` | tab 声明之间夹着「10 → 9」「9 → 8」「原『反馈』组并入」「原落项目看板，改为落活动日历」「支书逐字…」等沿革 | 能力注册表应读作当前 IA；沿革/引语使 8 个 tab 的声明被切成多段。保留「不得再注册 weekly」「deep link 别名」两条约束即可 | 删沿革，约束压成注释尾一行 | P3 |
| P3-20 | 代码注释 | `docs/src/components/governance/query-view.js:56,187`；`docs/src/workflow/engine.js:138,159,225`；`docs/src/entries/tabs/secretary/notification-tab.js:123,151,156`；`docs/src/components/ui/status-badge.js:99`；`docs/src/components/dashboard/stats.js:116`；`docs/workspace/*.html:32` | 「// 生成唯一 ID」「// 绑定事件」「// 初始化子状态…」「// 多选切换：已选则移除，未选则加入」「// 立即同步徽章显示…」「// 绑定我的考勤弹窗」「版心 72rem…本批不改宽度」 | 同一类低信息注释的长尾：都在复述下一行或记录「本批不改」。单条影响小，但遍布壳层与组件，形成「注释噪声」 | 登记后按文件批量删 | P3 |
| P3-21 | 代码注释 | `docs/help.html:664` | `<!-- 以下四条 ＝ 2026-09-25「文案存量清理」批：界面口径段 → 一行摘要 ＋ 本锚点深链（原句逐字保留在此） -->` | 帮助页源码在向维护者解释「这段是从界面搬来的、原句保留」，属版本叙事；用户文档不需要这层元叙述 | 删注释 | P3 |

---

## 三、sample-diff：AI 假设 → 支书意图 → 偏差 → 可复用 Boolean 规则

| # | AI 的假设（本轮实际看到的写法） | 支书 / 设计系统意图 | 偏差类型 | 可复用 Boolean 规则（可直接进守卫） |
|---|---|---|---|---|
| 1 | 「空态要告诉用户下一步去哪」，于是写「下一步：支部派发后会出现在这里」 | 空态＝为什么空 ＋ **一个可点的下一步**；指路句不是动作（DESIGN_SYSTEM §4.18 C6；支书「UI 能自说明就不必多言」） | 指路句替代控件 | `empty_state.contains("下一步") && empty_state.clickable_count == 0 ⇒ violation`；或 `empty_state.text_length > 30 ⇒ violation`（排除数据面） |
| 2 | 「tooltip 可以承载规则」，于是把整句规则塞进 `title=`，甚至与按钮文案同义 | `title` 只用于**非自明的图例**或截断全文；按钮文案本身就是说明（better-writing：label 即说明） | 把 title 当第二正文 | `title_text.normalize() ⊇ button_label.normalize() && title_length > label_length + 4 ⇒ violation`；`title_text matches /(本位|口径|流程|下一步|由.*上传)/ ⇒ review` |
| 3 | 「注释要记录为什么改」，于是把批次、日期、已删项、支书原话写进行内注释 | 行内注释说明**当前代码的不变式**；历史属于 DECISION_LOG / DESIGN_METHODOLOGY（本仓已有这些落点） | 把 changelog 当注释 | `comment matches /(20\d\d-\d\d|批次\s*\d+|原为|此前|已删|已移除|原名)/ && !comment matches /(不得|必须|否则|单一源)/ ⇒ move_or_delete` |
| 4 | 「产品页要告诉支书配置写到了哪里」，于是显示 `config.configChangeHistory`、`docs/src/data/mock/people.js` | 产品话面只出现用户能感知的事实；源码路径/内部字段是实现态（DESIGN_SYSTEM §4.14） | 实现态入产品话面 | `visible_text matches /(docs\/|content\/|\.js\b|config\.|npm\s|mockDB|localStorage|sessionStorage)/ ⇒ violation` |
| 5 | 「帮助页要把同一规则讲清楚，所以段落 + 列表各写一遍」 | 帮助页一卡一规则；列表只补段落没有的例外/入口（C3 同屏复述） | 同卡复读 | `normalize(paragraph) ∩ normalize(list_item) ≥ 15 chars ⇒ violation`（同一 `.help-card` 内） |

---

## 四、建议清单

### P1 / P2：建议本轮修（18 条中 17 条直接改，P2-06 立项）

**第一批（纯删字符串，零逻辑风险，半天）**
1. P1-01 纪检考勤「应到计算规则」两段 → 只留读数，公式移 help。
2. P1-02 纪检考察「督办清单」导语 → 删术语与角色自证。
3. P1-03 纪检考察「代录」导语 → 删「不是你本位时…」。
4. P1-06 组长考察页头/卡头同句 → 删卡头前半句。
5. P2-09 支委会「六类来源」空态 ＋「议程 · 提取议程」→ 压成一句。
6. P2-10 成员台两处「上传位（…此处即你的上传面）」＋「补课入口在行内」→ 删括号。
7. P2-11 组长复盘行 `title` → 删。

**第二批（空态与 title 统一改控件，一天）**
8. P1-04 5 台「我的处置」空态 → 一句状态 ＋ 可选按钮。
9. P1-05 换组织向导 → 删源码路径/内部字段，保留「已生效 / 工作单」两句。
10. P2-08 帮助页三张口径卡 → 段落与列表二选一。
11. P3 中与 P1/P2 同屏的 title 一并清（P3-07/08/09/10/11），避免下一轮再返工。

**第三批（代码注释与结构，一天）**
12. P2-01 person-picker 5 处复述注释 → 删。
13. P2-02 tab-bar「渲染内容」→ 删/改准。
14. P2-03 orchestration 两处「（不是错误）」→ 删。
15. P2-04 tf-view「只读指的是…」→ 删。
16. P2-05 三处墓志铭注释 → 删（历史移决策日志）。
17. P2-07 两个页面注释 → 删历史、改准分组。
18. P2-12 server 7 次同句 → 上提文件头一条。

**立项项（不在本轮直接改）**
- P2-06 `constants.js` 的「README 按行号引用」结构耦合：改为符号引用（函数/常量名）后再删 28 行说明。

### P3：建议登记（21 条）

- 文案长尾：P3-01 至 P3-15（只读知情 / 指路句 / title 复数 / placeholder 说明句 / 空态旁白）。
- 注释长尾：P3-16 至 P3-21（设计说明搬 ADR / 种子论证压缩 / capability 沿革 / 低信息注释批量清 / help 源码版本叙事）。
- 登记方式：在 `tasks.md` 或下一轮审查清单中各占一行，不单独开批次；与对应文件的日常改动同批处理，避免为删注释单独改文件。

---

*本报告只读产出：除本文件外未写任何文件，未改产品代码 / 测试 / 其它文档，未运行会改数据的命令。*


---

## 原文件：2026-10/2026-10-AUDIT_R7_DATA.md

# 数据生命周期审查（第七轮）

> **审查性质**：只读审查。除本报告外，未新增或修改任何产品代码、测试、文档；未运行任何改数据的命令。
> **范围**：`docs/src/entries/**`、`docs/src/components/**`、`docs/src/services/**`、`docs/src/data/mock/**`、`docs/src/core/domain/**`、`server/**`（排除 `node_modules`、`server/test`）、`server/seed*.js`。
> **口径（支书判据逐字）**：① 对「咱没有信息的字段」检查有没有改写入口；② 工作流相关的硬编码要改为计算或派生，并优化呈现方式；③ 不为旧 mock 削足适履——mock 要跟着代码更新。
> **本轮跳过面**：`calendar-tab.js` / `workgroup-routes.js` / `activity-progress.js` / `activity-calendar-tab.js` 的跨组组织落点字段正由另一路改造，本报告不评该面；行号均在 2026-10-22 当前工作区逐条 Read 核对。
> **处置三选一（空值项专用）**：① 补受控写入口（写明权限与留痕）；② 按设计不采集 ⇒ 隐藏或标注归属方 / 「登记时未采集」；③ 从既有记录派生。

## 〇、规模与方法

- **规模：36 条**（P1 **1** 条 / P2 **12** 条 / P3 **23** 条）。其中空值 13 条、工作流硬编码 15 条、mock 未同步 8 条。
- **方法**：
  1. 先读三份种子报告（`DATA_LIFECYCLE_AUDIT.md`、`DATA_LIFECYCLE_AUDIT_R2.md`、`FULLSTACK_AUDIT_R3.md`），建立「已消解 / 仍存在」清单；
  2. 对旧条目逐条在当前 HEAD 回读，只有仍在的才重新编号；`p*` 人员 id 类旧问题按批次 500 的学号主键迁移结果判为已消解；
  3. 空值：对 `未填写 / — / 暂无 / 未设置 / 未采集` 做全仓检索后，只保留**字段级**占位（列表/卡片空态不占号），再逐字段追写入口与读侧刷新；
  4. 硬编码：按「角色集合、状态集合、人数、页签数、时限、日期阈值、支部 id、人员 id、会议类型集合、职能映射」十类扫描，判断是否已有单一源、是否会随人员/角色/配置漂移；
  5. mock：用 `seed-manifest` 的字段声明做对照，找出「代码已新增字段/枚举/角色、mock 与种子未跟」的项。

---

## 一、空值清单（13 条）

| 编号 | 文件:行号 | 现状 | 影响 | 建议（含处置①②③） | 优先级 |
|---|---|---|---|---|---|
| R7-01 | `docs/src/entries/pages/person-entry.js:290`；`docs/src/components/governance/person-edit-modal.js:258,350-352`；`docs/src/services/member/person.js:634,693-694`；`server/routes/member.js:230,314-318`；`server/routes/auth.js:36` | 学号在档案页可编辑且「立即生效」，但 `PATCH /members/:id/profile` 只把新值并入 `users.data`，`users.id` 主键不变；登录口按 `users.id` 查行，mock 账号表按 `studentId` 匹配。 | 改学号后：新学号登不进、旧学号仍能登；同一学号可被两条档案同时占用（更新路径无唯一性校验）；所有以 personId 为外键的历史记录仍指向旧号。 | **① 受控写入口（唯一）**：把「改学号」改成「人员主键重命名」语义端点，在同一事务内重写 `users.id`、`sessions.person_id`、`attachments.uploaded_by` 及各 JSON 引用（复用 `server/db.js` v7 迁移的映射逻辑），并同步 mock 账号层、写审计留痕；端点落地前，档案页学号只读。 | **P1** |
| R7-02 | `docs/src/components/governance/person-edit-modal.js:356,401-404`；`docs/src/entries/pages/person-entry.js:326,385-390` | 「在册备注」有输入框，但状态未变时只弹「需随在册状态变更一并报确认」，**永远存不进去**；在校人员的「当前备注」恒为 `—`。 | 用户看到可编辑字段却保存无效；在校人员长期看到无解释的 `—`。 | **② 标注 + 收口**：在校时隐藏「当前备注」行；备注只在「在册状态＝滞留」时随状态变更提交（或复用名册 `diffMemberFields` 的备注单独保存路径 `services/member/roster-ui-logic.js:136-139`），并把模态里的备注字段移出「可改字段」、在标签写「随在册状态变更填写」。 | P2 |
| R7-03 | `docs/src/entries/pages/person-entry.js:306-308`；`docs/src/components/governance/person-edit-modal.js:256-271`；`docs/src/services/member/member-confirmation.js:477-482` | 「阶段起始日」只在阶段确认生效时同笔落 `developStageSince`；编辑模态没有该字段，页面为空显示 `—`；51 名种子人员全部为空。 | 发展追踪、预备期提示（`talent-tab.js:98-108`）读不到起始日；档案页长期出现无出口占位。 | **③ 派生 + ② 隐藏**：读侧用 `memberChangeRequests` 中该人最后一次 approved `developStage` 的 `decidedAt` 回填；仍无记录则不渲染该行；如需人工补录，给组织委员受控入口，并按成员变更链留痕。 | P2 |
| R7-04 | `docs/src/entries/tabs/leader/write-tab.js:469,483,500-503`；`docs/src/entries/tabs/prop/archive-tab.js:489` | 宣传初稿的「撰写人」是选填；不填则列表显示 `—`，而同一笔记录已经拿到了 `recordedBy`（当前登录人）。 | 待审核初稿不知道谁写的，退回说明没有收件人；对审核链是必需信息。 | **① 补写入口（默认派生）**：`author` 默认当前登录人并只读展示；允许代填但必填；存量空值显示「未署名」并给出补填入口。 | P2 |
| R7-05 | `docs/src/components/governance/person-profile-sections.js:69,83,93`；`docs/src/entries/pages/person-entry.js:95-99` | 同一张档案页：组织事实区空值用 `—`，本人自述区仍用「未填写」，自述列表子单元格又单独用 `—`。 | 同一屏三套空值词表，读者分不清「未采集 / 未填写 / 不适用」。 | **② 统一词表**：抽 `EMPTY` 语义常量（missing / notApplicable / unfilled），自述区与组织事实区共用；列表按列声明 `emptyText`，整列全空不渲染。 | P3 |
| R7-06 | `docs/src/data/mock/people.js:66`；`docs/src/entries/pages/person-entry.js:102-106,217` | 党委组织员 `partyGroup:''`、`developStage:''`，档案页把空串渲染成「未分组」、阶段渲染成 `—`。 | 组织级角色的「不适用」被显示成漏填。 | **② 按角色标注**：`role==='party-staff'` 时两行显示「不适用（党委组织员）」或直接隐藏；空串与「未分组」分开表达。 | P3 |
| R7-07 | `docs/src/entries/tabs/disc/attendance-tab.js:1324-1328` | 考勤总表「学号 / 发展阶段 / 所属党小组 / 类别」为空显示 `—`；这些是上传时快照，全站无补录入口。 | 历史考勤行长期空列，纪检无法核对，读者以为数据坏了。 | **② 标注快照语义**：四列统一 `title="登记时未采集（上传时快照）"`；整列全空时隐藏；不提供补录（快照不可回改）。 | P3 |
| R7-08 | `docs/src/entries/tabs/org/member-flow-tab.js:255-259` | 成员流动台账的学号 / 届别 / 备注为空显示 `—`；台账是登记快照，无改写入口。 | 与 R7-07 同类：占位无出口。 | **② 标注 + 空列隐藏**：整列全空时隐藏，空态写明「撤销后重新登记是唯一更正路径」。 | P3 |
| R7-09 | `docs/src/entries/pages/settings-entry.js:645-646` | 配置变更记录中 `h.by` 缺失时「记录人」显示 `—`；历史行没有补录入口。 | 审计行看起来像漏记，无法判断是系统迁移还是人工。 | **② 语义值替代**：旧行显示「系统 / 迁移前记录」，卡头注明「迁移前记录无操作人」。 | P3 |
| R7-10 | `docs/src/entries/tabs/org/talent-tab.js:150-151` | 人才库「学号 / 所属党小组」为空显示 `—`，本页无行内写入口。 | 组织委员需多跳一层去档案页补全。 | **③ 从档案读链派生**（数据本身已在 person 档案）＋姓名链接 `title` 明示「去档案补全」；如要行内补，复用档案编辑模态，不另写表单。 | P3 |
| R7-11 | `docs/src/entries/tabs/disc/attendance-tab.js:1315` | 党小组会视图的 `title`「组长 X · 上传 Y」在 `leaderName / uploaderName` 缺失时显示 `—`。 | 纪检无法判断这场会到底有没有组长/上传人。 | **③ 从党小组记录与考勤记录现算**；无组长时显示「未设组长」并给支书台「党小组」页的落点，不用 `—`。 | P3 |
| R7-12 | `docs/src/entries/pages/person-entry.js:378-383`；`docs/src/components/governance/person-edit-modal.js:259` | 「编辑组织事实」按钮只高亮 `studentId / partyGroup`，但模态里 `enrollYear` 同属「档案资料 · 立即生效」可改；档案页 51 人届别均为 `—`。 | 有写入口但按钮没有指到它，操作者以为届别不能改。 | **① 补发现性（无新写口）**：`focusFields` 加入 `enrollYear`；或把按钮文案改为「编辑学号 / 届别 / 党小组」。 | P3 |
| R7-13 | `docs/src/entries/tabs/disc/inspection-tab.js:228` | 考察记录「记录人」在 `recordedByName` 缺失时显示 `—`；历史导入行无补录入口。 | 历史行看起来像漏记。 | **② 标注**：显示「登记时未采集（历史导入）」；不补录，新增记录已由 `recordedBy` 现取当前人。 | P3 |

---

## 二、工作流硬编码清单（15 条）

| 编号 | 文件:行号 | 现状 | 影响 | 建议（单一源 / 现算落点） | 优先级 |
|---|---|---|---|---|---|
| R7-14 | `docs/src/services/governance/today-summary.js:31`；对照 `docs/src/core/domain/policy-defaults.js:49-51` | 「今天有会」的应到判定写死 `Set(['支部党员大会','党课','组织生活会','党小组会'])`；而制度参数 `attendance.meetingTypes` 现为 3 类（支委会已移入 `noAttendanceTypes`），党小组会另走小组应到口径。 | 制度参数改会议类型时「今天有会」不跟随；同一类型在政策、活动分类、摘要三处各一份。 | **③ 现算**：改为 `new Set([...POLICY_DEFAULTS.attendance.meetingTypes, '党小组会'])`（或 policy 增 `partyGroupMeeting` 键），页面不得再写类型数组。 | P2 |
| R7-15 | `docs/src/entries/tabs/disc/makeup-tab.js:94`；对照 `docs/src/services/activity/makeup.js:37-53`、`docs/src/core/domain/policy-defaults.js:193-197`、`docs/src/entries/pages/settings-entry.js:1283` | 补课文案写死「仅支部党员大会与党课需 **7** 日内补课（T+7）」；实际范围与时限已由 `makeup.branchAssembly / partyClass / deadlineDays` 配置（设置页可改 1–30 天、可关某类）。 | 支部把时限改成 10 天或关掉一类后，页面仍说 7 天 / 两类，制度与界面不一致。 | **③ 现算插值**：文案用 `makeupDefaultActivityTypes()` 与 `makeupDeadlineDays()` 生成；`settings-entry.js:1283` 的「（T+7）」改为按当前值显示，不写死。 | P2 |
| R7-16 | `docs/src/data/mock-adapter.js:1218-1220`；`docs/src/entries/tabs/leader/write-tab.js:173`；`docs/src/entries/tabs/visitor/projects-tab.js:72`；`docs/src/services/activity/activity.js:306`；`docs/src/components/record/calendar.js:494-495`；`docs/src/components/dashboard/gallery.js:95`；`docs/src/components/dashboard/activity-panel.js:93`；`docs/src/services/activity/taskforce.js:47-48`；`docs/src/entries/tabs/org/taskforce-tab.js:574-578` | 「已结束」与「任务/产出已闭环」三套状态数组到处手写：`['completed','cancelled']`、`['submitted','accepted','archived']`、`isActivityEnded(a) || a.status==='cancelled'`；`domain.js` 只有专班与工作组状态集，没有任务/产出状态的单一源。 | 新增一个终态（如 `voided`）时漏改一处，统计 / 按钮 / 关闭校验即互相矛盾。 | **③ 收单一源**：在 `core/domain/domain.js` 增 `TASK_STATUSES / TASK_CLOSED_STATUSES / OUTPUT_CLOSED_STATUSES` 与 `isTaskClosed/isOutputClosed`；在 `constants.js` 增 `isActivityClosed`（`isActivityEnded || status==='cancelled'`），全站替换上述手写数组。 | P2 |
| R7-17 | 全站：前端 `docs/src/**` 46 处 / 21 文件（例：`docs/src/services/governance/today-summary.js:136`、`docs/src/entries/tabs/secretary/assign-tab.js:589,631`、`docs/src/entries/tabs/secretary/committee-meeting-tab.js:32,38,165`、`docs/src/services/branch/branch.js:622,731`）；服务端 `server/**` 84 处 / 16 文件（含排除面 `workgroup-routes.js` 23 处与 1 条测试；例：`server/routes/resources/gates.js:44,59,500,709`、`server/routes/uploads.js:96,102`、`server/services/reporting.js:63,76,106,124`、`server/routes/committee.js:72,101-102`、`server/routes/resources/semantic-routes.js:59`） | 缺省支部 `'br-b1'` 仍大量内联；单一源 `DEFAULT_BRANCH_ID` / `resolveBranchId` 已在 `docs/src/core/domain/constants.js:16,19-21`，但多数文件没引用。服务端已有 import 前端 constants 的先例（`server/routes/committee.js:12`）。 | 换默认支部或多支部部署须逐处改；漏一处即产生跨支部归属或越权读。 | **③ 单一源**：前端全部改 `resolveBranchId()` / `DEFAULT_BRANCH_ID`；服务端从 `docs/src/core/domain/constants.js` import（或抽出零依赖常量文件）。保留「显式 `null`＝待归属」语义，不得用默认支部兜底。 | P2 |
| R7-18 | `server/routes/resources/semantic-routes.js:210`；`server/routes/resources/signup-write-guard.js:66`；`server/db.js:258` | 角色集合仍以字面量数组出现：`['secretary','deputy-secretary']`、`['organizer','deep']`、`['organizer','deep','participant']`；`constants.js` 已有 `SECRETARY_AND_DEPUTY_ROLES`，其余可从 `ROLE_KEYS` 派生。 | 角色键或副书同权口径调整时，服务端漏改一处即出现「前端放行、服务端 403」或反向越权。 | **③ 单一源**：`SECRETARY_AND_DEPUTY_ROLES` 直接 import；`organizer/deep/participant` 收敛为 `constants.js` 的 `PROJECT_ROLE_KEYS`（从 `ROLE_KEYS` 取子集），服务端不再手写数组。 | P3 |
| R7-19 | `server/routes/resources/gates.js:133-138`；`server/system-notice-kinds.js:29,370` | 「组长可创建的活动类型」`Set(['党小组会','主题党日'])` 在服务端两处各写一份，`constants.js` 无单一源。 | 组长可办类型调整时两处不同步：活动写门放行、通知受众门不放行（或反之）。 | **③ 单一源**：抽到 `constants.js`（如 `LEADER_ACTIVITY_TYPES`）或由 `POLICY_DEFAULTS.attendance.recorderByType`＋活动分类派生，两处 import。 | P2 |
| R7-20 | `server/routes/resources/gates.js:133-138`；`server/routes/resources/index.js:485-486` | 副组长 `deputy-leader` 已进 `ROLE_KEYS`、与组长共用 `leader.html`（`constants.js:995-1000`），但活动写门 `ACTIVITY_WRITE_ROLES` 只含 `leader`，类型限制分支也只判 `actor.role === 'leader'`；`activityOperationAllowed` 同样只认 `leader`。 | 副组长进入同一张「本组活动」页，建 / 改活动会被服务端 403；若有意只读，则前端写口没有隐藏，属「可点但 403」。 | **先裁定，再二选一**：① 同权 ⇒ 把 `deputy-leader` 并入 `ACTIVITY_WRITE_ROLES`、类型限制分支与 `activityOperationAllowed`（单一源角色集）；② 只读 ⇒ 前端按 `role` 隐藏写口并标注「副组长只读」。 | P2 |
| R7-21 | `docs/src/core/domain/material-links.js:15-17`；对照 `docs/src/core/domain/constants.js:221` | 材料闭环落点手写 `SECRETARY_ROLES = Set(['secretary','deputy-secretary'])`、`LEADER_ROLES = Set(['leader','deputy-leader'])`；`constants.js` 已有同义集合与 `ROLE_PAGE_MAP`。 | 角色集调整时落点判断漂移（例如副支书不再共台后，材料页仍给支书台链接）。 | **③ 单一源**：`SECRETARY_ROLES` 改 import `SECRETARY_AND_DEPUTY_ROLES`；`LEADER_ROLES` 由 `rolesForPage('leader.html')` 派生。 | P3 |
| R7-22 | `docs/src/workflow/definitions.js:13-15` | `WORKFLOW_ROLES = ['organizer','leader','secretary','disc-commissioner','prop-commissioner']` 手写，缺 `org-commissioner / deputy-secretary / deputy-leader`；仅用一条 `console.warn` 与 `ROLE_KEYS` 对齐。 | 新增角色不会自动进入工作流可操作角色；`requiredRoles` 用于状态机门时会把合法角色挡在外面。 | **③ 单一源**：从 `ROLE_KEYS` 派生（或按工作流语义显式声明并加守卫断言「每个键 ∈ ROLE_KEYS 且新增业务角色必须登记」）。 | P3 |
| R7-23 | `docs/src/services/branch/workforce.js:242-259`；对照 `docs/src/core/domain/work-map.js:104-233` | 模块 → 业务域的映射 `DUTY_DOMAIN` 手写 14 个模块 id，与 `WORK_MAP_MODULES` 平行维护。 | 新增工作模块时漏登记，履职待办会落到默认 `ACTIVITY` 域，分组与统计错位。 | **③ 单一源**：在 `work-map.js` 模块对象上声明 `domain` 字段，`workforce` 直接读；至少加守卫断言 `DUTY_DOMAIN` 键集 ≡ `WORK_MAP_MODULES` id 集。 | P3 |
| R7-24 | `docs/src/services/governance/secretary-overview.js:253-259` | 支书概况缺勤名单只取前 5 人，第 6 人起拼成不可点的「+N 人」。 | 这是需要处置的名单，却只能看到 5 人，无法下钻。 | **③ 现算 + 下钻**：「+N 人」改为跳「考勤总表 · 本月缺勤」筛选；或直接给完整名单折叠。上限用一个命名常量，不写 `5`。 | P3 |
| R7-25 | `docs/src/services/governance/today-summary.js:263` | 「近期安排」窗口写死 `7` 天。 | 时限口径调整须改代码；与制度参数无关联说明。 | **③ 常量/参数化**：提 `UPCOMING_WINDOW_DAYS`（如需支部可调则进 policy），文案同步引用。 | P3 |
| R7-26 | `docs/src/entries/tabs/disc/attendance-tab.js:281,529` | 待确认队列默认只显示 8 条（`QUEUE_VISIBLE = 8`），注释也写「默认 8 条」。 | 改上限只改一处尚可，但 8 这个数与「最近需处理」语义无关，属裸数字。 | **③ 命名常量 + 说明**：保留 `QUEUE_VISIBLE`，注释改为「默认预览条数」，不写具体数字；如需与其他队列统一，进统一表组件参数。 | P3 |
| R7-27 | `docs/src/core/domain/function-catalog.js:55-60` | 各工作台描述写死「12 tab / 10 tab / 8 tab / 8 tab / 10 tab / 11 tab」。当前与 `capabilities/*-workspace.js` 实测一致，但靠人工维护。 | 下一批 IA 调整即失同步，帮助页与真实页签不符。 | **③ 现算**：由 capabilities 注册表在构建/运行时生成计数，文案只写「见当前工作台」；至少加守卫比对实际 tab 数。 | P3 |
| R7-28 | `docs/src/core/domain/work-map.js:4`；`docs/src/data/mock/branches.js:15` | 注释仍写「11 项平铺放行」「现有 46 功能不变」；实际工作模块 14 项、页签 62 个。 | 按注释核对配置默认值会误判。 | **③ 去固定数字**：改为「见 `WORK_MAP_MODULES`」「见 capabilities 注册表」，需要计数处用 `.length`。 | P3 |

---

## 三、mock 未同步清单（8 条）

| 编号 | 文件:行号 | 现状 | 影响 | 建议（单一源 / 现算落点） | 优先级 |
|---|---|---|---|---|---|
| R7-29 | `docs/src/data/mock/people.js:7-66`；`docs/src/data/seed-manifest.js:40-44`；`docs/src/entries/pages/person-entry.js:296` | 人员模型/档案/编辑白名单已加 `enrollYear`（`docs/src/services/member/person.js:243,634`），但 51 名 mock 人员**全部没有该字段**，`SEED_MANIFEST.users.seedOwnedFields` 也未声明；档案届别因此 51 人全是 `—`。 | 新字段在演示形态永远空白；`seed-manifest` 与 parity 检查感知不到该字段（B-500-8 的「新字段进 manifest」未做到）。 | **③ 补种子 + 声明**：按学号前缀补届别（2023/2024/2025），`seedOwnedFields` 加 `enrollYear`；加一条 parity 断言「字段在档案读侧出现 ⇒ 必须在 manifest 声明且 mock 有值或显式 runtime」。 | P2 |
| R7-30 | `docs/src/core/domain/domain.js:432-447`；`docs/src/services/member/person.js:90-99` | `mockDB.users` 初始仍有 11 条 `u_*` 幽灵账号（`u_sec`…`u_exec`），`getAll()` 会把它们与 `PEOPLE` 合并进「人员全集」。 | 人员全集含非成员实体；姓名解析、删除守卫、按角色查找在部分读口可能命中幽灵；与「人员主键即学号」的口径并存。 | **③ 收口**：删除初始 `u_*`（登录与演示均由 `PEOPLE` + 服务端 `users` 承接）；若系统账号确需保留，另立 `systemAccounts` 域，禁止 `getAll()` 合并。 | P2 |
| R7-31 | `docs/src/entries/pages/login-entry.js:60`；`docs/src/services/core/auth.js:420-423`；`docs/src/data/mock/people.js:7-66`；`docs/src/data/mock/accounts.js:5-32` | 开发身份卡有「党小组副组长」，但 `PEOPLE` 无 `deputy-leader` 成员、账号表也无该角色；`devLogin` 找不到人时回落 `PEOPLE[0]`（第一组组长），却把 `role` 写成 `deputy-leader`。 | 点副组长卡实际以「第一组组长」的人档案登录，角色键与人档案不一致；留痕、权限判断与演示说明分裂。 | **③ 补 mock 与人选解析**：增一名同组 `role:'deputy-leader'` 成员与账号；`devLogin` 找不到对应角色时显式失败并提示，不回落 `PEOPLE[0]`；账号覆盖守卫加「每个可演示角色至少一人一账号」。 | P3 |
| R7-32 | `docs/src/data/mock/notices.js:13,43,53`；`docs/src/services/governance/notice.js:29-35` | 种子通知仍带旧全局 `read: true/false`；读侧迁移只把 `read===true` 回填给「当前登录人」。 | 同一条通知换人查看会得到不同未读；旧布尔与逐人 `reads[]` 两套事实并存。 | **③ 跟随新模型**：种子改为 `reads: []`（或按受众给若干真实 personId），删除 `read`；迁移代码只保留读旧库兼容。 | P3 |
| R7-33 | `docs/src/data/mock/attendance.js:28`；`docs/src/data/mock/review.js:98`；`docs/src/entries/tabs/visitor/attendance-tab.js:140`；`docs/src/entries/tabs/disc/review-tab.js:157,169` | 考勤 / 复盘的 `overdue` 是**存储在记录上的布尔快照**，读侧直接消费；只有补课完成时手写 `false`（`docs/src/entries/tabs/disc/makeup-tab.js:168`），没有按 `recordedAt / 活动日 + policy` 现算；新增记录一律写 `false`。 | 真实缺勤记录永远不会变成「已超期」（只有少数种子 `att10` / `att33` / `rev7` 为 `true`）；政策时限调整也不跟随。同一「逾期」在不同页面出现两种结果（纪检总表还会 OR 日期现算，成员台只读快照）。 | **③ 现算**：抽 `isAttendanceOverdue(record)` / `isReviewOverdue(review)`（读 policy 天数），页面与统计统一调用；mock 里只保留「日期已过」的记录，不再写死 `overdue`。 | P2 |
| R7-34 | `docs/src/data/mock/prop.js:35-42` | 宣传任务来源仍是自由文本「支部委员会 / 副支书 / 组织委员」，不是角色键或 personId。 | 角色改名或换人后来源不可解析；无法按来源做权限/统计。 | **③ 稳定键 + 现取展示名**：改 `sourceRole`（角色键）或 `sourcePersonId`；`source` 仅保留展示快照或删除。 | P3 |
| R7-35 | `docs/src/data/mock/taskforces.js:15,58,81,99,116,134,149,165`；`docs/src/data/mock/branches.js:34` | 8 个专班的 `manager` 一律写当前组织委员的学号，`branches.secretaryId` 写当前支书；角色换人后种子不跟随。 | 演示「统筹人 / 现任支书」长期是同一人，与实际角色派生结果可分离；人员迁移时还需逐条改。 | **③ 从角色派生**：mock 模块 import `PEOPLE`，`manager` 取 `role==='org-commissioner'`、`secretaryId` 取 `role==='secretary'`；或在字段旁明确标注「演示快照」。 | P3 |
| R7-36 | `docs/src/data/mock/seed.js:104-116` | 补课种子 `mk-seed-1` 截止 `2026-09-17`、状态仍 `pending`；到 2026-10-22 已逾期 35 天。 | 新部署首屏永远显示一条「已逾期」补课，演示态与今天的时间感脱节；逾期统计被一条假样本占位。 | **③ 相对日期生成**：种子截止改为「今天 − N 天」或「今天 + N 天」的相对值；若要保留逾期样本，字段注明 `demoFrozen: true` 并在说明中写明。 | P3 |

---

## 四、已消解（附当前代码证据）

> 以下旧条目均已在批次 500 学号主键迁移及其后修复中消解，**不重复计为新问题**。

| 旧条目 | 结论 | 当前证据 |
|---|---|---|
| 旧 09/13/24：`COMMITTEE_IDS` 写死 `p10~p14`、考勤种子支委 id 快照、委员会回退名单 | 已消解 | `docs/src/core/domain/constants.js:224-257`（删除常量、`getCommitteeIds` / `resolveCommitteeIds` 按角色现算）；`docs/src/data/mock/attendance.js:110-117`（支委＋组长从 `PEOPLE` 角色派生）；`server/routes/committee.js:12,16-19`（import `resolveCommitteeIds`，不再维护 id 快照） |
| 旧 10：纪检委员 `p10` 写死 | 已消解 | `docs/src/entries/tabs/disc/_shared.js:8-30`（`getDiscCommissionerId()` / `requireDiscCommissionerId()`，无角色显式失败）；全仓 `DISC_COMMISSIONER_ID` 0 命中 |
| 旧 11：登录态缺失回落 `|| 'pN'` | 已消解 | 全仓 `['"]p\d+['"]` 0 命中；写口统一取当前登录人（例：`docs/src/entries/tabs/leader/write-tab.js:499-503`） |
| 旧 12：新增成员 `generateId('p')` | 已消解 | `docs/src/services/member/person.js:399-403`（注释说明不再生成随机 p 前缀）；`server/routes/member.js:340-346`（`id = body.id || studentId`，缺学号 400）；`server/routes/iaaa.js:165-172`（IAAA 自助建号 `id = studentId`） |
| 旧 22 / F-13/F-14：baseline `p_pc`、删除防护按 `p_pc` | 已消解 | `server/seed-baseline.js:54-65`（`id = studentId`，`role:'party-staff'`, `branchId:null`）；`docs/src/services/member/person.js:742`（按 `role==='party-staff' || branchId===null` 跳过，不再用 id 字面量） |
| 旧 25/F-02：普通成员整表覆盖丢同支部数据 | 已消解（快照保留未见行） | `server/routes/resources/index.js:859-861`（`_retainRowScopedSnapshotRows` + `_retainUngatedSnapshotRows` + `mergeScopedSnapshotWrites` 三层合并）；`server/routes/resources/gates.js:386`、`server/routes/resources/branch-scope.js:293` |
| 旧 26 / R2-42：`committeeBroadcasts` 只写不读 | 已消解（停写） | `docs/src/data/mock-adapter.js:2187`（2026-10-20 P1-26「停止写入 committeeBroadcasts」；写入路径已删） |
| 旧 R2-31/32/33/35：mock 时间老化（活动/专班/假待办/考察 pending） | 已消解 | `docs/src/data/mock/activities.js`（act-10/15/16/21/22/27/29/30/31/36 均 `completed`，act-37 为 10/22 `published`）；`docs/src/data/mock/taskforces.js`（tf-001/005/006 `completed`，tf-002 `active` deadline 12/31）；`docs/src/services/governance/todo.js:1621-1651`（假待办已删）；`docs/src/data/mock/inspection.js:85-95`（仅 3 条 pending） |
| 旧 R2-34：宣传待办无活动父键、截止 12/31 | 已消解 | `docs/src/services/governance/todo.js:1631-1640`（`sourceId:'act-37'`, deadline 2026-10-29） |
| 旧 R2-37/39：通知种子发布者写死支书、注释说「当前有效」 | 已消解 | `docs/src/data/mock/notices.js:2`（历史通知注释）、`:181-190`（`createdBy` 缺省 `null`，`source='branch'`） |
| 旧 R2-49：通知已读是共享布尔 | 已消解 | `docs/src/services/governance/notice.js:29-35,59-76,620-625`（逐人 `reads[]`，只追加当前人）；`docs/src/data/mock/notices.js:160-189`（补受众 seed：all/leaders/committee/角色键） |
| 旧 R2-46/47：出勤率分母不一致 | 已消解 | `docs/src/services/activity/attendance.js:684-689`（`attendanceRateTone` 单一阈值：90 + `lowRateHint`）；`:702` 起 `summarizePersonAttendanceByRoster` 应到口径；`docs/src/components/dashboard/stats.js:64-73` 首页改用应到人次 |
| 旧 R2-01/05/06 中的「设置页支部信息」 | 已消解（归属说明） | `docs/src/entries/pages/settings-entry.js:569-573`（明确「官方名与类别归党委、页眉名与自述在换组织向导」并给内嵌向导按钮） |
| 旧 R2-15：预备期 12/9 个月写死 | 已消解 | `docs/src/core/domain/policy-defaults.js:136-146`（probation 参数）；`docs/src/entries/tabs/org/talent-tab.js:101-108`（从 policy 派生，整月差） |
| 旧 R2-40：宣传材料只写内存 | 已消解 | `docs/src/services/activity/archive.js`（`ArchiveStore` 单一写口）；`docs/src/data/mock-adapter.js` 与 `docs/src/data/api-adapter.js` 的 archiveRecords 写口；`server/test/archive-record-write.test.mjs` |
| 旧 R2-23/24：首页截断三处各写 | 已消解 | `docs/src/core/domain/constants.js:786-790`（`DASHBOARD_LIMITS`）；`docs/src/components/shell/header.js:377` 已引用 |
| `REVIEW_QUEUE` Q-23-9：api 形态 `getMembers()` 只返回静态种子 | 代码已消解（队列未回写） | `docs/src/services/member/person.js:333-336`（api 读 `mockDB.users`，不回退 `PEOPLE`）——建议本轮把队列该行标结 |

---

## 五、sample-diff 表（AI 假设 → 支书意图 → 偏差 → 可复用 Boolean 规则）

| # | AI 假设 | 支书意图（判据原话） | 偏差类型 | 可复用 Boolean 规则 |
|---|---|---|---|---|
| 1 | 「编辑模态里有输入框，就算这个字段有写入口」 | ①「检查是否有改写的入口」——入口要真的能落到数据 | 入口发现性 / 死入口 | `字段在模态有控件 && 触发按钮.focusFields 不含该字段 ⇒ 判「入口未暴露」`；`字段有控件 && 保存分支存在显式拒绝/无落库 ⇒ 判「死入口」，必须删除控件或开单写口` |
| 2 | 「学号能改＝人员主键迁移已完成」 | 「数据要跟着人走，改号不能把人锁在门外」 | 写读不同源 | `字段 ∈ {登录键, 主键, 外键} ⇒ 写口必须同笔更新所有读侧键；做不到则 readOnly=true`（布尔判据，不按字段名白名单） |
| 3 | 「mock 只是演示数据，不影响真值」 | ③「mock 的数据要跟着我们代码更新来更新」 | 模型新增字段 mock 未跟 | `字段出现在表单/读侧 ⇒ 必须 ∈ seed-manifest.seedOwnedFields ∪ runtimeFields`，且 `runtimeFields` 外必须有 mock 值；否则判未同步 |
| 4 | 「角色键进了 ROLE_KEYS 就全站生效」 | 「副组长可以共享同组组长工作台相关内容」＋权限要逐门核 | 集合追加 ≠ 门禁同步 | `新增角色键 ⇒ 全仓每个 Set([...roles]) / role=== 分支必须同批覆盖，或显式标注「该门不含此角色」`；未标注的漏覆盖即缺陷 |
| 5 | 「policy 默认值可以写进用户文案，反正只是说明」 | ②「工作流相关的硬编码要优化计算、呈现方式」 | 文案复述参数值 | `政策叶键 ∈ POLICY_OVERRIDABLE ⇒ 用户文案不得出现对应数字/枚举字面量`；只能插值当前值或写「默认值见设置」 |

---

## 六、遗留盘点（`CLAUDE.md` 乙部 `B-500-*` 与 `REVIEW_QUEUE`）

| 来源 | 事项 | 与本轮关系 | 判断 |
|---|---|---|---|
| `CLAUDE.md` B-500-1 | 第五轮 P2/P3：空态、反馈落点等 | 与本轮 R7-05～R7-13、R7-24～R7-28 同面 | **本轮可并入**：空值词表、快照列标注、上限常量一起做一批 |
| `CLAUDE.md` B-500-4 | 数据保留期策略（归档/通知/待办），须支书裁定后才允许 cleanup 删业务记录 | 与本轮 mock/历史行清理相邻 | **需支书裁**：本轮不触碰任何 cleanup；R7-32/R7-33 只改种子，不删业务数据 |
| `CLAUDE.md` B-500-7 | 待办派生迁到服务端（Plan B） | R7-14/R7-24/R7-25 仍是客户端派生 | **另批**：本轮只收单一源，不动 Plan B 架构 |
| `CLAUDE.md` B-500-8 | mock 真值持续：新表/新字段必须进 `seed-manifest` 并过 parity | R7-29/R7-33/R7-34/R7-35 直接命中 | **本轮可并入**：先把 `enrollYear` 补进 manifest 与 people，再补 parity 断言 |
| `CLAUDE.md` B-500-6 | 任命通用 CRUD 收口（绕语义端点） | 与 `branches.secretaryId` 种子（R7-35）相邻 | **暂不并入**：属写门收口，非数据生命周期 |
| `REVIEW_QUEUE` Q-23-9 | api 形态 `getMembers()` 只返回静态种子 | 代码已消解（`person.js:333-336`），队列仍记为「未闭环」 | **本轮可并入（结项）**：仅回写队列状态，不改代码 |
| `REVIEW_QUEUE` SOP-B-31③ | 演示库 `SEED_TASKS` 为旧形态、无 `executor` | `docs/src/data/mock/seed.js:11-22` 仍无 `assigneeId/executor/ddl` | **需支书裁/另批**：是否给种子任务补人；不属本轮「字段空值」，不占新编号 |
| `REVIEW_QUEUE` H-21/H-22 | IAAA 入站「选支部 / 待归属」承载面 | 与 `branchId:null` 语义、R7-30 的账号域相邻 | **另批**：`profile-access.js:14-18,36-40` 与工作组 `ownBranch` 已一致处理 `null`，本轮不再提新问题 |

---

## 七、本轮建议修（P1/P2）与登记（P3）

### 建议修（P1）

- **R7-01 学号写读同源**：在「人员主键重命名」端点落地前，先把档案页学号设为只读；端点需覆盖 `users.id`、会话、附件与 JSON 引用，并同步 mock 账号层。这是本轮唯一 P1。

### 建议修（P2，共 12 条）

1. **R7-02** 在册备注：在校隐藏、滞留可随状态保存；去掉「有控件但存不进」的死入口。
2. **R7-03** 阶段起始日：从 `memberChangeRequests` 派生回填；仍空则不渲染该行。
3. **R7-04** 宣传撰写人：默认当前登录人并必填；存量空值显示「未署名」。
4. **R7-14** 今日会议类型：由 `POLICY_DEFAULTS.attendance.meetingTypes ∪ {党小组会}` 现算。
5. **R7-15** 补课文案：类型与天数从 `makeupDefaultActivityTypes()` / `makeupDeadlineDays()` 插值。
6. **R7-16** 活动/任务/产出状态：在 `domain.js` / `constants.js` 建单一源并全站替换。
7. **R7-17** 缺省支部：前端 46 处、服务端 84 处（含排除面 23 处）统一走 `DEFAULT_BRANCH_ID` / `resolveBranchId`；`null` 保持「待归属」。
8. **R7-19** 组长活动类型：服务端两处合成一份常量。
9. **R7-20** 副组长写门：先裁定同权或只读，再统一 `ACTIVITY_WRITE_ROLES` / `activityOperationAllowed` 或前端隐藏写口。
10. **R7-29** `enrollYear`：mock 补届别、`seed-manifest` 声明、加 parity 断言。
11. **R7-30** `u_*` 幽灵账号：删除初始行或分域，禁止 `getAll()` 合并。
12. **R7-33** 逾期现算：考勤 / 复盘的 `overdue` 改为按日期 + policy 计算，页面不再读存储快照。

### 登记（P3，按屏概括）

- **个人档案屏**：R7-05 空值词表、R7-06 党委组织员不适用、R7-12 届别入口未高亮。
- **纪检屏**：R7-07 考勤快照四列、R7-11 组长/上传人缺失、R7-13 考察记录人历史空值、R7-26 队列 8 条。
- **组织屏**：R7-08 流动台账快照、R7-10 人才库学号/党小组、R7-23 模块→业务域平行表。
- **设置/概况屏**：R7-09 配置记录人、R7-24 缺勤名单 +N、R7-25 7 天窗口、R7-27 页签计数、R7-28 注释计数。
- **服务层**：R7-18 服务端角色字面量、R7-21 材料闭环角色集、R7-22 工作流角色集。
- **mock**：R7-31 副组长演示身份、R7-32 通知旧 `read`、R7-34 宣传任务来源、R7-35 专班 `manager` / 支部 `secretaryId`、R7-36 补课种子逾期。

---

## 附：只读声明

- 本报告是本次唯一新增文件；未修改任何产品代码、测试、其它文档，未 commit，未运行改数据的命令。
- 行号以 2026-10-22 当前工作区 Read/Grep 结果为准；`docs/src/data/mock-adapter.js`、`server/routes/resources/index.js` 等文件正由另一路改造，引用时已尽量避开其落点段；如后续该面再改动，以文件内同义代码为准。
- 跨组组织落点（`calendar-tab.js` / `workgroup-routes.js` / `activity-progress.js` / `activity-calendar-tab.js` 的落点字段）按任务约定未评。


---

## 原文件：2026-10/2026-10-AUDIT_R8_RECONCILE.md

# 旧账对账（Task 0）

## 一、范围

本报告只做一件事：把四份旧审计与乙部登记项逐条回读当前 HEAD，判定「已消解 / 仍存在 / 已裁不做 / 待裁」，并给出归属，防止第八、九轮重审产生第二套编号。

| 来源 | 条数 | 说明 |
|---|---:|---|
| Round 2 最小三成本（L-A01…L-A12、L-B01…L-B12、L-C01…L-C12） | 36 | 2026-10-19 静态审查 |
| 第五轮 B 路 design-with-taste（F-01…F-22） | 22 | 2026-10-21，62 tab 同面 |
| 第五轮 C 路 frontend-design（C-01…C-23） | 23 | 2026-10-21，62 tab 同面 |
| 第六轮前端文案 / 注释 P3（P3-01…P3-21） | 21 | 2026-10-22 报告，P1/P2 已在批次 502 修复 |
| 第七轮数据生命周期 P3（R7-05…R7-36 中 P3 部分） | 23 | 2026-10-22 报告，P1/P2 已在批次 502 修复 |
| 乙部登记项（B-500-1/2/5/6/7、B-502-3/4/6） | 8 | 现状核对，不重审内容 |
| **合计** | **133** | — |

同时读取但不单独计行：`CLAUDE.md` 乙部 `B-500-1/2/5/6/7`、`B-502-3/4/6`；`.ctx/ENGINEERING_ASSESSMENT.md §四`（改造行动线与专项台账）；`.ctx/REVIEW_QUEUE.md` 附录⑤（最小三成本基线、五场景检查法、点击成本计数）。

## 二、方法

1. 旧报告逐条取其**特征句、特征类名或特征函数名**，在当前工作区全仓 Grep；旧句 0 命中且原位置已换实现 ⇒ 判已消解。
2. 凡判「已消解」的，必须 Read 当前代码确认替代实现（本报告所有已消解项均给出当前 `文件:行号`，不沿用旧报告结论）。
3. 凡判「仍存在」的，给出当前 HEAD 的 `文件:行号`；旧行号已漂移的，以本轮实测为准。
4. 归属以 `.trae/specs/run-round8-9-audits-and-polish/tasks.md` 的 Task 1–6 为准：能落进本轮具体 SubTask 的标「归第八轮 / 第九轮 9A / 9B」，其余标「不属本轮」。
5. 新发现不在本报告展开；第八、九轮另有报告（见 R8/R9）。

**统计口径**：每条只计一次；R5-B 的 F-22 是正向样板（无缺陷），按「已消解（无需整改）」计。乙部登记项按其覆盖的旧条目整体判一次，不与其内部条目重复计数。

## 三、总数

| 状态 | 条数 |
|---|---:|
| 已消解 | **31** |
| 仍存在 | **101** |
| 已裁不做 | **1** |
| 待裁 | **0** |
| **合计** | **133** |

归属分布：归第八轮 **5** 条；第九轮 9A **8** 条；第九轮 9B **4** 条；不属本轮 **116** 条。

> **本轮不重开已消解项。** 已消解项只在需要时作为「现状基线」引用，不再重审、不再改判；若后续代码回退，由守卫而非本报告负责判红。

## 四、对账表

### 4.1 Round 2（36 条）

| 旧编号 | 当前 HEAD 是否仍存在（证据） | 状态 | 归属 |
|---|---|---|---|
| L-A01 | 已消解：`docs/src/components/record/todo-tab-shell.js:256-261,398-403`（窄屏详情列 `order-first`，选中后 `_scrollDetailIntoView`） | 已消解 | 不属本轮 |
| L-A02 | 已消解：`docs/src/components/shell/tab-bar.js:592-599`（激活页签 `scrollIntoView` 到最近可见位，尊重减少动效） | 已消解 | 不属本轮 |
| L-A03 | 已消解：`styles.css:4821-4832` 卡式行机制；14 个文件声明 `responsive: true`（如 `org/talent-tab.js`、`disc/inspection-tab.js`、`leader/members-tab.js`）；手写表 `party-committee/branches-tab.js:67,135` 已带 `data-responsive="cards"` | 已消解 | 不属本轮 |
| L-A04 | 已消解：`capabilities/secretary-workspace.js:45` 页签名已改「全局概况」，与页内 H2 一致；`governance/work-overview.js:514` 统一走 `renderTabHeader` | 已消解 | 不属本轮 |
| L-A05 | 已消解：`components/feedback/issue-dispatch-view.js:106,141` 两段均走统一检索引擎 `renderFilteredList`，不再各写一套筛选 | 已消解 | 不属本轮 |
| L-A06 | 已消解：`entries/tabs/visitor/activities-tab.js:40,58` 动作区已 `flex-wrap` | 已消解 | 不属本轮 |
| L-A07 | 已裁不做：`docs/workspace/secretary.html:32`（六台同注）明确「党委台 `page-frame--wide` 80rem 为宽表例外，本批不改宽度」——宽度差异按登记例外保留 | 已裁不做 | 不属本轮（已裁保留） |
| L-A08 | 仍存在：`entries/tabs/shared/activity-calendar-tab.js:52` 右栏默认仍是「点击日期查看当日活动」占位；`components/record/inspector.js:237-240` 无 `dateKey` 时列表为空 | 仍存在 | 不属本轮 |
| L-A09 | 已消解：`entries/pages/activity-materials-entry.js:158,196,218` 第②步已改名「核对材料」，并提供「去核对／去补充」真实出口 | 已消解 | 不属本轮 |
| L-A10 | 已消解：`entries/tabs/leader/members-tab.js:150-160` 卡点区已前置，进度区在后 | 已消解 | 不属本轮 |
| L-A11 | 仍存在：`docs/index.html:45` 统计区仍是固定 `grid-cols-2 md:grid-cols-4`；条件卡数已实现（`dashboard/stats.js:87-99` 3/4 张）、可点卡已有 `title` | 仍存在 | 不属本轮 |
| L-A12 | 仍存在：`entries/pages/activity-entry.js:470-482` 标题区之后没有按角色的「下一步」动作行，主要动作仍分散在后续卡片 | 仍存在 | 归第八轮（Task 2.7） |
| L-B01 | 已消解：`components/record/calendar.js:287,317,603-632` 日期格与活动条目均 `tabindex="0"`，条目 `role="button"` 且绑 Enter/Space | 已消解 | 不属本轮 |
| L-B02 | 已消解：`components/ui/modal.js:318` 统一 `<label for>`；`entries/tabs/secretary/calendar-tab.js:834-883` 各字段均 `label for` | 已消解 | 不属本轮 |
| L-B03 | 已消解：`entries/tabs/secretary/calendar-tab.js:970-987` 两处折叠已改 `<button aria-expanded aria-controls>`，`:1230` 注明原 `div onclick` 已替换 | 已消解 | 不属本轮 |
| L-B04 | 已消解：`entries/tabs/org/taskforce-tab.js:356-365,1407` 卡片 `role="button" tabindex="0"`，键盘事件排除内层控件 | 已消解 | 不属本轮 |
| L-B05 | 已消解：`entries/tabs/prop/kanban-tab.js:114-122,138` `keydown` 开头排除 `button,a,input,textarea,select`，不再劫持卡内按钮 | 已消解 | 不属本轮 |
| L-B06 | 已消解：`components/ui/modal.js:178` 关闭按钮已有 `aria-label="关闭"` | 已消解 | 不属本轮 |
| L-B07 | 仍存在：`entries/tabs/org/roster-tab.js:474` 校验失败仍 `showToast('error', v.message)`，未落到字段级；共享浮窗能力已具备（`modal.js:372-400`） | 仍存在 | 第九轮 9B（Task 6.8） |
| L-B08 | 仍存在：`components/ui/list-filter.js:265,272` 列表仍以 `listEl.innerHTML` 整体重建，无按稳定键的焦点恢复 | 仍存在 | 不属本轮 |
| L-B09 | 已消解：`components/ui/relation-matrix.js:96-115` 行首／列头均 `scope`；翻页走 `pager.js` 单一源（`:25,91,146`） | 已消解 | 不属本轮 |
| L-B10 | 已消解：`components/shell/header.js:145` 铃铛可访问名带未读数；`:379-386` 条目角色与「已读」按钮分离；`:435` 键盘事件不冒泡触发跳转 | 已消解 | 不属本轮 |
| L-B11 | 已消解：`entries/tabs/disc/attendance-tab.js:586` 复选框 `aria-label` 已拼「姓名 · 活动 · 状态」 | 已消解 | 不属本轮 |
| L-B12 | 仍存在：`entries/tabs/disc/attendance-tab.js:1064,1174,1177` 仍用 `text-gray-400` 承载状态字（按旧报告同色值推算 2.54:1） | 仍存在 | 不属本轮 |
| L-C01 | 已消解：`entries/pages/activity-entry.js:231,235` 缺 id／对象不存在时已给「返回活动列表／刷新后再试」 | 已消解 | 不属本轮 |
| L-C02 | 仍存在：`entries/tabs/disc/inspection-tab.js:259` 仍原生 `confirm('确认删除该考察记录？')`，未说不可恢复；`:273,291` 仍原生 `prompt` | 仍存在 | 不属本轮 |
| L-C03 | 已消解：`components/ui/modal.js:461-502` 本位 nudge 已按场景分动词（写入／上传／催办／赋权） | 已消解 | 不属本轮 |
| L-C04 | 已消解：`components/ui/modal.js:287` 通用表单缺省 `submitLabel='保存'`，不再是「提交」 | 已消解 | 不属本轮 |
| L-C05 | 已消解：`entries/tabs/org/taskforce-tab.js:935,1497` 统一为「组织者／深度参与」，未见「负责人」第二套叫法 | 已消解 | 不属本轮 |
| L-C06 | 仍存在：`entries/tabs/disc/attendance-tab.js:613,775` 用「一次确认所选」，`entries/tabs/disc/review-tab.js:256` 用「批量确认所选」 | 仍存在 | 不属本轮 |
| L-C07 | 仍存在：`entries/tabs/disc/review-tab.js:173,212` 按钮仍写「站内通知」，未说对象与结果 | 仍存在 | 不属本轮 |
| L-C08 | 仍存在：`components/ui/list-filter.js:130,270-273` 空态仍只有「无匹配结果」，无清除出口；全仓 `emptyActionHtml` 仅 `visitor/projects-tab.js` 2 处 | 仍存在 | 不属本轮 |
| L-C09 | 仍存在：`entries/tabs/prop/archive-tab.js:859-860` 仍向用户直说「服务端模式…本地模式 base64」 | 仍存在 | 不属本轮 |
| L-C10 | 仍存在：`entries/pages/activity-materials-entry.js:81,205` 仍露出「材料闭环」（含步骤条 `aria-label`），未统一为「材料与归档」 | 仍存在 | 归第八轮（Task 2.1） |
| L-C11 | 已消解：`core/base/utils.js:38-59` `describeWriteError` 单一源；`party-committee/party-config-tab.js:54-55`、`secretary/calendar-tab.js:1783` 均已改走它，401/403 才提权限 | 已消解 | 不属本轮 |
| L-C12 | 仍存在：`entries/tabs/prop/weekly-tab.js:121` 可见 placeholder 仍用英文三点 `...`；原点名三处中 `calendar-tab.js` 已 0 命中同款（文件内 `...` 均为代码展开符） | 仍存在 | 不属本轮 |

### 4.2 第五轮 B 路 design-with-taste（22 条）

| 旧编号 | 当前 HEAD 是否仍存在（证据） | 状态 | 归属 |
|---|---|---|---|
| F-01 | 仍存在（部分）：多数 tab 已接 `renderTabHeader`（32 文件、71 处），但 `disc/makeup-tab.js:88`、`party-committee/party-config-tab.js`、`prop/weekly-tab.js` 仍无页级 H2 | 仍存在 | 不属本轮 |
| F-02 | 仍存在：`components/shell/header.js:278-284` 顶栏动作同权重；`entries/workspace/ws-secretary-entry.js:84` 主 CTA「写入活动」仍 `btn-ghost` | 仍存在 | 不属本轮 |
| F-03 | 仍存在：`secretary/notification-tab.js:76-82` 通知表单常驻；`prop/tasks-tab.js` 走折叠；`secretary/report-up-tab.js` 按钮展开 | 仍存在 | 不属本轮 |
| F-04 | 仍存在：全仓 `emptyMessage` 65 处 / 39 文件，多数仍为「暂无 X」；例 `visitor/thought-report-tab.js:88` | 仍存在 | 不属本轮 |
| F-05 | 仍存在：`prop/archive-tab.js:92` 孤立「上传材料」按钮在前，`:435` 周期归档折叠条，首屏仍缺页级动作主线 | 仍存在 | 不属本轮 |
| F-06 | 仍存在：`disc/attendance-tab.js:193-197` 一级分段与二级视图两组按钮仍叠放 | 仍存在 | 不属本轮 |
| F-07 | 仍存在：`capabilities/secretary-workspace.js:82,88` 分组「知情查看」与页签「知情查看」同名；1440 溢出未复测（分组已改 1px 竖线，宽度已减） | 仍存在 | 不属本轮 |
| F-08 | 仍存在：原生 `confirm/prompt` 39 处 / 19 文件（Grep 计数），例 `disc/inspection-tab.js:259,273` | 仍存在 | 不属本轮 |
| F-09 | 仍存在：`components/shell/tab-bar.js:311,363` 仍为置灰＋直接渲染，无内容过渡 | 仍存在 | 不属本轮 |
| F-10 | 仍存在：`secretary/feedback-tab.js:309-310,321-322` 列表↔详情仍靠 `hidden` 瞬时互斥 | 仍存在 | 不属本轮 |
| F-11 | 仍存在：`disc/review-tab.js:470,492,504` 单条操作后仍整页 `renderContent(ctx)` | 仍存在 | 不属本轮 |
| F-12 | 仍存在：`styles.css:143-145` 全局仍 `ease-out` 150/200/250ms，未引入 golden curve | 仍存在 | 不属本轮 |
| F-13 | 仍存在：`components/ui/modal.js:160,171` 遮罩 `fadeIn .15s`、面板 `slideUp .2s`，不从触发器生长 | 仍存在 | 不属本轮 |
| F-14 | 仍存在：`governance/work-overview.js:452-455` 指标带仍字符串一次性插值，无数值插值 | 仍存在 | 不属本轮 |
| F-15 | 仍存在：`components/shell/workspace-shell.js:235-237` 首载仍注入固定骨架卡，不随日历／看板／宽表塑形 | 仍存在 | 不属本轮 |
| F-16 | 仍存在：`core/base/utils.js:87-98` 成功提示仍统一走 toast（含 15s 等待上限），重要动作仍无就地回执 | 仍存在 | 不属本轮 |
| F-17 | 仍存在：`disc/attendance-tab.js:613` 批量确认后仍整页重渲染（同文件 `:530,553` 的 `renderContent`），无逐行离场／原地回执 | 仍存在 | 不属本轮 |
| F-18 | 仍存在：`secretary/calendar-tab.js:1221,1822` 多个数据源失败仍仅 `console.warn`，界面呈「空」而非「坏」 | 仍存在 | 不属本轮 |
| F-19 | 仍存在：`visitor/thought-report-tab.js:88` 空态仍只有「暂无…下一步：在上方提交第一篇」 | 仍存在 | 不属本轮 |
| F-20 | 仍存在：`disc/overview-tab.js:79` 仍以 `MutationObserver` 把行升级成按钮；六台概况薄壳仍在 | 仍存在 | 不属本轮 |
| F-21 | 仍存在：`prop/tasks-tab.js:67` 「导出 CSV」误用 `btn-tab`；`leader/write-tab.js:190` 「创建活动」仍 `btn-md`＋内联色 | 仍存在 | 第九轮 9B（Task 6.2/6.3 部分） |
| F-22 | 已消解（正向样板，无需整改）：`secretary/committee-meeting-tab.js` 页头＋单 CTA、`todo-tab-shell` 四数带、`list-filter` ≤8 行不出检索条均在用 | 已消解 | 不属本轮 |

### 4.3 第五轮 C 路 frontend-design（23 条）

| 旧编号 | 当前 HEAD 是否仍存在（证据） | 状态 | 归属 |
|---|---|---|---|
| C-01 | 已消解：`styles.css:2056-2069` 分组已改 1px 竖线、≤1024px 不渲染；`tab-bar.js:219-235` 保留 `aria-hidden` 分隔 | 已消解 | 不属本轮 |
| C-02 | 仍存在（部分）：同 F-01，`disc/makeup-tab.js:88`、`party-committee/party-config-tab.js`、`prop/weekly-tab.js` 仍无页级 H2；H4 越级与字号档未全部归一 | 仍存在 | 不属本轮 |
| C-03 | 已消解：引擎表 `responsive: true` 覆盖 14 文件／16 处（含 R5 点名的 `org/talent-tab.js`、`disc/inspection-tab.js`、`leader/attendance-tab.js`、`secretary/work-map-tab.js`），手写表见 `party-committee/branches-tab.js:67,135` | 已消解 | 不属本轮 |
| C-04 | 仍存在：`styles.css:151` `--text-xs: 0.625rem`（10px）；`:172` 暗色又为 0.8125rem，同名两值仍在 | 仍存在 | 不属本轮 |
| C-05 | 已消解：`today-tab.js:183-187` 逾期已改 warning；`styles.css:1410-1415` 二级分段选中跟随本台主题色；`visitor/activities-tab.js:32`「去报名」已 `btn-accent` | 已消解 | 不属本轮 |
| C-06 | 已消解：`styles.css:2051-2052` 选中页签文字压深至 45%；`:3714` `badge--gold` 字色改为 amber-dark 70%＋黑 | 已消解 | 不属本轮 |
| C-07 | 已消解：`components/feedback/issue-dispatch-view.js:49-58` 已有 `renderTabHeader`＋`.card` 两卡承载，不再是裸容器 | 已消解 | 不属本轮 |
| C-08 | 仍存在：`styles.css:1410-1415`（accent 分段）、`styles.css:2049-2053`（页签 accent）、`entries/tabs/visitor/projects-tab.js:115`（内联 accent 胶囊）等多套选中语法并存 | 仍存在 | 不属本轮 |
| C-09 | 仍存在：`components/record/todo-list.js:124-139` 行尾「更多」；`entries/tabs/leader/write-tab.js:222` 每行「发布本组通知」 | 仍存在 | 不属本轮 |
| C-10 | 仍存在：`components/ui/relation-matrix.js:96-97` 列头仍 `max-w-[112px] truncate`＋仅 `title`；触屏不可区分 | 仍存在 | 不属本轮 |
| C-11 | 仍存在：`components/feedback/issue-dispatch-view.js:61` 仍向用户解释「本浏览器提交…换设备后无法回认」；思想汇报规则仍有同屏复述 | 仍存在 | 不属本轮 |
| C-12 | 已消解：`secretary/feedback-tab.js:23-27` 标题与「0 条」徽章已分列，h3 为纯文本，不再被徽章挤成两行 | 已消解 | 不属本轮 |
| C-13 | 仍存在：`entries/workspace/ws-org-commissioner-entry.js:42-46` 主 CTA 仍塞在页签行 `extraRightHtml`，内联样式＋`onmouseover` | 仍存在 | 不属本轮 |
| C-14 | 仍存在：`components/shell/header.js:259-262` 390px 短名仍取「前两字＋党支部」 | 仍存在 | 不属本轮 |
| C-15 | 仍存在：`disc/inspection-tab.js:88-101` 一屏仍叠三视图按钮＋导出／打印／交接＋说明；`visitor/projects-tab.js:127-129` 空侧已改卡但密度两极仍在 | 仍存在 | 不属本轮 |
| C-16 | 仍存在：`leader/attendance-tab.js:240-247` 分面仍有党小组／发展阶段／角色／在册四维，表格 `:254-263` 仅姓名／活动／状态／确认状态 | 仍存在 | 不属本轮 |
| C-17 | 仍存在：`today-tab.js:407-410` 分区仍叫「活动管理」，两个入口仍 `btn-ghost` | 仍存在 | 不属本轮 |
| C-18 | 仍存在：`governance/work-overview.js:539-546`「我已处理 0」仍渲染 `<details>` 空卡，无 chevron 提示 | 仍存在 | 不属本轮 |
| C-19 | 仍存在：`visitor/activities-tab.js:71` 行卡仍 `transition-all hover:shadow-sm` | 仍存在 | 第九轮 9B（Task 6.5） |
| C-20 | 仍存在：`capabilities/secretary-workspace.js:82,88` 分组与页签都叫「知情查看」 | 仍存在 | 不属本轮 |
| C-21 | 仍存在（已弱化）：分组胶囊已改 1px 竖线（`styles.css:2058-2066`），但单组（党委台）仍渲染分隔线，未按「单组不渲染」处理 | 仍存在 | 不属本轮 |
| C-22 | 仍存在：`secretary/feedback-tab.js:32-38` 草稿折叠条在 0 值时仍整块橙色渲染（warning 徽章 0） | 仍存在 | 不属本轮 |
| C-23 | 仍存在：`today-tab.js:141-142` 段头计数仍 `text-base`（16px）＋主题色，大于 14px 段标题 | 仍存在 | 不属本轮 |

### 4.4 第六轮前端 P3（21 条）

| 旧编号 | 当前 HEAD 是否仍存在（证据） | 状态 | 归属 |
|---|---|---|---|
| P3-01 | 仍存在：`secretary/group-progress-tab.js:406,441,443`「支书只读知情」「组员向组长汇报」「不代组长答复」均在 | 仍存在 | 不属本轮 |
| P3-02 | 仍存在：`governance/work-overview.js:986` 仍「活动详情 · 只读知情／专班详情 · 只读知情」 | 仍存在 | 不属本轮 |
| P3-03 | 仍存在：`entries/pages/settings-entry.js:1496` 仍「个人与支部设置集中在此页」 | 仍存在 | 不属本轮 |
| P3-04 | 仍存在：`org/roster-tab.js:187` 注释解释深链；`:217` 空态仍「点右上角…」 | 仍存在 | 不属本轮 |
| P3-05 | 仍存在：`org/member-flow-tab.js:241` 空态仍「点上方…录入」 | 仍存在 | 不属本轮 |
| P3-06 | 仍存在：`visitor/thought-report-tab.js:88` 仍「下一步：在上方提交第一篇」 | 仍存在 | 不属本轮 |
| P3-07 | 仍存在：`shell/header.js:280` 仍 `title="我的档案（自己看自己）"` | 仍存在 | 不属本轮 |
| P3-08 | 仍存在：`today-tab.js:409-410` 两个 `title` 仍解释实现路径与「日历仍显示全部活动」 | 仍存在 | 不属本轮 |
| P3-09 | 仍存在：`governance/workforce-duty-card.js:88` 仍 `title="对应工作页入口待建"` | 仍存在 | 不属本轮 |
| P3-10 | 仍存在：`governance/signup-panel.js:298` 仍 `title="作废（软 · 留痕）"` | 仍存在 | 不属本轮 |
| P3-11 | 仍存在：`secretary/todo-tab.js:227,241` 仍「材料闭环」＋流程 `title` | 仍存在 | 归第八轮（Task 2.1） |
| P3-12 | 仍存在：`entries/pages/messages-entry.js:84` placeholder 仍写「回信只你与对方可见」 | 仍存在 | 不属本轮 |
| P3-13 | 仍存在：`components/feedback/issue-form.js:41,46` placeholder 仍是写作指导 | 仍存在 | 不属本轮 |
| P3-14 | 仍存在：`org/taskforce-tab.js:816` 空态仍 37 字解释「这里为什么空」 | 仍存在 | 不属本轮 |
| P3-15 | 仍存在：`entries/pages/activity-entry.js:519,798` 仍写「登录并进入所属支部后可查看人员名单」 | 仍存在 | 不属本轮 |
| P3-16 | 仍存在：`core/session/pending-writes.js:8-33` 仍保留病灶／实测／根因长文（含批次 49、175 处、113 处） | 仍存在 | 不属本轮 |
| P3-17 | 仍存在：`components/ui/relation-matrix.js:1-14` 仍支书逐字引语＋批次沿革 | 仍存在 | 不属本轮 |
| P3-18 | 仍存在：`data/mock/attendance.js:82-94` 仍 9 行种子论证（为什么 9 月、att900 隔离段） | 仍存在 | 不属本轮 |
| P3-19 | 仍存在：`capabilities/prop-workspace.js:13,49,55,57,63` 仍夹「10 → 9」「9 → 8」「原反馈组并入」等沿革 | 仍存在 | 不属本轮 |
| P3-20 | 仍存在：`governance/query-view.js:56,187`「生成唯一 ID」「绑定事件」等低信息注释仍在 | 仍存在 | 不属本轮 |
| P3-21 | 仍存在：`docs/help.html:664` 仍保留「原句逐字保留在此」版本叙事注释 | 仍存在 | 不属本轮 |

### 4.5 第七轮数据生命周期 P3（23 条）

| 旧编号 | 当前 HEAD 是否仍存在（证据） | 状态 | 归属 |
|---|---|---|---|
| R7-05 | 仍存在：`governance/person-profile-sections.js:69,83,93` 同屏仍混用「未填写」与 `—` | 仍存在 | 不属本轮 |
| R7-06 | 仍存在：`data/mock/people.js:67` 党委组织员 `partyGroup:''`、`developStage:''`，页面仍渲染为「未分组／—」 | 仍存在 | 不属本轮 |
| R7-07 | 仍存在：`disc/attendance-tab.js:1316-1318` 学号／发展阶段／党小组空值仍显示 `—`，无「登记时未采集」标注 | 仍存在 | 不属本轮 |
| R7-08 | 仍存在：`org/member-flow-tab.js:256-257` 学号／届别空值仍 `—`，无快照语义与空列隐藏 | 仍存在 | 不属本轮 |
| R7-09 | 仍存在：`entries/pages/settings-entry.js:646` `h.by` 缺失仍显示 `—` | 仍存在 | 不属本轮 |
| R7-10 | 仍存在：`org/talent-tab.js:150` 学号空值仍 `—`，无「去档案补全」title | 仍存在 | 不属本轮 |
| R7-11 | 仍存在：`disc/attendance-tab.js:1307` `组长 X · 上传 Y` 缺失时仍 `—` | 仍存在 | 不属本轮 |
| R7-12 | 已消解：`entries/pages/person-entry.js:388` 组织事实入口 `focusFields` 已含 `enrollYear`（学号已按 R7-01 改只读，不再需要高亮） | 已消解 | 不属本轮 |
| R7-13 | 仍存在：`disc/inspection-tab.js:228` 记录人缺失仍 `—`，无「历史导入」标注 | 仍存在 | 不属本轮 |
| R7-18 | 仍存在：`server/routes/resources/signup-write-guard.js:7,66` 角色仍字面量 `['participant','organizer','deep']`／`['organizer','deep']` | 仍存在 | 第九轮 9A（角色集单一源，仅登记） |
| R7-21 | 仍存在：`core/domain/material-links.js:15,17` 仍手写 `SECRETARY_ROLES`／`LEADER_ROLES` 集合 | 仍存在 | 第九轮 9A（角色集单一源，仅登记） |
| R7-22 | 仍存在：`workflow/definitions.js:13` `WORKFLOW_ROLES` 仍手写五角色，未从 `ROLE_KEYS` 派生 | 仍存在 | 第九轮 9A（角色集单一源，仅登记） |
| R7-23 | 仍存在：`services/branch/workforce.js:242,284` `DUTY_DOMAIN` 仍与 `WORK_MAP_MODULES` 平行维护 | 仍存在 | 第九轮 9A（派生口径矩阵） |
| R7-24 | 仍存在：`services/governance/secretary-overview.js:253` 缺勤名单仍 `slice(0,5)`，第 6 人起不可下钻 | 仍存在 | 第九轮 9A（派生／下钻口径，仅登记） |
| R7-25 | 仍存在：`services/governance/today-summary.js:278` `_addDays(dateKey, 7)` 窗口仍写死 7 天 | 仍存在 | 第九轮 9A（参数口径，仅登记） |
| R7-26 | 仍存在：`disc/attendance-tab.js:530` `QUEUE_VISIBLE = 8` 仍为裸数字 | 仍存在 | 第九轮 9A（策略常量，仅登记） |
| R7-27 | 仍存在：`core/domain/function-catalog.js:55-60` 各台描述仍写死「12 tab／10 tab／8 tab…」 | 仍存在 | 归第八轮（Task 2.5） |
| R7-28 | 仍存在：`core/domain/work-map.js:4` 注释仍「11 项平铺放行」；`data/mock/branches.js` 同类计数注释未清 | 仍存在 | 归第八轮（Task 2.5 同批） |
| R7-31 | 仍存在：`entries/pages/login-entry.js:60` 仍有「党小组副组长」演示身份；`data/mock/people.js` 全仓无 `deputy-leader` 成员（0 命中） | 仍存在 | 不属本轮 |
| R7-32 | 仍存在：`data/mock/notices.js:14-108` 种子仍带全局 `read: true/false` | 仍存在 | 不属本轮 |
| R7-34 | 仍存在：`data/mock/prop.js:36-43` 宣传任务 `source` 仍是自由文本「支部委员会／副支书／组织委员」 | 仍存在 | 不属本轮 |
| R7-35 | 仍存在：`data/mock/taskforces.js:15,58,81,99,116,134,149,165` `manager` 仍一律写同一学号；`branches.secretaryId` 同类 | 仍存在 | 不属本轮 |
| R7-36 | 仍存在：`data/mock/seed.js:116` 补课种子截止仍 `2026-09-17`、状态仍 `pending`（已逾期 35 天） | 仍存在 | 不属本轮 |

### 4.6 乙部登记项（8 条）

| 旧编号 | 当前 HEAD 是否仍存在（证据） | 状态 | 归属 |
|---|---|---|---|
| B-500-1 | 仍存在：其覆盖的 R5 P2/P3 多人多面未清（空态 `emptyMessage` 65 处、toast 反馈 `utils.js:87-98`、行内动作 `todo-list.js:124-139`）；本轮 Task 6 只承接其中视觉 3 条 | 仍存在 | 第九轮 9B（Task 6 选做与其重叠；其余仍留 B-500-1） |
| B-500-2 | 仍存在：R5-C 的 C-08／C-10／C-11／C-13～C-23 均在（见 4.3） | 仍存在 | 不属本轮 |
| B-500-5 | 仍存在：宽表 P2 未做（`.ctx/ENGINEERING_ASSESSMENT.md:265` 记「✅ P1；后续 P2」；动态列／党委目录／个人档案子表未落） | 仍存在 | 第九轮 9A（宽表拆分的 schema 触发条件在 Task 3.2 评估） |
| B-500-6 | 已消解：`server/routes/resources/semantic-routes.js:252` 已有 `POST /branches/:id/appointments` 事务端点；全仓 `POST /appointmentRecords` 0 命中；`ENGINEERING_ASSESSMENT.md:263` 记「任命事务化 ✅ 批次 500」 | 已消解 | 不属本轮 |
| B-500-7 | 仍存在：待办派生仍在客户端（`services/governance/todo.js` 的实时派生组 `:177,263,271`），服务端 Plan B 未落；`ENGINEERING_ASSESSMENT.md` 记「后续」 | 仍存在 | 不属本轮 |
| B-502-3 | 仍存在：R6 P3 21 条全部在（见 4.4），其中 1 条（P3-11）本轮顺手清 | 仍存在 | 不属本轮 |
| B-502-4 | 仍存在：R7 P3 22 条仍在（见 4.5），其中 2 条（R7-27/28）本轮顺手清 | 仍存在 | 不属本轮 |
| B-502-6 | 仍存在：`disc/makeup-tab.js:94` 仍写「7 日内补课（T+7）」；`entries/pages/settings-entry.js:1283` 仍「默认 N 天（T+7）」硬附 | 仍存在 | 不属本轮 |

## 五、对主代理的提示

1. **已裁不做只有 1 条**：`L-A07` 六台 72rem＋党委 80rem 的宽度差，已在六份工作台 HTML 里注明「宽表例外，本批不改宽度」。第八/九轮不要再把它当新缺陷重开；若要改，须先推翻这条登记。
2. **第八轮实际可接的旧账只有 5 条**：`L-A12`（活动详情下一步动作行）、`L-C10`（材料闭环文案）、`P3-11`（待办页「材料闭环」链接）、`R7-27`／`R7-28`（页签计数与注释计数）。其余 Task 2 条目是新发现或 Task 1 实测产物，不要误挂旧编号。
3. **第九轮 9B 可接的旧账 3 条**：`L-B07`（名册字段级错误）、`F-21`（动作族／悬停漂移）、`C-19`（`transition-all`）；再加 `B-500-1` 的视觉部分。Task 6 的其余 5 条没有旧编号对应，按新条目编号。
4. **第九轮 9A 可接的旧账 8 条**：角色集三处（`R7-18/21/22`）、`DUTY_DOMAIN`（`R7-23`）、缺勤下钻（`R7-24`）、7 天窗口（`R7-25`）、队列 8 条（`R7-26`）、宽表 P2（`B-500-5`）。这些只进 Task 3 的矩阵登记，不在 Task 4 实施，除非支书另行点名。
5. **不要重开已消解项**：Round 2 的 22 条、R5 的 7 条、R7-12、B-500-6 均已在本轮回读代码确认；其中 R5 的页签分隔（C-01）、金色对比度（C-06）、二级分段选中色（C-05）、表格窄屏卡式（C-03）是批次 502 前后的既有修复，重审时以当前实现为准。

## 六、边界

- 本报告只读审计与对账，未改产品代码、测试或其它文档；唯一同批文字改动是 `CLAUDE.md` 乙部 `B-502-1` 的三成本措辞改准（见下）。
- 行号以 2026-10-22 当前工作区实测为准；`docs/src/data/mock-adapter.js`、`server/routes/resources/index.js` 等仍在改造中的文件，若后续再改，以文件内同义代码为准。
- 对比度类判断沿用旧报告的静态推算（未逐点取色器复验）；本报告只判「同色值是否仍在」，不重算数值。
- 未做 1440／390 真机复测的项（如 F-07 页签溢出）已在该行注明「未复测」。

## 七、同批文字改准

`CLAUDE.md` 乙部 `B-502-1` 原文把最小三成本写成「学习成本 / 使用成本 / 维护成本」；本轮按总纲 H10、`REVIEW_QUEUE 附录⑤` 与 `DESIGN_METHODOLOGY` 的权威口径改为「**信息成本 / 操作成本 / 适应学习成本**」，并注明维护成本属工程维度、归 `ENGINEERING_ASSESSMENT §2.4`。其余文字未动。


---

## 原文件：2026-10/2026-10-AUDIT_R8_THREE_COSTS.md

# R8 真机三段实测：支书建活动 / 纪检确认考勤

> 目的：用自托管真机读数回答 Task 1 的三个问题——**信息成本**（要不要读说明才知道能不能做）、**操作成本**（点击 / 跳转）、**适应学习成本**（要不要先学会一套隐式规则）。本轮只测 2 个高频任务，不做 62 tab 全量。

## 一、覆盖范围与运行环境

| 项 | 取值 |
|---|---|
| 应用 | `createApp({ dbPath: ':memory:' })` + `seedDatabase` + `app.listen(0)` 自托管 |
| 浏览器 | Playwright 1.60.0 · headless Chromium · 视口 1440×1000 |
| 开关 | `DISABLE_PASSWORD_CHECK=1`、`DEMO_READONLY=0` |
| 数据形态 | `getRuntimeMode().source === 'api'`（两任务均在 API 形态下完成，写入进内存 SQLite） |
| 前端版本 | 模块戳 `?v=20261022c`（当前工作区） |
| 代码状态 | 工作区存在并行未提交改动（R9 Task 4 等）；已核对：考勤写门相关代码（`attendanceWriteDeny` / 快照 `recordedBy` 门 / `saveAttendanceRecords`）与 `HEAD` 一致，未被这些改动触及 |
| 服务端 schema | v10 |
| 种子规模 | activities 35 条 · attendances 152 条 · 纪检待确认 15 条（请假 10 / 缺勤 5，全部超期） |
| 账号 A | `2300010001` 储子禾 · `secretary`（支书） |
| 账号 B | `2400012354` 董建军 · `disc-commissioner`（纪检委员） |
| 口令 | `123456` |

**计数口径**

- **点击**＝用户主动点击（含 tab 钮、按钮、复选框）；打字 / 选择下拉不计点击。
- **跳转**分两列记：**页**＝整页 URL 导航（`framenavigated`）；**签**＝工作台内 SPA tab 切换。
- 登录（提交 1 次点击 + 1 次页跳转）单列，不计入「进入工作台后」的任务成本；刷新回看也不计入任务成本，单列。
- 目标行的滚动不算点击；展开队列、勾选、确认算点击。

**边界**：本轮只测桌面 1440 鼠标路径；窄屏、纯键盘、多用户并发、版本冲突均未测（见 §六）。

## 二、读数表

### A. 支书建一场活动（三会一课 · 支部党员大会）

| # | 步骤 | 点击 | 跳转（页/签） | 观察 |
|---|---|---:|---|---|
| 0 | 登录页填学号 / 口令 → 提交 | 1 | 1 / 0 | 落到 `workspace/secretary.html`；默认落点「今天」 |
| 1 | 点 Tab「活动管理」 | 1 | 0 / 1 | 页内 H2 与页签同名「活动管理」；描述句「活动日历、党小组活动与活动查询。」；「写入活动」按钮首屏可见；**无权限提示、无 403** |
| 2 | 点「写入活动」 | 1 | 0 / 0 | 就地展开写入面板（页跳 0）；步骤条「① 选模板 › ② 填表单」 |
| 3 | 选模板「三会一课 · 支部党员大会」 | 1 | 0 / 0 | 一个按钮直达表单；活动名称 / 日期 / 地点均有 `<label for>` |
| 4 | 填活动名称、地点 | 0 | 0 / 0 | 输入不计点击 |
| 5 | 点「创建活动」 | 1 | 0 / 0 | 先弹本位 nudge：标题「本步一般由党小组组长写入」；正文说明支书/副支书可写但一般不由其代办，并追加「尚未指定组织者」一段 |
| 6 | 点「仍由我继续」 | 1 | 0 / 0 | toast「✓活动写入成功，已生成 9 项后续待办」；日历 `2026-10` 当场出现该活动 |
| **任务小计** | 进入工作台 → 创建完成 | **5** | **0 / 1** | 与 `click-cost::C1` 的 ≤6 口径一致（含登录 1 次为 6 次） |
| 7 | （回看）整页刷新 → 点 Tab「活动管理」 | 1 | 1 / 1 | 刷新后仍在 `2026-10` 日历看到同一活动；服务端真值见下 |

**落库与回看**

- 服务端内存库真值：`act-9a14bb90` · title `R8支书实测-95954` · `status=draft` · `date=2026-10-22` · `createdBy=2300010001` · `scenarioId=branch-party-meeting`。
- 整页刷新后日历仍可见 ⇒ **落库 + 列表回看成立**。
- HTTP 4xx/5xx：0；未捕获脚本错误：0。

**理解权限**

- 不读页头说明也能开始：入口按钮可见、可点，**没有 403 / 无权限提示**。
- 但页头描述**不说明「谁能写」**；角色约束直到提交时才由 nudge 给出（「一般由党小组组长写入……支书 / 副支书也可以写入，但一般不由其代办」）。也就是说，**越位风险靠提交时的一窗说明兜底，不靠入口处的权限说明**。

### B. 纪检确认一条考勤（当前零覆盖路径）

| # | 步骤 | 点击 | 跳转（页/签） | 观察 |
|---|---|---:|---|---|
| 0 | 登录页填学号 / 口令 → 提交 | 1 | 1 / 0 | 落到 `workspace/disc.html`；默认落点「今天」（真机读到的激活签＝今天） |
| 1 | 点 Tab「待办」 | 1 | 0 / 1 | 组行「考勤待确认 · 考勤纪律 · 15 条」；行尾按钮「去考勤管理」；详情面板同一动作叫「去处理」 |
| 2 | 点「去考勤管理」 | 1 | 0 / 1 | **URL 不变**（仍是 `disc.html`），只是 SPA 切到「考勤管理」；落地后**无勾选、无高亮** |
| 3 | 队列首屏：15 条只露 8 条，目标行不在首屏 | 0 | 0 / 0 | 目标 `att100`（郭子睿 · 8月支委会 · 请假 · 超期）；首屏 8 条中无此行 |
| 4 | 点「展开全部（15 条）」 | 1 | 0 / 0 | 目标行出现；需按「姓名 + 活动 + 状态」人工比对定位 |
| 5 | 勾选目标行复选框 | 1 | 0 / 0 | 汇总条变「已勾选 1 / 15 条」；确认按钮变「一次确认所选（1）」 |
| 6 | 点「一次确认所选（1）」 | 1 | 0 / 0 | toast 先「保存中…」，随后「未保存成功，请稍后重试」；**当场队列从 15 降到 14、目标行消失** |
| **任务小计** | 进入工作台 → 点确认 | **5** | **0 / 2** | 找入口 2 次点击（待办 tab + 去考勤管理）；完成确认 3 次点击（展开 + 勾选 + 一次确认） |
| 7 | （回看）整页刷新 → 待办 tab → 考勤管理 tab → 展开 | 3 | 1 / 2 | 待办回到「15 条」；队列回到「请假 10 / 缺勤 5 / 超期 15」；`att100` 重新出现 |

**是否带 id / 是否需二次定位（必答）**

- **不带 id**。待办组行 DOM 只有 `data-group-key="disc-commissioner:attendance-confirm"`，无 `att*` 记录 id、无 `href`；`items[]` 里虽有记录 id，但跳转处理只做 `btn.click()` 切 tab + toast，见 `docs/src/entries/tabs/disc/todo-tab.js:74-97`。
- **需要二次定位**。落地后 `checked=0`、命中高亮行 `[]`、首屏只有 8 条；目标 `att100` 是第 9 条，必须「展开全部 → 按姓名/活动/状态找到行 → 勾选」。若目标在 15 条第 9 条以后，定位成本随条数线性增加。
- 待办组本身只显示「15 条」，**不显示是哪几条**；详情面板也只给流程说明「考勤上传 → 纪检确认 → 考勤明细」和「去处理」，用户无法在待办页预知要确认谁。

**落库与回看**

- 服务端真值：`att100` 的 `recordedBy` **仍为 `null`**。
- HTTP 错误：`POST /api/v1/snapshot` → **403**，响应体 `{"error":"无权限：考勤记录人留痕不可通过快照修改"}`。
- 当场界面是**乐观更新**：队列降到 14、行消失；刷新后回滚到 15、行重现 ⇒ **未落库，回看失败**。
- 补充静态复算（同一服务端函数，非真机）：对该账号的 15 条待确认记录逐条调用 `attendanceWriteDeny`，**0 条允许写入**，全部返回「无权限：当前账号不能为该支部或活动登记此人员考勤」。即：即便绕过快照门改走 `PATCH /api/v1/attendances/:id`，这 15 条也没有一条能通过上传位校验。

**理解权限**

- 页头只写「待确认考勤、出勤申诉与考勤数据查看。」，**不说明谁能确认**；队列说明只讲「打包确认：先勾选……再一次确认」，也不讲权限边界。
- 读页面不报 403；**点确认后才失败**，且 UI 把 403 折叠成「未保存成功，请稍后重试」——用户无法从界面知道是权限问题、该找谁、下一步做什么。

## 三、与 Round 2 静态结论的差异

> 对账表已把 Round 2 的 36 条逐条判过「已消解 / 仍存在」。本节只记**真机读数改变或补强了静态判断**的部分，不重开已消解项。

1. **L-B11 被真机推翻（已消解项复核通过）**：静态结论是「考勤队列复选框全部同名」。真机读到首屏 8 个复选框的 `aria-label` 全部带对象名，例如「梁凯文 · 7月党小组会 · 请假」「宋佳宁 · 7月党小组会 · 请假」，8/8 有名。与对账表记 `attendance-tab.js:586` 已消解一致。
2. **L-B08 被真机确认并扩展**：静态只列「chip / 矩阵翻页 / 成员台翻页 / 滞留补录」会丢焦点。真机新增三处：从待办跳到考勤页后 `document.activeElement`＝`BODY`；点「展开全部」重绘后＝`BODY`；确认重绘后＝`BODY`。勾选复选框那一瞬焦点在 `INPUT`，下一次整块重绘即丢失。
3. **L-C06 被真机确认（叫法比静态记录更多）**：静态说「同一批量确认动作三种叫法」。真机同屏见到「打包确认」（卡片说明）与「一次确认所选」（按钮）；跨页还见到待办详情「去处理」、待办行「去考勤管理」。同一件事实际有四种说法。
4. **L-A04 的边界被真机改写**：静态原例「工作概况 H2 写全局概况」已被对账判消解；但真机显示**页内 H2 与页签完全同名**仍然存在（支书页 H2＝「活动管理」，纪检页 H2＝「考勤管理」），且描述句没有承担新的权限或动作信息。即：错配没了，重复还在。
5. **Round 2 未覆盖「写链落库」这一层，真机推翻了「按钮可点＝事情可办」的隐含假设**：静态审查看到「一次确认所选」按钮存在即视为闭环；真机点下去 403。问题不在按钮渲染，而在客户端 `saveAttendanceRecords → persist → POST /snapshot`（`docs/src/services/activity/attendance.js:44-48`）与服务端快照门 `workgroup-routes.js:393`「考勤记录人留痕不可通过快照修改」冲突。
6. **L-C03 的原判断已被现状推翻（对账记已消解，真机复核一致）**：静态说「本位 nudge 一律说『写入』」。真机 nudge 标题是「本步一般由党小组组长写入」，正文按场景说明「支书 / 副支书也可以写入，但一般不由其代办」，并追加「尚未指定组织者」一段，语义贴合当前动作。

## 四、成本判定

### 信息成本

- **A 支书建活动：中等偏低。** 入口、模板、必填项都能在首屏看懂；但页头不说明「谁该写」，真正的角色规则要到提交时才以两段式 nudge 出现，用户必须先接受一次「这是例外代办」的解释。
- **B 纪检确认考勤：高。** 待办只给「15 条」不给对象，页面不给目标 id，队列只给三个互相重叠的汇总数（请假 10 / 缺勤 5 / 超期 15，相加会大于总数），确认失败后又只说「未保存成功」——用户既不知道要确认谁，也不知道为什么没成。

### 操作成本

- **A：可接受。** 进入工作台后 **5 次点击 / 0 次页跳 / 1 次 tab 切换**，与既有 ≤6 基线一致；创建后面板不跳页、日历当场回显。
- **B：表面可接受，实际不可完成。** **5 次点击 / 0 次页跳 / 2 次 tab 切换**，其中 1 次点击用于「展开全部」、1 次用于人工定位后的勾选；即便不算失败重试，已比 A 多一层定位成本；失败后刷新回滚，等于全部点击白费。

### 适应学习成本

- **A：低—中。** 需要学会两件事：写入面板是「① 选模板 → ② 填表单」的两步；「仍由我继续」是例外代办而非授权变更。nudge 文案已解释后者，学习成本可控。
- **B：高。** 需要先学会「打包确认」模型（先勾选、再一次确认）、再学会「去考勤管理」不携带目标、最后还要靠开发者工具或反复试错才知道失败原因是权限门。对普通纪检委员，这条路径目前**不可自学**。

## 五、本轮建议修

### P1（建议纳入本轮；均不改 schema）

1. **考勤确认改走语义写口，不走整表快照。** 客户端 `_confirmAttendanceBatch`（`docs/src/entries/tabs/disc/attendance-tab.js:658-682`）经 `saveAttendanceRecords`（`docs/src/services/activity/attendance.js:44-48`）触发全量 `POST /api/v1/snapshot`；服务端 `workgroup-routes.js:388-405` 对任何 `recordedBy` 变化一律 403（`:393`）。建议：确认动作逐条走 `PATCH /api/v1/attendances/:id`，或在服务端新增 confirm 语义端点；快照门保留「不可改写他人留痕」的原意，但要为「本人把 `null` 确认成本人」开一条受控路径。
2. **确认权限与上传权限分开。** `attendanceWriteDeny`（`workgroup-routes.js:291-297`）目前把「确认」当作「登记考勤」，要求 `attendanceOperationAllowed`；实测该账号对 15 条待确认记录 **0 条可写**。建议：确认只校验「本人是该场应确认角色 + 原 `recordedBy` 为空 + 新值等于本人」，不要求上传位；否则队列里的记录必须是本人可上传位产生的。
3. **待办跳转带目标 id 并落在确认位。** `attendance-confirm` 的 `items[]` 已有记录 id（`disc/todo-tab.js:44`），但 `_handleTodoAction`（`:74-97`）只切 tab。建议按 Task 2.2 的口径传入 `recordId/focusActivityId`，落页后调用已有的 `focusAttendanceRecord`（`attendance-tab.js:763-765`）展开、勾选、滚动高亮；未命中再 toast。当前真机证据：跳转后 `checked=0`、高亮行 `[]`、URL 无参数。
4. **队列按「本人可操作」过滤或标注。** 若短期不能改权限模型，至少让队列只列本人可确认的记录，或在不可确认行上明确标注「非本人上传位 / 无确认权限」并给去向；否则 15 条全部可点、全部失败，是最坏的误导。

### P2

5. **失败提示说人话。** 403 不应折叠成「未保存成功，请稍后重试」。建议复用 `describeWriteError`（`core/base/utils.js:38-59`）区分权限 / 网络 / 版本冲突，并在队列原位给 `role="alert"` 与下一步（找谁、能否打回）；同时确认失败时**立即回滚乐观更新**，不要等刷新才回滚。
6. **统一命名。** 同一动作收敛为一个词：待办行「去考勤管理」/ 详情「去处理」/ 队列「打包确认」/ 按钮「一次确认所选」；活动侧「写入活动」入口与表单按钮「创建活动」也应收敛（Task 2.6 已列）。命名不统一会直接抬高 B 的学习成本。
7. **页内 H2 与页签同名。** 「活动管理」「考勤管理」两页的 H2 目前只是页签名的重复，描述句也不承担权限或动作信息。建议页内标题只在提供新信息时出现（Task 2.7 的「下一步」动作行是更好的承载位）。

## 六、证据不足、需补测

1. **B 的成功路径无法在当前种子下验证**：15 条待确认记录全部属于党小组会 / 支委会 / 主题党日，而制度上纪检的考勤上传位只在「支部党员大会 / 党课」（`policy-defaults.js:78-82`）。修复写门后，需要补一条**支部党员大会或党课**的待确认异常种子，才能验证「确认 → 落库 → 刷新可见」的正向闭环。本轮只能如实登记失败读数，不能编造成功。
2. **窄屏未测**：390px 下待办「选中即详情」、队列展开、确认按钮是否可达，本轮未覆盖。
3. **纯键盘未测**：Tab 到队列行、空格勾选、确认后焦点去处；本轮只测鼠标，焦点读数来自鼠标点击后的 `activeElement`。
4. **A 的后续链路未测**：toast 称「已生成 9 项后续待办」，本轮只验证活动本体落库，未逐条核对 9 项待办是否全部落库、刷新后是否可见。
5. **A 的取消路径未测**：nudge 点「取消」后表单是否完整保留、能否改由组长写入，未测。
6. **多用户并发 / 版本冲突未测**：本轮单账号串行；`POST /snapshot` 的 409 版本冲突路径未覆盖。
7. **视觉与对比度未测**：本轮不涉及颜色、字号、焦点环的量化。

## 七、证据与边界

- 探针脚本、日志、截图均放在 `%TEMP%\gsm-r8-probe\`，**未进仓**；本报告是唯一写入仓库的文件。
- 截图：`A1-calendar.png`、`A2-nudge.png`、`A3-after-create.png`、`A4-after-reload.png`、`B1-todo.png`、`B2-attendance.png`、`B3-selected.png`、`B4-confirmed.png`、`B5-after-reload.png`（临时目录，随探针删除）。
- 未修改任何业务代码、种子、测试或配置。
- 真机读数以 API 形态为准；mock 形态的 localStorage 读数不在本报告口径内。


---

## 原文件：2026-10/2026-10-AUDIT_R9_DATA_STRUCTURE.md

# 数据结构与派生口径审查（第九轮 9A）

> **审查性质**：只读诊断。除本报告外，未新增或修改任何产品代码、测试、schema、种子；未运行改数据的命令，未提交。
> **审查基线**：`git HEAD = be631dd1b`（审查开始时工作区干净）。**审查期间检测到 Task 4 修复草稿正被并行写入工作区（未提交）**：`docs/src/data/activity-workgroup-sync.js`（新）、`mock-adapter.js`、`services/core/mock.js`、`services/activity/taskforce.js`、`services/activity/signup.js`、`data-adapter.js`、`components/dashboard/taskforce-list.js`、`server/routes/resources/index.js`、`server/routes/resources/workgroup-routes.js`、`data/seed-manifest.js`、`CLAUDE.md`、`server/test/seed-drift.test.mjs`。本报告行号仍按 **HEAD** 取证（审查开始时与 HEAD 一致）；§四 每条另注「工作区草稿状态」，避免把未提交修复当成已收口，也避免重复开单。
> **范围**：`docs/src/core/domain/**`、`docs/src/services/**`、`docs/src/data/**`、`docs/src/entries/**`、`docs/src/components/**`、`server/**`（`db.js` / `routes` / `seed*.js`），排除 `node_modules` 与 `server/test`（仅作守卫名录引用）。
> **行号基准**：2026-10-22 当前 HEAD（`be631dd1b`，批次 502 之后）。所有 `文件:行号` 均为本轮逐条 Read/Grep 结果。
> **方法**：先读 R7 数据审查与 R3 全栈审查建立「已消解 / 仍存在」基线 → 对每条旧结论回读当前 HEAD → 以「同一业务事实只有一个权威源」为判据，沿写口→存储→读口→权限门→支部归属五段核对 → 对 10 个实体做 typedef / DATA_MODEL / mock 种子 / server 表与迁移 / 前端读链五层抽查 → 只列仍存在项，已修项标已消解、不重复建议。

## 〇、结论摘要

- **P1 级不一致 5 条**（均为 HEAD 基线结论，见 §四；其中 3 条工作区已有未提交修复草稿）：
  1. 活动归档后工作组仍为 `active`，成员 / 授权 / 任务 / 产出仍可写（工作区草稿已同步）；
  2. 专班成员移出会连同 `taskforces.members[].contributions` 整段丢失（工作区仅修了「加成员保留」，**移出仍丢**）；
  3. 专班报名审核只写 `taskforces.members`，不写 `workgroup_members`（工作区草稿已改走主源）；
  4. Todo 在模型层没有 `branchId`，写口靠服务端临时补、mock 不补、读口回落 `br-b1`（工作区未动）；
  5. `workgroup_tasks` / `workgroup_outputs` 不在 `init()` 拉取集合内，首屏恒为 0（工作区草稿已补装载与「加载中」）。
- **结构性问题不在本轮修**：Todo `branchId` v11、列表分页与真实列索引、JSON 宽表拆分——只出方案（§五），全部标注「本轮不实施」。
- **R7 已修项**：R7-01 / 03 / 14 / 16 / 17 / 19 / 20 / 29 在当前 HEAD 已消解，本报告不复述、不建议。
- **一致性较好的面**：账号重命名（学号即主键）读写同源；通知已读逐人 `reads[]` 且快照写门只允许追加本人；考勤「冻结应到 ∪ 实际到场」分母口径已统一。

---

## 一、权威源 / 派生口径矩阵（16 个业务事实）

> 列口径：**写口**给「函数/路由 ＋ 文件:行号」；**读口**给主要消费点；**派生 or 存储** 指该事实是落库真值、还是每次现算；**跨支部归属** 指 `branchId` 从哪里来（含回落规则）；**现有守卫** 指当前已存在的测试/迁移/写门。

| 事实 | 权威表与字段 | 写口（函数/路由，文件:行号） | 读口 | 派生 or 存储 | 跨支部归属（branchId 来源） | 权限门 | 现有守卫 |
|---|---|---|---|---|---|---|---|
| M1 活动主体与组织落点 | `activities` 行：`status / organizingScope / hostGroupId / recruitmentScope / crossGroupCoordinatorId / branchId`（`domain.js:22-46`；`db.js:13-14,67`） | `POST /activities`（`server/routes/resources/index.js:237,326-335,352-354`）；`createActivityWorkgroup`（`workgroup-routes.js:445-486`）；mock `MockAdapter.activities.create`（`mock-adapter.js:902-985`）；v8/v10 迁移（`db.js:407-461,476-593`） | `services/activity/activity.js:15-24`；活动详情 `entries/pages/activity-entry.js:251,720`；支部解析 `branch-scope.js:103-115` | 存储（读侧 `normalizeOrganizingScope` 归一，`constants.js`） | 创建时取 `req.actor.branchId` 或行内 `branchId`（`index.js:327`）；创建后不可改（`index.js:589-591`）；历史缺字段回落 `DEFAULT_BRANCH_ID`（`branch-scope.js:43-45`） | `activityCreationDeny`（`workgroup-routes.js:201-228`）；`_assertActivityWrite`（`gates.js:133-139`）；`activityOperationAllowed`（`workgroup-routes.js:254-262`） | `activity-creation-transaction` / `activity-party-group-assignment` / `branch-id-literal-guard` / `mock-multi-branch` |
| M2 活动 ↔ 工作组镜像 | 双写：`activities.name/status/organizingScope/hostGroupId/recruitmentScope` ↔ `workgroups.name/status/organizingScope/hostGroupId/recruitmentScope/crossGroupCoordinatorId`（`domain.js:63-76`；DATA_MODEL §2.3.1 `DATA_MODEL.md:264`） | 建：`createActivityWorkgroup`（`workgroup-routes.js:445-486`）与 `mock-adapter.js:955-964`；改：仅「历史待补承办组」回写落点（`index.js:596-611`）；删：级联（`index.js:1379-1392`、`mock-adapter.js:1029-1038`）；**归档无同步**（`index.js:781-799`、`services/core/mock.js:262-289`） | `activity-entry.js:251,720`；`components/record/taskforce-view.js:188`；`taskforce-list.js:149`；权限读 `services/core/auth.js:612` | 存储 + 复制（镜像） | `workgroups.branchId` 随 `activity.branchId`（`workgroup-routes.js:448`） | 工作组写门只看 `workgroup.status`（`workgroup-routes.js:44-54`），**不读活动 archived** | 仅 `activity-creation-transaction` 断言「建活动即建组」；无「归档同步」断言 |
| M3 活动工作组成员 | **名义主源** `workgroup_members`（DATA_MODEL 明示 `DATA_MODEL.md:265,298`）；**运行镜像** `activities.assignments`（`DATA_MODEL.md:67,296`） | 语义端点 `PUT/POST/DELETE /workgroups/:id/members`（`workgroup-routes.js:556-706,707-761,762-797`）；建活动时 `validAssignments` + `createActivityWorkgroup`（`workgroup-routes.js:416-443,469`）；报名通过活动侧经 `syncProjectRoles`（`services/activity/signup.js:177-186` → `services/core/auth.js:733-802`） | `workgroup-routes.js:547-555`（GET 成员）；`auth.js:612`；活动详情读 `activities.assignments` | 存储（主源）+ 镜像 | `workgroup_members.branchId = workgroup.branchId`（`workgroup-routes.js:655`）；成员本人须同支部（`:582`） | `canManageWorkgroup`（`workgroup-routes.js:189-199`）；`hasWorkgroupPermission`（`:181-187`）；`sendWorkgroupWriteDeny`（`:49-54`） | `workgroup-member-semantics` / `workgroup-api` / `workgroup-member-grant-revoke` |
| M4 工作组任务与产出 | `workgroup_tasks` / `workgroup_outputs`（DATA_MODEL §2.3.1 `DATA_MODEL.md:267-268`）；`db.js:180-182`（v3 建表） | `POST/PATCH /workgroups/:id/tasks`（`workgroup-routes.js:911-943,944-969`）；`POST /workgroups/:id/outputs`（`:979-1013`）；mock `mock-adapter.js:2612-2636,2638-2663` | `taskforce-list.js:83`；`activity-entry.js:759-760`；`services/activity/taskforce.js:43-45,254-282`；首页 `components/dashboard/taskforce-list.js:149` | 存储 | `branchId: workgroup.branchId`（`workgroup-routes.js:935,1006`） | `canManageWorkgroup` / `workgroup.members.manage` / `task.manage` / `output.submit`（`workgroup-routes.js:914,952,982`）；`sendWorkgroupWriteDeny` | `workgroup-api`；**无「首屏装载」断言**（见 §四 P1-5） |
| M5 工作组授权 | `workgroup_grants`（`domain.js:212-224`；`DATA_MODEL.md:266`） | `PUT /workgroups/:id/members` 内重建（`workgroup-routes.js:663-690`）；`POST /grants`、`POST /grants/:id/revoke`（`:862-900`） | `services/core/auth.js:781-789`（权限判定）；`workgroup-routes.js:181-187` | 存储（独立授权，不并入成员） | `workgroup_grants.branchId = workgroup.branchId`（`workgroup-routes.js:685`） | `canManageWorkgroup`（`workgroup-routes.js:862,894`） | `workgroup-member-grant-revoke` / `permission-gate` |
| M6 专班主体、成员与贡献 | `taskforces`（`domain.js:48-60`；DATA_MODEL §2.3 `DATA_MODEL.md:239-258`）；成员/贡献仅存 `taskforces.members[].contributions`（`DATA_MODEL.md:297`）；`workgroup_members` 为并行主源但贡献无对应字段 | 创建 `POST /taskforces`（`index.js:336-341,355-357`）+ `createTaskforceWorkgroup`（`workgroup-routes.js:488-518`）；报名审核 `signup.js:187-192` → `taskforce.js:377-382`（**只写 members**）；贡献 `taskforce.js:396-416`；核验 `taskforce.js:594-605` | `taskforce.js:418`；`components/record/taskforce-view.js:188`；`entries/tabs/org/taskforce-tab.js` | 存储（`members/contributions` 是唯一落点） | 建时 `req.actor.branchId`（`index.js:337`），mock 缺省 `DEFAULT_BRANCH_ID`（`taskforce.js:169`） | `POST /taskforces` 走活动写门同族 `writeAuth`（`index.js:237`）+ `createTaskforceWorkgroup` 同支部校验；贡献校验成员身份（`taskforce.js:402-403`） | `taskforce-lifecycle` / `cross-group-recruitment` / `workgroup-member-semantics` |
| M7 考勤事实 | `attendances`（`(activityId, personId)` 唯一，`domain.js:226-237`；`DATA_MODEL.md:327-346`） | `saveAttendanceRecords`（`services/activity/attendance.js:44-48`）；`upsertMeetingAttendance`（`:182`）；`appendAttendanceRecords`（`:234`）；服务端 `POST/PATCH /attendances`（`index.js:237,561-576`） | `loadActiveAttendanceRecords`（`attendance.js:34`）；汇总 `:598-750`；纪检矩阵 `entries/tabs/disc/attendance-tab.js` | 存储（`overdue` 仍为存值快照，见 §三-⑦） | 服务端建行时补 `branchId = actor.branchId`（`index.js:342`）；种子无该字段 → 读侧经 `activityId` 反查（`branch-scope.js:111-115`） | `attendanceOperationAllowed`（`workgroup-routes.js:264-289`）；`attendanceWriteDeny`（`:291-298`）；前端 `canUploadAttendance`（`attendance.js:132-158`） | `attendance-batch` / `meeting-attendance-rules` / `attendance-matrix-model` |
| M8 应到名单（三种形态） | ① 现算：`getMeetingRosterIds`（`services/member/roster.js:144-157`，读 `users` 阶段/组/在册）；② 冻结快照：`attendance_rosters.personIds[]`（`DATA_MODEL.md:346`；`db.js:180-181`）；③ 表决快照：`activities.voteConfig.voterIds[]`（`DATA_MODEL.md:71`） | ② `freezeExpectedRosterForActivity`（`attendance.js:70-85`），调用点 `disc/attendance-tab.js:393`、`leader/attendance-tab.js:469`；`PUT /activities/:id/expected-roster`（`workgroup-routes.js:1091-1124`）；③ 创建活动时 `resolveVoterIds`（`vote-config.js:55`） | ② `attendance.js:40-42,598-750`；`attendance-matrix.js:6-16`；③ `vote-config.js:109-115`；`committee.js:97-106` | ① 派生；②③ 存储（创建/首次录入时固化） | ② `attendance_rosters.branchId = activity.branchId`（`workgroup-routes.js:1118`）；③ 随活动 | ② `canFreeze` = 支委 ∪ `attendanceOperationAllowed`（`workgroup-routes.js:1099-1101`）；③ 表决名单门（`committee.js:107-109`） | `attendance-roster-union` / `signup-onsite-roster` / `roster.test` |
| M9 考察 | `inspections`（`domain.js:374-389`；DATA_MODEL §2.5.1 `DATA_MODEL.md:368-390`） | `saveInspectionRecords`（`inspection.js:45`）；上传门 `canUploadInspection`（`:121-131`）；确认 `confirmInspectionRecord`（`:204`）；服务端 `POST/PATCH /inspections`（`index.js:343-344,385-389`） | `loadActiveInspectionRecords`（`:38`）；`inspectionToWide`（`:364`）；纪检/组织屏 | 存储 | 无独立 `branchId`；经 `activityId` / `workgroupId` 反查（`branch-scope.js:111-119`），查不到回落 `DEFAULT_BRANCH`（`:173`） | `INSPECTION_WRITE_ROLES`（`constants.js:274`）、`INSPECTION_CONFIRM_ROLES`（`:275`）；`_inspectionSourceKeyDeny`（`gates.js:524-535`）；`_inspectionDecisionDeny`（`:609`） | `inspection-workgroup-key` / `inspection-write-gate` / `db.js` v5（`:335-359`） |
| M10 通知与已读 | `notices`；已读逐人 `reads: personId[]`（`notice.js:29-38,59-77`）；旧全局 `read` 仅兼容迁移 | `NoticeStore.add`（`notice.js:382-413`）；`markRead`（`:610-627`）；`markAllRead`（`:656-659`）；`sendDirectMessage`（`:744-771`） | `NoticeStore.list/getAll`（`:290`）；`canReadNotice`（`:684`）；服务端读投影 `index.js:1449-1455` | 存储（行内数组） | 种子统一补 `branchId`（`mock/notices.js:183`）；服务端建行走 `branchForNewResource`（`index.js:321-325`） | 快照私有 `_snapshotNoticeWriteDeny`（`gates.js:348-375`）；`_noticeSelfReadChange` 只允许追加本人（`:764-777`）；发布权 `RESOURCE_WRITE_GATE.notices`（`:35`） | `notice-audience` / `notice-message` / `branch-resource-isolation` |
| M11 待办 | `todos`（无 typedef；DATA_MODEL §2.18 `DATA_MODEL.md:810-871` **无 branchId 字段**） | `TodoStore.create`（`todo.js`）；生命周期派生 `LifecycleTodoDeriver`（`todo.js:416-460`）；服务端通用 `POST /todos`（`index.js:237`） | `TodoStore.getByRole`（`todo.js:819-844`）；服务端行级投影 `_canReadTodoRow`（`index.js:150-155,167`） | 派生（通知/活动/专班生命周期派生）+ 存储（落库后即行） | **行内无 branchId**：服务端建行补 actor 支部（`index.js:321-325`）；mock 建行不补（`mock-adapter.js:1297`）；读侧 `resourceBranchId` 查不到父行时回落 `DEFAULT_BRANCH`（`branch-scope.js:157-173`） | 快照写门 `todos: 'todo-row'`（`gates.js:645,684-710`）；`getByRole` 的 personId 过滤（`todo.js:827-833`） | `todo-cross-role-safety` / `todo-role-write-gate` / `todo-domain` |
| M12 成员档案与账号 | `users` 行（`domain.js:239-254`；DATA_MODEL §2.26 `DATA_MODEL.md:1079-1133`）；登录会话 `sessions`（`db.js:47-51`） | 档案 `PATCH /members/:id/profile`（`server/routes/member.js:365-402`）＋ `POST /members`（`:434`）＋ `/members/intake`（`:435`）；改名 `POST /members/:id/account-rename`（`:302-341`）；在册 `POST /members/:id/residence-status`（`:344-359`）；mock 覆盖层 `PersonStore.saveMember`（`person.js:127-133`）；mock 账号 `services/core/accounts.js:78-169` | `PersonStore.getMembers`（`person.js:86-88`）、`getAll`（`:97-103`）；`GET /members/:id/profile`（`member.js:271-285`）；登录 `server/routes/auth.js:23-48` | 存储（服务端 users 为权威；mock 覆盖层 + 本机账号为演示例外） | `users.branchId`；`null` = 待归属（`member.js:263-264`）；所有写口强制本支部 | `PROFILE_FIELDS` 白名单（`member.js:257`，学号已移出）；`ORG_COMMISSIONER_ROLES`（`:434`）；`SECRETARY_AND_DEPUTY_ROLES`（`:344`）；`PARTY_STAFF_ROLES`（`:302`） | `account-rename` / `identity-student-id-guard` / `person-consistency` / `member-persist` |
| M13 支部配置 | `branches.config`（modules / blocks / capabilityPackages / workforce / headerTitle·desc·themePreset / policyOverrides / configChangeHistory） | 前端 `_saveBranchConfig`（`services/branch/branch.js:308-337`）及 `updateBranchModules/CapabilityPackages/Workforce/Org`（`:443-471,485-489,934`）；服务端 `PATCH /branches/:id/config`（`index.js:892-1070`）、回滚 `:1076` | `getBranchById`（`branch.js:26-34`）；`getTabPolicy`（`:77-87`）；页眉 `components/shell/header.js` | 存储（单行 JSON） | 行主键 `branches.id`；写入角色须同支部（`index.js:899-912`） | `party-staff` / 本支部现任支书 / 副支书（`index.js:899-912`）；域负责人仅本域 `policyOverrides`（`:904-933`） | `branch-config-audit` / `policy-config` / `branch-resource-isolation` |
| M14 周期归档 | `periodic_archive_submissions`（`domain.js:357-375`；DATA_MODEL §2.16.2 `DATA_MODEL.md:745-769`） | 前端报送 `entries/tabs/prop/weekly-tab.js:194-231`（含 `attachArchivePolicySnapshot`，`services/governance/periodic-archive.js:65-80`）；支书审核 `secretary-overview.js:437-450`；服务端 `POST /periodicArchives` 覆盖 `branchId` 与策略快照（`index.js:345-350`） | `secretary-overview.js:427-450`；`entries/tabs/prop/weekly-tab.js:138-141` | 存储（含策略快照） | 前端取当前登录人支部（`weekly-tab.js:162`）；服务端 `req.actor.branchId`（`index.js:345`）——两处各写一次 | `periodicArchives: 'committee-only'`（`gates.js:654`）；审核走前端 `reviewPeriodicArchive` | `periodic-archive-api` / `periodic-archive-scope` / `periodic-archive-policy` |
| M15 成员变更（阶段 / 在册 / 移出） | `users.developStage` / `residenceStatus`；流程队列 `member_confirmations`（语义表）与 `member_change_requests`（议程派生） | 申请 `submitMemberChange`（`member-confirmation.js:256-321`）；确认 `decideConfirmation` → `_applyApproved`（`:434-457,468-505`）；服务端 `POST /members/:id/develop-stage`（`member.js:211`）、`residence-status`（`:344`）、`transfer-out`（`:438`）、`undo-transfer-out`（`:459`）、变更申请 `POST /member-change-requests`（`:108-140`） | `listPendingConfirmations`（`:611`）；`users` 读口（`index.js:157-175`，剔除 `transferOut`）；名册 `PersonStore.getMembers` | 存储 + 派生（阶段起始日 `deriveDevelopStageSince`，`person.js:284-293`） | 服务端申请取活动支部（`member.js:122`）；`member_confirmations` 经人员反查（`branch-scope.js:129-132`） | `requireCommissioner`（`member.js:108`）；`ORG_COMMISSIONER_ROLES`（`:143`）；`SECRETARY_AND_DEPUTY_ROLES`（`:166,211,344`）；`TRANSFER_OUT_ROLES`（`:262`） | `member-change-flow` / `member-change-cross-session` / `member-confirmation` / `member-flow` |
| M16 表决 | `agenda_votes`（`personId` + `tally`；`domain.js:519-520`；`committee.js:130-158`）；`activities.voteConfig` / `votesLocked` / `voteTally` | 表态 `committee-vote.js:169,189` → `POST /agenda-votes`（`committee.js:58-183`）；锁定 `POST /agenda-votes/lock`（`:185`）；活动端 `voteConfig` 由创建/编辑写入（`index.js:507-510`；`calendar-tab.js:1620-1640`） | `committee-vote.js:142-158`；`entries/pages/party-committee-meeting-entry.js`；`today-tab.js:309` | 存储（无记名两段式：参与记录 + 计数行，逐人选项不落库） | 表态行 `branchId = activity.branchId`（`committee.js:142,155`） | 应到名单门（`committee.js:90-109`）；锁定门（`:118-120`）；无记名强制（`:121-129`）；`agendaVotes: 'vote-row'`（`gates.js:658`） | `agenda-votes` / `agenda-quorum` / `agenda-closure-core` |

---

## 二、跨层抽查矩阵（10 个实体 × 5 层）

> 图例：✓ 一致；**差异** 同一事实两层口径不同；**缺** 该层没有对应定义/数据。

| 实体 | typedef（`core/domain`） | DATA_MODEL | mock 种子 | server 表与迁移 | 前端读链 | 结论 |
|---|---|---|---|---|---|---|
| 活动 `activities` | ✓ `domain.js:22-46`（含 `workgroupId` / 落点 / 招募字段） | ✓ §2.1 `DATA_MODEL.md:26-74`；指针行号过期（写 `domain.js#L11-L33`，实为 22-46） | ✓ `mock/activities.js`（35 场） | ✓ `db.js:13-14`；v3/v8/v10（`:244-315,407-461,476-593`） | ✓ `activity.js:15-24`、`activity-entry.js:251` | 可用；文档指针为 P3 |
| 工作组 `workgroups` | ✓ `domain.js:63-76` | ✓ §2.3.1 `DATA_MODEL.md:260-301` | ✓ 派生（`workgroup-seed-sync.js`，`seed-manifest.js:420-435`） | ✓ v3 `db.js:244-315,180-182` | ✓ `activity-entry.js:251,720`；`auth.js:612` | 结构一致；镜像同步缺口见 M2 / §四 P1-1 |
| 工作组成员 `workgroup_members` | ✓ `domain.js:200-210` | ✓ `DATA_MODEL.md:265` | ✓ 派生（`seed-manifest.js:436-448`） | ✓ v3 `db.js:255-267` | ✓ `workgroup-routes.js:547-555`；`auth.js:148-156` | **差异**：专班侧写口绕主源（§四 P1-3） |
| 工作组任务 `workgroup_tasks` | **缺**（`domain.js` 无 typedef；仅有 `mockDB.workgroupTasks` 空数组 `:487`） | ✓ `DATA_MODEL.md:267` | **缺**（`NON_SEED_COLLECTIONS`，`seed-manifest.js:488`） | ✓ v3 `db.js:180-182` | **差异**：`taskforce-list.js:83`、`taskforce.js:43-45` 直接读缓存，`init()` 不拉（`data-adapter.js:216-247,254-322`） | typedef 缺 + 首屏空（§四 P1-5） |
| 专班 `taskforces` | ✓ `domain.js:48-60` | ✓ §2.3 `DATA_MODEL.md:239-258`；`members` 明示为历史兼容镜像（`:255`） | ✓ `mock/taskforces.js`（8 个） | ✓ `db.js:13-15`；v3 `:295-313` | ✓ `taskforce.js:418`；`taskforce-view.js:188` | **差异**：贡献只存在 `members[]`，与 `workgroup_members` 主源断裂（§四 P1-2） |
| 考勤 `attendances` | ✓ `domain.js:226-237` | ✓ §2.5 `DATA_MODEL.md:327-346` | ✓ `mock/attendance.js`（44 静态 + 生成段 + att900）；**无 `branchId`** | ✓ `db.js:13-14,157`（`server/seed.js:157`） | ✓ `attendance.js:34`；矩阵/汇总 | **差异**：`overdue` 存值快照 vs 页面 OR 日期现算（§三-⑦） |
| 应到名单 `attendance_rosters` | **缺**（`domain.js:490-491` 只有数组声明） | ✓ §2.5 `DATA_MODEL.md:346` | **缺**（`NON_SEED_COLLECTIONS`，`seed-manifest.js:490`） | ✓ v3 `db.js:180-181`；端点 `workgroup-routes.js:1072-1124` | ✓ `attendance.js:40-42,598-750`；`attendance-matrix.js:6-16` | typedef 缺；写口仅「提交考勤/冻结按钮」触发（可接受，但模型层不完整） |
| 考察 `inspections` | ✓ `domain.js:374-389` | ✓ §2.5.1 `DATA_MODEL.md:368-390`；指针 `domain.js#L165-L177` 已过期 | ✓ `mock/inspection.js`（42 条）；**无 `branchId`** | ✓ `db.js:13-14`；v5 回填 `:335-359` | ✓ `inspection.js:38`；`inspectionToWide:364` | 文档指针过期（P3）；归属靠父键反查（可接受） |
| 通知 `notices` | **缺**（`domain.js` 无 Notice typedef） | **差异**：§2.9 `DATA_MODEL.md:457-471` 仍只列 `read:boolean`，缺 `reads[] / audience / audiencePersons / branchId / noticeType / fromPersonId` | **差异**：`mock/notices.js:14-156` 仍逐条写 `read` 布尔（R7-32 未消解） | ✓ `db.js:13-15`；语义端点 `server/routes/system-notices.js` | ✓ `notice.js:290,610-627`（读 `reads[]`） | 模型文档与种子落后于读链（P2） |
| 待办 `todos` | **缺**（DATA_MODEL 明写「类型定义将位于 domain.js（待新增）」`DATA_MODEL.md:814`） | **差异**：§2.18.1 `DATA_MODEL.md:818-834` 无 `branchId / ownerType / ownerId / flow / actionKey` | **差异**：`SEED_TODOS` 仅 1 条（`todo.js:1621-1640`）；server 不播种（`server/seed.js` 无 todos 行）；API 首启靠前端 `SEED_FALLBACK` 注入（`data-adapter.js:369-373`，默认开 `config/deploy.js:39`） | ✓ `db.js:13-15` | **差异**：`todo.js:807-844` 只按 role/person 过滤，无支部维度 | 模型层缺口最集中（§五-1） |

**抽查外补充（不占 10 实体名额）**：`users`（Person）五层一致（`domain.js:239-254` / `DATA_MODEL.md:1079-1133` / `people.js` / `db.js:13` / `person.js:86-103`），唯 mock 账号层 `accounts.js` 与服务端共用口令是**演示例外**，不构成第二权威。

---

## 三、「同一事实多处写/读」清单

> 每条给：**主源 → 镜像/副本 → 允许的例外**。标注「缺口」者为无正当理由的第二写口/第二读法。
> 本清单为 **HEAD 基线**；其中第 1 / 2 / 3 / 15 条在工作区已有 Task 4 未提交草稿，草稿状态与剩余缺口见 §四。

1. **工作组成员**
   - 主源：`workgroup_members`（`workgroup-routes.js:556-706`；mock `mock-adapter.js:2360-2449`）。
   - 镜像：`activities.assignments` / `taskforces.members`（同事务回写，`workgroup-routes.js:622-641`；`mock-adapter.js:2429-2440`）。
   - **缺口**：专班报名审核走 `TaskForceRecordStore.addMember`，只写 `taskforces.members`，不写 `workgroup_members`（`signup.js:187-192` → `taskforce.js:377-382`）。
   - 允许的例外：活动报名 `organizer/deep` 通过 `syncProjectRoles` 同时写两侧（`signup.js:177-186` → `auth.js:148-156`）——这是正确形态。

2. **专班贡献**
   - 主源：`taskforces.members[].contributions`（`taskforce.js:396-416`）。
   - 镜像：**无**（`workgroup_members` 无 `contributions` 字段，`domain.js:200-210`）。
   - **缺口**：移出成员时两层都把整行删掉，贡献随之丢失（`workgroup-routes.js:781-783`；`mock-adapter.js:2515-2521`）。
   - 允许的例外：历史字符串贡献只读展示（`taskforce.js:386-392`）。

3. **活动 ↔ 工作组名称/状态/落点**
   - 主源：`activities`（活动业务唯一载体，`DATA_MODEL.md:264`）。
   - 镜像：`workgroups.name/status/organizingScope/hostGroupId/recruitmentScope/crossGroupCoordinatorId`（创建时复制，`workgroup-routes.js:447-453`；`mock-adapter.js:955-964`）。
   - **缺口**：编辑名称、归档、取消、删除中的「名称/状态」不同步（`index.js:593-611` 只同步落点；`index.js:781-799` 归档只改活动；`mock-adapter.js:987-1013` 更新不碰工作组）。
   - 允许的例外：专班 `taskforces` 改名/改状态会同步工作组（`index.js:578-588`；`taskforce.js:205-214`）——活动侧应对齐此形态。

4. **应到名单**
   - 主源（口径）：`getMeetingRosterIds`（`roster.js:144-157`，每次按档案现算）。
   - 副本：① `attendance_rosters.personIds[]`（`workgroup-routes.js:1117-1122`，冻结后不可原位覆盖）；② `activities.voteConfig.voterIds[]`（`vote-config.js:55`，表决专用快照）。
   - 允许的例外：① 是考勤审计快照（历史不可回改）；② 是表决名单快照（表态权只认它，`vote-config.js:100-115`）。两者语义不同，**不算重复**；但读侧必须明确「本屏读的是哪一份」。

5. **考勤「人 × 活动」唯一性**
   - 主源：`attendances` 唯一约束在服务端 PATCH 时现查重（`index.js:570-572`）。
   - 副本：补课任务用 `attendanceRecordId` 反指（`seed-manifest.js:173-177`）。
   - 允许的例外：无——补课不另存考勤，只改 `status='made_up'`（状态枚举单源 `domain.js:285-298`）。

6. **通知已读**
   - 主源：`reads: personId[]`（`notice.js:29-38,610-627`；快照门只允许追加本人 `gates.js:764-777`）。
   - 副本：**旧全局 `read` 仍在新写入**——`sendDirectMessage` 写 `read:false`（`notice.js:761`），发布表单也写 `read:false`（`notification-tab.js:265`）。
   - 允许的例外：旧行一次性迁移（`notice.js:29-38`）；新行不应再写 `read`（属 R7-32 未清尾巴）。

7. **逾期**
   - 主源（应有）：按 `recordedAt/活动日 + policy` 现算。
   - 副本：`attendances.overdue` / `activityReviews.overdue` / `taskforceReviews.overdue` 存值（`mock/attendance.js:28`；`mock/review.js:98`）。
   - **缺口**：新增记录一律写 `false`，只有历史种子少数为 `true`；纪检总表另按日期 OR 现算 ⇒ 同屏两种结果（R7-33 未消解）。

8. **支部归属**
   - 主源（应有）：资源行 `branchId`。
   - 副本：父键反查（`branch-scope.js:103-155`）；读不到时回落 `DEFAULT_BRANCH`（`:173`）。
   - **缺口**：`todos` / `inspections` 无 `branchId`，完全依赖反查 + 回落；`todos` 的 `personId` 不在 `linkedBranch` 分支内（`branch-scope.js:103-154`），到人待办一律落 `br-b1`。
   - 允许的例外：党委 `party-staff` 未选支部时按「目录/空」投影（`branch-scope.js:200-217`）。

9. **人员主键与登录账号**
   - 主源：`users.id` = `studentId`（`domain.js:240-243`；`member.js:302-341` 原子改名）。
   - 副本：`users.data.studentId`（同值维护）、mock `accounts.studentId`（`accounts.js:78-169`）。
   - 允许的例外：mock 演示登录（`accounts.js`）与服务端共用口令（`server/routes/auth.js:38-40`）是**形态差异**；`createAccount` 在 API 形态仍被调用（`member-flow.js:128`）属残留镜像，不构成权威。

10. **发展阶段与起始日**
    - 主源：`users.developStage`。
    - 副本：`memberChangeRequests.toStage/status`（流程台账）、`developStageSince`（派生展示，`person.js:284-293`）。
    - 允许的例外：台账是审批留痕、起始日仅派生不落库（R7-03 已按此修）。

11. **在册状态**
    - 主源：api 形态 `users.residenceStatus/Note/History`（`member.js:344-359`）。
    - 副本：mock 形态 `localStorage` 键 `RESIDENCE_KEY`（`roster.js:63-79`）；api 形态明确不写本机（`:64,71-79`）。
    - 允许的例外：仅 mock 演示；清缓存回种子（`roster.js:212-218` 注释）。

12. **成员姓名/组别快照**
    - 主源：`users.name/partyGroup`。
    - 副本：考勤行 `studentId/developStage/partyGroup`（上传时快照，`mock/attendance.js`）。
    - 允许的例外：快照不可回改（R7-07 已裁定标「登记时未采集」），不补录。

13. **表决结果**
    - 主源：`agenda_votes`（参与记录 + tally，`committee.js:130-158`）。
    - 副本：议程项结果字段与 `activity.voteTally`（`domain.js:99`；`agenda-follow-up.js` 记录结果）。
    - 允许的例外：议程结果是会议记录（人读结论），tally 是计票事实；两者一致性由 `agenda-votes` / `agenda-closure-core` 守卫。

14. **支部现任支书**
    - 主源：`branches.secretaryId`（`branch.js:360`）。
    - 副本：`appointmentRecords`（任期档案）、`users.role==='secretary'`。
    - 允许的例外：任命留痕（`B-500-6` 待收口的通用 CRUD 面）；三者一致性无单一守卫。

15. **活动状态**
    - 主源：`activities.status` + `archived`（展示态由 `deriveActivityLifecycleStatus` 派生，`DATA_MODEL.md:87-99`）。
    - 副本：`workgroups.status`（活动工作组只有 active/archived，`domain.js:70-71`）。
    - **缺口**：归档只改 `activities.archived`，工作组停在 `active`（§四 P1-1）。

---

## 四、本轮抽查发现的 P1 级不一致（5 条）

### P1-1 归档活动的工作组仍可写

- **现象**：活动 `archived=true`（`server/routes/resources/index.js:781-799`；`services/core/mock.js:262-289`；`mock-adapter.js:1052-1056`）后，`workgroups.status` 仍为 `active`，而工作组所有写口只判 `workgroup.status`（`workgroup-routes.js:44-54`）⇒ 成员、授权、任务、产出仍可新增/修改。
- **影响**：已归档活动的协作面不冻结，历史可被改写；与 DATA_MODEL「活动工作组仅 `active/archived`」及「终态历史只读」（`DATA_MODEL.md:264,283-286`）冲突。
- **对应 Task**：4.3「创建 / 编辑 / 归档 / 删除四处同事务同步 … 归档工作组必须 archived」。
- **现有守卫**：`activity-creation-transaction` 只覆盖创建；无归档同步断言。
- **工作区草稿状态**：已见 `docs/src/data/activity-workgroup-sync.js`（新，纯投影）+ 服务端 `activityWorkgroupUpdate` / `activityWorkgroupSyncUpdates`（当前工作区 `workgroup-routes.js:68,92`）+ 快照写穿同步（`index.js:881`）+ 归档事务（`index.js:772-796`）+ mock 编辑/归档/删除三处（`services/core/mock.js:182,297`；`mock-adapter.js:1011,1034,1063`）。**未提交、未跑守卫，不视为已收口**。

### P1-2 专班成员移出丢贡献

- **现象**：贡献唯一落点是 `taskforces.members[].contributions`（`taskforce.js:396-416`）。服务端删除成员时直接过滤掉整行（`workgroup-routes.js:775-783`），mock 同样（`mock-adapter.js:2515-2521`）。
- **影响**：移出即永久丢失该成员历史贡献；与「历史只读保留」冲突。
- **对应 Task**：4.2「服务端加成员不清空历史 contributions」。
- **现有守卫**：`workgroup-member-grant-revoke` 只覆盖授权撤销，不覆盖贡献。
- **工作区草稿状态**：只修了「**加入**成员时按 personId 合并历史 contributions」（当前工作区 `mock-adapter.js:2495-2504`；`server/routes/resources/workgroup-routes.js:670-676,795-805`）。**移出路径仍删整行**：当前工作区 `workgroup-routes.js:833-838`、`mock-adapter.js:2521-2531` ⇒ **本条仍存在**，Task 4.2 验收须补「移出后 contributions 仍可回查」断言。

### P1-3 专班报名审核绕开成员主源

- **现象**：`SignupStore.review` 通过后对专班只调 `TaskForceRecordStore.addMember`（`signup.js:187-192`），写 `taskforces.members`；`workgroup_members` 不新增。DATA_MODEL 却声明 `workgroup_members` 为标准主源（`DATA_MODEL.md:265,298`）。
- **影响**：组织台工作组页（读 `workgroup_members`）看不到已通过审核的专班成员；后续授权/任务分配与成员身份脱节。
- **对应 Task**：4.2「专班报名审核与代录贡献改走工作组主源」。
- **现有守卫**：`workgroup-member-semantics` 只覆盖语义端点自身。
- **工作区草稿状态**：`signup.js` 已改 `await TaskForceRecordStore.addMember`（当前工作区 `signup.js:191-193`），`addMember` 已改为先写 `workgroups.members.add`（当前工作区 `taskforce.js:385-409`）。**未提交**；验收须覆盖「专班报名通过后组织台工作组页可见该成员」。

### P1-4 Todo 缺 `branchId` 结构字段（多支部同实例下必现）

- **现象**：Todo 无 typedef，`DATA_MODEL.md:818-834` 无 `branchId`；服务端建行时临时补 actor 支部（`index.js:321-325`），mock 建行不补（`mock-adapter.js:1297`）；读侧 `resourceBranchId` 只按父行反查，`todos` 的 `personId` 不在反查链（`branch-scope.js:103-154`）⇒ 回落 `DEFAULT_BRANCH`（`:173`），mock 同样（`mock-adapter.js:83-95`）。
- **影响**：单支部（当前演示）无感；一实例多支部（D-823 口径）时，到人待办与无来源待办被归到 `br-b1`，出现「看不到 / 错归属 / 写入 403」。
- **对应方案**：§五-1；本轮不实施。
- **现有守卫**：`todo-cross-role-safety` / `todo-role-write-gate` 都未覆盖支部维度。
- **工作区草稿状态**：**未动**（无 `todos.branchId`、无迁移 v11）。

### P1-5 工作组任务/产出首屏为 0

- **现象**：`init()` 的拉取集合不含 `workgroups / workgroupMembers / workgroupGrants / workgroupTasks / workgroupOutputs / attendanceRosters`（`data-adapter.js:216-247,254-322`）；而首页与活动详情直接读缓存（`components/dashboard/taskforce-list.js:83,149`；`taskforce.js:43-45`；`activity-entry.js:759-760`）⇒ API 形态首屏显示 0 项，直到某处按组触发拉取。
- **影响**：与「0 项」和「未加载」不可区分，首页专班进度与活动任务清单失真。
- **对应 Task**：4.4。
- **现有守卫**：`home-workgroup-progress` 只测模型，不测首屏装载。
- **工作区草稿状态**：已加 `_loadWorkgroupAux`（当前工作区 `data-adapter.js:1033-1065`）与 `workgroupAuxLoaded` 标记；首页 `taskStats` 输出 `loaded` 并显示「任务 加载中」（`taskforce-list.js:82-108`）。**未提交**；验收须覆盖「装载失败 → 仍显示加载中而非 0」。

---

## 五、schema 方案（只出方案，本轮不实施）

> 前置声明：本轮**不改** `server/db.js`、`SCHEMA_VERSION`、任何表结构、任何迁移；以下仅登记方案与依赖。

### 5.1 Todo `branchId` v11

- **字段**
  - 数据模型：Todo 增 `branchId: string | null`（`null` 仅表示「待归属」，不得用 `br-b1` 兜底）。
  - 同步补 `@typedef {Object} Todo` 到 `docs/src/core/domain/domain.js`（现缺，DATA_MODEL 已注明「待新增」`DATA_MODEL.md:814`），并在 `DATA_MODEL.md §2.18.1` 增列 `branchId / ownerType / ownerId / flow / actionKey`。
- **v11 迁移**
  1. `ALTER TABLE todos ADD COLUMN branch_id TEXT`；
  2. 事务内回填（只改 `data` JSON 与列，不删行）：
     - `sourceType='activity'|'taskforce'|'notice'` 且 `sourceId` 命中 ⇒ 取父行 `branchId`；
     - 否则 `personId` 命中 `users` ⇒ 取该人 `branchId`；
     - 否则保持 `NULL`，计数并打印 `unresolved`（不猜测）。
  3. `CREATE INDEX idx_todos_branch ON todos(branch_id)`（与 §5.2 同批，不单独做）；
  4. 幂等：已有 `branchId` 的行跳过；重复启动零改写。
- **fail-closed 规则**
  - 新写口（`POST/PATCH /todos`、快照新增行）解析不出支部 ⇒ `400`，错误文案点名「待办须能归属到支部」；
  - 读口 `resourceBranchId('todos')` 删除 `DEFAULT_BRANCH` 兜底（只对 `todos` 生效），`null` 行：
    - 党委未选支部 ⇒ 不返回；
    - 支部账号 ⇒ 仅当 `personId === actor.id` 或 `role === actor.role` 时可见一个兼容周期，并置 `branchLegacy: true` 供 UI 标注「待归属」；
  - 禁止用 `br-b1` 兜底（与 D-680「一实例一支部」的过渡口径解耦）。
- **影响读口**
  - `server/routes/resources/index.js:150-155,167`（`_canReadTodoRow` 增支部判据）；
  - `index.js:1449-1480`（行级投影/保留未见行）；
  - `server/routes/resources/branch-scope.js:103-155,157-173`；
  - `docs/src/data/mock-adapter.js:83-95`（`_recordBranchId` 对 `todos` 走行内字段）；
  - `docs/src/services/governance/todo.js:819-844`（`getByRole` 增加支部过滤参数）。
- **依赖 / 关系**
  - **未裁命题**：「多支部同实例」是否作为正式部署形态（D-680 先「一实例一支部」，D-823 已给多支部读写边界；TODO 归属规则须与该裁定同口径）。
  - **P13**：P13-S2「读过滤 / 取子集下推 + 索引」与本项同批；P13 已完成服务端读过滤，Todo 缺列使该过滤无法真正下推。
  - **B-500-4**：若保留期裁定「待办按期限清理」，回填只处理保留期内行；未裁前不删任何行。
  - **B-500-6**：无直接依赖（任命 CRUD 与 todos 无关），只共享「deny-by-default」写门口径。
- **结论**：**本轮不实施**；等 Task 4 的四条 P1 修完、且「多支部形态」有明确裁定后再开批次。

### 5.2 列表分页与真实列索引

- **现状（决定了现在不宜做）**
  - 服务端每集合 `SELECT data FROM <table>` 全表读 + JS 过滤（`server/routes/resources/store.js:44-46`；`index.js:213-235`）；
  - 前端 `init()` 一次拉全量（`data-adapter.js:216-247,254-322`），客户端分页 `pageSize=10`（`components/ui/list-filter.js:106,129`；`pager.js:21-34`）；
  - 全仓 SQL 只有主键命中（D-680 ④ 实测结论仍成立）。
- **触发条件（任一满足）**
  1. **多支部同实例**成为正式形态 ⇒ 任一 `per-branch` 表行数 = 支部数 × 单支部行数，且读口已按支部过滤；
  2. 单表 > **5,000 行**，或 `/api/v1/bootstrap` 响应体 > **2 MB**（按 `attendance` 为首个候选：50 人 × 50 场/年 ≈ 2,500 行/年，两年越阈值）；
  3. 出现「服务端按 `branchId + status/personId` 筛选」的真实需求（P13-S2 的 `WHERE` 可下推）。
- **方案（保持 JSON 表不变，先加可下推列）**
  - 对 5 张热表（`attendances / inspections / todos / notices / activities`）加 SQLite **generated stored 列**：
    `ALTER TABLE attendances ADD COLUMN branch_id TEXT GENERATED ALWAYS AS (json_extract(data,'$.branchId')) STORED;`
    同法加 `status` / `person_id` / `activity_id` / `updated_at`（仅需要的表），并建 `(branch_id, status)`、`(branch_id, person_id, activity_id)` 复合索引；
  - `GET /<resource>` 增加 `?page=&pageSize=&branchId=&status=`，返回 `{ rows, total }`；旧客户端（无 `page`）保持整表返回一个版本周期；
  - 深分页用游标 `(updated_at, id)`，不用 `OFFSET`；
  - 快照写穿保持整表（不在本项内改）。
- **代价**：写入放大 < 5%（每行多存 3–5 个短列）；一次迁移需回填（generated 列自动计算，无需回填）；两侧 adapter 与所有 `list()` 调用方需改；`data-lifecycle-guard` / `mock-api-parity` 需同步。
- **依赖 / 关系**
  - **未裁命题**：保留期（B-500-4）决定行数增长斜率；多支部形态（D-823）决定是否必须做。
  - **P13**：本项即 P13-S2 的落地形态；不先有真实 `WHERE` 就加索引＝空转（D-680 ④）。
  - **B-500-4**：未裁前不按「旧行删除」估算阈值；只做加法、不做清理。
  - **B-500-6**：无关。
- **结论**：**本轮不实施**。

### 5.3 JSON 宽表拆分的触发条件与代价

- **候选宽表**
  - `activities.agenda[] / voteConfig / participants[]`（`DATA_MODEL.md:55,71`）；
  - `taskforces.members[].contributions[] / progressList[]`（`DATA_MODEL.md:255,297`）；
  - `users.selfProfile / residenceHistory[]`（`DATA_MODEL.md:1094-1118`）；
  - `act_sub_records` / `tf_sub_records`（`__root__` 单行聚合，`db.js:11-12,18-19`）。
- **触发条件（任一满足）**
  1. 单行 JSON `max(length(data))` > **256 KB**，或 p95 > **32 KB**（整行读写与快照传输开始明显变慢）；
  2. 同一行出现并发更新冲突（乐观锁 409 频发），例如议程结果与成员同改一个活动；
  3. 需要按子项查询/统计（如 `contributions.by`、`agenda.personStages`），且该字段出现在 ≥ 2 个读口。
- **方案（按子项即实体拆）**
  1. `agenda_items`：`id / activityId / seq / item / kinds / agendaStep / result…`；
  2. `taskforce_contributions`：`id / taskforceId / personId / desc / by / at / verifiedBy / verifiedAt`；
  3. `users.selfProfile` 保持 JSON（整体读写，无按子项查询需求）；
  4. `act_sub_records` 暂不拆（已按活动聚合，拆开收益小、迁移面大）。
- **代价**
  - 快照协议需按新表逐项登记（`RESOURCE_TABLES`、快照 payload、集合版本号）；
  - 前端 `mock-adapter` / `api-adapter` / `data-adapter` 三处双实现；
  - 迁移需回填 + 回滚脚本 + 至少一个完整测试批次（含 `mock-api-parity`、`data-lifecycle-guard`、`activity-delete`）；
  - 与「整行 JSON 快照」的现有写穿模型冲突，须先决定「快照是否继续整表」（与 §5.2 同源）。
- **依赖 / 关系**
  - **未裁命题**：B-500-4 保留期决定历史行是否先被清理（先清理可能直接消除拆分动机）；
  - **P13**：拆表是 P13-S2「取子集下推」的极端形态，须与索引方案同批评估；
  - **B-500-4**：强相关——拆表后保留/删除策略按子表执行，成本更高；
  - **B-500-6**：与 `branches.config` 的 JSON 写口相邻（任命 CRUD 会读写 `branches` 行），同批改会互相干扰，建议错开。
- **结论**：**本轮不实施**。

---

## 六、与 R7 报告的关系

> 原则：R7 已修项只标「已消解 + 证据」，不重复提建议；仍存在项按 B-502-4 归口，不在本报告重开编号。

### 6.1 R7 已消解（当前 HEAD 复核）

| R7 编号 | 结论 | 当前证据 |
|---|---|---|
| R7-01 学号可改导致读写不同源 | **已消解** | `PATCH /members/:id/profile` 白名单已移除 `studentId`（`server/routes/member.js:255-257`）；改名走原子端点 `POST /members/:id/account-rename`（`:302-341`，同事务改 `users.id` / `sessions.person_id` / `attachments.uploaded_by` / 全表 JSON 引用）；前端走 `PersonStore.renameMemberAccount`（`person.js:147-172`） |
| R7-03 阶段起始日无值 | **已消解** | `deriveDevelopStageSince`（`person.js:284-293`）；档案页派生读 `person-entry.js:183` |
| R7-14 今日会议类型写死 | **已消解** | `today-summary.js:35-43` 由 `POLICY_DEFAULTS.attendance.meetingTypes` ∪ `党小组会` 现算 |
| R7-16 活动/任务/产出状态多处手写 | **已消解（主体）** | `domain.js:636-696` 建 `TaskStatus/OutputStatus/ACTIVITY_CLOSED_STATUSES/isActivityClosed/isWorkgroupClosed`；全站手写数组已基本替换。残留：`mock-adapter.js:2627-2628` 仍手写 `['completed','cancelled']` 作为状态机白名单（P3，属适配器边界） |
| R7-17 缺省支部内联 | **已消解** | 前端仅剩注释与单一常量（`constants.js:13-16`）；服务端仅注释（`seed-baseline.js:21`、`seed.js:18`、`uploads.js:87`）；代码统一 `DEFAULT_BRANCH_ID / resolveBranchId` |
| R7-19 组长活动类型两份 | **已消解** | `constants.js:1102` `LEADER_CREATABLE_ACTIVITY_TYPES`；`gates.js:134` 与通知受众同源 |
| R7-20 副组长写门 | **已消解** | `PARTY_GROUP_LEADER_ROLES` 含 `deputy-leader`（`constants.js:1089-1093`）；`ACTIVITY_WRITE_ROLES` 由该集合派生（`gates.js:133`）；`activityCreationDeny`/`activityOperationAllowed` 同判据（`workgroup-routes.js:221-227,254-262`） |
| R7-29 `enrollYear` 全空 | **已消解** | 按学号前两位派生（`people.js:76-84`）；`seed-manifest.js:41` 已声明 |
| R7-30 `u_*` 幽灵账号 | **已复核，非缺陷** | `person.js:90-103` 明确 `u_*` 是空支部基线系统账号（`reset-tier-init` 断言必需），`getMembers()` 不含它们；不作数据缺陷重开 |

### 6.2 R7 部分落地 / 仍存在（不重复建议，归 B-502-4）

| R7 编号 | 当前状态 | 证据 | 与本报告关系 |
|---|---|---|---|
| R7-15 补课文案写死 | 部分 | `makeup-tab.js:94` 仍写「7 日内（T+7）」；`settings-entry.js:1283` 仍写（T+7） | 已登记 `CLAUDE.md B-502-6`，本报告不重提 |
| R7-32 通知旧 `read` 布尔 | 仍存在 | 种子逐条 `read`（`mock/notices.js:14-156`）；新私信仍写 `read:false`（`notice.js:761`） | 本报告 §三-⑥ 只记「同一事实两写法」，建议归 B-502-4 |
| R7-33 逾期存值快照 | 仍存在 | `attendance.js` / `review.js` 种子 `overdue` 布尔；读侧未统一现算 | 与 §五-3「拆分/派生」相邻，但本轮不实施 |
| R7-34 宣传任务来源自由文本 | 仍存在 | `mock/prop.js:36-43` | B-502-4 |
| R7-35 专班 manager / 支书写死 | 仍存在 | `mock/taskforces.js:15,58,81,99,116,134,149,165` 全为 `2400012355` | B-502-4 |
| R7-36 补课种子逾期 | 仍存在 | `mock/seed.js:105,116`（`mk-seed-1` 截止 2026-09-17） | B-502-4 |
| R7-31 副组长演示身份 | 仍存在 | `PEOPLE` 无 `deputy-leader`（`people.js:8-67`） | 不属数据结构主面，B-502-4 |

### 6.3 与 R3 全栈审查的关系

- R3 的 F-02（行级读 + 整表写丢数据）、F-03（`reads` 白名单）、F-04（组长考勤 403）已在服务端读投影 + 快照保留未见行机制中收口（`index.js:1440-1480`；`gates.js:348-375,764-777`）；F-06/F-07（通知/反馈越权读）分别由 `index.js:1449-1455` 与语义端点读投影处理。本报告不再重开。
- R3 的 F-05（未设门资源通用 CRUD）已由 `RESOURCE_WRITE_GATE` 扩至 22 项收口（`gates.js:28-40,644-659`）。本报告只在 M4/M11 引用其现状，不提新缺口。

---

## 七、附：只读声明

- 本报告是本次唯一新增文件；未修改任何产品代码、测试、schema、种子、其它文档，未 commit，未运行改数据命令。
- 行号以 2026-10-22 当前 HEAD Read/Grep 为准；`resources/index.js`、`mock-adapter.js`、`workgroup-routes.js` 仍可能在下一批改造中位移，如引用失效以同义代码为准。
- 未评面：`calendar-tab.js` / `activity-progress.js` / `activity-calendar-tab.js` 的跨组组织落点展示（Task 3 只做数据结构与派生口径，不评页面呈现）。


---

## 原文件：2026-10/2026-10-AUDIT_UI_R11.md

# R11 前端脏乱繁审查

## 一、使用的 skill 与审查方法

实际加载并对照使用了 11 个：`frontend-design`、`better-typography`、`better-colors`、`better-layout`、`better-ui`、`better-interface`、`better-accessibility`、`better-writing`、`design-with-taste`、`trae-remote-official:web-app-development:uicraft`、`web-design-guidelines`（后者按 skill 要求拉取了 vercel-labs 的现行规则原文）。

| skill | 本轮 lens | 主要落点 |
|---|---|---|
| better-interface | 先定范围、证据优先、一个根因一条发现、便宜修法优先（删 > 平台 > 复用 > 改值 > 新增） | 分级与去重口径 |
| better-typography | 语义化字号档、行高、measure、tabular-nums | 10px 描述、14/16 倒置 |
| better-colors | 只报实测对比度、token 归属、一个颜色一个含义 | 1.24:1 边框、1.07:1 浅底、2.04:1 警示色 |
| better-layout | 用间距分组、控件与内容可辨、共享对齐边 | 按钮独行、指标带间距 |
| better-ui | 同心圆角、边框承载结构、状态可静态回读 | 12/8px 嵌套圆角、按钮 border |
| better-accessibility | 原生优先、可访问名、焦点环、模态闭环 | 未绑定 label、toast live region |
| better-writing | 标签即说明、空态给下一步、按钮动词 | 繁判定表 |
| design-with-taste | 一屏一个主行动、渐进披露、状态变化要留静态线索 | 按钮分层、三角 |
| frontend-design / uicraft | 结构即信息、克制装饰 | 页签分区、指标带 |
| web-design-guidelines | 表单/焦点/动画/语气硬规则 | label、placeholder、transition |

方法：① 以 spec 的「现行事实」为线索逐条回读当前 HEAD（不采信旧行号）；② 对可计数项做全仓静态计数；③ 以项目自有规范（`content/04_web_design/design-system/DESIGN_SYSTEM.md` §3.2.1/§3.2.2/§4.3/§4.1.1）作为「不合格」的第一依据，skill 作为第二依据；④ 对比度按 sRGB 相对亮度手算，凡未实测的运行时行为一律标「未真机验证」。量化基线：`styles.css` 4888 行、347 处 `!important`、266 个 hex、214 处 `theme-dark`；`docs/src` 303 个 js 中 1675 处 `text-xs`、547 处 `text-sm`、101 处 `text-base`、530 个内联 `style="`、316 处 `text-[10px]/[11px]`（50 文件）、271 处 `rounded-xl`、253 处 `rounded-lg`、64 处 4px `rounded`。

## 二、支书本轮 9 条反馈 → 代码位置

**1 黑边 / 缺描边 / 输入框不统一。** 真源是 `.input-flat-sm` 只有 `padding/font-size/radius`，**无背景、无描边、无 focus 规则**（`docs/src/styles.css:701-706`），而它被单独用在 10 处：`components/ui/modal.js:323`、`:325`，`entries/tabs/org/member-flow-tab.js:302,306,310,322,424`，`entries/tabs/org/inspection-tab.js:344`，`entries/tabs/disc/attendance-tab.js:703`，`entries/pages/activity-entry.js:111`。全局焦点环选择器只列了 `.input-flat`（`styles.css:2763-2770`），`.input-flat-sm` 键盘聚焦无可见环。另有 7 处控件被 `text-sm` 拉到 14px（`components/record/taskforce-view.js:227,229`、`components/governance/workgroup-member-editor.js:60`、`components/governance/signup-panel.js:94,99`），2 处被 `rounded` 压成 4px（`components/feedback/issue-detail.js:153,157`）——均违反 §4.3 ③（`DESIGN_SYSTEM.md:924`）。**事实纠正**：spec 列的 6 处「无颜色 `border`」（如 `entries/tabs/secretary/calendar-tab.js:249`、`entries/tabs/disc/attendance-tab.js:76`、`components/governance/org-setup-wizard.js:677`）实测另有 `.btn-tab` 的 `border-color`（`styles.css:1401`）或内联 `border-color`（`entries/tabs/secretary/group-progress-tab.js:436`）兜底，**不产生黑边**；当前唯一确定的深色边框是 `docs/help.html:68` 的 `border:1px solid`（无颜色 → currentColor #374151）。真正的观感来源是：`--neutral-200 #E5E7EB` 边框落在 `#FFFFFF` 卡片上对比度仅 **1.24:1**（<3:1），肉眼即「没有描边」。

**2 页签分区标识丢失。** `components/shell/tab-bar.js:232-248`：`groupLabel` 只用于判重，DOM 输出的是空 span；`isFirstGroup` 走 `:240-242` 直接丢弃首组标签。CSS 对应 `.tab-group-label` 为 1px 竖线（`styles.css:2058-2066`），≤1024px 整段隐藏（`:2067-2069`）。数据侧分组名健在（`capabilities/org-workspace.js:47,71,73`、`leader-workspace.js:33,56,61` 等）。党委台只有一个组（`capabilities/party-committee-workspace.js:25,30,31` 全为「党委治理」），按现逻辑**永远无任何分组视觉**。

**3 今天/待办中性色与字体、指标带灰底、圆角不一。** 今天页使用 4 档 Tailwind 灰（`text-gray-800` 13 处、`700` 3 处、`600` 2 处、`500` 14 处，`entries/tabs/today/today-tab.js`），同层 h3=800、h4=700，无角色表；计数不用中性色而用内联 `color-mix(accent 60%, #000)`（`:142`、`:159`）。**事实纠正：今天页没有指标带**（全文件 0 处 `metric-band`）；指标带只在待办：`components/record/todo-tab-shell.js:164-177`，样式 `background: var(--neutral-50)`（`styles.css:4616`）、带 12px（`:4618`）而 item 8px（`:4633`）。圆角另有两套：卡片恒 12px（`:351-356`），`rounded` 4px 仍有 59 个 class（如 `components/dashboard/stats.js:49`）。

**4 summary 三角。** 全仓 33 处 `<summary>` / 24 文件，只有 3 处做了去三角：`styles.css:4960-4966`（row-more）、`:5210-5219`（modal-fieldset）、`components/governance/workgroup-member-editor.js:52`。**没有一处** summary 带 chevron（逐行扫描 `chevron|icon(` 命中 0）。待办页顶部折叠条就是裸三角：`todo-tab-shell.js:385`；归档折叠区同样（`entries/tabs/prop/archive-tab.js:103`）。

**5 按钮文字色、archive-upload-btn、p 小字。** ① 主题色变体的文字被统一成近黑：`--app-accent-text: #1F2937`（`styles.css:113`）→ `.btn-accent-soft`（`:924-931`）、`.text-accent`（`:1016`）、页签选中 `color-mix(...,45%,#000)`（`:2052`）、设置侧栏选中（`:3989`）全部落到中性黑；源头是 `accentButtonColors()` 对亮色主题同时返回 `ink` 与 `text` 为 `#1F2937`（`core/domain/constants.js:635-637`）。② `archive-upload-btn` 为 `btn-accent-soft text-xs px-3 py-2`（`entries/tabs/prop/archive-tab.js:90`），三个类的字号/内边距都被 `!important` 压掉（`styles.css:4102-4103`），实得 32px 高、左右 12px，且独占一行右对齐（`:89`），旁边无同排控件，故显「逼仄」。③ 「p 小字」的可量化根因：`--text-xs: 0.625rem`＝**10px**（`styles.css:151`），被用于页签描述 `.page-frame__description`（`:415-419`，由 `components/shell/page-frame.js:29` 在所有 tab 输出）、弹窗分组标题（`:5206`、`:5212`）、首页图片卡 meta（`:5052,5071,5099`）。同一组件族里 `.page-section__description` 却是 13px（`:465-469`），同屏 10px 与 13px 并存。

**6 按钮太单薄。** `.btn-accent` 只声明背景与文字（`styles.css:915-920`），**没有 `border-color`**，而尺寸段强制 `border-width:1px`（`:4091`）；`.btn-outline` 是白底 + `#E5E7EB` 1px（`:956-964`），边界对比 1.24:1。高度 32px 与输入框 38px 不同档（`:4101` vs `:595-597`）。`.btn-accent-soft` 只有 `:hover`，**没有 `:disabled`**（`:924-931`；其余族类都写了 disabled）。

**7 字体字号组件脏乱繁。** 三套并行：Tailwind 档（12/14/16）、CSS token（`--text-xs` 10 / `--text-sm` 12 / `--text-base` 14，`styles.css:151-158`）、rem 字面量（0.6875rem 11px、0.8125rem 13px 遍布）。同名不同值：`.text-xs`＝12px，`--text-xs`＝10px。`--text-*` 全文件只被消费 20 次，等于「有 token 无系统」。`font-title-cn` 强制 800（`:306`），被用于 12–14px 的 h4 与卡片小标题（如 `today-tab.js:135`）。`html.font-size-large` 又对同一批类做第二套映射（`:170-199`）。

**8 toast / modal 是否合格。** 不合格项见 P0-03/04/05：`showToast` 以**全局**在途写判定成功（`core/base/utils.js:87-98`），`entries/pages/activity-entry.js:657-660` 在 `catch` 之后仍报成功并立刻 `reload`，`services/governance/issues.js:513-523` 失败只 `console.warn` 仍返回成功对象；toast 容器 `role=status`、`pointer-events:none`、2.5s 无条件消失、无关闭/暂停/去重/上限（`utils.js:104-167`）；modal 有 `role=dialog`、`aria-modal`、背景 `inert`、焦点进入与回还（`components/ui/modal.js:56-64,164-166,205,242`），但**无滚动锁定、无 Tab 循环、提交中仍可 Esc/遮罩/×**（`:216-236` 常驻；`:402-410` 只禁按钮），错误区无 `role`（`:305`、`:345`），`onSubmit` 返回 `undefined` 被当成功（`:424-431`）。

**9 CLAUDE 清理。** `CLAUDE.md` 乙部 26 行（`:830-856`）中 10 行已标完成/已实施/已澄清：`B-500-3`（`:832`）、`B-500-10`（`:839`）、`B-502-7`（`:846`）、`B-503-1`（`:847`）、`B-503-2`（`:848`）、`B-503-3`（`:849`）、`B-503-4`（`:850`）、`B-503-7`（`:853`）、`B-504-1`（`:854`）、`B-504-2`（`:855`）。同一件「R6/R7 P3 余项」被写了三行：`B-502-3`（`:842`）、`B-502-4`（`:843`）、`B-503-6`（`:852`）；`B-504-3`（`:856`）又第三次指向 R10 P3 文案。可无引用直接退出的 8 行为 `:832,839,846,847,849,850,853,855`。

## 三、P0 / P1 / P2 清单

### P0（8 条，直接违反支书本轮明示或造成功能错误）

| 编号 | 现象 | file:line | 为什么不合格 | 建议改法 |
|---|---|---|---|---|
| P0-01 | 紧凑输入框无描边/无底色/无焦点环 | `styles.css:701-706`；`modal.js:323,325`；`member-flow-tab.js:302-424`；`inspection-tab.js:344`；`attendance-tab.js:703` | 违反 SD-1/SD-2 与 §4.3 规范（`DESIGN_SYSTEM.md:882-890`）；焦点选择器 `styles.css:2763` 未含 `-sm`，键盘无环 | 补齐 background/border/radius/13px/line-height/placeholder/disabled，并把 `-sm` 并入统一焦点规则 |
| P0-02 | 通知发布三个字段 label 无 `for`，placeholder 与 label 同文 | `notification-tab.js:75-76,81-82,87` | 可访问性触发项：控件无可访问名、点标签不聚焦；placeholder 不是标签 | `<label for>` 绑定 + placeholder 改格式示例；按钮组改 `role=group` + `aria-labelledby` |
| P0-03 | 写入失败仍报成功 | `utils.js:87-98`；`activity-entry.js:657-660`；`issues.js:513-523`；`person-edit-modal.js:426` | SD-7；用户被告知「已保存」而数据未落库，且 `reload` 让提示不可读 | 动作作用域写等待；失败按 401/403/408/409/5xx 分级；禁止 catch 后 `showToast('success')` |
| P0-04 | toast 不可关、错误 2.5s 即消失、无去重上限、错误用 polite | `utils.js:104-167`（`role=status` 108、`pointer-events:none` 113/138、2500ms 163、追加 156） | 违反 spec「可关闭/暂停/去重/上限 3/error 用 alert」；错误信息可能未被读到 | `error` 用独立 `role=alert` 预置区；容器 `pointer-events:auto`；悬停/聚焦暂停；同文案去重、上限 3 |
| P0-05 | 提交中仍可 Esc / 点遮罩 / 点 × 关闭 | `modal.js:216-236`、`:402-410`；`person-edit-modal.js:379` | SD-8；关闭后写继续、表单丢失；无 `aria-busy` | 提交态在 `_requestCancel` 早退，四条路径统一挂起，按钮与面板标 `aria-busy` |
| P0-06 | 页签分组名不渲染（空 span，首组丢弃） | `tab-bar.js:232-248`；`styles.css:2058-2069` | 支书第②条；SD-9；分区信息只剩「空 1px 线」，党委台单组时连分隔也没有 | 渲染可见组名（含首组）+ 组间 1px 线；≤1280px 仅隐藏组名文本 |
| P0-07 | 33 处 summary 中 30 处保留 UA 三角，且无 chevron | `todo-tab-shell.js:385`、`archive-tab.js:103`、`calendar-tab.js` 等 24 文件；对照 `styles.css:4960,5210` | 支书第④条；SD-4；同一披露控件出现两种指示（有/无三角，且无箭头） | 全局 `summary{list-style:none}` + `::-webkit-details-marker`，统一单一 chevron，展开旋转 |
| P0-08 | 每个页签的说明 p 是 10px | `styles.css:151`、`:415-419`；`page-frame.js:29` | 支书第⑤条「p 小字脏」；§3.2.1 明令禁止 10px（`DESIGN_SYSTEM.md:583`）；同组件内正文却 13px（`:465-469`） | 描述改 12px/1.5，删除对 10px token 的依赖（token 本身应重定义或废止） |

### P1（14 条，组件不一致 / 可读性明显受损）

| 编号 | 现象 | file:line | 为什么不合格 | 建议改法 |
|---|---|---|---|---|
| P1-01 | 指标带灰底；item 与带圆角不同源；逾期恒橙 | `styles.css:4616-4618,4633,4689-4691`；`todo-tab-shell.js:172` | 支书第③条；`#F59E0B` 在 `#F8F9FA` 上 **2.04:1**（<3:1 大字门槛）；0 也着色＝颜色不表状态 | 白底 + `--neutral-200` + 12px；item 圆角随带；仅 `overdue>0` 加 `--value--warning` |
| P1-02 | 组标题 14px、计数 16px（下级大于上级） | `today-tab.js:135` vs `:142` | 违反 §3.2.2「卡片内小分组标题 12px」（`DESIGN_SYSTEM.md:612`）；视觉层级倒置 | 组标题 14/600、计数 13/500 同基线；或按 §3.2.2 回落 12px |
| P1-03 | 今天页 meta 11px，共 7 处 | `today-tab.js:193,227,382,418` 等 | §3.2.2 规定 meta 12px（`:614`）；与待办 `.list-row__meta` 12px（`styles.css:4394`）不一致，「今天/待办同字号」不成立 | 全部改 `text-xs`（12px），行高 16px |
| P1-04 | 「主题色变体」文字＝近黑 | `styles.css:113,926,1016,2052,3989`；`constants.js:635-637` | 支书第⑤条；浅主题底 + 中性黑字，用户读不出「这是主题动作」 | 新增「深主题字」token（accent 压深且 ≥4.5:1）供 soft 族使用；`#1F2937` 只留给亮底实心 CTA |
| P1-05 | 按钮偏薄、尺寸断层、缺少 disabled | `styles.css:915-920,924-931,4094-4112` | 支书第⑥条；accent 无边框色、主体 32px 与 38px 输入错位、soft 无 disabled 视觉 | 三档 36/32/28（同排 38）；accent 补同色系边框；soft 补 disabled |
| P1-06 | 上传材料按钮被压成 32px、两侧 12px、独占一行 | `archive-tab.js:89-94`；`styles.css:4088,4102-4103` | 支书第⑤条「逼仄」；`text-xs px-3 py-2` 是死类，位置又与页头脱节 | 提到页头 actions 或 36px、`padding-inline:16px`、gap 6px；删死类 |
| P1-07 | 三套字号系统与同名不同值 | `styles.css:151-158,306,170-199` | 支书第⑦条；`--text-xs`=10 与 `.text-xs`=12 同名不同值；316 处 10/11px 散落 50 文件 | 建立单一 type token（12/13/14/16），`.text-*` 与 token 同名同值；`font-title-cn` 不再锁 800 |
| P1-08 | 页签按钮无组件规则，全靠内联工具类 | `tab-bar.js:254`；`styles.css:2049`（只有 active） | 第三套按钮体系；改尺寸只能改 JS 字符串，守卫扫不到 | `.tab-btn` 基础态进 CSS，JS 只留类名 |
| P1-09 | 手写控件绕过单一源 | `archive-tab.js:739`（原生 checkbox + Tailwind）；`today-tab.js:142,159`（内联 color-mix） | SD-1/SD-6；深色态靠 `[style*="--acc-text-dark"]` 属性选择器兜（`styles.css:3746`），是字符串耦合 | checkbox 走 `.checkbox-accent`；计数/胶囊走 token；去掉 attribute-selector hack |
| P1-10 | 日期控件钉高只匹配带 `text-xs` 的实例 | `styles.css:825-831`；`notification-tab.js:76`（无）vs `:109`（有） | 同表单两个日期/文本控件可能 38 vs 40px；spec 要求覆盖所有 `.input-flat` 日期框 | 选择器去掉 `.text-xs`，统一 `height:38px`（sm 档 32px） |
| P1-11 | 弹窗关闭按钮用内联 JS hover、无独立焦点态 | `modal.js:178` | 鼠标专属反馈；与「组件层」相悖；内联事件难以统一降级 | 改 CSS `:hover`/`:focus-visible`，图标 20px 命中 32px |
| P1-12 | 有改动关闭无二次确认；`undefined` 视为成功 | `modal.js:424-431`；`person-edit-modal.js`（无 `onCancel`） | 误触即丢表单；调用方忘 return 即假成功 | 打开时快照字段值，关闭比对后确认；显式 `result === true` 契约 |
| P1-13 | 帮助页自带平行字号与色板 | `help.html:60-68,79-90`（0.72rem/0.7rem/0.9rem + 十余个 hex） | 11.2/11.5px 不在档位表内；同站两套排版规则 | 并入 12/13/14 档与 token；仅保留文档页必要的 measure |
| P1-14 | `role=menu` 无方向键，只有 Escape | `todo-list.js:139-140,207-210` | 违反 ARIA APG；声明了 menu 却不提供其键盘契约 | 改 `role=group` + 普通按钮列表，或补 ↑↓/Home/End |

### P2（10 条，打磨）

| 编号 | 现象 | file:line | 建议改法 |
|---|---|---|---|
| P2-01 | 指标数值 26px（spec 定 24），另有 `--muted` 18px 第四档 | `styles.css:4679,4693-4696` | 数值 24/600，删 muted 档或改用 16 |
| P2-02 | 4px `rounded` 仍 59 个 class | `stats.js:49`、`issue-form.js:62` 等 | 骨架/小标签统一 8px；守卫禁 4/6px |
| P2-03 | 宋体 800 用在 12–14px 标题 | `styles.css:306`；`today-tab.js:135` | 小标题改 600/700，字号 ≤14 不用 800 |
| P2-04 | 空态用 8px 圆点，列表行用 3px 竖条 | `today-tab.js:440,447` vs `:150` | 空态沿用同一条形或去掉装饰 |
| P2-05 | 弹窗分组用「展开/收起」文字而非 chevron | `styles.css:5220-5228` | 并入全局 chevron，保留文字为次 |
| P2-06 | 下拉组标题 11px + 字距，与 caption 档重叠 | `styles.css:810-817` | 12px/500，去掉额外字距 |
| P2-07 | toast 图标 11px 且用「i/!」字符 | `utils.js:143-150` | 改 12px 或图标库，图标与文字同基线 |
| P2-08 | 两个 h2 分别是 20px 与 16px | `styles.css:420-426` vs `:460-463` | 按容器层级统一，或把分区标题降为 h3 |
| P2-09 | 空态指路句用直引号 | `todo-tab-shell.js:231` | 改中文引号并压成一句状态 |
| P2-10 | `help-note` 12px 紧邻 10px 描述 | `styles.css:4182-4188`、`:417` | 随 P0-08 收敛后自然消解 |

## 四、「繁」判定表

> 判据：删掉后是否丢失唯一动作/状态/风险信息。破坏性确认、权限原因、空态下一步一律不列。

| file:line | 现有文案/元素 | 删什么 | 为什么无新增信息 | 删后用户仍能完成什么 |
|---|---|---|---|---|
| `today-tab.js:409` | `title="写入活动（打开既有写入表单）"` | 括号内解释 | 按钮文字已说动作；括号讲的是实现路径 | 看到「写入活动」并点开同一表单 |
| `today-tab.js:410` | `title="打开活动日历（日历仍显示全部活动）"` | 整条 title | 前半复述按钮，后半与本次动作无关 | 点「看日历」进入同一只读日历 |
| `today-tab.js:217`、`:239` | `title="前往活动详情页表态"` / `"前往待办「待答复」处理"` | 整条 title | 行本身就是跳转载体，落点无需预告 | 点行后到达同一目标页并处理 |
| `todo-list.js:128` | `title="催办责任人"` | 整条 title | 按钮标签已是「催办」，且责任人名在行内可见 | 点「催办」触发同一动作 |
| `notification-tab.js:76` | `placeholder="通知标题"` | placeholder | 与 `<label>通知标题` 逐字相同，输入即消失 | 仍在同位置填写标题（label 常驻） |
| `notification-tab.js:82` | `placeholder="通知正文"` | placeholder | 同上，「内容/正文」同义 | 仍在同位置填写正文 |
| `archive-tab.js:86` | 页签描述「待归档活动、宣传初稿与待补材料；归档后即可回看。」 | 前半三词组 | 同屏三个分区标题逐字给出同样的三类对象 | 仍能从三个分区标题知道本页有何内容 |
| `archive-tab.js:745` | `提示：未全部勾选也可推进状态，但请确保后续补齐。` | 仅「提示：」前缀 | 琥珀色提示块本身已是提示；前缀不承载信息 | 仍读到「可推进但需补齐」这一完整规则 |

## 五、SD-1…SD-11 可断言化

| ID | 静态守卫能否断言 | 断言条件（文字描述） | 不能时的降级抽检 |
|---|---|---|---|
| SD-1 | 能 | 扫所有 `input/select/textarea`（排除 checkbox/radio/file/hidden）的 class：必须含 `input-flat` 或 `input-flat-sm`；同串出现 `text-sm`、`rounded`、`rounded-lg` 或无颜色 `border` ⇒ 红 | 日期控件真机量高 |
| SD-2 | 部分能 | （a）`border\s*:\s*[^;]*solid\s*;`（无 color）⇒ 红；（b）class 含独立 `border` 且同串无 `border-*` 且无内联 `border-color` ⇒ 需人工核对该元素是否有族类兜底 | 逐页 computed `border-color` 抽检（重点 help.html、弹窗） |
| SD-3 | 能 | class 圆角映射表：`rounded`/`rounded-md` ⇒ 红；其余必须落在 {8,12,999}；CSS 中 `border-radius` 字面量同样白名单 | 真机取 computed `border-radius` |
| SD-4 | 能 | 全局存在 `summary{list-style:none}` 与 `summary::-webkit-details-marker{display:none}`；每个 `<summary>` 后代恰好 1 个 `.chevron`/`[data-chevron]`；`list-none` 例外数 = 0 | 键盘 Enter/Space 与 chevron 旋转抽检 8 处 |
| SD-5 | 部分能 | 静态可断：`btn-accent` 不得与 `bg-white` 同串；`btn-accent-soft` 必须同时有 `border` 与背景 token；不可断「是否在页头/卡片内」 | 真机走查页头、空态、弹窗主行动三处强度差异 |
| SD-6 | 能 | `.btn-accent-soft` 背景必须是 `--app-accent-bg` 且该 token 与 `#FFF` 的对比 ≥1.2:1（现值 1.07:1）；不得为 `--neutral-0` | 取色器复核各主题（金/红/蓝） |
| SD-7 | 能 | 静态结构断言：同一函数体内 `catch` 之后出现 `showToast('success'` ⇒ 红；`showToast('success'` 调用必须传入写结果或前置 `await settleWrites(` | 并发 A 失败/B 成功真机双动作 |
| SD-8 | 能 | `modal.js` 中 `_requestCancel` 函数体必须含 busy 早退；`setBusy` 必须设 `aria-busy`；`dismissable` 与 busy 的交叉分支存在 | 提交中按 Esc / 点遮罩 / 点 × 三连抽检 |
| SD-9 | 能 | `tab-bar.js` 生成的 `.tab-group-label` `textContent.trim().length > 0`，且首个页签前存在组名节点；DOM 层断言每组恰 1 个 | 七台真机看首组与末页签不被挤出 |
| SD-10 | 能 | `today-tab.js`/`todo-tab-shell.js` 中 `text-[10px]`、`text-[11px]` 计数为 0；全局 `--text-xs` 值不得 ≤0.6875rem（11px） | 真机读 computed font-size（排除 11.2px UA 页脚） |
| SD-11 | 不能 | 语义判断，无法静态断言 | 降级：本报告第四节人工复核；守卫只做反向保护（破坏性确认、权限原因、空态主按钮的关键词不得被删） |

## 六、R6 / R7 P3 与本次审查的交集

**同面，建议合并处理（同文件/同组件，改一次）：**
- R6 `P3-07`（`components/shell/header.js:280` title）、`P3-08`（`today-tab.js:409-410` title）与本报告 P0-08/P1-02 同属今天页与壳层文案，跟今天页字号批一起改。
- R6 `P3-10`（`signup-panel.js:298` title「作废（软·留痕）」）、`P3-11`（`secretary/todo-tab.js:227,241` title）与 P1-05 按钮层同批：删 title 同时校正按钮层级。
- R6 `P3-12`（`messages-entry.js:84` placeholder 写规则）、`P3-13`（`issue-form.js:41,46` placeholder 写作指导）与 P0-01/P0-02 同属控件口径，随 `.input-flat-sm` 一起收。
- R6 `P3-04`（`roster-tab.js:186,217`）、`P3-05`（`member-flow-tab.js:240`）与本报告「空态指路句」同源，随空态控件统一。
- R7 `R7-07`（`disc/attendance-tab.js:1324-1328`）、`R7-08`（`member-flow-tab.js:255-259`）、`R7-10`（`org/talent-tab.js:150-151`）、`R7-11`（`attendance-tab.js:1315`）、`R7-13`（`disc/inspection-tab.js:228`）都是「表格空值 `—`」：属 `.data-table` 组件问题，与 P1-01（卡片/表格底与边）同批最省。
- R7 `R7-12`（`person-entry.js:378-383` 编辑按钮未指到届别）与 P1-05「按钮可发现性」同批。
- R7 `R7-27`（`function-catalog.js:55-60` 写死 tab 数）与 P0-06 页签批同批（页签结构一改，计数必须现算）。
- R7 `R7-06`（`person-entry.js:102-106,217` 空串渲染「未分组」）与 R7-05 空值词表同批，落在档案页。

**纯文案，独立处理：**
- R6 `P3-01/02`（「只读知情」）、`P3-03`（设置页重复句）、`P3-06`（思想汇报「下一步」）、`P3-09`（「入口待建」title）、`P3-14`（专班空态 37 字）、`P3-15`（登录后可看名单）。
- R6 `P3-16…P3-21`（设计说明搬 ADR、种子论证、capability 沿革、低信息注释、help 版本叙事）与本轮 UI 无交集，按 B-502-3 单列。
- R7 `R7-05`（空值词表 `—`/未填写/不适用）、`R7-09`（记录人「系统/迁移前」）、`R7-34`（prop 来源自由文本）属文案与口径，不动组件。
- R7 `R7-18/21/22/23/25/26/28`（角色集/常量/注释数字）为代码单一源，与本轮视觉无关，按 B-502-4 单列。
- R7 `R7-31/32/35/36`（mock 身份、通知 read 字段、专班 manager、补课种子过期）为演示数据，独立于组件。

## 七、下一轮（P2）建议

1. `.metric-band__value` 回 24px，删 `--muted` 第四档。
2. 4px `rounded` 全量清到 8px，并加圆角白名单守卫。
3. `font-title-cn` 拆「800 仅 ≥18px」，小标题改 600。
4. 弹窗分组标题「展开/收起」并入统一 chevron。
5. `page-section__title`（16px h2）与 `page-frame__title`（20px h2）二选一对齐层级。
6. 下拉组标题 11px → 12px，去掉专属字距。
7. toast 图标换成图标库 SVG（12px），去掉字符图标。
8. 空态圆点统一为行左竖条形状。
9. `help.html` 内联字号/色板并入 token（独立小批）。
10. `.cs-option` 12px 与 `.input-flat` 13px 对齐，避免下拉项比控件小一档。

---

*本报告为只读产出：除本文件外未写任何源码、配置、测试或文档；未启动服务、未改数据；凡运行时行为未实测者已在文中标注。*


---

## 原文件：2026-10/2026-10-R10_P3_CLOSURE.md

# R10 P3 收口对账表

> 判据：**删掉这句，读者是否仍能完成动作或理解代码？** 只删重复表述 / 无新增信息的反论；
> 破坏性确认、权限原因、空态下一步、指路句里的唯一动作信息一律保留（保留项逐条注明）。
> 行号以 2026-10-23 当前工作区为准；「改前」同时给审查报告行号与本批定位行号。

## 一、R6 P3 21 条

| 编号 | 现状 | 改前 file:line | 改法 | 改后 file:line | 依据 |
|---|---|---|---|---|---|
| P3-01 | 已改 | `secretary/group-progress-tab.js:406,441,443`（本批 418/458/460） | 卡头删「· 支书只读知情」；删「组员向组长汇报 · 支书只读」整枚 span；句首删「支书不代组长答复；」 | `:418,459` | 「只读」已由无写按钮表达；保留「请组长关注」与「本组暂无组长」权限原因 |
| P3-02 | 已改 | `governance/work-overview.js:980,986` | 下钻标题改「活动详情 / 专班详情」；JSDoc 同步去「知情」 | `:980,986` | 「只读知情」是内部命名，页面本无写入口 |
| P3-03 | 已改 | `entries/pages/settings-entry.js:1496`（本批 1498） | 删「 · 个人与支部设置集中在此页」 | `:1498` | 后半句复述页面标题与左侧分区 |
| P3-04 | 已改 | `org/roster-tab.js:186,217` | 删「就近深链」注释；空态改「暂无成员」（同屏有「＋ 新增成员」按钮） | `:216` | 空态不写指路句；动作控件常驻 |
| P3-05 | 已改 | `org/member-flow-tab.js:240`（本批 241） | 空态改「暂无台账记录」 | `:252` | 登记按钮就在同屏 |
| P3-06 | 已改 | `visitor/thought-report-tab.js:88,98` | 两处空态删「· 下一步：在上方提交…」 | `:88,98` | 「下一步」指向同屏提交框，不是动作 |
| P3-07 | 已改 | `components/shell/header.js:280` | 删 `title="我的档案（自己看自己）"` | `:280` | 按钮文案已自解释；顶栏高频位不放括号解释 |
| P3-08 | 已改 | `today/today-tab.js:409-410` | 删两条 `title`（写入活动 / 打开活动日历） | `:409,410` | 前半复述按钮、后半与本次动作无关 |
| P3-09 | 已改 | `governance/workforce-duty-card.js:88` | 删 `title="对应工作页入口待建"` | `:88` | 不可行动项不挂 tooltip |
| P3-10 | 已改 | `governance/signup-panel.js:298`；`prop/tasks-tab.js:231` | 两处删 `title="作废（软 · 留痕）"`（后果仍在确认弹窗） | `signup-panel.js:298`；`tasks-tab.js:231` | 按钮已写「作废」；软删除是实现词 |
| P3-11 | 已改 | `secretary/todo-tab.js:227,241` | 两处删 `title="材料清单 → 上传/核对 → 提交归档"` | `:227,241` | 可见文字已是「材料与归档」，点进去即见三步 |
| P3-12 | 已改 | `entries/pages/messages-entry.js:84` | placeholder 只留「回复 X」；隐私规则移为常驻 `.help-note` | `:84,87` | placeholder 给格式，不给长期规则；规则本身保留（隐私原因不删） |
| P3-13 | 已改 | `components/feedback/issue-form.js:41,46` | placeholder 改格式示例（「如：报名名单与实际不符」/「如：活动名称 + 时间 + 具体情况」） | `:41,46` | 字段已有 label，placeholder 只做示例 |
| P3-14 | 已改 | `org/taskforce-tab.js:816`（本批 821） | 空态压成「暂无待核条目」 | `:821` | 37 字旁白无当前页可执行动作 |
| P3-15 | 已改 | `entries/pages/activity-entry.js:519,798`（本批 618/921） | 两处改「当前无权查看人员名单。」 | `:618,921` | 删「登录并进入所属支部后可查看」的旁白，保留权限原因 |
| P3-16 | 已改 | `core/session/pending-writes.js:8-33` | 删「病灶 / 175 处 / 113 处 / 为什么不是」沿革，压成 5 行不变式；动作作用域段保留 | `:8-22`（作用域 `:17-26`） | 行内注释只写当前不变式，历史属 ADR |
| P3-17 | 已改 | `components/ui/relation-matrix.js:1-21` | 删支书逐字引语与批次沿革，保留转置 / 列封顶 6 / 人维分页 / 载体单一源 / 窄屏形态 | `:1-16` | 注释应读作当前不变量 |
| P3-18 | 已改 | `data/mock/attendance.js:85-93` | 9 行论证压成 3 条约束（9 月可达 / recordedBy 已确认 / `att900` 与种子 id 空间） | `:80-83` | 约束有用、论证无用 |
| P3-19 | 已改 | `capabilities/prop-workspace.js:12-14,45-47,55-60,62-64` | 删批次与逐字引语，保留「weekly 不得再注册」「注册序须在『工作台』段内」「旧深链别名落 kanban」「页签恒为全量」 | `:11-12,35-36,42-53` | 能力注册表应读作当前 IA |
| P3-20 | 部分已改 | `query-view.js:56,187`；`workflow/engine.js:138,159,225`；`secretary/notification-tab.js:123,151,156`；`ui/status-badge.js:99`；`dashboard/stats.js:116`；`workspace/*.html:32` | `docs/src` 内全部删除「生成唯一 ID / 绑定事件 / 初始化子状态 ×3 / 发布按钮 / 多选切换 / 更新按钮视觉状态 / 立即同步徽章 / 绑定我的考勤弹窗」；`docs/workspace/*.html:32` 的「版心 72rem…本批不改宽度」**未动**（文件所有权不含 `docs/workspace/**`），登记为待收尾 | `query-view.js:56,186`；`engine.js:139,160,230`；`notification-tab.js:122-124,153-158`；`status-badge.js:99`；`stats.js:116`；workspace html 保持 `:32` | `docs/src` 内均系复述下一行；HTML 子项需由 HTML 所有权任务同批删除 |
| P3-21 | 已改 | `docs/help.html:664`（本批 666） | 删「以下四条 ＝ 2026-09-25『文案存量清理』批…」版本叙事注释 | 已删除（无对应行） | 帮助页源码不写搬运史 |

## 二、R7 P3 仍存在 18 条

| 编号 | 现状 | 改前 file:line | 改法 | 改后 file:line | 依据 |
|---|---|---|---|---|---|
| R7-05 | 已改 | `person-profile-sections.js:69,83,93`；`person-entry.js:95-99` | 空值词表单源：constants 文件末新增 `EMPTY_TEXT` / `EMPTY_NOT_APPLICABLE`；自述区「未填写」并入 `—`；自述子表列全空不渲染；档案页改用常量 | `constants.js:1112-1116`；`person-profile-sections.js:8,70,85,95`；`person-entry.js:36,96-99` | 同一屏不再并存三套词表（`—` / 未填写 / 不适用） |
| R7-06 | 已改 | `mock/people.js:66`；`person-entry.js:102-106,217`（本批 102-108,221） | 党委组织员：党小组 / 届别 / 发展阶段显示「不适用」；空串仍保留「未分组」业务态 | `person-entry.js:102-108,118,223,310` | 「不适用」与「漏填」分开表达 |
| R7-07 | 已改 | `disc/attendance-tab.js:1324-1328` | 学号/发展阶段/所属党小组/类别四列：空值 `title="登记时未采集（上传时快照）"`；整列全空不渲染；colspan 按实列数计算 | `:1295-1335` | 快照不可回改，标注语义即可，不补录 |
| R7-08 | 已改 | `org/member-flow-tab.js:255-259` | 学号/届别/备注：空值标「登记时未采集（登记快照）」，整列全空不渲染；空态补「撤销后重新登记是唯一更正路径」 | `:226-270` | 台账为登记快照，空列无信息 |
| R7-09 | 已改 | `settings-entry.js:645-646` | 记录人缺失 → 「系统 / 迁移前记录」；卡头补「迁移前记录无操作人」 | `:648,688` | 审计行不再看起来像漏记 |
| R7-10 | 已改 | `org/talent-tab.js:150-151` | 姓名链接 title 改「查看完整档案（学号 / 党小组可在档案补全）」 | `:149` | 指向既有写入口，不另写表单 |
| R7-11 | 已改 | `disc/attendance-tab.js:1315` | 组会行 title 改「组长 X / 未设组长 · 上传 Y / 未记录」 | `:1330` | 不再用 `—` 猜「有没有组长」 |
| R7-13 | 已改 | `disc/inspection-tab.js:228` | 记录人缺失 → 「登记时未采集（历史导入）」+ title | `:234` | 历史导入行不补录，只标注 |
| R7-18 | **保留** | `server/routes/resources/semantic-routes.js:210`；`signup-write-guard.js:66`；`server/db.js:258` | 未改：三处均在 `server/**`，本任务文件所有权不含服务端 | 同左 | 需服务端单一源任务按 `SECRETARY_AND_DEPUTY_ROLES` / `ROLE_KEYS` 收口 |
| R7-21 | 已改 | `core/domain/material-links.js:15-17` | `SECRETARY_ROLES` 改引 `SECRETARY_AND_DEPUTY_ROLES`；`LEADER_ROLES` 由 `rolesForPage('leader.html')` 派生 | `:13-18` | 角色集单一源，不新造集合 |
| R7-22 | **保留** | `workflow/definitions.js:13-15` | 未改：保留显式声明（工作流语义不含 deputy/org 等），已有「键集 ⊆ ROLE_KEYS 否则 fail-fast」守卫 | `:14-18` | 改由 `ROLE_KEYS` 派生会**扩大**执行角色（改变门禁语义），属行为变更；报告给的替代方案（显式声明 + 守卫断言）已成立 |
| R7-23 | 已改 | `services/branch/workforce.js:242-259` | 保留映射表（模块语义）；新增「`DUTY_DOMAIN` 键集 ⊇ `WORK_MAP_MODULES` id 集」模块级 fail-fast | `:241-263` | 不新造枚举，漏登记即红，不再静默落默认域 |
| R7-24 | 已改 | `services/governance/secretary-overview.js:253-259` | 去掉 `slice(0,5)` 与「+N 人」伪条目，返回完整缺勤名单 | `:249-256` | 需处置名单不截断；折叠由呈现层决定 |
| R7-27 | 已改 | `core/domain/function-catalog.js:55-60` | 六处 `12/10/8/8/10/11 tab` 改为「tab 数见当前工作台」 | `:55-60` | 页签数由 capabilities 注册表决定，文案不写死 |
| R7-28 | 已改 | `core/domain/work-map.js:4`；`data/mock/branches.js:15`（本批 20） | 删「11 项」「模块数 11→14」「现有 46 功能」等固定数字，改指 `WORK_MAP_MODULES` / capabilities 注册表 | `work-map.js:3-6`；`branches.js:20` | 计数单一源，注释不写裸数字 |
| R7-31 | 已改 | `mock/people.js:7-66`；`mock/accounts.js:5-32`；`login-entry.js:60` | 2400012347 何晓峰（第一党小组）role 改 `deputy-leader`，并补同人演示账号 | `people.js:10`；`accounts.js:12`；`login-entry.js:60`（未改） | 副组长身份卡不再借第一组组长登录 |
| R7-34 | 已改 | `mock/prop.js:35-42`；`prop/tasks-tab.js:245` | 8 条任务补稳定键 `sourceRole`（角色键）/ `sourceOrg`（组织型主体 id），`source` 降为展示快照；渲染按键现取标签 | `prop.js:32-43`；`tasks-tab.js:245,252` | 角色改名 / 换人不影响来源归因 |
| R7-35 | 已改 | `mock/taskforces.js:15,58,81,99,116,134,149,165`；`mock/branches.js:34`（本批 39） | 8 个专班 `manager` 改 `ORG_COMMISSIONER_ID`（由 PEOPLE 角色派生）；`secretaryId` 改 `SECRETARY_ID`（同法） | `taskforces.js:5,22,66,90,110,128,147,163,180`；`branches.js:10,39` | 演示数据跟随角色，不写死学号 |

### 同批复核：R7 P3 另 5 条已消解（不重复计）

| 编号 | 现状 | 证据 |
|---|---|---|
| R7-12 | 已消解 | `person-entry.js:388` `focusFields` 已含 `enrollYear` |
| R7-25 | 已消解 | `today-summary.js:41` `UPCOMING_WINDOW_DAYS` 单一源；调用点不再写 7 |
| R7-26 | 已消解 | `disc/attendance-tab.js:537` 注释已不写具体数字 |
| R7-32 | 已消解 | `mock/notices.js` 已无 `read:` / `reads:` 旧布尔种子 |
| R7-36 | 已消解 | `mock/seed.js:131` `deadline: _makeupDeadline()` 相对日期生成 |

## 三、帮助注释 9 处（party-committee-meeting-entry.js）

| # | 现状 | 改前 file:line | 改法 | 改后 file:line | 依据 |
|---|---|---|---|---|---|
| 1 | 已改 | `party-committee-meeting-entry.js:159` | 拒绝态说明改 `.help-note` + `.help-note__link` | `:159` | 帮助入口并入统一帮助注释组件 |
| 2 | 已改 | `:185` | 蓝色扩大提示内的说明改 `.help-note`（`color:inherit` 保留蓝底语义） | `:185` | 同上 |
| 3 | 已改 | `:215` | 「线上召开沿用本场异步表决配置」改 `.help-note` | `:214` | 同上 |
| 4 | 已改 | `:216` | 「这里只列扩大到你的支委会场次」改 `.help-note` | `:216` | 同上 |
| 5 | 已改 | `:259` | 「见帮助 · 支委会页可见范围」改 `.help-note` | `:259` | 同上 |
| 6 | 已改 | `:338` | 「勾选后加入本场议程…」改 `.help-note` | `:338` | 同上 |
| 7 | 已改 | `:383` | 「你是本场应到表决人…」两分支均改 `.help-note` | `:383` | 同上 |
| 8 | 已改 | `:452` | 「见帮助 · 支委会页可见范围」改 `.help-note` | `:452` | 同上 |
| 9 | 已改 | `:510` | 「见帮助」链接改 `.help-note__link` | `:510` | 同上 |

> 9 处均只换载体（ad-hoc `text-xs text-gray-500` → `.help-note`），文字一字未增删。

## 四、验证读数

- `node --test server/test/copy-length-guard.test.mjs`：L1/L2/L3/L4/L6 **通过**；**L5 红**——
  `C6 docs/src/entries/tabs/org/taskforce-tab.js：基线 1 → 现存 0`（P3-14 删掉 37 字空态后基线成僵尸）。当前读数：C6 命中 2 / 基线 3。
- `node --test server/test/copy-master-guard.test.mjs`：N1–N4 **全通过**。
- `node --test server/test/self-evident-copy-guard.test.mjs`：Z1、Z2 **通过**。
- `node --test server/test/doc-line-ref.test.mjs`：R3–R6 **通过**；R1/R2 红，剩余项**均非本批文案引起**：
  - `data-adapter.js:1134/1137/1153/1174/1197/1271`（README-server.md:1134/1207/1208）——该文件正由另一路改造（working tree 已 +44 行）；
  - `activity-entry.js:355`（README-server.md:578）——另一路在 `:60` 插入 1 行 import，全体下移 1 行。
  - 本批曾因新增常量 / 改注释造成的 `constants.js`、`secretary-overview.js` 漂移已消除（常量改为追加在文件末；`secretary-overview` 保持原行数）。

## 五、需 CSS 收尾（`docs/src/styles.css` 禁改，只登记）

1. `.help-note` 缺「继承色」变体：`party-committee-meeting-entry.js:185` 蓝底提示需 `color:inherit`，现用内联 `style`；建议增 `.help-note--inherit { color: inherit; }` 后去掉内联。
2. `.help-note` 现为 `display:block`，在 `.msg-reply` 行内与 `mt-1.5` 工具类配合正常，无新增需求。

## 六、需 HTML / 台账收尾（文件不属本任务）

1. `docs/workspace/{secretary,org,prop,disc,leader,visitor}.html:32`：删除「版心 72rem…本批不改宽度」低信息注释（R6 P3-20 子项；本任务所有权不含 `docs/workspace/**`，故未动）。
2. `server/test/copy-length-guard.test.mjs`：C6 基线删除 `docs/src/entries/tabs/org/taskforce-tab.js` 一条（3 → 2），否则 L5 恒红。
3. `server/test/form-loop-registry.mjs`：`secretary/notification-tab.js` 五处 `line`（226/227/232/479/480）因本批删 4 行低信息注释应 −4（→222/223/228/475/476）。`form-loop-sweep` 按选择器定位、不受影响，`line` 仅作台账定位。
4. `README-server.md`：`data-adapter.js:1134…`、`activity-entry.js:355` 两处行号漂移归属**另一路任务**（非本批文案），需由该任务改准。

## 附：计数

- R6 21 条：**已改 20 / 部分已改 1（P3-20，仅 `docs/workspace/**` 子项因所有权保留）/ 已消解 0 / 保留 0**。
- R7 18 条：**已改 16 / 保留 2（R7-18 跨所有权、R7-22 改变语义故保留）**；另有 5 条同批复核已消解。
- 帮助注释 9 处：**已改 9**。
- 合计：**已改 45 ＋ 部分已改 1 / 已消解 5 / 保留 2**。


---

## 原文件：2026-10/AUDIT_R5_A_WEB_GUIDELINES.md

# AUDIT R5-A · Web Interface Guidelines（7 工作台 / 62 tab）

- 审查路线：A 路（只读；未改任何源文件、未提交 git、未更新 tasks.md）
- 审查基准：`web-design-guidelines` Skill（Vercel Web Interface Guidelines）+ H21 三问
- 范围：`docs/workspace/{secretary,leader,org,prop,disc,visitor,party-committee}.html` 共 62 个 tab，及其共享壳层与组件（`components/shell/*`、`components/ui/*`、`styles.css`）
- 证据口径：`file:line`；另含一次 Chromium DOM 实测（`<base>` 下 `#` / `?` 相对链接的真实 href）与 1024/768 现有截图
- 证据缺口：`.ctx/evidence/2026-10-19/` 只有 768/1024 的工作台截图，**没有 390px 工作台截图**；390px 结论为代码 + 视口规则推演，已在对应条目注明

---

## 一、结论摘要

62 个 tab 的壳层与通用浮窗（`components/ui/modal.js`）整体成熟：对话框语义、背景 `inert`、焦点接管/归还、Esc/遮罩/取消统一、错误行 `aria-invalid` + 聚焦首错都已落地；tab 栏也有 roving tabindex + 方向键。问题不在“有没有做”，而在**少数系统性缺口被 62 个 tab 放大**。

最需要先修的 3 个系统性 P1：

1. **`<base href="../">` 把所有“同文档跳转”打到首页**：7 个工作台的「跳到主要内容」skip link、工作概况的「待办/在办」锚点、组长台「查看本组活动」、以及两处 `?tab=...` 相对链接，全部解析到 `docs/` / `docs/?tab=...`。Chromium 实测：`<base href="https://…/docs/">` 下 `href="#wo-lines"` → `https://…/docs/#wo-lines`。这是**键盘用户的 skip link 直接失效 + 6 个概况页的主指标点击离开工作台**。
2. **焦点可见性两套都失效**：亮色下输入族只用“边框变金”（`#FFD700` on `#FFF` ≈ **1.34:1**，不足 3:1）；暗色下按钮/链接焦点环用的是 `--app-accent-text: #1F2937`（暗底 ≈ **1.15–1.28:1**），而同一规则里先写的党徽金被后一行覆盖，实际永远不生效。
3. **自定义下拉（custom-select）键盘半成品**：触发器只有 `aria-haspopup`/`aria-expanded`，**没有字段名**（`<label for>` 指向被隐藏的原生 select，可访问名只剩当前值），选项是 `div[role=option]` 但无 `tabindex`/`aria-activedescendant`，键盘只能 Esc 关闭、**无法选择任何选项**。所有带 `.input-flat` 的 select 都受影响（检索分面、成员流动、名册、考勤等）。

其余高优先级：6 个 tab 存在**只能鼠标点的行/折叠头**；通知删除**无确认、无撤销**；宣传台归档推进浮层**无 dialog 语义、固定 380px、监听器泄漏**；10 处 4–8 列宽表未启用已有的 `data-responsive="cards"`，390px 直接压成窄列。

**发现计数：35 条（P1 9 / P2 16 / P3 10；模式 26 / 个案 9）。**

---

## 二、62 个 tab 盘点（H21 ① 的前置事实）

| 工作台 | tab 数 | tab 清单（分组） |
|---|---:|---|
| 支书 secretary | 12 | 今天、待办、全局概况（工作台）／活动管理、支委会、党小组、通知发布、上报党委、成员流动（我的职责）／支部分工、知情查看（知情查看）／反馈管理（制度与答复） |
| 组长 leader | 10 | 今天、待办、工作概况（工作台）／活动日历（工作台）／我的处置（制度与答复）／本组活动、考勤管理、考察管理、组员进展（我的职责）／知情查看（知情查看） |
| 组织 org | 10 | 今天、待办、工作概况（工作台）／活动日历（工作台）／我的处置（制度与答复）／成员名册、人才库、思想汇报、专班管理、成员流动（我的职责） |
| 宣传 prop | 8 | 今天、待办、工作概况（工作台）／活动日历（工作台）／我的处置（制度与答复）／宣传任务、项目看板、档案归档（我的职责） |
| 纪检 disc | 8 | 今天、待办、工作概况（工作台）／活动日历（工作台）／我的处置（制度与答复）／考勤管理、复盘、考察管理（我的职责） |
| 成员 visitor | 11 | 今天、待办、工作概况（工作台）／我的处置（制度与答复）／活动动态、项目分工、考勤概况、思想汇报、我的考察、我的复盘（我的职责）／专班动态（知情查看） |
| 党委 party-committee | 3 | 下发通知、支部上报、支部管理（党委治理） |

口径：`secretary/leader/org/prop/disc/visitor` 的能力声明见 `docs/src/capabilities/*-workspace.js`；党委 3 个见 `party-committee-workspace.js:16-34`（2026-10-20 已由 5 缩到 3）。

---

## 三、发现表

> 「模式」= 跨 ≥3 个 tab / ≥3 个调用点重复；「个案」= 单点。严重度按“是否阻断键盘/移动端核心路径”定级，未把纯审美问题升到 P1。

### P1

| 编号 | 位置（证据） | 发现 | 模式/个案 | 严重度 | H21 |
|---|---|---|---|---|---|
| R5A-01 | `docs/workspace/secretary.html:5`（`<base href="../">`）+ `:26`（skip link）；其余 6 个工作台同构；`components/governance/work-overview.js:136-138,461`；`entries/tabs/leader/my-tasks-section.js:52`；同构另见 `workspace/branch-readonly.html:4` + `entries/pages/branch-readonly-entry.js:79` | **`<base>` 破坏同文档锚点**：`href="#main-content"` → `/docs/#main-content`，skip link 把键盘用户带离工作台；概况页「待办 / 在办 / 第四项」三个 `<a href="#wo-…">` 与「查看本组活动」同样落到首页。Chromium 实测 `#wo-lines` → `https://example.org/docs/#wo-lines` | 模式 | P1 | ③ |
| R5A-02 | `entries/tabs/prop/kanban-tab.js:60`；`entries/tabs/party-committee/branches-tab.js:154` | **`?tab=...` 相对链接在 `<base>` 下变成首页 query**：`?tab=archive` → `/docs/?tab=archive`，`?tab=review&branchId=…` 同理；“去档案归档”“N 项待批复”均不可达 | 模式 | P1 | ③ |
| R5A-03 | `components/ui/custom-select.js:304-312`（触发器）、`316-318`（listbox）、`130-145`（option 为不可聚焦 div）、`326-358`（仅 click + Escape）；`components/ui/form-field.js:12-13`（`label for` 指向原生 select）；`styles.css:734-745`（原生 select 仅视觉隐藏，未 `aria-hidden`） | **自定义下拉键盘不可选、且丢失标签**：触发器无 `id`/`aria-labelledby`，可访问名只有当前值；打开后焦点留在触发器，选项不可 Tab/方向键到达；读屏还会遇到一个 1px 的原生 combobox（重复控件） | 模式（全部增强下拉） | P1 | ②③ |
| R5A-04 | `styles.css:14`（`--party-gold:#FFD700`）、`598-601`（`.input-flat:focus` 仅改边框）、`2727-2745`（显式 `outline:none;box-shadow:none`） | **亮色输入焦点 1.34:1**：`.input-flat` / `.cs-trigger` / 登录框聚焦只把边框变党徽金；金 vs 白 ≈1.40:1、vs 页面底 ≈1.34:1，低于 WCAG 1.4.11 的 3:1 | 模式（所有表单控件） | P1 | ③ |
| R5A-05 | `styles.css:2719-2725`（全局 `button/a:focus-visible`）、`:113`（`--app-accent-text:#1F2937` 无暗色覆盖）、`:3411-3427`（暗色 surface `#0B1220/#141D2F`）；同 token 另见 `:2100,2440,4321,4469,4598,4616,4761,4987` | **暗色焦点环不可见**：`outline: 2px solid var(--app-accent-text)` 覆盖前一行的党徽金；深灰 vs 深底 ≈**1.15–1.28:1**，外圈 `rgba(0,0,0,.55)` 也融于深底。键盘用户在深色主题下看不到焦点 | 模式（全站按钮/链接） | P1 | ③ |
| R5A-06 | `entries/tabs/secretary/notification-tab.js:322`（整行 div，唯一详情入口）；`secretary/feedback-tab.js:178`（唯一详情入口）；`leader/review-tab.js:101`、`visitor/review-tab.js:106`、`secretary/group-progress-tab.js:587`（折叠头）；`org/talent-tab.js:216`（卡片跳名册） | **可点 `div` 无 `role`/`tabindex`/`keydown`**：通知与反馈列表回车/空格完全无反应；三个“详情/收起”折叠头无 `aria-expanded`；人才库卡片只能鼠标点（卡内另有链接，故降为 P2 范围） | 模式 | P1 | ③ |
| R5A-07 | `entries/tabs/secretary/notification-tab.js:318`（删除按钮）、`:342-347`（直接 `NoticeStore.remove` + toast） | **通知删除无确认/无撤销**：单击即物理删除（同页 taskforce/归档删除都有二次确认），误点不可恢复 | 个案 | P1 | ②③ |
| R5A-08 | `entries/tabs/prop/archive-tab.js:732-734`（自建 `position:fixed`、`width:380px`）、`:742`（`&times;` 无 `aria-label`）、`:785`（挂 body）、`:796-831`（无 role/focus/焦点归还；非 Esc 关闭时 keydown/outside 监听不注销） | **归档推进浮层是“伪浮窗”**：无 `role="dialog"`/`aria-modal`/标题关联，打开不接管焦点、关闭不还焦点；固定 380px 在 390px 仅剩 2px 边距、375/360px 溢出；取消/确认路径遗留 document 监听 | 个案（组件级缺陷） | P1 | ②③ |
| R5A-09 | `styles.css:4776-4783`（卡式行只在 `[data-responsive="cards"]` 生效）；未启用的表：`disc/inspection-tab.js:121,196`、`disc/makeup-tab.js:111`、`leader/attendance-tab.js:248`、`leader/inspection-tab.js:190`、`org/inspection-tab.js:146`、`leader/write-tab.js:302`、`org/taskforce-tab.js:1015`、`org/talent-tab.js:279`、`leader/members-tab.js:175`、`secretary/work-map-tab.js:113` | **390px 宽表不转卡**：能力已建（`data-label` + `data-responsive`），但只有 5 个调用面采用（disc/attendance、secretary/group-progress、org/member-flow、secretary/committee-meeting、work-overview）；上述 4–8 列表格在 390px 仍按 table 压列，中文逐字换行、操作列挤到不可读 | 模式（10 处表配置） | P1 | ③ |

### P2

| 编号 | 位置（证据） | 发现 | 模式/个案 | 严重度 | H21 |
|---|---|---|---|---|---|
| R5A-10 | `org/taskforce-tab.js:1443-1444,1462-1463,1472-1473`；`secretary/notification-tab.js:381-382,385-386`；`org/member-flow-tab.js:404-405,408-409`；`components/governance/person-edit-modal.js:118-121,257-260`；`secretary/calendar-tab.js:235-236`；`disc/inspection-tab.js:103` | **标签未关联控件**：大量 `<label>` 无 `for`、控件无 `id`/`aria-label`（视觉有标签，语义为零）；议程行两个输入只有 placeholder；纪检搜索框无标签 | 模式 | P2 | ②③ |
| R5A-11 | `party-committee/dispatch-tab.js:134-135`；`org/taskforce-tab.js:1618-1622`；`person-edit-modal.js:328,372,405`；`secretary/notification-tab.js:416-417`；`org/member-flow-tab.js:315,411`（错误容器仅 `hidden`） | **校验错误只发 toast**：无字段级错误、无 `aria-invalid`、不聚焦首错（`openFormModal` 已做对，手写表单没跟上）；错误离字段远、移动端键盘弹起时 toast 可能被遮 | 模式 | P2 | ②③ |
| R5A-12 | `styles.css:72`（`--neutral-400:#9CA3AF`）、`:603-605`（placeholder）；示例 `disc/inspection-tab.js:103`、`org/taskforce-tab.js:99` | **placeholder 对比度 2.42–2.54:1**（`#9CA3AF` on `#FFF/#FAFAF5`），低于 4.5:1；搜索框在无标签时它是唯一提示，影响更大 | 模式 | P2 | ③ |
| R5A-13 | `components/shell/tab-bar.js:239`（组标签 11px，`color-mix(accent 60%, #000)` + 10% accent 底）；`styles.css:2035-2039`（选中 tab 12px，55% accent + 黑） | **页签对比度不足**：金主题下组标签 ≈**3.53:1**、选中 tab ≈**4.12:1**（12px 常规字需 4.5:1）；截图中组标签与选中 tab 同为金色小胶囊，层级也混淆 | 模式 | P2 | ③ |
| R5A-14 | `window.confirm`：`org/taskforce-tab.js:313-315`（连续两次）、`prop/kanban-tab.js:91`、`disc/inspection-tab.js:255`、`prop/archive-tab.js:318`、`secretary/committee-meeting-tab.js:189`、`secretary/workforce-panel.js:289`、`prop/weekly-tab.js:186`、`disc/review-tab.js:474`、`secretary/feedback-tab.js:255`；另有 `leader/write-tab.js:383-390` 子记录删除无确认 | **同一“破坏性确认”三套载体**：原生 `window.confirm`（12 处，含 taskforce 同一次删除连弹两次）、`modal.js` 确认窗（`_mustPressConfirm`）、自建 popover；原生 confirm 不可样式化、不可撤销、不记录上下文，且 taskforce 连续两次 confirm 属过度确认 | 模式 | P2 | ②③ |
| R5A-15 | `feedback-tab.js:178`、`attendance-tab.js:73`、`calendar-tab.js:758,768`、`work-map-tab.js:228`、`visitor/activities-tab.js:70`、`components/record/calendar.js:315,549,559,1018` 等 25 处 | **`transition-all`**：会连 `width/height/box-shadow` 一起过渡，列表 hover 时触发非合成属性；规范要求显式列属性 | 模式（25 处） | P2 | ③ |
| R5A-16 | `components/ui/empty-state.js:19-24`、`components/ui/list-filter.js:272-274`；未采用示例：`visitor/activities-tab.js:238,267`、`visitor/inspection-tab.js:114`、`visitor/thought-report-tab.js:86`、`secretary/group-progress-tab.js:563,583` | **空态两套形态**：单一源只被 7 个文件使用，42 个文件仍手写 `<p>暂无…</p>`；手写版多数无出口动作、无 `role=status`，与 `.empty-state` 的“一句话 + 至多一个动作”口径不一致 | 模式 | P2 | ②③ |
| R5A-17 | `components/shell/tab-bar.js:509-511`（切 tab 只写 localStorage）；`components/shell/workspace-shell.js:617-629`（进入即清掉 `tab/highlight/...`） | **页签状态不反映到 URL**：点页签地址栏不变、浏览器后退不回到上一个 tab、无法分享当前页签；`?tab=` 只在首次进入消费一次，随后被抹掉 | 模式（全部 62 tab） | P2 | ③ |
| R5A-18 | `components/shell/tab-bar.js:249`（`${prefix}-tab-btn` 仅 `transition-colors`，无 `hover:`）；`styles.css` 无 `.tab-btn:hover` | **页签无 hover 反馈**：非选中页签只有文字，鼠标移入无任何变化；与按钮族其它控件不一致 | 模式（62 tab） | P2 | ③ |
| R5A-19 | `entries/tabs/visitor/activities-tab.js:164-173`（`role=tab`）、`:99-105`（只补 `aria-selected`） | **内层视图页签语义不完整**：三个 `role=tab` 无初始 `aria-selected`、无 `tabindex` roving、无 `aria-controls`，也没有对应 `tabpanel`；读屏会把它们当普通页签却找不到面板 | 个案 | P2 | ③ |
| R5A-20 | `entries/tabs/disc/attendance-tab.js:72`（考勤/补课分段钮）；`secretary/work-map-tab.js:228`（平铺/按人） | **分段控件状态只改 class**：无 `aria-pressed`/`role=tab`，读屏无法知道当前段；“激活态”只靠底色 | 模式 | P2 | ③ |
| R5A-21 | `secretary/notification-tab.js:368`（受众 chip）、`:410-412`（只 toggle class） | **受众多选无 `aria-pressed`/分组语义**：选中状态视觉可见、语义不可见；同页通知列表行又是可点 div（见 R5A-06） | 个案 | P2 | ③ |
| R5A-22 | `secretary/feedback-tab.js:189`（`span.tip-trigger`）+ `styles.css:1058-1085`（仅 `:hover::after`） | **hover-only 提示**：提交人说明只存在于 CSS `::after`，键盘无法聚焦、读屏读不到、触屏无 hover；`tip-trigger` 不可聚焦 | 个案 | P2 | ③ |
| R5A-23 | `components/shell/tab-bar.js:270-275`；`styles.css:2070-2095`；截图 `.ctx/evidence/2026-10-19/u10-1024-visitor.png` | **页签箭头/渐隐遮挡页签**：32px 圆形箭头绝对定位压在首/末页签上（点击目标冲突）；可滚时右侧 40px 渐隐会淡化落入该区的页签文字（1024 截图中末枚“我的考…”已被右侧圆钮截断/遮住）——与 2026-10-01 “不再用遮罩淡掉边界页签”的裁定方向相反 | 模式 | P2 | ③ |
| R5A-24 | `components/shell/header.js:229`（通知下拉 `width:320px`）、`:378-389`（条目 `div role=button`）、`:456-461`（Esc 只隐藏，不还焦点） | **通知下拉焦点管理缺失**：焦点在条目内按 Esc 后下拉隐藏、焦点留在被隐藏节点；下拉本身无 `role`/`aria-label`、无 `aria-controls`；320px 固定宽在 320px 小屏会向左溢出（右缘贴铃铛、约差 12px） | 个案 | P2 | ③ |
| R5A-25 | `components/governance/work-overview.js:136-138`（`ariaLabel` 只写“查看待办事项/工作分工表”）、`:459-461`（可见内容是“数字 + 标签”，`aria-label` 覆盖） | **指标带 `aria-label` 吞掉数字**：读屏只听到“查看待办事项”，听不到“2 条待办/3 项逾期”，把概况页最核心的信息从可访问名里删掉了 | 模式（6 台概况） | P2 | ③ |

### P3（低优先 / 一致性）

| 编号 | 位置（证据） | 发现 | 模式/个案 | 严重度 |
|---|---|---|---|---|
| R5A-26 | `workspace-shell.js:338`、`work-overview.js:884`、`visitor/projects-tab.js:172`、`org/taskforce-tab.js:385` 等 30 处 `scrollIntoView({behavior:'smooth'})`；对照 `tab-bar.js:603` 已判 `prefers-reduced-motion` | JS 平滑滚动未统一尊重“减少动效”；全局 CSS 的 `scroll-behavior:auto !important` 不能覆盖显式 `behavior:'smooth'` | 模式 |
| R5A-27 | `components/shell/tab-bar.js:49-93`（骨架/加载行）、`:308-326`（置灰 + `pointer-events:none`） | 加载占位无 `role=status`/`aria-busy`；已有内容被置灰且禁止交互，但读屏与键盘用户没有得到“正在加载”的提示 | 模式 |
| R5A-28 | `docs/workspace/party-committee.html:36`（`<h1>`）+ `components/shell/header.js:276`（顶栏 `<h1>`） | 党委台一页两个 `<h1>`；其余 6 台用 `<h2>` 页标题，唯党委台例外 | 个案 |
| R5A-29 | `docs/src/capabilities/secretary-workspace.js:82,88` | 支书台“支部分工”与“知情查看”都挂在 `groupLabel: '知情查看'`，且第二个 tab 的 `label` 也是“知情查看” ⇒ 同一行里组标签与页签名重复，读起来像两个同名入口 | 个案 |
| R5A-30 | `org/taskforce-tab.js:99`、`disc/inspection-tab.js:103`、`secretary/feedback-tab.js:41`、`prop/weekly-tab.js:120`、`org/taskforce-tab.js:1245` | placeholder 以 `...` 结尾而非 `…` | 模式（5 处） |
| R5A-31 | `components/governance/work-overview.js:468`（`text-gray-400` 的 0）；`visitor/attendance-tab.js:81,93,118`（待录入/无记录） | `#9CA3AF` 承载“0 / 待录入”等仍属信息的文本，对比度 2.42–2.54:1 | 模式 |
| R5A-32 | `core/base/icons.js:40`（`icon()` 默认不输出 `aria-hidden`）；`visitor/activities-tab.js:166,169,172`、`prop/archive-tab.js:924` | 装饰性 SVG 未统一 `aria-hidden="true"`（部分调用点手写、部分漏）；读屏可能读出无名 graphic | 模式 |
| R5A-33 | `secretary/calendar-tab.js:255`（`target="_blank"` 无 `rel`） | 新标签页打开未带 `rel="noopener noreferrer"`；现代浏览器默认 `noopener`，但不符合项目已有写法（`sections/references.js:299` 正确） | 个案 |
| R5A-34 | `docs/workspace/*.html` `<head>`（如 `secretary.html:8-23`）；`theme-init.js:14` 只设 `color-scheme` | 有明暗主题但无 `<meta name="theme-color">`，移动端浏览器地址栏/状态栏颜色不跟随 | 模式（7 页） |
| R5A-35 | `components/ui/modal.js:158-162`（overlay `fixed`）、`:260-276`（淡出 150ms 期间立即解除 `inert`） | 浮窗打开时未锁 `body` 滚动（移动端背景可滚动）；关闭淡出期间背景已可聚焦，存在 150ms 的“焦点落到遮罩后”窗口 | 模式 |

> 说明：`R5A-06` 中 `org/talent-tab.js:216` 因卡内仍有可聚焦链接，单独看为 P2；与其余 5 处合并列在 P1 行，便于按“可点 div”模式一次修完。

---

## 四、模式归纳（H21 三问）

### ① 该不该存在：62 个 tab 里“职责上该有”的是多数，“形态上该合”的是少数

- **职责边界总体成立**：同一 id 的 `今天/待办/工作概况/我的处置/考勤管理/考察管理/思想汇报/知情查看` 是**同名不同权限面**，多数不是重复造页。`我的处置` 5 台共用 `components/feedback/issue-dispatch-view.js`，`工作概况` 6 台共用 `components/governance/work-overview.js`，`成员流动` 支书/组织共用 `org/member-flow-tab.js`——这三处是“同功能一个名字/一份实现”的正确做法。
- **需要合并或改名的候选（建议，不影响本轮结论）**：
  1. **6 台的“今天 / 待办 / 工作概况”三入口指向同一待办数据集**：今天=今日到期摘录、待办=全量列表、概况=计数带。不是错，但用户要在三处判断“该去哪”；建议把三处标题写成范围（“今天要办 / 全部待办 / 分工概况”），不要再出现两个“全部 ›”都落到同一页。
  2. **组织台“成员名册”与“人才库”**：人才库同时有参与/发展表（`org/talent-tab.js:279`），与名册的人员主数据重叠；建议人才库只保留“发展/参与统计”，人员主数据只回名册。
  3. **支书台“知情查看”页签 + 同名组标签**（R5A-29）：至少改一处名称，否则同一行出现两个“知情查看”。
  4. **成员台 11 个 tab**：`思想汇报 / 我的考察 / 我的复盘` 是同一“个人成长记录”对象的三个切面；390px 下 11 个 tab 只能靠箭头横滑，建议合并为“我的成长”下的三个子视图（与 `活动动态` 内层三视图同法），可把一级页签降到 8 个。
- **结论**：不建议为“减 tab”大改 IA；先修“同名/同组重复”和“三入口命名”，收益/风险比更好。

### ② 承载形态是否唯一：有 5 组“同义多载体”

| 语义 | 现有载体 | 结论 |
|---|---|---|
| 破坏性确认 | 原生 `window.confirm`（11 处）、`modal.js::_mustPressConfirm`、自建 popover | 应收敛到 `modal.js` 一套（原生 confirm 仅保留“开发调试”场景） |
| 空态 | `empty-state.js`（7 文件）、手写 `<p>暂无…</p>`（42 文件）、引擎内置空行 | 列表/页面级统一 `emptyStateHtml`；表格空行保留引擎 |
| 加载 | 骨架卡 `tabContentSkeletonHtml`、`TAB_LOADING_BAR_HTML`、各 tab 自写“正在读取…” | 壳层两态保留，tab 内不要再自写加载文案 |
| 筛选 | `list-filter` 引擎、`branch-filter` 共用件、各 tab 手写 `.lf-bar` + input | 手写搜索至少补 `aria-label`，并尽量接引擎 |
| 移动端表格 | `data-responsive="cards"`（4 文件）、`pc-table-scroll` 横滑（党委）、无处理（10 处） | 只有两种合法形态：卡式行或容器内横滑；不允许“直接压列” |

### ③ 信息 / 操作 / 适应学习成本是否最小

- **最大的非必要成本不是“点多”，而是“点不到”**：自定义下拉键盘不可选（R5A-03）、6 处行只能鼠标（R5A-06）、390px 宽表压列（R5A-09）、页签箭头压住页签并淡化文字（R5A-23）。
- **第二类成本是“状态不可见”**：分段钮/chip 只改 class（R5A-20/21）、焦点在亮/暗两套都弱（R5A-04/05）、指标 aria-label 吞数字（R5A-25）、页签不进 URL（R5A-17）。
- **第三类才是“信息多”**：支书 12 tab、成员 11 tab 在 390px 需要横滑 2 屏；但已有分组标签 + 箭头 + 个人顺序偏好，属于可接受范围，优先做“合并个人记录类子视图”而不是删职责页签。
- **页签组标签是“看起来能点、实际不可点”**（`tab-bar.js:239` `pointer-events:none`），且与选中 tab 同为金色胶囊（截图 `u10-768-secretary.png`）；这是典型的学习成本：用户会先点组名。建议组标签改为纯文字小标题（无底色/无胶囊），或明确做成可折叠分组。

---

## 五、建议修复顺序（按“影响面 × 改动成本”）

### 批次 1（P1，都是小改，建议同一批）

1. **修 `<base>` 链接族（R5A-01/02）**
   - skip link 改为绝对页路径：`./workspace/<page>.html#main-content`；或统一在壳初始化时给 `a[href^="#"]` 绑 `preventDefault + scrollIntoView`。
   - `work-overview.js` 的 `#wo-*` 与 `my-tasks-section.js` 的 `#leader-activity-lists` 改同上；`kanban:60`、`branches:154` 改为 `getBasePath() + 'workspace/prop.html?tab=archive'` / `'workspace/party-committee.html?tab=review&branchId=…'`。
   - 验收：键盘 Tab 到 skip link 回车仍在本页；概况页点“待办/在办”只滚动不换页；两个 `?tab=` 链接落到正确工作台。
2. **修焦点可见性（R5A-04/05）**
   - 输入族：恢复 `outline: 2px solid var(--functional-info)`（或 `--app-accent-text` 的深色版）并保留金边，或把金边换成 ≥3:1 的主题深色。
   - 暗色：给 `html.theme-dark` 覆盖 `--app-accent-text`（亮色）/或焦点规则改用 `var(--party-gold)` + 深色补环；删掉同一 rule 内重复的 `outline` 声明。
   - 验收：DevTools 强制 `:focus-visible`，亮/暗两种主题下焦点指示 ≥3:1。
3. **修 custom-select（R5A-03）**
   - 触发器补 `id` + `aria-labelledby`（取原生 select 的 label 文本）、`aria-controls`；原生 select 加 `aria-hidden="true"`（保留表单值）。
   - 打开时把焦点移到选中项/首项；选项 `tabindex="-1"` + `aria-activedescendant`，支持 ↑/↓/Home/End/Enter/Esc；关闭后焦点回触发器。
   - 验收：不碰鼠标，Tab 进入下拉 → ↓ 选值 → Enter 确认 → 值写回；读屏名称为字段标签。
4. **修可点 div（R5A-06）**
   - 通知/反馈列表：整行改 `<a>`（通知→`notice.html?id=`，反馈→详情路由）或 `<button>`；若必须保留 div，补 `role="button" tabindex="0"` + Enter/Space（照 `kanban-tab.js:112-120` 的写法）。
   - 三个折叠头：加 `role="button" tabindex="0"` + `aria-expanded` + Enter/Space。
5. **修破坏性动作（R5A-07/08）**
   - 通知删除：改 `openModal` 确认（显示标题），或删除后 5s toast 撤销。
   - 归档推进浮层：直接改用 `openModal`（role/焦点/Esc/背景 inert 全部复用），宽度走 `size:'sm'`；如必须 popover，至少补 `role="dialog" aria-modal="true" aria-labelledby`、焦点接管/归还、`max-width:calc(100vw-32px)`、四条关闭路径统一注销监听。
6. **补移动端表格（R5A-09）**
   - 上述 10 处配置加 `responsive: true`，并给每个 `<td>` 补 `data-label`（考勤/委员会表已有现成写法可抄）；或对 4 列以内且不可卡式化的表，用 `.pc-table-scroll` 同款容器横滑。
   - 验收：390px 下页面无横向滚动，表格每行以“标签：值”卡片呈现。

### 批次 2（P2，组件/表单层，按文件批量）

7. **表单语义与错误（R5A-10/11）**：先改 5 个高频文件（taskforce、notification、member-flow、person-edit、dispatch）；`label for` + `id` 对齐，错误从 toast 改为字段下 `<p role="alert">` + `aria-invalid` + 聚焦首错（可直接复用 `openFormModal` 的 `showErrors`）。
8. **确认载体收敛（R5A-14）**：原生 `window.confirm` 全量替换为 `openModal`/`confirmNudge` 同款；taskforce 去掉第二次 confirm（保留一次带后果说明的确认）。
9. **对比度（R5A-12/13）**：`--neutral-400` 仅用于非文本/装饰；placeholder 换 `--neutral-500`；组标签改纯文字或把 accent 压深到 ≥4.5:1；选中 tab 文字同样压深。
10. **空态单一源（R5A-16）**：42 处手写 `<p>暂无…</p>` 优先替换页面级空态；每个空态最多一个出口。
11. **页签状态/反馈（R5A-17/18/23）**：切 tab 用 `history.replaceState` 写 `?tab=`；idle tab 加 `hover:bg-*`；箭头改为不覆盖页签的独立槽位（或把页签容器右侧留 40px padding），渐隐宽度收窄到只覆盖 padding 区。
12. **内层 tab / 分段 / chip 语义（R5A-19/20/21）**：统一补 `aria-selected`/`aria-pressed`/`tabindex`；能复用 party-committee 的 `role=tablist + tabpanel` 写法就复用。
13. **hover-only 信息（R5A-22/24/25）**：`tip-trigger` 改 `<button type="button">` + `focus` 显示；通知下拉 Esc 把焦点还给铃铛；指标 `aria-label` 补上数值（如“待办 2 项，查看待办事项”）。

### 批次 3（P3，收口与一致性）

14. 平滑滚动统一封一个 `scrollToEl()`（内部判 `prefers-reduced-motion`），替换 30 处直调。
15. 骨架/加载补 `role=status aria-live=polite` 或 `aria-busy`。
16. 党委台改 `<h2>` 页标题；支书组标签与页签名去重；`...`→`…`；装饰 SVG 默认 `aria-hidden`；`target=_blank` 补 `rel`；补 `theme-color`；浮窗打开锁 body 滚动、关闭时先还焦点再淡出。

---

## 六、验证与局限

- **已实测**：在 Chromium 中构造 `<base href="https://example.org/docs/">` + `<a href="#wo-lines">`、`<a href="?tab=archive">`，`a.href` 分别为 `https://example.org/docs/#wo-lines`、`https://example.org/docs/?tab=archive`，与工作台页面同构（`workspace/*.html` 的 `<base href="../">`）。
- **静态复核**：对比度按 sRGB 相对亮度手算（`#9CA3AF`/白 2.54、金组标签 3.53、金选中 tab 4.12、`#1F2937`/暗底 1.15–1.28、金输入焦点 1.34）。
- **未做**：未启动服务、未跑 Playwright 全链路、未改任何源文件；390px 未做真机截图（证据目录缺 390 工作台图），建议修复批次 1 后补一轮 390 截图回归。
- **未读**：按任务要求未读取 B/C 两路报告，结论独立。


---

## 原文件：2026-10/AUDIT_R5_B_DESIGN_TASTE.md

# 第五轮【脏乱繁】平行审查 · B 路：design-with-taste

- 日期：2026-10-21
- 范围：7 个工作台 / 62 个 tab（只读；未改任何源文件，未提交 git，未更新 tasks.md）
- 唯一加载技能：`design-with-taste`（Simplicity / Fluidity / Delight）
- 独立性声明：未读取本轮另外两路（web-design-guidelines / frontend-design）报告；本报告只依据源码、样式与既有截图/量测证据。

## 0. 审查口径

### 0.1 62 个 tab 的枚举基线（以能力注册声明为准）

| 工作台 | tab 数 | 声明源 |
| --- | --- | --- |
| 支书 | 12 | `docs/src/capabilities/secretary-workspace.js:22-91` |
| 组织委员 | 10 | `docs/src/capabilities/org-workspace.js:30-91` |
| 纪检委员 | 8 | `docs/src/capabilities/disc-workspace.js:24-63` |
| 组长 | 10 | `docs/src/capabilities/leader-workspace.js:28-78` |
| 宣传委员 | 8 | `docs/src/capabilities/prop-workspace.js:22-69` |
| 成员（visitor） | 11 | `docs/src/capabilities/visitor-workspace.js:21-72` |
| 党委 | 3 | `docs/src/capabilities/party-committee-workspace.js:16-34` |
| 合计 | **62** | — |

### 0.2 三条硬约束（影响判级）

1. 这是**党务/组织治理**产品，不是消费级 App。「庆祝式 delight」（confetti、音效、彩带）在本语境下大概率是失礼，不作为减分项；本报告把 Delight 折算为**「结果落在发生地」「数值/状态变化可跟读」「空态有下一步」**三项可迁移的克制性愉悦。
2. 该仓已有极重的**文案与结构守卫**（copy-* / button-system / hex-hardcode / empty-template 等）。任何修复必须复用既有单一源（`empty-state.js` / `modal.js` / `page-frame.js` / `list-filter.js`），不得新造第二套。
3. `.ctx/evidence/2026-10-19/u10-viewport-metrics.json` 的 `tabCount`（12/11/9/9/10/11/5）早于 2026-10-20 IA 批次，**仅用于「页签溢出」结论**，不用于计数。

### 0.3 计数口径

报告中的"处/文件数"均为 `Grep` 命中数（**含定义行与注释行**，因此是量级而非精确调用数）；"tab 数"以能力注册声明为准。所有结构判断都已回到具体 `file:line` 复核。

### 0.4 严重度定义

- **P0**：阻断完成，或造成错误决策/数据误解。
- **P1**：系统性体验失败，跨 ≥5 个 tab 重复出现，用户每日常态可感知。
- **P2**：局部体验失败，或模式已成立但影响面有限。
- **P3**：一致性/工艺瑕疵，不改变可完成性。

---

## 1. 结论摘要

1. **本路未发现 P0。** 62 个 tab 的任务完成路径均可走通；功能区隔（哪个 tab 做什么）在能力注册与页签命名层面是清楚的。**有一项建议主代理复核是否升 P0**：数据源局部读取失败一律 `console.warn` 静默，用户看到的是「空」而不是「坏」（见 F-18），这在治理场景可能诱导错误判断。
2. **最大的问题不是"丑"，而是"没有运动"与"反馈不在发生地"。** 62 个 tab 的内容切换全部是 `innerHTML` 级替换（0 过渡）；全仓 124 处 `hidden` 瞬时切换、171 处整页重渲染；约 600+ 处 `showToast` 调用承担了几乎全部结果反馈——包括「上报党委」「成员流入/流出登记」「批量确认考勤」这类不可轻率的动作。这与 Fluidity 的第一条（"No instant show/hide"）和第二原则（"loading/结果要走向用户要看的地方"）正面冲突。
3. **首屏层级未按自己定的设计系统落地。** `page-frame.js` 已明确"每个 tab 的页面标题用 H2"，但只有支委会真正用了 `renderTabHeader`；党委 3 台是"分区题当页题"；6 台「今天」自带 18px 的 H2；**其余约 52 个 tab 首屏直接以 16px 卡头开场**，页面级与卡级同档，层级塌陷（且页题已有 18/20 两档）。顶栏同时并列 3 枚同权重动作，主 CTA「写入活动」与「我的档案」视觉等价。
4. **同类动作有三种披露策略，互相打脸。** 「写一张表单」：通知发布是全展开常驻；宣传任务登记是 `<details>` 折叠；上报党委是按钮展开。空态则一致地"死胡同"（46 处 `emptyMessage` 中仅 3 处给下一步，其中 tab 内只有 1 处）。
5. **已有可复制的"样板页"**：`committee-meeting-tab.js:238-253`（H2 + 说明 + 单一主 CTA + 两卡 + 帮助注脚）、`todo-tab-shell.js` 的四数带 + 四档列表 + 折叠收件箱、`list-filter` 的"≤8 行不出检索条"。修复应以"把样板铺开"为主，而不是重新发明。

**一句话**：这是一个"信息架构已经想清楚、但交互语言还没长出来"的产品。下一步的收益不在加功能，而在**统一"出现/消失/完成"的语法**。

---

## 2. 发现表

> 证据格式：`文件:行`；截图/量测另注。类型：**模式**＝跨台重复的结构性问题；**个案**＝单点。

### 2.1 Simplicity（渐进披露 / 首屏层级 / 动作位置）

| # | 类型 | 严重度 | 发现 | 证据 | 影响面 |
| --- | --- | --- | --- | --- | --- |
| F-01 | 模式 | **P1** | **页面级标题三档并存、约 52/62 缺页题**：支委会用 `renderTabHeader`（20px）；党委 3 台用 `renderSectionHeader` 出首分区 H2（20px，非页题）；6 台「今天」自带 H2 但用 `text-lg`（18px）；其余约 52 个首屏直接以 16px 卡头开场，"页题=卡头"。设计系统写的"H1=顶栏品牌，每个 tab 页面标题用 H2"未落地，且已落地的页题还有 18/20 两档。 | 规则 `components/shell/page-frame.js:22-24` + `styles.css:414-420`（20px）；页题采用点 `secretary/committee-meeting-tab.js:239`；党委分区题 `party-committee/{dispatch:87,branches:120,review:77}-tab.js`；18px 例 `today/today-tab.js:657`；16px 反例 `prop/tasks-tab.js:64`（页题）与 `:69/76`（卡头）同档、`disc/review-tab.js:234/256/263`、`leader/members-tab.js:150/157`、`todo-tab-shell.js:560` | ~52 tab |
| F-02 | 模式 | **P1** | **顶栏动作全部同权重**：角色徽标 +「我的档案」+「写入活动」+「一键汇报」+ 铃铛同一 `.header-action-btn` 外观；本台主 CTA 用 `btn-ghost`，与「我的档案」「一键汇报」不可区分。违反"One primary action per view"。 | `components/shell/header.js:278-284`；`styles.css:1510-1523`；`entries/workspace/ws-secretary-entry.js:84`（`btn-ghost header-action-btn`）；截图 `.ctx/evidence/2026-10-19/part-a-workbench-1440.png`（右上四枚等权胶囊） | 7 台通用，支书台最重 |
| F-03 | 模式 | **P1** | **"写表单"三种披露策略**：通知发布 6+ 字段全展开常驻首屏；宣传任务登记 `<details>` 折叠；上报党委按钮展开。同类动作三种语法，用户无法形成预期。 | `secretary/notification-tab.js:24-39` + `:69-95`（常驻）；`prop/tasks-tab.js:188-189`（折叠）；`secretary/report-up-tab.js:47-51`（按钮展开） | 通知/宣传/上报 + 各写表单 |
| F-04 | 模式 | **P1** | **空态基本是死胡同**：46 处 `emptyMessage`，只有极少数给"下一步"（tab 内仅 `visitor/projects-tab` 1 处；另 `leader/my-tasks-section`、`activity-materials` 页各 1 处）；其余一律"暂无 X"纯灰字。 | `prop/kanban-tab.js:69-70`；`org/thought-review-tab.js:150,169`；`prop/tasks-tab.js:71,78,87`；`disc/attendance-tab.js:1340`；对照正例 `visitor/projects-tab.js:216-217`、`leader/my-tasks-section.js:51-53`；组件能力 `components/ui/empty-state.js:19-23`（支持 action 但少用） | 30 个文件 / 46 处 |
| F-05 | 个案 | **P2** | **档案归档首屏动作悬空**：页面以折叠的「周期归档报送」条开头 → 紧接着一枚孤立的右对齐「上传材料」（无页面标题、无节标题、无待办摘要）→ 三个可能为空的区块。用户第一眼读不出"这页现在该干什么"。 | `prop/archive-tab.js:84`（周报槽在最前）、`:86-91`（孤立按钮）、`:428-439`（折叠条实现）、`:93-99`（三个区块） | 宣传台 1 tab |
| F-06 | 个案 | **P2** | **纪检考勤首屏两套互斥轴叠放**：一级分段「考勤/补课」紧邻二级视图「确认与录入/数据查看」，下面再叠队列 / 申诉 / 会议录入三卡，且队列卡头下压着两行 12px 说明。首屏先要解析两组同级按钮。 | `disc/attendance-tab.js:190-195`（两组分段）、`:632-645`（队列卡与 2 行说明） | 纪检台核心 tab |
| F-07 | 个案 | **P2** | **支书 12 tab 在桌面仍横向溢出**，且「知情查看」组标签与其内页签同名，读作"知情查看 知情查看"。 | 截图 `part-a-workbench-1440.png`（右侧圆形箭头可见）；量测 `u10-viewport-metrics.json`（secretary `tabScrollWidth:1267` / `tabClientWidth:704@768`、`960@1024`）；`secretary-workspace.js:82`（work-map 组标签）与 `:88`（tf-view 的 label 与 groupLabel 均为「知情查看」） | 支书/组织/组长/成员台 |
| F-08 | 模式 | **P2** | **原生 `confirm/prompt` 与自有模态并存（45 处）**：项目已有带焦点接管、inert、取消语义的 `modal.js`，但大量"确认/填原因"仍走浏览器原生框——不可动画、不可品牌化、移动端样式不可控。 | `prop/kanban-tab.js:91`；`org/taskforce-tab.js:289,313,315,336,842`；`secretary/committee-meeting-tab.js:189`；`prop/archive-tab.js:243,318`；`disc/inspection-tab.js:269,287`；`components/sections/references.js:924-991` | 45 处 / 20+ 文件 |

### 2.2 Fluidity（过渡 / 反馈 / 统一插值）

| # | 类型 | 严重度 | 发现 | 证据 | 影响面 |
| --- | --- | --- | --- | --- | --- |
| F-09 | 模式 | **P1** | **tab 切换零过渡**：`_safeRender` 直接 `tab.render(ctx)`，各 tab 自己 `container.innerHTML=…`；切换前只有 `opacity:0.45 + pointerEvents:none`（且该属性未声明 transition，也是硬切）。全仓没有 tab 内容入场关键帧，只有 modal 用的 `fadeIn/slideUp`。 | `components/shell/tab-bar.js:392`（`Promise.resolve(tab.render(ctx))`）、`:307-326`（`_beginTabLoading` 置灰，无 transition）、`:487-493`（`container.innerHTML = _tabBar.html` 后 `activate`）；`styles.css:3816-3824`（仅 modal 关键帧） | 62/62 tab |
| F-10 | 模式 | **P1** | **瞬时 show/hide 124 处 / 34 文件**。典型：意见反馈"列表↔详情"用同容器互斥切换，还靠 `scrollDetailIntoView` 手工补偿空间错位；自定义下拉每次展开硬切。 | `secretary/feedback-tab.js:72`（detail 默认 hidden）、`:307-308`（列表 add hidden / 详情 remove hidden）、`:319-320`（反向）；`components/ui/custom-select.js:258,317`（`cs-menu hidden`）；`secretary/report-up-tab.js:51,56`；`prop/archive-tab.js:143` | 34 文件 |
| F-11 | 模式 | **P1** | **整页重渲染 171 处 / 53 文件**：提交一行、批准/打回一条、改一个筛选都会重建整个 tab，导致滚动位置、焦点、展开态（除少数 `dataset` 守卫）丢失；页面视觉上"闪一下"。 | `disc/review-tab.js:485,497`（打回/确认后整页重建）、`:405`（沉淀后）；`org/activity-calendar-tab.js:206`（支部筛选 onChange → 全局 `setState({})` 重渲染）；`components/feedback/issue-dispatch-view.js:73,125`（提交一条汇报即重建整 tab）；`party-committee/review-tab.js:99,142`（切子视图/批准后） | 53 文件 |
| F-12 | 模式 | **P2** | **时序语言三套 / 缺"黄金曲线"**：工作台全局 token 是 `ease-out` 150/200/250ms；help 页自带 `cubic-bezier(0.4,0,0.2,1)`；唯一使用 golden curve `cubic-bezier(0.16,1,0.3,1)` 的是**介绍页 about.css**。工作台（62 tab 的主战场）恰恰没用它。 | `styles.css:138-140`；`styles.css:3237`（help 例外）；`about.css:54-55`（golden curve 只在介绍页）；全仓 `cubic-bezier` 仅 4 处 / 2 文件 | 全局 |
| F-13 | 个案 | **P2** | **模态"凭空弹出"**：遮罩 `fadeIn .15s`，面板 `slideUp .2s`（translateY 16px）居中弹出，不从触发器生长/不从边缘进入；叠层（本位 nudge 压在表单窗上）宽度 460 vs 480，**几乎等高**，没有层次差。 | `components/ui/modal.js:160,171`；`styles.css:3821-3824`；`modal.js:34`（`md:480px`）vs `:538`（`width:'460px'`） | 全站模态 |
| F-14 | 个案 | **P2** | **数值不跟手**：指标带/统计条是字符串一次性插值，变化即硬切；`tabular-nums` 只保证等宽，不提供"数数"过渡。 | `components/governance/work-overview.js:455`（`<span class="metric-band__value">`）；`secretary/report-up-tab.js:70-79`；`disc/attendance-tab.js:636-639`；`components/record/todo-tab-shell.js:159-174` | 6 台概况 + 全部统计条 |
| F-15 | 模式 | **P2** | **骨架与实际布局不匹配**：统一骨架恒为"一行标题 + 5 条等高 40px 块"，但首屏可能是日历（3/5+2/5 双栏）、看板（两桶）、宽表（人×活动矩阵）——骨架在撒谎。 | `components/shell/tab-bar.js:63-92`；`components/shell/workspace-shell.js:229`；对照反例 `components/governance/overview-dispatch-bar.js:25-42`（按概况形状给 3 张卡，稍好） | 62 tab 首帧 / 切 tab |

### 2.3 Delight（反馈落点 / 完成感 / 空错态工艺）

| # | 类型 | 严重度 | 发现 | 证据 | 影响面 |
| --- | --- | --- | --- | --- | --- |
| F-16 | 模式 | **P1** | **toast 承担结果反馈（`showToast(` 命中 639 处 / 78 文件，含定义与注释）**：上报党委、成员流入/流出、批量确认考勤、打回/关闭申诉，全部以右下角 2.5s 自动消失的 toast 收尾；成功文案还要等落盘（最长 15s）。结果不在发生地。 | `core/base/utils.js:87-101`（成功等待/超时）、`:104-167`（右下固定 + 2.5s 自动消失）；`secretary/report-up-tab.js:128`；`org/member-flow-tab.js:350,371,447`；`disc/attendance-tab.js:228,261,273` | 78 文件 |
| F-17 | 模式 | **P2** | **完成动作没有"收束"**：批量确认后直接整页重渲染，被确认的行瞬间消失，只剩一条 toast；没有逐行离场、没有原地回执。单条确认/打回同样是"toast + 整页重建"。 | `disc/attendance-tab.js:222-230`（toast → `renderContent`）；`disc/review-tab.js:484-485,496-497`（打回/确认 → 整页重建） | 批处理型 tab（考勤/复盘/成员流动） |
| F-18 | 模式 | **P2（建议主代理复核升 P0）** | **局部数据失败一律静默**：日历/今天/组织日历的多个数据源 catch 后仅 `console.warn`，界面呈"空的"而非"坏的"；用户无法区分"无数据"与"取数失败"，在治理场景会误判。全 tab 级失败只有一张通用错误卡。 | `secretary/calendar-tab.js:1853-1863`（6 个数据源连续静默）、`:1219,1820,1849`；`entries/tabs/today/today-tab.js:341,542`；`org/activity-calendar-tab.js:168`；错误卡 `tab-bar.js:351-359` | 支书/组织/今天等 |
| F-19 | 个案 | **P3** | **空态文案密度两极化**：有的给"事实 + 下一步"（好），有的只有"暂无…"，有的甚至是"请先登录"死胡同。 | 正例 `leader/members-tab.js:140-142`；反例 `org/my-dispatch-tab.js:14`（请先登录）、`visitor/thought-report-tab.js:86` | 全站 |
| F-20 | 模式 | **P3** | **"模板化/事后补丁"痕迹**：六台「工作概况」是 6 个几乎逐字相同的薄壳；纪检台仍用 `MutationObserver + 文本正则` 把"条线缺口"行升级成按钮——去向不是设计出来的，而是渲染后补的（结构一变即静默失效）。 | `entries/tabs/{org,disc,leader,prop,visitor,secretary}/overview-tab.js`（薄壳同构）；`disc/overview-tab.js:34-55,75-81`；对照结构化正例 `components/governance/work-overview.js:164,694-708`（`gapTab` 直接渲染为缺口入口，不靠观察器补） | 6 台概况 |
| F-21 | 模式 | **P3** | **动作/悬停"词汇"漂移**：卡片悬停有 `gray-50` 与 `gray-200` 两档；「导出 CSV」这种动作误用 `btn-tab`（页签族）；「创建活动」用 `btn-md` + 内联色而非动作族。 | `leader/members-tab.js:102` vs `prop/kanban-tab.js:136`；`prop/tasks-tab.js:65`；`leader/write-tab.js:188` | 多 tab |
| F-22 | 正向 | — | **可直接复用的样板**（建议作为修复模板）：①支委会页头+单 CTA；②待办壳的四数带+四档列表+折叠收件箱；③`<details>` 折叠（宣传任务/归档展示）；④`list-filter` 的"≤8 行不出检索条"、空态接 `empty-state`。 | `secretary/committee-meeting-tab.js:238-253`；`components/record/todo-tab-shell.js:6-19,159-174`；`prop/tasks-tab.js:84,188`；`components/ui/list-filter.js:23-24,55-57` | — |

---

## 3. 模式归纳（8 条，按"是否值得先动机制"排序）

### P-A｜"没有运动的产品"（Fluidity 的系统性缺失）
F-09 / F-10 / F-11 / F-12 / F-13 / F-15 是同一根因的六个面：**所有状态变化都收敛为 `innerHTML` 或 `hidden` 的瞬时替换**，唯一有动画的组件是 modal（且只淡入）。因此：
- tab 之间没有空间关系（不知道"从哪来、到哪去"）；
- 列表↔详情没有层级关系（`feedback-tab.js:307-320` 是同容器互斥，最坏的一种）；
- 骨架形状撒谎，反而放大了替换时的突兀感。

**这一条不修，后面所有细节修复都会被"闪一下"吃掉。**

### P-B｜"反馈外置"（toast 当作万能回执）
F-16 / F-17 / F-19：639 处 toast 说明团队已把"结果提示"抽象成一句话 + 一个右下角气泡。问题不在 toast 本身，而在于**重要结果没有留下任何可回看的就地痕迹**（除了列表里新增的一行）。对"上报党委 / 成员流动"这类动作，用户需要的是"这一条现在到哪一步了"，而不是 2.5 秒后消失的"已提交"。

### P-C｜"页面骨架没有落地"（首屏层级塌陷 + 动作悬空）
F-01 / F-02 / F-05 / F-07：设计系统已经把 H1/H2/H3 与"一页一主 CTA"写清楚（`page-frame.js`），但只有 10 个 tab 有页题（其中 6 个还是 18px 的自带 H2），其余约 52 个 tab 的"页"是隐形的，首屏由卡片拼成，动作按钮漂浮在右上角。叠加顶栏 3 枚等权动作，用户在首屏**读不出"这一页的主语"**。

### P-D｜"披露策略各自为政"
F-03 / F-04 / F-06 / F-08：同样是"写表单"，折叠/展开/常驻三种；同样是"确认"，自有模态与原生 `confirm` 两套；同样是"空"，有的给下一步有的不给。这不是审美差异，而是**没有一份"交互形态选择表"**导致每个开发者就事论事。

### P-E｜"空与错的二值化"
F-18 / F-19 / F-04：空态被当成"没有数据时的占位"，没有被当成"第一次使用的引导"；错误态被压缩成"整页失败卡"或"静默 console"，中间态（局部失败、部分加载）缺失。最危险的是"取数失败 → 看起来像空"。

### P-F｜"动效/数值/控件的工艺层未统一"
F-12 / F-14 / F-21：缓动三套（工作台 ease-out / help / 介绍页 golden curve）、数值硬切、动作族漂移。这些单看都是 P2/P3，但它们是"产品是否被人认真对待"的直觉来源（skill 的 "every pixel looks placed by someone who cares"）。

### P-G｜"样板已经存在，但没有被复制"
F-22 与 F-20 对照：`committee-meeting` 已经证明"H2 + 一句说明 + 单一主 CTA + 两卡 + 帮助注脚"这套语法可行且好看；`todo-tab-shell` 已经证明"四数带 + 四档列表 + 折叠收件箱"能压住信息量。问题不是"不会做"，而是**没有把样板变成默认**。

### P-H｜"模板化 UI"的判定
严格说，本仓的"重复"多数是**同构的业务面**（5 台我的处置共用 `issue-dispatch-view`、6 台待办共用 `todo-tab-shell`、6 台概况共用 `work-overview`），属于正确的单一源复用，**不算无意图的模板化**。真正带"模板味"的是：
- 6 个 overview 薄壳 + 纪检台的 `MutationObserver` 补丁（F-20）——结构同构但能力靠事后补；
- 所有 tab 共用同一张"5 条灰条"骨架（F-15）——与内容无关的通用占位；
- 指标条/统计条一律"数字 + 灰标签"（F-14）——没有根据角色/紧迫度做选择性强调。

---

## 4. 建议修复顺序（按"机制先行 → 结构 → 反馈 → 工艺"）

> 本节只给建议，不改代码。每批都建议先落**单一源 + 守卫**，再铺页面，避免第 N 个 tab 又写出第四种语法。

### 第 0 批｜机制（1 个组件 + 2 个 token，收益覆盖 62 tab）
1. **新增"内容切换"原语**（建议 `components/ui/view-transition.js` 或收敛进 `tab-bar`）：
   - tab 切换：旧内容 120–150ms 淡出（`ease-in`）→ 新内容 280–320ms 淡入 + 8–12px 位移（`cubic-bezier(0.16,1,0.3,1)`）；方向按"页签左右顺序"决定位移方向；
   - 同容器互斥（列表↔详情）：改为"详情从行位置展开/滑入"（`feedback-tab`、`mydispatch-detail`、`report-up` 表单三处先试点）；
   - 尊重 `prefers-reduced-motion`（全局兜底已存在，`styles.css:3833-3842`，无需另写）。
2. **统一缓动 token**：把 `--transition-*` 换成 golden curve（进入 `cubic-bezier(0.16,1,0.3,1)` / 离开 `cubic-bezier(0.4,0,1,1)`），help 页的 `--help-ease` 并入同一套（`styles.css:138-140,3237`）。
3. **给"局部失败"一个中间态**：`list-filter` / 各 tab 的 catch 统一走一个 `inlineErrorHtml(scope, retry)`（复用 `empty-state` 的排版），至少让"取数失败"与"没有数据"在视觉上不同（F-18）。**建议此条由主代理评估是否按 P0 处理。**

### 第 1 批｜结构（首屏能不能读懂）
4. **H2 铺开并统一字号档**：把 `renderTabHeader` 铺到缺页题的约 52 个 tab；页题统一 20px / 说明 12–13px；把「今天」的 18px 自带 H2 与党委"分区题当页题"一并归并，卡头降到 14–16px，杜绝"页题=卡头"（F-01）。可先做使用频次最高的 12 个：今天 / 待办 / 工作概况 ×6 / 我的处置 ×5。
5. **顶栏主 CTA 收敛**：`.header-actions` 只保留 1 枚实心/描边强调的主 CTA（本台写动作），其余降为图标或次级；若「写入活动」确为支书台主 CTA，应给它唯一的强调外观（F-02）。
6. **导航溢出治理**：支书台把"我的职责"6 枚按对象收成 3 枚（活动 / 会议 / 成员），或引入"更多"折叠；同时修掉「知情查看 知情查看」叠词（F-07）。
7. **披露语法统一**：制定一张"交互形态选择表"——生成类表单一律 `details` 折叠或按钮展开（禁止常驻），确认/填理由一律 `openModal`（禁止原生 `confirm/prompt`），空态一律"事实 + 一个下一步"（F-03/F-04/F-08）。

### 第 2 批｜反馈（结果回到发生地）
8. **关键 8 个动作就地回执**：上报党委、成员流入/流出、批量确认考勤、打回申诉、归档、发布通知、提交复盘、确认交接——在这些动作的容器内留一行"已完成 + 时间 + 下一步"，toast 只作辅助（F-16/F-17）。
9. **完成动效克制化**：被确认的行 200ms 收拢离场，计数（待确认 N）同步递减并做 400–600ms 数值插值；不做礼花（语境不合）（F-14/F-17）。
10. **数值插值铺到指标带**：`metric-band` / 统计条统一走一个 `animatedNumber`（可复用 `tabular-nums`，避免布局跳动）。

### 第 3 批｜工艺（"有人认真对待"的直觉）
11. **骨架按内容塑形**：至少三型——日历型（双栏 grid）、列表型（行高 44–56px，条数按视口）、表格式（表头 + 行）；切 tab 时不再统一 5 条灰条（F-15）。
12. **动作族与悬停归并**：`btn-tab` 只做页签；动作统一 `btn-accent / btn-accent-soft / btn-outline / btn-ghost`；卡片悬停统一一档（建议 `gray-50`）；修掉 `tasks-tab.js:65`、`write-tab.js:188`（F-21）。
13. **空态与错误态巡检**：把 46 处 `emptyMessage` 过一遍，凡"用户在此处本来可以做一件事"的，补一个出口；"请先登录"改为可跳登录的可读卡（F-04/F-19）。

### 验收建议（供主代理落 spec 时参考）
- 每个修复批次配一条**真机探针**：录屏 0.5x 回放，检查"是否有元素瞬移"；页面切换必须能"跟着元素走"。
- 新增一条守卫：`tab` 内容切换必须经统一原语（禁止裸 `container.innerHTML` 首屏替换）；空态必须经 `empty-state` 且带动作或显式 `no-action` 理由。
- 第 0 批完成后先做 3 个 tab 的样板回放（今天 / 我的处置 / 考勤管理），确认"运动语法"成立后再铺 62。

---

## 5. 附：本路与其他两路可能的交界（供汇总时对齐，未读对方报告）

1. **首屏密度**：F-01/F-06 与"布局/间距"视角高度重合，建议合并为一条"首屏层级"共识。
2. **空态**：F-04 与"文案"视角重合；本路的判据是"有没有下一步"，文案视角可能是"句子是否像人话"，可互补。
3. **原生 confirm**：F-08 可能被另两路归为"一致性"或"可用性"；本路判据是"不可动画 + 不可控样式"，属 Fluidity。
4. **可能的真分歧**：Delight 是否应当"更热闹"。本路立场：本产品适用"克制性愉悦"（数值跟手、结果落点、完成收束），不建议引入庆祝式动效；若另两路主张更强表达，请主代理裁定。


---

## 原文件：2026-10/AUDIT_R5_C_FRONTEND_DESIGN.md

# AUDIT R5-C · 前端设计（只读平行审查）

> 仓库：`d:\GitHub\GSM1921-SOP`　审查日期：2026-10-21　审查路：R5-C（只读）
> 范围：7 个工作台共 **62 个 tab**（`secretary` 12 / `org` 10 / `prop` 8 / `disc` 8 / `leader` 10 / `visitor` 11 / `party-committee` 3）
> 方法：静态通读 7 份能力注册 + 62 个 tab 声明及主要渲染实现；真机登录 7 台在 1440×900 / 390×844 下逐 tab 渲染，量测字号、卡片数、溢出、页签几何并截图。
> 纪律：未修改任何源文件、未提交 git、未更新 tasks.md、未读取本路之外的两份 R5 报告。

---

## 一、结论摘要

**总体判断：桌面端「能读、能用」，但视觉系统在 62 个 tab 之间没有真正落地；问题集中在「页签条、页面标题、窄屏表格、字号令牌、色彩语义」五处，呈模式化复现，不是零散手滑。**

- **P0：0 条。** 没有阻断性缺陷；390px 下全站无横向页面溢出（`document.scrollWidth == innerWidth`，7 台实测）。
- **P1：7 条模式。** 页签分组胶囊吃宽度（1440 就有两台末页签被藏；390 只剩 3 个 tab）、页面标题层级缺失（**47/62 无 H2、17/62 连 H3 都没有**）、窄屏宽表未转卡（390 下人才库/考察表被压成竖条）、字号双标（10px 令牌与 12px 工具类并存）、金色语义超载、金色派生文字对比度不足（3.89–4.46）、无卡无标题的空壳页。
- **P2：13 条，P3：3 条（合计 23 条）。** 主要是子导航四套语法、行内动作/状态列噪声、矩阵列头截断、重复与自明文案、密度两极。
- 值得保留的正确做法：`今天` 页「单一轴 + 3px 紧迫度色条」的信息自陈、懒加载骨架占位、统一检索引擎的分页、已 opt-in 的卡式行（支委会表 390px 实测 `thead` 隐藏且每格有 `data-label`）、动效总体克制（全 tab 仅 2 处 `animate-*`、0 处渐变/缩放）。

**如果只修三件事**：① 页签条去掉分组胶囊（或只在宽屏保留为竖线）；② 每个 tab 补且只补一个 H2；③ 所有 ≥5 列的表格在 ≤640px opt-in 卡式行。这三件能消掉本轮约 60% 的「乱」。

---

## 二、实测底账（7 台 62 页签）

| 工作台 | 页签数 | 分组胶囊 | 1440 页签条（scrollWidth / clientWidth） | 1440 被藏页签 | 390 可见 / 总数 |
|---|---:|---:|---|---|---:|
| 支书 `secretary` | 12 | 4（工作台/我的职责/知情查看/制度与答复） | **1267 / 1152** | 反馈管理 | 3 / 12 |
| 组织 `org` | 10 | 3（工作台/制度与答复/我的职责） | 1064 / 1064 | — | 3 / 10（条带仅 270px，另有「发布招募」占位） |
| 宣传 `prop` | 8 | 3 | 1152 / 1152 | — | 3 / 8 |
| 纪检 `disc` | 8 | 3 | 1152 / 1152 | — | 3 / 8 |
| 组长 `leader` | 10 | 4（工作台/制度与答复/我的职责/知情查看） | 1152 / 1152 | — | 3 / 10 |
| 成员 `visitor` | 11 | 4（工作台/制度与答复/我的职责/知情查看） | **1203 / 1152** | 专班动态 | 3 / 11 |
| 党委 `party-committee` | 3 | 1（党委治理） | 1280 / 1280 | — | 3 / 3 |
| **合计** | **62** | **22** | — | 2 | 390 普遍仅 3 个可见 |

其它底账：

- **标题层级**：15/62 有 H2（今天×6、概况×6、支委会、支部上报、支部管理）；47/62 无 H2；**17/62 连 H2/H3 都没有**（我的处置×5、活动动态、项目分工、考勤概况、思想汇报、我的考察、项目看板、档案归档、党小组、上报党委、专班管理、组员进展、知情查看、专班动态）。
- **字号**：Tab 内容区 DOM 实测同时出现 11 / 12 / 13 / 14 / 16 / 18 / 20 / 26px；全仓 `text-[11px]` **315 处**、`text-xs`（12px）**1630 处**，而 `--text-xs` 令牌值为 **10px**。
- **卡片**：`card … p-5` 39 处、`card … p-4` 29 处；另有 5 个「我的处置」用裸 `rounded-xl bg-white p-3`；**10 个 tab 实测 0 张 `.card`**。
- **表格**：13 个直接 `renderFilteredList({ table: {…} })` 配置中仅 1 个（成员流动）开 `responsive: true`；支委会两表经 `renderDataTable` 另行 opt-in；其余 **11 处引擎表 + 2 处手写业务表**（党委支部目录、成员范围表）在 ≤640px 仍是表格。
- **动效**：tab 目录下 `animate-*` 2 处（骨架 pulse、loading spin）、`transition-all` 7 处、`hover:shadow* / hover:-translate` 9 处、`bg-gradient` 0 处、`active:scale` 0 处。

---

## 三、发现表

> 每条均标注「模式 / 个案」与严重度；证据优先给 `file:line`，并附本轮真机截图（`.ctx/evidence/2026-10-21/R5C/`）。

### P1（7 条）

| ID | 类型 | 位置（file:line / 证据） | 现象与判据 | 最小修复建议 |
|---|---|---|---|---|
| **C-01** | 模式 | `docs/src/components/shell/tab-bar.js:229-242`、`:249`、`:270-275`；`styles.css:2053-2096`；截图 `secretary-1440.png`、`visitor-1440.png`、`secretary-390.png`、`org-390.png` | **分组胶囊是第二套导航，和页签抢同一行。** 22 枚胶囊合计 258px（secretary/visitor，占 1152 的 22%）；去掉后 secretary 1009、visitor 945 均能一屏放下，现状 1267/1203 在 **1440 就必须横向滚动**、各藏 1 个末页签。390px 下秘书/成员台 258/358＝**72%** 的条带宽度被不可点的胶囊占用（组织台实测 191/358≈53%），只剩 3 个 tab；右箭头（x 342–374）实测压住「我的职责」胶囊（x 287–354）12px。胶囊带 `pointer-events:none`（`tab-bar.js:239`）却与选中页签同色同形。 | 桌面端分组改为 1px 竖线/留白，不再画胶囊；≤1024px 不渲染 `groupLabel`；箭头移出滚动容器或给滚动区预留 40px 右内边距；`aria-hidden` 保留。 |
| **C-02** | 模式 | `docs/src/components/shell/page-frame.js:27-38`；`today-tab.js:657`；`work-overview.js:513`；`review-tab.js:77`；`branches-tab.js:121`；`leader/members-tab.js:150,157`；`leader/write-tab.js:196,199`；`leader/inspection-tab.js:150`；`secretary/group-progress-tab.js:403,438`；`secretary/work-map-tab.js:239` | **每个 tab 的「页名」没有统一承载。** 47/62 无 H2；17/62 连 H2/H3 都没有；H2 出现 20px（概况/支委会）、18px（今天）、16px（党委两页）三种尺寸；另有 **8 处把 `.card p-4` 的卡头写成 H4 + 16px + semibold**（既越级又与卡标题同号），例如「卡点/进度/本组创建·承办/可见活动/本组活动考察明细/选择党小组/组员汇报/责任关系表」。工作台外层标题本身是 H2 20px（`docs/workspace/secretary.html:36`），与 tab 内 H2 同层同号，形成「支书工作台 / 支委会」两个 20px 标题上下相压。 | 先把 17 个无标题 tab 补成 `renderTabHeader`（唯一 H2）；今天 H2 由 18 改 20；党委两页的 `renderSectionHeader` 升为页级 H2 或降为 H3；8 处卡头改为 **H3 + 14px**（§3.2.2 内嵌面板档），不再用 H4 冒充分区。 |
| **C-03** | 模式 | 引擎表未 opt-in：`disc/inspection-tab.js:121`、`:196`；`disc/makeup-tab.js:111`；`leader/attendance-tab.js:248`；`leader/inspection-tab.js:190`；`leader/members-tab.js:175`；`leader/write-tab.js:302`；`org/inspection-tab.js:146`；`org/talent-tab.js:279`；`org/taskforce-tab.js:1015`；`secretary/work-map-tab.js:113`；手写表：`party-committee/branches-tab.js:133`、`:67`。证据：`org-人才库-390.png`、`disc-考察管理-390.png`、`secretary-支委会-390.png` | **≤640px 只有被守卫点名的表会转卡。** 390px 实测：人才库「活动参与汇总」表 392px、9 列、`thead` 仍显示、`td` 无 `data-label` → 姓名被压成竖排（「罗/文/杰」），数字列挤成 1 字宽；考察「督办清单」6 列同样被压成竖条。对照组的支委会表（支委构成）`thead display:none`、5 个 `data-label` 齐全，说明机制本身没问题，是**覆盖率**问题。 | 所有 ≥5 列的表（引擎 + 手写）统一 `responsive: true` / `data-responsive="cards"` 并逐格补 `data-label`；把 `responsive-cards-guard` 的判据从「点名 6 个文件」改为「扫描所有 `table: {` 且列数 ≥5」。 |
| **C-04** | 模式 | `styles.css:145`（`--text-xs: 0.625rem` = 10px）、`:409-413`（页面导语用它）、`:1534-1537`（角标 10px）、`:1759-1763`（0.65rem）、`:5143-5166`（浮窗错误/legend 用它）；`tab-bar.js:239`（11px）；`today-tab.js:192,226`；`roster-tab.js:228` | **同名令牌两套值 + 10px 正文。** `--text-xs` 是 10px，Tailwind `.text-xs` 是 12px；两者同页并存。tab 页导语（`支委会` 的「支委身份由支书配置…」）实测 **10px**，浮窗错误文案、图例同样 10px。`text-[11px]` 315 处被大量当作日期/meta（`today-tab.js:192` 截止日、`:226` 发布日期），而 §3.2.2 规定 meta＝12px；同一语义层在名册是 12px、在今天页是 11px。 | 把 `--text-xs` 改为 0.75rem，或把 7 处消费点迁到 `text-xs`；11px 只保留给「600 字重 + 字距」的 Overline 标签；meta 统一 12px。 |
| **C-05** | 模式 | 逾期：`today-tab.js:183-186`（`--functional-error` + `text-red-600`）vs `todo-tab-shell.js:161,171`（warning）＋ `DESIGN_SYSTEM.md:523-525`；子导航选中：`styles.css:1398-1402`（`.btn-tab.active` 用 `--primary-*` 红）＋ `disc/attendance-tab.js:193-194`；页签选中：`styles.css:2035-2039`（accent 金）；访客 CTA：`visitor/activities-tab.js:31`（内联 `--party-red` 实底） | **同一语义多种颜色。** ①「逾期」在今天是错误红、在待办是警告琥珀，违反 §2.10「逾期＝warning，error 只给阻断/失败」；② 同一屏上级页签选中是金、二级「确认与录入」选中是党建红（`disc-attendance-1440.png`），出现两个「选中色」；③ 成员台主题色是金，主行动「去报名」却是党建红实底（`visitor-activities-1440.png`）。 | 今天页逾期改 warning（与待办同源）；`.btn-tab.active` 跟 accent 或统一中性下划线；访客「去报名」改用 `.btn-accent`。 |
| **C-06** | 模式 | `tab-bar.js:239`（分组胶囊 `color-mix(accent 60%, #000)` on `accentRgba`）、`:249` + `styles.css:2035-2039`（选中页签 55%）；`styles.css:3671`（`.badge--gold` #A16207 on #FDE68A）；`components/ui/badge.js:7-10`（注释声称「≥ AA」） | **金色派生文字对比度不足（按 WCAG 公式、以 0.14 金底合成后计算）：** 分组胶囊 **3.89:1**（11px/600）、选中页签 **4.46:1**（12px）、「主题党日」金徽章 **3.95:1**（11–12px）。三者均低于普通文字 4.5:1；`badge.js` 的「同样 ≥ AA」注释与实测不符。截图 `secretary-1440.png`（金胶囊）、`org-talent-1440.png`（金徽章）。 | 分组/选中文字再压深一档（如 accent 45% 黑）或提高淡底不透明度；`badge--gold` 字色改 `#92400E` 一档并复测；把对比度纳入守卫。 |
| **C-07** | 模式 | `components/feedback/issue-dispatch-view.js:48-56`；`entries/tabs/visitor/projects-tab.js:215-217`；`entries/tabs/visitor/activities-tab.js:163`；`docs/workspace/visitor.html:36` | **无标题、无容器的「空壳页」。** 「我的处置」在 org/prop/disc/leader/visitor 五台复用：无 H2/H3、无页面标题，用 `<p class="text-xs font-medium">待我处理 · N</p>` 冒充分区标题（违反 §3.3.1），容器是两块裸 `rounded-xl bg-white p-3`（不是 `.card`）。成员台 5 个 tab（活动动态/项目分工/考勤概况/思想汇报/我的考察）实测 **0 张卡片、0 个标题**；项目分工整页只有 3 枚子视图按钮 + 一句居中空态（`visitor-projects-1440.png`），页面标题是通用的「工作台」。 | 先给 5 台「我的处置」套 `.card` + H2；成员台 5 个 tab 补页级 H2 与承载容器；空态统一 `emptyStateHtml`。 |

### P2（13 条）

| ID | 类型 | 位置（file:line / 证据） | 现象与判据 | 最小修复建议 |
|---|---|---|---|---|
| **C-08** | 模式 | 子导航：`tab-bar.js:249`（金胶囊）、`styles.css:1398-1402`（红胶囊）、`styles.css:470-493`（黑下划线）、`visitor/projects-tab.js:115`（内联 accent 胶囊）；行操作：`org/roster-tab.js:266-268`（`btn-accent-soft` + 原生 sky 链接 + 覆写 `btn-danger`）；空态：`components/ui/empty-state.js`、`today-tab.js:436,443`（圆点+文字）、`projects-tab.js:215-217`（裸居中） | **同一层级动作有 4 套选中语法、3 套行操作、3 套空态。** 用户每换一个 tab 就要重新学「哪个是当前视图」。名册一行三枚按钮还同时出现金/蓝/红三种色义（编辑/档案/移出），蓝色「档案」既不是主题色也不是状态色。 | 抽一个 `segmented-control`（默认中性下划线或 accent）替换四处；行操作统一 `btn-accent-soft / btn-outline / btn-danger` 三档；空态一律 `emptyStateHtml`。 |
| **C-09** | 模式 | `components/record/todo-list.js:124-139`（「更多」）；`leader/write-tab.js:220`（「发布本组通知」）；`leader/review-tab.js:75`（「未提交」）；证据：`secretary-待办-1440.png`（「更多」×6）、`leader-write-1440.png`（「发布本组通知」×8、「待归档」×18）、`leader-members-1440.png`（红色「未提交」×12）、`secretary-overview-1440.png`（「去待办」×4） | **行内动作/状态列变成「噪声列」。** 每行一个同款按钮/徽章，整列形成高饱和色带；「更多」不说明打开什么；「未提交」用错误红铺满 12 行，把常规未完成读成 12 个故障。 | 高频动作留 1 个主键，其余收进行尾「…」菜单；「未提交」改中性/琥珀；批量动作上提到卡头。 |
| **C-10** | 模式 | 矩阵：`components/ui/relation-matrix.js:96-98`（`max-w-[112px] truncate` + 仅 `title`）、`:126-128`（hint）；分支表：`party-committee/branches-tab.js:133-135`、`:148-149`、`:166`；概况表：`work-overview.js:59`；截图 `disc-inspection-1440.png`、`party-committee-branches-1440.png`、`org-overview-1440.png` | **表格/矩阵承载失准。** ① 矩阵 3 个列头都截成「7月主题党日：…」，触屏无法 hover 看 `title`，列不可区分；② 党委「支部管理」10 列 1 行，7 个指标格里「活动 1 / 35」「专班 1 / 8」无单位，且同屏两枚金色主按钮（新建支部/支部设置）；③ 概况表「负责人」列在 org/prop/disc/leader/visitor 五台恒为同一值（组织委员/普通成员），占 ~20% 宽度零信息。 | 列头改两行 `line-clamp-2`，把可区分后缀（日期/期次）前置；≤3 行分支改用摘要卡；「负责人」在单角色台隐藏或并进首列。 |
| **C-11** | 模式 | `visitor/thought-report-tab.js:79` + `services/governance/thought-report.js:106`；`leader/members-tab.js:141-142`；`org/member-flow-tab.js:238`；`org/roster-tab.js:215`；`disc/inspection-tab.js:610`；`disc/attendance-tab.js:642`；`leader/attendance-tab.js:52`；`org/talent-tab.js:127`；`issue-dispatch-view.js:56`；`prop/kanban-tab.js:60-61` | **重复文案与「此地无银」。** 思想汇报同一规则在一行内说两遍（左灰「建议 1500…少于 1200…」、右橙「当前 0 字 · 少于 1200 字…建议 1500…」）；4 处空态用「下一步：…点上方/下方…」教用户看就在眼前的按钮；考察管理一段 130+ 字 11px 说明解释列义；「以人为第一列」是内部设计术语，两次出现在用户界面；「可回看本浏览器提交…换设备后无法回认」把 localStorage 机制讲给用户。 | 每个空态只留「一句状态 + 一个动作」；规则说明移 help；删除实现术语与浏览器存储解释；思想汇报只保留右侧实时计数。 |
| **C-12** | 个案 | `secretary/feedback-tab.js:21-26`；`secretary-390.png` | 390px 下「反馈管理」被右侧 `0 条` 徽章挤成 **「反馈管 / 理」两行**（h3 无 `min-w-0`/`whitespace-nowrap`），标题区高度翻倍；同页顶部还有一条 12px 的「开源讨论集思广益；支书保留处置权（指派/审核/状态/隐藏/合并）」自明说明。 | 标题行 `flex-wrap`，标题 `whitespace-nowrap`；说明行删除或移入帮助。 |
| **C-13** | 个案 | `entries/workspace/ws-org-commissioner-entry.js:42-46`；`org-390.png` | 组织台把主 CTA「发布招募」塞进页签行右侧：390px 下按钮被裁成「发布招」，滚动区可用宽从 358 → **270px**，10 个页签只剩 3 个可见。按钮本身是内联样式 + `onmouseover/onmouseout`，未走按钮族。 | ≤640px 把该 CTA 移出页签行（放卡头或底栏）；改用 `.btn-accent`。 |
| **C-14** | 个案 | `components/shell/header.js:259-262`；`secretary-390.png`、`org-390.png` | 390px 短名规则取「前两字 + 党支部」，把「光华管理学院本科生党支部」显示成 **「光华党支部」**——不是截断，而是改变组织名语义（可能被读成另一个支部）。 | 用真正的省略号 + `title` 全文，或配置化的 `shortTitle`，不要按字数切。 |
| **C-15** | 模式 | 过密：`disc/inspection-tab.js:99,610`、`disc/attendance-tab.js:642`、`leader/attendance-tab.js:52`、`disc-inspection-1440.png`；过空：`prop-kanban-1440.png`、`visitor-projects-1440.png`、`secretary-1440.png` | **同站密度两极。** 考察管理一屏 4 张卡 + 3 段导语 + 表格 + 矩阵，信息压到 11px；项目看板只有 2 列（待启动 0 / 进行中 1），左列整块空白；成员台项目分工整页留白 > 70%。同为「工作台」，一边读不完、一边像未加载。 | 过密页把规则导语移 help、把「督办清单」与「考察总表」合成一个切换；过空页给空列一个明确的「本列为空」边界或折叠 0 值列。 |
| **C-16** | 个案 | `leader/attendance-tab.js:245`（`personFacets`）＋ `components/ui/list-filter.js:338-346`；`leader-attendance-1440.png` | 筛选提供「党小组 / 发展阶段 / 角色 / 在册」四个维度，但表格只有「姓名 / 活动 / 状态 / 确认状态」——按发展阶段筛完，表里看不到发展阶段，无法验证筛选结果。 | 筛选维度只保留表内可见列，或在行内补该维度小字。 |
| **C-17** | 个案 | `today-tab.js:404-410`、`:638-641`；`secretary-1440.png` | 今天页右卡「日程」里的分区标题叫 **「活动管理」**，与支书台页签「活动管理」同名不同义（这里是建活动/看日历两个入口）；两个入口是 `.btn-ghost` 纯文字，在卡内看不出可点。 | 分区改名「活动入口」或「快捷入口」；两个入口给 `btn-outline` 底。 |
| **C-18** | 个案 | `components/governance/work-overview.js:538-545`；`secretary-overview-1440.png`、`org-overview-1440.png` | 「我已处理 0」是一张只剩标题的空白卡（`<details>` 收起且计数为 0），没有展开箭头提示，读者不知道点开有内容；0 值下整卡无信息。 | 0 条时不渲染，或收起态给 chevron + 一句「暂无已处理」。 |
| **C-19** | 模式 | `visitor/activities-tab.js:70`（`transition-all hover:shadow-sm`）；`org/taskforce-tab.js:1404`、`secretary/calendar-tab.js:747`、`visitor/inspection-tab.js:150`（`hover:shadow-sm transition-shadow`）；`styles.css` §5.3 | **动效不越界，但词汇不统一。** 行悬停同时存在「变底色 / 加阴影 / 变边框」三套；7 处 `transition-all` 会把布局属性一起动画化。§5.3 禁止的是上浮与发光，这里只是轻阴影，属打磨项。 | 行悬停统一 `hover:bg-surface-hover`；避免 `transition-all`，限定颜色/阴影。 |
| **C-20** | 个案 | `capabilities/secretary-workspace.js:82`（分组「知情查看」）、`:88`（页签「知情查看」）；`leader-workspace.js:77`（同）；`secretary-1440.png` | 页签条读成「… 知情查看 ｜ 支部分工 知情查看」：分组名与组内页签名完全相同，第二个「知情查看」既是组标签又是页签，读者会以为重复渲染。 | 分组改名（如「只读面」）或去掉该组胶囊；同类：分组「工作台」与页面名「工作台」也重复。 |

### P3（3 条）

| ID | 类型 | 位置（file:line / 证据） | 现象与判据 | 建议 |
|---|---|---|---|---|
| **C-21** | 个案 | `capabilities/party-committee-workspace.js:23-31`；`party-committee-1440.png` | 党委台 3 个页签全在同一组，仍渲染一枚「党委治理」胶囊——单组分不编码任何信息，是纯装饰（违反「结构必须编码事实」）。 | 单组不渲染分组标签。 |
| **C-22** | 个案 | `secretary/feedback-tab.js:30-36`；`secretary-390.png` | 390px 下「待审核草稿 0」占一整块橙色折叠条（含 warning 徽章 0），在零值时形成一块无行动的暖色块。 | 0 条时折叠为一行低调文本或不显示。 |
| **C-23** | 个案 | `today-tab.js:141-143` + 截图 `secretary-1440.png` | 分组标题 `h4` 是 14px，但计数 `span` 是 16px 且着主题色——**次要数字比标题更大更亮**（截图「参与 1」「阅读 1」），层级倒置。 | 计数降到 12–14px、用中性色；标题承担层级。 |

---

## 四、模式归纳

### 模式 A：页签条把「结构说明」画成了第二套导航（C-01 / C-20）
分组标签本可以只做分隔（竖线/留白），现在做成了 11px 胶囊：与选中页签同色系、同圆角、同处一行。结果有三重代价——**宽度**（258px，390 下 72%）、**语义**（「知情查看」既是组又是页签）、**误读**（不可点却像可点）。这是本轮「乱」的第一来源，且只需一处组件改动即可全站生效。

### 模式 B：每个 tab 都在自己发明「页面标题」（C-02 / C-07）
系统给了 `renderTabHeader`，但只有概况与支委会两个共享组件在用；今天页自己写了个 18px 的 `h2`，反馈管理用 `h3`，党委台用 16px 的「section title 当 h2」，17 个 tab 完全没有标题。于是 62 个 tab 有 4 种页头语法、3 种 H2 字号、8 处 H4 越级。**根因不是实现者，而是「谁负责页头」没有单一源。**

### 模式 C：字号令牌是两套（C-04）
`--text-xs`＝10px、`.text-xs`＝12px，名字一样值不同；11px 在文档里是「标签档」，在代码里成了「万能 meta 档」。10px 还落在页面导语、浮窗错误、图例这些**必须读**的位置。这是典型的「令牌没人消费，工具类各自为政」。

### 模式 D：金色同时是身份、选中、行动、类别（C-05 / C-06 / C-10）
默认主题色＝金（`styles.css:97`），header 角色徽章＝金，页签选中＝金，主按钮＝金，「主题党日」类别徽章＝另一支金（#FFD700 / #FDE68A）。同屏三到四种金，用户无法用颜色区分「我是谁 / 我在哪 / 该点哪 / 这是什么类型」。更糟的是两支金的深字对比度都不到 4.5。

### 模式 E：窄屏适配是「点名制」而不是「默认制」（C-03）
卡式行机制本身很好（支委会 390px 实测合规），但 `responsive` 默认 false：15 张数据表中只有成员流动与支委会 3 张 opt-in。人才库、考察督办、组长考勤等最需要窄屏可读的表全部漏网。**默认值错了**，不是某个页面忘了。

### 模式 F：空态/说明在替 UI 说话（C-11）
「点上方…」「下一步：…」「以人为第一列」「本浏览器…换设备后无法回认」——这些句子都在解释界面本身或实现机制。它们集中在高频页（成员流动、名册、组员进展、我的处置、考察管理），让页面显得啰嗦且不自信。守卫只挡了 17 条具体黑名单，挡不住这种句式。

### 模式 G：行内重复控件形成「色带」（C-09 / C-15）
每行一个同款按钮或徽章，在 8–18 行的列表里就变成一条彩色轨道（发布本组通知、更多、未提交、待归档）。单看一行合理，整列看是噪声；同时把真正需要注意的少数异常淹没了。

### 模式 H：动效是克制的（C-19）
全 tab 仅 2 处循环动画、0 处渐变/缩放/上浮，`prefers-reduced-motion` 在页签滚动与高亮处有处理。这块不需要大改，只统一行悬停词汇即可。

---

## 五、建议修复顺序

> 原则：先动「一处改、全站受益」的壳层，再动页面；先修可读性（P1），再修观感（P2/P3）。每批都可独立验收。

**F1 · 页签条（C-01 / C-13 / C-20）— 组件级，1 处改动，收益最大**
1. `tab-bar.js`：≤1024px 不渲染 `groupLabel`；桌面端把胶囊换成 1px 竖线（或 8px 留白）。
2. 滚动容器右侧预留 40px，箭头不再覆盖内容；组织台 CTA 在 ≤640px 移出页签行。
3. 验收：1440 下 7 台全部 `scrollWidth ≤ clientWidth`；390 下可见页签 ≥4（secretary 12 个时应 ≥4）。

**F2 · 页头与标题（C-02 / C-07 / C-23）— 页面级，先补 17 个无标题**
1. 17 个无标题 tab 接 `renderTabHeader`；今天 H2 18→20；党委两页页头回 20。
2. 8 处卡头 H4→H3，字号回 14px；今天计数 span 降档。
3. 验收：脚本断言「每个 tab 内容区恰好 1 个 H2，且无 H4 ≥16px」。

**F3 · 窄屏表格（C-03）— 默认值修正**
1. 11 个引擎表补 `responsive: true`；`branches-tab` 两支表补 `data-responsive="cards"` 与 `data-label`。
2. 把 `responsive-cards-guard` 扩为「列数 ≥5 的表必须 opt-in」，防止回退。
3. 验收：390 下人才库/考察/党委支部表 `thead` 隐藏、每格有标签、无「一字一列」。

**F4 · 字号令牌（C-04）**
1. `--text-xs` 改 12px（或把 7 个消费点迁到 `text-xs`）；浮窗错误字号先修。
2. 明确 11px 只用于 Overline 标签（600 字重 + 字距），meta 统一 12px。
3. 验收：页面导语/错误/图例不再出现 10px；抽样 10 个 tab 的 meta 同档。

**F5 · 色彩语义（C-05 / C-06 / C-21 / C-22）**
1. 今天页逾期改 `--functional-warning`；`.btn-tab.active` 改 accent 或中性下划线；访客「去报名」改 `.btn-accent`。
2. 金色派生文字压深一档并复测到 ≥4.5；`badge--gold` 字色加深。
3. 单组分不渲染胶囊；0 值暖色折叠条收掉。

**F6 · 承载与组件族（C-08 / C-10 / C-18）**
1. 抽一个 `segmented-control`；行操作三档；空态全走 `emptyStateHtml`。
2. 矩阵列头两行、分支表 ≤3 行改摘要卡、概况表隐藏恒定列；「我已处理 0」不渲染。

**F7 · 文案与密度（C-09 / C-11 / C-12 / C-15 / C-16 / C-17）**
1. 每个空态一句 + 一个动作；规则移 help；删「以人为第一列」「本浏览器」等实现话。
2. 行内高频动作收进菜单；「未提交」改中性/琥珀。
3. 反馈管理标题不折行；组长考勤筛选只留表内可见维度。

**F8 · 打磨（C-14 / C-19）**
1. 390 短名改省略号/配置化；行悬停统一 `hover:bg`，去掉 `transition-all`。

---

## 六、证据与复现

- **截图目录**：`.ctx/evidence/2026-10-21/R5C/`（本轮新建，40+ 张 1440 / 390 全页截图）。
  关键几张：`secretary-1440.png`（分组胶囊 + 选中页签 + 1440 藏末签）、`secretary-390.png`（仅 3 tab + 反馈管理折行 + 箭头压胶囊）、`org-390.png`（发布招募被裁、条带 270px）、`org-人才库-390.png`（9 列压成竖条）、`disc-考察管理-390.png`（6 列压成竖条）、`secretary-支委会-390.png`（合规卡式行对照）、`disc-attendance-1440.png`（三层导航 + 红/金双选中）、`visitor-projects-1440.png`（无标题空壳页）、`visitor-thought-report-1440.png`（同一规则两遍）、`party-committee-branches-1440.png`（10 列 1 行）。
- **DOM 量测**：同目录 `metrics.json`（62 tab 的卡片数、H2/H3/H4 文案与字号、span/p 字号分布、表格/矩阵数、页签 scrollWidth/clientWidth、390 溢出）。页签几何（分组宽 258px、箭头 342–374 与胶囊 287–354 重叠 12px）由同一轮真机 `getBoundingClientRect` 取得。
- **复现方式**：`createApp({dbPath:':memory:'})` + `seedDatabase` 起本地服务，Playwright 以 `docs/src/data/mock/accounts.js` 的 7 个演示账号登录（2300010001 / 2400012355 / 2400012356 / 2400012354 / 2400012345 / 2400012349 / 9000000001，密码 123456），视口 1440×900 与 390×844。**注意：本轮运行落在 mock 数据源**（日志 `[DataAdapter] 数据源切换为: mock`），版式与字号与 API 形态一致，个别数字（如待办数量）不代表线上数据。
- 临时取证脚本已删除，未进入仓库。

---

## 七、边界与说明

- 本轮**只读**：未改任何源文件、未提交 git、未更新 tasks.md；未读取 R5-A / R5-B 报告。
- 设计判据以 `content/04_web_design/design-system/DESIGN_SYSTEM.md` 为单一源（§2.10 颜色四问、§3.2.2 档位-角色、§3.3.1 标题语义、§4.25 标题层级、§4.26 零值、§5.3 动效、§6 响应式）。本轮指出的是**实现与自订规范的偏差**，不是另立新规范。
- 对比度为按 sRGB 相对亮度公式的静态估算（金色 14% 底与页面底色 #FAFAF5 合成后计算），未在真机取色器逐点复核；建议修复后以浏览器 DevTools 对比度读数复验。
- 数据类异常（如支书待办摘要「40 / 0 / 0 / 105」自相矛盾、思想汇报「163 字/篇幅不足」）属数据与文案口径问题，未计入本路发现表，建议由数据/IA 路复核。


---

## 原文件：2026-10/DATA_LIFECYCLE_AUDIT.md

# 数据生命周期审查（第二轮）

> **审查性质**：只读审查。未修改任何产品代码、未 commit、未改动 `.ctx` 顶层文件；本报告是唯一新增文件。
> **审查范围**：`docs/src/**`、`server/**`（排除 `node_modules`、`.browsers`、`server/test`）、`content/04_web_design/data/DATA_MODEL.md`。
> **审查判据（支书第二轮口径）**：① 没有信息、又没有改写入口的占位＝死信息；② 工作流相关的状态 / 计数 / 日期 / 人数 / 支部 id / 角色集合一律应计算或派生，不写死；③ mock 跟着代码更新，不为旧 mock 削足适履。
> **背景基线**：批次 490 已把考察父键改为 `workgroupId`；页签 67→62，`tf-view` / `monitor` / `governance-overview` 已在相应台撤除；人员 id 仍为 `p*`，下一阶段拟改学号。

---

## 一、空值字段清单（逐字段、逐屏、逐写入口）

| 编号 | 类别 | 文件:行号 | 现状 | 影响 | 建议 | 优先级 |
|---|---|---|---|---|---|---|
| 01 | 空值 | `docs/src/entries/pages/person-entry.js:268-269`；`docs/src/services/core/accounts.js:161-174`；`docs/src/components/governance/person-edit-modal.js:236,356` | 学号为空显示「未填写」，旁注「同时是登录账号」；学号可编辑（立即生效），但 mock 登录仍读静态 `MOCK_ACCOUNTS`，修改学号不会改账号。 | 改学号后旧学号仍能登录、新学号登不进；写入口与读侧（登录）不同源，属于典型「写入口存在但读侧不刷新」。 | 学号变更走「账号重命名」单一写口，同步 `MOCK_ACCOUNTS` / `gsm1921-accounts` / 服务端 `users.studentId`；否则档案页禁改并指向账号管理。 | P1 |
| 02 | 空值 | `docs/src/entries/pages/person-entry.js:102,276`；`docs/src/components/governance/person-edit-modal.js:237,356` | 「届别」缺失显示「未填写」，页面注记「仅新增时采集，本页只读」；但编辑模态已把 `enrollYear` 放进「立即生效」可改组。 | 文案与写入口矛盾，读者以为不能改；组织委员不知道可补。 | 改注记为「可在此补正」，并把 `enrollYear` 纳入「编辑组织事实」的 `focusFields`。 | P2 |
| 03 | 空值 | `docs/src/entries/pages/person-entry.js:110-112,288-289` | 「进入当前阶段」缺失显示「未填写」；仅阶段变更时系统同笔落 `developStageSince`，无人工更正入口，51 名种子人员几乎均为空。 | 档案页长期出现无信息占位；历史阶段起始日无法补录。 | 为空时不展示该行；或从 `memberChangeRequests` 审批历史回填；如允许更正，补受控入口并留痕。 | P2 |
| 04 | 空值 | `docs/src/entries/pages/person-entry.js:307`；`docs/src/components/governance/person-edit-modal.js:362,407-410` | 「在册备注」缺失显示 `—`；备注可编辑，但状态未变时 `submitMemberChange` 要求 `to ≠ from`，只弹「需随状态变更一并报确认」，备注单独永远存不进去。 | 用户看到可编辑字段却无法保存；备注与状态被强耦合，产生死写入口。 | 允许 `residenceNote` 单独走档案写口；或禁用它并在标签写明「随在册状态变更填写」。 | P2 |
| 05 | 空值 | `docs/src/entries/pages/settings-entry.js:557-562` | 支部名称 / 类别 / 页眉显示名 / 支部自述为空显示 `—`；本页只读，名称与类别归党委、自述在换组织向导。 | 读者看到 `—` 不知道去哪补。 | 值旁加归属说明；自述为空给「打开换组织向导」直达按钮。 | P3 |
| 06 | 空值 | `docs/src/entries/tabs/org/talent-tab.js:139-140` | 人才库学号 / 党小组为空显示 `—`，本页无编辑入口，只能点姓名进档案页。 | 组织委员需多跳一层才能补全。 | 保留只读，但姓名链接 `title` 明示「去档案补全」；或复用编辑模态加行内入口。 | P3 |
| 07 | 空值 | `docs/src/entries/tabs/org/member-flow-tab.js:245-250` | 流动台账的学号 / 届别 / 备注为空显示 `—`；这是登记时快照，事后没有改写入口。 | 历史行长期空列，无法核对；但按设计不应回改。 | 整列全空时隐藏；或标注「登记时未采集」，明确不提供入口。 | P3 |
| 08 | 空值 | `docs/src/entries/pages/person-entry.js:237,339` | 「角色」为空显示「无治理角色」，「所属支部」为空显示「支部未归属」；本页无写入口。 | 读者可能误以为可在本页补。 | 在 L0 / 系统说明标注治理字段的维护方（任命链 / 党委），避免把它当缺口。 | P3 |

> 结论：真正「无信息且无入口」的死信息集中在 **`developStageSince`（03）** 与 **`residenceNote` 单独保存（04）**；`enrollYear` 的问题是「有入口但文案说没有」（02），`studentId` 的问题是「有入口但登录读侧不刷新」（01）。

---

## 二、硬编码清单（工作流相关）

| 编号 | 类别 | 文件:行号 | 现状 | 影响 | 建议 | 优先级 |
|---|---|---|---|---|---|---|
| 09 | 硬编码 | `docs/src/core/domain/constants.js:210`；`docs/src/data/mock-adapter.js:1603`；`server/routes/committee.js:16-21,96` | 支委五人名单写死 `p10~p14`；mock 广播另抄一份；旧活动无 `voteConfig` 时回退这五人。 | 支委改选或人员 id 迁移后，广播对象与旧活动表决人错误；两处副本可漂移。 | 名单从 `people.role + AuthStore.isCommissioner` 或 `resolveVoterIds('committee')` 派生；历史记录只保留 `voteConfig.voterIds` 快照，不再用全局常量回退。 | P1 |
| 10 | 硬编码 | `docs/src/entries/tabs/disc/_shared.js:8`；消费点 `disc/attendance-tab.js:653,824`、`disc/review-tab.js:352,408,427` 等 17 处 | 纪检委员 personId 写死 `p10`；虽已有 `getDiscCommissionerId()`，多数写 `recordedBy` / `annotatedBy` / 权限候选仍用常量。 | 纪检换人后留痕记到旧人；`canUploadAttendance(p10, …)` 会用固定人判断候选，实际登录人反而被忽略。 | 全部改用 `getDiscCommissionerId()`；写口取当前登录人，缺失时显式失败。 | P1 |
| 11 | 硬编码 | `secretary/overview-tab.js:54`（p1）、`secretary/todo-tab.js:567`（p13）、`leader/_shared.js:14,21`（p4）、`leader/members-tab.js:35`（p4）、`org/roster-tab.js:90`（p11）、`org/member-flow-tab.js:46`（p11）、`org/overview-tab.js:65`（p11）、`org/inspection-tab.js:223,291`（p13）、`prop/overview-tab.js:62`（p12）、`visitor/overview-tab.js:15`（p5）、`components/governance/member-change-panel.js:199`（p13）、`services/activity/taskforce.js:670-671`（p13）等 16 处 | 登录态缺失时把操作人 / 视角回落到固定 `p*`；支书概况甚至错误回落到 `p1`（组长）。 | 匿名或失效会话下写入归错人、数据串人；学号迁移后全部落空。 | 删除 `|| 'pN'`，统一 `requireActor()` 或 role→person 解析；不可解析则禁止写并提示重新登录；支书概况不得回落组长。 | P1 |
| 12 | 硬编码 | `docs/src/services/member/person.js:393-397` | 新增成员缺 id 时 `generateId('p')`，生成 `p_<uuid>`。 | 与 `p1..p50` 演示 id、以及下一阶段学号主键都不是同一形态；迁移后继续产生孤儿 id。 | 新增成员以 `studentId` 为 id（或明确代理键策略），禁止随机 `p` 前缀。 | P1 |
| 13 | 硬编码 | `docs/src/data/mock/attendance.js:107-110` | 支委班子 8 人写死 `p13,p14,p11,p12,p10,p1,p2,p4`，用于 act-27 出勤种子。 | 支委 / 组长换人后种子出勤名单与现行角色不符；id 迁移直接断。 | 用 `people.filter(role in …)` 或 `resolveVoterIds` 派生；组长按 `partyGroup` 派生。 | P2 |
| 14 | 硬编码 | `docs/src/core/domain/work-map.js:4` | 文件头仍写「11 项平铺放行」，实际 `WORK_MAP_MODULES` 为 14 项。 | 按注释核对会误判；模块增删后继续漂移。 | 去掉固定数字，写「见 `WORK_MAP_MODULES`」；需要计数处用 `.length`。 | P2 |
| 15 | 硬编码 | `docs/src/core/domain/function-catalog.js:55-60` | 各工作台描述写死「12 tab / 10 tab / 8 tab / 11 tab」。今日与实际 62 个页签一致，但靠人工维护。 | 下一批 IA 调整即漂移，帮助页与真实页签不一致。 | 由 capabilities 注册表在构建或运行时生成计数；至少加守卫比对。 | P2 |
| 16 | 硬编码 | `docs/src/services/governance/today-summary.js:31` | 会议类型集合写死 `支部党员大会/党课/组织生活会/党小组会`，与 `policy-defaults.attendance.meetingTypes`、`ACTIVITY_SUBTYPES` 三处口径。 | 制度参数改会议类型时「今天有会」不跟随。 | 读 `POLICY_DEFAULTS.attendance.meetingTypes`，并复用活动分类。 | P2 |
| 17 | 硬编码 | `docs/src/entries/tabs/leader/attendance-tab.js:88` | 可上传类型写死 `...MEETING_ATTENDANCE_TYPES, '党小组会', '主题党日'`。 | 类型体系调整后组长上传面错误。 | 由 policy + 活动分类派生，注释单一源。 | P2 |
| 18 | 硬编码 | `docs/src/core/domain/material-links.js:15-17` | `SECRETARY_ROLES` / `LEADER_ROLES` 手写角色数组，`constants.js` 已有同义集合。 | 角色键调整时材料闭环落点判断漂移。 | import `SECRETARY_AND_DEPUTY_ROLES`；副组长集合从 constants 派生。 | P2 |
| 19 | 硬编码 | `docs/src/entries/tabs/org/taskforce-tab.js:580-581`；`components/dashboard/gallery.js:95`；`activity-panel.js:93`；`components/record/calendar.js:494-495`；`entries/tabs/visitor/projects-tab.js:71`；`services/activity/activity.js:306`；`services/activity/taskforce.js:47`；`data/mock-adapter.js:869` | 终态 / 完成态数组 `['completed','cancelled']`、`['submitted','accepted','archived']` 多处手写，`domain.js` 已有 `TASKFORCE_TERMINAL_STATUSES` / `WORKGROUP_CLOSED_STATUSES`。 | 枚举增删时漏改一处即统计 / 按钮错。 | 统一 import 状态集合并封装 `isClosedStatus(kind, status)`。 | P2 |
| 20 | 硬编码 | `components/dashboard/gallery.js:95`、`activity-panel.js:93`、`record/calendar.js:494-495`、`visitor/projects-tab.js:71`、`services/activity/activity.js:306` | 反复写 `a.archived || ['completed','cancelled'].includes(a.status)`，与 `constants.isActivityEnded`（completed / archived）语义不同。 | 同一「已结束」判定有 3 套，筛选 / 展示结果可不同。 | 定义单一 `isActivityClosed`（含 cancelled）并从 constants 导出，全站替换。 | P2 |
| 21 | 硬编码 | `docs/src/data/mock/taskforces.js:11,52,68,86,102,119,134,150` | 8 个专班的 `manager` 一律 `p11`；`initiator` 分散写死。 | 组织委员换人后全部专班「统筹人」仍是旧人。 | 种子按 `role='org-commissioner'` 派生；`initiator` 按场景配置。 | P2 |
| 22 | 硬编码 | `docs/src/data/mock/branches.js:34`；`server/seed-baseline.js:55-58`；`server/seed.js:266,281,294,318,331` | 支书 `p13`、党委 `p_pc`、成员变更 / 申诉 / 审计种子均写死 `p*`；baseline 还以 id `p_pc` 建党委。 | 学号迁移需逐条改；生产自举的党委 id 与演示 id 混用。 | 集中一个 fixture / seed 常量层；生产 baseline 用学号或 UUID，并纳入迁移。 | P2 |
| 23 | 硬编码 | `docs/src/data/workgroup-seed-sync.js:83,110` | 迁移写入 `createdBy: 'mock-workgroup-migration'`（不是人），演示授权 `grantedBy: 'p_pc'`。 | `createdBy` 落在 personId 字段但查无此人；审计链断。 | 用系统 actor sentinel（如 `system:migration`）并让读侧识别；授权人用真实党委或系统。 | P3 |
| 24 | 硬编码 | `server/routes/committee.js:16-21,96` | 旧活动无 `voteConfig` 时用 `COMMITTEE_IDS`（p10~p14）作表决人。 | 历史活动重开表决时名单错误。 | 回退时按当前支委角色派生，或显式标记「历史名单不可用」。 | P2 |

---

## 三、mock 漂移清单（单列）

> 口径：mock 是演示数据，代码改了 mock 就要跟着改；本清单按「会直接造成断链 / 错误计数 / 无法演示」排序。

| 序号 | 对应编号 | 漂移点 | 证据 | 现状 | 建议 |
|---|---|---|---|---|---|
| M1 | 05 | 经验沉淀仍按名称关联 | `entries/tabs/disc/review-tab.js:345-353`（写）、`:105-108`（读） | 只写 `sourceName`；「已沉淀」判定按名称字符串比对。活动 / 专班改名后永久显示「未沉淀」或错误合并。 | 写 `sourceType + sourceId`（活动 `activityId` / 专班 `workgroupId`），`sourceName` 仅展示快照。 |
| M2 | 06 | 专班复盘仍只有 `sourceName` | `data/mock/review.js:158-182`；`services/governance/review.js:192-195` | `TASKFORCE_REVIEW_RECORDS` 无 `workgroupId` / `taskforceId`；读侧用名称兜底。 | 种子补 `workgroupId`（`wg-taskforce-tf-001` / `tf-004`）与 `taskforceId`，读侧走稳定键。 |
| M3 | 09 | 通知种子未跟新受众模型 | `data/mock/notices.js:1-45`；`server/seed.js:94` | 没有 `audience` / `branchId` / `source`，全部被当作「无受众 = 广播」。 | 补 sentinel 受众、支部归属、发布者；至少覆盖「全体党员 / 组长 / 指定人」三态。 |
| M4 | 13 | 考勤种子写死支委 8 人 | `data/mock/attendance.js:107-110` | `_BRANCH_COMMITTEE_IDS` 是 p* 快照，与角色派生名单不联动。 | 用 `people` 的角色 / 党小组派生，或从 `resolveVoterIds('committee')` 取。 |
| M5 | —（本节） | 账号数显著少于名册 | `data/mock/accounts.js:5-26` | 51 名 people 仅 18 个账号；第三党小组组长 `p4` 无账号；注释称「50 人规模扩充账号」实际只补 7 个。 | 至少补齐 `p3` / `p4` 及每个角色样本；或明确「演示账号子集」并加角色覆盖守卫。 |
| M6 | 21 | 专班复盘 / 操作人仍写 p* | `data/mock/review.js:163,175`；`data/mock/taskforces.js:11,52…` | `organizerId: 'p11'`、`manager: 'p11'` 等来自旧演示身份。 | 按当前角色 / 成员派生，或在种子上标注「演示快照」。 |
| M7 | —（本节） | 成员变更申请状态与数据字典不一致 | `docs/src/data/mock-adapter.js:1577-1641`；`core/domain/domain.js:553-555` | 实际为 `pending-org-approval → pending-secretary → completed`；typedef 写 `pending/approved/rejected`。 | 以实际状态更新 typedef 与 `DATA_MODEL.md`，或统一状态枚举。 |
| M8 | —（本节） | 专班考察种子写死工作组 id | `data/mock/inspection.js:37,39` | 直接写 `wg-taskforce-tf-001` / `wg-taskforce-tf-004`，与 `wg-taskforce-${id}` 约定重复。 | 先跑 `ensureLegacySourceWorkgroups`，从 `tf.workgroupId` 取；种子里不写派生 id。 |
| M9 | —（本节） | mockDB 初始 `u_*` 幽灵账号 | `core/domain/domain.js:434-449`；`services/member/person.js:91-99` | 初始 `users` 有 11 个 `u_*`，不在 `PEOPLE`，但 `getAll()` 会合并进人员全集。 | 删除初始 `u_*`，或把「系统账号」与「成员档案」分域，禁止 `getAll` 混用。 |
| M10 | —（本节） | 宣传任务来源是自由文本 | `data/mock/prop.js:35-42` | `source: '副支书' / '组织委员' / '支部委员会'`，不是 personId / role key。 | 改 `sourceType/sourceId` 或 `role` 键；展示名现取。 |

---

## 四、死读取 / 只写不读 / 写而不刷新

| 编号 | 类别 | 文件:行号 | 现状 | 影响 | 建议 | 优先级 |
|---|---|---|---|---|---|---|
| 25 | 死读取 | `docs/src/services/member/person.js:443-509` | `findMemberRefs` 只查 13 个域：branches / activities.assignments / assignments / attendances / inspections / taskforces.members / signups / agendaVotes / thoughtReports / activityReviews / taskforceReviews / memberChangeRequests / committeeBroadcasts。 | 缺 `workgroups`、`workgroupMembers`、`workgroupGrants`、`workgroupTasks`、`workgroupOutputs`、`todos`、`notices`、`reviewRequests`、`memberFlows`、`partyGroups`、`branchDocs`、`fileSpaceRecords`、`imageRecords`、`auth_audit`、`handoffs`、`attendance_appeals`、`inspection_appeals`。删除守卫会漏判，学号迁移也会漏改。 | 迁移前把引用清单做成单一源（表名 + 字段），覆盖全部 person 引用域，并加单测逐表断言。 | P1 |
| 26 | 死读取 | `docs/src/data/mock-adapter.js:1598-1614`（写）；仅 `services/member/person.js:505-508` / `member-confirmation.js:376-379` 读 | 审批通过后写 `committeeBroadcasts`（5 条 / 申请），但没有任何页面 / 组件展示或消费；真正送达靠 notice。 | 只写不读的「广播」数据持续堆积；删除守卫还会被它误拦；用户看不到广播。 | 要么在支委台 / 待办呈现「支委广播」，要么停止写该域并迁移 / 清理存量。 | P1 |
| 27 | 漂移 | `docs/src/components/governance/person-edit-modal.js:238`；`docs/src/services/member/roster-ui-logic.js:99-113` | 党小组是自由文本输入，未校验是否属于 `groupOptions()`。 | 写成「第一组 / 第一党小组 」即产生孤儿组；统计、改名、解散漏人。 | 改为活组下拉 / 可搜索选择，写入前校验组名存在。 | P2 |

> 说明：学号「写入口存在但登录不刷新」已并入编号 01，不重复计条。

---

## 五、计算口径重复（同一指标多处各算一遍）

| 编号 | 类别 | 文件:行号 | 现状 | 影响 | 建议 | 优先级 |
|---|---|---|---|---|---|---|
| 28 | 重复计算 | `docs/src/services/member/roster.js:190-204`；`docs/src/services/member/branch-roster-import.js:61-80`；`docs/src/services/branch/org-base-data-preview.js:123-142` | 「应到 / 在册党员 / 滞留剔除」三份实现，公式逐字重复。 | 参数或口径改动漏一处，名册、导入、换组织向导数字不一致。 | 抽 `computeRosterStats(members, cfg)` 单一纯函数，三处调用。 | P2 |
| 29 | 重复计算 | `docs/src/services/governance/secretary-overview.js:176-178`；`components/governance/work-overview.js:75-83`；`services/governance/today-summary.js:202`；`services/governance/todo.js:611-617` | 逾期待办四套实现：两处手写 `deadline < today`，一处 `isTodoExpired`，一处 `_groupExpiredCount`。 | 同一待办在不同页「逾期」状态不一致。 | 全部走 `isTodoExpired`；`overdueCount` 由 `getGroupedByAction` 统一派生。 | P2 |
| 30 | 重复计算 | `docs/src/services/governance/secretary-overview.js:218-244`；`docs/src/entries/tabs/visitor/attendance-tab.js:92-98`；`docs/src/services/activity/attendance.js:587-660` | 出勤率三处各算（支书概况、成员台、纪检导出 / 服务层）。 | 本月 / 全周期、含不含 `made_up` 的口径可能不同。 | 统一调用服务层 `summarizePersonAttendance` / `summarizeMonthAttendance`，页面只渲染。 | P2 |
| 31 | 重复计算 | `docs/src/services/governance/secretary-overview.js:173-175`；`components/governance/work-overview.js:75-83`；`components/record/todo-tab-shell.js:484-485`；`services/governance/today-summary.js:211-215` | 待办总数 / 角标 / 逾期各算一遍。 | 角标与列表数字不一致。 | 由单一 `summarizeTodos(groups)` 产出 `{total, overdue, dueToday}`。 | P2 |

> 说明：发展阶段总人数目前只在 `secretary-overview.js:282-291` 一处按阶段汇总；`org-base-data-preview` 只算「正式 / 预备」二值，不属于同一指标，故不列为重复。

---

## 六、人员 id 迁移影响面（下一阶段学号迁移清单）

### 6.1 存储层事实

- 服务端业务表全部是 `id TEXT PRIMARY KEY, data TEXT` 的 JSON 表（`server/db.js:45-68`），**没有 personId 外键、没有二级索引**；迁移必须**重写 JSON 内的字段值**，不是改列。
- 真正是 SQL 列的人员引用只有三处：`users.id`（主键，即当前 personId）、`sessions.person_id`（`server/db.js:48`）、`attachments.uploaded_by`（`server/db.js:56`）。
- 其余表的人员引用都在 `data` JSON 里；`server/seed.js` 直接以 `PEOPLE` 播种 `users`（`server/seed.js:91`）。

### 6.2 表 / 字段引用清单

| 表 / 集合 | 引用字段 | 说明 |
|---|---|---|
| `users` | `id` | 当前 personId 主键；`studentId` 为登录账号（语义上应一致，实际未同步） |
| `sessions` | `person_id` | SQL 列 |
| `attachments` | `uploaded_by` | SQL 列 |
| `branches` | `secretaryId` | 现任支书；`mock/branches.js:34` 写死 `p13` |
| `appointment_records` | `secretaryId`、`appointedBy` | 任命链 |
| `activities` | `organizer`、`createdBy`、`assignments[].personId`、`voteConfig.voterIds[]`、`supervisor`、`executor` | `executor` 可能为 `u_exec` 幽灵 |
| `assignments` | `assigneeId`、`createdBy` | 活动分工 |
| `attendances` | `personId`、`recordedBy`、`studentId`（快照）、`partyGroup`（快照） | 考勤 |
| `inspections` | `personId`、`recordedBy` | 考察；专班父键 `workgroupId` |
| `taskforces` | `manager`、`initiator`、`members[].personId` | 专班 |
| `workgroups` | `createdBy`（含 `mock-workgroup-migration` 伪主体） | 工作组 |
| `workgroup_members` | `personId`、`createdBy` | 工作组成员 |
| `workgroup_grants` | `personId`、`grantedBy`、`revokedBy` | 授权 |
| `workgroup_outputs` | `submittedBy` | 产出 |
| `attendance_rosters` | `personIds[]`、`frozenBy` | 冻结应到名单 |
| `notices` | `audiencePersons[]`、`createdBy` / 发布者、`targetId`（非人员） | 通知 |
| `todos` | `assigneeId`、`createdBy`、`actionData` 中的人员引用 | 待办 |
| `signups` | `personId`、`reviewedBy` | 报名 |
| `makeup_tasks` | `personId`、`personName`（快照） | 补课 |
| `activity_reviews` / `taskforce_reviews` | `organizerId`、`annotatedBy`、`confirmedBy` | 复盘 |
| `thought_reports` | `personId`、`personName`（快照） | 思想汇报 |
| `member_change_requests` | `personId`、`by`、`decidedBy` | 成员变更 |
| `member_confirmations` | `personId`、`by`、`decidedBy` | 名册变更确认 |
| `committee_broadcasts` | `recipientId` | 只写不读 |
| `agenda_votes` | `personId`（或 `voterId`） | 线上表态 |
| `review_requests` | `submittedBy`、`decidedBy` | 上报党委 |
| `party_groups` | `createdBy`、`dissolvedBy` | 党小组 |
| `member_flows` | `personId`、`by`、`revokedBy`、`name` / `studentId`（快照） | 成员流动 |
| `branch_docs` | `createdBy`、`uploadedBy` | 支部文件 |
| `file_space_records` / `image_records` | `uploadedBy` | 附件 / 图片 |
| `external_dispatches` | `senderId`、`confirmedBy` | 外发确认 |
| `issues` | `assignee`、`_realPersonId`、`dispatchHistory[].by/to`、`participants[]` | 意见反馈（匿名真身受保护） |
| `issue_unread` | `assigneeId` | 反馈未读 |
| `auth_audit` | `targetPersonId`、`authorizedBy` | 授权审计 |
| `attendance_appeals` / `inspection_appeals` | `personId`、`handledBy` | 申诉 |
| `handoffs` | `from` / `to` / `ownerId` 等人员引用 | 三委交接 |
| `milestones` | 无 personId | 批次里程碑 |

### 6.3 前端硬编码 / 读取面

- `docs/src/core/domain/constants.js:210` `COMMITTEE_IDS = ['p10'..'p14']`；`docs/src/data/mock-adapter.js:1603` 同内容副本。
- `docs/src/entries/tabs/disc/_shared.js:8` `DISC_COMMISSIONER_ID = 'p10'`；16 处 `|| 'pN'` 兜底（见编号 11）。
- `docs/src/services/member/person.js:397` 新增成员 `generateId('p')`；`vote-config.js:58-62` 用 `!p.id.startsWith('u_')` 过滤幽灵账号。
- `docs/src/data/mock/**`：people p1~p50 + p_pc；accounts 18 条；activities / attendance / inspection / taskforces / review / seed / branches 大量 p* 字面量。
- `docs/src/services/member/person.js:443-509` 引用守卫清单（不完整，见编号 25）。
- 会话 / URL：`?id=<personId>`（person.html）、`?tab=` 深链不受影响；`localStorage` 登录键 `gsm1921-login-user` / `gsm1921-session-snap` 存 `{personId, role}`，迁移时需同步刷新。
- 冗余姓名 / 学号快照（不应作为身份键）：`makeupTasks.personName`、`thoughtReports.personName`、`memberFlows.name/studentId`、`attendances.studentId/partyGroup`、`workgroupOutputs` 等。

### 6.4 迁移前置结论

1. **先补引用清单，再迁 id**：`findMemberRefs` 目前漏 17+ 个域，直接迁移会留下孤儿引用（编号 25）。
2. **先处理写死名单**：`COMMITTEE_IDS`、`DISC_COMMISSIONER_ID`、16 处 `|| 'pN'`、`generateId('p')` 必须先改为角色 / 当前登录人派生（编号 09–12）。
3. **SQL 列三处 + JSON 全部**：`users.id`、`sessions.person_id`、`attachments.uploaded_by` 用 SQL 迁移；其余表用 JSON 重写脚本，需保留原始 p* 作为历史快照或映射表。
4. **登录链路单独验证**：mock `verifyLogin` 走 `MOCK_ACCOUNTS` / `gsm1921-accounts`，api `/login` 走 `users.id`；两条链路必须同一映射（编号 01）。

---

## 七、共识 5 条

1. **工作流相关的状态、计数、名单、日期一律派生，不写死**：`COMMITTEE_IDS`、`DISC_COMMISSIONER_ID`、`|| 'pN'`、`_BRANCH_COMMITTEE_IDS`、`manager: 'p11'` 都属于必须清除的硬编码。
2. **mock 必须跟着代码走**：考察父键已改 `workgroupId`，复盘 / 沉淀 / 通知种子仍停在 `sourceName` 与旧受众模型，属于明确的 mock 漂移，不能反过来让代码兼容旧 mock。
3. **空值占位必须二选一**：要么有可用的写入口（并保证读侧刷新），要么明确标注「只读 / 由谁维护 / 不适用」；两者都没有的字段应从界面撤下。
4. **人员 id 迁移前必须先有完整引用清单**：现有 `findMemberRefs` 只覆盖 13 个域，不足以支撑学号迁移；先补清单和守卫，再动数据。
5. **同一指标只能有一个计算函数**：应到 / 在册党员、待办 / 逾期、出勤率、阶段人数目前各有多份实现，页面只应渲染，不应各算一遍。

## 八、分歧 3 条

1. **学号是否直接作主键**：一种意见是按支书要求直接把 `personId` 换成学号，历史记录同步改写；另一种意见是保留 `p*` 作为不可变代理键、把学号做成唯一业务键，历史快照不改。分歧点在「历史留痕不可变」与「全站 id 统一」之间，需支书裁定。
2. **`developStageSince` 是否允许人工更正**：一种意见是保持「系统随阶段变更落档」、为空就不展示；另一种意见是允许组织委员补录历史起始日（需留痕）。分歧点在「系统派生」与「历史补录」。
3. **`sourceName` 存量如何收口**：一种意见是一次性迁移脚本按名称回填 `sourceId` / `workgroupId` 后彻底停用名称关联；另一种意见是读侧长期保留名称兼容、只对新数据写稳定键。分歧点在迁移成本与「同名 / 改名」断链风险。

---

## 附：审查方法与只读声明

- 逐文件实读：`person-entry.js`、`person-edit-modal.js`、`person-profile-sections.js`、`self-profile.js`、`person.js`、`accounts.js`、`roster.js`、`branch-roster-import.js`、`org-base-data-preview.js`、`secretary-overview.js`、`work-overview.js`、`today-summary.js`、`todo.js`、`disc/review-tab.js`、`disc/_shared.js`、`activities.js`、`attendance.js`、`inspection.js`、`review.js`、`taskforces.js`、`notices.js`、`prop.js`、`branches.js`、`people.js`、`accounts.js`、`domain.js`、`constants.js`、`work-map.js`、`function-catalog.js`、`material-links.js`、`workgroup-seed-sync.js`、`server/db.js`、`server/seed.js`、`server/seed-baseline.js`、`server/routes/committee.js`、`server/routes/member.js`、`DATA_MODEL.md` 相关章节。
- 辅助检索：`未填写` / `—` / `暂无` / `未设置` / `sourceName` / `workgroupId` / `personId` / `p\d+` / `COMMITTEE_IDS` / `DISC_COMMISSIONER_ID` 等关键词全仓扫描。
- **未修改任何产品代码；未 commit；本报告之外未写入 `.ctx`。**


---

## 原文件：2026-10/DATA_LIFECYCLE_AUDIT_R2.md

# 数据生命周期审查（第二轮·深化）

> **审查性质**：只读审查。未修改任何产品代码、未 commit、未改动 `.ctx` 顶层；本报告是唯一新增文件。
> **审查范围**：`docs/src/**`、`server/**`（排除 `node_modules`、`server/test`）、`content/04_web_design/data/DATA_MODEL.md`。
> **与上一轮的关系**：上一轮 31 条中已闭环的项目（支委/纪检 id 角色派生、`|| 'pN'` 清除、新成员 id=学号、复盘/沉淀父键、删除守卫扩域、committeeBroadcasts 停写、通知/考勤/账号同步）本轮**不重复计数**；上轮未闭环但本轮无新证据的条目，只在文末「遗留未闭环」列一行，不占新发现编号。
> **本轮判据**：① 空值必须能回答「谁写、从哪写」；② 工作流事实（人数、期次、状态、日期、名单、比例、上限）一律计算或派生；③ mock 跟随代码，不为旧 mock 削足适履；④ 同一事实只能有一种呈现形态（该算的不写死、该汇总的不逐条、该隐藏的不留占位）。

---

## 一、新发现总表（50 条）

> 编号 `R2-xx`；优先级 P1 = 会造成错数据/错归属/丢数据/权限越界；P2 = 口径不一致或长期误导；P3 = 呈现/维护性问题。

| 编号 | 类别 | 文件:行号 | 现状 | 影响 | 建议 | 优先级 |
|---|---|---|---|---|---|---|
| R2-01 | 呈现形态 | `docs/src/components/governance/person-profile-sections.js:65-68,92,96,102`；`docs/src/entries/pages/person-entry.js:82-86` | 同一张个人档案页，组织事实区空值用「—」，本人自述区空值仍用「未填写」；自述列表子表单元格又单独用「—」。 | 同一屏三套空值词表，读者无法判断「—」是未采集、未填写还是不适用；与 2026-10-20 统一「—」的裁定不一致。 | 抽一个空值词表模块（`EMPTY.missing / EMPTY.notApplicable / EMPTY.unfilled`），档案页与自述区共用；自述列表按列给语义。 | P2 |
| R2-02 | 空值 | `docs/src/components/governance/person-profile-sections.js:82` | 自述列表（学生工作/项目/荣誉）每个子单元格 `row[col.key] || '—'`，一行里空着的「类别/部门/职务」都显示「—」。 | 分不清「这一格没填」与「这一列本来不适用」，也无法判断整行是否算已填。 | 列表按字段声明 `emptyText`；整列全空时不渲染该列；行级空值用「—」并加 `title` 说明。 | P3 |
| R2-03 | 空值 | `docs/src/data/mock/people.js:66`；`docs/src/entries/pages/person-entry.js:89-93` | 党委组织员 `partyGroup:''`、`developStage:''`；档案页把空串渲染成「未分组」，阶段渲染成「—」。 | 组织级角色被显示为「未分组」，读者会以为漏填；这是角色不适用，不是缺口。 | 档案页按 `role==='party-staff'` 显示「不适用（党委组织员）」或直接隐藏这两行；空串与「未分组」分开表达。 | P2 |
| R2-04 | 空值 | `docs/src/components/governance/person-edit-modal.js:215-226`；`docs/src/entries/pages/person-entry.js:281-284` | 档案页有「阶段起始日」字段，但编辑模态的「完整档案（只读）」九行里没有它；任何人工入口都没有（只在阶段确认通过时同笔落档）。 | 51 名种子人员该字段全空，档案页长期出现无法解释的「—」；模态自称「完整档案」却少一字段，两处字段集不一致。 | 二选一：模态补一行只读「阶段起始日」并在为空时写「随阶段变更落档」；或档案页在为空时不展示该行。 | P2 |
| R2-05 | 空值 | `docs/src/entries/tabs/disc/attendance-tab.js:1324-1328` | 考勤总表的「学号 / 发展阶段 / 所属党小组 / 类别」为空时显示「—」，这些是上传时的快照字段，全站无补录入口。 | 历史考勤行长期空列，纪检无法核对；读者以为是数据坏了。 | 快照列统一 `title="登记时未采集"`；整列全空时隐藏；不提供补录（快照不可回改）。 | P3 |
| R2-06 | 空值 | `docs/src/entries/tabs/org/member-flow-tab.js:252-257` | 成员流动台账的学号/届别/备注为空显示「—」，台账是登记快照，无改写入口（上轮 07 未闭环，本轮补：仍缺「整列全空隐藏 + 快照语义」）。 | 与 R2-05 同类：占位无出口。 | 标注「登记时未采集」并在整列全空时隐藏；撤销/重登记作为唯一更正路径写在空态里。 | P3 |
| R2-07 | 空值 | `docs/src/entries/pages/settings-entry.js:645-646` | 配置变更记录中 `h.by` 缺失时「记录人」显示「—」；历史行没有补录入口。 | 审计行看起来像漏记，无法判断是系统迁移还是人工。 | 旧行改用「系统 / 迁移前记录」语义值，并在卡头注明「迁移前记录无操作人」。 | P3 |
| R2-08 | 空值 | `docs/src/entries/tabs/leader/write-tab.js:463`；`docs/src/entries/tabs/prop/archive-tab.js:506` | 宣传初稿的「撰写人」在表单里是选填；不填则列表显示「—」。 | 待审核初稿不知道谁写的，退回说明没有收件人；这个字段对审核流程是必需信息。 | 撰写人默认当前登录人；允许代填但必填；存量空值显示「未署名」并提供补填入口。 | P2 |
| R2-09 | 空值 | `docs/src/components/governance/org-setup-wizard.js:381` | 换组织向导的人选下拉里，成员 `branchId` 为空时显示「（— · 角色）」。 | 与 `p_pc`/IAAA 待归属用户混在一起，易把未归属账号选成本支部角色。 | 显示「（待归属 · 角色）」并把待归属者从可任命候选中排除。 | P2 |
| R2-10 | 硬编码 | `docs/src/entries/tabs/prop/archive-tab.js:1118` | API 形态上传宣传材料时写 `uploadedBy: 'p12'`。 | 任何宣传委员（或代上传的支书）上传，留痕都记到固定 p12；换人后审计链错。 | 改为 `AuthStore.getCurrentUser()?.personId`，缺失则拒绝上传并提示重新登录。 | P1 |
| R2-11 | 硬编码 | `docs/src/entries/workspace/ws-prop-commissioner-entry.js:26` | 宣传台「宣传相关专班」判据 = `t.name.includes('宣传') || t.initiator === 'p12'`。 | 宣传委员换人后新委员看不到自己的专班；专班改名即从看板消失；名称含「宣传」的他组专班被误收。 | 发起人取当前 `prop-commissioner` 角色对应 personId；专班归属用 `workgroupId`/成员授权判定，不用名称子串。 | P1 |
| R2-12 | 硬编码 | `docs/src/entries/tabs/leader/write-tab.js:493`；`docs/src/data/mock-adapter.js:287,289,389,391,484,486,495,645`；`docs/src/data/data-loader.js:22,24`；`docs/src/components/shell/workspace-shell.js:205` | 会话缺失时把 `recordedBy / createdBy / executor` 回落为伪用户 `'u_exec'`；活动装载时也一律写 `executor: organizer || 'u_exec'`。 | 上一轮只清了 `|| 'pN'`，`|| 'u_exec'` 仍在：组长台填报在会话失效时会记到不存在的人；活动 `createdBy` 与真实创建人脱节；学号迁移后仍是孤儿。 | 全部删除 `|| 'u_exec'`；`recordedBy/createdBy` 取当前登录人，缺失即禁止写并提示；活动不再生成 `executor` 伪字段（见 R2-13）。 | P1 |
| R2-13 | 死写入 | `docs/src/data/mock-adapter.js:287,389,484,495`；`docs/src/data/data-loader.js:22`；`docs/src/components/record/calendar.js:326` | `activity.executor` 和 `activity.supervisor` 在装载时被写入（`executor` 是 personId 或 `u_exec`，`supervisor` 恒 null），全站唯一读取点把 `t.executor` 当**角色键**查颜色。 | 两个字段是历史遗留：一个写而不读，一个读错语义（personId 查角色色板永远落默认色）；还会被删除守卫当成人员引用。 | 从活动模型与装载逻辑中移除 `executor/supervisor`；日历颜色改读活动类型/项目角色，不读人员 id。 | P2 |
| R2-14 | 硬编码 | `docs/src/components/dashboard/stats.js:74-77`；`docs/src/entries/tabs/visitor/attendance-tab.js:74,96` | 出勤率配色三套阈值：首页 90/70；成员台「我的出勤率」90/提示线 80；同文件「单场出勤率」90/70。 | 同一个人同一月，首页与成员台可能一绿一黄；制度提示线（80）与展示色阶脱钩。 | 色阶从 policy 派生（如 `lowRateHint` + 一个统一的「良好线」参数），三处共用同一函数。 | P2 |
| R2-15 | 硬编码 | `docs/src/entries/tabs/org/talent-tab.js:92-96` | 预备期「满 12 个月可转正 / 满 9 个月可筹备」写死在人才库；`_monthsSince` 只按年月差、忽略日。 | 制度天数调整时提示不跟随；每月同日前后会出现最多一个月的偏差。 | 预备期月数进 `POLICY_DEFAULTS`（制度固定项）；日期差改为按日计算。 | P2 |
| R2-16 | 硬编码 | `docs/src/services/governance/secretary-overview.js:191,318`；`components/dashboard/stats.js:57`；`components/dashboard/taskforce-list.js:151`；`components/governance/work-overview.js:571`；`entries/tabs/org/inspection-tab.js:51`；`entries/workspace/ws-org-commissioner-entry.js:34`；`entries/tabs/visitor/projects-tab.js:329,334` | 「进行中专班」状态集 `active + recruiting` 在 8 个文件手写；`domain.js` 已有 `TASKFORCE_ACTIVE_STATUSES`（服务端 `branch-scope.js:9` 已在用）。 | 新增第三个进行态时前端统计与实际不符；同一「在办专班」在不同页面口径不同。 | 前端统一 import `TASKFORCE_ACTIVE_STATUSES` 并封装 `isTaskforceActive(tf)`。 | P2 |
| R2-17 | 硬编码 | `docs/src/data/mock-adapter.js:43`；`services/member/party-group.js:28`；`services/member/member-flow.js:32`；`core/domain/profile-access.js:6`；`entries/tabs/secretary/group-progress-tab.js:84`；另内联 `committee-meeting-tab.js:32`、`assign-tab.js:591`、`today-summary.js:136`、`services/branch/branch.js:591,593` | 默认支部 `'br-b1'` 有 5 个同名常量 + 5 处内联兜底。 | 换默认支部或多支部部署时须逐处改；漏一处即产生跨支部归属。 | 默认支部 id 收进 `core/domain/constants.js` 单一导出；兜底函数只允许一处。 | P2 |
| R2-18 | 硬编码 | `docs/src/services/activity/taskforce.js:685` | 专班报送触发线上支委会时，系统通知写死 `branchId:'br-b1'`。 | 非 br-b1 支部的专报表决通知会落到错误支部，目标支委收不到。 | 取 `activity.branchId || me.branchId`，缺失则不发并记录。 | P2 |
| R2-19 | 硬编码 | `docs/src/services/member/person.js:405-413` | mock 新增成员时 base 记录 `branchId:'br-b1'`。 | 组织委员在非 br-b1 支部新增成员，成员被静默归到演示支部；IAAA 待归属语义被破坏。 | base 的 `branchId` 取操作人所属支部；无归属时写 `null`，由支部确认链补。 | P2 |
| R2-20 | 硬编码 | `docs/src/services/core/auth.js:404` | 开发模式登录按角色找不到人时回落 `'p5'`。 | 角色未维护时静默以普通成员身份进入，演示/调试结果不可信。 | 找不到即显式失败并提示「该角色暂无成员」。 | P3 |
| R2-21 | 硬编码 | `docs/src/entries/pages/settings-entry.js:120,670,678`；`docs/src/services/branch/config-clean.js:29` | 配置变更记录「保留 100 / 展示 50」写在文案和切片里，两个数字各一份。 | 改上限要同时改文案与代码；以后台参数调整时页面说明会失真。 | 由 `CONFIG_HISTORY_MAX` 派生展示条数（或单独常量），文案引用同一数字。 | P2 |
| R2-22 | 硬编码 | `docs/src/entries/tabs/secretary/work-map-tab.js:110` | `pageSize: 10`，注释还写死「14 行 → 2 页」。 | 工作模块增删后注释失真；分页数与模块数无关系却写在一起。 | 页码由数据长度计算，注释删除固定数字（模块数用 `.length`）。 | P3 |
| R2-23 | 漂移 | `docs/src/data/mock/branches.js:15` | 注释仍写「现有 46 功能不变」。 | 当前页签已 62 个，按注释核对会误判配置默认值。 | 删除固定数字，改为「见 capabilities 注册表」。 | P3 |
| R2-24 | 呈现形态 | `docs/src/components/shell/header.js:377`；`docs/src/components/dashboard/gallery.js:103`；`docs/src/components/dashboard/activity-panel.js:97` | 通知铃铛 10 条、首页活动风采 6 条、首页活动列表 10 条，三处截断常量各自写死，无统一配置或溢出提示规范。 | 上限调整要改三处；紧急通知超过 10 条时被截断且没有「还有 N 条」的清晰出口。 | 截断值进统一展示常量；铃铛按「紧急优先 + 未读优先」排序后再截断，并给出「查看全部」。 | P2 |
| R2-25 | 重复计算 | `docs/src/components/record/calendar.js:312,319,667,671,1014,1021` | 「每天最多 3 个活动标签 + `+N 项`」在桌面月视图、移动视图、紧凑视图三处各写一遍。 | 改一处漏两处，三种视图同一天显示不同数量。 | 抽 `dayCapacity` 与 `overflowLabel` 两个常量/函数，三处共用。 | P2 |
| R2-26 | 呈现形态 | `docs/src/services/governance/secretary-overview.js:254-260` | 支书概况缺勤人员只列前 5 个，第 6 个起拼成「+N 人」纯文本。 | 这是需要处置的名单，却只能看到 5 人；「+N 人」不可点，无法下钻。 | 「+N 人」改为跳「考勤总表 · 本月缺勤」筛选的链接；或直接给完整名单折叠。 | P2 |
| R2-27 | 呈现形态 | `docs/src/entries/tabs/secretary/committee-meeting-tab.js:106`；`docs/src/entries/tabs/secretary/group-progress-tab.js:337,645,689`；`docs/src/entries/pages/branch-readonly-entry.js:108`；`docs/src/entries/pages/branch-config-entry.js:100` | 「最近 8 场支委会」「最近 10 条变更」「最近 4 场活动」「最近 10 场活动」「最近 5 次任命」五组上限散落，其中两处还在文案里复述数字。 | 上限无配置来源；文案与代码两份数字会漂移。 | 每类列表用一个命名常量，文案引用常量值；超出时给「查看全部」。 | P3 |
| R2-28 | 呈现形态 | `docs/src/entries/tabs/disc/attendance-tab.js:51`；`docs/src/entries/tabs/visitor/inspection-tab.js:43`；`docs/src/entries/tabs/secretary/todo-tab.js:441,464` | 考勤总表每页 20、成员台考察活动下拉 30、支书待确认块 8 行，均为裸数字。 | 同类「分页/截断」规则多套，无法统一审计；下拉 30 场后旧活动不可选。 | 分页值进统一表组件参数；下拉改为可搜索全量，不靠截断。 | P3 |
| R2-29 | 呈现形态 | `docs/src/components/governance/work-overview.js:51,679` | `_MAX_INLINE = 3`，但函数注释写「前 5 条由统一上限截取」。 | 维护者按注释核对会误判；实际行为与文档不一致。 | 注释改为引用常量名，不写具体数字。 | P3 |
| R2-30 | 呈现形态 | `docs/src/entries/tabs/org/overview-tab.js:17-23,37-58` | 组织台概况渲染后，用 DOM 文本正则（`/专班招募/` 等）识别「条线缺口」再补按钮，并把 `data-tab="development"` 原地改成 `talent`。 | 文案一改按钮就静默消失；共享组件输出结构变化时补丁失效；落点映射不在能力注册表里。 | 在 `work-overview` 的缺口项上直接输出 `tabId/action` 结构化字段；本台只提供映射表，不做 DOM 文本匹配与属性改写。 | P2 |
| R2-31 | 漂移 | `docs/src/data/mock/activities.js:38,47,48,55,56,73,111` | 7 月/8 月/10 月 15 日的活动仍为 `ongoing` 或 `published`：act-10（7/13 ongoing）、act-16（7/23 ongoing）、act-15（7/22 published）、act-21（7/25）、act-22（7/28）、act-30（8/28）、act-36（10/15）。 | 过去的活动不算「已结束」：支书概况「在办活动」虚高；复盘提醒、待归档统计漏掉这些场次；首页仍把它们当在办。 | 种子的时间与状态必须自洽：已过日期统一 `completed`（未归档）或明确置 `archived`；如需保留演示态，加 `demoFrozenAt` 并在读侧按该日期冻结判断。 | P1 |
| R2-32 | 漂移 | `docs/src/data/mock/taskforces.js:10,38,101,110,118,125` | tf-001 `active` 但 deadline 2026-07-17；tf-005 `recruiting` deadline 2026-08-20；tf-006 `recruiting` deadline 2026-08-15。 | 10 月仍有「招募中」专班且截止已过两个月；「活跃专班」统计虚高；报名状态显示「报名已截止」但专班仍招募。 | 过期未完结的专班种子改为 `completed`/`dissolved`，或把 deadline 推到未来；读侧对「recruiting 且 deadline < today」给出明确「已截止」态而不是继续招募。 | P1 |
| R2-33 | 漂移 | `docs/src/services/governance/todo.js:1597-1612`；`docs/src/data/mock/people.js:10` | 种子待办「设置第三党小组组长」恒存在，但 p4 已是第三党小组组长（`role:'leader'`）。 | 这是一条永远无法正确销项的假待办：点「去赋权」会发现已设置；每次 seed 补齐又把它加回来。 | 删除该种子；若仍需演示「待任命」，造一个确实无组长的第四组或删掉 p4 的 leader 角色（二选一）。 | P1 |
| R2-34 | 漂移 | `docs/src/services/governance/todo.js:1578-1595` | 种子待办「提交红色徒步新闻稿」`deadline:'2026-12-31'`、`sourceId:null`；活动 act-37 在 10/22。 | 截止日与活动无派生关系，12/31 后永久逾期；`sourceId:null` 使活动归档不会自动销项，只能手工完成。 | `sourceId` 指向 act-37，deadline 由 `activity.date + policy 宣传时限` 派生；或删除该种子，改由活动生命周期自动派生。 | P2 |
| R2-35 | 漂移 | `docs/src/data/mock/inspection.js:17-79`；`docs/src/core/domain/policy-defaults.js:120` 起 | 42 条考察记录中 39 条 `status:'pending'`，`recordedAt` 集中在 7-8 月；按「待确认 + 超过 N 天」判据全部超期。 | 纪检台「考察超期未确认」首屏被 39 条历史种子占满，真实新记录被淹没；「考察待确认」待办计数失真。 | 种子里只保留 2-3 条近期 pending，其余改 `confirmed` 或下架；种子时间改为相对今天生成，避免随部署日期整体过期。 | P2 |
| R2-36 | 漂移 | `docs/src/data/mock/seed.js:99-118` | 补课任务 `mk-seed-1` 截止 2026-09-17，10 月仍 `pending`。 | 页面显示「补课截止 2026-09-17」却仍可提交，且无逾期态/催办；与纪检台「等闭环」长期并存。 | 补课任务引入「逾期」派生态（`deadline < today && pending`），页面显式标注；种子截止改为相对日期或随演示推进更新。 | P2 |
| R2-37 | 漂移 | `docs/src/data/mock/notices.js:184` | 所有种子通知的 `createdBy` 统一注入为 `'p13'`（现任支书快照）。 | 支书换人后，新支书无法编辑/撤回这些种子通知（发布者判据读 `createdBy`），审计显示错误发布者。 | 种子发布者改为系统账号或 `null` 并在读侧显示「系统初始通知」；不要把「当前支书」写进历史通知。 | P2 |
| R2-38 | 漂移 | `docs/src/data/mock/accounts.js:5-29`；`docs/src/data/mock/people.js:10` | 18 个演示账号覆盖支书/副支书/三委员/p1/p2 组长/成员，但**没有 p4**（第三党小组组长）；注释却声称「角色覆盖…组长」。 | 第三组组长的组长台无法用演示账号进入；与 R2-33 的假待办叠加，演示「设置第三组组长」永远走不通。 | 补 p4 账号（学号 2400012348），并加守卫：每个 `role==='leader'` 至少一个账号；注释与账号清单同源生成。 | P2 |
| R2-39 | 漂移 | `docs/src/data/mock/notices.js:2` | 注释仍写「7 月通知（当前有效）」，实际这些通知 `expireDate` 在 7-8 月，`activeOnly` 已全部过滤。 | 审计/维护者按注释找「当前有效通知」会找不到，误判数据丢失。 | 注释改为「历史通知（多数已过期）」，有效期由 `expireDate` 决定，不在注释里断言。 | P3 |
| R2-40 | 死写入 | `docs/src/entries/tabs/prop/archive-tab.js:1113-1128`；对照 `server/db.js:17`、`docs/src/data/api-adapter.js:556-568` | API 形态上传宣传材料只写 `fileSpaceRecords` + 内存 `archiveRecords.push`，**没有调用** `archiveRecords.create`；而服务端有 `archive_records` 表与 `/api/v1/archiveRecords`。 | 刷新后归档记录消失（只有文件空间元数据还在），「产出物区/关闭校验」读不到刚上传的材料；同一份上传两套事实。 | 上传成功后调用 `getAdapter().archiveRecords.create({...})` 落库；删除时同步删服务端行；注释中「server 端无 archiveRecords 表」需删。 | P1 |
| R2-41 | 硬编码 | `server/routes/iaaa.js:164` | IAAA 自助建号使用 `id: 'p_'+12 位 uuid`。 | 与「新成员 id=学号」的现行口径冲突；IAAA 是生产主入口，会在服务端持续制造 `p_` 代理键，下一批迁移又要再洗一遍。 | 新用户 `id` 直接用 `studentId`；与 `POST /members` 的 P1-12 修复保持同一规则。 | P1 |
| R2-42 | 死读取 | `docs/src/data/data-adapter.js:269,304`；`server/test/data-lifecycle-guard.test.mjs:86-88` | `committeeBroadcasts` 已停止写入，但 api 形态每次 init 仍拉取整表进 `mockDB`；前端无任何展示。 | 存量广播持续占用内存与同步流量；守卫把它列入允许清单后，后续无人清理。 | 停止拉取该域（仅保留迁移脚本读取）；或在支委台提供一次性「历史广播」只读入口后归档。 | P3 |
| R2-43 | 死读取 | `docs/src/services/activity/inspection.js:137,159`；`docs/src/services/activity/inspection-migrate.js:92-94` | 迁移无法回填父键的考察记录标 `legacy:true`，写口一律拒绝，提示「历史考察缺少工作组键（只读）」。 | 这些行永久只读，页面没有「补录父键 / 重新挂接」入口；只能重新上传，旧行继续堆积。 | 在纪检台给 legacy 行一个受控「补挂工作组」写口（留痕），或提供一次性修复向导；否则应在列表默认隐藏 legacy 行。 | P3 |
| R2-44 | 死读取 | `docs/src/services/activity/makeup.js:23` | 顶部 `import { PEOPLE } from '../../data/mock/index.js'`，文件内无任何使用。 | 静态种子依赖进入服务层，容易让后续维护者误以为补课逻辑读的是种子名单。 | 删除该 import。 | P3 |
| R2-45 | 死读取 | `docs/src/components/shell/workspace-shell.js:436-439`；`docs/src/components/dashboard/taskforce-list.js:54-68` | 已撤页签 `monitor` / `governance-overview` 的兼容别名仍硬编码在 shell；`TASKFORCE_TAB` 仍把纪检/组长映射到已删的 `tf-view`，只靠 `TASKFORCE_HREF` 抢先覆盖。 | 任一映射漏掉 override，就会跳到不存在的页签；已撤页签名继续在代码里存续，无 capabilities 校验。 | 别名表加注释与来源，并加守卫：映射目标必须存在于对应 capabilities；能删的旧 id 直接删。 | P2 |
| R2-46 | 重复计算 | `docs/src/services/governance/secretary-overview.js:229-244` | 支书概况「本月出勤率」分母是**本月已录入的考勤记录数**，不是应到人次；录 3 条全勤也显示 100%。 | 这是首屏指标，录入不全时给出虚假高值；同一份数据在纪检台有 `coverage` 字段但这里不用。 | 分母改用 `attendanceRosters`/`getMeetingRosterIds` 的应到人次（或至少同时显示 `coverage`）；出勤率与覆盖率分开呈现。 | P1 |
| R2-47 | 重复计算 | `docs/src/services/activity/attendance.js:620,656`；`docs/src/components/dashboard/stats.js:71-73` | 出勤率至少四种分母：按场次 `present/roster`、按人 `present/已录场次`、首页 `present/本月记录`、支书概况 `present/全部记录`。 | 同一人、同一月在首页、成员台、纪检导出、支书概况可能得到四个百分比。 | 保留两个明确语义的函数（`attendanceRateByRoster` / `attendanceRateByRecorded`），页面必须标注用的是哪一个；禁止页面自己算。 | P2 |
| R2-48 | 重复计算 | `docs/src/services/governance/secretary-overview.js:313`；`server/routes/resources/branch-scope.js:8`；`docs/src/core/domain/constants.js:737-751` | 「在办活动」有三种判据：支书概况 `!archived`（含 draft/cancelled）；服务端 `TERMINAL_ACTIVITY`（含 cancelled、executed）；前端 `isActivityEnded`（completed/archived，不含 cancelled）。 | 支书台「在办活动」把草稿和已取消都算进去；党委台账与支书台数字对不上。 | 统一用 `isActivityLive`（未归档且未取消）或明确「在办 = 未结束」；服务端复用同一状态集合并删除本地 `TERMINAL_ACTIVITY`。 | P1 |
| R2-49 | 死写入 | `docs/src/services/governance/notice.js:557-563,574-577,315`；`docs/src/components/dashboard/stats.js:58` | 通知「已读」是共享记录上的一个布尔值：任何一个人点开广播通知，所有人的未读计数都归零；私信靠逐人 fan-out 规避，广播没有。 | 「未读通知」统计与铃铛对其他人失真；支书无法知道哪些人还没读；通知送达不可追溯。 | 新增逐人已读表（形状同 `issue_unread`：`personId:noticeId`），广播按人写；记录上的 `read` 只作兼容或删除。 | P1 |
| R2-50 | 权限/空值 | `docs/src/core/domain/profile-access.js:24-32` | 读/维护权限判定用 `actor.branchId || 'br-b1'`、`member.branchId || 'br-b1'`；IAAA 待归属成员 `branchId:null` 会被当成 br-b1 成员。 | br-b1 组织委员可读取待归属者的档案（服务端 GET 走同一函数），与「支部确认前什么也看不到」的口径冲突；客户端还会给待归属者显示编辑按钮。 | `branchId:null` 明确视为「无支部」，不参与同支部判定；只有显式 `branchId` 相等才放行；同时补一条守卫。 | P1 |

> 计数：50 条新发现。P1 12 条（R2-10/11/12/31/32/33/40/41/46/48/49/50）；P2 23 条（R2-01/03/04/08/09/13/14/15/16/17/18/19/21/24/26/30/34/35/36/37/38/45/47）；P3 15 条（R2-02/05/06/07/20/22/23/25/27/28/29/39/42/43/44）。

---

## 二、空值可写性矩阵

> 判定口径：写入口 = 弹窗/服务层/接口三者任一；「入口路径」写用户实际能点到的地方。

| 字段 | 屏幕 | 当前呈现 | 是否有写入口 | 入口路径 | 建议 |
|---|---|---|---|---|---|
| 学号 | 个人档案 · 组织事实 | `—` | 有（档案编辑模态） | 档案页「编辑组织事实」→ 学号输入 | 保留入口；但改学号必须同步账号层（上轮 01 未闭环） |
| 届别 | 个人档案 · 组织事实 | `—` | 有 | 「编辑组织事实」→ 届别输入 | 组织事实按钮的 `focusFields` 目前不含届别，建议补上 |
| 党小组 | 个人档案 · 组织事实 | 空串→「未分组」；缺字段→`—` | 有（自由文本） | 「编辑组织事实」→ 党小组输入 | 改活组下拉，禁止自由文本（上轮 27 未闭环） |
| 阶段起始日 | 个人档案 · 组织事实 | `—` | **无人工入口**（只在阶段确认通过时同笔落档） | 无 | 为空不展示，或补只读说明；不要留无出口的「—」 |
| 在册备注 | 个人档案 · 在册与留痕 | `—` | 有，但单独保存被拒（须随状态变更） | 「变更在册状态」→ 备注 | 开单独写口或明确标注「随状态变更填写」（上轮 04 未闭环） |
| 角色 | 个人档案 L0 | 「无治理角色」 | 无（治理字段） | 任命链 / 党委台 | 保留只读，文案说明维护方（上轮 08） |
| 所属支部 | 个人档案 L0 | 「支部未归属」 | 无（治理字段） | 党委台支部管理 | 同上；待归属者应显示「待支部确认」 |
| 党委组织员 · 党小组/阶段 | 个人档案 | 「未分组」/`—` | 无（角色不适用） | 无 | 改为「不适用（党委组织员）」或隐藏两行（R2-03） |
| 本人自述 15 字段 | 个人档案 · 本人自述 | 「未填写」 | 有 | 本人「填写/编辑我的自述」；组织委员「代录自述」；名册批量导入 | 有入口；空值词改为与其他区一致（R2-01） |
| 自述列表子单元格 | 个人档案 · 本人自述 | `—` | 有（同一自述表单） | 同上 | 按列给空值语义，不把「未填」和「不适用」都写成 `—`（R2-02） |
| 考勤快照 · 学号/阶段/小组/类别 | 纪检台考勤总表 | `—` | **无**（上传时快照） | 无 | 标注「登记时未采集」，整列全空则隐藏（R2-05） |
| 流动台账 · 学号/届别/备注 | 组织台成员流动 | `—` | **无**（登记快照） | 撤销后重新登记 | 同上（R2-06） |
| 宣传初稿 · 撰写人 | 宣传台待审核 | `—` | 有（但选填） | 组长台/组织台「添加宣传记录」 | 默认当前登录人，改为必填（R2-08） |
| 配置变更 · 记录人 | 设置中心 | `—` | 无（历史行） | 无 | 用「系统 / 迁移前」语义值（R2-07） |
| 支部名称 / 类别 | 设置中心 · 支部信息 | `—` | 无（党委治理） | 党委台「支部管理」 | 本页已有说明；空值时直接写「待党委录入」 |
| 支部自述 / 页眉名 | 设置中心 · 支部信息 | `—` | 有 | 「打开换组织向导」 | 空值旁给向导直达按钮 |
| 换组织人选 · 支部 | 换组织向导 | `（— · 角色）` | 有（选人） | 向导步骤 | 改为「待归属」并从可任命候选剔除（R2-09） |
| 补课截止 | 成员台考勤概况 | `—` 或过期日期 | 无（任务派生） | 纪检确认缺勤时生成 | 截止由 `absentDate + policy` 派生；过期给「已逾期」态 |

**结论**：真正「无信息且无入口」的死信息集中在 **阶段起始日**、**党委组织员的党小组/阶段**、**考勤与流动台账的快照列**；「有入口但读侧不刷新」仍是学号与账号层（上轮 01）；「有入口但写不进去」仍是在册备注单独保存（上轮 04）。

---

## 三、人员 id 迁移：p* 文件-处数清单

> 统计口径：`['"]p\d+['"]` 字符串字面量出现次数（含种子、注释示例；不含 `p_pc`、`p_` 前缀新 id）。`docs/src` 合计 418 处。

### 3.1 mock 数据（409 处）

| 文件 | 处数 | 备注 |
|---|---:|---|
| `docs/src/data/mock/activities.js` | 103 | organizer/assignments/executor 快照，迁移主战场 |
| `docs/src/data/mock/inspection.js` | 84 | personId/recordedBy，含专班 workgroupId |
| `docs/src/data/mock/attendance.js` | 63 | personId/recordedBy，另有 `_ALL_PERSON_IDS` 派生 |
| `docs/src/data/mock/people.js` | 52 | 50 个 id + p5/p9 的 `updatedBy:'p11'` 两处 |
| `docs/src/data/mock/taskforces.js` | 38 | manager/initiator/members/by |
| `docs/src/data/mock/seed.js` | 19 | 分工、报名、上报、补课 |
| `docs/src/data/mock/accounts.js` | 17 | 18 个账号中 17 个 `personId:'p*'` + p_pc 1 个 |
| `docs/src/data/mock/review.js` | 16 | organizerId/annotatedBy |
| `docs/src/data/mock/thought-reports.js` | 11 | personId/personName/by |
| `docs/src/data/mock/party-groups.js` | 3 | createdBy |
| `docs/src/data/mock/notices.js` | 2 | 受众种子 p11 + 注入 createdBy p13 |
| `docs/src/data/mock/branches.js` | 1 | secretaryId p13 |

### 3.2 非 mock 代码（8 个文件 / 9 处，迁移前必须先改）

| 文件:行号 | 处数 | 性质 | 处理 |
|---|---:|---|---|
| `docs/src/entries/tabs/prop/archive-tab.js:1118` | 1 | **活写口** `uploadedBy:'p12'` | 改当前登录人（R2-10） |
| `docs/src/entries/workspace/ws-prop-commissioner-entry.js:26` | 1 | **活判据** `initiator==='p12'` | 改角色派生（R2-11） |
| `docs/src/services/core/auth.js:404` | 1 | 开发登录兜底 `'p5'` | 改显式失败（R2-20） |
| `docs/src/data/workgroup-seed-sync.js:108` | 1 | 演示授权 personId p5 + grantedBy p_pc | 种子可保留，但需标注演示快照 |
| `docs/src/core/domain/domain.js:243` | 1 | JSDoc 示例 `'p5'` | 文档改学号示例 |
| `docs/src/services/member/person.js:50` | 1 行（2 字面量） | JSDoc 示例 `'p1','p10'` | 文档改学号示例 |
| `docs/src/services/governance/issues.js:576` | 1 | JSDoc 示例 `'p11'` | 文档改角色键 |
| `docs/src/components/feedback/issue-dispatch-view.js:26` | 1 | JSDoc 示例 `'p11'` | 文档改角色键 |

### 3.3 迁移读数

- 前端活写口/活判据中仍有 **3 处**直接依赖 p*（R2-10/11/20），其余 6 处为种子或注释。
- 服务端新增入口新增了一处 `p_<uuid>`（`server/routes/iaaa.js:164`），**不在**上述 418 处统计内，但属于同一迁移面。
- 账号覆盖：51 人名册、18 个账号；第三党小组组长 p4 无账号（R2-38）。

---

## 四、上轮遗留未闭环（不占新发现编号，只作交接）

| 上轮编号 | 现状 | 本轮补充证据 |
|---|---|---|
| 01 学号与登录账号不同源 | 仍在：`person-edit-modal` 可改学号，账号层无重命名钩子 | `services/core/accounts.js` 仅在 `member-flow.registerIntake` 调用 `createAccount`；改档案不触发 |
| 03 阶段起始日无人工入口 | 仍在 | 本轮补：编辑模态「完整档案」也没有该字段（R2-04） |
| 04 在册备注单独保存被拒 | 仍在：`person-edit-modal.js:362` 的 `noteOnly` 分支 | 空值矩阵已列 |
| 17 组长可上传类型集合 | 仍在：`leader/attendance-tab.js:87` | 与 `policy-defaults.attendance.recorderByType` 不一致 |
| 21 专班 manager 恒 p11 | 仍在：8 个专班 | 与 R2-32 时间漂移叠加，演示「统筹人」长期同一人 |
| 22 支部/任命 p13、p_pc | 仍在：`branches.js:34`、`seed-baseline.js:58` | 生产 baseline 仍用 `p_pc` 作 id |
| 27 党小组自由文本 | 仍在：`person-edit-modal.js:238` | 与活组下拉未打通 |
| M9 `u_*` 幽灵账号 | 仍在：`domain.js:434-449` | 且 `u_exec` 仍被写入活动（R2-12） |

---

## 五、共识 5 条

1. **空值必须能回答「谁写、从哪写」**：阶段起始日、党委组织员的分组/阶段、考勤与流动台账快照列，当前都只有占位没有出口；应分别改为「隐藏 / 不适用 / 登记时未采集」，不再用同一个「—」承担三种语义。
2. **人员归属字段一律取会话，不取字面量**：`p12`、`u_exec`、`p5` 这些残留表明上一轮的清理只覆盖了 `|| 'pN'` 一种写法；应以「写入字段是否 personId」为扫描面，而不是以语法形态为扫描面。
3. **工作流状态必须与日期自洽**：过去的活动仍是 `published/ongoing`、过期的专班仍在 `recruiting`、过期的补课仍 `pending`，会让首屏所有「在办/待办/逾期」指标同时失真；mock 需要一条时间老化策略。
4. **API 形态的写入必须走适配器落库**：宣传材料上传只写内存 `archiveRecords` 是典型反例；「内存里看得见、刷新就没了」比空态更有害。
5. **逐人状态不能存在共享行上**：通知已读是全局布尔，广播场景下一人已读等于全员已读；应改为逐人表（与 `issue_unread` 同形），共享行只保留通知本体。

## 六、分歧 3 条

1. **mock 时间老化：动态派生还是冻结快照**：一种做法是种子按「相对今天」生成状态（活动日期随部署时间平移、过期自动 completed），演示永远自洽但每次读数不同；另一种做法是保留固定历史快照，另加 `demoFrozenAt`，读侧按冻结日判断「当时是否在办」，演示可复现但与今天的时间感脱节。分歧点在「演示稳定性」与「逻辑正确性」之间。
2. **通知已读的落法**：一种做法是新增 `notice_reads(personId, noticeId)` 逐人表，广播只写一条通知、读态按人查；另一种做法是发布时按受众 fan-out 成每人一条（沿用私信做法），读态继续用行内布尔。前者省存储、后者改动小但会让通知表按人数膨胀。
3. **系统派生字段是否开人工补录口**：阶段起始日、在册备注、legacy 考察父键都属于「系统本应自动落、历史却没落」的字段。一种意见是只允许系统写、为空就不展示；另一种意见是给组织委员一个受控补录口并留痕。分歧点在「派生优先」与「历史可修复」之间。

---

## 附：审查方法与只读声明

- 逐文件实读：`person-entry.js`、`person-profile-sections.js`、`person-edit-modal.js`、`profile-access.js`、`self-profile.js`、`person.js`、`accounts.js`、`member-flow.js`、`roster.js`、`secretary-overview.js`、`today-summary.js`、`todo.js`、`notice.js`、`attendance.js`（service + 三台页面）、`taskforce.js`、`inspection.js`、`inspection-migrate.js`、`review.js`、`archive-tab.js`、`write-tab.js`、`ws-prop-commissioner-entry.js`、`workspace-shell.js`、`taskforce-list.js`、`calendar.js`、`stats.js`、`gallery.js`、`activity-panel.js`、`header.js`、`work-overview.js`、`org/overview-tab.js`、`talent-tab.js`、`group-progress-tab.js`、`committee-meeting-tab.js`、`settings-entry.js`、`branch-config-entry.js`、`branch-readonly-entry.js`、`data-adapter.js`、`mock-adapter.js`、`workgroup-seed-sync.js`、`domain.js`、`constants.js`、`policy-defaults.js`、`people.js`、`accounts.js`、`activities.js`、`attendance.js`、`inspection.js`、`review.js`、`taskforces.js`、`notices.js`、`seed.js`、`branches.js`、`server/db.js`、`server/seed.js`、`server/seed-baseline.js`、`server/routes/{auth,member,iaaa,committee}.js`、`server/routes/resources/{branch-scope,gates}.js`。
- 辅助检索：`未填写` / `—` / `暂无` / `未设置` / `'p\d+'` / `u_exec` / `br-b1` / `DEFAULT_BRANCH_ID` / `slice(0,N)` / `>= 90` / `12|9` / `active|recruiting` / `createdBy` / `read` 等关键词全仓扫描。
- **未修改任何产品代码；未 commit；未改动 `.ctx` 顶层；本报告之外未写入任何文件。**
  （注：以上为审查时点声明；后续修复见文末「处置表」，实际改动仅追加本表。）

---

## 七、处置表（第二轮核心 P1 修复，2026-10-20）

> 口径：只记录本轮实际处置；不修改上文原发现正文。测试读数见本节末。

| 编号 | 状态 | 文件:行号 | 理由 / 修法 |
|---|---|---|---|
| R2-10 | 已修 | `docs/src/entries/tabs/prop/archive-tab.js:1094,1121` | `uploadedBy` 改 `currentUserId()`；无会话直接拒绝上传并提示重新登录，不再写死 `p12`。 |
| R2-11 | 已修 | `docs/src/entries/workspace/ws-prop-commissioner-entry.js:30-41` | 专班判据改「`role==='prop-commissioner'` 角色派生 ∪ 当前登录人 ∪ active 工作组授权（workgroupId）」；删除名称含「宣传」与 `p12` 子串判据。 |
| R2-12 | 已修 | `leader/write-tab.js:494`；`services/branch/workforce.js:153-164`；`mock-adapter.js:287-291,389-393,486-490,496,648-651`；`data-loader.js:19-27`；`workspace-shell.js:205` | 清除全部 `\|\| 'u_exec'`：写口取 `currentUserId()`，缺失拒绝写入；装载/兜底映射缺失保持 `null`，读侧显示「—」；活动创建端在 `createdBy/organizer` 均缺失时显式抛错（分工议题写口补当前登录人）。 |
| R2-16 | 已修 | `secretary-overview.js:190,320`；`stats.js:57`；`taskforce-list.js:151`；`work-overview.js:571`；`org/inspection-tab.js:51`；`todo.js:1529`；`signup-panel.js:54`；`org/taskforce-tab.js:926` | 手写 `active + recruiting` 全部改引 `domain.js::isTaskforceActiveStatus` / `TASKFORCE_ACTIVE_STATUSES`；服务端 `branch-scope.js` 保留 canonical 单一源。 |
| R2-31 | 延期 | `docs/src/data/mock/activities.js` | 属 mock 种子时间老化，交由另一子代理；本批未触碰 mock/ 数据文件。 |
| R2-32 | 延期 | `docs/src/data/mock/taskforces.js` | 同上（过期专班种子）。读侧统一判据已就绪，种子日期另批处理。 |
| R2-33 | 延期 | `docs/src/services/governance/todo.js` 种子段 | 假待办属 mock 种子/演示数据，交由另一子代理；本批未动种子正文。 |
| R2-40 | 延期 | `docs/src/entries/tabs/prop/archive-tab.js` | 需补 `archiveRecords.create` 落库与删除同步，涉及 API 写口与前端流程；本批仅修 `uploadedBy`，按任务边界延期。 |
| R2-41 | 已修 | `server/routes/iaaa.js:167` | 自助建号 `id = ident.studentId`（学号/工号）；`_verifyWithIaaa` 已保证非空，空值回调直接 401；与「新成员 id=学号」同源。 |
| R2-46 | 已修 | `secretary-overview.js:229-243,266-271`；`services/activity/attendance.js:593-643,683` | 出勤率分母改应到人次：`summarizeAttendanceByActivity` 优先冻结 roster，未冻结回退「支部在册应到名单（党小组会按本组）∪ 主题党日报名」，并跳过不考勤类型；未录返回 `attendanceRate:null` + `attendancePending:true`，同时给 `attendanceCoverage`；低出勤提示只统计覆盖率 > 0 的场次。 |
| R2-47 | 延期 | `attendance.js` / `stats.js` | 全站「按场次 / 按人 / 按记录」两套语义收敛属 P2；本批只修支书概况首屏分母，成员台/首页口径留给 P2。 |
| R2-48 | 已修 | `constants.js:754-765`；`secretary-overview.js:316-331`；`server/routes/resources/branch-scope.js:2,38` | 新增 `isActivityInProgress`（排除 draft/cancelled/completed/archived；`executed` 按历史终态）；支书概况、按人视图、党委台账统一引用；`branch-scope` 删除本地 `TERMINAL_ACTIVITY`。 |
| R2-49 | 已修 | `notice.js:65-77,236-245,289,549,606-651`；`mock-adapter.js:527-543` | 共享通知行改用 `reads: personId[]`；`list/getAll/getById` 按当前观看者投影 `read`，铃铛/首页/待办未读自动按人；`markRead/markAllRead` 只追加当前人，无会话拒绝写。迁移：旧全局 `read:true` 一次性回填当前登录人后删除该字段，无会话按未读；不新增域/表，未新增删除守卫项。 |
| R2-50 | 已修 | `docs/src/core/domain/profile-access.js:16-28,38,48-52` | `branchId:null` 明确视为「无支部」：组织委员不可读、不可维护；仅 `undefined`（历史缺字段）回落 br-b1；待归属者本人仍可读自己。 |
| 上限项（R2-26/27/28/29 等） | 延期 | `secretary-overview.js:254-261` 等 | 报告 P1 清单未含「在职/最近 N 条」上限；本轮任务第 9 条为条件项，条件不成立，按 P2/P3 交由另一子代理。 |
| R2-13 | 延期 | `mock-adapter.js` / `data-loader.js` / `calendar.js` | 本批已删除 `u_exec` 伪写，但 `executor/supervisor` 字段整体下线涉及日历颜色语义（P2），交由另一子代理。 |

**测试读数（2026-10-20）**：

- 核心批次 104/104 通过：`secretary-overview-attendance`、`notice-audience`、`notice-message`、`notice-deeplink-guard`、`person-profile-service`、`iaaa-onboarding`、`data-lifecycle-guard`、`mock-api-parity`、`permission-gate`、`member-persist`、`perf-version-token`、`perf-index-equivalence`、`state-enum-guard`、`party-committee`、`mock-multi-branch`。
- 扩展批次 52/52 通过：`iaaa-ui-onboarding`、`publicity-static-guard`、`material-link-truth`、`output-block-policy`、`branch-affiliation`、`branch-resource-isolation`、`ux-guard`、`person-profile-presentation`、`mock-integrity`、`write-path-guard`。
- 通知/出勤复跑 18/18 通过。
- 写链回归复跑 69/69 通过：`notice-audience`、`secretary-overview-attendance`、`state-enum-guard`、`workforce-gate`、`module-owner-authz`、`activity-creation-transaction`、`permission-gate`、`data-lifecycle-guard`。
- 考勤/缓存复跑 34/34 通过：`secretary-overview-attendance`（含未冻结名单回退）、`attendance-roster-union`、`notice-audience`、`perf-version-token`、`perf-index-equivalence`、`meeting-attendance-rules`。
- 运行前置：`DISABLE_PASSWORD_CHECK=1`、`DEMO_READONLY=0`（与 `server/package.json` 的 test 脚本一致）。

---

## 八、处置表补记（第二轮 P2 + mock 漂移批，2026-10-20）

> 口径：只追加本批（第二子代理）实际处置；上文原发现正文与上表未改。未 commit、未 bump 版本号；`docs/src` import 后缀保持 `?v=20261020c`。

| 编号 | 状态 | 文件:行号 | 理由 / 修法 |
|---|---|---|---|
| R2-31 | 已修 | `data/mock/activities.js:35-38,47-49,67-74,83,111`；`data/mock/seed.js:18-20,28` | 10 场已过活动收口为 `completed`（act-10/15/16/21/22/27/29/30/31/36）；act-37（10/22）保持 `published`。act-10 关联任务 tsk-007/008 与分工 assign_seed_005 同步 completed（M2 判据：完成态活动不得挂未完成任务）。**在办活动 11 → 1**。 |
| R2-32 | 已修 | `data/mock/taskforces.js:8-15,47-68,97-129`；`data/workgroup-seed-sync.js:102-120`；`server/test/form-loop-registry.mjs:719-745,1000-1029` | tf-001/tf-005/tf-006 过期未完结 → `completed`；tf-002（常设 SOP 维护）保持 `active`、deadline 7/25→12/31。原 tf-001 承载的「成员产出填报 / 组织委员逐条核验」两个演示入口随 p5 与待核产出迁到 tf-002（并补 `wg-taskforce-tf-002` 授权），不新造账号、不虚增人数。**在办专班 4 → 1**。 |
| R2-33 | 已修 | `services/governance/todo.js:1577-1600`；`server/seed.js:193-197`；`server/test/{mock-api-parity,round3-4-security,party-group}.test.mjs` | 删除 `todo_seed_7`「设置第三党小组组长」（p4 已是组长；并入 `OBSOLETE_SEED_IDS` 清理老 localStorage 残留）。mock 与 server 同源仍为 `SEED_TODOS`；todos 种子下限 2→1。 |
| R2-40 | 已修 | `entries/tabs/prop/archive-tab.js:707-727,868-874,1090-1155`；新增 `services/activity/archive.js`；`data/mock-adapter.js:1116-1152`；`data/api-adapter.js:565-572`；新增 `server/test/archive-record-write.test.mjs` | 上传/删除统一走 `ArchiveStore`：api → `POST/DELETE /api/v1/archiveRecords`（落 `archive_records` 表，刷新可读）；mock → MockAdapter（localStorage）。删除原「server 端无 archiveRecords 表」错误注释。两条回归：mock 写删同源、api 必须 POST 而非只写内存。 |
| R2-47 | 已修 | `services/activity/attendance.js:674-748`；`components/dashboard/stats.js:63-99`；`entries/tabs/visitor/attendance-tab.js:72-115,130-145` | 新增显式语义 `attendanceRateByRoster` / `attendanceRateByRecorded` 与 `summarizePersonAttendanceByRoster`（应到分母）；首页个人考勤、成员台「我的出勤率」、单场行均改用应到人次，未录显示「待录入」，不再把 `records.length` 当分母。 |
| R2-13 | 已修 | `data/mock-adapter.js:283-292,386-395,480-495`；`data/data-loader.js:19-28`；`components/shell/workspace-shell.js:204-206`；`components/record/calendar.js:564-578,674-684`；`services/member/person.js:510-518`；`core/domain/domain.js:33-34` | 活动模型删除 `executor`/`supervisor` 写入与人员引用判定；日历活动点色改按活动类型（`getActivityColor`），不再把 personId 当角色键。`executor` 仅保留在 SOP 任务节点（角色键）语义中。 |
| R2-14 | 已修 | `services/activity/attendance.js::attendanceRateTone`；`stats.js`；`visitor/attendance-tab.js` | 出勤率分档单一源：良好线 90 + 制度提示线 `attendance.lowRateHint`（默认 80），三处共用；不再 90/70 与 90/80 两套。 |
| R2-15 | 已修 | `core/domain/policy-defaults.js:136-146,279-285`；`entries/tabs/org/talent-tab.js:55-64,96-108` | 预备期 12/9 个月收进 `POLICY_DEFAULTS.member.probation`（institutional，登记 `POLICY_FIXED`）；`_monthsSince` 改为按日判断的**整月**差，消除同日前后一个月偏差。 |
| R2-17 | 部分修 | `core/domain/constants.js:10-20`；`mock-adapter.js`、`services/member/{party-group,member-flow}.js`、`core/domain/profile-access.js`、`secretary/group-progress-tab.js` | 新增 `DEFAULT_BRANCH_ID` 单一导出 + `resolveBranchId`；删除 5 个同名局部常量。仍有约 28 处内联 `|| 'br-b1'`（页面过滤/审计）未扫，列入下一批同类合并。 |
| R2-18 | 已修 | `services/activity/taskforce.js:680-694` | 专班报送通知 `branchId` 取 `activity.branchId || tf.branchId || me.branchId`；三者皆空则跳过并 warn，不再写死 br-b1。 |
| R2-19 | 已修 | `services/member/person.js:123-129,392-420` | mock 新增成员 `branchId` 取操作人（`opts.by`）所属支部；无操作人/无支部 → `null`（待归属），已有成员不改原归属。 |
| R2-21 | 已修 | `services/branch/config-clean.js:29-33`；`entries/pages/settings-entry.js:39,120,670-678` | 新增 `CONFIG_HISTORY_DISPLAY_MAX=50`；展示切片与设置页说明同引 `CONFIG_HISTORY_DISPLAY_MAX` / `CONFIG_HISTORY_MAX`。 |
| R2-24 | 已修 | `core/domain/constants.js::DASHBOARD_LIMITS`；`shell/header.js:377`；`dashboard/gallery.js:103`；`dashboard/activity-panel.js:97` | 通知 10 / 风采 6 / 活动 10 收进单一常量，三处共用。 |
| R2-30 | 已修 | `components/governance/workforce-duty-card.js:26-30`；`components/governance/work-overview.js:204-238`；`entries/tabs/org/overview-tab.js:1-35`；`server/test/page-sweep.test.mjs:521-532` | 履职卡「发展党员」直接映射 `talent`；条线缺口由 `work-overview` 结构化 `gapTab` 输出；删除 org 外壳按 DOM 文案/属性打补丁的整段逻辑，S22 守卫改钉新结构。 |
| R2-34 | 已修 | `services/governance/todo.js:1577-1596` | 宣传待办 `sourceId` 指向 act-37、`sourceType=activity`、`actionData.activityId`；deadline 12/31→10/29（活动日 + T+7），活动归档可随源销项。 |
| R2-35 | 已修 | `data/mock/inspection.js:85-96` | 只保留最近一批（act-26，8/7）3 条 `pending`（insp-24/25/26），其余历史 39 条统一 `confirmed`；用派生循环而非逐条改字面量，mock/server 同源生效；不伪造 recordedAt。 |
| R2-36 | 已修 | `entries/tabs/visitor/attendance-tab.js:140` | 补课截止在 `pending && deadline < today` 时显式标「已逾期，请尽快提交」；种子截止保持 `缺勤日 + policy T+7`（9/17）不伪造。 |
| R2-37 | 已修 | `data/mock/notices.js:181-190` | 种子通知 `createdBy` 由 `'p13'` 改为 `null`（系统初始通知），不再把现任支书写进历史通知；真实发布仍写当前登录人。 |
| R2-38 | 已修 | `data/mock/accounts.js:11-16`；`server/test/mock-integrity.test.mjs:153-158` | 补第三党小组组长 p4 账号（2400012348）；mock-integrity 新增「每个 role=leader 至少一个演示账号」守卫。 |
| R2-39 | 已修 | `data/mock/notices.js:2` | 注释由「7 月通知（当前有效）」改为「历史通知（多数已过期；有效期由 expireDate 决定）」。 |
| R2-44 | 已修 | `services/activity/makeup.js:20-24` | 删除未使用的 `PEOPLE` import。 |
| R2-45 | 已修 | `components/dashboard/taskforce-list.js:51-66` | 删除 disc/leader → 已撤页签 `tf-view` 的两条死映射（TASKFORCE_HREF 抢先覆盖）；shell 旧深链别名保留并注明来源。 |
| R2-01/02/03 | 延期 | 个人档案/自述空值词表 | 属前端文案/版式，已由另一子代理承接；本批按「不改前端文案/版式」边界未动。 |
| R2-04/08/09 | 延期 | 编辑模态字段、撰写人必填、换组织候选 | 同上（UI 字段集/校验文案/候选文案），留给前端文案批。 |
| R2-05/06/07/20/22/23/25/26/27/28/29/42/43 | 延期 | 快照列/配置记录/开发登录兜底/分页截断/死读取 | P3 或纯呈现/交互；不属本批「数据生命周期」必做面。其中 R2-17 剩余内联兜底与 R2-26「+N 人」下钻一并留待下一批同类合并。 |

**本批测试读数（2026-10-20）**：

- 数据/枚举/生命周期：`mock-integrity` 2/2、`mock-api-parity` 4/4、`seed-baseline` 3/3、`state-enum-guard` 6/6、`data-lifecycle-guard` 7/7、`publicity-static-guard` 4/4。
- 出勤/通知/待办：`secretary-overview-attendance` 3/3、`attendance-batch`/`attendance-roster-union`/`attendance-matrix-model`/`attendance-queue-selection-e2e` 全绿、`notice-*` 与 `today-summary` 64/64、`todo-domain*` 与 `party-group` 等 80/80。
- 档案写口：新增 `archive-record-write` 2/2（mock 写删同源 + api 必须 POST）。
- 真机普查：`page-sweep` 全绿（S22 已改钉结构化落点）、`copy-screen-guard` 11/11（R2-31 后 `disc::复盘` 控件 64→62、文案 1131 未变，按实测值改准 18.2；同屏复述 16→15 屏）。
- 专班/成员/日历：`taskforce-lifecycle`、`taskforce-history-copy`、`workgroup-*`、`inspection-workgroup-key`、`member-progress`、`member-confirmation`、`perf-render-guard`、`activity-calendar-sharing` 全绿（50/50 + 29/29 两批）。
- 文案守卫：`copy-length-guard`、`copy-master-guard`、`ux-guard`、`self-evident-copy-guard`、`copy-fold-guard` 21/21。
- 运行前置同上：`DISABLE_PASSWORD_CHECK=1`、`DEMO_READONLY=0`。

**mock 读数变化**：

- 在办活动（`isActivityInProgress`）：**11 → 1**（仅 act-37 10/22 未到）。
- 在办专班（`isTaskforceActiveStatus`）：**4 → 1**（仅 tf-002，deadline 2026-12-31）。

**下一批学号主键迁移 · p* 文件-处数 Top 10（本批后实测，共 416 处 / 18 文件）**：

| 文件 | 处数 |
|---|---:|
| `docs/src/data/mock/activities.js` | 103 |
| `docs/src/data/mock/inspection.js` | 84 |
| `docs/src/data/mock/attendance.js` | 63 |
| `docs/src/data/mock/people.js` | 52 |
| `docs/src/data/mock/taskforces.js` | 38 |
| `docs/src/data/mock/seed.js` | 19 |
| `docs/src/data/mock/accounts.js` | 18 |
| `docs/src/data/mock/review.js` | 16 |
| `docs/src/data/mock/thought-reports.js` | 11 |
| `docs/src/data/mock/party-groups.js` | 3 |

> 其余：`services/member/person.js` 2；`branches.js`/`notices.js`/`domain.js`/`issues.js`/`auth.js`/`workgroup-seed-sync.js`/`issue-dispatch-view.js` 各 1。说明：本批未做 p* → 学号迁移（按任务边界留给下一批）。


---

## 原文件：2026-10/FULLSTACK_AUDIT_R3.md

# 全栈专项审查 R3

> **审计时点（重要）**：本报告写入时，工作区存在**未提交的学号主键迁移中间态**（`git status` 显示 `server/db.js`、`server/routes/auth.js`、`docs/src/data/mock/**`、`docs/src/data/legacy-person-ids.js`、`server/migrations/legacy-person-ids.js` 等 20 项改动）。因此本报告把「迁移批本身」也作为审查对象；下文引用的行号均以审计时点的工作区为准。
>
> **实测证据**：
> - `node --test server/test/db-migration.test.mjs`：**5/6 通过，M3 红**，`ReferenceError: isLegacyPersonId is not defined at server/db.js:474`（有存量数据的库启动即失败）。
> - `node --test server/test/activity-delete.test.mjs`：**2/2 通过**（`p13` 登录别名可用，说明 `server/routes/auth.js` 的 import 已补齐）。
> - 迁移日志：`[db] v7 人员主键迁移：total=0 mapped=0 rate=1`（空库）；`[db] schema v7（本次应用 7 项）`。
>
> 审计方式：只读静态审查 + 单文件测试抽查；未改业务代码、未提交、未移动 `.ctx` 顶层文件。

## 一、结论摘要

- **P0 两条**：① v7 迁移在存量库上因缺少 import 直接抛错，服务无法启动；② 「行级读投影 + 集合级整表快照」会让普通成员在保存待办/思想汇报时**整表删掉同支部其他人的记录**。
- **P1 十六条**：集中在「服务端写门覆盖面不足」「逐人已读与服务端 read 白名单脱节」「行级读 + 整表写」「fire-and-forget 同步却先报成功」「迁移只覆盖服务端 JSON，不覆盖本地缓存/URL/复合主键」「baseline 仍建 `p_pc`」。
- **口径重复仍有 3 处**：逾期数（两处 inline 比较）、成员数（服务端 branchSummary 与前端 roster/getMembers）、专班在办状态集（prop 看板手写）。
- **可观测性**：写失败绝大多数只有 `console.warn`，用户侧只剩「未保存成功，请稍后重试」（不带 403/409/428 原因）；服务端没有写审计日志。

## 二、问题总表

| 编号 | 主题 | 文件:行号 | 现象 | 根因 | 影响 | 建议 | 优先级 |
|---|---|---|---|---|---|---|---|
| F-01 | 迁移阻断 | `server/db.js:474`、`:476`、`:488`、`:511` | 存量库执行 v7 时抛 `ReferenceError: isLegacyPersonId is not defined`；`db-migration.test.mjs::M3` 实测红 | `migratePersonIdsToStudentNumbers()` 使用 `isLegacyPersonId` / `mapPersonId`，但 `db.js` 顶部与尾部均未 import `server/migrations/legacy-person-ids.js`（空库因无行可扫而侥幸通过） | 任何有 `users` 行的旧库升级即启动失败；M1/M2 绿造成「迁移可用」的假象 | 在 `db.js` 增加静态 import；补「有 1 行 users 的旧库」用例作为 M3 的强断言 | **P0** |
| F-02 | 数据流真值/丢数据 | `docs/src/data/data-adapter.js:539-567`；`server/routes/resources/index.js:150-168`；`server/routes/resources/branch-scope.js:310-317` | 普通成员（participant/leader）保存一条待办或提交一篇思想汇报后，快照把 `todos` / `thoughtReports` 整集合替换为其本地缓存子集 | `init()` 对 `todos`（`_canReadTodoRow`）与 `thoughtReports`（`canReadThoughtReport`）做**行级读投影**；但 `persist()` 仍按**集合级**上传整表；`mergeScopedSnapshotWrites` 只保留**其他支部**行，`_retainUngatedSnapshotRows` 只保护有写门的集合；两者都不保护「同支部、被读投影过滤掉的行」 | 一次保存即删除同支部其他成员的个人待办/思想汇报（版本号 +1，其他人刷新后也看不到）；属于静默丢数据 | 方案 A：这两域改为语义端点写口（推荐）；方案 B：服务端对 `todos`/`thoughtReports` 快照按 `personId` 做「保留未见行」合并；方案 C：普通成员不参与这两集合的整表快照 | **P0** |
| F-03 | 权限一致性/已读 | `server/routes/resources/gates.js:359-364`；`docs/src/services/governance/notice.js:617-622` | 普通成员点开通知后 `reads[]` 已写入本地，但快照被 403 拒绝；刷新后恢复未读 | 前端已按 R2-49 改成逐人 `reads: personId[]`；服务端 `_snapshotNoticeWriteDeny` 只白名单 `changed.every(key => key === 'read')`，仍按旧的全局 `read` 判 | 全体非支委成员「已读」实际不落库；`markAllRead` 同样失败，用户只看到「未保存成功」 | 服务端白名单改为 `['read','reads']`，并对 `reads` 做「只允许追加本人、不得删除他人」的差量校验 | **P1** |
| F-04 | 权限一致性/可点但 403 | `server/routes/resources/index.js:127-136`；`server/routes/resources/workgroup-routes.js:343-376`；`docs/src/services/activity/attendance.js:42-46` | 组长在组长台保存本组考勤时，服务端返回 403「不能删除该考勤记录」 | 组长非支委，`GET /attendances` 只返回其本组行；`saveAttendanceRecords` 仍把整个 `mockDB.attendances` 快照上传；`snapshotScopeDeny` 对「库里存在、payload 缺失」的每一行调用 `attendanceWriteDeny`，他组行必然拒绝 | 组长无法保存考勤（本组也不行），除非该支部只有他组数据 | 组长/成员快照按「本场次」合并，或考勤写入改走 `POST/PATCH /attendances` 语义端点并只提交变更行 | **P1** |
| F-05 | 权限一致性/写门覆盖 | `server/routes/resources/gates.js:28-40`、`:80-82`；`server/routes/resources/index.js:231`、`:366`、`:563` | 任一登录成员可 `PATCH`/`DELETE` 同支部的 `thoughtReports`、`tasks`、`todos`、`makeupTasks`、`archiveRecords`、`experienceDeposits`、`propTasks`、`externalDispatches`、`activityReviews`、`taskforceReviews`、`periodicArchives` 等 | `RESOURCE_WRITE_GATE` 只覆盖 branches/appointmentRecords/users/reviewRequests/notices/partyGroups/memberFlows（+ 运行时 inspections），其余资源 `writeAuth` 仅 `requireAuth`，`_assertResourceWrite` 无门即放行 | 前端隐藏的删除/改档入口可被直连 API 调用；如普通成员可删他人思想汇报、改复盘批注、删归档记录 | 为所有可写资源补「资源级写门 + 行级归属/角色判据」；未定口径的资源先 deny-by-default（只读） | **P1** |
| F-06 | 权限一致性/越权读 | `server/routes/resources/index.js:211-217`；`docs/src/services/governance/notice.js:672-696` | `GET /api/v1/notices` 对支部账号返回**全部**支部通知，包括 `noticeType:'message'` 私信与 `audiencePersons` 定向通知正文 | 资源读口只做支部过滤，没有复用 `canReadNotice` 的受众判定；前端 `NoticeStore.list()` 才按受众过滤 | 任一支部成员可在 DevTools/直连 API 读到别人的私信与定向通知；与「私信仅收发双方可见」的制度口径冲突 | 服务端读口按 `canReadNotice` 同一判据逐行投影；私信只返回 `fromPersonId===actor.id` 或 `audiencePersons` 命中行 | **P1** |
| F-07 | 权限一致性/越权读 | `server/routes/resources/index.js:1092-1099`；`server/seed.js:27-37` | `GET /api/v1/issues` 对支部所有成员返回全部反馈，含 `kind:'report'` 内部汇报（带真实提交人/指派）与 `hidden:true` 行 | 读口只按 `branchId` 过滤，未按 `kind` / `hidden` / `assignee` 做投影；`sanitizeIssue` 只剥匿名真身 | 普通成员可读到本应只给支书/被指派人的内部汇报与隐藏事项 | 支部内也按 `IssueStore` 的前端可见性规则在服务端投影（内部汇报仅支书/指定人；hidden 仅处置人） | **P1** |
| F-08 | 数据流真值/刷新复活 | `server/routes/resources/index.js:157-175`；`docs/src/services/member/person.js:333-336`；`docs/src/services/member/roster.js:111-116` | 组织委员移出成员后本地缓存即时消失，但刷新/重新 `init()` 后该成员重新出现在名册与应到名单 | `POST /members/:id/transfer-out` 只打 `transferOut:true` 软标记；`GET /users` 与 `resourceRowsForActor` 不按该标记过滤；`PersonStore._baseMemberRecords()` 在 API 形态直接返回 `mockDB.users`，`getEffectiveMembers` 也不过滤 | 移出无效（成员反复复活），应到人数/考勤分母偏大；`branch-readonly-entry.js:48` 单独过滤，进一步证明口径分裂 | 服务端 `users` 读口（或名册投影）统一剔除 `transferOut===true`；历史引用仍按姓名索引解析；前端只消费同一投影 | **P1** |
| F-09 | 数据流真值/假成功 | `docs/src/services/governance/handoff.js:34-45`、`:132-134`；`docs/src/services/member/member-confirmation.js:148-158`、`:316-317`；`docs/src/services/activity/attendance.js:312-323`；`docs/src/services/core/auth.js:872-892` | 交接发起/确认、成员变更入队/决策、出勤/考察申诉、授权审计：本地写入后立刻 `showToast('success')`；服务端语义端点失败只 `console.warn`，未登记 `trackWrite` | 这些语义域**不进快照 payload**，但同步调用是 fire-and-forget；`showToast` 只等待 `pending-writes` 登记过的 promise | 「提示成功但未持久化」：刷新后交接/申诉/确认队列/审计留痕消失（尤其断网、403、409 时） | 把语义端点调用包成 `trackWrite(promise)` 并在成功提示前 `await settleWrites()`；失败文案区分 403/409/网络 | **P1** |
| F-10 | 数据流真值/双写一半 | `docs/src/services/branch/appointment.js:56-63` | `appointSecretary` 先成功更新 `branches.secretaryId` 与任期记录，再 `users.update(role)`；后者异常被 `catch` 吞掉并只改本地缓存 | 角色双链（users.role / person.role）更新失败被当作可忽略；事务边界跨三次 HTTP 写 | 服务端出现「支部已换支书、users.role 仍旧」的半写状态；登录后的工作台权限与任命档案不一致 | 角色更新失败必须回滚/报错（或改为服务端单事务语义端点 `POST /branches/:id/appoint`）；前端不得在部分失败时提示成功 | **P1** |
| F-11 | 权限一致性/跨支部 | `server/routes/resources/workgroup-routes.js:36`、`:186-196`、`:431-437` | `party-staff` 无支部归属时 `ownBranch(actor)` 回落 `br-b1`；党委账号可创建/管理 `br-b1` 的工作组，且 `canManageWorkgroup` 把党委当 br-b1 | `ownBranch` 使用 `actor?.branchId || 'br-b1'`，与本批已修的「显式 null 不回落」口径相反 | 党委在未选支部时可对 br-b1 产生写操作；跨支部治理边界被默认支部吞掉 | `ownBranch` 对 `party-staff` / `branchId===null` 返回 null；所有 workgroup 写口要求显式 `branchId` 并校验 | **P1** |
| F-12 | 迁移风险/本地缓存 | `docs/src/data/mock-adapter.js:34`、`:300-327`；`docs/src/core/domain/domain.js:19` | 旧浏览器缓存 `workflowos_branch_db_v1` 中的 `p*` 记录不会被改写；`SEED_DATA_VERSION` 仍为 `2026-10-07`，不会触发整库失效 | `mock-adapter` 只 import 了 `legacy-person-ids.js`，未调用 `mapPersonId/mapLegacyIdInString`；`loadDB` 原样恢复并 `_mergeNewSeedRecords()` 合并新学号种子 | 老访客本地库出现「p* 旧记录 + 学号新种子」并存：姓名解析不到、引用断链、重复人员；mock/静态演示形态首屏数据错乱 | 在 `loadDB` 恢复后对整库做一次递归迁移（含对象键与复合 id），迁移后写回并 bump `SEED_DATA_VERSION`；或明确丢弃旧库并提示 | **P1** |
| F-13 | 迁移风险/新库 | `server/seed-baseline.js:54-65`；`server/server.js:41-42` | 空库启动时 `seedBaseline()` 仍创建 `id:'p_pc'`、`studentId:'9000000001'` 的党委账号 | baseline 未随「id=学号」口径更新；而 `user_version` 已在空库时升到 7，后续不会再迁移 | 新部署永久存在一个 `p_pc` 主键；`auth.js` 登录别名把 `p_pc` 映射到 `9000000001` 后查不到行 → 党委账号无法登录（叠加 F-01 时更早失败） | 把 baseline id 改为 `studentId`（或 `BASELINE_PARTY_STAFF_ID`），并补「空库 baseline 后 id===studentId」测试 | **P1** |
| F-14 | 迁移风险/删除防护 | `docs/src/services/member/person.js:737-742` | 整支部名单替换时 `if (u.id === 'p_pc') continue` 已无法保护迁移后的党委账号 | 防护按旧 id 硬编码；迁移后党委账号 id 为 `9000000001`，且 `branchId:null` 会因 `(u.branchId || 'br-b1')` 被算进 br-b1 的 old 列表 | `_apiReplaceBranchMembers('br-b1')` 会删除党委账号；党委台随即不可登录 | 改为按 `role === 'party-staff'` 跳过，禁止用 id 字面量做系统内建防护 | **P1** |
| F-15 | 迁移风险/覆盖面 | `server/db.js:495-504`、`:466-574` | v7 的 `transform()` 只递归对象 **value**，不处理 **key**；只处理 string，不处理 number | 迁移按「值精确等于旧 id」与「row.id 复合串」改写；`agenda[].personStages` 是 `{p6:'发展对象'}` 这种**对象键**；`audiencePersons` 历史上出现过数字；`p_<uuid>` 不匹配 `isLegacyPersonId` | 迁移后议程逐人阶段查不到（`personStages[personId]` 空）、数字受众失效、旧 IAAA 代理键残留 | 增加 `transformKeys`（仅对已知人员键名的对象做键改写）、数字 id 归一、`p_<uuid>` 识别与失败清单；补迁移前后逐域对照断言 | **P1** |
| F-16 | 写口形态/可点但 403 | `docs/src/services/core/mock.js:262-289`；`docs/src/services/core/runtime.js:49`；`docs/src/entries/tabs/prop/archive-tab.js:224-232` | 宣传委员在「档案归档」点「归档活动」：本地 `archiveActivity` 只改 mockDB，随后快照被服务端 `activityOperationAllowed` 拒绝（非支书且无工作组授权） | `BranchService = mockService`，`archiveActivity` 没有像 `createActivity`/`deleteActivity` 那样在 API 形态改走 `/activities/:id/archive`；快照口的活动写门只认支书/副支书/工作组授权 | 宣传台核心动作 403；用户看到「未保存成功」但不知为何 | `archiveActivity`/`updateActivity` 在 API 形态改走语义端点；或把 `activity.archive` 权限明确授予宣传委员并同步前端显隐 | **P1** |
| F-17 | 数据流真值/伪 assignee | `docs/src/services/governance/issues.js:1164-1173`；`server/routes/resources/semantic-routes.js:129-137` | `IssueNotify.markSecretaryReviewPending()` 以 `assigneeId='secretary-review'` 写服务端；`POST /issue-unread` 要求 `users` 表存在该 id，返回 400；`getSecretaryReviewUnread()` 恒 0 | 前端用「伪人员 id」承载支书待终审未读，服务端按真实 users 行校验；mock 形态本机键可存，api 形态不可 | 支书台「待终审」红点/未读在 API 模式永远不出现；刷新后本地标记也丢 | 为「角色级未读」建立合法键（如 `role:secretary`）并让两端同源；或改为服务端按 `resultPending` 现算 | **P1** |
| F-18 | 并发/迁移主键冲突 | `server/db.js:554-565` | v7 直接 `UPDATE users SET id=新学号 WHERE id=旧p*`；若库中已存在同一学号行（IAAA 提前建号/人工导入），触发 `UNIQUE constraint failed`，整库迁移回滚 | 迁移只检查「无法映射」，没有检查「目标主键已存在」与合并策略；`issue_unread`、`workgroup_members` 等复合主键同样可能撞 | 混合库升级失败；若未来加 `INSERT OR REPLACE` 兜底则会静默覆盖新行（更危险） | 迁移前做「目标 id 冲突清单」：同人则合并（保留新行、补齐引用），不同人则拒绝启动并给出可操作清单 | **P1** |
| F-19 | 并发/丢本地写 | `docs/src/data/data-adapter.js:737-753`、`:598-606` | 同集合 409 时 `_recoverFromConflict` 直接重拉服务端数据覆盖本地集合，只弹「已被他人更新，已为你刷新」 | 冲突恢复没有「把本地未提交改动 rebase 到新基线」的机制；`_commitBase` 直接采用服务端 | 用户刚填的表单/刚改的行在冲突后**静默消失**（只剩一条提示），需要重做 | 冲突时保留本地 diff（按 id 逐行三方合并）或明确弹「你的修改未提交，是否保留副本」；至少把冲突集合的本地差异写入本地备份 | **P2** |
| F-20 | 并发/幂等 | `docs/src/data/api-adapter.js:210-233`；`docs/src/data/data-adapter.js:580-607` | 快照请求无幂等键；8s 超时/切页重试时，若首次请求已被服务端执行，第二次带旧 `_versions` 会得到 409 | `POST /snapshot` 以「整表替换 + 版本 +1」实现，没有 requestId/幂等表；超时无法判断是否已落库 | 用户看到「冲突/失败」但数据其实已保存；或重复保存触发无意义冲突与整页刷新 | 引入 `X-Idempotency-Key`（前端每次 flush 生成 UUID，服务端短期去重并回放响应） | **P2** |
| F-21 | 并发/幂等 | `server/routes/resources/workgroup-routes.js:714-741`、`:763-795`、`:831-865` | 重复点击/超时重试会生成多条 `active` 工作组成员授权、多条同名任务/产出 | `POST /grants` 每次 `randomUUID` 新建；`POST /tasks`、`/outputs` 也只在客户端自带 id 时 409 | 同一人出现多条并存授权（撤销不干净）、任务/产出重复计数 | grants 按 `(workgroupId, personId, templateKey, permissionKeys)` upsert；tasks/outputs 接受客户端幂等键或按 `(workgroupId,title)` 去重 | **P2** |
| F-22 | 计算口径/重复实现 | `docs/src/services/governance/secretary-overview.js:174-178`；`docs/src/services/governance/today-summary.js:189-216`；`docs/src/services/governance/todo.js:601-620` | 同一「逾期待办数」在三处实现：两处 `deadline < today/dateKey` inline，一处 `isTodoExpired` | R2-48 只统一了「在办」判据，未把逾期判据全部收敛；`isTodoExpired` 还处理 completed/in_progress/expired 态 | 同一待办在不同页面可同时算「逾期」与「不逾期」（如 `in_progress`、无 deadline、边界当天） | 全部改调 `isTodoExpired`；补「三处同输入同输出」等价测试 | **P2** |
| F-23 | 计算口径/重复实现 | `server/routes/resources/branch-scope.js:18-42`；`docs/src/entries/tabs/party-committee/branches-tab.js:140-142`；`docs/src/services/member/roster.js:111-116` | 党委支部目录的「成员」列：API 无支部筛选时用服务端 `summary.memberCount`（按 users 行数），选中支部时用 `PersonStore.getMembers().filter(branch)`；「在册党员」另走 `getRosterStats` | 三套口径各自实现：服务端不过滤 transferOut/role，前端 roster 按 `developStage`+滞留，branches-tab 又混用 | 同一支部在不同筛选状态下人数跳变；移出成员仍计入 server/roster 计数 | 服务端提供唯一的 `branchSummary`（含 memberCount/partyMemberCount/expectedCount），前端只渲染不再本地算 | **P2** |
| F-24 | 计算口径/重复实现 | `docs/src/entries/tabs/prop/kanban-tab.js:33-34`；`docs/src/core/domain/domain.js:108-111` | 宣传看板把 `draft/pending_review/recruiting` 都算「待办专班」，把 `active` 单列；与 canonical `TASKFORCE_ACTIVE_STATUSES = recruiting/active` 不同 | 展示分组手写状态数组，未引用 `TASKFORCE_ACTIVE_STATUSES`/`isTaskforceActiveStatus` | 「在办专班数」在宣传台与支书概况/党委目录不一致；草稿虚增 | 分组显示可以保留，但「在办」计数必须引用 canonical 判据 | **P2** |
| F-25 | 权限一致性/越权读 | `server/routes/leader-progress.js:31-58` | 任一登录成员可传任意 `personIds`（同支部）查询他人的在办/超期/缺勤/考察待确认/汇报态 | 端点只 `requireAuth` + 支部校验，没有「仅组长查本组」或「本人查本人」判据；前端只在组长台调用 | 普通成员可枚举同支部成员的纪律与考察摘要 | 写门按 `actor.role==='leader'` 限定本组，普通成员只允许 `personIds=[self]` | **P2** |
| F-26 | 权限一致性/跨人写 | `server/routes/resources/semantic-routes.js:106-137` | 任一登录成员可 `POST /issue-unread` 给任意 `assigneeId` 写未读/已读；`GET /issue-unread` 可查任意人 | 端点注释自认「服务端只落不判定」；`requireAuth` 之外无判据 | 可清掉别人的红点、给别人塞未读；治理通知的「已读事实」不可信 | 写口校验 `assigneeId===actor.id`（派发场景由服务端在 issue 处置链内写），读口只返回本人（或支书终审位） | **P2** |
| F-27 | 可观测性/失败提示 | `docs/src/core/base/utils.js:87-98`、`:50-70` | 写失败统一显示「未保存成功，请稍后重试」，不显示服务端 403 原因/409 冲突集合/428 版本过旧 | `showToast` 的失败分支没有调用已有的 `describeWriteError(err)`；`_lastError` 被丢弃 | 用户无法区分「没权限」「被别人改了」「页面过期」，只能重复点击 | 失败分支改用 `describeWriteError(_lastError)`，并保留 `status` 供埋点；409 明确提示「先刷新」 | **P2** |
| F-28 | 可观测性/静默降级 | `docs/src/data/data-adapter.js:308-316` | 侧域（experienceDeposits/signups/reviews/...）拉取失败时回退本地备份继续渲染，仅 `console.warn` | 侧域失败被设计为「不阻断 init」，但没有页面级提示或数据新鲜度标记 | 用户把陈旧本地数据当服务器数据继续写；若随后保存，可能以旧值覆盖（部分受 409 保护） | 在页面壳层显示「部分数据未能从服务器加载」；写口在侧域未就绪时禁用并说明原因 | **P2** |
| F-29 | 可观测性/静默失败 | `server/routes/resources/index.js:358-360` | 邮件双通道 `afterResourceWrite(...).catch(() => {})` 完全吞异常，无日志 | 设计为 fire-and-forget，但连 `console.warn` 都没有 | 邮件长期失败无人发现；通知「已发送」不可核对 | 至少 `console.warn` + 结构化计数；失败落 `mail_failures` 或 system notice 供管理员查看 | **P3** |
| F-30 | 判据残留/false green | `server/routes/setup.js:54`；`deploy/package.mjs:75` | `demoAccounts` 与「发布包不得含演示姓名」均以 `/^p\d+$/` 判定名册；迁移后该正则永远不命中 | 判据写死旧 id 形态；迁移后学号是纯数字 | setup 面板「演示账号残留」恒 0（漏检）；发布包名单断言取不到姓名，变成空断言（假绿） | 判据改为「seed/people 的 id 集合」或 `studentId` 名单；迁移完成后删除旧形态正则 | **P2** |
| F-31 | 迁移风险/不可逆 | `server/db.js:558-567` | v7 在同一事务内直接改 `users` 主键与全库 JSON，无自动备份、无 dry-run、无回滚脚本 | 迁移机制只保证事务原子性，不保证「可恢复」；`deploy/backup.mjs` 未与迁移联动 | 迁移逻辑一旦有误（如 F-15/F-18），只能靠外部备份恢复；首次上线风险高 | 迁移前自动 `VACUUM INTO` 快照并打印路径；提供 `--dry-run` 输出映射/冲突/影响行数 | **P2** |
| F-32 | 文档真值 | `README-server.md:47`、`:97`；`server/seed-baseline.js:15` 注释 | 文档仍写「id 为 p1…p50、p_pc」「p_pc：role party-staff」 | 迁移批未同步文档 | 运维按文档排查会找错主键；新人误以为 p* 仍是权威 | 迁移完成后统一改为「id=学号/工号」，保留「旧 p* 仅迁移别名」一句 | **P3** |
| F-33 | 迁移风险/误改自由文本 | `server/db.js:495-504` | `transform()` 对所有字符串做「整值等于旧 id 就替换」，包括备注/正文/标题等自由文本 | 迁移无法区分「引用字段」与「内容字段」；注释声称自由文本不动，但只对复合串成立 | 恰好等于 `p1`/`p13` 的正文/备注被改写（概率低，但属于不可逆内容篡改） | 改为按字段白名单迁移（personId/organizer/...）；自由文本只做 `mapLegacyIdInString` 且记录 diff 供复核 | **P3** |

## 三、迁移覆盖清单（v7：p* → 学号）

### 3.1 已覆盖（代码层，审计确认）

- `users.id` 主键 + `users.data.id`：`server/db.js:508-520`。
- 各 JSON 表的**行主键**复合串（`wgm-…-p13`、`p11:issue-002`、`wgg-…-p5`）：`server/db.js:482-493`、`:525-537`。
- JSON 行内的**值**（`personId` / `organizer` / `assignee` / `recordedBy` / `confirmedBy` / `returnedBy` / `createdBy` / `submittedBy` / `audiencePersons[]` / `reads[]` / `voterIds[]` / `personIds[]` / `_realPersonId` / `targetPersonId` / `authorizedBy` / `secretaryId` 等）：`server/db.js:495-504`（递归 value）。
- 关系表 `sessions.person_id`、`attachments.uploaded_by`：`server/db.js:539-552`。
- 前端登录别名与会话读时映射：`server/routes/auth.js:23-48`、`:112-115`；`docs/src/services/core/auth.js:368-380`、`:460-480`。

### 3.2 未覆盖 Top 10（按风险排序）

| # | 未覆盖项 | 位置/证据 | 风险 |
|---|---|---|---|
| 1 | **对象键** `agenda[].personStages`（`{p6:'发展对象'}`） | `server/db.js:495-504` 只递归 value；`docs/src/entries/tabs/secretary/agenda-form.js:58-63` | 迁移后逐人阶段查不到，议程「逐人结果」与晋级链路取不到 fromStage |
| 2 | **数字型人员 id**（历史 `audiencePersons` 出现数字、`reads` 可能混入数字） | `transform` 只处理 `typeof value==='string'`；历史日志见 `2026-09` 决策记录 `audiencePersons:17` | 数字受众/已读不迁移，定向通知失效或误广播 |
| 3 | **`p_<uuid>` 旧 IAAA 代理键** | `legacy-person-ids.js:67-69` 只识别 `p\d+`/`p_pc`；`server/routes/iaaa.js:164-167` 已改为学号，但旧库可能残留 | 旧代理键既不迁移也不进 unmapped 清单，静默违反「id=学号」 |
| 4 | **URL/深链中的旧 id**：`person.html?id=p13`、`thought-report.html?personId=p13`、`/leader/member-progress?personIds=p1,p2` | `docs/src/entries/pages/person-entry.js:72`；`docs/src/entries/pages/thought-report-entry.js:91`；`server/routes/leader-progress.js:37-40` | 书签/通知深链迁移后 404 或空档案；无 alias 解析 |
| 5 | **API 路径参数**：`/members/:id/*`、`/workgroups/:id/members/:personId` | `server/routes/member.js` 各 `:id`；`server/routes/resources/workgroup-routes.js:669-675` | 旧客户端/脚本仍用 p* 调用 → 404；无兼容层 |
| 6 | **本地整库** `workflowos_branch_db_v1` | `docs/src/data/mock-adapter.js:34`（只 import 未调用）、`:300-327` | 老缓存 p* 与新种子学号并存；mock/静态演示数据错乱 |
| 7 | **本地会话/账号键** `gsm1921-login-user`、`gsm1921-session-snap`、`gsm1921-accounts`、`gsm1921-members-overlay` | `auth.js` 已做读时映射，但 `mock-adapter` 未迁移持久化；`accounts.js:21`；`person.js:238` | 换标签/清 session 后回退到 p* 账号；名册覆盖层 upsert 主键错位 |
| 8 | **按人键空间** `gsm1921-pref-<personId>-*`（主题/字号/强调色/tab 顺序/学期提醒） | `docs/src/core/boot/theme.js:28`；`docs/src/services/core/preferences.js:21-24`；`docs/src/entries/tabs/today/today-tab.js:488` | 用户偏好全部丢失（迁移后按学号查不到旧键），需重新设置 |
| 9 | **本地队列/缓存** `gsm1921-issue-unread-<assigneeId>`、`gsm1921-attendance-appeals`、`gsm1921-inspection-appeals`、`gsm1921-member-confirmations`、`sop_org_os_auth_audit`、`gsm1921-issue-cache-v3`、`gsm1921-issue-drafts` | `issues.js:1099`；`attendance.js:305`；`inspection.js:403`；`member-confirmation.js:48`；`auth.js:319` | mock 形态下申诉/确认队列/审计留痕在人员 id 变化后成为孤儿；清缓存即丢 |
| 10 | **新库 baseline 与系统内建防护** `p_pc` | `server/seed-baseline.js:58`；`docs/src/services/member/person.js:740` | 新库永久生成 p_pc；整支部名单替换会删党委账号（见 F-13/F-14） |

### 3.3 其他应覆盖但当前未覆盖

- `notices.targetUrl` 内嵌的人员深链（如 `person.html?id=p*`）：`transform` 不吃 URL 语义，字符串内嵌 id 不会改写。
- `branches.config.configChangeHistory[].by` / `workforce.ownerId`：值会迁移（exact string），但**历史留痕是否应改写**需明确口径（建议保留原 id 并附 `migratedFrom`，不要篡改审计原文）。
- `workgroup_members.id` / `issue_unread.id`：v7 已处理，但**客户端 mockDB 缓存**中的同一复合 id 未迁移（与 #6 同因）。
- `users.data.studentId` 为空的历史行：v7 会判 `users.id≠studentId` 并抛错（`db.js:513-515`），而正确行为应是「用映射后的 id 回填 studentId」；需在迁移前做数据修复。
- `collection_versions` 无人员字段（无需迁移），但迁移后所有客户端本地 `_versions` 基线会全部过期 → 首轮写入 409；需在迁移公告中提示「刷新后重试」。

## 四、测试盲区清单（`npm run test:daily` 未覆盖）

| # | 盲区 | 现状证据 | 可能漏掉的缺陷 |
|---|---|---|---|
| T1 | **v7 存量库迁移** | `db-migration.test.mjs::M3` 当前红；无「有 users 行 + p* 引用」的真实升级用例 | F-01、F-15、F-18、F-31；本次实测已暴露 |
| T2 | **非支委成员对行级过滤集合的快照写** | `multi-user-write.test.mjs` 只用支书/组织委员（全量读），`pushAndPersist` 直接改 mockDB | F-02（普通成员写待办/思想汇报整表覆盖） |
| T3 | **API 形态逐人已读** | `notice-audience.test.mjs::N11/N12` 只跑 mock 形态 `NoticeStore.markRead`，不断言 `/snapshot` 写门 | F-03（`reads` 被 403） |
| T4 | **组长保存考勤** | 无「leader 登录 → 保存本组考勤 → 200」的 API 用例；`attendance-batch` 是纯函数 | F-04（组长 403） |
| T5 | **本地缓存迁移** | 无测试覆盖 `workflowos_branch_db_v1` / `gsm1921-pref-*` / `gsm1921-issue-unread-*` 的旧 id 迁移 | F-12 及迁移清单 #6-#9 |
| T6 | **移出成员读链** | 无「transferOut 后重新 init/GET /users 不应出现在名册/应到」用例 | F-08（刷新复活） |
| T7 | **通知/反馈受众边界** | 无「普通成员 GET /notices 不应拿到私信」「GET /issues 不应拿到内部汇报」用例 | F-06、F-07 |
| T8 | **fire-and-forget 失败路径** | 无故障注入（如语义端点 500/离线）后「成功提示不得出现」的测试 | F-09、F-10、F-17 |
| T9 | **party-staff 支部归属** | 无「党委未选支部时不得写 br-b1 工作组」用例 | F-11 |
| T10 | **未设门资源通用 CRUD** | 无「普通成员 PATCH/DELETE thoughtReports/tasks/todos 应 403」用例 | F-05 |
| T11 | **重复提交/幂等** | 无 grants/tasks/outputs 双击/重试用例；无 snapshot 超时重试用例 | F-20、F-21 |
| T12 | **口径等价** | 无「secretary-overview.overdueCount == today-summary.overdue == TodoStore 域 expiredCount」等价断言 | F-22、F-23、F-24 |
| T13 | **越权读** | 无普通成员调用 `/leader/member-progress`、`/issue-unread?assigneeId=他人` 的 403 用例 | F-25、F-26 |
| T14 | **迁移后判据残留** | 无「setup.demoAccounts / package.mjs 名单断言在学号形态下仍有效」用例 | F-30 |
| T15 | **失败提示可读性** | 无「403/409/428 时 toast 文案应包含原因」用例 | F-27 |

## 五、建议修复顺序

1. **先修 P0 阻断**：`server/db.js` 补 legacy map import；用「有 users 行的旧库」跑 M3；修好前不要在任何存量库上启动 v7。
2. **再修数据丢失**：`todos` / `thoughtReports` 改为语义端点（或服务端按 person 保留未见行）；同时修组长考勤（F-04）与通知 `reads`（F-03）。
3. **权限收口**：未设门资源 deny-by-default；`GET /notices` / `GET /issues` 按前端同一受众判据投影；`party-staff` 的 `ownBranch` 去回落；`transferOut` 读口统一过滤。
4. **迁移收尾**：补对象键/数字 id/`p_<uuid>`/URL/本地缓存；修 baseline `p_pc` 与 `person.js` 防护；迁移前自动备份 + dry-run + 冲突清单。
5. **最后补测试**：优先 T1-T5（迁移与两条数据丢失链路），再补 T6-T10 的权限/失败路径；把本次实测的 `db-migration` M3 红作为迁移批的准入红线。

---

**审计边界**：本报告只读审查，未修改任何业务代码；未执行 `npm run test:daily` 全量（避免与正在进行的迁移批互相干扰），只抽查了 `db-migration`、`activity-delete` 两件并如实记录读数。迁移批完成后建议按本报告 F-01/F-02/F-03/F-04 重跑一次并更新本文件状态。


---

## 原文件：2026-10/UI_AUDIT_R3.md

# 第三轮前端脏乱繁审查：六条判例与浮窗专项

> 范围：`docs/src/entries/tabs/secretary/calendar-tab.js`、`docs/src/components/ui/modal.js` 及全站 `openModal` / `openFormModal` 调用点、组织台 `thought-review-tab.js` / `taskforce-tab.js` / `overview-tab.js` / `roster-tab.js`、个人档案 `person-entry.js` / `person-profile-sections.js`、概况单一源 `work-overview.js`。
> 方法：先回读 R1/R2 已修项并排除，再按六条判例逐条走「点击链路 / 数据链路 / 制度依据」，最后对浮窗做全量盘点。所有证据均为当前代码的 `文件:行号`，可在 IDE 直接跳转核对。
> 约束：**只读审查**，未改动任何产品代码；未 commit；本文件只落 `.ctx/logs/archive/2026-10/`，未触碰 `.ctx` 顶层。
> 规模：**29 条新发现**，其中 P1 **10 条**、P2 **17 条**、P3 **2 条**；浮窗清单 **34 项**。
> 结论先行：本轮最重的不是「文案多」，而是**浮窗的状态与按钮位置**（取消后仍保留待授权名单、标题里的 HTML 被转义、提交按钮滚出视口），以及**「页签名 / 页内视图 / 实际对象」三者不一致**。六条判例中，①③④⑤⑥ 的事实与支书预设均有出入，只有 ② 完全坐实。

---

## 〇、与 R1 / R2 的关系（避免重复）

已回读代码确认落地、本轮**不重复计入**的项：

| 轮次 | 项 | 现状 |
|---|---|---|
| R1 | A-01/A-02 页头副标题 | 已删 |
| R1 | A-03/A-04 人员档案小字与「阶段起始日」 | 已删/已改（`person-entry.js:281`） |
| R1 | A-05/A-06 逾期、条线、在办 | 已改（`work-overview.js:53-57,130`） |
| R1 | A-07 名册 70 字说明 | 已删（`roster-tab.js:152`） |
| R1 | A-10 / B-21 / C-05 / C-06 下拉 | 已落地（`styles.css:856-885`、`custom-select.js`） |
| R2 | R2-01 至 R2-48 全部 | 处置表声明全部已修；本轮抽查 R2-11/12/13/27/33/37/38 均已在代码中消失 |
| R1 | C-03「共 N 条」 | 仍在 `work-overview.js:505`，属已登记项，本轮只在判例⑤提一句，不重复计分 |

本轮新增的角度只有三类：**（a）六条判例的结构性判断；（b）浮窗的表单/状态/移动端专项；（c）R2 未覆盖的新屏幕（思想汇报、我的处置、专班活动工作组、成员流动）。**

---

## 一、六条判例（逐条事实与结论）

### 判例① 活动日历：点日期是否直接跳活动页？右栏是否永远看不到/无作用？

**事实：不跳活动页；右栏不是看不到，而是只做「当日清单」这一件事，且与左栏、下方查询重复。**

点击链路（支书台 `#inspector-container`）：

1. 月视图渲染每个日期格：`calendar.js:285` 输出 `data-date` + `role="gridcell"`；只有「当日有活动或有任务」的格子在 `calendar.js:282` 追加 `has-tasks`。
2. 鼠标点击绑定只挑 `.cal-cell-large.has-tasks`：`calendar.js:613-621`。
3. 点中后执行 `setState({ selectedDate, viewMode: 'list', selectedActivityId: null })`（`calendar.js:619`）。
4. 支书台收到 state 后重渲染：`calendar-tab.js:246-247` → `renderInspectorFromState(filteredState)`。
5. 右栏进入 `renderInspectorList`（`inspector.js:191-279`），标题写成「X月X日 · 活动列表」（`inspector.js:227`），卡片文案是「点击查看任务详情 →」（`inspector.js:255`）。
6. 只有点格内的活动条目（不是日期空白）才进详情：`calendar.js:637-653` → `renderInspectorDetail`（`inspector.js:609+`）；支书另有一条「活动详情页 ›」外链（`inspector.js:668-670`）。
7. 支书台渲染后又补了「查看活动详情 →」深链：`calendar-tab.js:1739-1761`。

**判断：**

- 「点击日期 → 直接跳活动页」**不成立**。日期点击只在右栏出当日活动卡列表；活动条目点击才在右栏出详情；完整页还要再点一次外链。
- 「右侧检视区永远看不到/无作用」**也不成立**，但它的信息增量确实很低：左格已经显示最多 3 条活动标签（`calendar.js:557-563`），下方「活动查询」还能按类型/品牌筛选（`calendar-tab.js:301-323`），右栏只是把同一批活动按日再列一遍，**没有一个就地动作**（不能在此考勤、上传材料、关闭活动）。
- 另一个真实缺陷：**没有活动/任务的日期格鼠标点不动**（只绑 `has-tasks`），但这些格子仍有 `tabindex="0" role="gridcell"`，键盘 Enter 却能触发并显示「当日暂无活动」（`calendar.js:596-608`）。鼠标与键盘行为不一致，且空态提示「点击日期查看活动详情」（`calendar-tab.js:188`）与实际「出列表」不符。
- 2026-10-04 支书明确要求「所有的日历台 都得是 日历在左侧，详情在右侧！！不能有全屏的日历！」（`shared/activity-calendar-tab.js:17-20`）。因此**「删除右栏」与现行裁定相抵**，本轮不建议删。

**建议（判据：改）：** 右栏改为「当日清单 + 就地操作」，让每次点击都有产出：

```
右栏 = 日期头（10月20日 · 2 场）
     + 每场一行：标题 / 生命周期徽章 / 组织者
     + 行内动作（按角色显隐）：考勤 · 材料 · 关闭 · 打开详情页
     + 空日：「当日无活动」+「在此日写入活动」（预填日期）
```

**结论：点击日期不跳活动页，右栏并非永远不可见，但只是「只读回声」，与左格标签和活动查询三重重复；应改为当日清单+就地操作，不建议删除（与 2026-10-04 裁定冲突）。**

---

### 判例② 浮窗表单：全站盘点与共性问题

全量清单见第三节。此处只给结论与最重的五类问题。

**1. 标题里的 HTML 被二次转义（确定性缺陷）**

`person-edit-modal.js:284` 把「查看完整档案 →」的 `<a>` 拼进 `title`，而 `modal.js:112` 统一执行 `escHtml(title)`，`modal.js:135` 直接插入。结果是标题栏逐字显示：

```
成员档案 · 罗文杰 <a href="person.html?id=p1" class="...">查看完整档案 →</a>
```

链接不可点、样式失效。全站只有这一处（`grep title: \`...<` 唯一命中）。**判据：改；P1。**

**2. 取消写入会留下「待提交赋权名单」**

`calendar-tab.js:1228-1232` 的 `wp-cancel` 只 `closeModal`，不调用 `wp.reset()`；`DecisionTreeState.reset()` 本身也只清 `selections/step/showPanel/submitting`，不清 `pendingAuth`（`decision-tree.js:160-165`）。`pendingAuth` 只在写入成功（`calendar-tab.js:1511-1523`）或被逐个删除 chip 时清空。后果：支书填了「项目赋权」名单后取消，下次打开写入同一批人仍挂在 chips 上，提交新活动时会被**静默授权到新活动**。**判据：改；P1。**

**3. 长表单的提交按钮在滚动区里**

`modal.js:123,138`：面板 `max-height:85vh`，`.modal-body` 是唯一滚动容器；而「写入活动」的取消/创建按钮写在表单文末（`calendar-tab.js:852-857`），「发布招募」的取消/发布也写在文末（`taskforce-tab.js:1534-1537`）。写到第 10 个字段时按钮已滚出视口，用户必须先把整页滚到底；页脚的 `settingsLink` 反而是固定的（`modal.js:141`），形成「说明常驻、动作消失」的反比。**判据：改；P1。**

**4. 移动端高度与两列**

- `modal.js:123` 用 `85vh`（非 `dvh`），软键盘弹起后浮窗底部会被遮住；无 `env(safe-area-inset-bottom)`。
- `inspector.js:1381`（编辑活动）、`taskforce-tab.js:1478,1494`（招募）、`calendar-tab.js:694`（写入活动日期/时间）都在无断点时用 `grid-cols-2`。390px 屏上每列约 150px，`<input type="date">` 会挤压/溢出。

**5. 关闭后状态**

- 招募浮窗的 PersonPicker 只在「取消」按钮路径销毁（`taskforce-tab.js:1581-1587`）；Esc / 遮罩 / × 关闭不销毁，靠下次 `openRecruitForm()` 开头兜底（`taskforce-tab.js:1447`）。组件不泄漏到用户可见层，但属于「关闭路径不完整」。
- 成员档案浮窗关闭后有双重焦点归还（`modal.js:212` + `person-edit-modal.js:296-307`），功能上无害，但属于重复实现。

**结论：浮窗的问题不在「字段多少」，而在「状态、按钮位置、移动端」三处；其中标题转义与取消后残留赋权名单是确定性缺陷，必须先修。**

---

### 判例③ 思想汇报：个人档案是否已集成？组织台这一页是否重复？

**事实对照：**

| 维度 | 个人档案 `person-entry.js` | 组织台 `thought-review-tab.js` |
|---|---|---|
| 数据对象 | 组织事实 / 在册留痕 / 本人自述（15 个问卷字段） | 思想汇报记录（人 × 期次） |
| 思想汇报内容 | **没有**。全文只在 24-25 行引入 `person-profile-sections`（本人自述），无 `thought-report` 引用 | 台账矩阵：行=在册成员、列=期次，格子=状态色块（`thought-review-tab.js:159-184`） |
| 可做的动作 | 编辑组织事实 / 变更阶段 / 变更在册 / 编辑自述 | 只能点色块跳到 `thought-report.html`；页内无阅读、无打回（`thought-review-tab.js:9-10`） |
| 角色 | 本人 / 组织委员 / 党委只读 | 仅 `org-commissioner`（`thought-review-tab.js:102-108`） |

**制度依据（明确要求归集到个人档案）：**

- `content/03_doc_system/ARCHITECTURE.md:525`：「提交即入库即归档：**按 personId 算法自动归集至个人档案**，无人工归档环节」。
- `content/04_web_design/data/DATA_MODEL.md:429`：「思想汇报｜党员本人｜组织委员归档｜**个人档案**（不经纪检/宣传）」。
- `content/insights/党支部管理与实务经验沉淀.md:260`：「思想汇报由党员在系统内提交、算法自动归档**归集至个人档案**，组织委员考察时调用」。
- `content/02_institution/sop/常见工作场景快速指南.md:339`：组织委员第 3 步「**查看**系统自动归集的思想汇报」。

**判断：**

1. **个人档案没有集成**——制度三处都写「归集至个人档案」，但 `person-entry.js:224-320` 只有结论带 / 组织事实 / 在册与留痕 / 本人自述 / 系统说明，没有思想汇报段，也没有一条指向 `thought-report.html?personId=` 的入口。
2. **组织台这一页不重复**——它是全站唯一的「谁交了、谁没交、哪期被打回」视图；成员台只有「我的汇报」（`visitor/thought-report-tab.js`），个人档案没有。因此不能删。
3. 但**这一页的呈现方式过空**：整页只有标题、2 个视图钮、图例、3 个筛选钮和一片 10px 色块；「留痕台账 · 不提供删除（打回 / 重交走状态）」是一句解释「为什么没有删除」的此地无银（`thought-review-tab.js:152`）；图例里的「状态＝该期次汇总（就高不就低）」（`:66`）与表头 `headTitle`（`:170`）逐字重复。
4. 无权限提示直接输出原始角色键：「当前角色：secretary」（`:105`），支书误入时会看到英文代码。

**建议（判据：改 + 立项）：**

- 个人档案补一段「思想汇报」：最近 3 篇（期次 + 状态 + 链接）+「全部 N 篇 →」；这是制度承诺的落地，不是新功能。
- 组织台收窄为「例外清单」：默认只显示**未交 / 待补充**，全量矩阵降为「查看全部」；导出保留。
- 删 `:152` 整行、`:105` 改中文角色名、`:66` 与 `:170` 只留一处。

**结论：个人档案未集成（制度承诺未落地），组织台这一页不重复、不能删；但应补个人档案段、把组织台从「全量色块矩阵」收窄为「未交/待补充例外清单」。**

---

### 判例④ 专班管理：页签「专班管理」里却有「活动工作组」，名实不符还是合理？

**事实：名实不符，且「活动工作组」与组织台「活动日历」重复。**

- 页签注册名＝「专班管理」（`org-workspace.js:76`），`id` 为 `taskforce`。
- 页内第一行是 3 个并列视图钮：`专班工作组` / `活动工作组` / `报名总表`（`taskforce-tab.js:91-93`），三者是平级的 `aria-pressed` 组。
- 「活动工作组」渲染的是**全部活动**的查询列表（`taskforce-tab.js:1695-1761`）：类型/状态筛选、组织者、深度参与人数、「材料闭环」链接、「确认完成」按钮。它与组织台自己的「活动日历」页签（`org-workspace.js:65`，共享只读日历）回答的是同一个问题「支部有哪些活动、进展如何」。
- 「报名总表」只统计 `sourceType === 'taskforce'` 的报名（`taskforce-tab.js:219`），是专班域，名实相符。
- 另有一处**数据语义缺陷**：活动工作组的「确认完成」只执行 `updateActivity(status:'completed')`，然后 toast「活动已完成并归档」（`taskforce-tab.js:1770-1774`）；没有调用 `archiveActivity`，也没有跑 `checkActivityCloseConditions`。它既没有真正归档，又绕过了支书台归档前的材料/考勤闸门。

**制度约束：** `.ctx/ACTIVE_RULINGS.md:21`（`D-442`）明确「**tab 名＝「专班管理」**」。因此**不能擅自改名**，否则与现行裁定相抵。

**建议（判据：拆）：**

- 首选：保留页签名「专班管理」，把「活动工作组」整块移出——组织台已有「活动日历」，活动进展/材料入口应回该页或回活动详情；本页只留 `专班工作组` + `报名总表`（报名总表作为专班视图内的一个转置开关，不再与两个「工作组」平级）。
- 次选（需支书改 `D-442`）：页签改名「工作组」，三个视图才与名称同层级；但这会改动帮助页、README、测试中的大量「专班管理」文案，成本高于拆出。
- 无论哪条，**「确认完成」必须与支书台归档同源**：要么改文案为「标记完成」，要么调用同一归档服务并显示缺失项。

**受影响链接 / 断言（若改名或搬移，需同批改准）：**

| 类型 | 位置 |
|---|---|
| 页签注册 | `docs/src/capabilities/org-workspace.js:76` |
| 深链 | `?taskforceId=`（`taskforce-tab.js:193,376`；首页专班卡 → 组织台） |
| 帮助页 | `docs/help.html:294,474,483,652-660,1068,1132` |
| 文档 | `README-server.md:398`、`server/README.md:194`、`content/04_web_design/design-system/DESIGN_SYSTEM.md:1019` |
| 测试 | `server/test/a11y-tree.test.mjs:6,156`、`server/test/copy-screen-guard.test.mjs:160,209`（`org::专班管理` 计数 3）、`server/test/form-loop-registry.mjs:229-238,911,1020,1112,1128,1143,1160,1892,2234` |

**结论：名实不符成立（活动工作组不属于专班），但「专班管理」是 D-442 锁定的页签名；应拆出「活动工作组」，保留页签名，并同步修掉「确认完成」的假归档。**

---

### 判例⑤ 我的处置：视觉混乱的具体来源与重排方案

先澄清事实：**概况页已经没有独立的「汇报」卡**。`work-overview.js:4-9` 与 `org/overview-tab.js:5-6` 写明 2026-10-18 起统一三层（结论带 / 条线表 / 待我处理），汇报并入「待我处理」。所以本轮的问题不是「汇报卡重复」，而是**三层之间的语义与视觉冲突**。

**混乱来源（按可见顺序）：**

1. **4 个指标按钮长得一样，行为却分两派**：`逾期`/`待我处理` 点击是「筛选下方列表」，`在办`/`待赋权` 点击是「滚到条线表」（`work-overview.js:855-871`）。样式只有 hover 底色和选中下划线（`styles.css:4572-4591`），没有任何「筛选 / 跳转」的区分。
2. **「待我处理」一词在同一屏出现两次**：结论带的 label（`work-overview.js:131`）和下方分区标题（`:517`）。
3. **每行动作按钮同款重复**：3 条汇报 → 3 个一模一样的「去我的处置 ›」；3 条待办 → 3 个「去待办 ›」；最后再来一行「共 N 项 · 去待办」（`:475-491`）。一屏可出现 4 个同义按钮。
4. **6 列条线表里「动作」列大量是「—」**（`work-overview.js:470-471,674`），而「待处理」列已经写了缺口（如「待赋权 3 个」），动作列只是把同一件事再说一次。
5. **同一个数字出现两次**：组织台的「待赋权」既是结论带第 4 数（`:205`），又是「赋权」条线的 `active`（`:221-225`）。
6. **条线行名与动作目的地不一致**：「成员流动」行的按钮写「去成员名册」，落 `roster`（`:227`），用户以为是去名册而不是去流动台账。
7. 另有一个独立面：组织台「我的处置」页自身有 **4 个区块、4 个计数标题、3 个独立搜索框**（`issue-dispatch-view.js:49,57,65,74-76`），视觉噪声不亚于概况。

**重排方案（判据：改）：**

```
① 结论带：只保留「逾期」为可点筛选；「待我处理 / 在办 / 待赋权」改静态读数，
   或全部加同一枚「›」并把行为统一成「筛选下方列表」。
② 条线表：6 列 → 5 列，删「动作」列；「待处理」格 = 缺口文字 + 行内链接（有缺口才出现）。
③ 待我处理：按来源分 3 组（待办 / 文件 / 汇报），每组最多 2 行；
   同组动作只在组头给一次；删每行重复按钮；溢出改为「查看全部 N 项」。
④ 我的处置页：4 段压成 2 段（待我汇报 / 我提交的），全页只留 1 个搜索框。
```

**结论：「汇报区」已不在概况；混乱源是结论带 4 按钮语义混排、「待我处理」标题重复、每行同款动作按钮、6 列表的动作列空值，以及「我的处置」页 4 段 3 搜索；按「删动作列 / 分组动作 / 单搜索」三步重排即可。**

---

### 判例⑥ 成员名册筛选：chip 改三个下拉 + 搜索的点击成本与控件清单

**现状：** `roster-tab.js:186-196` 调用 `renderFilteredList`，`facets: personFacets(...)`、`facetStyle: 'chip'`。`personFacets` 返回 4 个维度：党小组 / 发展阶段 / 角色 / 在册（`list-filter.js:336-344`）。chip 形态把「全部 + 每个取值」全部平铺为按钮（`list-filter.js:198-204`）。

按当前种子（3 个党小组、4 个发展阶段、7 种角色、2 种在册状态）估算：**20 个胶囊 + 4 个维度名 + 搜索框 + 清除按钮**。桌面 1280px 约 2–3 行，390px 约 6–7 行。

**点击成本对比：**

| 操作 | 现 chip | 三下拉 + 搜索 | 差值 |
|---|---:|---:|---:|
| 选 1 个维度 | 1 次（值已在屏上） | 2 次（展开 + 选） | +1 |
| 同时选 3 个维度 | 3 次 | 6 次 | +3 |
| 清除全部 | 1 次（「清除」） | 1 次（条件显示的「清除」） | 0 |
| 首屏占用（桌面） | 约 90–120px | 约 38–46px | −60px |
| 首屏占用（390px） | 约 190–230px | 约 80–90px | −120px |
| 误点风险 | 高（相邻胶囊、选中态弱） | 低（一次只看一个维度） | — |

**判断：** 名册是「按人找、按组核对」的表格页，不是标签浏览页。chip 的优势（值全可见、少一次展开）在这里被「20 个按钮压掉首屏」抵消；手机上甚至要滚动才能看到第一名成员。**判据：改。**

**控件清单（建议）：**

| 控件 | 类型 | 说明 |
|---|---|---|
| 搜索 | 文本框 | 姓名 / 学号，沿用 `personKeyword()` |
| 党小组 | 下拉 | 选项来自 `groupOptions()`；含「未分组」 |
| 发展阶段 | 下拉 | 选项来自 `DEVELOP_STAGE_OPTIONS` |
| 在册状态 | 下拉 | `在校 / 滞留` |
| 角色 | **不进主行** | 低频；如需保留，放「更多筛选」或人才库 |
| 清除 | 文本按钮 | 仅在有筛选值时显示 |
| 结果计数 | 文本 | 「N 人」，与列表同源 |

**结论：4 组 chip ≈20 个按钮把名册推下首屏；改「搜索 + 党小组 / 发展阶段 / 在册状态 三个下拉」，每次筛选多 1 次点击，换来桌面约 60px、手机约 120px 的首屏空间与更低的误点率，值得。**

---

## 二、逐条发现（29 条）

> 优先级：P1＝首屏可见、确定性缺陷或支书已点名；P2＝明显冗余/密度/名实不符；P3＝低频或实现细节。
> 「判据」只取 删 / 改 / 拆 / 立项。带「此地无银」标记的为本轮新发现的注释型冗余，R1/R2 已列位置不再计入。

| 编号 | 屏幕/浮窗 | 文件:行号 | 现状 | 判据 | 建议 | 优先级 |
|---|---|---|---|---|---|---|
| R3-01 | 浮窗·成员档案编辑 | `person-edit-modal.js:284` + `ui/modal.js:112,135` | `title` 里拼 `<a>查看完整档案 →</a>`，`openModal` 统一 `escHtml` → 标题栏显示原始 HTML，链接不可点 | 改 | 标题只传纯文本；链接放页脚（复用 `settingsLink` 插槽） | P1 |
| R3-02 | 浮窗·写入活动 | `calendar-tab.js:1228-1232`、`decision-tree.js:160-165` | 取消 / Esc / 遮罩关闭不 `wp.reset()`，`wp.pendingAuth` 残留；下次写入会把旧名单静默授权到新活动 | 改 | 所有关闭路径统一 reset；或 `openWriteModal` 挂载时先 `wp.reset()` + 清 `pendingAuth` | P1 |
| R3-03 | 组织台·专班管理「活动工作组」 | `taskforce-tab.js:1737-1775` | 「确认完成」只改 `status='completed'`，toast 说「已完成并归档」；未归档、未校验关闭条件 | 改 | 改文案为「标记完成」，或走与支书台同一归档服务 + 缺失项提示 | P1 |
| R3-04 | 组织台·思想汇报 | `thought-review-tab.js:105` | 无权限提示输出原始角色键「当前角色：secretary」 | 改 | 用 `ROLE_LABELS` 映射；或删角色括号 | P1 |
| R3-05 | 支书台·活动管理右栏 | `calendar-tab.js:187-192,247`、`calendar.js:611-621`、`inspector.js:191-279` | 日期点击只在右栏出当日列表；与左格活动标签、下方活动查询三重重复；无就地动作 | 改 | 右栏改「当日清单 + 就地操作（考勤/材料/关闭/详情页）」 | P1 |
| R3-06 | 组织台·成员名册筛选 | `roster-tab.js:186-196`、`list-filter.js:193-204,336-344` | 4 组 chip≈20 个按钮 + 搜索 + 清除；390px 占 6–7 行，首屏看不到成员 | 改 | 3 下拉（党小组/阶段/在册）+ 搜索；角色降级；清除条件显示 | P1 |
| R3-07 | 组织台·工作概况结论带 | `work-overview.js:447-457,855-871`、`styles.css:4572-4591` | 4 个同款按钮，2 个筛选、2 个滚表；无视觉区分 | 改 | 只留「逾期」可筛选；其余静态读数，或统一行为+箭头 | P1 |
| R3-08 | 组织台·我的处置 | `feedback/issue-dispatch-view.js:45-78` | 4 个区块、4 个计数标题、3 个独立搜索框；100 字随机令牌说明 | 拆 | 合并为 2 段、1 个搜索；令牌说明移 help | P1 |
| R3-09 | 浮窗·成员档案编辑 | `person-edit-modal.js:214-257` | 上区 10 行只读与下区可改重复 6 项；15 个自述字段塞进 1 个 groupBox；总高 >3 屏 | 拆 | 只读区只留不可改项；自述按 5 组折叠；可改区 3 组 | P1 |
| R3-10 | 浮窗·写入活动 / 发布招募 | `calendar-tab.js:852-857`、`taskforce-tab.js:1534-1537`、`modal.js:123,138` | 取消/提交在 `.modal-body` 文末，随内容滚出视口；720/560px×85vh；390px 两列不折行；无 safe-area | 改 | 动作行做 sticky footer；≤640px 单列；`85dvh` + safe-area | P1 |
| R3-11 | 支书台·活动日历 | `calendar.js:282,596-608,613-621`、`calendar-tab.js:188` | 只有 `has-tasks` 格能鼠标点；空日期有 tabindex/键盘可触发；提示「查看活动详情」与实际「出列表」不符 | 改 | 全部日期格统一绑定；提示改「点击日期看当日活动」 | P2 |
| R3-12 | 组织台·思想汇报首屏 | `thought-review-tab.js:138-153,66,170` | 标题行/图例行/留痕说明 = 3 行 chrome；「就高不就低」在图例与表头 title 重复 | 删 | 图例并入表头；删「留痕台账…不提供删除」；两行压一行 | P2 |
| R3-13 | 组织台·专班管理页签 | `org-workspace.js:76`、`taskforce-tab.js:91-93` | 页签名只覆盖「专班」，页内平级含「活动工作组」；活动面与组织台活动日历重复 | 拆 | 活动工作组移出；保留页签名（D-442） | P2 |
| R3-14 | 组织台·专班管理 | `taskforce-tab.js:232,269-286` | 页级 3 个视图钮 + 报名总表内「按人/按项目」两级同款按钮；hint 解释列上限 | 改 | 「按人/按项目」降为表格工具行；hint 压成「最近 6 个」 | P2 |
| R3-15 | 组织台·专班管理空态 | `taskforce-tab.js:160-162` | 【此地无银】空态两句话教用户「取消只看我参与的」；「受权」非用户词 | 改 | 「暂无相关专班」+「查看全部」按钮；受权→被授权 | P2 |
| R3-16 | 支书台·党小组活动 | `calendar-tab.js:202` | 【此地无银】70 字导语：判据、点击、入口、字段路径全讲一遍 | 删 | 只留「自下而上发起的活动」；新建已是按钮 | P2 |
| R3-17 | 组织台·成员名册摘要 | `roster-tab.js:168-170,237` | 「待支书确认：」+3 个 chip+「等待支书确认」同屏说两遍；pending pill title 40 字 | 删 | 删尾部「等待支书确认」；title 压成「待支书确认」 | P2 |
| R3-18 | 浮窗·新增成员 | `roster-tab.js:433-444` | 「滞留备注」常驻（在校时无意义）；学号/届别写「推荐填写」；占位符夹规则长句 | 改 | 备注随「滞留」显隐；星号表达必填；占位符只给例子 | P2 |
| R3-19 | 浮窗·成员档案 | `person-edit-modal.js:248,264-265` | 【此地无银】selfOnly 补「其他字段由支委层维护」；顶部「来源：…」与标题重复 | 删 | 两处删；来源只留 `data-` 属性 | P2 |
| R3-20 | 个人档案 | `person-entry.js:224-320` | 制度写「思想汇报自动归集至个人档案」，但页面无思想汇报段、无入口 | 立项 | 加「思想汇报」段（最近 3 篇 + 全部） | P2 |
| R3-21 | 成员台·思想汇报提交 | `visitor/thought-report-tab.js:67,79,105` | 【此地无银】同页三次说「提交即归档」「只给本人看」；105 的 title 再说一次字数规则 | 删 | 67 压成「已提交 N 篇」；79 只留字数提示；105 删 title | P2 |
| R3-22 | 活动详情·单句要求浮窗 | `activity-entry.js:106` | 【此地无银】输入框下补「要求须写明一句内容，并进入本场关闭判据」 | 删 | 必填星号 + 错误提示已表达 | P2 |
| R3-23 | 组织台·工作概况条线表 | `work-overview.js:227` | 「成员流动」行的动作按钮写「去成员名册」，落 `roster` | 改 | 动作写「去成员流动」落 `member-flow`；或行名改「成员事项」 | P2 |
| R3-24 | 组织台·工作概况 | `work-overview.js:205,221-225,429-439` | 「待赋权」同时出现在结论带与「赋权」条线 active，同一数字显示两次 | 删 | 删「赋权」条线或只留 gap；数字只出现一次 | P2 |
| R3-25 | 全站浮窗页脚 | `ui/modal.js:93-97` | 「相关设置：」+30–50 字长链接，5 个浮窗各一行；460px 浮窗里折 2–3 行 | 改 | 压成「制度参数 →」；完整说明移 help | P2 |
| R3-26 | 浮窗·编辑通知 | `notification-tab.js:371-401` | 4 字段无分组；受众 chip 与标题/内容同级；只靠星号，无错误行 | 改 | 分「内容」「送达」两组；受众显示「已选 N 人」 | P3 |
| R3-27 | 浮窗·发布招募 | `taskforce-tab.js:1519-1532` | 【此地无银】「自动发布通知（选填）」是展开器却写成开关；下方再解释「发布后立即通知全体成员」 | 改 | 改「同时发布通知」+ 勾选框；删解释句 | P2 |
| R3-28 | 全站 `openFormModal` | `ui/modal.js:247` | `type:'input'` 原样输出 `type="input"`（非法类型，浏览器按 text 兜底） | 改 | 归一为 `text`；未知 type 回退 text | P3 |
| R3-29 | 组织台·工作概况首屏 | `work-overview.js:459-491,498-520` | 结论带 + 6 列条线表（动作列多为「—」）+ 3 条待我处理，三层叠放 | 改 | 动作并入「待处理」列；表列 6→5 | P2 |

---

## 三、浮窗清单（34 项）

> 字段数＝可见输入控件数（不含按钮）；动态 id 标 `*`。分级：**A**＝长表单/高风险，**B**＝短表单，**C**＝纯确认/清单。

| # | id | 入口 | 字段数 | 主要问题 | 级 |
|---|---|---|---:|---|---|
| 1 | `write-activity` | 支书台顶栏「写入活动」/ 活动管理「+ 新建党小组活动」 | Step1 0；Step2 ≥12 + 议程/赋权动态 | 提交按钮在滚动区文末；取消残留 `pendingAuth`；720px；移动端两列；页脚长设置链 | A |
| 2 | `recruit-form-modal` | 组织台·专班管理「发布招募」 | 15（含 2 个选人器 + 权限组） | 单列 15 字段无分组；必填/选填混排；「自动发布通知」实为展开器；提交在文末；移动端两列 | A |
| 3 | `person-edit-modal` | 名册行内「编辑」/ 个人页 3 个按钮 / 人才库 | 4+15+3 可编辑，10 只读 | 标题 HTML 被转义；只读区与可改区重复 6 项；15 个自述字段无分组；总高 >3 屏；来源行重复 | A |
| 4 | `roster-add-member` | 名册「＋ 新增成员」 | 7 | 滞留备注常驻；「推荐填写」含糊；占位符含规则 | B |
| 5 | `roster-del-confirm` | 名册行内「移出」 | 0 | 后果句 + 台账指引，信息密度尚可 | C |
| 6 | `flow-intake` | 成员流动「登记流入」 | 4（单人）/ 1（批量） | 两模式切换；占位符重复「必填」；页脚长设置链 | B |
| 7 | `flow-outflow` | 成员流动「登记流出」 | 2 + 选人 | 选完不显示已选名单；日期默认今天（合理） | B |
| 8 | `flow-revoke-confirm` | 台账行「撤销」 | 0 | 两分支各一句，较长但可读 | C |
| 9 | `secretary-delegate-archive` | 支书台待办「代归档」 | 0（两段列表） | 把列表页塞进浮窗；无底部动作，只有逐行按钮 | B |
| 10 | `secretary-delegate-review` | 支书台待办「代提交复盘」 | 2 | 复用复盘表单，正常 | B |
| 11 | `mc-reject-modal` | 待办「退回变更」 | 1 | 必填只在 placeholder 与 toast；无可见星号/错误行 | B |
| 12 | `record-void-reject-modal` | 待办「驳回报废」 | 1 | 同上 | B |
| 13 | `todo-void-reject-modal` | 待办「驳回作废」 | 1 | 同上 | B |
| 14 | `periodic-return*` | 支书概况「退回周期归档」 | 1 | 必填但 label 无星号；靠 toast 拦截 | B |
| 15 | `notice-edit` | 通知发布「编辑」 | 4 + 受众 chips | 无分组；受众 chip 选中态靠颜色；无错误行 | B |
| 16 | `gp-add-group` | 党小组「新增」 | 1 | 正常 | C |
| 17 | `gp-rename` | 党小组「改组名」 | 1 | 正常 | C |
| 18 | `gp-dissolve` | 党小组「解散」 | 0 | 后果两句，尚可 | C |
| 19 | `group-notice-compose` | 活动详情「发布本组通知」 | 2 | 正常 | B |
| 20 | `deposit` | 纪检复盘「记录经验沉淀」 | 4 | 3 必填 1 选填；无分组；`type:'input'` 走非法类型 | B |
| 21 | `annotation` | 纪检复盘「添加批注」 | 2 | 正常 | B |
| 22 | `disc-attendance-reject*` | 纪检考勤「打回」 | 1 | hint 段 + 说明，长度可控 | B |
| 23 | `visitor-makeup-proof` | 成员台「补课说明」 | 1 | 页脚设置链指向设置首页，价值低 | B |
| 24 | `visitor-att-appeal` | 成员台「我参加了但没记上」 | 1 | 正常 | B |
| 25 | `activity-edit` | 活动详情 / 右栏「编辑信息」 | 6 | 日期+时间两列在 390px 挤压；必填只靠星号 | B |
| 26 | `activity-confirm-*` | 活动详情 关闭/归档确认 | 0 | 正常 | C |
| 27 | `activity-note-*` | 活动详情 单句要求 | 1 | 输入框下多一句「进入关闭判据」 | B |
| 28 | `materials-archive-confirm` | 材料页「提交归档」 | 0 | 正常 | C |
| 29 | `organizer-transfer` | 活动/专班「转交组织者」 | 1 选人 | 两段解释 + 一句「不改动任何权限」；信息偏多 | B |
| 30 | `void-record-*` | 任务/记录「作废」 | 1 | 「软作废/不硬删/支委可/其余报支委会」一段内部话术 | B |
| 31 | `leader-outdoor-checklist` | 组长台写入后 | 0（清单） | 用浮窗承载清单，读多写少 | C |
| 32 | `nudge-*` | 本位拦截 | 0 | 2 段正文 + 1 段脚注；「不改动任何权限」重复 | C |
| 33 | `write-without-grant` | 未赋权软提示 | 0 | 3 段正文；与 nudge 的 `noGrant` 同源（正确） | C |
| 34 | `openFormModal`（通用） | 名册 / 纪检 / 通知 / 成员台 | n | 固定 480px；无分组/说明参数；动作按钮在滚动区；`type:'input'` 非法 | — |

**跨浮窗共性问题（按严重度）：**

1. 动作行不固定（#1、#2、#3、#34）。
2. 关闭路径不统一（#1 状态残留；#2 选人器仅取消路径销毁；#3 双重焦点归还）。
3. 移动端只用 `85vh` + 无断点两列（#1、#2、#3、#25）。
4. 必填表达不统一：有的星号 + 原生 `required`，有的只写 placeholder「（必填）」再 toast 拦（#11-#14）。
5. 页脚长设置链在 5 个浮窗重复出现（#1、#6、#20、#23、#31）。

---

## 四、首屏密度（本轮新增证据）

| 屏幕 | 首屏内容 | 数据行何时出现 | 问题 |
|---|---|---|---|
| 组织台·思想汇报 | 标题+2 视图钮+人数 → 图例+3 筛选钮 → 留痕说明 → 矩阵 | 第 4 行 | 3 行 chrome；图例与表头重复 |
| 组织台·成员名册 | 卡头（标题+3 数+新增）→ 应到折叠 → 搜索+20 胶囊 → 列头 → 行 | 桌面第 5 行、390px 第 8 行以后 | chip 把名册推下首屏 |
| 组织台·专班管理 | 3 视图钮+只看我参与 → 搜索 → 3 个桶头+卡片 | 第 3 行 | 页级与表级两套视图钮 |
| 组织台·工作概况 | 页头 → 4 指标 → 6 列条线表 → 3 条待我处理 | 第 3 行 | 三层叠放，动作列多为「—」 |
| 组织台·我的处置 | 4 个区块标题 + 4 个计数 + 3 个搜索框 | 每段各自下方 | 无统一入口，搜索重复 |
| 支书台·活动管理 | 统计条 → 日历卡（工具行+月格+右栏）→ 党小组活动（70 字导语）→ 活动查询 → 项目赋权 | 第 2 行 | 右栏与左格/查询三重重复 |

---

## 五、不可理解 label（本轮新增）

| 标签 | 位置 | 用户看到的是什么 | 建议 |
|---|---|---|---|
| 受权 | `taskforce-tab.js:161` | 「参与或受权」——被动语态，成员不懂 | 被授权 |
| 留痕台账 | `thought-review-tab.js:152` | 以为要去看另一个台账 | 思想汇报台账（或直接删句） |
| 就高不就低 | `thought-review-tab.js:66,170` | 统计黑话 | 按最需处理的状态显示 |
| 承办范围待核 | `taskforce-tab.js:1729` | 不知道是缺数据还是待审批 | 承办范围未填 |
| 开放中指派 | `issue-dispatch-view.js:66` | 不是用户动作 | 待我处理的反馈 |
| 待赋权 | `work-overview.js:205,223` | 不知道是「缺组织者」还是「缺权限」 | 待指定组织者 |
| 材料闭环 | `taskforce-tab.js:1749` 等 | R2 已登记，本轮只在专班页复现 | 材料与归档 |

---

## 六、重复入口（本轮新增）

| 任务 | 入口 | 是否只是换文案 | 建议 |
|---|---|---|---|
| 看活动进展 | 组织台「活动日历」/ 专班管理「活动工作组」/ 支书台「活动管理」 | 是（同一批 activity） | 活动工作组移出专班页 |
| 编辑同一成员 | 个人页「编辑组织事实」/「变更发展阶段」/「变更在册状态」/「编辑我的自述」 | 是（4 个按钮都开 `person-edit-modal`，`person-entry.js:340-365`） | 保留 1 个「编辑档案」，页内锚点定位到对应组 |
| 看/处理汇报 | 概况「去我的处置」/ 我的处置 tab / 待办汇报行 | 是 | 概况只留摘要，明细统一进我的处置 |
| 看思想汇报 | 成员台「我的思想汇报」/ 组织台「思想汇报」/ `thought-report.html` | 角色不同，不重复 | 但个人档案应补入口（R3-20） |

---

## 七、「此地无银」新增清单（仅本轮新发现）

| 位置 | 原文（节选） | 为什么是此地无银 |
|---|---|---|
| `thought-review-tab.js:152` | 「留痕台账 · 不提供删除（打回 / 重交走状态）」 | 页面本来就没有删除按钮；解释「为什么没有」 |
| `thought-review-tab.js:66` | 「状态＝该期次汇总（就高不就低）」 | 与 `:170` 表头 title 逐字重复 |
| `taskforce-tab.js:160-162` | 「本人暂无参与或受权的专班；取消「只看我参与的」可查看支部全部专班。」 | 复选框就在同一行，空态还教用户去取消 |
| `taskforce-tab.js:1705` | 「按承办范围查看活动；参加活动不改变成员原党小组归属。」 | 后半句是制度解释，不参与当前动作 |
| `taskforce-tab.js:232` | 「列＝最近 6 个专班（按创建时间倒序）；「显示全部」可展开更早专班」 | 解释实现细节与列上限 |
| `calendar-tab.js:188` | 「点击日期查看活动详情，或点击活动条目直接进入详情」 | 点击日期实际出列表，不是详情；文案本身不实 |
| `calendar-tab.js:202` | 「党小组发起或承办的活动（活动方向「自下而上」）在此归集，点行看详情；新建走本页「写入活动」，填表时在「高级选项 · 发起方向」选「自下而上」。」 | 70 字讲判据、入口、字段路径；按钮已在卡头 |
| `person-edit-modal.js:248` | 「其他档案字段（姓名 / 学号 / 党小组 / 发展阶段 / 在册状态）由支委层维护。」 | selfOnly 模式下列出了 5 个不存在的字段，再解释为什么没有 |
| `person-edit-modal.js:265` | 「来源：我的档案（本人自填）」/「来源：个人档案 · 代录自述」 | 与浮窗标题、打开按钮重复 |
| `issue-dispatch-view.js:76` | 「本浏览器提交的反馈可在此回看（按提交时的随机令牌比对，不以提交人身份为判据；换设备或清除浏览器数据后无法回认）」 | 100 字解释令牌机制，用户只需要知道「能看，换设备看不到」 |
| `issue-dispatch-view.js:66` | 「开放中指派，可评论或提交处置结果」 | 段落标题已写「指派给我的反馈」，按钮已写动作 |
| `visitor/thought-report-tab.js:79` | 「提交即入库归档至个人档案；建议 1500 字以上，少于 1200 字将触发警告审阅（不影响提交；此提醒只给你本人看）」 | 三条规则挤在输入框下，且 `:67` 已说过归档 |
| `activity-entry.js:106` | 「要求须写明一句内容，并进入本场关闭判据。」 | 必填星号与错误提示已表达；「关闭判据」是内部词 |
| `roster-tab.js:237` | title「已报送支书确认，生效前保持现值；在支书「待办」页确认或退回」 | 徽章已写「阶段变更·待确认」，tooltip 再讲一遍路由 |
| `roster-tab.js:443` | placeholder「仅「滞留」时填写：原因 / 起止（如 2026-09 起赴外校交换一学期）」 | 字段应随状态显隐，而不是用占位符教人何时填 |

---

## 八、共识 5 条

1. **浮窗的动作必须固定。** 长表单的取消/提交不能随内容滚走；页脚要么给动作，要么什么都不放，不能「说明常驻、按钮消失」。
2. **关闭必须等价于放弃。** 任何「暂存名单 / 待提交赋权 / 已选人员」在 Esc、遮罩、× 关闭时都要清；只在「取消」按钮清是不完整的。
3. **页签名、视图名、数据对象三者必须对齐。** 「专班管理」里出现「活动工作组」不是分类问题，是命名与对象不一致；改名受 `D-442` 约束，优先拆内容而不是改名字。
4. **日历右栏必须能办事。** 支书已裁定「左日历右详情」，不能删；那就让右栏承担「当日清单 + 就地操作」，否则它永远只是左格的复述。
5. **筛选器的形态由表的任务决定。** 名册是核对表，不是标签墙；chip 适合「少量值 + 快速切换」，20 个值时应回到下拉。

## 九、分歧 3 条

1. **活动日历右栏是「改」还是「删」。** 一方主张支书已有 2026-10-04 明确裁定（左日历右详情），不能删；另一方认为右栏无信息增量、留着就是重复。本报告按「改」记录，删除需支书另行改口。
2. **「专班管理」改名还是拆内容。** 一方认为改名为「工作组」最省事；另一方指出 `D-442` 锁定页签名，改名会牵动帮助页、README、测试与用户习惯。本报告按「拆内容、保留页签名」记录。
3. **思想汇报组织台是否收窄为「未交/待补充」。** 一方担心收窄后看不到全量分布；另一方认为全量矩阵只是一片色块、没有阅读价值。本报告建议「默认例外清单 + 一键查看全量」，不等同于删数据。

---

## 十、建议修复顺序

1. **第一批（P1 确定性缺陷，半天）**：R3-01 标题转义、R3-02 取消残留赋权、R3-03 假归档、R3-04 角色键。
2. **第二批（P1 结构，1–2 天）**：R3-05 日历右栏、R3-06 名册筛选、R3-07/R3-08 概况与我的处置、R3-09/R3-10 浮窗高度与分组。
3. **第三批（P2 名实与密度，2 天）**：R3-13/R3-14 专班页拆分、R3-12 思想汇报首屏、R3-17/R3-18 名册细节、R3-23/R3-24 概况条线。
4. **第四批（P2 文案与浮窗长尾，1 天）**：R3-15/R3-16/R3-19/R3-21/R3-22/R3-25/R3-27。
5. **第五批（P3 / 立项）**：R3-26、R3-28、R3-20（个人档案补思想汇报段）。

---

*本报告只读产出，未改动任何产品代码，未 commit，未触碰 `.ctx` 顶层。*

---

## 处置表补记（2026-10-20 收口 · 浮窗 + 六条 IA 批次）

> 本节只追加处置结果，**不改上方任何发现正文**。收口目标＝`npm run test:daily` 0 断言失败；
> 实跑 `tests 1298 / pass 1298 / fail 0`（退出码 1 仅来自 Playwright `debug.log` 的沙箱写入拒绝，属环境限制，不计断言失败）。

| 编号 | 处置 | 文件:行号 |
|---|---|---|
| `doc-line-ref::R2` | 已修：符号锚点按实况改准 | `README-server.md:125`（活动信息编辑 → `docs/src/components/record/inspector.js:946-947`）、`README-server.md:134`（`SECRETARY_ROLES` → `inspector.js:692`） |
| `hex-hardcode-guard::H1` | 已修：新文件去硬编码兜底 | `docs/src/components/governance/activity-progress.js:28`（删 `accent = '#B91C1C'`；调用方 `entries/tabs/org/activity-calendar-tab.js:33` 始终显式传 `ctx.accent`） |
| `hex-hardcode-guard::H3` | 已修：收基线（只降） | `server/test/style-baseline.mjs:298`（删 `org/thought-review-tab.js` 清零条目）、`:469`（`HEX_FILE_BASELINE` 75 → 74） |
| `round1-remediation-guard::R2 U-05` | 已修：测试改到新契约 | `server/test/round1-remediation-guard.test.mjs:38-40`（只断言 `workgroups` / `matrix` 两视图带 `aria-pressed`，并新增 `data-view="activities"` 不得回潮）；产品面 `entries/tabs/org/taskforce-tab.js:89-90` |
| `round1-remediation-guard::R4 U-23` | 已修：材料闭环入口随迁 | `server/test/round1-remediation-guard.test.mjs:77-82`（指向 `entries/tabs/org/activity-calendar-tab.js:31` 的 `renderActivityProgress` 与 `components/governance/activity-progress.js:80` 的 `activity-materials.html?id=`；断言不另造 `archiveActivity(` 写口，写口仍为 `entries/pages/activity-materials-entry.js` 的 `BranchService.archiveActivity`） |
| `spacing-scale-guard::S2` | 已修：自由间距迁移到标准档（只降） | `docs/src/**` 29 文件 70 处 `py-[7px]` → `py-1.5`（`.btn-*` 族的 32px 内边距由 `docs/src/styles.css:4052-4061` 的 `!important` 归一，观感零变化）；代表位：`entries/tabs/secretary/todo-tab.js:267,844-845,920-921,953-954`、`entries/tabs/org/member-flow-tab.js:317-318,413-414,473-474`、`entries/tabs/secretary/group-progress-tab.js:829-830,863-864,902-903`、`styles.css:1348`（注释同步）；基线 `server/test/style-ratchet-guard.test.mjs:39` 35 → 0 |
| `ui-phase2-urgent::U8` | 已修：标题层级断言按单一源同步 | `server/test/ui-phase2-urgent.test.mjs:107-110`（断言 `const ACTIONS_TITLE = '待我处理'` 与 `<h3 class="section-head__title">${ACTIONS_TITLE}</h3>`；仍为 H3，每页一个 H2 / 卡头 H3 不变）；产品面 `docs/src/components/governance/work-overview.js:54,536` |

**守卫登记**：本轮未新增守卫文件；改动的 `doc-line-ref` / `hex-hardcode-guard` / `round1-remediation-guard` / `spacing-scale-guard` / `ui-phase2-urgent` 均已在 `server/package.json` 的 `test:daily` 清单内。


---

## 原文件：2026-10/UI_REDUNDANCY_AUDIT.md

# 第一轮前端脏乱繁审查：冗余注释与小字

> 范围：`docs/*.html`、`docs/workspace/*.html`、`docs/src/entries/**`、`docs/src/components/**`。
> 方法：全站关键词扫描（口径 / 只读 / 系统 / 自动 / 落档 / 仅 / 无需 / 用于 / 说明等）＋ 逐屏人工抽查。
> 约束：只读审查，未改动任何产品代码；本文件只落 `.ctx/logs/archive/2026-10/`。
> 结论先行：最刺眼的问题不是「字多」，而是**把内部实现口径写给用户看**。这类小字既不能点、也不能改，删掉后用户仍能完成动作，应统一判「删」。

---

## 一、五问结论速览

### 1. 冗余判据

本次统一用一条硬判据：

> **删掉这句话，用户是否仍能完成动作？**
> 能 ⇒ 判「删」；不能，且这句话本身承载动作 ⇒ 判「改」为按钮 / 短标签；两者都不是、但属于结构问题 ⇒ 判「立项」。

据此，系统内部机制类文案（落档、口径、只读、自动同步、不写 mockDB、换壳工作单）一律判「删」；用户必须知道的后果，压成 4–8 字的状态词或按钮，不写解释句。

### 2. 首屏密度

| 屏幕 | 首屏块数 | 标题层级 | 主要问题 | 结论 |
|---|---:|---|---|---|
| 首页 `docs/index.html` | 9 块（1 hero + 4 统计卡 + 4 内容卡） | 5 个同权 `h2` | 「近期活动」卡头同时放日历/列表切换 + 工作台→ + 完整日历→，4 个控件抢一行；4 张内容卡没有主次 | P2，建议首屏只留统计 + 通知 + 近期活动 |
| 工作台概况（六台共用） | 3–4 卡（结论带 + 条线表 + 待我处理 + 支书额外卡） | 页头 H2 + 3 个分区标题 | 4 个指标按钮 + 6 列表格 + 待我处理 + 额外卡，首屏信息量偏大 | P2，指标带与条线表可合并 |
| 工作台页签栏 | 8–12 个页签 | 2 级（工作台 / 我的职责 / 知情查看） | 支书 12 个、成员 11 个、组织/组长 10 个；首屏横向滚动 | P2，主导航建议 ≤7 |
| 「今天」 | 2 卡 + 1 个快捷入口段 | 2 个 `h3` | 结构最干净，问题在提醒卡里塞了一整段系统说明 | P1（文案），结构 P3 |
| 人员档案 | 4 个分区 + 1 个折叠系统说明 | 5 个标题 | 每个分区都带一句解释小字，4 行事实被解释包围 | P1（文案） |
| 纪检考勤 | 1 个录入卡 + 队列 + 表格 | 3 层说明（正文 / 折叠 / 帮助链接） | 同一张卡上「录入即确认」「上传位按会议类型分」「口径与规则」叠了 4 层 | P1（文案） |

「字少且不可改」的区块仍占大块版面的典型：首页 hero 副标题、六台页头副标题、人员档案「进入当前阶段」说明、概况「共 N 条」元信息。

### 3. 字段可理解性

用户能懂的业务词：姓名、学号、届别、党小组、发展阶段、在册状态、活动、专班、考勤、考察、归档。

不可理解或需要二次翻译的标签：

| 标签 | 位置 | 问题 | 建议 |
|---|---|---|---|
| 进入当前阶段 | `person-entry.js:286` | 不是用户语言，用户想的是「什么时候进入现在这个阶段」 | 阶段起始日 |
| 条线 | `work-overview.js:53,500` | 组织内部管理词，成员看不懂 | 工作分工 |
| 最近卡点 | `work-overview.js:57,466` | 「卡点」是项目黑话 | 待处理 / 最近阻塞 |
| 逾期（全口径） | `work-overview.js:130` | 「全口径」是统计术语 | 逾期 |
| 在办 | `work-overview.js:132,464` | 与「待办」边界不清 | 进行中 |
| 赋权 | `org-workspace` 指标 / `assign-tab` | 用户理解为「分配账号权限」，实际是「项目角色」 | 项目角色 |
| 我的处置 | 各台页签 | 「处置」对象不明 | 我的答复 / 待我答复 |
| 知情查看 | 组长台 / 支书台页签 | 内部命名，不像用户动作 | 只读查看（或直接叫「专班 / 其他组」） |
| 落档 | `person-entry.js:289,338` | 档案系统内部动词 | 删除整句 |
| 口径 | `work-overview.js:130`、`attendance-tab.js:862,877`、`archive-tab.js:120` | 内部统计词 | 规则 / 说明 |
| 应到 / 滞留 | 考勤、名册 | 党建业务词，本支部用户可懂；不建议改 | 保留 |
| 换壳工作单 / mockDB / 种子持久 | `org-setup-wizard.js:473,475` | 工程实现词，产品界面不应出现 | 删除 |

### 4. 下拉外观

结论：**深色模式有 1 个 P1 可读性缺口，大字号有 1 个 P1 尺寸断层，主题色只跟随了一半。** 详见第三节。

### 5. 重复入口

| 任务 | 出现位置 | 是否只是换文案 | 建议 |
|---|---|---|---|
| 看活动日历 | 首页「近期活动」日历视图 / 首页「完整日历→」/ 首页「工作台→」（默认落 visitor）/ 「今天」看日历 / 各台「活动日历」/ 侧栏「工作台」 | 是，5 处指向同一能力 | 首页只保留 1 个「完整日历→」，删「工作台→」；「今天」保留 1 个快捷入口 |
| 看待办 | 各台「待办」页签 / 概况「待我处理」/ 概况条线「去待办」/ 首页未读通知 | 部分重复：概况 `_buildActionItems` 把 todo、activity、taskforce、gap 又拼了一遍 | 概况只留「待我处理」摘要，明细统一回待办；同一 id 不重复出行 |
| 归档 | 首页「活动风采→归档库」/ 侧栏「归档库」/ 宣传台「档案归档」/ 活动材料「提交归档」 | 入口语义不同（看 / 做），可保留，但首页与侧栏重复 | 首页删「归档库→」，归档动作只留宣传台与材料页 |
| 编辑成员档案 | 成员名册行内「编辑」/ 个人档案「编辑组织事实」/ 人才库卡片 / 成员档案模态 | 同一数据链，3 个入口 | 名册为主入口；个人页只保留本人可改项；人才库只读下钻 |
| 我的处置 | 概况「去我的处置」/ 待办中的汇报项 / 各台「我的处置」页签 | 是 | 概况只留 1 个按钮，汇报明细统一进「我的处置」 |
| 通知 | 首页「重要通知」/ 顶栏通知铃 / 通知页 / 支书台「通知发布」 | 读与写分离，可保留；首页与顶栏重复 | 首页通知卡保留，顶栏铃保留，二者计数同源即可 |

---

## 二、逐条发现（39 条）

> 优先级：P1 = 首屏可见、支书已点名或直接影响可读性；P2 = 明显冗余/重复/密度问题；P3 = 低频、折叠区或细节。
> 「判据」只取 删 / 改 / 立项。

| 编号 | 屏幕 | 文件:行号 | 现文案或结构 | 判据 | 建议 | 证据 | 级别 |
|---|---|---|---|---|---|---|---|
| A-01 | 首页 | `docs/index.html:44` | `<p id="dashboard-hero-subtitle">组织生活与工作台账</p>` | 删 | 删除整行；党徽 + 「党支部工作台」已足够 | 支书原话点名；删后无任何入口或状态丢失 | P1 |
| A-02 | 六台页头 | `docs/workspace/{secretary,disc,org,prop,leader,visitor}.html:37` | 「组织统筹 · 常设赋权 · 全局决策 · 通知发布」等 6 条副标题 | 删 | 6 条全部删除 | 只是下方页签名的复述；如「本组活动 · 考勤管理 · 考察管理 · 组员进展」与页签一一对应 | P1 |
| A-03 | 人员档案 | `docs/src/entries/pages/person-entry.js:276,289` | 「仅新增时采集」「系统随阶段变更落档，本页只读」 | 删 | 两行小字都删，只留字段值 | 支书点名的两个原例；均不提供动作，只解释内部口径 | P1 |
| A-04 | 人员档案 | `docs/src/entries/pages/person-entry.js:286` | `<dt>进入当前阶段</dt>` | 改 | 改为「阶段起始日」 | 支书点名原例；「进入当前阶段」不是用户语言 | P1 |
| A-05 | 工作台概况 | `docs/src/components/governance/work-overview.js:130` | `label: '逾期（全口径）'` | 改 | 改为「逾期」 | 每个工作台首屏结论带都显示；「全口径」是内部统计词 | P1 |
| A-06 | 工作台概况 | `docs/src/components/governance/work-overview.js:53,57,462-467` | 列头「条线 / 负责人 / 在办 / 逾期 / 最近卡点 / 动作」 | 改 | 「条线→工作分工」「在办→进行中」「最近卡点→待处理」 | 首屏六列表格；三个词都不是用户语言 | P1 |
| A-07 | 组织台·成员名册 | `docs/src/entries/tabs/org/roster-tab.js:152` | 「成员名册逐人『新增 / 编辑 / 移出』：点行内『编辑』打开档案编辑模态——姓名 / 学号 / 党小组立即生效，发展阶段 / 在册状态变更报支书确认后生效。」 | 删 | 删整句；行内按钮与模态里的「立即生效 / 报支书确认」标签已表达 | 一段 70+ 字解释，动作全部由按钮承载 | P1 |
| A-08 | 今天·组长提醒 | `docs/src/entries/tabs/today/today-tab.js:511` | 「本组组员本学期进展由系统汇总（思想汇报 / 考察 / 复盘 / 在办事项），无需逐人手工归集；缺漏项以『需跟进』人数示出，进『组员进展』可看逐人明细。」 | 删 | 压成一行「本学期进展由系统汇总」，按钮已写「去『组员进展』看汇总」 | 首屏提醒卡正文过长；解释的是系统怎么汇总 | P1 |
| A-09 | 纪检台·考勤录入 | `docs/src/entries/tabs/disc/attendance-tab.js:860,875,877,879-880` | 「录入即确认：提交后记录人即确认人，不再进入『待确认考勤』队列…」＋「上传位按会议类型分…」＋折叠「上传位口径与应到计算规则」 | 删 | 正文整段删；规则移 `help.html#card-copy-attendance-record`，页内只留「录入即确认」4 字状态 | 首屏同一张卡叠了 4 层规则说明，用户动作只是录考勤 | P1 |
| A-10 | 全站下拉 | `docs/src/styles.css:842-846`＋`3364-3397` | 深色下 `.cs-option.is-selected` 用 `--app-accent-text`（亮色主题注入为 `#1F2937`）叠在 14% 透明主题底上 | 改 | 增加 `html.theme-dark .cs-option.is-selected { color: var(--neutral-900); background: color-mix(in srgb, var(--app-accent) 18%, var(--neutral-0)); }` | 深色菜单底约 `#0F172A`，叠 14% 金后约 `#2F2F27`，与 `#1F2937` 对比约 1.1:1，选中项几乎不可读 | P1 |
| B-01 | 首页 | `docs/index.html:63,72-77` | 同一张「近期活动」卡里「工作台 →」与「完整日历 →」并列 | 改 | 只留「完整日历 →」；删「工作台 →」 | 两个入口都落 `workspace/visitor.html`，只是文案不同 | P2 |
| B-02 | 首页 | `docs/index.html:37-127` | hero + 4 统计卡 + 通知 + 近期活动 + 工作组进展 + 活动风采 = 9 块；5 个同权 `h2` | 立项 | 首屏收敛为统计 + 通知 + 近期活动；工作组进展与风采下沉到第二屏 | 首屏无主次；「近期活动」卡头 4 个控件 | P2 |
| B-03 | 六台·概况 | `docs/src/components/governance/work-overview.js:489-519` | 页头 + 4 指标按钮 + 6 列表格 + 待我处理 + 支书额外卡 | 立项 | 指标带与条线表合并；表列压到 4；额外卡默认折叠 | 首屏 3–4 卡、3 层标题，信息重复度高 | P2 |
| B-04 | 工作台导航 | `docs/src/capabilities/*-workspace.js` | 支书 12 个页签、成员 11 个、组织/组长 10 个 | 立项 | 主导航 ≤7；低频页签进「更多」或按角色收拢 | `secretary-workspace.js:26-90`、`visitor-workspace.js:25-71` | P2 |
| B-05 | 概况下钻 | `docs/src/components/governance/work-overview.js:948` | 「活动详情 · 只读知情」/「专班详情 · 只读知情」 | 删 | 改为「活动详情」/「专班详情」 | 「只读知情」是内部命名，详情页本身没有写入口 | P2 |
| B-06 | 活动/专班查看 | `docs/src/components/record/activity-view.js:52`、`taskforce-view.js:59`、`insight-view.js:86` | 「全支部活动一览 · 点击条目查看详情（只读）」等 3 处 | 删 | 删「（只读）」；保留「点击条目查看详情」 | 同一句模板复制到 3 个组件，只读状态已由页面权限决定 | P2 |
| B-07 | 组长台·其他组 | `docs/src/components/record/other-groups-view.js:60,102` | 「其他党小组成立后，此处显示其 组员进展 / 复盘状态 / 活动与考勤 只读一览」＋「组员进展（只读）」 | 改 | 空态改「暂无其他党小组」；删「（只读）」 | 空态违反「一句话」原则 | P2 |
| B-08 | 报名面板 | `docs/src/components/governance/signup-panel.js:90` | 「此选择用于组织者/深度参与者的应到名单；普通参与者通过报名默认按线下参加计。」 | 删 | 删；默认值已体现在选项里 | 解释内部统计规则，不提供动作 | P2 |
| B-09 | 工作组成员 | `docs/src/components/governance/workgroup-member-editor.js:59,68,87,102,111` | 5 段：「身份本身不会授予系统权限…」「报名关系独立记录…」「组织者与深度参与者是工作组分工…」「新成员初始不带操作授权…」「当前为只读视图」 | 删 | 删 59/68/87/102；111 改「仅查看」或删 | 同一套内部模型被反复解释；勾选框本身已可见 | P2 |
| B-10 | 工作组权限 | `docs/src/components/governance/workgroup-permissions.js:17` | 「工作组身份与系统权限分开保存；此处权限只作用于所选工作组。」 | 删 | 删 | 与 B-09 同一口径，重复 | P2 |
| B-11 | 决议落实 | `docs/src/components/governance/resolution-followup-manager.js:58,67,90` | 「保存即生成责任人跟进待办：到期当天可见（催办），逾期自动进支书工作台待办督办。」＋标题「决议待落实 · 自动督办（生成跟进任务 → 到期催办 → 逾期进支书工作台待办）」 | 改 | 只留「到期催办」；完整链路移 help；标题压成「决议待落实」 | 解释系统自动机制，用户只需要知道谁来催 | P2 |
| B-12 | 成员档案模态 | `docs/src/components/governance/person-edit-modal.js:165,232,244,251,260` | 「成员自我描述（问卷字段）——本人可填自己的…」「组织委员维护的成员档案属性，保存后即时写入档案。」「提交后由支书确认才生效…」「其他档案字段由支委层维护」「治理字段…不在本处修改」 | 删 | 删 5 处组说明；组标题「档案资料 · 立即生效」「制度变更 · 报支书确认」已表达 | 标签 + 按钮 + 只读行已足够；模态被解释文字撑高 | P2 |
| B-13 | 组织配置向导 | `docs/src/components/governance/org-setup-wizard.js:316,318,473,475,738,742` | 「config 写口校验同 branch 服务既有语义」「本地预览：…不写 mockDB / 种子持久」「请按『换壳工作单』落仓库文件」「T1–T3 不作为功能等级」 | 删 | 权限说明压成「仅本支部支书/副支书可配置」；其余整段删或移 help | 工程实现词直接出现在产品界面 | P2 |
| B-14 | 活动材料 | `docs/src/entries/pages/activity-materials-entry.js:176,249` | 「提交归档后，活动移出工作区，仍可查阅和补交材料；并级联完成本场未完成任务。」在页面与确认弹窗各出现一次 | 删 | 两处都删；保留「已归档」「仍可补交」状态徽章 | 同一句复制两次，且「级联完成」是内部机制 | P2 |
| B-15 | 宣传台·档案归档 | `docs/src/entries/tabs/prop/archive-tab.js:120,132,473,549` | 「下载 / 口径说明」「材料标准…与归档口径见…」「与『工作概况 · 待归档活动』同判据…」「以下活动已归档，但宣传材料尚未提交……」 | 改 | 120 改「下载说明」；132 压一句；473 删「同判据」；549 与上方徽章去重 | 「口径 / 同判据」是内部词；549 与 547 的徽章重复 | P2 |
| B-16 | 活动详情 | `docs/src/entries/pages/activity-entry.js:481,757` | 「报名管理：关闭后成员不能再新报（已报名者仍可自行取消）」「按制度、议程或具体事项要求办理，不作为所有专班的默认结束条件。」 | 改 | 481 压成「关闭报名」；757 删 | 规则解释；第二个是否定式内部约定 | P2 |
| B-17 | 组长台·考勤 | `docs/src/entries/tabs/leader/attendance-tab.js:189` | 「纪检核实后打回，请重新确认该场出勤（修改痕迹留存）；缺勤 / 请假仍会回到纪检复核队列。请假分事假 / 病假两档（事假须提前 1 天申请、病假可事后补——时效提示，不作校验）…」 | 删 | 只留「纪检打回，请重新确认」；假别规则移 help | 首屏 100+ 字说明，动作只有一个「确认」 | P2 |
| B-18 | 组织台·考察 | `docs/src/entries/tabs/org/inspection-tab.js:73,86,95` | 「仅制度、议程或具体事项明确要求时录入…」出现 3 次（表单下 / 列表上 / 打回区） | 删 | 合并成一句「仅按要求录入」，放在列表头一次 | 同一条规则三处重复 | P2 |
| B-19 | 成员台 | `docs/src/entries/workspace/ws-visitor-entry.js:43` | 「欢迎回来，某某 · 支部动态与个人成长一览」 | 删 | 删「· 支部动态与个人成长一览」 | 与页头副标题同一毛病（A-02） | P2 |
| B-20 | 静态页 | `docs/archive.html:31`、`docs/feedback.html:35`、`docs/search.html:35`、`docs/wizard.html:35`、`docs/help.html:248` | 「已完成的工作将归档于此，便于回溯与总结。」「开源讨论 · 集思广益」「系统迭代资料 / 党支部文档…」「30 分钟跑起来：…」「GSM1921-SOP · 系统说明书」 | 删 | archive/feedback/help 直接删；search 可留；wizard 保留步骤、删「30 分钟」承诺 | 装饰性副标题，不承载动作 | P2 |
| B-21 | 全站下拉 | `docs/src/styles.css:725-733,804-816,830-850,1050-1084` | 大字号下 trigger 被 `html.font-size-large .input-flat` 提到 17px，但 `.cs-option` 12px、`.cs-group-label` 11px、`.cs-search-input` / `.cs-empty` 12px 不变；trigger `line-height:1rem` 也不变 | 改 | 增加 `html.font-size-large` 下的 `.cs-trigger` 行高与 `.cs-option/.cs-group-label/.cs-search-input/.cs-empty` 字号覆盖，统一到 15–17px | 大字号设置下触发器 17px、菜单 12px，断层明显；17px 字配 16px 行高会挤 | P2 |
| C-01 | 人员档案·系统说明 | `docs/src/entries/pages/person-entry.js:331,337,339` | 「系统说明 · 档案编号与留痕来源」＋「档案编号由系统生成，用于排障与对账，不参与业务判断。」＋「角色与所属支部为治理字段，不在本页修改。」 | 删 | 折叠区只留「档案编号」+ 值；删 337、339 | 低频折叠区，仍是内部口径 | P3 |
| C-02 | 登录页 | `docs/login.html:106,128` | 「北大 IAAA 统一身份认证。首次登录会自动建立账号…」「直接选择身份登录，仅本地开发使用」 | 改 | IAAA 说明压成一句；开发登录在生产环境隐藏 | 「仅本地开发使用」是工程口径 | P3 |
| C-03 | 概况·条线表头 | `docs/src/components/governance/work-overview.js:501` | 「共 N 条」 | 删 | 删 | 字少且不可改，不提供动作 | P3 |
| C-04 | 宣传台·归档缺料 | `docs/src/entries/tabs/prop/archive-tab.js:549` | 「以下活动已归档，但宣传材料尚未提交——请补充材料完成归档。」 | 删 | 与 547 的「N 个活动待补材料」徽章重复，删句保留徽章 | 同屏同一信息说两遍 | P3 |
| C-05 | 全站下拉·空态 | `docs/src/components/ui/custom-select.js:109-115,181-190` | 仅「搜索无匹配」时渲染「无匹配项」；`select` 本身 0 选项时菜单全空 | 改 | `_openMenu` 在 `sel.options.length === 0` 时渲染 `.cs-empty`「无可选项」 | 空态缺口，用户会以为没加载出来 | P3 |
| C-06 | 全站下拉·禁用 | `docs/src/components/ui/custom-select.js:298-307` | 只有点击时 `if (sel.disabled) return`；trigger 不 disabled、无 aria-disabled、无灰化样式 | 改 | 同步 `trigger.disabled = sel.disabled`，补 `.cs-trigger:disabled` 样式，并监听 `disabled` 属性变化 | 禁用状态在界面上完全看不出来 | P2 |
| C-07 | 全站下拉·主题色 | `docs/src/styles.css:769-787,2690-2696` | 展开边框与 chevron 固定 `var(--party-gold)`；聚焦也固定金 | 改 | 若设计系统允许，改 `var(--app-accent)`；若必须党徽金，写入设计例外 | 用户改主题色后，选中项变了、展开框仍金 | P2 |
| C-08 | 全站下拉·分组禁用 | `docs/src/components/ui/custom-select.js:132-144` | `optgroup.disabled` 未传递，分组标题与子项仍可选/可点 | 立项 | 读取 `node.disabled`，给子项加 `is-disabled`，分组标题加灰态 | 少见但状态不一致 | P3 |

---

## 三、下拉外观缺口（单列）

审查对象：`docs/src/components/ui/custom-select.js` + `docs/src/styles.css` 的 `.cs-*` 段。

### 3.1 触发器

| 选择器 | 现状 | 应加规则 |
|---|---|---|
| `.cs-trigger.input-flat` (`styles.css:725-733`) | padding 10px、line-height 1rem 固定；大字号下被 `html.font-size-large .input-flat` 提到 17px | `html.font-size-large .cs-trigger.input-flat { line-height: 1.35; min-height: 44px; }`，高度随字号走，不能继续钉 38px |
| `.cs-trigger:focus / :focus-visible` (`2690-2696`) | 只把边框改 `--party-gold`；无 outline（符合输入族规范） | 聚焦边框改 `var(--app-accent)`，或明确「焦点固定党徽金」为设计例外 |
| `.cs-select.is-open .cs-trigger` (`769-771`) | `border-color: var(--party-gold)` | `var(--app-accent)`；`--app-accent` 未注入时回落 `--party-gold` |
| `.cs-trigger` 禁用态 | 无 `:disabled` / `[aria-disabled]` 样式，JS 只在点击时 return | `.cs-trigger:disabled { background: var(--neutral-100); color: var(--neutral-400); cursor: not-allowed; }` |

### 3.2 菜单与选项

| 选择器 | 现状 | 应加规则 |
|---|---|---|
| `.cs-menu` (`788-801`) | `background: var(--neutral-0)`、`border: var(--neutral-200)`、`box-shadow: var(--shadow-dropdown)` | 已跟随深色变量，无需改；建议 `z-index` 与 header 层级做一次实测 |
| `.cs-option` (`830-838`) | `font-size: 0.75rem` 固定；无大字号覆盖 | `html.font-size-large .cs-option { font-size: 1rem; padding: 10px 12px; }` |
| `.cs-option.is-selected` (`842-846`) | `background: var(--app-accent-bg)`；`color: var(--app-accent-text)` | 深色下 `--app-accent-text` 仍是深字（`accentButtonColors` 对亮色主题返回 `#1F2937`），必须补 `html.theme-dark .cs-option.is-selected` 覆盖为 `var(--neutral-900)` 或 `color-mix(in srgb, var(--app-accent) 55%, #fff)` |
| `.cs-option.is-disabled` (`847-850`) | `color: var(--neutral-300)` | 深色下 `#475569` 对 `#0F172A` 约 2.1:1，建议改 `var(--neutral-500)` 并加 `opacity: .7` |
| `.cs-group-label` (`804-816`) | 11px 固定；`--neutral-400` | 已跟随深色；大字号下需同步到 13–14px，避免分组标题比选项还小 |
| `.cs-search` (`1050-1062`) | `background: var(--neutral-0)`、sticky | 已跟随深色；大字号下搜索框高度需与选项行高一致 |
| `.cs-search-input` (`1067-1075`) | `font-size: 0.75rem` 固定 | `html.font-size-large .cs-search-input { font-size: 1rem; }` |
| `.cs-empty` (`1079-1083`) | `font-size: 0.75rem` 固定 | `html.font-size-large .cs-empty { font-size: 1rem; }`；并补「0 选项」空态（C-05） |

### 3.3 结论

- **深色**：变量体系基本跟随，唯一硬伤是选中项文字仍是深色（A-10，P1）。
- **大字号**：完全没有跟随，属于整块遗漏（B-21，P1 级体验）；不是单个选择器问题，需要在 `html.font-size-large` 下补一组 `.cs-*` 规则。
- **主题色**：选中项跟随，展开边框/chevron 固定党徽金（C-07）；需要支书裁定「焦点金」是否属于设计例外。

---

## 四、首屏密度补充证据

1. **首页**：`index.html:37-127`，hero（41-45）+ 统计（46）+ 通知（47-53）+ 近期活动/工作组进展双卡（54-119）+ 活动风采（121-127）。首屏可见 9 个块；`近期活动` 卡头 56-79 行同时有视图切换、两个链接。
2. **工作台概况**：`work-overview.js:489-519`，`metric-band` + `条线` + `待我处理` 三段；支书台再挂 `周期归档待审核`（`secretary/overview-tab.js:97-109`），共 4 卡。
3. **工作台页签**：`secretary-workspace.js` 12 个、`visitor-workspace.js` 11 个、`org-workspace.js` 10 个、`leader-workspace.js` 10 个；均已超过首屏一屏可扫读的数量。
4. **人员档案**：`person-entry.js:253-341`，4 个分区 + 1 个折叠区；`258`、`276`、`289` 三处解释小字夹在 4 行事实中间。
5. **纪检考勤**：`disc/attendance-tab.js:860-882` 一张卡内 4 层说明，下面才是录入表单（883）。

---

## 五、共识 5 条

1. **页头副标题一律删。** 首页 hero 的「组织生活与工作台账」、六台页头的职责罗列、成员台欢迎语后半句，都是标题的复述；删掉不减少任何能力。
2. **解释系统内部机制的句子默认删。** 「落档」「口径」「只读」「自动同步」「不写 mockDB」「种子持久」「换壳工作单」这些词不是用户语言；用户只需要看到状态和下一步动作。
3. **不可改区块只保留「字段名 + 值」。** 人员档案的阶段起始日、档案编号、留痕来源都是只读事实；不需要在每一行下面再加一句「系统随阶段变更落档，本页只读」。
4. **同一任务只保留一个动词入口。** 首页「工作台→ / 完整日历→」并列、概况「待我处理」与「待办」并存、成员档案三处编辑入口，都是同一任务换文案；应保留主入口、其余降为下钻。
5. **下拉外观必须完整跟随三档设置。** 大字号、深色、主题色是同一个「外观」承诺；不能出现触发器 17px、菜单 12px，或深色下选中项深字叠深底。

## 六、分歧 3 条

1. **「条线」是否改成「工作分工」。** 一方认为「条线」是党建/组织管理既有术语，改了会丢专业感；另一方认为成员台用户看不懂。建议支书拍板：管理台保留「条线」，成员台用「我的分工」。在拍板前，本报告按「改」记录。
2. **「只读」是否一律删。** 一方主张所有「只读」小字都删（详情页本身没有写入口）；另一方认为党委查看支部、党委只读视图这类**权限边界**页面，保留一个「只读」徽章有安全提示价值。建议：普通详情页删，跨角色只读页保留徽章。
3. **下拉展开/聚焦边框是否必须跟随主题色。** 设计系统 §4.3 规定输入族聚焦「边框变金」，而外观设置又承诺主题色跟随；两者在 `.cs-trigger` 上冲突。建议明确：焦点金是设计例外，展开态边框与选中态跟随主题色。

---

## 七、建议修复顺序

1. **第一批（P1 文案，半天）**：A-01 至 A-09，纯删改字符串，零逻辑风险。
2. **第二批（P1 下拉）**：A-10 + B-21，补 `html.theme-dark` 与 `html.font-size-large` 两组 `.cs-*` 规则。
3. **第三批（P2 结构）**：B-01 至 B-04，首页与概况收敛；需要支书确认首屏保留哪三块。
4. **第四批（P2/P3 长尾）**：其余组件说明文字与空态，按屏幕分批删。


---

## 原文件：2026-10/UI_REDUNDANCY_AUDIT_R2.md

# 第二轮前端脏乱繁审查：注释型冗余（此地无银）

> 范围：`docs/*.html`、`docs/workspace/*.html`、`docs/src/entries/**`、`docs/src/components/**`。
> 方法：先排除上一轮已修项（逐条回读代码确认已落地），再按七类「注释」形态逐屏扫描；每条均给出可直接定位的 `文件:行号` 与同屏重复证据。
> 约束：只读审查，未改动任何产品代码；本文件仅落 `.ctx/logs/archive/2026-10/`。
> 规模：**48 条新发现**，其中「此地无银」类 **41 条**，P1 **10 条**。

---

## 〇、与上一轮的关系（先说清楚，避免重复）

已在代码中确认落地的上一轮 P1：

| 上一轮项 | 现状 |
|---|---|
| A-01 首页 hero 副标题 | `docs/index.html:40-43` 已只剩党徽 + 标题 |
| A-02 六台页头副标题 | `docs/workspace/*.html:34-39` 页头只剩标题 + 返回主页 |
| A-03 人员档案「仅新增时采集 / 系统随阶段变更落档」 | `person-entry.js:276,289` 已删 |
| A-04 进入当前阶段 → 阶段起始日 | `person-entry.js:281` 已改 |
| A-05 逾期（全口径） | `work-overview.js:130` 已改「逾期」 |
| A-06 条线 / 在办 / 最近卡点 | 列头已改「工作分工 / 在办 / 待处理」（`work-overview.js:53-57`） |
| A-07 名册 70 字说明 | `roster-tab.js:152` 已删 |
| A-08 今天进展整段 | `today-tab.js:511` 已压成一句 |
| A-09 纪检考勤四层口径 | `disc/attendance-tab.js:872` 已压成「录入即确认 ＋ 帮助深链」 |
| A-10 / B-21 / C-05 / C-06 下拉 | `styles.css:856-885`、`custom-select.js:41-47,136-160,172` 均已落地 |

本轮**不再**把上述位置计入新发现；只在新章节「上一轮已修项的残留」里追同款句式。

---

## 一、本轮判据

> **删掉这句话，用户是否仍能完成动作？**
> 能 ⇒ 判「删」；不能，且这句话本身承载动作 ⇒ 判「改」为按钮 / 短标签 / 徽章；属于结构性问题 ⇒ 判「立项」。

本轮额外收紧一条，专门针对支书点名的「此地无银」：

> **界面已经表达过的事实，再用一句话解释一遍，即为「此地无银」。**
> 典型句式：标题说「系统汇总」，正文再说「由系统汇总」；按钮写「归档」，旁边再解释「点击即可归档」；页签写「只读」，导语再说「本页只读」；帮助页写「原文（原为…界面只留一行摘要）」。

七类形态编号：① `title/aria-label` 解释；② `placeholder` 说明句；③ `<details><summary>` 折叠口径；④ 卡片导语 / 空态；⑤ 「说明 / 规则 / 口径 / 提示」小标题；⑥ 同义重复；⑦ 帮助页重复。

---

## 二、逐条发现（48 条）

| 编号 | 屏幕 | 文件:行号 | 现文案或结构 | 注释形态 | 判据 | 建议 | 证据 | 级别 |
|---|---|---|---|---|---|---|---|---|
| R2-01 | 今天（默认页签） | `docs/src/entries/tabs/today/today-tab.js:510-511` | 标题「本学期组员进展（**系统汇总**）」＋正文「本学期进展**由系统汇总**。」 | ⑥ 同义重复 · **此地无银** | 删 | 删 511 整行；标题已说清 | 同卡标题与正文逐字同义；正文不提供任何动作 | P1 |
| R2-02 | 组织台·考察 | `docs/src/entries/tabs/org/inspection-tab.js:73,86,95` | 同一条「仅制度 / 议程 / 事项明确要求时录入…提交后由纪检确认」出现在表单下、列表上；95 行打回区再解释一次「纪检复核」 | ④ 卡片导语 · **此地无银** | 删 | 只保留 86 行一句；73 删；95 只留「请重新确认」 | 73 与 86 近乎逐字重复；95 第三次解释纪检复核流 | P1 |
| R2-03 | 组长台·考察 | `docs/src/entries/tabs/leader/inspection-tab.js:146` | 「…活动来源仅列本组党小组会与本人组织的活动（其余归该活动组织者上传，组长为监督位）；明细仅显示本组活动的考察记录。专班考察按专班负责人位上传（本页保留专班来源，也可从组织台「考察上传」办理）。」 | ④ 卡片导语 · **此地无银** | 改 | 压成「仅本组活动」＋帮助深链；来源边界移 help | 108 字解释「哪些数据进本页」，列表本身已体现 | P1 |
| R2-04 | 组长台·考勤 | `docs/src/entries/tabs/leader/attendance-tab.js:189` | 「纪检核实后打回…（修改痕迹留存）；缺勤 / 请假仍会回到纪检复核队列。请假分事假 / 病假两档（事假须提前 1 天申请、病假可事后补——时效提示，不作校验），档别由纪检复核时认定」 | ④ 卡片导语 · **此地无银** | 删 | 只留「纪检打回，请重新确认」；假别规则移 help | 102 字，用户唯一动作是下拉选状态 + 确认 | P1 |
| R2-05 | 支书台·党小组 | `docs/src/entries/tabs/secretary/group-progress-tab.js:378,381` | 标题「跨组进展（**只读知情**）」＋紧随的小字「**只读知情**：组员汇报 / 复盘状态 / 活动与考勤。」 | ⑥ 同义重复 · **此地无银** | 删 | 删 381；标题已含「只读知情」 | 两行相邻、同一措辞，381 不增加任何信息 | P1 |
| R2-06 | 支书台·通知发布 | `docs/src/entries/tabs/secretary/notification-tab.js:65` | 「党委视角（**只读**）：本页仅供**只读查看**，**不可**发布/编辑/删除通知（**写操作按角色权限拒绝**）。」 | ④ 卡片导语 · **此地无银** | 删 | 整段删，改为空态「当前身份不可发布通知」＋返回入口 | 同一句里「只读」3 次；功能入口本身已全部隐藏 | P1 |
| R2-07 | 纪检台·补课 | `docs/src/entries/tabs/disc/makeup-tab.js:94,96-97` | 94 行「补课范围按会议类型分：仅支部党员大会与党课须 7 日内补课」；96-97 折叠区再说一遍「支委会与主题党日均不补课…补课记录随考勤自动归档…归档不靠重复劳动」 | ③ 折叠口径 · **此地无银** | 删 | 删 96-97；94 压成「仅支部大会 / 党课需 7 日内补课」＋help | 同一张卡上下两层同一规则；折叠区还带「归档不靠重复劳动」的口号 | P1 |
| R2-08 | 组织台·人才库 | `docs/src/entries/tabs/org/talent-tab.js:240` | 「† 口径：本支部在册成员（全量列出，不按发展阶段筛）；**发展阶段变更的写入位＝个人总表**（点姓名或提示行直达）。」 | ⑤ 小标题说明 · **此地无银** | 删 | 删整行；把「点姓名直达」交给行本身（姓名已是链接） | 一行 50 字、不可点、无动作；「口径 / 写入位」均为内部词 | P1 |
| R2-09 | 支委会会议页 | `docs/src/components/governance/vote-summary-panel.js:65,69`（同款另见 `workforce-panel.js:110,114,158`、`todo-tab.js:1257`、`group-progress-tab.js:678`、`calendar-tab.js:442`） | 69 行整行：「应到＝有表决权党员（预备党员无表决权）；考勤的「应到」为正式＋预备党员，两者口径不同」 | ① title/正文解释 · **此地无银** | 删 | 删 69 整行；若必须保留，压成表头徽章「应到（有表决权）」并只在 help 解释差异 | 6 处同款解释；用户看的是「应到 N」，不需要统计口径课 | P1 |
| R2-10 | 换组织向导·⑤ | `docs/src/components/governance/org-setup-wizard.js:842,850` | 「计算规则：`docs/src/core/domain/policy-defaults.js attendance.roster`（换数据后回本页复查读数）」＋「`cd server && npm test`（node --test）确认全绿再交付」 | ⑤ 小标题说明 · **此地无银** | 删 | 删文件路径与命令；保留「应到 N 人」读数；验证命令移工程文档 | 产品界面直接暴露源码路径与 npm 命令，支书无法据此完成任何业务动作 | P1 |
| R2-11 | 组织台·成员名册 | `docs/src/entries/tabs/org/roster-tab.js:153` | 摘要行 `title=`「在册＝本支部在册成员（**branchId 非空**）；党员＝应到口径的在册党员；待办＝待支书确认的成员事项」 | ① title 解释 · **此地无银** | 改 | 删 title；三个数改为「在册 42 · 党员 38 · 待确认 2」 | 用数据库字段 `branchId` 向用户解释「在册」；三个词本身已是用户语言 | P2 |
| R2-12 | 组织台·成员名册 | `docs/src/entries/tabs/org/roster-tab.js:160,170` | 160「支部应到 38 人＝在册党员 39 − 滞留剔除 1」；170「确认或退回在支书「待办」页处理」 | ⑤ 小标题说明 · **此地无银** | 改 | 160 只留「应到 38」；170 改成按钮「去待办确认」 | 公式把减法讲给用户听；170 是指路句却不可点 | P2 |
| R2-13 | 组织台·成员名册 | `docs/src/entries/tabs/org/roster-tab.js:176`（同款 `:498`） | 「移出即登记流出：名册移出、账号停用，原考勤与考察历史保留；流出台账与撤销见「成员流动」（2026-09-28 拆出的独立 tab）。」 | ④ 卡片导语 · **此地无银** | 删 | 删 176；操作后果压进「移出」确认弹窗一行；删「2026-09-28 拆出」版本注记 | 60 字常驻列表下方；与 498 弹窗同义；括号内是迭代史 | P2 |
| R2-14 | 组织台·考察详情 | `docs/src/entries/tabs/org/inspection-tab.js:211` | 「流程：专班负责人/组织委员上传 → 纪检委员确认 → 录入考察总表」 | ⑥ 同义重复 | 删 | 删；86 行已有同一句 | 详情面板每展开一次就重复一次主卡导语 | P2 |
| R2-15 | 组织台·成员流动 | `docs/src/entries/tabs/org/member-flow-tab.js:82,401`（同款 `roster-tab.js:176`） | 82「成员流入 / 流出登记与对账台账。登记即生效，撤销留痕。在册成员与档案状态以成员档案为准。」；401「登记即生效：名册移出、账号停用，原考勤与考察历史保留」 | ④ 卡片导语 · **此地无银** | 改 | 82 只留标题「成员流动」；401 压成「移出后账号停用，历史保留」 | 页头三句、弹窗再三句，同一后果讲两遍 | P2 |
| R2-16 | 组织台·成员流动 | `docs/src/entries/tabs/org/member-flow-tab.js:130` | 「流入 / 流出登记仅限组织委员与支书/副支书；此处只读查看台账」 | ④ 卡片导语 · **此地无银** | 改 | 改徽章「只读」；权限名单移 help | 角色权限由页面按钮显隐已表达；「此处只读查看台账」是自述 | P2 |
| R2-17 | 组织台·人才库 | `docs/src/entries/tabs/org/talent-tab.js:119,228` | 119「参与＝出勤 / 已补（线上参会只免补课、不计入出席，故不计入）；请假 / 缺勤不计。」；228 `title=`「统计范围…与「成员名册」同口径」 | ⑤ + ① · **此地无银** | 删 | 119 删括号解释；228 删 title | 把统计算法写在表头下；title 解释「统计范围」但数字本身已可读 | P2 |
| R2-18 | 组长台·复盘 | `docs/src/entries/tabs/leader/review-tab.js:133` | 「复盘由活动组织者 / 深度参与者提交（入口：成员端「我的复盘」）；本区只读。见帮助 · 活动复盘」 | ④ 卡片导语 · **此地无银** | 删 | 只留「见帮助 · 活动复盘」；「谁提交 / 本区只读」删 | 标题「本组活动复盘状态」+ 空表已说明；入口说明与 help 重复 | P2 |
| R2-19 | 支书台·党小组 | `docs/src/entries/tabs/secretary/group-progress-tab.js:610,250` | 610 与 R2-18 逐字同款；250「组长 / 副组长由成员档案派生；行内「设 / 改」任命或撤销」 | ⑥ 同义重复 | 删 | 610 删前半；250 只留 help 链接 | 同一句话复制到两个工作台；250 解释的「设 / 改」按钮就在行内 | P2 |
| R2-20 | 支书台·党小组 | `docs/src/entries/tabs/secretary/group-progress-tab.js:443,689` | 443「支书不代组长答复；对待答复行可「请组长关注」——请求直达组长「我的处置」，不落答复」；689「近期活动按日期降序，共 N 场，仅示最近 4 场」 | ④ 卡片导语 · **此地无银** | 删 | 443 删「不落答复」与路由解释；689 删排序/截断说明 | 前者解释内部路由，后者解释排序实现；都不影响动作 | P2 |
| R2-21 | 支书台·赋权 | `docs/src/entries/tabs/secretary/assign-tab.js:108,121,134` | 108「选本支部在册成员 → 选身份 → 保存，可改派、可撤销。」；121/134 两张卡各写一遍「给…赋项目角色（组织者 / 深度参与者）」 | ④ + ⑥ | 删 | 删 108；121/134 保留一张卡的一句，另一张删 | 表单步骤由字段顺序自明；两张卡标题已写「项目赋权」 | P2 |
| R2-22 | 支书台·赋权 | `docs/src/entries/tabs/secretary/assign-tab.js:618` | 「支书 / 副支书身份由党委配置，不在本表」 | ⑤ 小标题说明 · **此地无银** | 改 | 改徽章「党委配置」贴在单选组右侧；删整句 | 本表确实没有这两个选项，再声明一次只是解释「为什么没有」 | P2 |
| R2-23 | 支书台·通知发布 | `docs/src/entries/tabs/secretary/notification-tab.js:99,113` | 99「收件人（可多选）——站内信仅你与收件人可见，不进支部公告。」；113「关联后…线上参会按制度记「请假」、不计入出席、只免补课。」 | ④ 卡片导语 · **此地无银** | 改 | 99 隐私说明改小徽章「仅双方可见」；113 移 help | 两条都是规则解释，字段 label 已表达用途 | P2 |
| R2-24 | 通知详情 | `docs/src/entries/pages/notice-entry.js:149` | 「申诉「能，线上参加」后：本场考勤记请假、不计入出席、不补课（纪检委员确认时以实际记录为准）。不申报或不能线上参会的，按实际考勤记录判：请假未参会、未请假缺席均须补课。」 | ④ 卡片导语 · **此地无银** | 删 | 删整段；选项文案已写「能，线上参加」；细则移 `help#card-copy-attendance-record` | 两分支、80 字，用户动作只是选一个下拉值；同文在 notification:113 与 help:692 第三次出现 | P2 |
| R2-25 | 纪检台·考勤总表 | `docs/src/entries/tabs/disc/attendance-tab.js:203` | 「按活动或成员查阅同一份考勤事实；总表用于明细、筛选与导出。」 | ④ 卡片导语 · **此地无银** | 删 | 删；筛选器与导出按钮已表达能力 | 解释「这个总表是干嘛的」，表格自身已说明 | P2 |
| R2-26 | 支书台·待办 | `docs/src/entries/tabs/secretary/todo-tab.js:773` | 折叠标题「查看明细（**安全解除 / 保留标注域名**）」 | ③ 折叠口径 · **此地无银** | 改 | 改「查看明细」；两组标签用「自动解除 / 保留标注」 | 「安全解除」「域名」是工程/数据词，用户不知道指什么 | P2 |
| R2-27 | 支书台·待办 | `docs/src/entries/tabs/secretary/todo-tab.js:680,722,787` | 680「确认＝作废出列（留痕、可追溯）；驳回＝回到原状」；722「组织委员发起的变更须支书确认后生效…」；787 行内回退文案「滞留：组织关系保留、应到剔除、通知照发」 | ④ 卡片导语 · **此地无银** | 删 | 680/722 各压成一句后果；787 删，空备注显示「—」 | 都是「按钮点下去会怎样」的说明书；787 在每一行重复一条制度 | P2 |
| R2-28 | 支书台·活动管理 | `docs/src/entries/tabs/secretary/calendar-tab.js:1670` | 空态「当前没有待上会的事项——专班报送 / 归口支委会的意见反馈 / 制度草案 / 待报送党员大会表决的制度 / 待推荐的发展对象 / 品牌认定提案，出现后会归集到这里。」 | ④ 空态 · **此地无银** | 改 | 改「暂无可上会事项」；六类来源删或移 help | 空态应是「一句话 + 可选动作」，这里列了 6 个来源 | P2 |
| R2-29 | 支书台·活动管理 | `docs/src/entries/tabs/secretary/calendar-tab.js:932,944,953,963` | 「名单按现时在校/滞留自动剔除滞留支委；创建时固化快照」与「人数按现时…剔除滞留成员，创建时锁定名单」；「无记名…不记录个人选项」出现两次 | ⑥ 同义重复 | 删 | 相邻两段各留一句；无记名只在表决区出现一次 | 同一表单内同义句成对出现，属复制粘贴 | P2 |
| R2-30 | 宣传台·档案归档 | `docs/src/entries/tabs/prop/archive-tab.js:120,132` | 折叠标题「归档模板与材料标准」＋副标「下载 / **口径说明**」；正文再写「材料标准…与归档**口径**见帮助」 | ③ 折叠口径 · **此地无银** | 改 | 副标改「下载」；正文只留 help 链接 | 折叠标题、副标、正文三层都在说「这里有说明」 | P2 |
| R2-31 | 宣传台·档案归档 | `docs/src/entries/tabs/prop/archive-tab.js:473,519,549` | 473「与「工作概况 · 待归档活动」**同判据**…」；519「定稿即成为可归档的宣传成稿，退回则回到初稿状态…」；549 与 547 徽章重复 | ④ + ⑥ · **此地无银** | 删 | 473 删「同判据」整句；519 压成「定稿 / 退回」按钮语义；549 删 | 473 是给维护者看的一致性说明；549 同屏同一信息说两遍 | P2 |
| R2-32 | 宣传台·档案归档 | `docs/src/entries/tabs/prop/archive-tab.js:581,612,1235` | 581 `title=`「「标记已发送」用于材料已通过微信/对外发出的留痕；需先上传材料后才可标记」＋可见句「上传材料后可标记外发」；612 `title=`「材料如已通过微信/对外发出，点击标记已外发」；1235 空态 30 字 | ① + ④ · **此地无银** | 改 | 581/612 删 title；空态改「暂无照片」+「上传照片」按钮 | 按钮文案已写「标记已发送（微信/对外）」，tooltip 再解释一次；空态教用户点哪里 | P2 |
| R2-33 | 活动详情 | `docs/src/entries/pages/activity-entry.js:476,481,757` | 476「报名已关闭（本场组织者手动关闭）——不再接受新的报名；已报名者可自行取消。」；481「报名管理：关闭后成员不能再新报（已报名者仍可自行取消）」；757「按制度、议程或具体事项要求办理，不作为所有专班的默认结束条件。」 | ④ 卡片导语 · **此地无银** | 改 | 476/481 合成一个状态徽章「报名已关闭」；757 删 | 481 解释的后果 476 已说；757 是否定式内部约定 | P2 |
| R2-34 | 活动材料页 | `docs/src/entries/pages/activity-materials-entry.js:176,250` | 同一句「提交归档后，活动移出工作区，仍可查阅和补交材料；并级联完成本场未完成任务。」在页面与确认弹窗各一次 | ⑥ 同义重复 | 删 | 两处都删；保留「已归档 / 仍可补交」徽章 | 逐字复制两次；「级联完成」是内部机制 | P2 |
| R2-35 | 成员档案 | `docs/src/entries/pages/person-entry.js:247` | `title=`「这是你自己的档案（**无 ?id= 即本人**）」 | ① title 解释 · **此地无银** | 删 | 删 title；徽章「本人」已足够 | 用 URL 参数向用户解释身份判定 | P2 |
| R2-36 | 成员档案 | `docs/src/entries/pages/person-entry.js:325,331,332` | 折叠标题「系统说明 · 档案编号即学号」；正文「变更留痕由确认链追加，不可编辑；阶段起始日随阶段变更**同笔落档**。」＋「角色与所属支部为**治理字段**，不在本页修改。」 | ③ 折叠口径 · **此地无银** | 删 | 折叠区只留「档案编号 + 值」；331/332 删 | 上一轮删了「系统随阶段变更落档」，331 换了两个字又写一遍 | P2 |
| R2-37 | 成员档案编辑模态 | `docs/src/components/governance/person-edit-modal.js:165,233,244,260` | 「成员自我描述（问卷字段）——本人可填自己的，支委层可代录；留空即不填。」「组织委员维护的成员档案属性，保存后即时写入档案。」「提交后由支书确认才生效，确认前保持现值…」「治理字段（角色 / 所属支部），不在本处修改」 | ④ 卡片导语 · **此地无银** | 删 | 四段组说明全删；组标题「立即生效 / 报支书确认」已表达 | 每个 group 标题后都跟一段「这个组是什么」；模态被解释文字撑高 | P2 |
| R2-38 | 工作组成员编辑 | `docs/src/components/governance/workgroup-member-editor.js:59,68,87,102,111` | 「工作组成员身份本身不会授予系统权限…」「报名关系独立记录，不属于工作组角色…」「组织者与深度参与者是工作组分工；操作授权单独选择。」「新成员初始不带操作授权…」「当前为只读视图。」 | ④ 卡片导语 · **此地无银** | 删 | 删 59/68/87/102；111 改徽章「只读」 | 上一轮 B-09 已列，代码未改；同一套内部模型解释 5 次 | P2 |
| R2-39 | 报名面板 | `docs/src/components/governance/signup-panel.js:90` | 「此选择用于组织者/深度参与者的应到名单；普通参与者通过报名默认按线下参加计。」 | ④ 卡片导语 · **此地无银** | 删 | 删；默认值已体现在选项 | 上一轮 B-08 已列，代码未改 | P2 |
| R2-40 | 换组织向导 | `docs/src/components/governance/org-setup-wizard.js:818,820,824,541,790` | 「本步只读：仓库文件内容不在此在线修改，出「工作单」指引人工替换」「= 换壳时需要人工改的仓库文件」「检查项（应到名单 / ?reset=1 / npm test）」「记录变更来源（`config-copied`）」「部署期/换壳期…（M2）」 | ⑤ 小标题说明 · **此地无银** | 删 | 只保留「生成工作单」按钮；工程词全部移工程文档 | 产品页出现仓库文件、代码 token、批次代号 | P2 |
| R2-41 | 支委会会议页 | `docs/src/entries/pages/party-committee-meeting-entry.js:259,278` | 259「默认支委层，可扩大到党小组组长（代组长）。」＋下方勾选框；278「本场参会范围只读；你在本场按应到名单表态。」 | ⑥ 同义重复 · **此地无银** | 删 | 259 删；278 只留「按应到名单表态」 | 勾选框文案已写「扩大为支委扩大会」；278 解释的「只读」由无按钮可见 | P2 |
| R2-42 | 支委会会议页 | `docs/src/entries/pages/party-committee-meeting-entry.js:394,453,511` | 394「汇总本场表态；截止后进入留存。」；453「留存＝议程结果＋表态记录。」；511「线上与线下同等效力；记录即终局。」 | ⑤ 小标题说明 · **此地无银** | 改 | 394/453 删；511 压成徽章「线上＝线下效力」，细则入 help | 三句都在给页面分区下定义，不是动作 | P2 |
| R2-43 | 设置·活动批准门 | `docs/src/entries/pages/settings-entry.js:1115,1120` | 卡片导语 90 字（默认关闭…开启后写入即落待批…档位可定…）＋字段下第二段 70 字（制度默认＝关闭；出处：母本…当前…） | ④ 卡片导语 · **此地无银** | 改 | 导语压成一句「开启后活动须批准才能推进」；出处与当前值压成一行状态 | 同一张卡两层解释，首屏 160 字；用户只需选档位 + 保存 | P2 |
| R2-44 | 设置·周期归档 | `docs/src/entries/pages/settings-entry.js:1142,1148,1282` | 1142「决定周期性工作按周还是按自然月形成归档期次。规则版本 N；调整只影响之后…」；1148「默认按周；当前规则由支书 / 副支书维护。」；1282「制度硬要求类型；单场活动仍只能加不能减。」 | ⑤ 小标题说明 · **此地无银** | 删 | 1148、1282 删；1142 只留「调整只影响之后的期次」 | 三处都是「这个参数是什么」；选项与勾选框已表达 | P2 |
| R2-45 | 帮助页·考勤/补课卡 | `docs/help.html:692,704` | 「**原文（原为纪检台「考勤管理」会议考勤卡的说明段与空态，2026-09-25 起界面只留一行摘要 ＋ 本锚点深链）：**〔上传位〕…」；704 同款 | ⑦ 帮助页重复 · **此地无银** | 删 | 删「原文（原为…）」元叙述，直接写现行规则 | 帮助页向读者解释「这段是从界面搬来的 / 我们哪天改的」，与用户任务无关 | P2 |
| R2-46 | 帮助页 | `docs/help.html:248,360,430` | 副标题「GSM1921-SOP · 系统说明书」；「这一章讲…逐台 tab 详表在第 2 章…」；「各工作台逐台列出…这里不重复展开」 | ⑦ 帮助页重复 · **此地无银** | 删 | 248 删；360/430 的「本章导读」压成目录本身 | 帮助页在解释「这份帮助怎么读」，而不是帮用户做事 | P3 |
| R2-47 | 静态页 | `docs/archive.html:31`、`feedback.html:35`、`search.html:35`、`wizard.html:35`、`login.html:106,128` | 「已完成的工作将归档于此，便于回溯与总结。」「开源讨论 · 集思广益」「系统迭代资料 / 党支部文档 / 外部链接 / 常用工具」「30 分钟跑起来：…」「首次登录会自动建立账号…」「仅本地开发使用」 | ④ 卡片导语 | 删 | archive/feedback/wizard 直接删副标；login 压成一句；开发登录生产隐藏 | 均为标题复述或工程口径，不承载动作 | P3 |
| R2-48 | 成员台 | `docs/src/entries/workspace/ws-visitor-entry.js:43` | 「欢迎回来，某某 · **支部动态与个人成长一览**」 | ④ 卡片导语 | 删 | 删「· 支部动态与个人成长一览」 | 与上一轮 A-02 页头副标题同款；上一轮只修了六台 HTML | P2 |

> 说明：为控制篇幅，上表把同一屏、同一句式的多个行号合并为一条；每条「证据」列均给出同屏重复位置。未单列的弱项（如 `status-badge.js:24` 的 `aria-label="状态：…，点击修改"`）归入 P3 长尾，不占编号。

---

## 三、首屏密度：本轮新增 / 遗漏的「字少不可改却占大卡」

| 屏幕 | 文件:行号 | 占位形态 | 为什么算「不可改却占版面」 | 替换方案 |
|---|---|---|---|---|
| 组织台·人才库 | `talent-tab.js:240` | 整行 50 字脚注 | 不承载动作，也不随数据变化；却独占表格上方一行 | 删；把「点姓名直达」做成姓名 hover 提示 |
| 支委会会议页 | `vote-summary-panel.js:69` | 整行 40 字口径 | 每次开会都出现，内容恒定 | 删；差异写进 `help#card-copy-pcm-scope` |
| 组织台·考察 | `inspection-tab.js:73,86,95` | 三层同文 | 同一规则 3 次占首屏，表单被推低 | 只留 86 行，其余删 |
| 组织台·成员流动 | `member-flow-tab.js:82` | 页头三句 | 标题 + 台账 + 规则 + 权威源，四件事挤一行 | 只留标题；规则入 help |
| 组长台·考察 | `leader/inspection-tab.js:146` | 108 字段落 | 首屏 1/5 高度用于解释「哪些数据进本页」 | 压成「仅本组活动」+ help |
| 支书台·通知发布 | `notification-tab.js:65` | 整段只读声明 | 首屏无表单，先读一段「你不能做什么」 | 改空态 + 返回按钮 |
| 设置·活动批准门 | `settings-entry.js:1115,1120` | 160 字两层 | 首屏 2 段解释夹 1 个下拉 1 个按钮 | 导语 20 字 + 状态行 1 行 |
| 纪检台·补课 | `makeup-tab.js:94,96-97` | 一行 + 折叠 80 字 | 首屏规则讲两遍 | 一行 15 字 + help |
| 今天（默认页签） | `today-tab.js:510-511` | 标题 + 同义正文 | 首屏第一张提醒卡，正文是标题回声 | 删正文，留事实行 |
| 帮助页 | `help.html:296,314` | 单表格单元 100+ 字；表下 200 字 note | 首屏表格被一段长文撑破 | 表格单元改 3 条短 bullet；note 拆成折叠 |
| 首页 | `index.html:61,70-75` | 两个同目的地入口 | 「工作台 →」与「完整日历 →」占同一行 | 删「工作台 →」 |
| 党委台·支部目录 | `branches-tab.js:64` | 同一行两个同 URL 链接 | 「姓名」与「查看档案」指向同一档案页 | 只留姓名链接 |

---

## 四、不可理解 label（业务上仍像内部术语）

| 标签 / 文案 | 位置 | 用户看到的是什么 | 建议 |
|---|---|---|---|
| 材料闭环 | `activity-entry.js:451`、`todo-tab.js:227,241` | 不知道是「上传材料」还是「结束归档」 | 材料与归档 |
| 卡点 | `leader/members-tab.js:190,196,197`；`help.html:1270` 等 | 项目黑话，成员不懂 | 待处理 / 阻塞 |
| 口径 | `talent-tab.js:240`、`makeup-tab.js:96`、`archive-tab.js:120,132`、`vote-summary-panel.js:69` | 统计内部词 | 规则 / 说明 |
| 落档 | `person-entry.js:331` | 档案系统内部动词 | 写入档案（或删句） |
| 赋权 / 本位 / 常设赋权 | `assign-tab.js:120,121,476` | 实际是「项目角色 / 支委身份」 | 项目角色 / 支委身份 |
| 只读知情 | `group-progress-tab.js:378`、`group-progress-tab.js:406` | 内部命名，不是用户动作 | 只读 / 跨组查看 |
| 治理字段 | `person-entry.js:332`、`person-edit-modal.js:260` | 不知道哪些字段、为什么不能改 | 角色与支部（不可改） |
| 安全解除 / 保留标注域名 | `todo-tab.js:773` | 数据迁移黑话 | 自动解除 / 保留标注 |
| 换壳工作单 / 种子 / 换数据 | `org-setup-wizard.js:475,818,820,824` | 工程实施词 | 迁移清单（仅管理员） |
| 在办 | `work-overview.js:55,132,464` | 与「待办」边界不清 | 进行中 |
| 期次 | `thought-report-tab.js:72`、`thought-report-entry.js` | 用户理解为「第几期」，但报表也用它 | 保留（本支部可懂），但 `期次` 旁加年份 |

---

## 五、重复入口（同一任务多入口且只是换文案）

| 任务 | 入口 | 是否只是换文案 | 建议 |
|---|---|---|---|
| 看完整日历 | `index.html:61`「工作台 →」/ `index.html:70-75`「完整日历 →」 | 是，均落 `workspace/visitor.html` | 删「工作台 →」，只留「完整日历 →」 |
| 材料与归档 | `activity-entry.js:451`「材料闭环」/ `todo-tab.js:227,241`「材料闭环」/ `activity-materials.html` | 是，同一材料页 | 统一文案「材料与归档」；待办只保留 1 个入口 |
| 看同一成员档案 | `branches-tab.js:64` 行内「姓名」+「查看档案」 | 是，同一 URL | 删「查看档案」列 |
| 编辑成员档案 | 名册行内「编辑」/ 个人档案「编辑组织事实」/ 人才库卡片 / 成员档案模态 | 同一数据链 4 入口 | 名册为主入口；个人页只留本人可改项；人才库只读下钻 |
| 看考勤 | 纪检台「考勤管理」/ 组长台「考勤管理」/ 成员台「我的考勤」/ 活动日历考勤行 | 角色不同，但「查看」能力重复 | 查看统一落活动详情；各台只留「我要处理」 |
| 去设置该分区 | `roster-tab.js:164`「滞留集中复核窗口 → 组织职责参数」/ `today-tab.js:517`「本条提醒开关 → 组长职责参数」/ 浮窗 `settingsLink` | 是，同一设置页 | 保留「设置」图标一个入口，不写长文案 |

---

## 六、上一轮已修项的残留（同款句式未清）

| 上一轮已修项 | 已清位置 | 同款句式仍存在 |
|---|---|---|
| 首页 hero 副标题 | `index.html:40-43` | `ws-visitor-entry.js:43`「· 支部动态与个人成长一览」；`help.html:248`「GSM1921-SOP · 系统说明书」；`archive.html:31`、`feedback.html:35`、`search.html:35`、`wizard.html:35` |
| 六台页头副标题 | `docs/workspace/*.html:34-39` | 成员台 `topHtml` 欢迎语后半句；`settings.html:34` 的 `#settings-sub` 仍注入一句说明 |
| 「系统随阶段变更落档，本页只读」 | `person-entry.js:276,289` | `person-entry.js:331`「阶段起始日随阶段变更**同笔落档**」；`person-edit-modal.js:260`「治理字段…不在本处修改」 |
| 「全口径 / 条线 / 最近卡点」 | `work-overview.js:53-57,130` | 「卡点」仍在 `leader/members-tab.js:190,196,197` 与 help 全文；「在办」仍在 `work-overview.js:55,132,464` |
| 名册 70 字说明 | `roster-tab.js:152` | `roster-tab.js:176`（60 字移出说明）；`member-flow-tab.js:82`（同款三段式）；`roster-tab.js:498`（同义弹窗） |
| 今天进展整段 | `today-tab.js:511` | 压缩后与标题 `510` 变成逐字重复（R2-01） |
| 纪检考勤四层口径 | `disc/attendance-tab.js:872` | `makeup-tab.js:94,96-97`（两层）；`leader/attendance-tab.js:189`（102 字）；`leader/inspection-tab.js:146`（108 字） |
| 下拉大字号 / 深色 / 禁用 / 空态 | `styles.css:856-885`、`custom-select.js:41-47,172` | 已复查：本轮无残留，不再列入 |

> 另注：上一轮 P2 中 `B-05`（只读知情）、`B-06`（点击条目查看详情（只读））、`B-08`、`B-09`、`B-14`、`B-19`、`B-20` 均未改，代码仍在原行；本轮以「新角度」重列，不视为已修残留。

---

## 七、共识 5 条

1. **「此地无银」的硬边界：界面已表达的，不再用文字解释。** 标题、按钮、徽章、选项文案本身就是说明；再补一句「系统会自动…」「本页只读…」「点击后…」即删。
2. **一屏之内，同一句话只能说一次。** 标题与正文、徽章与段落、按钮与 tooltip，任一组合同义即判重复；优先删正文，保留最短的控件文案。
3. **系统机制不上页面。** 落档、口径、同判据、自动同步、投递去向、级联完成，一律只进 help 的一个锚点；页面只留用户能感知的结果（状态徽章 / 数量）。
4. **字少且不可改的信息，要么并进标题行，要么删。** 不允许单独占一整行或一整卡；「共 N 条」「† 口径」「应到＝…」都属于此类。
5. **帮助页只写「怎么做」，不写「这页原来怎么写」。** 「原文（原为…界面只留一行摘要）」这类版本叙事应移出用户文档。

## 八、分歧 3 条

1. **「只读知情」是否一律删。** 一方主张普通详情页删（页面本来就没有写入口）；另一方认为跨角色只读页保留一个「只读」徽章有权限边界价值。建议：普通详情页删，跨角色查看页保留徽章，但不再写「知情」。
2. **「应到」双口径说明放哪里。** 一方要求支委会页保留整行（担心纪检把「应到」当考勤应到，误判漏人）；另一方主张只放 tooltip / help。建议：支委会页保留表头徽章「应到（有表决权）」，整行解释移 help。
3. **换组织向导算工程页还是支书产品页。** 若定位为工程页，`npm test` / 源码路径可保留；若支书日常会用，则必须删。建议支书拍板；在拍板前，本报告按「产品页」判删。

---

## 九、建议修复顺序

1. **第一批（P1 文案，半天）**：R2-01 至 R2-10，纯删改字符串，零逻辑风险。
2. **第二批（P2 同屏重复，一天）**：R2-11 至 R2-24，按屏幕逐页删；每页删完做一次「同页搜索同句」。
3. **第三批（P2 组件说明，一天）**：R2-37 至 R2-44，模态与设置卡；删完复查模态高度是否下降。
4. **第四批（P3 长尾）**：R2-45 至 R2-48，帮助页与静态页；与文档批次一起做。

---

*本报告只读产出，未改动任何产品代码，未 commit，未触碰 `.ctx` 顶层。*

---

## 十、处置表（2026-10-20 第二轮修复落地）

> 口径：编号 → 已修/延期 + 落点 + 一句理由。行号为修复后位置；标「已删」者为整句移除（行号指原发现位置）。
> 结论：**48 条全部已修，延期 0 条**（P1 10 · P2 36 · P3 零风险 2）。

| 编号 | 处置 | 文件:行号 | 理由 |
|---|---|---|---|
| R2-01 | 已修 | `today-tab.js:510` | 删同义正文，标题去「（系统汇总）」；事实行与按钮自明 |
| R2-02 | 已修 | `org/inspection-tab.js:85`（73、95 删/压） | 同一条录入规则只留卡片脚注一处；打回区只留「请重新确认」动作 |
| R2-03 | 已修 | `leader/inspection-tab.js:146` | 108 字压成「仅本组活动」＋考察上传 help 深链 |
| R2-04 | 已修 | `leader/attendance-tab.js:189` | 只留打回动作与复核去路；事假/病假档别移 help。 |
| R2-05 | 已修 | `group-progress-tab.js:378` | 标题去「（只读知情）」，删紧随同义小字 |
| R2-06 | 已修 | `notification-tab.js:65` | 改一句状态「当前身份不可发布通知」，不再解释权限机制 |
| R2-07 | 已修 | `makeup-tab.js:94` | 补课范围只留一行 ＋ help；删折叠区重复规则与口号 |
| R2-08 | 已修 | `talent-tab.js:240`（已删） | 常驻 50 字口径整行删除；姓名本身已是个人总表入口 |
| R2-09 | 已修 | `vote-summary-panel.js:69`（已删）等 6 处 | 「应到」双口径只在 `.vs-stat` 的 `title` 留一处，其余 title/整行删 |
| R2-10 | 已修 | `org-setup-wizard.js:840`、`850`（已删） | 源码路径改「按支部制度参数计算」；`npm test` 块整块移除 |
| R2-11 | 已修 | `roster-tab.js:153` | 删 `title`（不再用 branchId 解释「在册」），三个数直接可读 |
| R2-12 | 已修 | `roster-tab.js:160,170` | 应到只留读数；指路句改状态「等待支书确认」 |
| R2-13 | 已修 | `roster-tab.js:176`（已删）、`498` | 删常驻移出说明与版本注记；后果压进确认弹窗一行 |
| R2-14 | 已修 | `org/inspection-tab.js:211`（已删） | 详情每次展开都复述主卡流程，删除 |
| R2-15 | 已修 | `member-flow-tab.js:82`（已删）、`401` | 页头三句删；弹窗后果压成一句 |
| R2-16 | 已修 | `member-flow-tab.js:129` | 角色名单移 help，界面只留「只读」徽章 |
| R2-17 | 已修 | `talent-tab.js:119,228` | 删括号内算法解释与统计范围 `title` |
| R2-18 | 已修 | `leader/review-tab.js:133` | 只留 help 链接；提交位/只读由标题与空表表达 |
| R2-19 | 已修 | `group-progress-tab.js:250,610` | 两处说明句删，只留对应 help 链接 |
| R2-20 | 已修 | `group-progress-tab.js:442,689`（689 已删） | 删内部路由解释与排序/截断实现说明 |
| R2-21 | 已修 | `assign-tab.js:108`（已删）、`133` | 删表单步骤说明；专班卡只留 help |
| R2-22 | 已修 | `assign-tab.js:616` | 整句改「党委配置」徽章，贴在单选组右侧 |
| R2-23 | 已修 | `notification-tab.js:99,113` | 隐私说明改「仅双方可见」徽章；线上参会规则移 help |
| R2-24 | 已修 | `notice-entry.js:149`（已删） | 选项文案已表达，80 字细则移 `#card-copy-attendance-record` |
| R2-25 | 已修 | `disc/attendance-tab.js:203`（已删） | 总表用途由筛选器与导出按钮自明 |
| R2-26 | 已修 | `todo-tab.js:773` | 折叠标题改「查看明细」，去掉数据迁移黑话 |
| R2-27 | 已修 | `todo-tab.js:680,722,787` | 两处压成一句后果；行内制度复述删除、空备注显示「—」 |
| R2-28 | 已修 | `calendar-tab.js:1669` | 空态改「暂无可上会事项」，六类来源移出首屏 |
| R2-29 | 已修 | `calendar-tab.js:944`（已删）、`962` | 剔除滞留说明只留一处；无记名重复半句删除 |
| R2-30 | 已修 | `archive-tab.js:120,132` | 副标改「下载」；正文只留 help 链接 |
| R2-31 | 已修 | `archive-tab.js:473`（已删）、`516`、`549`（已删） | 删维护者一致性说明；初稿卡只留可执行的退回提示；徽章已表达的段落删除 |
| R2-32 | 已修 | `archive-tab.js:577,608,1238` | 删两处按钮 `title`；照片空态改「暂无照片」 |
| R2-33 | 已修 | `activity-entry.js:476,481,757`（757 已删） | 报名关闭合并为一个状态；管理行只留按钮；否定式内部约定删除 |
| R2-34 | 已修 | `activity-materials-entry.js:176,249`（已删） | 页面与确认弹窗逐字复制，两处都删，状态由「已归档」徽章表达 |
| R2-35 | 已修 | `person-entry.js:247` | 删 URL 判身份的 `title`；「本人」徽章足够 |
| R2-36 | 已修 | `person-entry.js:325`（331-332 已删） | 折叠区只留「档案编号 + 值」 |
| R2-37 | 已修 | `person-edit-modal.js:165,233,244,260`（已删） | 四段组说明删除；组标题已表达生效方式 |
| R2-38 | 已修 | `workgroup-member-editor.js:59,68,87,102`（已删）、`107` | 内部模型解释五处删除；只读改徽章 |
| R2-39 | 已修 | `signup-panel.js:90`（已删） | 默认值已体现在选项，不再解释应到名单 |
| R2-40 | 已修 | `org-setup-wizard.js:541,788,790,818-824` | 仓库文件/`config-copied`/`npm test` 等工程词移出产品页 |
| R2-41 | 已修 | `party-committee-meeting-entry.js:259,278` | 删「默认支委层…」与「本场只读」；勾选框已表达 |
| R2-42 | 已修 | `party-committee-meeting-entry.js:394`（已删）、`452`、`510` | 删分区定义句；效力压成徽章「线上＝线下效力」 |
| R2-43 | 已修 | `settings-entry.js:1115,1120` | 160 字两层压成一句导语 ＋ 一行状态 |
| R2-44 | 已修 | `settings-entry.js:1141,1148`（已删）、`1282`（已删） | 只留「调整只影响之后的期次」；其余参数解释删除 |
| R2-45 | 已修 | `help.html:692,704`（同类 607/619/632/644/656/681） | 删「原文（原为…）」版本叙事，直接写现行可执行口径 |
| R2-46 | 已修 | `help.html:248,360,430` | 删「系统说明书」副标与「本章怎么读」自述 |
| R2-47 | 已修 | `archive.html:31`、`feedback.html:34`、`search.html:34`、`wizard.html:34`、`login.html:106,128` | 删标题复述副标；登录说明压成一句 |
| R2-48 | 已修 | `ws-visitor-entry.js:43` | 删欢迎语后的「· 支部动态与个人成长一览」 |

### 守卫与基线（同批收基线，非放宽）

- `copy-length-guard`：C2 9→7 条 / 6→5 文件（`notice-entry` 归零、`settings-entry` 2→1）。
- `copy-master-guard`：`calendar-tab` 重合清零 ⇒ 基线 8→7 条 / 6→5 文件、N3 下限同批下调；定点哨兵由「须含『原文』二字」改为「正文 ≥40 个汉字」（防卡片删空，其余登记检查未放宽）。
- `text-tier-guard`：`notice-entry` / `org/inspection-tab` / `org/roster-tab` / `org/talent-tab` 的 11px `<p>` 清零 ⇒ 63→58 处 / 21→17 文件。
- 随文案改动同步了三处断言（`workbench-revision-contract`、`workbench-audit-coverage`、`member-flow`），均按保留句改断言，语义未放宽。
- 守卫读数：`copy-length` 6/6 · `copy-master` 4/4 · `copy-screen` 11/11 · `text-tier` 4/4 · `ui-redundancy` 2/2 · `ui-first-screen-order` 5/5 · `a11y-tree` 6/6 · `page-sweep` 21/21。
