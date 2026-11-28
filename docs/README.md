---
title: "前端实现层索引（docs/）"
type: index
role: "[工程师]+[AI]"
last_updated: 2026-11-28
status: active
---

# 前端实现层索引（docs/）

> 目录定位见 [DOC_MAP.md §五 目录作用表](../content/03_doc_system/DOC_MAP.md#五目录作用表2026-10-24-立)。

## 作用

本目录是**前端应用层与静态页入口**，回答「页面在哪、工作台怎么装配、共享模块与维护脚本在哪」。它是 `content/` 设计规范与 `server/` 后端的**实现子本**，本身不产生规范。

## 不负责什么

- **不写视觉规范**——色彩、排版、组件、点击落点一律去 [DESIGN_SYSTEM.md](../content/04_web_design/design-system/DESIGN_SYSTEM.md)，本目录只消费令牌。
- 不写数据模型与部署决策——去 `content/04_web_design/data/`、`content/04_web_design/deploy/`。
- 不写业务制度与权限口径——去 `content/02_institution/`。
- 不放测试与守卫——归 `server/test/`；不放真机证据——归 `.ctx/evidence/`。

## 文件清单

| 文件 | 一句话作用 | 权威源？（是/指针） |
|------|-----------|-------------------|
| `src/` | 应用层代码：`core/`（base / domain / boot / session）、`data/`（门面 `data-adapter.js` ＋ `adapters/` 运行时适配 ＋ `seed/` 种子与迁移 ＋ `mock/` 演示数据）、`services/`（core / member / activity / governance / branch）、`components/`（ui / shell / sections / feedback / record / governance〔wizard / pickers / panels / views〕 / dashboard）、`capabilities/`、`entries/`（pages / workspace / tabs）、`workflow/`、`config/deploy.js`、`styles.css` | 子本 → [ARCHITECTURE.md §十一](../content/03_doc_system/ARCHITECTURE.md)、[DESIGN_SYSTEM.md](../content/04_web_design/design-system/DESIGN_SYSTEM.md)、[DATA_MODEL.md](../content/04_web_design/data/DATA_MODEL.md) |
| `workspace/` | 七个角色工作台壳页面：支书 / 组织 / 宣传 / 纪检 / 党小组组长 / 成员 / 党委（另含 `branch-readonly.html` 支部只读视图壳） | 指针 → 各台薄壳 `src/entries/workspace/ws-*-entry.js`；页签清单见 `src/capabilities/*-workspace.js` |
| 根页 `index.html` / `login.html` | 首页与登录页；登录后按身份直达对应工作台「今天」 | 指针 → `src/entries/pages/main-entry.js` / `login-entry.js` |
| 根页 `help.html` / `settings.html` | 帮助手册 / 设置中心（外观、我的工作台、支部治理） | 指针 → `src/entries/pages/help-entry.js` / `settings-entry.js` |
| 根页 `search.html` / `feedback.html` / `archive.html` / `messages.html` | 资料查询 / 意见反馈 / 归档库 / 消息 | 指针 → 同名 `src/entries/pages/*-entry.js` |
| 根页 `activity.html` / `activity-materials.html` / `taskforce.html` / `notice.html` | 活动详情 / 活动材料 / 专班详情 / 通知 | 指针 → 同名 `src/entries/pages/*-entry.js` |
| 根页 `person.html` / `thought-report.html` / `party-committee-meeting.html` | 成员档案 / 思想汇报长文阅读 / 支委会会议页 | 指针 → 同名 `src/entries/pages/*-entry.js` |
| 根页 `wizard.html` / `branch-config.html` | 支部配置分步向导 / 支部配置页 | 指针 → `src/entries/pages/wizard-entry.js` / `branch-config-entry.js` |
| `scripts/bump-version.mjs` | 全站 `?v=` 版本戳同步（改前端文件后统一 bump，防浏览器缓存分裂） | 指针 → `docs/scripts/version-next.mjs`（判据单一源） |
| `scripts/release.mjs` | 语义化发版：默认预演，`--apply` 才写 CHANGELOG、同步 `server/package.json` 版本并打 tag | 指针 → `CHANGELOG.md` 与 `version-next.mjs` |
| `scripts/version-next.mjs` | 版本号推导与 CHANGELOG 解析的纯函数件（供 bump / release 与守卫共用） | **是**——版本判据的唯一实现源（守卫独立复算） |
| `scripts/gen-function-mermaid.mjs` | 从功能目录生成根 README 顶部功能地图标记块（`--write`），完整四章打印到 stdout | 指针 → `src/core/domain/function-catalog.js` / `mermaid-sources.js` |

> **构建说明**：本仓是原生 ESM、**无打包器 / 无构建步骤**。`docs/scripts/` 只做版本戳、发版与功能地图生成；真正的校验守卫在 `server/test/`（如 `version-stamp` / `catalog-sync` / `link-integrity`）。

## 权威源与派生

- **本目录是子本**：视觉、组件、点击落点以 [DESIGN_SYSTEM.md](../content/04_web_design/design-system/DESIGN_SYSTEM.md) 为唯一权威；数据字段与流向以 [DATA_MODEL.md](../content/04_web_design/data/DATA_MODEL.md) 为准；角色与权限以 [SYSTEM_ROLE_PERMISSION.md](../content/02_institution/SYSTEM_ROLE_PERMISSION.md) 为准；服务目录与架构分层以 [ARCHITECTURE.md §十一](../content/03_doc_system/ARCHITECTURE.md) 为准。
- **单一源组件**：检索、翻页、人 × 项目矩阵、知情查看、选人域等共享件以根 README「单一源组件」清单登记，其他页面只能复用，不得另写一版。- **派生关系**：`src/core/domain/function-catalog.js` 派生根 README 功能地图；`src/styles.css` 消费色彩令牌，不得硬编码 hex。

## 知识流向

`content/02_institution/` 的制度与权限 + `content/04_web_design/` 的设计与数据规范 → 在本目录实现为页面、组件与服务 → `server/` 提供同源数据与权限门 → `server/test/` 的守卫验证实现与规范一致；实测发现的偏差记入 `.ctx/`，结论再回写 `content/`，**不在本目录新立规则**。

## 是否保留原始材料

- **保留**：源代码与静态页本身是交付物。
- **不保留**：运行数据（`data.db` / `uploads/`）、测试产物（`.browsers/`）、截图与读数不入本目录——证据在 `.ctx/evidence/`，发布包排除规则见 [`deploy/package.mjs`](../deploy/package.mjs)。

## 前端工程：目录 · 版本串 · 发版 · 纪律

<a id="dev-path"></a>

> 根 README 是产品 README（是什么 / 给谁用 / 怎么试 / 怎么上线）；本页承接**工程细节**——目录结构、测试、版本串、发版与开发纪律。后端对接见根 [README-server.md](../README-server.md)，服务端细节见 [server/README.md](../server/README.md)。

### 技术形态

原生 **ESM 模块**、**无打包器 / 无构建步骤**（浏览器直接加载 `docs/src/*.js`）；前端静态（`docs/`）+ 后端可选（`server/`，Express + better-sqlite3 单进程，同源托管页面与 `/api/v1` REST，全部持久化域前后端对称，以对账清单为准）。

### 目录结构

```
docs/src/
  core/       内核（**2026-09-29 批次 267 分四子域**）
              base/（零依赖基础件：id/utils/icons/period/state/version-token/module-compose）
              domain/（领域口径与单一源清单：constants/domain/policy-defaults/work-map/function-catalog/mermaid-sources/system-notice-templates）
              boot/（启动装配与页面骨架：bootstrap/registry/tab-nav/theme）
              session/（会话级 / 跨页轻量状态：cross-page-state/pending-target/pending-writes/login-snapshot）
  data/       数据形态层（**2026-09-29 批次 267 新立**）：data-adapter（门面）· api-adapter · mock-adapter（禁改）· data-loader
              mock/（演示数据 15 件；整体替换即换组织）
  services/   数据 CRUD 与权限计算（UI 层禁止直改数据源）；**按域分子目录**
              core/（底座与横切）· member/（人与名册）· activity/（活动与会务）
              governance/（治理与反馈）· branch/（支部组织与配置）
  components/ 视图组件；**按性质 / 角色分子目录**
              ui/（基础件与库里：badges/forms/modal/pager/list-filter/relation-matrix…）
              shell/（页面外壳）· sections/（页级板块：help-catalog/references；批次 267 新立）
              feedback/（反馈域）· record/（实体视图）· governance/（治理与人员面板）· dashboard/（首页面板）
  capabilities/  能力声明（**2026-09-29 批次 267 由 `modules/capabilities/` 上提为顶层**；12 件）
              —— 与 `entries/` 对称：入口薄壳 ↔ 能力声明（每台一张 tab 清单）
  entries/    页面入口；**按判据分三类**——pages/（独立页入口 15 个）· workspace/（角色工作台薄壳入口 7 个）
              · tabs/{各台 tab}（早已按台分组；today 共享「今天」渲染）
  workflow/   工作流引擎（engine/renderer/sop/sopData + blocks/ 块契约与编排内核）
  config/     部署配置（deploy.js）
content/      分层权威源：01_strategy（支书战略与批改）/ 02_institution（制度母本）
              / 03_doc_system（文档治理）/ 04_web_design（设计档案）/ 05_ai_coding（协作方法论）/ insights（经验沉淀）
.ctx/         过程记录：logs（执行/决策日志）、REVIEW_QUEUE、SNAPSHOT、TIMESTAMPS、ENGINEERING_ASSESSMENT（工程化评估与改造行动线）
server/       可选后端 + 测试套件（server/test）
```

**单一源组件**（检索、翻页、人 × 项目矩阵、知情查看、选人域等共享件）：登记处与清单见根 README「真机台账与测试」章的「单一源组件」段（`doc-consistency::S7` 的解析锚点），本页不复述；新增或换位须同批改准登记处。

content/ 文档是**支书批改的权威源**（制度先改文本、后同步代码）；.ctx/ 是逐次工作的审计底座（执行日志记「做了什么/改了哪些文件」，决策日志记「为什么选 A 不选 B」）。

### 测试

测试套件在 `server/test/`，按工作台分片（`sweep-shard.mjs` 单源 · 启动器 `run-suite.mjs`），四层档位由 `server/test-tier-registry.mjs` 单一源驱动（`test:daily` 结果门禁 / `test:guards` 静态按需 / `test:precommit` 提交前 / `test:weekly` 慢速普查）。**守卫清单（`doc-consistency::S10` 要求的登记处）在根 README 的「真机台账与测试 → 测试」小节**；逐档读数与运行方式见 [server/README.md](../server/README.md)「测试说明」；全量守卫索引见 [GUARD_INVENTORY.md](../content/05_ai_coding/GUARD_INVENTORY.md)。

### ?v= 版本串收口纪律

浏览器缓存防分裂：全站 `?v=` 由 `docs/scripts/bump-version.mjs` 一次同步（含 `server/test/*.mjs` 内戳与 `CODE_VERSION`），任何会话都不手改查询串、也不逐个文件补戳。

- **日常提交不跑 bump**：功能与修复按小步提交，`?v=` 原地不动；缓存换新统一交给发布那一次。
- **发布前跑一次**：`cd server; npm run release:stamp`——先全站补戳，紧接着 `--check` 核对「陈旧戳」与「`CODE_VERSION` 与戳是否一致」，任一不齐即以退出码 1 结束并列出清单。
- **只给入口加戳无效**：入口 HTML 的 `?v=` 换了、入口内部 `import` 的 URL 没换，浏览器仍按旧 URL 复用旧模块实例——新旧模块混用正是「数据一会显示一会不显示」的根因。

### 发版（语义化 release）

`CHANGELOG.md`（[Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 体例）＋ `docs/scripts/release.mjs` 一条命令：**默认预演**，`--apply` 才落版（写 CHANGELOG 版本段 → 同步 `server/package.json` 的 `version` → 打 `vX.Y.Z` annotated tag，**不 push**）。版本号按变更类别**语义化升号**（`Added`→次版本 · 仅 `Fixed`/`Changed`/`Removed`→修订 · 含 `BREAKING`→主版本）；推导与 CHANGELOG 解析的单一源 = `docs/scripts/version-next.mjs`，常驻守卫 = `server/test/version-stamp.test.mjs::S7`（真 spawn 预演并独立复算版本号逐字比对）。发版三步见 [CONTRIBUTING.md](../CONTRIBUTING.md) 第六节。

### 运行方式

- **纯静态**：任意静态服务把 `docs/` 当根目录（演示卡/账号登录走本地 mock，数据存浏览器本地）
- **账号登录/持久化**：`cd server && npm start`（页面与 API 同源，前端数据层一个常量切换形态，UI 零改动）
- **运行档（2026-11-03 固化，两档互斥）**：判定单一源＝`server/env.js::isProductionEnv`（`APP_ENV=production` 或 `NODE_ENV=production`）。
  - **review 档（视觉检验，缺省）**：不设上述变量即此档；`cd server && npm run start:review` 启动（自动使用独立库 `server/data.review.db`），或 `DB_PATH=data.review.db npm start`；日志打印 `[server] 运行档：review（视觉检验；演示种子=on/off；库=…）`，多支部只提示分支数、**不拦截**。**不得指向生产库**（显式 `DB_PATH` 时由操作者自行确认）。
  - **production 档（正式上线）**：`APP_ENV=production` 且必须设 `LOGIN_PASSWORD`；默认不播种演示种子；迁移完成后若 `branches` 表行数 >1 且未设 `ALLOW_MULTI_BRANCH=1`，**启动即退出（exit 1）**。口径：一实例一支部；多支部需先完成服务端读过滤或显式设置 `ALLOW_MULTI_BRANCH=1`。启动方式见 [deploy/env.production.example](../deploy/env.production.example) 与 [README-server.md §5.2](../README-server.md#52-启动与构建方式)。

### 部署定位

当前定位为**本地 / 内网试用**（支书 C1 定位，2026-09-08），随附 GitHub Pages 公网演示。落地取舍：数据形态分**演示档**（浏览器本地 + `?reset=demo/preview/init` 三档重置）与 **API 形态**（服务器 SQLite 权威、`?reset=` 不执行、重置=重建 DB），按试用阶段选择。

### 开发纪律

- **禁改清单**：`content/`（支书批改层）、`docs/src/styles.css`、`docs/src/data/adapters/mock-adapter.js`、`inspector.js`、`roster.js`、`work-overview.js`、`secretary/overview-tab.js` 等须**支书特批**才内改（读链可只读复用其导出）
- **测试节奏**：日常只跑与改动面相关的定向守卫或整档 `npm run test:daily`；**收尾 / 提交前**跑**覆盖本批改动面的那一片**（`$env:SWEEP_SHARD=<k>; npm test`，**≤10 分钟**）；**发布前 / 大批改动**跑 `npm run test:full`
- **提交节奏**：**小步提交**——每完成一个可独立验证的小步即提交（守卫绿 → 提交 → 再下一步），不积压
- **push 须支书批准**（分支 ahead 待批时不得自行推送）
- **README 功能说明随功能同步**：功能/页面/机制变更须同步根 README 与 [README-members.md](../README-members.md)；**功能地图在根 README 的 `<!--FUNC-MAP:ANCHOR-->` 标记块**，由 `node docs/scripts/gen-function-mermaid.mjs --write` 从 [function-catalog.js](src/core/domain/function-catalog.js) 生成，勿手改
- 更多工程纪律见 [CONTRIBUTING.md](../CONTRIBUTING.md)、[CLAUDE.md](../CLAUDE.md)（AI 协作治理）、[TEST_AND_VERIFICATION.md](../content/05_ai_coding/TEST_AND_VERIFICATION.md)

## 维护触发器

- 新增、删除或重命名根页、工作台壳或 `src/` 子目录；
- 新增页面入口 / 能力声明 / 共享组件，或单一源组件换位；
- 视觉、数据、权限、部署任一权威源路径变更；
- `docs/scripts/` 增加、删除或改变参数/行为。
