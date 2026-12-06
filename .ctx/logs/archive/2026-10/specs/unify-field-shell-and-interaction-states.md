# unify-field-shell-and-interaction-states

> 原目录 `2026-10/specs/unify-field-shell-and-interaction-states/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 统一字段外壳与交互状态 Spec

## Why

六条反馈指向同一件事：**我们用「状态」在讲话，却没有一套状态的语言**。选中用灰、按下用红、聚焦用金边＋黑环、深色按钮悬停变灰、`summary` 与 `button` 同排厚度不一、活动类别全灰——每处都能自圆其说，合起来就没有纪律。再加上两条数据链路的空壳（活动「复盘」落错页、`archive.html` 不读任何参数），用户看到的是「点了没反应 / 进去什么都没有」。

## What Changes

- **选中态（BREAKING）**：全站选中改为主题 soft 三件套（浅底＋主题色字＋描边）；仅侧边栏保留浅灰。禁止再用 `--surface-hover/--surface-active` 表达「选中」。
- **实底按钮 hover**：新增第 9 个主题 token `strongHover`（每主题 × 亮/暗手选 hex）；删除 `login.html` 把深色键刷成 `#F3F4F6` 的覆盖。
- **字段外壳（B 立场）**：input / select / textarea / 日期 / 搜索统一为「字段外壳」——静置 1px 中灰边；悬停加深；聚焦＝边框变主题色 1px ＋ 3px 主题浅晕（鼠标与键盘同款）；键盘 `:focus-visible` 另出 2px 主题色环（唯一保险，不与浅晕异色叠加）；禁用与只读拆成两态。删除 `.input-flat:focus` 的金边＋近黑 outline 双答。
- **select 全量统一**：所有原生 `<select>` 迁到 `custom-select`；新建「大选项集」一般化框架（搜索 / 分组 / 惰性加载 / 近期优先 / 上限与空态），选人继续走 `person-picker`，活动类走可搜索下拉。
- **动效令（BREAKING）**：4 档令牌（120 / 180 / 240 / 200-enter）＋ 2 个 easing token；新增 4 个可复用动效类；禁止对布局属性做过渡；补 `prefers-reduced-motion` 的 delay 归零；消除切页签的硬闪。
- **活动类别颜色**：新增单一源 `activityTypeTone(type)`（三会一课＝`#CE1126`、主题党日＝`#A16207`、其余中性）；修掉 6 处「恒灰 / 兜底蓝 / 第三种红」；状态色与类别色分离。
- **数据闭环**：归档链路（空态、折叠区展开、失败提示、`archive.html` 读参）、假入口（复盘落 `talent/archive`）、被壳清掉的 `view` 深链、`person.html?personId=`、`activity.html?branchId=` 账实对齐；后端补归档分页/过滤、无 `activityId` 记录的支部归属、未登录演示数据标识。
- **组件厚度归一**：`summary` 不再污染按钮族高度（40/32/28 三档并存）；按钮档收敛到唯一源；删除移动端 `min-height:36` 例外。
- **遗留收口（并入本 spec）**：CLAUDE 热层精简、分页钮 30px、Tailwind `1.5/2.5/3.5`、`--tab-accent*` 内联、info 蓝 69 处白名单、`--app-accent-*` 兼容别名退场。

## Impact

- Affected specs: 组件层视觉语言（DESIGN_SYSTEM §二/§十二）、交互三态、数据深链与归档
- Affected code:
  - `docs/src/styles.css`（唯一源：状态/外壳/动效/厚度）
  - `docs/src/components/ui/*`（badge / custom-select / list-row / detail-anchor）
  - `docs/src/components/record/*`（activity-view / calendar / inspector / taskforce-view）
  - `docs/src/entries/**`（activity-entry / archive-entry / prop archive / org taskforce / party-committee-meeting / settings）
  - `docs/login.html`（删除灰 hover）
  - `server/routes/resources/**`（归档分页/过滤、支部归属）
  - `server/test/*-guard.test.mjs`（5 个新守卫）

## ADDED Requirements

### Requirement: 选中态单一源

系统 SHALL 用主题色 soft 三件套表达「选中」，仅在侧边栏保留浅灰。

#### Scenario: 待办列表选中一行
- **WHEN** 用户点选待办主从行
- **THEN** 该行为主题浅底＋主题色字＋主题描边，不是 `#F3F4F6`；切主题后随之变色

#### Scenario: 日历选中日期
- **WHEN** 用户点选日历格
- **THEN** 桌面与移动端同色系（主题 soft），不再桌面灰、移动红

### Requirement: 字段外壳（输入类控件）

系统 SHALL 用同一套外壳表达所有输入类控件的五个问题（可输入 / 活动 / 有效 / 可用 / 已选），并以状态正交为前提。

#### Scenario: 鼠标点进输入框
- **WHEN** 用户点击 `.input-flat`
- **THEN** 边框变主题色 1px 并出现 3px 主题浅晕；**不出现**近黑外环

#### Scenario: 键盘 Tab 到输入框
- **WHEN** 用户用 Tab 进入控件
- **THEN** 除浅晕外另有 2px 主题色环（与浅晕同色系，不相冲）

#### Scenario: 只读与禁用
- **WHEN** 控件为只读
- **THEN** 无边框＋浅底、文字可读；当控件为禁用时才是灰底灰字（两态不得混用）

### Requirement: 大选项集选择框架

系统 SHALL 为「数据量大 / 无限增长」的选择场景提供统一能力：搜索、分组、惰性加载、近期优先、明确上限与空态。

#### Scenario: 选择活动（无限增长）
- **WHEN** 用户打开活动选择器
- **THEN** 先给「近期 / 与本页相关」一屏，输入即远程/本地搜索，滚动按需加载，并显示「共 N 项」上限

### Requirement: 动效令

系统 SHALL 只用 4 档时长与 2 个 easing，且只对 `transform/opacity/color/background-color/border-color/box-shadow` 做过渡。

#### Scenario: 展开折叠区
- **WHEN** 用户展开「更多」
- **THEN** 用 `grid-template-rows` 或 transform 展开，不出现 `max-height/padding` 逐帧重排

#### Scenario: 切换页签
- **WHEN** 用户切换工作台页签
- **THEN** 内容区以 opacity 过渡进入，不再硬闪

### Requirement: 活动类别颜色单一源

系统 SHALL 由 `activityTypeTone(type)` 唯一决定活动类别色：三会一课＝`#CE1126`、主题党日＝`#A16207`、其余中性；状态色不得借类别色。

#### Scenario: 主题党日卡片
- **WHEN** 任意页面渲染类别为「主题党日」的活动
- **THEN** 显示金档徽章（`badge--gold` / `data-tone="gold"`），不是 `badge--info`

### Requirement: 数据深链闭环

系统 SHALL 保证「点了就去对的地方，并看见真实信息」：定位失败必须可见提示，落地页必须消费其 URL 参数。

#### Scenario: 从活动详情去归档
- **WHEN** 用户点「去归档」并带 `focusActivityId`
- **THEN** 归档页自动展开折叠区、滚动到该行并高亮；找不到时给出可见提示（不是静默）

#### Scenario: 归档库深链
- **WHEN** 打开 `archive.html?tab=taskforce`
- **THEN** 落在专班页签，且该参数在页面本地 tab 表内可被机检

## MODIFIED Requirements

### Requirement: 交互三态（DESIGN_SYSTEM §12.8）

hover 保持「只改颜色」；active 保持三源（中性灰 / 主题 activeBg / 党建红 active）；**新增**：选中态从灰改为主题 soft 三件套，且与 active 明确分工——active 是瞬时按压，selected 是持续状态，两者不得共用令牌。

### Requirement: 输入控件焦点（替代「金边＋近黑环」）

删除 `:focus` 双答；活动态＝边框变色＋浅晕；键盘保险＝`:focus-visible` 环。暗色不再把 `--focus-ring` 设为党徽金。

## REMOVED Requirements

### Requirement: 用中性灰表达选中

**Reason**: 纯白底上的 `#F3F4F6` / `#E5E7EB` 既脏又不可辨，且与 hover/按下混淆。
**Migration**: 列表行、日历格、二级页签、下拉项、步骤条改主题 soft；侧边栏保留浅灰。

### Requirement: `login-btn` 的统一灰 hover

**Reason**: 对深色实底按钮等于「白字浮在灰上」。
**Migration**: 删除该覆盖，实底按钮 hover 用新增 `strongHover` 同色相加深。

---

## tasks

# Tasks

> 顺序：先立令牌与唯一源（CSS）→ 再改组件与页面 → 数据闭环（前端＋后端）→ 守卫 → 文档与三次验证。
> 并行边界：Task 1（styles.css）独占一个 agent；Task 2/3/4 互不重叠文件，可并行；Task 5（后端）独立。

- [x] Task 1: 状态语言唯一源（`docs/src/styles.css` ＋ 主题表）
  - [x] SubTask 1.1 选中态：`.list-row[data-selected]`、`.cal-cell-large.selected`（含移动端）、`.subtab[aria-selected]`、`.cs-option:focus-visible`、`.status-badge-option.is-active` 改主题 soft 三件套；侧边栏 `.module-tab.active` 保留浅灰并注释理由。
  - [x] SubTask 1.2 主题表加第 9 token `strongHover`（7 主题 × 亮/暗手选 hex），同步 `constants.js`、`theme.js` 注入、`styles.css` 别名；`.btn-accent:hover` 用它；删除 `login.html` 的 `.login-btn:hover/:active` 灰覆盖。
  - [x] SubTask 1.3 字段外壳：统一 `.input-flat` / `select` / `textarea` / `.cs-trigger` 的静置/悬停/活动/禁用/只读；活动态＝主题色边 1px + 3px 浅晕；`:focus-visible` 才出 2px 主题色环；删除 `:focus` 的 `outline` 与金边框双答；暗色 `--focus-ring` 不再用党徽金。
  - [x] SubTask 1.4 组件厚度：`summary` 的 `min-height:40` 只作用于非按钮摘要（新增 `.disclosure`）；`.btn-*` 族在 summary 上按按钮档；删移动端 `row-more > summary { min-height:36 }`；收敛 4 个尺寸落点到唯一源，删基类死 padding。
  - [x] SubTask 1.5 动效令：新增 `--motion-*` 4 档与 2 个 easing；新增 `.motion-enter` / `.motion-collapse` / `.motion-press` / `.motion-scale-in`；把 `max-height+padding`（`cal-mobile-detail`、`about.css`）与 `width`（进度条）改为 `grid-template-rows` / `transform`；20 处硬编码 `0.15s` 并回令牌；reduced-motion 补 delay 归零；删死 keyframes。

- [x] Task 2: 组件层（`docs/src/components/**`）
  - [x] SubTask 2.1 活动类别单一源：`constants.js` 新增导出 `activityTypeTone(type)`（三会一课红 `#CE1126`、主题党日金 `#A16207`、其余中性）；`styles.css` 新增 `data-tone="party-red"` 档（不用 danger 的 `#B91C1C`）。
  - [x] SubTask 2.2 修 6 处类别色渲染：`activity-view.js:185`、`calendar-tab.js:434`、`calendar.js::_activityTone`、`activity-entry.js:290`（删 hex 比较）、`kanban-tab.js:130`、`today/todo/group-progress/archive` 统一走 `activityTypeBadgeVariant`。
  - [x] SubTask 2.3 状态色与类别色分离：`taskforce-view.js` / `taskforce-list.js` / `org/taskforce-tab.js` 的 `completed→success`、`recruiting→warning`；「已打回」→`warning`；计数徽章→`neutral`。
  - [x] SubTask 2.4 `custom-select` 支持「大选项集」：搜索、分组、惰性加载（`page`/`limit`）、近期优先、上限与空态文案；`enhanceSelects` 默认接管所有 `select.input-flat`。
  - [x] SubTask 2.5 `detail-anchor.js`：定位前逐级展开 `closest('details')`；不可见时返回 `false` 并让调用方提示。

- [x] Task 3: 页面与深链（`docs/src/entries/**`、根 HTML）
  - [x] SubTask 3.1 归档链路：`prop/archive-tab.js` 三块全空补空态卡；命中 `focusActivityId` 先展开 `#archive-display-fold`；定位失败 `showToast('info', …)`。
  - [x] SubTask 3.2 `archive.html` 消费 `?tab=` / `?id=`；与服务端统一 `isActivityArchived` 口径；三 tab id 纳入机检名单。
  - [x] SubTask 3.3 假入口清理：`activity-entry.js` 的「复盘」不再落 `org?tab=talent` / `prop?tab=archive`；无承载面时不出入口。
  - [x] SubTask 3.4 被壳清掉的深链：`dispatch-tab.js` 与 `visitor/activities-tab.js` 的 `view` 改 `subview` 或读 `ctx.navTarget`；`party-committee` 补 `onNavTarget`；`person.html` 兼容 `?personId=`；`activity.html?branchId=` 删除或补写方。
  - [x] SubTask 3.5 select 全量迁移：`party-committee-meeting-entry.js:203`、筛选行、设置页、向导等改用 `.cs-select` / `enhanceSelects`；迁移后原生 `select` 仅作值载体。
  - [x] SubTask 3.6 切页签硬闪：`tab-bar.js` 的 `opacity` 两帧硬切改 `.motion-enter`；容器补 `transition: opacity`。

- [x] Task 4: 后端与数据真值（`server/**`）
  - [x] SubTask 4.1 归档读口：`GET /api/v1/activities` 增 `archived` 过滤与 `page`；`archive_records` 无 `activityId` 时按 `branchId` 归属（不落 `DEFAULT_BRANCH`）。
  - [x] SubTask 4.2 未登录访问 `archive.html`：明确「演示数据」标识或要求登录（不得静默展示演示数据当真值）；补 `PUBLIC_READ` 白名单或页面级提示。
  - [x] SubTask 4.3 深链契约：新增 `archive-deeplink-guard`（`?tab=` 必须被消费、`focus*` 定位失败必须有提示、复盘落点不得是 `archive|talent`）；扩展 `tab-nav` 覆盖 `talent` 落点。
  - [x] SubTask 4.4 颜色纪律守卫：新增 `activity-tone-guard`（类别只能由 `activityTypeTone` 产出、类别/状态路径禁 `info`、info 白名单逐条登记且防僵尸）。
  - [x] SubTask 4.5 字段外壳守卫：新增 `field-shell-guard`（输入类控件必须走外壳类、`:focus` 不得单独出 outline、禁用/只读两态可辨、select 必须 `data-cs-enhanced`）。
  - [x] SubTask 4.6 动效守卫：新增 `motion-guard`（只允许 4 档时长与白名单属性；禁 `transition: all` 与布局属性；reduced-motion 覆盖）。

- [x] Task 5: 遗留收口
  - [x] SubTask 5.1 CLAUDE 热层精简（独立专项，但仍在本 spec 收尾）：只留在办项索引＋指针，已完成项迁出正文。
  - [x] SubTask 5.2 分页钮 30 → 32（同批改 CSS ＋ `page-sweep::DECK`），或登记为明载例外并写理由。
  - [x] SubTask 5.3 Tailwind `1.5/2.5/3.5` 清零或登记棘轮；`--tab-accent*` 内联并入 `--app-accent-*`；info 蓝 69 处收成白名单；`--app-accent-bg/-border/-text/-deep` 兼容别名退场。

- [x] Task 6: 文档与验证
  - [x] SubTask 6.1 `DESIGN_SYSTEM` 新增 §12.11（状态语言：选中/活动/错误/禁用/只读）、§12.12（字段外壳）、§12.13（动效令）、§12.14（选择器与大数据量）；更新 SD-25…SD-32。
  - [x] SubTask 6.2 执行日志批次 508（Why / What / Verification / Boundaries / sample-diff）。
  - [x] SubTask 6.3 定向 → daily → 全量三通道；版本戳 bump；中文提交（不 push）。

# Task Dependencies

- Task 1 先行（令牌与唯一源）；Task 2/3 依赖 Task 1 的类与令牌。
- Task 3.5（select 迁移）依赖 Task 2.4（custom-select 能力）。
- Task 4 依赖 Task 1–3 的最终类名与 URL 协议；Task 4.5/4.6 依赖 1.3/1.5 落地。
- Task 5 可与 Task 2/3 并行；Task 6 最后。

---

## checklist

# Checklist

## 状态语言

- [x] 列表行选中＝主题浅底＋主题色字＋主题描边（不再是 `#F3F4F6`）
- [x] 日历格选中桌面/移动同色系（主题 soft，不再是灰/红两套）
- [x] 二级页签选中不再是近黑（`--neutral-900`）
- [x] 下拉项键盘高亮与选中同族（不再一灰一主题）
- [x] 步骤条当前步用主题 soft，不再 `bg-gray-800/bg-gray-100`
- [x] 侧边栏选中保留浅灰，并写明「唯一豁免」理由
- [x] 全站无「用 hover/active 令牌表达 selected」的规则

## 实底按钮 hover

- [x] 主题表 9 token（含 `strongHover`）× 亮/暗齐备且手选 hex
- [x] `.btn-accent:hover` 用 `strongHover`（同色相加深），底色不落灰
- [x] `login.html` 的 `.login-btn:hover/:active` 灰覆盖已删除
- [x] 登录页 10 个深色按钮悬停后文字对比度仍 ≥4.5:1

## 字段外壳

- [x] 输入/下拉/多行/日期共用同一外壳类，静置/悬停/活动/禁用/只读五态齐备
- [x] 活动态＝主题色边 1px + 3px 主题浅晕；**鼠标点击不出近黑外环**
- [x] 键盘 `:focus-visible` 出 2px 主题色环，且与浅晕同色系
- [x] 暗色不再「金边＋金环」双金
- [x] 禁用与只读视觉可辨（不是都用 opacity）
- [x] 页面无「金色边框 + 黑环」同现的控件

## select 统一与大选项集

- [x] 全站原生 `<select>` 均 `data-cs-enhanced`（值载体仍是原生 select）
- [x] 下拉面板与页面同一套 token（不再是 OS 原生面板）
- [x] 大选项集支持：搜索 / 分组 / 惰性加载 / 近期优先 / 上限与空态
- [x] 选人场景仍走 `person-picker`，不因本次改动回退

## 动效

- [x] 时长只剩 4 档、easing 只剩 2 个；无硬编码 `0.15s`
- [x] 无 `transition: all`；无 `height/width/max-height/padding/top/left/margin` 过渡
- [x] 折叠展开与进度条不再逐帧重排
- [x] 切页签以 opacity 进入，无硬闪
- [x] `prefers-reduced-motion` 下 transition-delay/animation-delay 归零

## 活动类别颜色

- [x] `activityTypeTone(type)` 为唯一判据；三会一课＝`#CE1126`、主题党日＝`#A16207`
- [x] 6 处「恒灰 / 兜底蓝 / 第三种红」已修
- [x] 状态色不借类别色（`completed→success`、`recruiting→warning`、打回→warning、计数→neutral）
- [x] info 蓝只出现在白名单语义（通知重要 / 已发布 / 待汇报 / 建议选修 / 配置标注）

## 数据闭环

- [x] 活动详情「去归档」落点正确，命中折叠区先展开
- [x] 定位失败有可见提示（不是静默）
- [x] `archive.html` 消费 `?tab=` / `?id=`，口径与宣传台一致
- [x] 无承载面的「复盘」假入口已删除
- [x] 被壳清掉的 `view` 深链改走 `subview`/`ctx.navTarget`
- [x] `person.html?personId=` 可消费；`activity.html?branchId=` 有写方或已删除
- [x] 后端归档读口支持 `archived` 过滤与分页；无 `activityId` 记录按 `branchId` 归属
- [x] 未登录访问归档库有「演示数据」标识或明确要求登录

## 组件厚度

- [x] 同一行 `summary` 与 `button` 同档（不再 40/32/28 三值）
- [x] 移动端无 `min-height:36` 例外
- [x] 按钮档尺寸只有唯一源（4 个落点已收敛）

## 守卫与验证

- [x] `activity-tone-guard` / `field-shell-guard` / `motion-guard` / `archive-deeplink-guard` 全绿且非空转
- [x] `tab-nav` 覆盖「复盘」落点；`theme-palette-guard` 覆盖 9 token
- [x] 既有基线逐条更新并注释理由，未削弱断言
- [x] 定向全绿；`npm run test:daily` 全绿；全量三通道 0 失败
- [x] `DESIGN_SYSTEM` §12.11–§12.14 ＋ SD-25…SD-32 已写入
- [x] 执行日志批次 508 已写入；版本戳 bump；中文提交（不 push）

## 遗留收口

- [x] CLAUDE 热层已精简（只留在办索引＋指针）
- [x] 分页钮 30/32 已裁定并一致（CSS ＋ DECK ＋ 文档）
- [x] Tailwind `1.5/2.5/3.5` 已清零或登记棘轮
- [x] `--tab-accent*` 已并入 `--app-accent-*`
- [x] info 蓝已白名单化；`--app-accent-bg/-border/-text/-deep` 别名已退场
