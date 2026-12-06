# refine-interface-and-unify-student-id

> 原目录 `2026-10/specs/refine-interface-and-unify-student-id/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 界面细化 × 两轮平行审查 × 学号唯一 id Spec

## Why

支书在真机审阅中直接看到五类问题：下拉控件没有完全跟随「外观」设置；首页与档案页存在「此地无银三百两」的冗余说明；字少且不可改的信息仍占大块版面；字段名不可理解；档案编号仍是内部 `p` 编号。说明前几轮 parallel agent 审查不够细。本轮要把「繁」的判定标准落到**冗余注释**上，并把数据生命周期（空值字段、硬编码、mock 漂移）纳入常设审查。

## What Changes

### 1. 五处直接修复

- 首页删除 `<p id="dashboard-hero-subtitle">组织生活与工作台账</p>`。
- `person.html`「组织事实」压成一行小标签 + 两列事实；去掉独立 `h2` 与解释性长句。
- `dt`「进入当前阶段」→「阶段起始日」；删除「系统随阶段变更落档，本页只读」。
- 删除「仅新增时采集」「同时是登录账号」一类**无动作、只解释内部口径**的冗余小字。
- 档案编号统一用**学号**；界面不再出现 `p*` 内部 id。

### 2. 下拉控件完整实现「外观」

`components/ui/custom-select.js` + `styles.css`：菜单项、分组标题、搜索框、空态必须随 `html.font-size-large` 放大；暗色主题用既有变量；选中态用主题色。补守卫。

### 3. 第一轮：前端「脏乱繁」平行审查（重点：冗余注释）

- 全站扫描「此地无银三百两」文案：只解释内部规则、不提供动作、不改变决策的小字/副标题/括注。
- 判据：**删掉后用户仍能完成动作 ⇒ 删**；需要保留的改成可执行提示（按钮/短标签）。
- 同屏卡片数、首屏信息密度、标题层级一并复核。
- 产出 `.ctx/logs/archive/2026-10/UI_REDUNDANCY_AUDIT.md`（结论进正式文档，原文归档）。

### 4. 第二轮：数据生命周期平行审查

- 所有「无信息字段」：是否显示 `—`、是否有**改写入口**；无入口的只读展示必须说明来源或不再占位。
- 所有与工作流相关的**硬编码**：状态、计数、日期、人数、进度、支部 id；能派生的一律改为计算。
- mock 数据与当前代码同步：枚举、`workgroupId`、已撤页签、种子人数与账号。
- 产出 `.ctx/logs/archive/2026-10/DATA_LIFECYCLE_AUDIT.md`。

### 5. 学号唯一 id（**BREAKING**，Phase 2）

- `users.id` 一律改为学号；教工/党委用**工号**；不再生成 `p*`。
- 迁移 v6：按 `users.studentId` 把全库人员引用（活动 organizer、工作组成员、待办、考勤、考察、评分、通知受众、授权、分组等）从 `p*` 映射为学号，再改 `users.id`；无法映射者列清单并阻断，不静默丢。
- mock 全量重写为学号；`accounts.js` 的 `personId` 改学号；登录支持旧 `p*` 仅作迁移期别名（一次告警，不落库）。
- 界面、链接、导出、通知一律用学号；内部日志可留旧 id 仅作迁移证据。
- 守卫：全库不得再新增 `p*` 人员 id；人员引用必须能在 `users.id` 找到。

## Impact

- 前端：`docs/index.html`、`person-entry.js`、`custom-select.js`、`styles.css`、`person-profile-sections.js`、各台概览/档案相关 tab。
- 数据：`docs/src/data/mock/**`、`server/seed.js`、`server/db.js`（migration v6）、`docs/src/services/core/auth.js`、`docs/src/data/api-adapter.js`。
- 文档：`DESIGN_SYSTEM.md`（冗余注释判据）、`DATA_MODEL.md`（id 口径）、`OPERATIONS_GUIDE`/`DATA_CONSISTENCY_CHECKLIST`（审查常设化）。
- 测试：新增 `ui-redundancy-guard` / `data-lifecycle-guard` / `identity-student-id-guard`；现有大量 `p*` 断言同步。

## Acceptance

- 五处直接修复真机可见；下拉在「大字号 / 暗色 / 主题色」三态下与输入框同档。
- 两轮审查各 ≥20 条发现，按「删 / 改 / 立项」处置；冗余注释清单归零或进入白名单。
- 无入口的空值字段不再以「未填写」占位；硬编码计数改为派生。
- Phase 2：全库无 `p*` 人员 id；登录、档案、活动、工作组、待办、考察链路全绿；迁移可重跑且有映射率读数。
- `npm run test:daily` 全绿；版本戳前进；中文提交。

## Non-goals

- 不做视觉改版；不改业务流程与权限语义。
- 不删除历史日志；审计原文进 archive。
- 不在 Phase 1 混入 Phase 2 的主键迁移提交。

---

## tasks

# Tasks

- [x] Task 1: 五处直接修复
  - [x] SubTask 1.1 删除首页 `dashboard-hero-subtitle`
  - [x] SubTask 1.2 「组织事实」压成一行小标签 + 两列事实，去掉独立 h2 与解释长句
  - [x] SubTask 1.3 `dt` 改「阶段起始日」，删除只读说明
  - [x] SubTask 1.4 删除「仅新增时采集」「同时是登录账号」等冗余小字
  - [x] SubTask 1.5 档案页编号一律显示学号，不显示 `p*`；空值统一 `—`

- [x] Task 2: 下拉控件完整实现「外观」
  - [x] SubTask 2.1 `.cs-option` / `.cs-group-label` / 搜索框 / 空态随 `html.font-size-large` 放大
  - [x] SubTask 2.2 暗色与选中态走既有变量；与 `input-flat` 同档
  - [x] SubTask 2.3 新增 `ui-select-appearance-guard`

- [x] Task 3: 第一轮前端「脏乱繁」平行审查（冗余注释为重点）
  - [x] SubTask 3.1 扫描并分级「只解释内部口径、不提供动作」的文案
  - [x] SubTask 3.2 产出 `UI_REDUNDANCY_AUDIT.md`（原文归档）
  - [x] SubTask 3.3 按「删 / 改 / 立项」处置高置信项
  - [x] SubTask 3.4 把判据写进 `DESIGN_SYSTEM.md`，新增 `ui-redundancy-guard`

- [x] Task 4: 第二轮数据生命周期平行审查
  - [x] SubTask 4.1 空值字段清单 + 是否可写
  - [x] SubTask 4.2 工作流硬编码清单（状态/计数/日期/人数/进度）
  - [x] SubTask 4.3 mock 与代码漂移清单（枚举 / workgroupId / 已撤页签 / 种子）
  - [x] SubTask 4.4 产出 `DATA_LIFECYCLE_AUDIT.md`；高置信项就地修
  - [x] SubTask 4.5 新增 `data-lifecycle-guard`

- [x] Task 5: 验证与提交（Phase 1）
  - [x] SubTask 5.1 `npm run test:daily` 全绿
  - [x] SubTask 5.2 版本戳 bump + 执行日志
  - [x] SubTask 5.3 中文提交：`批次 NNN：界面细化与两轮审查`

- [x] Task 6: 学号唯一 id（**BREAKING**，Phase 2）
  - [x] SubTask 6.1 迁移 v6：p* → 学号/工号，全库人员引用映射，输出映射率
  - [x] SubTask 6.2 mock 与 accounts 全量重写；登录旧 id 仅作迁移期别名
  - [x] SubTask 6.3 界面/链接/导出不再出现 `p*`
  - [x] SubTask 6.4 新增 `identity-student-id-guard`；同步 `p*` 断言
  - [x] SubTask 6.5 `npm run test:daily` 全绿 + 中文提交

# Task Dependencies

- Task 3 / Task 4 可并行（两轮审查）
- Task 3.3 / 4.4 的高置信修复依赖审查结果
- Task 5 依赖 Task 1–4
- Task 6 独立于 Phase 1，必须单独提交

> **回勾依据（2026-10-27 批次 515）**：本文件剩余未勾项经复核均已落地（守卫已存在 / 已提交批次）；逐条依据见 `.ctx/logs/archive/2026-10/specs/SPECS_INDEX.md`。

---

## checklist

# Checklist

## 一、五处直接修复

- [x] 首页无 `dashboard-hero-subtitle`
- [x] 「组织事实」为一行小标签 + 两列事实，无独立 h2 / 解释长句
- [x] `dt` 为「阶段起始日」，无只读说明
- [x] 「仅新增时采集」「同时是登录账号」等冗余小字已删
- [x] 档案编号显示学号；界面无 `p*`

## 二、下拉外观

- [x] 大字号下菜单项 / 分组标题 / 搜索框 / 空态同步放大
- [x] 暗色与选中态正确
- [x] `ui-select-appearance-guard` 通过

## 三、第一轮前端审查

- [x] 审查报告 ≥20 条，含文件:行号与判据
- [x] 高置信冗余注释已删或改动作
- [x] 判据进 `DESIGN_SYSTEM.md`
- [x] `ui-redundancy-guard` 通过

## 四、第二轮数据生命周期

- [x] 空值字段清单完成，无入口字段不再占位
- [x] 工作流硬编码改为派生
- [x] mock 与代码同步
- [x] `data-lifecycle-guard` 通过

## 五、Phase 1 验证

- [x] `npm run test:daily` 全绿
- [x] 版本戳与执行日志更新
- [x] 中文提交

## 六、Phase 2 学号唯一 id（BREAKING）

- [x] 全库无 `p*` 人员 id
- [x] 迁移可重跑、有映射率
- [x] 登录 / 档案 / 活动 / 工作组 / 待办 / 考察链路全绿
- [x] `identity-student-id-guard` 通过
- [x] 单独中文提交

> **回勾依据（2026-10-27 批次 515）**：本文件剩余未勾项经复核均已落地（守卫已存在 / 已提交批次）；逐条依据见 `.ctx/logs/archive/2026-10/specs/SPECS_INDEX.md`。
