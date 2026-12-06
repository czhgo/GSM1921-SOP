# polish-workbench-visual-language

> 原目录 `2026-10/specs/polish-workbench-visual-language/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 工作台视觉语言与条目交互 Spec

## Why

功能已经到位，但工作台三页（全局概况 / 待办 / 支委会）仍像线框：标题与行标题同重、表头与正文同色、红色同时承担主题与错误、条目动作没有统一语法。根因不是「缺装饰」，而是缺一套可执行的**视觉语法、颜色语义、行型交互与前置卡**。

## 研究结论：过去的设计取向是什么

本仓不是没有审美取向，而是取向分散在原则里、没有被翻译成「这一屏怎么做」：

| 已有取向 | 出处 | 对本次的含义 |
|---|---|---|
| 清洁优先：纯色优先、扁平优先、留白优先 | DESIGN_SYSTEM §一 原则 1 | 不靠渐变、玻璃、重阴影；靠字号、留白、色调分区 |
| 哑光质感：低饱和中性底，拒绝高光镜面 | §一 原则 3 | 工作台保持纸白/暖灰，不做「数据驾驶舱」 |
| 色彩克制：每页主色 ≤ 2 种，功能色只表状态 | §一 原则 4 · §2.8 | 一个角色主题色 + 功能色状态；不新增装饰色 |
| 四层颜色各司其职 | §2.8 · §2.9 | 主题色管行动/选中/身份；功能色管状态；中性管结构 |
| 纯展示行不得有 hover 伪装 | §4.2 · §10.4 | 行是否可点必须先判行型，不能一律加 hover |
| 小字号衬线曾全仓撤回 | DESIGN_METHODOLOGY §1.5 | 不用小字衬线制造「精致感」；标题才用宋体 |
| 同页左边条不得多色 | DESIGN_METHODOLOGY §1.5 | 不用彩色左边条分区；分区靠留白与标题层级 |

**推荐方向：静雅公文（哑光克制）**。不是把页面做得更花，而是把「公文/简报」的秩序感做足：纸白底、墨色正文、一个角色主题色、功能色只标状态；用字号差、数字尺度、表头底色、章节留白和细分割线建立层级。它与过去七条取向一致，不引入新的视觉体系。

## 当前「不美」的具体病灶

1. **结论带没有重心**：`在办 230 逾期 67 待我处理 29 待答复 2` 全部同字号同字重，230 最大却最不重要；没有分隔、没有主次。
2. **卡片红边滥用**：待办、支委会会议卡出现整圈红边，红色既像主题色又像错误色，用户不知道它在报警还是在选中。
3. **表头与正文同重**：表头没有底色、没有字号差，扫读时找不到列边界。
4. **章节标题与行标题同字号**：都是 14px/700 与 14px/500，层级压缩，页面像一张平铺的清单。
5. **动作没有主次**：同一行出现「去处理 / 待汇报」两个彩色按钮，或「改派 / 撤销」两个等权文字，用户要读两遍才决定点哪个。
6. **状态只是文字**：支委会「待召开」、成员「在任/空缺」没有状态形态，和普通单元格混在一起。
7. **列表行像浮动文字**：行与行之间缺少稳定的分隔与节奏，扫读时容易串行。
8. **图标与箭头不成体系**：有的动作有箭头，有的没有；有的按钮有图标，有的没有，动作识别成本不稳定。

## What Changes

- **视觉语法**：把「字号 / 字重 / 颜色 / 图标 / 间距 / 边框底色 / 动效」各自承担什么信息写清，新增 §4.23。
- **颜色语义**：新增 §2.10「颜色四问 + 明暗档」；**BREAKING**：逾期从红改为琥珀（warning），红色只留给阻断/失败/删除。
- **行型交互**：扩展 §10.4 为「导航行 / 动作行 / 选择行 / 展示行 / 主从行」五类，写清整行是否可点、用什么元素、动作如何并存。
- **三页视觉刷新**：全局概况、待办、支委会按「静雅公文」重做层级；首页工作组卡同步。
- **UI 前置卡**：在 `CLAUDE.md` 热层与 `DESIGN_SYSTEM.md §0` 各放一张 10 问卡，改界面前必答。
- **守卫**：新增颜色语义、行交互、焦点/动效守卫；1440 与 390 截图复核。

## Impact

- Affected specs：`rebuild-workbench-density-and-composition`（延续其间距与模块基座）
- Affected code：
  - `docs/src/styles.css`
  - `docs/src/components/ui/list-row.js`
  - `docs/src/components/governance/work-overview.js`
  - `docs/src/components/record/{todo-list,todo-tab-shell,report-inbox}.js`
  - `docs/src/entries/tabs/secretary/committee-meeting-tab.js`
  - `docs/src/components/dashboard/taskforce-list.js`
  - `docs/src/components/governance/notice-view.js`
  - `server/test/**`
- Affected docs：`CLAUDE.md`、`content/04_web_design/design-system/DESIGN_SYSTEM.md`
- Affected data：无新增字段；只改呈现与交互。

## ADDED Requirements

### Requirement: 视觉语法单一源

`DESIGN_SYSTEM.md` SHALL 新增「视觉语法」一节，逐项说明字号、字重、颜色、图标、间距、边框底色、动效各自承担什么信息，并给出反例。

#### Scenario: 新增一个区块
- **WHEN** 开发者新增一个区块
- **THEN** 能按视觉语法表回答：标题用哪档字号、正文用哪档、状态用什么颜色、动作用什么形态、分区靠留白还是边框

### Requirement: 颜色四问与明暗档

颜色使用 SHALL 先回答四问：**是行动 / 是状态 / 是身份 / 是结构**；再按「明暗档」选择实底或淡底。

- 行动 → 主题色：主 CTA 用实底白字；次级行动用淡底深字。
- 状态 → 功能色：状态徽章/提示条用淡底深字；只有阻断/失败/删除确认可用实底白字。
- 身份 → 角色识别色：只用于身份标识，不用于按钮和状态。
- 结构 → 中性色：文字、边框、分割线、禁用。

#### Scenario: 逾期与错误同屏
- **WHEN** 页面同时出现「逾期」与「删除失败」
- **THEN** 逾期用琥珀 warning 的淡底深字；删除失败用红色 error；两者不共用同一色相与形态

#### Scenario: 支书主题色本身是红色
- **WHEN** 当前角色主题色为红
- **THEN** 主题色只出现在主 CTA、选中态、焦点与身份标识；逾期仍用琥珀，错误仍用红但只出现在状态徽章/确认按钮

### Requirement: 行型交互矩阵

`DESIGN_SYSTEM.md` §10.4 SHALL 定义五类行型与交互边界：

| 行型 | 整行可点 | 元素 | 主行动 | 次行动 | hover / 焦点 |
|---|---|---|---|---|---|
| 导航行 | 是 | `<a>` 或 `<button>` | 打开目标 | 无，或一个行尾「更多」 | 有 hover，有 focus-visible |
| 动作行 | 否 | `<div>` + 末列按钮 | 一个明确按钮 | 其余进「更多」 | 行不 hover，按钮有 |
| 选择行 | 是 | `<button>` | 选中/取消 | 无 | 有 hover，有 focus-visible |
| 展示行 | 否 | `<div>` | 无 | 无 | 无 hover、无 pointer |
| 主从行 | 是（仅选中） | `<button>` | 选中并在右栏显示 | 一个行内动作 + 「更多」 | 有 hover，有 focus-visible |

#### Scenario: 动作行里放按钮
- **WHEN** 一行同时有「改派」和「撤销」
- **THEN** 行本身不可点；「改派」为主行动（主题色文字），「撤销」为危险文字；不得两个都做成同权重按钮

#### Scenario: 主从行里点行与点按钮
- **WHEN** 用户点待办行本身
- **THEN** 只切换右栏详情，不触发行内动作；点行内「去处理」时 `stopPropagation`，只执行该动作

### Requirement: 工作台三页视觉层级

全局概况、待办、支委会 SHALL 按「静雅公文」建立层级：

- 结论带：数字 26–28px/600，标签 12px/500；四项之间用细竖线分隔；逾期用琥珀、待我处理用主题色、其余中性。
- 章节头：14px/700 宋体 + 12px 计数/说明；与内容之间留 12px；不使用整圈彩色边框。
- 表头：`--neutral-50` 底 + 12px/600 中性字；正文 13px；首列 14px/500。
- 状态：统一用淡底深字徽章；不使用裸文字表示状态。
- 动作：每行最多 1 个主行动 + 1 个「更多」；主行动为主题色文字或 `btn-accent-soft`。

#### Scenario: 打开全局概况
- **WHEN** 页面加载完成
- **THEN** 第一眼落在「逾期/待我处理」而非「在办 230」；条线表有表头底色；待我处理卡没有整圈红边

#### Scenario: 打开支委会
- **WHEN** 页面加载完成
- **THEN** 两张表的表头有底色；「在任/空缺/待召开/已留存」是状态徽章；「改派」与「撤销」主次分明

### Requirement: UI 前置卡

`CLAUDE.md` 热层与 `DESIGN_SYSTEM.md §0` SHALL 各有一张 10 问 UI 前置卡；任何改界面的任务在写代码前 SHALL 逐条回答。

10 问：
1. 这一屏唯一的主动作是什么？有没有第二个同等权重的主按钮？
2. 每个颜色属于哪一层：行动 / 状态 / 身份 / 结构？
3. 每个色块是实底还是淡底？为什么？
4. 每个条目是哪一种行型：导航 / 动作 / 选择 / 展示 / 主从？
5. 可点行用的是 `<a>`/`<button>` 吗？焦点可见吗？
6. 行内动作是否超过 1 主 + 1 次？其余是否进「更多」？
7. 标题 / 正文 / 次级 / 标签是否只用了规定字号档？
8. 空态、加载、错误是否各有一句话和一个下一步？
9. 1440 与 390 都看过吗？有没有横向溢出？
10. 删掉一半装饰后，信息是否更清楚？

#### Scenario: 开始一个 UI 任务
- **WHEN** AI 准备改工作台界面
- **THEN** 先在回复或 spec 中给出 10 问答案；答不出第 1、2、4 问时不得动笔

### Requirement: 设计守卫

系统 SHALL 新增守卫，至少覆盖：

- **颜色语义**：逾期不得用 error 红；功能色不得用于主按钮；主题色不得用于状态徽章。
- **行交互**：可点行必须是 `<a>`/`<button>` 或带 `data-interactive` 的原生控件；纯展示行不得有 `cursor:pointer` / hover。
- **焦点与动效**：可交互行必须有 `:focus-visible`；禁止 `transition: all`。
- **前置卡**：`CLAUDE.md` 与 `DESIGN_SYSTEM.md §0` 必须含 10 问卡；缺一即红。

#### Scenario: 新增一条可点行
- **WHEN** 新代码写了 `div` + click 处理器
- **THEN** 守卫报红并指向 `list-row` 的 `interactive` / `href`

## MODIFIED Requirements

### Requirement: 颜色角色 → 令牌映射

§2.9 映射表 SHALL 把「逾期 / 超期」从 `--functional-error` 改为 `--functional-warning`；`--functional-error` 只保留给阻断、失败、删除、驳回。

### Requirement: 可点击性规范

§10.4 SHALL 从四条零散规则扩展为五类行型矩阵，并与 `list-row` 的 `interactive` / `href` 实现对齐。

## REMOVED Requirements

### Requirement: 整圈彩色边框表示强调

**Reason**：整圈红边同时像主题色、错误色和选中态，用户无法判断语义；且与「纯展示行不加边框」冲突。
**Migration**：强调改用章节头计数、左侧 2px 单色规则或状态徽章；卡片回到中性 hairline。

### Requirement: 同一行多个等权彩色按钮

**Reason**：用户需要读两遍才能决定点哪个；颜色越多，主行动越不突出。
**Migration**：每行保留 1 主 + 1 次；其余进「更多」；危险动作只在确认时用实底红。

---

## tasks

# Tasks

- [x] Task 1: 视觉语法与基础样式
  - [x] SubTask 1.1 `styles.css` 新增 `.section-head` / `.section-head__title` / `.section-head__meta`（14px 宋体 + 12px 计数）
  - [x] SubTask 1.2 新增 `.data-table thead` 中性底与 12px/600 表头；首列 14px/500、正文 13px、行高 44px
  - [x] SubTask 1.3 新增 `.metric-band` / `.metric-band__item` / `.metric-band__value` / `.metric-band__label`（26px/600 数字 + 12px 标签 + 细竖线）
  - [x] SubTask 1.4 新增状态徽章档：`.state-badge--neutral/success/warning/info/accent`，统一淡底深字
  - [x] SubTask 1.5 `DESIGN_SYSTEM.md` 新增 §4.23「视觉语法」：字号/字重/颜色/图标/间距/边框底色/动效各自承担什么信息

- [x] Task 2: 颜色语义与存量审计
  - [x] SubTask 2.1 `DESIGN_SYSTEM.md` 新增 §2.10「颜色四问 + 明暗档」：行动/状态/身份/结构；实底/淡底适用场景
  - [x] SubTask 2.2 逾期统一改 `--functional-warning`（琥珀），`--functional-error` 只留给阻断/失败/删除/驳回
  - [x] SubTask 2.3 移除待办、支委会会议卡的整圈红边；强调改用章节头计数/左侧单色规则/状态徽章
  - [x] SubTask 2.4 全站审计新组件（work-overview / todo / committee / taskforce-list / notice-view）的颜色用法，列出并修越界项
  - [x] SubTask 2.5 补守卫：逾期不得用 error 红；功能色不得上主按钮；主题色不得进状态徽章

- [x] Task 3: 行型交互矩阵与 list-row 增强
  - [x] SubTask 3.1 `DESIGN_SYSTEM.md` §10.4 扩为五类行型：导航/动作/选择/展示/主从
  - [x] SubTask 3.2 `list-row.js` 增加 `rowType`（nav/action/select/display/master）与 `data-row-type`，按行型决定元素与可点性
  - [x] SubTask 3.3 动作行：行本身不可点，末列一个主行动 + 「更多」；主从行：行点=选中，行内动作 `stopPropagation`
  - [x] SubTask 3.4 补 CSS：`[data-row-type="display"]` 无 hover/pointer；可点行统一 `:focus-visible`
  - [x] SubTask 3.5 补守卫：可点行必须是 `<a>`/`<button>` 或 `data-interactive`；展示行不得有 `cursor:pointer` / hover

- [x] Task 4: 全局概况视觉刷新
  - [x] SubTask 4.1 结论带改 `.metric-band`：数字 26px、标签 12px、四项细分隔；逾期琥珀、待我处理主题色、其余中性
  - [x] SubTask 4.2 条线表加表头底色；首列 14px/500；逾期列用数字 + 琥珀点；动作改主题色文字链接
  - [x] SubTask 4.3 待我处理区去红边；改章节头 + 计数；行间出 hairline；行内只留一个主行动 + 「更多」
  - [x] SubTask 4.4 空态、加载、错误各一句话；390px 不横向溢出

- [x] Task 5: 待办与通知行视觉刷新
  - [x] SubTask 5.1 待办摘要改 `.metric-band`；四组组头加计数与单色状态点，逾期琥珀、其余中性
  - [x] SubTask 5.2 待办行改成动作行语义：行点只切右栏（主从），「去处理」为主行动，「更多」为次；移除多余彩色按钮
  - [x] SubTask 5.3 「待答复」顶部条简化为一行一条：标题 + 一句说明 + 一个主行动；移除第二个等权按钮
  - [x] SubTask 5.4 首页通知行移除「确认读取」第二动作：阅读详情即已读（与工作台未读条同口径）
  - [x] SubTask 5.5 右栏详情卡：标题 16px、关键事实用紧凑 `dl`、一个主行动；390px 上下堆叠

- [x] Task 6: 支委会视觉刷新
  - [x] SubTask 6.1 页头：20px 宋体标题 + 12px 一行说明 + 右侧唯一主 CTA「新建线上支委会」
  - [x] SubTask 6.2 两张表加表头底色；状态改 `.state-badge`：在任中性、空缺 warning、待召开 info、线上表态中 accent、已截止中性、已留存 success
  - [x] SubTask 6.3 委员行动作主次：改派=主题色文字；撤销=danger 文字；不再两个等权按钮
  - [x] SubTask 6.4 移除会议卡整圈红边；空席行用左侧 2px warning 规则，不整行铺色

- [x] Task 7: 首页工作组进展卡视觉刷新
  - [x] SubTask 7.1 组头改「活动工作组 · 34」+ 计数徽章；组间出 hairline
  - [x] SubTask 7.2 行：组名 14/500、meta 12、状态用 `.state-badge`、行尾「进入 →」主题色文字
  - [x] SubTask 7.3 无任务回落日期/截止日的 meta 保持一行；390px 不换行错位

- [x] Task 8: UI 前置卡落到热层
  - [x] SubTask 8.1 `CLAUDE.md` H40 增加「H40.2 UI 变更前置卡」10 问，并指向 DESIGN_SYSTEM §0
  - [x] SubTask 8.2 `DESIGN_SYSTEM.md §0` 放同一张 10 问卡；两处文字保持同源
  - [x] SubTask 8.3 补守卫：两处 10 问卡齐备；缺一即红

- [x] Task 9: 设计守卫与截图复核
  - [x] SubTask 9.1 新增 `color-ratchet-guard.test.mjs`：逾期/错误/主题色/功能色越界检查
  - [x] SubTask 9.2 新增 `ui-row-interaction.test.mjs`：行型元素、focus-visible、display 行无 hover/pointer
  - [x] SubTask 9.3 新增 `ui-preflight-context.test.mjs`：CLAUDE 与 DESIGN_SYSTEM 两处 10 问卡
  - [x] SubTask 9.4 截 1440/390 的概况、待办、支委会、首页；人工核对层级、颜色、行交互

- [x] Task 10: 验证、版本与提交
  - [x] SubTask 10.1 运行新增守卫 + 模块装配 + 文档一致性 + 按钮/表格/间距/行容器守卫
  - [x] SubTask 10.2 真机检查键盘 Tab/Enter、焦点可见、空态与 390px
  - [x] SubTask 10.3 版本戳升到 `20261018h`；按 Why / What / Verification / Boundaries 提交 commit

# Task Dependencies

- Task 2、3 依赖 Task 1 的样式档位与视觉语法
- Task 4、5、6、7 依赖 Task 1、2、3
- Task 8 可与 Task 1–3 并行
- Task 9 依赖 Task 4–8 落地
- Task 10 依赖全部任务

---

## checklist

# Checklist

## 一、视觉语法

- [x] `DESIGN_SYSTEM.md` §4.23 写清字号 / 字重 / 颜色 / 图标 / 间距 / 边框底色 / 动效各自承担的信息
- [x] 每个区块都能用一句话说明「为什么用这个字号/颜色/形态」，而不是「看起来还行」
- [x] 页面标题、章节标题、行标题、正文、次级、标签最多相差 4 个字号档，不出现第三种行标题字号
- [x] 图标只承担动作/状态识别，不用作装饰；同义动作使用同一图标

## 二、颜色语义

- [x] §2.10 有「行动 / 状态 / 身份 / 结构」四问与「实底 / 淡底」明暗档
- [x] 逾期统一使用琥珀 warning；红色只用于阻断/失败/删除/驳回
- [x] 主按钮为实底主题色白字；次级行动为淡底主题色深字；状态为淡底功能色深字
- [x] 每个页面主色 ≤ 2 种（一个角色主题色 + 功能色状态）
- [x] 不再出现整圈红边表示强调；强调改用章节头计数、单色左边规则或状态徽章
- [x] 支书主题色为红时，逾期与错误仍能通过色相/形态区分
- [x] 品牌色 / 活动类别色 / 角色识别色的边界写入 §2.10，不充当主按钮或状态

## 三、行型交互

- [x] §10.4 有五类行型：导航 / 动作 / 选择 / 展示 / 主从
- [x] 可点行使用 `<a>` 或 `<button>`，或 `data-interactive` 原生控件；没有 `div` + click 冒充
- [x] 纯展示行没有 hover、没有 `cursor:pointer`、没有伪按钮
- [x] 动作行每行最多 1 个主行动 + 1 个「更多」；危险动作有确认
- [x] 主从行点行只切右栏；行内动作 `stopPropagation`；嵌套动作时用 `role="button"` + Enter/Space
- [x] 所有可点行有 `:focus-visible`，Tab/Enter 可达

## 四、全局概况

- [x] 结论带数字 26px、标签 12px、四项细竖线分隔
- [x] 指标顺序为「逾期 / 待我处理 / 在办 / 第四项」，第一眼落在逾期与待我处理
- [x] 条线表有表头底色；首列 14px/500；动作是主题色文字链接
- [x] 待我处理区没有整圈红边；行间有 hairline；每行只有一个主行动
- [x] 空态/加载/错误各一句话；390px 无横向溢出

## 五、待办与通知

- [x] 待办摘要为一条横向 metric band，不是四个散落数字
- [x] 四组组头有计数与单色状态点；逾期琥珀、其余中性
- [x] 待办行是主从行：点行只切右栏，「去处理」为主行动，「更多」为次
- [x] 「待答复」顶部条一行一条：标题 + 一句说明 + 一个主行动
- [x] 首页通知行只有一个动作：阅读详情即已读，不再有「确认读取」第二按钮
- [x] 右栏详情标题 16px，关键事实紧凑，390px 上下堆叠
- [x] 「正式答复」不再使用红色底/红字，改为中性状态徽章

## 六、支委会

- [x] 页头 20px 宋体 + 一行说明 + 唯一主 CTA
- [x] 两张表都有表头底色
- [x] 在任/空缺/待召开/线上表态中/已截止/已留存均为状态徽章，不是裸文字
- [x] 「改派」为主题色文字，「撤销」为危险文字，不再两个等权按钮
- [x] 会议卡没有整圈红边；空席用左侧 2px warning 规则
- [x] 行内「改派」直接展开选人面板，不额外多点一次

## 七、首页工作组进展

- [x] 组头为「活动工作组」+ 计数徽章；组间有 hairline
- [x] 行：组名 14/500、meta 12、状态徽章、行尾「进入 →」主题色
- [x] 无任务回落日期/截止日时 meta 仍保持一行
- [x] 390px 不出现换行错位或横向溢出

## 八、UI 前置卡

- [x] `CLAUDE.md` H40 有「H40.2 UI 变更前置卡」10 问
- [x] `DESIGN_SYSTEM.md §0` 有同一张 10 问卡
- [x] 两处文字同源；缺一由守卫判红
- [x] 本 spec 的实现记录中能逐条回答 10 问

## 九、守卫与复核

- [x] `color-ratchet-guard.test.mjs` 通过：逾期/错误/主题色/功能色无越界
- [x] `ui-row-interaction.test.mjs` 通过：元素、focus-visible、display 行无 hover/pointer
- [x] `ui-preflight-context.test.mjs` 通过：两处 10 问卡齐备
- [x] 1440 与 390 截图复核：概况、待办、支委会、首页四页
- [x] 键盘 Tab/Enter 走查通过：可点行、行内动作、「更多」菜单
- [x] 行内「更多」菜单 Enter 展开、Esc 收起实测通过

## 十、验证与提交

- [x] 新增守卫 + 模块装配 + 文档一致性 + 按钮/表格/间距/行容器守卫全绿（本轮相关 114/114）
- [x] 全量 `npm test` 已运行；18 项失败为既有 API / 种子 / 权限类问题，非本批引入
- [x] 版本戳统一为 `20261018h`
- [x] commit 正文含 Why / What / Verification / Boundaries
