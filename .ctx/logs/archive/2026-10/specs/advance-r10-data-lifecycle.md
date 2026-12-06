# advance-r10-data-lifecycle

> 原目录 `2026-10/specs/advance-r10-data-lifecycle/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 第十轮数据生命周期执行 Spec（R10 · 75 条分四批）

## Why

R10 四路只读审查共 75 条（P1 13 / P2 35 / P3 27），暴露的不是零散文案问题，而是四条系统性断链：种子修复会回滚用户编辑、语义写口不推进集合版本、SOP 生成与制度相反的任务、空值/读错源让已写入的事实看不见。支书裁定：**按主题全量修、分四批**；空字段「可派生则派生，否则必须可写」；mock 与种子**按产品口径重做**；测试总计不超过 3 次。

## What Changes

- **第 1 批 · 数据安全（9 条）**：语义写口统一推进集合版本；专班移出改保留贡献；API 形态不再注入 `br-b1` 种子；考察快照留痕由服务端复算；成员/授权/产出单条写口补版本；恢复归档回收工作组状态；无父键归属 fail-closed；删除 `u_org/u_prop` 幽灵操作人兜底。
- **第 2 批 · 种子与 mock（20 条）**：`seed-manifest` 把用户可编辑字段归 `runtimeFields`；种子派生复用产品同步函数；删除违反制度的演示行；报名样本改挂运行中专班；10 月窗口平移到当前日期；mock 修复面与 API 对等；补终态写门与 `branchId/createdBy`；相对日期。
- **第 3 批 · 制度与单一源（26 条）**：SOP 任务执行人/期限从 policy 现算；流程图随 SOP 派生；补课/复盘/考勤/角色/终态/应到统计/工作组 id 全部收口到单一源；周期归档快照用支部策略；党小组改名后读侧按 `hostGroupId` 现取名字。
- **第 4 批 · 空字段与体验（19 条）**：每个空值二选一（派生或可写）；会议名单读应到名单；组织者/通知收发人/工作考察读对源；组长与纪检的确认判据统一；工作组预载与首页同谓词；补齐无落点的空态；删不可达状态文案。
- **跨批硬约束**：不得为演示数据写产品特判；不得用 `—`/`未填写` 掩盖应有归属；任何「写入成功」必须同时能被主读口看见。

## Impact

- 受影响能力：种子修复、跨端同步、SOP 任务生成、考勤确认、专班贡献、通知收发人、空字段入口。
- 受影响代码：`docs/src/data/{seed-manifest,mock/**,mock-adapter,workgroup-seed-sync,activity-workgroup-sync}.js`、`docs/src/workflow/{sopData,definitions,mermaid-sources}.js`、`docs/src/services/**`、`server/routes/**`、`server/seed*.js`、`server/routes/system-notices.js`。
- **不改**：schema（Todo `branchId` 与拆表另见 `implement-r9-schema-plan`）；不删任何「代录/兜底/监督/审批留痕/知情查看」入口。

## ADDED Requirements

### Requirement: 空字段必有出口
任一用户可见的空值 SHALL 满足其一：按日期/角色/制度现算；有写入口；明确「谁可补、在哪补」。不得只显示「未填写/待定/—」。

#### Scenario: 可派生
- **WHEN** 字段能由活动日期、角色、policy 或父行现算
- **THEN** 读侧调用同一派生函数，不再保存死值

#### Scenario: 不可派生
- **WHEN** 字段必须由人填写且当前为空
- **THEN** 页面给出写入口或明确归属与落点；保存后主读口立即刷新

### Requirement: 种子修复不回滚用户编辑
`seed-manifest` SHALL 把一切用户可编辑字段归入 `runtimeFields`；修复只重建基底。

#### Scenario: 编辑后刷新
- **WHEN** 用户修改活动标题/日期/地点、通知正文与受众、党小组名、思想汇报正文后刷新
- **THEN** 修改保留；种子 repair 前后运行时字段逐字节不变

### Requirement: 语义写口推进集合版本
凡经语义端点改变集合行（通知、待办、考勤、考察、成员、授权、产出、配置）SHALL 在同一事务内 bump 对应 `collection_versions`。

#### Scenario: 跨端并发
- **WHEN** 设备 A 语义写一行，设备 B 随后用旧 baseline 提交整表快照
- **THEN** 服务端返回 409，A 的行不被删除

### Requirement: 演示数据与产品同口径
mock 与种子 SHALL 由产品同一判据生成；违反现行制度的演示行必须删除或改写。

#### Scenario: 制度相反
- **WHEN** 种子包含支委会考勤、专班组 `participant`、已完成专班的 `pending` 报名
- **THEN** 删除或改挂到符合制度的活动/专班；不得以「演示需要」保留

## MODIFIED Requirements

### Requirement: 考勤确认判据
前端与后端 SHALL 统一以 `confirmedBy` 判定确认；`recordedBy` 只表示上传人。出勤/已补的自动确认由同一函数给出。

### Requirement: 工作组任务预载
预载与首页展示 SHALL 使用同一谓词、同一排序、同一上限；未装载才显示「加载中」。

## REMOVED Requirements

### Requirement: 幽灵操作人兜底
**Reason**：`u_org/u_prop` 只存在于 mock 初始账号，API 形态不存在；继续兜底会在审计列留下裸 id，且让产品迁就演示登录。
**Migration**：会话缺失时 fail-closed 并提示重新登录；历史行按真实 `personId` 能解析的保留，解析不出的显示「登记时未采集」。

### Requirement: 周期归档空表演示种子
**Reason**：API 形态注入 `br-b1` 种子会让下一次快照整批 403。
**Migration**：仅 mock 形态保留空表回退；API 形态空就是空，页面给空态。

## 分批与验收

| 批次 | 条目 | 验收（用户可见） |
|---|---|---|
| 1 数据安全 | D01、D02、D03、D05、D09、D12、D14、D16、C15 | 移出成员后贡献仍可回查；两台设备并发不再互相删行；真实支部不再凭空出现 `br-b1` 归档；恢复归档后工作组可写 |
| 2 种子/mock | C01–C14、C16–C20、B21 | 改完刷新不被回滚；取消活动的工作组只读；报名样本全部可执行；10 月基线不过期 |
| 3 制度单一源 | B01–B20、B22、B23、D06、D07、D08、D15 | 支委会不再生成考勤任务；党小组会考勤归组织者；复盘期限跟随 10 天；改名后组长权限不丢 |
| 4 空字段/体验 | A01–A15、D10、D11、D13、D17 | 流入成员阶段必须登记；会议显示应到名单；通知显示真实收发人；首页专班不再永久「加载中」 |

> D04（Todo `branchId`）随 `implement-r9-schema-plan` 实施，不在本 spec 重复。

## 验证预算（支书令：测试不超过 3 次）

1. **定向**：一条命令跑本批新增/改动的守卫与关键用例（清单见 `tasks.md`）。
2. **daily**：`npm run test:daily`。
3. **全量**：`SWEEP_SHARD=all`（`DISABLE_PASSWORD_CHECK=1` / `DEMO_READONLY=0`）。

四批连续实现，**中间不跑套件**；静态守卫可随批新增，但只在第 1 次定向时统一执行。红项只允许单跑失败文件诊断，不得开第四轮套件。

---

## tasks

# Tasks

- [x] 第 1 批：数据安全（先做，任何 UI 修复都排在其后）
  - [x] SubTask 1.1 语义写口统一 bump 集合版本（D02 / D12 / D16）
    - `system-notices.js` 系统通知插入后 bump `notices`；
    - 通用资源 `POST/PATCH/DELETE` 成功后 bump 对应集合；
    - 工作组单加/单删成员、授权授予/撤回、产出登记分别 bump `workgroup_members / workgroup_grants / workgroup_outputs`；
    - `PATCH /branches/:id/config` 与创建支部后 bump `branches`；通用 `PATCH /branches/:id` 不得写 `config`。
  - [x] SubTask 1.2 专班移出保留贡献（D01）
    - 服务端与 mock 把整行 `filter` 改为 tombstone（`status:'removed'`，保留 `contributions`）；
    - `workgroup_outputs` 落 `personId/kind/contributionId`；
    - 补「移出后贡献仍可回查」断言。
  - [x] SubTask 1.3 API 形态不再注入周期归档演示种子（D03）
    - `weekly-tab.js` 空表回退只在 `DATA_SOURCE==='mock'`；
    - API 形态空表给空态；补「其他支部访问后保存不被 403」用例。
  - [x] SubTask 1.4 考察快照留痕（D09）
    - 快照新增行强制 `recordedBy=actor.id`；确认/打回变更强制 `confirmedBy/returnedBy=actor.id`，与 PATCH 同判据。
  - [x] SubTask 1.5 恢复归档回收工作组（D05）
    - `activity-workgroup-sync` 在 `archived===false && status!=='cancelled'` 时回写 `active`；
    - 补「归档→恢复→成员可写」断言。
  - [x] SubTask 1.6 无父键归属 fail-closed（D14）
    - inspections/archiveRecords 建行补 `branchId`；无父键且无法确定归属 ⇒ 400 并提示补父键，不再落 `br-b1`。
  - [x] SubTask 1.7 删除幽灵操作人兜底（C15）
    - `taskforce-tab.js` / `prop/weekly-tab.js` 去掉 `u_org/u_prop`；会话缺失时拒绝写入并提示重新登录。

- [x] 第 2 批：种子与 mock（按产品口径重做）
  - [x] SubTask 2.1 用户可编辑字段归 `runtimeFields`（C01–C04、C17、C18）
    - `partyGroups.name/note`、`thoughtReports.content/submittedAt`、`activities.title/date/location`（及同批可编辑内容字段）、`notices.title/content/priority/expireDate/audience/audiencePersons`；
    - 删除僵尸登记 `executor/supervisor`；补齐考勤/考察/专班缺登记字段与 typedef。
  - [x] SubTask 2.2 种子派生复用产品同步（C05、C09）
    - `workgroup-seed-sync` 调 `syncActivityWorkgroup()`；取消活动 ⇒ `archived`；
    - 工作组补 `createdBy`；taskforces 补 `branchId`（C08）。
  - [x] SubTask 2.3 删除/改写违反制度的演示行（C06、C07、C12、C19、C20、B21）
    - 删除新造支委会考勤（含 `act-27` 待确认）；历史行标「制度调整前」；
    - 报名样本改挂运行中专班，仅 `organizer/deep`；
    - 10 月窗口平移到当前日期并同步通知/待办/报备正文；
    - 补课种子改相对日期；删除 `reviewSummary`、`WEEKLY_REPORTS_SEED`，`taskforces.activityId` 填真实关联或明确不再维护。
  - [x] SubTask 2.4 补确认痕迹（C10、C11）
    - 已确认考察补 `confirmedBy/confirmedAt`；已确认考勤补 `confirmed:true/confirmedBy/confirmedAt`，`recordedBy` 保持上传语义。
  - [x] SubTask 2.5 mock 与 API 对等（C13、C14、C16）
    - `_mockSeedSources` 由 manifest 生成，覆盖全部集合；
    - 8 个仅服务端集合迁到 mock 同源播种，或标 `api-only` 并给空态原因；
    - mock 工作组写口统一调 `isWorkgroupWritableStatus`。

- [x] 第 3 批：制度与单一源
  - [x] SubTask 3.1 SOP 任务可执行（B01–B03、B09、B13）
    - 支委会不生成考勤节点；党小组会执行人＝该场组织者/本组组长；
    - 复盘提醒/截止由 `review.deadlineDays` 与 `overdueDays` 现算；
    - `definitions.js` 只存 `sopTaskId`；`mermaid-sources` 由 SOP 数据派生。
  - [x] SubTask 3.2 单一源收口（B04、B08、B10–B12、B15–B20、B22、B23）
    - 补课文案接 `makeupScopeHint()`；通知提前量常量化；
    - 域参数管理权由 `POLICY_OVERRIDABLE` 派生；`committee` 进受众 sentinel；
    - 应到统计统一 `computeRosterStats()`；工作组 id 统一 `workgroupIdFor()`；
    - 角色/状态/终态/落点/组长可上传类型全部引枚举；
    - 模板党小组名由 `groupOptions()` 生成；工作流 SLA 先裁定可调性再入 policy/常量。
  - [x] SubTask 3.3 派生值不再存死（D06、D07、D08、D15）
    - 周期归档报送用合并后的支部策略；
    - 党小组改名后读侧按 `hostGroupId` 现取组名；
    - 考勤确认统一 `confirmedBy`；`overdue` 停写、统一现算。

- [x] 第 4 批：空字段与体验
  - [x] SubTask 4.1 每个空值二选一（A01–A15）
    - A01 阶段必选 + 历史空值「未登记（组织委员可补）」+ 补录待办；
    - A02 会议名单读冻结应到快照/现算；A03 组织者读 `assignments`，无则「指定组织者」；
    - A04 工作考察按 `taskforceId/workgroupId` 读；A05 通知收发人读真实字段；
    - A06 组长判据两源合并；A07 活动详情补时间/主持人/说明；
    - A08 确认判据统一；A09 流入备注加入口；A10 归档显示上传人；
    - A11 详情显示跨组说明；A12 专班任务给编辑入口/深链；A13 通知有效期或删自然过期分支；
    - A14 停用项显示「已停用」+ 启用落点；A15 学号表单必填 + 字段级错误。
  - [x] SubTask 4.2 读写可见性（D10、D11、D13、D17）
    - 工作组预载与首页同谓词/排序/上限；
    - 专班审核通过后并入 `workgroupMembers` 缓存；
    - 停写通知旧 `read`；产出状态补迁移端点或删不可达文案。

- [x] 第 5 批：验证与交付（固定 3 次套件运行）
  - [x] SubTask 5.1 第 1 次（定向）：
    `node --test test/data-lifecycle-guard.test.mjs test/seed-drift.test.mjs test/seed-baseline.test.mjs test/mock-api-parity.test.mjs test/mock-api-parity-structure.test.mjs test/workgroup-api.test.mjs test/activity-workgroup-sync.test.mjs test/taskforce-workgroup-source.test.mjs test/attendance-batch.test.mjs test/r3-data-permission-regression.test.mjs test/sop-scenarios.test.mjs test/seed-runtime-immutability.test.mjs test/semantic-version-bump.test.mjs test/sop-policy-derivation.test.mjs test/empty-field-exit.test.mjs test/mock-parity-gates.test.mjs test/demo-baseline-canon.test.mjs`
  - [x] SubTask 5.2 第 2 次：`npm run test:daily`
  - [x] SubTask 5.3 第 3 次：`SWEEP_SHARD=all`（`DISABLE_PASSWORD_CHECK=1` / `DEMO_READONLY=0`）
  - [x] SubTask 5.4 文档：`CLAUDE.md` 乙部登记 R10 批次与余项；`DATA_MODEL` 只改本轮实体；执行日志批次 505；`TIMESTAMPS` 同步
  - [x] SubTask 5.5 版本戳 bump ＋ `version-stamp`；中文提交（不 push）

# Task Dependencies

- 第 1 批必须先做（数据安全优先于 UI）
- 第 2 批依赖第 1 批的版本推进与归属 fail-closed（种子修复走同一写口）
- 第 3 批与第 2 批可部分并行，但 SOP 执行人依赖 policy 收口
- 第 4 批最后（空字段读口依赖前面的单一源与种子）
- 第 5 批只在四批全部完成后执行；**套件级运行不得中途插入**

---

## checklist

# Checklist

> 判据口径：能由单测/守卫直接证明的条目标 [x]；纯文案与一致性余项（P3）按 `CLAUDE.md B-504-3` 留到下一轮，保持 [ ] 并注明。

## 第 1 批 · 数据安全

- [x] 系统通知、通用资源写口、工作组成员/授权/产出、支部配置写后均 bump 对应集合版本
- [x] 两台设备并发：A 语义写行，B 用旧 baseline 提交快照 ⇒ 409，A 的行不被删
- [x] 专班成员移出后历史贡献仍可回查；产出带真实 `personId`
- [x] API 形态下空周期归档不再注入 `br-b1`；其他支部保存不再整批 403
- [x] 考察快照写入的记录人/确认人由服务端会话决定，客户端无法伪造
- [x] 归档恢复后工作组回到可写状态（成员/任务/产出不再 409）
- [x] inspections / archiveRecords 无父键时 fail-closed，不再落 `br-b1`
- [x] 产品代码不再出现 `u_org/u_prop` 兜底；会话缺失时拒绝写入并提示重新登录
- [x] 直连写（含 `system-notices`）成功后客户端推进本地版本基线，避免「被自己刚写的那一版」挡成 409（`advanceVersionBaselineAfterWrite` / `adoptCollectionFromServer`）

## 第 2 批 · 种子与 mock

- [x] 改活动标题/日期/地点、通知正文与受众、党小组名、思想汇报正文后刷新，修改保留
- [x] 种子 repair 前后运行时字段逐字节不变（有测试）
- [x] 取消活动的工作组为 `archived`；种子派生复用产品同步函数
- [x] 种子无支委会考勤、无专班组 `participant`、无已完成专班的 `pending`
- [x] 10 月基线未过期；`act-37` 与通知/待办/报备正文同一日期口径
- [x] taskforces 有 `branchId`；工作组有 `createdBy`；已确认考勤/考察有确认痕迹
- [x] mock 修复面覆盖全部 manifest 集合；8 个仅服务端集合同源或标 `api-only`
- [x] mock 与 API 的工作组终态写门一致（完成/归档后 409）
- [x] 补课种子为相对日期，不再固定逾期

## 第 3 批 · 制度与单一源

- [x] 支委会 SOP 不再生成签到/考勤/汇总任务
- [x] 党小组会考勤执行人＝该场组织者/本组组长；纪检只保留确认/汇总
- [x] 复盘提醒与截止按 `review.deadlineDays`（10 天）与 `overdueDays` 现算，无 T+7 字面量
- [x] 补课文案由 `makeupScopeHint()` 生成；通知提前量单一常量
- [x] 域参数管理权由 `POLICY_OVERRIDABLE` 派生；`committee` 受众进 sentinel
- [x] 应到统计、工作组 id、角色/状态/终态/落点/组长可上传类型均引单一源
- [x] 周期归档快照使用支部合并策略（月配置不再被周口径覆盖）
- [x] 党小组改名后组长权限与活动归属不丢（读侧按 `hostGroupId`）
- [x] 考勤确认前后端统一 `confirmedBy`；`overdue` 不再写存值（读侧现算）

## 第 4 批 · 空字段与体验

- [x] 流入成员必须登记发展阶段；历史空值显示「未登记（组织委员可补）」并派生补录待办
- [x] 会议详情显示应到名单（冻结快照或现算），不是 `assignments`
- [x] 组织者为空时给「指定组织者」，不再出现必然失败的「转交组织者」
- [x] 专班「工作考察」读考察记录或改名「专班复盘」，按稳定父键
- [x] 通知详情显示真实发布人与受众（副支书/私信不再错显示）
- [x] 党小组卡与清单行组长结论一致；活动详情显示时间/主持人/说明
- [x] 组长台与纪检台确认状态一致（含自动确认）
- [x] 流入备注、归档上传人、跨组说明、专班任务均有入口或展示
- [x] 通知有效期有写口（发布表单「有效期（选填）」→ 归档页「已过期」分支）；停用项显示「已停用」并可发起启用
- [x] 名册学号表单必填且错误落字段
- [x] 工作组预载与首页同谓词；首页专班不再永久「加载中」
- [x] 审核通过的新成员同屏出现在组织台
- [x] 通知旧 `read` 停写（发布只写逐人 `reads`；旧 `read` 仅迁移读）；产出不可达状态文案余项留 `B-504-3`

## 验证与交付

- [x] 第 1 次定向测试全绿（126 / 126）
- [x] 第 2 次 `npm run test:daily` 全绿
- [x] 第 3 次 `SWEEP_SHARD=all` 三通道 0 失败
- [x] 全程套件级运行不超过 3 次；红项只单跑失败文件诊断
- [x] `CLAUDE.md` 乙部登记 R10 批次与余项（`B-504-2` / `B-504-3`）
- [x] 执行日志批次 504 与 `TIMESTAMPS` 已更新
- [x] 版本戳已 bump（`20261023a`）；中文提交（不 push），含 Why / What / Verification / Boundaries
