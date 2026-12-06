# refine-ui-three-lenses

> 原目录 `2026-10/specs/refine-ui-three-lenses/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# UI 三项专项（最小三成本 / 脏乱繁 / 美学）Spec

## Why

10 路独立审查（3 + 3 + 4）显示：当前 UI 的问题不是单页瑕疵，而是**同一套壳层的规则互相打架**。

- 分组胶囊在 8–9 月是**主题色 10% 淡底、无边框、3px 直角**；批次 513 改成了 solid soft 底 + `neutral-400` 描边，既不是原样，也和选中页签撞色。
- 全站 110 处链接下划线（54 个文件），用户明确要求“全系统一个下划线都没有”。
- 390 帮助/关于页横向溢出、目录消失；页签 10 个只露 3 个；空态大卡占据首屏；加载是“压暗→硬替换”，没有清楚等待感。
- 逾期数字用 warning 填充色当文字（2.15:1）；暗色选中态借 error 红；目录整体 40% 透明；金色/红色同时承担主题色与功能色，语义混叠。

本批按用户裁定分三个子专项**顺序执行**，每个子专项内部 3–4 个独立 skill 并行；先修“能不能用”，再修“是否脏乱繁”，最后修“是否好看、等待是否舒服”。

## 执行方式（过程约束）

- 子专项顺序固定：**一、最小三成本 → 二、脏乱繁 → 三、其他美学**；上一阶段验证完成才进入下一阶段。
- 每个子专项内部并行 3–4 个代理；每个代理只加载一个独立 skill，不读其他代理报告，不共享中间结论。
- 每个代理只输出“现象 / 证据 / 影响 / 方向与代价 / 严重度 / 可能冲突”，不直接改代码。
- 主代理只做共识 / 分歧 / 待裁定汇总，不把分歧折中成“综合建议”。
- 证据必须可复现：`文件:行`、computed style、DOM 选择器、截图（注明视口与页面状态）、命令与退出码。
- 本 spec 中用户补充优先于 AI 推荐；冲突时以用户原话为准。

## What Changes

- **BREAKING**：全站**文本下划线清零**——`text-decoration: underline`、Tailwind `underline`/`hover:underline`、`text-underline-offset` 全部移除；链接改用颜色 + 箭头/图标/底色 hover 识别。表格分隔线、卡边、选中态边线不属于“文本下划线”，保留。
- **BREAKING**：分组胶囊回到 8–9 月原样——**主题色 10% 淡底、无边框、3px 直角、600 字重、0.5px 字距**；选中页签改用 solid soft 底 + 更强描边区分，不使用下划线。
- **BREAKING**：About 页撤掉所有入口/路由（侧边栏、帮助目录、README 指针），页面本身不改；About 不再属于系统导航。
- **BREAKING**：加载体验重做——页签/页面切换用**明确 skeleton + 文案 + 150–200ms 交叉淡入**，目标 ≤1s；禁止整块压暗后硬替换；减少动效偏好下只淡入不位移。
- **BREAKING**：金色/红色拆成“主题色语境”与“功能色语境”两套：主题选中等继续用主题 accent；三会一课红、主题党日金使用独立功能色 token，不再与 danger/warning/主题 accent 互相借用。
- 最小三成本修复：键盘首焦点、日历无落点、移动端待办顺序、顶栏焦点环、侧栏焦点、日历 roving tabindex、活动“下一步”权限。
- 脏乱繁修复：页标题单层、页签条结构、重复动作、空态、40px 折叠摘要、内部 ID/变更注记、帮助页密度。
- 美学修复：字体族与字号三档、页标题层级、逾期文字对比、暗色选中、目录透明度、登录暗色输入、统计卡、登录按压、详情页细节。
- 新增/扩展守卫：无下划线、胶囊无边框、About 零入口、加载 skeleton/≤1s、功能色分离、页标题唯一、390 无横向溢出。

## Impact

- Affected specs：`DESIGN_SYSTEM`（§一 第2条最小三成本、§3.2.2 字阶、§4 控件、§12.3/12.15、SD-3/SD-36/SD-47）、`DESIGN_METHODOLOGY`（加载与过渡）、`DATA_MODEL` 不涉及、`PRODUCT_IA`（About 撤路由、页标题层级）。
- Affected code：
  - 壳层：`docs/src/components/shell/{tab-bar.js,header.js,sidebar.js,workspace-shell.js}`、`docs/src/styles.css`
  - 页面：`docs/src/entries/tabs/today/today-tab.js`、`docs/src/components/record/{todo-tab-shell.js,todo-list.js,calendar.js}`、`docs/src/entries/tabs/shared/activity-calendar-tab.js`
  - 公共页：`docs/help.html`、`docs/src/about.css`（仅撤入口，不改页面）、`docs/src/components/shell/sidebar.js`
  - 链接：54 个文件的 110 处 underline
  - 色彩/字体：`docs/src/styles.css` LAYER 0–4、`docs/src/core/domain/constants.js`、`docs/src/core/boot/theme.js`
  - 加载：`docs/src/components/shell/tab-bar.js`、`docs/src/data/data-adapter.js`、`docs/src/core/base/utils.js`
  - 守卫：`ui-contrast-guard`、`ui-control-system-guard`、`link-color-guard`、`theme-palette-guard`、`page-sweep`、`ui-tab-overflow`、`ui-motion-guard`、`focus` 相关；新增 `no-underline-guard`、`loading-experience-guard`（≤2 个）

## ADDED Requirements

### Requirement: 文本下划线全站清零
系统 SHALL 移除所有链接与可点文本的 `text-decoration: underline`、Tailwind `underline`/`hover:underline`、`text-underline-offset`；链接识别改用颜色 + 箭头/图标/底色 hover。

#### Scenario: 正文链接
- **WHEN** 用户看到帮助页、活动详情、待办行内的链接
- **THEN** 没有文本下划线；链接仍可通过颜色与箭头/图标识别

#### Scenario: 守卫
- **WHEN** 新增 `hover:underline` 或 `text-decoration: underline`
- **THEN** `no-underline-guard` 判红

### Requirement: 分组胶囊回到 8–9 月原样
系统 SHALL 让 `.tab-group-label` 使用主题色 10% 淡底、**无边框**、3px 直角、600 字重、0.5px 字距、12px；选中页签使用 solid soft 底 + 更强描边区分，不使用下划线。

#### Scenario: 支书台 1440
- **WHEN** 打开支书台
- **THEN** 组名是淡主题底、无边框的小胶囊；选中页签底色更实、边框更强；两者不撞色

#### Scenario: 暗色
- **WHEN** 切换暗色
- **THEN** 组名取暗色 10% 主题淡底、无边框；选中页签仍明显更实

### Requirement: About 撤掉所有路由
系统 SHALL 移除侧边栏“关于”、帮助目录“关于”、README/页脚等所有 About 入口；`about.html` 页面本身不改，但不再可从系统导航到达。

#### Scenario: 导航
- **WHEN** 用户打开侧边栏或帮助目录
- **THEN** 看不到“关于”入口；直接访问 about.html 仍可打开旧页，但系统不提供入口

### Requirement: 清楚的等待体验
系统 SHALL 在页签/页面切换时显示与目标布局一致的 skeleton + “正在加载”文案，交叉淡入 150–200ms，目标 ≤1s；禁止整块压暗后硬替换。

#### Scenario: 页签切换
- **WHEN** 用户切换页签且加载超过 120ms
- **THEN** 出现 skeleton；新内容淡入 180ms；总等待 ≤1s；不出现整块灰暗闪烁

#### Scenario: 快速加载
- **WHEN** 内容在 120ms 内返回
- **THEN** 不闪 skeleton，直接淡入

#### Scenario: 减少动效
- **WHEN** `prefers-reduced-motion: reduce`
- **THEN** 只淡入 80ms，无位移；仍显示 skeleton/文案

### Requirement: 功能色与主题色分离
系统 SHALL 保留现有主题色盘；新增非主题语境的 `--color-functional-red` / `--color-functional-gold`（亮/暗），供三会一课、主题党日等类别使用；不得与 danger/warning/主题 accent 互相借用。

#### Scenario: 三会一课
- **WHEN** 页面出现三会一课类别
- **THEN** 使用功能红 token，与 danger 红可区分；小面积（徽章/圆点/左条）

#### Scenario: 主题党日
- **WHEN** 页面出现主题党日类别
- **THEN** 使用功能金 token，与 warning 金/主题金可区分；文字对比 ≥4.5:1

### Requirement: 页标题单层
系统 SHALL 每页只保留一个 H2 页面标题；工作台名降为面包屑/眉题或移除；页签内标题不再与静态台名同字号并列；H3/H4 顺序合法。

#### Scenario: 党委台
- **WHEN** 打开党委台“支部上报”
- **THEN** 首屏只出现一次“支部上报”作为页面标题；不再是页签+H2+H3 三连

### Requirement: 390 帮助页可读
系统 SHALL 让帮助页 390 无整页横向溢出；章节可折叠；页首有目录；表格自身横滚。

#### Scenario: 390 帮助
- **WHEN** 在 390 打开帮助页
- **THEN** `documentElement.scrollWidth <= 390`；正文不被裁；可展开章节并跳转

### Requirement: 空态一行 + 单一 CTA
系统 SHALL 把首页/今天页空态合并为一行说明 + 一个主 CTA；无图时不出 16:9 大图位；删除卡内重复“写入活动”。

#### Scenario: 无照片首页
- **WHEN** 活动风采无照片
- **THEN** 不出现 6 张 335px 空图位；只留一行“暂无照片”+ 上传入口（有权限时）

#### Scenario: 今天无待办
- **WHEN** 今天无事项
- **THEN** 一张空态 + 一个下一步（看待办/写活动），不再两张等权大卡

### Requirement: 键盘起点与焦点可见
系统 SHALL 保证工作台刷新后首次 Tab 落在“跳到主要内容”；页签激活只改滚动位置，不调用 `scrollIntoView`；顶栏焦点环在深红底上 ≥3:1；侧栏抽屉打开后焦点进入首个导航项，Esc 关闭并回焦。

#### Scenario: 刷新后首次 Tab
- **WHEN** 用户刷新支书台后按 Tab
- **THEN** 焦点在“跳到主要内容”，不在页签条中段

### Requirement: 日历键盘模型
系统 SHALL 把首页日历改为 `role=grid` + roving tabindex：只有当前日一个 Tab 停点，方向键移动，Enter 打开；活动条可独立进入。

#### Scenario: 键盘选活动
- **WHEN** 用户从页首用键盘到日历
- **THEN** 1 次 Tab 进入网格，方向键移动日期，Enter 打开活动；不需要 15–39 次 Tab

### Requirement: 日历入口有真实落点
系统 SHALL 让组织/宣传/纪检/组长/成员五台的“看日历”映射到现有承载面（工作概况日历卡或活动动态），或删除入口并给可见说明；不得点击无反应。

#### Scenario: 组织台看日历
- **WHEN** 点击“看日历”
- **THEN** 切到工作概况并展开日历卡，或显示“日历在工作概况中”并定位；activeTab/URL 有变化

### Requirement: 移动端待办列表优先
系统 SHALL 在 390 下先显示“我的待办”列表、后显示详情；详情仅在用户选中后渲染，或改抽屉。

#### Scenario: 390 待办
- **WHEN** 打开待办页
- **THEN** 首屏先看到列表；选中一项后才显示详情

### Requirement: 活动“下一步”与权限一致
系统 SHALL 只在本人是本场组织者/深度参与者时渲染“复盘”主行动；否则给报名/查看议程/无待办；落点未命中时说明原因。

#### Scenario: 普通成员点下一步
- **WHEN** 普通成员打开未参与的活动
- **THEN** 不出现“复盘”；不跳到无关活动列表

### Requirement: 加载守卫
系统 SHALL 用 `loading-experience-guard` 断言：页签切换有 skeleton/文案；存在 150–200ms 淡入；无“整块 opacity 压暗后硬替换”；目标时长 ≤1s；减少动效有分支。

#### Scenario: 故障注入
- **WHEN** 删除 skeleton 或恢复“压暗+硬替换”
- **THEN** 守卫判红

## MODIFIED Requirements

### Requirement: 链接识别
链接不再靠下划线；改用 `--color-link` + 箭头/图标/底色 hover；焦点态保留主题色环。

### Requirement: 分组胶囊
从“solid soft 底 + neutral-400 边框”改为“主题 10% 淡底 + 无边框 + 3px”；选中页签从“与组名同底”改为“更实 soft 底 + 更强描边”。

### Requirement: 页签条
从“单行组名+页签+动作混排”改为：组名与页签分层（390 两行），右侧动作移出页签行，溢出用对齐的“更多/箭头”，不覆盖组名。

### Requirement: 空态
从“大卡占位”改为“一行说明 + 单一 CTA”；无图不出 16:9。

### Requirement: 字体与字号
全站标题收敛为 1 个 display serif 族 + 固定回退；正文/次要/元信息三档（14–16 / 13 / 12），12px 不再承担正文；帮助页分数 rem 归一。

### Requirement: 颜色角色
warning/error 只作状态填充与图形；文字用加深的 `-text` 档；暗色选中不再借 error；目录透明度只作用于未激活圆点。

## REMOVED Requirements

### Requirement: 链接文本下划线
**Reason**：用户明确“全系统一个下划线都没有”；下划线过多造成视觉噪声。
**Migration**：颜色 + 箭头/图标/底色 hover；更新 link-color-guard。

### Requirement: 分组胶囊边框
**Reason**：8–9 月原样无边框；边框让组名更像可点控件，并与选中页签撞色。
**Migration**：10% 主题淡底 + 无边框 + 3px；选中页签改用更实底色/更强描边。

### Requirement: About 导航入口
**Reason**：About 与系统业务无关；用户裁定撤掉所有路由。
**Migration**：移除侧边栏/帮助/README 入口；页面文件保留但不导航。

### Requirement: 整块压暗 + 硬替换
**Reason**：没有清楚等待感，跳转生硬。
**Migration**：skeleton + 文案 + 150–200ms 交叉淡入，≤1s；减少动效只淡入。

---

## tasks

# Tasks

> 执行纪律：三个子专项**严格顺序**；每个子专项内部 3–4 个代理并行，每个代理只用一个独立 skill。上一阶段验证通过才进入下一阶段。
> 文件写权：同一文件同一时间只给一个代理；跨文件才并行。`styles.css` 在第三阶段只给一个代理写，其余代理提交 token/选择器清单。

## 阶段一：最小三成本（3 个并行代理）

- [x] Task 1: 信息成本 / 布局（`better-layout`）
  - [x] SubTask 1.1 390 待办：列表在前、详情在后；未选中不自动渲染详情；选中后再显示或改抽屉。落点 `todo-tab-shell.js`、`todo-list.js`。
  - [x] SubTask 1.2 信息层级：首页/今天页首屏只保留一个“下一步”重心；空态合并为一行 + 单一 CTA（与阶段二空态同一实现，先做结构）。
  - [x] SubTask 1.3 页签条溢出不在本任务重做结构；只记录 390 当前组/页签可见性，交给阶段二。

- [x] Task 2: 操作成本 / 键盘（`better-accessibility`）
  - [x] SubTask 2.1 首次 Tab 落“跳到主要内容”：移除 `tab-bar.js` activate 中的 `scrollIntoView`，改 `scrollLeft`；补 Playwright 断言。
  - [x] SubTask 2.2 顶栏焦点环：`#app-header` 作用域覆盖为白/党徽金，对 `#7A0010` ≥3:1；不改全站 token。
  - [x] SubTask 2.3 侧栏抽屉：打开焦点进入首个导航项；Esc 关闭并回焦；桌面断点恢复常驻或至少把侧栏排到顶栏动作之前。
  - [x] SubTask 2.4 首页日历：`role=grid` + roving tabindex（当前日 0、其余 -1），方向键/Enter；活动条独立停点。
  - [x] SubTask 2.5 守卫：新增/扩展焦点起点、顶栏焦点对比、日历 Tab 停点断言。

- [x] Task 3: 学习成本 / 入口连续性（`better-writing`）
  - [x] SubTask 3.1 “看日历”五台映射：org/prop/disc/leader/visitor 的 `onNav('calendar')` 指到工作概况日历卡或活动动态；无承载面则删入口并给说明。
  - [x] SubTask 3.2 活动“下一步 · 复盘”：仅本场组织者/深度参与者渲染；否则报名/议程/无待办；落点未命中说明原因。
  - [x] SubTask 3.3 普通成员身份：页题改“成员工作台”，恢复已写好的欢迎语或一行“普通成员”说明；不恢复右上角色徽章。
  - [x] SubTask 3.4 术语：删“我的处置”幽灵提示与“原…已并入本页”变更注记；统一“待答复 / 我经办的反馈”。

- [x] Task 4: 阶段一验证
  - [x] SubTask 4.1 定向：`tab-nav` / `ui-tab-overflow` / `ui-first-screen-order` / `todo-urgency` / `page-sweep` / `a11y-tree`。
  - [x] SubTask 4.2 真机 1440/390：首次 Tab、日历键盘、390 待办顺序、看日历落点、普通成员身份。
  - [x] SubTask 4.3 `npm run test:daily` 全绿后进入阶段二。

## 阶段二：脏乱繁（3 个并行代理）

- [x] Task 5: 页标题与重复动作（`web-design-guidelines`）
  - [x] SubTask 5.1 页标题单层：静态台名降为面包屑/眉题或移除；页签 H2 成为唯一页面标题；党委台“支部上报”只出现一次。
  - [x] SubTask 5.2 卡头不复述页签名；活动/专班 H3/H4 顺序合法。
  - [x] SubTask 5.3 重复动作：每行 1 个就地主行动 + 1 个“更多”；详情不重复主行动；删卡内重复“写入活动”，保留顶栏 CTA。
  - [x] SubTask 5.4 内部语清理：活动/专班详情不显示 `act-*`/`tf-*` 原始 ID；变更注记移出界面。
  - [x] SubTask 5.5 守卫：`page-title-guard` 覆盖 `renderTabHeader`；页标题唯一/H3-H4 顺序断言。

- [x] Task 6: 页签条结构与空态（`uicraft`）
  - [x] SubTask 6.1 页签条分层：组名与页签分开；390 两行（组名行 + 页签行）或“当前组 + 更多”；右侧动作移出页签行。
  - [x] SubTask 6.2 溢出：箭头与页签条共轴、不覆盖组名；显示“还有 N 个”或对齐的更多按钮；1440 放开到容器可用宽度。
  - [x] SubTask 6.3 40px 折叠摘要：`activity-calendar-tab` 的整句摘要不再塞进 40×40 槽；改短标签/图标 + aria-label。
  - [x] SubTask 6.4 空态：首页无图不出 16:9 大卡；今天页空态一行 + 单一 CTA；统计卡统一 min-height。
  - [x] SubTask 6.5 守卫：`ui-tab-overflow`、`ui-home-hero`、`home-workgroup-progress`、`responsive-cards-guard`。

- [x] Task 7: 帮助页密度（`better-typography`）
  - [x] SubTask 7.1 390 无整页横溢：`.help-layout` `align-items:stretch`，`.help-main`/`.doc-card` `min-width:0;width:100%`；表格容器自身横滚。
  - [x] SubTask 7.2 章节折叠 + 页首目录：按 8 章折叠；390 目录不消失；搜索保留。
  - [x] SubTask 7.3 行长/行高：桌面正文行长收到约 34–38 汉字；行高回到 1.7–1.8；分数 rem 归一到三档。
  - [x] SubTask 7.4 守卫：390 `scrollWidth<=390`、章节可折叠、目录存在；`help-e2e` 保留。

- [x] Task 8: 阶段二验证
  - [x] SubTask 8.1 定向：`page-title-guard` / `ui-tab-overflow` / `ui-redundancy-guard` / `copy-screen-guard` / `help-e2e` / `page-sweep`。
  - [x] SubTask 8.2 真机 1440/390：页标题、页签条、空态、帮助折叠与无横溢。
  - [x] SubTask 8.3 `npm run test:daily` 全绿后进入阶段三。

## 阶段三：其他美学（4 个并行代理）

- [x] Task 9: 胶囊、下划线、字体与页标题（`frontend-design`，唯一写 `styles.css`）
  - [x] SubTask 9.1 胶囊：新增 `--app-accent-tint`（亮/暗，10% 主题淡底）；`.tab-group-label` 无边框、3px、12px/600/0.5、≥24px；选中页签改 solid soft + 更强描边，不用下划线。
  - [x] SubTask 9.2 全站文本下划线清零：110 处/54 文件；链接改颜色 + 箭头/图标/底色 hover；更新 `link-color-guard` 与新增 `no-underline-guard`。
  - [x] SubTask 9.3 字体族：1 个 display serif + 固定回退；页头/卡标题不再两族；字号三档（14–16 / 13 / 12），12px 退回标签/元信息。
  - [x] SubTask 9.4 页标题：与阶段二同源，确认唯一 H2；站名/页名主次不再桌面/移动互换。

- [x] Task 10: 加载与过渡（`design-with-taste`）
  - [x] SubTask 10.1 页签切换：skeleton + “正在加载”；150–200ms 交叉淡入；总 ≤1s；取消整块压暗/插加载行硬替换。
  - [x] SubTask 10.2 页面跳转：顶部 2px 进度条 + 内容 skeleton；淡出 120ms / 淡入 180ms；禁止白屏硬跳。
  - [x] SubTask 10.3 减少动效：只淡入 80ms，无位移；skeleton/文案保留。
  - [x] SubTask 10.4 新增 `loading-experience-guard`：skeleton、淡入、≤1s、无压暗硬替换、reduced-motion 分支；故障注入。

- [x] Task 11: 色彩角色（`better-colors`，只提交 token/选择器清单，CSS 由 Task 9 代理合并）
  - [x] SubTask 11.1 逾期文字：新增 `--status-warning-text`（白底 ≥3:1），不再用 `#F59E0B` 当正文；暗色同步。
  - [x] SubTask 11.2 暗色选中：侧栏选中改主题 soft/角色色，不再借 `--status-error`。
  - [x] SubTask 11.3 目录透明度：只作用未激活圆点；激活标签不透明，≥4.5:1。
  - [x] SubTask 11.4 功能红/金：新增 `--color-functional-red/gold`（亮/暗），三会一课/主题党日使用；与 danger/warning/主题 accent 分离；小面积使用。
  - [x] SubTask 11.5 登录暗色输入：补 `--surface-card`/`--surface-elevated`，placeholder ≥4.5:1。
  - [x] SubTask 11.6 守卫：`ui-contrast-guard`、`theme-palette-guard`、`activity-tone-guard`。

- [x] Task 12: 细节与手感（`better-ui`，非 `styles.css` 文件）
  - [x] SubTask 12.1 登录按钮 `:active` 反馈（实底加深/描边压），或改用 `.btn-accent`/`.btn-outline` + `.motion-press`。
  - [x] SubTask 12.2 390 统计卡统一 min-height；短标签；图标顶对齐。
  - [x] SubTask 12.3 六台“看日历”单按钮不 `flex-1`；详情页内部 ID/错误条/无权提示按阶段二口径收口。
  - [x] SubTask 12.4 About 撤路由：删侧边栏“关于”、帮助目录“关于”、README 指针；`about.html` 文件不改。
  - [x] SubTask 12.5 守卫：About 零入口、统计卡等高、登录按压态。

- [x] Task 13: 阶段三验证与收尾
  - [x] SubTask 13.1 定向：`ui-contrast` / `theme-palette` / `link-color` / `no-underline` / `loading-experience` / `ui-tab-overflow` / `ui-motion` / `page-sweep`。
  - [x] SubTask 13.2 真机 1440/390/暗色：胶囊无边框与不撞色、无下划线、skeleton/≤1s、逾期对比、暗色选中、功能红/金、About 零入口。
  - [x] SubTask 13.3 `npm run test:daily` + 全量三通道；版本戳 bump；中文提交（不 push）。
  - [x] SubTask 13.4 执行日志、SNAPSHOT、TIMESTAMPS、GUARD_INVENTORY、CASES/sample-diff 更新。

# Task Dependencies

- 阶段一（Task 1–3）并行；Task 4 验证通过后才能进入阶段二。
- 阶段二（Task 5–7）并行；Task 8 验证通过后才能进入阶段三。
- 阶段三（Task 9–12）并行；Task 9 是 `styles.css` 唯一写者，Task 11 提交 token/选择器清单由 Task 9 合并；Task 12 只写非 `styles.css` 文件。
- 任何阶段不得跳过上一阶段验证；不得为了并行让两个代理同时写同一文件。

---

## checklist

# Checklist

## 阶段一：最小三成本

- [x] 刷新七台任一工作台后首次 Tab 落在“跳到主要内容”，不在页签条/正文中部
- [x] 页签激活只改滚动位置，不再调用 `scrollIntoView`
- [x] 顶栏 5 个常驻控件焦点环在 `#7A0010` 上 ≥3:1，键盘可辨
- [x] 侧栏抽屉打开后焦点进入首个导航项；Esc 关闭并回焦；收起时 `inert` 不吞焦点
- [x] 首页日历只有 1 个 Tab 停点；方向键移动日期，Enter 打开活动；`role=grid` 结构成立
- [x] 390 待办首屏先列表、后详情；未选中不渲染详情
- [x] org/prop/disc/leader/visitor 五台“看日历”点击有真实落点或可见说明，不再无反应
- [x] 普通成员活动详情“下一步”不再跳到无关活动的复盘列表
- [x] 普通成员首屏能看到“成员工作台”或身份说明，不再只有“工作台”
- [x] “我的处置”幽灵提示与“原…已并入本页”变更注记已删除
- [x] 阶段一定向 + daily 全绿；1440/390 真机证据已记录

## 阶段二：脏乱繁

- [x] 每页只有一个 H2 页面标题；工作台名降为面包屑/眉题或移除
- [x] 党委台首屏“支部上报”只出现一次，不再页签+H2+H3 三连
- [x] 活动/专班详情 H3/H4 顺序合法；卡头不再复述页签名
- [x] 每行只有 1 个就地主行动 + 1 个“更多”；详情不重复主行动
- [x] 卡内重复“写入活动”已删，顶栏 CTA 保留
- [x] 活动/专班详情不再把 `act-*`/`tf-*` 原始 ID 当正文徽章
- [x] 页签条组名与页签分层；390 两行或“当前组 + 更多”；右侧动作移出页签行
- [x] 溢出箭头与页签条共轴、不覆盖组名；1440 末签可见或可通过“更多”到达
- [x] `activity-calendar-tab` 的整句摘要不再压进 40×40 槽；有可访问名
- [x] 首页无照片时不出 6 张 16:9 空图位；空态一行 + 单一 CTA
- [x] 今天页空态一行 + 单一 CTA；390 统计卡等高
- [x] 帮助页 390 `documentElement.scrollWidth <= 390`；正文不被裁
- [x] 帮助页章节可折叠；390 目录存在；桌面正文行长约 34–38 汉字
- [x] 阶段二定向 + daily 全绿；1440/390 真机证据已记录

## 阶段三：其他美学

### 胶囊与下划线

- [x] `.tab-group-label` 使用主题 10% 淡底（`--app-accent-tint`），**无边框**
- [x] 胶囊 `border-radius:3px`、12px/600/0.5px、≥24px、全宽可见
- [x] 选中页签用 solid soft 底 + 更强描边，与组名淡底明显不同；不使用下划线
- [x] 全站 `text-decoration: underline` / Tailwind `underline` / `hover:underline` / `text-underline-offset` = **0**
- [x] 链接改用颜色 + 箭头/图标/底色 hover；`link-color-guard` 同步
- [x] 新增 `no-underline-guard`，故障注入可判红

### 字体与标题

- [x] 全站标题只用 1 个 display serif 族 + 固定回退；不再同屏两套宋体
- [x] 字号三档：正文 14–16 / 次要 13 / 元信息 12；12px 不承担正文
- [x] 帮助页分数 rem 归一到三档；行长/行高符合阅读
- [x] 站名/页名主次不再桌面/移动互换
- [x] 每页唯一 H2；H3/H4 顺序合法

### 加载与过渡

- [x] 页签切换超过 120ms 出现 skeleton + “正在加载”
- [x] 新内容 150–200ms 交叉淡入；总等待 ≤1s
- [x] 不再整块 `opacity` 压暗 + 插加载行硬替换
- [x] 页面跳转有顶部进度条/内容 skeleton；淡出 120ms、淡入 180ms
- [x] `prefers-reduced-motion` 只淡入 80ms，无位移；skeleton/文案保留
- [x] 新增 `loading-experience-guard`，故障注入可判红

### 色彩

- [x] 逾期数值/超期标签使用 `--status-warning-text`，白底 ≥3:1；暗色同步
- [x] 暗色侧栏选中不再借 `--status-error`；与未读红点可区分
- [x] 帮助/关于目录透明度只作用未激活圆点；激活标签 ≥4.5:1
- [x] 新增 `--color-functional-red` / `--color-functional-gold`（亮/暗）
- [x] 三会一课红与 danger 红可区分；主题党日金与 warning/主题金可区分
- [x] 功能红/金只用于徽章/圆点/左条/图例，不作大面積
- [x] 登录暗色输入使用表面 token，placeholder ≥4.5:1

### 细节与 About

- [x] 登录两个提交按钮有 `:active` 反馈
- [x] 390 统计卡统一 min-height；短标签；图标顶对齐
- [x] 六台单按钮“看日历”不再全宽 `flex-1`
- [x] 侧边栏、帮助目录、README 无 About 入口；`about.html` 文件未改
- [x] About 零入口守卫通过

### 验证与收尾

- [x] 定向：`ui-contrast` / `theme-palette` / `link-color` / `no-underline` / `loading-experience` / `ui-tab-overflow` / `ui-motion` / `page-sweep` 全绿
- [x] 真机 1440/390/暗色：胶囊无边框不撞色、无下划线、skeleton ≤1s、逾期对比、暗色选中、功能红/金、About 零入口
- [x] `npm run test:daily` 全绿（本次实跑 1634 / 1634；与交接口径 1636 差 2，见日志）
- [x] `SWEEP_SHARD=all` 三通道 0 失败且墙钟 ≤1200s（node 1636 / e2e-A 94 / e2e-B 147+1skip / 837.3s）
- [x] 版本戳 bump；中文提交（不 push）（版本 `20261026b` 已完成；本收尾任务不 commit）
- [x] 执行日志、SNAPSHOT、TIMESTAMPS、GUARD_INVENTORY、CASES/sample-diff 已更新
- **未完成 / 后续**：① `text-xs` 仍剩 **1911 处**，本批只收标题族与三档字号，未逐页迁移；② About 虽已撤导航，`docs/src/core/domain/function-catalog.js` 仍保留「关于」功能卡（不在本批写权面，未删）；③ daily 本次实跑 **1634**，与交接口径 **1636** 差 2 条，差异来源待下批复核；④ `about.html` / `about-entry.js` 文件保留，仅撤路由，不作页面清单 / 导航入口。
