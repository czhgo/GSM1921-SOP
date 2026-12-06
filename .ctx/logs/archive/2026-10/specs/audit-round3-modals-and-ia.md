# audit-round3-modals-and-ia

> 原目录 `2026-10/specs/audit-round3-modals-and-ia/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 第三轮专项审查：浮窗、日历、职责页与筛选 Spec

## Why

支书在真机审阅中提出六个新判例：活动日历右侧检视区可能被「点日期即跳转」架空；浮窗表单是脏乱繁重灾区；组织台「思想汇报」与个人档案重复；「专班管理」页同时装专班工作组与活动工作组，名实不符；「我的处置」视觉混乱；成员名册筛选比下拉更繁。说明前两轮仍未覆盖「承载形态」本身——不是文案多，而是**页面/浮窗/筛选的职责与形态选错**。

## What Changes

1. **活动日历**：核实「点日期跳活动页」与右侧 `#inspector-container` 是否互斥；若跳转已覆盖主路径，则右侧检视区改为「当日清单 + 就地操作」，或删除；不得留一个永远看不到的区块。
2. **浮窗表单专项**：全站 modal/drawer 逐个体检——字段分组、必填/选填、默认值、重复说明、取消/提交位置、长表单滚动、移动端高度；形成浮窗清单与统一体例。
3. **思想汇报去重**：个人档案已集成思想汇报时，组织台 `thought-review` 页要么删除（保留档案入口），要么只留「待初阅队列」且不重复档案内容；给出制度依据。
4. **专班管理名实**：`taskforce` 页现含「专班工作组 / 活动工作组」两视图；按职责拆分为「专班」与「活动工作组」，或改名「工作组」；不得让用户在一个「专班」页里看到活动工作组。
5. **我的处置**：重排为「待我处理（按紧急度）/ 我已处理（折叠）」两段；去掉重复计数与同义说明。
6. **成员名册筛选**：多枚 chip/多行筛选改为「党小组 / 阶段 / 在册状态」三个原生 select（自定义下拉），保留搜索框；移除冗余筛选项。
7. **第三轮平行审查**：前端「脏乱繁」（承载形态 + 浮窗）与「全栈开发」（数据流/权限/一致性）各一路，报告归档；P1 就地修。
8. **学号主键迁移**（延续既有 spec）：p* → 学号/工号，单独 BREAKING 提交。

## Impact

- 页面：`calendar-tab.js`、`components/ui/modal.js`、`org/thought-review-tab.js`、`org/taskforce-tab.js`、`org/overview-tab.js`、`org/roster-tab.js`、`person-entry.js`、`person-profile-sections.js`
- 数据：`docs/src/data/mock/**`、`server/db.js`（v7）、`services/core/auth.js`、`accounts.js`
- 文档：`MODULE_UI_DESIGN.md`（浮窗体例）、`DESIGN_SYSTEM.md`（筛选形态）、`DATA_MODEL.md`（学号主键）
- 测试：`ui-modal-form-guard`、`roster-filter-guard`、`identity-student-id-guard`；现有 modal/roster/calendar 断言同步

## Acceptance

- 日历右侧区不再「永远看不到」；点日期与看清单的路径二选一且说得通。
- 浮窗清单 ≥15 个，统一体例；重复说明/字段分组问题清零或登记。
- 思想汇报只有一个承载面；专班页名实一致。
- 名册筛选为三个下拉 + 搜索，点击成本 ≤ 现有。
- 两轮报告各 ≥20 条，P1 修复；`test:daily` 全绿。
- 学号迁移：全库无 `p*` 人员 id；登录/档案/活动/工作组/待办/考察链路全绿。

## Non-goals

- 不做全站视觉改版；不改制度权限语义；不删除历史审计原文。

---

## tasks

# Tasks

- [x] Task 1: 活动日历承载形态
  - [x] SubTask 1.1 核实「点日期 → 活动页」与右侧 inspector 的实际行为
  - [x] SubTask 1.2 二选一：右侧改「当日清单 + 就地操作」或删除；补真机守卫
- [x] Task 2: 浮窗表单专项
  - [x] SubTask 2.1 盘点全站 modal/drawer（≥15 个）并分级
  - [x] SubTask 2.2 统一体例：标题/分组/必填/默认值/底部动作/滚动
  - [x] SubTask 2.3 删重复说明与「此地无银」注释；新增 `ui-modal-form-guard`
- [x] Task 3: 思想汇报去重
  - [x] SubTask 3.1 对照个人档案与组织台内容，给制度依据
  - [x] SubTask 3.2 删除重复承载面或收窄为「待初阅队列」
- [x] Task 4: 专班管理名实
  - [x] SubTask 4.1 拆分「专班 / 活动工作组」或改名「工作组」
  - [x] SubTask 4.2 同步页签注册、帮助、README、旧 id 别名
- [x] Task 5: 我的处置重排
  - [x] SubTask 5.1 待我处理（紧急度）/ 已处理（折叠）两段
  - [x] SubTask 5.2 去掉重复计数与同义说明
- [x] Task 6: 名册筛选改下拉
  - [x] SubTask 6.1 三个 select（党小组/阶段/在册状态）+ 搜索
  - [x] SubTask 6.2 移除冗余 chip；新增 `roster-filter-guard`
- [x] Task 7: 第三轮平行审查
  - [x] SubTask 7.1 前端「脏乱繁 + 浮窗」报告 ≥20 条
  - [x] SubTask 7.2 全栈开发报告 ≥20 条
  - [x] SubTask 7.3 P1 就地修；P2 按裁定
- [x] Task 8: 学号主键迁移（BREAKING，独立提交）
  - [x] SubTask 8.1 migration v7：p* → 学号/工号，全库引用映射，输出映射率
  - [x] SubTask 8.2 mock/accounts 全量重写；登录旧 id 仅迁移期别名
  - [x] SubTask 8.3 `identity-student-id-guard`；同步测试
  - [x] SubTask 8.4 `npm run test:daily` 全绿

# Dependencies

- Task 2/3/4/5/6 可并行
- Task 7 只读审查与 Task 1–6 并行
- Task 8 独立，最后单独提交

> **回勾依据（2026-10-27 批次 515）**：本文件剩余未勾项经复核均已落地（守卫已存在 / 已提交批次）；逐条依据见 `.ctx/logs/archive/2026-10/specs/SPECS_INDEX.md`。

---

## checklist

# Checklist

## 一、日历
- [x] 点日期与右侧 inspector 不再互斥/架空
- [x] 右侧区有真实用途或已删除
- [x] 真机守卫通过

## 二、浮窗
- [x] 盘点 ≥15 个 modal/drawer
- [x] 统一体例（标题/分组/必填/默认值/动作/滚动）
- [x] 重复说明清零或白名单
- [x] `ui-modal-form-guard` 通过

## 三、思想汇报
- [x] 只有一个承载面（档案或待初阅队列）
- [x] 帮助/README/页签同步

## 四、专班管理
- [x] 名实一致（专班/活动工作组拆分或改名）
- [x] 旧链接别名不白屏

## 五、我的处置
- [x] 待处理/已处理两段
- [x] 无重复计数与同义说明

## 六、名册筛选
- [x] 三个下拉 + 搜索
- [x] 点击成本不升
- [x] `roster-filter-guard` 通过

## 七、第三轮审查
- [x] 前端报告 ≥20 条
- [x] 全栈报告 ≥20 条
- [x] P1 已修

## 八、学号迁移
- [x] 全库无 `p*` 人员 id
- [x] 迁移可重跑、有映射率
- [x] 登录/档案/活动/工作组/待办/考察全绿
- [x] `identity-student-id-guard` 通过
- [x] 单独中文提交

> **回勾依据（2026-10-27 批次 515）**：本文件剩余未勾项经复核均已落地（守卫已存在 / 已提交批次）；逐条依据见 `.ctx/logs/archive/2026-10/specs/SPECS_INDEX.md`。
