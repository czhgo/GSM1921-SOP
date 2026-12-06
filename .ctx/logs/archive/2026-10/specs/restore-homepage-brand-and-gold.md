# restore-homepage-brand-and-gold

> 原目录 `2026-10/specs/restore-homepage-brand-and-gold/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 首页抬头、按钮体例与金色回归修复 Spec

## Why

支书实机审查发现三处视觉回归，并质疑党委台支部数据存在计算盲区：

1. **首页组织名与图像消失**：批次 480（`661928088`）以「顶栏 H1 已有品牌」为由，删除了首页的党徽 + 组织名 H2。支书明确要求首页必须保留「抬头式」品牌块。
2. **按钮变丑、半透明底色消失**：批次 477 把按钮收成四类，批次 478 又把主 CTA 改为 `--app-accent-strong`（58% 主题色 + 黑）。在默认金色下，主 CTA 被压成深棕色，半透明主题底的高频动作也退成白底描边。
3. **金色变成深棕色**：批次 462-466（`5da2d0d72`）把默认主题色定为 `#A16207`（amber-700），这是琥珀/深棕，不是党徽金。支书不能接受。
4. **党委台支部数据**：实测 `支部管理` 已显示「50 人 / 21 人」，API summary 还含活动 35 / 专班 8 / 通知 14；`查看该支部` 已能进入完整名册。**没有计算盲区**，缺的是摘要可见性与行内名册。

本 spec 只修这四处回归，不重开 Round 3/4 全量审查。

## What Changes

- **首页抬头恢复**：恢复党徽 48px + 动态支部名（`getHeaderTitle`，不写死示例支部名）+ 一行副标题；位置在统计卡上方。
- **金色改回真金**：默认金 `#F5C518`（支书圈定现代金）；金色实底按钮改深色字，非金色角色仍白字；半透明底仍走主题色。
- **按钮体例恢复**：`.btn-accent-soft` 恢复为「次主操作 / 高频行内动作」的统一外观（主题色透明底 + 主题色描边 + 可读深字）；`.btn-outline` 只留取消 / 中性 / 低频。
- **党委台支部管理**：补「活动 / 专班 / 通知」三列摘要；每行可展开本支部名册（行内，不跳转）；保留「查看该支部」完整只读页。
- **回归守卫**：首页抬头、金色令牌与按钮前景对、支部摘要三列与行内名册各加静态/真机守卫。
- **Round 3 + Round 4 合并审查**：按支书「两轮合为 1 轮」的要求，六个 lens 一次进场、一份报告、一次 frontier；R3 / R4 的输入清单在 Part B 逐条列明。
- **分批修复**：Part A 回归修复先落；Part B 审计后按「低风险高价值 → 结构性改造」分两批修复。

## Impact

- 受影响页面：首页、7 个工作台（按钮体例）、党委台「支部管理」。
- 受影响代码：`docs/index.html`、`docs/src/entries/pages/main-entry.js`、`docs/src/styles.css`、`docs/src/core/domain/constants.js`、`docs/src/core/boot/theme.js`、`docs/src/core/boot/bootstrap.js`、`docs/src/entries/pages/settings-entry.js`、`docs/src/components/governance/org-setup-wizard.js`、`docs/src/entries/tabs/party-committee/branches-tab.js`、`server/routes/resources/branch-scope.js`（只读 summary 已足，预计不改）。
- Part B 受影响面：7 个工作台、关键公共页、共享组件、数据/API 读口；只读审查，修复按审计结果分批。
- 不受影响：后端权限链、数据模型；党委台只读边界不变。

## ADDED Requirements

### Requirement: 首页抬头式品牌块

首页 SHALL 在统计卡上方展示品牌块：

1. 党徽图像（`assets/images/party_emblem.png`，48×48，`alt="党徽"`）。
2. 组织名标题读取 `getHeaderTitle`：登录时按本人支部；未登录按支部显示名；**不得写死示例支部名**。
3. 一行副标题「党支部工作台」。
4. 顶栏 H1 保留；首页品牌块与顶栏不互斥。

#### Scenario: 已登录支书打开首页

- **WHEN** 支书打开 `index.html`
- **THEN** 统计卡上方出现党徽与本支部名称
- **THEN** 未登录打开时显示支部显示名，不出现「示例组织」硬编码

### Requirement: 金色与按钮前景对

系统 SHALL 用真金而不是深棕：

1. 默认主题金改为 `#F5C518`；默认背景/描边用同色相透明度。
2. 金色实底按钮（`.btn-accent`）使用本色金底 + 深色字（`#1F2937`），不再用白字或 58% 压深。
3. 非金色角色（红/绿/蓝等）继续用压深实底 + 白字。
4. `.btn-accent-soft` 的深字由同一前景对决定：亮色主题用深中性字，暗色主题用主题色深字。
5. 新增 `--app-accent-ink` / `--app-accent-text` 令牌，注入点与 `--app-accent` 三件套同源。

#### Scenario: 默认金主题

- **WHEN** 用户未设置个人主题色
- **THEN** 主 CTA 是金底深字，不是深棕底白字
- **THEN** 次主操作是半透明金底 + 深字，不是白底描边

### Requirement: 按钮体例恢复

系统 SHALL 恢复「半透明主题底」的高频动作体例：

1. `.btn-accent-soft` = 主题色透明底 + 主题色描边 + 可读深字；用于次主操作与高频行内动作。
2. `.btn-outline` = 白底中性描边；只用于取消 / 中性 / 低频动作。
3. `.btn-accent` 仍是每屏最多 1 个主操作。
4. 不撤销四类收口；只恢复外观与使用映射，不新增第五族。

#### Scenario: 工作台行内动作

- **WHEN** 用户看到「改派 / 补选 / 排入表决 / 确认生效」等高频动作
- **THEN** 按钮有主题色半透明底，不再一律白底

### Requirement: 党委台支部摘要与行内名册

党委台「支部管理」SHALL 同时提供摘要与名册：

1. 在现有「成员 / 在册党员」之外，补「活动 / 专班 / 通知」三列；数值取 API `summary` 的 `activityCount`、`taskforceCount`、`noticeCount`，运行中数量可并列展示。
2. 每行提供「名册」展开键；展开后在本行下方显示该支部成员（姓名 / 党小组 / 发展阶段 / 档案入口），数据取 `PersonStore.getMembers()` 按 `branchId` 过滤。
3. 保留「查看该支部」完整只读页入口。
4. summary 缺失时显示「—」，不得显示 0 冒充真实数据。

#### Scenario: 党委组织员查看本科生党支部

- **WHEN** 打开「支部管理」
- **THEN** 行内可见 50 人 / 21 人 / 35 场活动 / 8 个专班 / 14 条通知
- **THEN** 点「名册」可就地看到 50 名成员，不必先跳转

## MODIFIED Requirements

### Requirement: 首页标题层级

批次 480 的「首页删除重复组织名 H2」被撤销：首页保留品牌 H2；区块标题仍用 H2，品牌块与区块的层级通过字号/间距区分，不靠删除品牌。

## REMOVED Requirements

无。

## Acceptance

- 首页统计卡上方可见党徽 + 动态支部名 + 副标题；未登录不出现硬编码示例名。
- 默认金为 `#F5C518`；主 CTA 金底深字；非金角色仍白字。
- `.btn-accent-soft` 在高频动作处恢复半透明主题底；`.btn-outline` 只留中性/取消。
- 党委台「支部管理」显示活动/专班/通知摘要；行内名册可展开 50 人；`查看该支部` 保留。
- 新增守卫与真机复核通过；版本戳 bump；TIMESTAMPS / 执行日志更新。
- Part B：六个 lens 独立、R3/R4 输入清单逐条有结论、一次 frontier、两批修复有守卫与真机复核。
- 不启动 Round 3/4 之外的额外轮次；不撤销四类按钮体系。

## Non-goals

- 不重写 68 页签；Part B 按审计优先级分批修，不做一次性重写。
- 不改后端权限链、数据模型、党委台只读边界。
- 不把全站按钮回退到旧八族；不恢复 `.btn-ghost` 作为动作按钮。
- 不改首页信息架构（通知 / 活动 / 工作组 / 风采的顺序不动）。
- Part B 不以「审完即重写」为目标：先出报告与修复清单，再按两批落地。

## Part B：Round 3 + Round 4 合并审查与修复

### 为什么合并

支书裁定「如果条件允许，可以两轮合为 1 轮」。Round 3 剩余项以布局 / 交互 / 文案为主，Round 4 剩余项以表单标签 / 数据结构为主；两者共享同一份页面清单与真机证据，拆两批会重复进场。本 spec 把 R3 / R4 合成一次审查、一份报告、一份修复清单。

### 审查 lens

| 轨道 | lens | 关注 |
|---|---|---|
| Round 3 | `frontend-design` / `design-with-taste` / `uicraft` | 功能完整性、视觉主张、手感与动效 |
| Round 4 | `fullstack-developer` / `domain-modeling` / `backend-architect` | 前端呈现、服务端写口、数据模型与权限链 |

- 六个子代理各自只加载一个 skill、不互读报告。
- 共享同一份页面清单：7 个工作台 + 关键公共页 + 数据/API 读口。
- 输出：`.ctx/AUDIT_ROUND3_4_COMBINED.md`（六路结果 + 共识 / 分歧 / 待裁定 + 归属）+ 修复 tasks。
- 停线：先出审计报告与修复清单，再按优先级分批实施；不一次性重写 68 页签。

### R3 输入清单（Round 2 归属）

L-A01 / A02 / A04 / A05 / A06 / A07 / A10 / A11 / A12；L-B01 / B04 / B07 / B08 / B10 / B12；L-C02 / C03 / C04 / C05 / C06 / C07 / C08 / C09。

### R4 输入清单（Round 2 归属）

L-A03 / A08；L-B02；L-C11。

### R4 额外范围

- 只读审查服务端写口 / 权限链 / 数据模型，不在本批改后端。
- 重点：表单 label 体系、宽表卡式化、错误文案按状态码分流、日历键盘可达、看板 / 专班卡语义化、通知下拉嵌套、重绘后焦点恢复。

### 合并审查的裁定纪律

1. 六路汇总后只开**一次** frontier，所有待裁定集中问。
2. 未回答项保持「待裁定」，不写成默认值。
3. 修复清单只收已裁定项；未裁定项留在审计报告。
4. 修复按「低风险高价值 → 结构性改造」分两批，避免一次性重写。

## 七、frontier 裁定（2026-10-19）

| 决策点 | 支书选择 | 落地范围 |
|---|---|---|
| R4 后端安全四项 | **本批授权修** | snapshot 写门、branchId null、users.patch 字段白名单、思想汇报读口；前端写路径同步改道，补越权测试 |
| 结构性前端 | **待办 + 日历 + 专班卡 + 页头/外壳统一**；并强调「该落盘的一定要落盘清楚」 | 待办窄屏详情、日历键盘、专班卡键盘、六台 page-frame 统一 |
| 表单 label/必填 | **openFormModal + 四个重点表单** | openFormModal + 写活动 / 成员流入库 / 工作分工 / 复盘批注 |
| 金色文字/焦点 | **全面压深** | 填充/描边保留 #F5C518；文字/chip/链接/焦点统一 `--app-accent-text`；守卫禁止裸 `--app-accent` 作 color/outline |

### 7.1 批次落盘

- **batch 1（低风险高价值）**：R3-D01、R4-F01、R3-U01、R3-F02、R3-U03、R3-U07、R3-U08、R3-D05、R3-F09、R3-F10、R4-F07、R4-D07。
- **batch 2A（后端安全）**：R4-B01、B02、B03、B04、F02、F03、F04。
- **batch 2B（表单/错误/金色文字）**：R4-F05、B06、D08、F09、B05、B08、R3-D01（文字/焦点）、R3-F07。
- **batch 2C（结构性前端）**：R3-F01/D04 待办窄屏、R3-F03/B01 日历键盘、R3-F04/B04 专班卡键盘、R3-D03/F08 页头/外壳统一、R3-D06 浮窗退出、R3-D07 活动详情对话框。
- **转后续**：R4-D02/D03/D04/D05 数据模型裁定、R4-F06/B09 宽表卡式化、R4-B07 mock 支部过滤。

### 7.2 上下文丢失防线

- 本表、`tasks.md` Part B、`.ctx/AUDIT_ROUND3_4_COMBINED.md` 三处同源；任何一批未完成，都能从这三处恢复「做到哪、还剩什么、文件边界」。
- 每批完成后立即勾选 `tasks.md` / `checklist.md`，并写执行日志；不把进度只留在会话上下文。
- 临时脚本一律 `.tmp`，用完删除；证据落 `.ctx/evidence/2026-10-19/`。



## Acceptance（Part B）

- `.ctx/AUDIT_ROUND3_4_COMBINED.md` 落盘，六个 lens 独立，R3/R4 输入清单每条有结论与归属。
- 合并后只开一次 frontier；待裁定项不进入修复清单。
- 修复按两批推进；每批有守卫与真机复核。
- 不一次性重写 68 页签；后端只做已授权的授权/写门修复，不改数据模型。

---

## tasks

# Tasks

## Part A：四处回归修复

- [x] Task 1: 回归归因与基线确认
  - [x] SubTask 1.1 确认首页抬头被批次 480（`661928088`）删除：党徽 + 组织名 H2
  - [x] SubTask 1.2 确认默认金被批次 462-466（`5da2d0d72`）改为 `#A16207`；主 CTA 被批次 478 改为 58% 压深
  - [x] SubTask 1.3 确认党委台支部数据已同步：`支部管理` 实测 50 人 / 21 人；API summary 含 35 活动 / 8 专班 / 14 通知；无计算盲区
  - [x] SubTask 1.4 记录三处分歧到 `.ctx/AUDIT_ROUND2_MINIMUM_THREE_COSTS.md` 或执行日志

- [x] Task 2: 首页抬头式品牌块
  - [x] SubTask 2.1 `docs/index.html` 在统计卡上方恢复党徽 48px + `#dashboard-hero-title` + 副标题
  - [x] SubTask 2.2 `main-entry.js` 引入 `getHeaderTitle`，按登录态写动态支部名；不写死示例支部名
  - [x] SubTask 2.3 新增 `ui-home-hero` 守卫（存在党徽 / 动态标题 / 无硬编码支部名），登记 `test:daily`

- [x] Task 3: 金色与按钮前景对
  - [x] SubTask 3.1 默认金改为 `#F5C518`（styles.css 三件套 + constants.js participant 色）
  - [x] SubTask 3.2 新增 `accentButtonColors(hex)`：亮色返回本色底 + `#1F2937` 深字；暗色返回 58% 压深底 + 白字
  - [x] SubTask 3.3 在 `theme.js` / `bootstrap.js` / `settings-entry.js` / `org-setup-wizard.js` 注入 `--app-accent-strong` / `--app-accent-ink` / `--app-accent-text`
  - [x] SubTask 3.4 `.btn-accent` 用 `--app-accent-strong` 底 + `--app-accent-ink` 字；`.btn-accent-soft` 用 `--app-accent-text`
  - [x] SubTask 3.5 新增金色/前景对守卫（金 `#F5C518`、金底深字、非金色白字），登记 `test:daily`

- [x] Task 4: 半透明按钮体例恢复
  - [x] SubTask 4.1 审计最近批次把 `btn-accent-soft` 改成 `btn-outline` 的高频动作调用点
  - [x] SubTask 4.2 恢复「次主操作 / 高频行内动作」为 `btn-accent-soft`；取消 / 中性 / 低频保留 `btn-outline`
  - [x] SubTask 4.3 不撤销四类按钮体系，不恢复 `.btn-ghost` 作为动作按钮
  - [x] SubTask 4.4 更新按钮守卫基线（只降不升），登记改动点

- [x] Task 5: 党委台支部摘要与行内名册
  - [x] SubTask 5.1 `branches-tab.js` 补「活动 / 专班 / 通知」三列（summary 缺失显示「—」）
  - [x] SubTask 5.2 每行加「名册」展开键：行内显示成员（姓名 / 党小组 / 发展阶段 / 档案入口），按 `branchId` 过滤
  - [x] SubTask 5.3 保留「查看该支部」完整只读页入口
  - [x] SubTask 5.4 新增 `party-branch-directory` 守卫（三列 + 名册展开 + summary 字段）
  - [x] SubTask 5.5 真机 e2e：登录党委组织员，断言 50/21/35/8/14 与行内 50 人名册

- [x] Task 6: Part A 验证与提交
  - [x] SubTask 6.1 静态 / 守卫组全绿；a11y 树断言不回归
  - [x] SubTask 6.2 首页 1440 / 390 真机截图；金色与按钮视觉复核
  - [x] SubTask 6.3 版本戳 bump；TIMESTAMPS / 执行日志更新
  - [x] SubTask 6.4 提交正文含 Why / What / Verification / Boundaries
  - [x] SubTask 6.5 临时脚本与证据按退出纪律处置

## Part B：Round 3 + Round 4 合并审查与修复

- [x] Task 7: Round 3 三 lens 审查
  - [x] SubTask 7.1 启动三个子代理，分别只加载 `frontend-design` / `design-with-taste` / `uicraft`
  - [x] SubTask 7.2 每个代理只拿统一页面清单与输出 schema，不读其他代理报告
  - [x] SubTask 7.3 覆盖 R3 输入清单：L-A01/A02/A04/A05/A06/A07/A10/A11/A12、L-B01/B04/B07/B08/B10/B12、L-C02/C03/C04/C05/C06/C07/C08/C09
  - [x] SubTask 7.4 三路输出现象 / 证据 / 影响 / 建议 / 严重度 / 冲突

- [x] Task 8: Round 4 三 lens 审查
  - [x] SubTask 8.1 启动三个子代理，分别只加载 `fullstack-developer` / `domain-modeling` / `backend-architect`
  - [x] SubTask 8.2 每个代理只拿统一数据/API 清单与输出 schema，不读其他代理报告
  - [x] SubTask 8.3 覆盖 R4 输入清单：L-A03/A08、L-B02、L-C11；只读审查写口 / 权限链 / 数据模型
  - [x] SubTask 8.4 三路输出现象 / 证据 / 影响 / 建议 / 严重度 / 冲突

- [x] Task 9: 合并报告与一次 frontier
  - [x] SubTask 9.1 新增 `.ctx/AUDIT_ROUND3_4_COMBINED.md`：六路结果 + 共识 / 分歧 / 待裁定
  - [x] SubTask 9.2 逐条核对 R3/R4 输入清单，无静默丢项
  - [x] SubTask 9.3 只开一次 frontier，待裁定集中问；每批最多 4 题
  - [x] SubTask 9.4 未回答项保持「待裁定」，不写成默认值

- [x] Task 10: 修复 batch 1（低风险高价值）
  - [x] SubTask 10.1 R3-D01 金色文字/焦点环统一 `--app-accent-text`，加「禁止裸 accent 作 color/outline」守卫
  - [x] SubTask 10.2 R4-F01 `openFormModal` / `openModal` 全量转义（title/label/placeholder/value/option）
  - [x] SubTask 10.3 R3-U01 组织台「发布招募」移出 `.ws-tab-scroll` 到固定右格
  - [x] SubTask 10.4 R3-F02 通知条目拆嵌套动作 + 铃铛 `aria-label` 带未读数
  - [x] SubTask 10.5 R3-U03 + R3-D05 页签渲染失败错误卡/重试；激活页签 `scrollIntoView`
  - [x] SubTask 10.6 R3-U07 材料页四类清单恒显示 + 步骤条单调
  - [x] SubTask 10.7 R3-U08 「今天」聚合错误态不冒充空态
  - [x] SubTask 10.8 R3-F09 组长台卡点前置
  - [x] SubTask 10.9 R3-F10 成员台活动行动作换行/收纳
  - [x] SubTask 10.10 R4-F07 日历空态 `#cal-main-empty` + 图例 `#legend-items` 槽位
  - [x] SubTask 10.11 R4-D07 DATA_MODEL 持久化字段 35→41 / personId / 状态枚举校准
  - [x] SubTask 10.12 batch 1 回归与守卫

- [x] Task 11: 修复 batch 2A（后端安全，已授权）
  - [x] SubTask 11.1 R4-B01/F02 快照写穿口按资源复算角色门；前端写入路径同步改道
  - [x] SubTask 11.2 R4-B02 `branchId:null` 与历史缺字段分离；未归属账号不得读写 br-b1
  - [x] SubTask 11.3 R4-B03 `users.patch` 字段白名单 + 目标支部等值；拒绝夹带 branchId/transferOut
  - [x] SubTask 11.4 R4-B04 思想汇报读口按 canReadThoughtReport 过滤
  - [x] SubTask 11.5 R4-F03 通知组织者写口两端口径同源
  - [x] SubTask 11.6 R4-F04 考察/考勤/待办读口按 visibility 行级投影
  - [x] SubTask 11.7 越权测试：普通成员伪造考勤/通知/思想汇报/成员字段均 403
  - [x] SubTask 11.8 不改数据模型；回归 mock-api-parity / auth / permission-gate

- [x] Task 12: 修复 batch 2B（表单 / 错误 / 金色文字）
  - [x] SubTask 12.1 R4-F05/B06/D08 `openFormModal` 接入 `form-field.js`：id/for/aria-required/aria-invalid/错误行
  - [x] SubTask 12.2 四个重点表单接入：写活动、成员流入库、工作分工、复盘批注
  - [x] SubTask 12.3 R4-F09/B05/B08 新增 `describeWriteError`：401/403/404/409/428/5xx 分流；界面不显示 HTTP 数字
  - [x] SubTask 12.4 R3-F07 nudge 动词化（写入/催办/赋权/上传）+ 表单按钮具体化
  - [x] SubTask 12.5 a11y 树断言补充 label/required/错误行
  - [x] SubTask 12.6 batch 2B 回归与守卫

- [x] Task 13: 修复 batch 2C（结构性前端）
  - [x] SubTask 13.1 R3-F01/D04 待办窄屏选中即详情（行内展开/抽屉 + 焦点恢复）
  - [x] SubTask 13.2 R3-F03/B01 日历活动条目/日期格键盘可达
  - [x] SubTask 13.3 R3-F04/B04 专班卡键盘可达 + 内层按钮 keydown 守卫
  - [x] SubTask 13.4 R3-D03/F08 六台统一 `page-frame`；删除与页签同名的 H2；`work-overview` 增加 title 参数
  - [x] SubTask 13.5 R3-D06 浮窗退出动效（expo 令牌 + 150ms 淡出，不阻塞 inert/焦点回还）
  - [x] SubTask 13.6 R3-D07 活动详情 7 处原生 confirm/prompt 迁共享浮窗
  - [x] SubTask 13.7 batch 2C 真机复核与守卫

- [x] Task 14: Part B 最终验证与提交
  - [x] SubTask 14.1 静态 / 守卫组全绿；a11y 树断言不回归
  - [x] SubTask 14.2 版本戳 bump；TIMESTAMPS / 执行日志更新
  - [x] SubTask 14.3 提交正文含 Why / What / Verification / Boundaries
  - [x] SubTask 14.4 确认未改数据模型；未重写 68 页签；临时脚本已处置

# Task Dependencies

- Task 2 / 3 / 4 / 5 相互独立，可并行
- Task 6 依赖 Task 1–5
- Task 7 / 8 可并行，依赖 Task 1 的研究结论
- Task 9 依赖 Task 7 + 8
- Task 10 依赖 Task 9
- Task 11 / 12 / 13 可并行（文件边界见 spec §7.1）；Task 11 优先于 12/13 的同一提交验证
- Task 14 依赖 Task 10–13

---

## checklist

# Checklist

## 一、归因

- [x] 首页抬头删除提交与行号已确认
- [x] 金色变棕提交与令牌已确认
- [x] 党委台数据实测已同步，无计算盲区结论已写

## 二、首页抬头

- [x] 党徽 48px 出现
- [x] 组织名标题为动态支部名
- [x] 未登录不出现硬编码示例支部名
- [x] 副标题存在
- [x] 顶栏 H1 保留
- [x] `ui-home-hero` 守卫通过

## 三、金色与按钮前景

- [x] 默认金为 `#F5C518`
- [x] 金底主 CTA 为深字 `#1F2937`
- [x] 非金色角色仍白字
- [x] `.btn-accent-soft` 使用可读深字
- [x] `--app-accent-ink` / `--app-accent-text` 在四个注入点同源
- [x] 金色/前景对守卫通过

## 四、半透明按钮体例

- [x] 高频动作恢复 `btn-accent-soft`
- [x] 取消/中性/低频保留 `btn-outline`
- [x] 四类按钮体系未撤销
- [x] 按钮守卫通过，基线只降不升

## 五、党委台支部管理

- [x] 活动 / 专班 / 通知三列出现
- [x] summary 缺失显示「—」
- [x] 行内「名册」可展开
- [x] 名册含 50 人且可按 branchId 过滤
- [x] 「查看该支部」保留
- [x] 真机 e2e 读数 50/21/35/8/14 与 50 人名册

## 六、Part A 验证与提交

- [x] 静态 / 守卫组全绿
- [x] a11y 树断言不回归
- [x] 首页 1440 / 390 截图
- [x] 版本戳更新
- [x] TIMESTAMPS / 执行日志更新
- [x] commit 含 Why / What / Verification / Boundaries
- [x] 临时脚本与证据已处置

## 七、Part B：Round 3 三 lens

- [x] `frontend-design` / `design-with-taste` / `uicraft` 各自独立
- [x] R3 输入清单逐条有结论
- [x] 每条有现象 / 证据 / 影响 / 建议 / 严重度 / 冲突

## 八、Part B：Round 4 三 lens

- [x] `fullstack-developer` / `domain-modeling` / `backend-architect` 各自独立
- [x] R4 输入清单逐条有结论
- [x] 服务端写口 / 权限链 / 数据模型只读审查，未改后端

## 九、Part B：合并与修复

- [x] `.ctx/AUDIT_ROUND3_4_COMBINED.md` 落盘
- [x] 六路结果 + 共识 / 分歧 / 待裁定齐备
- [x] 只开一次 frontier
- [x] 未回答项保持「待裁定」
- [x] 修复 batch 1 已落并有守卫
- [x] 修复 batch 2 已落并有守卫
- [x] 未一次性重写 68 页签

## 十、Part B：最终验证与提交

- [x] 静态 / 守卫组全绿
- [x] a11y 树断言不回归
- [x] 版本戳更新
- [x] TIMESTAMPS / 执行日志更新
- [x] commit 含 Why / What / Verification / Boundaries
- [x] 未改数据模型 / 表结构（授权范围内只改授权与写门）

## 十一、边界

- [x] 未撤销四类按钮体系
- [x] 未改首页区块顺序
- [x] 未把 `.btn-ghost` 恢复为动作按钮

## 十二、batch 2A/2B/2C 专项

- [x] 快照写门 / branchId null / users.patch 白名单 / 思想汇报读口 4 项越权测试通过
- [x] openFormModal label/for/required/errors 与四表单接入
- [x] describeWriteError 状态码分流；界面无 HTTP 数字
- [x] 待办窄屏 / 日历键盘 / 专班卡键盘 / 概况标题参数化
- [x] 浮窗退出动效与活动详情 7 处对话框
- [x] 未改数据模型；宽表卡式化与活动创建事务转后续
