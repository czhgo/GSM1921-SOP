---
title: "编号注册表（全仓唯一分配器）"
type: index
role: "[工程师]+[AI]"
last_updated: "2026-12-13"
status: active
related_files: [DOC_MAP.md, OPERATIONS_GUIDE.md, content/04_web_design/design-system/DS_03_COMPONENTS.md, content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md, content/04_web_design/design-system/CASES.md, content/05_ai_coding/GUARD_INVENTORY.md]
---

# 编号注册表（全仓唯一分配器）

> **本文件回答什么**：全仓有哪些编号命名空间、每条编号**定义在哪**、**下一个号是多少**、旧号怎么查新号。发现「同一编号两处定义」「引用了不存在的编号」「范围声明与实测不符」时，以本表为裁定基准。
> **不回答什么**：编号所指的规则条文本身（进 `content/04_web_design/design-system/DS_0*`）；判例正文（进 `CASES.md`）；决策沿革（进 `.ctx/logs/*-DECISION_LOG.md`）。
> **谁什么时候读**：`[工程师]+[AI]`。**新增任何 SD / CASE / H / D 编号之前先读 §一 与对应段落的「下一号」**；评审时用 §三 核对「某编号到底定义在哪」。
> **规则正文在** [OPERATIONS_GUIDE.md §9.6 / §9.7](OPERATIONS_GUIDE.md)：本表只做**清单 ＋ 分配流水 ＋ 机检投影**，不复述规则（`H30` 落点单一）。
> **机检**：`node server/scripts/audit/numbering-audit.mjs --check`（并入 `doc-consistency::S22`）。人读本表、机读 §三 / §六 / §七 的声明行，二者不一致即红。

---

## 一、命名空间总表

| 命名空间 | 形态 | 定义源（唯一） | 分配者 | 状态 | 下一号 |
|---|---|---|---|---|---|
| `SD-nnn` | 三位，六段（1xx 色彩 / 2xx 排版尺寸 / 3xx 组件 / 4xx 交互 / 5xx 布局 / 6xx 数据与公开边界） | §二 清单＋§三 实测位置；正文在 `DS_03` / `DS_06` / `contracts/*` / `module/*` | 本表 §二 | 活动；现行区间 `SD-101…SD-607` | `SD-608` |
| `CASE-<域>-nnn` | 域内三位（DESIGN / INST / DATA / AI） | `content/04_web_design/design-system/CASES.md`、`content/02_institution/CASES.md`、`content/05_ai_coding/CASES.md`；目录 `CASES_INDEX.md` | 本表 §五 | 活动；每域独立计数 | DESIGN-047 / INST-006 / DATA-002 / AI-014 |
| `H<nn>[.n]` | 能力桶（十位一桶，桶内可带子号） | `CLAUDE.md` 甲部 | 本表 §五 | 活动；**空号是桶间留白，不得复用** | H20.7（H 主号下一桶 H110） |
| `D-nnn` | 三位，跨月不断号 | `.ctx/logs/YYYY-MM-DECISION_LOG.md`（`## D-nnn` 为条目标题） | 本表 §五 | 活动；只增不改 | `D-964` |
| `B-<批次>-n` | 批次号-序号（同批内从 1 计） | `.ctx/REVIEW_QUEUE.md` | 台账自管 | 活动；**闭环即删行，号不复用** | 随批次 |
| `L-nn` | 上线项，两位 | `.ctx/ENGINEERING_ASSESSMENT.md §四` | 台账自管 | 固定集合，只增不改 | 随上线项 |
| `M-n` / `AP-IA-nn` / `SR-n` / `OP-n` | 节内编号 | 所属文档小节 | 所属文档 | 局部或已退役 | — |
| 测试内局部编号（`S*/W*/F*/T*/M*/N*/G*/R*/E*/B*`） | 文件内序号 | 各自测试文件 | 测试文件 | **文件局部：不参与全局唯一，不进本表** | — |

> **局部编号为何排除**：81 个守卫文件里的断言序号（如 `doc-consistency::S17`）只在文件内有意义；把它们并进全仓注册表会把本表变成第二份测试清单，且每次加断言都要改两处。
> **`B-` / `L-` 为何不机检**：两者定义在台账内、由台账生命周期（`H50.1`）管理；机检只覆盖 `SD` / `CASE` / `H` / `D` 四族。

---

## 二、SD 编号清单（唯一权威清单，按新号升序）

> **读法**：本表是 SD 的**唯一清单**——有号必有此行。`旧号` 列供查历史日志；`双登记` 列写「摘要＋正文」时表示该号在两处出现且已声明主次（正文为准），写「—」表示只允许一个定义点。
> **改动纪律**：新增 SD 必须同时改三处——本表加行、`§一` 的下一号 +1、正文里写下判据与守卫；缺一即 `numbering-audit` 判红。

| 新号 | 旧号 | 一句话 | 双登记 |
|---|---|---|---|
| SD-101 | 2 | 边框必须有颜色：`border-color` 取 token，不得 `currentColor` | — |
| SD-102 | 6 | 浅主题底按钮不显白：`.btn-accent-soft` 消费 soft 三件套 | — |
| SD-103 | 12 | 主题 token 只来自主题表显式 hex，禁 `color-mix` / `rgba(主题色)` / `brightness` | — |
| SD-104 | 13 | `softText` vs `softBg` ≥4.5，可与 `strongBg` 不同 | — |
| SD-105 | 19 | 党徽 / 活动类别用固定语义色，切换主题前后 computed 值不变 | — |
| SD-106 | 20 | 正文 / 浅底对比度 4.5–9:1（≤12）；softBg 1.08–1.35；强色小面积且饱和度 ≤85% | — |
| SD-107 | 21 | 主题选择器恰 7 项，无两个紫 / 两个蓝，删项有回落映射 | — |
| SD-108 | 23 | 中性控件 `:active` 用 `--neutral-200`；主题色控件用 `--app-accent-active-bg` | — |
| SD-109 | 25 | 选中态＝主题 soft 底 ＋ soft 字 ＋ 字重；侧边栏是唯一浅灰豁免 | — |
| SD-110 | 26 | 实底按钮 hover 用 `--app-accent-strong-hover`，不得落中性灰 | — |
| SD-111 | 31 | 活动类别 tone 只由 `activityTypeTone` 产出；类别 / 状态路径 `info` 计数为 0 | — |
| SD-112 | 46 | 主题色层与功能色层并列登记，不得互借 | — |
| SD-113 | 50 | 分组胶囊＝10% 淡底 ＋ 无边框 ＋ 3px；选中页签＝solid soft ＋ 主题描边 ＋ 700 | 摘要＋正文 |
| SD-114 | 52 | 功能红 / 金取专用值，与 danger / warning / 主题 accent 逐值不同 | — |
| SD-115 | 61 | 图标出口、颜色、状态色档位、尺寸五条；单色为默认 | — |
| SD-201 | 3 | 圆角三档：控件 8、卡片 12、胶囊 999（`.tab-group-label` 3px 为唯一登记例外） | — |
| SD-202 | 10 | 正文字号 ∈{12,13,14,16}px；today / todo 中 10 / 11px 计数为 0 | — |
| SD-203 | 14 | 控件高度四档：行内 28 / 卡片 32 / 页面弹窗 36；不得用 `min-height` 脱行高 | — |
| SD-204 | 15 | 列表行高：单行 48 / 双行 56 / 紧凑 44；文本上下留白 ≥8 | — |
| SD-205 | 18 | 间距只取 4/8/12/16/24；标题→次级→描述 8 | — |
| SD-301 | 1 | 控件类单一源：`input`/`select`/`textarea` 挂 `.input-flat(-sm)`，不写 ad-hoc 覆盖 | — |
| SD-302 | 4 | `summary` 的 UA 三角移除，`list-none` 例外为 0 | — |
| SD-303 | 5 | 主行动层级：页头 / 空态 / 弹窗实底，卡片内浅主题底，工具位白底描边 | — |
| SD-304 | 8 | 弹窗提交中 Esc / 遮罩 / × / 取消均不关闭，`aria-busy=true` | — |
| SD-305 | 27 | 输入焦点单环：`:focus` 只切边框色，`outline` 与 `box-shadow` 为 none | — |
| SD-306 | 28 | 禁用 / 只读两态可辨；`opacity` 混作两态计数为 0 | — |
| SD-307 | 29 | 原生 `<select>` 必过 `enhanceSelects`；大选项集给搜索 / 近期 / 分批 | — |
| SD-308 | 38 | 折叠＝`details/summary`、菜单＝`MenuButton`、浮窗＝`Modal`，同类只一种原语 | — |
| SD-309 | 39 | 交互元素内嵌 `h1..h6` / `role="heading"` 计数为 0，标题用 `aria-labelledby` 关联 | — |
| SD-310 | 41 | 容器与行载体：交互 / 只读两档，`section` 必有可访问名，`data-row-type` 不混用 | — |
| SD-311 | 53 | 危险动作必须离开正文流进确认面，含「做什么 / 影响范围 / 可否恢复」三段 | — |
| SD-312 | 54 | 卡头副题只承载范围与能力，不写操作指令 | — |
| SD-313 | 55 | 语义标签：`section` 必有可访问名称、同页不得嵌套 | — |
| SD-314 | 56 | 输入只经 `forms.js` 出口；裸输入存量只减不增 | — |
| SD-315 | 65 | 表格载体：同列同语义 ≥3 行走 `renderDataTable`，列宽三档、一表一截断列 | — |
| SD-316 | 66 | 必填语义四条：`required` ＋ 星号 `aria-hidden` ＋ `role="alert"` 报错行 ＋ 错误边取 `--status-error` | — |
| SD-317 | 67 | 筛选行控件必有字段级可访问名（`<label for>` 或 `aria-label`）；下拉经 `selectInput` | — |
| SD-401 | 11 | 删文案不得删掉唯一动作 / 状态 / 风险信息；破坏性确认与权限原因不可删 | — |
| SD-402 | 16 | hover 只在 `@media (hover:hover)` 内用 `hoverBg`；`filter` / `opacity` / `translate` / `shadow` 为 0 | — |
| SD-403 | 17 | 非交互元素无 hover 背景与 pointer | — |
| SD-404 | 22 | 页面内跳转链接只用 `.link` / `.text-accent`；`<a>` 上 `text-blue/sky/indigo` 为 0 | — |
| SD-405 | 24 | 按压唯一反馈＝`--press-shadow` ＋ 180ms；`transform` / `scale` / `translate` 为 0 | — |
| SD-406 | 30 | 过渡时长 ∈{120,180,200,240}ms，属性 ∈ 六项；布局属性与 `all` 为 0 | — |
| SD-407 | 32 | 深链目标页必须消费参数；定位失败必须可见提示；无承载面不得渲染入口 | — |
| SD-408 | 33 | 消息列表唯一 `messages.html`、全貌唯一 `notice.html?id=`；页面级兜底计数为 0 | 摘要＋正文 |
| SD-409 | 43 | 可点线索与命中区同源，可点箭头取 `neutral-600` 以上 | — |
| SD-410 | 45 | 详情入口 mode 与落点一一对应，不得指向非承载面 | — |
| SD-411 | 49 | `docs/**` 文本装饰零下划线 | — |
| SD-412 | 51 | 加载态编排与禁令（含 8s 超时错误卡不并入） | — |
| SD-413 | 63 | 待办 / 今天跳转三模式，未命中 fail-closed 并给同义落点 | — |
| SD-501 | 9 | 页签组名渲染为非空文本（含首组），组间有分隔 | — |
| SD-502 | 35 | tab 内卡片恰 1 个 H2；卡头 H3 带范围；同口径指标一屏 1 次 | 摘要＋正文 |
| SD-503 | 36 | 页签分组名非按钮胶囊、无 hover、`role="presentation"`、不进 tab 序列 | 摘要＋正文 |
| SD-504 | 37 | 一级分段只放同层协作结构；「其他党小组」独立成区；各台 `views` 含 `workgroup` | — |
| SD-505 | 40 | 一个功能恰 1 个页签位；降级页签不得以独立页签回潮 | — |
| SD-506 | 42 | 分组胶囊全宽度可见（五档实测），≤1280px 只缩内边距 | — |
| SD-507 | 44 | 宽表列宽三档模板，末列不吃余量 | — |
| SD-508 | 47 | 分组胶囊形状：3px 直角 ＋ 主题 soft ＝ 恢复准绳 | — |
| SD-509 | 57 | 页签密度：单页顶层区块 ≤4，超限须登记 reason（正文见 DS_06 §二） | 摘要＋正文 |
| SD-510 | 58 | 筛选条两行结构上限，清除不独占一行（正文见 DS_06 §二） | 摘要＋正文 |
| SD-511 | 59 | 建议输入自建下拉，无原生三角 / `datalist`（正文见 DS_06 §二） | 摘要＋正文 |
| SD-512 | 60 | 行动行排布三层算法：≥641 不换行、≤640 整组掉行 | — |
| SD-513 | 68 | 壳层两档：顶栏控件桌面 36 / 移动 44，命中区 ≥44×44 | — |
| SD-514 | 69 | 活动 / 专班详情页下一步优先、人员一张表（正文见 DS_06 §二） | 摘要＋正文 |
| SD-515 | 70 | 会议详情页议程主列、表决同卡（正文见 DS_06 §二） | 摘要＋正文 |
| SD-606 | — | 登录页手机档（≤480）主操作与输入框命中高 ≥44；桌面 36 / 40 不变 | — |
| SD-607 | — | 全局布局基线：容器 72/80rem、指标卡四等分、筛选条填满、文字动作 32/44、下位角色条同栅格（正文见 DS_06 §二） | 摘要＋正文 |
| SD-601 | 7 | 「成功」＝该动作自己的写已 resolve，失败不得报成成功 | — |
| SD-602 | 34 | 状态单一派生：消息逐人状态 ＋ 活动 / 会议状态只由唯一派生函数现算 | 摘要＋正文 |
| SD-603 | 48 | 缓存 / 写确认 / 演示窗口 / 测试残留四层边界 | — |
| SD-604 | 62 | 未登录门厅只出党委公开内容，支部名与成员字段计数为 0 | 摘要＋正文 |
| SD-605 | 64 | 议程来源 → 类型 → 待议池同源分类，两端共用一个纯函数 | — |

---

## 三、定义位置实测（机器生成段）

> 由 `node server/scripts/audit/numbering-audit.mjs --write` 重写；**不要手改本段**。定义点判据见 §四 R4。

<!-- BEGIN GENERATED: SD 定义位置 -->
| 编号 | 定义点（文件 # 节） | 处数 |
|---|---|---|
| SD-101 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-102 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-103 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-104 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-105 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-106 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-107 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-108 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-109 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-110 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-111 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-112 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-113 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.3 页签分组 · content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 2 |
| SD-114 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-115 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-201 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-202 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-203 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-204 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-205 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-301 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-302 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-303 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-304 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-305 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-306 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-307 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-308 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-309 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-310 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-311 | content/04_web_design/design-system/DS_03_COMPONENTS.md#4.27.1 危险动作盘点（2026-10-28 立 · 美学专项 Task 6 | 1 |
| SD-312 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-313 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-314 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-315 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-316 | content/04_web_design/design-system/DS_03_COMPONENTS.md#必填语义与字段级可访问名（2026-11-21 批次 591 立 · SD-31 | 1 |
| SD-317 | content/04_web_design/design-system/DS_03_COMPONENTS.md#必填语义与字段级可访问名（2026-11-21 批次 591 立 · SD-31 | 1 |
| SD-401 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-402 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-403 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-404 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-405 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-406 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-407 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） | 1 |
| SD-408 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） · content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 2 |
| SD-409 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-410 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-411 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-412 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-413 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-501 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-502 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） · content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 2 |
| SD-503 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） · content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 2 |
| SD-504 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-505 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-506 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-507 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-508 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-509 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 · content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md#SD-509 页签密度 | 2 |
| SD-510 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 · content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md#SD-510 筛选条两行 | 2 |
| SD-511 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 · content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md#SD-511 建议输入无系统图标 | 2 |
| SD-512 | content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md#SD-512 行动行排布 | 1 |
| SD-513 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.7 密度与间距（批次 506 现行） | 1 |
| SD-514 | content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md#SD-514 详情页「下一步优先」（2026-11-25 · D-935） | 1 |
| SD-515 | content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md#SD-515 会议详情「议程主列」（2026-11-25 · D-935） | 1 |
| SD-601 | content/04_web_design/design-system/CASES.md#12.6 本轮设计学习（可检验规则） | 1 |
| SD-602 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.9 主题与语义色（批次 506） · content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 2 |
| SD-603 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-604 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 · content/04_web_design/module/PUBLIC_ENTRANCE.md#学院党委公共门厅——未登录入口与公开内容（已裁定） | 2 |
| SD-605 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 | 1 |
| SD-606 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.7 密度与间距（批次 506 现行） | 1 |
| SD-607 | content/04_web_design/design-system/DS_03_COMPONENTS.md#12.15 消息承载、逐人状态、卡内构成、分组胶囊、IA 收敛与视觉层级（批次 · content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md#SD-607 全局布局基线 | 2 |
<!-- END GENERATED -->

---

## 四、规则（§9.6 / §9.7 的机检投影）

> **规则正文在 [OPERATIONS_GUIDE.md §9.6 / §9.7](OPERATIONS_GUIDE.md)**（2026-11-26 批次 640 · `D-939` 起）。本节只写**判据与脚本入口**；改规则先改 §9，再同批改本节与脚本（`H30` 一改具改）。

| # | 规则 | 判据（机检 / 人工） | §9 条款 |
|---|---|---|---|
| R1 | **只增不改**：已发布的编号不得改号、不得改语义；改口径只改条文，编号不动 | `semanticsDrift`：§二「旧号｜一句话」的语义指纹变化即红；改语义须 `--rebaseline D-xxx`（重写指纹 ＋ §七 追加「改义」行） | §9.7-1 |
| R2 | **退役不复用**：作废的编号进 §六 退役表，新号从「下一号」继续 | `retiredReuse`：§六 表内的号出现在任何定义点即红 | §9.7-2 |
| R3 | **禁前导零**：SD 三位、D 三位、L 两位、CASE 三位；不得写两位数的 SD 号，也不得在三位号前补零 | `zeroPad`：活动面出现两位数 `SD-` 号、或三位号带前导零即红 | §9.7-3 |
| R4 | **定义点判据**：定义点＝`content/04_web_design/**` 内的 ① 表格行 `\| SD-nnn \|` ② 标题 `### SD-nnn` ③ 粗体 `**SD-nnn…**`；其余出现一律算引用 | `undefined`：引用了无定义点的号即红；`duplicate`：定义点 >1 且 §二「双登记」列为「—」即红 | §9.6 |
| R5 | **摘要↔正文双登记须声明**：同一号允许「摘要表 ＋ 正文」两处，但必须在 §二「双登记」列写明，正文为准 | 同 R4 的 `duplicate` | §9.6 |
| R6 | **范围声明必须等于实测**：§一「现行区间」与「下一号」必须等于 §二 的最小 / 最大号与最大号 +1 | `rangeMismatch` / `nextFreeStale` | §9.6 |
| R7 | **新号由本表分配**：不得「看哪个号没用就拿来用」；先改 §一 下一号与 §七 流水，再写条文 | `assignmentGap`：§七 展开后的号集合 ≠ §二 号集合即红（多＝未登记分配，少＝流水缺行） | §9.7-4 |
| R8 | **历史文件不重写**：`.ctx/logs/**` 与 `archive/**` 保留旧号，由 §二「旧号」列解释 | `numbering-audit` 对这两处只登记、不判红 | §9.7 |

---

## 五、其他家族的下一个号

| 家族 | 现行最大 | 下一号 | 说明 |
|---|---|---|---|
| `CASE-DESIGN` | 047 | 048 | `content/04_web_design/design-system/CASES.md`；新增判例同批登记 `CASES_INDEX.md` |
| `CASE-INST` | 005 | 006 | `content/02_institution/CASES.md` |
| `CASE-DATA` | 001 | 002 | `design-system/CASES.md` 文末分区 |
| `CASE-AI` | 013 | 014 | `content/05_ai_coding/CASES.md` |
| `H` | 100 | 110 | 甲部十位一桶；桶内子号续写（H20 现行止于 H20.6，下一子号 H20.7） |
| `D` | 963 | 964 | 本批落 `D-963` 后顺延；跨月不断号 |
| `B` | 批次内序号 | 随批次 | `H50.1`：闭环即删行，号不复用 |
| `L` | 随上线项 | 随上线项 | 定义只在 `EA §四`；其他文件只引用 |

---

## 六、退役号（不复用；由 `retiredReuse` 守）

> 作废号进本表并写承接号。表内为空＝当前没有退役号。旧号（1…70）**不是退役号**，是「已换号」——它们的新号见 §二「旧号」列，历史文件按 §四 R8 保留旧写法。

| 号 | 退役批次 | 原因 | 承接号 |
|---|---|---|---|
| — | — | 暂无 | — |

---

## 七、分配流水（谁在哪个批次发了哪个号）

> 机器核对：本表「号」列展开（支持 `SD-101…SD-115` 区间与单号）后的集合，必须**逐号等于** §二 清单。新增号未入流水＝`assignmentGap`；流水有号但清单没有＝同样红。

| 批次 | 日期 | 号（区间或单号） | 动作 | D |
|---|---|---|---|---|
| 639 | 2026-11-26 | SD-101…SD-115 | 迁移立号 | D-938 |
| 639 | 2026-11-26 | SD-201…SD-205 | 迁移立号 | D-938 |
| 639 | 2026-11-26 | SD-301…SD-317 | 迁移立号 | D-938 |
| 639 | 2026-11-26 | SD-401…SD-413 | 迁移立号 | D-938 |
| 639 | 2026-11-26 | SD-501…SD-515 | 迁移立号 | D-938 |
| 639 | 2026-11-26 | SD-601…SD-605 | 迁移立号 | D-938 |
| 640 | 2026-11-26 | 全部 70 条 | 建立基线 | D-939 |
| 699 | 2026-12-05 | SD-606 | 立号 | D-953 |
| 640 | 2026-12-05 | 全部 71 条 | 改义重基线 | D-953 |
| 706 | 2026-12-06 | SD-607 | 立号 | D-958 |
| 640 | 2026-12-06 | 全部 72 条 | 改义重基线 | D-958 |

---

## 八、边界（本表不假装覆盖什么）

1. **不判语义冲突**：同一编号在两处写了两套判据时，机检只报「重复定义」，对错由人裁。
2. **不判历史日志**：`.ctx/logs/**`、`archive/**` 的旧号是当时事实，只登记不判红（`H26.1`）。
3. **不判测试内局部编号**：见 §一 末两行。
4. **不判 `B-` / `L-` 的分配**：台账自管；机检只核「被引用的号在台账里有定义行」这一层不做，避免把台账结构焊进脚本。

<!-- retired-ids: 无 -->
