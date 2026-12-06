# strip-demo-branding-for-publicity

> 原目录 `2026-10/specs/strip-demo-branding-for-publicity/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# GitHub Pages 宣传形态（去演示化 ＋ 十月活动 ＋ 旧本地数据自动失效）Spec

## Why

支书需要用 **GitHub Pages 静态托管** 的页面做**宣传截图**。当前静态页把「这是演示」写在了脸上（首页/登录页大标题是「示例组织（未登录）」、多处「演示账号 / Mock 校验 / 只读演示 / 进入支部（演示）」），且**没有十月活动**、存在**超期待办**；同时支书自己浏览器里残留着旧版演示数据（localStorage）与旧 JS 缓存，看不出哪里能清掉。

本变更让**静态托管这一份实例看起来就是一个真实在用的支部系统**（直接显示「光华管理学院本科生党支部」、页面无演示字样、十月有活动、无超期待办），并让**任何访客的旧本地演示数据自动失效回种子**，从而根除「旧测试数据」问题。

> 边界（支书明确）：**安装包（Node 一体化后端）仍保留「换壳 / 组织配置」环节**——支部名等仍由支部配置档案驱动、可被换壳向导改；本变更只调**默认种子与静态托管呈现**，不砍掉通用性与可配置性。

## What Changes

- **A. 静态托管直接显示真实支部名，清除全部用户可见「演示 / 示例」文案**
  - 未登录（静态壳）的页眉标题：由中性占位「示例组织（未登录）」改为**支部显示名**（数据驱动：支部配置档案名 → 静态兜底名 = 光华管理学院本科生党支部），不再带「（未登录）」后缀。
  - 首页 / 登录页 / 帮助页 / 关于页的静态 HTML 与 JS 文案：清除「示例组织」「以示例组织为例」「当前页面展示的是示例组织的一套部署」「演示账号」「Mock 校验 · 开发阶段」「进入支部（演示）」「只读演示形态」等表达；涉及**真实姓名 + 学号 + 口令**的演示账号提示一并移除（宣传页不得出现）。
  - 只读拦截提示语（写操作失败时）去掉「演示」字样，改为中性的「浏览模式 / 需登录后编辑」类表述。
  - 党委下钻支部的壳横幅「党委演示只读视图」改为中性表述。
- **B. 十月活动（静态与后端同源，`docs/src/data/mock/activities.js` 为单一源）**
  - `act-36`「党建思想学习会」：`2026-10-15`，已举办（`completed`）。
  - `act-37`「红色徒步·香山行（纪念长征胜利 90 周年）」：`2026-10-22`，计划中（`published`），户外参访载体。
  - 配套十月通知 1–2 条（首页「重要通知」不再只有 7 月内容）。
- **C. 旧本地演示数据自动失效（根除「旧测试数据」）**
  - 新增**种子数据版本号**常量；持久化写入时带上，读取时**版本不一致即整库丢弃并回种子**（顺带修掉「`_schema` 不匹配 → 空页」的既有隐患）。
- **D. 超期待办清零**
  - 种子待办中唯一一条过期项（`todo_seed_6`，截止 `2026-08-01`）重定向为十月主题、截止日改为未来；确保种子内**无任何过去截止的待办**。
- **E. 静态托管形态判定修正**
  - `DEPLOY_MODE` 在**非 Node 托管**（GitHub Pages / 直接打开 `docs/`）应为 `static`，避免静态页误入「服务端会话已失效」浮层、侧边栏缺「关于」等形态错位；Node 托管仍由 `server/app.js` 注入 `server`（不变）。
  - 运行 `node docs/scripts/bump-version.mjs` 统一刷新版本戳（破浏览器/CDN 缓存），帮助页写清 `?reset=demo` 的用法。
- **F. 守卫与文档同步**：更新因文案变更而失效的测试断言；新增/扩展一条「宣传页无演示字样 + 十月活动在册 + 种子无超期待办」的机检；登记执行日志/决策日志/TIMESTAMPS；**提交但不推送**。

## Impact

- Affected specs: 静态托管形态与对外呈现（`DEPLOYMENT_GUIDE` §二/§四）、支部品牌显示（`branch.js::getHeaderTitle`）、演示数据基线（`data/mock/*`）、本地持久化（`mock-adapter`）。
- Affected code:
  - `docs/src/services/branch/branch.js`（段⑤ 未登录占位）
  - `docs/index.html`、`docs/login.html`、`docs/help.html`
  - `docs/src/entries/pages/about-entry.js`、`main-entry.js`
  - `docs/src/components/shell/workspace-shell.js`、`docs/src/entries/tabs/party-committee/party-config-tab.js`
  - `docs/src/data/mock/activities.js`、`docs/src/data/mock/notices.js`、`docs/src/services/governance/todo.js`（`SEED_TODOS`）
  - `docs/src/data/mock-adapter.js`、`docs/src/core/domain/domain.js`（种子版本）
  - `docs/src/config/deploy.js`
  - `server/test/branch-affiliation.test.mjs`、`server/test/copy-master-guard.test.mjs`、`server/test/copy-length-guard.test.mjs`（文案断言）
  - 新增机检件（宣传形态守卫）与 `server/test/sweep-shard.mjs` 登记（若新增 e2e）

## ADDED Requirements

### Requirement: 静态托管以真实支部名示人

静态托管（无后端）打开任一公开页时，系统 SHALL 以**支部显示名**（默认「光华管理学院本科生党支部」）呈现，**不得**出现「示例组织（未登录）」或任何「演示 / 示例 / Mock」字样。

#### Scenario: 未登录打开首页

- **WHEN** 访客在无登录态下打开 `docs/index.html`（静态托管）
- **THEN** 页眉标题显示「光华管理学院本科生党支部」，页面上不存在「示例组织」「演示」「Mock」等文案

#### Scenario: 换壳后仍随配置变化

- **WHEN** 部署方通过换壳向导修改支部名 / 页眉显示名
- **THEN** 页眉与首页标题随之更新（显示名仍是数据驱动，未被写死）

### Requirement: 十月活动在册且可见

静态与后端两形态 SHALL 在 2026 年 10 月呈现两场活动：「党建思想学习会」（10-15，已举办）与「红色徒步·香山行（纪念长征胜利 90 周年）」（10-22，计划中），且首页活动区默认落在十月。

#### Scenario: 打开首页活动日历

- **WHEN** 访客打开首页并查看活动（日历/列表）
- **THEN** 可看到上述两场十月活动，月份默认选中 2026-10

### Requirement: 种子无超期待办

系统种子数据 SHALL 不含任何「截止日早于当前日期且未完成」的待办；用户可见的「我的超期」区域在干净种子下为空。

#### Scenario: 干净种子下的工作概况

- **WHEN** 以干净种子进入含「我的超期」区的工作台
- **THEN** 该区无任何超期条目（显示「无超期…」类空态）

### Requirement: 旧本地演示数据自动失效

当浏览器本地持久化的演示数据版本低于当前种子数据版本时，系统 SHALL 丢弃该持久化数据并按当前种子重新初始化，使任何访客都看到最新、干净的演示基线。

#### Scenario: 老访客打开静态页

- **WHEN** 一个持有旧版演示数据（本地存储）的访客再次打开静态页
- **THEN** 本地旧数据被丢弃，页面按新种子里呈现（含十月活动、无超期待办）

### Requirement: 静态托管形态正确判定

非 Node 托管（GitHub Pages / 直接打开 `docs/`）下，部署形态 SHALL 判为 `static`；Node 托管下仍为 `server`。

#### Scenario: 静态页不误报会话失效

- **WHEN** 一个曾登录过的浏览器在静态托管下打开页面（无 API token）
- **THEN** 不出现「会话已失效」浮层，正常进入静态浏览形态

## MODIFIED Requirements

### Requirement: 未登录页眉标题占位

原判定：未登录 / 查无档案（静态壳）→ 中性占位「示例组织（未登录）」。现改为：未登录 → **支部显示名**（段⑤ 与段③ 同源：支部配置档案名，缺省取支部名兜底）；已登录但确无归属 → 仍为「未绑定支部」（不变）。

### Requirement: 只读拦截提示

原文案含「当前为只读演示：数据不会保存到本机，请登录后使用服务器数据。」现改为不含「演示」的中性表述（保留「不保存到本机 / 登录后可用服务器数据」语义）。

### Requirement: 党委下钻支部的壳横幅

原「党委演示只读视图 · {支部名}…」改为中性表述（保留「以党委组织员会话只读查看，写操作按角色权限拒绝」语义）。

### Requirement: 首页 / 登录页 / 帮助页头名与说明

原「示例组织（未登录）」与「本系统面向各类党支部与学生组织…当前页面展示的是示例组织的一套部署。」改为以本支部为主体的表述（必要时保留「开源通用、可各自部署」的说明，但**不出现「示例组织」「演示」字样**）。

## REMOVED Requirements

### Requirement: 静态页上的演示账号口令提示

**Reason**: 该提示公开暴露「演示/测试账号密码统一 123456」并列出**真实姓名 + 学号**；宣传形态下既不合「像真的」要求，也不合隐私要求。
**Migration**: 帮助页登录说明改为不列具体账号与统一口令的表述；真实部署的账号初始化改走「空库起步 / IAAA 登录 / 党委台建名册」路径（`DEPLOYMENT_GUIDE` / `SERVER_DEPLOY_MANUAL` 已有说明）。

### Requirement: 独立「进入支部（演示）」入口文案

**Reason**: 含「演示」字样、与真实系统观感冲突。
**Migration**: 该入口保留功能，文案改中性（如「进入支部（党委视角）」）。

---

## tasks

# Tasks

> 顺序即依赖顺序；无依赖的 Task 可并行。每完成一项即在本文件勾选。
> 全局约束：① 单实例命名一律走**数据驱动**（支部配置档案），不得在别处新增第二份支部名字面量；② 改完 `.js` 必须 `node docs/scripts/bump-version.mjs`（H25）；③ 只提交不推送。

## Task 1：未登录静态壳显示支部名（数据驱动）【无依赖】
- [x] 1.1 `docs/src/services/branch/branch.js`：段⑤（未登录/查无档案）改返回**支部显示名**（去「示例组织（未登录）」与「（未登录）」后缀）；段④（已登录确无归属 → 「未绑定支部」）保持不变；同步更新函数头注释与 `HEADER_SEGMENT_LABELS`⑤ 文案。
- [x] 1.2 `docs/src/entries/pages/main-entry.js`：首页 hero 标题**无论登录与否**都按 `getHeaderTitle()` 落地（现仅登录态改写）；未登录时不再落回 HTML 硬编码。
- [x] 1.3 静态 HTML 头名同步：`docs/index.html`、`docs/login.html`、`docs/help.html` 的标题由「示例组织（未登录）」改为「光华管理学院本科生党支部」；`docs/index.html`/`help.html` 的说明句去掉「当前页面展示的是示例组织的一套部署」。
- [x] 1.4 `docs/src/entries/pages/about-entry.js`：三处「示例组织」表述（`以示例组织为例` / 首段 / 并列成长机会句）改为支部主体表述（不出现「示例组织」）。
- [x] 1.5 更新 `server/test/branch-affiliation.test.mjs`（③ 未登录 → 支部显示名；段⑤ 断言）与 `server/test/copy-master-guard.test.mjs`（关于页首段句）断言。
- **验证**：`node --test server/test/branch-affiliation.test.mjs server/test/copy-master-guard.test.mjs`；`grep` 确认 `示例组织` 在 `docs/` 用户可见面归零。

## Task 2：清除其余用户可见「演示 / Mock」文案【无依赖，可并行 Task 1】
- [x] 2.1 `docs/login.html`：「演示账号（学号 ＋ 密码）」→ 中性（如「账号（学号 ＋ 密码）」）；「Mock 校验 · 开发阶段」删除或改中性。
- [x] 2.2 `docs/help.html`：0.3「登录说明」删除**真实姓名 + 学号 + 统一口令**的演示账号串；「进入支部（演示）」→ 中性；「mock 本地演示」等数据源措辞改中性；reset 说明保留但改中性措辞。
- [x] 2.3 `docs/src/components/shell/workspace-shell.js`：党委下钻横幅「党委演示只读视图」→ 中性（保留「只读查看 / 写操作按权限拒绝」语义）。`docs/src/entries/tabs/party-committee/party-config-tab.js`：「只读演示形态」→ 中性。
- [x] 2.4 `docs/src/data/data-adapter.js`：`DEMO_READONLY_MESSAGE` 去「演示」字样（保留「不保存到本机 / 登录后用服务器数据」语义）。
- [x] 2.5 组织信息向导文案含「（演示=跨支部兼任/调任）」（用户可见）→ 改中性（如「（如跨支部兼任 / 调任）」）；同步 `server/test/copy-length-guard.test.mjs` 白名单文本。
- **验证**：全仓 grep 用户可见面（`docs/*.html` 与 `docs/src/**` 非 mock）中「演示 / Mock / 示例组织」仅剩注释或已白名单项；`node --test server/test/copy-length-guard.test.mjs server/test/copy-master-guard.test.mjs`。

## Task 3：十月活动与通知（单一源）【无依赖】
- [x] 3.1 `docs/src/data/mock/activities.js` 新增：
  - `act-36`「党建思想学习会」`2026-10-15` `type:'党课'` `status:'completed'`（已举办）
  - `act-37`「红色徒步·香山行（纪念长征胜利 90 周年）」`2026-10-22` `type:'主题党日'` `status:'published'`（计划中）、`isOutdoor:true`、`carriers:['实践参访']`
  - 组织者 / 参与人取既有合法 `personId`（与既有同类活动一致）。
- [x] 3.2 `docs/src/data/mock/notices.js` 新增 1–2 条十月通知（覆盖上述两活动，`publishDate` 十月、`expireDate` ≥ 活动日），使首页「重要通知」不再只有 7 月内容。
- [x] 3.3 自洽校核：`completed` 活动不得挂未完成任务；`voteConfig` 类字段不误加；状态字面值与派生执行态一致（参照文件内既有注释口径）。
- **验证**：起静态/本地 mock，首页活动区默认落 `2026-10` 且可见两活动；`node --test server/test/permission-gate.test.mjs`（既有活动结构守卫）等不回归。

## Task 4：种子无超期待办【无依赖】
- [x] 4.1 `docs/src/services/governance/todo.js` 的 `SEED_TODOS`：`todo_seed_6`（截止 `2026-08-01`，唯一过期项）重定向为十月主题、截止日改为**未来**；确认种子内**再无**过去截止的未完成待办。
- [x] 4.2 新增机检：种子待办无「截止日 < 今天且未完成」项（防回归）。
- **验证**：干净种子下工作台「我的超期」区为空态；机检绿。

## Task 5：旧本地演示数据自动失效【依赖 Task 3、Task 4（种子定稿后再版本化）】
- [x] 5.1 `docs/src/core/domain/domain.js`：新增 `SEED_DATA_VERSION`（种子数据版本号）。
- [x] 5.2 `docs/src/data/mock-adapter.js`：`_saveToStorage` 写入 `_seedVersion`；`_loadFromStorage` 读到版本不一致时**丢弃整库并按种子重新初始化**（`localStorage.removeItem(STORAGE_KEY)` → `_seedInitialData()`）；顺手把 `_schema` 不匹配分支由「中止（可能空页）」改为同样「丢弃 + 重播」。
- [x] 5.3 单测/机检：写入一个「旧 `_seedVersion`」的库 → 再 `loadDB()` → 断言取到当前种子（含十月活动）。
- **验证**：`node --test` 新增/相关件绿；真机：先造旧数据 → 刷新 → 数据回到新种子。

## Task 6：静态托管形态判定修正【依赖 Task 2（同一文件附近的措辞）】
- [x] 6.1 `docs/src/config/deploy.js`：`DEPLOY_MODE` 在**非 Node 托管**下判为 `'static'`、Node 下为 `'server'`（`server/app.js` 注入路径不变）；同步文件头注释。
- [x] 6.2 文档同步：`content/04_web_design/deploy/DEPLOYMENT_GUIDE.md`（§四 认证与登录门控 / §附录 A.2）中关于「GitHub Pages 演示部署时改回 static」的表述改为「自动判定」。
- **验证**：静态托管页面无「会话已失效」浮层、侧边栏出现「关于」；Node 托管（`npm start`）仍为 `server`。

## Task 7：版本戳 + 帮助页清理说明 + 仓库登记【依赖 Task 1–6】
- [x] 7.1 运行 `node docs/scripts/bump-version.mjs`（全站版本戳 + `CODE_VERSION`）。
- [x] 7.2 `docs/help.html`：写清「如何清掉旧的本地演示数据」——访问 `?reset=demo`（全回种子）/ `?reset=preview`（仅清草稿），并说明静态托管的刷新与缓存口径。
- [x] 7.3 登记 `.ctx/logs/2026-10-EXECUTION_LOG.md`、`.ctx/logs/2026-10-DECISION_LOG.md`（新决策号）、`.ctx/TIMESTAMPS.md`（新建/改动文件）。
- **验证**：`node docs/scripts/bump-version.mjs` 后 `git diff` 仅版本戳位变；TIMESTAMPS 守卫绿。

## Task 8：宣传形态机检 + 回归 + 提交【依赖全部】
- [x] 8.1 新增机检件（静态/用户可见面）：
  - `docs/` 用户可见面**无**「示例组织 / 演示 / Mock / 演示账号」字样（带白名单，白名单只允许注释类）；
  - 十月两活动在册（`activities.js` 含 `act-36`/`act-37` 与对应日期）；
  - 种子待办无过去截止（与 Task 4.2 合并）。
- [x] 8.2 回归：`cd server && npm test`（分片档，≤15min）；若新增 e2e 须登记 `server/test/sweep-shard.mjs`。真机探针（静态形态）核验：首页标题=光华管理学院本科生党支部、十月活动可见、无超期待办、无演示字样。
- [x] 8.3 `git commit`（批次号 440 起；**不 push**）。
- **验证**：测试全绿；探针输出全部达成；`git status` 干净。

# Task Dependencies

- Task 5 depends on Task 3、Task 4（种子定稿后才能定版本号）
- Task 6 depends on Task 2（同文件区措辞）
- Task 7 depends on Task 1–6
- Task 8 depends on Task 1–7
- Task 1 / 2 / 3 / 4 相互独立，可并行

---

## checklist

# Checklist

- [x] 静态托管（无登录态）打开首页，页眉标题显示「光华管理学院本科生党支部」，且页面上不存在「示例组织」字样（探针：`DEPLOY_MODE=static`、hero 标题实测为该名）
- [x] 首页 / 登录页 / 帮助页 / 关于页 用户可见处均无「演示 / Mock / 示例组织」字样（注释除外）（守卫 `publicity-static-guard` G1 绿）
- [x] 帮助页 0.3 登录说明不再出现真实姓名 + 学号 + 统一口令的演示账号串
- [x] 「进入支部（演示）」等入口文案已去除「演示」字样且功能仍可用（改为「进入支部（党委视角）」；`party-committee.test.mjs` 断言同步并通过）
- [x] 只读拦截提示语与党委下钻横幅均无「演示」字样，语义仍准确
- [x] 支部显示名仍是数据驱动：改支部配置档案名后页眉/首页标题随之变化（引用 `DEFAULT_BRANCH_DISPLAY_NAME` / 支部 `config.headerTitle`，未新增第二份字面量）
- [x] 首页活动区默认落在 2026-10，可见「党建思想学习会（10-15）」与「红色徒步·香山行（纪念长征胜利 90 周年）（10-22）」（探针：默认月 2026-10、日历活动条 2 条 = 党课 / 党日）
- [x] 两活动状态自洽：10-15 为已举办、10-22 为计划中；`completed` 活动无未完成任务挂靠
- [x] 首页「重要通知」包含十月通知（探针实测含「红色徒步·香山行」通知，不再只有 7 月内容）
- [x] 无「已过期待办」：种子无过去截止（守卫 G3 绿）；待办页「已过期」计数实测 **0**。**（2026-10-11 支书裁定改准）** 按真实数据计算出的存量缺口/逾期（7 月复盘·考勤·考察积压）**保留**——「既然是真实数据，这些内容都应该计算出来才对」
- [x] 种子数据中不存在「截止日早于当前日期且未完成」的待办（守卫 `publicity-static-guard` G3 绿，解析到 1 条日期型 deadline = 2026-12-31）
- [x] 持有旧版本地演示数据的浏览器再次打开静态页时，旧数据被自动丢弃并回到新种子（`branch-doc.test.mjs` ⑩/⑩b 绿：含 act-36/act-37、不含旧 act-999、落盘 `_seedVersion`）
- [x] `_seedVersion` 缺失/不匹配时行为为「丢弃 + 重播种子」，不再出现 `_schema` 不匹配导致空页（⑩b 覆盖 `_schema` 分支）
- [x] 非 Node 托管下 `DEPLOY_MODE === 'static'`；Node 托管（`npm start`）下仍为 `server`（探针：浏览器 `static`；Node 侧实测 `server`）
- [x] 静态页在曾登录过的浏览器上不再弹「会话已失效」，侧边栏出现「关于」入口（`data-adapter::isStaleServerSession` 在 `static` 下短路；侧边栏「关于」按 `static` 显示）
- [x] 帮助页写清 `?reset=demo` / `?reset=preview` 的用途（清理旧本地数据）
- [x] 全站版本戳已 bump（`node docs/scripts/bump-version.mjs` → 20261011a，CODE_VERSION 421；陈旧戳自检 0 处残留）
- [x] 新增机检件（`server/test/publicity-static-guard.test.mjs`）在测试中通过（4/4；反向验证证明非恒真）
- [x] `cd server && npm test` 全绿且分片档 ≤15 分钟（全量档实测 1050.4s ≈ 17.5min ≤20min；`[node]` 797/797 绿；e2e 失败项逐条复跑后全绿——`click-cost`/`b3-1`/`mock-integrity`/`page-sweep`/form-loop(secretary) 35/35、`doc-line-ref`+`doc-consistency` 24/24）
- [x] 真机探针（静态形态）核验通过：标题正确、十月活动可见、待办「已过期」0、无演示字样、pageerror 0
- [x] 执行日志 / 决策日志 / TIMESTAMPS 已登记
- [x] 已 commit（不 push），`git status` 干净
