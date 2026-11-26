---
title: "结构审查 lens B：服务端分层与写门"
type: audit_evidence
role: "[AI]"
date: "2026-11-26"
batch: 643
status: active
---

# 结构审查 lens B —— server

> 只做事实取证，不给方案。被 `content/03_doc_system/STRUCTURE_TARGET.md` 与 `D-942` 引用。
> 结论：路由层同时承担 HTTP / SQL / 业务派生 / 权限 / 留痕五职；下沉的硬阻力是写门矩阵的 `file:line` 证据、21 个直接 import 路由符号的测试，以及 services→routes 的反向环。

| # | 事实 | 证据 | 影响面 |
|---|---|---|---|
| B1 | `resources/index.js` 是五职混合体：17 条路由、约 140 处 prepare/写、301 处 `req.`、业务派生 12 个 | `routes/resources/index.js:346,302,1768,1895` | 1 文件（1952 行） |
| B2 | 通用 CRUD 不做业务留痕，只 bump 集合版本（≥8 处） | `index.js:591,905,1002,1239,1881` | 1 文件 |
| B3 | `semantic-routes.js` 41 条路由、33 处 SQL、6 处 `writePublicationAudit` | `semantic-routes.js:36,732,834,1280,1332` | 1 文件（1533 行） |
| B4 | `workgroup-routes.js` 30+ 导出判定函数，HTTP 只占尾部 | `workgroup-routes.js:71,419,460,721` | 1 文件（1315 行） |
| B5 | `gates.js` 905 行几乎全为门函数；`RESOURCE_WRITE_GATE` 只登记 9 个资源 | `gates.js:29-41,81,432` | 1 文件 |
| B6 | 业务纯函数已在前端 `docs/src/core/domain`（`todo-derive` / `workgroup-members`），routes 只取 DB 同形入参 | `todo-groups.js:45,130`；`workgroup-routes.js:16-18` | 跨端 |
| B7 | 矩阵 163 行 = 29 资源×3 − branches.POST ＋ 77 语义行，资源行由 `RESOURCE_TABLES` 循环生成 | `write-policy-matrix.mjs:685-690`；`resources/store.js:7-42` | 2 文件 |
| B8 | 矩阵按 `method+path` 索引，evidence 写 `file:line` 由守卫核行号——搬文件即证据断链 | `write-policy-matrix.mjs:693-695,75,104,118` | 163 行 |
| B9 | 循环依赖：services 反向 import routes；`routes/resources` import 上层 routes | `services/health-alerts.js:22`；`services/mailer-hooks.js:13`；`index.js:8,1992`；`auth.js:6`；`committee-proposals.js:16`；`semantic-routes.js:1610` | 6 处 |
| B10 | 21 个测试直接 import 路由符号；16 个按路径字符串 / `readFileSync` 扫描 | `account-rename.test.mjs:18`；`workgroup-member-grant-revoke:3`；`periodic-archive-scope:4`；`deputy-policy:22`；`state-enum-guard:50-53`；`roles-sync:59-64` | 37 文件 |
| B11 | `branch-resolve-single-source-guard` 有逐文件 `\|\| DEFAULT_BRANCH` 基线计数 | `branch-resolve-single-source-guard.test.mjs:39-50` | 1 守卫 |
| B12 | 路由声明数、README 取证均按 `routes/**` 文件口径 | `doc-consistency.test.mjs:798`；`README-server.md:137,148,182,207,297-307` | 文档多处 |
| B13 | 审计落点四散：发布留痕、`member.js` 手写 `auth_audit`、`iaaa.js::audit` | `publication-audit.js:34`；`member.js:401-423`；`iaaa.js:73` | 3 处 |
| B14 | `resources` 14 件三分：门/校验 7 · 基础件 3 · 语义写口 4（`branch-scope` 跨两头） | 各文件导出清单 | 14 |

## 可抽取接缝（不碰 req/res，供 S2/S3 用）

| 函数 | 文件:行 | 输入 → 输出 |
|---|---|---|
| `inferDomain` | `todo-groups.js:92` | todo → 域字符串 |
| `grantsRevokedByMembershipRemoval` | `workgroup-routes.js:129` | grants → 撤销列表 |
| `renamePersonRefs` | `member.js:63` | JSON 值 → 改写值 |
| `fullMonthsBetween` | `member.js:88` | 两日期 → 月数 |
| `_ballotModeReject` | `gates.js:160` | voteConfig → 文案 \| null |
| `isAttendanceConfirmOnlyChange` | `workgroup-routes.js:432` | 两行 → bool |
| `_inspectionImmutableKeyDeny` | `gates.js:593` | prev+body → 文案 \| null |
| `projectPublicActivity/Notice/Document` | `public-portal.js:211,223,234` | 行 → 对外投影 |
| `resolveFrozenVoterIds` | `committee.js:362` | db+activity → ids \| error |
| `_snapshotVersionConflicts` | `snapshot-versions.js:94` | db+payload → 冲突[] |
| `resourceRowsForActor` | `branch-scope.js:366` | db+rows+actor → 可见行 |
| `activityWorkgroupUpdate` | `workgroup-routes.js:71` | db+activity → 更新计划 |
| `_assertResourceWrite` | `gates.js:81` | actor+name+method → bool |
| `_activityApprovalGateDeny` | `approval-gates.js:44` | prevRow+body → 文案 \| null |

## 未覆盖
未运行测试（矩阵 ≡ 运行期未复验）；handler 内行数占比为近似；`gates.js` 内联 `requireRole` 未逐条清点；`docs/src/services/*` 与 `server/services/*` 的边界未比；审计计数含注释。

## 证据条数
发现 14 条 ＋ 接缝 14 条（去重后 21 条独立取证）。
