---
title: "数据模型与数据流"
type: design
role: "[工程师]+[AI]"
version: "1.1"
last_updated: "2026-12-13"
status: active
related_files: [content/02_institution/SYSTEM_ROLE_PERMISSION.md, content/02_institution/COMMISSIONER_DUTY_FRAMEWORK.md, content/02_institution/sop/纪检委员工作流程指南.md, content/03_doc_system/ARCHITECTURE.md]
---

# 数据模型与数据流

> **总述：** 本文是系统**数据**的唯一权威源，回答两件事——**「有哪些数据、每类数据的字段是什么」**（第一部分 · 数据模型，静态结构）与**「数据如何产生、流动、聚合」**（第二部分 · 数据流，动态过程）。两半是同一套数据的两个切面：模型侧定义结构，流侧定义过程；结构变更或流向变更都须两侧同步。第三部分列出本文不重复展开的权威源。
> **受众：** [工程师]+[AI] —— 供开发决策参考，确保数据结构变更时全栈一致。
> **权限矩阵**：本文档含权限简表，完整定义见 [SYSTEM_ROLE_PERMISSION.md](../../02_institution/SYSTEM_ROLE_PERMISSION.md)（系统角色权限矩阵，代码键级权威）。
> **本文不回答**：① **沿革与「哪一批做了什么」** → `.ctx/logs/YYYY-MM-EXECUTION_LOG.md`；② **权限矩阵的完整定义** → [SYSTEM_ROLE_PERMISSION.md](../../02_institution/SYSTEM_ROLE_PERMISSION.md)（冲突时以权威源为准）；③ **架构分层与目录结构** → [ARCHITECTURE.md](../../03_doc_system/ARCHITECTURE.md)；④ **登录门控与部署** → [DEPLOYMENT_GUIDE.md §四 / §二](../deploy/DEPLOYMENT_GUIDE.md)。**字段 / 必填 / 枚举 / 种子计数的机读单一源** → [DATA_CONTRACT.md](./DATA_CONTRACT.md)（`server/data/domain-contract.mjs`）；本文只保留叙事与字段说明，两者冲突时以数据契约为准（守卫 `server/test/data-contract.test.mjs`）。**schema v12 与种子契约（2026-10-26）**：v12 已落四组唯一索引（`attendances(activityId,personId)` / 活组 `party_groups(branchId,name)` / `attendance_rosters(activityId)` / `workgroup_members(workgroupId,personId)`）、`todos.branch_id` 生成列、`contributions` 统一对象数组、考察人员 ∈ 父工作组校验，并 DROP `issue_reveals`、`committee_broadcasts` 转恒只读；结构明细见本文附录 A。**哪一行必须由种子给出、哪些字段只能派生 / 展示**，以 [DATA_SEED_CONTRACT.md](./DATA_SEED_CONTRACT.md) 为唯一权威（守卫 `server/test/seed-contract-guard.test.mjs`）；本文只登记字段与结构，不重复种子口径。

---

## 第一部分　数据模型（静态结构）

> 本部分＝静态数据结构：实体字段表、枚举、表结构与单一源清单（§编号沿用 §2.x / §三）。

## 二、数据模型设计

### 2.1 活动数据 (ActivityRecord)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js#L11-L33)（Activity typedef）

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('act')` | 唯一标识符，前缀 `act_` |
| title | string | 是 | -- | 活动标题 |
| type | string | 是 | -- | 活动类型。类型体系（两大顶层非并列）：三会一课系含支部党员大会/支委会/党小组会/党课（组织生活会是**内容**而非子类，由三会之一召开，见 §2.1.2）；主题党日系含 `type='主题党日'` + 载体见 `carriers`。查询筛选按 `classifyActivityType` 级联展示 |
| status | `'draft'\|'pending-approval'\|'published'\|'ongoing'\|'completed'\|'cancelled'` | 是 | `'draft'` | 活动存储状态；页面展示态由生命周期派生（见下方"活动生命周期展示态"）。`pending-approval`＝待批（活动批准门开启时写入，默认关） |
| visibility | `'branch'\|'group'` | 是 | `'group'` | 可见范围：全支部 or 党小组 |
| date | string (YYYY-MM-DD) | 是 | -- | 活动日期 ISO 字符串 |
| location | string\|null | 否 | null | 活动地点（线下活动场地/线上会议链接），用于活动详情与日历展示；可选字段，无则不显示地点 |
| executor | string | 否 | -- | 执行角色标识（2026-11-02 批次 527：功能实际不产生 ⇒ 契约标 optional；历史行保留原值） |
| supervisor | string\|null | 否 | `null` | 督办角色（2026-11-02：功能实际不产生 ⇒ optional；可为 null） |
| createdBy | string | 否 | `null` | 创建者用户 ID（2026-11-02：功能实际不产生，装载默认可为 null ⇒ optional） |
| createdAt | string (ISO) | 是 | `new Date().toISOString()` | 创建时间 |
| priority | `'low'\|'normal'\|'urgent'` | 否 | -- | 工作流引擎优先级 |
| dueDate | string (ISO) | 否 | -- | 截止日期（自动化提醒锚点） |
| archived | boolean | 否 | `false` | 软删除标记（true = 已归档） |
| domain | `'activity'\|'organization'` | 否 | -- | 领域分类 |
| scenarioId | string | 否 | -- | 关联 SOP 场景 ID |
| description | string | 否 | -- | 活动描述 |
| targetDate | string (ISO) | 否 | -- | 目标日期 T-0（兼容旧字段） |
| deliverableIds | string[] | 否 | -- | ~~关联交付物 ID 列表~~（已废弃，交付物由 FileSpaceRecord 覆盖） |
| isBrand | boolean | 否 | `false` | 品牌属性标签（**认定＝支委/党小组组长提案 → 支委会通过后确定**——有党小组组长参会即支委扩大会、支书主持支委会；不影响工作流选择，仅作筛选展示）。认定流程：支委/党小组组长识别潜力并提案 → 支委会（或支委扩大会）讨论通过 → 系统上由支委会议程项「记录结果 · 通过」置 `isBrand = true`（**无「点一下即认定」入口**）。认定依据与案例见 [insights §5.2](../../insights/党支部管理与实务经验沉淀.md)。 |
| carriers | string[] | 否 | -- | 主题党日活动载体（理论学习/实践参访/交流座谈/其他），与写入表单正交维度对齐 |
| isJoint | boolean | 否 | `false` | 共建性质（共建开展为 true） |
| brandName | string | 否 | -- | 品牌族名称（如"五四精神传承"/"人生回望录"），支委会认定 isBrand 后由写入表单"延续已有品牌/创建新品牌"补录 |
| agenda | `Array<{id, item, host?, kinds?, agendaStep?, discussionAgendaItemId?, ...业务回指与结果字段}>` | 否 | `[]` | 会议议程（三会一课专用）。`agendaStep` 缺省＝普通/历史议题；`discussion`＝讨论项；`vote`＝表决项，须用 `discussionAgendaItemId` 指向本活动中排在前面的讨论项。`kinds` 仍是可多选业务标签，不表示议程步骤；“三会”会议类型仍由活动 `type/scenarioId` 表达。结果与表态锚定表决项；业务回指可留在其关联讨论项，由会后衔接读取。表态接口校验议题归属与步骤，旧议程未标步骤时继续沿用原逐项表态行为。创建时经写入表单"会议议程"区块填写；会后可在活动详情修改 |
| organizer | string | 否 | -- | 组织者 personId。活动工作组中的 `organizer` 成员为标准记录；本字段是兼容读侧镜像。活动创建时由对应入口指定：本组活动由本组组长写入，支书/副支书可建任意承办组活动；组织者一般来自承办党小组，选他组时须填 `organizerExceptionReason` 留痕 |
| direction | `'top-down'\|'bottom-up'` | 否 | `'bottom-up'` | 发起方向：自上而下（支部部署）/ 自下而上（党小组发起）；由组长写入表单 L4 级选定 |
| hostGroup | string\|null | 否 | null | 责任党小组名称的**展示兼容字段**，权威归属以 `hostGroupId` 为准；不得用它限制其他党小组成员报名或参加 |
| branchId | string | 是 | 创建者支部 | 活动所属支部；写入后不可改，跨支部引用由服务端拒绝 |
| organizingScope | `'party-group'\|'branch'` | 是 | -- | 组织落点，只有两档：`party-group`＝党小组承办（其余全部活动，**必填且唯一承办党小组**）/ `branch`＝支部级法定会议（支委会、党员大会、党课，不指定承办党小组）。本组活动由本组组长从组长台创建，支书/副支书可建任意承办组活动；支部级由支书/副书记或党委创建 |
| hostGroupId | string\|null | 条件必填 | `null` | `party-group` 活动**必填**，指向同支部党小组且**唯一**；`branch` 时必须为 `null`。跨组招募只改变招募范围，不改变组织落点 |
| recruitmentScope | `'group'\|'cross-group'` | 否 | `'group'` | 深度参与者招募范围，**跨组只在这里表达、不是组织落点**。`cross-group`＝需从其他党小组招募深参，须同时写 `crossGroupCoordinatorId`；跨党小组成员入组时行上记 `crossGroup/coordinatedBy`，不得静默入组 |
| crossGroupCoordinatorId | string\|null | 条件必填 | `null` | `recruitmentScope='cross-group'` 时必填，默认本支部组织委员；组织台「跨组招募待协调」据此汇总 |
| legacyHostGroup | boolean | 否 | -- | 历史「跨组且无承办党小组」记录的迁移标记（v8；v10 已把旧 `organizingScope='cross-group'` 归一为 `party-group`，缺承办组者置本标记）。系统**不猜测归属**；组织台单列「待补责任党小组」，补选后清除 |
| organizerExceptionReason | string | 否 | -- | 组织者不由承办党小组承担时的例外说明（软提示后留痕，不阻断写入） |
| workgroupId | string | 是 | `wg-activity-{id}` | 活动工作组主记录 ID；活动记录与统一工作组记录在同一事务中建立 |
| assignments | `Array<{personId: string, role: 'organizer'\|'deep'\|'participant', crossGroup?: boolean, coordinatedBy?: string}>` | 否 | `[]` | 兼容旧页面/快照的镜像。新工作组成员主源为 `workgroup_members`，只含组织者/深度参与者；旧 `participant` 行只按其来源事实读取，不转成工作组成员。跨党小组深参与成员主源同形，镜像 `crossGroup/coordinatedBy`。主题党日一般参与者以报名记录为准；三会一课按正式名单处理。授权另存 `workgroup_grants` |
| signupEnabled | boolean | 否 | `false` | 开放报名开关（SOP-B-2）：勾选后该活动可被报名；草稿态默认不可报名，须本字段为 `true` 才放开。**与下行的分工**：本字段＝写入活动时的「是否开放报名」，关闭动作见 `signupClosed` |
| signupClosed | boolean | 否 | `false` | 本场报名是否已**手动关闭**（SOP-B-2 · 支书 2026-09-20 定案「不设截止，但组织者可手动关」）：置 `true` 后成员不能**新报**（判据单一出口 `services/activity/signup.js::_sourceOpen`），**已报名者仍可自行取消**；可关者＝**本场组织者（判据 `isActivityOrganizer`）＋ 支书/副支书**，入口在活动详情页报名区块旁。**不设「报名截止时点」字段** |
| requireMakeup | boolean | 否 | `false` | 活动级「本次要求补课」（SOP-B-6）：党小组会等**不默认补课**的类型，勾选后才进补课名单（补课范围单一出口 `isMakeupRequired`） |
| voteConfig | object\|null | 否 | null | 线上异步表决配置 `{mode, optionSet, ballotMode, voterScope, voterIds[], quorumCheck}`：决策类场景选「线上异步表决」时固化应到名单快照。**名单由服务端建会时算一次并冻结**（`D-872`：按 `users` ＋ 组织归属取范围、剔除滞留与已转出，客户端提交的 `voterIds` 不作数）；会议期间不随组织变动，组织变动下次建会生效；**线下开会不写本字段**（读侧无此字段＝旧活动 / 线下） |
| isOutdoor | boolean | 否 | `false` | 是否外出（校外）活动——主题党日正交维度之二（见 §2.1.2）。写入后弹「外出提醒清单」（**是提醒、非必填、不作校验**） |
| deepWorkMode | object | 否 | -- | 深参分工的完成方式（2026-09-23 批次 156）：形状 `{ [taskId]: 'in-system' \| 'offline' }`——写入活动时由组织者**逐项**勾选「系统内做 / 去线下做」，项＝该场景 SOP 任务链里 `executor==='deep'` 的节点（无深参项的场景不写本字段）；**缺省 / 非法值读侧一律按 `in-system`**（＝既有行为零变化）。单一源 `docs/src/services/activity/activity.js`（`DEEP_WORK_MODE` / `DEEP_WORK_MODE_LABEL` / `deepWorkModeOf`），写入位 `docs/src/entries/tabs/leader/write-tab.js`。 |
| ownerScope | `'branch'`\|`'committee'` | 否 | 读侧缺省 `'branch'` | 内容归属（2026-11-08 批次 536）：`branch`＝支部自发；`committee`＝党委下发 / 党委自有。存量行不写本字段，读侧按 `branch` 处理 |
| targetBranchIds | string[] | 否 | `[]` | 党委活动的下发目标支部 id 列表；支部副本不使用本字段 |
| publishScope | `'branch'`\|`'login'`\|`'public'` | 否 | 读侧缺省 `'branch'` | 发布可见范围：仅本支部 / 登录可见 / 公开可见 |
| publishExpiresAt | string (ISO)\|null | 否 | `null` | 公开发布的到期时点；到期后按 `branch` 可见范围处理 |
| publicSummary | string | 否 | -- | 对外展示的公开摘要；不得写入成员个人数据 |
| contentVersion | number | 否 | `1` | 党委原件的内容版本；支部副本按 `sourceVersion` 对齐 |
| sourceActivityId | string\|null | 否 | `null` | 党委活动原件 id；非空表示本行是下发副本 |
| sourceVersion | number\|null | 否 | `null` | 副本对应的原件 `contentVersion` |
| sourceSyncedAt | string (ISO)\|null | 否 | `null` | 副本最近一次与原件对齐的时间 |
| adoptedAt | string (ISO)\|null | 否 | `null` | 支部采纳该下发活动的时间 |
| adoptedBy | string\|null | 否 | `null` | 采纳人 personId |

> **设计注记（活动写入表单必有地点字段，出处见 insights §6.6）**：活动写入表单不得只含日期而没有地点——"什么时候"和"在哪里"是参与者最基本的信息需求，缺少任何一个，表单就是不完整的。适用：任何活动写入/编辑表单设计，与字段表 `location` 行（含线上会议链接场景）配套阅读。

**活动存储状态：**

| 状态值 | 含义 | 说明 |
|---|---|---|
| `draft` | 草稿 | 可编辑，尚未发布 |
| `published` | 已发布 | 已通知相关人员 |
| `ongoing` | 进行中 | 活动正在执行 |
| `completed` | 已结束 | 执行完毕（字面值仅用于存储，展示一律用下方生命周期派生态） |
| `cancelled` | 已取消 | 仅存于存储层字面值；展示态由下方生命周期表 `cancelled` 行派生（`status='cancelled'` → 徽章「已取消」） |

**活动生命周期展示态：**

> 页面展示态由 `deriveActivityLifecycleStatus(activity, allTasks)` 派生（复用执行态判定 + `checkActivityCloseConditions` 关闭条件），不直接读 status 字面值。全站活动徽章统一按此展示。

| 生命周期态 | 判定条件 | 徽章语义 |
|---|---|---|
| `draft` | `status='draft'` | 草稿 |
| `published` | 已发布未开始 | 已发布 |
| `ongoing` | 执行中（含关联任务执行中） | 进行中 |
| `pending_archive` | 执行完毕但产出（考勤/材料/宣传）缺失 | 待归档（悬停显示缺项清单） |
| `executed` | 执行完毕且产出齐备 | 已执行 |
| `archived` | `archived=true` | 已归档 |
| `cancelled` | `status='cancelled'` | 已取消 |

> "已完成"不再作为活动状态字面值出现。

#### 2.1.1 子记录关联结构 (SubRecord)

> 子记录是主记录的纵向扩展，支持考勤、材料、宣传三种类型的结构化附属数据。

**主记录与子记录的树形关联：**

```
ActivityRecord (主记录)
├── id, title, type, date, location
├── executor, createdBy, createdAt
└── subRecords[]
    ├── { type: "attendance", items: [...] }    // 考勤子记录
    ├── { type: "materials", items: [...] }      // 材料子记录
    └── { type: "publicity", items: [...] }      // 宣传子记录
```

> 此树形结构为概念模型，仅示意主记录与子记录的关联结构，实现层完整字段以 2.1 节字段表为准。

**子记录类型定义：**

| type 值 | 中文 | items 内容 | 对应实现层数据 | 写入角色 |
|---|---|---|---|---|
| `attendance` | 考勤子记录 | 出勤记录列表 | AttendanceRecord（见 §2.5） | 纪检委员 |
| `materials` | 材料子记录 | 交付物列表 | FileSpaceRecord（category 非 publicity 类） | 深度参与者（组织者打包提交）；实现层暂为党小组组长/宣传委员 |
| `publicity` | 宣传子记录 | 宣传素材列表 | FileSpaceRecord（category 为 publicity 类） | 宣传委员 |

**子记录关键规则：**

| 规则 | 说明 | 实现要求 |
|---|---|---|
| **自增表格** | 每种子记录类型支持动态添加行 | UI 层提供行级增删操作，数据层支持 items 数组动态 push/splice |
| **统一绑定** | 所有子记录通过 `parentId` 绑定到主记录 `id` | 子记录必须包含 `parentId` 字段（对应实现层 `activityId`），查询时按此字段过滤 |
| **权限继承** | 子记录的操作权限继承自主记录的当前管理者角色 | 子记录不单独设权限，由主记录的 `can()` 结果决定读写权限（见 §2.2 角色权限数据） |
| **写入留痕** | 子记录项须含 `recordedAt`(ISO) + `recordedBy`(短 ID) | push 时写入当前时间与操作人；详情面板字段表追加「时间」列展示（时间戳全由表单写入，非系统派生） |

#### 2.1.2 活动分类体系

> **设计理念**：活动顶层分类为两大类，三会一课固定分类，主题党日使用正交维度。
> **指示**（2026-07-31）：活动分类应清晰表达层次关系，避免视觉混乱。

**活动顶层分类**：

**1. 三会一课**（固定分类，无正交维度）

- 支部党员大会
- 支委会
- 党小组会
- 党课

> **组织生活会**是**会议内容**（如开展批评与自我批评），不是三会一课的子类：组织生活会由三会之一召开（支部党员大会开组织生活会 / 党小组会开组织生活会均可），**形式归入三会一课系、内容不单独成类**。故：不进查询子类 chips、不进写入表单（活动名称写"XX组织生活会"即可表达）；**独立场景与形式映射均已取消**——组织生活会**不再单列场景**、随所承接的三会形式走；颜色/简称/图例仍按三会一课系（党建红）呈现（按**活动类型键**「组织生活会」取值）。

**2. 主题党日**（使用正交维度）

- **维度1：共建性质**（独立开展 / 共建开展）— 决定对接工作
- **维度2：是否外出**（校内 / 校外）— 决定后勤工作（约车、订餐等）
- **维度3：活动载体**（理论学习 / 实践参访 / 交流座谈 / 其他，多选）— 影响实施细节

**视觉表达规范**：

| 元素 | 规范 | 说明 |
|------|------|------|
| **日历简称** | 三会一课：党会（支部党员大会/支委会/党小组会）、党课<br>主题党日：党日 | 格子宽度受限，使用2字简称 |
| **颜色方案** | 三会一课：党建红 #CE1126<br>主题党日：党建金 #D4AF37 | 顶层分类颜色，不细分 |
| **图例显示** | 顶层显示：三会一课、主题党日两大类<br>不显示子分类 | 避免层次混乱 |

**数据结构映射**：

```javascript
// 三会一课数据结构
{
  scenarioId: 'branch-party-meeting', // 支部党员大会
  // 或 'branch-committee'（支委会）
  // 或 'party-group-meeting'（党小组会）
  // 或 'party-lecture'（党课）
}

// 主题党日数据结构（正交维度）
{
  scenarioId: 'theme-party',
  isJoint: false,           // 共建性质
  isOutdoor: false,         // 是否外出
  carriers: ['理论学习'],    // 活动载体（多选）
  carrierOther: null,       // 其他载体（需支书权限）
}
```

#### 2.1.3 活动工作组与系统授权边界

活动工作组成员关系只记录组织者和深度参与者，成员仍保留原党小组归属。主题党日的一般参与者来自报名记录，与工作组成员可在活动名单视图并列显示，但不合并成同一种数据关系。组织者身份用于标明本活动责任，不因此自动获得系统操作权；确需代录考勤、管理任务或提交产出时，由有权管理者通过授权语义接口单独授予、调整或撤销，并记录操作者与时间。参加资格、组织落点和系统权限是三个不同维度。

活动组织落点只有两档：`party-group`（本组活动由本组组长从组长台创建，须有唯一承办党小组）与 `branch`（支部级法定会议由支书/副支书或党委创建）。跨组招募不是第三落点，只由 `recruitmentScope='cross-group'`＋`crossGroupCoordinatorId` 表达，并由组织委员协调。工作组成员关系不会自动形成报名或应到名单；主题党日按报名状态与线下意向计算，三会一课使用正式应到名单。活动参加范围可包含本支部其他党小组成员。

### 2.2 角色与权限数据

> 角色类型定义位于 [core/base/state.js](../../../docs/src/core/base/state.js#L18-L28)，标签/颜色位于 [core/domain/constants.js](../../../docs/src/core/domain/constants.js)
> 权限的详细解释见 [SYSTEM_ROLE_PERMISSION.md](../../02_institution/SYSTEM_ROLE_PERMISSION.md)（§9a0 角色键全表 / §9a~§9g 权限矩阵与赋权链）。本节为该权威源在数据层 ACL 中的切面视图，冲突时以权威源为准。

#### 2.2.1 角色常量定义

> **角色键权威见 [SYSTEM_ROLE_PERMISSION.md §9a0](../../02_institution/SYSTEM_ROLE_PERMISSION.md) / `core/domain/constants.js ROLE_KEYS`（代码层单一事实源：13 键 = 11 业务键 + 2 遗留键），本表仅记录字段枚举与展示分组，冲突时以权威源为准。**

| 角色键 | 中文标签 | 首页日历角色分组 | 所属分类 |
|---|---|---|---|
| `participant` | 默认参与者 | participant | 参与层 |
| `leader` | 党小组组长 | manager | 支委（组长） |
| `org-commissioner` | 组织委员 | manager | 支委 |
| `prop-commissioner` | 宣传委员 | manager | 支委 |
| `disc-commissioner` | 纪检委员 | manager | 支委 |
| `organizer` | 组织者 | manager | 项目角色 |
| `deep` | 深度参与者 | manager | 项目角色 |
| `secretary` | 党支书 | manager | 支委（支书） |
| `deputy-secretary` | 副支书 | manager | 支委（副支书） |
| `party-staff` | 党委组织员 | -- | 组织级角色（院系党委，不属于任一支部） |
| `commissioner` | 条条委员 | -- | 遗留键（ROLE_LEGACY_KEYS；业务语义见下方 COMMISSIONER_ROLES 集合） |
| `initiator` | 发起人 | -- | 遗留键（ROLE_LEGACY_KEYS，无独立角色语义，兼容兜底） |
| `global` | 全局视图 | global | 参考指南专用（state.js ROLE_TYPES 键，非业务角色键） |
| `all` | 全体相关 | participant | **非角色键**：已自 `ROLE_LEGACY_KEYS` 撤除（不是角色、解析不到具体人）；仅作参考指南参与者视角的展示键（参考指南显示兜底） |

> 注：`deputy-secretary` / `party-staff` 已入 `constants.js ROLE_KEYS`，但不在 state.js 首页日历 ROLE_TYPES 中——日历分组列对其按 `ROLE_PAGE_MAP` 归属展示（deputy-secretary → secretary.html 支书工作台；party-staff → party-committee.html 党委工作台，登录直达）。`organizer`/`deep` 无独立工作台页面（归入首页「我的角色」区块）。

**管理角色集合** (`MANAGEMENT_ROLES`): `leader`, `org-commissioner`, `prop-commissioner`, `disc-commissioner`, `organizer`, `deep`, `secretary`

**支委角色集合** (`COMMISSIONER_ROLES`): `commissioner`, `org-commissioner`, `prop-commissioner`, `disc-commissioner`

#### 2.2.2 ACL 基础规则与模块权限

> 权限矩阵、模块可见性、数据共享规则的完整定义见 [SYSTEM_ROLE_PERMISSION.md](../../02_institution/SYSTEM_ROLE_PERMISSION.md) + [MODULE_UI_DESIGN.md](../module/MODULE_UI_DESIGN.md)（历史模块可见性设计论证仍可读）。本节不重复展开，仅指向权威源。

**关键规则要点**（详细规则见权威源）：
- 基础 ACL 实现：[services/core/auth.js `AuthStore.canDo(personId, action, context)`](../../../docs/src/services/core/auth.js#L477-L496)（ROLE_PERMISSIONS + PROJECT_PERMISSIONS 并集判定；旧 domain.js `can()` 已移除）
- 特殊资源 `evaluation`（考察档案）: 仅 `secretary` 和 `org-commissioner` 可读写，其他角色绝对隔离
- 活动创建者按权限区分：本组活动由所属党小组组长写入，支书/副支书可建任意承办组活动；跨组只影响深度参与者招募范围（`recruitmentScope='cross-group'`）；服务端验证角色、支部、党小组和活动类型
- 工作组成员关系不授予系统权限；工作组授权另行留痕，服务端逐操作核验支部、活动和工作组范围
- 支委身份选择：sidebar "支委" 卡片 → 模态框选择 → `setState({ selectedRole })` → 工作台「我的职责」Tab 分组面板按角色显示对应支委面板
- 支书独占能力：党课布置、主持大会、全局视角切换、赋权管理（详见 SYSTEM_ROLE_PERMISSION.md §9b）

### 2.3 专班数据 (TaskForceRecord)

> 活动工作组与专班工作组共用工作组领域，但各自保留原有业务记录。活动工作组随活动创建；专班工作组围绕专班自身任务存在。跨组活动筹办组不改变成员的党小组归属，**也不改变活动的组织落点**——跨组只是参与/招募范围，活动仍有唯一承办党小组。当前数据库表为 `workgroups`、`workgroup_members`、`workgroup_grants`、`workgroup_tasks`、`workgroup_outputs`。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('tf')` | 唯一标识符，前缀 `tf_` |
| name | string | 是 | -- | 专班名称 |
| type | string | 是 | -- | 专班类型 |
| status | `'draft'\|'pending_review'\|'recruiting'\|'active'\|'completed'\|'archived'\|'dissolved'` | 是 | `'recruiting'` | 专班状态；canonical 单一源 `docs/src/core/domain/domain.js::TaskforceStatus / TASKFORCE_STATUSES`。直接流转仅 `recruiting → active`；发起/解散经 `submitForCommittee` / `applyCommitteeDecision`，终态为 `completed/archived/dissolved`。⚠ 与活动 status 是两套枚举，不共用 `published/ongoing/cancelled/pending-approval` |
| branchId | string | 是 | -- | 所属支部；服务端逐次校验关联记录的支部归属 |
| activityId | string\|null | 否 | `null` | 旧数据兼容字段；新专班围绕自身任务，不以此字段直接挂靠活动。活动上下文写入具体任务或产出 |
| workgroupId | string | 是 | `wg-taskforce-{id}` | 对应专班工作组 ID |
| task | string | 是 | -- | 专班主任务；兼容字段，同时作为 `workgroup_tasks` 的主任务镜像。创建时须登记，旧记录缺失时只由经办人核实后补录 |
| createdBy | string | 是 | -- | 创建者 ID |
| createdAt | string (ISO) | 是 | -- | 创建时间 |
| members | array | 否 | `[]` | 历史兼容镜像。新增和变更通过 `workgroup_members` 语义接口；新专班只登记组织者与深度参与者。遗留 `participant` 与旧 `contributions` 保留为待核历史分工事实，不转成成员、权限、结构化任务或产出，不自动迁移 |
| description | string | 否 | -- | 专班描述 |

> **字段核对**：mock/seed 另含展示字段 `manager`/`initiator`/`capacity`/`deadline`（见 [data/mock/taskforces.js](../../../docs/src/data/mock/taskforces.js) 样本）。新建专班围绕自己的工作组任务存在，不以 `activityId` 直接挂靠活动。

#### 2.3.1 工作组、成员、授权、任务与产出

| 记录 | 核心字段 | 约束 |
|---|---|---|
| `WorkGroup` | `id, branchId, kind, sourceType, sourceId, name, status, organizingScope?, hostGroupId?, recruitmentScope?, crossGroupCoordinatorId?, crossGroupCoordinatedBy?, crossGroupCoordinatedAt?` | `kind` 为 `activity` 或 `taskforce`；活动与专班分别保留自己的业务记录，工作组记录是二者之上的协作结构、不是独立业务对象。**考察记录以工作组为父对象（活动工作组/专班工作组）；`sourceType` 只是工作组类型的投影，不是独立父对象**。`status` 单一源 `domain.js::WorkgroupStatus / WORKGROUP_STATUSES`：活动工作组仅 `active/archived`，专班工作组随专班生命周期；写权限仅 `recruiting/active`，`draft/pending_review` 只读等待，`completed/archived/dissolved` 历史只读。跨组招募标记与协调人随活动创建写入；协调成败由组织台 `POST /workgroups/:id/coordinate` 留痕，不授予活动写权 |
| `WorkGroupMember` | `id, branchId, workgroupId, personId, role, status, crossGroup?, coordinatedBy?, coordinatedAt?, createdBy, createdAt` | 活动与专班工作组的 `role` 均为 `organizer/deep`；成员须属于同一支部。成员所属党小组≠责任党小组时，必须有 `recruitmentScope='cross-group'` 与协调人，否则服务端拒绝；通过后行上记 `crossGroup:true, coordinatedBy`。活动一般参与者单独记录为报名，不属于工作组成员；专班可有组织者/深度参与者入组申请，但不设一般参与报名或考勤。登记成员不自动授予系统权限 |
| `WorkGroupGrant` | `id, branchId, workgroupId, personId, templateKey?, permissionKeys[], status, grantedBy, grantedAt, revokedBy?, revokedAt?` | 独立授权留痕；可套用建议模板后调整；服务端按支部、活动与工作组范围校验每项操作 |
| `WorkGroupTask` | `id, branchId, workgroupId, title, status, activityId?, capabilityPackageId?, isPurpose?` | `status` 为 `open/in_progress/completed/cancelled`；主任务 `isPurpose` 唯一。每个工作组至少有一项经确认的任务才可收尾。关联活动/能力包须同支部 |
| `WorkGroupOutput` | `id, branchId, workgroupId, taskId?, activityId?, capabilityPackageId?, title, submittedBy, submittedAt, status` | 产出可关联任务、活动与能力包；跨支部或跨工作组引用由服务端拒绝。收尾需所有已登记产出完成登记 |

#### 2.3.2 schema v11：可下推列与影子子表（非权威源）

> 2026-10-23 批次 504（第九轮 schema 方案）。**JSON 主表仍是唯一权威源**；以下结构只用于读过滤下推、分页与切表准备。

| 结构 | 内容 | 边界 |
|---|---|---|
| generated VIRTUAL 列 | `attendances(branch_id,status,person_id,activity_id)`、`inspections(branch_id,activity_id)`、`notices(branch_id)`、`activities(branch_id,status)`、`todos(branch_id)` | 由 `json_extract(data, …)` 生成；只读，不参与业务写入。**一律 VIRTUAL、不是 STORED**——SQLite 不允许给**已有数据**的表 `ALTER … ADD … STORED`；读时计算、可建复合索引 |
| 复合索引 | `(branch_id,status)`、`(branch_id,person_id,activity_id)`、`(branch_id,activity_id)` 等 | 查询结果须与「整表读 + JS 过滤」逐行等价（`perf-index-equivalence`） |
| `agenda_items` | `id` 主键 + `data` JSON（`activityId / seq / item / kinds / result …`） | **影子表**：由活动 `agenda[]` 回填/双写；读仍走 JSON |
| `taskforce_contributions` | `id` 主键 + `data` JSON（`taskforceId / workgroupId / personId / desc / by / at / verified*`） | **影子表**：由 `taskforces.members[].contributions[]` 回填/双写；读仍走 JSON |

**切表判据（全真才可切 · 可执行版＝`server/scripts/audit/schema-split-readiness.mjs`）**：**C1 规模**——单行 JSON `MAX(LENGTH(data))` > 256KB 或 p95 > 32KB 或单表 > 5000 行或 JSON 总量 > 2MB（任一）；**C2 冲突**——同一行 7 天内乐观锁 409 ≥ 3 次（读数＝`snapshot_conflicts` 埋点）；**C3 查询**——`agenda` / `contributions` 子项在 ≥ 2 个读口被按子项过滤/统计；**C4 影子稳定**——影子连续 7 天**每天** `mismatch=0` 且四写路径双写 100%；**C5 制度前置**——`B-500-4` 保留期已裁。**C1–C3 任一 ＋ C4、C5 全真**才可把权威源从 JSON 主表切到子表；未全真时读路径保持 JSON。

**工作组创建、权限与生命周期**：活动工作组随活动创建；专班工作组围绕自身任务创建，专班可由能力包承载，也可由一次性任务触发。活动工作组不是独立业务对象，活动记录仍是活动业务的唯一载体；活动组织落点 (`party-group/branch`)、参加资格和系统授权是不同维度。党小组组长只能创建本组活动；支书/副支书可建任意承办组活动，且须选择唯一承办党小组；支委会、党员大会、党课等支部级法定会议单列 `branch`，不塞党小组。组织者一般由承办党小组承担，他组同志须留例外说明；深度参与者可按需跨组招募，但必须有招募标记与组织委员协调人，成员行记 `crossGroup/coordinatedBy`。组织者与深度参与者是并列成员角色；具体操作权限经独立授权接口授予并留痕。活动、成员、任务和产出等跨记录写入都须由服务端校验支部归属。

工作组收尾以全部登记任务和产出闭合为准；考察依托工作组存在，是否要求提交按事项规则，不因建组自动触发。纪检考察与支委会表决只在制度、议程或该事项明确要求时触发。能力包停用后禁止新建事项，在办事项可以完成，历史只读保留。党委负责目录/模板，支部自主采纳模板版本。

#### 2.3.2 专班 / 工作组状态 canonical 集合（2026-10-20 · R4-D03）

> 状态集合由 UI 流程反推，不再以旧数据已有值作为保留理由。单一源：`docs/src/core/domain/domain.js`
> （`TaskforceStatus` / `TASKFORCE_STATUSES`、`WorkgroupStatus` / `WORKGROUP_STATUSES`）。

| 分类 | 状态 | UI / 授权判据 |
|---|---|---|
| 未开放（只读） | `draft`、`pending_review` | 草稿 / 已报送支委会待表决；页面可查看、可删除或改后重报，工作组不授予写权限 |
| 在办（可写） | `recruiting`、`active` | 招募中 / 运行中；工作组成员、授权、任务与产出写口仅在此两态放行 |
| 终态（历史只读） | `completed`、`archived`、`dissolved` | 已完结 / 已归档 / 已解散；收尾与表决解散后的历史保留态 |

- **状态机**：`draft|pending_review --支委会发起表决通过--> recruiting`（未通过 → `draft`）；`recruiting --招募结束--> active`；`active --收尾/表决通过--> dissolved`（表决未通过 → `active`）。`completed/archived/dissolved` 不再回退。
- **授权单一源**：`docs/src/services/core/auth.js::canDo` 与服务端 `hasWorkgroupPermission` 只认 `WORKGROUP_WRITABLE_STATUSES`；成员/授权/任务/产出写口对 `draft/pending_review` 返回 409，对终态返回「历史只读」。
- **迁移映射**：历史别名 `in_progress` → `active`；未知状态不得原样复制，一律映射为 `draft` 并标记 `migrationState='pending-review'` 待人工核对。
- **与活动状态分离**：活动使用 `draft|pending-approval|published|ongoing|completed|cancelled`（页面展示态另由 `deriveActivityLifecycleStatus` 派生）。不得把活动的 `published/ongoing/cancelled/pending-approval` 写入专班或工作组 status。

**能力包目录**：`docs/src/core/domain/capability-packages.js` 是当前静态目录入口。能力包记录所属页面、工作流块、产出块、制度依据状态、适用范围、配置权、依赖和版本。`required/optional/local/pending` 是适用范围属性；制度依据尚未核实时保留 `pending`。党委维护目录与模板，支部自主选择并采纳模板版本。目录编辑和模板发布的专用管理界面尚未建立。T1–T3 是术语授权层级，不作为功能等级。

**项目角色与系统授权分离**：遗留键 `sop_org_os_assigned_roles` 已删除。活动 `assignments` 与专班 `members` 仍为兼容镜像；规范成员关系存于 `workgroup_members`，系统权限另存于 `workgroup_grants`。任何工作组成员身份都不会自动扩大系统权限。授权与撤销均写明操作人和时间；历史文本中的「赋权」与「授权」同义。

```js
// 兼容镜像（运行时仍同步，逐步转由标准化成员关系表提供成员主源）
activity.assignments: Array<{ personId, role: 'organizer' | 'deep' | 'participant' }>
taskforce.members:    Array<{ personId, role: 'organizer' | 'deep' | 'participant', contributions?: string[] }>
// 标准主源：workgroup_members；权限主源：workgroup_grants
```

**专班工作组成员展示**：由 `workgroup_members` 渲染；组织委员工作组页按专班工作组为主对象展示，报名、活动任务与产出作为关联视图。

### 2.4 系列活动数据 (SeriesRecord)

> 长期活动/系列活动属于时间维度的重复模式，与任务工作组和随活动创建的活动工作组相区分。

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | string | 是 | `series-{timestamp}` |
| title | string | 是 | 系列活动名称 |
| scenario | string | 是 | 组织场景 |
| activityType | string | 是 | 活动形式 |
| direction | `'top-down' \| 'bottom-up'` | 是 | 发起方向 |
| hostGroup | string | 否 | 承办党小组 |
| recurrenceRule | object | 是 | `{frequency, interval, startDate, endDate?}` |
| subActivityIds | string[] | 是 | 展开后的子活动 ID 列表 |
| organizerName | string | 否 | 组织者 |
| deepParticipantName | string | 否 | 深度参与者 |
| archived | boolean | 否 | 全部子活动完成→true→归档 |
| createdAt | string (ISO) | 是 | 创建时间 |

**边界关系**：
- **活动** (ActivityRecord)：一次活动，带组织落点（`party-group`/`branch`）与深度参与者招募范围（`group`/`cross-group`）；需要协同即随活动建立活动工作组
- **系列活动** (SeriesRecord)：时间重复模式，仍关联多条独立活动记录
- **专班工作组** (TaskForceRecord)：围绕一类任务或产出组织协作，可跨时间；是否表决由制度或具体议程要求决定

### 2.5 考勤数据 (AttendanceRecord)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js#L35-L46)（AttendanceRecord typedef）
> **字段命名说明**：人员标识统一为 `personId`（与 AttendanceRecord typedef 一致）。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId()` | 唯一标识符 |
| activityId | string | 是 | -- | 所属活动 ID |
| personId | string | 是 | -- | 参会成员人员 ID（统一命名 personId） |
| status | `'present'\|'absent'\|'leave'\|'made_up'` | 是 | -- | 出勤状态（出席/缺席/请假/已补） |
| recordedBy | string \| null | 否 | `null` | 记录人用户 ID（纪检委员）。2026-11-02 批次 527：种子大量为 null、上传/确认由运行时动作写入 ⇒ optional |
| recordedAt | string (ISO) | 是 | -- | 记录时间 |
| confirmed | boolean | 否 | false | 是否已确认（纪检 / 支书 / 副支书确认；**独立于上传位**） |
| confirmedBy | string | 否 | -- | 确认人 user ID；确认**不改** `recordedBy`（上传人留痕） |
| confirmedAt | string (ISO) | 否 | -- | 确认时间 |
| studentId | string | 否 | -- | 学号（**派生**：按 personId 从人员档案现取，种子不落死值） |
| developStage | `'积极分子'\|'发展对象'\|'预备党员'\|'正式党员'` | 否 | -- | 发展阶段（**派生**：人员档案同名字段；统一中文枚举） |
| partyGroup | string | 否 | -- | 所属党小组（**派生**：人员档案同名字段） |

**人 × 活动关系**：考勤不是两份互不相关的“人员清单”和“活动清单”，也不是把人员表原样转置；每条考勤事实是一个 `(activityId, personId)` 关系，表达某人在某场活动中的状态。因此矩阵的格子承载关系状态，行列是两个维度的索引。展示人员集取冻结应到人员与已有考勤人员并集，活动集取有冻结名单或考勤事实的活动；应到但未记录显示“未录”，不在冻结名单显示“非应”，没有冻结名单时显示“待冻”。

**活动应到快照与统计口径**：`attendance_rosters` 以活动 ID 唯一保存冻结的原应到人员列表，包含 `branchId, activityId, personIds[], frozen, version, frozenBy, frozenAt`；冻结后不可原位覆盖。冻结前按活动类型和支部/党小组范围形成原应到名单。主题党日再按报名事实校正：组织者/深度参与者只有在报名已通过、未作废且明确选择线下时纳入；明确选择不线下者从原应到名单移除；一般参与者已通过且未作废的报名默认线下并纳入。三会一课不要求报名，仍按正式应到名单。考勤事实以活动和人员为唯一组合；统计时以冻结名单与实际到场人员去重并集为应到范围，因此实际到场者即使不在原党小组名单也会计入。请假、缺勤继续留在分母；工作组成员身份本身不自动成为应到依据。出勤率以该并集为分母、到场/已补为分子；录入覆盖率以已有考勤记录数为分子。未冻结原名单时标注暂估，不把当前名册倒推成历史应到名单。

**出勤状态枚举：**

| 值 | 中文 | 说明 |
|---|---|---|
| `present` | 出席 | 按时到场 |
| `absent` | 缺席 | 未到场（触发补课机制，T+7 内完成） |
| `leave` | 请假 | 事假须提前1天申请；病假可事后补假 |
| `made_up` | 已补 | 补课完成后考勤状态变更为"已补"（补课任务结构见 §2.8 MakeupTask） |

**发展阶段枚举（统一中文）：**

> 系统身份不考虑【入党申请人】这一档，仅保留 积极分子/发展对象/预备党员/正式党员；【入党申请人】人员并入积极分子。关于页仍保留"从入党申请人到正式党员"的完整党章流程叙事（宣传教育用途，非系统身份档位），其中须点明"递交入党申请书须年满十八周岁"这一时间前提。

| 值 | 说明 |
|---|---|
| `积极分子` | 入党积极分子 |
| `发展对象` | 发展对象 |
| `预备党员` | 预备党员 |
| `正式党员` | 正式党员 |

#### 2.5.1 考察数据 (InspectionRecord)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js#L165-L177)（InspectionRecord typedef），持久化域 `mockDB.inspections`（`domain.js`，随全量键 `workflowos_branch_db_v1` 持久化）。考察记录用于记录制度、议程或具体事项明确要求的考察工作，不是所有工作组/活动的通用必经步骤；**考察记录以工作组为父对象（活动工作组/专班工作组），`sourceType` 只是工作组类型的投影，不是独立父对象**；组织者/深度参与者与考勤事实分开建模（见本文 §3.3）。

> **父键与展示快照（R4-D04）**：活动考察以 `activityId` 为父键；专班考察以 `workgroupId` 为父键（`taskforceId` 为兼容快照）。`sourceName` **只是展示快照**——关联、查询、成员/支部校验、确认/删除写门一律不得再按名称匹配，专班改名或同名都不会断链/串数据。历史记录无法回填父键时置 `legacy:true` 只读。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('insp')` | 唯一标识符，前缀 `insp_` |
| sourceType | `'activity'\|'taskforce'` | 是 | -- | 考察来源类型：活动 or 专班 |
| activityId | string | 否 | -- | 关联活动 ID（sourceType='activity' 时必填） |
| workgroupId | string | 否 | -- | **稳定父键**：考察所挂工作组 ID（sourceType='taskforce' 时必填） |
| taskforceId | string | 否 | -- | 专班业务 ID 兼容快照（只读；关联与权限走 workgroupId） |
| sourceName | string | 否 | -- | **仅展示快照**（sourceType='taskforce' 时为专班名称）；不得作为关联/查询/权限键 |
| legacy | boolean | 否 | -- | 历史记录无法回填父键时为 `true`：只读，不参与写门与确认/删除 |
| personId | string | 是 | -- | 人员 ID（引用 people.js）；必须是该考察所挂工作组的成员 |
| level | `'organize'\|'deep'` | 是 | -- | 考察层级（仅组织者与深度参与者有考察记录） |
| role | string | 是 | -- | 分工角色+描述（如：策划+全流程统筹、视频制作、PPT 设计） |
| recordedBy | string | 是 | -- | 记录人 personId |
| recordedAt | string (ISO) | 是 | -- | 记录时间 |
| status | `'pending'\|'confirmed'` | 否 | `'pending'` | 考察确认状态（纪检委员确认后录入考察总表） |

> **写入/确认链路**：仅在事项明确要求考察时，按其授权流程写入并由纪检委员处理；不得仅因建立工作组而自动派生考察要求。既有党小组活动/专班考察数据与入口保留，具体流程见纪检委员指南。考察依托工作组：活动工作组的考察挂活动工作组（`activityId`），专班工作组的考察挂专班工作组（`workgroupId`）；没有工作组就没有考察对象。新建专班考察必须写入 `workgroupId`；历史记录由启动迁移回填，无法回填者标 `legacy:true` 只读。

### 2.6 分工数据 (AssignmentRecord)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js)

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId()` | 唯一标识符 |
| activityId | string | 是 | -- | 所属活动 ID |
| workName | string | 是 | -- | 工作名称 |
| workDescription | string | 是 | -- | 工作描述 |
| ddl | string (ISO) | 是 | -- | 截止日期 |
| assigneeId | string | 是 | -- | 被分配人 ID |
| status | `'pending'\|'in_progress'\|'completed'` | 是 | `'pending'` | 分工状态 |
| createdBy | string | 是 | -- | 创建者 ID |
| createdAt | string (ISO) | 是 | -- | 创建时间 |
| completedAt | string\|null (ISO) | 否 | `null` | 完成时间 |

### 2.7 产出物 (OutputRecord)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js)（`OutputType` / `OUTPUT_ROUTES` / `deriveOutputRoute`）
> 产出物定向路由（spec §5.5/§8）：投递去向由产出类型派生，系统自动执行，组织者只见「提交」不见「发送对象」。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| type | OutputType | 是 | -- | 产出物类型（考勤/考察/宣传材料/复盘/工作量/思想汇报等） |
| title | string | 是 | -- | 产出物名称 |
| submittedBy | string | 是 | -- | 提交人 ID |
| submittedAt | string (ISO) | 是 | -- | 提交时间 |
| status | `'pending'\|'submitted'` | 是 | `'pending'` | 提交状态 |
| routedTo | string | 是 | 类型派生 | 系统定向投递去向——由 `deriveOutputRoute(type)` 派生，非人工录入 |

**路由表（OUTPUT_ROUTES，固化在 domain.js）**：

| 产出物 | 上游产出方 | 系统定向投递 | 最终沉淀 |
|--------|-----------|-------------|---------|
| 考勤数据 | 组长·组织者上传 / 纪检一体 | 纪检确认 → 考勤明细 | 组织/宣传只读同源 |
| 工作考察记录（事项要求时） | 按事项授权的负责人 | 纪检确认 → 考察总表 | 组织委员按职责建档 |
| 专班考察（事项要求时） | 按事项授权的负责人 | 纪检确认 → 考察总表 | 组织委员按职责建档 |
| 宣传材料 | 宣传委员拍摄 / 组织者打包提交（深度参与者素材） | 宣传委员归档 | 产出物查看区 |
| 复盘总结 | 组织者 | 纪检批注/确认 | 活动关闭前置 |
| 工作组任务与产出 | 工作组成员/负责人 | 工作组任务、产出记录 | 工作组收尾与只读历史 |
| 思想汇报 | 党员本人 | 组织委员归档 | 个人档案（不经纪检/宣传） |

> **同一套数据**：产出物区与各录入入口读取同一份数据（`parent_record[byproduct] == 各入口读取值`），不重复录入。

### 2.8 补课任务 (MakeupTask)

> 类型定义位于 [makeup.js](../../../docs/src/services/activity/makeup.js)（`autoGenerateMakeupTask` 动态生成）

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `'mk_' + Date.now() + '_' + personId` | 唯一标识符，前缀 mk_ |
| personId | string | 是 | -- | 需补课人员 ID |
| activityId | string | 是 | -- | 关联活动 ID |
| attendanceRecordId | string | 是 | -- | 关联考勤记录 ID |
| activityName | string | 是 | -- | 活动名称（冗余字段，方便展示） |
| personName | string | 是 | -- | 人员姓名（冗余字段，方便展示） |
| absentDate | string (YYYY-MM-DD) | 是 | -- | 缺勤日期 |
| deadline | string (YYYY-MM-DD) | 是 | -- | 补课截止日期（缺勤后 T+7） |
| status | `'pending'\|'completed'` | 是 | `'pending'` | 补课状态 |
| isMandatory | boolean | 是 | -- | 是否刚性考勤（三会一课/主题党日为刚性） |
| proofContent | string\|null | 否 | `null` | 补课证明内容 |
| createdAt | string (ISO) | 是 | -- | 创建时间 |
| completedAt | string\|null (ISO) | 否 | `null` | 完成时间 |

### 2.9 消息（Notice：公告 / 系统通知 / 私信）
> 类型定义与字段口径单一源：[notice.js](../../../docs/src/services/governance/notice.js) 的 `kindOf` / `_normalizeNotice` / `listMessages` / `archiveForViewer`。一条消息只有一个身份，不再按「模块」分页。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id / title / content | string | 是 | -- | 唯一标识 / 标题 / 正文 |
| kind | `'announcement'\|'system'\|'message'` | 是 | 由来源归一 | 单一身份：公告 / 系统通知 / 私信；`kindOf()` 归一，历史行按此迁移 |
| systemKind | string | 系统通知必填 | 由写入侧 kind 写入 | 来源系统通知 kind（如 `project-auth-granted`）；受众策略与存量迁移按此识别 |
| priority / publishDate | string | 是 | `'normal'` / 当天 | 优先级（urgent / normal / low）与发布日 |
| expireDate | string \| null | 否 | 派生 | 目标为活动时＝活动日 + 收尾窗口（`deriveNoticeExpiry`）；过期即系统归档 |
| audience / audiencePersons / actionRoles | array | 系统通知至少一项必填；公告可空 | `[]` | 受众三源：sentinel / 角色键、到人 personId、行动角色；命中任一即可见。**空数组不得视为广播**；广播必须显式 `audience:['all']`。`project-auth-granted` 必须写 `audiencePersons=[targetPersonId]`（仅被赋权人） |
| targetType / targetId | string | 系统通知与私信必填，公告可空 | -- | 对象坐标（activity / taskforce / thoughtReport）；非公告必须有坐标 |
| reads | string[] | 是 | `[]` | 逐人已读 personId；读侧 `read` 布尔＝当前人在此表内 |
| archivedBy / archived | string[] / boolean | 是 / 否 | `[]` / `false` | 逐人归档（可恢复）与系统归档（随活动归档 / 过期，不可恢复） |
| replyTo / fromPersonId | string \| null | 否 | `null` | 私信回复线程原信 id；发件人 personId（私信仅收发双方可见） |
| publishScope | `'branch'`\|`'login'`\|`'public'` | 否 | 读侧缺省 `'branch'` | 发布可见范围：仅本支部 / 登录可见 / 公开可见（2026-11-08 批次 536） |
| publishExpiresAt | string (ISO)\|null | 否 | `null` | 公开发布的到期时点；到期后按 `branch` 可见范围处理 |
| publicSummary | string | 否 | -- | 对外展示的公开摘要；不得写入成员个人数据 |

### 2.10 经验沉淀 (ExperienceDeposit)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js)

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId()` | 唯一标识符 |
| title | string | 是 | -- | 经验总结标题 |
| content | string | 是 | -- | 经验内容 |
| category | string | 是 | -- | 分类 |
| sourceType | `'activity'\|'taskforce'\|'standalone'` | 是 | -- | 来源类型 |
| sourceId | string | 否 | -- | 来源 ID |
| createdBy | string | 是 | -- | 创建者 ID |
| createdAt | string (ISO) | 是 | -- | 创建时间 |

### 2.11 制度文件引用 (ComplianceReference) —— **已于 2026-10-02 删除**

> ⚠ **本表已删除**（批次 342 · 支书裁「甲」· `CRUD-1`：死表——无 UI 消费方 / 无写口 / 无字段契约；删表走 `server/db.js` 的 `v2` `DROP TABLE` 迁移）。**下表为删除前的历史字段契约，留档不删**（原位改注以**保行数**——`README-server.md` 有 45 处行号引用指向本文件）。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId()` | 唯一标识符 |
| title | string | 是 | -- | 文件标题 |
| description | string | 否 | -- | 文件描述 |
| category | `'institutional'\|'sop'\|'internal'` | 是 | -- | 分类：制度性文件/SOP/内部规范 |
| sourceType | string | 是 | -- | 来源类型 |
| path | string | 否 | -- | 文件路径 |
| referencedAt | string (ISO) | 是 | -- | 引用时间 |
| referrer | string | 是 | -- | 引用者 ID |

### 2.12 任务数据 (Task)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js#L65-L72)（Task typedef）

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('tsk')` | 唯一标识符，前缀 `tsk_` |
| activityId | string | 是 | -- | 所属活动 ID |
| title | string | 是 | -- | 任务标题 |
| status | `'pending'\|'in_progress'\|'completed'` | 是 | `'pending'` | 任务状态 |
| createdAt | string (ISO) | 是 | `new Date().toISOString()` | 创建时间（审计字段） |

### 2.13 应用状态数据 (appState)

> 定义位于 [core/base/state.js](../../../docs/src/core/base/state.js#L71-L93)（appState 对象）

| 字段名 | 类型 | 初始值 | 说明 |
|---|---|---|---|
| status | STATE 枚举 | `STATE.IDLE` (0) | 服务层状态：IDLE/LOADING/SUBMITTING/SUCCESS/ERROR |
| activities | Activity[] | `[]` | 内存活动列表快照 |
| tasks | Task[] | `[]` | 内存任务列表快照 |
| error | string\|null | `null` | 错误信息 |
| domain | string | `'activity'` | 当前域：'activity' 或 'organization' |
| role | string | `'all'` | 参考指南当前角色（由 selectedRole 推导） |
| activeModule | string | `'dashboard'` | 当前活动模块 |
| viewMode | string | `'list'` | 列表/详情双视图：'list' 或 'detail' |
| selectedActivityId | string\|null | `null` | 选中活动 ID |
| selectedDate | string\|null | `null` | 选中日期 |
| displayMonth | string | `_currentYearMonth()` | 显示月份 (YYYY-MM) |
| selectedRole | string\|null | `null` | 核心角色状态（null=未选择/默认参与者） |
| viewType | `'participant'\|'manager'\|'global'` | `'participant'` | 视图类型（由 selectedRole 自动推导） |
| viewArchived | boolean | `false` | 归档库独立视图标志 |

**STATE 枚举：**

| 枚举值 | 数值 | 含义 |
|---|---|---|
| `STATE.IDLE` | 0 | 空闲 |
| `STATE.LOADING` | 1 | 加载中 |
| `STATE.SUBMITTING` | 2 | 提交中 |
| `STATE.SUCCESS` | 3 | 成功 |
| `STATE.ERROR` | 4 | 出错 |

#### 2.13.1 动态角色上下文

> 本节为内容层文件治理规则（SNAPSHOT.md / TIMESTAMPS.md 的 [AI]/[工程师] 读写角色），非前端代码状态——不指向 state.js（state.js 的 ROLE_TYPES / MANAGEMENT_ROLES 见 §2.2.1，与本节无映射关系）。

本系统区分两种角色模型：**用户角色**（控制 Web UI 视图）和**动态文件角色**（控制 AI/人机 协作边界）。

| 上下文 | 角色 | 触发条件 |
|---|---|---|
| SNAPSHOT.md 活跃状态 | `[AI]` | SNAPSHOT.md 中 status="ACTIVE" 时 AI 可读写 |
| SNAPSHOT.md 归档状态 | `[工程师]+[AI]` | SNAPSHOT.md 归档后工程师可查 |
| TIMESTAMPS.md 自动更新 | `[AI]` | 周期性任务自动更新时 |
| TIMESTAMPS.md 人工维护 | `[工程师]+[AI]` | 人工维护时 |

**AI 可修改文件白名单：**

| 路径模式 | 说明 |
|---|---|
| `.ctx/TIMESTAMPS.md` | 时间戳记录 |
| `.ctx/SNAPSHOT.md` | 快照文件 |
| `.ctx/logs/` | 日志目录 |

### 2.14 SOP 场景模板 (Scenario)

> 定义位于 [sopData.js](../../../docs/src/workflow/sopData.js)

| 字段名 | 类型 | 说明 |
|---|---|---|
| scenarioId | string | 场景唯一 ID |
| title | string | 场景标题（含【领域分类】前缀） |
| domain | `'activity'\|'organization'` | 所属领域 |
| description | string | 场景描述（含考勤类型说明） |
| tasks | ScenarioTask[] | 任务列表 |

**ScenarioTask 字段：**

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| taskId | string | 条件 | 任务 ID（部分任务可省略） |
| title | string | 是 | 任务标题 |
| executor | string | 是 | 执行角色键 |
| supervisor | string\|null | 是 | 督办角色键（可为 null） |
| timeOffset | number\|null\|'flexible' | 是 | 距 T-0 的天数偏移（null = 无时间锚点，**不实例化**；'flexible' = **不设固定提前量、由组织者自定**，仍进任务链但不带日期锚点） |
| desc | string | 否 | 任务详细描述 |

**内置场景清单（共 7 个）：**

| scenarioId | 标题 | domain | 考勤类型 |
|---|---|---|---|
| `theme-party` | 党小组主题党日活动 | activity | 弹性考勤 |
| `branch-party-meeting` | 支部党员大会 | activity | 刚性考勤 |
| `party-group-meeting` | 党小组会 | activity | 刚性考勤 |
| `party-lecture` | 党课 | activity | 刚性考勤 |
| `branch-committee` | 支委会 | activity | 支委会不考勤 |
| `attendance-check` | 查考勤记录 | organization | -- |
| `feedback-handling` | 处理意见建议反馈 | organization | -- |

> **组织生活会不单列场景**（见 §2.1.2）：它**不是独立活动类型**，由承接它的三会形式承载（`content/02_institution/sop/常见工作场景快速指南.md:75`·），活动直接记承接它的那个三会形式的 `scenarioId`。

### 2.15 工作流定义 (Definition)

> 定义位于 [definitions.js](../../../docs/src/workflow/definitions.js)

**通用状态节点：**

| 状态名 | 中文标签 | 所属阶段 | 可编辑 | 超时(h) |
|---|---|---|---|---|
| DRAFT | 草稿 | 策划 | 是 | 168 (短期) / 336 (长期) |
| PENDING_EXPANDED | 待支委会审议 | 审批 | 否 | 48 (短期) / 96 (长期) |
| APPROVED | 已审议 | 审批 | 是 | 72 (短期) / 168 (长期) |
| PREPARING | 筹备中 | 筹备 | 是 | 72 |
| IN_PROGRESS | 进行中 | 实施 | 是 | 36 |
| COMPLETED | 已完成 | 收尾 | 是 | 96 (短期) / 168 (长期) |
| IN_REVIEW | 复核中 | 复核 | 否 | 120 (短期) / 168 (长期) |
| ARCHIVED | 已归档 | 归档 | 否 | 无 |

**长期活动专用状态：**

| 状态名 | 中文标签 | 所属阶段 | 说明 |
|---|---|---|---|
| GROUP_FORMING | 组建活动小组 | 组建 | 拆分活动小组，招募组织者+深度参与者 |
| SYNCING | 组织层同步 | 协调 | 内容同步 + 考勤考察 + 协调层运作 |

**活动分类维度：**

| 维度 | 值 | 说明 |
|---|---|---|
| duration | `short-term` | 一次性完成（参访、线下学习等） |
| duration | `long-term` | 长期打磨/多小组同步推进 |
| direction | `bottom-up` | 自下而上：党小组/成员自发发起的活动 |
| direction | `top-down` | 自上而下：支委/支书布置的任务 |
| direction | `either` | 两种发起方式均可 |

**活动属性标签：**

| 属性 | 值 | 说明 |
|---|---|---|
| isBrand | `true` | 品牌活动（**认定＝支委/党小组组长提案 → 支委会通过后确定**，不影响工作流选择） |
| isBrand | `false` | 普通日常活动 |

**3 套工作流定义模板：**

| 定义 ID | 标题 | duration | 状态数 | 状态 |
|---|---|---|---|---|
| `theme-party-day` | 主题党日活动 | short-term | 7 | active |
| `short-term` | 短期活动 | short-term | 7 | active |
| `long-term` | 长期活动 | long-term | 9 | active |

### 2.16 意见反馈数据 (IssueRecord)

> 意见反馈为支部内部闭环的 Issue 风格系统。登录后提交、读取和处置均限于所属支部；mock/本地形态使用 `issues.json` 与本机草稿/缓存，API 形态以服务端 `issues` 表为权威。

> 类型定义与权威实现位于 [issues.js](../../../docs/src/services/governance/issues.js)（IssueStore），权威源 `docs/data/issues.json`

| 字段名 | 类型 | 说明 |
|---|---|---|
| id / number | string / number | 唯一标识符（前缀 `issue-`）/ 自增序号（GitHub Issue 风格 `#N` 展示） |
| title / body | string | 标题 / 正文（痛点与建议详细描述） |
| scope | `'permanent'\|'global'\|'role'\|'scenario'` | 影响范围：底层架构/全局规则/支委分工/特定场景 |
| domain | `'institution'\|'activity'\|'workflow'\|'other'` \| null | 事项领域（`SOP-B-32`）：只给建议归口、不自动派单；枚举单一源＝`docs/src/services/governance/issues.js::ISSUE_DOMAINS` |
| types | string[] | 类型标签（如 `bug`） |
| status | `'open'\|'closed'` | 开放 / 关闭 |
| closedReason / closedAt | `'completed'\|'duplicate'\|'wontfix'\|'not_planned'` / string\|null | 关闭原因 / 关闭时间 |
| submittedBy / submittedAt | string | 提交人（**对外展示值**：匿名提交时恒为 `'匿名'`；实名时为短 ID）/ 提交日期 |
| _realPersonId | string \| 无 | **真实提交人 personId**（仅服务端匿名记录持有）。任何常规读出口一律不外泄；仅服务端受保护记录保留该字段。浏览器 mock 缓存与草稿不得持久化该字段，旧缓存读取时迁除。当前没有任何系统揭名入口，党委不得读取反馈内容或提交人身份；历史揭名留痕见 §2.29 |
| assignee / assigneeRole | string \| null | 支书指派对象（personId / 角色键，如 `u_org` / `'org-commissioner'`） |
| dispatchHistory | {from, to, by, at, note}[] | 指派历史时间线（from→to 变更记录） |
| milestone | string \| null | 里程碑 |
| reactions | {thumbsUp[], thumbsDown[], eyes[], hooray[]} | 表态反应（按人列表） |
| mentions / references | string[] | 提及 / 引用 |
| participants / commentCount | string[] / number | 参与人 / 评论数 |
| hidden / mergedInto | boolean / string\|null | 支书隐藏（不在公开列表显示）/ 合并去向（被合并的 source 置位） |
| comments | {id, author, authorRole, body, createdAt, kind, hidden, hiddenBy, hiddenReason, hiddenAt}[] | 评论时间线；kind：`comment`（普通评论）/ `reply`（支书正式答复，通知汇报人）/ `dispatch`（指派事件）/ `result`（处置结果）/ `verdict`（支书终审/合并事件）。注：工作汇报型 issue 自身 `kind='report'`（issue 级，非评论时间线 kind，见 issues.js addReport） |
| resultPending / resultSubmittedAt | boolean / string\|null | 待终审标记（处置结果提交后置位） |
| kind / reportCategory | `'report'` \| 无 / `'progress'\|'blocked'\|'ask'` | 工作汇报标记与分类（缺省＝意见反馈）。汇报带名、发往支书，走同一 `POST /issues` |
| workgroupId / sourceType / sourceId / sourceName | string\|null / `'activity'\|'taskforce'`\|null / string\|null / string | **仅工作汇报**的可选父键：关联活动或专班。服务端按工作组复核支部归属并现取源对象名称；个人汇报四项均为空 |

**受众口径（2026-10-21 支书裁定，覆盖批次 498 的「支书层」口径）**：内部汇报对**支委层（支书 / 副支书 / 组织 / 宣传 / 纪检委员）＋当事人（汇报人 / 被请求人 / 被指派人）＋该汇报所挂工作组的组织者＋汇报人所在党小组的组长**可见；隐藏 / 已合并反馈仍只对支书 / 副支书与处置人（按人 / 按角色指派）可见；其余公开反馈本支部成员可读。前后端共用 `docs/src/core/domain/issue-visibility.js::canReadIssue`（服务端 `GET /issues` 同源投影），不得只做支部过滤。汇报父键**可选**：有上下文的带上，不强制挂工作组；「支部向党委报告」仍是独立的 `ReviewRequest`（§2.23），不并入意见反馈。

**汇总口径**：汇报按组织关系提供只读汇总视图——活动 / 专班上下文按**工作组**汇总（组织者看本组），组长台按**党小组**汇总（组长看本组）；汇总使用同一批汇报，不复制、不另造数据。空态给 `—` 与下一步，不造假入口。

**匿名与范围口径（D-824）**：意见反馈必须登录后提交，并始终在提交人所属支部内读取和处置；支部账号不能跨支部读写，党委账号不读取列表、不代为提交，也不能揭名。匿名提交在支部工作人员的列表与详情中始终显示为「匿名」；服务端受保护记录保留真实提交人字段，但当前不提供任何系统揭名入口。无受保护服务端存储的浏览器 mock 只保留匿名业务内容，不持久化真实身份；升级时会清理本机旧匿名缓存与草稿中的身份字段。意见反馈不是向党委上报的通道。此规则不改变正式表决独立的「真无记名」机制。

**处理流程（GitHub Issue 风格）**：提交(open) → 支书审阅并指派（assignee + dispatchHistory，通知被指派人）→ 公开讨论（评论+表态，全员可参与）→ 被指派人提交处置结果（kind=`result`）→ 待终审（resultPending=true，支书工作台高亮）→ 支书终审：关闭(closed) / 重新开放(reopen)。

**派生显示状态**（UI 层派生，数据层不存储，实现 `deriveIssueDisplayState`）：`开放中` → `已指派`（有 assignee）→ `待终审`（resultPending 或已有 result 评论）→ `已关闭`。

> **意见反馈处置权设计**（倒写自 issues.js）——意见反馈处置权归支委会、由支书主持支委会：全员可参与开源讨论（issue.create / comment.add / reaction.toggle / mention / reference），但处置动作由支委会作出，系统上该动作**向支委层角色（支书 / 副支书 / 组织 / 宣传 / 纪检）开放**，类比 GitHub maintainer 拥有 merge/close 权（详见 [insights §2.2](../../insights/党支部管理与实务经验沉淀.md) 与 [COMMISSIONER_DUTY_FRAMEWORK §C.1b](../../02_institution/COMMISSIONER_DUTY_FRAMEWORK.md) 党课/意见反馈规则）。这是 P-012 分工的运行保障（支书仲裁）的落点。

| 处置动作 | 接口 | 说明 |
|---|---|---|
| 改状态/关闭 | `changeStatus` / `closeIssue` | 关闭原因 completed/duplicate/wontfix/not_planned；关闭备注记 verdict 评论；清除待终审未读 |
| 重新开放 | `reopenIssue` | 清除 closedReason/closedAt/resultPending |
| 指派 | `assignIssue` | 写 assignee/assigneeRole + dispatchHistory + kind=`dispatch` 评论 + 被指派人未读角标 +1 |
| 设置里程碑 | `setMilestone` | milestone 归支书管理 |
| 隐藏/取消隐藏 | `hideIssue` / `unhideIssue` | hidden 置位，公开列表不显示 |
| 合并 | `mergeIssue` | source 标记 mergedInto + hidden + closed(duplicate)；target 追加 merge verdict 事件 |
| 软隐藏评论 | `hideComment` | 评论 hidden=true，记录 hiddenBy/hiddenReason/hiddenAt |
| 编辑 | `editIssue` | 支书可编辑任意 issue |
| 草稿终审 | `approveDraft` / `rejectDraft` | new-issue/comment/reaction 三类型草稿：pending → approved（合并入 issues.json）/ rejected（含理由） |

**通知机制**：指派 → 被指派人工作台「我的处置」Tab 角标 +1（personId 维度未读）；处置结果提交 → 支书工作台「待终审」高亮；支书终审关闭/重开 → 清除对应未读。

> **人员 ID 规范**：`submittedBy`/`participants`/`assignee`/评论 `author`/`dispatchHistory` 等一律存**真实成员短 ID**（`p*`，如支书 `p13`／组织委员 `p11`），渲染层统一经 `PersonStore.getName()` 转中文姓名，禁止出现 `u_org_commissioner` 类长 ID 或直接展示原始 ID。**反馈指派/审计身份一律用真实成员 ID**（`u_*` 仅保留为系统账号登录身份）。issues.js 缓存版本为 `CACHE_VERSION 4`（键名仍为 `gsm1921-issue-cache-v3`）——版本不匹配即强制清除用户浏览器残留旧缓存。

### 2.16.1 复盘数据 (ReviewRecord)

> 类型定义位于 [domain.js](../../../docs/src/core/domain/domain.js)（ReviewRecord typedef + ReviewStatus 枚举）
> **设计依据**：活动复盘模板系统内表单 + 复盘状态枚举
> **数据流**：§3.1.2 第⑧步复盘监督（批注/打回/确认）+ 第⑨步补交/修改复盘

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | -- | 唯一标识符 |
| activityId | string | 否 | -- | 关联活动 ID（活动复盘时必填） |
| sourceType | `'activity'\|'taskforce'` | 否 | `'activity'` | 来源类型（专班复盘时为 'taskforce'） |
| sourceName | string | 否 | -- | 来源名称（专班复盘时为专班名称） |
| taskforceId | string | 否 | -- | 关联专班 ID（专班复盘时填写，与 sourceName 双保险定位） |
| organizerId | string | 是 | -- | 组织者人员 ID（须为活动/专班的实际 organizer） |
| progress | string | 是 | -- | 进度状态（如 '已完成'/'进行中'/'超时'） |
| overdue | boolean | 是 | `false` | 是否超时 |
| reviewStatus | `ReviewStatus` | 是 | `'未提交'` | 复盘状态（见下方枚举） |
| reviewContent | string | 否 | `''` | 复盘内容 |
| issues | string[] | 否 | `[]` | 待改进问题清单 |
| annotation | string | 否 | `''` | 批注内容（reviewStatus='批注中'/'已打回'时填写） |
| annotatedBy | string | 否 | -- | 批注人 personId（纪检委员） |
| annotatedAt | string (ISO) | 否 | -- | 批注时间 |
| submittedAt | string (ISO) | 否 | -- | 提交时间（reviewStatus 非'未提交'时填写） |
| confirmedAt | string (ISO) | 否 | -- | 确认时间（reviewStatus='已确认'时填写） |

> **专班复盘写入入口**：组织委员工作台·专班详情面板内联表单（专班状态 active 且未提交时显示）→ `addTaskforceReview()` 写入 `mockDB.taskforceReviews` + `persist()`，纪检委员工作台「复盘」tab 经 `reviewToDisplay()` 合并展示与批注。写入型标签：organizerId/submittedAt/reviewContent/issues 均为用户表单写入，非系统派生。

**复盘状态枚举：**

| 值 | 说明 | 流转 |
|---|---|---|
| `未提交` | 组织者未提交复盘 | 初始状态 |
| `已上传` | 组织者已提交复盘 | 未提交 → 已上传 |
| `批注中` | 纪检委员正在批注 | 已上传 → 批注中 |
| `已确认` | 纪检委员确认完成 | 批注中 → 已确认 |
| `已打回` | 纪检委员打回要求修改 | 批注中 → 已打回 → 已上传（重新提交） |

### 2.16.2 周期归档提交记录 (PeriodicArchiveSubmission)

> 通用资源与表分别为 `periodicArchives` / `periodic_archive_submissions`；业务入口位于“档案归档”。周/月是支部制度参数，策略版本与提交期次冻结在提交记录中。
> **历史迁移**：启动迁移将旧 `weekly_reports` 表中的记录原 ID、状态、字段和快照搬入通用表；旧 REST 路径 `/weeklyReports` 暂作同表别名。新写入只使用通用字段。
> **写入入口**：宣传委员工作台“档案归档”中的周期归档区（按支部策略预填期次）。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | -- | 唯一标识符（历史 ID 保持；新建使用 `pa` 前缀） |
| branchId | string | 是 | 当前支部 | 记录所属支部；读取和写入按支部校验 |
| week | string | 否 | -- | 只为迁移来的历史记录保留的旧标签字段；新写入不再生成 |
| weekRange | string | 否 | -- | 只为迁移来的历史记录保留的旧日期字段；新写入不再生成 |
| periodUnit | `'week'\|'month'` | 否 | -- | 所用周期单位 |
| periodKey | string | 否 | -- | ISO 周或自然月标识 |
| periodLabel | string | 否 | -- | 周/月期次展示名 |
| periodRange | string | 否 | -- | 周期起止日期 |
| archivePolicySnapshot | `{id, version, unit, periodKey, periodLabel, periodRange}` | 提交时生成 | -- | `unit` 来自支部 `policyOverrides.archive.periodic.unit`，`version` 对应周期归档策略版本；服务端在提交时冻结，后续策略变更不改历史快照。历史已提交且无快照的记录保持未知，不用当前规则推测 |
| content | string | 否 | `''` | 周期工作与产出内容 |
| status | `'draft'\|'submitted'` | 是 | `'draft'` | 报送状态 |
| submittedAt | string (date) | 否 | `null` | 报送日期（status='submitted' 时填写） |
| createdAt | string (ISO) | 否 | -- | 新建时间 |
| createdBy | string | 否 | -- | 创建人短 ID |

> **历史属性与迁移**：迁入的 `week/weekRange` 原样保留供历史读取；新提交只写 `periodUnit/periodKey/periodLabel/periodRange` 和策略快照。旧记录按提交人名册归属补 `branchId`；旧记录没有提交人时按其产生于单支部时期归入 `br-b1`。统计提交周期时优先取周期范围起始日期，不按较晚的提交日期替代所报期次。

### 2.17 写入数据验证设计

> 每条写入操作须在查看端可验证——写入的数据在任何查看点都看不到，则写入失败。

#### 2.17.1 写入操作数据流清单

**活动写入：**

| 写入端 | 存储层 | 查看端 | 验证点 |
|--------|--------|--------|--------|
| 支书工作台（决策树引导式写入） | mockDB.activities + localStorage | 日历视图（月/周/日/列表） | 新活动标记出现 |
| 支书工作台 | 同上 | 主页统计卡片 | "活动总数"+1 |
| 支书工作台 | 同上 | 主页近期活动列表 | 新活动条目出现 |
| 支书工作台 | 同上 | 工作流可视化面板 | 流程节点图出现 |
| 党小组组长工作台 | 同上 | 日历视图 | 新活动标记出现（仅党小组会/主题党日） |
| 党小组组长工作台 | 同上 | 党小组组长工作台活动列表 | 新活动条目出现 |

**其他写入操作验证点：**

| 写入类型 | 写入端 | 验证点 |
|--------|--------|--------|
| 考察记录写入 | 组织者工作台 | 组织者已有记录表新记录行出现；纪检委员考察档案对应记录出现 |
| 分工记录写入 | 组织者工作台 | 分工记录列表新记录行出现；分工统计数字更新 |
| 专班招募写入 | 组织委员工作台 | 组织委员看板新专班卡片出现；主页专班进展新条目出现 |
| 赋权写入 | 支书工作台 | 支书赋权记录列表新记录出现；被赋权者工作台出现对应角色页面 |
| 考勤上传 | 党小组组长工作台 | 纪检委员考勤明细新考勤记录出现 |
| 考察上传 | 党小组组长工作台 | 纪检委员考察确认面板新考察记录出现（待确认状态） |
| 确认考勤 | 纪检委员 | 党小组组长工作台缺勤列表状态更新；补课任务自动生成 |
| 补课制度 | 纪检委员 | 考勤管理（补课分段）Tab 新补课任务出现；考勤记录缺勤状态→已补 |
| 意见反馈 | 全员提交 issue + 评论 + 表态 | 支书处置（status/close/milestone/assignee/drafts）+ 新 issue 或新评论通知 |
| 制度文件引用 | 组织委员 | 制度文件Tab新引用记录出现 |
| 子记录写入 | 党小组组长/组织委员 | 对应详情面板新子记录行出现 |
| 文件空间 | 组织者工作台 | 文件空间Tab新记录出现；统计概览卡片计数更新 |
| 经验沉淀 | 深度参与者 | 深度参与者我的沉淀列表新记录出现；纪检委员经验沉淀Tab新记录出现 |
| 看板确认完成 | 组织委员/宣传委员 | 看板活跃区消失，归档区出现 |

#### 2.17.2 跨页面验证机制

依赖 `CrossPageState` 和 `storage` 事件同步机制——写入后触发 `bumpDataVersion()`，其他页面监听 `storage` 事件刷新，页面切换时通过 `load()` 恢复上下文。

### 2.18 待办任务数据 (Todo) — 最小三成本原则落地

> **设计依据**：最小三成本原则（见 [DESIGN_SYSTEM.md §一 第2条](../design-system/DESIGN_SYSTEM.md)）——任务流默认直接展示在工作台，不要求用户额外操作才能看到"我需要做什么"。
> **派生来源**：消息派生（§2.19）+ 活动生命周期事件派生 + 专班生命周期事件派生 + 手动创建。
> **类型定义**：见 [domain.js](../../../docs/src/core/domain/domain.js) 的 `Todo` typedef（2026-10-23 批次 504 补登）。

#### 2.18.1 字段定义

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('todo')` | 唯一标识符，前缀 `todo_` |
| branchId | string \| null | 是 | -- | 所属支部（v11 `todos.branch_id`）；**解析不出即拒绝写入**，`null` 仅表示待归属旧行 |
| title | string | 是 | -- | 待办标题 |
| description | string | 否 | `''` | 待办描述 |
| role | string | 是 | -- | 目标角色（secretary/deputy-secretary/org-commissioner/prop-commissioner/disc-commissioner/leader/participant/party-staff/organizer/deep；角色键权威见 constants.js ROLE_KEYS） |
| personId | string \| null | 否 | `null` | 目标人员 ID（null=该角色所有人） |
| category | `'auth' \| 'archive' \| 'review' \| 'notice' \| 'submit' \| 'track'` | 是 | -- | 分类（赋权/归档/审核/通知/提交/追踪） |
| priority | `'urgent' \| 'normal'` | 是 | `'normal'` | 优先级 |
| status | `'pending' \| 'in_progress' \| 'completed' \| 'expired'` | 是 | `'pending'` | 状态 |
| deadline | string (ISO) \| null | 否 | `null` | 截止日期 |
| createdAt | string (ISO) | 是 | `new Date().toISOString()` | 创建时间 |
| completedAt | string (ISO) \| null | 否 | `null` | 完成时间 |
| sourceType | `'notice' \| 'activity' \| 'taskforce' \| 'manual'` | 是 | -- | 来源类型 |
| sourceId | string \| null | 否 | `null` | 来源 ID（通知ID/活动ID/专班ID） |
| actionType | `'authorize' \| 'archive' \| 'review' \| 'read' \| 'submit' \| 'track' \| null` | 否 | `null` | 行动类型，决定点击后跳转/弹出的操作面板 |
| actionData | object \| null | 否 | `null` | 行动数据（如赋权参数 `{scope, sourceId, sourceName}`、归档参数等） |

#### 2.18.2 分类与展示规则

待办按 `category` 分组展示，支持折叠/展开，避免信息爆炸：

| 分类 | category 值 | 包含事项 | 默认状态 |
|---|---|---|---|
| 赋权类 | `auth` | 待赋权活动、待赋权专班、待设党小组组长 | 默认展开（最需要即时处理） |
| 归档类 | `archive` | 待归档活动、待归档专班 | 默认折叠 |
| 审核类 | `review` | 考勤确认、考察确认、复盘审核、活动审批 | 默认展开 |
| 通知类 | `notice` | 通知阅读、通知催读 | 默认折叠 |
| 提交类 | `submit` | 考勤上传、考察上传、复盘提交、周期归档报送 | 默认折叠 |
| 追踪类 | `track` | 发展党员追踪、材料催缴、补课跟进 | 默认折叠 |

每类内部按截止时间升序排列，过期待办（status=`pending` 且 deadline < today）红色标记排在各类最前。

#### 2.18.3 各角色待办来源矩阵

| 角色 | auth | archive | review | notice | submit | track |
|---|---|---|---|---|---|---|
| 支书 | 待设党小组组长 | -- | 待审批事项 | 通知未读超期 | -- | -- |
| 党小组组长 | 待赋权活动 | -- | -- | 通知阅读 | 活动写入/考勤上传/考察上传/复盘提交 | -- |
| 组织委员 | 待赋权专班 | -- | 考察审核 | 通知阅读 | 考察上传 | 发展党员追踪/材料催缴 |
| 宣传委员 | -- | 待归档活动 | -- | 通知阅读 | 宣传任务/周期归档 | -- |
| 纪检委员 | -- | -- | 考勤确认/考察确认/复盘审核 | 通知阅读 | -- | 补课跟进 |
| 普通成员 | -- | -- | -- | 通知阅读 | -- | 个人考勤查询 |

#### 2.18.4 状态流转

```
pending ──用户开始处理──→ in_progress ──完成──→ completed
   │                                          ▲
   │                                          │
   └─── 超过 deadline ──→ expired ──重新激活──┘
```

`expired` 不是终态——超期未处理自动转 `expired` 红色标记，用户仍可激活完成。

### 2.19 消息→待办派生机制

> **设计依据**：消息分类（信息性 vs 行动性）+ 最小三成本原则——行动性消息自动派生为对应收件人待办，用户无需手动从消息列表筛选"我需要做什么"。

#### 2.19.1 消息扩展字段

在 §2.9 消息对象上追加（已读沿用 `reads[]`）：

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| actionable | boolean | 是 | `false` | 是否为行动性消息 |
| actionRoles | string[] | 否 | `[]` | 需要执行的角色列表（actionable=true 时必填） |
| actionTask | string | 否 | -- | 待办任务标题（actionable=true 时必填） |
| actionDeadline | string (YYYY-MM-DD) | 否 | -- | 行动截止日期 |
| actionKey | string | 否 | `'notice-read'` | 待办动作键；与 actionType 共同构成幂等键的动作位 |
| reminderDays | number | 是 | `3` | 自动提醒触发天数（支书发布时配置） |
| reminders | Array&lt;{type, sentAt, sentBy, targetPersonIds}&gt; | 是 | `[]` | 提醒记录（auto/manual） |

#### 2.19.2 派生规则

- 消息发布时，若 `actionable === true`，按 `actionRoles` 为每个角色生成一条待办；
- 待办 `category='notice'`、`sourceType='notice'`、`sourceId=消息 id`，`actionType` 取 `actionKey || actionType`；
- **幂等键＝`sourceType + sourceId + action + role + personId`**（`docs/src/services/governance/todo.js::_todoKey`）：同一收件人重复派生收敛为一条，不同收件人互不遮挡；
- 消息过期或被取消时，关联待办标记为 `expired`；已读只销「本人 / 本角色」的阅读待办。

#### 2.19.3 消息未读提醒机制

| 提醒类型 | 触发条件 | 执行者 | 频率 |
|---|---|---|---|
| 自动提醒 | 发布后 `reminderDays` 天仍未读（按 `reads[]` 逐人判） | 系统 | 每条消息每用户仅触发一次 |
| 手动催读 | 支书在消息管理中点击"催读" | 支书 | 可多次，记录写入 `reminders` 数组 |

**权限归属**：消息发布权＝支书 / 副支书 / 组织委员 / 宣传委员（本场组织者另可发本场消息）；自动提醒＝系统；手动催读＝支书。

#### 2.19.4 消息分类示例

| 类型 | 示例 | 处理方式 |
|---|---|---|
| 信息性消息 | "七一活动总结已发布" | 仅消息中心与铃铛摘要展示 |
| 行动性消息 | "本月发展党员材料审核截止7月30日" | 消息中心展示 + 自动生成组织委员待办 |

### 2.20 归档记录扩展字段

> **设计依据**：归档详情浮窗需求——归档后可点击具体活动/专班条目查看归档完整内容，包括材料清单。

归档记录（ActivityRecord.archived=true 时）新增字段：

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| archivedBy | string | 是 | -- | 归档人 personId |
| archivedAt | string (ISO) | 是 | -- | 归档时间 |
| materials | Array&lt;Material&gt; | 是 | `[]` | 已归档材料清单 |
| checklistResult | object \| null | 否 | `null` | 归档检查清单结果 |

**Material 子结构**：

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | string | 是 | 材料 ID |
| name | string | 是 | 文件名 |
| type | `'image' \| 'document' \| 'video' \| 'other'` | 是 | 文件类型 |
| url | string \| null | 是 | 文件 URL（阶段2 后端支持时填充，mock 阶段为 null） |
| uploadedAt | string (ISO) | 是 | 上传时间 |
| uploadedBy | string | 是 | 上传人 personId |
| size | number \| null | 否 | 文件大小（字节） |

**阶段2 后端支持**：归档浮窗中材料清单每项可点击查看——图片预览/文档下载/视频预览，需后端文件存储支持。

### 2.20.1 文件空间记录 / 图片记录（权威字段表）

> **定位**：宣传委员上传宣传材料（照片/新闻稿/视频等）落「文件空间」；文件元数据与文件实体分离存储。
> **双模式**：mock 模式 `fileData`（base64 dataURL，本地存储）；server 模式 `filePath`（服务端磁盘路径，受保护静态下载 `/api/v1/uploads/:name`）。
> **读写闭环**：创建（`archive-tab` 上传）→ 读取（档案列表/产出物区渲染）→ 下载（mock 直下 / server 鉴权拉取）→ 删除（`DELETE /api/v1/fileSpaceRecords/:id` 联动删物理文件）。类型定义见 [domain.js](../../../docs/src/core/domain/domain.js) `FileSpaceRecord` / `ImageRecord` typedef。

#### FileSpaceRecord

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | string | 是 | 记录 ID（mock `ar-u-*` / server UUID） |
| activityId | string \| null | 否 | 关联活动 ID |
| activityName | string | 否 | 关联活动名（快照冗余） |
| category | `'新闻稿'\|'照片'\|'视频'\|'其他'` | 否 | 材料类别 |
| fileName | string | 是 | 原始文件名（下载命名） |
| fileSize | number | 是 | 文件字节数 |
| filePath | string | 否 | server 模式下载路径（`/api/v1/uploads/xxx`） |
| fileData | string | 否 | mock 模式 base64 dataURL（≤2MB 本地容量约束） |
| status | `'archived'\|'in_progress'\|'pending'` | 否 | 归档状态 |
| archiveDate | string (YYYY-MM-DD) | 否 | 归档日期 |
| uploadedBy | string | 否 | 上传人 personId |
| createdAt | string (ISO) | 否 | 创建时间 |

#### ImageRecord

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | string | 是 | 记录 ID |
| filePath / fileData | string | 二选一 | 同 FileSpaceRecord 双模式 |
| fileName | string | 是 | 文件名 |
| fileSize | number | 是 | 字节数 |
| uploadedBy / uploadedAt | string | 是 | 上传人 / 时间 |

#### 删除语义（防孤儿文件）

- **server 模式**：`DELETE /api/v1/fileSpaceRecords/:id` 与 `DELETE /api/v1/imageRecords/:id` 在删记录前联动 `deleteUploadedFile(filePath)` 删除物理文件（[resources.js](../../../server/routes/resources.js) L96-105）。
- **mock 模式**：删除 `mockDB.archiveRecords` 对应记录 + `persist()`，无物理文件。

---

> **党委两级治理数据域**：支部多实例两级治理数据域为 §2.21~§2.24。设计定案见 [PARTY_COMMITTEE_DESIGN.md](../contracts/PARTY_COMMITTEE_DESIGN.md)；服务端表/路由接线见 [db.js](../../../server/db.js) 与 [resources.js](../../../server/routes/resources.js)；类型定义位于 `docs/src/core/domain/domain.js`（mockDB 成员）+ `docs/src/services/{branch,appointment,review-request}.js`。

### 2.21 支部实例数据 (BranchRecord)

> 支部**不预设名字**，由党委动态创建/改名（硕博等支部随时可加）；`config` 为支部配置档案（header 软编码/主题/启停模块/文件空间隔离）。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `'br-' + randomHex(4)` → `br-<8hex>` | 支部实例 ID（seed 为 `br-b1`；**形态 `/^br-[0-9a-f]{8}$/` 是测试断言契约**，随机段经唯一源 `core/base/id.js::randomHex`，勿改长度） |
| name | string | 是 | -- | 支部名称（党委命名） |
| type | string | 否 | `''` | 类型类别标签（自由文本，不预设枚举：如 硕士/博士/本科生） |
| config | object | 是 | 见下 | 支部配置档案 |
| secretaryId | string \| null | 否 | `null` | 现任支书 personId（P2 起由任命链维护，访问支书工作台以本值为准） |
| status | `'active'` | 是 | `'active'` | 支部状态 |
| createdAt | string (ISO) | 是 | -- | 创建时间 |

**config 配置档案（sub）**：

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| headerTitle | string | 是 | = name | header 品牌**软编码**（改支部名自动同步；header 标题随支部更换） |
| accent | string \| null | 否 | `null` | 支部主题色（可选，默认党建红不变） |
| desc | string | 否 | `''` | 支部自述（可选，≤500 截断；换组织向导步骤①可改，净化见 config-clean `sanitizeConfigOrg`） |
| themePreset | string \| null | 否 | `null` | 支部主题预设 id（白名单 `THEME_PRESET_IDS` = red/green/sky/blue；`null` = 默认党建红调；向导①可改，净化同 `sanitizeConfigOrg`） |
| modules | object \| null | 否 | `null` | 工作流模块配置（L2）：`{ hiddenTabIds: string[], tabOrder: string[] }`——null=全开（默认 profile 兼容现有演示）；最小单位=工作台 tab，核心组（groupLabel='工作台'）固定不可关、不参与排序；写权与操作位 → [PARTY_COMMITTEE_DESIGN.md §2.5/§2.6](../contracts/PARTY_COMMITTEE_DESIGN.md)；治理字段（name/type/secretaryId/status）不经此写 |
| blocks | object \| null | 否 | `null` | 产出块/工作流块显隐：`{ outputBlocks?: { hiddenBlockIds: string[], blockOrder: string[] }, workflowBlocks?: { hiddenBlockIds: string[] } }`——null=全开；与 modules 同维护权/操作位（换组织向导②内改），目录源 = constants `OUTPUT_BLOCK_DEFS` / `BLOCK_MANIFESTS`。⚠ 口径（由块画布 v0 spec 归档时补录）：`outputBlocks.blockOrder` **目前没有 UI 写入口**——原设计里的拖拽排序画布已裁定撤销，向导保存时恒写 `[]`；纯函数侧仍支持排序（`getOutputBlockPolicy` / `applyOutputBlockPolicy`），即**能力在、入口无**——若将来要开放排序，属新增产品能力、须走丙部 |
| workforce | object \| null | 否 | `null` | 模块分工归属（L4 支部分工）：`{ [moduleId]: { ownerType: 'role'\|'person'\|'none', ownerId } }`——null=缺省分工（SOP 责任人列）；`ownerType:'none'`＝**方法类停用**（本支部不开展该工作，仅 `tier:'method'` 模块允许，规范类被 `mergeWorkforceSnapshot`/`sanitizeConfigWorkforce` 拦掉）；日常调整走支委会议题（M2）表决后落库、换壳/部署期向导③直写（见 [BRANCH_WORK_MAP.md](../../../archive/design/BRANCH_WORK_MAP.md)）；**采纳后自动派生责任人「履职」待办**（到人→personId／角色→role）并按 `extras.proposal` 复算通知受众（`committee` + `audiencePersons` 到人 + `actionRoles` 角色） |
| policyOverrides | object \| null | 否 | `null` | 域参数覆盖（L2，2026-09-09 支书批；2026-09-27 批扩表）：`{ 节: { 叶: 值 } \| null }`——节共 8 个=inspection/memberConfirmation/leader/activityApproval/attendance/review/makeup/thoughtReport（白名单 `POLICY_OVERRIDABLE` 只定义于 policy-defaults，共 14 条叶项）；值=覆盖、null=恢复该域默认、整体 null=全量恢复默认；读侧注入 `POLICY_DEFAULTS`，全站判定随参数生效（净化见 config-clean `sanitizeConfigPolicyOverrides`） |
| configChangeHistory | array | 否 | `[]` | config 写留痕：`{ by, at, what, from?, to?, why? }`——逐键 diff 追加、空变化不冗余；保留最近 100 条（`CONFIG_HISTORY_MAX`）；单键可回滚、回滚再留一痕、历史不改写（见 [PARTY_COMMITTEE_DESIGN.md §2.6 变更流](../contracts/PARTY_COMMITTEE_DESIGN.md)） |
| fileSpaceIsolated | boolean | 是 | `true` | 支部文件（branchDocs）/附件一支部一独立存储空间——按 branchId 分区、跨支部不可见 |

### 2.22 支书任期记录 (AppointmentRecord)

> 党委任命/撤换支书的任期档案；`to=null` 表示现任。任命即三写：`branches.secretaryId` + 双方 `users.role` 同步 + 本记录封口/新建。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('appt')` | 任期记录 ID |
| branchId | string | 是 | -- | 所属支部 |
| secretaryId | string | 是 | -- | 被任命人 personId |
| appointedBy | string | 是 | `'party-staff'` | 任命方 personId（党委组织员） |
| note | string | 否 | `''` | 任命说明（如 换届选举 2026-09） |
| from | string (ISO) | 是 | -- | 任期开始时间 |
| to | string (ISO) \| null | 是 | `null` | 任期结束时间（null=现任；撤换时旧记录封口） |

### 2.23 支部上报审批记录 (ReviewRequest)

> P3 双向治理通道·上报半侧：支书/副支书发起（发展节点/活动报备）→ 党委逐项批/驳（驳回须意见）→ 结论回传支部侧同页可见。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('rq')` | 上报记录 ID |
| branchId | string | 是 | -- | 上报支部 |
| type | `'develop-node'\|'activity-report'` | 是 | -- | 上报类型：发展节点（泛化：确定积极分子/发展对象、接收预备、转正等）/ 活动报备（重要活动） |
| title | string | 是 | -- | 事项标题 |
| content | string | 是 | -- | 事项说明（时间/对象/依据等） |
| status | `'pending'\|'approved'\|'rejected'` | 是 | `'pending'` | 审批状态 |
| submittedBy | string | 是 | -- | 提交人 personId（支书/副支书） |
| decidedBy | string \| null | 否 | `null` | 审批人 personId（党委组织员） |
| decidedAt | string (ISO) \| null | 否 | `null` | 审批时间 |
| decisionNote | string | 否 | `''` | 审批意见（驳回必填；批准可附指导意见） |
| createdAt | string (ISO) | 是 | -- | 提交时间 |

### 2.24 党委下发通知扩展（复用 Notice，不新建领域）

> P3 双向治理通道·下发半侧：党委选目标支部下发 → **复用通知实体**，仅目标支部支委层成员在通知入口可见（支书 2026-09-03 裁定：能复用就复用，不新建「下发箱」领域）。

§2.9 消息基础字段不变，下发时额外写入：

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| source | `'committee'` | 是 | 来源标记：`'committee'` = 党委下发；缺省 = 支部自发通知（信息性/行动性） |
| audience | string[] | 是 | 受众**数组**（统一形状）；党委下发通知写 `['committee']`（sentinel＝本支部支委层），支部自发通知写 `['all']` / 角色键 / `leaders` / `activists` 等。注意区分 §2.19.1 的 `actionRoles`（行动性通知待办执行角色**数组**）——两者都是数组，但 `audience` 管可见性、`actionRoles` 管待办执行角色 |
| branchId | string | 是 | 目标支部（支部动态创建后自动可选） |
| branchName | string | 否 | 目标支部名快照（支部后续改名不使历史下发未同步） |
| publisher | string | 否 | 展示覆盖 `'院党委（组织员）'`（详情「通知者」按 `publisherId` / `publishedBy` 解析，不按页面模块推断） |
| recipients | string | 否 | 展示覆盖 `'支部委员会（支委层）'` |

**受众过滤规则**（`NoticeStore.list()`）：`audience` 数组含 `'committee'` sentinel 的通知，仅对「目标 branchId 支部且角色为支委层（支书/副支书/组织/宣传/纪检）」的当前登录用户可见；普通党员、党委组织员（非支委）一律不可见。`audience` 统一为数组（裸字符串旧值读时归一为单元素数组）。支部端「已发布通知」管理区不展示上级下发（只读治理信息，不可删改）。

### 2.25 思想汇报数据 (ThoughtReport)

> 类型定义位于 `docs/src/services/governance/thought-report.js`；**期次纯函数单一源** `docs/src/core/base/period.js`。思想汇报为**面板数据**（同一 `personId` 名下可多期多篇），由独立阅读页 `docs/thought-report.html` 承载。

| 字段名 | 类型 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| id | string | 是 | `generateId('tr')` | 唯一标识符（底层 `crypto.randomUUID()`） |
| personId | string | 是 | -- | 提交人 ID（党员/发展对象） |
| personName | string | 是 | 权威源姓名 | 人员姓名**冗余快照**（见下方注） |
| title | string | 否 | `'思想汇报'` | 标题 |
| period | string | 是 | 按 `submittedAt` 推导 | **期次（季度）**：格式 `YYYY-Qn`；提交时**手填**、缺省或非法按 `submittedAt` 推导；同一 `personId` 同一期次**允许多篇**（面板数据，数据层无唯一性约束） |
| content | string | 是 | -- | 思想汇报正文（trim 后存储） |
| submittedAt | string (ISO) | 是 | `new Date().toISOString()` | 提交时间 |
| reviewStatus | `'needs_revision'\|'archived'` | 是 | `'archived'` | 思想汇报状态。**「组织委员初阅通过才归档」这道门已取消**——提交即入库即归档，**不再有「待初阅」态、也不再有待阅队列**；读取侧归一：旧数据无该字段 / 旧值 `'pending'` → 一律归 `archived`（`services/governance/thought-report.js::_effective`，读取侧归一） |
| reviewHistory | array | 否 | `[]` | 审阅留痕（读取侧归一为数组；组织委员「打回」时追加 `{decision, note, by, at}`） |

> **注（冗余快照字段）**：`personName` 为历史留痕用的冗余快照；**展示一律以 `getPersonName(personId)` 现取**，快照仅作历史留痕，不参与身份判定（数据一致性守卫 D2 断言各域 `personName` 与权威源一致）。

### 2.26 成员档案（PersonRecord）

> 支部成员的**主数据实体**，是名册、应到、考勤、表决、通知受众、党小组归组共同的上游。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键＝**学号/工号**（与 `studentId` 同值）；学生用学号，教工/党委组织员用工号 |
| name | string | 姓名（必填） |
| studentId | string | 学号/工号；**新增成员时采集**；支部内唯一；**同时作为登录账号** |
| enrollYear | string | **届别/入学年份**；用于识别毕业批次，登记流入时采集 |
| partyGroup | string | 党小组归属；**空字符串即「未分组」**（不属任何党小组） |
| developStage | string | 发展阶段；枚举单一源见 `core/domain/constants.js::DEVELOP_STAGES` |
| role | string | 角色键；枚举单一源见 `core/domain/constants.js::ROLE_KEYS` |
| branchId | string | 所属支部 |
| residenceStatus | string | 在册状态；枚举单一源见 `core/domain/constants.js::RESIDENCE`（在校/滞留） |
| residenceNote | string | 滞留备注（仅滞留态保留） |
| residenceHistory | array | 在册状态变更留痕（from/to/updatedBy/updatedAt/note） |
| selfProfile | object | **成员「自我描述」**（2026-10-05 `D-788` / `V-10b`：支书提供问卷字段清单 ⇒ 落点＝扩本实体）。**字段模型单一源＝`docs/src/core/domain/self-profile.js`**（15 字段 · 四类形态：`text` / `bool` / `multi` / `list`）；详见下表 |

> **人员主键口径（2026-10-20 起，BREAKING）**：`id` 即**学号/工号**，与 `studentId` 同值；学生用学号，教工/党委组织员用工号。`p*` 不再作为人员 id 出现在界面或数据里。服务端 schema **v7 `person-id-student-number`** 在启动时一次性把 `users.id`、`sessions.person_id`、`attachments.uploaded_by` 与全部 JSON 表里的人员引用（组织者/记录人/指派对象/工作组成员/表决名单等）改为学号：单事务、先改 `users.id` 再改引用，无法映射即抛错并在清单里列出、整体回滚；重跑幂等（已全为学号时 `mapped=0`）。旧 id 映射只保留在 `server/data/migrations/legacy-person-ids.js` 与前端 `docs/src/data/seed/legacy-person-ids.js`（deprecated，仅适配器迁移路径可引用）：旧 `p*` 只作**登录别名**，登录后会话一律存学号；旧链接 `person.html?id=p13` 按映射改写为学号并 `replaceState`，不 404。

**`selfProfile` 子表（字段模型单一源＝`docs/src/core/domain/self-profile.js::SELF_PROFILE_FIELDS`）：**

| 字段 | 形态 | 说明 |
|---|---|---|
| phone | text | 手机号 |
| grade | text | 所属年级 |
| major | text | 专业 |
| hasStudentWork | bool | 承担学生工作或担任班干部 |
| studentWorks | list | 担任的学生工作（子列：类别 / 所任部门·班级 / 职务） |
| familiarWorks | multi | 比较熟悉的学生工作 |
| familiarWorksOther | text | 比较熟悉的学生工作 · 其他补充 |
| volunteered | bool | 参加过志愿服务 |
| volunteerHours | text | 累计志愿服务时长（大致） |
| ledProject | bool | 独立负责过较大型活动或项目 |
| keyProjects | list | 负责过的重要活动或项目（子列：活动名称 / 工作内容） |
| futureDirections | multi | 未来发展方向 |
| futureDirectionsOther | text | 未来发展方向 · 其他补充 |
| honors | list | 奖项或荣誉（子列：级别 / 级别·补充 / 奖项·荣誉名称） |
| extraNote | text | 其他希望支部了解的经历或特长 |

（**不重复存**已有档案字段：姓名 / 学号 / 发展阶段即本实体的 `name` / `studentId` / `developStage`。）

**行为口径：**

1. 写口白名单见 `server/routes/member.js` 的 `PROFILE_FIELDS` / `CREATE_FIELDS`（新增 `enrollYear` 须同步两处 + 前端 `docs/src/services/member/person.js` 的字段白名单与档案编辑模态）；**`selfProfile` 亦须同步这两处 + 前端 `MEMBER_FIELDS` / `API_PROFILE_FIELDS`**。
2. **`selfProfile` 的录入主体**（2026-10-05 支书圈甲「**本人可填 ＋ 支委层代录**」）：`PATCH /members/:id/profile` 采用**靶向判据**——组织委员 ⇒ 全白名单（口径不变）；**靶标＝本人**（`actor.id === :id`）⇒ **仅 `selfProfile` 一键**；其余 ⇒ 403。**不放宽任何其他档案字段**；服务端按叶子 `sanitizeSelfProfile` 净化（白名单外键丢弃、类型归一、有限长）。
3. **账号联动**：新增成员即**自动建号**——**账号取学号**，口令取支部统一默认口令（沿用既有登录口令机制），不需人工另行注册；账号层为**可持久化账号层（种子账号 + 成员账号）**，成员加入支部即可登录该支部；账号随学号变更而变更，随成员流出一并停用。
4. 变更分流：姓名/学号/党小组**立即生效**；发展阶段/在册状态须走成员变更确认链（组织委员发起 → 支书确认）。**流出登记（§2.28）登记即生效，不再走确认链。**
5. `partyGroup` 为空即「未分组」：不属任何党小组——党小组会应到名单**不含**（按组名精确匹配），支部大会应到**照计**（党员且非滞留口径不变），表决名单**照计**（按发展阶段口径不变）。
6. **`selfProfile` 的两条录入链**（2026-10-05 `D-788` / `V-10b` 第三批）：
   - **本人自助**：`person.html`（自己看自己）「填写我的自我描述」⇒ 档案模态 `selfOnly`（只出该组、只写 `selfProfile`）。
   - **支委层代录（批量）**：组织委员工作台「成员名册」页的**「导入自我描述（粘贴 / CSV）」**折叠区——解析服务单一源 `docs/src/services/member/self-profile-import.js`（纯函数：表头关键词映射 → `sanitizeSelfProfile` 净化 → 按**学号优先·姓名次之**匹配名册 → 预览）；**只导入 `matched` 行**，逐行走 `PersonStore.saveMember({ id, selfProfile })`（与本人自填同一写口）。
   - **子表文本格式单一源** = 叶子 `selfProfileListToText` / `selfProfileListFromText`（每行一条、子项以 `|` 分隔）：表单输入框、导入链、展示**同用这一格式**，勿各写一套。
7. **档案读取**：全组织固定范围为本人及本支部支委。单人档案通过 `GET /members/:id/profile` 读取，服务端返回档案字段白名单；`/users` 与 `/bootstrap` 的名册投影向无权查看者移除 `selfProfile`，但保留日常组织工作依赖的基础成员字段。详见 [SYSTEM_ROLE_PERMISSION.md §9h.2](../../../content/02_institution/SYSTEM_ROLE_PERMISSION.md)。

### 2.27 党小组（PartyGroup）

> 党小组为**一等实体**——清单独立持久化，支持新增/改名/解散与留痕，不硬编码三组。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| branchId | string | 所属支部（**支部级**清单：党委台多支部场景下每支部各一份） |
| name | string | 组名；新增默认「第N党小组」（N 由 seq 派生），可改名；同一支部内唯一 |
| seq | number | 序号；用于排序与默认命名 |
| status | string | `active` / `dissolved` |
| createdAt / createdBy | string | 成立时间与经手人 |
| dissolvedAt / dissolvedBy | string | 解散时间与经手人 |
| note | string | 备注（解散原因等） |
| history | array | 变更留痕（新增/改名/解散/组长变更） |

**行为口径：**

1. 写口：支书工作台「党小组」tab（由原「党小组进展」升级，含清单 + 新增/改名/解散）；写权归支书与副支书（与既往「副书同权」一致）。
2. **解散**：允许解散**非空**党小组 → 组内成员 `partyGroup` 批量置空（转为「未分组」）+ `status='dissolved'` + 留痕；已解散组不可再被选用、不出现在任何下拉与统计。
3. **改名**：同步批量改写组内成员档案的 `partyGroup`（避免档案与清单脱节）。
4. **未分组口径**：见 §2.26 行为口径 4；支书台「党小组」tab 顶部显示「未分组 N 人」并提供**行内下拉逐个归组**（名册中未分组成员显示「未分组」标注）。
5. **组长绑定不落在本实体**：组长由成员档案 `role='leader'` + 党小组归属派生（`services/member/group-view.js::listPartyGroups`）；指派入口＝「党小组」tab 行内（组长 / 副组长），本实体只展示组长。
6. **硬编码收敛**：支书台「党小组」tab 的组清单、组长建活动的承办党小组选项、演示用户域一律读取**活组清单**单一源（口径：`status='active'` 按 seq 排序）。
7. **与工作地图的关系**：党小组管理**不新增**工作地图模块，按「职责有入口」原则（DS_03_COMPONENTS.md §4.6）落地为支书台一个 tab。

### 2.28 成员流动台账（MemberFlow）

> 成员**流入/流出的复式记账**——每发生一次进出各记一笔，使名册随时可对账「谁在我们名册、谁不在」。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| branchId | string | 所属支部 |
| direction | string | `in`（流入）/ `out`（流出） |
| personId | string | 关联成员档案 id |
| name / studentId / enrollYear | string | 登记时快照（人档案变更后仍可回看当时口径） |
| date | string | 流动发生日期 |
| operatorId | string | 登记人 |
| note | string | 备注（毕业去向、转入来源等自由文本） |
| revokedAt / revokedBy | string | 撤销留痕（撤销后不计入对账） |

**行为口径：**

1. **对账恒等式**：期初在册，加上流入合计、减去流出合计，即得当前在册；台账页表头固定展示该对账行。
2. **流入登记**：逐人表单或**粘贴多行批量**（一行一人，Tab/逗号分隔：姓名/学号/届别/党小组）；登记成功后自动建号（§2.26 口径 2）。
3. **流出登记**：台账内**勾选多人批量**（毕业季一次到位）；**登记即生效**（不再需要支书二次确认）；原成员记录**软标记保留**（`transferOut=true` + 转出时间/经手人），历史考勤与考察读数不变。
4. **撤销**：台账行可撤销（写 `revoked*` 留痕并回滚成员在册状态），使「登记错误」可纠正而不留脏数据。
5. **承载位置**：组织委员工作台「成员名册」页内的「成员流动」面板（登记 + 台账 + 对账行），不新增独立页面。

---

### 2.29 匿名反馈核查留痕（IssueReveal）

> **仅服务端表**：无前端持久化域、不进快照写穿、**无通用 CRUD**。**v12 已 `DROP TABLE`（2026-10-26），本节为历史字段契约留档**。

> **历史用途**＝记录旧版系统曾由党委调用揭名出口的事件。D-824 之后不再提供揭名入口，历史记录保留、不新增；此表不构成当前任何角色的读取授权。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键（`reveal-<8 位随机>`） |
| by | string | 查看人 personId |
| byRole | string | 查看人角色键（恒为 `party-staff`；非党委请求在路由层已 403，**不会留下记录**） |
| at | string | 查看时间（ISO） |
| revealedIds | string[] | 本次查看命中的**匿名**反馈 id 列表（实名条目真身本就公开，不计入） |

**读取口径（与 §2.16 同源）：**

1. `/api/v1/issues/reveal` 仅作为旧客户端兼容路径保留；当前所有登录请求均返回 **403**，不读真身、不新增留痕。未登录请求先由认证层返回 **401**。
2. 本表不在通用资源读写映射内；前端不能通过快照或通用 CRUD 查询、制造或修改留痕。
3. 既有留痕只用于历史审计，不能反推当前授权，也不能替代未来可能另行裁定的核查流程。

### 2.30 事实 / 派生矩阵（mock 种子事实化，Task 1 · 2026-10-25）

> **判据**：`docs/src/data/mock/**` 只写**事实**（日期、确认动作、归档指向、参会、报名…）；状态、进度、有效期与展示快照一律由唯一派生器 `docs/src/data/mock/derive.js::applyDerivedFacts` 在 hydrate / 播种时补回。派生器纯函数、幂等，只写派生字段，不覆盖 `title` / `date` 等运行时字段；天数取 `core/domain/policy-defaults.js`。
> **调用点**：mock 三条装载路径（`mock-adapter.js` 的 `_seedInitialData` / `_syncDemoSeedRows` / `repairExistingSeedRows`）与 `server/seed.js::seedDatabase` 落库后，共用同一个 `applyDerivedFacts`。

| 集合 | 字段 | 类别 | 输入（事实） | 派生函数 |
|---|---|---|---|---|
| activities | status | derived | `cancelled:true` / `draft:true` / 显式 `draft`、`pending-approval`、未来 `published` / `date` 与今天 | `deriveActivityStatus` |
| activityReviews | progress | derived | 关联活动是否已结束（`isActivityEnded`） | `deriveReviewProgress` |
| activityReviews | overdue | derived | 活动日 + `review.deadlineDays`、`reviewStatus` / `submittedAt` / `confirmedAt` | `deriveReviewOverdue`（复用 `isReviewOverdue`） |
| activities | 会议展示态（待召开 / 进行中 / 已召开 / 已归档 / 已取消） | derived | `cancelled` / `archived` 事实、`date` 与今天、`votesLocked`、考勤 / 复盘 / 议程 `result` | `deriveMeetingStatus`（支委会页签唯一判据，替代页签本地四态 `meetingStatus()`） |
| inspections | status | derived | `confirmedBy` / `confirmedAt` 确认动作；缺省（含打回后未再确认）＝`pending` | `deriveInspectionStatus` |
| taskforces | status | derived | `dissolvedAt` / `deletedAt` / `draft` / `pendingReview` / `archived` / `deadline` 与今天 | `deriveTaskforceStatus`（canonical 七态） |
| archiveRecords | activityName | derived | 归档事实 `activityId` → 活动标题；`materialOnly:true` 行取自带 `title` | `deriveArchiveState` |
| archiveRecords | status | derived | 归档事实 `activityId` → `archived`；`materialOnly:true` 恒 `archived`；无父键且非材料行保留现值 | `deriveArchiveState` |
| archiveRecords | archiveDate | runtime / fact | 上传动作写入；`materialOnly:true` 的非活动材料自带 `archiveDate` 事实 | — |
| archiveRecords | materialOnly / title | fact | **非活动材料**（无 `activityId`）的自带事实；派生器不得用活动标题覆盖 | — |
| notices | expireDate | derived / fact | `targetType==='activity'` → 活动日 + `review.deadlineDays`；其余通知保留发布人显式 `expireDate` | `deriveNoticeExpiry` |
| attendances | studentId / developStage / partyGroup | derived | `personId` → 人员档案同名字段（改名 / 转组即时跟随） | `deriveAttendanceSnapshot` |
| activities | cancelled / draft / date / title | fact | 业务事实，种子与写口负责 | — |
| attendances | personId / activityId / status | fact | 参会事实（考勤状态由上传动作写入） | — |
| notices | targetType / targetId / publishDate | fact | 消息对象坐标与发布事实 | — |

#### 2.30.1 会议状态派生判据（`deriveMeetingStatus`）

> 支委会页签、会议详情共用；页签不得再声明本地状态机。判据只读事实，不写库。

| 输入（按优先级） | 输出 |
|---|---|
| `cancelled:true` / `status='cancelled'` | 已取消 |
| `archived:true` | 已归档 |
| 有考勤 / 复盘 / 议程项 `result` 等会后事实 | 已召开 |
| `date` 晚于今天且 `votesLocked !== true` | 待召开（**唯一**入口） |
| `date` 晚于今天且已锁定，或 `date` 等于今天 | 进行中 |
| `date` 早于今天 | 已召开 |
| 无 `date` | 进行中（日期缺失不构成「待召开」） |

「应到」单一口径：`attendanceRosters` 冻结名单优先；无冻结名单时回落 `resolveVoterIds('committee')` 现算，并在行内标注「实时」；两者不得相加或互相覆盖。

#### 2.30.2 归档单一事实与同事务同步

> 活动归档动作是唯一事实：`activities.archived`、`archiveRecords`、通知系统归档、待归档待办销项必须在**同一次归档动作**内完成；重复归档不得新增记录、不得报错。

| 形态 | 写口 | 同事务动作 |
|---|---|---|
| mock | `docs/src/services/core/mock.js::archiveActivity`（BranchService） | 置 `archived`；`upsertActivityArchiveRecord` 创建/同步归档记录；`NoticeStore.archiveBySource('activity', id)`；`TodoStore.completeByAction('activity', id, 'activity-archive')` |
| mock（适配器旧口） | `docs/src/data/adapters/mock-adapter.js::activities.archive` | 同上（同一纯函数与同一 Store 入口） |
| API | `server/routes/resources/index.js::POST /activities/:id/archive` | 同一 `db.transaction` 内更新 activities / archive_records / notices / todos |

「待归档」待办改阶段：活动结束（`isActivityEnded`）即由 `LifecycleTodoDeriver.derivePendingArchiveTodos` 生成一条（幂等键 `sourceType+sourceId+actionKey`），归档动作负责完成；历史「归档完成后新建」的滞留待办由 `migrateStaleArchiveTodos` 一次性作废（幂等）。

### 2.31 党委内容与公开发布（ownerScope / publishScope / publication_audits）

> 党委（party-staff）写入的活动、通知、支部文件按 `ownerScope` 区分归属，按 `publishScope` 控制可见范围。枚举单一源 `docs/src/core/domain/constants.js`（`COMMITTEE_OWNER_ID` / `ACTIVITY_OWNER_SCOPES` / `PUBLISH_SCOPES`），字段必填与枚举登记以 [DATA_CONTRACT.md](./DATA_CONTRACT.md) 为准。

**归属与发布枚举**

| 常量 | 取值 | 用途 |
|---|---|---|
| `COMMITTEE_OWNER_ID` | `'pc-gsm'` | 党委自有内容的归属键（党委伪支部 id） |
| `ACTIVITY_OWNER_SCOPES` | `'branch'` / `'committee'` | 内容归属：支部自发 / 党委下发或党委自有 |
| `PUBLISH_SCOPES` | `'branch'` / `'login'` / `'public'` | 发布可见范围：仅本支部 / 登录可见 / 公开可见 |
| `EMPHASIS_NOTICE_WINDOW_MS` | 24 小时（毫秒） | 通知发布后的强调展示窗口 |

**支部副本的改写边界**（`ACTIVITY_COPY_LOCKED_FIELDS` / `ACTIVITY_COPY_EDITABLE_FIELDS`）

| 类别 | 字段 | 说明 |
|---|---|---|
| 锁定 | title / type / description / agenda / carriers / publicSummary / summary / content | 党委原件内容，支部副本不得改写 |
| 可改 | date / location / organizingScope / hostGroupId / hostGroup / recruitmentScope / crossGroupCoordinatorId / signupEnabled / signupClosed / requireMakeup / isOutdoor / deepWorkMode / assignments / participants | 支部在本地安排的时间、地点、承办与分工 |

**支部文件 (BranchDoc)**

> 一支部一存储空间，跨支部不可见；表结构 `branch_docs (id, data)`。党委下发文件的归属与发布字段如下。

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| ownerScope | `'branch'`\|`'committee'` | 否 | 缺省读作 `branch`；`committee` 表示党委下发的支部文件 |
| publishScope | `'branch'`\|`'login'`\|`'public'` | 否 | 发布可见范围；缺省读作 `branch` |
| publishExpiresAt | string (ISO)\|null | 否 | 公开发布到期时点 |
| publicSummary | string | 否 | 对外展示的公开摘要 |
| summary | string | 否 | 文件摘要（支部内展示） |

**发布留痕 (publication_audits)**

> 发布 / 撤回 / 改期 / 公开下载的逐次留痕；只增不改，演示种子为空。表结构 `publication_audits (id, data)`。

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | string | 是 | 留痕 id |
| resourceType | string | 是 | 被操作的资源类型（`activity` / `notice` / `document`） |
| resourceId | string | 是 | 被操作的资源 id |
| action | string | 是 | 动作（`publish` / `unpublish` / `update-scope` / `download`） |
| at | string (ISO) | 是 | 动作时间 |
| actorId | string | 否 | 操作人 personId |
| actorRole | string | 否 | 操作人角色键 |
| anonymous | boolean | 否 | 公开访问下的匿名动作标记 |
| oldValue / newValue | any | 否 | 变更前后的取值 |
| note | string | 否 | 备注 |

**schema v13 读侧结构**（`server/db.js::MIGRATIONS` version 13）

| 形态 | 内容 |
|---|---|
| VIRTUAL 生成列 | `activities(owner_scope, source_activity_id, publish_scope)`、`notices(publish_scope)`、`branch_docs(owner_scope, publish_scope)`；缺省一律 `branch`，只读、不参与写入 |
| 部分唯一索引 | `idx_activities_source_branch`：同一支部对同一条党委活动最多一条副本（`source_activity_id` 非空时才约束） |
| 读口索引 | `idx_activities_owner_scope_publish` / `idx_notices_publish_scope` / `idx_branch_docs_publish_scope` |

---

## 三、单一源清单

> 现行单一源集中登记于此；同源判据与「结构 + 数据双层断言」方法见 `content/05_ai_coding/DATA_CONSISTENCY_CHECKLIST.md` §0。

| 单一源 | 位置 | 口径 |
|---|---|---|
| 期次 | `docs/src/core/base/period.js` | 期次纯函数（`PERIOD_RE` / `periodOf` / `periodLabel` / `comparePeriodDesc` / `periodOptions` / `isValidPeriod`） |
| 检索条门槛 | `docs/src/core/domain/constants.js::SEARCH_FILTER_MIN_ROWS` | = 8，人/活动表共用；动态行数 `> 8` 才出现检索条 |
| 活动存储态判据 | `docs/src/core/domain/constants.js::isActivityEnded / isActivityArchived / isActivityNotStarted / isActivityLive` | 活动「已结束/已归档/未开始/仍在办」判据；全站禁止手写 `status==='completed' \|\| archived` |
| 活动生命周期展示态 | `docs/src/components/record/inspector.js::ACTIVITY_LIFECYCLE` + `deriveActivityLifecycleStatus` | 草稿/已发布/进行中/待归档/已执行/已归档/已取消（**本次确认唯一**） |
| 统一名单检索引擎 | `docs/src/components/ui/list-filter.js` | 关键词 + 分面 chips + 门槛显隐 + 同 `stateKey` 跨重渲染保筛选（人/活动共用） |
| 成员档案编辑模态 | `docs/src/components/governance/person-edit-modal.js` | 契约 `openPersonEditModal({personId, focusFields, sourceLabel, onSaved})`，每次打开按 `personId` 现取档案 |
| 人员清单实时视图 | `docs/src/services/member/person.js::liveMembers` | 只读 Proxy；写入走 PersonStore 写口（根治模块加载期人员快照） |
| 思想汇报篇幅软提示 | `docs/src/core/domain/policy-defaults.js::thoughtReport` | `{ wordHint: 1500, wordSoftMin: 1200 }`（界面显示字数，不作硬性拦截；**「少于 1200 字触发警告审阅」的提醒只给提交人本人看**——支书定案「只给提交人本人」） |
| 实体 id 生成 | `docs/src/core/base/id.js` | **全站唯一实体 id 源**：`generateId(prefix, sep='_')` + `randomHex()`；降级链 `crypto.randomUUID` → `crypto.getRandomValues` → `Math.random`；**连字符前缀 `tf-`/`notice-`/`cmt-`/`mc-` 必须显式传 `sep='-'`**，否则打断 `startsWith` 契约 |
| 党小组清单 | `docs/src/services/member/party-group.js` | `partyGroups` 域（党小组清单）唯一源；支书台「党小组」tab 组清单、组长建活动承办党小组选项、演示用户域均由此派生 |
| 成员流动台账 | `docs/src/services/member/member-flow.js` | `memberFlows` 域（流动台账）唯一源 |
| 成员档案字段扩展 `enrollYear` | `server/routes/member.js::PROFILE_FIELDS` / `CREATE_FIELDS` | 成员档案写口白名单单一源（前端 `docs/src/services/member/person.js` 字段白名单与档案编辑模态须同步） |
| 成员「自我描述」字段模型（`selfProfile`） | `docs/src/core/domain/self-profile.js::SELF_PROFILE_FIELDS` | 15 字段 · 四类形态单一源（**零依赖叶子**：前端表单 / 导入链与服务端写口净化同引一处；`D-788` / `V-10b`） |
| 「未分组」口径 | `partyGroup === ''` | 未分组 = 党小组归属为空串；**禁在各页自行判断别名** |
| 账号与学号同值 | 账号层服务（成员新增/流出时同步） | 账号派生单一源：账号 = 学号 |

---

## 第二部分　数据流（动态）

> 本部分＝动态数据流：数据架构总览（§1.x）、参与者数据流（§3.x）、前端数据流（§4.x）。§编号沿用原编号；与第一部分的字段定义交叉引用时直接指 §2.x。

## 一、数据架构总览

### 1.1 数据类型设计原则

> 数据类型设计优先于权限设计：先定义"有什么数据、数据如何分类、字段如何规范"，再定义"谁能读写这些数据"。权限是数据之上的切面，不是数据本身。

四条设计原则：数据类型与字段规范优先（工作流、视图、权限均依赖数据结构定义）；每种数据类型在本文档有唯一定义（见 CLAUDE.md H30.2 母本子本关系）；业务数据/静态代码/内存状态/UI 会话状态分层管理；每条写入操作须在查看端可验证（见 §2.17）。

### 1.2 数据分类总览

| 数据类别 | 存储位置 | 生命周期 | 说明 |
|---|---|---|---|
| 活动记录 (Activity) | mockDB.activities + localStorage `workflowos_branch_db_v1` | 创建->活跃->归档(软删除) | 核心业务实体，所有流程围绕活动展开 |
| 考勤记录 (AttendanceRecord) | mockDB.attendances + localStorage | 随活动创建->随活动归档 | 纪检委员写入，全员可读 |
| 分工记录 (AssignmentRecord) | mockDB.assignments + localStorage | 随活动创建->待办->进行中->已完成 | 组织者创建分工，深度参与者执行 |
| 补课任务 (MakeupTask) | mockDB.makeupTasks + localStorage | 缺勤触发->待补课->已完成 | 纪检委员创建，缺勤者执行补课 |
| 通知 (Notice) | mockDB.notices + localStorage | 创建->持久化 | 消息对象（公告 / 系统通知 / 私信），含行动性消息派生待办机制，见 §2.19 |
| 待办任务 (Todo) | mockDB.todos + localStorage | 创建->pending->in_progress->completed/expired | 最小三成本原则落地——任务流默认直接展示在工作台（见 §2.18） |
| 经验沉淀 (ExperienceDeposit) | mockDB.experienceDeposits + localStorage | 创建->持久化 | 深度参与者经验总结 |
| ~~制度文件引用 (ComplianceReference)~~ | **已删（2026-10-02 批次 342 · `CRUD-1`）** | 死表：无 UI 消费方 / 无写口 / 无字段契约 |
| 任务 (Task) | mockDB.tasks + localStorage | 随活动创建->待办->进行中->已完成 | 活动子任务，由 SOP 模板生成 |
| SOP 场景模板 (Scenario) | sopData.js (静态代码) | 静态，代码级维护 | 7 个内置场景，驱动任务生成和工作流（内置清单见本文 §2.14） |
| 工作流定义 (Definition) | definitions.js (静态代码) | 静态，代码级维护 | 3 套流程定义模板（theme-party-day / short-term / long-term），驱动活动流转（与本文 §2.15 一致） |
| 应用状态 (appState) | core/base/state.js (内存) | 页面生命周期内 | UI 视图状态，不持久化 |
| 用户/角色预设 (users) | mockDB.users (内存) | 静态预设 | 11 个 `u_*` 系统账号（支书/副支书/支委/3 组长/执行组长/组织者/深度参与者）；登录账号另见 data/mock/accounts.js `MOCK_ACCOUNTS`（账号＝学号，`personId` 同学号；含党委组织员工号 `9000000001`） |
| 赋权审计 (AuthRecord) | API：服务端 `auth_audit`；mock：localStorage `sop_org_os_auth_audit` | 跨会话持久化 | API 写入须对应服务端核验的同支部角色/工作组成员变更；操作者、时间、支部归属由服务端生成，客户端同名字段不采信 |
| 角色常量 (ROLE_LABELS/COLORS) | core/domain/constants.js (静态代码) | 静态，代码级维护 | 13 键角色（11 业务 + 2 遗留）的中文标签与视觉配色 |
| 意见反馈 (IssueRecord) | `docs/data/issues.json` + localStorage `gsm1921-issue-drafts` | open->closed->reopened | GitHub Issue 风格开源讨论，双轨数据层，处置归支委会、由支书主持支委会（`issues.json` 权威源） |

### 1.2.1 多支部部署与数据边界

一个服务实例可承载同一党委下的多个支部，业务记录以 `branchId` 归属支部。普通支部账号只能读取本支部记录；请求中显式指定其他支部时，服务端返回 403。党委组织员可用 `branchId` 选定支部读取，也可不指定支部读取跨支部数据形成治理汇总；意见反馈是明确例外，始终在支部内闭环，党委读该列表只返回空数组。

读取关联记录时按其所属活动、工作组、专班、党小组或人员解析支部；记录自身与关联对象的支部归属冲突时按无权处理。兼容的无 `branchId` 旧记录按 `br-b1` 读取，新的写入从关联业务记录或操作者取得支部归属。支部局部快照只替换本支部记录并保留其他支部已有行；`users` 与 `branches` 不接受快照写入，必须经过专用接口。跨支部关联写入由服务端逐项拒绝，工作组成员关系也不自动授予操作权限。

活动/工作组分享页对未登录访问者隐藏组织者、工作组成员、报名者、正式名单和负责人姓名，仅展示角色与人数；登录查看仍须处于业务记录所属支部。党委组织员查看姓名前须明确选中对应支部。服务端 API 继续按登录身份和支部范围执行读取授权，页面脱敏不能替代 API 权限。

### 1.2.2 数据保留期与清理边界（2026-10-28 支书裁定）

**业务数据永不自动删除**。活动、通知、待办、归档、贡献、会议等业务记录的生命周期止于业务态（归档 / 关闭 / 完成 / 软删除标记），不因时间推移被脚本按保留期批量清除。

`server/scripts/ops/cleanup.mjs` 的 `--apply` 在业务数据面上只允许清理三类：

1. **孤儿附件**：`uploads/` 中存在、但没有任何 `filePath` / `attachments.path` 引用的物理文件；
2. **悬空引用**：`attachments` 表中的 `path` 对应的物理文件已不存在的行；
3. **测试残留**：仅 `--test-residue` 档、以「ID 前缀 ＋ 标题/日期」双条件命中的测试数据及其派生行。

任何业务表（活动、通知、待办、归档、贡献、会议等）都不得由脚本自动删除；`--test-residue` 也不按时间或数量批量删业务数据，只删双条件命中的测试行。旧备份轮转（`--keep`）与显式指定的 `--sessions-before` 属基础设施维护，不触业务表，其中会话清理默认关闭。

若将来需要删除真实业务记录，须支书逐次手动触发并留审计。

### 1.3 端到端数据流交织图

> **设计原则**：数据之间相互交织——同一条数据既**挂靠其产生的上下文**（如考勤是活动的副产物），又**聚合进入跨实体的总数据**（如考勤进入考勤考察总数据）。文档与功能层的表达必须体现这种交织关系，而非孤立的积木堆叠。

**主线一：活动上下文链**（活动是核心实体，一切流程围绕活动展开）

```
活动 Activity（创建 → 发布 → 进行 → 归档）
 ├─→ 任务 Task           ：SOP 场景模板生成活动子任务（§2.12）
  ├─→ 工作组 WorkGroup    ：组织者与深度参与者登记为并列成员（§2.3.1）
 ├─→ 考勤 Attendance    ：活动副产物，纪检委员写入（§2.5）
  ├─→ 考察 Inspection    ：仅事项明确要求时产生（§3.3）
 └─→ 产出物 Output       ：按产出类型定向投递，去向由路由表派生（§2.7）
```

**主线二：副产物 → 总数据聚合**（副产物既挂靠来源，又汇入总表）

```
考勤（挂靠 activityId）
 ├─ 缺勤/请假 ──→ 补课任务 MakeupTask ──→ 补课完成 ──→ 考勤回写「已补」（§2.8）
 └─ 跨活动聚合 ──→ 考勤明细（纪检维护）──→ 个人/支部考勤统计

工作组 WorkGroup（与活动、专班业务记录分别存在）
  ├─ 成员 WorkGroupMember（organizer / deep；两类工作组适用）
  ├─ 独立授权 WorkGroupGrant（授权/撤销审计，不由成员身份自动派生）
  ├─ 任务 WorkGroupTask（可关联同支部活动或能力包）
  └─ 产出 WorkGroupOutput（可关联任务、活动或能力包）

主题党日一般参与者通过 ActivitySignup 报名；报名状态与线下意向按活动规则形成应到快照，不变成工作组成员。专班只接受组织者/深度参与者入组申请，不生成考勤。

考察（仅在制度、议程或事项明确要求时产生）
  └─ 按事项授权的提交/确认链 ──→ 考察总表 / 人才库依据（§3.3）
```

**主线三：工作组成员/独立授权 → 工作台业务 → 归档**

```
工作组成员关系 WorkGroupMember（组织者/深度参与者）
  ├─→ 显示相关任务与工作台入口
  └─→ 不自动获得系统写权限
       └─→ 经独立授权记录 WorkGroupGrant 授予必要权限并留痕

主题党日一般参与者来自独立报名记录；专班只接受组织者/深度参与者入组申请，不设一般参与报名或考勤。
```

**交织关系要点**（挂靠 + 聚合双语义）：

| 数据 | 上下文挂靠（副产物） | 聚合去向（总数据） | 关键字段 |
|---|---|---|---|
| 考勤 | 活动 `activityId` | 考勤明细 → 个人考勤统计 | `activityId` |
| 考察 | 明确要求考察的事项 | 考察总表 → 按职责建档 → 人才库 | `activityId`/`taskforceId` |
| 工作组成员 | 活动/专班工作组 | 工作组任务与入口；不自动授予权限 | `workgroupId/personId/role` |
| 工作组授权 | 具体工作组 | 受限写操作；可撤销、可审计 | `workgroupId/personId/permissionKeys` |
| 补课 | 考勤（缺勤/请假触发） | 回写考勤「已补」 | `makeupTask`→考勤回写 |
| 任务 | 活动 | 完成状态汇总 → 活动进度 | `activityId` |

### 1.4 归档由系统按业务形态承载

> **原则**：一般归档是已有业务记录的可查询沉淀，不应要求用户把同一事实重复抄写；周期归档则是特定制度/支部策略要求的定期报送，仍由责任人提交，并冻结提交时使用的策略版本。

- 通用档案视图读取同一份周期归档提交记录；周/月策略变化不复制出另一类业务实体。
- 周期报送的周期单位（周/月）来自支部策略；每次提交快照保存 `periodicArchiveVersion`、单位、期次与日期范围，后续制度参数变更不改历史记录（见 §2.16.2）。
- 系统承担分类、关联和历史留存；提交与审核动作仍按该档案策略的责任角色执行。

---

## 三、参与者数据流设计

### 3.1 三级管理架构

#### 3.1.1 三级管理架构总览

| 层级 | 角色 | 核心职责 | 产出 |
|------|------|---------|------|
| **党支部**（支委会统筹决策层） | 党支书+支委 | 统筹决策 | — |
| **组织者**（分工记录层） | 活动或专班工作组成员 | 协调、分工和责任记录，与深度参与者并列 | 工作组成员/任务关系；按事项要求形成产出 |
| **深度参与者**（具体执行层） | 有明确分工并实际完成的成员 | 承担具体工作 | 工作组成员/任务关系；按事项要求形成产出 |
| **主题党日一般参与者**（报名记录层） | 通过报名参加、无具体分工 | 出席 | 报名形成应到快照；其他会议按正式名单规则 |
| **工作组** | 工作组责任人/成员 | 登记成员、任务、产出；必要时另行授权 | 全部登记任务和产出闭合后结束；历史只读保留 |
| **归档层** | 按具体档案规则分工 | 通用档案复用业务记录；周期档案按策略定期提交 | 考勤按适用场景记录；考察仅在制度/议程/事项明确要求时办理 |

> 完整的分工记录、桥梁作用、考勤/考察规则详见 [COMMISSIONER_DUTY_FRAMEWORK.md §G（原 FLAT_ORGANIZATION_DESIGN.md）](../../02_institution/COMMISSIONER_DUTY_FRAMEWORK.md) + [纪检委员工作流程指南 §1.2](../../02_institution/sop/纪检委员工作流程指南.md)。

#### 3.1.2 数据流

```
[组织者]                    [深度参与者]                 [纪检委员]                  [归档]
   |                             |                          |                          |
   |-- ① 平等协商分工 --------->|                          |                          |
   |-- ② 确认分工内容 ---------->|                          |                          |
   |                             |                          |                          |
   |                             |-- ③ 执行并反馈 -------->|                          |
   |                             |                          |                          |
   |<-- ④ 分工记录汇总 ----------|                          |                          |
   |                             |                          |                          |
   |-- ⑤ 提交分工记录与考察记录 -------------------------->|                          |
   |                             |                          |                          |
   |                             |                          |-- ⑥ 汇总考勤记录/考察记录 -->|
   |                             |                          |                          |
   |-- ⑦ 完成复盘报告 ----------------------------------------------------------------->|
   |                             |                          |                          |
   |                             |                             |<-- ⑧ 复盘监督（批注/打回/确认） --|
   |                             |                          |                          |
   |-- ⑨ 补交/修改复盘 ----------------------------------------------------------------->|
```

### 3.2 角色权限矩阵

> 权限矩阵的完整定义见 [SYSTEM_ROLE_PERMISSION.md](../../02_institution/SYSTEM_ROLE_PERMISSION.md)（系统角色权限矩阵，代码键级权威）；其数据层 ACL 切面视图见本文 [§2.2 角色与权限数据](#22-角色与权限数据)。本节不重复展开，冲突时以权威源为准。

### 3.3 考勤与考察的核心区分

> 完整的考勤/考察规则、判断逻辑、记录字段定义见 [纪检委员工作流程指南 §1.2](../../02_institution/sop/纪检委员工作流程指南.md) + [COMMISSIONER_DUTY_FRAMEWORK.md 补课闭环](../../02_institution/COMMISSIONER_DUTY_FRAMEWORK.md)。本节仅保留要点索引。考勤/考察在端到端数据流中的「挂靠活动 + 聚合总数据」交织位置见 [§1.3](#13-端到端数据流交织图)。

**要点**：考勤按活动×人员记录；冻结的原应到名单与实际到场名单去重并集构成应到名单。出勤率以该集合为分母、出席/已补为分子，同时单列已有记录覆盖率。考察按制度、议程或具体事项要求产生，不因活动、专班或工作组存在而自动适用于所有支部工作。字段见 §2.5 AttendanceRecord 与 §2.5.1 InspectionRecord。

> **（论断 P-026）：人才库（组织委员维护）是画像数据库，基于考察信息更新——装的是"画像"（某同志擅长什么、表现如何、有何特长），不是原始材料本身；原始材料库（纪检委员持有）是考勤明细、考察总表等原始记录。纪检委员把考察信息给组织委员，原始材料留在纪检委员处——不是副本关系。**

### 3.4 登录态说明

> **现状（已实现登录态）**：账号体系见 [accounts.js](../../../docs/src/data/mock/accounts.js)（`MOCK_ACCOUNTS`：`studentId`+口令映射 `p*` personId，演示口令 123456）；认证与登录实现见 [auth.js](../../../docs/src/services/core/auth.js) `AuthStore`——`verifyCredentials`（账号密码校验）/ `login`（本地角色判定 + 后端 `/api/v1/auth/login` 换 token，失败静默降级本地）/ `devLogin`（开发模式选身份直达对应工作台）/ `logout` / `getCurrentUser`（返回 `{ personId, role }`，A-11 多标签防串扰）。登录存储键见 §4.2.2。真实后端接入与登录门控设计见 [DEPLOYMENT_GUIDE.md §四](../deploy/DEPLOYMENT_GUIDE.md)。

---

## 四、前端数据流

### 4.1 状态管理 (core/base/state.js)

**架构模式：** 单向数据流 + Immutable State + 渲染回调注册

```
                        用户操作
                           │
                           ▼
                    setState(patch)
                           │
                     ┌─────┴─────┐
                     │ 推导逻辑   │
                     │ selectedRole
                     │   → viewType
                     │   → role    │
                     └─────┬─────┘
                           │
                    appState = { ...old, ...patch }
                           │
                           ▼
                    _onStateChange(appState)
                    (由 entries/pages/main-entry.js 注册的 renderUI)
                           │
                           ▼
                      全量重新渲染
```

**关键机制：**

- `registerRenderCallback(fn)` 打破循环依赖：state.js 不直接 import main.js，而是由 main.js 在初始化时注册渲染回调
- `setState` 采用 Immutable 展开符替换，禁止原地修改
- 当 `selectedRole` 变化时，自动推导 `viewType`（通过 `getViewTypeByRole`）和 `role`（通过 `getReferenceRoleBySelectedRole`）
- 不支持局部状态订阅，全量重新渲染

**视图类型推导规则** (`getViewTypeByRole`):

| 输入 selectedRole | 输出 viewType |
|---|---|
| null / `participant` | `'participant'` |
| leader / org-commissioner / prop-commissioner / disc-commissioner / organizer / deep / secretary | `'manager'` |
| `global` | `'global'` |

> 注：上表为 state.js `getViewTypeByRole` 对首页日历/参考指南角色（ROLE_TYPES + MANAGEMENT_ROLES）的实际推导行为。**角色键权威清单**（含 `deputy-secretary`/`party-staff` 等）见 [SYSTEM_ROLE_PERMISSION.md §9a0](../../02_institution/SYSTEM_ROLE_PERMISSION.md) / `core/domain/constants.js ROLE_KEYS`（13 键单一事实源）；state.js 为遗留展示枚举，新增角色以 ROLE_KEYS 为准，必要时回填 ROLE_TYPES。

### 4.2 localStorage 持久化

> **统一全量键架构**：所有业务数据通过单一全量键 `workflowos_branch_db_v1` 持久化，消除双重存储与同步断裂风险。

#### 4.2.1 业务数据全量键

| 键名 | 存储内容 | 格式 | 读写位置 |
|---|---|---|---|
| `workflowos_branch_db_v1` | 完整 mockDB 状态（全量序列化） | JSON | [data/adapters/mock-adapter.js `_saveToStorage()`](../../../docs/src/data/adapters/mock-adapter.js#L48-L109)（saveDB/loadDB 已收敛至 MockAdapter，services/core/mock.js 仅保留 API 模式扎口代理） |

**全量键字段清单**（`mock-adapter.js _saveToStorage()` 实际序列化的 41 个字段，按代码顺序）：

| 字段 | 类型 | 说明 |
|---|---|---|
| `_schema` | number | Schema 版本号，当前值为 1（loadDB 校验，不匹配拒绝加载） |
| `_seedVersion` | number | 种子数据版本（与 `domain.js::SEED_DATA_VERSION` 同源；旧版本本地演示数据自动失效并回新种子） |
| `users` | User[] | `u_*` 系统账号预设（持久化但恢复时不做运行时污染覆盖） |
| `activities` | ActivityRecord[] | 活动记录 |
| `tasks` | Task[] | 任务记录 |
| `attendances` | AttendanceRecord[] | 考勤记录 |
| `inspections` | InspectionRecord[] | 考察记录 |
| `assignments` | AssignmentRecord[] | 分工记录 |
| `makeupTasks` | MakeupTask[] | 补课任务 |
| `actSubRecords` | Object | 活动子记录（按活动 ID 索引） |
| `tfSubRecords` | Object | 专班子记录（按专班 ID 索引） |
| ~~`complianceReferences`~~ | ~~ComplianceReference[]~~ | **已删（2026-10-02 批次 342）** |
| `fileSpaceRecords` | FileSpaceRecord[] | 文件空间记录 |
| `experienceDeposits` | ExperienceDeposit[] | 经验沉淀记录 |
| `imageRecords` | ImageRecord[] | 图片记录 |
| `taskforces` | TaskForceRecord[] | 专班记录 |
| `workgroups` | Workgroup[] | 统一工作组主记录（活动工作组 / 专班工作组合一） |
| `workgroupMembers` | WorkgroupMember[] | 工作组成员（组织者 / 深度参与者；不含权限） |
| `workgroupGrants` | WorkgroupGrant[] | 工作组成员授权（与成员分工分离保存） |
| `workgroupTasks` | WorkgroupTask[] | 工作组任务 |
| `workgroupOutputs` | WorkgroupOutput[] | 工作组产出物 |
| `attendanceRosters` | AttendanceRoster[] | 活动应到名单快照（按活动 ID 唯一） |
| `notices` | Notice[] | 通知记录 |
| `todos` | Todo[] | 待办任务记录（最小三成本原则落地，见 §2.18） |
| `signups` | SignupRecord[] | 活动报名及专班组织者/深度参与者入组申请；专班不接受一般参与身份，且申请不生成考勤 |
| `activityReviews` | ReviewRecord[] | 活动复盘记录 |
| `taskforceReviews` | ReviewRecord[] | 专班复盘记录 |
| `propTasks` | Object[] | 宣传任务（prop-commissioner 工作台） |
| `periodicArchives` | PeriodicArchiveSubmission[] | 按支部周期策略提交的归档记录；旧资源路径仅作兼容别名 |
| `archiveRecords` | ArchiveRecord[] | 档案归档记录（prop-commissioner 工作台） |
| `externalDispatches` | Object[] | 文件流外发确认记录 |
| `branchDocs` | Object[] | 支部文件（一支部一存储空间，挂 branchId） |
| `memberChangeRequests` | Object[] | 成员变更审批申请 |
| `committeeBroadcasts` | Object[] | 支委广播记录 |
| `agendaVotes` | Object[] | 线上支委会表态记录 |
| `handoffs` | Object[] | 三委数据交接记录 |
| `thoughtReports` | Object[] | 思想汇报记录 |
| `partyGroups` | Object[] | 党小组清单（一等实体） |
| `memberFlows` | Object[] | 成员流动台账（流入/流出复式记账） |
| `branches` | BranchRecord[] | 支部实例（含 config 配置档案） |
| `appointmentRecords` | AppointmentRecord[] | 支书任期记录 |
| `reviewRequests` | ReviewRequest[] | 支部上报审批记录 |

#### 4.2.2 UI 状态独立键

> 以下键存储 UI/会话状态，不属于业务数据，保持独立键存储。

| 键名 | 存储位置 | 存储内容 | 格式 | 读写位置 |
|---|---|---|---|---|
| `gsm1921-login-user` | localStorage | 当前登录用户（含 tabId，A-11 防串扰） | JSON `{personId, role, tabId}` | [services/core/auth.js](../../../docs/src/services/core/auth.js)（LOGIN_KEY） |
| `gsm1921-tab-id` | sessionStorage | 当前标签页唯一 ID | string `tab-*` | [services/core/auth.js](../../../docs/src/services/core/auth.js)（TAB_KEY） |
| `gsm1921-session-snap` | sessionStorage | 本标签页登录会话快照（登录被其它页覆盖时回退） | JSON `{personId, role}` | [services/core/auth.js](../../../docs/src/services/core/auth.js)（SESSION_KEY） |
| `gsm1921-api-token` | sessionStorage | API 认证 token（enableApiMode 写入；登出/开发模式清除） | string | [services/core/auth.js](../../../docs/src/services/core/auth.js)（SESSION_TOKEN_KEY） |
| `sop_org_os_auth_audit` | localStorage（mock 模式） | 赋权审计快照（只增不改；revoke 追加记录，判定取最新一条） | JSON `Array<{id, targetPersonId, role, scopeRef, authorizedBy, authorizedAt, action:'grant'\|'revoke'}>` | [services/core/auth.js](../../../docs/src/services/core/auth.js)（AUDIT_KEY）；API 模式以服务端 `auth_audit` 为准，操作者/时间/branchId 由服务端生成 |
| `gsm1921-issue-cache-v3` / `gsm1921-issue-cache-version` | localStorage | 意见反馈缓存 + 缓存版本号（v3 不匹配强制重拉） | JSON / string | [services/governance/issues.js](../../../docs/src/services/governance/issues.js) |
| `gsm1921-issue-drafts` | localStorage | 意见反馈草稿（新建/评论/反应） | JSON | [services/governance/issues.js](../../../docs/src/services/governance/issues.js)（DRAFT_KEY） |
| `sop_org_os_session` | sessionStorage | 跨页面会话状态 | JSON | [core/session/cross-page-state.js](../../../docs/src/core/session/cross-page-state.js) |
| `sop_org_os_data_version` | localStorage | 数据版本号（跨页面同步，写入自增） | number | [core/session/cross-page-state.js](../../../docs/src/core/session/cross-page-state.js) |

> 旧键清理说明：`gsm1921-auth-records` / `gsm1921-primary-role` / `gsm1921-auth-grants`（auth 域）、`sop_org_os_assigned_roles`（roles.js 赋权，启动时清除残留）、`gsm1921-feedback-submissions`（FeedbackStore 旧数据，迁移后删除）均无写入方，不再列为存储键。

**持久化机制细节：**

- `workflowos_branch_db_v1`：当前 `SANDBOX_MODE = false`（[data/adapters/mock-adapter.js](../../../docs/src/data/adapters/mock-adapter.js)，与 services/core/mock.js 对齐）——默认**跨刷新持久化**：localStorage 存在且 `_schema` 匹配的合法数据时全量恢复；无数据或数据被污染（核心数组为空）时回退加载初始 seed（`_seedInitialData`），并按种子基线增量同步（删除已移除种子/覆盖已变更种子/补齐缺失种子，保留用户运行时字段）
- Schema 版本校验：loadDB 检查 `_schema` 与当前 `SCHEMA_VERSION`（值为 1）是否匹配，不匹配则拒绝加载脏数据
- 写入策略：CRUD 写操作后经 `persist()` / `MockAdapter.saveDB()` 将 mockDB 全量序列化到单一键；saveDB 含持久化守卫（`mockDB._loaded` 为 false 即 loadDB 完成前拒绝写入，防止加载早期空数据覆盖用户已存数据）
- SANDBOX 清理（仅 `SANDBOX_MODE = true` 时启用，当前为 false 不触发）：`loadDB()` 不仅清理全量键，还清理旧版独立键（`assignment_records`/`attendance_records` 等 legacyKeys 兼容清理），随后重灌 seed
- 容错：写入失败（含 quota exceeded）console.warn 降级不中断用户操作；loadDB JSON 解析/seed 错误 console.error 透出真实原因（不静默吞错）

### 4.3 数据源使用边界

**三条使用规则：**

| 场景 | 应使用 | 禁止使用 | 原因 |
|------|--------|----------|------|
| 组件渲染（下拉框、查找、筛选） | `mockDB.activities` 或 `getAppState().activities` | `ACTIVITIES` | mockDB 是运行时数据源，ACTIVITIES 是静态初始数据 |
| 数据加载 fallback | `fallbackData: () => ACTIVITIES` | — | 仅在 BranchService 失败时作为安全网（`_maybeError` 已禁用），极少触发 |
| Mock 数据生成（seed 阶段） | `ACTIVITIES` | — | data/mock/index.js 中 `_activityTitle`/`_activityType` 辅助函数在 seed 阶段使用静态数据，正确 |
| 服务层查找 | `mockDB.activities` | `ACTIVITIES` | auth.js/makeup.js/party.js 等服务层应读取运行时数据 |

**`_maybeError` 随机错误模拟已禁用**：后端接入后真实错误由后端返回。

**唯一数据源原则：**

| 数据域 | 唯一权威源 | 派生/引用方 | 说明 |
|---|---|---|---|
| 人员（学生+系统账号） | `PEOPLE`（people.js）+ `mockDB.users`（domain.js，u_* 系统账号） | 全部渲染层经 `PersonStore.getAll()/getName()` 解析 | 任何模块不得自行硬编码人员名单 |
| 发展党员追踪 | `PEOPLE.developStage` + `developStage` 变更时落档的 **`developStageSince`**（进入当前阶段日期；**2026-09-28 起在成员档案上、服务端权威**，原为本机覆盖档案 `gsm1921-dev-stage-overrides`） | 组织委员工作台发展党员/人才库 | 候选人由 `_buildCandidates()` 从 PEOPLE 派生（非正式党员），推进落成员档案字段（读口 `loadStageEntryDates()`） |
| 反馈系统人员 ID | 真实成员学号/工号（如 `2300010001`/`2400012355`；不得用 `u_*` 占位） | issue-list/issue-detail/issues.js 渲染层统一 `getPersonName()`/`PersonStore.getName()` 转姓名 | 存储与渲染均不得出现 `u_org_commissioner` 等长 ID，也不得出现已退役的 `p*`；`PersonStore.getName` 解析不到时回退返回 ID 本身 |
| `partyGroups` | `docs/src/services/member/party-group.js`（写口）+ `mockDB.partyGroups` / server 表 `party_groups` | 支书台「党小组」tab 组清单、组长建活动承办组选项、成员名册下拉、group-view 聚合 | 支部级清单，活组（`status='active'`，按 seq 排序）为唯一枚举来源；实体与解散口径见 §2.27 + 单一源登记见 §三 |
| `memberFlows` | `docs/src/services/member/member-flow.js` + `mockDB.memberFlows` / server 表 `member_flows` | 名册「成员流动」面板（台账 + 对账行）、流入自动建号 | 复式记账台账，对账恒等式「期初 + 流入 − 流出 = 在册」；实体见 §2.28 + 单一源登记见 §三 |

> 关联缓存版本链：`cross-page-state.js CODE_VERSION` + HTML `?v=` 参数 + `issues.js CACHE_VERSION` 三者任一升级都会强制用户浏览器丢弃旧 localStorage 缓存重新拉取，保证"数据干净、唯一数据源"落地。

### 4.4 数据访问抽象层（DataAdapter）

> **设计目标**：为接入学校服务器做前端数据层抽象准备，实现 mock/API 无缝切换。

#### 4.4.1 架构

```
UI 层（entries/components/services）
         │
         ▼
   BranchService（兼容层，代理到 mock.js）
         │
   ┌─────┴─────────────────┐
   │                       │
   ▼                       ▼
data-adapter.js         data-adapter.js
（便捷方法）            （getAdapter() 直接访问）
   │                       │
   ▼                       ▼
MockAdapter            ApiAdapter
（mockDB+localStorage） （REST API+JWT）
```

#### 4.4.2 核心文件

| 文件 | 位置 | 职责 |
|------|------|------|
| `data-adapter.js` | `docs/src/core/` | 统一接口定义 + 切换机制 + 便捷方法 |
| `mock-adapter.js` | `docs/src/core/` | DataAdapter 的 mock 实现（操作 mockDB） |
| `api-adapter.js` | `docs/src/core/` | DataAdapter 的 REST API 实现（接入后端时使用） |
| `runtime.js` | `docs/src/services/` | 初始化 DataAdapter + 暴露 BranchService（兼容层） |

#### 4.4.3 切换方式

一处配置，全局切换：

```javascript
// runtime.js 中：
setDataSource('api', {
  apiBaseUrl: 'https://<学校计算中心域名>/api/v1',
  authToken: '<JWT Token>',
});
```

UI 层零改动。

#### 4.4.4 DataAdapter 接口规范

按资源分组，每组包含 CRUD 方法，所有方法返回 Promise：

| 资源分组 | 方法 | 说明 |
|---------|------|------|
| activities | list/create/update/delete/archive/revokeBrand | 活动管理 |
| tasks | list/create/update | 任务管理 |
| attendances | list/listByActivity/create/update | 考勤管理 |
| inspections | list/create | 考察管理 |
| taskforces | list/create/update/delete | 专班管理 |
| notices | list/create/update | 通知管理 |
| todos | list/create/update/delete | 待办管理 |
| assignments | list/create | 分工管理 |
| makeupTasks | list/create/update | 补课任务 |
| fileSpaceRecords | list/create | 文件空间 |
| imageRecords | list/create | 图片记录 |
| experienceDeposits | list/create | 经验沉淀 |
| ~~complianceReferences~~ | **已删（2026-10-02 批次 342）** | 合规引用（死表已删） |

#### 4.4.5 API 路由设计

| 资源 | 路径 | 方法 |
|------|------|------|
| 活动 | `/api/v1/activities` | GET/POST |
| 活动(单) | `/api/v1/activities/:id` | GET/PATCH/DELETE |
| 活动归档 | `/api/v1/activities/:id/archive` | POST |
| 活动品牌（**取消认定**；认定＝提案 → 支委会通过后确定，无「点一下即认定」口） | `/api/v1/activities/:id/brand` | POST |
| 任务 | `/api/v1/tasks` | GET/POST |
| 任务(单) | `/api/v1/tasks/:id` | PATCH |
| 考勤 | `/api/v1/attendances` | GET/POST |
| 考勤(单) | `/api/v1/attendances/:id` | PATCH |
| 考察 | `/api/v1/inspections` | GET/POST |
| 专班 | `/api/v1/taskforces` | GET/POST |
| 专班(单) | `/api/v1/taskforces/:id` | PATCH/DELETE |
| 通知 | `/api/v1/notices` | GET/POST |
| 通知(单) | `/api/v1/notices/:id` | PATCH |
| 待办 | `/api/v1/todos` | GET/POST |
| 待办(单) | `/api/v1/todos/:id` | PATCH/DELETE |
| 分工 | `/api/v1/assignments` | GET/POST |
| 补课 | `/api/v1/makeupTasks` | GET/POST |
| 补课(单) | `/api/v1/makeupTasks/:id` | PATCH |
| 文件空间 | `/api/v1/fileSpaceRecords` | GET/POST |
| 图片 | `/api/v1/imageRecords` | GET/POST |
| 经验沉淀 | `/api/v1/experienceDeposits` | GET/POST |
| ~~合规引用~~ | ~~`/api/v1/complianceReferences`~~ | **已删（2026-10-02 批次 342）** |
| 认证登录 | `/api/v1/auth/login` | POST |
| 认证注销 | `/api/v1/auth/logout` | POST |

#### 4.4.6 兼容性说明

- **BranchService（兼容层）**：仍代理到 mock.js，现有调用方无需修改
- **DataAdapter（新接口）**：新代码通过 `getAdapter()` 访问数据
- 两者并行运行，渐进式迁移

### 4.5 数据写入模式

> 实现细节见 `docs/src/` 对应文件（`services/core/mock.js`、`core/base/state.js`、`entries/pages/main-entry.js`）。
> 写入数据验证设计见 §2.17。

#### 4.5.1 成员流入/流出写路径

> **成员流入 → 台账 + 档案 + 账号（三写同源）**：一次登记三处一致——`memberFlows` 记一笔（`direction='in'`）+ `PersonRecord` 建档（采集姓名/学号/届别/党小组）+ 账号层建号（账号 = 学号，口令 = 支部统一默认口令）。**API 形态走专用端点** `POST /members/intake`（写门 = 组织委员 + 支书/副支书，与 §9i 同源；接线选项 `saveMember(record, { memberFlowIntake: true })`）——名册 tab 的「新增成员」仍走 `POST /members`（R-10 组织委员专属），两者是**同一实现体、两个写门**（支书裁定 Q-23-10：维持 §9i，不放宽名册越权面）。
> **成员流出 → 台账 + 档案软标记 + 账号停用**：`memberFlows` 记一笔（`direction='out'`）+ `PersonRecord` 软标记保留（`transferOut=true` + 转出时间/经手人）+ 账号随流出一并停用。
> **撤销流出 → 台账留痕 + 档案复活 + 账号恢复**：撤销不改写台账行、只补 `revokedAt/revokedBy` 留痕（台账只增不删）；档案复活按台账 `personSnapshot` 回滚。**双形态分叉点**：mock 形态档案存于覆盖层，`PersonStore.saveMember` 语义即「save 即复活」（自动清除 `removedIds` 删除标记）；**API 形态档案存于 server `users` 行且「转出」是软标记（原行保留不删不匿名）——仅走档案补丁不会清标记，该行仍被 `/login`（账号已停用）与用户读链排除，成员实际回不来**。故 API 形态须先经语义端点 `POST /members/:id/undo-transfer-out`（清 `transferOut`/`transferredOutAt`/`removedAt`/`removedBy`/`transferOutNote`；与 `/transfer-out` 同角色集 + 同支部校验 + 幂等）——接线方式：`PersonStore.saveMember(record, { restoreFromTransferOut: true })`（与 R-10 的 `residenceMirror` 同为「api 形态分流语义端点」选项；mock 形态忽略）。证据：`server/test/member-persist.test.mjs` api ⑪（含病灶复现：不带该选项的常规补丁清不掉标记）、`server/test/permission-gate.test.mjs` ⑤c（端点授权/越权/注入/404/跨支部/幂等）。

### 4.6 写穿透缓存模式

> **设计理念**：前端数据层采用"写穿透缓存"模式，实现零成本迁移到后端数据库。
> **实现文件**：`docs/src/data/data-adapter.js`（`init()` + `persist()` 方法）

**核心机制**：

| 操作类型 | 实现方式 | 说明 |
|---------|---------|------|
| 读操作 | 同步读 mockDB 缓存 | 前端零改动，保持同步访问 |
| 写操作 | 通过 `persist()` 路由到当前数据源 | 自动路由到 mock/api 适配器 |
| 初始化 | `init()` 从当前数据源预加载数据 | 页面加载时调用，填充 mockDB 缓存 |

**适用场景**：需要接入后端数据库、支持 mock/api 双模式切换的前端数据层。切换示例见 §4.4.3，接口规范见 §4.4。

### 4.7 视图按需取用原则与判例

#### 4.7.1 原则陈述

> **来源：**本节内容接收自 `content/01_strategy/SECRETARY_DIRECTIVES.md` 原 P-008（视图按需取用原则）。

视图作为解决具体问题的工具，承担查询入口的角色。三条原则（查询视图、应用场景优先、视图-写入源）的完整论证与判例见 4.7.2。

#### 4.7.2 判例：视图按需取用三条原则

> **与 4.7.1 的关系**：4.7.1 是原则陈述版本，本节是判例版本。两者互为补充——4.7.1 给出原则，本节给出落地判例。

并非所有功能都需要所有视图。视图作为解决具体问题的工具，承担查询入口的角色。

**三条原则**：

1. **查询视图原则**：长期写入越写越多的数据，都要配备查询视图。视图放在哪里取决于"什么站位/身份能看什么"（角色-视图绑定）。
2. **应用场景优先原则**：没有应用场景就不做视图决策。视图不是装饰，是解决"数据多了怎么找"的问题。
3. **视图-写入源原则**：视图必须有对应的写入源。数据没有开始/结束字段→不需要甘特视图；没有状态流转字段→不需要看板视图。

**查询形式按数据主体定**：查询视图的形式（搜索框/筛选器/Tab 分类/日期选择器）由数据主体的特性决定，而非一刀切套用同一种查询形式——人员数据按姓名/身份查询（搜索框合适），活动数据按日期/状态查询（日期选择器+状态筛选更高效），专班数据按状态/成员查询（看板分类更直观）。强行统一为搜索框，用户在"看整体分布"的场景中被迫逐个搜索；堆砌多种查询形式，用户迷失在工具栏中。一种数据主体对应一种最匹配的查询形式，不重复、不堆砌。

**为什么不是"所有页面都配所有视图"？** 因为视图的维护成本和数据要求不同。甘特视图需要开始/结束字段，看板视图需要状态流转字段——没有这些字段，视图就是空壳。按需取用是务实主义，不是偷懒。

**生效条件**：适用于所有需要查询视图的功能页面——长期写入越写越多的数据都要配备查询视图；判定标准是"数据主体的查询需求是什么"（按字段精确查询用搜索框，按范围浏览用筛选器，按状态分流用 Tab 分类）。

### 4.8 看板数据必须从正式数据源动态派生（H-1 判例）

KANBAN\_MOCKS（mock/kanban.js）作为独立硬编码的看板数据，与正式数据源 TaskForceRecordStore 完全断裂——两套 ID 体系、两套名称、两套状态模型。KANBAN\_MOCKS 被两个 entry 文件 import 但从未在渲染中使用，成为死代码。

**根因**：看板视图的 mock 数据（KANBAN\_MOCKS）和正式数据层（TaskForceRecordStore）在不同时期独立创建，从未对接。KANBAN\_MOCKS 是早期设计原型，TaskForceRecordStore 是后来实现的正式数据服务——两者并行存在但互不关联。

**为什么看板必须从正式数据源动态派生？** 因为看板是视图层，不是数据层——同一数据源原则（同一概念只在一个地方表达）要求同一份数据，不同切面展示。看板展示的专班状态必须与专班管理页面的数据一致：如果看板显示"招募中"而管理页面显示"已启动"，用户会失去对系统的信任。两套数据意味着两套真相——当专班名称、状态、成员在 KANBAN\_MOCKS 和 TaskForceRecordStore 中不一致时，用户看到哪个？看板视图应从 TaskForceRecordStore 动态派生，正如考勤明细从 AttendanceRecordStore 派生、考察总表从 InspectionRecordStore 派生。数据一致性是视图的底线要求。

**生效条件**：适用于所有从正式数据源派生的视图（看板、甘特、表格等）。独立 mock 数据仅在开发初期作为原型使用，正式数据层就绪后必须清除。

---

## 第三部分　边界与引用（本文不重复展开的权威源）

> 本文只回答「有哪些数据、每类数据的字段是什么」（第一部分）与「数据如何产生、流动、聚合」（第二部分）。下列内容各有权威源，本文不重复展开——遇冲突时，以对应权威源为准。

| 不在此展开的内容 | 权威源 |
|---|---|
| 角色键与权限矩阵（含赋权链、模块可见性） | [SYSTEM_ROLE_PERMISSION.md](../../02_institution/SYSTEM_ROLE_PERMISSION.md)（代码键级权威）+ [MODULE_UI_DESIGN.md](../module/MODULE_UI_DESIGN.md) |
| 角色键的代码单一源 | `docs/src/core/domain/constants.js`（`ROLE_KEYS` / `ROLE_LEGACY_KEYS`）、`docs/src/core/base/state.js`（首页日历角色枚举） |
| 考勤 / 考察 / 补课的制度规则 | [纪检委员工作流程指南.md](../../02_institution/sop/纪检委员工作流程指南.md) + [COMMISSIONER_DUTY_FRAMEWORK.md](../../02_institution/COMMISSIONER_DUTY_FRAMEWORK.md) |
| 三级管理架构与分工 | [COMMISSIONER_DUTY_FRAMEWORK.md §G（原 FLAT_ORGANIZATION_DESIGN.md）](../../02_institution/COMMISSIONER_DUTY_FRAMEWORK.md) |
| 架构分层与目录结构 | [ARCHITECTURE.md](../../03_doc_system/ARCHITECTURE.md) |
| 服务清单与代码落点 | [ARCHITECTURE.md §十一](../../03_doc_system/ARCHITECTURE.md#十一统一服务目录与角色-服务权限矩阵) |
| 登录 / 认证门控 | [DEPLOYMENT_GUIDE.md §四](../deploy/DEPLOYMENT_GUIDE.md) |
| 部署与 mock / api 切换 | [DEPLOYMENT_GUIDE.md](../deploy/DEPLOYMENT_GUIDE.md) |
| SOP 场景与任务模板 | `docs/src/workflow/sopData.js`（场景与任务定义）+ `docs/src/workflow/definitions.js`（工作流定义） |
| 数据一致性判据与断言方法 | [DATA_CONSISTENCY_CHECKLIST.md](../../05_ai_coding/DATA_CONSISTENCY_CHECKLIST.md) |
| 沿革与「哪一批做了什么」 | `.ctx/logs/YYYY-MM-EXECUTION_LOG.md` |
| **种子契约（必须种子 / 可派生 / 可交叉验证 / 展示专用）** | [DATA_SEED_CONTRACT.md](./DATA_SEED_CONTRACT.md)（v12 起；守卫 `server/test/seed-contract-guard.test.mjs`） |

---

## 附录 A　schema v12 与辅助表字段登记（2026-10-26）

> 本附录只登记 v12 的结构变更与「此前未进字段表」的辅助/语义表；逐表种子口径见
> [DATA_SEED_CONTRACT.md](./DATA_SEED_CONTRACT.md)。JSON 主表仍是唯一权威源。

### A.1 schema v12（`server/db.js::MIGRATIONS` version 12）

| 变更 | 内容 | 边界 |
|---|---|---|
| 唯一索引 | `ux_attendances_activity_person`：`attendances(json_extract(data,'$.activityId'), json_extract(data,'$.personId'))` | 迁移内先幂等去重（保留确认时间最新的一条，同时间按 id） |
| 唯一索引 | `ux_party_groups_branch_name`：`party_groups(branchId,name)`，`WHERE status='active'` | **部分唯一**：解散组保留同名历史，新建同名活组仍被拒（与 `party-group.js::_nameTaken` 同口径） |
| 唯一索引 | `ux_attendance_rosters_activity`：`attendance_rosters(json_extract(data,'$.activityId'))` | 一活动一份冻结名单；重复保留 version/frozenAt 最新 |
| 唯一索引 | `ux_workgroup_members_group_person`：`workgroup_members(workgroupId,personId)` | 重复保留非 removed / 最新 createdAt；撤销＝同一行 status 变更 |
| 列维护 | `todos.branch_id` 改为 `GENERATED ALWAYS AS (json_extract(data,'$.branchId')) VIRTUAL` | 重建表；`INSERT INTO todos(id,data)` 不变；`UPDATE ... branch_id` 报错（写口只写 `data.branchId`）。回滚用 `rollbackV12`（删索引 + `user_version=11`；生成列保留，v11 已兼容） |
| 数据回填 | 活动/考勤/考察/归档/宣传/外发/交接/确认/审计/待办补 `branchId` | 父行 → 所属人 → 部署默认支部；不覆盖既有归属 |
| 数据规范化 | `taskforces.members[].contributions` 字符串 → `{ desc }` | `rebuildShadowTables` / `compareShadowTables` 共用 `normalizeContribution` |
| 删表 | `issue_reveals`（`DROP TABLE IF EXISTS`） | `initDb` 经 `RETIRED_RESOURCE_TABLES` 不再重建；历史契约见 §2.29 |

### A.2 辅助 / 语义表字段（v12 登记）

| 表（集合） | 字段 | 类别 / 说明 |
|---|---|---|
| `signups` | `id, sourceType, sourceId, personId, role, status, createdAt, reviewedBy, reviewedAt, cancelledAt, cancelledBy, note, activitySnapshot?` | 业务；支部由 `sourceId` 父行派生，不单独存 `branchId`。`activitySnapshot`＝活动删除后保留的留痕快照（`{id,title,date,type,scenarioId,deletedAt}`，`D-876`） |
| `prop_tasks` | `id, branchId, source, sourceRole?, sourceOrg?, type, summary, status, createdAt` | 业务；`source` 展示快照，`sourceRole/sourceOrg` 为稳定键 |
| `external_dispatches` | `id, branchId, refType, refLabel, senderId, senderName, receiverRole, note, sentAt, confirmedAt` | 业务；`refLabel` 展示，确认时间运行时 |
| `member_change_requests` | `id, branchId, personId, fromStage, toStage, meetingResult, activityId, agendaItemId, status, approvedAt, approvedBy, confirmedAt, confirmedBy` | 运行时/派生；来源＝议程结果 |
| `committee_broadcasts` | `id, branchId, requestId, recipientId, status, broadcastAt, read` | **v12 恒只读**；通用 POST/PATCH/DELETE 返回 409 |
| `agenda_votes` | 记名：`id, branchId, activityId, agendaItemId, personId, position, note, updatedAt`；无记名：`id=avt-..., branchId, activityId, agendaItemId, ballotMode:'anonymous', tally, updatedAt`；两类均可带 `activitySnapshot?` | 运行时；逐人选项只在记名制落库。活动删除后行保留，只写 `activitySnapshot` 快照（`D-876`），匿名行仍不写人→选项映射 |
| `attendance_rosters` | `id, branchId, activityId, personIds[], frozen, version, frozenBy, frozenAt` | 运行时；一活动一行 |
| `handoffs` | `id, branchId, type, from, to, refType, refLabel, refId, note, status, createdAt, confirmedAt, confirmedBy` | 语义端点；`from/to` 由 `type` 派生 |
| `member_confirmations` | `id, branchId, kind, personId, action, from, to, note, by, status, decidedBy, decidedAt, rejectNote, createdAt` | 语义端点 |
| `milestones` | `id, title, description, dueDate, issueIds[], status` | 只读语义域 |
| `attendance_appeals` | `id, branchId, personId, activityId, note, status, createdAt, decidedBy, decidedAt, decisionNote` | 语义端点 |
| `inspection_appeals` | 同上（申诉对象为考察记录） | 语义端点 |
| `issue_unread` | `id=assigneeId:issueId, assigneeId, issueId, unread, at` | 语义端点；支部由 issue 派生 |
| `auth_audit` | `id, branchId, targetPersonId, role, scopeRef, authorizedBy, authorizedAt, action` | 只增留痕 |

### A.3 UI 写入但此前未登记的字段（v12 起登记）

| 集合 | 字段 | 写入点 | 语义 |
|---|---|---|---|
| `activityReviews` | `remindedAt` | 复盘提醒动作 | 最后一次提醒时间（运行时） |
| `activityReviews` | `reminderType` | 复盘提醒动作 | 提醒渠道/类型（运行时） |
| `activityReviews` | `depositedAt` | 复盘经验沉淀 | 沉淀入库时间（运行时） |
| `activities` | `galleryFeaturedBy` | 活动风采收录 | 收录操作人（运行时） |
| `activities` | `galleryFeaturedAt` | 活动风采收录 | 收录时间（运行时） |
| `todos` | `actionKey` | 待办派生/销项 | 幂等动作键（与 `sourceType+sourceId` 联合判重） |
| `todos` | `flow` | 待办派生 | 流程标识（如 `attention/execute`） |
| `notices` | `noticeType` | 消息/站内信 | 通知子类型（`message` 等） |
| `notices` | `targetModule` | 通知发布 | 目标模块键（深链落点） |
| `issues` | `domain` | 反馈/汇报提交 | 事项领域（选填；表单侧必填） |
| `inspections` | `returnedBy` | 考察打回 | 打回操作人 |
| `inspections` | `returnedAt` | 考察打回 | 打回时间 |
| `inspections` | `returnReason` | 考察打回 | 打回原因 |
| `attendances` | `secretaryConfirmedAt` | 支书确认考勤 | 支书确认时间（与纪检确认分开留痕） |

### A.4 死表 / 半死表（v12）

| 表 | 状态 | 依据 |
|---|---|---|
| `issue_reveals` | **已 DROP**（v12） | D-824 起停止写入、0 读取入口；`DATA_MODEL` §2.29 保留历史契约 |
| `committee_broadcasts` | **只读保留** | 通用写口 409；送达由系统通知承担 |
| `agenda_items` / `taskforce_contributions` | 影子表（无读口） | 仅 `rebuildShadowTables` 双写；已登记 `NO_READ_ALLOWLIST` |
| `snapshot_conflicts` / `shadow_history` | 证据表（无读口） | 仅切表闸门只读；已登记 `NO_READ_ALLOWLIST` |

---

## 附：系统现行口径承接（2026-11-03）

> 来源：`.ctx/ACTIVE_RULINGS.md` 分类承接；每条末尾 `（D-xxx）` 是决议指针，正文以本文件为准。

- **工作地图 14 模块**：三会一课拆 4 模块（支部党员大会 / 支委会 / 党课＝支书，党小组会＝组长）、主题党日＝组长、共建活动＝组长、发展党员＝支委会、制度制定＝支委会、信息平台＝支委会；模块键集以 `config.workforce` 为准，原 `three-meetings` 键不再有效。（D-577/D-583/D-584/D-586）
- **民主评议**：缺省主责＝支书；承载＝党员大会 / 党小组会；上传任务归支书。（D-585）
- **换届选举**：主导＝党委；支部内务视图不列党委为主体，平铺模块降级为中性「上级党委」标注。（D-585/D-717）
- **制度报送开关**：不勾＝支委会通过即现行版；勾＝转「待党员大会表决」，通过后才成现行版。（D-341/D-555）
- **活动参与汇总**：以人为第一列。（D-396）
- **意见反馈 `replyHint`**：随事项领域呈现反馈时间，只呈现、不改流转、不设催办门。（D-598）
- **活动物理删除**：须连带清理关联数据，不留孤儿行；报名与表决属历史留痕，不随活动删除，只写活动快照。（D-812/D-876）
- **服务端化判据**：清掉浏览器缓存后记录仍在，才算服务端化；只活在本机的域须进服务端表。（D-631/D-636）
- **考勤浮窗**：默认带出报名者并保留调整空间；报名不设截止，本场组织者与支书 / 副支书可手动关闭（已报名者仍可取消）。（D-288/D-465/D-546）

---

## 附二：对象模型三层判据（2026-11-11 · `D-868`）

> 本节只补判据与专班新增字段，不改上文既有表；活动与专班并列，工作组是二者各自的执行载体。

| 层 | 对象 | 必填挂靠 | 数量判据 | 不承担 |
|---|---|---|---|---|
| 组织归属层 | 党小组 | 支部 | 一名成员只属于一个党小组 | 不承担活动 / 专班 / 工作组授权 |
| 业务层 | 活动 / 专班 | 承办党小组 `hostGroupId`；支部级为 `null` | 每个业务对象只挂一个承办党小组 | 不承担成员授权 |
| 执行层 | 工作组 | `kind` ＋ `sourceType` ＋ `sourceId` | 一个业务对象恰有一个主工作组；`kind === sourceType`；`sourceId` 指向同支部真实行 | 不承担组织归属；不设指导支委字段 |

**专班补字段（JSON 宽行，无 DDL 变更）**

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `organizingScope` | `'party-group'\|'branch'\|null` | 新记录必填 | `branch`＝支部级专班，承办方记为支委会；`party-group`＝党小组承办 |
| `hostGroupId` | `string\|null` | 条件必填 | `party-group` 必填且须同支部 active 党小组；`branch` 必须为 `null` |
| `legacyScope` | `boolean` | 否 | 历史缺承办方的标记；补选后清除 |
| `scopeFilledBy` / `scopeFilledAt` | `string` | 否 | 历史专班一次性补选的留痕 |

**边界**：

- 活动与专班互不挂靠；`taskforce.activityId` 只是旧兼容字段，不表达层级。
- 工作组不是第三类业务对象；成员、授权、任务、产出都挂在工作组上。
- 专班不产生考勤；考勤只挂活动，专班产出只保留考察与材料。
- 历史专班缺承办方时置 `null` ＋ `legacyScope=true`，不猜归属；由组织委员 / 支书一次性补选。

**附三：多支部键级列（schema v19 · `D-888` / `D-889`）**

- `collection_versions`：复合主键 `(branch_id, name)`；集合乐观锁按支部独立，旧行迁入 `br-b1`。
- `sessions.branch_id`：登录时固化身份支部；历史会话为空 ⇒ 读侧回落 `users.branchId`。
- `attachments.branch_id`：上传时固化归属支部；历史行为空 ⇒ 下载回退「上传人现支部」。
- 公共门厅：`/api/public/portal?branchId=` 可选；缺省只党委内容，带支部时与党委内容取并集。

**附四：双适配器差异与收敛方案（批次 616 · **待批，不改代码**）**

| 面 | `data-adapter.js`（mock） | `api-adapter.js`（服务端） | 差异风险 |
|---|---|---|---|
| 初始化 | 本地 `mockDB` ＋ 可选延迟 | `GET /bootstrap` 全量灌库 | 首屏时序不同，失败态来源不同 |
| 写入 | 本地改 ＋ `persist()` 快照 | 快照 / 语义端点 ＋ `If-Match` | 乐观锁只在 API 侧存在 |
| 读失败 | 回落本地镜像 | 抛错 / 空态重试 | mock 会掩盖服务端失败 |

**收敛方向（建议，需支书定稿）**：① 统一 `init()` 返回形状与错误码（`{ok, reason}`）；② 把「本地镜像回落」限制在演示档（`APP_ENV=review` 且 `DEMO_READONLY=0`），生产档一律显式失败；③ 写入统一经 `outbox`，mock 档只做内存队列。判据：同一操作在两档产生同形 `{ok, error}`；生产档不存在「本地成功、服务端未同步」的静默路径。**本批只出方案，不重写适配器。**
