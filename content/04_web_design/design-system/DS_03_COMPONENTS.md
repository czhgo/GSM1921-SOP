---
title: "设计系统 · 第三编 组件"
type: design
role: "[工程师]+[AI]"
last_updated: "2026-11-26"
status: active
related_files: [DESIGN_SYSTEM.md, DS_02_TYPE_AND_SIZE.md, DS_04_INTERACTION_AND_RESPONSIVE.md, DS_06_LAYOUT_AND_DENSITY.md, ../../../docs/src/styles.css, CASES.md]
---

# 第三编 组件

> **回答什么问题**：某类组件长什么样、有哪些强制结构；组件层执行口径（SD-101…SD-605 六段，编号总表见 §12.9；SD-509…511 见 [DS_06](DS_06_LAYOUT_AND_DENSITY.md)）落到哪一条；筛选条、数字组这类「同类只有一个语法」的结构长什么样。
> **不回答什么**：颜色怎么选 → [DS_01_COLOR_AND_THEME.md](DS_01_COLOR_AND_THEME.md)；字号与页面宽度 → [DS_02_TYPE_AND_SIZE.md](DS_02_TYPE_AND_SIZE.md)；悬停 / 按下 / 聚焦与窄屏 → [DS_04_INTERACTION_AND_RESPONSIVE.md](DS_04_INTERACTION_AND_RESPONSIVE.md)；判例 → [CASES.md](CASES.md)。
> **谁什么时候读**：[工程师]+[AI]；写组件、改组件交互态、加筛选条或数字卡、核对 SD 编号与守卫映射之前读本篇。

## 四、组件规范

> **定位：** 本节是系统**组件规范**（按钮/卡片/输入框/侧边栏/导航/模块标签/角色/嵌套/日历图例/数据展示/图标/交互载体/选人/状态徽章/意见反馈）。写组件优先查本节。

### 4.1 按钮（Button）

#### 变体定义

| 变体 | Class | 背景 | 文字色 | 边框 | 悬停背景 |
|------|-------|------|--------|------|---------|
| Primary | `.btn` `.btn--primary` | `--primary-700` | `#FFFFFF` | 无 | `--primary-800` |
| Secondary | `.btn` `.btn--secondary` | `--neutral-100` | `--neutral-700` | `1px solid --neutral-200` | `--neutral-200` |
| Ghost | `.btn` `.btn--ghost` | 透明 | `--primary-700` | 无 | `--primary-50` |
| Danger | `.btn` `.btn--danger` | `--functional-error` | `#FFFFFF` | 无 | `#DC2626` |

#### 尺寸

| Size | Class | 高度 | 内边距 | 字号 |
|------|-------|------|--------|------|
| Normal | `.btn` | `40px` | `10px 20px` | `0.875rem` |
| Compact | `.btn--sm` | `36px` | `8px 14px` | `0.8125rem` |

> ⚠ **本节两张表（变体定义 / 尺寸）中的 `.btn` / `.btn--primary` / `.btn--sm` 等类名为历史草案，`docs/src/styles.css` 并未实现**。**在force口径以下方「尺寸四档」为准**（批次 288 更正）。

#### 变体族谱（2026-09-30 立 · 支书裁定「**全面归一**」）

> ⚠ **2026-10-19 起，动作按钮收口为 §4.1.1 的「四类 + 两档」**；下表 8 族保留作沿革与存量映射——
> `.btn-ghost` / `.btn-neutral` / `.btn-action-*` 均为**存量类**，**新代码不得使用**；`.btn-tab` 只做页签/分段，**不属于动作按钮**。

**全站 `<button>` 只准用这 8 族**（单一源＝`docs/src/styles.css`「按钮族谱补全」段；机检＝`button-system-guard::B4` 棘轮）：

| # | 族 | 类 | 语义 | **随主题色？** | 尺寸 |
|---|----|----|------|------|------|
| 1 | 主操作 | `.btn-accent` | 实底主题色（发布 / 提交 / 确认） | **随**（主操作） | 按本节四档/五档取 |
| 2 | 次主操作 | `.btn-accent-soft` | 主题色软底（次级确认 / 保存并继续） | **随**（主操作） | 同上 |
| 3 | 微操作 | `.btn-action*` | 行内小动作（撤销 / 全选 / 清除） | 固定（中性） | **档1 25px** |
| 4 | **中性** | `.btn-neutral` | 灰底实心（默认按钮 / 取消） | 固定（中性） | 同上 |
| 5 | **描边** | `.btn-outline` | 白底 ＋ 灰描边（弱强调） | 固定（中性） | 同上 |
| 6 | **文字** | `.btn-ghost` | 透明底文字按钮（低频 / 轻量） | 固定（中性） | 同上 |
| 7 | **危险** | `.btn-danger` | 功能红**软底**（删除 / 驳回 / 通知纪检） | **固定**（功能色） | 同上 |
| 8 | 命名族 | `.btn-md*` / `.btn-tab*` | 规模 / 页签族（另有自身尺寸口径） | 页签**随**（选中态）· 规模固定 | 自身口径 |

> **⚑ 2026-10-01 支书裁定（判据·甲，**本条为现行权威**）**：**只有三类随主题色**——
> **① 主操作（族 1 / 2）· ② 选中态（tab / chip / 列表行 / 分段钮的激活态）· ③ 本人标识（头像 / 「我的」行 / 本人首字块）**；
> **其余一律固定**——**成功 / 警告 / 危险 / 信息（功能色系）** 与 **活动类别色** 都**不随主题色变化**。
> 判据写成可判句：**换支部主题色后，该元素是否应当变色？**「应当」⇒ 走 `--app-accent*` 三件套（三类之一）；
> 「不应当」⇒ 走功能色 / 中性阶 / 品牌统一层 / 类别色，**不得借 `--app-accent`**。两向都**不得互串**
> （§2.9 角色-令牌表：同一行内不许混用别行令牌）。
> 支书原话：「**我没有要求过一屏只允许一枚实底**；……**这个 button 的问题最大的要求就是——能不能识别出哪些是应该随着主题色的变化而变化的**」「甲：主操作 + 选中态 + 本人标识 三类随主题」。

- **不许手写**：新增按钮**必须**落上表之一；未入族者计入 `button-system-guard::B4` 的「未入语义族」台账，**只许降不许升**（基线＝批次 297-1 实测 454 ⇒ **批次 297-2 全站归一后为 `0`**，棘轮已锁死）。
- **色一律走令牌**（不落 hex，受 `hex-hardcode-guard`）；**尺寸**仍由各页按本节的四档 / 五档给出（**族只管语义外观，尺寸另算**）。
- **沿革**：本表 1–3 ＋ 8 为既有；**4–7 为 2026-09-30 新立**（支书裁「新立 4 族（中性 / 描边 / 文字 / 危险）」）。**批次 297-2 已全站归一**（`B4` 454 → **0**；临时进 `DYNAMIC_SELECTOR_WHITELIST` 的 4 条族谱基线条目**已按承诺删除**，`Z2/Z3` 僵尸检查复绿）。

#### 何时用哪族（2026-09-30 批次 297-2 立；**同日「拨乱反正」改准**）

> **⚑ 拨乱反正（支书 2026-09-30 原话）**：「**我没有要求过 一屏只允许一枚实底**；此外我认为这个 button 的问题**最大的要求就是——能不能识别出 哪些是应该随着主题色的变化而变化的**。」
>
> ⇒ **原判据「一屏对比度最高的按钮只允许一枚」与「同一 class 同屏 ≥2 次者一律不得实底」系 AI 误读，本条作废**；据此做出的「重复出现 ⇒ 降为淡底」降级**一并列为待裁**（见 `.ctx/REVIEW_QUEUE.md`）。
>
> **现行判据只有一条**：**每个按钮都要能判定它「随主题色变化」还是「固定语义色」**——随主题色者走 `--app-accent` 系（族 1 / 2）；固定语义者走**功能色系**（族 7）或**中性色系**（族 4 / 5 / 6）；**组件自带强调色状态者（如页头 tab 的 `--tab-accent`）保留其原有模式**，不并入通用族。

| 情形 | 归族 | 判据 |
|---|---|---|
| **随主题色变化** 的主行动 | `.btn-accent`（实底） | 换支部主题色后**应随之变色** |
| **随主题色变化** 的次行动 | `.btn-accent-soft`（淡底） | 同上，弱一档 |
| **固定语义**（不随主题色）的普通动作 | `.btn-neutral` / `.btn-outline` / `.btn-ghost` | 换主题色后**不应变** |
| 分段 / 视图切换 / 页签（**含页头 tab**） | 各自**命名族** / 组件自有类 | 自己带强调色状态者**保留原模式**（2026-09-30 支书：「把这些页头 tab 恢复到之前的模式」） |
| 中性（取消 / 返回 / 普通工具） | `.btn-neutral`（灰底实心） | 原形态＝灰底实心系 |
| 白底 ＋ 灰描边（弱强调 / 筛选 / 导出 / 打印） | `.btn-outline`（**改准：中性描边**，非主题色描边） | 原形态＝白底 ＋ `border-gray-200` ＋ 灰字 |
| 纯文字（轻量 / 低频 / 关闭） | `.btn-ghost` | 原形态＝无底色无边框 |
| 行内微操作（撤销 / 全选 / 清除） | `.btn-action*` | 尺寸档 1 |
| 删除 / 驳回 / 通知纪检 | `.btn-danger`（软底）；**实底红**用 `.btn-danger-solid`（族 7 的实底变体） | 功能红系 |
| 分段 / 视图切换 / 页签 | `.btn-tab*` | 原形态＝`*view-btn` / `*seg-btn` / `*chip` / `page-btn` / `lf-btn` |

- **rule H（私有类处置）**：样式**只写在 `styles.css` 私有规则里**的按钮（如 `.page-btn` / `.vote-btn`），**族类是样式的单一源、私有类只当标识**——私有规则改写为「族类 ＋ 私有类」组合选择器（如 `.btn-tab, .page-btn { … }`），实现层 class 串补上族类。**不得让私有类继续自成一套外观**（同 `D-647`）。
- **页头编排（Q3 落地）**：页头**只留 1 枚本台主 CTA**；**跨台通用动作**（如「一键汇报」，现常驻 5 台页头）**收进全局固定位**（顶栏/侧栏），不得每台各放一枚。
- **迁移不得动 hook 类与尺寸类**：`id` / `data-*` / 语义 hook（`.page-btn` / `.vote-btn` / `.wo-*` / `#att-form-submit` 等，JS 与真机守卫依赖）**逐字保留**；尺寸类（`px-* / py-* / text-xs|sm` 等）**照旧**（族只管语义外观，尺寸另算）。

#### 操作可见性（2026-09-30 立 · 支书原话：「**这些有操作能力的字段应该有一定的设计，如果不是边框，就应该用一定的颜色**」）

> **一句话**：**凡具操作能力者，必须给出可见的可交互标识——「边框」或「颜色」二者至少其一**。**不得以「裸文字」呈现**：无边框、无底色者会被读成说明文字，用户找不到入口（`cursor:pointer` 也**不构成**可见标识——触屏没有指针）。

| 情形 | 允许的做法 | 可复核判据 |
|---|---|---|
| 中性操作（改名 / 编辑 / 查看 / 移出） | `.btn-neutral` 或 `.btn-outline`（**边框**） | class 串含二者之一 |
| 主操作 / 危险操作（发布 / 提交 / 删除 / **解散**） | `.btn-accent` / `.btn-accent-soft` / `.btn-danger`（**颜色**） | class 串含其一 |
| 微操作（撤销 / 全选 / 清除） | `.btn-action*`（**自带底色**） | 尺寸档 1 |
| 分段 / 页签 / 翻页 | 命名族（**自带选中态底色**） | — |
| **允许「裸文字」的例外** | ① **行式载体**（整行可点：`w-full`｜`flex-1` ＋ `text-left`，如「今天 · 全部 ›」「前往待办 ›」）② `sr-only` ③ **纯导航**用 `<a>` 文字链接 ④ 与主操作**并排**的「取消 / 关闭」 | 逐条可判 |

- **口径**：`.btn-ghost`（文字族）**不得用于「并列的实体操作」**（改名 / 解散 / 编辑 / 删除这类逐行操作）——它保留给上表例外四类。**存量按按钮族谱同法分批迁移**（先立判据、后逐屏收敛）；本批**只落判据 ＋ 修支书点到的两枚**（`secretary/group-progress-tab.js` 的「改名」→ `.btn-outline`、「解散」→ `.btn-danger`）。**守卫待迁移到一定比例后再立**（避免一次推翻 200 余枚文字族）。
- **同批去冗余**：**同一句计数不得出现两遍**（本批实例＝同一屏既出 `div`「共 16 场」又出 `span`「共 16 场 · 第 1 / 2 页」）⇒ **计数只留一处**：`list-filter.js` 的 `.lf-count[role=status][aria-live=polite]`（分页文案并入本行），`pager.js` **只出翻页钮**。

#### 尺寸四档（**在force口径** · 可机检）

> **全站按钮高度只许落四档之一**。单一源＝`docs/src/styles.css` COMPONENT: Button 段「按钮尺寸规范」（**支书指令 2026-08-06**：全站一次规范，**同一界面按钮高度差距不过大**）：
>
> | 档 | 高度 | 实现 | 用在哪 |
> |---|---|---|---|
> | 档1 微操作 | 25px | `.btn-action` ＋ `.btn-action-{red,green,amber,orange,gray}` | 表格行内 / 列表项内操作 |
> | 档2 默认 | 30px | `text-xs px-3 py-1.5`（或 `.btn-md`） | 卡片内 / 模态内独立按钮 |
> | 档3 行内对齐 | 34px | `text-xs px-3 py-2` | 与 `input-flat` / `select` 同一 flex 行 |
> | 档4 主 CTA | 34px | `text-sm px-4 py-1.5`（带边框）/ `py-[7px]`（无边框） | 表单主提交 / 页面主操作 |
> | 档5 低频操作 | 32px | `h-8 px-3` ＋ `text-xs` | 导出 / 打印 / 分页等低频钮（**U5b 2026-09-07 支书批准**：与分页钮、下拉**同高同 border 家族**） |
>
> **机检判据**（守卫 `button-system-guard` B2）：每个 `<button>` 的 `class` **须命中五档之一或命名族**（`.btn-action*` / `.btn-md*` / `.btn-tab*` / `.btn-accent*`）；否则＝**第六种高度**，判红。
> **例外**（非按钮，不判）：① `sr-only` 隐藏语义按钮；② **无纵向内边距者**（`py-` 缺席 ⇒ 高度由行高 / CSS 定：含纯文字动作如「全部 ›」，以及 `.btn-action` 等 CSS 族）；③ **行式载体**（`w-full`｜`flex-1` ＋ `text-left` 的整行可点条目，归 `§4.19`）；④ **CSS 命名族**（类名已在 `styles.css` 定义且名带 `btn`/`chip`，如 `.ref-doc-action-btn` / `.page-btn` / `.vote-btn` / `.chip-option`）——守卫**实读 `styles.css` 核验存在**，**不按名字猜**。
> **⚠ 口径更正（批次 288）**：本节早前曾写作「`.btn` ＋ 四变体（primary / secondary / ghost / danger）、40px / 36px 两档」——经查 **`.btn` 与 `.btn--*` 在 `styles.css` 中并不存在**，该表指向**未实现的类名**，故**按在force四档＋档5更正**（上表）。同因，早前「316 个／147 个越轨」系**错口径 ＋ 正则缺陷（`py-\[7px\]\b` 的 `\b` 永不成立）**所致；补入 U5b 档5 后**真值＝86 个**（2026-09-29 实测）。
> **执行**：**已全站归零（批次 290，2026-09-29）**。归位路径：错口径 316 → 真值 103（批次 288）→ 补 U5b 档5 与档1 等值写法 86（289）→ 命名族校验 ＋ 假阳性修正 63 → 归位 `text-sm px-4 py-2`（≈38px，越两档）等真越轨 **8 → 0**。**棘轮上限已锁死为 0**：此后**任何**新按钮都必须落档，零容忍。

> CSS 实现见 `docs/src/styles.css`。**装饰性禁令**：禁止 `linear-gradient`（纯色优于渐变）、`box-shadow`（扁平化不需要）、`transform: translateY(-Npx)`（上浮效果违反扁平原则）、`transform: scale()` 过大值（缩放反馈过于花哨）。**功能性允许**：`transform: scale(1.02)` 等微交互反馈、`transform` 用于 SVG 动画绘制（如 stroke-dashoffset 渐进绘制）。区分标准：transform 不得用于"装饰性动画"（如装饰性弹跳、缩放重影），但允许用于"功能性反馈"（如按钮点击微缩、SVG 动画绘制方向）。

#### 4.1.1 按钮四类决策表（2026-10-19 立 · 动作按钮单一源）

> **一句话**：动作按钮只有四类，先判「这是不是页面主路径」，再选类；**没有第五种「文字按钮」**。

| 类型 | 外观 | 用在哪 | 不用在哪 | 例子 |
|---|---|---|---|---|
| **主操作** `.btn-accent` | 实底主题色 + 白字 | 提交 / 发布 / 确认等**主路径**；**每屏最多 1 个** | 行内动作、并列操作、第二个同等权重动作 | 「发布通知」「提交报名」「确认生效」 |
| **次操作** `.btn-outline` | 白底 + 中性描边 | 普通动作、取消、展开、管理、筛选 | 页面唯一主路径（应与主操作区分） | 「取消」「展开全部」「管理成员」「筛选」 |
| **强调次操作** `.btn-accent-soft` | 主题色淡底 + 描边 + 深字 | 高频但**非页面主路径**的行内动作（去处理 / 去催办 / 设改） | 每屏唯一主操作、危险动作 | 「去处理」「去催办」「设 / 改」 |
| **危险** `.btn-danger` | 红淡底 + 红描边 | 撤销 / 删除 / 解散 / 驳回 | 普通编辑、确认弹窗的最终确认 | 「撤销」「删除」「解散」「驳回」 |
| 危险·实底 `.btn-danger-solid` | 实底红 + 白字 | **只给确认弹窗**的最终确认 | 页面内普通动作、行内动作 | 确认弹窗「确认解散」 |

- **没有第五种「文字按钮」**：行内动作一律有**可见边界**（描边或淡底）；纯导航 / 帮助用 `<a>` 链接，不用 `<button>`。`btn-ghost` 不再作为动作按钮类型（存量只降不升）。
- **默认尺寸两档**：常规 **32px**（`.btn-md`，四类动作按钮默认）；紧凑 **28px**（`.btn-sm`，行内紧凑动作）。`.btn-md` 只是常规尺寸别名，**不是独立视觉族**。
- **页签 / 分段控件**用 `.btn-tab`（30px），**不计入动作按钮**。
- **工作台 tab 豁免（2026-11-16 批次 557 改准）**：支书 / 组织 / 宣传 / 纪检 / 组长 / 成员六台顶部 tab（`tab-btn` / 作为页签使用的 `btn-tab`）**不并入四类动作按钮**；视觉高 **44px**（`min-h-11`）、字号 **13px**（`.text-body-sm`），不改底色与选中态。尺寸单一源＝`styles.css .tab-btn`，命中区由 `.tab-btn::after` 提供 44×44。

### 4.2 卡片（Card）

#### 规范

| 属性 | 值 |
|------|-----|
| 背景 | `background-color: var(--surface-card)` (纯白 `#FFFFFF`) |
| 边框 | `border: 1px solid var(--neutral-200)` |
| 圆角 | `border-radius: 12px`（`--radius-md`） |
| 阴影 | 无（扁平化，边框分隔） |
| 悬停 | 默认不变色；确需整卡点击的卡加 `.card--interactive`，悬停 `border-color: var(--primary-300)`，不移位 |
| 内边距 | `padding: 16px`（标准档 `.card-standard`），`padding: 12px`（紧凑档 `.card-compact`） |

> CSS 实现见 `docs/src/styles.css`（`.card` 的圆角为 `var(--radius-md)` = 12px）。禁止：`backdrop-filter`、`box-shadow`、`transform`。
> **交互声明（2026-10-19）**：卡片默认是**展示卡**，`.card:hover` 不变色；确需整卡点击的卡显式加 `.card--interactive`（`cursor:pointer` + hover `border-color` 加深）。`.card--static` 保留为兼容标记，不改变展示卡外观。
> **卡头排布（2026-11-07 · SD-512）**：① 标题让位——`.card-head__title` 取 `flex:1 1 auto; min-width:0`，允许自身换行；② aside 不拆组——`.card-head__aside` 取 `flex:0 0 auto`，meta 与 actions 不得被拆到两行；③ 单枚低价值按钮并入右对齐，不单独占一行；≥641px 卡头不换行，≤640px 才允许 aside 掉行。判例：CASE-DESIGN-034。
> **内边距两档适用（2026-11-20 批次 581 改准）**：**标准档 16px**（`.card-standard`）用于页面级主卡片；**紧凑档 12px**（`.card-compact`）用于页内从属容器。`p-5`（20px）不再作为卡内边距；局部例外见 §4.3「工作台内嵌面板」与 §4.9「日历图例容器」。
> **结构性例外（不加卡片内边距；2026-09-24 按实现口径登记，三类之外不得再出现第四种取值）**：① **卡内自带分区**（看板列卡 / 折叠卡：卡内区头 `px-4 py-3` + 内容块各管内边距）用 `p-0` + `overflow-hidden`；② **纯容器卡**（弹窗卡 / 折叠容器：子块各管内边距）不挂内边距类；③ **单行条卡**（骨架条 / 待办折叠条 / 交接条）用 `px-4 py-2.5`，使条高与同行 38px 控件档对齐。
> **越档值收敛方向（2026-11-20 批次 581 改准）**：卡内边距只允许 `.card-standard`（16px）与 `.card-compact`（12px）两个出口；`p-5`(20) / `p-6`(24) / `p-8`(32) → `.card-standard`，`p-3`(12) 属紧凑档可直接用 `.card-compact`；禁止把 `p-5` 直接挂在 `.card` 上。
> **卡头单一出口（2026-11-20 批次 586）**：页面级卡头一律 `docs/src/components/shell/page-frame.js::renderCardHeader`（16px / 600）；内嵌面板传 `variant: 'panel'`（14px / 600，落 `.card-head--panel`）。`docs/src` 不得再手写卡头 `<h3>`；静态页 `docs/search.html` 无法装配模块，单列白名单。守卫 `card-consistency-guard::②`。
> **数字卡（2026-10-28 支书裁定）**：首页四数（`docs/src/components/dashboard/stats.js`）与六台工作概况结论带（`docs/src/components/governance/work-overview.js`）统一为**卡片数字**——卡面复用 `.card`（12px 圆角、1px 描边、无阴影、标准档 16px 内边距），卡内为「图标块 `.stat-icon-tint`（浅底 ＋ 同色笔触，点缀色）＋ 数字 `.metric-band__value`（24px/600）＋ 标签 `.metric-band__label`（12px / `--neutral-500`）」；工作台沿用 `.metric-band--cards` 把「横向带」改为四列卡网格（卡间距 `--space-4`，≤640px 两列），逾期仍按 `.metric-band__value--warning`（`--status-warning-text`）着色。两处共用同一套类，禁止另造第二套卡片。**登记例外（2026-10-31 支书裁定）**：`.metric-band--cards .metric-band__item` 的上下内边距取 12、左右取 16（数字带比标准卡紧一档），属唯一合法例外，不构成第二套卡。
> **点缀色作数值（2026-10-28）**：点缀色作数值时**必须满足大字 3:1**（`.metric-band__value` 为 24px/600 ⇒ WCAG 大字档 3:1），**否则退回正文色 `--neutral-800`，只留图标着彩色**。实测：`--status-success` 对白卡 2.54:1 ⇒「个人考勤」的「良好」档数值用 `--neutral-800`（14.68:1）、绿色只留在 `.stat-icon-tint`（`aria-hidden` 装饰件）；其余档位 warning-text 7.09 / error 3.76 / neutral-500 4.83 均 ≥3:1，数值与图标同色。

#### 列表项白底原则

列表项/卡片一律白底，不设背景色，不加边线。类型区分仅靠圆点颜色，背景色是重复表达。灰色背景容器一并清除，改为透明底，卡片间分隔靠间距（gap）。

**豁免**（保留背景色）：通知 badge 未读标记、侧边栏选中项高亮、日历当日格子标记、登录页品牌色区域、header 品牌色区域。

#### 边线语义（Border-Left Semantics）

**适用范围**：卡片/区块级元素（容器）。**列表项（行级元素）仍遵循"列表项白底原则"不加边线**——行内区分靠圆点，容器级区分靠边线，两层不混用。

**现行两档**（2026-11-04 批次 534 改准 · 原「五档」中的状态 / 身份 / 品牌 / 引述左条全部退役）：

| 档位 | 样式 | 语义 | 典型场景 |
|------|------|------|---------|
| 0. 中性 | 纯白卡，无边线 | 常规内容容器 | `card rounded-xl p-5` 默认态（圆角 `--radius-md` 12px / 内边距标准档 20px） |
| 1. 结构边 | `border-left: 1px solid var(--neutral-200)` | 层级嵌套 / 时间线 / 子项缩进（结构关系，不表状态） | issue-detail 嵌套、专班列表子项、支委子视图容器 |

**已退役（不得再新增，存量按 Task 2 清除）**：

| 原档位 | 原样式 | 替代 |
|---|---|---|
| 可交互高亮主卡 | `border-left: 4px` 品牌金 | 卡片 hover 描边变主题色 ＋ 品牌徽章 |
| 角色职责核心卡 | `border-left: 4px` 角色色 | 身份圆点 / 角色徽章（`--color-identity-*`） |
| 引述 / 要点块 | `border-left: 3px` 主题色 | 全框（1px 描边）或浅底色 |
| 状态 / 提示条 | `border-left: 2–3px` 状态色 | 状态圆点 ＋ 文字（SD-112） |

- **判据（Boolean）**：`border-left` 宽度 >1px 的规则计数为 0；用左条表达 selected / hover / 当前 / 身份 / 品牌的规则计数为 0。守卫：`hover-state-guard::H11` / `ui-control-system-guard::V7` / `ui-contrast-guard::K6`。判例：CASE-DESIGN-033。

**硬性规则**：
1. **每条边线必须有语义**：只允许结构关系（嵌套 / 时间线 / 缩进）；状态 / 身份 / 品牌 / 引述 / 装饰一律不得用边线表达
2. **可交互必 hover**：可交互卡必须有 hover 加深反馈（`border-color` 加深或背景偏移），符合外部准则原文「Interactive states increase contrast」（WebFetch：`vercel-labs/web-interface-guidelines`）
3. **宽度唯一**：结构边 1px；2 / 3 / 4px 左条计数为 0
4. **纯展示卡不加 hover 伪装**：不可点击的卡不要加"看似可点"的 hover 效果

#### 卡片边界判据（2026-10-19 立 · P2-7 修订）

> **一句话**：卡片的数量不是判据；**两个区块是否对应不同的用户任务 / 阅读单元**才是判据。

| 情形 | 处理 |
|---|---|
| 两个区块回答**不同问题**或触发**不同动作**（如「组员汇报」vs「活动复盘状态」） | **拆成两张并列卡** |
| 两个区块是**同一任务的前后步骤**（如「日期选择 + 当日列表」） | 可合为一张卡，用 H3 + hairline 分隔 |
| 卡内再出现完整卡（**卡中卡**） | **禁止**；要么拆成并列卡，要么降为 hairline 分区 |

**Boolean 判据**：`若 blockA 与 blockB 的主行动 / 主问题不同 → 必须是两个独立容器；若相同 → 可合并。`

**正例**：党小组 tab 的「跨组进展」拆成四张并列卡——选择党小组 / 组员汇报 / 活动复盘状态 / 活动与考勤，各回答一个问题。
**反例**：四张子卡套在一张外包卡里，形成卡中卡；读者看到的是「一个巨大的框」，而不是四个可分别阅读的单元。

### 4.3 输入框（Input / Select）

#### 规范

| 属性 | 值 |
|------|-----|
| 背景 | `var(--neutral-0)` |
| 边框 | `1px solid var(--neutral-200)` |
| 圆角 | `8px`（`--radius-sm`） |
| 高度 | **单档 38px**（`.input-flat` / `.input-flat.text-xs` / 下拉触发器 同高：`padding: 10px` + 行高 16px + 边框 2px）；表格行内编辑位可用 `.input-flat-sm`（`6px 12px`，字号同档） |
| 内边距 | `10px 16px`（输入框）/ `10px 12px`（下拉触发器）；表格行内编辑位 `6px 12px` |
| 字号 | **单档 `0.8125rem`（13px）**；禁用 `text-[11px]`/`text-[10px]` 控件字号 |
| 聚焦边框 | 只把边框变主题色（`outline: none`、`box-shadow: none`，不出外环、不出阴影；鼠标与键盘一致） |
| 占位符 | `color: var(--neutral-400)` |
| 禁用态 | 背景 `var(--neutral-100)`，文字 `var(--neutral-400)` |

> **档位单一源**：上表以 `docs/src/styles.css` 的 `.input-flat` / `input.input-flat.text-xs` / `select.input-flat` 实际声明为权威。同一 flex 行内的按钮须与控件同档（`text-xs px-3 py-2` = 34px 行内对齐档，见 `styles.css` 按钮尺寸规范）；`select.input-flat.text-xs` 经 `custom-select.js` 增强后仍为 **34px**，与同行输入框精确同高。

#### Select 统一规则

**废弃**：select 默认方框样式（浏览器原生下拉箭头外观）。

**统一采用**：`select.input-flat` 样式，与 input 输入框完全一致：
- 移除原生下拉箭头（`appearance: none`）
- 添加自定义 SVG 下拉箭头（12px，灰色，右侧 14px 偏移）
- 聚焦时箭头变为主色（红色）
- 右侧内边距 `36px`（为箭头留空间）

> CSS 实现见 `docs/src/styles.css` 的 `.input` 和 `select.input-flat` 选择器。

**交互增强**：`select.input-flat` 由 `custom-select.js`（S2）自动增强为自定义圆角下拉（`.cs-select` + `.cs-trigger` + `.cs-menu`），原生 select 作为值载体保留（`data-cs-enhanced` 防重；bootstrap 全局 MutationObserver 覆盖动态渲染）。增强后：
- 触发器外观与 `input-flat` 完全一致（圆角 `--radius-sm`、边框 `--neutral-200`、聚焦时只把边框变主题色，不出外环）
- 菜单选中项用主题色（背景 `var(--app-accent-bg)`、文字 `var(--app-accent)`，跟随当前用户主题色，与 tab 激活态同档同源）
- 智能定位（向上/向下翻转、视口 clamp）；选项超 10 条自动内嵌搜索

**弹层统一基准（2026-08-08）**：所有"选择类弹层"（`.cs-menu`、`.status-badge-popover`）统一：圆角 `--radius-sm`、阴影 `--shadow-dropdown`、选中色用主题色（`var(--app-accent-*)` 三件套，bootstrap 按 accentRole 注入）；禁止各自另设圆角/阴影/选中色。

#### 输入组件统一原则

所有 `<input>`/`<select>`/`<textarea>` 使用 `input-flat` 体系，禁用内联 Tailwind input 样式（如 `border border-gray-200 rounded-lg px-3 py-2 focus:border-red-300` 等）。紧凑场景使用 `input-flat-sm`，多行文本使用 `textarea.input-flat`。**唯一出口自 2026-11-01 起＝`components/ui/forms.js`**（布局中立 `textInput` / `selectInput` ＋ 带 label 的 `textField` / `selectField` / `dateField`），新代码不得直接手写裸 `input-flat`；细则见 §12.15 SD-314。

> **口径变更（2026-09-14 支书裁定「折中」值）——全站并为一档：正文 13px、控件 38px。**
> 支书原话：「考勤、考察的人作为第一列的表格字体都很小，搜索框和筛选器的组件都很小。而同一页的表单字体却又很大……**全部统一，但是目前表格与筛选器太小；表单太大。可以折中一下！**」
> 并档后：严格说只剩**一档**（38px / 13px），外加一个「表格行内编辑位」保留较小内边距（`.input-flat-sm`，字号同档）。

> **尺寸/字号单一源**：
> ① **唯一档位**——正文 13px、控件 38px：`input-flat` / `input-flat text-xs`（`.text-xs` 只是历史类名，**不再是更小一档**）/ 原生与增强下拉 / `.lf-btn` / `.data-table` 正文，全部同档；表格内嵌 `.input-flat-sm` 仅保留较小内边距（6px 12px），字号同档 13px；
> ② **禁止**「自制 Tailwind 控件」再出现（`rounded-lg border border-gray-200 px-2 py-1.5 text-xs bg-white` 一类）；
> ③ **禁止**在 `input-flat` 上叠尺寸类（`py-1.5` / `p-2` / `text-sm` / `rounded-lg`）——会覆盖单一源口径；
> ④ **禁止** `text-[11px]`/`text-[10px]` 控件字号（与规范 Caption 档冲突）；现存项登记为基线，**新增即红**——守卫 `server/test/style-ratchet-guard.test.mjs`（源件 1 type-scale；含 `text-[9px]`：§4.3 原文未点名 9px，按同一条「控件单档 13px」纳入，全站现存 0 处）；
> ⑤ 同一 tab 内同一层级（工具条筛选/表单正文）的控件必须同档同字号——并档后此项自动成立；
> ⑥ **高度算式显式**：控件高 = 上下内边距 + **显式行高** + 边框，五处载体（输入框 / 原生下拉 / 增强下拉触发器 × 带不带 `.text-xs` 类名）同一算式——`10+10+16+2 = 38px`。**行高必须由 `docs/src/styles.css` 声明，不得靠 UA 默认或 Tailwind CDN 的 `text-*` 工具类提供**。守卫 `server/test/filter-row.test.mjs::D1 / D2`。
> ⑦ **表格正文与筛选器/表单同档**：`.data-table` 字号 13px、行高 1.25rem（行高 20px + 上下内边距 8px = 36px 行高）；Caption/徽标（`text-xs` 12px）不在本口径内，仍可用于状态徽标等附注文字。

#### 必填语义与字段级可访问名（2026-11-21 批次 591 立 · SD-316 / SD-317）

**SD-316 必填语义（字段级）**：`required: true` 的字段必须同时满足四条——① 控件出 `required` 与 `aria-required="true"`；② 标签星号标 `aria-hidden="true"`（视觉冗余不进朗读）；③ 报错行 `role="alert"` 且 id 为 `{控件 id}-err`，控件以 `aria-describedby` 指向它并置 `aria-invalid="true"`；④ 错误边取 `--status-error`，不得用调色板类。唯一出口＝`components/ui/forms.js`（`textField` / `textareaField` / `selectField` 共用 `_a11yAttrs`）。判例：`CASE-DESIGN-042`。守卫：`form-field-guard::T1 / T2 / T4`。

**SD-317 筛选行字段级可访问名**：筛选行每个控件必须有字段级可访问名——`<label for>` 或 `aria-label`；首项文本（「活动：全部」）与当前值都不承担名字。原生下拉一律经 `forms.js::selectInput({ ariaLabel })` 产出，不得手写裸 `<select>`。多选 chip 组用 `role="group"` ＋ `aria-label` 命名整组。判例：`CASE-DESIGN-043`。守卫：`form-field-guard::T3`。

#### 筛选行规范（2026-09-14 支书裁定）

> 支书实报「涉及筛选器的部分都很丑；下拉框、选择器究竟什么时候用什么，你真的有自觉吗」。

**控件选型判断规则（先判「取值能否穷举」，再判「单选还是多选」）**

| 情形 | 判定 | 载体 |
|------|------|------|
| 取值**不可穷举**（姓名 / 学号 / 标题 / 正文 / 地点 / 活动名） | 模糊匹配 | 文本输入 `.input-flat.text-xs.lf-kw` |
| 取值**可穷举且单选**（状态 / 类别 / 月份 / 党小组 / 发展阶段 / 角色 / 在册 / 来源） | 枚举单选 | 下拉 `.input-flat.text-xs.lf-select`（首项固定「<维度>：全部」） |
| 取值**可穷举且多选**（活动载体 / 共建性质 / 通知受众） | 枚举多选 | 表单内 chip（`.chip-option` / `.chip-accent-on`） |
| 需要选择**具体人** | 实体选择 | `PersonPicker`（禁 select 罗列人名，见 §4.13） |
| **互斥视图切换**（活动视图 / 人视图；按活动 / 按人） | 非筛选 | 分段钮（`px-3 py-1.5 text-xs` 组） |

**硬规范**

- **筛选行 chip 的边界（2026-10-20 按 D-738 改准）**：人维表（`personFacets`，值集小且稳定）可由引擎以 `facetStyle: 'chip'` 渲染；活动类表（`activityFacets`）与长值集维度一律下拉，每维一个「全部 + 取值」；页面不得自写 chip，阈值见 §4.28。
- **档位唯一**：同一筛选行内所有控件（关键词输入 / 各维度下拉 / 清除钮）统一 **38px 高、13px 字**（并档后与表单控件、表格正文同档；算式见 §4.3「输入组件统一原则」⑥：`10+10+16+2`）。
- **载体单一源**：筛选行样式统一落 `docs/src/styles.css` 的 `.lf-bar`（弹性行，gap 8px）/ `.lf-kw`（关键词输入）/ `.lf-select`（维度下拉）/ `.lf-btn`（清除钮，38px）；调用点只声明这三个类，不得再内联拼装 `flex flex-wrap items-center gap-2` + `flex-1 min-w-[140px]` 一类散值。
- **表格样式单一源（覆盖所有【表】）**：全站表格统一 `.data-table` 单一类——表头（`8px 12px` 内边距、左对齐、`--neutral-500` 中灰、**无底色**（白底透出）＋ 1px 下边框；2026-11-01 起 `thead th` 与 `tbody th[scope=row]` 同色）、表体行线（`--neutral-100`）、行悬停（`--neutral-50`）、数据格（`8px 12px`）、表宽与字号（`100%` / `0.8125rem` 13px / 行高 `1.25rem`）全部由该类族提供；**各 tab 不得再各写一份表头行**；列级特例（sticky 固定列、`whitespace-nowrap`、`truncate`）可在行内按需声明。**全站表格类族统一为 `.data-table` 一套**——表决矩阵已并入「人 × 项目」矩阵单一源，「人 × 项目」矩阵与表态矩阵均走 `.data-table`。
- **分页内置统一引擎**：凡经 `components/ui/list-filter.js::renderFilteredList` 渲染的表（28 处）**一律分页**——缺省 **10 条/页**（与 `issue-list` / 归档库同口径），`pageSize: 0` 仅供特批例外；**页数 ≤1 不渲染翻页控件**（小表零负担）；筛选/关键词变化自动回第 1 页；同一 `stateKey` 跨重渲染保留**当前页码**。翻页**标记**单一源＝[`components/ui/pager.js`](file:///d:/GitHub/GSM1921-SOP/docs/src/components/ui/pager.js) 的 `pagerHtml`（统一检索引擎与「人 × 项目」矩阵共用；**页数 ≤1 返回空串**即不出控件），样式单一源仍是 `.page-btn` / `.page-num`（见 §4.10「分页控件」）——引擎与各页均不得自造第二套翻页标记或样式，也不得借 `.chip-accent-on` 表当前页。守卫 `server/test/filter-row.test.mjs::S10`（断言 `pager.js` 内 `if (pages <= 1)`）/ `S11`（`class="page-btn"` / `page-num` 只允许由 `pager.js` 产出）。
- 维度取值只有 1 种时该维度自动隐藏；行数不超过 8 行不出筛选行（`SEARCH_FILTER_MIN_ROWS`，口径不变）。

#### 表单字段条件显示与批量选择（2026-09-01 支书裁决）

- **品牌字段按活动模板条件显示**：三会一课无品牌语义，品牌区（label + chips）不渲染；主题党日保留（实现：calendar-tab renderFormStep 按 `tpl.category === 'theme-day'` 条件渲染）。
- **参与人/名单集体选项**：PersonPicker（multi）启用 `stageBatch` 时，面板头部显示「按阶段批量」chips（正式党员/预备党员/发展对象/积极分子），点击批量勾选/取消当前可见范围该阶段全部人员；chip 激活态表示该阶段已全选。三会一课参与人含「积极分子」快捷项（不强制参加、鼓励列席）。
- **唯一选项 hover 即选**：模板选择 Step1 中仅一个子选项的类别（如主题党日），按钮移入即选中（`data-hover-select`），降低点击时间；多选项类别保持点击选择。
- **工作台内嵌面板统一用 `card rounded-xl p-4`**（圆角 `--radius-md` 12px / 内边距紧凑档 16px——**局部例外**：内嵌于工作台 tab 内的从属面板，密度高于页面级主卡）：标题 `font-title-cn text-sm font-bold` + 计数 badge + 描述行 + `divide-y` 列表（对齐 handoff-inbox/report-inbox）；禁止自创 `bg-gray-50/50 border rounded-lg` 非标卡片变体。

### 4.4 侧边栏（Sidebar）

#### 规范

| 属性 | 值 |
|------|-----|
| 背景 | `var(--surface-sidebar)` (纯白 `#FFFFFF`) |
| 边框 | 右侧 `1px solid var(--neutral-200)` |
| 宽度 | `260px`（≥768px）/ `280px`（<768px） |
| 阴影 | 无 |
| 遮罩背景 | `rgba(0, 0, 0, 0.3)` 无反光 |
| 过渡 | `transform 200ms ease-out` |

### 4.5 顶部导航（Header）

#### 规范

| 属性 | 值 |
|------|-----|
| 背景 | `var(--primary-900)` (`#7A0010`) 纯色，无渐变 |
| 高度 | `56px` |
| 阴影 | `0 1px 3px rgba(0, 0, 0, 0.12)` |
| 滚动态阴影 | `0 2px 8px rgba(0, 0, 0, 0.15)` |
| 位置 | `position: fixed; top: 0; z-index: 50` |
| 页面留白 | body `padding-top: 56px` |

### 4.6 模块标签（Module Tab）

#### 排序原则

标签按**增量 > 存量**排列：增量（产生新数据的操作）排在存量（查看已有数据）之前。增量内部和存量内部的具体顺序需具体分析。日历与写入同属增量（均涉及带时间戳的待办数据），应合并在同一标签。

#### 功能融入优于独立

辅助性功能融入主功能 tab，不独立成 tab。判定标准：该功能是否依赖主功能的数据上下文？若是，则融入主功能 tab 作为子区块；仅当功能完全独立、不依赖主 tab 上下文时才独立成 tab。

已落实案例：经验沉淀融入监督复盘（督促清单）、追踪看板融入专班管理（活动进度）、专班工作量融入项目看板。

#### 职责有入口

角色有职责就必须有系统入口。如果制度文件（如支委与党小组定人定责定岗说明.md §二 党小组组长职责表）定义了某项职责，但系统中无对应操作入口，则视为功能缺失，需补全。

已落实案例：党小组组长复盘反馈职责→新增复盘提交 tab。

#### 视角正交

同一数据可从不同视角查看，不重复操作入口。视角不同不等于功能重叠——操作入口按赋权范围约束分布，只读视图可全局共享。

已落实案例：人全景（以人为中心）只读 vs 常设赋权（以项目为中心）写入，两入口互补不重叠。

#### 工作台分组主轴（2026-09-14 支书裁定·全盘重设）

> 支书实报「tab 怎么划分，要做一次全部重新的考虑」。

**主轴：按行为性质分四组**（不按业务域分）——四组标准适用**支部角色工作台**（支书 / 组织 / 宣传 / 纪检 / 组长 / 成员**六台**）；**党委台为院级一组例外**（3 个页签统一归「党委治理」，见 [PARTY_COMMITTEE_DESIGN.md](../contracts/PARTY_COMMITTEE_DESIGN.md)）。⚠ **与 §2.8 的「7 个工作台」不是矛盾**：`bootstrapPage` 共注入 **七个**工作台＝上述**六台 ＋ 党委台**（党委台不适用本处四组标准，按「党委治理」一组，见上方链接）：

| 组 | 判定问句 | 典型成员 |
|---|---|---|
| 总览 | 今天先看哪 | 今天 / 待办 / 工作概况（**六台中的五台同构**；**支书台该位置为 L2 变体「全局概况」**，见下方「tab 命名一致性」） |
| 我的职责 | 我要动手做什么（写操作） | 活动管理 / 考勤管理 / 考察管理 / 专班管理 / 成员名册 / 人才库 / 组员进展 / 通知发布 / 上报党委 / 党小组 / 补课（并入「考勤管理」一级分段） |
| 协作与知情 | 我可以看什么（纯只读） | 知情查看（活动工作组 / 专班工作组分段）/ 支部分工 |
| 制度与答复 | 哪些是必守与要回的 | 我的处置 / 意见反馈 |

> **组名沿革（2026-10-24 支书裁定）**：首组由旧名改「总览」、只读组由旧名改「协作与知情」；「我的职责」「制度与答复」不变。组名不得与组内页签名逐字相同，故「知情查看」只作页签名，不再作组名。

组内仍按「增量 > 存量」排序（见本节排序原则）：「我的职责」内先排产生新数据的写操作。

**「党小组」内部区块顺序**（2026-09-27 批次 215 立 · 2026-10-04 批次 373 改准）：① 未分组归组条 → ② 党小组清单（组长 / 副组长同列行内管理：任命 / 撤销 / 改名 / 解散）→ ③ 跨组进展（只读知情）。判据＝母本 `content/02_institution/COMMISSIONER_DUTY_FRAMEWORK.md` §A「组织关系上，支委会领导党小组」——**支部层先于组层**。沿革：支书 2026-09-27 原话「div 支委为什么在党小组的下面」的落点（支委身份配置属支部层）后归「支委会」；党小组自发起活动与工作组成员授权（原「项目赋权」）已随批次 373 归「活动管理」。

**党小组自发起活动的归集落点**（2026-09-27 立 · 2026-10-04 批次 373 改准）：党小组自己发起（活动方向 `bottom-up`）的活动**只读归集**已并入「活动管理」页（一卡「党小组活动」）；「活动管理」（支书台）是活动的**写入主线**（日历 / 写入 / 查询），新建时复用其写入浮窗 ⇒ **写入入口只有一处**；两者是同一活动体系的「写入主线」与「组维度只读视图」两层（批次 373 后同页承载、不再分属两页签）。

**减法规则·同质薄壳合并（2026-09-14 支书裁定）**：功能同质、仅作薄包装的 tab 合并为一个 tab，内部用分段钮切换视图——「专班查看」（纪检 / 组长 / 支书三台）与组织台「活动查看」合并为单个**知情查看**承载 tab（内部分段：活动工作组 / 专班工作组；单一源 `components/record/insight-view.js`）；纪检台「补课制度」并入「考勤管理」的一级分段（内部分段：考勤 / 补课），「制度与文本」tab 及其支部邮件查收分段已废止。判定沿用本节「功能融入优于独立」。

**核心组改为显式声明**：**注册表显式声明核心组**（固定项声明，不再以显示标签反推）；党委台保持「党委治理」单组，无需特例。

#### tab 命名一致性（2026-09-27 立 · 命名裁定成文 · 单一源）

> **口径**：**同一语义组件跨台必须同名**——同一功能、同一组件、同一数据，在各角色工作台**必须用同一个 tab 名**，不得因「这台先写、那台后写」各起一名。**tab 名的差异只能由「职责不同」支撑，不得由「实现历史」支撑**：若两台显示名不同，必须能**指认二者职责 / 视角层级的实质差异并引母本**；指不出实质差异者，一律**收敛为同名**。
>
> **判据（可判）**：
> 1. 两台 tab 的**底层组件单一源相同**且**职责相同**（如 `docs/src/components/record/insight-view.js`）⇒ 必须同名；
> 2. 显示名不同时，须写出「**职责 / 视角层级（L0 / L1 / L2，见 §一 原则9）的实质差异 ＋ 母本原文**」；写不出 ⇒ 视为违规，收敛为同名；
> 3. 差异一经职责支撑即成**保留项**，**不许抹平**——「不该相同的不要强行拉平」与「该相同的不要两套名」是本口径的两面。
>
> **保留项明示（支书台「全局概况」）**：支书台「全局概况」（键 `overview`）＝ **§一 原则9 的「L2 全局视角」落点**（统一待处理主队列 ＋ 异常/督办另区 ＋ 责任线/指标按需展开，见 §4.10），与其余五台的 **L0 / L1「工作概况」**（汇报 / 卡点 / 在办三区）**不是同一物** ⇒ 按本口径**应当保留、不得改名为「工作概况」**。**母本原文**：
> - §一 原则9：「信息密度分层：**L0 个人视角**（自己）/ **L1 条线视角**（上级看下级的条线在办：谁在干什么、有无异常）/ **L2 全局视角**（支书看全部条线+块块）……设计落点：**支书工作台全局概况以统一待处理主队列为先，责任线与指标按需展开**」；
> - §4.10 视图表：「**执行层仪表盘｜支书「全局概况」**」列为独立视图模式；
> - `content/02_institution/COMMISSIONER_DUTY_FRAMEWORK.md:368`（§F.6）：「做与看……**支书工作台全局概况以统一待处理主队列为先，责任线与指标按需展开**」。
>
> **现状速查（实读 2026-10-25）**：跨台同名 tab 中，`知情查看`（`tf-view`，支书 / 组长 **2 台**；成员台同名组件已按对象改称「专班动态」）与 `我的处置`（`my-dispatch`，5 台）**均系同一组件、同一职责 ⇒ 同名保留**；支书台与其余五台的 `overview` 位置**系 L2 与 L0 / L1 两层 ⇒ 按本口径保留两套名**（键同为 `overview`，`docs/src/capabilities/secretary-workspace.js` ＝「全局概况」，其余五台 ＝「工作概况」）。同名但语义两分者（支书台 `活动管理`＝全支部 L2 / 组长台 `本组活动`＝本组 L1；组织台 / 组长台 `考察管理`＝专班 / 本组活动两数据域；组织台 `思想汇报`＝台账 L1 / 成员台 `思想汇报`＝本人提交 L0）如需副标区分，属**待裁文案**、不在本口径内（方案见 [MODULE_UI_DESIGN.md](../module/MODULE_UI_DESIGN.md) §四.4）。
>
> **同批改准**：上方「工作台分组主轴」表原写「今天 / 待办 / 工作概况（各台同构的核心三件套）」——该句与支书台实况不符（支书台该位置为「全局概况」），本批按本口径**改准为「六台中的五台同构、支书台该位置为 L2 变体『全局概况』」**。这是**改准既有瑕疵、不是新立**（母本依据即上引 §一 原则9）。

#### 规范

| 状态 | 背景 | 文字色 |
|------|------|--------|
| 默认 | `transparent` | `--neutral-700` |
| 悬停 | `--surface-hover` | `--neutral-800` |
| 激活 | `--surface-active` | `--primary-700` |
| 激活（强调）| `--primary-700` | `#FFFFFF` |

> CSS 实现见 `docs/src/styles.css` 的 `.module-tab` 选择器。

### 4.7 角色按钮/卡片（Role Button / Card）

角色识别用身份圆点或角色徽章（`--color-identity-*`）；不得用左侧色条（SD-109 / CASE-DESIGN-033）。

> CSS 实现见 `docs/src/styles.css` 的 `.role-card` 和 `.role-card::before` 选择器——**已废止（2026-09-28 死码清理批）**：该族（`.role-card` / `.role-card-left` / `.role-card-content` / `.role-card-title` / `.role-card-desc` / `.role-cards-container` / `.role-icon` / `.participant-card` / `.leader-card` / `.commissioner-card` / `.organizer-card` / `.deep-card` / `.archived-card`）为**零引用死码**，已全部删除，**无现役落点**；身份标记按 §4.2「边线语义」只保留 1px 结构边，身份色走圆点 / 徽章。

### 4.8 支委嵌套子视图（Commissioner Nested View）

「支委」采用统一入口 + 嵌套子视图的层级结构，避免3个独立按钮导致的视图层级混乱。

**交互流程**：
1. 点击「支委」→ 展开子视图（3个支委角色选项）
2. 再次点击「支委」→ 收起子视图
3. 点击子视图中的具体支委角色 → 设置对应角色 + 保持子视图展开
4. 点击其他角色 → 自动收起支委子视图

**视觉规范**：

| 属性 | 值 |
|------|-----|
| 子视图容器 | `padding-left: 20px; margin-left: 20px; border-left: 1px solid var(--neutral-200)` |
| 子视图展开 | `max-height: 300px; opacity: 1; transition: 0.3s ease-out` |
| 子视图收起 | `max-height: 0; opacity: 0; overflow: hidden` |
| 子项卡片 | `padding: 10px 14px; border: 1px solid transparent; background: transparent` |
| 子项图标 | `32px × 32px`（比主卡片图标小 8px） |
| 展开指示器 | 向下箭头 SVG，展开时旋转 180° |
| 组织委员图标色 | `--accent-org-commissioner` (紫) |
| 宣传委员图标色 | `--accent-prop-commissioner` (蓝) |
| 纪检委员图标色 | `--accent-disc-commissioner` (琥珀) |

### 4.9 日历图例系统（Calendar Legend）

日历视图必须配套图例系统，确保无角色知识的成员也能通过颜色快速区分活动类型。

**显示规则**：仅当存在至少一种非默认色彩的活动时展示图例。无活动或仅有默认色活动时自动隐藏。

**交互**：图例默认展开，可通过「收起/展开」按钮折叠。折叠后仅保留标题栏。

| 属性 | 值 |
|------|-----|
| 容器 | `card rounded-xl p-5`（圆角 `--radius-md` 12px / 内边距标准档 20px） |
| 标题 | `font-title-cn text-sm font-bold` |
| 布局 | `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2` |
| 色块尺寸 | `12px × 12px, border-radius: 3px` |
| 标签字号 | `0.75rem`，颜色 `--neutral-600` |
| 空状态 | 图例整体 `hidden` |

**数据来源**：`constants.js` 的 `ACTIVITY_CAT_COLOR` + `ACTIVITY_TYPE_LABELS`，与日历着色使用同一色系索引。

### 4.10 数据展示视图组件

系统所有视图基于同一数据源（`BranchService.listActivities()`），各角色按需使用不同展示模式。

| 展示视图 | 适用场景 | 组件形态 | 当前状态 |
|---------|---------|---------|---------|
| 日历视图 | 全量活动时间分布（参与者/支书/党小组组长） | 月历网格 + 图例系统 | ✅ 已实现 |
| 表格视图 | 任务总览/档案清单（组织者/宣传/纪检） | 列式表格（状态+截止日期+负责人） | ✅ 已实现（inspector.js） |
| 查询视图 | 按条件筛选（纪检/支书） | 筛选表单 + 结果列表 | ✅ 已实现（query-view.js） |
| 看板视图 | 候选人阶段流转（组织委员） | 泳道列（待办→进行中→完成） | ✅ 已实现（kanban-tab.js / taskforce-tab.js） |
| 甘特视图 | 活动执行时间线（组织者） | 横向时间轴 + 任务条 | 🔜 规划中 |
| 画册视图 | 宣传物料预览（宣传委员） | 卡片网格 + 缩略图 | 🔜 规划中 |
| 表单视图 | 活动详情填写/编辑 | 表单组（标签+输入框+按钮） | ✅ 已实现（#calendar-create-panel） |
| 执行层仪表盘 | 支书「全局概况」 | 统一待处理主队列 + 异常/督办另区 + 责任线/指标按需展开 | ✅ 已实现（overview-tab.js） |
| 归档分页列表 | 归档库（活动/专班/通知） | 每页 10 条 + 页码窗口 + 搜索重渲染 | ✅ 已实现（archive-entry.js） |

**无上限数据分页铁律（2026-08-08 指令 #3）**：凡数据量随使用无限增长的列表一律分页。模式：每页 10 条 + 上一页/下一页 + 页码窗口（5 页）+ 「共 N 条 · 第 x/y 页」摘要；搜索/筛选/翻页触发整段重渲染，搜索时页码归 1。已落地：归档库三分页（党建活动/专班/通知）、查询视图（query-view.js）；后续新增无限增长列表必须自带分页。

**分页控件样式单一源（2026-09-14 支书裁定）**：分页控件（表下「上一页 / 页码 / 下一页」）统一落 `docs/src/styles.css` 的 `.page-btn`（翻页钮）与 `.page-num`（页码钮）——同高 **30px**（按钮规范「默认档」）、同边框、同圆角、同字号 **12px**；**当前页用自有类 `.is-current`**，禁止再借 `.chip-accent-on` 表选中态；颜色一律取主题变量（`--neutral-*` / `--app-accent-*`），深色主题自动跟随，**不再各写深色覆盖**。守卫见 `server/test/filter-row.test.mjs`。

**翻页标记单一源＝[`components/ui/pager.js`](file:///d:/GitHub/GSM1921-SOP/docs/src/components/ui/pager.js)（2026-09-14 支书裁定）**：导出 `pagerHtml({ page, pages, total, unit })`，是全站**唯一**产出 `.page-btn` / `.page-num` 标记的地方（样式仍归 `styles.css` 的 `.page-btn` / `.page-num`，本文件只产标记）；自 `list-filter.js` 内部**下沉为叶子件**是为断掉模块环（`relation-matrix → list-filter → inspector → vote-summary-panel`），供统一检索引擎与「人 × 项目」矩阵共用；**页数 ≤1 返回空串**（小表零负担）。守卫 `server/test/filter-row.test.mjs::S11`（`class="page-btn"` / `page-num` 只允许由 `pager.js` 产出）。

**表格样式单一源（2026-09-14 支书裁定·覆盖所有【表】）**：全站表格的表头与行样式**只允许一套**，落 `docs/src/styles.css` 的 `.data-table` 类族（表头 `8px 12px`／左对齐／`--neutral-500`／`--neutral-0` 底，表体行线 `--neutral-100`，行悬停 `--neutral-50`，数据格 `8px 12px`，表宽 `100%`／字号 `0.8125rem` 13px／行高 `1.25rem`）；**表头不得再由各 tab 各写一遍**；调用点只写 `<table class="data-table">`，行内不得再补 `w-full`/`text-xs`；列级特例（sticky 固定列、`whitespace-nowrap`、`truncate`）可按需在行内声明；表格横向滚动容器由承载组件提供 `overflow-x-auto`。**全站表格类族统一为 `.data-table` 一套**——表决矩阵已并入「人 × 项目」矩阵单一源，与表态矩阵均走 `.data-table`。守卫见 `server/test/filter-row.test.mjs` S3/S4、`S12`（**手写表格收敛台账**：`<table` 只允许出现在 4 个登记位置——`components/ui/list-filter.js` / `components/ui/relation-matrix.js` / `entries/tabs/disc/attendance-tab.js`（考勤明细） / `entries/tabs/secretary/group-progress-tab.js`（党小组清单），带防僵尸）。⚠ **成员名册不是手写表**（`entries/tabs/org/roster-tab.js` 走统一检索引擎的**列表模式**：网格行，`_listHeaderHtml` 自绘列头），不占 S12 名额；§4.20.5 / §4.20.8 的旧「名册＝数据表」表述已随此改准。

**「人 × 项目」矩阵＝宽表单一源（2026-09-14 支书裁定）**

> 支书原话：「活动的考勤考察，还是以 long form 为主，也就是每人次一行。wide form 是不是一个更加简明的表现方式呢？人和活动/专班/别的……分离开后，其实存在一种**转置**方式！第一列是人的话，就可以展示他参加的项目；如果第一列是项目，那就可以看有哪些人。这是一个**很全局性的**需要思考和改进工程！」
> 支书裁定：① **宽表默认**（long form 降为「明细 / 导出」下钻）；② 矩阵**推广到其它二元关系域**（支部分工、专班报名总表、表态汇总）。

凡「人 × 项目」这类**二元关系**（考勤、考察、支部分工、专班报名总表、表态汇总）一律走单一源组件 [components/ui/relation-matrix.js](file:///d:/GitHub/GSM1921-SOP/docs/src/components/ui/relation-matrix.js)：

1. **转置双视图**——`byPerson`（行＝人，列＝项目，看「某人参加了哪些」）与 `byItem`（行＝项目，列＝人，看「某项目有哪些人」）**互为转置**：同一份数据、同一 cell 口径，切换只换视角，不是两张表；
2. **项目维列上限 6**（`MATRIX_COL_LIMIT`）——项目（活动/专班/工作项）随年份无限累积，列不能无限长；超限时给「**显示全部 N 项**」一键展开（展开态按 `stateKey` 记忆，跨重渲染不丢），行维保持全量；
3. **横向滚动 + 首列吸附**（`overflow-x-auto` + `sticky left-0`）——桌面 / 宽表横向滑动时维度名不丢；≤640px 不靠横滑，改按第 9 条堆叠；
4. **筛选归调用方**（活动名/时间区间/姓名/分面），组件只负责「列取哪几项 + 转置 + 展开」——筛选是各域口径，矩阵是共同载体；
5. **载体不另造样式**——表格用 `.data-table`，展开钮用 `.lf-btn`（全站单档 38px/13px），不为矩阵新增类族（`styles.css` 属禁改文件）；
6. **默认视图＝宽表**（long form 的定位改为「明细 / 导出 / 打印」下钻）；
7. **人维分页**——`MATRIX_ROW_LIMIT = 10`（每页 10 人），`cfg.rowLimit` 可配、**0＝不分页**；人维无论落在行（按人）还是列（按项目）都按同一页切片，页控件走 `components/ui/pager.js::pagerHtml`（翻页标记单一源，见 §4.10「翻页标记单一源」）；
8. **`cfg.cellClass(pid, iid)` 单元格附加类钩子**——单元格语义经既有语义类复用（如表态矩阵的「异议」红底 /「未投」灰字复用 `.vs-object` / `.vs-none`），**不为矩阵新增样式类族**。
9. **窄屏堆叠＝同一关系行的响应式形态（2026-10-21 Task 7 / B-499-10）**——矩阵表与引擎表共用 `data-responsive="cards"`：≤640px 时 thead 隐藏，每行成为一张卡（`byPerson`＝一人一卡、卡内「项目名·状态」；`byItem`＝一项一卡、卡内「姓名·状态」），行表头（`tbody th`）作卡标题，每个 `td` 用 `data-label`（当前可见列名）作字段名。**这不是卡片矩阵**：仍是同一张表、同一份数据、同一 cell 口径（含 `—`、状态徽标、下钻），只是响应式重排；转置、列上限 6、显示全部、人维分页全部保留。卡式行内 `sticky` / `min-width` 必须清零（`styles.css` 单一源），容器不限高、不再表内横滚；桌面 ≥1024px 仍是原宽表 + 首列吸附。

**转置双视图的调用点清单**：考勤（`disc/attendance-tab.js`，按人 / 按活动）、考察（`disc/inspection-tab.js`，按人 / 按项目）、支部分工（`secretary/work-map-tab.js`，平铺模块 / 按人 / 按项目三视图，缺省「按人」宽表）、专班报名总表（`org/taskforce-tab.js`，人 × 专班，列封顶最近 6 个专班可展开）、表态汇总（`components/governance/vote-summary-panel.js`，行＝议题、列＝应到成员）。⚠ 思想汇报**已不是矩阵**（2026-10-20 第三轮 IA 判例②）：组织台只保留「未交 / 待初阅 / 待补充」例外清单，完整记录落个人档案 `person.html`。

**已迁移**：`entries/tabs/disc/attendance-tab.js`（考勤矩阵，默认「按人」，`byActivity`＝转置视图）、`entries/tabs/disc/inspection-tab.js`（考察，默认「按人」，新增「按项目」＝转置）、`entries/tabs/secretary/work-map-tab.js`（支部分工）、`entries/tabs/org/taskforce-tab.js`（专班报名总表）、`components/governance/vote-summary-panel.js`（表态汇总）。
**已撤出（2026-10-20 判例②）**：`entries/tabs/org/thought-review-tab.js` 的「人 × 期次」全量矩阵已收窄为例外清单（`renderFilteredList` 按人分页，三组：未交 / 待初阅 / 待补充）；不得以矩阵形态回潮。
**口径例外（两处，经支书批准并在守卫登记）**：表态汇总走 `colLimit: 0`（议题维＝单场议程，有界，不需「最近 6 项」封顶）与 `rowLimit: 0`（人维＝本场应到名单，须一屏看全表决分布）；二者由 `relation-matrix.test.mjs::S5` 锁白名单防僵尸。
**待迁**：**（空）**——各二元关系域已全部迁入；如需新增域，按「项目维＝谁、cell 语义＝什么」先定口径再接组件，**不得各写一版**。
**守卫**：`server/test/relation-matrix.test.mjs`（S1 组件单一源 + 人维分页 + 引用 `pager.js` + **窄屏卡式结构（`data-responsive="cards"` / `data-label` / `rm-scroll`）** / S2 参与方不得自造矩阵（`<th class="sticky left-0">` 只允许出现在组件内）/ S3 宽表默认且 long form 降为「明细」/ S4 矩阵类实现收敛台账（白名单已清空）/ S5 `rowLimit: 0` 须登记备案 + 白名单防僵尸 / **S6 思想汇报已撤出矩阵：组织台只渲染例外清单（未交 / 待初阅 / 待补充），不得回潮矩阵或按人分组的自建列表** / ① 真机：默认宽表 → 列上限 6 → 一键展开 → 切转置视图行列互换 / **② 真机：思想汇报例外清单（无 `.rm-root` / 三组在位 / 完整记录走个人档案）**）；**分页全覆盖另有真机全站普查守卫 `server/test/page-sweep.test.mjs`**（P1 引擎列表渲染行数 > 10 必须有翻页控件 / P2 矩阵人维 ≤ 10 行且计数口径为「共 N 人 · 第 x / y 页」/ P3 手写表格 > 10 行须有翻页 / P4 首列是人的引擎表须有搜索框（引擎门槛 `SEARCH_FILTER_MIN_ROWS` 之内不要求）/ P5 零 pageerror / **390×844 逐 tab：`documentElement.scrollWidth ≤ innerWidth + 1`，矩阵须卡式或滚动兜底**）。

**执行层仪表盘（2026-08-08 指令 #2；2026-10-18 改准）**：支书「全局概况」以统一待处理主队列为先，待决定/确认与异常/督办分开；责任线、指标和趋势按需展开，不占首屏主位。

#### 4.10.1 「数据格式 → 视图模式」对照表（2026-09-27 立 · 裁定③ · 选视图的单一源）

> **地位与关系**：本节上表（§4.10）列**有哪些视图**（视图清单，**上位**）；本表立**「拿到一块数据 → 该用哪个视图」的正向映射**（**明细层**，下位）。**日后新增任何区块，一律先按本表选定视图**。
> **不新造**：本表 12 行**不新造视图、不新造档位**——各行全部归纳自 §4.10 既有视图清单与既有裁定（§4.6 模块标签「功能融入优于独立」/ §4.12 交互载体决策 / §4.18 文案规则）；凡既有节已明定者，本表**只补「什么信号决定用它」，引既有、不复制**。

| # | 数据格式 / 形态 | 该用的视图 | 判据（什么信号决定用它） | 本仓实例（`文件:行`） | 反例（用错的实例） | 落位（新增 / 并入既有） |
|---|---|---|---|---|---|---|
| 1 | 多行同字段 | 表格（`.data-table` ＋ 统一检索引擎分页） | 首列是同一维度、行数 > 1；行数 > `SEARCH_FILTER_MIN_ROWS`(8) 才挂检索条 | `docs/src/components/ui/list-filter.js`；`docs/src/entries/tabs/disc/makeup-tab.js` | 小表强加检索条（已修，`content/04_web_design/evolution/archive/BRANCH_WORK_MAP.md:87`）；成员名册已改引擎**列表模式**（网格行，不是 `.data-table`） | **新增**（视图＝§4.10 既有；判据 / 反例新增） |
| 2 | 单实体档案 | 卡片（`.card`，一份＝一卡） | 一条记录、字段多、需并读 | `docs/src/entries/tabs/party-committee/monitor-tab.js`；`docs/src/entries/tabs/org/talent-tab.js` | 「全量成员档案平铺」（已收敛为观察卡，`docs/src/entries/tabs/org/talent-tab.js` 头注即反例记录） | **新增**（视图＝§4.2 卡片既有；判据 / 反例新增） |
| 3 | 跨期 / 交叉对比 | 矩阵（`docs/src/components/ui/relation-matrix.js` 转置双视图，默认宽表） | 二元关系（人×项目 / 人×期次） | 本 §4.10「转置双视图」（单一源 `relation-matrix.js`）；`docs/src/entries/tabs/disc/attendance-tab.js`、`docs/src/entries/tabs/org/taskforce-tab.js` | long form 当主视图（2026-09-14 裁定降为「明细 / 导出」下钻，本 §4.10「默认视图＝宽表」条）；思想汇报已收窄为例外清单（2026-10-20 判例②） | **并入既有**（本 §4.10「转置双视图」；只补判据） |
| 4 | 流状事件 | 时间轴 / 日志（行＝时间＋动作＋人） | 有先后、需留痕、只增不改 | `docs/src/entries/tabs/secretary/group-progress-tab.js`（组级变更留痕）；`docs/src/components/feedback/issue-detail.js`（评论 timeline） | — | **新增**（视图＝§4.10 表外既有实现；判据 / 实例新增） |
| 5 | 分类归属 | 看板 / 分列（只渲染有内容的分桶） | 每行必落且仅落一桶 | `docs/src/entries/tabs/org/taskforce-tab.js`（三桶）；`docs/src/entries/tabs/prop/kanban-tab.js` | 空桶恒渲染撑 `min-h-[120px]`（已修，`content/04_web_design/evolution/archive/BRANCH_WORK_MAP.md:61`） | **新增**（视图＝§4.10「看板视图」行；判据 / 反例新增） |
| 6 | 进度与占比 | 进度条 / 迷你条 | 面向「未完成」的推进度 | 本 §4.10「执行层仪表盘」KPI 进度条 | 「已完成 N/总数」无差异存量统计（违 §一 原则11） | **并入既有**（本 §4.10 执行层仪表盘；只补判据） |
| 7 | 少量关键数 | KPI 条（页首内联一行） | ≤ 约 5 个摘要数、进入即见 | `docs/src/entries/tabs/secretary/report-up-tab.js`（统计条）；`docs/src/entries/tabs/party-committee/governance-overview-tab.js` | `docs/src/entries/tabs/secretary/committee-meeting-tab.js`「支委会场次 N」＝累计存量数（原则11 违例候选） | **并入既有**（本 §4.10 执行层仪表盘 KPI 顶栏；只补判据） |
| 8 | 两两关系 | 关系图 / 矩阵 | 关系是主体、非时序 | 单一源同第 3 行 `docs/src/components/ui/relation-matrix.js` | 各域自造矩阵（已收，守卫 `server/test/relation-matrix.test.mjs`） | **并入既有**（同第 3 行单一源；只补判据） |
| 9 | 可逐项勾选的清单 | 复选列表 | 逐项独立、需一次提交多条 | `docs/src/entries/pages/party-committee-meeting-entry.js`（拟上会清单 `pcm-cand` 复选）；`docs/src/entries/tabs/party-committee/dispatch-tab.js`（支部勾选） | chip 承担筛选（禁，本 §4.12「筛选行载体」） | **新增**（视图＝§4.10 表外既有实现；判据 / 反例新增） |
| 10 | 一句话结论 | 提示条（notice bar） | 结论 / 口径需常驻可见、不占流程序号 | `docs/src/entries/pages/party-committee-meeting-entry.js`（效力口径提示条） | 制度原文进界面（违 §4.18.3 C7） | **新增**（视图＝§4.10 表外既有实现；判据 / 反例新增） |
| 11 | 时间分布 | 日历（月 / 周 / 日 / 列表四视图） | 以「日期」为主索引 | `docs/src/components/record/calendar.js`；本 §4.10 日历视图行 | — | **并入既有**（本 §4.10 日历视图行；只补判据） |
| 12 | 表单录入 | 表单视图（载体四选一：悬浮 / 就地 / 内联 / 跳转） | 录入动作，按字段数与主次选载体 | 本 §4.12 交互载体决策规范；`#calendar-create-panel` | 载体误用（本 §4.12 明写防两极化） | **并入既有**（本 §4.12；只补判据） |

> **与既有节的重复处置（逐格去向）**：第 3 / 6 / 7 / 8 / 11 / 12 行＝**并入既有节**（矩阵＝ §4.10「转置双视图」、进度条与 KPI＝ §4.10「执行层仪表盘」、日历＝ §4.10 日历视图行、表单载体＝ §4.12）——**只补「什么信号决定用它」，不复制既有条文**；第 1 / 2 / 4 / 5 / 9 / 10 行＝**新增「按数据格式选型」这一维**（视图本身在 §4.10 / §4.2 或表外既有实现里已有，判据 / 反例为本表新增）。**12 行无一行与既有标准冲突**。
> **另注**：§4.10 视图清单中「看板视图 / 查询视图 / 甘特视图 / 画册视图」的「当前状态」列标 `🔜 规划中`（2026-08-08 立表时状态）——其中看板 / 查询已有落地实现（本表第 5 / 1 行实例）；该列属**立表时状态、未随实现更新**，本节**不动 §4.10 状态列**，只如实登记（该「数据格式 → 视图模式」对照表已升为 §4.10.1 正式条文、单一源即此处）。

### 4.11 图标规范

图标是组件的一种特殊形态，本节规定其出口、色彩契约、尺寸与多色边界。

#### 4.11.1 格式要求

- 图标必须由 `docs/src/core/base/icons.js` 的 `icon(name, opts)` 产出；`<svg>` 生成点只允许出现在该文件（白名单 2 处，逐条写明理由；白名单只免「生成点」，不免色值）。
- 组件不得内联 `<svg>`，不得用 CSS data-URI 拼图标（含 `%23` 编码的色值）。
- 禁止使用：Emoji（如 🔍）、PNG 图标、Icon Font。
- 图标是装饰性图形：默认 `aria-hidden="true"`；带 `aria-label` 的有名图形不得同时 `aria-hidden`。

#### 4.11.2 SVG 图标色彩契约

| 项 | 规则（布尔） | 判据 / 守卫 |
|---|---|---|
| 出口 | 图标只经 `icons.js`；`components` / `entries` / 样式里 `<svg`、`data:image/svg`、`createElementNS(…svg…)` 计数为 0（白名单 2 处除外；白名单只免生成点，SVG 片段色值仍按下一行判） | `icon-color-guard::G1` |
| 默认色 | `stroke` 默认 `currentColor`，颜色由**宿主文字色**继承；`fill` 默认 `none` | `icon-color-guard::G2` |
| 显式色 | 确需传 `stroke` / `fill` 时，取值只许 `currentColor` / `none` / `var(--token)`；字面色值（hex / rgb / 色名）计数为 0 | `icon-color-guard::G2` |
| 状态色 | 状态色只经 `--tint` 传入图标，且只在**计数 > 0 或状态成立**时出现；`--tint` 只收 `var(--token)` | `icon-color-guard::G3` |
| 状态色档位 | 状态色取 `--status-*-text` 文字档；填充档（`--status-success|warning|error|info`）只进徽章 / 圆点 / 图例 / 左条，作图标笔触或数值时计数为 0 | `status-color-guard::S1` ＋ `icon-color-guard::G3` |
| 主题色 | 主题色只用于选中态 / 主操作 / 本人标识；普通图标笔触取中性档或状态文字档 | `theme-palette-guard` |
| 品牌色 | 党徽 / 插画才用品牌层（`--party-red` / `--party-gold`）；普通图标不取品牌色 | `theme-palette-guard::T5` |
| 硬编码 | 图标相关代码内硬编码色值计数为 0，扫描含 data-URI 的 `%23` 形态 | `hex-hardcode-guard` ＋ `icon-color-guard::G4` |
| 尺寸 | 尺寸由 CSS 类驱动（`w-4 h-4` 等）；`icon()` 传数字 `size` / `width` / `height` 的数量受白名单约束，逐条写明理由 | `icon-color-guard::G5` |

**单色 / 双色 / 多色边界**

- **单色（默认）**：线稿图标只有一条笔触色（`currentColor` 继承），实心图标只有一种填充色。
- **双色（限用）**：同一图标内允许「笔触 ＋ 填充」两色，两色都取令牌（如 `currentColor` ＋ `var(--surface-card)`），第二色只用于挖空 / 底衬。
- **多色（需登记）**：只允许出现在党徽与插画（品牌层）；普通图标出现三种以上色值即判红，确需多色须登记白名单并写明使用面。

**图标不单独承担状态语义**

图标不单独承担状态语义，须同时有文字标签（「已逾期」「未读 3 条」「已驳回」）；颜色只作加重，文字与形态承担识别。状态成立条件不满足时回落中性档，不留彩色空态。

**守卫**：`server/test/color-ratchet-guard.test.mjs`（G1–G5）。状态色档位另见 `status-color-guard`，主题 / 品牌色另见 `theme-palette-guard`，硬编码存量另见 `hex-hardcode-guard`。

#### 4.11.3 图标使用示例

```js
import { icon } from '../../core/base/icons.js';

// 单色线稿：颜色随宿主文字色（按钮 / 列表行 / 徽章）
icon('bell', { className: 'w-4 h-4' })

// 有语义的状态色：只经 --tint 传入文字档，并配文字标签
`<span class="stat-icon-tint" style="--tint:var(--status-error-text);" aria-hidden="true">${icon('warning', { className: 'w-5 h-5' })}</span>
 <span class="stat-card__label">逾期 3 条</span>`
```

### 4.12 交互载体决策规范

> 指令"适用悬浮表单的场景有点受限，下拉选择和表单出现的位置值得深究"。系统录入/操作按场景判定载体，防止"所有表单都内联在页面"或"所有操作都弹窗"两极化。

四种载体按场景判定：

| 载体 | 适用场景 | 判定要点 |
|------|---------|---------|
| 悬浮表单 | 轻量录入（≤3 字段）；需要上下文锚定的主录入（如写入活动） | 录入动作，字段少或主流程 |
| 就地展开 | 以「查看」为主 + 快捷操作 | 读为主，不破坏页面常驻结构 |
| 内联面板 | 页面主流程长表单（多字段、多步骤） | 常驻、需要持续可见 |
| 跳转 | 整页级操作 | 独立页面 |

**门槛（2026-11-25 批次 637 · `D-935`，数值化后可核）**：

1. 字段 **≤3** 且无附件 / 选人 / 多步 → **浮窗**（`openFormModal`）。
2. 字段 **4–8** → 浮窗但必须 `fieldset` 分组（`openFormModal.group`）。
3. 字段 **>8**、含上传 / 选人 / 多步 → **内联面板或独立页**；浮窗只承载摘要与跳转。
4. 浮窗内**不得**新增内联 `font-size` 与手写段落 `margin`——说明句一律用 `.modal-note` / `.modal-note--hint`。判定：`style-ratchet-guard::W8`（基线只减不增）。

**已落实案例**：
- 支书「写入活动」→ 悬浮表单（`openModal` 720px，Step1 选模板 → Step2 填表单），提交成功关闭悬浮 + 列表刷新（2026-08-05）
- 组长工作台「添加记录」→ 就地展开（查看为主 + 快捷录入）
- 纪检批注 → 悬浮表单（`openFormModal`）

**筛选行载体（2026-09-14 补；2026-10-20 按 D-738 改准）**：筛选器不属上表四种载体，单独定则——关键词用紧凑档输入框，每个可枚举维度默认用**一个下拉**（首项「全部」）；人维表（`personFacets`）可按 §4.28 用引擎 `facetStyle:'chip'`；仅互斥视图切换才用分段钮；**禁止页面自写 chip 承担筛选**（详见 §4.3「筛选行规范」与 §4.28）。

### 4.13 选人规范（PersonPicker）

> "我们人太多了"——全支部约 50 人，select 罗列人名不可搜索、不可分组，选择成本高。

**硬性规则**：
1. 凡选择「具体人」，一律使用 `PersonPicker`（自带姓名/学号搜索 + 党小组分组 tabs + 单选/多选）
2. **禁止用 select 下拉罗列人名**
3. 表单内选人同样走 PersonPicker（嵌入表单渲染）
4. 候选范围过滤用 PersonPicker 的 `filter` 选项（如排除支委），不得预生成 select option

**例外：「任命 / 指派到人」可用下拉（2026-09-14 支书裁定）**

> 判据是**语义两分**，不是载体偏好：**「选名单里的成员」**（参与人、流出对象、批量处理、候选人）→ 必走 PersonPicker；**「把某职责任命/指派给谁」**（任命支书、分工到人、落实责任人）→ 允许下拉。理由有二：① 指派类字段常是**混合取值**（「支委角色」或「具体成员」二选一），PersonPicker 只表达「具体人」，硬换会丢掉「按角色指派」这一档；② 任命类候选集合小且需并列显示「现任/发展阶段」等旁注，下拉反而读得更快。

**已登记例外（全站共 3 处，守卫 `filter-row.test.mjs::S9` 锁白名单）**：

| 位置 | 语义 |
|------|------|
| `components/governance/org-setup-wizard.js` | 换组织向导内任命 |
| `entries/tabs/secretary/workforce-panel.js` | 支书台分工到人（支委角色 或 具体成员） |
| `components/governance/resolution-followup-manager.js` | 决议落实「责任人」（与分工同口径） |

**已落实案例**：工作组成员授权选人（原「项目赋权」；原 select 罗列人名 → PersonPicker 搜索选择，2026-08-05）。

### 4.14 状态徽章（Status Badge）

> 行内状态下拉（原生 select）→ 轻交互徽章原型。行内状态展示优先用徽章而非下拉框。

- 通用组件 `status-badge`：渲染「色点 + 文字」徽章，点击弹出小悬浮选择器（clamp 边界定位），选中即改
- 用途：任务状态 / 考勤状态 / 交接状态等行内状态，替代原生 select 下拉
- 交互：触屏可点（click 触发，非 hover）；点击外部 / ESC 关闭；已归档等只读场景禁用
- 已落实：任务状态（inspector.js）原型先行；考勤/交接视效果决定推广

**两族收口（2026-11-03 批次 530）**：

- **展示型只许 `.badge`**（含 `.badge--accent` / tone 变体）：不可交互，色点 + 文字；不得再定义 `.state-badge*`。
- **交互型只许 `.status-badge`**：可点 / 可切换，保留 focus-visible 与 aria；弹出选择器沿用 `.status-badge-popover`。
- 三处手写胶囊（`workforce-panel` / `roster-tab` / `thought-report-tab`）一律改走 `badges.js::badgeHtml`；守卫 `ui-color-semantics::C2` 已改为「不得再定义 `.state-badge`」。`DS_03 §4.15` 是意见反馈，不承载徽章规则，勿混。

#### 计数与提示（2026-09-29 立 · 支书裁定）

- **未读 / 待处理计数＝数字小圆**（**微信消息提醒范式**）：`text-xs font-semibold` ＋ `min-width:16px;height:16px;padding:0 4px`，圆角 `9999px`，**贴宿主右上角**（如 `top:2px;right:2px`）；**≥10 收敛为 `9+`**（不撑破圆）。
  - **底色随宿主背景（2026-09-29 批次 294 · 支书复议裁定）**：**深红底 ⇒ 党徽金**（`background:var(--party-gold)` ＋ 深字 `text-amber-800`）—— 例：顶栏铃铛 `#notif-badge`，顶栏是**深红底**、红角标与底同色系、对比不足；**白 / 浅底 ⇒ 功能红**（`background:var(--party-red)` ＋ `text-white`）—— 例：首页通知卡内的归并条计数。
  - **口径沿革（如实）**：批次 285 曾**一刀切**为「红底」（当时只看到白底宿主）；批次 294 支书复议顶栏角标「**我更喜欢金色，因为背景是党建红了对比不明显**」⇒ 由「一刀切」升为**随宿主背景选择**。**不是**推翻「功能色只表语义状态」，而是补上「**语义相同、底色随对比需要**」这一层。
  - **落点**：右上角铃铛 `#notif-badge`（`components/shell/header.js`，深红底 ⇒ 金）· 归并条计数（`components/governance/notice-view.js`，白底 ⇒ 红）。
  - **不落 hex**：一律走令牌 ＋ 工具类（守全站 hex 口径，`hex-hardcode-guard`）。
- **同类归并条＝并排 chips**：相同类（同标题）的通知**归并为一条**，且**各类并排成一行**（`flex flex-wrap`），**不得一类独占一整行**（支书 2026-09-29：「每排就这么几个字，有点浪费」）；chip 内＝**类名（`text-sm`，与条目标题同档）＋ 数字小圆**；点按**就地展开**（native `<details>`，**保留原生三角**、不隐藏以免双三角）。
  - **宽度规则（2026-09-29 批次 294 · 支书评议）**：**收拢＝并排小胶囊**（等距 `gap` ＋ 等内边距，**不随内容挤**）；**展开＝整行铺开**——`.notice-group-chip[open] { flex: 1 0 100% }`（`docs/src/styles.css` 的 `.notice-group-*` 段），展开内容**不再挤在胶囊宽度里**，并以 `summary` 下边框与收拢态分隔。（支书原话：「**summary 展开后好丑**，请研究一下**如何铺开最舒服，宽度有一定规则**，收拢的时候，**怎么让两个 summary 看起来舒服**」）
  - **禁写**：「置顶」二字（支书 2026-09-29）· 解释性后缀文案（支书 2026-09-29：「『系统派生已按类归并』**我认为是不该有的**」——计数只报数字）。
  - **判定不得依赖任何标记 / kind 枚举**：**同标题出现 ≥2 次即归并**。⚠ 曾误用**已被移除**的 `systemDerived` 标记 ⇒ 归并**静默失灵**（批次 280→282 修正）；该字段已入守卫 `button-system-guard` **B1 死字段**清单，防再犯。

#### 活动风采收录（2026-09-29 立 · 支书裁定）

- **收录权归宣传委员**（支书逐字：「我认为**活动是否 上传到 活动风采 应该是 宣传委员等一系列同志的权限**！！」）⇒ 首页「活动风采」**不再自动派生**（原判据＝品牌 ∪ 已结束），改**人工收录**：主源字段 **`galleryFeatured`**（布尔），写口单一源 ＝ `services/activity/activity.js::setGalleryFeatured`（角色门 `GALLERY_FEATURED_BY_ROLES` ＝ 宣传委员 ＋ 支书 / 副支书）。
- **入口**：宣传台「档案归档 · 活动风采」——候选池 `listGalleryCandidates`（品牌 ∪ 已结束 / 已归档），每行一枚「**收录到活动风采 / 撤下**」开关；已收录者置顶列示。
- **排序（口径，非人调）**：未完成在前、已完成在后，组内按 `date` 降序，取前 6（沿 `T223`）。
- ⚠ **待办**：新字段 `galleryFeatured` **尚未登记进 `DATA_MODEL.md §2.1` 活动字段表**（登记须与 `README-server.md` 的行号引用同批平移，故另批做）——**只登记、不得读成已入库**。

#### 少说一句：UI 自明则不必多言（2026-09-29 立 · 支书裁定）

- **原则**（支书逐字）：「**此地无银三百两。你的显示、功能已经是最好的说明了。干嘛多此一举？** 你要全仓库检查 **if the UI can tell itself, you needn't use the tedious expressions.**」⇒ 凡**界面已自明**之事（可见范围、字段含义、去哪个页面看），**一律不再用文字解释**。
- **禁句**（零容忍，机检 ＝ `server/test/copy-guard.test.mjs`，源件「自明性」）：「你只会看到」·「无需调试器」·「此地无银」·「一目了然」·「显而易见」·「顾名思义」·「如你所见」。
- **边界（防误伤）**：泛词（「注意」「说明」）**不入表**——它们大量出现在代码注释里；入表词必须「注释里也不该出现」。
- **已清落点（本批）**：`settings-entry.js` 的「分区随登录身份显示——你只会看到与本人身份相关的区」（左下栏本就只发该身份的区）· 「『顶栏那个组织名从哪来』在这里摊开：…无需调试器即可自查」（下方 `kv-list` 已逐项列出）。

#### 实现态不入产品话面（2026-09-29 立 · 支书裁定）

- **原则**：数据源（`mock` / `api`）、`sessionStorage` token 有无、判定段号、内部 id、代码版本戳……这些是**实现态**，**不得摆成用户可见的「字段」**。用户要的是**能感到的事实**（如「顶栏组织名是什么、凭什么是它」），不是「系统现在跑在哪个模式」。
- **判据（Boolean）**：`visible_to_user(field) == false` 若 `field ∈ {数据源, token 有无, 段号/内部枚举值, 内部 id, 版本戳}`。
- **落点**：设置页「当前归属」卡（本批由「当前形态 · 归属判定」精简而来，只留**组织名 ＋ 归属依据**）；段标签本身也去掉了代码标识符（`HEADER_SEGMENT_LABELS` 改为人话）。
- **边界**：机关/调试态若要留自查位，**不得**混在常规设置页里（本批选择**精简**而非另立调试面）。

#### 表格 / 矩阵：说明段与列宽（2026-09-29 立 · 支书裁定）

- **说明段**：表格 / 矩阵**不得配「行＝…；列＝…；徽标＝…」式说明段**（行列结构由**表头**自明）。真正非自明的图例（如「状态取**就高不就低**」）改落**表头 `title` 悬浮**。
  - **判据（Boolean）**：`has_explainer_paragraph(table_host) == true` ⇒ 违规；允许的例外只有**与控件绑定的功能提示**（如「列＝最近 6 项」随 `显示全部` 切换出现）。
- **列宽**：矩阵单元格信息量小（状态色块 / 「—」）时**列须按内容定宽**——`.data-table` 基类 `width:100%` 会把列**拉伸填满**；矩阵一律加 `.rm-table`（`docs/src/styles.css`：`.data-table.rm-table { width: auto }` ＋ 横向内边距收窄）。
  - **判据（Boolean）**：`cell_info_density(column) << column_width` ⇒ 违规（应 `width:auto` 或换更紧凑的展示形态）。
- **单元内容**：台账类矩阵的 cell 用**状态小色块**（`2.5×2.5` 圆点，色取状态色白名单 `bg-*-600`），**全文进 `title`**（本批据此**改裁**批次 41「cell＝徽标 ＋ 篇数小字」——支书 2026-09-29 评「每一列这么宽…没有更高效的展示视图嘛」⇒ 选「紧凑化」）。

#### 能自动的交接，一律自动（2026-09-29 立 · 支书裁定）

- **原则**（支书逐字）：「**需要自动交接的 都要实现自动交接才对！不需要额外费口舌**」⇒ 凡「数据交接」类（一方交、一方存档）**发起即完成**，**不得**要接收方再点一次「确认接收」；**留痕仍在**（`createdAt` / `confirmedAt` / `confirmedBy: 'system'`）。
- **判据（Boolean）**：`is_data_handoff(type) == true` ⇒ `auto_confirm(type) == true`；`is_todo(type) == true`（如「补课需求回执」＝要人去办事）⇒ 仍 `pending`。
- **单一源**：`docs/src/services/governance/handoff.js::AUTO_CONFIRM_TYPES`（**两形态同源**：前端 mock 与 `server/routes/resources/semantic-routes.js` 都读它，不得各写一份）。
- **配套**：既然不再需要人工确认，**也不得**再写「到某处点确认接收」「（提交后此处给出指路）」那类**空态解释**（同属「此地无银」）。

### 4.15 意见反馈规范（2026-08-08 指令 #7 增强）

> 反馈采用 GitHub Issue 风格：草稿审核（支书通过/驳回）→ 公开 → 指派 → 处置（归支委会，由支书主持支委会）→ 待终审 → 关闭。2026-08-08 按指令三项增强定稿。

**提交侧（issue-form.js）**：
- **人名化**：提交人/评论人/指派人一律经 `PersonStore` 解析为姓名，禁止显示 mock 字段/角色键；
- **匿名提交开关**：checkbox（`.checkbox-accent`）勾选后，支部工作人员的列表与详情均显示「匿名」。服务端 `issues` 表以受保护字段 `_realPersonId` 留存真实提交人；浏览器 mock 缓存和草稿不保存身份，读取旧记录时会迁除。任何角色当前均无系统揭名入口（`D-824`）。
  - **历史裁定（2026-09-17，已由 D-824 于 2026-10-16 改裁）**：当时曾开放党委揭名页与 `/api/v1/issues/reveal` 留痕；现行规则为登录后支部内闭环，党委不读取、不代收、不揭名，处置权不含揭名权。正式表决仍沿用独立的真无记名规则。

**处置侧（feedback-tab.js 支书工作台）**：
- **正式答复栏**：独立输入行 + `btn-accent` 按钮，以 `kind='reply'` 写入时间线；时间线以主题色浅底 + 「正式答复」徽标显著区分，作者经 `getPersonName` 解析为支书姓名；
- **操作层次**：评论=次级（`.btn-accent-soft`）、批复=主操作（`.btn-accent`）、正式答复=主操作 + 徽标（三者视觉可区分，回应"什么时候用什么颜色"）；
- **提交人悬停卡片**：列表提交人行 hover 展示「姓名 · 学号 · 发展阶段 · 党小组」（`.tip-trigger[data-tip]`，零 JS）。

### 4.16 组件设计原则

> 与本节 4.1~4.15 既有组件规范互补——既有条目规定组件"长什么样"（规格表），本节记录组件"为什么这样设计"（布局/交互论证与判例）。论证与判例档案见 [DESIGN_METHODOLOGY.md](../evolution/archive/DESIGN_METHODOLOGY.md)。

**主页布局：2+1 排布**：上方两列（通知+招募）+ 下方全宽（日历），信息层级清晰。三等分布局不适合信息层级不同的内容——通知和招募是快速浏览型，日历是深度交互型，不应争夺同样的视觉空间。

**侧边栏交互：overlay 优于挤压**：桌面端侧边栏展开时挤压主内容区（margin-left）会导致内容重排。overlay 不影响主内容区的布局计算，用户可以在侧边栏打开的同时继续阅读主内容。挤压模式则迫使主内容区重新计算宽度，造成视觉跳动。

**浮层 hover / 进场：渐入优于突现**：`transition`（`box-shadow` / `opacity`）渐入而非瞬间出现。突兀的视觉变化会打断用户的阅读流。⚠ **适用范围经 §4.19 收敛为「浮层」**——平地卡片/面板一律无阴影，卡片 hover 只改 `border-color`（§4.2 规范表 + 硬性规则 4「纯展示卡不加 hover 伪装」），不再渐入阴影。

**标题应统领卡片而非内嵌于卡片**：h2 标题被包裹在 `div.card` 内部时，视觉上卡在"中不溜"的位置——既不在页面顶端，也不在卡片核心内容区。标题是"这是什么页面"的宣言，卡片是"在这里能做什么"的容器——两者不应混为一谈。

**反馈系统作为独立子页面**：一个功能如果值得被单独提及（如 header 中的独立链接），那么它很可能值得一个独立的子页面。把它塞进边角等于在暗示"这个功能不重要"。

**侧边栏即全局导航**：每新增一个子页面都应同步在侧边栏中新增导航项。侧边栏是用户在多页面系统中的"地图"——岔路越多，地图越不能缺页。

### 4.17 快速导航矩阵形态

**矩阵形态**：多角色 × 功能域导航用紧凑表格表达——行对应功能域、列对应角色，六类角色列等宽平级、支书列置后，公共页面独立为表上贯通横条；功能 chip 用 `<a>` 跳转（带 `:focus-visible`）。对比按角色分组的卡片网格：网格信息全但无层次、无关系、无视觉锚点；矩阵用双轴编码把"谁有什么功能"压缩进一张表，空格子以淡色填充弱化空洞。

**扁平化落点**（全仓库适用）：主持角色不得置于最高/最中心；所有角色列完全等宽、同样式、平级。行归并按"同域归并"而非"同角色归并"——考勤+考察→「考勤与考察」行、活动+专班→「活动与专班」行（专班不得与统筹合并）；**合并行标签必须保留"与"字**，省略后行名失去并列语义。

**为什么不是"每角色一张卡片的平铺网格"**：纯罗列无法表达导航关系。平铺把信息全部摆出但没有关系表达，用户仍需自行拼装"哪个角色有哪些功能"；矩阵把关系编码进行列结构，一眼可查、可横向比较。网格形态在导航项不可正交切分时仍可用（如单角色站点），不构成全盘否定。

**生效条件**：导航项可按"角色 × 功能域"两轴正交切分的多角色系统（组织内部管理系统、多岗位后台）。单角色站点、或导航项无法正交切分时，卡片/列表形态仍适用。

> **关联**：最小三成本（[DESIGN_METHODOLOGY.md](../evolution/archive/DESIGN_METHODOLOGY.md) §1.3.1）、H40.1 概念命名守则（扁平化）、外部准则原文（语义 `<a>` / focus-visible；WebFetch：`vercel-labs/web-interface-guidelines`）

### 4.18 界面文案（Copy）规范（2026-09-24 立 · 阈值全部来自实测）

> **来源**：支书 2026-09-24 原话——「我需要补充一个设计上**最大的问题**就是【**字很多！！**】很多新界面**字都很多**！！」。
> 本节**不凭感觉立规**：所有阈值取自一次可复现的**全站真机取证**（7 个工作台 × 全部 tab ＋ 12 个独立页 = 79 屏，
> 在**真实渲染的 DOM** 上量「可见文案字符数 / 可操作控件数」；量测口径见 §4.18.5）。
> 本节只约束**界面文案（Copy）**，不约束字号 / 配色 / 布局骨架——那是 §三 / §二 / §六 的事。

#### 4.18.1 实测基线（阈值就是从这一列取的）

| 指标（不含 `help.html` / `about.html` 两份文档页） | 中位 | p75 | p90 | 极值 |
|---|---|---|---|---|
| 每屏**可见文案字符数** | 181 | 412 | 665 | 1161 |
| 每屏**文案 ÷ 可操作控件** | 6.8 | 12.6 | 19.0 | 47.5 |
| 单个文案块（≥20 字）长度 | 25 | — | 55 | 359（改前） |
| 单屏 **>80 字连续说明段**条数 | 0 | — | 1 | 3 |
| **长文占比**（≥30 字块 ÷ 屏内文案字符） | 22% | 40% | 63% | 75% |

全站 77 个界面屏（**改前**普查）、可见文案合计 **23,186 字**（改前）、>80 字说明段 **16 条**（其中界面文案的提交日期
**全部落在 2026-09-10 ~ 09-24**，其余为名单 / 计数类数据块）。上表与这两个数字是**阈值推导的取证底稿**，保留改前取值；
现况由守卫 `copy-length-guard`（C1/C2/C5/C6）与 `copy-screen-guard`（C3/C4）按批收基线、自动打印缩减进度。
`help.html`（**47,026 字**，2026-09-25 按 §4.18.5 口径真机复测）与 `about.html`（**3,313 字**，同口径）是**文档页**，**不受本节约束**——长文放那里是它的职责。
形态分布（改前实测）：单屏同句复述 23 处（涉 12 屏，最重一屏同一句重复 10 次、单这一处就 290 字）、
单句括注 ≥3 个 7 处、空态文案 4 处。

#### 4.18.2 硬规则（逐条给判据，判据一律写成**真机 DOM 谓词**）

| # | 规则 | 判据（能判红） |
|---|---|---|
| **C1** | **面板/卡片导语 ≤ 60 字**，其后直接是控件或数据 | 卡片内**首个**文本块的 `[...textContent.replace(/\s+/g,'')].length ≤ 60`。超 60 ⇒ 改为「一行摘要（≤60）＋ `<details>` 折叠全文」 |
| **C2** | **单个连续说明段 ≤ 80 字**；超 80 必须拆段或折叠 | 任一**不在关闭的 `details` 内 / 非 `summary`** 的块元素 `textContent` 去空白后 `> 80` ⇒ 红（全站实测仅 16 条离群：12 条界面文案的提交日期全在 2026-09-10 ~ 09-24，另 4 条是数据块） |
| **C3** | **禁止同屏复述**：同一句话不得在标题 / 副标题 / 提示句里说三遍 | 同屏内**归一化后（去空白、数字→N）相同**且 `≥15` 字的文案块出现 `≥2` 次 ⇒ 红。允许的确切例外：分页/列头等**结构性重复**（如每行状态徽标） |
| **C4** | **每屏「文案 ÷ 控件」≤ 12**；12–20 须逐屏登记理由；>20 必须改造 | `可见文案字符 ÷ 页内 button/a/input/select/[role=button]/[role=tab] 可见个数`。12 = p75，20 ≈ 实测比值排行第 8 名 |
| **C5** | **单句括注 ≤ 2 个，且括注只承载三类信息**（判据口径 / 枚举示例 / 派生关系）。**不得承载**：字段状态（必填 / 选填 / 可空 / 可选 / 多选）、只读标记、日期范围、单位换算 | 单块内 `（` 出现 `≥3` 次 ⇒ 红；`docs/src/**` 与 `docs/*.html`（help / about / search 除外）出现 `（必填）` / `（选填）` / `（可空）` / `（可选）` / `（多选）` / `（只读）` ⇒ 红（`copy-guard::C5b`，基线 0，2026-11-25 批次 628 立） |
| **C6** | **空态/错误态 ≤ 30 字**，只写「为什么空 ＋ 下一步动作」，不写安慰话 / 承诺 | 空态容器（`.is-empty` / 「暂无 / 还没有」起始的块）文案 `> 30` 字 ⇒ 红（全站实测 4 处、最长 38 字）。**空态只从 `docs/src/components/ui/empty-state.js::emptyStateHtml` 出**（`variant: 'panel'｜'inline'｜'table'`），不再手写；机检＝`copy-guard::E1/E2` |

#### 4.18.3 硬规则（制度与口径类）

| # | 规则 | 判据 |
|---|---|---|
| **C7** | **制度原文不进界面**：制度母本（`content/02_institution/**`、`content/01_strategy/references/**`）的整句不得搬进页面 | 界面文案与制度母本存在 **连续 ≥20 字**子串重合 ⇒ 红，必须改写成一句口径 ＋ 指向 `docs/help.html` 对应锚点的链接（**信息不丢，只搬家**） |
| **C8** | **口径说明允许就地折叠，但不允许只在界面里存在一份**：折叠区内容必须与 help 的对应小节口径一致 | 折叠文案若属**制度口径**，须在 `help.html` 有同义段落（改口径时两处同改；单处出现即视为孤本） |

#### 4.18.4 允许风格与推荐句式

- **摘要句式**：先给**结论**（谁的本位 / 能不能做），再给操作。示例：「**本位＝党小组组长**（办活动⇒党小组承办）。」
- **折叠标题**：名词短语 + `▾`，如「上传位口径与应到计算规则 ▾」「支书为何可介入 ▾」「身份边界 ▾」。**禁止**「更多」「详情」这类无信息标题。
- **括注去处**：批次号 / 裁定日期 / 单一源代码位（如「policy recorderByType」）**一律进折叠区**；摘要行留给用户看得懂的话。
- **指向 help**：界面里只留一句 ＋ `<a href="./help.html#锚点">见帮助 · 某某</a>`，不复制正文。

#### 4.18.5 取证口径（可复现）

量测方式：Playwright headless，逐台登录 → 逐 tab 点击 → 在真实 DOM 上遍历文本节点。计入「可见文案」＝
文本节点满足「父链不含 `button/[role=button]/[role=tab]/input/select/textarea/option/label/table`（表格数据格）/
`nav/.tab-bar/.sidebar/header/footer`/`.visually-hidden/.skip-link`」且**父元素可见**、且**不在关闭的 `details` 内**
（折叠内容不计入视线，与「读不完」的实际体验一致）。「控件数」＝可见的
`button/a/input/select/textarea/[role=button]/[role=tab]` 个数。

> **为什么「每屏文案总字数」不设硬阈值**：实测最重的几屏，其字数**主要来自运行时数据而非界面文案**
> （如「活动监督复盘」1161 字里 8 成是成员提交的复盘正文；「通知发布」852 字里 459 字是通知正文）。
> 总量阈值会把**数据面**误判为文案问题 ⇒ 总字数只作**人工普查项**（每季度全站排名一次），不进 lint。
> 同理，**「新界面比老界面字多」不作规则**：按 tab 新旧分组取证时结论随切分阈值摆动（见执行日志），不是一个稳定命题。

> **关联**：§3.3.1 标题语义层级（复述的源头常常是标题层）、§4.16 组件设计原则、
> [DESIGN_METHODOLOGY.md](../evolution/archive/DESIGN_METHODOLOGY.md)（判据论证）、`docs/help.html`（长文的正规去处）

---

### 4.19 形状 · 边框 · 阴影档位表（2026-09-27 立 · 补「标准缺档」）

> **为什么要立这一节**：§4.2 规定卡片「边框 1px / 圆角 12px / 阴影 无」，§4.3 规定控件圆角 8px，§4.9 规定
> 日历色块圆角 3px——**但没有一张「元素类 → 圆角/边框/阴影」的总表**，且 §4.2 与 §4.16（卡片 hover 阴影）
> 互相冲突。于是同一类元素各自取档（真机量测：**徽标**同时出现 `rounded-full` 与 `rounded-md`(6px)；
> 同页**卡片**用「无边框+阴影」，而**自定义卡/行块**用「有边框+无阴影」——支书实报的「有的方硬、有的圆软」
> 即此处）。本节把三档写成表，并**消解上述两处冲突**。

| 元素类 | 圆角 | 边框 | 阴影 |
|---|---|---|---|
| 卡片 / 面板（`.card`） | `--radius-md` 12px | `1px solid --neutral-200` | **无** |
| 弹窗 / 浮层容器 | `--radius-lg` 16px | 1px `--neutral-200`（或语义色） | `--shadow-dropdown`（**平地唯一允许的阴影去处**） |
| 控件（输入框 / 下拉触发器 / 筛选钮）· 按钮 · **内嵌行块**（卡片内小卡 / 列表行块） | `--radius-sm` 8px | 控件 / 按钮 1px `--neutral-200`（或语义色）；**内嵌行块无边框**（§4.2「列表项白底原则」） | 无 |
| 徽标 / 胶囊 / 圆点 / 头像 | `rounded-full` | 视语义（状态徽标可带 1px 同色系） | 无 |
| 表格 | 0（无圆角） | 表头行线 1px `--neutral-200`、数据行线 1px `--neutral-100` | 无 |
| 分页钮（明载例外） | `--radius-sm` 8px | 1px `--neutral-200` | 无 |

**判据与消解（逐条可核）**：

1. **「同一类元素同一圆角档」的机器化口径＝`class` 里的圆角工具类只能取本表档值**。全站实测
   `class="card …"` **134/134 都取 `rounded-xl`（12px）**⇒ 卡片圆角本就统一；不统一发生在
   **徽标**（主流 `rounded-full` vs 少数 `rounded-md` = 6px，11 处）与**内嵌行块 / 小按钮**
   （主流 `rounded-lg` = 8px vs 少数 `rounded-md` = 6px）⇒ 处置：**越档值归到最近档**（徽标→pill、块/钮→8px），
   **不新造第 4 种档**。（Tailwind 尺规：`rounded-md`=6px、`rounded-lg`=8px、`rounded-xl`=12px，
   与 `--radius-sm/-md/-lg` 一一对齐，故表内只写两套等价命名。）
2. **阴影只归浮层**：§4.1「装饰性禁令：禁止 `box-shadow`」＋ §4.2「卡片阴影 无」＋ §5.3「禁止 box-shadow
   发光扩散」三处一致 ⇒ **平地（卡片/面板/行块）一律无阴影**，`box-shadow` 全站只留给**浮层**
   （`--shadow-dropdown`、tooltip、focus 环）。此前 `.card` 带 5% 阴影、而同页「白底+边框」的自定义卡
   无阴影 ⇒ 两种质地并存（＝「方硬 / 圆软」）⇒ 本批把 `.card` 收敛为本表第一行。
3. **§4.16「卡片 hover 渐入阴影」条款废止、适用范围限定为浮层**——它与 §4.1/§4.2/§5.3 直接冲突，且
   §4.2 硬性规则 4 明写「纯展示卡不加 hover 伪装」⇒ 平地卡片不得用 `box-shadow` 做 hover 反馈；
   `.card--interactive:hover` 按 §4.2 规范表只改 `border-color`（不移位、不加阴影）；默认 `.card:hover` 不变色。
4. **边框层级**：容器卡 1px 中性边框；**行级元素（列表项 / 卡片内行块）不加边线**（§4.2「列表项白底原则」）；
   边缘只按 §4.2「边线语义」保留 1px 结构边；状态 / 身份 / 品牌 / 引述改用底色、圆点、徽章或全框。

> **关联**：§4.2 卡片（本表的权威行）· §4.3 输入框单档 · §4.10 数据展示与分页控件 · §5.3 禁止动效 ·
> 研判见 [DESIGN_METHODOLOGY.md](../evolution/archive/DESIGN_METHODOLOGY.md)

---

### 4.20 表格与列表（2026-10-18 立 · 四类载体单一源）

> **为什么单立一节**：§4.10 回答「有哪些视图」、§4.10.1 回答「什么数据格式用哪种视图」，但**同一块数据仍可能在
> 「表格 / 矩阵 / 台账 / 卡片」之间随手挑**，并出现手写 `<table>`、同屏两种主载体、用卡片堆叠代替字段分组等回潮。
> 本节把四类载体的**适用判据、阈值、交互与窄屏口径**一次写清；新增区块先按本节选载体，再按 §4.10 接单一源组件。

#### 4.20.1 选择四问（按顺序问，前一问答「是」即停）

| 顺序 | 问题 | 答「是」→ 载体 |
|---|---|---|
| 1 | 对象是否需要**逐行对比**（同一组字段、一行一个对象）？ | 数据表（`.data-table`） |
| 2 | 是否存在**两维交叉**（人 × 活动 / 项目 / 期次；单元格是关系而非字段）？ | 关系矩阵（`.relation-matrix`） |
| 3 | 是否**时间序、只读、不可排序**（记录发生即留痕）？ | 台账 / 时间轴 |
| 4 | 是否**少量异构对象**（每项字段不同、以整体阅读为主）？ | 卡片列表 |

四问全「否」⇒ 回到 §4.10.1 重新判断数据格式，**不得默认用表格**。

#### 4.20.2 四类载体

**① 数据表（`.data-table`，经 `components/ui/list-filter.js`）**

- **适用**：第一列是对象（人 / 活动 / 事项 / 记录），需要逐行比较同一组字段。
- **阈值**：行数 **> 8**（`SEARCH_FILTER_MIN_ROWS`）必须出现检索条；每页 10 条，页数 > 1 显示翻页控件（`pageSize: 0` 仅限有界小表）。
- **列序**：第一列＝对象标识；中间列＝可比字段；**行动作固定放末列**。
- **状态**：空态一句话（如「无匹配记录」），**只从 `empty-state.js` 出**——表格空行走 `emptyStateHtml({ variant: 'table', colspan })`（`list-filter` / `relation-matrix` 已内置），不再手写 `<tr class="is-empty">`；加载态由承载页在数据到达前给出占位文本，**不得把空数组渲染成空态**。
- **窄屏**：承载容器提供 `overflow-x-auto` 横向滚动；需要固定身份列时，首列声明 `sticky left-0`（列级特例，样式仍归 `.data-table`）。**≤640px 可切卡式行**（`responsive: true` / `data-responsive="cards"` ＋ 每格 `data-label`）：一行一卡、字段名在值前；打印时由 `@media print` 恢复为表格。

**② 关系矩阵（`.relation-matrix`）**

- **适用**：两维交叉（人 × 活动 / 项目 / 专班 / 期次），单元格表达「状态 / 动作」，不是一行对象的字段集合。
- **形态**：`relation-matrix.js` 的 `byPerson` / `byItem` 互为转置；同一份数据、同一 cell 口径。
- **单元格**：只放状态徽标、计数或可下钻动作；长说明不进单元格。
- **分页**：矩阵不做业务行的无限翻页——列维超过 **6 项**用「显示全部 N 项」展开（展开态按 `stateKey` 记忆）；人维沿用 `MATRIX_ROW_LIMIT`（缺省每页 10 人，`rowLimit: 0` 取消），与 §4.10 单一源一致。新矩阵不得另写分页标记。
- **窄屏（≤640px）**：**堆叠为卡式行**——同一张表加 `data-responsive="cards"`，thead 隐藏，每行一卡（行表头作卡标题，每格用 `data-label` 显示当前可见列名）；**矩阵窄屏堆叠＝同一关系行的响应式形态，不算卡片矩阵**（仍是同一份数据、同一 cell 口径，转置 / 列上限 / 分页不变）。卡式行内 `sticky` / `min-width` 清零，页面主体不得横向溢出；桌面 ≥1024px 仍是宽表 + 首列 `sticky left-0`。

**③ 台账 / 时间轴**

- **适用**：时间序、只读、不可排序；记录「谁在什么时候把什么改成了什么」，只增不改。
- **分组**：按日期分组（同日多条归一组）；组内按时间倒序。
- **单条内容**：时间、变更前后（或动作）、记录人；撤销/更正以新记录留痕，不覆盖原行。
- **交互**：只提供筛选与下钻；不提供列排序、不提供行内改字段。

**④ 卡片列表**

- **适用**：**少于 12 项**、对象异构（每项字段不同）、以整体阅读为主。
- **形态**：一对象一卡；可交互卡片保留边框与既有 `.card` 语义，纯展示卡不加 hover 伪装（§4.2）。
- **分页**：不分页；超过 12 项先回到四问，改用数据表或矩阵。
- **空态**：一句话说明「当前没有什么、去哪里新增」，不铺插图与长说明。

#### 4.20.3 禁止

1. **手写 `<table>` 绕过 `.data-table`**：表格标记只允许来自 `list-filter.js` / `relation-matrix.js` 及 §4.10 已登记的例外实现。
2. **同一屏混用两种主载体**：一张卡内不得同时以表格和卡片列表承载同一批对象；下钻明细除外。
3. **用卡片堆叠替代字段分组**：字段可逐行比较时用表格，不把每个字段拆成一张小卡。
4. **表格里放长说明段**：说明文字放表格外的提示条或帮助页；单元格只放值、状态与动作。

#### 4.20.4 交互口径

- **检索 / 分面**：关键词输入 + 每个可枚举维度一个下拉（首项「全部」）；阈值未达不渲染检索条；筛选后页码归 1。
- **分页**：统一走 `components/ui/pager.js::pagerHtml`；计数与「第 x / y 页」只在 `list-filter` 状态行出现一次。
- **行点击**：整行可点击时须有明确落点；行内动作按钮 `stopPropagation`，不得触发行跳转（§10.4）。
- **行动作**：固定末列；危险动作二次确认；纯展示行不得出现伪按钮。
- **键盘可达**：可点击行/卡须可聚焦（`tabindex="0"` 或原生控件），Enter / Space 等效；禁用控件用 `disabled`，不用 `div` 模拟。
- **空态 / 错误态**：空态一句话；读取失败给出「读取失败 + 重试」，不得静默显示为空。
- **窄屏**：表格 ≤640px 可切卡式行（`data-responsive="cards"`），矩阵可堆叠（同一关系行的响应式形态）；未切卡式的表仍在自身容器内横向滚动、首列固定；卡片列表单列；不得把表格强行压成两列。

#### 4.20.5 实现对照表

| 载体 | 现有组件（单一源） | 代表页面 |
|---|---|---|
| 数据表 | `components/ui/list-filter.js`（`renderFilteredList` 表格模式）＋ `.data-table` | `entries/tabs/disc/makeup-tab.js`（补课任务）、`entries/tabs/org/member-flow-tab.js`（成员流动台账）、`entries/tabs/secretary/committee-meeting-tab.js`（支委构成 / 支委会会议） |
| 关系矩阵 | `components/ui/relation-matrix.js`（`renderRelationMatrix`） | `entries/tabs/disc/attendance-tab.js`（考勤）、`entries/tabs/org/taskforce-tab.js`（专班报名总表）、`components/governance/vote-summary-panel.js`（表态汇总） |
| 台账 / 时间轴 | 既有留痕区块（按日期分组；不新造存储） | `entries/tabs/secretary/group-progress-tab.js`（党小组变更留痕）、`components/feedback/issue-detail.js`（评论 timeline） |
| 卡片列表 | `.card` ＋ 既有卡片区块 | `entries/tabs/party-committee/monitor-tab.js`（支部观察卡）、`entries/tabs/org/talent-tab.js`（人才观察卡） |

> **关联**：§4.10 数据展示视图组件 · §4.10.1 数据格式 → 视图模式对照表 · §4.12 交互载体决策 ·
> §4.18 界面文案 · §10.4 可点击性规范

#### 4.20.6 矩阵不适用于「人员 × 工作组」

**判据（布尔）**：只有当第二轴是**可重复的事件 / 任务实例**，且每个单元格表达「这个人在这个实例上的状态」时，才用关系矩阵。若第二轴是**协作结构**（工作组 / 专班 / 党小组），单元格只表达「是不是成员、什么角色」，那是**成员关系**，不是二维状态网格。

- **人员 × 活动**：矩阵成立——每场活动是一个实例，单元格是出勤/表态/考察状态。
- **人员 × 工作组**：矩阵不成立——工作组是协作载体，人员与它的关系是「组织者 / 深度参与者 / 普通参与者」的成员关系；正确载体是**工作组名册**（按组列成员与角色）或**人员详情的工作组记录**。
- **考察的入口**：考察的入口是工作组详情内的成员表；跨组比较用**数据表**；「人 × 活动」矩阵只能作为活动工作组的派生视图，不能脱离工作组存在。
- 需要跨组审计时，用**数据表**列「人员 / 工作组 / 角色 / 状态 / 加入时间」，不要画成全站人员 × 全站工作组的稀疏大矩阵。
- 反面判例：把「谁在哪个工作组」画成矩阵，会出现大量空格、角色值挤在单元格里、无法表达加入/移出时间——这是载体错配，不是信息量问题。

> **关联**：§4.20.2 关系矩阵 · §4.20.3 禁止 · `COMMISSIONER_DUTY_FRAMEWORK.md` §A.4（活动工作组 / 专班工作组）

#### 4.20.7 表格内部三类行型

表格与台账的「行」不是同一种东西。先认行型，再选载体；同一张表内不得混用两种行型。

| 行型 | 判据 | 渲染模块 | 行内约束 |
|---|---|---|---|
| **对象行** | 同一组字段、一行一个对象，需要逐行对比 | `components/ui/data-table.js`（经 `list-filter` 表格模式） | 首列对象标识、末列动作；单元格只放值 / 状态 / 动作 |
| **关系行** | 两维交叉，单元格表达「这个人在这个实例上的状态」 | `components/ui/relation-matrix.js` | 互为转置；项目维列上限 6；人维每页 10；首列吸附 |
| **留痕行** | 时间序、只读、只增不改，记录「谁在什么时候改了什么」 | 台账 / 时间轴（既有留痕区块） | 按日期分组、组内倒序；不排序、不行内改字段 |

**硬约束**：

1. 新增重复行（标题 + 次级 + 一个动作）必须用 `components/ui/list-row.js`；不得手写 `div` + `border-b` + `py-2.5` 的行容器。
2. 新增逐行对比表必须用 `components/ui/data-table.js`；不得手写 `<table>` 或 `<td>` 内边距。
3. 新增两维交叉必须用 `components/ui/relation-matrix.js`；不得用卡片矩阵或稀疏表格冒充。
4. 留痕行只读；更正以新记录留痕，不覆盖原行。
5. **矩阵窄屏堆叠不算卡片矩阵**（2026-10-21 Task 7）：≤640px 时矩阵仍是同一张表加 `data-responsive="cards"`，一行一卡是**关系行的响应式形态**；不得因此另写一套「人 × 项目」卡片渲染，也不得把矩阵拆成互不相关的小卡。

#### 4.20.8 复用模块采用矩阵

七个共享模块与四类载体的对应关系如下；「—」表示该载体不接入该模块，不得为了统一而强行挂载。

| 载体 | list-row | filter-bar | data-table | pager | empty-state | person-picker | relation-matrix | 代表页面 | 阈值 / 交互 |
|---|---|---|---|---|---|---|---|---|---|
| **数据表（对象行）** | — | ✓ 行数 > 8 | ✓ 主载体 | ✓ 页数 > 1 | ✓ 空结果 | — | — | 补课任务、成员流动台账、支委构成 | 每页 10；首列对象、末列动作；筛选后页码归 1；≤640px 可切卡式行 |
| **关系矩阵（关系行）** | — | — | — | ✓ 人维分页 | ✓ 空结果 | — | ✓ 主载体 | 考勤明细、专班报名总表、表态汇总 | 项目维列上限 6 可展开；人维每页 10；首列吸附；≤640px 堆叠（同一关系行的响应式形态） |
| **台账（留痕行）** | ✓ 主行型 | ✓ 可选 | — | ✓ 可选 | ✓ 空结果 | — | — | 党小组变更留痕、评论时间线 | 按日期分组、组内倒序；只读、不排序 |
| **卡片列表 / 选人** | ✓ 重复行 | — | — | — | ✓ 空结果 | ✓ 选人面板 | — | 选人面板、人才观察卡 | 卡片 ≤ 12 项；选人行高 40px、单选即关、多选底部确认 |

**模块唯一出口**：

- 列表行：`components/ui/list-row.js::listRowHtml` / `listGroupHtml`；分隔线只由父级 `.list-group` 产出。
- 检索条：`components/ui/filter-bar.js::buildFilterBar`，只产配置片段，渲染仍归 `list-filter.js`。
- 数据表：`components/ui/data-table.js::renderDataTable` / `tableHeadHtml`；表头与单元格不再写内边距类。
- 翻页：`components/ui/pager.js::pagerHtml`；任何模块不得另写翻页标记。
- 空态：`components/ui/empty-state.js::emptyStateHtml`；一句话 + 至多一个动作。
- 选人：`components/governance/pickers.js` 转出的 PersonPicker；行结构走无框行口径（姓名 14px + 次级 12px，行高 40px）。
- 关系矩阵：`components/ui/relation-matrix.js::renderRelationMatrix`；转置只换视角、不换数据。

> **关联**：§4.20.1 选择四问 · §4.20.2 四类载体 · §4.20.3 禁止 · §4.20.5 实现对照表 · §4.21 间距五档

### 4.21 间距五档与组件采用矩阵（2026-10-18 立 · 单一源）

> **为什么单立一节**：间距此前只有页面里的零散工具类，没有档位表，也没有「谁用哪一档」的矩阵，
> 于是同一屏出现 `p-[14px]`、`gap-[10px]`、`mt-[6px]` 三种自由值。本节把间距收成 **4 / 8 / 12 / 16 / 24**
> 五档（令牌单一源＝`docs/src/styles.css` 的 `--space-*`），并规定每个组件族只取一个档位。

#### 4.21.1 五档定义

| 档位 | 令牌 | 值 | 用途 |
|---|---|---|---|
| 1 | `--space-1` | 4px | 行内元素之间（图标与文字、徽章与标签） |
| 2 | `--space-2` | 8px | 行内与行纵向（列表行上下内边距、次级信息与标题之间） |
| 3 | `--space-3` | 12px | 卡片内（卡内元素间距、紧凑卡内边距） |
| 4 | `--space-4` | 16px | 标准卡内边距与区块间距 |
| 6 | `--space-6` | 24px | 页面区块间距 |

行高另有语义档：`--row-compact`（44px）/ `--row-standard`（48px）/ `--row-comfortable`（56px）。
字号不另造第二套：标题 14px、次级 12px 复用既有 `--text-base` / `--text-sm`。

#### 4.21.2 组件采用矩阵（每个组件族只取一个档位）

| 组件族 | 唯一档位 | 采用方式 |
|---|---|---|
| 页面区块 | 24 | `.stack-page`；页面级区块之间 |
| 标准卡 | 16 | `.card-standard`；卡内元素间距沿用 `.stack-card` 的 12 |
| 紧凑卡 | 12 | `.card-compact`；通知 / 待办等高频卡 |
| 列表行 | 12 | `.list-row` 的横向与行间；纵向 8 属行高构成，不另立档 |
| 选人面板行 | 4（纵向）/ 12（横向） | `.person-picker-item`；两级文字 + 40px 行高硬档，纵向取 4 才不撑高 |
| 表格单元 | 12 | `.data-table th/td` 的横向；纵向 8 属行高构成，不另立档 |
| 表单字段 | 8 | 字段与标签 / 错误提示的纵向间距 |
| 徽章 | 4 | 徽章内与徽章 / 文字之间 |
| 按钮 | 不取本表档位 | 尺寸与内边距由 §4.1 按钮语义族统一，本表不重复定义 |

同屏出现标准卡与紧凑卡时，厚度只允许差一档（16 与 12）；不出现第三种厚度。
页面骨架工具类：`.stack-page`（24）→ `.stack-section`（16）→ `.stack-card`（12）；
行内小间距用 `.gap-inline`（4）。

**状态文字禁止 Tailwind 调色板（2026-11-21 批次 587）**：状态 / 提示 / 错误 / 必填星号一律 `--status-*-text` 或 `--neutral-*`；不得写 `text-(amber|green|red|blue|emerald|rose|orange)-<n>`。卡片不得挂调色板底色（`bg-*-50/100`），一律白底 ＋ hairline。徽章只从 `badgeHtml` 出。判据：`status-palette-text-guard` ＋ `badge-single-source-guard`（存量按文件基线只减不增）。

**日历日期格特例（2026-11-21 批次 588）**：月历 31 格按行等宽（每格 3 字），属网格语义必需，**不计入低密度卡**；密度审计与「按内容收窄」判据一律豁免该网格。

**数字卡不另立厚度档（2026-11-01 批次 523 立）**：数字卡（`.stat-card`）＝**两行**（数值 ＋ 标签），
无记录时数值位显示「—」，**不得加第三行注记**（如「本月无记录」）；卡内边距只由调用点 `p-4`（16px）给出，
组件自身不再叠加上下内边距，**卡高 ≤80px**（桌面与 390 同值；手机上两行卡合计 176px ＝ 2×80 ＋ 16 间距）。
结构细则见 §4.2「数字卡」与 §4.29 S-1，守卫 `ui-home-hero::E7`。

#### 4.21.3 禁止

1. 新代码不得出现 `p-[14px]`、`gap-[10px]`、`mt-[6px]` 一类自由间距值；只能引用 `--space-*` 或本表的语义类。
2. 不得用行内 `style="padding: …"` 绕开档位；组件样式只写在 `styles.css`。
3. 不得为单个页面新增第六档；确需新档时先改本节与令牌，再改页面。
4. 存量自由值按抽样清单分批迁移；守卫 `server/test/style-ratchet-guard.test.mjs` 按「只降不升」基线看住总量。

> **关联**：§4.1 按钮 · §4.2 卡片 · §4.10 数据展示 · §4.20 表格与列表 · `docs/src/styles.css`（令牌单一源）

### 4.22 2026-10-18 抽样判例（已迁出）

> 本节原文（6 条偏差模式表 ＋ 沉淀规则）已迁至 [CASES.md](CASES.md)「迁移登记 A」，作为判例存档。
> 规范效力仍在各节：间距 → §4.21；支委会 tab 范围 → §4.6；待办分组 → §12.4；选人面板 → §4.13；概况分层 → §4.10；工作组命名 → §4.6。

### 4.23 视觉语法（2026-10-18 立 · 七类信息载体单一源）

> **为什么单立**：§三 / §四 分别给了字号与组件，但「这一处该靠什么建立层级」没有一张总表——
> 于是同一屏里用色块、图标、加粗、边框同时争抢注意力，页面看起来「花」而不是「清楚」。
> **总则：文字、颜色、组件、字体、排版、图标都是信息载体，不是装饰**——任何一处样式选择都要能回答
> 「它承载了什么信息」；答不出就删掉。

| 信息维度 | 承担什么 | 允许档位 | 反例 |
|---|---|---|---|
| **字号** | 层级与扫读顺序 | 标题 14 / 16 / 20；正文 13；次级 12；标签 11 | 正文用 11px；同一层级出现第三种字号；靠小字衬线制造「精致感」 |
| **字重** | 同一字号内的主次 | 700 章节标题；500 行标题 / 表头；400 正文 | 整页 700；正文加粗代替层级；同一行标题时而 500 时而 700 |
| **颜色** | 行动 / 状态 / 身份 / 结构（§2.10 四问） | 行动＝主题色；状态＝功能色；身份＝角色色；结构＝中性色 | 逾期用 error 红；功能色上主按钮；主题色做状态徽章；整圈彩色边框 |
| **图标** | 动作与状态的识别 | 同一动作同一图标；尺寸随字号档；只作动作 / 状态前缀 | 装饰性图标；同义动作三种图标；图标替代文字导致语义不明 |
| **间距** | 分组与阅读节奏 | `--space-1/2/3/4/6`（§4.21 五档） | `p-[14px]` / `gap-[10px]` / `mt-[6px]` 一类自由值；靠重复边框分组 |
| **边框 / 底色** | 结构分组与强调 | 结构用中性 hairline；强调用单色规则（左侧 2px、计数徽章、状态徽章） | 整圈红边；同页多种左边条颜色；用底色代替分组 |
| **动效** | 状态变化的提示 | 150–250ms，只动 `transform` / `opacity` | `transition: all`；长时动画；为装饰加循环动效 |

**一句话口径**：字号定层级、字重定主次、颜色定语义、图标定识别、间距定分组、边框底色定结构、动效定反馈；
七者各司其职，**不得互相顶替**（例如用颜色代替字号层级、用图标代替状态文案）。

> **关联**：§2.10 颜色四问 · §3.2 字号层级 · §4.19 形状 / 边框 / 阴影 · §4.21 间距五档 · §5 交互反馈

### 4.24 帮助注释（Help Note · 2026-10-19 立）

> **一句话**：帮助注释＝**一句正文 + 一个链接**；正文只说明「这一屏怎么用」，长口径进 `help.html`。

| 项 | 规定 |
|---|---|
| 正文 | **≤ 1 句**；12px 中性灰（`--neutral-500`）；`display:block` |
| 链接 | **恰好 1 个**；全站单一链接色 `--color-link`（＝主题 soft-text）；**600 字重 ＋ 尾随箭头 ＋ 10% 主题淡底 hover** 作非颜色线索（SD-411：无文本下划线）；文案统一「见帮助 · <主题>」 |
| 位置 | 主对象**之后**或折叠内（§10.5「说明后置」） |
| 统一类 | `.help-note`（容器）＋ `.help-note__link`（链接） |

**正例**：

```html
<p class="help-note">组长 / 副组长由成员档案派生；行内「设 / 改」任命或撤销。<a class="help-note__link" href="help.html#party-group">见帮助 · 党小组与组长</a></p>
```

**反例**：同一页两种链接风格并存——一处手写 `text-sky-600` 蓝链，另一处灰字带下划线链；读者无法判断哪一个是「帮助」。

- 页面**不得**再手写 `sky-600` / 下划线灰链等第二种链接风格；新页面一律用上述两个类。
- 长口径（制度原文、完整流程、字段定义）**只进 `help.html`**，界面只留一句 + 链接。

> **关联**：§4.18 界面文案 · §10.5 首屏浏览顺序 · `docs/src/styles.css`「帮助注释」段

### 4.25 标题层级与文档大纲（2026-10-19 立）

> **一句话**：**H1 只在顶栏出现一次；每个 tab 一个 H2；分区 / 卡头用 H3**。标题层级是阅读顺序，不是字号装饰。

| 层级 | 用在何处 | 约束 |
|---|---|---|
| **H1** | 顶栏品牌（组织名） | 全站唯一；页内容不得再写一遍同名组织名 |
| **H2** | 当前 tab 的页面标题；首页区块标题 | 每个 tab **恰好 1 个**；统一用 `components/shell/page-frame.js::renderTabHeader` |
| **H3** | 分区 / 卡片标题 | 卡头统一 H3；不得从 H2 直接跳到 H4 |
| **H4** | 卡内再嵌套的分区 | 仅更深一层；不得用来冒充页面标题 |

**硬性规则**：

1. **一个 tab 只有一个 H2**：标题文案与页签名一致；不得用两个 H2 分别做「页名 + 主对象名」。
2. **不重复同一文案**：同一层级出现两次同名标题即判「繁」；首页不得再出现与 H1 同名的组织名 H2。
3. **主对象先于说明**：首个标题之后先放主对象；说明行、帮助注释一律后置（§10.5）。
4. **首页 hero 豁免（2026-10-28 支书裁定：保留 hero，改规范）**：首页 hero 允许 48px 党徽 ＋ 居中标题，但**仅限**两种状态——① 未登录 / 访客态；② 首屏无待办（个人待办为 0）。登录且有待办时，hero 降为辅助信息：组织名由顶栏 H1 承担，hero 不再作为第一重音。层级次序固定为：顶栏 H1（组织名）→ 区块 H2（如「近期活动」）→ 卡头 H3；区块标题用 H2，区块内的卡片标题用 H3。本豁免不与 §4.25 其它规则冲突；除此两种状态外仍按原规则判。
5. **其余页签触达即迁**：新页面 / 改到的页面必须按本表；不得为了「统一」一次性重写 60+ 文件。

### 4.26 零值与空行（2026-10-19 立）

> **一句话**：**0 是事实就显示 0；— 只表示缺数据；0/0 与整行全 — 都不出现。**

| 场景 | 规定 | 例 |
|---|---|---|
| 真实零值 | 显示 `0`，可用弱化色 | 条线「在办 0」、统计卡「本月活动 0 场」 |
| 缺数据 | 显示 `—` | 未填报的截止日期、无卡点 |
| 分母为 0 | 显示 `—` 或一句说明，**禁止 `0/0`** | 个人考勤无记录 → `—` + 「本月无记录」 |
| 整行全 `—` | **不渲染该行** | 全字段为空的历史记录 |

**判据**：写渲染代码前先问「这个 0 是事实还是缺数据？」——事实留 0，缺数据用 —；不得把二者混成同一个占位符。

> **关联**：§4.2 卡片 · §4.25 标题层级 · `docs/src/components/governance/work-overview.js`（条线 0 值）· `docs/src/components/dashboard/stats.js`（考勤空态）

### 4.27 浮窗体例（2026-10-20 立 · 浮窗专项判例沉淀）

> **判例**：`.ctx/logs/archive/2026-10/UI_AUDIT_R3.md` 判例② 与 §三 浮窗清单（34 项）。
> **适用**：`openModal` / `openFormModal` 及 `docs/src/components/ui/modal.js` 承载的全部浮窗；页面内联面板不适用。

| # | 体例 | 硬规则 | Boolean 判据（为真＝违规） |
|---|---|---|---|
| M-1 | header 纯文本 | `title` 只传文本；链接与次级动作放页脚插槽（`footerHtml`） | `title` 入参含 `<` / `>`，依赖转义后才可读 |
| M-2 | body 分组 | 可见字段 > 6 必须分组；必填与选填不混排；同一字段只出现一次 | 字段 > 6 且无分组；只读区与可改区重复同一字段 |
| M-3 | footer sticky | 取消 / 提交固定在面板底部，不随 `.modal-body` 滚动 | 提交按钮位于滚动容器内，必须滚到底才可见 |
| M-4 | dvh + safe-area | 面板高 `min(92dvh, 900px)`；底部留 `env(safe-area-inset-bottom)` | 使用 `vh`；软键盘弹起后底部动作被遮 |
| M-5 | 取消＝放弃 | 取消 / Esc / 遮罩 / × 四条路径都清空草稿、待提交名单与选人器 | 只有「取消」按钮 reset，其余路径复用上次状态 |
| M-6 | 失败留在浮窗 | 提交失败不关闭；原位显示 403 / 409 / 428 原因并保留已填内容 | 失败即关闭，或只提示「请稍后重试」 |
| M-7 | 移动端单列 | ≤640px 一律单列；日期、时间一类成对字段上下排 | 390px 出现两列挤压或横向溢出 |
| M-8 | 字段声明式 | 浮窗表单字段由 `openFormModal.fields`（或等价声明）产出；说明句用 `.modal-note` / `.modal-note--hint` | 浮窗体部手写 `<p style="…font-size…">` 或裸 `<input>`（计数高于 `style-baseline` 登记的只减不增基线） |

**实现锚点**：`modal.js` 统一提供 header / body / footer 三段，新浮窗只声明内容与分隔，不自造按钮条；选人器等有状态组件在四条关闭路径上统一销毁，不得只在「取消」路径处理。

> **边界**：本节只约束形态与状态，不锁文案措辞（文案规则见 §4.18）。

#### 4.27.1 危险动作盘点（2026-10-28 立 · 美学专项 Task 6）

> **一句话**：**危险动作必须离开正文流、进入确认面；确认面须含「做什么 / 影响范围 / 可否恢复」三段**（规范编号 **SD-311**）。
> **适用**：归档、删除、作废、解散、移除成员、撤销、驳回、清空、覆盖、恢复默认等**破坏性或不可逆**动作；「保存 / 提交」一类非危险动作不在其列。

**三段判据**（三条全为真才算合格）

1. **做什么**：标题是一行动词（删除 / 归档 / 解散 / 撤销 / 拒绝），不写「确定吗？」。
2. **影响范围**：写清哪些行 / 人 / 记录会变；跨对象联动（待办、通知、材料、权限）要点名。
3. **可否恢复**：可恢复给出撤销路径（在何处回查 / 如何回退）；不可恢复（删除、解散、覆盖）明写「不可恢复」。

**统一入口**：`docs/src/components/ui/modal.js::confirmDanger`——复用既有 `_mustPressConfirm` 的「必须点按钮才能关」机制，主按钮 `.btn-danger-solid`（危险确认专用），**不新增第二套弹窗组件**；`docs/src` 内原生 `confirm(` 与 `data-confirm` 已清零（`data-adapter` 的业务方法 `.confirm(id)` 不属于对话框，不在其列）。

**盘点**（位置取本批改动后的文件 / 符号，不再写行号）

| 位置（文件 / 符号） | 现有形态 | 是否最优（三段式是否齐） | 缺口 | 处理 |
|---|---|---|---|---|
| `components/record/inspector.js`（归档） | 原生 confirm | 改后齐 | 原缺影响范围与恢复路径 | 改 |
| `components/record/inspector.js`（彻底删除） | 原生 confirm | 改后齐 | 原缺影响范围，未写「不可恢复」 | 改 |
| `components/record/inspector.js`（恢复至主视图） | 原生 confirm | 改后齐 | 原缺影响与再次归档路径 | 改 |
| `components/record/inspector.js`（品牌提案 / 撤回 / 取消认定） | 原生 confirm | 改后齐 | 原缺影响与恢复路径 | 改 |
| `components/record/inspector.js`（提请表决 / 批准发布） | 原生 confirm | 改后齐 | 原缺影响，未写不可撤回 | 改 |
| `components/record/inspector.js`（不批准 · 退回意见） | 原生 prompt（录入 ＋ 确认） | 文案补后三段可读 | 录入面形态未变（见「不补」） | 补文案 |
| `entries/tabs/disc/inspection-tab.js`（删除考察记录） | 原生 confirm | 改后齐 | 原缺影响与「不可恢复」 | 改 |
| `entries/tabs/org/taskforce-tab.js`（启动 / 重新报送） | 原生 confirm | 改后齐 | 原缺影响与可否恢复 | 改 |
| `entries/tabs/org/taskforce-tab.js`（撤销并删除专班） | 两次原生 confirm 串联 | 改后齐（合并为一次确认面） | 原两次确认均未写影响范围 | 改 |
| `entries/tabs/prop/archive-tab.js`（删除材料） | 原生 confirm | 改后齐 | 原缺影响（物理文件）与不可恢复措辞 | 改 |
| `entries/tabs/prop/kanban-tab.js`（结束活动） | 原生 confirm | 改后齐 | 原缺后续归档路径 | 改 |
| `entries/tabs/prop/weekly-tab.js`（覆盖已填内容） | 原生 confirm | 改后齐 | 原缺影响与内容丢失说明 | 改 |
| `entries/tabs/secretary/committee-meeting-tab.js`（撤销支委身份） | 原生 confirm | 改后齐 | 原缺影响（权限 / 台位）与恢复 | 改 |
| `entries/tabs/secretary/workforce-panel.js`（采纳分工调整） | 原生 confirm | 改后齐 | 原缺影响与留痕 | 改 |
| `entries/tabs/secretary/feedback-tab.js`（清除本地缓存） | 原生 confirm | 改后齐 | 原缺恢复说明 | 改 |
| `entries/pages/settings-entry.js`（回滚配置） | 原生 confirm | 改后齐 | 原缺影响范围 | 改 |
| `entries/pages/branch-config-entry.js`（停用支部 / 任命支书） | 原生 confirm | 改后齐 | 原缺影响（成员 / 待办）与恢复 | 改 |
| `components/sections/references.js`（停用 / 启用制度、删除支部文件） | 原生 confirm | 改后齐 | 删除项原缺影响范围 | 改 |
| `components/governance/org-setup-wizard.js`（恢复默认 ×2 / 清除预览） | 原生 confirm | 改后齐 | 原缺影响与回滚路径 | 改 |
| `components/governance/activity-progress.js`（标记完成） | 原生 confirm | 改后齐 | 原缺影响与「归档仍需闸门」 | 改 |
| `components/governance/signup-panel.js`（拒绝报名） | 原生 confirm | 改后齐 | 原缺影响与重新提交路径 | 改 |
| `components/record/todo-tab-shell.js`（删除待办） | 原生 confirm | 改后齐 | 原缺影响范围 | 改 |
| `entries/pages/activity-entry.js`（关闭报名 / 品牌三动作 / 撤回复盘 / 删除分工） | 居中弹窗（页面内 `_openConfirm` 包装 `openModal`） | 补后齐；结构与统一组件同源 | 原缺「可否恢复」句 | 补 |
| `components/ui/void-record.js`（作废 · 原因必填） | 居中弹窗 | 补后齐 | 原缺「作废后是否可恢复」 | 补 |
| `components/governance/organizer-transfer.js`（转交组织者） | 居中弹窗 | 补后齐 | 原缺换回路径 | 补 |
| `entries/tabs/org/member-flow-tab.js`（登记流出 / 撤销台账） | 居中弹窗 | 补后齐 | 原缺撤销 / 重新登记的恢复路径 | 补 |
| `entries/tabs/secretary/group-progress-tab.js`（解散党小组） | 居中弹窗 | 补后齐 | 原缺「不可恢复」 | 补 |
| `entries/tabs/secretary/todo-tab.js`（驳回报废申请 ×2） | 居中弹窗 | 补后齐 | 原缺重新申请路径 | 补 |
| `entries/tabs/secretary/overview-tab.js`（退回周期归档） | 居中弹窗 | 补后齐 | 原缺影响与重新报送路径 | 补 |
| `entries/tabs/org/roster-tab.js`（移出成员名册） | 居中弹窗 | 齐（做什么 / 影响 / 可在「成员流动」撤销纠正） | — | 保留 |
| `entries/tabs/secretary/notification-tab.js`（删除通知） | 居中弹窗 | 齐（含联动删除待办 / 不可恢复） | — | 保留 |
| `entries/tabs/secretary/todo-tab.js`（退回成员变更） | 居中弹窗 | 齐（退回不生效 / 可重新发起） | — | 保留 |

**仍标「不补」的项**

| 位置 | 判定 | 理由 |
|---|---|---|
| `components/shell/sidebar.js`（退出登录） | 无确认面 | 非破坏性动作：只结束本机会话，不改任何业务数据，重新登录即回 |
| 打回 / 退回原因的原生 `prompt`（`entries/tabs/disc/inspection-tab.js`、`entries/tabs/org/taskforce-tab.js`、`entries/tabs/prop/archive-tab.js` 等） | 原生 prompt | 属**录入面**（必填原因），不在确认面判据内，且文案已说明后续走向；本轮范围只收 `confirm(`，`prompt` 收口另批 |
| `data/api-adapter.js`、`data/mock-adapter.js` 的 `.confirm(id)` | 非对话框 | 业务方法名（交接 / 变更确认），与浏览器原生对话框无关，不适用 SD-311 |


### 4.28 筛选形态选择（2026-10-20 立 · 阈值来自名册判例）

> **判例**：`.ctx/logs/archive/2026-10/UI_AUDIT_R3.md` 判例⑥——名册 4 组 chip 约 20 个按钮，390px 占 6–7 行，首屏看不到第一名成员。

| 形态 | 何时用 | 何时不用 |
|---|---|---|
| 搜索 | 取值**不可穷举**（姓名 / 学号 / 标题 / 正文 / 地点） | 取值可穷举时不要用搜索代替枚举 |
| 下拉 | 取值**可穷举且单选**；**筛选项 > 6**，或平铺后**占屏 > 2 行**；活动类表（`activityFacets`） | 取值只有 1 种（该维度直接隐藏） |
| chip | ① 人维表（`personFacets`，值集小且稳定，现行裁定 D-738）；② 表单内枚举多选（受众 / 类型）；③ 已选条件回显（可逐个删除）；④ 纯展示标签（不可点） | 活动类表与长值集维度；页面自写 `.chip-option` 绕过引擎 |
| 分段钮 | 互斥视图切换（按活动 / 按人；人视图 / 项目视图） | 不作筛选，不承载多选 |

**阈值与判据**

1. **> 6 或 > 2 行 ⇒ 下拉（默认）**：同一页筛选控件合计超过 6 个，或平铺后桌面超过 2 行、390px 超过 3 行，默认改「搜索 + 下拉」。**名册已由 2026-10-20 支书判例⑥专项裁定**：成员名册改「搜索 + 党小组/阶段/在册状态 三个下拉」，**D-738 的人维 chip 规则不再适用于名册**；其它人维表仍按 D-738，若与阈值相抵须先发起专项裁定，未裁定前不得逐页自改。
2. **> 8 行才出筛选行**：列表行数不超过 8 行不渲染筛选条（`SEARCH_FILTER_MIN_ROWS`，与 §4.20.2 同口径）。
3. **搜索与维度并存**：表格类列表必须同时提供关键词搜索与维度下拉；搜索框不替代维度。
4. **已选条件折叠**：回显 chip 超过 6 项时折叠为「已选 N 项」，不得继续平铺。
5. **引擎单一源**：chip 只能由 `list-filter.js` 按 `facetStyle: 'chip'` 渲染，页面侧不得自写胶囊类。

> **与 §4.3 / §4.12 的关系**：§4.3「筛选行禁止 chip」一句已被 2026-10-01 支书裁定推翻（D-738），现行边界以本节与 D-738 为准；§4.3 / §4.12 的旧句按本批同源改准，不再作为禁 chip 依据。

### 4.29 同类只有一个语法（P2 · 2026-10-29 立）

> **原则**：同一类组件全站只有一个语法。新页面照抄既有语法的类名与结构，不另起第二种排布；尺寸来自档位表，组件自己不带尺寸。

**判据（Boolean，为真即违规）**

| # | 判据 | 检查点 |
|---|---|---|
| S-1 | 数字组（`.stat-card`）统一为「图标块在左（`.stat-icon-tint` 40×40，浅底由 `--tint` 派生）＋ 数值 / 标签在右（`.stat-card__body`）」；竖排三段计数为 0 | `ui-control-system-guard::V8` |
| S-2 | 数字组内联 hex（`--tint:#…` / `color:#…`）计数为 0；色只由 `--tint` 与语义变量派生 | `ui-control-system-guard::V8` |
| S-3 | 同一视觉类只承担一种语义：可交互摘要与只读摘要分档，`section` 必带可访问名 | `ui-control-system-guard::V1` |
| S-4 | 组件不自带尺寸：高度、内边距、字号取 §12.7 与 §3.2 档位，组件内不写第二套 | 人工检查点（同屏厚度差 ≤1 档） |
| S-5 | 页面结构层不另起一套：首页 hero 与工作概况沿用同一套数字组与层级 | `ui-home-hero::E7` / `work-overview-layers::W4` |

**反例**
- 竖排三段数字卡（图标在下、数值居中、标签再一行）。
- 数字组内联硬编码色，换主题不改色。
- 首页 hero 与工作概况各写一套数字组排布，同屏两种厚度。
- 组件内写 `style="height:44px"`，绕过 §12.7 档位。

**守卫**：`ui-control-system-guard`（V1 / V8）、`ui-home-hero`（E7）、`work-overview-layers`（W4）。

### 4.30 筛选四段结构（P3 · 2026-10-29 立）

> **原则**：筛选条只有一个结构。`.lf-bar` 的直接子元素只允许 `.lf-bar__row[data-seg]`，段序固定为 scope → search → facet → reset，空段整段省略。

**判据（Boolean，为真即违规）**

| # | 判据 | 检查点 |
|---|---|---|
| F-1 | `.lf-bar` 的直接子元素只允许 `.lf-bar__row`；控件直塞 `.lf-bar` 计数为 0 | `lf-bar-structure-guard::L1` |
| F-2 | 段序固定 scope → search → facet → reset，同段不重复；`data-seg="search"` 段必备 | `lf-bar-structure-guard::L2` |
| F-3 | 空段整段省略，不渲染空行、不留占位 | `lf-bar-structure-guard::L2` |
| F-4 | 纯范围面（`data-lf-scope-only`）是唯一登记例外，恰 1 处 | `lf-bar-structure-guard::L2` |
| F-5 | 引擎单一源：`.lf-bar` 由 `components/ui/list-filter.js` 产出，页面不自写筛选行 | `lf-bar-structure-guard::L4` |

**反例**
- 把 `.lf-kw` / `.lf-select` / `.lf-btn` 直接塞进 `.lf-bar`。
- 只有 facet 段、没有 search 段。
- 同一段出现两次（两行 facet）。
- 页面手写 `flex flex-wrap items-center gap-2` 拼筛选行。

**守卫**：`lf-bar-structure-guard`（L1–L5）。

> **与 §4.3 / §4.28 的分工**：§4.3 定控件选型（何时输入、何时下拉、何时 chip）；§4.28 定形态阈值；本节定结构（行、段、顺序）。三节同时适用。

---

> **本节位置**：以下为原 §十二，2026-10-29 拆编时随本编迁入，章节号未改；与 §3.2 / §4.1 / §4.3 旧尺寸表冲突时，仍以本节为准。

## 十二、组件层执行口径（2026-10-23 批次 505 · 现行）

> 本节是支书 2026-10-23 九条 UI 判例的执行口径；与 §3.2 / §4.1 / §4.3 的旧尺寸表冲突时，**以本节为准**（旧表保留作沿革）。
> 机检＝`server/test/component-ratchet-guard.test.mjs`；真机抽检＝`page-sweep`。

### 12.1 控件（唯一源）

| 项 | 标准 | 紧凑 |
|---|---|---|
| 类 | `.input-flat` | `.input-flat-sm` |
| 高度 | 38px | 32px |
| 内边距 | 10px 16px | 7px 12px（含 1px 边框） |
| 字号/行高 | 13px / 16px | 13px / 16px |
| 描边 | 1px `--neutral-200` | 1px `--neutral-200` |
| 圆角 | 8px（`--radius-sm`） | 8px |
| focus | 只把边框变主题色（`outline: none`、`box-shadow: none`，单信号；鼠标与键盘一致） | 同左 |
| 日期控件 | 所有 `.input-flat[type=date…]` 钉 38px | 所有 `.input-flat-sm[…]` 钉 32px |

- 控件上**禁止**叠加 `text-sm` / `rounded` / `rounded-lg` / 无颜色 `border`。
- 搜索类输入（`person-picker-search` / `help-search-input` / `cs-search-input`）必须与上表同描边、同 8px 圆角、同输入族焦点口径；它们是**登记在案的白名单**，新增白名单须给理由。白名单控件不得用页面内联样式另立一套焦点外观。

### 12.2 按钮（外围—内围）

**强度按结构位置，不按「主/次」：**

| 位置 | 族 | 外观 |
|---|---|---|
| 最外围（页头 / 空态主行动 / 弹窗主行动） | `.btn-accent` | 主题色实底 + 白字 |
| 内围（卡片 / 区块内） | `.btn-accent-soft` | 浅主题底（≥12% 主题色，不得近白）+ 深主题字 `--app-accent-deep` + 同色 1px 描边 |
| 工具位（行尾 / 筛选 / 次级） | `.btn-outline` | 白底 + `--neutral-200` 描边 + `--neutral-700` 字 |
| 行内辅助（更多 / 展开） | `.btn-ghost` | 无框文字 |

- **禁止**「白底 + 主题色文字」的按钮形态。
- 尺寸：标准 **36px**（accent / accent-soft / outline / neutral / danger / md）、紧凑 **32px**（ghost / tab）、小号 **28px**（sm / action）；与 38px 输入框同排的主行动可 38px。
- 行内动作水平内边距 ≥10px、图标与文字间距 ≥6px；同一行最多一个浅底按钮。

### 12.3 页签分组

- 每个分组（**含首组**）渲染可见组名：12px / 主题 soft-text / 3px 直角 / 600 字重 / 0.5px 字距，主题色 **10% 淡底**（`--app-accent-tint`，由 `--app-accent` 按 `rgb(from … / 10%)` 派生）、**无边框**，`min-height:24px`；组间 `.tab-group-sep` 为 1px × 14px 竖线。
- 选中页签与组名必须**一眼可分**：选中页签＝solid soft 底（`--app-accent-soft-bg`）＋ 主题色 `--app-accent` 1px 描边 ＋ 700 字重；组名＝10% 淡底 ＋ 无边框 ＋ 600 字重（细则与对比证据见 SD-113）。
- ≤1280px 只缩小内边距、不隐藏组名、不把字号下探到 11px；任何断点都不得让页签换行或遮挡末页签。
- 尺寸（2026-11-16 批次 557）：页签文字 **13px**（`.text-body-sm`），视觉高 **44px**（`min-h-11` ＋ `.tab-btn` 行内居中），命中区由 `.tab-btn::after` 提供 44×44；两档一致，不做「只改移动端」分叉。
- 规范编号：**SD-113**（现行视觉构成）/ SD-508（3px / 600 / 0.5px / 12px / ≥24px 仍有效，底色与描边两条已由 SD-113 取代）/ SD-503（非按钮语义）/ SD-506（全宽可见）；`.tab-group-label` 同时是 SD-201「胶囊 999px」的**唯一登记例外**。判例：CASE-DESIGN-020 / 025 / 026。

### 12.4 今天页 / 待办

- 字号只用 12 / 13 / 14 / 16；正文区禁止 10px / 11px。
- 层级：页面/卡片标题 16、段标题 14/600、计数 13/500、行标题 13–14、meta 12。
- `.metric-band`：白底 + `--neutral-200` 描边 + 12px 圆角；数值 24/600、标签 12/`--neutral-500`；仅「逾期 > 0」用警示色。（2026-10-28 起本档只用于待办摘要等只读横带；工作概况结论带改 `.metric-band--cards` 数字卡，见 §4.2。）

### 12.5 披露控件（summary）

- 全局 `summary { list-style:none }` + 唯一一处 `::-webkit-details-marker{display:none}`。
- 统一一个 chevron（`summary::before`，展开旋转）；禁止逐点 `list-none` 例外。

### 12.6 本轮设计学习（已迁出）

> 本节原文（旧号 1…11 布尔判据表）已迁至 [CASES.md](CASES.md)「迁移登记 C」，作为该批的学习记录存档。
> 旧号 1…11 的规范内容分别由 §12.1（控件）、§12.2（按钮）、§12.3（页签分组）、§12.5（披露控件）、§4.19（圆角档位）、§4.27（浮窗体例）、§4.18（界面文案）、§3.2（字号档）承担；新号见 [NUMBERING_REGISTRY.md](../../03_doc_system/NUMBERING_REGISTRY.md) 映射表。

### 12.7 密度与间距（批次 506 现行）

| 组件 | 高度 | 构成 |
|---|---|---|
| 输入/下拉 `.input-flat` | 40px | 8 + 8 + 22（13px×1.7）+ 2 |
| 紧凑输入 `.input-flat-sm` | 34px | 8 + 8 + 16 + 2 |
| 页面/弹窗按钮（accent/outline/danger/neutral/md） | 36px | 8 + 8 + 18 + 2 |
| 卡片/页签按钮（ghost/tab） | 32px | 4 + 4 + 22 + 2 |
| 行内按钮（sm/action） | 28px | 4 + 4 + 18 + 2；命中区 44px |
| 顶栏动作 `.header-action-btn` | 36px | 8 + 8 + 18 + 2；字号 13px（2026-11-22 批次 603 `D-913` 由 44 回 36） |
| 顶栏图标钮 `.btn-icon.header-icon-btn` | 36×36 | 视觉 36；命中区 44×44 由 `.btn-icon::after` 提供 |
| 汉堡钮 `.hamburger-btn` | 36px | 桌面 36×36、移动档 44×44；视觉与命中区分离，命中区由 `::after` 给 44（`D-913`） |
| 工作台页签 `.tab-btn` | 44px | `min-h-11` ＋ 行内居中；字号 13px；命中区 44×44（`::after`） |
| 侧栏页脚动作 `.sidebar-footer-action` | 22.4px | 4 + 4 + 14.4（12px×1.2，无边框）；桌面紧凑档；移动档（≤640 抽屉）44px / 13px 保命中区（`D-913`） |
| 列表单行 / 双行 / 紧凑行 | 48 / 56 / 44px | 语义行型 |
| 表格行 | 40px | 不再写无效的 `tr{min-height}` |
| `summary` | ≥40px | 命中区 |

- **壳层顶栏特例（`D-913`）**：`#app-header` 下六个可交互控件（汉堡 / 登录 / 我的档案 / 台主 CTA / 一键汇报 / 通知铃铛）共用一条两档梯——桌面 36、移动 44；命中区均 ≥44×44。不属控件梯的只有三类：`.role-label`（指示件）、`.party-emblem-wrapper`（图片）、`#branch-view-exit.btn-text`（金底状态条内联文字）。适用范围、复评触发与守卫白名单见 `CASES.md CASE-DESIGN-044`。

- 间距只取 4/8/12/16/24；标题→次级→描述 8；页头说明→内容 8–12。
- 按钮宽度由内容 + 水平 10/8/8；不得用 `min-height` 撑高脱离文字行高。

**SD-513 壳层两档（2026-11-22 批次 603 · `D-913`）**：顶栏六个可交互控件（`.hamburger-btn`、`.header-action-btn` 家族、`.btn-icon.header-icon-btn`）共用一条梯——桌面 36（动作钮 8+8+18+2；图标与汉堡 36×36），移动档（≤640）全部 44；命中区一律 ≥44×44（汉堡与铃铛由 `::after`，动作钮移动档由上下内边距）。侧栏页脚 `.sidebar-footer-action` 桌面 22.4px（4+4+14.4，12px×1.2）、移动档 44px/13px。判据：桌面与移动档各自可复现上表高度；顶栏任一可点元素命中区 ≥44×44。判例：`CASE-DESIGN-044`。守卫：`component-ratchet-guard`（`COMPONENT_STATE_EXEMPT` 白名单 ＋ T3 命中区探测）＋ `scripts/touch-target-audit.mjs`。

### 12.8 交互三态（批次 506 立 · 507 补按压三源）

| 状态 | 主题色控件 | 中性控件 |
|---|---|---|
| hover | `--app-accent-hover-bg` | `--surface-hover` |
| active | `--app-accent-active-bg` | `--surface-active`（= `var(--neutral-200)`） |
| selected | `--app-accent-soft-bg/-soft-border/-soft-text` | `.is-current` 等既有类 |

- 所有 `:hover` 必须位于 `@media (hover: hover)`；Tailwind `hover:` 由 `future.hoverOnlyWhenSupported` 自动门控。
- hover 只改颜色；禁止 `filter/opacity/transform/translate/box-shadow` 作为 hover。
- 静态行/卡不加 hover；页签与 `summary` 必须有 hover/active/focus-visible。
- 触屏用 `:active`；键盘用 `focus-visible`。
- **按压三源（507）**：中性控件＝中性灰；主题色控件（选中页签 / 主题 chip）＝该主题 `activeBg`；
  党建红实底＝`--party-red-active`。**不得**让中性控件按出红色。
- 守卫：`hover-state-guard` · 判例：CASE-DESIGN-002（SD-108）

### 12.9 主题与语义色（批次 506）

- 主题只保留 7 个：金/红/橙/绿/青/蓝/紫；紫一个、蓝一个。
- 每个主题亮/暗各 8 个手选 token：`base/softBg/softBorder/softText/strongBg/strongInk/hoverBg/activeBg`；运行时禁止 `color-mix/rgba/brightness` 生成。
- 党徽金 `#FFD700`、三会一课 `#CE1126`、主题党日亮金是固定语义色，不随主题变化；只用于小面积标记。
- 「沉稳但是鲜活」：大面积中性、强调克制、每屏最多一个高强调；`softText vs softBg` 4.5–12:1，`softBg` 与白 1.08–1.35，`strongBg` 饱和度 ≤85%（固定语义色除外）。

> **本表是组件层编号的摘要**：全仓 70 条 SD 清单与「下一号」见 [NUMBERING_REGISTRY.md](../../03_doc_system/NUMBERING_REGISTRY.md) §二；同一号既在本表又在 §12.15 出现时，**以 §12.15 的正文判据为准**，本表只留一句话。

| ID | 规则（Boolean） |
|---|---|
| SD-103 | IF 主题色 token THEN 来自主题表显式 hex，`color-mix/rgba(主题色)/brightness` 计数为 0 |
| SD-104 | IF softText THEN 与 strongBg 可不同，且 softText vs softBg ≥4.5 |
| SD-203 | IF 行内按钮 THEN 28；卡片 32；页面/弹窗 36；高度不得由 min-height 脱离文字行高 |
| SD-204 | IF 列表单行 THEN 48；双行 56；紧凑 44；文本上下留白 ≥8 |
| SD-402 | IF hover THEN 用 hoverBg 且在 `@media (hover:hover)` 内；filter/opacity/translate/shadow 计数为 0 |
| SD-403 | IF 元素无 `data-interactive`/原生可点 THEN 无 hover 背景与 pointer |
| SD-205 | IF 标题→次级→描述 THEN 8px；IF 组件内边距 THEN ∈{4,8,12,16,24} |
| SD-105 | IF 党徽/活动类别 THEN 固定语义色，切换主题前后 computed 值不变 |
| SD-106 | IF 正文/浅底 THEN 对比度 4.5–9:1（≤12）；softBg 1.08–1.35；强色仅小面积且饱和度 ≤85% |
| SD-107 | IF 主题选择器 THEN 恰 7 项；无两个紫或两个蓝；删除项有回落映射 |
| SD-404 | IF 页面内跳转链接 THEN 类为 `.link` / `.text-accent`（色 `--app-accent-soft-text`）；`<a>` 上 `text-blue/sky/indigo` 计数为 0（带 `bg-*` 的信息态按钮型链接除外） |
| SD-108 | IF 中性控件 `:active` THEN 背景 `--surface-active` = `var(--neutral-200)`（不得出现红色）；主题色控件用 `--app-accent-active-bg` |
| SD-405 | IF 按压反馈 THEN 唯一源 `--press-shadow`（1px 内阴影）＋ `--transition-press` 180ms；`transform/scale/translate` 计数为 0 |
| SD-109 | IF 选中态 THEN 主题 soft 底 ＋ soft 字 ＋ 字重（圆点按组件）；状态 / 装饰左条计数为 0；侧边栏是唯一浅灰豁免；`--surface-hover/active` 不得表达 selected |
| SD-110 | IF 实底按钮 hover THEN `--app-accent-strong-hover`（同色相加深）；底色落中性灰计数为 0 |
| SD-305 | IF 输入类控件 THEN 走字段外壳：静态 1px 中性边；`:focus` 只把边框切主题色，`outline` 与 `box-shadow` 均为 none（鼠标点击与键盘聚焦表现一致）；按钮 / 链接族另按 §5.7 与 DS_04 §5.8，只在 `:focus-visible` 出唯一一条 2px 环 |
| SD-306 | IF 控件禁用/只读 THEN 两态可辨（禁用灰底灰字、只读透明边浅底）；`opacity` 混作两态计数为 0 |
| SD-307 | IF 原生 `<select>` THEN 必须经 `enhanceSelects`（值载体仍是原生）；大选项集提供搜索 / 近期优先 / 分批渲染 |
| SD-406 | IF 过渡 THEN 时长 ∈{120,180,200,240}ms 且属性 ∈{opacity,transform,color,background-color,border-color,box-shadow}；布局属性与 `all` 计数为 0 |
| SD-111 | IF 活动类别 THEN 由 `activityTypeTone` 唯一产出（party-red/gold/neutral）；类别与状态路径 `info` 计数为 0（白名单除外） |
| SD-407 | IF 深链落点 THEN 目标页必须消费其参数；定位失败必须有可见提示；无承载面的入口不得渲染 |
| SD-408 | IF 消息入口或消息列表 THEN 落点仅为 `messages.html`（唯一列表）或 `notice.html?id=`（唯一全貌）；非公告消息必须带 `targetType+targetId`；页面级兜底（`targetModule`→工作台、`direct` 直跳、`resolveNoticeUrl`）计数为 0 |
| SD-602 | IF 消息状态 THEN 已读=`reads[]`、用户归档=`archivedBy[]`（可恢复）、系统归档=`archived`（不可恢复），回执独立落库；IF 活动/会议状态或种子字段 THEN 只由唯一派生函数现算，页面第二套状态机与种子派生字段计数为 0 |
| SD-502 | IF tab 内卡片 THEN 恰 1 个 H2；卡头 H3 带范围且不复述页签名；说明在主体之后；同口径指标一屏 1 次；标题左、计数/动作右 |
| SD-503 | IF 页签分组 THEN 组名以非按钮胶囊渲染（可见、主题 10% 淡底 `--app-accent-tint` ＋ `--app-accent-soft-text`、无边框（SD-113）、禁止 strong 实底、无 hover、`role="presentation"`）；≤1280px 只缩内边距、保留文字与分隔 |

> **判例指针（旧号 22…36；新号见 §12.9 总表与 [NUMBERING_REGISTRY.md](../../03_doc_system/NUMBERING_REGISTRY.md)）**（2026-10-24 抽取 · 批次 510–514 累补至旧号 52）：判例正文在 [CASES.md](CASES.md)（`CASE-DESIGN-001…027` ＋ `CASE-DATA-001`），总目录见 [CASES_INDEX.md](../../03_doc_system/CASES_INDEX.md)；本表只留编号与布尔判据。
> SD-407 深链落点 · 守卫：`archive-deeplink-guard` / `link-target-guard` · 判例：CASE-DESIGN-011
> 旧号 33…52 的适用范围与守卫指针见 §12.15（新号见 §12.9）。

### 12.10 链接与按压（批次 507）

**链接（`a`）单一源**

| 场景 | 类 | 颜色 | 非颜色线索 |
|---|---|---|---|
| 页面内跳转 / 行尾「查看全部 →」/ 返回链接 | `.link`（或等价别名 `a.text-accent`） | `--color-link`（＝`--app-accent-soft-text`） | 600 字重 ＋ 尾随箭头，hover 加 10% 主题淡底（SD-411；**无文本下划线**） |
| 帮助注释链接 | `.help-note__link` | `--color-link` | 600 字重 ＋ 尾随箭头 ＋ 淡底 hover（**无下划线**） |
| 速查链接（help 角色 × 功能域矩阵） | `a.qn-fn` / `a.qn-fn-*` | `--color-link` | 尾随 `›` ＋ 淡底 hover；角色色只保留在边框（**无下划线**） |
| 信息态（徽章 / 状态字 / 带 `bg-*` 的按钮型链接） | 既有 `.badge--info` / `tint-*` | 固定 info 蓝或语义色 | 按各自组件规则 |

- **全站单一链接色**：`--color-link`（2026-10-26 Task 4 立）。帮助链接、速查链接、角色色链接、
  about/help 内联蓝链一律并入；角色色**只能**留在圆点 / 徽章 / 边框，不得当链接文字色。
- 蓝色**不再承担链接**；`text-blue-*` 只允许出现在信息态徽章、状态色 map、表单控件修饰上。
- 禁止在 `<a>` 上写 `text-blue-600 hover:text-blue-800` 这类 Tailwind 组合。
- 链接必须有**箭头 / 图标 / 底色 hover** 等非颜色线索；可点箭头不得用 `neutral-400`（≥`neutral-600` 或 `--color-link`）。
- **文本下划线全站清零（2026-10-27 批次 514 · SD-411）**：上面的「静态下划线」写法自本批起全部撤销；
  `text-decoration: underline` / `text-underline-offset` / `underline` / `hover:underline` / `underline-offset-*` 计数为 0（含 help / login）。

**按压（`:active`）**

| 令牌 | 值 | 用途 |
|---|---|---|
| `--surface-active` | `var(--neutral-200)` | 中性控件按压（亮 `#E5E7EB` / 暗 `#334155`） |
| `--app-accent-active-bg` | 每主题手选 | 主题色控件按压 |
| `--party-red-active` | `#990C1B` | 党建红实底按压（不随主题） |
| `--transition-press` | `180ms ease-out` | 按压过渡（比 hover 略慢，按下不闪） |
| `--press-shadow` | `inset 0 1px 2px` | 唯一按压反馈（不位移 / 不缩放） |

- 内阴影**只写一次**（`:is(.btn-…, .btn-tab, .cs-option, summary, …):active`），新增按钮族并入该行，不得逐点再写。
- 按下不得推挤相邻内容：不写 `transform: scale()` / `translateY()`。
- 守卫：`link-color-guard`（SD-404）/ `hover-state-guard`（SD-108、SD-405）/ `gold-accent-guard`（SD-110） · 判例：CASE-DESIGN-001 / 002 / 003 / 005

### 12.11 状态语言（批次 508）

一个控件只回答五个问题，且五态**视觉正交**（可同屏并辨）：

| 问题 | 态 | 载体 | 禁止 |
|---|---|---|---|
| 我现在在这里吗 | **selected**（持续） | 主题 soft 底 `--app-accent-soft-bg` ＋ soft 字 `--app-accent-soft-text` ＋ 字重（可选状态圆点，按组件） | 用 `--surface-hover/--surface-active` 表达选中；用左条表达选中或悬停 |
| 我正按着吗 | **active**（瞬时） | 中性灰 / 主题 `activeBg` / 党建红 `--party-red-active` | 与 selected 共用令牌 |
| 我能点吗 | **hover** | `--surface-hover` 或主题 `hoverBg`，仅颜色 | 位移 / 阴影 / 缩放 |
| 我填对了吗 | **invalid** | 红边 + toast 文案（不新增内联错误行） | 仅靠颜色不配文案 |
| 我能改吗 | **disabled / readonly** | 禁用＝浅灰底灰字；只读＝透明边浅底 | 用 `opacity` 混作两态 |

- **侧边栏是唯一豁免**：`.module-tab.active` 保留浅灰；其余选中一律主题 soft。
- 实例：`.list-row[data-selected]`、`.cal-cell-large.selected`（桌面/移动同源）、`.subtab[aria-selected]`、`.cs-option:focus-visible`、`.status-badge-option.is-active`、支委会步骤条当前步。
- 实底按钮 hover＝第 9 个主题 token `--app-accent-strong-hover`（同色相加深），**不得落灰**。
- 守卫：`hover-state-guard::H11` / `ui-control-system-guard::V7` / `theme-palette-guard` · 判例：CASE-DESIGN-004（SD-109 初版，左条部分已被 CASE-DESIGN-033 取代）/ CASE-DESIGN-005（SD-110）/ CASE-DESIGN-033（左条退出，现行口径）

### 12.12 字段外壳（批次 508）

输入类控件（input / select / textarea / 日期 / 搜索）共用一个外壳，五个问题同一个答案：

| 态 | 边框 | 底 / 字 | 备注 |
|---|---|---|---|
| 静置 | 1px `--neutral-300` | 白底、`--neutral-800` | — |
| 悬停 | 1px `--neutral-400` | 不变 | 仅 `@media (hover:hover)` |
| 活动（鼠标或键盘） | 1px `--app-accent`，`outline: none`，`box-shadow: none` | 不变 | **只变边框；不出近黑外环，不叠 3px 浅晕** |
| 焦点环 | 输入族不出环（只变边框，`outline: none`） | — | 按钮 / 链接族见 DS_04 §5.8：一条 `outline: 2px solid var(--app-accent)`（offset 1px），几何同源 |
| 禁用 | 1px `--neutral-200` | 浅灰底、灰字 | 真不可用 |
| 只读 | 透明边 | 浅底、正文色 | 可读可复制 |

- 禁止「金边 + 黑环」双答；**禁止同一控件同时出 `:focus` 的 `box-shadow` 环与 `:focus-visible` 的 `outline` 环**——键盘聚焦时两者同时命中，会画成两个环（2026-10-28 实测：outline 2px 主题色 ＋ box-shadow 3px soft-bg）。
- **选择器统一**：原生 `<select>` 一律经 `enhanceSelects` 增强，面板与页面同一套 token；原生控件只作值载体。
- **大选项集一般化框架**：搜索（`data-cs-search`）、近期优先（`data-cs-priority="recent"`）、分批渲染（`data-cs-limit`）、空态「没有匹配项」；选人继续走 `person-picker`。
- 守卫：`field-shell-guard` / `ui-focus-ring` / `ui-control-system-guard`（FOCUS-1…3：双环检测 + 搜索框同环 + 环对比度）· 判例：CASE-DESIGN-006（SD-305）/ CASE-DESIGN-007（SD-306）/ CASE-DESIGN-008（SD-307）

### 12.13 动效令（批次 508，2026-10-31 P10 三档化）

| 令牌 | 值 | 用途 |
|---|---|---|
| `--motion-feedback` | 120ms（80–120） | 小范围颜色 / 边框 / hover / press |
| `--motion-enter` | 200ms（160–240） | 入场、页签淡入、浮层淡入 |
| `--motion-exit` | 180ms（160–240） | 淡出、浮层关闭、旧内容退场 |
| `--motion-emphasis` | 280ms（240–320） | **仅一次性提示**：高亮褪去 / 进度条 / toast |
| `--ease-standard` | `cubic-bezier(.2,.6,.36,1)` | 常规 |
| `--ease-enter` | `cubic-bezier(.22,.61,.36,1)` | 入场 |

- 旧名 `--motion-fast / --motion-base / --motion-slow` 与 `--transition-*` 保留为别名，分别映射反馈 / 进入 / 退出档。
- 可复用类：`.motion-enter`（opacity + transform）、`.motion-collapse`（`grid-template-rows` 0fr→1fr）、`.motion-press`（内阴影）。`.motion-scale-in` 已删除（等比 `scale()` 属「太 fancy」）。
- **只允许过渡** `opacity / transform / color / background-color / border-color / box-shadow`；禁止 `height/width/max-height/min-height/padding/top/left/margin` 与 `transition: all`。
- 折叠用 `grid-template-rows` 取代 `max-height + padding`；进度用 `transform: scaleX()` 取代 `width`。
- 不写裸毫秒（`0s` 除外）；循环动画用 `calc(var(--motion-emphasis) * N)` 表达周期。
- `prefers-reduced-motion` 下 `transition-delay / animation-delay` 归零。
- 关于页 `about.css` 的 0.9–1s 叙事长时长与 `rotateX` / `clip-path` / `scale()` **只登记不改**，不得扩散到产品页。
- 守卫：`motion-guard` M1–M10（全 CSS + JS 内联 + 滚动出口）· 判例：CASE-DESIGN-009（SD-406）

### 12.14 活动类别与信息态色（批次 508）

| 类别 | tone | 徽章 | 亮色 | 暗色（与状态色分开） |
|---|---|---|---|---|
| 三会一课（支部党员大会 / 支委会 / 党小组会 / 党课 / 组织生活会） | `party-red` | `badge--brand` | `#CE1126`（党建红，**不是** danger `--status-error` 的 `#EF4444`） | `#FCA5A5`（**不是** danger 暗色 `#F87171`） |
| 主题党日及载体（理论学习 / 实践参访 / 交流座谈 / 共建） | `gold` | `badge--gold` | 亮金底 + `#A16207` | `#2E2510` 底 + `#FCD34D`（**不是** warning 的 `#FBBF24`） |
| 未登记 | `neutral` | `badge--neutral` | `#6B7280` | `#CBD5E1` |

- 类别 token：`--color-category-three-meetings` / `--color-category-theme-day` / `--color-category-other`
  （及 `-dark` / `-dot`）；只允许徽章 / 圆点 / 图例。
- 唯一判据：`constants.js::activityTypeTone(type)`；组件不得自己写类别色，也不得用 `info` 兜底。
- **状态色不借类别色**：进行中＝warning、完成＝success、打回＝warning、计数＝neutral。
- **暗色类别不借状态色**：`[data-tone="party-red"]` 暗色文字 `#FCA5A5` ≠ danger `#F87171`；
  主题党日暗色 `#FCD34D` ≠ warning `#FBBF24`；`badge--brand` 暗色文字不读 `--functional-error`。
- 允许 info 蓝的白名单：通知「重要」、活动「已发布」、汇报路由态、建议 / 选修、配置项标注（守卫逐条登记，新增即红）。
- 守卫：`activity-tone-guard` · 判例：CASE-DESIGN-010（SD-111）

### 12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 510 立；批次 511–525 与美学专项 Task 7 累补旧号 37…59；编号见 §12.9）

> **本表是组件层执行口径的正文（判据以此为准）**：编号全量清单与「下一号」见 [NUMBERING_REGISTRY.md](../../03_doc_system/NUMBERING_REGISTRY.md) §二；SD-509…511 / SD-514…515 的正文在 [DS_06](DS_06_LAYOUT_AND_DENSITY.md) §二，本表只留登记行；重复登记以本表为准（ID 与一句话），细节以正文为准。

| ID | 适用范围 | 判据（Boolean） | 守卫 / 检查点 | 判例 |
|---|---|---|---|---|
| SD-408 | 公告 / 系统通知 / 私信的列表、详情与所有入口 | 列表面唯一＝`messages.html`；全貌面唯一＝`notice.html?id=`；公告外的消息必带 `targetType+targetId`（公告可 `kind='announcement'`）；`targetModule` 页面级兜底、`direct` 直跳、`resolveNoticeUrl` 计数为 0 | `notice-deeplink-guard` / `notice-audience` / `notice-message` | CASE-DESIGN-012 |
| SD-602 | 消息逐人状态；活动 / 会议状态；mock 种子字段 | 已读只写 `reads[]`；用户归档只写 `archivedBy[]`（可恢复）；系统归档写 `archived`（不可恢复）；回执独立；全局 `read` / `archived` 不得替代逐人状态；**进入详情即写入本人 `reads[]`（进入即已读）**；**回执区不因已读隐藏**；**导航前不预写已读**；活动 / 会议状态由唯一派生函数现算，第二套状态机与种子派生字段计数为 0 | `notice-audience`（N13–N16）/ `notice-message`（N5）/ `state-enum-guard` / `mock-api-parity-structure` | CASE-DESIGN-013 / 014 / 016 |
| SD-502 | 工作台 tab 内卡片与卡头 | 一 tab 恰 1 个 H2；卡头 H3 带范围且不复述页签名；说明文字在主体之后；同口径指标一屏只出现 1 次；标题左、计数 / 动作右 | `workbench-audit-coverage` / `workbench-revision-contract` | CASE-DESIGN-015 |
| SD-503 | 页签分组名（含首组） | 组名可见且为非按钮胶囊：主题 10% 淡底 ＋ soft-text（视觉构成见 SD-113）、禁止 strong 实底、无 hover、`role="presentation"`、不进 tab 序列；≤1280px 只缩小内边距（字号保持 12px），不得隐藏文字或分隔（可见性细则见 SD-506，视觉构成细则见 SD-113） | `doc-consistency::S3`（分组名）＋ `ui-contrast-guard::K3` ＋ `ui-control-system-guard::V2` ＋人工检查点（键盘序列不含组名） | CASE-DESIGN-020 / 025 / 026 |
| SD-504 | 「协作与知情 · 知情查看」及各台 `views` | 一级分段只放「活动工作组 / 专班工作组」两枚同级按钮；「其他党小组」独立成区（二级入口，不与工作组同排）；各台 `views` 必含 `workgroup`，组长台另含 `group`；`{workgroup,taskforce,group}` 同排判红 | `docs-governance-guard`（H-T1 / H-T2）＋ `workbench-audit-coverage` | CASE-DESIGN-017 |
| SD-308 | 折叠、菜单、浮窗三类交互 | 阅读型折叠＝原生 `details/summary`；菜单＝`MenuButton`（`button` + `aria-expanded` + `aria-controls`）；浮窗＝`Modal`；折叠状态可由 `open` 属性静态回读、菜单状态可由 `aria-expanded` 静态回读；同一文件同类折叠只用一种原语 | `ui-control-system-guard`（交互元素 / 状态回读 / 单一原语）＋人工检查点（键盘可达） | CASE-DESIGN-018 |
| SD-309 | 全部交互元素 | `button` / `summary` / `role="button"` 的直接内容内 `h1..h6` 与 `role="heading"` 计数为 0；标题为兄弟节点，交互元素用 `aria-labelledby` 关联标题 | `ui-control-system-guard`（T3-1：交互元素内无标题）＋人工检查点（键盘可达） | CASE-DESIGN-018 |
| SD-505 | 页签注册表与页内落点 | 一个功能恰 **1 个页签位**：同一台内不得重复注册同一页签；跨台同一功能要么同名同组件（通用面），要么只留一个本位页签、其余降级为页内区 / 折叠卡并配深链重定向与 help 新落点；已降级页签名不得以独立页签回潮 | `catalog-sync::T6`（IA 地图 ≡ 注册表 · 45 条 · 旧名不得重注册）＋ `doc-consistency::S1/S2` | CASE-DESIGN-019 |
| SD-310 | `.card` / `.metric-band` / `.list-row` 等容器与行载体 | 同一视觉类只承担一种语义：可交互摘要＝`button`/`a` ＋ `--interactive` 档，只读摘要＝`span`/`div` ＋ `--static` 档；`section` 必带 `aria-label` 或 `aria-labelledby`（无名的 `section.card` 计数为 0）；`metric-band` 只有 `--static` / `--interactive` 两档（未分档计数为 0）；`.list-row` 四种载体由 `data-row-type="display\|nav\|action\|master"` 区分且不混用 | `ui-control-system-guard::V1` ＋ `frontend-foundations-guard::F8` ＋人工检查点（读屏 `group` / `region` 与视觉一致） | —（本批无独立判例；交互语义边界见 CASE-DESIGN-018） |
| SD-506 | 页签分组胶囊（含首组） | 所有受支持宽度（390 / 768 / 1024 / 1280 / 1440）组名胶囊均可见：`display:none` / `visibility:hidden` 计数为 0；高度 ≥24px；`flex-shrink:0`；≤1280px 只缩内边距（1px 6px），字号保持 12px，页签条横向滚动。**形状对比判据自批次 514 起改由 SD-113 承担**（10% 淡底 ＋ 3px 直角、无边框），不再要求描边 ≥1.5:1 | `ui-control-system-guard::V2` ＋ `ui-contrast-guard::K3` ＋ `page-sweep`（390px `groupLabelsVisible` > 0） | CASE-DESIGN-020 / 026 |
| SD-409 | 全部可点元素（动作按钮 / 纯文字动作 / 图标按钮 / 行载体） | 动作按钮必有 1px 描边或底色；`btn-ghost` 只允许非动作行载体（白名单 6 处、逐条写明可见线索）；纯文字动作挂 `.btn-text`（600 字重 ＋ 尾随箭头 ＋ 10% 主题淡底 hover；文本下划线已由 SD-411 清零）或 `.link`；图标按钮视觉 32×32、命中区 ≥44×44、必有 `aria-label`；行载体有可见 hover（底 / 边，色差 ≥1.2:1；**2026-11-01 起灰底不作 hover**：可点行 hover 底取 `--app-accent-tint`（主题 10% 淡底），灰底只承担静态分隔；**2026-11-04 起左条退出**：选中用 soft 底 ＋ soft 字 ＋ 字重，左条计数为 0）；`cursor:pointer` 不算线索 | `ui-control-system-guard::V4–V7` ＋ `frontend-foundations-guard::F8` ＋人工检查点（键盘序列） | CASE-DESIGN-021 |
| SD-507 | 工作概况等工作表（`.wo-lines-table` / `.data-table--fixed`） | 关键宽表 `table-layout: fixed` ＋ 显式列宽模板：工作分工 5 列为 18% / 16% / 9% / 9% / 48%（`colgroup` 列类齐备）；末列 `text-align:end` ＋ 16px 尾部内边距；首列 `nowrap` 同时给 `max-width`；≤640 卡片化时动作列 `justify-content:flex-start` | `ui-control-system-guard::V3` ＋人工检查点（1440 / 1280 末列贴列尾） | CASE-DESIGN-022 |
| SD-410 | 活动 / 专班的全部详情入口 | 每个入口在 `OBJECT_ROUTE_ENTRIES` 只声明一种 mode（`direct` / `locate`）并写理由，未知入口 → `none`；缺 id / 跨支部普通角色 → `none`（不渲染可点入口），党委 / 组织员放行；已归档活动与专班终态可点但 `readOnly`，详情页写口全关并显示「已归档，只读保留」；`locate` 入口同页预览 ＋「打开完整页」，同一页只有一个完整详情落点；详情 href 只经 `objectDetailHref` / `resolveObjectRoute`（裸 `activity.html?id=` / `taskforce.html?id=` 生成点计数为 0）；可点卡片 / 行具备 `role` ＋ `tabindex="0"` ＋ Enter/Space 或原生 `a`/`button` | `object-route-guard::R1–R8` ＋ `frontend-foundations-guard::F8` ＋人工检查点（深链失败提示） | CASE-DESIGN-023 |
| SD-112 | 主题色层与功能色层的全部消费者 | 主题色层沿用 7 主题 × 亮/暗 × 9 token，色盘值不改，只承担主行动 / 选中 / 链接 / 身份标签四类；功能色层 `--status-*` / `--color-category-*` / `--color-identity-*` 各有亮暗值；**填充档只进徽章 / 圆点 / 图例，文字一律走 `-text` 档**（`--status-*-text`，填充色出现在 `color:` 即红，守卫 `status-color-guard`）；两层不互借：状态 / 类别 / 身份不写主题 token，主题色不进大面积背景与正文；`--functional-*` 只作别名；暗色类别红 / 金 ≠ danger / warning；12 个零消费者 token 计数为 0；CSS 身份色与 `ROLE_COLORS` 逐值相等（功能红 / 金细则见 SD-114） | `theme-palette-guard::T1/T2/T5/T8/T9` ＋ `link-color-guard::L3/L6–L8` ＋ `ui-contrast-guard` ＋人工检查点（关键配对对比度实测） | CASE-DESIGN-024 |
| SD-508 | `.tab-group-label`（分组胶囊，含首组） | 视觉构成＝`border-radius:3px` ＋ `font-weight:600` ＋ `letter-spacing:0.5px` ＋ `font-size:12px` ＋ `min-height:24px` ＋ `flex-shrink:0`（**底色与描边两条自批次 514 起由 SD-113 取代**：主题 10% 淡底、无边框）；亮 / 暗 softText vs tint 底 ≥4.5:1（实测 6.88 / 9.18 对 soft-bg，tint 底更高）；`.tab-group-label` 是 SD-201「胶囊 999px」的**唯一登记例外**，且不改变 SD-503 的非按钮语义与 SD-506 的全宽可见判据 | `ui-contrast-guard::K3` ＋ `ui-control-system-guard::V2` ＋人工检查点（390 / 768 / 1024 / 1280 / 1440 五档） | CASE-DESIGN-025 / 026 |
| SD-603 | 浏览器缓存 / 业务写入 / 演示数据窗口 / 测试残留 | ① 长期存储只允纯展示偏好（`cache-registry` 的 visual 类）；业务读缓存必带 `_versions` ＋ `savedAt`，缺版本 / 过期 / 版本不一致不得当权威；② 业务写成功必须可证：服务端行存在 / 快照请求被观察到 / 语义端点 2xx 三选一；`api` 形态禁止 mock 回退，禁止本地 `persist()` 即成功，失败进 outbox 并显示「未同步」；③ 演示业务日期只在 `DEMO_WINDOW`（2026-08-01–2026-11-30）内，白名单例外逐条写理由；④ 测试数据面分 `memory / tmp / external-read / external-write` 四类，外部写必用临时库或 `finally` 清理；运行库残留由 `test:clean --test-residue` 清，**不删测试套件** | `localstorage-key-guard::L4–L10` ＋ `write-truth-guard::A1–A4/B1–B5` ＋ `seed-contract-guard::C1–C10` ＋ `demo-window-guard::W1–W5` ＋ `test-isolation-guard::I1–I4` | CASE-DATA-001 |
| SD-411 | `docs/**` 全部文本装饰（链接 / 纯文字动作 / help / login / about 存量） | `text-decoration: underline`、`text-underline-offset`、Tailwind `underline` / `hover:underline` / `underline-offset-*` 计数为 0；链接与非颜色线索改用「`--color-link` ＋ 600 字重 ＋ 箭头 / 图标 / 10% 主题淡底 hover」；`border-*`（表格分隔线 / 卡边 / 选中态边线）不属文本装饰，不判。**取代** SD-404 / SD-409 与 §12.10 中「静态下划线」写法，不改变链接单色与角色色边界 | `no-underline-guard::N1–N4` ＋ `link-color-guard::L3/L6` ＋人工检查点（1440 / 390 链接可辨） | CASE-DESIGN-026 |
| SD-113 | `.tab-group-label` 与选中页签 `.tab-btn-active` | 组名＝`--app-accent-tint`（主题色 10% 淡底，`rgb(from var(--app-accent) r g b / 10%)` 派生）＋ 无边框 ＋ 3px ＋ 12px/600/0.5px ＋ ≥24px；选中页签＝`--app-accent-soft-bg` solid ＋ `--app-accent` 1px 描边 ＋ 700；两者同屏一眼可分（淡底 vs solid、无边框 vs 主题描边）；`color-mix()` / `rgba(主题色)` / 硬编码 hex 派生计数为 0。**取代** SD-508 的底色 / 描边两条与 SD-506 的描边对比判据；SD-201 的 3px 例外、SD-503 的非按钮语义、SD-506 的全宽可见仍有效 | `ui-contrast-guard::K3` ＋ `ui-control-system-guard::V2/V5` ＋ `link-color-guard::L3` ＋人工检查点（五档宽度 + 暗色） | CASE-DESIGN-026（源起 020 / 025） |
| SD-412 | 页签切换 / 页面跳转的加载态 | 已有内容切页签：>120ms 才铺 skeleton（「正在加载…」＋ 3 条卡形行 ＋ spinner ＋ `role=status` / `aria-live=polite`）；旧内容淡出 `var(--motion-exit)`、新内容淡入 `var(--motion-enter)`（160–240 区间，8px 位移）；淡出 / 入场期不得「不透明度 <1 且可点」；动效编排预算 ≤1000ms；**禁止**整块 `opacity` 压暗、插入加载文本行、同步硬替换；页面跳转＝顶部 2px 主题色进度条 ＋ 120ms 离开淡出 ＋ 落地复用同一骨架；`prefers-reduced-motion` 只淡入反馈档、无位移，骨架 / 文案保留；骨架期内容容器不得整块 `pointer-events:none`（局部禁用 + 明确加载指示） | `loading-experience-guard::L1–L7`（含故障注入） | CASE-DESIGN-027 |
| SD-114 | 功能红 / 金与主题 / 状态色的消费者 | `--color-functional-red` / `--color-functional-gold`（亮 / 暗各一）与 `--status-error` / `--status-warning` / 主题 accent **逐值不同**；三会一课＝功能红、主题党日＝功能金（经 `--color-category-*` 引用）；只用于徽章 / 圆点 / 图例 / 提示条等小面积，不作大面积背景或正文；文字对底 ≥4.5:1；功能色不承担状态（进行中 / 完成 / 打回仍走 `--status-*`）。**只细化** SD-112 的功能色层与 SD-111 的类别 tone，不改主题色盘 | `theme-palette-guard::T10` ＋ `activity-tone-guard` ＋ `ui-contrast-guard::K6` | CASE-DESIGN-024（类别层） |
| SD-312 | 卡头副题（`renderCardHeader` 的 `meta` 与手写卡头副题 span） | 副题只写「范围 + 约束」（如「本支部 · 只读」「在册 N · 待办 N」）；操作指令计数为 0——`点击…查看` / `点上方` / `点右上角` / `下一步：` 不得出现在副题；第二行是信息位，不承担「怎么点」的说明 | `copy-guard::S1/S2`（本轮范围：`docs/src/components/record/{activity-view,workgroup-view,taskforce-view,inspector}.js` ＋ `docs/src/entries/tabs/**`；实测 25 条副题）＋人工检查点（1440 / 390 副题可读） | CASE-DESIGN-029 |
| SD-313 | `section` / `div` / `article` / `aside` 语义标签 | `section`＝页面级独立区块：开标签必须带可访问名称（`aria-label`，或 `aria-labelledby` 指向**存在**的 id）；同页 `section` 内不得再出现 `section`；不得作纯样式容器（仅为了内边距 / 背景而写 `<section>` 判红）。`div`＝布局 / 分组的默认载体，不承载地标语义。`article`＝可独立成篇的记录（活动 / 人物 / 通知，现有 7 处）。`aside`＝次要信息（帮助、说明）。**现状说明**：全站 `<section>` 59 处 / 23 文件、`<article>` 7 处（2026-11-01 实测）；本轮只收「无名 / 嵌套」两条硬判据，不改既有分区切分 | `a11y-tree.test.mjs`（A10：现有页面清单真机遍历 ＋ 合成 DOM 反例）＋人工检查点（读屏 `region` 与视觉分区一致） | —（本批无独立判例） |
| SD-314 | 输入控件（`input-flat` / 搜索框 / 关键词自动补全） | 唯一出口＝`components/ui/forms.js`（其下 `form-field.js` 提供布局中立 `textInput` / `selectInput`）：新代码**不得**直接写裸 `<input class="input-flat">` / `<select class="input-flat">` / `<textarea class="input-flat">`；行内筛选等无 label 场景用 `textInput` / `selectInput`（不带外壳、布局类由调用方追加），表单场景用 `textField` / `selectField` / `dateField`；存量裸输入按 `server/test/style-baseline.mjs::RAW_INPUT_BASELINE` **逐文件只减不增**（现行全站 192 处 / 57 文件；未登记文件出现即红）；搜索框 `.lf-kw` 独占一行时 **≤320px**（`--lf-kw-max` 可逐处覆盖），≤640px 满宽；关键词自动补全只用原生 `<datalist>`（`list-filter.js` 的 `keyword.suggestions`，数组或 `(rows) => string[]`，去重截断 50 条），**不引第三方库**（补全承载方式由 SD-511 取代） | `field-shell-guard::R1–R3` ＋人工检查点（390 / 1440 搜索框宽度、`datalist` 键盘可选用） | —（本批无独立判例） |
| SD-509 | 全部注册页签（7 台 × 45 页签） | 单页顶层区块 ≤4（页头不计）；同类同源必须合并进同一块；空态与列表二选一；块数 >4 必须在 `TAB_BLOCK_BASELINE` 写非空 `reason` | `ui-first-screen-order::F6–F9`（`style-baseline.mjs::TAB_BLOCK_BASELINE`，上限 `TAB_BLOCK_LIMIT = 4`） | 正文见 [DS_06 §二](DS_06_LAYOUT_AND_DENSITY.md) |
| SD-510 | `.lf-bar` 及全部筛选条 | `.lf-bar` 不得 `flex-direction: column`；第 1 行「范围 / 时间 ＋ 搜索」，第 2 行「分面 ＋ 清除」；清除不得 `flex-basis: 100%` 独占一行；视图切换归页头 | `filter-row::S14`（结构，含反例）＋ `filter-row::S15`（四页真机 ≤2 行 / ≤96px） | 正文见 [DS_06 §二](DS_06_LAYOUT_AND_DENSITY.md) |
| SD-511 | 搜索框与关键词自动补全（`suggestInput`） | 建议由自建下拉承载，输入框内无原生三角 / picker；`docs/src/**` 的 `list="` 与 `<datalist` 计数为 0；建议输入带 `role="combobox"` ＋ `aria-expanded` / `aria-controls` / `aria-activedescendant`，候选为 `listbox` | `field-shell-guard::R4`（原生 `list` / `<datalist>` 清零，含反例）＋ `field-shell-guard::R5`（ARIA 齐备、无 `list` 属性，含反例） | 正文见 [DS_06 §二](DS_06_LAYOUT_AND_DENSITY.md) |
| SD-115 | 全部图标（`icons.js` 及其调用点） | 出口：`<svg` / `data:image/svg` / `createElementNS(…svg…)` 在 `icons.js` 之外计数为 0（白名单 2 处、逐条理由且须真实命中；白名单只免生成点，不免色值）；颜色：`icon()` 的 `stroke` / `fill` 只许 `currentColor` / `none` / `var(--token)`；状态色只经 `--tint` 且只取 `--status-*-text` 文字档，填充档作笔触或数值计数为 0；`--tint` 只收 `var(--token)`；SVG 片段色值禁 hex（含 data-URI 的 `%23`，白名单文件同样判）；尺寸由 CSS 类驱动，数字 `size` / `width` / `height` 只在白名单内 | `icon-color-guard::G1–G5` ＋ `status-color-guard::S1` ＋ `theme-palette-guard` ＋ `hex-hardcode-guard` | CASE-DESIGN-030（边界句） |
| SD-604 | 未登录公共门厅（`docs/index.html` 与匿名接口） | 公开面只出党委公开通知全文 / 活动摘要 / 公开资料列表与详情 / 登录入口；支部名、成员姓名与学号、统计卡、工作组、活动风采、通知角标在未登录面计数为 0；匿名接口不返回支部名与成员字段；公开内容过期后匿名接口 404（呈现「不存在」，不留空列表形状的空态） | `public-brand-guard` ＋ `public-portal-leak-guard` ＋ `public-portal` ＋ `public-write-closure` | CASE-DESIGN-035（正文见 [PUBLIC_ENTRANCE.md](../module/PUBLIC_ENTRANCE.md) §二–§六） |
| SD-413 | 待办 / 今天跳转（`workspace-nav.js` 与六台待办页） | 动作只有 inline / switch / direct 三模式；`switch` 目标页签必须在本台注册表内，未命中在内容区渲染「本台无该模块」＋同义落点按钮（toast-only / 静默留页 / 整页 `?tab=` 跳转计数为 0）；缺 id 一律「未定位到具体条目」；`PendingTarget` 消费后清空 | `todo-jump-contract`（30 类动作 × 6 台、无 toast-only、缺 id 显式提示、`PendingTarget` 一次性、fail-closed 提示真渲一次）＋ `todo-cross-role-safety` | CASE-DESIGN-036（正文见 [INTERACTION_AND_NAVIGATION_CONTRACT.md](../contracts/INTERACTION_AND_NAVIGATION_CONTRACT.md) §二） |
| SD-605 | 支委会议程来源与类型（`agenda-classify.js` 及其消费面） | 来源 → 类型（决策 / 讨论 / 同步）→ 待议池由一份纯函数算，客户端与服务端同源 import；「六类 ＋ 另纳入两类」增删须同批改契约；客户端页面不得本地自判分类，只经 `adapter.agendaCandidates` 取数 | `agenda-classify`（来源表 / 四反例 / 两端逐字段一致 / 双支部过滤） | CASE-DESIGN-037（正文见 [AGENDA_DERIVATION_CONTRACT.md](../contracts/AGENDA_DERIVATION_CONTRACT.md) §一–§三） |
| SD-315 | 表格载体（`data-table.js` 及其调用点） | 同列同语义 ≥3 行一律走 `renderDataTable`；列宽只三档（内容 auto / 固定 `colgroup` / 最小 `min-width`），全表只允许一列截断且该列是 `1fr` 余量列；数据行高 40px，展开详情用 `colspan` 插行；手写 `<table>` 存量按棘轮只减不增 | `table-contract-guard::T1–T7` | CASE-DESIGN-038（正文见 [TABLE_COMPONENT_CONTRACT.md](../contracts/TABLE_COMPONENT_CONTRACT.md) §一–§四） |

> **批次 513 口径（SD-603）**：本条只判四层边界，不重复各权威源——缓存键四类清单＝`docs/src/data/cache-registry.js`；种子逐表口径＝[DATA_SEED_CONTRACT.md](../data/DATA_SEED_CONTRACT.md)；演示窗口单一源＝`docs/src/data/mock/demo-window.js::DEMO_WINDOW`；测试分层＝`server/test-tier-registry.mjs` ＋ `server/scripts/cleanup.mjs --test-residue`；部署四开关（`APP_ENV` / `DISABLE_SEED` / `SEED_FALLBACK` / `ALLOW_DEMO_DATA`）与只读演练见 [DEPLOYMENT_GUIDE.md](../deploy/DEPLOYMENT_GUIDE.md)。

> **批次 514 口径（旧号 49…52；新号见 §12.9）**：四条只补「改到存在 ≠ 可感知」这一层，不重写既有条文。
> ① **SD-411** 取代 SD-404 / SD-409 / §12.10 的「静态下划线」，链接识别改为颜色 ＋ 箭头/图标/底色 hover；表格分隔线、卡边、选中态边线属 `border-*`，不判。
> ② **SD-113** 只改 `.tab-group-label` 的**底色与描边**（10% 淡底 / 无边框）与选中页签的层级（solid soft ＋ accent 描边 ＋ 700）；SD-508 的 3px / 600 / 0.5px / 12px / ≥24px、SD-503 的非按钮语义、SD-506 的全宽可见继续有效，`.tab-group-label` 仍是 SD-201「999px」的唯一登记例外。
> ③ **SD-412** 与 §12.13 动效令同源（反馈 120 / 进入 200 / 退出 180ms 均在允许档内），只管加载态的**编排与禁令**；不改变 8s 数据超时错误卡。
> ④ **SD-114** 只细化 SD-112 的功能色层与 SD-111 的类别 tone：功能红 `#CE1126` / 暗 `#FCA5A5`、功能金 `#A16207` / 暗 `#FCD34D`，与 danger `#EF4444` / `#F87171`、warning `#F59E0B` / `#FBBF24` 及主题 accent 逐值不同（`#B91C1C` 是身份色党支书，不是 danger）。
> 读数（2026-10-27 实测）：逾期文字 `--status-warning-text` 亮 **7.09:1** / 暗 **11.68:1**；暗色侧栏选中 **6.44:1**；help 目录激活 **4.61:1**；登录暗色 placeholder **6.57:1**；加载实测 **825–900ms**（预算 1000ms）。

> **美学专项 Task 7 口径（SD-312）**：只判卡头副题的**承载分工**，不改副题的措辞风格；判红面本轮收到四份 record 组件 ＋ `entries/tabs/**`，实测 25 条副题，操作指令 0 处。空态 / 错误态文案不在本条（见 §4.18 C6）。

> **批次 524 口径（SD-313）**：编号说明——计划原写「SD-508」，但 SD-508 已属 `.tab-group-label`（批次 513），故顺延为 **SD-313**；本条只判语义标签的**两条硬判据**（`section` 有无可访问名称 / `section` 是否嵌套），`div` / `article` / `aside` 的分工作判据说明、不作新增机检；不重排既有 59 处分区。

> **批次 524 口径（SD-314）**：本条只判「控件从哪出」「搜索框多宽」「补全用什么」，不重写 §4.3 的尺寸与外观；`RAW_INPUT_BASELINE` 是**存量棘轮**（只减不增，不得借新增文件扩面），首批迁移 5 文件（`org/taskforce-tab` 25→9、`secretary/calendar-tab` 25→2、`prop/archive-tab` 12→0、`disc/attendance-tab` 11→2、`person-edit-modal` 10→2）；未迁部分＝`textarea`（暂无布局中立 helper）与选项由变量拼好的 `select`。补全方式自批次 525 起由 SD-511 取代（原生 `<datalist>` 退场）。

> **批次 525 口径（SD-509…SD-511）**：三条的**正文与判定流程在 [DS_06](DS_06_LAYOUT_AND_DENSITY.md)**，本表只登记编号、对象、一句话判据与守卫，不重复展开。
> ① **SD-509** 管「一页几块」，基线 `TAB_BLOCK_BASELINE` 与 46 个注册页签双向相等；未登记页签即红，超限无 `reason` 即红。
> ② **SD-510** 管「筛选条几行」，结构判据与真机读数分两条守卫（S14 / S15）；一页只有一个筛选条。
> ③ **SD-511** 管「输入框有没有系统装饰」，`list="` 与 `<datalist` 全量清零；SD-314 中「补全只用原生 `<datalist>`」一句由本条取代，其余口径（控件出口、搜索框宽度、存量棘轮）继续有效。

> **批次 540 口径（SD-115）**：本条把 §4.11 的**图标口径收成机器可判的五条**（出口 / 颜色 / 状态色档位 / hex 扫描 / 尺寸），正文仍以 §4.11.2 为准，本表只登记编号与守卫。三条边界须一并读：① **状态色档位**——填充档只进徽章 / 圆点 / 图例 / 左条，图标笔触与数值取 `-text` 档（`status-color-guard` 只认 `color:` 声明，`--tint` 这条链路由 G3 补判）；② **多色**——单色是默认形态，双色限「笔触 ＋ 填充」且两色取令牌，多色只留给党徽与插画并须登记；③ **不单独承担状态语义**——图标须同时有文字标签，状态条件不成立时回落中性档。存量迁移同批完成：`sidebar` / `header` / `person-picker` 的字面笔触改 `currentColor` 或令牌，`custom-select` / `archive-entry` 的内联 SVG 并回 `icons.js`，`person-picker.css` 的 data-URI 放大镜改为实体图标（`%239CA3AF` 退场）。

> **批次 541 口径（SD-413 / SD-315 / SD-604…SD-605）**：四条把**已有契约的正文**登记为规范编号，条文本身不重写——判例 035–038 的「SD 待登记」由此回填，`docs-governance-guard::G7` 同批改为拒绝「待登记」。三条边界：① **SD-604** 只管「未登录面出什么」，公开设置与审计的后台口径归 `SYSTEM_ROLE_PERMISSION.md §9a.1`；② **SD-413 / SD-605 / SD-315** 的正文在 `contracts/*`（契约是母本，本表只登记编号与守卫），改判据须同批改契约与守卫；③ **白名单纪律通用化**——守卫白名单只豁免「生成点 / 存量登记」，不豁免「色值 / 判据」（SD-115 的 `%239CA3AF` 是首例：白名单文件里的 hex 也要判）。

### 12.16 词表（2026-10-27 · 意见反馈 / 归档 / 活动）

| 类别 | 对象名 | 空态 | 主行动 |
|---|---|---|---|
| 意见反馈 | 意见反馈 | 暂无匹配的意见反馈 | 提交意见反馈 |
| 归档 | 归档库 | 归档库暂无活动 | 搜索归档内容 |
| 活动 | 活动 | 当日暂无活动 | 新建活动 |

> 同义不换词；空态一句 ＋ 最多一个出口。**空态只从 `docs/src/components/ui/empty-state.js` 出，不再手写**（`panel` 居中块 / `inline` 行内一句 / `table` 表格空行）；未登录、无权限一律收敛为 `panel` ＋「请先登录后使用」＋ 一个「去登录」出口，「—」前缀只用于缺数据，不再用于空态。

> 其余条目（旧号 1…21；新号见 §12.9）的判例迁移登记为后续批次。

---

## 附：系统现行口径承接（2026-11-03）

> 来源：`.ctx/ACTIVE_RULINGS.md` 分类承接；每条末尾 `（D-xxx）` 是决议指针，正文以本文件为准。

- **活动风采置顶**：主源字段 `galleryPinned`（＋`galleryPinnedBy`/`galleryPinnedAt`）；排序权重「置顶 ＞ 未完成 ＞ 已完成」，组内按活动日期倒序；未收录者不许置顶，撤收录同时清置顶。（D-710）
- **操作可见性**：凡具操作能力者必须给出边框或颜色至少其一，不得以裸文字呈现；例外四类（行式载体 / `sr-only` / 纯导航链接 / 与主操作并排的取消关闭）；`.btn-ghost` 不得用于并列实体操作；守卫 `ui-control-system-guard::V4/B8`。（D-713）
- **按钮族谱定位**：8 族已收口为「四类 ＋ 两档」，8 族只作沿革记录，现行判据以本编 §12.15 与 `DESIGN_SYSTEM §4.1` 为准。（D-708）
