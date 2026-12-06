# round5-dirty-audit-and-truth-baseline

> 原目录 `2026-10/specs/round5-dirty-audit-and-truth-baseline/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 第五轮：脏乱繁专项 × 数据真值基线 Spec

## Why

支书本轮提出四件事，并纠正批次 498 的一条受众口径：

1. **mock 不得削足适履**：mock 数据与适配器必须是服务端 API 结构的真实呈现，结构以 API 为准，改 mock 而不是改 API 迁就演示数据。
2. **daily test 需要精简**：抓主要矛盾、抓关键 probe，在效率与安全之间取平衡（当前 `test:daily` 含 206 个文件、约 1309 条断言、单次约 6 分钟；全套 237 个文件）。
3. **再来一轮 parallel agents 驱动的【脏乱繁】专项**：审查发现要能沉淀为可复用原则，不能只修页面。
4. **每批结束必须报告专项清单与下一轮建议**：专项较多，需要一张现行台账，而不是散落在各批日志里。

同时支书明确修正：内部汇报**起码是支委层＋当事人**可读；有工作组时要保护支委知情权；汇报要尽可能由**组织者汇总工作组、党小组组长汇总党小组**。

## What Changes

- **修正汇报受众与汇总口径（BREAKING，覆盖批次 498 的「支书层」口径）**：可见面改为支委层＋当事人＋该汇报工作组的组织者＋汇报人所在党小组的组长；新增「按工作组汇总」「按党小组汇总」两个只读汇总面。
- **新增数据真值基线**：建立 mock ↔ API 字段结构对照，产出差异报告并修 mock/seed；新增 seed 行漂移检测与修复（只更新既有 seed id，不新增数据）。
- **测试分层**：`test:daily` 收敛为「关键 probe」，全量守卫与真机普查分层运行；新增 probe 预算与分层登记守卫，删除须有覆盖证据。
- **第五轮【脏乱繁】平行审查**：三路独立 lens（不互读），只读产出报告；共识落规则、分歧交支书裁定、修复另落 spec。
- **专项台账与每批报告机制**：在 `.ctx/ENGINEERING_ASSESSMENT.md §四` 建「专项台账」，并在 `CLAUDE.md H20.3` 的 next_prompt 中强制报告台账快照与下轮建议。

## Impact

- Affected specs：`report-parent-and-issue-projection`（受众口径被本 spec 修正）、`audit-round3-modals-and-ia`（脏乱繁审查方法沿用）、`plan-four-round-audit-program`（新增第五轮）、`assign-cross-group-activity-to-party-group`（工作组责任党小组与跨组招募，决定「按工作组 / 按党小组汇总」的组织落点；两 spec 的 Task 1 需同批对齐）。
- Affected code：`docs/src/core/domain/issue-visibility.js`、`docs/src/services/governance/issues.js`、`components/record/report-inbox.js`、`entries/tabs/leader/*`、`entries/tabs/org/*`、`docs/src/data/mock/**`、`docs/src/data/mock-adapter.js`、`server/seed.js`、`server/test/**`、`server/package.json`。
- Affected docs：`SECRETARY_DIRECTIVES.md`、`DATA_MODEL.md`、`PARALLEL_SKILL_AUDIT.md`、`TEST_AND_VERIFICATION.md`、`CLAUDE.md`、`.ctx/ENGINEERING_ASSESSMENT.md`。

## ADDED Requirements

### Requirement: 汇报的组织汇总与知情权

系统 SHALL 让内部汇报按组织关系汇总，同时保证支委层的知情权。

#### Scenario: 支委层可读
- **WHEN** 查看者是支书 / 副支书 / 组织 / 宣传 / 纪检委员
- **THEN** 可读本支部全部内部汇报（含挂工作组与个人汇报）

#### Scenario: 工作组组织者汇总
- **WHEN** 查看者是一场活动或一个专班的组织者，且该汇报挂了对应工作组
- **THEN** 可读该工作组下的全部汇报，并在活动 / 专班上下文看到本组汇总（条数与列表）

#### Scenario: 党小组组长汇总
- **WHEN** 查看者是一个党小组的组长，且汇报人属于该党小组
- **THEN** 可读本组成员提交的汇报，并在组长台看到本组汇总

#### Scenario: 当事人
- **WHEN** 查看者是汇报人、被请求人或被指派人
- **THEN** 可读该条汇报

#### Scenario: 无关成员
- **WHEN** 查看者既非支委层、也非上述当事人 / 组织者 / 组长
- **THEN** 列表与直连接口都读不到该汇报

### Requirement: mock 与 API 结构同构

mock 数据与适配器 SHALL 以服务端 API 的字段结构为准；不得为保留 mock 而削弱 API 或数据模型。

#### Scenario: 结构对照
- **WHEN** 分别在种子库与 mock 形态加载同一集合
- **THEN** 字段集合与类型一致；仅允许带理由的「客户端投影字段」白名单（如按人计算的 `read`）

#### Scenario: 发现漂移
- **WHEN** mock 多出 API 不存在的字段，或缺少 API 必填字段
- **THEN** 修 mock / seed，并登记差异；不得改 API 去迁就 mock

### Requirement: seed 行漂移可检测

种子行（`SEED_*` / seed id）在既有库中 SHALL 可检测是否落后于当前种子，并可幂等修复。

#### Scenario: 旧库升级
- **WHEN** 既有 `data.db` 中的 seed 行与当前 `SEED_*` 不一致
- **THEN** 只更新既有 seed id 的行，不新增、不删除用户数据；重复执行无副作用

### Requirement: 测试分层与 probe 预算

测试 SHALL 分层运行：daily 只保留关键 probe；全量守卫与真机普查另行成档。

#### Scenario: daily 预算
- **WHEN** 运行 `test:daily`
- **THEN** 文件数、断言数与时长不超过登记预算；新增测试须同批登记层级

#### Scenario: 删除有据
- **WHEN** 从 daily 移除或删除一条守卫
- **THEN** 必须给出「被哪条覆盖 / mutation 验证其确已失效」的证据；不得因跑得慢而静默删测

### Requirement: 第五轮脏乱繁平行审查

审查 SHALL 按 H21 协议执行：三路 lens、每路一个 skill、不互读报告。

#### Scenario: 汇总
- **WHEN** 三路报告完成
- **THEN** 主代理只输出共识 / 分歧 / 待裁定，并给出「模式还是个案」判断；共识落原则文档，修复另落 spec

### Requirement: 专项台账与每批报告

系统 SHALL 维护一张现行专项台账，并在每批结束时报告台账快照与下一轮建议。

#### Scenario: 每批收尾
- **WHEN** 任一批次完成
- **THEN** 回复中列出：现行专项、各自状态、下一轮建议；台账以 `.ctx/ENGINEERING_ASSESSMENT.md` 为单一源

## MODIFIED Requirements

### Requirement: 内部汇报可见面（批次 498）

由「支书层＋当事人」改为「支委层＋当事人＋该工作组组织者＋汇报人所在党小组组长」；服务端 `GET /issues` 与前端所有读口继续共用同一判据。

## REMOVED Requirements

### Requirement: 以 mock 现状反推 API

**Reason**：与「数据适配功能」相悖，导致 mock 结构漂移、演示数据绑架真实模型。
**Migration**：以 API / 数据模型为权威，修 mock 与 seed；保留字段须进白名单并写理由。

---

## tasks

# Tasks

- [x] Task 1: 修正汇报受众与组织汇总（BREAKING，覆盖批次 498 口径）
  - [x] SubTask 1.1 `canReadIssue` 扩展：支委层全量＋当事人＋该工作组组织者＋汇报人党小组组长；判据需可注入组织者/党小组解析（纯函数）
  - [x] SubTask 1.2 前端读口与服务端 `GET /issues` 同步；补回归测试（支委层、组织者、组长、无关成员四类）
  - [x] SubTask 1.3 汇总面：活动/专班上下文按工作组汇总；组长台按党小组汇总；复用既有汇报收件箱组件，不造第二套渲染
  - [x] SubTask 1.4 空态与计数：无汇报、无工作组、无党小组时给 `—` 与明确下一步；不造假入口
- [x] Task 2: 原则落盘
  - [x] SubTask 2.1 `SECRETARY_DIRECTIVES.md` 增一条支书原话（逐字＋日期）：支委知情权、组织者按工作组汇总、组长按党小组汇总
  - [x] SubTask 2.2 `DATA_MODEL.md §2.16` 改准受众与汇总口径；`PARALLEL_SKILL_AUDIT §11.3` 增 Boolean 规则（组织汇总）
  - [x] SubTask 2.3 同步 frontmatter / TIMESTAMPS（一改具改，Grep 零残留）
- [x] Task 3: 专项台账与每批报告
  - [x] SubTask 3.1 `.ctx/ENGINEERING_ASSESSMENT.md §四` 新增「专项台账」表（专项 / 性质 / 状态 / 下一动作 / 单一源指针）
  - [x] SubTask 3.2 `CLAUDE.md H20.3` next_prompt 增加「台账快照＋下轮建议」为必报项
  - [x] SubTask 3.3 台账收录现行专项：浮层、反馈受众与汇报、数据生命周期、IA 剩余、宽表卡式化、form-loop 存量红、测试分层、第五轮脏乱繁、mock 结构对齐、全栈延期（任命事务化等）
- [x] Task 4: mock ↔ API 结构真值
  - [x] SubTask 4.1 新增对照脚本 / 测试：种子库 API 字段集合 vs mock 字段集合，输出「多出 / 缺失 / 类型不符」
  - [x] SubTask 4.2 按报告修 mock 与适配器（以 API 为准）；客户端投影字段进白名单并写理由
  - [x] SubTask 4.3 守卫：结构漂移超出白名单即红；报告可重跑
- [x] Task 5: seed 行漂移检测与修复
  - [x] SubTask 5.1 启动时或迁移中检测既有 seed id 行是否落后于当前 `SEED_*`
  - [x] SubTask 5.2 幂等修复：只更新既有 seed id，不新增/删除用户数据；输出修复条数
  - [x] SubTask 5.3 回归：旧种子行 → 升级 → 与当前种子一致；重复执行零改写
- [x] Task 6: daily test 分层与精简
  - [x] SubTask 6.1 采集每个测试文件耗时与断言数，产出「关键 probe / 周期守卫 / 真机普查」三层清单
  - [x] SubTask 6.2 `test:daily` 收敛到预算内（关键 probe：权限、数据真值、迁移、写链、构建完整性、本批改动面）；全量另立脚本
  - [x] SubTask 6.3 删除 / 降层每条须附证据（覆盖来源或 mutation 验证）；新增分层登记守卫与预算守卫
- [x] Task 7: 第五轮【脏乱繁】平行审查
  - [x] SubTask 7.1 主代理定题：7 台 / 62 tab，四问与「模式还是个案」判据
  - [x] SubTask 7.2 三路 lens 并行（web-design-guidelines / design-with-taste / frontend-design），每路只读、不互读
  - [x] SubTask 7.3 汇总共识 / 分歧 / 待裁定；共识落原则文档，修复另落 spec；本篇报告归档 `.ctx/logs/archive/2026-10/`
- [x] Task 8: 验证与交付
  - [x] SubTask 8.1 `test:daily` / 分层套件 / 真机普查按新档运行；记录读数
  - [x] SubTask 8.2 bump 版本戳并复跑 version-stamp（防编辑器旧缓冲回写）
  - [x] SubTask 8.3 执行日志（Why / What / Verification / Boundaries / sample-diff）＋ 中文提交

# Task Dependencies

- Task 1 最先（受众与汇总改动会影响审查基线）
- Task 2 / 3 依赖 Task 1 的口径定稿
- Task 7 在 Task 1 完成后启动，可与 Task 4 / 5 并行
- Task 6 依赖 Task 4 / 5 / 7（以最终测试面收敛分层）
- Task 8 最后

> **回勾依据（2026-10-27 批次 515）**：本文件剩余未勾项经复核均已落地（守卫已存在 / 已提交批次）；逐条依据见 `.ctx/logs/archive/2026-10/specs/SPECS_INDEX.md`。

---

## checklist

# Checklist

## 一、汇报受众与汇总
- [x] 支委层（支书 / 副支书 / 组织 / 宣传 / 纪检）能读到本支部全部内部汇报
- [x] 该工作组的组织者能读到本组汇报；非本组组织者读不到
- [x] 汇报人所在党小组的组长能读到本组汇报；非本组组长读不到
- [x] 当事人（汇报人 / 被请求人 / 被指派人）仍可见
- [x] 无关成员在列表与直连接口都读不到
- [x] 前端与服务端仍共用同一判据（无第二套规则）
- [x] 工作组汇总与党小组汇总各有真实入口，复用既有收件箱组件
- [x] 空态给 `—` 与下一步，不造假入口

## 二、原则落盘
- [x] `SECRETARY_DIRECTIVES.md` 有本轮原话（逐字＋日期），未改写限定词
- [x] `DATA_MODEL.md §2.16` 的受众与汇总口径与代码一致
- [x] `PARALLEL_SKILL_AUDIT §11.3` 有可执行 Boolean 规则
- [x] frontmatter / TIMESTAMPS 同批刷新；全仓 Grep 无旧口径残留

## 三、专项台账
- [x] `.ctx/ENGINEERING_ASSESSMENT.md §四` 有「专项台账」表
- [x] 台账覆盖现行专项（含本 spec 的三项新专项）
- [x] `CLAUDE.md H20.3` 已要求每批报告台账快照与下轮建议
- [x] 台账不新增 `.ctx` 顶层文件

## 四、mock 真值
- [x] 有可重跑的 mock ↔ API 字段对照输出
- [x] mock 多出 / 缺失字段已修（以 API 为准），白名单均有理由
- [x] 结构守卫在漂移时变红
- [x] seed 行漂移检测与幂等修复可用（只更新既有 seed id）
- [x] 重复执行修复零改写

## 五、测试分层
- [x] 有每文件耗时 / 断言数清单与三层归属
- [x] `test:daily` 在登记预算内（文件数 / 断言数 / 时长）
- [x] 全量守卫与真机普查另有可运行档
- [x] 每条删除 / 降层有覆盖证据或 mutation 验证
- [x] 新测试同批登记层级；无孤儿守卫

## 六、第五轮审查
- [x] 三路 lens 各只加载一个 skill、未互读报告
- [x] 每条发现带 `文件:行号` 或 DOM / 截图证据
- [x] 主代理只汇总共识 / 分歧 / 待裁定，不平均意见
- [x] 共识已落原则文档；修复已另落 spec 或任务
- [x] 报告归档 `.ctx/logs/archive/2026-10/`

## 七、交付
- [x] `test:daily` 0 断言失败；分层套件按档通过
- [x] version-stamp 全站单一戳；bump 后复跑
- [x] 执行日志含读数、边界、sample-diff
- [x] 提交体例：`批次 NNN：短标题` + Why / What / Verification / Boundaries

> **回勾依据（2026-10-27 批次 515）**：本文件剩余未勾项经复核均已落地（守卫已存在 / 已提交批次）；逐条依据见 `.ctx/logs/archive/2026-10/specs/SPECS_INDEX.md`。
