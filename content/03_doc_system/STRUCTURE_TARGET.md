---
title: "结构目标（ADR）：分层边界、迁移批次与验收判据"
type: architecture_record
role: "[工程师]+[AI]"
last_updated: "2026-12-02"
status: active
related_files: [ARCHITECTURE.md, DOC_MAP.md, .ctx/evidence/2026-11-26/structure-lens-a.md, .ctx/evidence/2026-11-26/structure-lens-b.md, .ctx/evidence/2026-11-26/structure-lens-c.md]
---

# 结构目标（ADR）

> **本文件回答什么**：目标目录树是什么、每个搬迁项去哪个目录、按什么批次做、每批怎么验收与回滚。
> **不回答什么**：为什么改（→ 三份 lens 证据 ＋ `D-942`）；规则条文（→ `ARCHITECTURE` / `CLAUDE.md`）；当前进度（→ `.ctx/ACTIVE_CONTEXT.md`）。
> **谁什么时候读**：`[工程师]+[AI]`；**动任何目录 / 文件位置之前必读**；新会话接手结构工作时先读本文件 ＋ `.ctx/ACTIVE_CONTEXT.md`。

## 一、结论

- 现状结构**总体成立**：五层（core / data / services / components / entries）＋ 能力声明 ＋ 工作流引擎，与 `D-678`（批次 267）定下的分层一致。
- 改造前有 **4 类真问题**：30 个前端文件 ≥800 行；`server/routes` 11,525 行而 `services` 仅 6 件；`components/governance` 混放向导 / 选人 / 面板 / 视图；`docs/src/data` 把适配器、种子、迁移散件与 `mock/` 平铺。
- 目标态（`D-942`）：≥800 行文件 **30 → ≤12**（实际 **12**，含冻结件 2）；`server/routes` **11,525 → ≤6k**（实际 **5,990**）；依赖反向边 **只减不增**（基线见 §五）；目录内不再混职责。

## 二、设计原则（可布尔化，作为守卫判据）

1. **依赖单向**：`entries/components → services → data → core`；`server: routes → services → db/security`。反向 import 即红（存量进只减不增基线）。
2. **一个语义一个出口**：同域可多文件，但对外只暴露一个库文件（`ENGINEERING_ASSESSMENT §3.1`）。
3. **文件上限 800 行**：既有超限文件进基线，只降不增；新文件超限即红；存量只在动到时拆。
4. **目录准入**：一个目录只放同一职责层的东西；混职责即拆子域；目录必须有 README（七字段，`doc-lifecycle-guard`）。
5. **入口三类不变**：`entries/{pages,workspace,tabs}`；**不为搬迁改 IA、不改路由路径、不改响应字段**。

## 三、目标树

### 3.1 `docs/src`

```
data/
  data-adapter.js        ← 保持门面位置（81 个调用方路径不变）
  adapters/              api-adapter · mock-adapter · data-loader · cache-registry · public-portal-client
  seed/                  seed-manifest · seed-drift · workgroup-seed-sync · activity-workgroup-sync · legacy-person-ids
  mock/                  不动
components/governance/
  wizard/                org-setup-wizard
  pickers/               person-picker · person-edit-modal · person-profile-sections · pickers
  panels/                member-change-panel · branch-roster-import-panel · signup-panel · vote-widget · vote-summary-panel
                         · resolution-followup-manager · organizer-transfer · workgroup-member-editor · workgroup-permissions · workforce-duty-card
  views/                 query-view · notice-view · overview-dispatch-bar · handoff-inbox · work-overview · activity-progress · branch-filter
core/domain/             不动（constants 拆分见 §四 S4）
entries/                 不动目录结构；超 800 行的 tab 拆 view/model（§四 S4）
services/                不动 5 域；超 800 行的 todo / issues 拆 query/command（§四 S4）
```

- `data-adapter.js` 留在 `data/` 根：它是唯一门面，**81 个调用方不改路径**；内部改 import 指向 `adapters/`。
- `mock-adapter.js` 属冻结件（`D-678` 禁改）——**只移动、不改内容**；它 import services 的 3 条反向边进基线（§五）。

### 3.2 `server`

```
routes/
  auth · health · iaaa · uploads · public-info · public-portal · setup · system-notices · report
  routes/resources/
    index.js              通用 CRUD 装配（纯装配，逻辑在 services）
    semantic-*.js         semantic-routes 拆片（平铺 resources/：appeals · audit-unread · handoffs · committee · committee-multidomain）
    resource-write-routes.js  写口薄装配（处理器在 services/governance/resource-write-handlers.js）
data/
  store.js · branch-scope.js · snapshot-versions.js · workgroup-access.js · domain-contract.mjs · paths.mjs
security/
  gates/                  gates · approval-gates · write-validation · signup-write-guard
  auth-middleware.mjs · deputy-policy.js · todo-read-policy.mjs · write-policy-matrix.mjs
services/
  core/                   logger · metrics · mailer · mailer-hooks · reporting · health-alerts · file-store · health-service · iaaa · report · upload-policy
  activity/               workgroup-policy · activity-delete-cascade · 活动与考勤口径
  governance/             写口处理器 · 读口投影 · 待办组 · 归档快照
  member/ · committee/ · branch/   按域增量抽取
```

### 3.3 `content`（只做一处）

- `03_doc_system/STRUCTURE_TARGET.md`（本文件）＋ `ARCHITECTURE §五` / `DOC_MAP §五` 同步。
- `04_web_design/data/DATA_MODEL.md`（1567 行）拆分：**延后**（§七）。

## 四、迁移批次（每批一条 commit；不 push）

| 批 | 范围（精确清单） | 文件 / 改签 | 验收 | 回滚 |
|---|---|---|---|---|
| **S1a** | `data/` 10 件移动：adapters 5 件、seed 5 件；`data-adapter` 内部 import 改向 | 约 12 文件 / 30–60 处 | `import-path` ＋ `module-load` ＋ daily ＋ guards；旧路径 grep 0 | revert 本批 |
| **S1b** | `components/governance` 22 件分四子域（wizard 1 / pickers 4 / panels 10 / views 7） | 约 25 文件 / 40–80 处 | 同上 ＋ `component-ratchet` / `style-ratchet` 基线同批改准 | revert 本批 |
| **S2** | 服务端低风险抽取：`workgroup-routes` 30+ 纯判定 → `services/activity/workgroup.js`；`todo-groups::inferDomain` 等 → `services/governance/todo-domain.js`；路由保留调用 | 约 8 文件 | `permission-gate` ＋ `r3-data-permission-regression` ＋ `write-policy-matrix` ＋ daily | revert 本批 |
| **S3** | `semantic-routes`（1533）拆四片；`resources/index`（1952）拆 CRUD / 快照 / 配置；`resources/gates` 归组 4 件 | 约 14 文件 | 同上 ＋ `records-endpoints` ＋ 写口矩阵条数不变（以矩阵文件为准） | revert 本批 |
| **S4** | 超大文件拆分，按域分批（每批 ≤3 文件）：前端 `constants` / `calendar-tab` / `taskforce-tab` / `todo.js` / `data-adapter` / `settings-entry` / `activity-entry` / `archive-tab`；服务端 `semantic` 余项 | 每批 ≤3 文件 | 行为零变化（daily ＋ 对应定向）＋ E4 基线下降 | 逐批 revert |

> **执行进度**：S1a ✅（批次 645）· S1b ✅（批次 646，`components/governance` 分 `wizard/` `pickers/` `panels/` `views/`，22 件；228 ＋ 110 处改签）· S2 ✅（批次 648，服务端纯判定下沉 `services/{activity,governance,member}/`；矩阵 evidence 行号随抽取平移）；S3 ✅（批次 653–664：`semantic-routes` 全量切片 1619→40 纯装配；`resources/index.js` 2021→263 —— 意见反馈 / 支部配置 / 行级读投影 / 快照写穿 / 通用读口 / 通用写口 / 活动删除级联 / 活动能力只读判据八片；`resources/gates/` 归组落地；矩阵 evidence 一律 `::符号`）· S4 ✅（批次 665–672，枚举目标 8/8）：`core/domain/constants.js` 1203→**773**，按域切出 `theme.js` 155 / `accent.js` 232 / `misc.js` 77；批次 666：`entries/tabs/secretary/calendar-tab.js` 2126→**343**，切出 `calendar-tab-write-core/-form/-panel` ＋ `-tail`；批次 667：`entries/tabs/org/taskforce-tab.js` 1943→**474**，切出 `taskforce-tab-core/-drawer/-blocks/-cards/-recruit` 五件；批次 668：`services/governance/todo.js` 1772→**19** 纯出口，切出 `todo-enums` 111 / `todo-core` 528 / `todo-store` 541 / `todo-derivers` 671；批次 669：`entries/tabs/prop/archive-tab.js` 1536→**335**，切出 `archive-tab-core` 112 / `-render` 415 / `-act` 480 / `-photo` 404；批次 670：`entries/pages/settings-entry.js` 1701→**117**，切出 `settings-entry-state` 15 / `-model` 195 / `-core` 150 / `-myws` 289 / `-branch` 517 / `-policy` 748；`entries/pages/activity-entry.js` 1508→**998**（部分拆分，仍 >800 留待续批），切出 `activity-entry-context` 26 / `-widgets` 425 / `-taskforce` 247；批次 671：`entries/pages/activity-entry.js` 998→**800**，切出 `activity-entry-agenda` 95 / `activity-entry-manage` 188；批次 672：`data/data-adapter.js` 1736→**364**，切出 `data-adapter-state` 191 / `-aux` 152 / `-sync` 575 / `-probe` 151（门面再导出不变；`README-server.md` 取证引用与 `doc-line-ref` 同批改准）；批次 674：按**数值目标**续拆近阈值文件——`components/shell/workspace-shell.js` 848→**761**（切出 `workspace-shell-transfer` 85：能力未开放提示 ＋ 页签转移）、`entries/tabs/party-committee/content-tab.js` 837→**730**（切出 `content-tab-docs` 121：院级资料子视图）、`entries/tabs/secretary/group-progress-tab.js` 953→**773**（切出 `group-progress-reports` 146 / `group-progress-ledger-cells` 59）；批次 675：`services/activity/taskforce.js` 804→**762**（切出 `taskforce-storage` 56：记录存取 ＋ 解散判定）、`entries/pages/party-committee-meeting-entry.js` 896→**683**（切出 `party-committee-meeting-sections` 236：提取议程 / 议程与纪要 / 汇总位）；批次 676：`services/activity/activity.js` 867→**760**（切出 `activity-read` 27：活动主读口；`activity-publicity` 103：外出提醒 ＋ 宣传初稿状态与写口，入口再导出保符号面）；批次 677：`services/activity/attendance.js` 1002→**758**（切出 `attendance-store` 40：整表存取；`attendance-appeals` 232：申诉队列与打回，入口再导出保符号面）；批次 678：`services/member/person.js` 937→**700**（切出 `person-overlay` 249：覆盖层合并 / 字段净化 / mock 保存与移除 / 整支部替换，PersonStore 门面与 `liveMembers` 留入口）；批次 679：`components/ui/modal.js` 912→**702**（切出 `modal-form` 217：`openFormModal` 表单浮窗，11 处调用改路径；模态底座与确认类留入口）；批次 680：`services/governance/notice.js` 1131→**755**（切出 `notice-access` 405：受众判定 / 行归一化 / 已读投影 / 发布权 / 详情读权限，入口再导出保符号面）、`server/scripts/audit/endpoint-map.mjs` 907→**51**（数据切 `endpoint-map-base` 111 ＋ `-part-a` 404 / `-part-b` 374 两片，入口按原序合并，键序与 46KB 数据逐字不变）；批次 681：`services/branch/branch.js` 1163→**664**（切出 `branch-policy` 534：支部读口 / 模块与策略启停 / 策略覆盖读写，入口再导出）、`components/record/todo-tab-shell.js` 1214→**716**（切出 `todo-tab-realtime` 553：实时组组合键 / 反馈区 / 催办控制器，入口再导出）；批次 682：`server/routes/resources/workgroup-routes.js` 1279→**670**（切出 `workgroup-policy` 651：写门谓词 / 行读取 / 状态闭包判定，单向依赖）、`components/shell/tab-bar.js` 1135→**781**（切出 `tab-bar-progress` 355：加载骨架 / 失败错误卡 / 路由进度）；批次 683：`data/adapters/api-adapter.js` 1385→**101**（HTTP 底座 `api-adapter-helpers` 304 ＋ 资源分片 `-resources-a` 648 / `-resources-b` 374，入口按原序合并，52 个资源键序不变）；批次 684：`services/governance/issues.js` 1370→**106**（切出 `issues-helpers` 328 / `-notify` 97 / `-store-a` 600 / `-store-b` 308 / `-state` 8，IssueStore 两片按序合并）；批次 685：`components/sections/references.js` 1119→**613**（切出 `references-helpers` 223：工具 / 站点与官方文件静态表、`references-doc-actions` 363：写入 / 修改 / 删除浮窗，6 个动作方法改传组件类 `M`）；**E6 存量余 12 条（docs/src 9 ＋ server 3，含冻结件 2）⇒ 数值目标「30→≤12」达成**，此后按棘轮只减不增，每批 ≤3 文件）。

> **routes ≤6k 收口（批次 686–692）**：`server/routes` **11,525 → 5,990 行**（≤6k 达成），E8 断言固化 5,990（只减不增）。落位：`store` / `branch-scope` / `snapshot-versions` / `workgroup-access` / `paths` → `server/data/`；`gates/*` / `deputy-policy` / `todo-read-policy` / `auth-middleware` → `server/security/`；写口处理器 → `services/governance/resource-write-handlers.js`；health / iaaa / report / member / roster / uploads / committee 通知等纯判定 → `server/services/{core,member,committee,governance}/`。批次 686：P-10 专班状态胶囊改传对象（`D-946`）。

**每批必做（文件移动协议，缺一视为未完成）**：

1. import specifiers（含 `?v=` 戳）；2. 能力表 / 入口装配路径；3. 测试路径与 `readFileSync` 扫描路径；4. 守卫白名单 / 基线（`style-baseline`、`branch-resolve`、E4/E5）；5. `ARCHITECTURE §五` / `DOC_MAP §五` / 目录 README；6. `TIMESTAMPS`；7. `SSOT_REGISTRY`（若涉及事实复述）；8. `NUMBERING_REGISTRY` 流水（若新增编号）。

## 五、新守卫 E6 / E7 / E8（并入 `module-load.test.mjs`，precommit 层；不新起文件）

> 命名：ADR 早稿写 E4/E5，但 `module-load.test.mjs` 已有 E4（真机装配）/ E5（能力表模块），故顺延为 **E6 / E7 / E8**。
> 层级：三者属静态结构守卫，按 `D-859`「daily 只跑结果门禁」留在 `module-load`（precommit 层，precommit / full 覆盖），**不进 daily**；precommit 层无预算常量，故不占 `S14 ⑱` 的 daily / guards 断言额度。

- **E6 文件行数**：`docs/src` / `server` 的 `.js|.mjs` 源文件 ≤800 行（排除 `node_modules`；`server` 另排除 `test` / `.tmp` / `backups` / `.browsers` / `uploads` / `dist`）；存量超限进 `LARGE_FILE_BASELINE`（批次 649 实测 **40 条**，逐条记路径与行数），**只降不增**；新文件超限或超基线即红；拆到 ≤800 须同批删条目。
- **E7 依赖方向**（在 E3「services 不得 import components」之上补三类）：
  - `docs/src/data` 不得 import `services`（批次 649 实测 **23 条**反向边进基线：`mock-adapter.js` 19 / `data-loader.js` 3 / `thought-reports.js` 1；mock-adapter 属冻结桥接件）；
  - `docs/src/core` 除 `boot/bootstrap.js` 外不得 import 上层（services / components / entries / data）——基线 **0**，新增即红；
  - `server/services` 不得 import `server/routes`（批次 649 实测 **2 条**进基线：`health-alerts.js` / `mailer-hooks.js`）。
  - 反向边按「去注释后的 import 规格符」计数（注释里的示例路径不判）；基线只减不增，减少须同批下调。
- **E8 routes 行数预算**：`server/routes` 全部 `.js|.mjs` 行数和 ≤6,000；当前值记 `ROUTES_LINE_BASELINE = 5990`，**只减不增**（增长或下降未同批改基线都判红）。行数口径＝按换行切分并去掉末尾空行（与 `Get-Content` 一致）。

## 六、明确不做 / 延后

| 项 | 决定 | 理由 |
|---|---|---|
| `styles.css`（7002 行）拆分 | **延后**（单列 S5，待你裁定） | 28 个页面直接 link；拆 `@import` 会改加载链与守卫路径，风险大于收益 |
| `README-server.md`（214KB）拆分 | **延后** | 它是后端对接主文档，拆分需重构对外叙事，另批 |
| `04/data/DATA_MODEL.md` 拆域 | **延后** | 数据母本，拆分需同步契约与守卫 |
| `mock-adapter.js` / `about.*` / `styles.css` 内容 | **不改**（只允许移动 mock-adapter） | 冻结件（`D-678`、About 冻结裁定） |
| 改 IA / 页面 / 路由路径 / 响应字段 | **不做** | 结构改造不改产品行为（`H40.4`） |
| 多支部同实例 | **不做** | `D-849` / `D-889` 仍关 |

## 七、证据与覆盖

| lens | 报告 | 主要结论 | 条数 |
|---|---|---|---|
| A 前端边界 | `.ctx/evidence/2026-11-26/structure-lens-a.md` | 四类反向边（data→services 7、core→上层、capabilities↔components、entries→entries 23）；两处入口错位；10 个超大文件混职责 | 16 |
| B 服务端分层 | `.ctx/evidence/2026-11-26/structure-lens-b.md` | 路由五职混合；14 个可抽取纯函数；矩阵 evidence 按 file:line；21 个测试直接 import 路由符号 | 21 |
| C 文档治理 | `.ctx/evidence/2026-11-26/structure-lens-c.md` | 白名单 7 vs 10；结构树多处「磁盘有文档无」；`run-changed` 选择器漏 `doc-lifecycle-guard`（真缺陷）；3 条误判已更正 | 23（确认 11） |

**未覆盖**：运行期动态 import 边、`?v=` 实例分裂、宿主 HTML 内联脚本第二入口、`data/mock` 与 `server/seed.js` 字段对应。

## 八、待支书裁定（3 项）

1. 目标树是否按 §三 执行（前端四处归位 ＋ 服务端 S2/S3 抽取）。
2. `styles.css` / `README-server` / `DATA_MODEL` 三项是否确认延后（建议延后）。
3. 部署验证路线：只用 CI（建议）/ 装 WSL / 云服务器。

## 九、维护触发器

- 任一目录增删或职责变更；任一超大文件拆分；新增 / 修改 E4 / E5 基线；结构批次收尾时同步本文件与 `ARCHITECTURE §五`。
