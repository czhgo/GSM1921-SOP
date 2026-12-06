# run-round6-7-audits-and-cross-group-hosting

> 原目录 `2026-10/specs/run-round6-7-audits-and-cross-group-hosting/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 第六、七轮专项审查 ＋ 跨组承办落地 Spec

## Why

支书要求「这样的工作还要进行至少 3–4 次」，并先做两轮：① 前端脏乱繁复审，重点审「繁」里的**此地无银式注释**；② 数据生命周期审查——所有「没有信息的字段」必须有改写入口，「工作流相关的硬编码」必须改成计算/派生，mock 跟着代码走、不削足适履。

同时有一条必须落实的口径修正：**跨组活动同样落实承办党小组；组织者一般来自承办组；深度参与者可跨组招募，由组织委员协调。** 现行代码把 `cross-group` 当成与 `party-group` / `branch` 并列的**第三种组织落点**（支书台建活动一律写 `organizingScope='cross-group'`），语义与支书口径相反，必须改实现逻辑，而不是改文案。

## Sample-diff（本轮学习）

- **ai_assumption**：跨组是一种组织落点（第三档），支书建活动默认 `cross-group`；只要带了责任组就算「已落实」。
- **human_intent**：承办党小组永远唯一；跨组只表示参与/招募范围；组织者一般来自承办组；跨组深参由组织委员协调。
- **divergence_type**：`definition_mismatch`（把「参与范围」误当成「组织落点」）。
- **generalization（Boolean）**：IF 活动非支部级 THEN 必须有且只有一个承办党小组，组织落点一律 `party-group`；IF 参与者来自其他党小组 THEN 只体现在 `recruitmentScope` / 成员 `crossGroup`，不得改写组织落点。
- **evidence**：`docs/src/entries/tabs/secretary/calendar-tab.js:1700`（支书建活动固定写 `ACTIVITY_SCOPES.CROSS_GROUP`）；`server/routes/resources/workgroup-routes.js:227-230`（把 `cross-group` 当落点门）；`docs/src/components/governance/activity-progress.js:62`（展示「跨组承办」）。

## What Changes

### A. 跨组承办（必须先做，BREAKING）

- 活动组织落点收敛为**两档**：`branch`（支部级法定会议）／`party-group`（其余全部，必填承办党小组）。`cross-group` **不再写入**。
- 读侧兼容：旧数据中的 `organizingScope='cross-group'` 迁移为 `party-group`，并把「跨组」语义搬到 `recruitmentScope='cross-group'`（原 `hostGroupId` 保留；缺失的继续 `legacyHostGroup` 待补，不猜测）。
- 支书台写入：非支部级一律 `party-group` ＋ 必选承办党小组；「跨组」只由「需从其他党小组招募深度参与者」勾选表达（`recruitmentScope` ＋ `crossGroupCoordinatorId`＝组织委员）。
- 组织者：选择器默认只列承办组成员，可切「显示全部成员」；选他组时软提示 ＋ 必填说明 `organizerExceptionReason`；**服务端补校验**——组织者不属于承办组且无说明 → 400（防绕过 UI 的静默越组）。
- 组长台 / 组织台 / 活动进度 / 工作组镜像：判据与措辞同步（「跨组承办」→「跨组招募」；组织台补选历史活动时写 `party-group`）。
- **BREAKING**：外部调用方若仍传 `organizingScope='cross-group'`，服务端按 `party-group` 归一（不拒绝），响应里回写归一后的值；`ACTIVITY_SCOPES.CROSS_GROUP` 从生产路径退场，仅保留读取别名。

### B. 第六轮：前端脏乱繁复审（重点「繁」＝此地无银注释）

- 以既有报告为种子（`UI_REDUNDANCY_AUDIT_R2.md`、`AUDIT_R5_A/B/C`），**只读审查当前 HEAD**，逐条回读确认是否仍存在，不照抄旧结论。
- 判据：**删掉这句注释/文案，读者是否仍能完成动作或理解代码？** 能 ⇒ 删；不能且承载动作 ⇒ 改为按钮/短标签/徽章；结构性问题 ⇒ 立项。
- 「此地无银」两类都要审：
  - **代码注释**：复述代码字面（`// 设置 x 为 y`）、防御式自证（`// 这里不是 bug`）、对显而易见的实现反复解释、把设计沿革塞进行内注释。
  - **界面文案**：既有七形态（title/aria、placeholder、折叠说明、导语/空态、小标题、同义重复、帮助页重复）。
- 产出独立报告（`.ctx/logs/YYYY-MM-AUDIT_R6_FRONTEND.md`），P1/P2 本轮修，P3 登记乙部。

### C. 第七轮：数据生命周期

- **空值字段**：逐字段、逐屏列「无信息且无改写入口」的占位。处置三选一并写明理由：① 补受控写入口（留痕、权限按现行制度）；② 按设计不采集 ⇒ 隐藏该行或标「登记时未采集」，并在文案里说清归属方；③ 可从既有记录派生 ⇒ 派生。禁止长期「未填写」死信息。
- **工作流相关硬编码**：身份/角色集合、人数、时限、状态集合、页签计数、日期阈值、支部 id 等，一律改为**读单一源或按数据现算**；同一事实只留一份定义。
- **mock 跟随代码**：代码改了字段/枚举/角色/流程，mock 与种子同批更新；不得为迁就旧 mock 而改产品逻辑（削足适履）。
- 既有 `DATA_LIFECYCLE_AUDIT.md` / `DATA_LIFECYCLE_AUDIT_R2.md` **逐条回读**（其中 `p*` 主键类问题多已随学号迁移解决），只修**当前仍存在**的。
- 产出独立报告（`.ctx/logs/YYYY-MM-AUDIT_R7_DATA.md`），P1/P2 本轮修，P3 登记乙部。

### D. 遗留与后续轮次

- 盘点并逐条登记：`CLAUDE.md` 乙部 `B-500-*`、`.ctx/REVIEW_QUEUE.md`、`.ctx/ENGINEERING_ASSESSMENT.md §四`、最近审查报告未落地项。能并入本轮的并入，不能的写清原因与下一轮。
- 后续轮次（**本轮只登记、不实施**）：第八轮「最小三成本原则专项」；第九轮「功能与美观提升专项 ＋ 全栈开发数据结构设计专项」。
- 拿不准即问：涉及制度口径、权限边界、跨角色行为的选择，先用 `AskUserQuestion` 呈报，不自行推定。

## Impact

- Affected specs：`assign-cross-group-activity-to-party-group`（本轮替换其「第三档落点」实现口径）、`round5-dirty-audit-and-truth-baseline`、`plan-four-round-audit-program`。
- Affected code：`docs/src/core/domain/{constants,domain,work-map}.js`、`docs/src/entries/tabs/secretary/calendar-tab.js`、`docs/src/entries/tabs/leader/write-tab.js`、`docs/src/entries/tabs/org/activity-calendar-tab.js`、`docs/src/components/governance/{activity-progress,workgroup-member-editor}.js`、`docs/src/data/{workgroup-seed-sync,mock-adapter}.js`、`server/routes/resources/{workgroup-routes,index}.js`、`server/db.js`、`server/seed*.js`、相关测试；以及第六/七轮审查报告点名的文件。
- Affected docs：`DATA_MODEL.md §2.1/§2.3`、`SECRETARY_DIRECTIVES.md`（P-018 补句）、`组织委员工作流程指南.md`、`党小组组长工作手册.md`、`README-server.md`、`CLAUDE.md` 乙部、`.ctx/**` 台账。

## ADDED Requirements

### Requirement: 承办党小组唯一

所有非支部级活动 SHALL 有且只有一个承办党小组；跨组不改变该落点。

#### Scenario: 支书创建活动
- **WHEN** 支书 / 副支书创建任意非支部级活动
- **THEN** 必须选择承办党小组，提交值 `organizingScope='party-group'`；未选不得提交

#### Scenario: 支书勾选跨组招募
- **WHEN** 勾选「需从其他党小组招募深度参与者」
- **THEN** 活动写 `recruitmentScope='cross-group'` 与协调人（默认本支部组织委员）；`organizingScope` 仍为 `party-group`

#### Scenario: 旧值兼容
- **WHEN** 客户端或历史数据带 `organizingScope='cross-group'`
- **THEN** 服务端/迁移归一为 `party-group`；`hostGroupId` 保留；缺失承办组且无 `legacyHostGroup` 的，标 `legacyHostGroup` 并在组织台列「待补承办党小组」

#### Scenario: 支部级会议
- **WHEN** 创建支委会 / 支部党员大会 / 党课
- **THEN** `organizingScope='branch'`，不得指定承办党小组

### Requirement: 组织者默认来自承办组（例外可留痕）

系统 SHALL 默认从承办党小组选组织者；选他组时软提示并留存原因；服务端 SHALL 拒绝「他组组织者且无说明」的写入。

#### Scenario: 默认候选
- **WHEN** 打开组织者选择器
- **THEN** 默认只列承办组成员；可切换「显示全部成员」

#### Scenario: 例外
- **WHEN** 选择他组成员且未填说明
- **THEN** 前端不得提交（就地提示）；绕过前端直连 API → 400 且文案可懂

#### Scenario: 已填说明
- **WHEN** 他组组织者带 `organizerExceptionReason`
- **THEN** 正常保存，留痕随活动保留

### Requirement: 跨组深度参与者由组织委员协调（保持并改准措辞）

#### Scenario: 加跨组深参
- **WHEN** 深度参与者不属于承办组
- **THEN** 必须有 `recruitmentScope='cross-group'` 与协调人，否则拒绝；成员行写 `crossGroup/coordinatedBy`

#### Scenario: 展示
- **WHEN** 任意页面展示该活动的组织落点
- **THEN** 显示「承办党小组：X」，跨组只显示为「跨组招募 N 人（组织委员协调）」，不出现「跨组承办」

### Requirement: 注释型冗余（此地无银）审查

审查 SHALL 覆盖代码注释与界面文案两类，并按「删掉后是否仍能完成动作/理解代码」定处置。

#### Scenario: 代码注释
- **WHEN** 注释复述代码字面、自证「不是 bug」或解释显而易见的行为
- **THEN** 删除；若确有非显然原因，改写成一句「为什么」

#### Scenario: 界面文案
- **WHEN** 界面已表达过的事实再被一句话解释
- **THEN** 删除或改为承载动作的控件

### Requirement: 空值字段必须有出口或明确不提供入口

#### Scenario: 无信息且无入口
- **WHEN** 字段在界面上长期显示「未填写 / —」且没有任何写入口
- **THEN** 本轮须三选一：补受控写入口 / 隐藏或标注归属方 / 从既有记录派生；不得保留死信息

#### Scenario: 有入口但读侧不刷新
- **WHEN** 字段可编辑但保存后读侧不更新
- **THEN** 视为缺陷修复（写读同源），不得只改文案

### Requirement: 工作流硬编码必须计算或派生

#### Scenario: 集合与计数
- **WHEN** 代码中出现角色集合、状态集合、人数、页签数、时限、日期阈值等与工作流相关的字面量
- **THEN** 改为读单一源常量或按数据现算；同一事实只有一处定义

#### Scenario: mock 跟随
- **WHEN** 字段/枚举/角色/流程变更
- **THEN** mock 与种子同批更新；不得为兼容旧 mock 回退产品逻辑

### Requirement: 未完成工作盘点

#### Scenario: 每轮收尾
- **WHEN** 本轮结束
- **THEN** `CLAUDE.md` 乙部列出未完成项（含来源、引用流程、状态）；下一轮范围（最小三成本 / 功能与美观＋全栈数据结构）已登记

## MODIFIED Requirements

### Requirement: 活动承办范围（`DATA_MODEL.md §2.1`）

`organizingScope` 只允许 `party-group` / `branch`；`cross-group` 退出落点枚举（保留读取别名）。「跨组」改由 `recruitmentScope='cross-group'` ＋ `crossGroupCoordinatorId` 表达；`hostGroupId` 对非支部级活动必填。

### Requirement: 服务端活动创建门（`activityCreationDeny`）

非支部级活动一律要求 `hostGroupId` 且落 `party-group`；新增「组织者属承办组，或已带 `organizerExceptionReason`」校验；跨组深参仍须招募标记与协调人。

### Requirement: 活动进度与工作组镜像

活动进度的落点标签、工作组 `organizingScope` 镜像、组织台补选与协调清单，均按两档落点 ＋ 跨组招募表达。

## REMOVED Requirements

### Requirement: 跨组作为独立组织落点

**Reason**：跨组是参与/招募范围，不是组织落点；把它当第三档会让「承办党小组唯一」失真，任务、考察、汇报的组织归属随之含糊。
**Migration**：迁移 `v10` 将既有 `organizingScope='cross-group'` 归一为 `party-group`；有承办组的保留，无承办组的标 `legacyHostGroup` 并在组织台待补；`recruitmentScope` 缺失且成员含跨组深参时补 `cross-group` ＋ 组织委员协调人。迁移幂等。

---

## tasks

# Tasks

- [x] Task 0: 遗留盘点与口径确认（先做，避免重复劳动）
  - [x] SubTask 0.1 逐条读 `CLAUDE.md` 乙部 `B-500-*`、`.ctx/REVIEW_QUEUE.md`、`.ctx/ENGINEERING_ASSESSMENT.md §四`、`UI_REDUNDANCY_AUDIT_R2.md`、`AUDIT_R5_A/B/C`、`DATA_LIFECYCLE_AUDIT(_R2).md`，列「仍存在 / 已解决 / 待裁定」三栏
  - [x] SubTask 0.2 能在本轮并入的并入 Task 5/6，不能的写清原因与下一轮（第八轮最小三成本、第九轮功能与美观＋全栈数据结构）
  - [x] SubTask 0.3 涉及制度口径 / 权限边界 / 跨角色行为的选择，用 `AskUserQuestion` 呈报后再动手；结论落执行日志

- [x] Task 1: 跨组口径落数据层（BREAKING）
  - [x] SubTask 1.1 `constants.js`：`ACTIVITY_SCOPES` 生产路径只产出 `party-group` / `branch`；`cross-group` 降为读取别名；新增 `normalizeOrganizingScope()` 供迁移、mock、服务端共用
  - [x] SubTask 1.2 `domain.js` typedef 与 `DATA_MODEL.md §2.1/§2.3`：`organizingScope` 两档；「跨组」只由 `recruitmentScope`/成员 `crossGroup` 表达；`hostGroupId` 非支部级必填
  - [x] SubTask 1.3 `server/db.js` 迁移 `v10`：`cross-group → party-group`；保留 `hostGroupId`；缺失承办组标 `legacyHostGroup`；成员含跨组深参但无 `recruitmentScope` 时补 `cross-group` ＋ 组织委员协调人；幂等
  - [x] SubTask 1.4 `workgroup-seed-sync.js` / mock 种子：镜像落点归一；不为旧 mock 保留 `cross-group` 落点

- [x] Task 2: 服务端写门
  - [x] SubTask 2.1 `activityCreationDeny`：非支部级一律要求承办组并落 `party-group`；入参 `cross-group` 先归一（不拒绝），响应回写归一值
  - [x] SubTask 2.2 组织者校验：组织者不属于承办组且无 `organizerExceptionReason` → 400（文案可懂）；有说明则放行并留存
  - [x] SubTask 2.3 工作组创建 / 成员写入镜像同步两档落点；跨组深参仍需招募标记 ＋ 协调人（保持既有判据）
  - [x] SubTask 2.4 旧活动编辑 / 组织台补选：写 `party-group`；`legacyHostGroup` 补选后才可保存

- [x] Task 3: 前端写入与展示
  - [x] SubTask 3.1 支书台写入：非支部级固定写 `party-group` ＋ 必选承办组；跨组仅由「需从其他党小组招募深参」表达；取消 `ACTIVITY_SCOPES.CROSS_GROUP` 写入
  - [x] SubTask 3.2 组织者选择器：默认只列承办组；切「显示全部成员」选他组时强制填说明；前端拦截无说明提交
  - [x] SubTask 3.3 组长台写入：组内落点保持 `party-group`；跨组深参自动标记招募与协调人（既有逻辑回归）
  - [x] SubTask 3.4 展示措辞：`activity-progress` / 组织台协调清单 / 成员编辑器 / 工作组镜像统一「承办党小组：X ＋ 跨组招募 N 人（组织委员协调）」，清除「跨组承办」

- [x] Task 4: 测试与守卫（与 Task 1–3 同批）
  - [x] SubTask 4.1 改造既有夹具：`activity-party-group-assignment`、`cross-group-recruitment`、`workgroup-api`、`permission-gate`、`policy-config`、`activity-block-gate`、`workgroup-member-editor`
  - [x] SubTask 4.2 新增：① 旧 `cross-group` 入参归一为 `party-group`（201 且回写）② 他组组织者无说明 → 400 ③ 有说明 → 201 ④ 迁移 v10 幂等与 legacy 标记
  - [x] SubTask 4.3 `db-migration` 补 v10 用例；新测试登记到 `test-tier-registry`（只降不升）

- [x] Task 5: 第六轮前端脏乱繁复审（「繁」＝此地无银注释）
  - [x] SubTask 5.1 用 ≥3 个前端设计 skill 并行只读审查（实际 4 路：`frontend-design` / `design-with-taste` / `better-writing` / `web-design-guidelines`），各带独立 lens
  - [x] SubTask 5.2 产出 `.ctx/logs/2026-10-AUDIT_R6_FRONTEND.md`：39 条（P1 6 / P2 12 / P3 21），含 `文件:行号`、删除后判据与 sample-diff 表
  - [x] SubTask 5.3 本轮修 P1/P2（P2 中 `server/seed.js` 与 `constants.js` 两处按禁区/立项登记 `B-502-3`）；P3 登记乙部
  - [x] SubTask 5.4 复跑相关静态守卫（copy-length / copy-master / dead-selector / small-text 等）全部通过

- [x] Task 6: 第七轮数据生命周期
  - [x] SubTask 6.1 空值清单：13 条，逐条给处置（补入口 / 隐藏或标注归属 / 派生）
  - [x] SubTask 6.2 硬编码清单：15 条，角色/状态集合、人数、时限、支部 id 等改单一源或现算
  - [x] SubTask 6.3 mock 漂移：8 条，`enrollYear` 等随代码同批更新并过 parity
  - [x] SubTask 6.4 产出 `.ctx/logs/2026-10-AUDIT_R7_DATA.md`（36 条：P1 1 / P2 12 / P3 23，含 sample-diff），P1/P2 本轮修
  - [x] SubTask 6.5 旧审计逐条回读：已消解项标「已消解（附证据）」；`u_*` 一条按证据修正原判

- [x] Task 7: 台账、验证与交付
  - [x] SubTask 7.1 `SECRETARY_DIRECTIVES.md` P-018 补本轮原话与「跨组不是第三落点」；`DECISION_LOG` 新增 `D-826`
  - [x] SubTask 7.2 `README-server.md` / `SYSTEM_ROLE_PERMISSION.md` / SOP 母本 / `DATA_MODEL.md` 同步；`CLAUDE.md` 乙部登记 `B-502-1…7`
  - [x] SubTask 7.3 `ENGINEERING_ASSESSMENT §四`、`TIMESTAMPS`、执行日志批次 502、版本戳 `20261022c`
  - [x] SubTask 7.4 验证：daily **1396/1396**；全量 **[node] 1398/1398 · [e2e-A] 57+1skip · [e2e-B] 179/179**（0 失败，1171.8s）；六项守卫 61/61
  - [x] SubTask 7.5 中文提交（不 push），体例：批次 502 ＋ Why / What / Verification / Boundaries

# Task Dependencies

- Task 1 是 Task 2 / 3 / 4 的前提（口径先定）
- Task 2 / 3 / 4 同批（改门必须同批改判据与夹具）
- Task 5 与 Task 6 在 Task 1–4 落地后**并行**（两轮审查互不依赖）
- Task 5 / 6 的修复若与 Task 1–4 同文件，按 Task 1–4 的最终口径为准
- Task 7 最后；Task 0 最先

---

## checklist

# Checklist

## 跨组承办（Task 1–4）

- [x] `organizingScope` 生产路径只产出 `party-group` / `branch`；`docs/src` 与 `server/routes` 中已无 `organizingScope: 'cross-group'` 写入（grep 0 命中）
- [x] 旧数据迁移 v10 后：`cross-group` 全部归一为 `party-group`；有承办组的保留，无承办组的标 `legacyHostGroup`；重复执行结果不变（`db-migration` v10 用例通过；演示库实测归一 14 条）
- [x] 支书创建非支部级活动未选承办组时无法提交，提示可懂；提交后落库 `organizingScope='party-group'` ＋ `hostGroupId`
- [x] 支书勾选「跨组招募」后：`recruitmentScope='cross-group'` ＋ 协调人＝本支部组织委员；`organizingScope` 仍为 `party-group`
- [x] 组织者选择器默认只列承办组成员；切「显示全部成员」选他组时必填说明
- [x] 直连 API：他组组织者且无 `organizerExceptionReason` → 400；带说明 → 201 且留痕（`activity-party-group-assignment` 新用例）
- [x] 外部调用方仍传 `organizingScope='cross-group'` 时服务端归一为 `party-group` 并在响应回写（新用例：201 ＋ 回写）
- [x] 任意页面展示该活动时显示「承办党小组：X」与「跨组招募 N 人（组织委员协调）」，`docs/src` 无「跨组承办」文案
- [x] 组织台补选历史 `legacyHostGroup` 活动后写 `party-group`，且补选前不能保存
- [x] 跨组深参无招募标记 / 无协调人时仍被拒绝（`cross-group-recruitment` 全绿）

## 第六轮：脏乱繁（此地无银）

- [x] 审查使用 ≥3 个前端设计 skill，并行 ≥3 路且各带独立 lens（报告写明 4 路与交叉验证规则）
- [x] 报告逐条给 `文件:行号` 与「删掉后是否仍能完成动作 / 理解代码」的判断
- [x] 报告含 sample-diff 表（AI 假设 → 支书意图 → 偏差类型 → Boolean 规则）
- [x] 代码注释类：复述代码字面、自证「不是 bug」、解释显而易见行为的注释已删除或压成一句「为什么」
- [x] 界面文案类：同义重复、导语重复标题、按钮旁解释「点击即可…」的句式已删或改为控件
- [x] P1/P2 本轮已修（P2 两处按禁区/立项转 `B-502-3`）；P3 已登记 `CLAUDE.md` 乙部
- [x] 相关静态守卫（copy-length / copy-master / copy-fold / copy-screen / dead-selector / small-text）通过

## 第七轮：数据生命周期

- [x] 空值清单覆盖「字段 × 屏幕 × 写入口」，13 条逐条给出处置与理由
- [x] 不存在「长期显示未填写且无任何写入口」的字段；在册备注改为「随状态变更时必填」、阶段起始日缺失不渲染、可派生项从 `memberChangeRequests` 派生
- [x] 「有入口但读侧不刷新」类问题按缺陷修复（账号重命名端点同步主键 / 会话 / JSON 引用；学号改只读）
- [x] 工作流相关硬编码（角色/状态集合、人数、页签数、时限、日期阈值、支部 id）已改为单一源或现算；「缺省支部」151 处 / 44 文件替换 ＋ 新守卫
- [x] mock 与种子随代码同批更新（`enrollYear` 进 mock 与 `seed-manifest`，parity 4/4）；无「为迁就旧 mock 改产品逻辑」
- [x] 旧审计报告逐条回读：已消解项标注并给证据；`u_*` 一条按证据修正原判（系统账号保留）
- [x] 报告含 sample-diff 表；P1/P2 本轮已修（`overdue` 现算、状态集合单一源、补课文案参数化等），P3 登记 `B-502-4`

## 遗留与后续轮次

- [x] `CLAUDE.md` 乙部更新：本轮未完成项 `B-502-3…7` ＋ 第八轮「最小三成本」`B-502-1` ＋ 第九轮「功能与美观＋全栈数据结构」`B-502-2`
- [x] 涉及制度口径 / 权限边界 / 跨角色行为的决定有 `AskUserQuestion` 记录（四问四答），并落 `D-826` / 执行日志
- [x] 本轮没有把「已解决」的旧审计项重复当新问题修（R7 报告「已消解（附证据）」节）

## 文档与台账

- [x] `SECRETARY_DIRECTIVES.md` P-018 补 2026-10-22 原话与「跨组不是第三落点」
- [x] `DECISION_LOG` 新增 `D-826`（含原话、边界、迁移口径），四处计数同步为 98 条 / 止于 D-826
- [x] `DATA_MODEL.md §2.1/§2.3` 与实现一致；`README-server.md` 路由计数 87/89/202、迁移 v10 与行号引用同批改准
- [x] `ENGINEERING_ASSESSMENT §四`、`TIMESTAMPS`、执行日志批次 502 同批刷新
- [x] 版本戳已 bump 到 `20261022c` 且 `version-stamp` 绿

## 验证

- [x] 定向测试：跨组 / 活动创建 / 工作组 / 迁移 / 权限门 / 账号重命名相关文件全绿
- [x] `npm run test:daily`：1396 / 1396 通过
- [x] `SWEEP_SHARD=all`（带 `DISABLE_PASSWORD_CHECK=1` / `DEMO_READONLY=0`）：node 1398 / 1398 · e2e-A 57 + 1 skip · e2e-B 179 / 179，0 失败（1171.8s）
- [x] `doc-consistency` / `doc-line-ref` / `frontmatter-freshness` / `timestamps-note-guard` / `link-integrity` / `version-stamp` 61/61
- [x] 已提交（不 push），提交信息含 Why / What / Verification / Boundaries
