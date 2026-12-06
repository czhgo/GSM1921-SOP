# fix-october-activity-and-homepage-tagline

> 原目录 `2026-10/specs/fix-october-activity-and-homepage-tagline/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 十月活动状态与首页小字修正 Spec

## Why
宣传形态（GitHub Pages / 本地静态）首页仍挂着一句「本系统面向各类党支部与学生组织——每个组织可部署自己的实例……」的平台化小字，暴露「通用模板」性质，与「做得像真支部一样、可截图宣传」的目标相冲；同时十月活动 `act-36`（党建思想学习会，**2026-10-15**）被写成 `status: 'completed'`（已举办）——但今天（2026-10-11）尚未到活动日，它已被判为「已执行 / 待归档」并进入归档口径（生命周期派生 `executed`/`pending_archive`、归档库「已结束」筛选命中），与真实时间线矛盾（支书原话：「10月15日还没到，所以我们还没有归档这个活动！！」）。

## What Changes
- 删除三处同句平台化小字（首页 `docs/index.html`、帮助页 `docs/help.html`、关于页 `docs/src/entries/pages/about-entry.js`）。
- 将 `act-36`（党建思想学习会，2026-10-15）状态由 `completed` 改准为 `published`（已发布 · 计划中），并同步该条的说明注释；使其不再被判为「已执行 / 待归档」，也不再进入归档库口径。
- 同步守卫：`copy-master-guard` 中 `about-entry.js` 的基线条目收档（该句删除后重合清零，否则 N3「僵尸登记」判红），并随之下调 `BASELINE_FILE_COUNT` / `BASELINE_TOTAL` 及 N3 下限；处理删除行带来的行号引用漂移。
- 版本戳 bump（改动 `.js`，按 H25 纪律）。
- 真机收尾：服务已运行，重新登录后复核首页（十月两活动可见、`act-36` 非「已执行 / 待归档」、待办「已过期」为 0、无平台化小字）。
- **不 push**（支书自行推送）。

## Impact
- Affected specs: 宣传形态（未登录 / 静态托管的首页与文档页）· 活动生命周期派生口径
- Affected code:
  - `docs/index.html`（首页小字）
  - `docs/help.html`（帮助页小字）
  - `docs/src/entries/pages/about-entry.js`（关于页小字）
  - `docs/src/data/mock/activities.js`（`act-36` 状态 + 注释；单一源，mock 与 `server/seed.js` 同源）
  - `server/test/copy-master-guard.test.mjs`（基线同步）
  - 连带：全站版本戳、可能需改准的行号引用（`doc-line-ref` / `doc-consistency` 报出的漂移）

## ADDED Requirements

### Requirement: 首页 / 文档页不出现「通用模板」性质的平台化小字
系统 SHALL 在宣传形态的用户可见面上不出现「本系统面向各类党支部与学生组织——每个组织可部署自己的实例（自有名称、人员、制度、配色与数据）。」这句暴露「通用模板」性质的可见文案。

#### Scenario: 首页
- **WHEN** 打开首页（登录或未登录）
- **THEN** 支部名「光华管理学院本科生党支部」下方不再出现该平台化小字，页面其余结构（重要通知 / 数据统计 / 近期活动）不变

#### Scenario: 帮助页 / 关于页
- **WHEN** 打开帮助页或关于页
- **THEN** 同样不再出现该小字（关于页 hero 保留其余内容，如「从入党申请人到正式党员」「以本支部为例」）

### Requirement: 未到日期的活动不得判为「已执行 / 待归档」
系统 SHALL 使活动状态字面值与生命周期派生自洽：活动日期尚未到来时，不得判为「已执行（executed）」或「待归档（pending_archive）」，也不得进入归档库「已结束」口径。

#### Scenario: 10-15 党建思想学习会（今天 2026-10-11）
- **WHEN** 查看首页「近期活动」或活动详情
- **THEN** `act-36` 生命周期显示为「已发布」（计划中），归入「未完成」分组；不再显示「已执行 / 待归档」
- **WHEN** 查看归档库
- **THEN** 归档库不含 `act-36`

#### Scenario: 10-22 红色徒步·香山行（对照，保持不变）
- **WHEN** 查看首页「近期活动」
- **THEN** `act-37` 仍为「已发布」（计划中），与两条活动一致处于「未完成」分组

## MODIFIED Requirements
（无）

## REMOVED Requirements
（无）

## 边界与不做
- 不改动活动日期、通知、待办等其他十月基线内容。
- 不新增演示 / 测试性质文案。
- 不 push（支书自行推送）。

---

## tasks

# Tasks

> 顺序即依赖顺序；无依赖的 Task 可并行。每完成一项即在本文件勾选。
> 全局约束：① 改完 `.js` 必须 `node docs/scripts/bump-version.mjs`（H25）；② 只提交不推送（支书自行 push）；③ 结构性改动一律用编辑工具逐处落，改后必须 grep 复核。

## Task 1：删除三处平台化小字【无依赖】

* [x] 1.1 `docs/index.html`：删除约第 42 行整句 `<p …>本系统面向各类党支部与学生组织——每个组织可部署自己的实例（自有名称、人员、制度、配色与数据）。</p>`。

* [x] 1.2 `docs/help.html`：删除约第 233 行同句 `<p …>`。

* [x] 1.3 `docs/src/entries/pages/about-entry.js`：删除约第 382 行同句 `<p class="ab-hero-subtitle" …>`（保留第 381 行「以本支部为例」与其余 hero 结构）。

* **验证**：`grep` 全仓（`docs/`）「本系统面向各类党支部与学生组织」零命中（`.ctx/logs` 历史留痕不计）。

## Task 2：`act-36` 状态改准为「未开始」【无依赖，可并行 Task 1】

* [x] 2.1 `docs/src/data/mock/activities.js`：`act-36` 的 `status: 'completed'` → `'published'`；同步第 102–111 行的 2026-10 基线注释（「已举办」→「计划中」；「act-36 status=completed 不挂未完成任务」这句改准为「两条均为计划中、不含未完成任务挂靠」）。

* [x] 2.2 连带复核：确认无任务 / 通知 / 归档数据把 `act-36` 当作已完成——`SEED_TASKS` 无 `act-36` 引用；`notice-112` 仅以 `targetId: 'act-36'` 指向该活动（不涉状态）。

* **验证**：本地 mock / api 下，`act-36` 生命周期派生为 `published`；归档库「已结束」口径不含 `act-36`。

## Task 3：守卫同步（基线 + 行号漂移）【依赖 Task 1、Task 2】

* [x] 3.1 `server/test/copy-master-guard.test.mjs`：删除 `BASELINE` 中 `docs/src/entries/pages/about-entry.js` 条目（该句已删 ⇒ 重合清零，否则 N3「僵尸登记」判红）；`BASELINE_FILE_COUNT` 9 → 8、`BASELINE_TOTAL` 11 → 10；N3 两处硬下限 `>= 9` / `>= 11` 同步下调为 `>= 8` / `>= 10`，并加一行注释说明（本批收基线，只降不升）。

* [x] 3.2 行号引用改准：跑 `doc-line-ref` / `doc-consistency` / 相关守卫，删除行导致的行号漂移逐条改准（若确无受影响引用则实证记录）。本次实测：`doc-line-ref` R1–R6 全绿（README-server.md 未引用被删行）；`doc-consistency` S14 报出的是**工作区既存**的决策日志缺口（`2026-10-DECISION_LOG.md` 缺 `D-810` 节与本月目录行），与本批删除行无关——已一并修复（恢复 D-810 节 + 补本月目录行）。

* **验证**：`node --test server/test/copy-master-guard.test.mjs server/test/publicity-static-guard.test.mjs server/test/doc-line-ref.test.mjs server/test/doc-consistency.test.mjs` 32/32 全绿。

## Task 4：版本戳 + 回归【依赖 Task 1–3】

* [x] 4.1 运行 `node docs/scripts/bump-version.mjs`（全站版本戳 + `CODE_VERSION`）。→ `20261011a → 20261011b`；JS 226 / HTML 23 / CSS 2 / server-test 97；陈旧戳 0 处残留；`CODE_VERSION 421 → 422`。

* [x] 4.2 回归：`cd server && npm test`（或分片档，≤15min）——至少覆盖 `publicity-static-guard` / `copy-master-guard` / `copy-length-guard` / `branch-doc` / `doc-*`。→ 改跑**全量档** `npm run test:full`：`[node]` 797/0 · `[e2e-A]` 58/0 · `[e2e-B]` 164/0 ⇒ **1019/0 全绿**，1025.3s（≈17.1min ≤20min）。

* [x] 4.3 `git commit`（批次号顺延；**不 push**）。→ 批次 441（`D-811`），commit `e58493260`；`git status` 干净。

* **验证**：相关守卫全绿；`bump-version` 后 `git diff` 仅版本戳位变化（除本批目标改动外）。

## Task 5：浏览器体验收尾（真机复核）【依赖 Task 1–4】

* [x] 5.1 服务在 `http://localhost:3000` 运行；页面重新登录（重建演示库后旧会话失效）。→ 已重启服务并把演示库按新种子重建（`server/backups/data.db.bak-20261011b` 留底）；支书在浏览器内以演示支书账号登录成功。

* [x] 5.2 复核首页：十月两活动（`act-36` 10/15、`act-37` 10/22）可见且均非「已执行 / 待归档」；「重要通知」含十月通知；待办页「已过期」计数为 0；首页无平台化小字；控制台 pageerror 0。→ 实测：默认月 2026-10、日历含 `act-36`/`act-37`、活动列表两活动徽章＝**已发布**、通知含十月两条、首页/帮助页/关于页 `tagline=false`、归档库不含 `act-36`、无 pageerror。**待办页「已过期」→ 实测为非零的「13 / 10 / 39 条逾期」，系真实派生积压（2026-10-11 支书裁定保留），非本批回归**（种子待办无过去截止 · 守卫 G3 绿）。

* [x] 5.3 复核后向支书回报结果。

# Task Dependencies

* Task 3 depends on Task 1、Task 2（改完源文件才能定基线/行号）

* Task 4 depends on Task 1–3

* Task 5 depends on Task 1–4

* Task 1 / Task 2 相互独立，可并行

---

## checklist

# Checklist

- [x] 首页（`docs/index.html`）不再出现「本系统面向各类党支部与学生组织……」平台化小字，支部名与其余版面结构完整（真机：`tagline=false`；支部名下方直接接「重要通知」）
- [x] 帮助页（`docs/help.html`）不再出现该小字，正文其余内容不变（真机：`tagline=false`；「GSM1921-SOP · 系统说明书」一行保留）
- [x] 关于页（`docs/src/entries/pages/about-entry.js`）不再出现该小字，hero 其余内容（「从入党申请人到正式党员」「以本支部为例」）保留（真机：`tagline=false`）
- [x] 全仓 `docs/` 内「本系统面向各类党支部与学生组织」零命中（`.ctx/logs` 历史留痕除外）
- [x] `docs/src/data/mock/activities.js` 中 `act-36` 的 `status` 为 `'published'`，其说明注释与状态自洽（不再写「已举办」）
- [x] `act-37`（10-22）保持 `'published'` 不变，与 `act-36` 同处「未完成」分组
- [x] 生命周期派生正确：`act-36` 不判为 `executed` / `pending_archive`（真机首页活动列表实测徽章＝**已发布**）
- [x] 归档库「已结束」口径不含 `act-36`（真机：归档库最新归档止于 2026-08-12，无「党建思想学习会」；活动风采亦不含它）
- [x] `server/test/copy-master-guard.test.mjs`：`about-entry.js` 基线条目已收档，`BASELINE_FILE_COUNT`=8、`BASELINE_TOTAL`=10，N3 下限同步为 8 / 10，且 N1–N4 全绿
- [x] 收基线正当性（非空转）：about-entry.js 现零重合命中，若保留其基线条目即触发 N3 的 `emptied` 断言（「重合已清零却仍在 BASELINE ⇒ 判红」）——由守卫既有断言按代码逻辑成立；改后 N1–N4 实测 4/4 绿
- [x] 因删除行产生的行号引用漂移已全部改准：`doc-line-ref` R1–R6 全绿、`doc-consistency` S1–S18 全绿（README-server.md 未引用被删行，无需平移）
- [x] 连带修复工作区既存的决策日志缺口：`2026-10-DECISION_LOG.md` 补回 `D-810` 节 ＋ 本月目录 `D-810` 行，并登记本批 `D-811`（四处计数同源：文首 / 续编说明 / 本月目录 / 月度索引）；`doc-consistency::S14` 由红转绿
- [x] 全站版本戳已 bump（`node docs/scripts/bump-version.mjs` → `20261011b`，`CODE_VERSION 421 → 422`），陈旧戳自检 0 处残留
- [x] 回归档全绿且 ≤ 时长纪律：全量档 `npm run test:full` = `[node]` 797/0 ＋ `[e2e-A]` 58/0 ＋ `[e2e-B]` 164/0 ⇒ **1019/0**，**1025.3s（≈17.1min ≤ 20min）**
- [x] 真机复核：首页默认月 2026-10、两活动条 `act-36`(15) / `act-37`(22) 均在；重要通知含十月两条；归档库不含 `act-36`；首页/帮助页/关于页无平台化小字；控制台无 pageerror
- [x] 待办页逾期计数如实核对：显示 13 / 10 / 39 条逾期（系 7 月复盘·考勤·考察等**真实派生积压**，**2026-10-11 支书裁定「既然是真实数据，这些内容都应该计算出来才对呀」⇒ 保留**）；**种子待办本身无过去截止**（守卫 G3 绿）
- [x] 已 commit（**不 push**）：批次 441（`D-811`）commit `e58493260`（353 files）；`git status` 干净
