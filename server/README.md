# 光华党支部管理引擎 · 后端服务（server/）

Node ESM + Express + better-sqlite3 单进程服务：同时托管前端静态页面（`../docs`）与 REST API（`/api/v1/...`），浏览器访问 `http://127.0.0.1:3000/login.html` 即可全链路工作。

## 安装 / 启动 / 测试

```bash
cd server
npm install            # 安装依赖（含 devDependency playwright，用于 E2E）
npm start              # 启动服务，默认端口 3000（可用 PORT 环境变量覆盖）
npm test               # **分片档**：默认跑片 1（`SWEEP_SHARD` 选片 1–4），单片墙钟 ≤10 分钟，需先 npm start
npm run test:daily     # **结果门禁**：改代码时的日常档（registry 驱动 runner，32 文件 / 267 断言，实测量级 ≈115 秒，见「测试说明」）
npm run test:daily:timing # daily 逐文件计时（诊断用：串行 spawn，打印每个文件耗时与最慢 5 个；不改判据）
npm run test:guards    # **静态守卫**：样式 / 字号 / 颜色 / 动效 / 结构 / 文案 / 文档 / 行号，按需跑
npm run test:changed   # 按 `git diff` 改动面自选守卫（改 docs/ → UI 守卫；改 content/ → 文档守卫；改 server/ → daily）
npm run test:precommit # **提交前 / 发布前**：daily ＋ guards ＋ 非核心域回归 ＋ 真机 e2e（缺 Playwright 明确报错）
npm run test:full      # **全量档**（`SWEEP_SHARD=all`，含 weekly 慢速普查；发布前 / 大批改动跑）
npm run test:core      # 核心流程子集回归（议程/表决、成员变更、多端写入、模块加载、帮助 E2E 等，文件清单见 server/package.json）
npm run test:fast      # 快速回归子集（基础单元 + 目录/链接审计等，文件清单见 server/package.json）
npm run clean:tmp      # 清理测试残留目录 .tmp（脚本非正常中止时使用）
```

- 启动入口 `server/server.js`：数据库为空时自动从 `docs/src/data/mock/*.js` 导入种子数据（users/branches/activities/notices/taskforces/tasks/assignments/archive_records/signups；**2026-09-25 批次 189 起另补** attendances/inspections/activity_reviews/taskforce_reviews/thought_reports/periodic_archive_submissions/prop_tasks/external_dispatches/appointment_records 与语义端点域 handoffs/member_confirmations/attendance_appeals/inspection_appeals/issue_unread/auth_audit —— 使「只有结构、没有数据」的表**首启即有真行**（判据：引用一律取自既有 users/branches/activities，零孤立引用）；`DISABLE_SEED=1` 时空库也不导入演示种子（真实支部全新建库直接录真实数据用）。**2026-09-23 P0-4**：**生产形态（`APP_ENV=production` 或 `NODE_ENV=production`）默认不播种**（不必依赖「记得设 `DISABLE_SEED=1`」）；启动日志会打印 `users` 计数与「演示种子账号」计数，供核对「库内是否只有真人」。**前端侧另有构建期常量 `docs/src/core/config/deploy.js::SEED_FALLBACK`**（**2026-09-23 批次 163 起已接线、改它生效**）：置 `false` 时 `docs/src/data/data-adapter.js::init()` 不再为「考勤 / 考察 / 待办」三域注入演示种子（默认 `true`＝演示形态）。⚠ **Node 托管（本 server）形态下已接线**：`server/app.js` 对 `/src/core/config/deploy.js` 的动态注入串**已带上该常量**，其值由环境变量 `SEED_FALLBACK` 决定（置 `0` ⇒ 注入 `false`；缺省 / 其它值 ⇒ `true`）⇒ 本形态下发 `SEED_FALLBACK=0` 即可关断（见 `server/.env.example`）。它只覆盖那三处，**不替代**上面的 `DISABLE_SEED`／生产形态。
- 环境变量模板见 `server/.env.example`（均有缺省，未配置即可本地演示运行）：`DB_PATH` 指定数据库文件路径（默认 `server/data.db`）、`PORT` 指定监听端口、`LOGIN_PASSWORD` 为共享登录口令（缺省 '123456'，与前端演示账号一致；**设了个人密码的账号不用它**，个人密码用 `npm run set-password -- <学号>` 设置）、`SESSION_TTL_HOURS` 会话有效期小时数（缺省 3；旧 `SESSION_TTL_DAYS` 仍兼容按天换算）、`DISABLE_PASSWORD_CHECK=1` 跳过口令校验（内网演示/测试套件用；`npm test`/`test:core`/`test:fast`/`test:full` 脚本均默认注入）、`APP_ENV` 运行形态（**`production` ＝ 生产**，见下条）。**2026-09-23 P0-3（上线安全）**：生产形态下 ① 未设 `LOGIN_PASSWORD` ⇒ **启动即拒**（进程退出并打印可读原因）；② `DISABLE_PASSWORD_CHECK` **一律不认**（逃逸门只在本地/测试形态生效）；③ 口令比对不含 `'123456'` 兜底。**非生产形态（本地/测试）行为一字不变**。
- **重置 / 初始化口径**：前端 `?reset=demo/preview/init` 仅本地演示形态（无 API token）生效，API 模式不执行、数据以服务器为权威；服务端重置 = 删除 `server/data.db` 后重启自动重种，或 `DISABLE_SEED=1`（或生产形态）空库起步。

## 数据与文件

| 项 | 位置 | 说明 |
|---|---|---|
| SQLite 数据库 | `server/data.db` | 单文件库（**WAL 模式**，同目录还会有 `data.db-wal` / `data.db-shm`）；未启动时不存在，首次 `npm start` 自动创建并导入种子（生产形态不播种，见上）。**备份不要直接拷这个文件**——见下方「备份与恢复」 |
| 附件目录 | `server/uploads/`（可用 `UPLOAD_DIR` 改） | 支委层上传的附件（jpg/jpeg/png/pdf/doc/docx/xlsx/mp4，单文件 ≤10MB），首次启动自动创建；**下载需登录，并按上传人所属支部隔离**（党委跨支部可见） |
| 前端静态文件 | `docs/`（仓库根目录） | 由 Express 静态托管，与后端同源部署 |
| 备份产物 | `server/backups/<时间戳>/`（可用 `--out` 改） | 由 `scripts/ops/backup.mjs` 生成：`data.db`（一致性快照）+ `uploads/`（附件整体） |

### 备份与恢复（2026-09-23 P0-5）

**为什么不能只 `copy data.db`**：库是 WAL 模式 ⇒ 最近写入可能还在 `data.db-wal` 里没并回主库，**只拷主文件会丢最近写入**；附件物理文件在 `uploads/`（库里只有元数据），**只备库＝附件全丢**。

```powershell
# Windows（推荐）：在 server\ 目录下
.\scripts\ops\backup.ps1                                    # → server\backups\<时间戳>\
.\scripts\ops\backup.ps1 -Out D:\bak\20260923 -Db D:\x\data.db -Uploads D:\x\uploads
.\scripts\ops\backup.ps1 -NoUploads                         # 只备库（确认附件已另行归档时才用）
```

```bash
# 跨平台 / 直接调 node（脚本本体，服务器上也可用）
cd server
node scripts/ops/backup.mjs                                 # 用 DB_PATH / UPLOAD_DIR 缺省值
node scripts/ops/backup.mjs --out /srv/bak/20260923
```

- **安全手段**：数据库用 SQLite **在线备份 API**（better-sqlite3 `db.backup()`）⇒ 由 SQLite 自己保证「含 WAL 内容的一致性快照」，**不需要停服**；备份后当场校验（副本 `PRAGMA integrity_check` + `users` 行数），不通过即报错退出（退出码 1）。
- **附件目录不存在或为空 ⇒ 优雅跳过**（打印「跳过（目录不存在/为空）」），不报错。
- **恢复步骤**（务必停服，避免写入落在被替换的库上）：
  1. 停服（systemd / pm2 / 关闭 `npm start` 进程）；
  2. 用备份的 `data.db` 覆盖 `DB_PATH` 指向的库文件，并**删除同目录的 `data.db-wal` / `data.db-shm`**（残留旧 WAL 会与新库不一致）；
  3. 用备份的 `uploads/` 覆盖 `UPLOAD_DIR` 目录（保留原目录权限）；
  4. 启动服务，看启动日志的 `[server] 自检 · users 计数=…` 确认数据已回来。
- 定时备份建议：用系统计划任务（Windows 任务计划程序 / cron）每日调用 `scripts/ops/backup.ps1`（或 `node scripts/ops/backup.mjs`），并把 `server/backups/` 之外的副本另存到别的磁盘或对象存储。
- **每日自动巡跑（T4，2026-11-15）**：现成入口三份，按环境选一份——Windows `scripts/ops/backup-daily.ps1`（每日备份 + 保留最近 N 份 + 失败写 `server/.backup-errors.log`）、Linux `deploy/systemd/gsm-backup.service` ＋ `gsm-backup.timer`、无 systemd 时 `deploy/backup-cron.example`。装法见 `content/04_web_design/deploy/DEPLOYMENT_GUIDE.md` §A.2.4。
- **备份状态读口**：每次 `backup.mjs` 运行后覆盖写 `server/.backup-status.json`（`lastRunAt / ok / error / path`）。**先看 `ok` 与 `lastRunAt`（超 24 小时＝巡跑没跑起来），再看 `path` 下的 `backup.json` 与 `data.db` 是否成对存在。** 该文件是健康页与告警的唯一读口。
- **恢复演练（T4）**：`node scripts/ops/restore-drill.mjs` —— 在线备份 → 恢复到临时目录 → `listen(0)` 启动 → `PRAGMA integrity_check` ＋ 逐表行数与清单核对，全程不动运行库，失败退出码 1。演练读数记入 `.ctx/evidence/<日期>/restore-drill.md`。
- **恢复演练（2026-09-25，已可复现）**：`server/test/backup-restore.test.mjs` 在临时库造数据 → **真跑** `scripts/ops/backup.mjs` 真实入口（child process）→ 破坏原库 → 恢复到**新路径** → 断言 `PRAGMA integrity_check=ok` + 行 / 字段逐值一致 + 附件还原。**实测**（本机）：未 checkpoint 的 `data.db-wal` = **696312 B** 时，`db.backup()` 副本 `users` **3 行齐全**（含 WAL 内容）；而**只拷主文件**的副本里 `users` 表**根本不存在**（0 行）——这正是「不能 `copy data.db`」的实证。

### 库结构版本与迁移（2026-09-25）

- **版本号**：库内 `PRAGMA user_version` 记 schema 版本；单一源＝`server/db.js` 末尾 `MIGRATIONS` 列表（每项 `{ version, name, tables?, up(db) }`，`version` 严格递增且唯一）。
- **启动自动应用**：`initDb` 末尾调用 `applyMigrations(db)`——未应用的迁移**按序、在一个事务内**执行、每项跑完写回 `user_version`，并打印 `[db] schema vN（本次应用 M 项）`。**失败即抛**（better-sqlite3 `transaction` 整体回滚，含 `user_version` 与 DDL）⇒ 启动报错，**绝不静默吞**；幂等可重入（已应用者跳过）。
- **v1 基线**：把机制落地时的 schema 现状登记下来（`up()` 幂等重放既有 `CREATE TABLE IF NOT EXISTS`）⇒ **既有真库首启即登记为 v1、一行数据不动**；**既有建表路径一字未改**（机制是叠加，不是替换）。**今后新增/变更结构一律追加 `v2+`**，并在其 `tables` 里登记表名。当前 **v3/v4** 分别增加工作组与应到名单快照、通用周期归档提交表；迁移保留旧业务 ID，无法可靠判断的旧活动承办范围标记待核。
- **纪律（可判红）**：新增/变更结构却没写 migration ⇒ `server/test/db-integrity-guard.test.mjs` 的 **G5 / G6** 判红：G5＝`db.js` 自建表必须被「v1 冻结基线 ∪ 迁移声明」覆盖（并核 v1 基线已冻结、不得被悄悄加表）；G6＝全 `server/` 的 `ALTER TABLE` 只许出现在 migration 段内。
- **验收**：`server/test/db-migration.test.mjs`（应用 / 幂等可重入 / 失败回滚 / 失败不吞 / 启动日志）、`server/test/db-integrity-guard.test.mjs`（完整性 / 版本对齐 / 列表自检 / 非空转 / 纪律）、`server/test/backup-restore.test.mjs`（备份 → 恢复演练）。运行：在 `server/` 下 `node --test test/db-migration.test.mjs test/db-integrity-guard.test.mjs test/backup-restore.test.mjs`（纯 node，无需起服务）。

## 部署对接

- 本地/演示：`docs/` 与 `server/` 在仓库内保持相对路径即可直接运行，前端 API 走同源相对路径 `/api/v1/...`。
- 对接北大计算中心时：将 `docs/` 与 `server/` 一并部署到同一 Web 根目录（保持 `docs` 为静态根、`server` 为 Node 服务），由统一反向代理把 `/api/v1/` 转发到 Node 服务，页面静态资源由 Web 服务器托管。
- 前端登录流程：账号密码表单 → 本地 Mock 校验 → `POST /api/v1/auth/login` 换取 token → 写入 `sessionStorage['gsm1921-api-token']` 并切换 API 数据源。**2026-09-23 P0-2（不许静默降级）**：**有 token 时**若 `init()` 拉不到服务端数据，页面**显式报错**（「无法连接服务器」+ 重试），**不再**回退可写的本地 mock（旧行为＝用户以为在真系统里操作、实际只写浏览器，下次登录被服务端覆盖 ⇒ 静默丢单）；**无 token 的本地演示形态保持原样**。形态可用 `data/data-adapter.js::getRuntimeMode()` 断言（返回 `{source, hasToken, branchId, stage}`）。E2E 验证见 `server/test/e2e-login.test.js`（Playwright 端到端：登录 → token → 首页渲染 → bootstrap 数据可达）。
- **远端变更探测（P1-1，2026-09-24 批次 164，前端机制·后端只需提供既有读口）**：前端读的是内存缓存（`init()` 只在页面加载那一刻拉一次）⇒ 此前「别人刚写的」必须**整页重载**才可见（跨标签 / 跨设备同病）。现加**低频探测**（单一源 = `docs/src/data/data-adapter.js` 末尾「P1-1 远端变更探测」段，`probeRemoteChanges`）：触发＝① 页面**由隐藏转可见**（`docs/src/entries/pages/main-entry.js` 既有 `visibilitychange` 监听器内调用，未另挂第二个）② **可见态低频定时器**（缺省 **60 秒**，隐藏态不探测）；动作＝取 **既有** `GET /api/v1/snapshot/versions` 与本机基线**逐集合比对**、**只重拉版本不一致的集合**（与 409 冲突恢复共用同一实现），拉到即经既有 `gsm1921:data-changed` 事件让页面重渲染。**同源多标签**另加 `BroadcastChannel`（频道 `gsm1921-data-changed`）**零网络**唤醒（只是「去探测一次」的信号，数据仍从服务端取）。**避让**：本机有未 flush 的在途写 / `init()` 未完成 ⇒ 整次跳过；该集合本机仍脏 ⇒ 逐个排除（防把本机未提交的改动当「远端更新」回滚）。**失败静默**：探测只读，断网 / 401 只 `console.warn`，**不弹错误、不影响使用**（**与写链的 fail-fast 是两件事**：写链行为一字未改）。**运维开关**：`localStorage['gsm1921-remote-probe'] = 'off'`（或页面内 `setRemoteProbeEnabled(false)`）关闭，**默认开**；**mock / 静态托管形态零网络、自动不启用**（无服务端可探）。**服务端侧无需新增任何路由或表**——它只消费既有的 `GET /api/v1/snapshot/versions`（`requireAuth`）。

- **申诉队列 / 反馈未读标记 / 授权审计留痕（2026-09-24 批次 169，支书逐字「不能什么都依靠浏览器缓存」）**：这四处此前**只有浏览器本地一份**（出勤/考察申诉队列各只存 `localStorage['gsm1921-attendance-appeals']` / `['gsm1921-inspection-appeals']`；反馈未读标记按人分键 `gsm1921-issue-unread-<assigneeId>`；授权审计留痕只存 `sop_org_os_auth_audit`）⇒ 清缓存即灭失。现按**语义端点域**模板落服务端表：`server/db.js::SEMANTIC_TABLES` 新增 `attendance_appeals` / `inspection_appeals` / `issue_unread` / `auth_audit`（**独立于 `RESOURCE_TABLES`** ⇒ 不进快照 payload、无通用 CRUD）；端点 `GET/POST/PATCH /api/v1/attendance-appeals`、`GET/POST/PATCH /api/v1/inspection-appeals`、`GET/POST /api/v1/issue-unread`、`GET/POST /api/v1/auth-audit`（写门＝`requireAuth` / `requireRole`：申诉处置＝支委层＋党小组组长、审计读＝支委层），实现 = `server/routes/resources/semantic-routes.js::registerExtraSemanticRoutes` 与 `semantic-appeals.js` / `semantic-audit-unread.js` 模块（S3 拆分，`D-942`；矩阵 evidence 用 `文件::符号`，不记行号）；前端 `init()` 逐域拉取（`data-adapter.js::_loadAuxCollections`）⇒ **服务器为权威，清本机缓存不丢**。验收 = `server/test/records-endpoints.test.mjs` 的 T2-①…⑥（HTTP 级「清缓存等价」＋ `init()` 拉取）。

## 测试说明

- **套件规模（动态口径）**：测试文件随 `server/test/` 目录增长（`.test.js` / `.test.mjs` 混合，含单元/集成、审计守护、E2E 等），本文件不维护固定计数，以 `server/test/` 实际目录为准。
- **分片跑（默认）**：`npm test` —— 经 `run-suite.mjs` 分片：**非 e2e 文件每片全跑 ＋ e2e 按片切分**（单源 `sweep-shard.mjs`：片 1＝secretary · 片 2＝org/prop · 片 3＝disc/leader · 片 4＝visitor/party-committee）。默认**片 1**，`$env:SWEEP_SHARD=<1|2|3|4>` 选片；**单片墙钟 ≤10 分钟**。**四片并集 ≡ 全量**（由 `server/test/suite-shard.test.mjs` 钉死：`G1` 双向核「片池并集 ≡ 磁盘全部 e2e」）。⚠ **单次默认不覆盖全部 e2e** ⇒ **改到某台 / 某线必须选覆盖它的片**。
- **全量跑**：`npm run test:full`（＝`SWEEP_SHARD=all`，含 weekly 慢速普查；**不再等价 `test:precommit`**——后者按四层依次跑 daily → guards → precommit 域回归 ＋ e2e，不含 weekly）——脚本注入 `DISABLE_PASSWORD_CHECK=1` 后执行 `node --test --test-concurrency=1`，自动发现 `server/test/` 下全部 `*.test.{js,mjs}`。纯 node 部分沙箱环境即可运行；浏览器类/E2E（Playwright）需在常规终端运行（依赖见下文 Playwright 条）。**发布前 / 大批改动跑。** ⚠ **降频（2026-10-05 支书令；同日改准为 5–6）**：「跑全量 probe 一定要减少频率，否则效率太低」⇒ **全量不必每批跑，按 5–6 个 commit 累积一次**；其间每批只跑「**覆盖本批改动面的分片**（`$env:SWEEP_SHARD=<k>; npm test`）＋ `npm run test:guards`」。
- **子集回归**：`npm run test:core`（核心流程：议程/表决、成员变更、多端写入、模块加载、帮助 E2E 等）与 `npm run test:fast`（基础单元 + 目录/链接审计等快速项）按子集加速回归，文件清单见 `server/package.json` 的 scripts。
- **四层测试（2026-11-08 批次 537 支书裁定「结果优先、守卫按需」）**——分层单一源＝`server/test-tier-registry.mjs`，runner 统一走 `scripts/test/tier-runner.mjs`（跨平台，环境变量在 runner 内注入，不再用 `set X=1&&`）：
  - **日常（改代码时）：`npm run test:daily`** —— 只跑**结果门禁**：服务启动 / 登录与会话 / 权限与写门 / 数据契约与迁移 / 核心业务结果（党委内容、公开门厅、名册、考勤、待办派生）/ 构建可运行。当前 **32 文件 / 267 断言**（2026-11-08 波次 A 由 43 文件收口，依据 `D-859`「结果优先、守卫按需」＋ 波次 A 瘦身计划：静态守卫迁 guards、非核心结果回归迁 precommit；断言数按 `server/test-tier-registry.mjs::DAILY_TEST_BUDGET` 现值为准）。分层只决定「哪一层跑」：precommit / full 仍覆盖全部文件，**没有任何测试或断言被删除**。
  - **静态守卫（按需）：`npm run test:guards`** —— 样式 / 字号 / 间距 / 颜色 / 动效 / 结构 / 文案 / 文档 / 行号 / 页签密度，共 **81 文件 / 915 断言**（2026-11-26 批次 642 按 `countTestCases` 实测；预算常量 `GUARDS_TEST_BUDGET` 同源）。改样式或文档时跑；`npm run test:changed` 按 `git diff --name-only` 自动选（改 `docs/` → UI 守卫；改 `content/` → 文档守卫；改 `server/` → daily）。
  - **提交前 / 发布前：`npm run test:precommit`** —— 依次跑 daily → guards → precommit 层（非核心域回归 ＋ Playwright e2e）；**环境缺 Playwright 时明确报错退出 2，不跳层、不假绿**。
  - **发布前全量：`npm run test:full`** —— `run-suite.mjs` 全目录（含 weekly 慢速普查 `click-cost` / `copy-screen-guard`）。**时限口径＝分片后单片 ≤1200s**；夜间档（`.github/workflows/nightly.yml`）按 `SWEEP_SHARD=1..4` 四片并行执行（`sweep-shard.mjs::parseShard` 只认单值与 `all`，不接受组合），单次全量约 23 分钟不再作放行依据。
  - **发布前页签审计**：`node scripts/audit/audit-tabs.mjs --all`（判据 P0/P1 = 0；`exception` 需发布前同批复核，命令 / 三类归档 / 证据落点见 [DEPLOYMENT_GUIDE §A.2.5](../content/04_web_design/deploy/DEPLOYMENT_GUIDE.md)）。
  - ⚠ **日常档不含「形态断言」那几项**：`getRuntimeMode()` 形态断言落在 **P 类真机文件**（`form-loop-sweep` / `page-sweep` / `multi-user-write`），改到**真机交互 / 数据源形态 / 登录会话**时，直接跑 `test:precommit` 或用下面的**降频开关**定向跑真机。
  - **提交前收尾**：默认跑覆盖本批改动面的那一片 —— `$env:SWEEP_SHARD=<k>; npm test`（≤10 分钟）；`click-cost` / `mock-integrity` 要连 3000（**先 `npm start`，跑完停服**）；`b3-1-makeup-writeback` 已改为**自托管临时库副本**（`listen(0)`，不碰运行库、不需要外部服务）。⚠ **2026-10-05 支书令**：**全量档按 5–6 个 commit 累积一次**（见 `D-795`）。
- **真机普查降频开关（2026-09-23 提速批·刀②，支书已放行「按 tab 降频」）**——只跑关心的 tab，不改任何判据、不缩任何台账基线：
  ```bash
  # 只跑「活动管理」「通知发布」两个 tab 的真机流程（阶段一 + 成功路径一起过滤）；不设＝全跑
  # PowerShell: $env:FORM_LOOP_TABS='活动管理,通知发布'; node --test --test-concurrency=1 test/form-loop-sweep.test.mjs
  FORM_LOOP_TABS=活动管理,通知发布 node --test --test-concurrency=1 test/form-loop-sweep.test.mjs
  ```
  口径：`FORM_LOOP_TABS` 按 **tab 名子串**匹配（与 `openTab` 定位 tab 的口径一致），逗号分隔；**S0–S6 台账守卫照跑、规模基线不缩水**（它断言的是台账数据，与「跑几条」无关）。另有 **S7** 专门守「tab 名打错 ⇒ 真机用例静默归零而全绿」——本次实测：`FORM_LOOP_TABS=支部管理` ⇒ 阶段一 3 条（跳过 53 条）· 成功路径 1 条（跳过 16 条），**12 项全绿 / 37.5 秒**（同 tab 全跑 4 条真机）。
  **工作台降频开关 `FORM_LOOP_PAGES`（2026-10-03 批次 360 随分片引入）**：按 `flow.page` 过滤（取值域＝`secretary` / `org` / `prop` / `disc` / `leader` / `visitor` / `party-committee`），逗号分隔，**由 `run-suite.mjs` 按 `SWEEP_SHARD` 自动注入**；`S7` 同批扩展——**页名写错（一条 flow 都没命中）即红灯**，防「分片把真机用例静默归零」。
- **运行形态**：大多数测试自包含——测试内 `createApp({ dbPath: ':memory:' })` + 种子起真实服务并监听随机端口（如 `e2e-login.test.js`）；部分审计/E2E 需先 `npm start` 起外部 server 于 3000 端口（**两个**：`click-cost` / `mock-integrity`，各自文件头注释有运行说明）。`b3-1-makeup-writeback` 自 2026-10-26 起**自托管**：把运行库用 SQLite 在线备份 API 复制到 `mkdtemp` 临时库 + `listen(0)`，判据不变、运行库只读作备份源。**纯 node 但跑 api 形态**（自己起内存服务 + 真登录取 token，故**必须 `DISABLE_PASSWORD_CHECK=1`**，否则登录 401 ⇒ 该文件整体报错）：`test/member-persist.test.mjs`（api 段）、`test/branch-roster-import.test.mjs`（api 段）、`test/group-view.test.mjs`（2026-09-23 提速批由 mock 形态改造为 api 形态，并带 `getRuntimeMode()` 形态断言）、`test/roster.test.mjs`（2026-09-24 由「纯 node 静态种子」改造为 api 形态：内存服务 + 真登录 + `init()`，与 `group-view.test.mjs` 同形，并加 S0 形态断言 / S1 两形态同源）。这四项在 `npm test` / `test:daily` 的 scripts 里已自动注入该变量；**手跑记得先设**。
- **测试数据分层与清理（2026-10-26 Task 6）**：
  - **自动化测试一律保留**：`server/test/**` 现有 293 个测试文件（2026-11-08 实读：255 个纯 node ＋ 38 个浏览器 e2e；以目录为准）是判据面，**不得以清理为名删除 / skip / 放宽断言**。分层（daily / guards / precommit / weekly）只决定「哪一层跑」。
  - **fixtureClass 四类**（单一源 `server/test-tier-registry.mjs`）：`memory`（`:memory:` / 纯函数）/ `tmp`（临时库或临时目录 + `listen(0)`）/ `external-read`（连外部 `:3000` 只读审计）/ `external-write`（连外部写；必须临时库或 `finally` 清理证据）。守卫 `server/test/test-isolation-guard.test.mjs` 机械核对，并做「临时库登录不写运行库 sessions / uploads」的可运行检查。
  - **测试上传目录隔离（2026-12-18 批次 713 · `D-965`）**：`tier-runner`（四层）与 `run-suite`（全量）启动时创建系统临时目录并注入 `UPLOAD_DIR`，退出即清；测试不再写仓库内 `server/uploads`。上传类测试导入 `routes/uploads.js::UPLOAD_DIR`（不要在测试里硬编码 `../uploads`）；`mkdtempSync` 必须配 `after`/`finally` 清理。守卫：`test-isolation-guard::I6/I7`。
  - **运行库残留清理**（默认 **dry-run**，只报告不删）：`node scripts/ops/cleanup.mjs --test-residue` 列出将删表与行数；确认后 `npm run test:clean`（＝`--test-residue --apply`）清 `act-b31-*` / `att-b31-*` / `mk-b31-*` / `act-ce46b61e` / `todo_seed_7` / 测试通知 `ntc-*` / 2026-10-21 `【进度汇报】` 测试议题及其派生行。安全条件＝**ID 前缀 ＋ 标题/日期双条件**；真实业务行不动。`sessions` 默认不删，确需清理用 `--sessions-before <日期>`。
  - **全量测试前后**：`npm run test:full:safe` = 先备份（`backups/pre-test-<时间戳>/`）→ 跑全量 → 清测试残留；失败时打印用备份恢复库与附件的命令。
  - **浏览器临时夹具**：e2e 用例应自托管临时库并**关闭浏览器 context**（`ctx.close()`）；需要重置演示态的页面用 `?reset`（`?reset=demo|init|preview`），不要手写 localStorage / 直接改运行库。
- **P1-1 判据 A–D 验收（2026-09-24 批次 164）**：`test/multi-tab-sync.test.mjs` —— **自包含**（测试内 `createApp({ dbPath: ':memory:' })` + 随机端口 + Playwright 真机，**不需要 3000 端口的常驻服务**，与 `page-sweep` 同款自起自停）。五条用例＝**判据 A**（跨标签：`visibilitychange` 骨架与低频定时器两条触发面各验一次，B 标签不重载即看到 A 的记录）· **判据 B**（跨设备：全新 context 重进即可见 ＋ `GET /api/v1/snapshot/versions` 上该集合版本**严格 +1**）· **判据 C-①**（防抖窗口内探测**整次跳过**、本机改动不被吞、随后仍正常落库）· **判据 C-②**（本机未 persist 的脏集合不重拉、其它集合照常刷新）· **判据 D**（停服后探测静默：无 `#data-source-error` 浮层、无 `pageerror`、页面仍可用）。
- **版本戳**：`node docs/scripts/bump-version.mjs` 会同步 `server/test/*.mjs` 内的 `?v=` 版本戳；bump 后跑一次全量测试。**注意**：该脚本按「字符串含 `/src/….js` 且以引号收尾」判定（宽是必要的——测试里有 `from '../../docs/src/…js'` 这类相对路径 import），因此会命中**数据字符串**：凡把 `docs/src/…js` 路径当**数据**存的文件，请写成 `SRC + '相对路径'`（见 `test/form-loop-registry.mjs`），否则补戳会把数据改坏（2026-09-15 批次 44 真实事故，见 `content/05_ai_coding/DATA_CONSISTENCY_CHECKLIST.md` 范本第十四与 `REVIEW_QUEUE Q-23-33`）。
- **测试节奏（2026-09-15 支书定；2026-09-23 提速批按支书「任务执行要提速」重排；2026-10-03 批次 360 按支书「控制到 10 分钟以内」加分片；2026-11-08 波次 A 把 daily 收到 27 文件，实测约 70–80 秒）**：**日常只跑与改动面相关的定向守卫**（或直接 `npm run test:daily`）；**收尾只在交付/提交前跑**——默认跑**覆盖本批改动面的那一片**（`$env:SWEEP_SHARD=<k>; npm test`，**≤10 分钟**），**发布前 / 大批改动**跑 `npm run test:full`（全量）。真机普查（`page-sweep` 七台 × 全 tab、`form-loop-sweep` 56 条真机闭环 ＋ 17 条成功路径）耗时最长，且本机若开着大量浏览器进程会导致 e2e 超时——此时以**单独复跑**取证，区分「环境负载」与「真回归」；**只关心某几个 tab 时用上面的 `FORM_LOOP_TABS` 降频开关**（支书 2026-09-23 放行「按 tab 降频」，不必整份跑完）。
- **测试耗时台账（2026-09-21 支书定；2026-09-23 批次 159 按实测重数）**：下表是**本机实测**（2026-09-21，开发机常规终端，`--test-concurrency=1` 串行；项数与守卫子集耗时于 2026-09-23 复核），用来回答三件事——**改代码时跑什么、收尾跑什么、怎么跑最省时间**。**口径**：耗时给的是**量级与量程**，不是承诺（同一项两次取样可差一到七个百分点——`link-integrity` 9.5 / 10.6 秒；机器忙起来还会更长）；**「有多少文件、多少项」仍以上一句「套件规模（动态口径）」为准**（会随开发增长的计数不写死，相对稳定的耗时才值得记）。

  **⓪ 各档套件实测（2026-09-27 本机实测；2026-10-03 批次 360 补**分片档**；`--test-concurrency=1` 串行）**——把「各档跑多久、跑什么」集中一处，供**按改动面选跑哪档**：

  | 命令 | 文件 / 项 | 实测耗时（本批） | 覆盖 / 何时跑 |
  |---|---|---|---|
  | `npm run test:fast` | 23 文件 / **102 项** | **≈35 秒** | 基础单元 ＋ 全站目录 / 链接 / 文案 / 数据库守卫；改文档或小改后先跑 |
  | `npm run test:core` | 8 文件 / **36 项** | **≈96 秒** | 议程 / 表决、成员变更、多端写入、模块加载、帮助 E2E；改核心流程 |
  | `npm run test:daily` | **32 文件 / 267 断言** | **≈115 秒**（并发 4；2026-11-26 批次 641 实测 115.7 秒） | **结果门禁**：运行 / 登录 / 权限 / 写门 / 数据契约 / 迁移 / 核心业务结果；**改代码时的日常档** |
  | `npm run test:guards` | **81 文件 / 915 断言** | **≈230 秒**（2026-11-26 批次 642 实测 227 秒） | **静态守卫**：样式 / 字号 / 颜色 / 动效 / 结构 / 文案 / 文档 / 行号 / 页签密度；**改样式 / 文档时跑** |
  | `npm run test:precommit` | daily ＋ guards ＋ 域回归 ＋ **36 个 e2e** | **≈20–25 分钟**（e2e 串行） | **提交前 / 发布前**；缺 Playwright 明确报错（退出 2），不跳层 |
  | `npm test`（**分片档**） | 非 e2e 全量 ＋ 本片 e2e | **425–510 秒（≈7–8.5 分钟）** | **单片墙钟 ≤10 分钟**；默认片 1，`SWEEP_SHARD` 选片；**收尾按改动面选片**。**2026-10-03 四片实测**：773 / 780 / 806 / 782 项，**全绿** |
  | `npm run test:full`（全量） | 全目录（含 weekly 普查） | **≈23 分钟** | 含 **38 个 e2e 文件**（含两个真机普查）＋ 两个需 3000 服务的文件（`b3-1` 已自托管）；**发布前 / 大批改动跑** |

  > **daily 墙钟实测（2026-11-08 波次 A，如实登记）**：daily 由 43 文件收口到 **27 文件 / 207 断言**后，`npm run test:daily:timing` 逐文件串行合计 **≈173 秒**；片内并发 4 实测 **60.9 / 67.8 / 61.2 秒**（三次取样，末次全绿），已进入 60–75 秒目标区间。瓶颈已从「文件数」转到**单文件固定成本 ≈7–9 秒**（每个文件重建库 + 应用迁移 + bcrypt），所以继续删文件收益递减；并发 8 实测 105.4 秒且出现红项（资源争用）⇒ 上调并发不是有效杠杆。后续若需再压，方向是降测试内固定成本（共享 bootstrap 夹具、测试档降低 bcrypt 轮数），不是删判据。

  **单文件最慢（2026-09-27 单跑实测）**：`form-loop-sweep` **81 项 / 539.8 秒（约 9 分钟）** · `page-sweep` **11 项 / 114.6 秒** · `multi-tab-sync` **6 项 / 24.7 秒** · `link-integrity` **5 项 / 9.9 秒**；`click-cost` ≈50 秒 · `agenda-flow` ≈40 秒 · `branch-doc` ≈36 秒（后三者 2026-09-23 提速批实测、本批未重测；`click-cost` 需 3000 常驻服务）。

  > ⚠ **两处「已知既有红」均已消除**（2026-09-29）：`b3-1-makeup-writeback`（`H-13`：原按 `mockDB` 直读直写、与现行架构不相容 ⇒ 批次 274 改为「API 造前置态 ＋ 真 API 登录 ＋ 读回断言 ＋ 自清」）与 `preferences`「真实拖拽」（`H-15`：P5 分层漏改一处模板字面量动态 import 的路径深度 ⇒ 批次 262 已修）**现均绿**。**⚠ 判据不得放宽**：此后出现任何新红，一律**按真回归处理**（不以「环境类」为由放过）。
  **怎么用（据上表规划跑测时机）**：改文档 / 文案 → `npm run test:guards`（静态守卫，按需）；改核心流程 / 数据源形态 → `npm run test:daily`（**分钟级**）；改真机交互 / 登录会话 → 按 tab 定向跑 `form-loop-sweep`（单 tab ≈40 秒，见下方降频开关）；**收尾 / 提交前** → `npm run test:precommit`（daily + guards + 域回归 + e2e）或起服务后跑**覆盖本批改动面的那一片**（`$env:SWEEP_SHARD=<k>; npm test`，**≤10 分钟**）；**发布前 / 大批改动** → `npm run test:full`（**≈23 分钟**）。

  **① 过程中（每批改代码、落盘后即跑）：守卫子集 —— 一条命令约 30 秒（8 文件 / 66 项，2026-09-23 批次 161 实测 29.6 秒；批次 159 同一命令 64 项时四次取样 25.3–29.1 秒；2026-09-21 同一命令 63 项时实测 20.9–22.1 秒 ⇒ **项数随守卫增长，以实跑输出为准**）**
  > 2026-09-23 提速批：**日常更推荐直接 `npm run test:daily`**（约 2.4 分钟）——它**已包含上述 8 个文件中的 6 个**（`link-integrity` / `module-load` 两个真机件**不在**该档——`test:daily` 定义＝S 类〔不 `import 'playwright'`〕，二者分别在 `test:fast` / `test:core`），并额外覆盖全部 S 类纯 node 测试（含 api 形态的 `permission-gate` / `server-base` / `group-view` 等）。本守卫子集仍是「只想跑最少的几条」时的最快选择。

  ```bash
  node --test --test-concurrency=1 test/doc-consistency.test.mjs test/link-integrity.test.mjs test/version-stamp.test.mjs test/module-load.test.mjs test/permission-gate.test.mjs test/server-base.test.mjs test/scene-write-sync.test.mjs test/doc-lifecycle-guard.test.mjs
  ```

  > ⚠ `permission-gate` / `server-base` 两项要求**跳过口令校验**：手跑这条命令前**先设 `DISABLE_PASSWORD_CHECK=1`**（`npm test` 的 scripts 已默认注入，手跑不设会红——实测不设时该两项 **7 pass / 13 fail**）。**无需先起服务**。

  > **另有一批「美学 / 链接 / 文案 / 数据库」守卫与专项件（纯 node 或真机不一；纯 node 者属 S 类，**2026-09-26 批次 208 已全部补入 `test:daily` 的显式清单**，真机者仍随 `npm test` 自动发现；两类均**未**计入上面的「守卫子集 8 文件」）——**2026-09-26 批次 205 补全并改准**（原文只列 3 条、且误写「已含在 `npm run test:daily` 的 S 类全量里」）**、2026-09-26 批次 208 二次改准**（下述**纯 node 者 13 个**已补入 `test:daily`〔清单 71 → **84** ＝ 全部 S 类〕**并同时补入 `test:fast`**；**真机者** `copy-screen-guard` / `copy-anchor-guard-e2e` **仍未列入任何显式清单**、随 `npm test` / `test:precommit` 自动发现——**不是漏登**：`test:daily` 定义＝S 类〔不 `import 'playwright'`〕、`test:fast` 需保持快）**：
  > · `test/color-ratchet-guard.test.mjs`（源件 1 hex-hardcode） —— **硬编码 hex 存量回归**（`H1–H5`：现状之外的 (文件, 值) 判红 · 逐文件处数 ratchet · 非空转 · 缩减进度 · 搬移例外台账；基线数据＝`test/style-baseline.mjs`，口径见 `DESIGN_SYSTEM.md §2.8`）。
  > · `test/style-ratchet-guard.test.mjs`（源件 1 type-scale） —— **控件小字存量回归**（`T1–T4`：`<button>/<a>/<input>/<select>` 挂 `text-[11px]/[10px]/[9px]` 即红；`DESIGN_SYSTEM.md §4.3` 控件字号单档 13px）。
  > · `test/style-ratchet-guard.test.mjs`（源件 1 type-scale） —— **非控件小字禁止档**（2026-09-26 末批；`P1–P3`：**任意落点**出现 `text-[9px]`/`text-[10px]` 即红——档位表外（`DESIGN_SYSTEM.md §3.2` 最低档＝Overline 11px）；`text-[11px]` 非控件处合规只计进度。口径写进 `DESIGN_SYSTEM.md §3.2.1`）。
  > · `test/style-ratchet-guard.test.mjs`（源件 1 type-scale）（纯 node）—— **「段落/导语不得用标签档」档位-角色一致性**（2026-09-27 文本档位统一批；`T1–T4`：**`<p>`（说明/导语段）** 上出现 `text-[9px]/[10px]`（禁止档）或基线之外的 `text-[11px]`（Overline **标签档**应为 Caption 12px＝`text-xs`）即红 · 逐文件处数 ratchet · 非空转（口径正负例 ＋ 台账规模 ＋ 僵尸）· 缩减进度；基线＝`test/style-baseline.mjs::P_TEXT_TIER_BASELINE`，口径写进 **`DESIGN_SYSTEM.md §3.2.2「文本档位-角色映射」**。判红面只取 `<p>`（`<span>`/`<div>` 上 11px 可能是合法标签形态 ⇒ 只计进度）；⚠ 本件**未**加入 `test:daily` / `test:fast` 的显式清单——`server/package.json` 不在本批授权改动面内，随 `npm test` 自动发现运行）。
  > · `test/navigation-guard.test.mjs`（源件 link-target，L6–L7） —— **JS 渲染型 href/src 的「裸文件名」**（`L6–L7`：工作台页 `<base href="../">` 下写裸 `x.html` 会解析到站点根 ⇒ 404，须按 `<base>` 规则断言目标真实存在）。
  > · `test/copy-guard.test.mjs`（纯 node）—— **界面复述制度母本（C7）**（`N1–N4`：界面文案与制度母本「连续 ≥20 字重合」即红，须改写成一行 ＋ `help.html` 深链；基线 11 条 / 9 文件）。
  > · `test/copy-guard.test.mjs`（纯 node）—— **界面文案长度存量（C1/C2/C5/C6）**（`L1–L6`：卡片导语 ≤60 字 · 单段 ≤80 字 · 单句括注 ≤2 个 · 空态 ≤30 字；源码静态近似）。
  > · `test/copy-screen-guard.test.mjs`（**真机**）—— **同屏复述（C3）＋ 每屏「文案 ÷ 控件」（C4）**（`M1–M4`：7 台 × 默认视图，自起自停）。
  > · `test/copy-guard.test.mjs`（纯 node）—— **折叠区口径是否有 help 同义段（C8）**（`F1`/`F2`：机器判不了「同义」⇒ **只报不判**）。
  > · `test/copy-anchor-guard-e2e.test.mjs`（**真机**）—— **口径定点锚点真机可达 / 可检索**（`A1–A3`）。
  > · `test/mock-api-parity.test.mjs`（纯 node，需 `DISABLE_PASSWORD_CHECK=1`）—— **mock 与 api 两形态读数一致 ＋ 服务端真按同源播种**（`S0` / `P1–P3`；承重臂＝服务端 HTTP 原始行，防 `SEED_FALLBACK` 假绿）。
  > · `test/db-migration.test.mjs`（纯 node）—— **版本化迁移验收**（`M1–M6`：新建库 / 幂等 / 既有库兼容 / 失败回滚 / 失败不吞 / 非空转）。
  > · `test/backup-restore.test.mjs`（纯 node）—— **备份 → 破坏 → 恢复演练**（`B1`：真 spawn `scripts/ops/backup.mjs`；反证「只 `copy data.db` 丢 WAL 尾」）。
  > · `test/db-integrity-guard.test.mjs`（纯 node）—— **完整性 / 版本自检 ＋ 「新增结构须写 migration」纪律**（`G1–G6`：`ALTER TABLE` 只许出现在 migration 段内）。
  > · `test/navigation-guard.test.mjs`（源件 localstorage-key，L1–L3）（纯 node）—— **浏览器存储键必须登记**（`L1–L3`：键 ⊆ 三档白名单，`DATA_CONSISTENCY_CHECKLIST.md §0.3` 是其镜像）。
  > · `test/date-canon-guard.test.mjs`（纯 node）—— **日期口径统一到本地**（`R-26`③）：`D1` 应用面（`docs/src` ＋ `server`）不得用「`new Date()` ＋ `toISOString()` 切前 10 位」取「今天」（那是 **UTC** ⇒ Asia/Shanghai 00:00–08:00 把「今天」判成昨天）· `D2` 非空转（本地口径单一源在位：前端零依赖叶子 `docs/src/core/base/date.js::todayLocal` ＋ 服务端 `services/reporting.js::today`/`fmtLocal`；且 `core/domain/constants.js` 仍只引这一个零依赖叶子）。⚠ 边界：`docs/scripts/**` / `deploy/**` 属**发版工具链**，**不在射程**。**已入 `test:daily` 显式清单**。
  > · `test/style-ratchet-guard.test.mjs`（源件 14 dead-selector）（纯 node）—— **CSS 零引用类回归**（2026-09-28 死码清理批；`Z1` 新增死类即红 ＝ `docs` 下全部 `.css` ＋ `docs` 下 `.html` 页内 `<style>` 的**类选择器**与 `docs` 下全部 `.js`/`.html` 做**词边界**引用比对，零引用且不在台账 / 白名单者判红 · `Z2` 僵尸登记 ＝ 台账 / 白名单指向**已不存在的类**即红 · `Z3` 非空转 ＝ 抽取口径正负例 ＋ 分类对表（白名单每条须仍是零引用）＋ 规模下限 · `Z4` 缩减进度；台账 ＝ `test/style-baseline.mjs::DEAD_SELECTOR_BASELINE`〔本批已清零 ⇒ 空〕＋ 动态拼接白名单 `DYNAMIC_SELECTOR_WHITELIST`〔**只报不判**，逐条给生成处：`ab-edge--*` / `ab-flow-line--*` 由 `about-entry.js` 模板串拼接、`lenis-*` 由 Lenis 运行时追加〕。⚠ **未**列入 `test:daily` / `test:fast` 的显式清单（`server/package.json` 不在本批授权面）⇒ 随 `npm test` / `npm run test:precommit` 自动发现运行）。

  > · `test/doc-lifecycle-guard.test.mjs`（纯 node）—— **台账备注列预算**（2026-09-28 批次 235，承支书「TIMESTAMPS 最后一列也是历史负担」；`N1` 非空转 · `N2` 总量预算 ＋ 冻结高水位〔**只降不升的机检**〕· `N3` 单格硬顶 1000 字 · `N4` 禁 `T-\d` · `N5` 禁日期复述 · `N6` 单格「批次 N」>3 次 · `N7` 四份存量清单与命中集**双向相等**〔新增即红、收敛未撤条目亦红〕；存量台账 ＝ `test/timestamps-note-baseline.mjs`〔2026-10-05 批次 396 实读：登记 **291 行** / 备注合计 **31,106 字**〔预算 31,400〕/ 最长单格 **937 字** / 含 `T-编号` **0 行** / 含日期复述 **0 行** / 批次号罗列 >3 次 **0 行** / 单格 >1000 字 **0 行**〔**达标态：四份清单全空**；`N7` 于批次 396 **经支书核可收窄**为「非空清单互不相同」〕〕；纪律 ＝ 「备注列只写现状 / 边界、预算只降不升」（原乙部 `R-89`；2026-10-05 批次 396 **收口**后按 `H50.1 §3` 移出，全文见 `.ctx/logs/archive/2026-09-EXECUTION_LOG.md` 乙部迁出附节 `R-23`…`R-91`））。**已入 `test:daily` / `test:fast` 显式清单**。

  > **另有一条「元数据」守卫（2026-09-26 批次 204，纯 node、不需起服务）**：
  > · `test/doc-lifecycle-guard.test.mjs` —— **`R-83`「改了必须刷卡」机检**（**合并 / 改引用的批须同批刷 `frontmatter.last_updated` 并同步 `TIMESTAMPS.md` 表行**；`F1–F3`：`content/**` 登记行备注日期不得晚于表行日期〔git-free〕· frontmatter `last_updated` 不得早于该文件最后一次提交日、工作树干净却写超前日期亦红〔git；浅克隆因抽取面不足判红、无 git **只报不判**〕· 纯判据正负例）。⚠ **2026-09-26 批次 208 已补入 `npm run test:daily` 的显式文件清单（并同时补入 `test:fast`）**——批次 204 时因该清单在授权面外而「只登记未改」，本批授权已开、已改（清单 71 → 84）；本件亦可随 `npm test` / `npm run test:precommit` 自动发现运行（`F2` 需**完整克隆**）。

  | 守卫 | 两次取样（秒） | 项 | 它挡什么 |
  |---|---|---|---|
  | `link-integrity` | 9.5 / 10.6 | 5 | 全站死链——`docs/**/*.html` 的 href/src（含 base href 解析）与 `docs/src/**` 的跳转目标，逐个落到真实文件 / `#锚点` / HTTP 200 |
  | `module-load` | 4.8 / 5.0 | 2 | 浏览器内 import 全部 `docs/src` 模块：语法错 / 同作用域重复声明 / 顶层未定义引用（E1）＋ 每个顶层页真的装配了数据源（E2） |
  | `doc-consistency` | 1.9 / 1.9 | 15 | 文档口径与代码实况一致（各台 tab 数与名称 · 数据五数 · 页面数 · 旧界面名黑名单 · 单一源组件登记 · §0.2 索引与 README 清单齐备 · 授权声明带日期 · `TIMESTAMPS` 与 frontmatter 对齐〔**规模＝推导式恒等式**：已比对 ＋ 各档已跳过 ＝ 登记总数，跳过逐档须有理由〕 · **S14 可数事实对账**〔枚举 / 计数类数字须等于代码 / 数据实然值〕· **S15 弱清单**〔取不到权威值的只登记不判红、但带基线〕） |
  | `permission-gate` | 1.8 / 1.8 | 9 | 资源级写角色门——branches / users / activities / notices 等越权须 403 |
  | `doc-line-ref` | 1.6 / 1.6 | 6 | `README-server.md` 的「`文件:行号`」引用逐条指向真实位置（行号失效＝后端照着找不到东西） |
  | `version-stamp` | 1.5 / 1.8 | 18 | `?v=` 版本戳单一源、只前进、补戳判据自洽（同页两个模块实例＝页面静默空白）＋ **发版一致性**（`S7`：CHANGELOG ↔ `server/package.json` ↔ tag 取齐；真 spawn `docs/scripts/release.mjs` 预演并独立复算版本号逐字比对） |
  | `server-base` | 1.4 / 1.4 | 11 | 服务端基座——建表 / 种子 / 资源读口与 bootstrap / 附件上传 / 快照全量回写 |
  | `scene-write-sync` | 0.4 / 0.4 | 4 | 写活动的场景目录单一源（四子会名序 · 平铺 id 全集 · 归类有效 · **块目录 ⊇ 写入选项目录**） |

  **② 收尾（一批做完 / 提交前）：全量 —— 约 19–28 分钟（2026-09-23 批次 165 实测 729 项 / 729 通过 / 0 红，19.1 分钟；批次 161 726 项 / 726 通过 / 0 红，19.4 分钟；批次 160 同一命令实测 724 项中 6 红、27.7 分钟 ⇒ **同一条命令两次读数可差 8 分钟以上**，多出来的部分是 e2e 与「需外部服务」类在本机负载下超时，**不是回归**——判据＝逐文件单独复跑能过）**：`cd server` → 先 `npm start`（**约 3 秒**起好，实测 2.7 秒）→ `npm test` → 停服。**为什么非跑不可**：见 `CLAUDE.md R-85`——**只跑守卫子集不算收尾**；批次 97 实测过，改造留下的陈旧断言「只跑守卫子集」永远跑不到、被绿着掩盖（那次首跑 11 红）。**必须起服务**的是两个文件：`click-cost` / `mock-integrity`（要连 `http://localhost:3000`，不起必红——那属**环境类红**，不是真回归）；`b3-1-makeup-writeback` 已自托管临时库，不需要外部服务。

  **③ 时间效率：钱花在哪、怎么少花（2026-09-23 提速批：改前/改后实测已并入）**
  - **改前 / 改后对照（2026-09-23 提速批实测；同一命令、同一机器、相邻时段各跑一次，`--test-concurrency=1` 串行）**。命令原文：
    ```powershell
    cd server ; npm start        # 起 3000 服务（click-cost / page-sweep 要连它）
    $env:DISABLE_PASSWORD_CHECK=1
    node --test --test-concurrency=1 --test-reporter=spec test/form-loop-sweep.test.mjs test/page-sweep.test.mjs test/click-cost.test.mjs test/agenda-flow.test.mjs test/branch-doc.test.mjs test/multi-user-write.test.mjs
    ```
    | 文件 | 改前（项 / 秒） | 改后（项 / 秒） | 差 |
    |---|---|---|---|
    | `form-loop-sweep` | 80 / 571.7 | 81 / 506.3 | **−65.4**（刀① 会话复用 ＋ 条件等待；项数 +1 ＝ 新增 S7 降频守卫） |
    | `page-sweep` | 11 / 112.6 | 11 / 113.2 | +0.6（未改动，取样噪声） |
    | `click-cost` | 5 / 55.2 | 5 / 50.0 | **−5.2**（刀④ 浏览器只冷启一次；**断言一字未动**，含 C1 ≤6 次点击基线） |
    | `agenda-flow` | 4 / 39.9 | 4 / 42.9 | +3.0（同款改造；正差成因见下注，非回归） |
    | `branch-doc` | 17 / 36.5 | 17 / 36.4 | −0.1（未改动） |
    | `multi-user-write` | 3 / 36.5 | 3 / 36.4 | −0.1（未改动） |
    | **合计** | **120 / 852.5**（进程 861.6 秒） | **121 / 785.2**（进程 794.6 秒） | **−67.3 秒 ／ 两次都 0 红** |
    > 注 · `agenda-flow` 的正差：把浏览器冷启移进 `before` 后，node 把该钩子计入**首个用例**的耗时 ⇒ 收益被摊掉，加上取样噪声（原始读数：A1 5386→7080ms、A3 6994→7879ms，而同批 `click-cost` 的 C3/C4/C5 为 7199→4863 / 12799→11309 / 16593→14967ms —— 刀④ 的实际收益在那里可见）。
    > 注 · `branch-doc`（纯 node、36 秒）**慢的成因已实测定位**：`MockAdapter` 每个适配器调用（含 `list()`）固定 600ms 延迟（`docs/src/data/adapters/mock-adapter.js` 的 `_withDelay`）⇒ 本文件 30 余次读写 ≈ 18 秒起步；**不是**「每例重建现场」造成的（该假设本次未获证据支持，故未改该文件）。
  - **改到哪里省下了什么（归因）**：刀① 省的是**每条流程重复登录 + 两处固定 sleep**（78 条 × ≈0.85 秒）；**没省的是每条流程的固有底噪**——整页 `goto` + 应用首载（实测支书台：`activeModule=workspace 且 status=IDLE` 落在 **898ms**、tab 内容渲染完 **1105ms**）、`runStep` 逐步微等待（150–400ms/步）、`readToast`/`checkAssert` 的有界轮询。**再想大幅提速只有两条路**：① 日常用上面的 `FORM_LOOP_TABS` 降频（只跑相关 tab）；② 逐条把「只与终态有关」的断言从真机交互里拿出来（本批刀④ 只动了「起浏览器时机」这一步）。
  - **最贵的一步就是全量本身，起服务可以忽略**：起服务约 3 秒；提速批后全量里**两个真机普查仍占掉约 10 分钟**——改后实测：`form-loop-sweep` ≈ 506 秒（81 项：56 条真机闭环 ＋ 17 条成功路径 ＋ S0–S7 台账守卫）、`page-sweep` ≈ 113 秒（11 项：七台 × 全部 tab）；**其余文件合计约 4.5 分钟**。单文件最慢的十来个（**2026-09-21 批次 159 单跑实测**，提速批前的量级参考，未逐项重测）：`page-sweep` 111.5 秒 · `click-cost` 50.0 · `agenda-flow` 42.0 · `branch-doc` 37.0 · `multi-user-write` 27.1 · `async-vote` 26.4 · `party-committee` 19.4 · `relation-matrix` 16.6 · `agenda-closure` 15.6 · `branch-config-audit` 12.3（**第 11–20 位在 4–11 秒**〔按全量日志内该文件用例耗时求和〕：`inspection-loop-e2e` 11.4 · `party-committee-review` 10.2 · `module-config-e2e` 9.1 · `block-entry-guard-e2e` 8.1 · `block-canvas-e2e` 7.9 · `link-integrity` 7.0 · `party-committee-dispatch` 6.8 · `mock-integrity` 5.7 · `block-config-ui-e2e` 5.3 · `e2e-login` 5.2；**其余 70 余文件合计仅约 49 秒**）。
  - **推荐顺序（2026-09-23 提速批重排）**：① 改代码 → `npm run test:daily`（约 2.3 分钟，**已含**上面那条守卫子集）；② **若动过 `docs/src/**` 或 `server/**`，先 bump 版本戳再跑**——改了文件不 bump 即版本链分裂，`version-stamp` 必红，白跑一轮；③ **动过真机流程 / 数据源形态 / 登录会话时别只跑日常档** → 用 `FORM_LOOP_TABS=<相关 tab>` 定向跑一次 `form-loop-sweep`（单 tab 约 40 秒，见上文降频开关实测）；④ 一批做完 / 交付前 → **起一次服务** → `npm run test:precommit`（＝全量）→ 停服：三个依赖外部服务的文件跟着全量一起跑，**不要为它们单独起停一轮**。
- **Playwright**：锁定 `1.60.0`（配套 chromium 二进制随本机缓存）；全新环境需先 `npx playwright install chromium` 下载浏览器。

### 前端 DOM 结构基线（div 普查，2026-09-28 · 批次 220 全量复测）

> 用途：**日后「结构不许变胖」的对照基线**。本批为**只读普查**（不改任何页面/组件/样式）；口径写死，数字方可比。**批次 215 首测 → 批次 218 支委会迁移局部复测 → 批次 219 全站 77 条重跑 → 本批（220）全站 78 条重跑，下列基线数字一律以本批实测为准**。

- **统计范围**＝该 tab 渲染后的主内容区 `#<prefix>-tab-content`（如 `#secretary-tab-content`）的**全部后代**（**不含容器自身**，与前批口径一致）。
  - **含**：隐藏态（`hidden` / `display:none` / `aria-hidden`）节点、折叠分组、已渲染的分页当前页行、内容区内的浮层/下拉 DOM。
  - **不含**：页头 `#app-header`、侧边栏 `#app-sidebar`、tab 栏 `.ws-tab-scroll`、外壳卡（`#<prefix>-content` 之外的 `main` 包装层）、加载骨架 `[data-ws-tab-loading-bar]`（渲染完成后已移除）、`<template>` 内容（DOM 遍历天然不含）、分页后未渲染的行（不在 DOM）。
  - 指标：①`div` 总数 ②`div` 链最大嵌套深度 ③最深链示意路径 ④`div` 占比（`div` ÷ 全部元素）⑤纯包裹层数（无 `class` 且仅 1 个子元素且无自有文本、可合并的 `div`）⑥元素总数。
- **方法**：临时 Playwright 脚本 `createApp({dbPath:':memory:'})` + 种子、`listen(0)`（不占 3000），**八角色（七工作台）**演示账号真登录（**API 形态**），逐角色 × 逐 tab 切换实测＝**8 角色 / 78 条**（支书·副支书共 `secretary.html`、组长台 `leader.html`；各台 tab 数与 `capabilities/*-workspace.js` 注册一致＝11/11/12/9/8/9/11/7；R10 起组织台由 11 增至 12）。
- **全站基线（78 条，2026-09-28 批次 220 实测）**：`div` 总数 中位 **26** / 均值 **43.3** / p75 59 / p90 108 / 最大 176；`div` 链深度 中位 **7** / p75 8 / p90 10 / 最大 12；`div` 占比 中位 **0.41** / p90 0.65 / 最大 0.81；纯包裹层 中位 1 / p90 3 / 最大 6；元素总数 中位 80 / 最大 861。
- **最重的 10 个 tab（按 `div` 总数）**：① 组长·组员进展 **176** ② 纪检·活动监督复盘 **175** ③ 组织·专班管理 **141** ④ 支书/副支书·活动管理 **137** ⑤ 支书/副支书·待办 与 纪检·考勤管理 **110** ⑥ 组织·成员名册 **107**（R10 拆 tab 后由 119 降下）⑦ 组织·发展数据 **102** ⑧ 组织/宣传/成员·知情查看 **88**。（榜首 支书/副支书·党小组与活动 **79**，已退出最重榜。）
- **最深的 10 个 tab（按 `div` 链深度）**：① 支书/副支书·支委会 **12** ② 支书/副支书·待办 **11** ③ 支书/副支书·党小组与活动，组织/宣传/纪检/组长·待办 **10**。（`待办` 链＝`card > *-todo-domain-list > *-todo-group > *-todo-group-items > lf-root > lf-list > *-todo-item > .flex.items-center`。）
- **逐角色 `div` 均值**：支书 **51.0** / 副支书 **50.7** / 组织委员 **52.4** / 纪检委员 **59.4** / 党小组组长 **44.7** / 宣传委员 **43.0** / 成员 **21.8** / 党委组织员 **17.7**（除支书 / 副支书 / 组织委员 / 党委组织员外均与批次 215 逐字相同 ⇒ 无「意外变胖」）。
- **判据（阈值自本仓实测分布归纳，非凭空定）**：单 tab 满足任一即属「结构偏胖，须说明或瘦身」——`div` 总数 **> 110（p90）**、`div` 链深度 **> 10（p90）**、纯包裹层 **≥ 3（p90）**、`div` 占比 **> 0.66（p90）**。
- **非确定性（如实标注）**：`党小组与活动`（支书/副支书）为异步多分区渲染，两次实测 **237–238 div / 深度 12–14**（批次 215）；批次 218 局部复测 **75 div**、批次 219 全量复测 **79 div / 深度 10 / 纯包裹 6**、本批（220）复测同值 **79 div / 深度 10 / 纯包裹 6**（同深度、同纯包裹）⇒ **按区间记（75–79），比对该 tab 时须容忍**。
- ⚠ **2026-09-28 批次 219 → 220 变动登记（R5/R6/R10，全量重跑取代批次 219 全量数字）**：① **组织台「成员流动」＝新 tab**（R10：从「成员名册」拆出）＝ **13 div / 深度 5 / 纯包裹 0 / 占比 0.30 / 元素 43**；② 组织·**成员名册** ＝ **119 → 107 div**（↓12：成员流动面板（登记/对账/台账/撤销）迁出本 tab）；③ 支书/副支书·**支部分工** ＝ **26 → 24 div / 纯包裹 2 → 1**（↓2：R5 分工调整工具默认折叠 ⇒ 未展开时不挂载该面板；深度 5 不变）；④ 党委·**支部动态** ＝ **17 → 19 div / 深度 4 → 5**（↑2：R6 明细折进 `<details>` 多一层包裹；**字段与功能未减**，属「为分层付的 1 层容器」）。该数字是 2026-09-28 的历史实测，早于 2026-10-18 的页面骨架调整，不作为当前 div 计数基线。全站 **77 → 78 条**（组织台 11 → 12）；**其余各 tab 与批次 219 逐条持平** ⇒ 无「意外变胖」。
- ⚠ **批次 220 之后的页签增量（本基线未重跑，仅登记口径变化 · 2026-09-30 追加）**：下述数字仍是**批次 220 的实测快照**，不是活计数；活口径见 `docs/src/capabilities/*-workspace.js` 与本仓 §3.2 对账表（`README-server.md`）。增量两项：① **批次 281**：支书台挂「成员流动」（与组织台同源组件）⇒ 支书 / 副支书各 **11 → 12**；② **批次 310（2026-09-30）**：组织 / 宣传 / 纪检 / 组长 / 成员五台各新增只读「活动日历」（共享件 `docs/src/entries/tabs/shared/activity-calendar-tab.js`）⇒ 五台 **+1**。当前逐台实读＝ **12 / 12 / 13 / 10 / 9 / 10 / 12 / 7 ＝ 85 条**（口径同本基线：8 角色 × 各自 tab，支书·副支书共台各计一次）。
- ⚠ **2026-09-27 批次 218 → 219 变动登记（本批全量重跑，取代批次 215 全量数字）**：① `党小组与活动`（支书/副支书）＝ **238 → 79 div / 深度 12 → 10**（↓159 div：支委身份配置迁出 ＋ 跨组进展四卡默认折叠），**已退出最重榜**；② 新增 tab「支委会」（机构构成 ＋ 议事入口）＝ **35 div / 深度 12**（支委身份配置卡挂载所致；深度为全站最深，属已知、非意外）；③ **其余各 tab 与批次 215 逐条持平**（组员进展 176 / 活动监督复盘 175 / 专班管理 141 / 活动管理 137 / 成员名册 119 / 待办 110 / 发展数据 102 / 知情查看 88 / 项目看板 86 等，均与批次 215 实测同值）⇒ **无「意外变胖」**。

## 部署前自检与清理演示账号（可执行）

> 上线前把两件事做完：**库内只有真人** ＋ **口令已换**。判定与背景见 `content/04_web_design/deploy/DEPLOYMENT_GUIDE.md` 附录 A.2 第 1 / 5 条。

**① 看启动日志（最快）**：`npm start` 会打印

```text
[server] 自检 · users 计数=51；演示种子账号=51
[server] ⚠ 库内含演示种子账号（50 人演示支部）。真实使用前请以空库起步（生产形态已默认不播种）并清理演示账号。
```

真实库应当是 **`演示种子账号=0`**。计数判据＝`docs/src/data/mock/people.js::PEOPLE` 的 id 集。

**② 列出现有演示账号（只读，不删）**：在 `server/` 下执行（`DB_PATH` 缺省 `./data.db`）

```bash
node --input-type=module -e "import Database from 'better-sqlite3'; import { PEOPLE } from '../docs/src/data/mock/people.js'; const db=new Database(process.env.DB_PATH||'./data.db',{readonly:true}); const demo=new Set(PEOPLE.map(p=>p.id)); const hit=db.prepare('SELECT id FROM users').all().map(r=>r.id).filter(id=>demo.has(id)); console.log('库内演示账号数='+hit.length); console.log(hit.join(','));"
```

**③ 清理（二选一）**

- **推荐 · 空库起步**（A.2 第 1 / 5 条）：停服 → 移走 `data.db` 及其 `data.db-wal` / `data.db-shm`（附件按需归档）→ 以 **`APP_ENV=production`**（或 `DISABLE_SEED=1`）启动 ⇒ 空库不播种，从系统内录入真实人员。
- **原库删演示账号**（仅当本库已有真实数据、不愿重建）：**先备份**（`.\scripts\ops\backup.ps1`），停服后执行——⚠ 演示账号可能牵连 `sessions` 与业务表（活动/考勤/考察/待办…）的引用，删前请确认这些业务数据同属演示数据；**更稳妥仍是空库起步**：

```bash
node --input-type=module -e "import Database from 'better-sqlite3'; import { PEOPLE } from '../docs/src/data/mock/people.js'; const db=new Database(process.env.DB_PATH||'./data.db'); const demo=new Set(PEOPLE.map(p=>p.id)); const stmt=db.prepare('DELETE FROM users WHERE id = ?'); let n=0; for (const id of demo) n += stmt.run(id).changes; console.log('已删除演示账号 =', n);"
```

> 本批**只演练到「能列出将删除的账号」为止，未真删**（命令与 `readonly:true` 列表法已实跑）。

**④ 换口令**：设 `LOGIN_PASSWORD=<强口令>`（生产形态不设 ⇒ 启动即拒）；确认**未设** `DISABLE_PASSWORD_CHECK`。见 `.env.example` 与 `README-server.md` §5.3 / §5.6。

### 部署前必知限制（服务端当前**不做**的四件事）

> 来源：2026-09-29 批次 268「**部署前筹备检查**」。**权威份**（含逐条依据行号）＝`README-server.md §7.1 安全与权限类`；本节只作**部署前提醒**，不重复其依据。

| # | 限制 | 对部署的含义 |
|---|---|---|
| 1 | **各业务动作的角色写权限按矩阵逐口登记** | 资源级角色门见 `RESOURCE_WRITE_GATE`，活动、专班工作组、考勤等另有专门业务写门；`server/security/write-policy-matrix.mjs` 是唯一机读矩阵（163 行，`known-risk` 0），新增写口未登记即由 `write-policy-matrix` 判红。仍不应把“矩阵已覆盖”理解成“所有角色写权已按业务最终统一” |
| 2 | **无业务字段索引** | 全库是 `(id TEXT PRIMARY KEY, data TEXT)` 宽表：`id` 有主键索引，**`data` 内字段无索引**、读路径一律取全表在 JS 里 `JSON.parse`。⇒ 数据量上到**万行级**前应先评估再优化（属**性能债**，非功能缺陷；本批**只登记未改**） |
| 3 | **token 3 小时过期 / 无刷新** · **个人密码优先；生产不回退共享口令** | 会话超过 `SESSION_TTL_HOURS`（缺省 3，可调）即失效并要求重新登录。口令分两级：用户设了个人密码（`users.data.passwordHash`）⇒ 只认个人密码、失败不回退；**生产形态**未设个人密码 ⇒ 拒绝登录（不回退共享口令，`D-882`）；非生产（本地演示 / 测试）才回退支部统一口令 `LOGIN_PASSWORD`。生产启动仍要求显式设置 `LOGIN_PASSWORD`（未设 ⇒ 拒绝启动），但它不再作为可登录口令。个人密码用 `cd server; npm run set-password -- <学号>` 设置（scrypt 散列，旧库无需回填）。见 `README-server.md §7.1 #5 / #6` |

### 优雅关闭（2026-09-29 批次 268 新增）

`server.js` 已挂 `SIGTERM` / `SIGINT`：收到信号 ⇒ ① 停止接新连接 → ② 等在途请求结束（**上限 5s**）→ ③ 关库 → ④ 退出码 0。

⇒ systemd / PM2 / 容器**停止时请发 SIGTERM**（`systemctl stop` / `pm2 stop` / `docker stop` 默认就是它），**不要用 SIGKILL**，否则在途写入会被硬切断。

⚠ **如实登记**：**未处理**排程中的定时任务（随进程退出中断、下次启动重新排期）；探针已分两级——浅 `GET /api/v1/health`（`{ok:true}`）、深 `GET /api/v1/health/deep`（库可读 / `user_version` / 备份目录可写，失败 → 503，见 `routes/health.js`）。

---

## 部署脚本与首启基线（2026-09-29 批次 269–273）

**脚本都在仓库根的 `deploy/`**（随发布包分发）：

| 文件 | 一句话 |
|---|---|
| `deploy/package.mjs` | 打发布包（白名单 ＋ 名单不出包的两道断言；默认不含 `node_modules`，`--with-deps` 连依赖一起打） |
| `deploy/doctor.mjs` | **部署自检 ＋ 小白引导**（只读不改，退码 0/1）：Node 版本 · 文件位置 · 依赖 · 数据目录可写 · 生产必设环境变量 · IAAA 是否配置 · 服务是否在跑 |
| `deploy/smoke.mjs` | 冒烟：健康 → 登录 → 读本人（退出码当门） |
| `deploy/install.sh` / `install.ps1` | Linux / Windows 一键装（服务账号 · 依赖 · 环境文件 · systemd／计划任务 · 每日备份 · 冒烟） |
| `deploy/update.sh` | 一键更新（**先备份**，换代码时**保留**库/附件/备份，失败给回滚步骤） |
| `deploy/nginx.sample.conf` | 反代示例（⚠ `/src/core/config/deploy.js` 必须单独放行到 Node） |

**首启（空库）自动建立组织基线**（`server/seed-baseline.js`，幂等、不覆盖）：**党委账号 1 名**（`role: party-staff`；学号可用 `BASELINE_PARTY_STAFF_ID` 指定）＋ **支部 1 个：光华管理学院本科生党支部**（id `br-b1`，支书席位空缺待任命）；**其余业务表全空、零成员名单**。
理由：生产形态默认不播种，空库若不建这两样 ⇒ **谁都登不进来，也没人能建支部**（`POST /branches` 的门是 `party-staff`）。

**部署与对接自检**：`GET /api/v1/setup/setup-status`（**仅党委组织员**）——党委台「支部管理 → 支部配置」的「部署与对接」面板即由此驱动；**只回「有没有」，绝不回值**。详见 `README-server.md` 文末「附 4」。
