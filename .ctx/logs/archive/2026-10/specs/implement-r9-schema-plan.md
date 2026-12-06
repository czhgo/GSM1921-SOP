# implement-r9-schema-plan

> 原目录 `2026-10/specs/implement-r9-schema-plan/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 第九轮 Schema 方案实施 Spec

## Why

第九轮只诊断未实施的三项结构方案，现在阻塞了真实能力：Todo 缺 `branchId` 让 P13 的支部读过滤无法下推；五张热表只有整行 JSON、没有可下推列与索引；宽表一旦出现按子项查询或并发改同一行，整行 JSON 写穿会成为瓶颈。支书裁定：**三项一起做**；拆表建表＋回填＋影子比对，但**不切权威源**，并把「何时可切」写成可执行的判据，防止遗忘。

## What Changes

- **v11 迁移（一次版本，三组 DDL）**
  - `todos` 增 `branch_id TEXT`，事务内回填，建 `idx_todos_branch`。
  - 五张热表（`attendances / inspections / todos / notices / activities`）增 **generated stored 列**（`branch_id`，按需 `status / person_id / activity_id / updated_at`），并建复合索引。
  - 新建影子子表 `agenda_items`、`taskforce_contributions`，回填现有 JSON；**读写仍走 JSON**，子表只做双写与比对。
- **Todo 归属 fail-closed（BREAKING）**
  - 新写口（`POST/PATCH /todos`、快照新增行、mock 同口径）解析不出支部 ⇒ `400`「待办须能归属到支部」。
  - 读口对 `todos` 删除 `DEFAULT_BRANCH` 兜底；`null` 行仅本人或同角色可见**一个兼容周期**，并置 `branchLegacy:true`。
  - 兼容周期结束后（下一次 `SCHEMA_VERSION` 升级或 2026-12-31，先到者为准）`null` 行对所有支部账号不可见。
- **服务端可选分页（向后兼容）**
  - `GET /<resource>` 支持 `?page=&pageSize=&cursor=&branchId=&status=`；**无 `page` 参数时仍整表返回**。
  - 深分页用 `(updated_at, id)` 游标，不用 `OFFSET`；首批只在 `todos / attendances` 的列表读口切换。
- **影子切表判据（必须可执行，不许只写在文档里）**
  - 新增 `server/scripts/schema-split-readiness.mjs`：输出 5 个布尔判据与建议（`READY / NOT_READY`）。
  - 新增 `CLAUDE.md` 乙部 `B-504-1`：登记判据原文与「全真才可切权威源」。
- **回滚**
  - v11 提供 `down()`：删索引与生成列、删影子表、保留 `todos.branch_id` 数据不丢（列可留）；回滚脚本先在临时库演练。

## Impact

- 受影响能力：Todo 归属、支部读过滤（P13）、列表读口性能、活动议程与专班贡献的存储形态。
- 受影响代码：`server/db.js`（迁移与版本）、`server/routes/resources/{index,store,branch-scope,workgroup-routes}.js`、`server/seed*.js`、`docs/src/data/{mock-adapter,api-adapter,data-adapter,seed-manifest}.js`、`docs/src/services/governance/todo.js`、`content/04_web_design/data/DATA_MODEL.md`、`.ctx/SNAPSHOT.md`。
- **不改**：快照仍整表写穿；JSON 表仍是权威源；不做历史行清理（保留期待裁）。

## ADDED Requirements

### Requirement: Todo 行必须能归属支部
系统 SHALL 在写入时解析并落 `branchId`；解析不出时拒绝写入并给出可懂原因。

#### Scenario: 新待办无归属
- **WHEN** 任意角色经 `POST /todos` 或快照新增一条既无父行也无所属人的待办
- **THEN** 返回 `400`，文案点名「待办须能归属到支部」，且不落行

#### Scenario: 兼容期旧行
- **WHEN** 存量待办 `branchId` 为 `NULL` 且请求者为同一 `personId` 或同角色
- **THEN** 该行可见并带 `branchLegacy:true`；其他支部账号不可见

### Requirement: 热表可下推列与索引
系统 SHALL 为五张热表提供 generated stored 列与复合索引，并保证查询结果与整表扫描一致。

#### Scenario: 索引等价
- **WHEN** 对同一集合分别执行「带 `branchId/status` 的 SQL 过滤」与「整表读 + JS 过滤」
- **THEN** 两侧行集与顺序完全一致（`perf-index-equivalence` 断言）

### Requirement: 影子子表与切表判据
系统 SHALL 建表并回填子表、双写、逐行比对，但在判据全真前不得把权威源切到子表。

#### Scenario: 影子一致
- **WHEN** 任一活动议程或专班贡献发生写操作
- **THEN** JSON 行与子表在同一事务内一致；比对脚本报告 `mismatch=0`

#### Scenario: 判据未满足
- **WHEN** 运行 `schema-split-readiness.mjs` 且任一判据为 false
- **THEN** 输出 `NOT_READY` 并列出未满足项；不得切换读写

## MODIFIED Requirements

### Requirement: 列表读口
`GET /<resource>` SHALL 在带 `page` 参数时返回 `{ rows, total, nextCursor }`；不带时保持原整表数组响应（一个版本周期）。

### Requirement: 支部读过滤
`resourceBranchId('todos')` SHALL 不再回落 `DEFAULT_BRANCH`；其余集合本轮不改兜底（登记在 R10-D14）。

## REMOVED Requirements

### Requirement: Todo 读口默认支部兜底
**Reason**：`br-b1` 兜底会把无归属待办静默归到缺省支部，多支部形态下造成错归属与越权可见。
**Migration**：v11 回填能解析的行；解析不出的行保留 `NULL`，按兼容期规则可见，到期隐藏。

## 切表判据（写入 CLAUDE 乙部 B-504-1，禁止只留在本文件）

切换权威源必须**同时**满足：

1. **规模触发（任一）**：`MAX(LENGTH(data)) > 256KB`，或 p95 `> 32KB`，或单表 `> 5,000` 行，或 `/api/v1/bootstrap` 响应 `> 2MB`。
2. **冲突触发**：同一行 7 天内乐观锁 `409` ≥ 3 次。
3. **查询触发**：`agenda` 子项或 `contributions` 子项在 ≥ 2 个读口被按子项过滤/统计。
4. **影子稳定**：`schema-split-readiness.mjs` 连续 7 天 `mismatch=0`，且建/改/归档/删四条写路径双写成功率 100%。
5. **制度前置**：`B-500-4` 保留期已裁定；若裁定为「清理历史行」，先重算第 1 条再决定是否切换。

判据 1–3 **任一**成立，且 4、5 成立 ⇒ 可切；否则维持 JSON 权威源。

## 验证预算（支书令：测试不超过 3 次）

固定 3 次套件级运行，顺序不可换：

1. **定向**：一条命令跑 schema/seed/todo/mock-parity/perf 相关文件（清单见 `tasks.md`）。
2. **daily**：`npm run test:daily`。
3. **全量**：`SWEEP_SHARD=all`（带 `DISABLE_PASSWORD_CHECK=1` / `DEMO_READONLY=0`）。

红项只允许对失败文件单跑诊断，不得再开第四轮套件；修好后在**同一检查点**复跑该套件一次，仍计入该检查点。

---

## tasks

# Tasks

- [x] Task 1: v11 迁移（DDL ＋ 回填 ＋ 回滚）
  - [x] SubTask 1.1 `server/db.js`：`SCHEMA_VERSION` 10 → 11；新增 `v11` 迁移段（单事务）：
    - `ALTER TABLE todos ADD COLUMN branch_id TEXT`；回填规则：`sourceType/sourceId` 命中父行取父 `branchId` → `personId` 命中 `users` 取该人 `branchId` → 否则 `NULL` 并计数 `unresolved`（不猜测）；
    - 五张热表加 generated **VIRTUAL** 列并建复合索引（实施实测：SQLite 不允许给已有数据的表 `ADD ... STORED`，故走 VIRTUAL；未触发 12 步表重建）；
    - 新建影子表 `agenda_items`、`taskforce_contributions` 并回填（`INSERT ... SELECT json_each(...)`）；
    - 幂等：重复启动零改写（`PRAGMA table_xinfo` 识别生成列）；`unresolved` 打印计数。
  - [x] SubTask 1.2 `down()` 回滚：`rollbackV11` 删影子表、删索引与生成列；`todos.branch_id` 保留数据；`schema-split-shadow` S4 演练。
  - [x] SubTask 1.3 `db-migration` / `db-integrity-guard` 增断言：v11 后表结构、索引存在、回填计数正确、二次启动不变。

- [x] Task 2: Todo 归属 fail-closed（BREAKING）
  - [x] SubTask 2.1 服务端写口：`POST/PATCH /todos` 与快照新增行解析不出支部 ⇒ `400`；`mock-adapter` 同口径。
  - [x] SubTask 2.2 读口：`branch-scope.js::resourceBranchId('todos')` 删除默认兜底；`null` 行仅本人/同角色可见并置 `branchLegacy:true`。
  - [x] SubTask 2.3 兼容期到期开关：命名常量（下一次 `SCHEMA_VERSION` 升级或 2026-12-31，先到者为准）；到期后 `null` 行隐藏。
  - [x] SubTask 2.4 测试：新增 `todo-branch-attribution.test.mjs`（新写 400、旧行兼容、到期隐藏），并随定向/daily 复跑。

- [x] Task 3: 热表生成列与索引（真启用）
  - [x] SubTask 3.1 五张热表按需加列：`attendances(branch_id, status, person_id, activity_id, updated_at)`、`inspections(branch_id, activity_id, workgroup_id)`、`todos(branch_id, status, person_id)`、`notices(branch_id, updated_at)`、`activities(branch_id, status, updated_at)`。
  - [x] SubTask 3.2 建复合索引：`(branch_id,status)`、`(branch_id,person_id,activity_id)`、`(branch_id,updated_at)`。
  - [x] SubTask 3.3 服务端读口改为可下推：`_listRowsWithPushdown`；保持「无参数整表读」旧路径。
  - [x] SubTask 3.4 `perf-index-equivalence` 扩到 5 表：SQL 过滤 ≡ 整表 + JS 过滤（行集与顺序）。

- [x] Task 4: 可选分页（向后兼容）
  - [x] SubTask 4.1 `GET /<resource>` 支持 `page/pageSize/cursor/branchId/status`，返回 `{rows,total,nextCursor}`；无 `page` 时原样返回数组。
  - [x] SubTask 4.2 游标 `(updated_at,id)`，禁止 `OFFSET`；`pageSize` 上限 200。
  - [x] SubTask 4.3 首批只在 `todos / attendances` 列表读口切换，其余集合保持整表。
  - [x] SubTask 4.4 `mock-api-parity` 增「同参数同结果」断言。

- [x] Task 5: 影子子表 ＋ 切表判据（不切权威源）
  - [x] SubTask 5.1 双写：议程与专班贡献的写口在同一事务内写 JSON 与子表；读仍走 JSON。
  - [x] SubTask 5.2 `server/scripts/schema-split-readiness.mjs`：输出 5 个布尔判据与 `READY|NOT_READY`。
  - [x] SubTask 5.3 `CLAUDE.md` 乙部新增 `B-504-1`：逐字登记切表判据与「全真才可切」，指向本 spec 与脚本。
  - [x] SubTask 5.4 新增 `schema-split-shadow.test.mjs`：建/改/归档/删四条路径双写后 `mismatch=0`；构造一条 mismatch 必须报 `NOT_READY`。

- [x] Task 6: 文档与台账
  - [x] SubTask 6.1 `DATA_MODEL.md`：Todo 补 `branchId`；影子表标注「非权威源」。
  - [x] SubTask 6.2 `.ctx/SNAPSHOT.md`：schema v11 表结构快照；`README-server.md` 迁移段与路由表补分页参数。
  - [x] SubTask 6.3 `TIMESTAMPS` 与执行日志批次 504（Why/What/Verification/Boundaries/sample-diff）。

- [x] Task 7: 验证与交付（固定 3 次套件运行）
  - [x] SubTask 7.1 第 1 次（定向）：126 / 126 绿（含 R10 定向集）。
  - [x] SubTask 7.2 第 2 次：`npm run test:daily` 1421 / 1421 绿。
  - [x] SubTask 7.3 第 3 次：`SWEEP_SHARD=all` 三通道全绿（读数见执行日志批次 504）。
  - [x] SubTask 7.4 版本戳 bump `20261023a`；中文提交（不 push），体例「批次 504 ＋ Why / What / Verification / Boundaries」。

# Task Dependencies

- Task 2 依赖 Task 1 的 `todos.branch_id` 与回填结果
- Task 3 依赖 Task 1 的生成列；Task 4 依赖 Task 3 的索引（分页下推）
- Task 5 与 Task 2/3/4 可并行（影子表不参与读）
- Task 6 依赖 1–5 的最终行号
- Task 7 最后，且**只允许 3 次套件级运行**；红项只单跑失败文件诊断

---

## checklist

# Checklist

## v11 迁移

- [x] `SCHEMA_VERSION` 为 11；迁移在单事务内完成，重复启动零改写
- [x] `todos.branch_id` 存在；回填按「父行 → 所属人 → NULL」顺序，`unresolved` 有计数且不猜测
- [x] 五张热表的 generated **VIRTUAL** 列与复合索引存在（实施时实测：SQLite 不允许给**已有数据**的表 `ADD ... STORED`，故统一 VIRTUAL；`PRAGMA table_xinfo` 识别生成列，避免重跑重复加列）
- [x] `agenda_items`、`taskforce_contributions` 已建表并回填；行数与 JSON 数组长度一致
- [x] `down()` 可回滚：`rollbackV11` 删影子表与索引、保留 `todos.branch_id` 数据（`schema-split-shadow` S4）

## Todo 归属

- [x] 新写口解析不出支部时返回 400，且不落行（服务端与 mock 同口径）
- [x] `resourceBranchId('todos')` 不再回落 `DEFAULT_BRANCH`
- [x] `NULL` 行仅本人或同角色可见，并带 `branchLegacy:true`
- [x] 兼容期到期条件写成命名常量（下一次 schema 升级或 2026-12-31，先到者为准）
- [x] 跨支部账号看不到他人 `NULL` 待办；党委未选支部看不到

## 索引与分页

- [x] 带 `branch_id/status` 的 SQL 过滤与整表 + JS 过滤行集、顺序完全一致（5 张表）
- [x] `GET /<resource>` 无 `page` 参数时仍返回原数组（旧客户端不受影响）
- [x] 带 `page` 时返回 `{rows,total,nextCursor}`；游标为 `(updated_at,id)`，无 `OFFSET`
- [x] `pageSize` 上限 200；越界有明确错误
- [x] 首批只在 `todos / attendances` 切换分页，其余集合保持整表

## 影子拆表与切表判据

- [x] 议程/贡献写口在同一事务内双写 JSON 与子表
- [x] `schema-split-readiness.mjs` 输出 5 个布尔判据与 `READY|NOT_READY`，且能被构造的 mismatch 判为 `NOT_READY`
- [x] `CLAUDE.md B-504-1` 已逐字登记判据与「全真才可切」，并指向本 spec
- [x] 本批**未**把权威源切到子表；读路径仍走 JSON

## 文档与验证

- [x] `DATA_MODEL` 补 Todo `branchId` 与影子表「非权威源」标注
- [x] `.ctx/SNAPSHOT.md` 与 `README-server.md` 改准 schema v11 与分页参数
- [x] 第 1 次定向测试全绿（126 / 126，文件清单见 tasks 7.1 ＋ R10 定向集）
- [x] 第 2 次 `npm run test:daily` 全绿
- [x] 第 3 次 `SWEEP_SHARD=all` 三通道 0 失败；全程套件级运行不超过 3 次
- [x] 版本戳已 bump（`20261023a`）；执行日志与 `TIMESTAMPS` 已更新
- [x] 已提交（不 push），提交信息含 Why / What / Verification / Boundaries
