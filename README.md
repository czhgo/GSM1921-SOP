# GSM1921-SOP

制度即代码的组织运行系统引擎——把制度文本从"写在文档里没人看"变成"嵌入系统中必须遵守"：日常运行有章可循、有据可查、换届不散。

> **三份根 README 分工**：本页是**产品说明**（是什么 / 给谁用 / 怎么试 / 怎么上线）；[README-members.md](README-members.md) 是**成员使用视角**（角色、操作、常见场景）；[README-server.md](README-server.md) 是**后端对接说明书**（系统背景 ＋ 全部角色 / 功能 / 板块 / 字段 ＋ 部署步骤）。工程细节（目录、测试、版本串、发版、纪律）在 [docs/README.md](docs/README.md#dev-path)，服务端细节在 [server/README.md](server/README.md)。

> 本系统最初以**光华管理学院本科生党支部**的工作流为基础打磨；随持续迭代逐步通用化——现面向各类党支部与学生组织 / 师生组织，**任何组织都可以部署属于自己的一份**（自有名称、成员与账号、制度文本、角色分工、主题配色与后端数据），彼此独立、互不影响。仓库随附的**示例组织**仅用于开箱即跑与完整演示，是可整体替换的默认值，不代表本系统的适用范围。

`MIT` · `Node ≥ 22` · 原生 ESM（无打包器 / 无构建步骤）· 纯本地数据可离线 · 可选 Node 一体化后端

---

## 它解决什么

支部工作的难点在于制度**写了没人看、看了记不住、做了没留痕、换届全归零**。本系统把制度拆成可执行的日常动作，让每个角色在自己的工作台上只看到「今天该我做什么」，并让每一次确认、审批、归档都留下可查的痕迹。

三个核心设计：

1. **制度即代码** —— 制度文本（`content/02_institution/sop/`）是唯一母本，改一处制度，全系统同步
2. **角色即视图** —— 同一数据源按角色投影：谁能看到谁由权限链计算，看 ≠ 做，每个角色只看到自己该看的事
3. **经验可传承** —— 决策、执行、复盘全程留痕（`.ctx/` 过程记录），换届不必「从零开始」

上述设计不含任何特定组织的前提——示例组织的人员数据、制度文本与主题配置**只是可替换的默认值**。

### 谁在用（七台）

| 角色 | 工作台 | 每天主要看什么、做什么 |
|---|---|---|
| 支书 / 副支书 | [支书工作台](docs/workspace/secretary.html) | 全局待办与异常、会务与议程、决议督办、意见反馈、上报党委（副书同台同权，四类主责动作按三档授权） |
| 组织委员 | [组织工作台](docs/workspace/org.html) | 名册与发展阶段、成员变更审批、考察建档、思想汇报例外清单 |
| 宣传委员 | [宣传工作台](docs/workspace/prop.html) | 宣传任务、项目看板、周期归档报送、支部文件 |
| 纪检委员 | [纪检工作台](docs/workspace/disc.html) | 考勤确认与统计、缺勤补课回写、考察确认、异常标因 |
| 党小组组长 | [组长工作台](docs/workspace/leader.html) | 组内会议与活动、组员进展、组内待答复 |
| 成员 | [成员工作台](docs/workspace/visitor.html) | 我的待办、报名与签到、思想汇报、考勤申诉、资料查询 |
| 党委组织员 | [党委工作台](docs/workspace/party-committee.html) | 支部上报审批、下发通知、支部动态与卡点、支部管理（不进入支部匿名反馈闭环） |

### 一天里发生什么

一条主链路贯穿「发起 → 确认 → 归档 → 督办」：**活动 / 会议发起**（场景向导生成任务链）→ **通知与报名** → **考勤上传与确认**（缺勤自动生成补课任务）→ **考察与成员发展两级确认** → **材料归档与周期报送** → **决议自动督办**（责任人待办 → 逾期催办 → 销项收尾）。每一步都有回执与状态回读，不悬空。

### 换组织要改哪四处

| 要换什么 | 替换入口 | 说明 |
|---|---|---|
| 组织名与账号 | [branches.js](docs/src/data/mock/branches.js) / [accounts.js](docs/src/data/mock/accounts.js)，或设置里的换组织向导 | 首启空库只建「党委 1 名 ＋ 支部骨架」，不带成员名单 |
| 制度文本 | [content/02_institution/](content/02_institution/) | 制度母本先改文本、再同步系统 |
| 角色分工与业务默认 | [policy-defaults.js](docs/src/core/domain/policy-defaults.js) | 阈值 / 名单分「支部可调」与「制度固定」两类 |
| 主题配色 | [styles.css](docs/src/styles.css) 色彩令牌 | 禁改，须支书特批 |

---

## 三分钟试用

> **只看看**：打开公网只读演示 <https://czhgo.github.io/GSM1921-SOP/>（**写操作关闭**）。该地址是**示例组织的一个部署**，仅用于试用。

**本地完整运行**（账号登录 ＋ 数据落库，需 Node ≥ 22）：

```bash
git clone https://github.com/<你的组织>/GSM1921-SOP.git   # ① 克隆本仓库
cd GSM1921-SOP/server && npm install                       # ② 装依赖（仅首次）
npm start                                                  # ③ 启动服务
```

访问 <http://127.0.0.1:3000/login.html>（或 `http://127.0.0.1:3000`）即可使用：

1. **登录**：用**演示账号**（账号即学号 · 口令统一 `123456`）——支书 `2300010001`、副支书 `2300010002`、组织委员 `2400012355`、宣传委员 `2400012356`、纪检委员 `2400012354`、组长 `2400012345`、普通成员 `2400012349`、党委组织员 `9000000001`（完整 18 个见 [accounts.js](docs/src/data/mock/accounts.js)；成员视角说明见 [README-members.md](README-members.md)）。接入校园统一身份认证走登录页「统一身份认证登录」（需先完成 IAAA 备案，见 [README-server.md](README-server.md) 文末）。
2. **按身份直达工作台**：登录后落在「今天」页，七台各自只显示本角色该看的事。
3. **走完一天**：写一场活动 → 发通知 → 传考勤 → 看缺勤自动生成补课 → 归档报送 → 看决议派生出的跟进待办。数据实时落库（SQLite 单文件 `server/data.db`，重启不丢）。
4. **同学的手机 / 电脑一起用**：同一局域网内直接访问 `http://<启动机器的IP>:3000`（查 IP：Windows `ipconfig`），**无需域名**。
5. **恢复演示态**：`Ctrl+C` 停服务；地址后加 `?reset=demo` 回种子态、`?reset=preview` 只清预览草稿、`?reset=init` 一键初始化为「新支部初始态」（清业务过程数据、保留组织骨架）。

> ⚠ **必须经 HTTP 服务打开**：本系统是原生 ESM 模块应用——用 `file://` 双击打开只会看到 HTML 文档（模块被跨源策略拦下、接口无从发起）。正确入口是 `http://127.0.0.1:3000/...`，或把 `docs/` 交给任意静态服务器（如 `npx serve docs`）。

---

## 部署自己的实例

- **你看到的公网演示**只是**示例组织的一个部署**，用于试用体验——不是本系统的唯一形态。**每个组织部署自己的实例**：名称、成员与账号、制度文本、分工与权限、术语、主题配色、后端数据各自独立，互不干扰。
- **三步走**：clone（或直接用 `node deploy/package.mjs` 打好的发布包）→ 替换数据与配置（入口见下文「换组织」的替换入口总表）→ 部署到自己的机器（**一键 `deploy/install.sh` / `install.ps1`**；装完跑 `node deploy/doctor.mjs` 自检并告诉你还差什么）。详见 [server/README.md](server/README.md) 与包内自动生成的 `DEPLOY.md`。
- **空库起步**：首启空库会自动建立组织基线——**党委账号 1 名 ＋ 支部骨架，不带任何成员名单**；真实使用建议 `?reset=init` 或 `DISABLE_SEED=1 npm start`，再用**页面**录入名册 / 导入自我描述 / 写组织信息，**不要手改任何数据文件**。
- **上公网**（域名 / HTTPS / nginx 反代）见 [部署指南](content/04_web_design/deploy/DEPLOYMENT_GUIDE.md) 与 [deploy/](deploy/) 一键安装包；打包、安装、更新、体检脚本各自何时用、失败看哪，见 [deploy/README.md](deploy/README.md)。
- **本地便携版（不需要命令行）**：`node deploy/build-portable.mjs` 生成 `dist/portable/<版本>/`，把整个目录拷到任意位置，双击 `启动.exe` 即起本地服务并打开浏览器；测试用 `启动测试版.cmd`（数据在 `data/review`，不碰真实数据）。数据、日志、备份、旧版本都在同一目录且各有保留期，升级只换 `app/`；做法与边界见[部署指南 §2.4](content/04_web_design/deploy/DEPLOYMENT_GUIDE.md)。

---

## 上线形态与边界

- **一实例一支部**：production 档下若库内多于一个支部且未显式开多支部开关，**启动即退出**；多支部同实例仅到设计稿，上线坚持一实例一支部。
- **匿名反馈无系统揭名入口**：匿名意见在所属支部内闭环，真实提交人只保留在服务端受保护字段，常规 API 与页面均不返回；党委台不进入支部匿名反馈闭环。
- **只读演示**：没有 API 会话时（静态托管 / 未登录 / 本机演示），系统按**只读演示**运行——可浏览、可点开，写操作会提示「当前为浏览模式」，不把数据存在浏览器本地。登录后即切到服务器数据形态；本地开发需临时放行可写时置 `DEMO_READONLY=0`（仅本地 / 测试用）。
- **两档运行形态互斥**：`review` 档（视觉检验，缺省，独立库 `server/data.review.db`）与 `production` 档（正式上线，必须设 `LOGIN_PASSWORD`、默认不播种）。判定与启动命令见 [docs/README.md](docs/README.md#dev-path) 的「运行方式」。
- **定位为本地 / 内网试用**：数据形态分**演示档**（浏览器本地 ＋ 三档重置）与 **API 形态**（服务器 SQLite 权威，`?reset=` 不执行），按试用阶段选择。

---

## 换组织：复用与二次开发

> 核心价值在**可复用**：先跑起来 → 换数据 → 换角色 / 配色 / 术语 → 组合功能 → 深度二次开发。每一步都有正式入口——**替换默认值即换组织**，不必改动系统骨架。

### 替换入口总表

| 要换什么 | 替换入口 |
|---------|---------|
| 组织数据（人员/活动/通知/专班/考勤/档案） | [docs/src/data/mock/](docs/src/data/mock/) 数据文件整体替换；服务端种子 [server/seed.js](server/seed.js) 复用同一份数据 |
| 角色与权限 | 角色清单单一事实源 [docs/src/core/domain/constants.js](docs/src/core/domain/constants.js)；权限矩阵 [content/02_institution/SYSTEM_ROLE_PERMISSION.md](content/02_institution/SYSTEM_ROLE_PERMISSION.md)；部署形态 [docs/src/config/deploy.js](docs/src/config/deploy.js) |
| 主题配色 | 色彩令牌 [docs/src/styles.css](docs/src/styles.css) + constants.js（禁改，须支书特批）；固定/可调口径见 [DS_01_COLOR_AND_THEME.md §二 色彩系统](content/04_web_design/design-system/DS_01_COLOR_AND_THEME.md) |
| 术语与制度 | 术语权威源 [OPERATIONS_GUIDE.md §19](content/03_doc_system/OPERATIONS_GUIDE.md)（《运行与协作规范》）；制度母本 [content/02_institution/](content/02_institution/) |
| 业务默认（阈值/名单） | [docs/src/core/domain/policy-defaults.js](docs/src/core/domain/policy-defaults.js)（`branch-default`=支部可调 / `institutional`=制度固定须支书裁决） |
| 功能模块组合 | 能力注册表 + 支部 config.modules/blocks 启停排序（模块声明契约 [docs/src/core/base/module-compose.js](docs/src/core/base/module-compose.js)） |
| 后端与部署 | [server/README.md](server/README.md)；数据源 adapter（本地 mock ↔ REST API）见 [docs/src/core/](docs/src/core/) |

**30 分钟换壳**：clone 并 `cd server && npm install && npm start` → 换 `docs/src/data/mock/`（人员/账号/活动/考勤/专班等，[accounts.js](docs/src/data/mock/accounts.js) 账号可登录）→ 换角色/权限/术语/配色/policy-defaults → 换支部名与分支配置（[branches.js](docs/src/data/mock/branches.js) 或向导可视化配置）→ `cd server && npm test` 验证（应到口径派生自 policy-defaults，替换数据后按需改 `partyStages/excludeDetained`）。组织内部逐项替换示例见 [README-members.md 九](README-members.md#九复用与二次开发给其他组织)。

---

## 功能说明

### 6.1 页面构成（台级）

| 类型 | 页面 | 用途 |
|------|------|------|
| 根页 | [index.html](docs/index.html) / [login.html](docs/login.html) | 首页 / 登录（登录直达对应角色工作台「今天」页） |
| | search / feedback / archive | 资料查询（含支部文件） / 意见反馈 / 归档库 |
| | activity / taskforce / notice | 活动与会议详情 / 专班详情 / 通知 |
| | [party-committee-meeting.html](docs/party-committee-meeting.html) | 支委会会议页（选线上召开 → 提取议程 → 委员线上表态 → 汇总截止 → 留存并查阅讨论结果；仅支委可进） |
| | thought-report / person | 思想汇报长文阅读 / 成员档案 |
| | wizard / help / settings | 支部配置分步向导 / 帮助手册 / 设置中心 |
| 工作台 | [secretary.html](docs/workspace/secretary.html) | 支书工作台（支书 / 副支书**共台**） |
| | org / prop / disc | 组织 / 宣传 / 纪检委员工作台 |
| | leader / visitor | 党小组组长 / 成员工作台 |
| | [party-committee.html](docs/workspace/party-committee.html) | **党委工作台**（组织级：监控全院支部、管理支部实例，不进入支部匿名反馈闭环；真实提交人仅保留在服务端受保护字段，浏览器 mock 不留存，当前无系统揭名入口，`D-824`） |

全站共 26 个静态页（18 个根页 + 8 个工作台页面，含党委只读支部视图）：**逐枚页面**的用途与登录门控见 [README-server.md](README-server.md) §3.1，**各工作台逐枚页签**（共 46 个）见其 §3.2 与系统内【帮助】页第 0 / 2 章。

**设置中心**（settings.html，侧边栏右下角「设置」）按登录身份分区（左栏共 10 个分区）：**外观**人人可用（字号 / 明暗主题 / 强调色，全站即时生效；未登录访客偏好存本浏览器、登录后随账号）；**我的工作台**供登录用户调整本人页签顺序（仅本账号生效）；**支部治理**按角色发牌——支书 / 副支书管支部信息与换组织向导、工作台默认顺序、支部制度参数、**配置变更记录**（每次配置保存的留痕与单键回滚）（**副书同权**），纪检 / 组织 / 组长各管本域职责参数，党委组织员另有跨支部治理入口。**页签顺序个性化**：登录用户可在 设置→我的工作台 调整本人页签顺序（默认沿用支部默认顺序，核心固定页签不可动）；支书 / 副支书可在 设置→支部治理→工作台默认顺序 为全体成员设定默认顺序。**逐区一览**（有哪些区 / 每区管什么 / 你能看到哪几区）见【帮助】页 §4.1、使用者操作见 [README-members.md](README-members.md)。

### 6.2 工作台的通用结构

登录后直达对应工作台并落在「**今天**」页（置首 tab = 登录落点）；各支部角色工作台 tab 按「总览 → 我的职责 → 协作与知情 → 制度与答复」分组；党委三个治理页签统一归入「党委治理」组：

- **今天** — 只读速览（今天有会 / 今天到期 / 今日分工），全部点击 ≤1 跳直达处理处
- **待办** — 页顶「未读通知 N 条」轻量条 + **工作域折组**（`D-787` 由 9 域合并为 6 类）：项目（会务、活动、专班）、考勤纪律、考察、成员发展、上报与汇报（决议上报、汇报反馈）、归档宣传（实时提醒组并入对应域）；域内提供批量确认，如「成员发展」域批量勾选确认/退回成员变更（发展阶段/在册状态/移出）
- **工作概况** — 汇报 / 卡点 / 在办信息按任务层次呈现（支书台「全局概况」以统一待处理队列为主，异常单独列示；责任线概况和指标按需展开）
- **我的职责 tab 群** — 各角色职责域（见下）
- **我经办的反馈** — 意见反馈 / 汇报的收件处理位（2026-10-25 IA 62→45：五台原「我的处置」页签已并入各自「待办」页；支书台为「意见反馈」，组长台另有「组员进展」内待答复）

**表格与宽表（全站统一口径）**：

- **凡「人 × 项目」这类二元关系默认宽表**——同一份数据两个正交视图，互为**转置**：**按人**（第一列＝人，列＝他参加的活动/专班）与**按项目**（第一列＝项目，列＝参加的人）；切换只换视角，不是两张表。典型的「按人明细」长表（每人次一行）降为**「明细 / 导出」**下钻位，不再当主页。
- **项目维列封顶「最近 6 项」**（活动/专班逐年累积，列不能无限长），可一键「显示全部 N 项」；**人维分页：每页 10 人**（人多时翻页看更多人，`rowLimit: 0` 才不分页）；横向滚动时**首列吸附**，维度名不丢。
- **宽表已推广到「支部分工」（平铺模块 / 按人 / 按项目 三视图）、「专班报名总表」（人 × 专班）、「表态汇总」（议题 × 应到成员）、「思想汇报台账」（人 × 期次：行＝支部在册成员、列＝期次新→旧，格内＝该期最需处理的状态徽标，未提交显示「—」——谁哪期漏交一眼可见；**可按「按人 / 按期次」互转视角**）**——凡二元关系域一律复用同一矩阵，不再各造一套表格；各域「待迁清单」已清空。
- **筛选器与表格同一档字号/组件**（全站单档 **13px / 38px**）；筛选行只在结果多于 8 行时出现，空维度自动隐藏。
- **凡数据可能无限增长的列表一律分页**（每页 10 条，页码记住；不足一页不出翻页控件）；**翻页控件单一源 [components/ui/pager.js](docs/src/components/ui/pager.js)**（`pagerHtml`，统一检索引擎与宽表矩阵共用，各页不得自造第二套）。

### 6.3 支书工作台（支书 / 副支书共台）

覆盖面＝支部统筹的各条线：全局概况以统一待处理队列为主，待决定/确认与异常/督办分开展示；责任线概况和指标按需展开。活动管理（会务日历 + 工具栏筛选：关键词 / 类别 / 品牌 / 党小组活动）与支委会会议（线上召开：提取议程 / 委员表态 / 汇总截止 / 留存讨论结果，线上与线下完全同等效力）、通知发布、上报党委（见 6.5）、支部分工（工作地图，平铺模块 / 按人 / 按项目三视图，缺省「按人」宽表）、意见反馈，以及**全局概况页内「知情查看」卡**（活动工作组 / 专班工作组两段只读——知情权：无职责亦有知情权）。**党小组**清单与新增 / 改名 / 解散写权归支书与副支书，未分组行内归组；跨组切换只读掌握，组内待答复可「请组长关注」——支书不代组长答复。待办含「待答复」「专班待议」置顶入口。支部治理类操作（换组织向导 / 模块组合 / 工作台默认顺序等）收口于侧边栏右下角「设置 → 支部治理」（支书 / 副支书共台同权，见 6.1 设置中心说明）。本台逐枚页签见 [README-server.md](README-server.md) §3.2.1。

### 6.4 党委工作台（组织级）

党委工作台围绕五项治理任务组织：治理总览先显示真实待批复与组织待补；下发通知分为撰写与已发送；支部动态按支部呈现状态与卡点；支部上报把决定、意见和回传结果留在同一事项；支部管理先显示目录，选中后进入独立配置页。党委总览不展示个人级明细，匿名反馈在所属支部内闭环，党委共享顶栏没有“我的档案”。党委选定支部后可从独立只读视图查看该支部档案，读取范围由服务端校验。本台逐枚页签见 [README-server.md](README-server.md) §3.2.7。

### 6.5 关键机制（可复用工作流 · 确认收尾）

- **会议表决按场景执行**：三会一课 / 主题党日由决策树向导创建（场景+形式逐层选择，自动生成后续任务链——**任务默认只写「标题+时限」骨架，制度详情按需展开**）→ 会议议程（可挂**讨论文件 / 待讨论名单**）→ 通知/报名/考勤；正式支部党员大会记录「通过」须有表决权党员实到**超过应到一半**且赞成票**超过应到一半**，弃权计出席不计赞成；普通支委会议程不套用这条正式大会硬门槛；支委分工提案另按**应到超过 2/3 出席且无反对**判定（弃权允许、异议视同反对）→ 记录决议 → **决议自动督办**（决议「待落实」项勾选责任人/时限 → 责任人工作台自动派生跟进待办 → 逾期进支书台催办 → 支书销项收尾）
- **考勤**：上传位**按会议类型分**——支委会**不考勤**（规模小），党课 / 支部党员大会由**纪检委员**上传（支书 / 副支书亦有权上传），党小组会 / 组织生活会 / 主题党日由**该场组织者**上传；纪检管确认与统计核对、认定异常标因、滞留到场补录；考勤确认 → 三会一课/主题党日缺勤**自动生成补课任务** → **考勤统计报支委会**（组织委员接收建档；原「交宣传备案」去向已按 `D-429` / `D-474` 改准）
- **考察**：活动/专班考察上传（组织者）→ **纪检确认** → 组织建档（考察记录汇总入成员发展档案）
- **发展党员两级确认**：两种来源——名册报送（成员发展阶段/在册状态/移出由组织发起）与会议议程「待讨论名单」（**会上逐人记「通过/未通过」，未通过留痕**）→ **组织审批 → 支书确认**生效，双层留痕、可退回（退回名册报送须填意见），逐项或域内批量；通过者自动进入确认链（来源标「会议结果」），成员发展档案可溯「来源会议」。会议议程中的发展事项只选**目标**（转为预备党员 / 转为正式党员），当前阶段由系统按成员档案自动取；「积极分子 → 发展对象」这一步**须先经支委会讨论通过**才可发起阶段变更
- **思想汇报**：**提交即入库即归档**（算法按人归集至个人档案，不设人工归档门）；篇幅建议 1500 字以上，**少于 1200 字触发警告审阅、不影响提交**（**该提醒只给你本人看**，组织侧不留「篇幅不足」标记）；完整记录按人归集在**个人档案**的「思想汇报」段；组织委员在「思想汇报」页只处理**例外清单**（未交 / 待初阅 / 待补充，点「查看」直达阅读页；必要时可在阅读页**打回要求本人补充**）
- **专班全生命周期**：发起（提出需求）→ 招募统筹 → 定人定责定岗 → 运行（活动/考察承接）→ 复盘 → 归档；发起与招募分离
- **上报党委双向通道**：支部关键事项（发展节点/活动报备）上报 → 党委逐项审批（通过/批驳）结论回传支部；党委侧另有下发通知通道
- **资料查询与支部文件版本化**：全站资料查询（search）；支部文件支持**上传新版=旧版归档可查**、现行/停用态、制度文本由支书 / 副支书（副书同权）新建，并支持**制度草案态**（草案 → 支委会审议 → 通过成现行版 / 未通过退回起草人修改；是否报送党员大会表决在审议时定）
- **品牌认定**：新品牌**由支委 / 党小组组长提案 → 支委会审议通过后确定**（系统里没有「点一下即认定」）；品牌字段适用任何活动；认定与意见建议处置均归支委会，系统上向支委层开放
- **数据交接**：支委间固定交接协议（纪检→组织 考勤统计 / 纪检→组织 考察记录提交 / 组织→纪检 补课需求回执），生成即自动为接收方派生待办、确认即销项，双向可追溯
- **支部配置分步向导**：组织信息 → 模块/块组合 → 角色分工 → 术语制度指引+工作单 → 验证与重置（含完成报告），草稿可续走；入口=wizard.html + 设置→支部治理（支书 / 副支书，副书同权）+ 党委台「支部管理 → 支部配置」（权限分轨）
- **数据一键重置三档**：`?reset=demo`（回演示种子）/ `?reset=preview`（只清运行时预览草稿）/ `?reset=init`（**一键初始化**：清空业务过程数据、保留组织骨架——账号/成员档案/支部配置/分工/术语/主题，空支部起步）

全站交互遵循支书倡导的 **closed-loop「确认闭环」表达文化**：动作必有回执与状态回读，不悬空（出处见 [DEVELOPMENT_PATH.md](content/01_strategy/DEVELOPMENT_PATH.md)）。

---

<!--FUNC-MAP:ANCHOR-->

## 功能地图

> 通用能力与组织特有能力以（通用）/（特有）文本标注区分；本块三章（能力地图 / 关键业务链路表 / 完整四章指针）由 `node docs/scripts/gen-function-mermaid.mjs --write` 从 docs/src/core/domain/function-catalog.js 与 mermaid-sources.js 生成，勿手改（完整四章含逐条 flowchart 用同脚本 stdout 打印）。

<!--FUNC-MAP:START-->

### 一、能力地图（按制度域）

> **读法**：本图按**制度域**分组（党建 / 宣传与档案 / 活动与专班 / 公共 / 角色工作台），与「角色工作台」不互斥——同一能力可能由多台承载，故「党建」组里既有页面也有职能。

```mermaid
mindmap
  root((系统功能))
    党建
      活动创建（通用）
      会议议程（通用）
      三会一课（通用）
      主题党日（通用）
      活动报名（通用）
      赋权按对象归位（通用）
      通知发布（通用）
      线上异步表决（通用）
      发展党员（通用）
      人才库（通用）
      考察记录（通用）
      考勤管理（通用）
      补课制度（特有）
      复盘（通用）
      思想汇报（通用）
      成员变更审批（特有）
    宣传与档案
      宣传任务（通用）
      项目看板（通用）
      周期归档报送（通用）
      支部文件（通用）
      归档库（通用）
    活动与专班
      专班发起（通用）
      招募统筹（通用）
      定人定责定岗（通用）
      外派任务（特有）
    公共
      首页（通用）
      资料查询（通用）
      意见反馈（通用）
      个人待办（通用）
      个人考勤（通用）
      帮助（本页）（通用）
    角色工作台
      支书工作台（通用）
      组织委员工作台（通用）
      宣传委员工作台（通用）
      纪检委员工作台（通用）
      党小组组长工作台（通用）
      成员工作台（通用）
```

### 二、关键业务链路（12 条）

> 本表**从单一源派生**（勿手改）：链路名与顺序取 `docs/src/core/domain/function-catalog.js` 的 flow 条目，起 / 终取 `docs/src/core/domain/mermaid-sources.js` 的 `FLOW_LINKS` 首 / 末节点，「经」＝该链路箭头步数。逐条 flowchart 见第三章。

| 链路 | 起 | 经 | 终 |
|------|----|----|----|
| 支委会链路 | 支书 · 确定议题并提前通知 | 2 步 | 宣传委员 · 归档会议材料 |
| 线上支委会链路 | 支书 · 创建线上支委会并定稿议程 | 3 步 | 支书 · 记录会议决议 |
| 党小组会链路 | 党小组组长 · 统筹时间·确定主题·提前通知 | 5 步 | 宣传委员 · 归档党小组会记录 |
| 党课链路 | 支书 · 发布党课通知与学习材料 | 1 步 | 支书 · 提醒缺席党员补课 |
| 主题党日链路 | 组织者 · 策划并发起活动 | 7 步 | 宣传委员 · 归档宣传与活动材料 |
| 支部党员大会链路 | 党小组组长 · 统筹时间·确定会议主题 | 6 步 | 宣传委员 · 推文与工作记录归档 |
| 专班链路 | 支书/组长/委员 · 发起专班 | 3 步 | 专班成员 · 执行分工并记录贡献 |
| 发展党员链路 | 支委会 · 讨论推荐为发展对象 | 4 步 | 支书 · 确认并更新发展阶段 |
| 考察积极分子链路 | 党小组组长 · 日常观察（态度与能力） | 4 步 | 支委会/支部党员大会 · 讨论是否发展 |
| 制度制定与迭代链路 | 条条委员 · 起草制度初稿 | 6 步 | 条条委员 · 监督落实与适时修订 |
| 补课回写链路 | 纪检委员 · 记录缺勤 | 3 步 | 纪检委员 · 考勤回写 / 逾期清除 |
| 思想汇报链路 | 党员 · 提交思想汇报 | 2 步 | 组织委员 · 查看与调用 |

### 三、完整四章（架构分层 · 服务依赖 · 数据流）

> 完整四章（功能地图 · 12 条业务链路 flowchart · 架构分层 · 服务依赖）**不落盘**（免 README 臃肿）：运行 `node docs/scripts/gen-function-mermaid.mjs` 打印到 stdout 查看。

<!--FUNC-MAP:END-->

---

## 真机台账与测试

真机表单闭环的校验点由台账登记、由守卫逐条对账（`server/test/form-loop-sweep.test.mjs` 的 `S0–S6` 台账守卫 ＋ `server/test/form-loop-registry.mjs` 的 `SITES_BASELINE`）：台账 `form-loop-registry.mjs` 共 **136** 处校验点（`SITES_BASELINE`）、其中 `machine:true` **104** 条可自动化、`machine:false` **32** 条非自动化逐条写明 reason；台账另有真机流程 **60 条真机闭环**（`FLOWS_BASELINE`）与 17 条真机成功路径。

### 测试

`cd server && npm test` —— **node:test** 套件（`node --test`，纯 node 部分沙箱可跑；浏览器类/E2E（Playwright，锁定 1.60.0）需常规终端）。**测试按工作台分片**（`server/test/sweep-shard.mjs` 单源 · 启动器 `server/run-suite.mjs`）：`npm test` 默认只跑**一片**（**单片墙钟 ≤10 分钟**；非 e2e 文件每片全跑，e2e 按片切分，**四片并集 ≡ 全量**——由 `suite-shard.test.mjs` 钉死），`$env:SWEEP_SHARD=<1|2|3|4>` 选片（**改到某台/某线必须选覆盖它的片**），`npm run test:full` 跑**全量**（发布前 / 大批改动）。**四层档位**（单一源 `server/test-tier-registry.mjs`）：`test:daily`（结果门禁，每次改完必跑）/ `test:guards`（静态守卫，改样式或文档时跑）/ `test:precommit`（提交前 / 发布前）/ `test:weekly`（慢速视觉与审计普查）；逐档读数与命令见 [server/README.md](server/README.md)「测试说明」。重点文件集（随功能演进持续增长）：

- 待办/今天域：`todo-domain.test.mjs` / `todo-deriver-domain.test.mjs` / `todo-domain-view.test.mjs` / `today-summary.test.mjs`
- 性能守卫：`perf-guard.test.mjs`
- 成员确认/报送：`member-confirmation.test.mjs` / `reset-tier.test.mjs` / `reset-tier-init.test.mjs` / `thought-review.test.mjs` / `roster.test.mjs` / `roster-ui-logic.test.mjs` / `group-view.test.mjs`
- 治理/审计：`resolution-followup.test.mjs` / `workforce-gate.test.mjs` / `link-integrity.test.mjs`（死链与页面定位）/ `catalog-sync.test.mjs`（**清单类口径同步**：功能目录结构 T1 · 链路键集 T2 · 功能地图 T3 · 表决枚举 T4 · 官方制度链接 T5）
- **真机普查 / 同类病灶规模守卫**：`page-sweep.test.mjs`（**七台 × 全部 tab 真机普查** ＋ 真机尺规 ＋ 二级视图审次 ＋ 自建列表分页；S0–S3 非空转）· `form-loop-sweep.test.mjs`（**S0–S6** 台账守卫 ＋ **60 条真机闭环** ＋ **17 条真机成功路径**）· `validation-site-coverage.test.mjs`（`V1` **漏登记增量检测**，只降不升）
- 口径 / 单一源 / 说明文件守卫（**凡 `DATA_CONSISTENCY_CHECKLIST.md §0.2` 索引引用的守卫都必须登记在本清单**，由 `doc-consistency.test.mjs::S10` 常驻断言——守卫存在却没人看得见＝半个没做）：`filter-row.test.mjs`（S1–S13 + D1–D3）/ `relation-matrix.test.mjs`（S1–S6）/ `party-group.test.mjs`（S1–S4）/ `version-stamp.test.mjs`（S1–S7 + D1–D11）/ `doc-consistency.test.mjs`（S1–S23）/ `doc-lifecycle-guard.test.mjs`（`R-83` F1–F3 ＋ `README-server.md` 引用取证 R1–R6 ＋ 台账备注列预算 N1–N7）/ `ux-guard.test.mjs` / `inspection-loop-e2e.test.mjs` / `member-flow.test.mjs` / `member-persist.test.mjs` / `permission-gate.test.mjs` / `person-consistency.test.mjs`（S1–S4 + D1–D5）/ `id-uniqueness.test.mjs`（S1–S3 + D1–D4）/ `notice-audience.test.mjs`（N1–N8）/ `issue-branch.test.mjs`（S1–S4 + D1–D3）/ `issue-anonymity.test.mjs` / `issue-mock-identity.test.mjs` / `module-load.test.mjs`（E1–E4）/ `click-cost.test.mjs`（C1–C5）/ `mock-integrity.test.mjs`（M1–M2）/ `member-progress.test.mjs` / `pending-writes.test.mjs`（W1–W9）/ `color-ratchet-guard.test.mjs`（H1–H5）/ `style-ratchet-guard.test.mjs`（T1–T4） / `navigation-guard.test.mjs`（L1–L7）/ `import-path-guard.test.mjs`（G1–G3）/ `copy-guard.test.mjs`（N1–N4 · L1–L6 · F1/F2）/ `copy-screen-guard.test.mjs`（M1–M4）/ `copy-anchor-guard-e2e.test.mjs`（A1–A3）/ `mock-api-parity.test.mjs`（S0 / P1–P3）/ `mock-api-parity-structure.test.mjs`（S1–S5 / C3）/ `seed-contract-guard.test.mjs`（C1–C10）/ `seed-drift.test.mjs`（D1–D4）/ `db-migration.test.mjs`（M1–M6）/ `backup-restore.test.mjs`（B1）/ `db-integrity-guard.test.mjs`（G1–G6）/ `policy-config.test.mjs`（R1–R3）/ `block-orchestration.test.mjs`（O1–O5）/ `date-canon-guard.test.mjs`（D1–D2）
- 测试机制守卫：`suite-shard.test.mjs`（`G1`–`G4`——**分片池并集 ≡ 磁盘全部 e2e 文件**（双向）· 片内文件存在且确为 e2e · 无重叠 · `SHARD_PAGES` 取值域 ≡ 真机 `flow.page` 出现过的页名；**新增 e2e 未归片即红**）

> 每条守卫的判据细节（编号、反例、边界）在各自测试文件头注释；全量守卫清单见 [GUARD_INVENTORY.md](content/05_ai_coding/GUARD_INVENTORY.md)。子集回归：`npm run test:core` / `npm run test:fast`（清单见 [server/package.json](server/package.json)）。

**单一源组件（新增件在此登记，防各处另写一版）**：`components/ui/list-filter.js`（统一检索引擎：关键词 + 分面 + 计数 + **分页**，全站按人/按活动表共用；既无关键词也无分面时不渲染检索条，供「只需分页」的桶/分组子列表复用）、`components/ui/pager.js`（**翻页标记单一源** `pagerHtml`：自 list-filter 下沉为叶子件，统一检索引擎与宽表矩阵共用，页数 ≤1 不出控件）、`components/ui/relation-matrix.js`（**人 × 项目矩阵**：按人 / 按项目互为转置、项目维列上限 6 + 一键展开、**人维分页每页 10 人**（`rowLimit` 可配，0＝不分页）、`cellClass` 单元格附加类钩子、横向滚动 + 首列吸附）、`components/record/insight-view.js`（**知情查看单一源**：活动 / 专班只读分段，纪检 / 组长 / 组织 / 宣传 / 成员 / 支书台复用）、`components/governance/pickers/pickers.js`（**选人域唯一出口**：选人载体 PersonPicker + 成员档案编辑浮窗 openPersonEditModal；其两个实现文件不得被直连，一律经本库——§3.1 扎口纪律，守卫见 person-consistency 的 S5）、`services/member/party-group.js`（党小组活组清单 `groupOptions()`）、`services/member/member-flow.js`（成员流动登记与复式记账对账）、`docs/scripts/version-next.mjs`（版本号推导纯函数）。

常用命令（完整工程说明见 [docs/README.md](docs/README.md#dev-path) 与 [server/README.md](server/README.md)）：

```bash
cd server && npm run test:daily      # 结果门禁：改完代码必跑
cd server && npm run test:guards     # 静态守卫：改样式 / 文档时跑
cd server && npm run test:precommit  # 提交前 / 发布前（含真机 e2e）
cd server && npm run test:full       # 全量（发布前 / 夜间分片）
node server/scripts/numbering-audit.mjs --check   # 编号唯一性与清单
node server/scripts/ssot-audit.mjs --check        # 事实复述登记 ≡ 实测
```

---

## 去哪找什么

| 我想找… | 去哪 | 一句话 |
|---------|------|--------|
| 用户怎么用（角色、操作、常见场景） | [README-members.md](README-members.md) · [SOP 索引](content/02_institution/sop/INDEX.md) | 使用者视角与各角色操作规程 |
| 部署与运维（打包、安装、更新、体检） | [deploy/README.md](deploy/README.md) · [部署指南](content/04_web_design/deploy/DEPLOYMENT_GUIDE.md) | 脚本各自何时用、失败看哪 |
| 设计与视觉（颜色、组件、点击落点） | [DESIGN_SYSTEM.md](content/04_web_design/design-system/DESIGN_SYSTEM.md) | 前端视觉与组件的唯一权威 |
| 数据模型与数据流 | [DATA_MODEL.md](content/04_web_design/data/DATA_MODEL.md) | 有哪些数据、字段是什么、怎么流动 |
| 制度与 SOP | [SOP 索引](content/02_institution/sop/INDEX.md) · [角色权限矩阵](content/02_institution/SYSTEM_ROLE_PERMISSION.md) | 组织分工、权限口径与操作母本 |
| 文档治理与导航 | [DOC_MAP.md](content/03_doc_system/DOC_MAP.md) · [运行与协作规范](content/03_doc_system/OPERATIONS_GUIDE.md) | 文档放哪、以谁为准、怎么改 |
| AI 协作与审查 | [CLAUDE.md](CLAUDE.md) · [AI coding 索引](content/05_ai_coding/README.md) | 执行规则、方法论与审查判据 |
| 历史证据与台账 | [.ctx/README.md](.ctx/README.md) | 日志、证据、快照、评议与裁定 |
| 前端代码与页面（工程细节） | [docs/README.md](docs/README.md#dev-path) | 应用层、工作台壳、根页、目录 / 测试 / 版本串 / 发版 |
| 战略与支书论断 | [SECRETARY_DIRECTIVES.md](content/01_strategy/SECRETARY_DIRECTIVES.md) | 支部为什么存在、往哪走 |

---

## License

This project is licensed under the [MIT License](LICENSE).

参与开发请先读 [CONTRIBUTING.md](CONTRIBUTING.md)（工程纪律与提交约定）。

---

## 支部成员版章节索引

> 示例组织视角的详细说明（角色分工、阅读路径、内部制度细节、通俗版使用要点）在 [README-members.md](README-members.md)。以下标题为兼容既有文档指向本页历史章节的锚点链接而保留，正文以成员版为准。

### 一、这是什么？ → [README-members.md#一这是什么](README-members.md#一这是什么)
### 二、怎么开始用？ → [README-members.md#二怎么开始用](README-members.md#二怎么开始用)
### 三、我能用它做什么？ → [README-members.md#三我能用它做什么](README-members.md#三我能用它做什么)
### 四、我该看什么？ → [README-members.md#四我该看什么](README-members.md#四我该看什么)
### 五、出问题怎么办？ → [README-members.md#五出问题怎么办](README-members.md#五出问题怎么办)
### 六、设计理念 → [README-members.md#六设计理念](README-members.md#六设计理念)
### 七、系统架构与部署 → [README-members.md#七系统架构与部署](README-members.md#七系统架构与部署)
### 八、迭代路线图 → [README-members.md#八迭代路线图](README-members.md#八迭代路线图)
### 九、复用与二次开发（给其他组织） → [README-members.md#九复用与二次开发给其他组织](README-members.md#九复用与二次开发给其他组织)
