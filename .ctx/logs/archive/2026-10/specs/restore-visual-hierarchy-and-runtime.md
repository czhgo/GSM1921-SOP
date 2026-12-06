# restore-visual-hierarchy-and-runtime

> 原目录 `2026-10/specs/restore-visual-hierarchy-and-runtime/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 视觉层级、色彩分工与运行时竞态修复 Spec

## Why

支书抽样发现的问题不是孤立审美：分组胶囊「没恢复」其实是 CSS 存在但 `≤1280px` 直接隐藏、底色与页面底仅 1.06:1、高度 18px；竖条与文字实际只有 4px（`gap:4px !important` 压掉 `gap-2`）；`btn-ghost` 自被判「无边框不可辨识」后仍有 79 处在当动作按钮，hover 色差 1.06–1.11:1；全仓 0 处 `table-layout`，末列吃掉全部余量，造成「向后伸展」；色彩引用中性 : 强调 : 状态 : 类别 ≈ 4.9 : 2.4 : 0.8 : 1.0，同屏只剩一个主题色相。

运行时侧同样有结构性根因：Tab 点击使用**冻结的 renderCtx**；`_renderCurrentTab` 不清 `dataset.currentTab` 导致守卫跳过骨架、静默空渲染；异步 render 后写覆盖；loading 占位 `pointer-events:none` 且不超时；`calendar-tab` 把绑定标记挂在持久容器上，切走再回来筛选控件永久变哑。首屏至少有 1 个 600ms 硬等待、两次全库 `loadDB`、两次全量种子修复与派生；鼠标卡帧不是 `mousemove`（全仓 0 个），而是日历 hover 浮窗「写 DOM→读布局」、全局 MutationObserver 扫全部 select、以及每次 `setState` 整块重建。

**方向修正（支书裁定）**：不是否定现有主题色盘——现有 7 主题 × 亮/暗 × 9 token 的色盘是已经跑通且值得推广的资产；问题在于**功能色没有获得与主题色同等自觉的规则层**。本批要把「主题色层」与「功能色层」并列成两套可复用规则，而不是回到 5–6 月的自由配色。

## What Changes

- **BREAKING**：容器语义收敛——`section` 只用于有 `aria-label` 的分区地标；`div` 只作通用容器；同一 class 不得同时承载「可交互摘要」与「只读摘要」。`metric-band` 拆 `--static` / `--interactive` 两档。
- **BREAKING**：Tab 分组胶囊**在所有宽度可见**：不设 1024/1280 隐藏阈值；窄屏缩小内边距与字号、让页签条横向滚动，组名仍可见；形状对比 ≥1.5:1，高度 ≥24px。
- **BREAKING**：按钮三档——动作按钮必须有描边或底色；纯文字动作必须有下划线或箭头（箭头不得 `neutral-400`）；图标按钮 32 视觉 + 44 命中；行载体必须有可见 hover 或左条。`btn-ghost` 只允许作非动作行载体。
- **BREAKING**：色彩双层制——主题色层（沿用并推广现有 7×2×9 色盘，只承担主行动/选中/链接/身份标签）＋功能色层（状态 4 色、类别 3 色、身份色，只在小面积使用）；两层各有 token、暗色值与守卫，不互相借用。
- **BREAKING**：详情跳转改为**按最小三成本的显式路由规则**：不是所有点击都一步直达，也不是全部先落工作台；每个入口必须声明 `direct | locate`，由上下文、对象、角色决定，并有矩阵与守卫。
- **BREAKING**：链接问题全量修复——全站单一链接色；帮助链接、速查链接、角色色链接全部并入；可点箭头不得用最浅中性色；链接必须有可感知的静态线索。
- `table-layout: fixed` + 显式列模板用于工作概况等工作表；移动端动作列改 `flex-start`。
- 运行时：renderCtx 改为取最新 state；统一 render 生命周期（seq + 去重 + 清标记 + await + 错误可见 + loading 超时恢复）；删除持久容器绑定标记；关键性能（600ms 可配、去双 loadDB、首屏只派生一次）。
- 规范：`DESIGN_SYSTEM` 增 SD-41…SD-46（含主题色盘推广与功能色层）；`CASES.md` 增 CASE-DESIGN-020…024；`PRODUCT_IA` 增详情路由矩阵。

## Impact

- Affected specs：`DESIGN_SYSTEM`（§2.8–2.14 色彩、§4 控件、§4.18 卡内构成、§10 落点、§12.15）、`CASES`、`PRODUCT_IA`、`TERMINOLOGY`（新增「直达 / 定位 / 功能色层」）。
- Affected code：
  - 运行时：`components/shell/{tab-bar.js,workspace-shell.js}`、`core/boot/{bootstrap.js,state.js}`、`entries/workspace/*-entry.js`、`entries/tabs/secretary/{calendar-tab.js,overview-tab.js}`、`data/{data-loader.js,mock-adapter.js}`、`services/core/mock.js`
  - 视觉：`styles.css`、`components/governance/work-overview.js`、`components/record/todo-tab-shell.js`、`entries/tabs/today/today-tab.js`
  - 色彩：`core/domain/constants.js`、`styles.css` LAYER 0–4、`components/ui/*`
  - 链接与详情：`entries/pages/{activity-entry.js,archive-entry.js}`、`components/record/{taskforce-view.js,inspector.js}`、`entries/tabs/**`
  - 守卫：`ui-control-system-guard`、`theme-palette-guard`、`link-color-guard`、`docs-governance-guard`、`page-sweep`、`click-cost`、新增路由/运行时断言（≤2 个守卫文件）

## ADDED Requirements

### Requirement: 主题色层与功能色层并列
系统 SHALL 把现有主题色盘（7 主题 × 亮/暗 × 9 token）作为标准层保留并推广；功能色层 SHALL 有独立 token、暗色值与使用边界；两层不得互相借用。

#### Scenario: 主题色不被功能色污染
- **WHEN** 用户切换任意主题
- **THEN** 主行动、选中、链接、身份标签随主题变化；状态/类别色保持不变；暗色下类别红与 danger 可区分

#### Scenario: 功能色只在功能位
- **WHEN** 页面出现状态或活动类别
- **THEN** 只用徽章/圆点/左条/图例等小面积；栏目头、表单区、正文链接不再借状态色

### Requirement: 容器语义唯一
系统 SHALL 让同一视觉类只承担一种语义：可交互摘要用 `button`/`a` 并带 `--interactive` 档；只读摘要用 `span`/`div` 并带 `--static` 档；`section` 必须有可访问名。

#### Scenario: 工作概况摘要带
- **WHEN** 用户看到「逾期 / 待办 / 在办 / 待答复」
- **THEN** 可点的三项有边框或底色与 hover，纯展示项无 hover；读屏听到 `group` 或 `region` 与视觉一致

### Requirement: 分组胶囊全宽可见
系统 SHALL 在所有受支持宽度显示分组胶囊；窄屏通过缩小内边距/字号与页签条横向滚动容纳，不得用 `display:none` 隐藏组名。

#### Scenario: 390 手机
- **WHEN** 用户在 390px 打开支书台
- **THEN** 仍能看到「总览 / 我的职责 / 协作与知情 / 制度与答复」四枚胶囊（可缩小），页签可横向滑动

### Requirement: 控件与内容可区分
系统 SHALL 让每个可点元素至少具备一种静态线索：描边、底色、下划线、箭头或可见 hover（色差 ≥1.2:1）；`cursor:pointer` 不算线索。

#### Scenario: 写入活动
- **WHEN** 用户看「今天」页
- **THEN** 「写入活动」有描边或底色，与「看日历」同档；不再像纯文字

### Requirement: 链接单一色与全量修复
系统 SHALL 全站只使用一个链接色（来自主题 soft-text）；帮助链接、速查链接、角色色链接全部并入；链接必须有下划线或箭头等非颜色线索；箭头不得用 `neutral-400`。

#### Scenario: 帮助页链接
- **WHEN** 用户在帮助页看到「去设置」等链接
- **THEN** 与工作台链接同色同线索，不再出现蓝色/角色色链接

### Requirement: 表格列宽有模板
系统 SHALL 对工作概况等工作表使用 `table-layout: fixed` + 显式列宽；动作列内容在 1440/1280 下贴列尾；≤640 卡片化时动作列 `justify-content:flex-start`。

#### Scenario: 1440 工作分工表
- **WHEN** 表格 5 列渲染
- **THEN** 末列不再吃掉全部余量，按钮与「待处理」标签对齐

### Requirement: 详情路由按最小三成本
系统 SHALL 为每个对象入口声明 `direct`（直达详情页）或 `locate`（先落工作台/对应 tab 再定位），并用 `resolveObjectRoute({type,obj,viewer,entry})` 统一返回 `{mode, href, readOnly, reason}`。

规则：
- **direct**：通知/待办的动作、跨页分享/深链、对象是用户当前唯一任务、入口不在对象所属工作台内。
- **locate**：入口已在对象所属工作台（管理/聚合上下文），直达会丢失列表/筛选上下文；或角色需要在工作台内继续多步操作；或对象处于预览态。
- **不可点**：无 id、无权限、无承载面。

#### Scenario: 支书从活动管理点活动
- **WHEN** 支书在「活动管理」点日历条目
- **THEN** 走 `locate`：同页 inspector 预览，并提供「打开完整页」；不强制整页跳走

#### Scenario: 成员从通知点活动
- **WHEN** 成员在通知详情点对象卡
- **THEN** 走 `direct`：进入 `activity.html?id=`，因为通知不在活动工作台上下文内

#### Scenario: 组织台点专班
- **WHEN** 组织委员在「专班管理」点专班卡
- **THEN** 走 `locate`：同页面板预览 + 「打开完整页」；分享/深链仍直达 `taskforce.html?id=`

### Requirement: 已归档只读且可查
系统 SHALL 保留已归档对象的详情入口，但详情页所有写口关闭，并显示「已归档，只读保留」；归档弹窗必须提供「打开完整页」。

#### Scenario: 已归档活动
- **WHEN** 支书打开已归档活动详情
- **THEN** 看不到成员编辑与写按钮；归档库弹窗有「打开完整页」

### Requirement: 详情入口有门
系统 SHALL 用同一路由函数判定可点性；缺 id、跨支部、无承载面时不得渲染可点入口；深链失败必须有可见提示。

#### Scenario: 跨支部深链
- **WHEN** 用户用其他支部的对象 id 打开详情
- **THEN** 显示「无权查看该对象」而不是照常渲染

### Requirement: Tab 渲染生命周期
系统 SHALL 保证「点击哪个 tab，最终渲染的就是哪个 tab 的最新数据」：renderCtx 每次取最新 state；render 有序号与去重；切换时清旧标记；失败可见；loading 超时恢复。

#### Scenario: 活动管理改月份后切走再切回
- **WHEN** 用户切月触发 setState，再切到别的 tab 并切回
- **THEN** 日历按最新月份渲染，不显示旧快照

### Requirement: 绑定幂等
系统 SHALL 把「已绑定」标记挂在会被重建的元素自身，或使用事件委托；挂在持久容器上的标记不得导致新控件失去监听。

#### Scenario: 活动管理筛选
- **WHEN** 用户离开活动管理再回来，操作关键词/类别/品牌/清除
- **THEN** 四个筛选控件仍然生效

### Requirement: 关键性能预算
系统 SHALL 让首屏内容出现不被固定 600ms 延迟硬推迟；每页只 hydrate 一次；首屏只执行一次种子修复与派生；loading 占位不得无限动画。

#### Scenario: 首屏
- **WHEN** 打开支书台
- **THEN** 内容出现前不再有 600ms 固定等待与第二次全库 loadDB；骨架不长期停留

## MODIFIED Requirements

### Requirement: 按钮族
`btn-ghost` 从动作族移除，仅保留为非动作行载体；动作按钮统一走 `btn-outline` / `btn-accent*`；纯文字动作加下划线或箭头。

### Requirement: 中性色
`neutral-400` 只用于装饰图标；数据零值、可点箭头、状态点改用 `neutral-600` 或主题 soft-text；正文对比 ≥4.5:1。

### Requirement: 间距
卡内分组采用 8px 组内 / 16px 组间；竖条与文字间距 8px；`metric-band` 项间 8–12px，不再用 0 间距 + 1px 线。

### Requirement: 色彩 token
`--functional-*` 改名 `--status-*`；`--accent-<role>` 与 `ROLE_COLORS` 合并为单一源；删除零消费者 token；新增 `--color-link`、`--color-border-subtle/strong`、`--color-text-*`、`--color-category-*`。

### Requirement: 守卫口径
`ui-control-system-guard` 断言「同 class 同语义 / 胶囊全宽可见 / 按钮三档 / 表格 fixed」；`theme-palette-guard` 断言「主题色与功能色分离、暗色类别≠状态、删 token 零引用」；`link-color-guard` 断言单一链接色；新增路由与运行时断言（renderCtx 最新、绑定幂等、loading 超时、入口 mode 声明）。

## REMOVED Requirements

### Requirement: 1280px 隐藏分组名
**Reason**：把设备预设当内容断点，导致「胶囊没恢复」。
**Migration**：全宽可见；窄屏缩小胶囊与页签条横滑。

### Requirement: `btn-ghost` 作为动作按钮
**Reason**：无底色无边框、hover 1.06:1，违反「控件与内容可区分」。
**Migration**：动作改 `btn-outline` / `btn-accent*`；纯文字动作加下划线/箭头。

### Requirement: 「所有入口都直达」或「所有入口都先落工作台」
**Reason**：两种一刀切都不满足最小三成本。
**Migration**：按 `direct | locate` 矩阵声明；同一入口只能声明一种。

### Requirement: 归档库弹窗作为唯一详情
**Reason**：与全页详情形成第 4 种承载面，且深链不校验归档状态。
**Migration**：弹窗保留为预览，补「打开完整页」；深链补状态校验与失败提示。

---

## tasks

# Tasks

> 边界：本批先修**正确性**，再修**视觉体系**，最后统一**详情入口**。顺序不可倒：渲染不稳时做视觉验收没有意义。
> 并行边界：Task 1（运行时）与 Task 3（视觉基础）文件不重叠，可并行；Task 2 依赖 Task 1；Task 4 依赖 Task 3 的间距/容器；Task 5 依赖 Task 3/4；Task 6 依赖 Task 3/5；Task 7 最后。

- [x] Task 1: 运行时正确性（Tab 渲染 / 绑定 / loading）
  - [x] SubTask 1.1 renderCtx 改为函数或每次点击取最新 state：`workspace-shell.js` 的 `_renderCtx(state)` 不得只在建栏时算一次；`tab-bar.js` 点击时用最新上下文。补一条可复现测试（切月 → 切走 → 切回）。
  - [x] SubTask 1.2 统一 render 生命周期：`_safeRender` 与 `_renderCurrentTab` 共用同一套（seq、`_renderInFlight` 去重、切换前清 `dataset.currentTab`、等待 Promise、失败可见、陈旧写回丢弃）；`activate()` 返回 Promise 或回调。
  - [x] SubTask 1.3 静默早退与无 catch 的 import 全部补可见错误：`ws-secretary-entry.js`、`overview-tab.js` 的动态 import、`calendar.js` 的节点缺失、各 tab 的容器缺失；统一显示「加载失败，重试」入口。
  - [x] SubTask 1.4 loading 超时恢复：占位 `pointer-events:none` 必须有超时（如 8s）与恢复；promise 永不落定时不得永久灰化；骨架无限动画在超时后停止。
  - [x] SubTask 1.5 绑定幂等：把 `calendar-tab.js` 的 `calFiltersBound`、`visitor/activities-tab.js` 的 `organizerEntryBound`、`org/talent-tab.js` 的 `talentJumpBound` 标记改挂到被重建的元素自身或改事件委托；补「离开再回来筛选仍生效」测试。
  - [x] SubTask 1.6 隐藏/回退页签可见说明：`resolveTargetTab` 回退首个 tab 时给 toast/页内说明，不得「点 A 亮 B」无提示。

- [x] Task 2: 关键性能（首屏 / 鼠标卡帧）
  - [x] SubTask 2.1 600ms 延迟改为可配置（默认降到 ≤120ms，测试/演示可调），并只在需要模拟网络的路径 await；首屏活动+任务并行等待不再硬推迟 600ms。
  - [x] SubTask 2.2 去双 `loadDB`：`workspace-shell.js:273-277` 与 `data-loader.js:58` 合并为一次；每页只做一次种子修复 + `applyDerivedFacts`。
  - [x] SubTask 2.3 首屏串行 await 收敛：`IssueStore.loadAll` / `MilestoneStore.loadAll` 不阻塞 tab 壳，改为壳后再取或并行；版本过期 reload 只在确实需要时触发。
  - [x] SubTask 2.4 鼠标卡帧三源：日历 hover 浮窗改为「先读后写」或 rAF 批处理、限制浮窗 box-shadow 面积；全局 MutationObserver 只观察必要容器或改为「新增 select 的父级」；`setState` 整块重建加去重/节流（与 Task 1.2 同源）。
  - [x] SubTask 2.5 给三条可测基线：首屏模块请求数、首屏内容出现时间、hover 帧间隔 p95；把读数写进执行日志（不设不可达目标，只记录改善）。

- [x] Task 3: 视觉基础（容器 / 间距 / 表格 / 胶囊）
  - [x] SubTask 3.1 容器语义：`metric-band` 拆 `--static` / `--interactive`；`.card` 的 `section` 只保留带 `aria-label` 的 8 处，其余统一 `div`；`.list-row` 四种载体登记为「展示行/导航行/动作行/主从行」并各给唯一类；删除 `section.metric-band` 与 `div[role=group].metric-band` 的混用。
  - [x] SubTask 3.2 间距：卡内分组 8px / 16px；`metric-band__item` `gap` 从 0 改 8–12px，去掉除首项外的左线；`todo-urgency-header` 4px→8px；`disclosure__body` 4px→8px。
  - [x] SubTask 3.3 竖条与中性色：`today-go` 的 gap 从被 `!important` 压成的 4px 改回 8px（改族口径或 `.today-go` 专属规则）；`neutral-400` 只留装饰，数据零值/可点箭头/状态点改 `neutral-600` 或主题 soft-text。
  - [x] SubTask 3.4 表格：`.wo-lines-table` 与 `.data-table` 关键表加 `table-layout: fixed` + 列宽模板（工作分工/负责人/在办/逾期/待处理）；末列内容贴列尾；≤640 卡片化时动作列 `justify-content:flex-start`；首列 `nowrap` 保留但给最大宽。
  - [x] SubTask 3.5 分组胶囊：**所有宽度可见**，不设 1024/1280 隐藏阈值；窄屏缩小内边距/字号并让页签条横向滚动；形状对比 ≥1.5:1（描边或更深底），高度 ≥24px；删除 `display:none` 规则。
  - [x] SubTask 3.6 守卫：`ui-control-system-guard` 增「同 class 同语义」「胶囊全宽可见且高度 ≥24」「关键表 fixed」；`docs-governance` 的卡头断言不回归。

- [x] Task 4: 色彩分工（主题色层 + 功能色层）
  - [x] SubTask 4.1 主题色层推广：把现有 7 主题 × 亮/暗 × 9 token 写成可复用标准（适用范围、状态组合、禁止借用项），在设计系统中单列「主题色层」；不改动已验证的色盘值，只补表达规则与消费者清单。
  - [x] SubTask 4.2 功能色层：`--functional-*` → `--status-*`；新增 `--color-category-*`、`--color-identity-*`、`--color-link`、`--color-border-subtle/strong`、`--color-text-primary/secondary/tertiary`；功能色只在徽章/圆点/左条/图例使用。
  - [x] SubTask 4.3 身份色单一源：`--accent-<role>` 与 `ROLE_COLORS` 合并；help / inspector / 角色卡只读同一值；删除 CSS 第二份值。
  - [x] SubTask 4.4 暗色分离：三会一课类别红/金与 danger/warning 分开取值；`badge--brand` 不再借 `--functional-error`；暗色对比重新测。
  - [x] SubTask 4.5 链接全量收口：`.help-note__link`、速查链接、角色色链接、about/help 内联蓝链全部并入 `--color-link`；链接必须有下划线或箭头；箭头不得 `neutral-400`；角色色只留左条/图标。
  - [x] SubTask 4.6 删除零消费者 token（`--accent-sky/indigo/violet/blue/emerald/amber`、`--status-live`、`--blue-hover`、`--sky-hover`、`--error-dark`、`--brand-amber-dark` 等 12 个）或在 token 表登记「保留理由」；`theme-palette-guard` 增「僵尸 token 零消费者」。
  - [x] SubTask 4.7 小面积恢复功能色：徽章/圆点/左条/图例恢复状态 4 色与类别 3 色；大面积仍中性；不得恢复渐变卡头与彩色按压；主题色盘本身不改。

- [x] Task 5: 按钮三档与可点性
  - [x] SubTask 5.1 定义并落地三档：动作按钮（描边/底色）、纯文字动作（下划线或箭头，箭头非 neutral-400）、图标按钮（32 视觉 + 44 命中）；行载体（可见 hover 或左条）。
  - [x] SubTask 5.2 清 `btn-ghost` 动作用法（79 处）：`today-tab` 的「写入活动/看日历/全部」、`work-overview` 的筛选 chip 与「去待办」行、`list-row` 动作行等按三档迁移；`btn-ghost` 只留非动作行载体。
  - [x] SubTask 5.3 hover/active 对比：`--surface-hover` 与页面底/卡片的色差 ≥1.2:1；可点行 hover 需同时改变底或边；焦点态保持主题色环。
  - [x] SubTask 5.4 守卫：`ui-control-system-guard` 增「btn-ghost 不得用于动作按钮」「纯文字动作必须有下划线或箭头」「图标按钮有 44 命中区」；`frontend-foundations-guard` 的伪可点断言扩展。

- [x] Task 6: 详情路由（直达 vs 定位）
  - [x] SubTask 6.1 新增 `resolveObjectRoute({type,obj,viewer,entry})` 纯函数：返回 `{mode:'direct'|'locate'|'none', href, readOnly, reason}`；矩阵覆盖 状态 × 入口 × 角色，并给每个入口标注「为什么不是另一种」。
  - [x] SubTask 6.2 落地 direct：通知/待办对象卡、跨页分享/深链、非所属工作台入口 → `activity.html?id=` / `taskforce.html?id=`；已归档仍 direct 但只读。
  - [x] SubTask 6.3 落地 locate：入口已在对象所属工作台（支书活动管理、组织台专班管理、成员项目分工等）→ 同页预览 + 「打开完整页」；不得整页跳走丢失筛选/列表上下文。
  - [x] SubTask 6.4 已归档只读：`activity-entry` 的 `canManageMembers` 纳入 `archived`；归档详情显示只读说明；组织台终态与归档库终态统一 `isTerminal`；归档弹窗补「打开完整页」。
  - [x] SubTask 6.5 门与提示：缺 id 不渲染可点入口；跨支部调用 `canViewObjectDetail` 并提示；归档库深链校验状态与失败提示；组织台 `?taskforceId=` 失败提示。
  - [x] SubTask 6.6 可点 affordance 与键盘：`taskforce-view`、`visitor/projects-tab` 卡、`inspector` 卡补 `role/tabindex/keydown`；宣传档案五类行补 hover/下划线/箭头；移除活动风采整卡 `cursor:pointer` 或整卡可点二选一。
  - [x] SubTask 6.7 守卫：新增/扩展 1 个「对象入口」断言（空 id、可点节点可键盘、已归档只读、每个入口必须声明 mode 且与实际 href 一致、同页不得出现两种完整详情面）。

- [x] Task 7: 规范、判例与验证
  - [x] SubTask 7.1 `DESIGN_SYSTEM` 增 SD-41（容器语义）、SD-42（胶囊可见）、SD-43（按钮三档）、SD-44（表格列模板）、SD-45（详情单一承载面）；`CASES.md` 增 CASE-DESIGN-020…023；`PRODUCT_IA` 增详情入口矩阵。
  - [x] SubTask 7.2 sample-diff 五列：把支书 7 条视觉 + 2 条运行时反馈逐条写「样本 / AI 假设 / 人类意图 / 泛化规则 / 守卫」，落判例库与执行日志。
  - [x] SubTask 7.3 执行日志批次 512 六节 + SNAPSHOT 5 行 + TIMESTAMPS 刷新 + GUARD_INVENTORY 扩展记录。
  - [x] SubTask 7.4 验证：定向（ui-control/theme/link/docs/runtime）→ daily → 全量三通道；版本戳 bump；中文提交（不 push）。

# Task Dependencies

- Task 2 依赖 Task 1 的生命周期与去重（先稳再快）。
- Task 4 依赖 Task 3 的 token 与间距落点；Task 5 依赖 Task 3/4 的控件与色板。
- Task 6 依赖 Task 3/5 的 affordance 与容器；Task 1/3 可并行（运行时 vs 样式）。
- Task 7 最后写，避免与前面守卫重复。

> **回勾依据（2026-10-27 批次 515）**：本文件剩余未勾项经复核均已落地（守卫已存在 / 已提交批次）；逐条依据见 `.ctx/logs/archive/2026-10/specs/SPECS_INDEX.md`。

---

## checklist

# Checklist

## 运行时正确性（对应支书「点了 tab 渲染不出来」）

- [x] renderCtx 每次点击取最新 state；「切月 → 切走 → 切回」显示最新月份，不显示旧快照
- [x] `_safeRender` 与 `_renderCurrentTab` 使用同一套 seq/去重/清标记/await/错误可见
- [x] 陈旧 render 不得覆盖新 tab 内容；失败时显示可见错误与重试，不静默空白
- [x] 动态 import 与节点缺失均有可见失败态（不再只有 unhandledrejection）
- [x] loading 占位有超时（≤8s）并恢复可点；promise 永不落定不会永久灰化
- [x] 活动管理筛选（关键词/类别/品牌/清除）离开再回来仍生效
- [x] 隐藏/回退页签有提示，不出现「点 A 亮 B」无说明

## 关键性能（对应支书「加载慢、鼠标卡帧」）

- [x] 首屏不再有固定 600ms 硬等待；延迟可配置且默认 ≤120ms
- [x] 每页 `loadDB` 只执行一次；种子修复与派生只执行一次
- [x] `IssueStore/MilestoneStore.loadAll` 不再阻塞 tab 壳
- [x] 日历 hover 浮窗不再「写 DOM→读布局」同帧交替；浮窗阴影面积受控
- [x] 全局 MutationObserver 不再每次 DOM 变更扫描全文档 select
- [x] 三条实测基线已记录：首屏模块请求数 / 内容出现时间 / hover 帧间隔 p95；数值较改前有改善或如实说明

## 视觉基础（对应支书 1、2、3、5 条）

- [x] 同一 class 不再同时承载可交互与只读语义；`metric-band` 拆 `--static` / `--interactive`
- [x] `section` 只用于有 `aria-label` 的分区；其余统一 `div`
- [x] 卡内分组 8px 组内 / 16px 组间；`metric-band` 项间 8–12px，不再 0 间距+1px 线
- [x] 竖条与文字间距为 8px（不再被 `gap:4px !important` 压掉）
- [x] `neutral-400` 只用于装饰；数据零值/可点箭头/状态点提高到 `neutral-600` 或主题 soft-text，正文对比 ≥4.5:1
- [x] 分组胶囊在**所有宽度**可见（含 390/768/1024/1280/1440），高度 ≥24px，形状与页面底对比 ≥1.5:1；窄屏只缩小不隐藏
- [x] 链接全站单色（`--color-link`）：帮助链接、速查链接、角色色链接、about/help 蓝链全部并入；链接有下划线或箭头，箭头非 `neutral-400`
- [x] 关键表 `table-layout: fixed` + 列宽模板；末列不再吃掉全部余量；≤640 动作列 `flex-start`

## 色彩分工（对应支书 6 条）

- [x] 主题色层写成可复用标准（7 主题 × 亮/暗 × 9 token 的适用范围与禁止借用项），色盘值不改
- [x] 功能色层有独立 token（状态 / 类别 / 身份）与暗色值，只在徽章/圆点/左条/图例使用
- [x] 状态色只出现在徽章/点/提示条；类别色只用于活动类别；身份色只小面积；主题色只用于主行动/选中/链接
- [x] 链接全站单色（`--color-link`），帮助链接与角色色链接已并入（与视觉基础同一检查点）
- [x] 暗色下三会一课红/金与 danger/warning 可区分，不再逐值相同
- [x] `--accent-<role>` 与 `ROLE_COLORS` 合并为单一源；help/inspector 不再各写一套
- [x] 12 个零消费者 token 已删除或在 token 表登记保留理由
- [x] 小面积功能色恢复（状态 4 / 类别 3），大面积仍中性；未恢复渐变卡头与彩色按压
- [x] 关键配对对比度已测量并记录（不凭估计）

## 按钮可点性（对应支书 4 条）

- [x] 动作按钮 100% 有描边或底色；`btn-ghost` 不再用于动作按钮（79 处已迁移）
- [x] 纯文字动作有下划线或箭头，箭头非 `neutral-400`
- [x] 图标按钮 32 视觉 + 44 命中区
- [x] 可点行 hover 同时改变底或边，色差 ≥1.2:1；`cursor:pointer` 不作为唯一线索
- [x] 「写入活动」「看日历」同档且明显可点
- [x] 焦点态仍走主题色环，未被新色板破坏

## 详情入口（对应支书 7 条）

- [x] `resolveObjectRoute` 纯函数存在，返回 `direct | locate | none` 与理由；所有入口复用
- [x] 直达规则：通知/待办、跨页分享/深链、非所属工作台入口 → `activity.html` / `taskforce.html`
- [x] 定位规则：支书活动管理、组织台专班管理、成员项目分工等所属工作台入口 → 同页预览 + 「打开完整页」，不丢失筛选/列表上下文
- [x] 已归档详情只读；成员编辑与写按钮不渲染；归档弹窗有「打开完整页」
- [x] 跨支部详情有门与提示；缺 id 不渲染可点入口
- [x] 归档库深链校验归档状态；失败有可见提示
- [x] 可点卡片可键盘（role/tabindex/Enter/Space）；宣传档案行与待归档行有 hover/下划线/箭头
- [x] 同一对象同一页面只有一个完整详情落点

## 规范与验证

- [x] `DESIGN_SYSTEM` 增 SD-41…SD-45；`CASES.md` 增 CASE-DESIGN-020…023；`PRODUCT_IA` 增详情入口矩阵
- [x] 守卫扩展（新增文件 ≤2）：容器/胶囊/按钮三档/表格/颜色角色/详情入口
- [x] sample-diff 五列已写入判例库与执行日志（覆盖 7 条视觉 + 2 条运行时）
- [x] 执行日志批次 512、SNAPSHOT 5 行、TIMESTAMPS、GUARD_INVENTORY 已更新
- [x] 定向全绿；`npm run test:daily` 全绿；`SWEEP_SHARD=all` 三通道 0 失败且墙钟 ≤1200s
- [x] 版本戳 bump；中文提交（不 push）
