# 页签审计报告

- 生成时间：2026-11-29T19:14:59.751Z
- 耗时：150582 ms
- 服务：http://127.0.0.1:61849
- 数据库形态：memory（:memory: 临时库）
- 页签数：46
- 汇总：P0 0 / P1 0 / P2 0 · exception 0

判据：P0/P1 本轮必改；P2 只进报告。已登记例外（exception）不计违规，但须复核理由是否仍成立。

## 评分卡

| 页签 | blocks | F1 | F2 | F3 | F4 | F5 | F6 | F7 | F8 |
|---|---|---|---|---|---|---|---|---|---|
| 今天 `secretary.today` | 3 | — | — | — | — | — | — | — | — |
| 待办 `secretary.todo` | 4 | — | — | — | — | — | — | — | — |
| 全局概况 `secretary.overview` | 7 | — | — | — | — | — | — | — | — |
| 活动管理 `secretary.calendar` | 3 | — | — | — | — | — | — | — | — |
| 支委会 `secretary.committee-meeting` | 3 | — | — | — | — | — | — | — | — |
| 党小组 `secretary.group-progress` | 2 | — | — | — | — | — | — | — | — |
| 通知发布 `secretary.notification` | 3 | — | — | — | — | — | — | — | — |
| 上报党委 `secretary.report-up` | 4 | — | — | — | — | — | — | — | — |
| 支部分工 `secretary.work-map` | 3 | — | — | — | — | — | — | — | — |
| 意见反馈 `secretary.feedback` | 3 | — | — | — | — | — | — | — | — |
| 今天 `org.today` | 3 | — | — | — | — | — | — | — | — |
| 待办 `org.todo` | 5 | — | — | — | — | — | — | — | — |
| 工作概况 `org.overview` | 6 | — | — | — | — | — | — | — | — |
| 成员名册 `org.roster` | 3 | — | — | — | — | — | — | — | — |
| 人才库 `org.talent` | 4 | — | — | — | — | — | — | — | — |
| 思想汇报 `org.thought-review` | 2 | — | — | — | — | — | — | — | — |
| 专班管理 `org.taskforce` | 4 | — | — | — | — | — | — | — | — |
| 成员流动 `org.member-flow` | 3 | — | — | — | — | — | — | — | — |
| 今天 `prop.today` | 3 | — | — | — | — | — | — | — | — |
| 待办 `prop.todo` | 5 | — | — | — | — | — | — | — | — |
| 工作概况 `prop.overview` | 6 | — | — | — | — | — | — | — | — |
| 项目看板 `prop.kanban` | 5 | — | — | — | — | — | — | — | — |
| 档案归档 `prop.archive` | 4 | — | — | — | — | — | — | — | — |
| 今天 `disc.today` | 3 | — | — | — | — | — | — | — | — |
| 待办 `disc.todo` | 5 | — | — | — | — | — | — | — | — |
| 工作概况 `disc.overview` | 6 | — | — | — | — | — | — | — | — |
| 考勤管理 `disc.attendance` | 6 | — | — | — | — | — | — | — | — |
| 复盘 `disc.review` | 4 | — | — | — | — | — | — | — | — |
| 考察管理 `disc.inspection` | 5 | — | — | — | — | — | — | — | — |
| 今天 `leader.today` | 3 | — | — | — | — | — | — | — | — |
| 待办 `leader.todo` | 5 | — | — | — | — | — | — | — | — |
| 工作概况 `leader.overview` | 6 | — | — | — | — | — | — | — | — |
| 本组活动 `leader.write` | 3 | — | — | — | — | — | — | — | — |
| 考勤管理 `leader.attendance` | 2 | — | — | — | — | — | — | — | — |
| 组员进展 `leader.members` | 4 | — | — | — | — | — | — | — | — |
| 今天 `visitor.today` | 3 | — | — | — | — | — | — | — | — |
| 待办 `visitor.todo` | 5 | — | — | — | — | — | — | — | — |
| 工作概况 `visitor.overview` | 5 | — | — | — | — | — | — | — | — |
| 活动动态 `visitor.activities` | 3 | — | — | — | — | — | — | — | — |
| 项目分工 `visitor.projects` | 3 | — | — | — | — | — | — | — | — |
| 考勤概况 `visitor.attendance` | 4 | — | — | — | — | — | — | — | — |
| 我的成长 `visitor.growth` | 4 | — | — | — | — | — | — | — | — |
| 下发通知 `party-committee.dispatch` | 3 | — | — | — | — | — | — | — | — |
| 院级内容 `party-committee.gov-content` | 4 | — | — | — | — | — | — | — | — |
| 支部上报 `party-committee.review` | 2 | — | — | — | — | — | — | — | — |
| 支部管理 `party-committee.branches` | 2 | — | — | — | — | — | — | — | — |

> `exception` = 已登记例外（不计违规）；`skip` = 无法可靠测量（不假绿）。

## 其他维度

| 页签 | D1 | D2 | D3 |
|---|---|---|---|
| `secretary.today` | pass | — | skip |
| `secretary.todo` | pass | — | skip |
| `secretary.overview` | pass | — | skip |
| `secretary.calendar` | pass | — | skip |
| `secretary.committee-meeting` | pass | — | skip |
| `secretary.group-progress` | pass | pass | skip |
| `secretary.notification` | pass | pass | skip |
| `secretary.report-up` | pass | pass | skip |
| `secretary.work-map` | pass | — | skip |
| `secretary.feedback` | pass | — | skip |
| `org.today` | pass | — | skip |
| `org.todo` | pass | — | skip |
| `org.overview` | pass | — | skip |
| `org.roster` | pass | pass | skip |
| `org.talent` | pass | pass | skip |
| `org.thought-review` | pass | — | skip |
| `org.taskforce` | pass | pass | skip |
| `org.member-flow` | pass | pass | skip |
| `prop.today` | pass | — | skip |
| `prop.todo` | pass | — | skip |
| `prop.overview` | pass | — | skip |
| `prop.kanban` | pass | — | skip |
| `prop.archive` | pass | — | skip |
| `disc.today` | pass | — | skip |
| `disc.todo` | pass | — | skip |
| `disc.overview` | pass | — | skip |
| `disc.attendance` | pass | — | skip |
| `disc.review` | pass | — | skip |
| `disc.inspection` | pass | — | skip |
| `leader.today` | pass | — | skip |
| `leader.todo` | pass | — | skip |
| `leader.overview` | pass | — | skip |
| `leader.write` | pass | pass | skip |
| `leader.attendance` | pass | — | skip |
| `leader.members` | pass | — | skip |
| `visitor.today` | pass | — | skip |
| `visitor.todo` | pass | — | skip |
| `visitor.overview` | pass | — | skip |
| `visitor.activities` | pass | — | skip |
| `visitor.projects` | pass | — | skip |
| `visitor.attendance` | pass | — | skip |
| `visitor.growth` | pass | — | skip |
| `party-committee.dispatch` | pass | — | skip |
| `party-committee.gov-content` | pass | pass | skip |
| `party-committee.review` | pass | pass | skip |
| `party-committee.branches` | pass | pass | skip |

## P0（0）

（无）

## P1（0）

（无）

## P2（0）

（无）

## 例外登记（不计违规）（0）

（无）

## 跳过项（不假绿）（46）

| key | rule | message |
|---|---|---|
| `disc.attendance` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `disc.inspection` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `disc.overview` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `disc.review` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `disc.today` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `disc.todo` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `leader.attendance` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `leader.members` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `leader.overview` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `leader.today` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `leader.todo` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `leader.write` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.member-flow` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.overview` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.roster` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.talent` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.taskforce` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.thought-review` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.today` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `org.todo` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `party-committee.branches` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `party-committee.dispatch` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `party-committee.gov-content` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `party-committee.review` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `prop.archive` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `prop.kanban` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `prop.overview` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `prop.today` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `prop.todo` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.calendar` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.committee-meeting` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.feedback` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.group-progress` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.notification` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.overview` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.report-up` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.today` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.todo` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `secretary.work-map` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `visitor.activities` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `visitor.attendance` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `visitor.growth` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `visitor.overview` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `visitor.projects` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `visitor.today` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |
| `visitor.todo` | D3 | runner 未提供 F8 evidence，D3 不重复导航 |

## 例外清单（>4 块）

| 页签 | 基线块数 | 登记理由 | 本次实测 |
|---|---|---|---|
| `secretary.overview` | 7 | 共享骨架 5 块（页头 / 结论带 / 条线表 / 待我处理 / 我已处理）+ 支书专属「周期归档待审核」「知情查看」两卡 | — |
| `org.todo` | 5 | 页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构） | — |
| `org.overview` | 6 | 共享三层骨架 5 块 + 页内「活动日历」折叠卡（承接原活动日历页签） | — |
| `prop.todo` | 5 | 页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构） | — |
| `prop.overview` | 6 | 共享三层骨架 5 块 + 页内「活动日历」折叠卡 | — |
| `prop.kanban` | 5 | 待启动 / 进行中 / 宣传任务三块主体之外，另有独立的「去档案归档」去向条与页头并列 | — |
| `disc.todo` | 5 | 页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构） | — |
| `disc.overview` | 6 | 共享三层骨架 5 块 + 页内「活动日历」折叠卡 | — |
| `disc.attendance` | 6 | 单一层级视图：分段条（考勤/补课）+ 待确认考勤 + 出勤申诉 + 会议考勤录入 + 考勤数据（矩阵/总表合卡），加页头共 6 块 | — |
| `disc.inspection` | 5 | 督办清单 / 考察申诉 / 考察代录 / 考察总表四张功能卡并列（含页头 5 块） | — |
| `leader.todo` | 5 | 页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构） | — |
| `leader.overview` | 6 | 共享三层骨架 5 块 + 页内「活动日历」折叠卡 | — |
| `visitor.todo` | 5 | 页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构） | — |
| `visitor.overview` | 5 | 无页内折叠卡，但共享骨架本身 5 块（含「我已处理」折叠） | — |
