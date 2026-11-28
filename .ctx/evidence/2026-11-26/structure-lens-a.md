---
title: "结构审查 lens A：前端边界与入口可达性"
type: audit_evidence
role: "[AI]"
date: "2026-11-26"
batch: 643
status: active
---

# 结构审查 lens A —— 前端（docs/src）

> 只做事实取证，不给方案。被 `content/03_doc_system/STRUCTURE_TARGET.md` 与 `D-942` 引用。
> 结论：跨层 import 总体呈放射状；四类反向边与两处入口错位不在现有 E3 覆盖内。

| # | 事实 | 证据 | 影响面 |
|---|---|---|---|
| A1 | 跨层 import 分布：entries→services 389 · entries→components 372 · entries→core 292 · components→core 183 · services→core 167 · components→services 138 · services→data 63 · data→core 31 · entries→entries 28 | 全量相对 import 解析（`docs/src/**/*.js`） | 全层 |
| A2 | `services → components` 边为 0（E3 已守住） | `server/test/module-load.test.mjs:153-165` | 0 |
| A3 | `data → services` 反向边 7 条 | `data/adapters/data-loader.js:6,9,12`；`data/adapters/mock-adapter.js:35,46,47`；`data/mock/thought-reports.js:16` | 3 文件 |
| A4 | `core →` 反向边集中在组合根 `bootstrap.js`（components 3 ＋ services 3 ＋ data 2） | `core/boot/bootstrap.js:7-11,15,22-23` | 1 文件 |
| A5 | `capabilities ↔ components` 成环 | `capabilities/activity-calendar.js:8`；`components/shell/workspace-shell.js:48-50` | 2 文件 |
| A6 | `components → workflow`、`services → workflow` 各 1 条 | `components/governance/org-setup-wizard.js:28,30`；`services/activity/decision-tree.js:7` | 2 文件 |
| A7 | `services → data` 63 条 / 40 文件，含服务直读 `data/mock/*` 种子 | `services/branch/branch.js:8-10`；`services/core/accounts.js:18`；`services/member/person.js:35` | 40 文件 |
| A8 | `entries → entries` 28 条 / 23 文件，含跨角色直接引用 | `entries/tabs/org/taskforce-tab.js:43`；`entries/workspace/ws-org-commissioner-entry.js:14` | 23 文件 |
| A9 | `taskforce-entry.js` 无任何 HTML 加载（`taskforce.html` 指向 activity-entry） | `docs/taskforce.html:86`；`components/shell/share-button.js:4` | 1 文件 |
| A10 | `branch-readonly-entry.js` 在 `entries/pages/`，却由工作台页加载 | `docs/workspace/branch-readonly.html:41` | 1 文件 |
| A11 | 12 件 capabilities 与 7 个 workspace 入口非一一对应；`workspace-shell` 只静态加载 3 个 | `capabilities/{components,data-source,sop-scenarios,taskforce}.js`；`workspace-shell.js:48-50` | 12 / 7 |
| A12 | 62 个 tabs 中 12 个不被能力表 import（9 个被其它 tab 私有 import） | `entries/tabs/visitor/growth-tab.js`；`entries/tabs/disc/attendance-tab.js:55,63` | 12 |
| A13 | 最大 10 文件职责混装（各文件内函数作证）：mock-adapter 2879（适配+存储+迁移+种子修复）· calendar-tab 1988（日历+筛选+写表单+范围配置）· taskforce-tab 1833（看板+8 区块+解散）· todo.js 1641（聚合+4 派生+枚举+迁移）· data-adapter 1633（门面+源切换+写穿透+远端探测）· org-setup-wizard 1630（5 步+主题+草稿）· settings-entry 1618 · about-entry 1582 · activity-entry 1455 · archive-tab 1453 | 各文件函数列表 | 10 |
| A14 | `data/` 11 散件分类：适配器 4（data/api/mock/data-loader）· 种子 2（seed-manifest/workgroup-seed-sync）· 迁移 3（legacy-person-ids/seed-drift/activity-workgroup-sync）· 其它 2（cache-registry/public-portal-client） | `data/data-adapter.js`（81 引用）；`data/adapters/api-adapter.js`（24）；`data-loader.js`←`pages/main-entry.js` | 11 |
| A15 | 同概念散落：todo 12 文件 · attendance 9 文件 · person 24 文件 | 文件名清点（todo/attendance/person） | 45 |
| A16 | E3 盲区：只遍历 `services/**`、只匹配 `from '…components/`；查不到 A3/A4/A5/A6/A8 与 `services→data` | `module-load.test.mjs:153-160` | 上述各类 |

## 未覆盖
运行期动态边（`loadTabModule` / `import()`）、HTML 内联 script 第二入口、`?v=` 实例分裂、`data/mock` 与 `server/seed.js` 字段对应。

## 证据条数
16 条（A1–A16）。
