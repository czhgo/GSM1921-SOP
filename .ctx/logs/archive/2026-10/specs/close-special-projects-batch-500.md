# close-special-projects-batch-500

> 原目录 `2026-10/specs/close-special-projects-batch-500/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 收口现行十项专项（批次 500）Spec

## Why

支书要求「全局考虑，一推到底，不要分批」：不再把 B-499-1…10 拆成多轮，而是在一个 spec 内完成功能修正、数据真值、测试分层、审查与收口。

本 spec 同时修正两条口径：

1. 内部汇报受众以支书原话为准：**支委层＋当事人＋该工作组组织者＋汇报人所在党小组组长**；汇报要尽可能由**组织者汇总工作组、党小组组长汇总党小组**。
2. mock 不得削足适履：mock / seed / adapter 必须呈现真实 API 结构，结构以 API 与数据模型为准。

## Sample-diff（本轮学习）

- **ai_assumption**：十项专项可以按“一个专项一批”逐轮推进，每批只报本批读数。
- **human_intent**：十项要在一轮内全局收口，专项之间共享的判据、测试与文档必须一起改；不要用分批掩盖跨专项依赖。
- **divergence_type**：scope_narrowing（把全局收口缩成单专项批次）。
- **generalization（Boolean）**：IF 用户明确要求「不要分批」THEN 一个 spec 覆盖全部在办专项，批次只作为提交单位，不作为交付单位。
- **evidence**：支书 2026-10-21「请全局考虑，一推到底！不要分批！」；CLAUDE.md 乙部 B-499-1…10。

- **ai_assumption**：daily test 精简可以靠删测试或放宽守卫。
- **human_intent**：抓主要矛盾与关键 probe，重活移到 precommit，覆盖不能丢。
- **divergence_type**：priority_inversion（把“跑得快”置于“安全覆盖”之上）。
- **generalization（Boolean）**：IF 测试移出 daily THEN 必须移入 precommit/weekly 并给出覆盖来源；不得静默删除。
- **evidence**：支书答复「约 4 分钟，重活移 precommit」。

## What Changes

- **B-499-3 跨角色派生待办**：待办生成端按「到人」归属收敛，`visitor` 聚合键不再写成跨角色行；通知已读销项只销本人/本角色；同一次 flush 不再因他人行 403 把成功提示打成失败。
- **B-499-2 汇报受众与汇总**：受众改为支委层＋当事人＋工作组组织者＋党小组组长；新增按工作组 / 按党小组的只读汇总面，复用既有收件箱组件。
- **B-499-4 mock↔API 结构真值**：建立可重跑的全集合结构对照，修 mock/seed/adapter；客户端投影字段进白名单并写理由。
- **B-499-5 daily test 分层**：daily 收敛到约 4 分钟；page-sweep / form-loop 全量 / 纯视觉审计移入 precommit；新增分层登记与预算守卫。
- **B-499-6 第五轮脏乱繁审查**：功能改造完成后三路并行只读审查；共识项本轮直接修，分歧列待裁定。
- **B-499-7 IA 剩余项**：收口 R3-08/11/12/14/15/17/18/21/25/27/29、F10 与三条链接/状态真值；账实对齐。
- **B-499-8 数据生命周期（安全模式）**：seed 行漂移检测与「只修既有 seed id」幂等修复；cleanup 默认 dry-run，只清孤儿附件与旧备份；备份清单与演示库重建脚本。
- **B-499-9 任命事务化**：任命与支委配置改为服务端单事务语义端点；前端一次调用；失败不留半写。
- **B-499-10 宽表卡式化**：关系矩阵族、纪检考勤汇总、成员流动台账在 ≤640px 提供堆叠卡片；补静态与 390px 真机守卫。
- **B-499-1 跨组活动余项**：补一条跨组活动创建 / 协调的聚焦 probe，清理残留文档漂移后关闭该专项。

## Impact

- Affected specs：`round5-dirty-audit-and-truth-baseline`（本 spec 吸收其 Task 1/4/5/6/7）、`audit-round3-modals-and-ia`（本轮并入 IA 余项，旧 spec 仅作历史）、`report-parent-and-issue-projection`（受众口径再次修正）、`assign-cross-group-activity-to-party-group`（B-499-1 余项）。
- Affected code：`docs/src/services/governance/{todo,notice,issues}.js`、`docs/src/core/domain/issue-visibility.js`、`docs/src/components/record/report-inbox.js`、`docs/src/components/governance/{issue-dispatch-view,work-overview}.js`、`docs/src/components/ui/{relation-matrix,data-table}.js`、`docs/src/data/{mock-adapter,api-adapter,data-adapter}.js`、`docs/src/data/seed-manifest.js`（新增）、`docs/src/services/branch/appointment.js`、`server/routes/resources/*`、`server/routes/member.js`、`server/db.js`、`server/seed.js`、`server/scripts/{backup,cleanup,rebuild-demo}.mjs`、`server/test/**`。
- Affected docs：`SECRETARY_DIRECTIVES.md`、`DATA_MODEL.md`、`DESIGN_SYSTEM.md`、`PARALLEL_SKILL_AUDIT.md`、`TEST_AND_VERIFICATION.md`、`README-server.md`、`CLAUDE.md`、`.ctx/ENGINEERING_ASSESSMENT.md`。

## ADDED Requirements

### Requirement: 跨角色派生待办安全

待办生成 SHALL 按「到人」归属；任何页面不得为其他角色 / 其他成员生成可写入的待办行。

#### Scenario: 访客派生
- **WHEN** 普通成员打开访客台 / 待办页
- **THEN** 派生出的通知、活动、专班待办均带本人 `personId`；不得生成 `role:'visitor'` 且无 `personId` 的行

#### Scenario: 种子待办
- **WHEN** 普通成员或组长在 API 形态加载
- **THEN** 客户端不得补入其他角色的种子待办；服务端已有种子行保持只读

#### Scenario: 通知销项
- **WHEN** 任一角色点开通知标记已读
- **THEN** 只销本人或本角色的通知待办，不得改动其他角色 / 其他人的待办

#### Scenario: 成功提示
- **WHEN** 同一次 flush 中一行待办被服务端拒绝
- **THEN** 不得把同批合法写入的成功提示打成「未保存成功」；拒绝原因可见且可定位

### Requirement: 汇报受众与组织汇总

内部汇报 SHALL 按组织关系可见与汇总，同时保证支委层知情权。

#### Scenario: 支委层
- **WHEN** 查看者为支书 / 副支书 / 组织 / 宣传 / 纪检委员
- **THEN** 可读本支部全部内部汇报

#### Scenario: 工作组组织者
- **WHEN** 查看者为该汇报所挂活动 / 专班的组织者
- **THEN** 可读该工作组下全部汇报，并在活动 / 专班上下文看到本组汇总

#### Scenario: 党小组组长
- **WHEN** 查看者为汇报人所在党小组的组长
- **THEN** 可读本组成员提交的汇报，并在组长台看到本组汇总

#### Scenario: 当事人与无关成员
- **WHEN** 查看者为汇报人 / 被请求人 / 被指派人
- **THEN** 可读该条；既非支委层、也非上述角色者，列表与直连接口均读不到

### Requirement: mock 与 API 结构同构

mock / seed / adapter SHALL 以服务端 API 与数据模型为准，不得为演示数据削弱 API。

#### Scenario: 全集合对照
- **WHEN** 运行结构对照
- **THEN** 每个有种子源的表逐字段比对字段集合与类型，输出多出 / 缺失 / 类型不符

#### Scenario: 白名单
- **WHEN** 客户端确有投影字段（如按人的 `read`）
- **THEN** 进入白名单并写理由；白名单外的漂移即失败

### Requirement: seed 行漂移与生命周期（安全模式）

既有 seed 行 SHALL 可检测、可幂等修复；清理 SHALL 默认只读。

#### Scenario: 旧库升级
- **WHEN** 既有库中的 seed 行落后于当前 `SEED_*`
- **THEN** 只更新既有 seed id 的种子自有字段，保留运行时字段；不新增、不删除用户数据

#### Scenario: 清理
- **WHEN** 运行 cleanup
- **THEN** 默认 dry-run，只报告孤儿附件、悬空附件与过期备份；`--apply` 也只删确认项，不自动删业务记录

#### Scenario: 演示库重建
- **WHEN** 运行 rebuild-demo
- **THEN** 生产环境拒绝 demo；输出库带 `seed_meta(mode, seed_version)`；不得触碰生产库、附件与备份目录

### Requirement: 测试分层与预算

daily SHALL 只保留关键 probe，重活移入 precommit / weekly。

#### Scenario: 预算
- **WHEN** 运行 `test:daily`
- **THEN** 墙钟时间 ≤ 约 4 分钟；文件与断言数不高于登记预算

#### Scenario: 移出不丢覆盖
- **WHEN** 任一文件移出 daily
- **THEN** 登记移入层与覆盖来源；不得静默删除

### Requirement: 第五轮脏乱繁审查

审查 SHALL 在功能改造完成后按 H21 执行：三路 lens、各一 skill、不互读。

#### Scenario: 汇总与修复
- **WHEN** 三路报告完成
- **THEN** 主代理输出共识 / 分歧 / 待裁定；共识项本轮直接修，分歧列待裁定；报告归档 `.ctx/logs/archive/2026-10/`

### Requirement: IA 剩余项与链接真值

R3 未闭环项 SHALL 在本轮收口；链接落点与页签映射必须真实可达。

#### Scenario: 共享件
- **WHEN** 查看「我的处置」
- **THEN** 顶层为两段、非四段；渲染时不得整批标已读；令牌说明移入 help

#### Scenario: 文案
- **WHEN** 检查 R3-15/17/18/21/27/12
- **THEN** 对应冗余文案零命中，并纳入既有文案守卫

#### Scenario: 链接
- **WHEN** 打开 `activity.html?activityId=x`、思想汇报「完整记录」、组长待办 `review`
- **THEN** 均落到真实对象 / 真实页签，不得死映射或落到错误列表

### Requirement: 任命事务化

任命与支委配置 SHALL 在服务端单事务内完成。

#### Scenario: 支书任命
- **WHEN** 党委任命 / 撤换支书
- **THEN** 支部 `secretaryId`、双方 `users.role`、任期记录封口与新建在同一事务；任一步失败整体回滚

#### Scenario: 并发
- **WHEN** 两个会话同时任命且携带同一 `expectedSecretaryId`
- **THEN** 一个成功、一个 409；库内每支部至多一条未封口任期记录

#### Scenario: 支委配置
- **WHEN** 支书 / 副支书配置或撤销支委身份
- **THEN** `users.role` 与 `auth_audit` 同事务写入；审计失败不得留下无审计的角色变更

### Requirement: 宽表窄屏承载

宽表 SHALL 在 ≤640px 提供堆叠卡片或表内滚动，页面主体不得横向溢出。

#### Scenario: 关系矩阵
- **WHEN** 390px 查看考勤矩阵 / 考察总表 / 专班报名 / 支部分工 / 表态汇总
- **THEN** 按人 / 按项目显示堆叠卡片；保留转置、分页、`—`、状态与下钻

#### Scenario: 固定宽表
- **WHEN** 390px 查看纪检考勤汇总、成员流动台账
- **THEN** 每条记录显示带字段标签的卡片，操作按钮不丢

## MODIFIED Requirements

### Requirement: 内部汇报可见面（批次 498 / round5）

由「支书层＋当事人」改为「支委层＋当事人＋该工作组组织者＋汇报人所在党小组组长」；前端与服务端继续共用同一判据。

### Requirement: 工作台承载与文案

「我的处置」四段收为两段；条线表动作列并入「待处理」；浮窗设置链统一短文案；窄屏表格与矩阵按 §4.20 的响应式形态处理，并同步修正设计系统中已漂移的条目。

## REMOVED Requirements

### Requirement: 客户端替其他角色派生待办

**Reason**：与服务端行级写门冲突，导致合法写入被连带 403。
**Migration**：待办生成端补 `personId`、种子按当前角色过滤、销项按本人/本角色收敛；历史 `visitor` 无主行只读忽略。

### Requirement: 以 mock 现状反推 API

**Reason**：会导致结构漂移与演示数据绑架真实模型。
**Migration**：以 API / 数据模型为权威修 mock 与 seed；保留字段进白名单并写理由。

---

## tasks

# Tasks

- [x] Task 1: 跨角色派生待办安全（B-499-3）
  - [x] SubTask 1.1 `VisitorTodoDeriver` 三条派生链（通知 / 活动 / 专班）逐条补 `personId`；去重与 stale 清理按人收敛
  - [x] SubTask 1.2 `seedTodos` 在 API 形态只补当前角色匹配的种子，或跳过客户端播种；不得补其他角色行
  - [x] SubTask 1.3 `completeBySource` 增加 `{ personId, role }` 作用域；`NoticeStore.markRead` 只销本人/本角色
  - [x] SubTask 1.4 `refreshExpiredStatus` 无会话时不得写跨角色行；同步既有纯函数测试
  - [x] SubTask 1.5 回归：participant 上传 `prop-commissioner` 新行 → 403 且整批不写；上传带 `personId` 的 visitor 行 → 200；同批合法写入成功提示不被反转
- [x] Task 2: 汇报受众与组织汇总（B-499-2）
  - [x] SubTask 2.1 `canReadIssue` 扩展为支委层＋当事人＋工作组组织者＋汇报人党小组组长；判据纯函数、可注入组织者/组长解析
  - [x] SubTask 2.2 前端读口与服务端 `GET /issues` 同步；补四类角色回归（支委层 / 组织者 / 组长 / 无关成员）
  - [x] SubTask 2.3 汇总面：活动 / 专班按工作组汇总，组长台按党小组汇总；复用 `report-inbox`，不造第二套渲染
  - [x] SubTask 2.4 空态与计数：无汇报 / 无工作组 / 无党小组给 `—` 与下一步
- [x] Task 3: mock ↔ API 结构真值（B-499-4）
  - [x] SubTask 3.1 新增结构对照测试 / 脚本：逐表逐字段比对字段集合与类型，输出多出 / 缺失 / 类型不符
  - [x] SubTask 3.2 按报告修 mock / seed / adapter（以 API 为准）；客户端投影字段进白名单并写理由
  - [x] SubTask 3.3 扩 `mock-api-parity` 到全部有种子源的表；漂移即红
- [x] Task 4: seed 行漂移与数据生命周期（B-499-8，安全模式）
  - [x] SubTask 4.1 新增 `seed-manifest.js`：集合 / 表、seed 源、id 规则、生命周期分类、init 档、seedOwnedFields / runtimeFields
  - [x] SubTask 4.2 `detectSeedDrift` / `planSeedRepair`：只比较 seedOwnedFields；只更新既有 seed id，不增不删；保留运行时字段
  - [x] SubTask 4.3 服务端 v9 `seed_meta` + 启动幂等修复；浏览器拆分 `repairExistingSeedRows` 与 `syncDemoSeedSet`
  - [x] SubTask 4.4 `cleanup.mjs`：默认 dry-run，报告孤儿附件 / 悬空附件 / 旧备份；`--apply` 只删确认项；`--keep 14`
  - [x] SubTask 4.5 `rebuild-demo.mjs`：demo / baseline 两模式，生产拒绝 demo，不触碰生产库与附件
  - [x] SubTask 4.6 备份清单 `backup.json`（user_version / seed_version / 逐表行数 / 附件数 / sha256）；`archiveRecords` 单删联动物理文件
  - [x] SubTask 4.7 守卫：分类完整性、reset 分区完整性、init 空态真实性、API token no-op、清理安全、重建边界
- [x] Task 5: 任命事务化（B-499-9）
  - [x] SubTask 5.1 新增 `POST /branches/:id/appointments`：单事务写 branch / 双方 users / 任期封口与新建；`expectedSecretaryId` 乐观锁
  - [x] SubTask 5.2 新增 `POST /branches/:id/branch-commissioners`：`users.role` 与 `auth_audit` 同事务；服务端生成审计人 / 时间
  - [x] SubTask 5.3 前端 `appointment.js` 改为一次调用；删除吞错；成功后用服务端返回值刷新本地
  - [x] SubTask 5.4 mock 适配器提供同名方法，内部快照 + 失败恢复，保持 all-or-nothing
  - [x] SubTask 5.5 回归：失败注入（trigger）整体回滚；并发 200/409；每支部至多一条未封口记录；权限与审计口径不变
- [x] Task 6: IA 剩余项与链接真值（B-499-7）
  - [x] SubTask 6.1 共享件：`issue-dispatch-view` 四段收两段、去整批已读、令牌说明移 help；`work-overview` 动作列并入待处理；6 处 `settingsLink` 统一短文案
  - [x] SubTask 6.2 单页：R3-11 移动端日期格、R3-12 思想汇报冗余、R3-14 专班报名工具行、R3-15 空态、R3-17/18 名册文案、R3-21 思想汇报文案、R3-27 招募通知
  - [x] SubTask 6.3 链接 / 状态真值：`activity.html` 接受 `id|activityId`；思想汇报「完整记录」落 `person.html`；组长 `review` 映射改真实页签或删除
  - [x] SubTask 6.4 账实对齐：`audit-round3-modals-and-ia` 按实际勾选 / 改注；重跑 `ia-inventory`；`B-499-7` 指向本轮 spec
  - [x] SubTask 6.5 守卫：扩 `ui-modal-form-guard` / `work-overview-layers` / `roster-filter-guard` / 文案守卫；tabMap 每值必须真实存在
- [x] Task 7: 宽表窄屏承载（B-499-10）
  - [x] SubTask 7.1 `relation-matrix` ≤640px 堆叠：byPerson 一人一卡、byItem 一项一卡；保留转置、分页、`—`、状态、下钻
  - [x] SubTask 7.2 纪检考勤汇总：`data-responsive="cards"` + 完整 `data-label`；打印仍为表格
  - [x] SubTask 7.3 成员流动台账：卡式行 + 8 个字段标签；已撤销留痕与操作保留
  - [x] SubTask 7.4 设计系统改准：§4.10 / §4.20.7 增「矩阵窄屏堆叠＝同一关系行的响应式形态」；修正思想汇报矩阵、名册数据表、手写表位置漂移
  - [x] SubTask 7.5 守卫：静态卡式断言 + 390px 真机无横向溢出 + 信息完整性
- [x] Task 8: 跨组活动余项（B-499-1）
  - [x] SubTask 8.1 补一条聚焦 probe：创建跨组活动 → 责任组 → 跨组深参 → 协调标记，覆盖 API 与 mock 同口径
  - [x] SubTask 8.2 清理 B-499-1 的残留文档 / 守卫漂移，关闭该专项
- [x] Task 9: daily test 分层（B-499-5）
  - [x] SubTask 9.1 采集每个测试文件耗时与断言数，产出三层清单（daily / precommit / weekly）
  - [x] SubTask 9.2 daily 收敛到约 4 分钟：保留权限、数据真值、迁移、写链、构建完整性、本批改动面与防假绿守卫
  - [x] SubTask 9.3 page-sweep、form-loop 全量、纯视觉 / 审计守卫移入 precommit；每条移出登记覆盖来源
  - [x] SubTask 9.4 新增分层登记守卫与预算守卫；新增测试必须登记层级
- [x] Task 10: 第五轮脏乱繁审查（B-499-6）
  - [x] SubTask 10.1 主代理定题与判据；三路 lens 各只加载一个 skill、不互读
  - [x] SubTask 10.2 报告归档 `.ctx/logs/archive/2026-10/`；每条带 file:line / DOM / 截图证据
  - [x] SubTask 10.3 汇总共识 / 分歧 / 待裁定；共识项本轮直接修，分歧列待裁定；规则落 `PARALLEL_SKILL_AUDIT` / `DESIGN_SYSTEM`
- [x] Task 11: 文档、台账与交付
  - [x] SubTask 11.1 `SECRETARY_DIRECTIVES.md` 收录本轮原话；`DATA_MODEL` / `DESIGN_SYSTEM` / `TEST_AND_VERIFICATION` / `README-server` 同步
  - [x] SubTask 11.2 `.ctx/ENGINEERING_ASSESSMENT.md §四` 专项台账更新；`CLAUDE.md` 乙部只留在办项并同步 next_prompt 必报项
  - [x] SubTask 11.3 frontmatter / TIMESTAMPS 同批刷新；全仓 Grep 旧口径零残留
  - [x] SubTask 11.4 验证：daily / precommit / page-sweep / 真机关键闭环；bump 版本并复跑 version-stamp
  - [x] SubTask 11.5 执行日志（Why / What / Verification / Boundaries / sample-diff）＋ 中文提交
- [ ] Task 12（遗留，未完成）：precommit e2e 存量 9 条 —— e2e-B `A5 项目分工空态` · `S3 工作流块配置区` · `secretary-todo-reject-reason` · `org-roster-member-add-save`；e2e-A `核心闭环议程→归档` · `B3-1 补课回写` · `党委支部配置向导` · `判据A 跨标签` · `判据D 断服静默`（自污染）。根因与证据见批次 500 执行日志 §四；其中「支部配置引导向导落点」登记为 `CLAUDE.md` 乙部 `B-500-10`

# Task Dependencies

- Task 1 / 2 共享 governance 域，先做 Task 1（待办写链）再做 Task 2（汇报读链）
- Task 3 / 4 / 5 可并行，但 Task 4 依赖 Task 3 的 manifest 口径
- Task 6 / 7 可并行；Task 7 的守卫依赖 Task 6 的文案 / 链接收口
- Task 8 依赖 Task 1–7 的最终口径，用于补最后的跨组 probe
- Task 9 依赖 Task 1–8（以最终测试面分层）
- Task 10 依赖 Task 1–9（功能与测试稳定后再审查）
- Task 11 最后

---

## checklist

# Checklist

## 一、跨角色派生待办（B-499-3）
- [x] 访客台通知 / 活动 / 专班派生待办均带本人 `personId`
- [x] API 形态不再由客户端补入其他角色种子待办
- [x] 通知已读只销本人 / 本角色待办
- [x] 无会话时过期刷新不写跨角色行
- [x] participant 上传其他角色待办行 → 403 且整批不写
- [x] 带 `personId` 的 visitor 待办行 → 200
- [x] 同批合法写入的成功提示不被 403 反转

## 二、汇报受众与汇总（B-499-2）
- [x] 支委层五角色都能读本支部全部内部汇报
- [x] 该工作组组织者能读本组汇报；非本组组织者读不到
- [x] 汇报人所在党小组组长能读本组汇报；非本组组长读不到
- [x] 当事人仍可见；无关成员列表与直连都读不到
- [x] 前端与服务端共用同一判据
- [x] 活动 / 专班有按工作组汇总，组长台有按党小组汇总
- [x] 空态给 `—` 与下一步，不造假入口

## 三、mock ↔ API 结构真值（B-499-4）
- [x] 全集合结构对照可重跑，输出多出 / 缺失 / 类型不符
- [x] 白名单外漂移为零；每条白名单有理由
- [x] `mock-api-parity` 覆盖全部有种子源的表
- [x] 结构漂移时守卫变红

## 四、seed 漂移与生命周期（B-499-8）
- [x] `seed-manifest.js` 覆盖全部持久化键与表，未分类即红
- [x] reset 分区完整：keep ∪ clear = 全集且无交集
- [x] init 两轮加载后业务域为空且无 seed id；工作组 / 补课 / 上报 / 党小组不回种子
- [x] 旧 seed 行升级后与当前 `SEED_*` 一致；二次执行零改写
- [x] 修复只改 seedOwnedFields，运行时字段保留
- [x] cleanup 默认 dry-run；`--apply` 只删确认项；`--keep 14` 生效
- [x] `archiveRecords` 单删联动物理文件，或有单一规则并被测试钉住
- [x] backup.json 含 user_version / seed_version / 逐表行数 / 附件数 / sha256
- [x] rebuild-demo 生产拒绝 demo；demo 通过 parity；baseline 零演示成员
- [x] 不新增服务端「一键清空」API；不自动删业务记录

## 五、任命事务化（B-499-9）
- [x] 支书任命在单事务内完成 branch / 双方 users / 任期封口与新建
- [x] 任一步失败整体回滚；库内无半写
- [x] 并发任命 200 / 409；每支部至多一条未封口记录
- [x] 支委配置 users.role 与 auth_audit 同事务
- [x] 前端只调用一次语义端点，不再吞错
- [x] mock 形态同样 all-or-nothing
- [x] 权限口径不变；审计人 / 时间由服务端生成

## 六、IA 剩余项（B-499-7）
- [x] 「我的处置」顶层两段；渲染时不整批标已读；无长令牌说明
- [x] 条线表动作列并入待处理
- [x] 6 处浮窗设置链统一短文案
- [x] R3-11/12/14/15/17/18/21/27 对应冗余文案零命中
- [x] `activity.html?id=x` 与 `?activityId=x` 等价
- [x] 思想汇报「完整记录」落到 `person.html` / `thought-report.html`
- [x] 组长 `review` 映射每值都真实存在
- [x] 旧 spec 账实对齐；`ia-inventory` 已重跑（62 tab / 103 卡片 / 117 链接）
- [x] 新增 / 扩展守卫覆盖上述判据

## 七、宽表窄屏（B-499-10）
- [x] 关系矩阵 ≤640px 按人 / 按项目堆叠卡片
- [x] 转置、分页、`—`、状态、下钻在卡片形态保留
- [x] 纪检考勤汇总卡式行字段标签完整；打印仍为表格
- [x] 成员流动台账卡式行 8 字段完整；已撤销留痕保留
- [x] 390px 页面无横向溢出；桌面 ≥1024px 仍为原表格
- [x] 设计系统已改准并与实现一致
- [x] 静态卡式守卫 + 390px 真机守卫通过

## 八、跨组活动余项（B-499-1）
- [x] 聚焦 probe 覆盖创建 → 责任组 → 跨组深参 → 协调
- [x] API 与 mock 结构 / 错误口径一致
- [x] 残留文档与守卫漂移清理完毕
- [x] 「责任党小组」补真机流程（主题党日 → 组织落点），三条不可达项改 `machine:false` 并写明 reason

## 九、测试分层（B-499-5）
- [x] 有每文件耗时 / 断言数清单与三层归属
- [x] `test:daily` 墙钟约 4 分钟内（实测 74s / 1386 例），文件 / 断言不超预算（1383 → 1386 同批登记）
- [x] page-sweep / form-loop 全量 / 纯视觉审计在 precommit
- [x] 每条移出有覆盖来源，无静默删除
- [x] 新测试同批登记层级；无孤儿守卫

## 十、第五轮审查（B-499-6）
- [x] 三路 lens 各只加载一个 skill、不互读
- [x] 每条发现带 file:line / DOM / 截图证据
- [x] 主代理只汇总共识 / 分歧 / 待裁定
- [x] 共识已落规则并在本轮修复；分歧列待裁定
- [x] 报告归档 `.ctx/logs/archive/2026-10/`（A/B/C 三份）

## 十一、文档与交付
- [x] `SECRETARY_DIRECTIVES.md` 有本轮逐字原话与日期
- [x] `DATA_MODEL` / `DESIGN_SYSTEM` / `TEST_AND_VERIFICATION` / `README-server` 与代码一致
- [x] 专项台账更新；CLAUDE 乙部只留在办项
- [x] frontmatter / TIMESTAMPS 同批刷新；旧口径 Grep 零残留
- [ ] daily / precommit / page-sweep / 真机关键闭环通过
- [x] version-stamp 全站单一戳（20261021c）；bump 后复跑
- [ ] 执行日志含读数、边界、sample-diff
- [ ] 提交体例：`批次 500：短标题` + Why / What / Verification / Boundaries
