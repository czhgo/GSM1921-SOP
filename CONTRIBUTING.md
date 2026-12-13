# 贡献指南（GSM1921-SOP）

> 本文档面向参与本仓库开发的工程师与 AI 协作方。先读 [README.md](./README.md) 了解项目定位，再读 [CLAUDE.md](./CLAUDE.md) 了解治理约定。

## 一、项目定位与边界

- 光华管理学院本科生党支部的内部工作系统（演示 + 真实运行双态），**不是面向公众的产品**。
- 仓库内 `.ctx/` 执行日志、`content/01_strategy/references/` 历史会议材料为**支部内部资产，随仓库保留上传**——不要脱敏、不要移出、不要加入 `.gitignore`。
- 术语纪律：以制度性文件/上级文件原文（T1）与支书确认表述（T2）为准；**不得自造分类**（"党建/党务二分""组织生活会"等错误范畴已废止，勿再引入）。

## 二、仓库结构速览

| 目录 | 内容 |
|---|---|
| `docs/src/` | 前端（纯静态 ESM + `?v=` 版本戳裸 import，无 npm 依赖） |
| `docs/src/core/` | 内核（**2026-09-29 批次 267 分四子域**）：`base/` 纯数据/纯函数（id/utils/icons/period/state/version-token/module-compose，**双端可加载**）· `domain/` 领域口径与单一源清单（constants/work-map/policy-defaults…）· `boot/` 启动装配 · `session/` 跨页轻量状态 |
| `docs/src/components/` + `forms.js/badges.js/reporting.js` | 组件与对外库出口（调用只认库，不直连内部实现文件）；`sections/` 为页级板块渲染器 |
| `docs/src/data/` | 数据形态层（`data-adapter` 门面 · `api-adapter` · `mock-adapter` · `data-loader` · `mock/` 演示种子） |
| `docs/src/services/` | 业务服务（数据域接线：UI 不直连 `data/mock/*`） |
| `docs/src/entries/` | 页面/工作台 tab 入口（懒加载） |
| `docs/src/capabilities/` | capability 注册（tab 清单唯一声明处） |
| `docs/src/workflow/` | SOP 数据 + L3 block manifest |
| `server/` | Express + better-sqlite3 API（前端 API 模式的同一后端） |
| `content/` | 文档体系（制度/使用规范/设计演进） |

## 三、本地开发起步

```bash
cd server
npm install          # 首次（playwright 需单独下载：npx playwright install chromium）
npm start            # http://localhost:3000
npm test             # 全量测试（node --test 并发 1；自动带 DISABLE_PASSWORD_CHECK=1 测试逃逸门）
```

- 前端静态调试：直接打开 `docs/index.html` 等入口（mock 模式，`DEPLOY_MODE` 自动为 `'static'`）；API 模式（Node 托管，`npm start`）由 `server/app.js` 注入覆盖为 `'server'`，**无需手改** `docs/src/config/deploy.js`。
- 沙箱/受限环境跑浏览器测试：把 Playwright 临时目录指向项目内可写目录后再 `npm test`：
  `$env:TMP="<仓库>\server\.tmp\pw"; $env:TEMP=$env:TMP`
- 环境变量模板见 `server/.env.example`。

## 四、工程纪律（改代码前必读）

1. **统一扎口**：同一业务事实只允许一份可编辑副本。新增/发现重复 → 先在库/单一源出口收敛（如 `components/ui/forms.js`、`core/domain/constants.js`、`services/branch/config-clean.js`），再删第二份。判据：同一事实出现第二份即扎口。
2. **数据域接线**：人员/名单/种子一律经 `services/*` 获取，UI 层不得从 `mock/*` 直接 import 数据常量。
3. **跨端共享**：server 与前端要共用的净化/校验/清单 → 放 `docs/src/core/`（零依赖纯 ESM），server 直接 import；**不得在两端各写一份**。
4. **用于防止未同步的情况的测试**：任何"双端/多处同义清单"收敛后，补键集双向断言测试（示例：`server/test/catalog-sync.test.mjs`（T2 链路键集 / T4 表决枚举）、`roles-sync`、`scene-write-sync`）。
5. **文件头注释**：沿用 `// role: [工程师]+[AI]` 头注释与中文注释；改动留日期与缘由。
6. **`?v=` 版本戳**：docs/src 内部 import 带 `?v=YYYYMMDDx`（module-load 按同 query 取同实例）。整体失效才 bump（`docs/scripts/bump-version.mjs`），不要为单点改动随意 bump。
7. **不改动的存量**：支书裁定的「历史记录不可变」——`.ctx` 记录、已发生的事态日志等保留原样。

## 五、测试与验收

- 新增/修改功能至少覆盖：相关纯函数/API 单测 + 受影响模块 `module-load.test.mjs` 加载完整性；涉及 UI 交互补 Playwright E2E（等待目标统一为 `isConnected`/`document.readyState`）。
- 改完跑 `cd server && npm test`，全部绿再提交。
- 提交纪律：**少而精**——相关改动攒批合并提交，不要逐文件零碎 commit。
- **push 必须经支部负责人（支书）明确批准**，AI 不得自行 push。

## 六、发版（语义化 release）

三步，全部有守卫兜底（`server/test/version-stamp.test.mjs::S7`）：

```bash
# ① 全链换戳（改过 docs/src 或 docs/ 静态资源后必做）
node docs/scripts/bump-version.mjs
# ② 把本次「对使用者可见的变更」逐条写进 CHANGELOG.md 的 [Unreleased] 段
#    写在哪一类很重要：语义化升号按类别判 —— Added→次版本；仅 Fixed/Changed/Removed→修订；含 BREAKING→主版本
# ③ 预演 → 落版（落版 = 写 CHANGELOG 版本段 + 同步 server/package.json + 打 vX.Y.Z tag）
node docs/scripts/release.mjs            # 预演（默认，不改任何文件）
node docs/scripts/release.mjs --apply    # 落版（要求 git 工作树干净）
```

- **为什么默认预演**：tag 一旦推出去就改不回来 ⇒ 先把「会改哪几行、会打什么 tag」摆在台面上，人看过再落版。
- **`release.mjs` 不 push**：push 必须经支书明确批准（见 §五）。
- **版本号纪律**：`CHANGELOG.md` 与 `server/package.json` 两处必须一致（守卫 `S7` 判红）；tag 名 = `v` + 版本号（如 `v0.2.0`）。
- **CHANGELOG 的起点**：首次语义化发版 `0.1.0`。此前的逐批沿革在 `.ctx/logs/**`，**不在 CHANGELOG 补记**（无 tag 可回溯 ⇒ 补记即编造）。

## 七、前端工程与运行档（原 docs/README 工程段）

<a id="dev-path"></a>

### 技术形态

原生 **ESM 模块**、**无打包器 / 无构建步骤**（浏览器直接加载 `docs/src/*.js`）；前端静态（`docs/`）＋ 后端可选（`server/`，Express + better-sqlite3 单进程，同源托管页面与 `/api/v1` REST）。

### 目录

```text
docs/src/
  core/        内核：base/（零依赖）· domain/（单一源）· boot/（装配）· session/（跨页状态）
  data/        数据形态层：data-adapter（门面）· api-adapter · mock-adapter · mock/（演示数据）
  services/    业务服务：core / member / activity / governance / branch
  components/  视图组件：ui / shell / sections / feedback / record / governance / dashboard
  capabilities/ 能力声明（每台一张 tab 清单，tab 清单唯一声明处）
  entries/     页面入口：pages / workspace / tabs
  workflow/    工作流引擎与 block 契约
  config/      部署配置（deploy.js）
content/       制度 / 文档 / 设计 / AI 方法（权威源在 content）
server/        可选后端与测试套件（server/test）
.ctx/          执行日志、决策日志、证据、快照与评议
```

### 测试四层

单一源＝`server/test-tier-registry.mjs`：

- `test:daily`：结果门禁，每次改完必跑（服务 / 登录 / 权限 / 数据契约 / 核心业务结果）。
- `test:guards`：静态守卫，改样式 / 文档时跑。
- `test:precommit`：提交前 / 发布前（daily ＋ guards ＋ 域回归 ＋ Playwright e2e）。
- `test:weekly`：慢速视觉 / 审计普查；precommit 与 full 仍覆盖。

```powershell
cd server
npm run test:smoke                    # 编辑循环（≤30s）
npm run test:changed -- --since HEAD  # 按改动面选测试
npm run test:daily                    # 批次收尾
npm run test:guards                   # 改样式 / 文档
```

### `?v=` 版本串与发版

- 日常提交不 bump `?v=`；发布前统一跑 `cd server; npm run release:stamp`。
- 发版三步见 §六；`CHANGELOG.md` 只写用户可见变更，发版前维护。

### 运行档（两档互斥）

- **review（缺省）**：`cd server; npm run start:review`，独立库 `server/data.review.db`，用于视觉检验。
- **production**：`APP_ENV=production` 且必须设 `LOGIN_PASSWORD`；默认不播种，一实例一支部。

### 部署定位

当前定位为本地 / 内网试用；数据形态分演示档（浏览器本地 ＋ `?reset=demo/preview/init`）与 API 形态（服务器 SQLite 权威，`?reset=` 不执行）。上公网见 [部署指南](content/04_web_design/deploy/DEPLOYMENT_GUIDE.md)。

## 八、贡献前 Checklist

- [ ] 无自造分类/术语（对照 T1/T2 权威）
- [ ] 无新增重复实现（重复先扎口）
- [ ] UI 不直连 mock 数据
- [ ] 跨端共用逻辑已收敛（无两端双写）
- [ ] 已跑 `npm test` 全绿
- [ ] 改动攒批、中文注释、留日期缘由
- [ ] 若本次发版：`CHANGELOG.md` 已写本次变更（且写在正确的类别段）、`?v=` 已 bump、`node docs/scripts/release.mjs` 预演通过
