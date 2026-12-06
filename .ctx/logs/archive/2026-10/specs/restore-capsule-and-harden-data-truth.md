# restore-capsule-and-harden-data-truth

> 原目录 `2026-10/specs/restore-capsule-and-harden-data-truth/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 恢复分组胶囊与后端数据真相 Spec

## Why

两件事同时暴露了同一类问题：**声明存在 ≠ 实际生效**。

1. 分组胶囊在批次 512 只修了“可见性”，却把 8–9 月的**主题色 soft 底 + 3px 直角 + 600 字重**换成了中性灰 999px 胶囊。支书记忆中的“主题色小胶囊、没那么圆角”是准确的；当前实现偏离了准绳。
2. 后端数据主链路虽然以服务端为权威，但边界没有封死：登录仍先查本地账号层；api 形态下活动/考勤/考察/通知/报名/待办仍会回退 mock 种子，部分路径还会 `persist()` 把演示数据写进服务器；快照只覆盖 25 个域，其余域的本机写入可能“假成功”；种子缺 `branchId`、缺唯一约束、字段未登记，测试残留污染运行库。

本批目标分两层：**功能完善是初步目标（数据必须真的走 server、种子必须自洽）**；**功能好用是更高目标（浏览器只留美观偏好，业务读写可解释、可恢复、可切换正式轨道）**。

## What Changes

- **BREAKING**：分组胶囊恢复 8–9 月视觉语义——主题色 soft 底、主题 soft 深字、3px 直角、600 字重、0.5px 字距；保留批次 512 的“全宽可见 + 高度 ≥24px + 形状对比 ≥1.5:1”。为 `.tab-group-label` 立 SD-3（999px 胶囊）与 SD-36（非强调色）的明文例外。
- **BREAKING**：缓存边界改为“**美观本地 + 业务读缓存 + 写必服务端 ack**”。浏览器只允许长期保存主题/字号/强调色/页签顺序等纯展示偏好；业务读缓存必须带集合版本；任何业务写不得以本地 `persist()` 成功作为成功。
- **BREAKING**：api 形态禁止 mock 回退——`loadActivities / loadAttendanceRecords / loadInspectionRecords / NoticeStore.init / SignupStore.init / seedTodos` 在 api 形态不得返回或写入演示种子；空库必须显示空态，不得显示演示数据。
- **BREAKING**：登录改为服务端优先——有 server 时先 `POST /api/v1/auth/login`，成功才写本地登录态；本地账号层只用于静态托管或显式开发模式；后端失败必须可见，不得跳工作台。
- **BREAKING**：生产形态默认关闭前端演示回退；`APP_ENV=production` 未显式给 `SEED_FALLBACK` 时注入 `false`；生产库含演示种子行时默认拒绝启动，需 `ALLOW_DEMO_DATA=1` 才放行。
- **BREAKING**：演示数据窗口统一为 **2026-08-01–2026-11-30**；7 月及更早业务内容重排到 8–10 月，11 月补 2–3 场计划中活动；保留每种关键状态样本；旧库备份后用 `rebuild-demo` 重建，不逐表按日期 DELETE。
- **BREAKING**：测试残留与测试套件分层处理——保留 268 个自动化测试文件；清理运行库中的 `act-b31-* / att-b31-* / mk-b31-* / act-ce46b61e / todo_seed_7 / 测试通知 / 测试议题 / sessions / 孤儿 uploads`；`b3-1` 改为临时库；新增 `test:clean` 与外部写测试守卫。
- schema v12：补齐种子 `branchId`、唯一索引、`todos.branch_id` 维护、`contributions` 形状、考察人员 ∈ 工作组校验；清理死表/半死表。
- 新增 `DATA_SEED_CONTRACT`（必须种子 / 可派生 / 可交叉验证 / 展示专用）与 6–10 条 AI 可机检断言。
- 恢复脚本化、正式数据导入 dry-run、只读演练模式；文档与守卫同步。

## Impact

- Affected specs：`DESIGN_SYSTEM`（SD-3、SD-36、§12.3、新增 SD-47/SD-48）、`DATA_MODEL`（字段表、schema v12、种子契约指针）、`PRODUCT_IA`（缓存/数据形态说明）、`TERMINOLOGY`（新增「业务读缓存 / 写确认 / 演示窗口」）、`CASES`（新增胶囊与数据真相判例）。
- Affected code：
  - 胶囊：`docs/src/styles.css`、`docs/src/components/shell/tab-bar.js`、`server/test/color-ratchet-guard.test.mjs`、`server/test/component-ratchet-guard.test.mjs`
  - 缓存与登录：`docs/src/entries/pages/login-entry.js`、`docs/src/services/core/auth.js`、`accounts.js`、`docs/src/data/data-adapter.js`、`pending-writes.js`
  - mock 回退：`docs/src/services/activity/{activity,attendance,inspection,signup}.js`、`docs/src/services/governance/{notice,todo}.js`
  - schema/种子：`server/db.js`、`server/seed.js`、`server/seed-manifest.js`、`docs/src/data/mock/*.js`、`docs/src/data/derive.js`
  - 测试隔离：`server/test/form-loop-sweep.test.mjs` 的 `b3-1` 段、`server/scripts/cleanup.mjs`、`server/package.json`、`server/test-tier-registry.mjs`
  - 生产轨道：`server/app.js`、`server/server.js`、`docs/src/config/deploy.js`、`server/scripts/{rebuild-demo,backup,restore,import-branch}.mjs`
  - 守卫：`ui-contrast-guard`、`ui-control-system-guard`、`localstorage-key-guard`、`db-integrity-guard`、`seed-drift`、新增 `seed-contract-guard`、`test-isolation-guard`（新增 ≤2 个）

## ADDED Requirements

### Requirement: 分组胶囊恢复 8–9 月视觉语义
系统 SHALL 让 `.tab-group-label` 使用主题色 soft 底与主题 soft 深字、3px 直角、600 字重、0.5px 字距；保留全宽可见、高度 ≥24px、形状对比 ≥1.5:1；不得使用 `color-mix()` / `rgba(主题色)` 生成主题色。

#### Scenario: 支书台 1440
- **WHEN** 打开支书台
- **THEN** 分组名是主题色底、深主题字、3px 直角的小胶囊，不是中性灰 999px 胶囊

#### Scenario: 暗色主题
- **WHEN** 切换暗色主题
- **THEN** 胶囊取暗色 soft 三件套，文字对比 ≥4.5:1，形状仍可辨

#### Scenario: 390 手机
- **WHEN** 在 390px 打开
- **THEN** 组名仍可见，只缩小内边距，页签条可横向滑动

### Requirement: 浏览器缓存边界
系统 SHALL 只把纯展示偏好长期保存在浏览器；业务读缓存 SHALL 带集合版本；业务写 SHALL 以服务端 2xx 为成功，禁止本地-only 成功。

#### Scenario: 清缓存后业务仍在
- **WHEN** 用户清空 localStorage 后重新登录
- **THEN** 业务数据从服务端恢复；只有主题/字号/强调色/页签顺序回默认

#### Scenario: 断网写入
- **WHEN** 断网后保存通知/考勤
- **THEN** 不得提示“保存成功”；进入 outbox 并明确显示“未同步”，恢复网络后可重试或放弃

### Requirement: api 形态禁止 mock 回退
系统 SHALL 在 `getDataSource()==='api'` 时禁止服务层返回演示种子；空库显示空态；`SEED_FALLBACK` 只允许在 mock/显式演示模式生效。

#### Scenario: 生产空库
- **WHEN** 生产形态空库启动并访问六个工作台
- **THEN** `activities/attendances/inspections/notices/signups/todos` 计数保持 0，页面不出现种子 id

#### Scenario: 演示形态
- **WHEN** mock 形态或显式 `SEED_FALLBACK=1`
- **THEN** 演示数据可见，但不得写入服务器

### Requirement: 登录服务端优先
系统 SHALL 在有 server 时先请求 `/api/v1/auth/login`；成功后才写本地登录态；本地账号层只允许静态托管或显式开发模式。

#### Scenario: 真实账号登录
- **WHEN** 使用者输入服务端存在的真实账号
- **THEN** 登录成功并进入 `{source:'api', hasToken:true}`

#### Scenario: 后端失败
- **WHEN** 后端拒绝或不可达
- **THEN** 显示错误并停留在登录页，不跳工作台

### Requirement: 写入成功必须可证
系统 SHALL 让每次业务写至少满足一项：服务端行存在、快照请求被观察到、语义端点 2xx；目标集合不在快照覆盖内时必须走语义端点或明确失败。

#### Scenario: 非快照域写入
- **WHEN** 修改 `committeeBroadcasts / agendaVotes / memberChangeRequests` 的标注
- **THEN** 清缓存重登后标注仍在

#### Scenario: 快照缺版本
- **WHEN** 快照 payload 含集合但缺 `_versions`
- **THEN** 服务端 428，前端显示失败并重拉，不静默成功

### Requirement: 种子契约
系统 SHALL 建立 `DATA_SEED_CONTRACT`，把字段分为必须种子、可派生、可交叉验证、展示专用四类，并用可机检断言守住。

#### Scenario: 支部归属
- **WHEN** 播种活动/考勤/考察/归档/宣传/交接
- **THEN** 每行都有有效 `branchId`，且与所属支部一致

#### Scenario: 唯一性
- **WHEN** 重复写入同一 `(activityId, personId)` 考勤
- **THEN** 数据库唯一索引拒绝，而不是只在 JS 层查重

#### Scenario: 考察人员
- **WHEN** 写入考察记录
- **THEN** `personId` 必须是父工作组成员；否则拒绝并给出可读原因

### Requirement: schema v12 数据一致性
系统 SHALL 用 v12 迁移补齐唯一索引与 `todos.branch_id` 维护；统一 `contributions` 为对象数组；清理 `issue_reveals` 与 `committee_broadcasts` 的死表/半死表状态。

#### Scenario: todos 支部下推
- **WHEN** 按支部查询待办
- **THEN** `todos.branch_id` 与 JSON 内 `branchId` 一致，查询命中索引

#### Scenario: 影子表比对
- **WHEN** 重建 `taskforce_contributions`
- **THEN** 不再出现 `$."0"` 字符键，字符串 contributions 被规范为 `{desc, by, at}`

### Requirement: 四个月演示窗口
系统 SHALL 把演示窗口统一为 `2026-08-01–2026-11-30`；每月至少有一场活动；11 月活动为 `draft/published` 计划态；保留每种关键状态至少一条样本。

#### Scenario: 月份覆盖
- **WHEN** 打开日历 8/9/10/11 月
- **THEN** 每个月都有活动；11 月不出现已完成考勤/复盘

#### Scenario: 状态覆盖
- **WHEN** 查看复盘、考勤、专班、宣传
- **THEN** 复盘五态、考勤 present/leave/absent/made_up、专班 active/completed/dissolved 至少各一条

### Requirement: 测试残留与测试套件分层
系统 SHALL 保留自动化测试套件；清理运行库测试残留；外部写测试必须使用临时库或在 `finally` 清理；新增 `test:clean` 与 `test:full:safe`。

#### Scenario: 失败也不留残留
- **WHEN** `b3-1` 用例中途失败
- **THEN** 临时库/上传文件仍被清理，`server/data.db` 无测试行

#### Scenario: 残留清扫
- **WHEN** 运行 `npm run test:clean`
- **THEN** `act-b31-* / att-b31-* / mk-b31-* / todo_seed_7 / 测试通知 / 测试议题 / sessions / 孤儿 uploads` 被清理，真实业务行不动

### Requirement: 正式数据轨道
系统 SHALL 提供“生产默认无演示数据 + 空库基线 + 导入 dry-run + 恢复脚本 + 只读演练”的切换路径。

#### Scenario: 生产启动
- **WHEN** `APP_ENV=production` 且未设 `SEED_FALLBACK`
- **THEN** 前端演示回退为 false；库内含演示种子时启动拒绝，除非 `ALLOW_DEMO_DATA=1`

#### Scenario: 只读演练
- **WHEN** 用生产库副本启动只读演练
- **THEN** 所有写口返回 403/只读提示，页面仍可完整浏览

## MODIFIED Requirements

### Requirement: 分组胶囊
`.tab-group-label` 从“中性 999px 胶囊”改为“主题 soft 底 + 3px 直角 + 600 字重”；高度仍 ≥24px，全宽可见，形状对比由描边承担。

### Requirement: 缓存
`workflowos_branch_db_v1` 在 api 形态降级为只读缓存，不再作为权威；业务读缓存必须带集合版本；纯展示偏好键保留。

### Requirement: 登录
登录从“本地账号层前置”改为“服务端优先”；本地账号层保留为静态/开发模式兼容。

### Requirement: 种子
活动/考勤/考察/归档/宣传/外发/交接/确认/审计种子补齐 `branchId`；`todos.branch_id` 自动维护；`contributions` 统一对象。

### Requirement: 守卫口径
`ui-contrast-guard` 改为断言主题 soft token + 对比度；`ui-control-system-guard` 断言 3px 与主题底；新增 `seed-contract-guard` 与 `test-isolation-guard`；`localstorage-key-guard` 增加四类归档。

## REMOVED Requirements

### Requirement: 分组胶囊中性灰 999px
**Reason**：偏离 8–9 月准绳，支书明确“主题色、小胶囊、没那么圆角”。
**Migration**：改用 `--app-accent-soft-*` + 3px；保留可见性与 24px。

### Requirement: api 形态空表回退演示种子
**Reason**：演示数据会出现在真实界面，并可能被 `persist()` 写进服务器。
**Migration**：api 形态返回空态；演示只在 mock/显式 `SEED_FALLBACK`。

### Requirement: 本地 `persist()` 成功即业务成功
**Reason**：非快照域不会发请求，形成假保存。
**Migration**：写成功必须可证（服务端行/快照请求/语义端点 2xx）。

### Requirement: 按日期 DELETE 旧演示数据
**Reason**：会破坏跨期实体与状态样本，且运行库已有测试残留。
**Migration**：重排种子 + `rebuild-demo` 重建替换；旧库先备份。

---

## tasks

# Tasks

> 边界：先修“数据真的走 server”，再修“演示数据窗口”，最后做“正式轨道与收尾”。胶囊是独立视觉项，可与数据线并行。
> 并行边界：Task 1（胶囊）与 Task 2/4 不重叠；Task 3 依赖 Task 2 的缓存/写确认口径；Task 5 依赖 Task 4 的种子形状；Task 6 可与 Task 2 并行；Task 7 依赖 Task 2/3/4；Task 8 最后。

- [x] Task 1: 恢复 8–9 月分组胶囊
  - [x] SubTask 1.1 在 `styles.css` 用 `--app-accent-soft-bg / soft-text` 替换 `.tab-group-label` 的中性底与中性字；`border-radius:3px`、`font-weight:600`、`letter-spacing:0.5px`；保留 `min-height:24px`、全宽可见、`flex-shrink:0`；不得使用 `color-mix()` / `rgba(主题色)`。
  - [x] SubTask 1.2 形状对比：边框改用 `--neutral-400`（对白底约 2.5:1）或新增深一档主题 soft-border token；亮/暗各测一次 ≥1.5:1。
  - [x] SubTask 1.3 同步 `DESIGN_SYSTEM`：SD-3 的 999px 胶囊为 `.tab-group-label` 登记 3px 例外；SD-36 的“非强调色”改为“允许主题 soft 三件套，不得用 strong 实底”；§12.3 改为 token 表述。
  - [x] SubTask 1.4 同步守卫：`ui-contrast-guard::K3` 从 neutral-500 改为主题 soft-text + 对比度；`ui-control-system-guard::V2` 从字面 neutral-400 改为“边框对比 ≥1.5:1”；新增 3px 断言。
  - [x] SubTask 1.5 真机验证 390/768/1024/1280/1440 五档：组名非空、高度 ≥24、圆角 3px、底色为主题 soft、暗色 token 正确。

- [x] Task 2: 缓存边界与服务端优先登录
  - [x] SubTask 2.1 `login-entry.js` / `auth.js` 改为服务端优先：有 server 时先 `POST /api/v1/auth/login`，成功才写 `gsm1921-login-user` 与 token；后端失败显示错误并停留登录页；本地账号层只在静态托管或显式开发模式使用。
  - [x] SubTask 2.2 新增缓存键四类清单（美观 / 会话鉴权 / 业务读缓存 / 临时 UI），落在 `docs/src/data/cache-registry.js` 或等价单一源；`localstorage-key-guard` 断言每个键已登记。
  - [x] SubTask 2.3 业务读缓存加集合版本：api 形态读 `mockDB` 缓存必须同时校验 `collection_versions`；清缓存后重新登录可恢复；纯展示偏好保留。
  - [x] SubTask 2.4 清理只应存在于浏览器的业务写：`member-confirmations` 迁移前存量、`committeeBroadcasts/agendaVotes/memberChangeRequests` 标注，改走语义端点或明确标记“本机未同步”。
  - [x] SubTask 2.5 守卫：新增/扩展 1 个缓存边界断言（美观键白名单、业务键必须带版本、业务写不得本地-only 成功）。

- [x] Task 3: api 形态去 mock 回退 + 写成功可证
  - [x] SubTask 3.1 `loadActivities / loadAttendanceRecords / loadInspectionRecords` 在 api 形态返回空/null，不回退静态种子；空态由页面显式渲染。
  - [x] SubTask 3.2 `NoticeStore.init / SignupStore.init / seedTodos` 在 api 形态不补种子、不 `persist()`；`SEED_FALLBACK` 只在 mock/显式演示模式生效。
  - [x] SubTask 3.3 `persist()` 对“目标集合不在快照 payload”显式失败或走语义端点；禁止直接 resolve；补 `_versions` 缺失的 428 可见提示。
  - [x] SubTask 3.4 断网/失败 outbox：写失败进入 `pending-writes`，显示“未同步”，恢复后重试；不得提示“保存成功”。
  - [x] SubTask 3.5 守卫：新增/扩展 1 个“写成功可证”断言（服务端行/快照请求/语义端点 2xx 三选一）；生产空库访问六台后六表计数为 0。

- [x] Task 4: schema v12 与种子契约
  - [x] SubTask 4.1 `DATA_SEED_CONTRACT` 落盘：必须种子 / 可派生 / 可交叉验证 / 展示专用四类；逐表列必填字段、引用完整性、唯一性、日期窗口、禁止项。
  - [x] SubTask 4.2 种子补 `branchId`：`activities / attendances / inspections / archive_records(materialOnly) / prop_tasks / external_dispatches / handoffs / member_confirmations / auth_audit`；活动通过 `workgroup-seed-sync` 统一归一。
  - [x] SubTask 4.3 v12 迁移：`attendances(activityId,personId)`、`party_groups(branchId,name)`、`attendance_rosters(activityId)`、`workgroup_members(workgroupId,personId)` 唯一索引；`todos.branch_id` 改为生成列或写口同步；不改 v1 基线。
  - [x] SubTask 4.4 统一 `contributions` 为对象数组；`rebuildShadowTables` 加类型守卫；影子表比对不再“同错同绿”。
  - [x] SubTask 4.5 考察人员 ∈ 父工作组：服务端写口补校验；修正 32/42 不符合的种子；若决定放宽模型，必须同步改 `DATA_MODEL` 并说明理由。
  - [x] SubTask 4.6 死表/半死表：`issue_reveals` 确认后 DROP；`committee_broadcasts` 明确保留只读或清理；影子表/证据表进 `NO_READ_ALLOWLIST`。
  - [x] SubTask 4.7 补 `DATA_MODEL` 字段表：语义 7 表、signups、prop_tasks、external_dispatches、member_change_requests、committee_broadcasts、agenda_votes、attendance_rosters；登记 UI 写入但未登记的字段。
  - [x] SubTask 4.8 新增 `seed-contract-guard`：至少 A1–A12 的可机检子集（branchId、唯一性、考察成员、todos 列一致、contributions 形状、辅助表 branchId）。

- [x] Task 5: 四个月演示窗口刷新
  - [x] SubTask 5.1 定义 `DEMO_WINDOW = { from:'2026-08-01', to:'2026-11-30' }` 单一源；所有 mock 日期用它校验。
  - [x] SubTask 5.2 重排活动：7 月 25 场按业务内容重排到 8–10 月；11 月补 2–3 场 `draft/published` 计划活动；保留三会一课/主题党日/其他类型样本。
  - [x] SubTask 5.3 级联重排：考勤/考察/复盘/任务/分工/通知/归档/报名/宣传/周期归档/外发/交接/议题/未读/申诉；每种关键状态至少一条（复盘五态、考勤四态、专班三态）。
  - [x] SubTask 5.4 保留组织骨架与跨期实体：users/branches/party_groups/appointment/auth_audit 不按窗口删；`tf-002` 作为跨期 active 保留，另造 8 月 completed、9 月 dissolved。
  - [x] SubTask 5.5 更新测试锚点：`report / mock-api-parity* / today-summary / agenda-flow / click-cost / inspection-* / round3-4-security / branch-resource-isolation / workgroup-member-editor / taskforce-workgroup-source / issue-audience-projection / form-loop-registry`；固定 ID 改为新窗口内存在或相对夹具。
  - [x] SubTask 5.6 重建运行库：停服 → 备份 → `rebuild-demo --mode demo --out data.new.db` → `integrity_check` + 零孤立引用 → 替换 `data.db` 并删除 wal/shm；不逐表 DELETE。
  - [x] SubTask 5.7 新增窗口守卫：mock 日期必须在窗口内（白名单例外写明理由）；每个集合非空；关键状态覆盖。

- [x] Task 6: 测试残留隔离与清理
  - [x] SubTask 6.1 `test-tier-registry` 增 `fixtureClass`（memory / tmp / external-read / external-write）；`b3-1` 改为 `tmp` 自托管库，清理放 `finally`。
  - [x] SubTask 6.2 修复 `cleanup.mjs`：跳过无 `data` 列的表（`shadow_history / snapshot_conflicts`）；新增 `--test-residue`（默认 dry-run），清 `act-b31-* / att-b31-* / mk-b31-* / act-ce46b61e / todo_seed_7 / 测试通知 / 测试议题` 及其级联；不删真实业务行。
  - [x] SubTask 6.3 新增 `npm run test:clean` 与 `npm run test:full:safe`（跑前备份 → 全量 → 残留清理；失败提示恢复）。
  - [x] SubTask 6.4 新增 `test-isolation-guard`：external-write 测试必须 `DB_PATH != server/data.db` 或有 `finally` 清理证明；测试后不得新增 sessions/孤儿 uploads。
  - [x] SubTask 6.5 明确“测试用例”分层文档：自动化测试套件保留；运行时残留清理；浏览器临时夹具用 `?reset` 或关闭 context。

- [x] Task 7: 正式数据轨道与切换
  - [x] SubTask 7.1 `APP_ENV=production` 未显式 `SEED_FALLBACK` 时注入 `false`；生产库含演示种子行时默认拒绝启动，`ALLOW_DEMO_DATA=1` 才放行。
  - [x] SubTask 7.2 `seed-repair` 在 baseline/生产形态不修复演示 seed id；只读 `seed_meta`。
  - [x] SubTask 7.3 新增 `import-branch.mjs`（CSV/JSON，dry-run + 事务）与 `restore.mjs`（停服校验、integrity、替换 db+uploads、清 wal/shm）；备份脚本保持。
  - [x] SubTask 7.4 只读演练模式：连接生产库副本，写口统一 403/只读提示；`doctor/smoke` 增加只读冒烟。
  - [x] SubTask 7.5 名册导入原子化：`PUT /api/v1/branches/:id/roster` 单事务替换；导入后真实成员可账号密码登录。
  - [x] SubTask 7.6 部署文档更新：`APP_ENV / DISABLE_SEED / SEED_FALLBACK / ALLOW_DEMO_DATA` 四开关矩阵；正式切换步骤与回滚。

- [x] Task 8: 规范、判例与验证
  - [x] SubTask 8.1 `DESIGN_SYSTEM` 增 SD-47（分组胶囊主题 soft + 3px）与 SD-48（缓存边界/写确认/演示窗口）；`DATA_MODEL` 增种子契约指针与 v12；`PRODUCT_IA` 增数据形态说明。
  - [x] SubTask 8.2 `CASES.md` 增 CASE-DESIGN-025（胶囊主题色/圆角回退）与 CASE-DATA-001（mock 写库/假保存）；`CASES_INDEX` 同步。
  - [x] SubTask 8.3 sample-diff 五列：胶囊“没恢复”、测试用例“删数据不是删测试”、四个月窗口“重排不是删除”、缓存“读缓存不是权威”。
  - [x] SubTask 8.4 执行日志批次 513 六节 + SNAPSHOT 5 行 + TIMESTAMPS + GUARD_INVENTORY（新增 2 个守卫）。
  - [x] SubTask 8.5 验证：定向（ui/seed/db/test-isolation/auth/data）→ daily → 起服务真机（胶囊五档 + 六台空库/演示库 + 登录）→ 全量三通道；版本戳 bump；中文提交（不 push）。

# Task Dependencies

- Task 1 与 Task 2/4 并行，不依赖数据线。
- Task 3 依赖 Task 2 的缓存/写确认口径；Task 2 与 Task 6 可并行。
- Task 5 依赖 Task 4 的种子形状与 v12 字段；未完成 Task 4 不得重排日期。
- Task 7 依赖 Task 2/3/4；Task 8 最后写。
- 任何“删旧数据”动作必须排在备份与重建脚本可用之后。

---

## checklist

# Checklist

## 分组胶囊（对应“完全忽略了我所说的指令”）

- [x] `.tab-group-label` 底色 = `--app-accent-soft-bg`，文字 = `--app-accent-soft-text`，不是 `neutral-200/500`
- [x] `border-radius:3px`，不是 999px；`font-weight:600`、`letter-spacing:0.5px`
- [x] 高度仍 ≥24px；390/768/1024/1280/1440 五档均可见
- [x] 亮/暗两套主题都取 soft 三件套；文字对比 ≥4.5:1
- [x] 形状对比 ≥1.5:1（描边或更深底承担）
- [x] 未使用 `color-mix()` / `rgba(主题色)` / `filter:brightness()`
- [x] SD-3、SD-36、§12.3 已登记例外；`ui-contrast-guard::K3` 与 `ui-control-system-guard::V2` 同步
- [x] 真机 1440/390 截图或读数已记录（圆角、底色、高度）

## 缓存边界（对应“哪些保留浏览器，哪些只能走服务端”）

- [x] 纯展示偏好白名单：主题 / 字号 / 强调色 / 页签顺序 / 开学提醒关闭
- [x] 会话鉴权：登录快照、tabId、session 快照、API token 仍在 sessionStorage/localStorage 且可解释
- [x] 业务读缓存带集合版本；清缓存重登后业务可恢复
- [x] 业务写不得以本地 `persist()` 成功作为成功；服务端行/快照请求/语义端点 2xx 至少一项可证
- [x] 非快照域（committeeBroadcasts / agendaVotes / memberChangeRequests 等）有语义端点或明确“未同步”
- [x] 断网保存显示“未同步”，不显示“保存成功”；恢复后可重试
- [x] 缓存键四类清单已落盘，新增未登记键会被守卫判红

## 登录与数据形态

- [x] 有 server 时先 `POST /api/v1/auth/login`，成功才写本地登录态
- [x] 后端失败停留登录页并显示错误，不跳工作台
- [x] 真实服务端账号可登录（不依赖本机 `gsm1921-accounts` 预置）
- [x] 登录后 `getRuntimeMode()` 为 `{source:'api', hasToken:true}`
- [x] api 形态空库访问六台后，`activities/attendances/inspections/notices/signups/todos` 计数保持 0
- [x] api 形态页面不出现 `act-* / att* / notice-* / tf-* / tsk-*` 演示 id
- [x] `SEED_FALLBACK` 只在 mock/显式演示模式生效

## 种子与 schema（对应“数据表是否契合功能”）

- [x] `DATA_SEED_CONTRACT` 已落盘：必须种子 / 可派生 / 可交叉验证 / 展示专用
- [x] `activities / attendances / inspections` 种子行均有有效 `branchId`
- [x] `archive_records` 的 `materialOnly` 行有 `branchId`，支部账号可见
- [x] `prop_tasks / external_dispatches / handoffs / member_confirmations / auth_audit` 有 `branchId`
- [x] `todos.branch_id` 与 JSON `branchId` 一致，查询命中索引
- [x] `contributions` 全为对象数组；影子表无 `$."0"` 字符键
- [x] 考察记录 `personId` ∈ 父工作组成员（或模型已明确放宽）
- [x] 唯一索引生效：考勤 `(activityId,personId)`、党小组 `(branchId,name)`、应到名单 `activityId`、工作组成员 `(workgroupId,personId)`
- [x] `issue_reveals` / `committee_broadcasts` 已明确 DROP 或保留只读，并有读口白名单
- [x] 语义 7 表与辅助集合已有 `DATA_MODEL` 字段表
- [x] UI 写入但未登记的字段已登记或删除
- [x] `seed-contract-guard` 至少覆盖 8 条可机检断言

## 四个月演示窗口（对应“保留 8–11 月，旧数据删去”）

- [x] `DEMO_WINDOW = 2026-08-01–2026-11-30` 是单一源
- [x] 8/9/10/11 每月至少一场活动；11 月为 draft/published 计划态
- [x] 复盘五态、考勤 present/leave/absent/made_up、专班 active/completed/dissolved 各至少一条
- [x] 组织骨架与跨期实体（tf-002、auth_audit、appointment_records）未被按日期误删
- [x] 7 月及更早业务内容已重排，不是直接 DELETE
- [x] 运行库通过 `rebuild-demo` 重建并 `integrity_check=ok`、零孤立引用
- [x] 旧库已备份；替换后 wal/shm 已清
- [x] 固定 ID 测试锚点已改为新窗口内存在或相对夹具
- [x] 窗口守卫：mock 日期在窗口内，例外有理由

## 测试残留（对应“清除所有测试用例”）

- [x] 自动化测试套件保留（268 个文件），未删断言/未 skip 变绿
- [x] `b3-1` 使用临时库，`finally` 清理；失败也不污染 `data.db`
- [x] `cleanup.mjs` 修复后 dry-run 可跑通，不因 `shadow_history` 报错
- [x] `npm run test:clean` 可清 `act-b31-* / att-b31-* / mk-b31-* / act-ce46b61e / todo_seed_7 / 测试通知 / 测试议题`，真实业务行不动
- [x] `npm run test:full:safe` 跑前备份、跑后清理
- [x] `test-isolation-guard` 断言 external-write 不指向 `server/data.db`
- [x] 测试后无新增 sessions / 孤儿 uploads / `.tmp` 残留

## 正式轨道（对应“部署后集中倒闸”）

- [x] 生产形态默认 `SEED_FALLBACK=false`
- [x] 生产库含演示种子行时默认拒绝启动，`ALLOW_DEMO_DATA=1` 才放行
- [x] `seed-repair` 在 baseline/生产形态不修复演示 seed id
- [x] `import-branch` dry-run 不写库；正式导入失败整体回滚
- [x] `restore.mjs` 可完成停服校验、integrity、替换 db+uploads、清 wal/shm
- [x] 只读演练模式下所有写口 403/只读提示，页面可完整浏览
- [x] 名册导入单事务；导入后真实成员可登录
- [x] 部署文档有四开关矩阵与切换/回滚步骤

## 规范、判例与验证

- [x] `DESIGN_SYSTEM` 增 SD-47/SD-48；`DATA_MODEL` 增契约指针与 v12；`PRODUCT_IA` 增数据形态说明
- [x] `CASES.md` 增 CASE-DESIGN-025 与 CASE-DATA-001；索引同步
- [x] sample-diff 五列已覆盖 4 条样本
- [x] 执行日志批次 513、SNAPSHOT、TIMESTAMPS、GUARD_INVENTORY 已更新
- [x] 定向全绿；`npm run test:daily` 全绿；真机胶囊五档 + 登录 + 空库/演示库通过
- [x] `SWEEP_SHARD=all` 三通道 0 失败且墙钟 ≤1200s
- [x] 版本戳 bump；中文提交（不 push）
