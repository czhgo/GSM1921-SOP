---
title: "2026年11月决策日志"
type: decision_log
role: "[工程师]+[AI]"
last_updated: "2026-12-19"
status: active
related_files: [CLAUDE.md, .ctx/logs/2026-11-DECISION_LOG.md, .ctx/logs/2026-10-DECISION_LOG.md, content/04_web_design/design-system/DS_01_COLOR_AND_THEME.md, content/04_web_design/design-system/DS_03_COMPONENTS.md, content/04_web_design/design-system/DS_04_INTERACTION_AND_RESPONSIVE.md]
---

# 2026年11月决策日志

> 本文件记录 2026 年 11 月所有非显而易见的决策。每条决策包含背景/选项/决定/理由/影响范围/一改具改检查。
> **来源（2026-11-01 批次 524 换月）**：自 2026-10 文件续编，`D-827` 起记于本文件；每条只写「评议 → 裁定 → 落点文件」一句，过程见 `.ctx/logs/2026-10-EXECUTION_LOG.md` 与 `git`。

> **条目编号起止**：本文件当前 **`D-827` … `D-967`，共 141 条**；下一条自 **`D-968`**。

## 本月目录（2026-11）

> **说明**：本表**只索引、不重复内容**（`主题` / `条目` / `日期` / `状态`）。条目正文见下方各 `## D-xxx` 节。

| 主题 | 条目 | 日期 | 状态 |
|---|---|---|---|
| 数据表表头去灰：两条 `th` 规则统一白底 ＋ 1px 下边框 | `D-827` | 2026-11-01 | 已落（批次 524） |
| 可点行状态：灰底不作 hover，改主题 10% 淡底 ＋ `::before` 左条 | `D-828` | 2026-11-01 | 已落（批次 524） |
| 嵌入视图去嵌套卡：`embedded` 形态不再渲染自身 `card` 与卡头 | `D-829` | 2026-11-01 | 已落（批次 524） |
| 语义标签：`section` 必有可访问名称且不得嵌套 | `D-830` | 2026-11-01 | 已落（批次 524） |
| 只读文案由 `view-capability.js` 派生，未登记 kind 恒只读 | `D-831` | 2026-11-01 | 已落（批次 524） |
| 功能色分工：指标 / 状态用功能色，动作 / 导航 / 选中态用主题色 | `D-832` | 2026-11-01 | 已落（批次 524） |
| 输入控件单一源：只经 `forms.js`，裸输入存量只减不增 | `D-833` | 2026-11-01 | 已落（批次 524） |
| 搜索框收窄：`.lf-kw` 独占一行 ≤320px，≤640px 满宽 | `D-834` | 2026-11-01 | 已落（批次 524） |
| 关键词自动补全只用原生 `<datalist>`，不引第三方库 | `D-835` | 2026-11-01 | 已落（批次 524） |
| 待办跳转单一源：`todo-actions.js` ＋ `workspace-nav.js` | `D-836` | 2026-11-01 | 已落（批次 524） |
| 页签覆盖口径：旧 67 台账退役，改用 45 catalog（W1–W5） | `D-837` | 2026-11-02 | 已落（批次 526） |
| F1 口径：以 `TAB_BLOCK_BASELINE` 登记为准，DOM measured 只复核 | `D-838` | 2026-11-02 | 已落（批次 526） |
| 破坏性 CRUD 不在共享库真删，只做软回滚 / 静态门 | `D-839` | 2026-11-02 | 已落（批次 526） |
| `requireAuth` 通用写口按已知系统性风险记 exception | `D-840` | 2026-11-02 | 已落（批次 526） |
| 六维重评：测试与发布质量 78→80，其余维持 | `D-841` | 2026-11-02 | 已落（批次 526） |
| 审计简并：audit 只做报告层；四口径唯一表（F2 行数 / F4 H2 恰 1 / F7 hasPager / C1 requireAuth 例外） | `D-842` | 2026-11-02 | 已落（批次 527） |
| M1–M3 落地；4 个双列表页签登记「独立对象池」例外 | `D-843` | 2026-11-02 | 已落（批次 527） |
| 数据契约：47 表单一源 + fixtures；parity 值对照 26 表、结构 41 表 | `D-844` | 2026-11-02 | 已落（批次 527） |
| 换轨：export/import/preflight + 迁移前备份 + 拒绝降级；副本演练 48 表 542 行一致 | `D-845` | 2026-11-02 | 已落（批次 527） |
| 六维重评：运行部署 62→68（换轨闭环证据），其余维持 | `D-846` | 2026-11-02 | 已落（批次 527） |
| 写权限单一源：权限矩阵 141 行，C1 改矩阵判定 + 高风险抽样 | `D-847` | 2026-11-03 | 已落（上线专项） |
| 会话 3 小时过期；review / production 两档固化，review 独立库 | `D-848` | 2026-11-03 | 已落（上线专项） |
| 多支部同实例设计：Phase 1–2 完成前不得打开 ALLOW_MULTI_BRANCH | `D-849` | 2026-11-03 | 设计已出（未实现） |
| 上线残项单一台账 L-01…L-21；launch-blocker 6 条已关 / 1 条降级 | `D-850` | 2026-11-03 | 已落（上线专项） |
| 六维重评：安全 52→66 · 测试 80→83 · 架构 74→76 · 部署 68→73 · 数据 78→79；三成本维持 68 | `D-851` | 2026-11-03 | 已落（上线专项） |
| `.ctx` 三层：active 投影 + reference + provenance；规则进 content，ACTIVE_RULINGS 只留索引 | `D-852` | 2026-11-03 | 已落（批次 529） |
| CLAUDE 宪法化：规则写正文、历史进 logs、细则进 content；乙部只留 ≤12 行真任务 | `D-853` | 2026-11-03 | 已落（批次 530） |
| 丙部四项：旧 token 失效 / 成功色档已存在 / SD 留 CASES / 低密度卡先收拢 | `D-854` | 2026-11-03 | 已落（批次 531） |
| 乙部余项合并批：最小 Plan B + 全量对账 + 9 条 e2e + 长期棘轮 | `D-855` | 2026-11-04 | 已落（批次 533） |
| 界面信号统一：删左条 / 焦点单环不回潮 / 颜色单一权威 / 7 类待办服务端化 | `D-856` | 2026-11-04 | 已落（批次 534） |
| CLAUDE 三层恢复 / 通知受众 fail-closed / SD-60 行动行 | `D-857` | 2026-11-07 | 已落（批次 535） |
| V-11 裁定：党委内容域 + 公共门厅 + 支部幂等采用 | `D-858` | 2026-11-08 | 已落（批次 536） |
| 测试瘦身：结果优先、守卫按需（四层 daily / guards / precommit / weekly） | `D-859` | 2026-11-08 | 已落（批次 537） |
| 测试瘦身二阶段 + 安全 / 体验 / 部署梯度：六维 80/78/74/85/77/74 | `D-860` | 2026-11-08 | 已落（批次 538） |
| 六维批判性修正：业务 80→79 · 安全 78→77 · 体验 74→72 · 测试 85→83（架构 77 / 部署 74 维持） | `D-861` | 2026-11-09 | 已落（批次 539） |
| 批次 539 终评：待办计算化 + 分工页美学 + R2/IA + 部署 6/6；六维 80/77/77/83/77/76 | `D-862` | 2026-11-09 | 已落（批次 539） |
| 批次 540 前端交互契约与议程 / 表格 / 详情重设计；六维 81/77/78/84/78/76 | `D-863` | 2026-11-10 | 已落（批次 540） |
| 批次 541 全仓漏网之鱼审计与 P2 统一清理；P2 台账 31 条五类分拣 · 六维 82/79/79/84/79/76 | `D-864` | 2026-11-10 | 已落（批次 541） |
| 六维评分保守回调：81/78/78/83/78/76（三层关系与对象模型口径未统一、CI 未跑、P2 漂移） | `D-865` | 2026-11-11 | 已落（只改台账） |
| 产品对象模型/组长权限/上会广播/URL 形态：党小组→活动/专班→工作组（无指导支委）· 组长组内全权+支部提案 · 统一上会事项+回执 · 去后缀+兼容 | `D-866` | 2026-11-11 | 已裁（待实现） |
| 三项子裁定（支部级专班存在 / 决议受众含受影响人 / 组长提案全体支委可见）＋ URL B 实施（pageHref 单源＋运行时归一） | `D-867` | 2026-11-11 | 已落（URL）；子裁定待实现 |
| 对象模型落地：活动/专班并列、工作组执行载体、专班补承办方、专班不产生考勤 | `D-868` | 2026-11-11 | 已落（批次 545） |
| 支委提案：统一上会事项、状态机、回执、议程接入 | `D-869` | 2026-11-11 | 已落（批次 546） |
| 三台专项探查 P0 收口：提案↔议程单一事实 / 支委会写门 / 报表读口 / 宣传台只读 / 组长读门 / harness 补漏 | `D-870` | 2026-11-12 | 已落（批次 547） |
| 547 边界闭环：专班折叠区真机流 / 消息页 import / issue-unread 清角标 | `D-871` | 2026-11-13 | 已落（批次 548） |
| L-16 表决名单采「建会冻结快照」 | `D-872` | 2026-11-13 | 已落（批次 550） |
| L-22 / B-541-1 三处 IA 块数按 DOM 实测重基线 | `D-873` | 2026-11-13 | 已复核（D-874：探针误报，基线不改） |
| D-873 复核：三处块数 10/14/9 为探针误报，改探针计块口径、基线不改 | `D-874` | 2026-11-14 | 已落（批次 550） |
| 提交 / 分支 / 台账三项纪律：单批 1–3 commit、日志不落 hash；达标后合并回 main；乙部 ≥80 门槛 | `D-875` | 2026-11-14 | 已落（批次 551） |
| 删活动保留报名 / 表决留痕行 + 活动快照 | `D-876` | 2026-11-15 | 已落（批次 552） |
| 六维按行业基线严格重评：76 / 68 / 72 / 70 / 72 / 65，均 <80 ⇒ 不合并 | `D-877` | 2026-11-15 | 已落（批次 553） |
| 六维补齐后重评：78 / 78 / 78 / 74 / 76 / 74，仍 <80 ⇒ 继续不合并；四条硬缺口列出 | `D-878` | 2026-11-15 | 已落（批次 559） |
| 壳层全局 44px＋13px；八条数字口径；三处越权；列表 2000＋水合不截断；六维 79/79/80/75/77/74 仍不合并 | `D-879` | 2026-11-16 | 已落（批次 561） |
| 字段错配五项＋契约以实现为准＋XSS/上报校验＋写路径 updatedAt＋全资源 If-Match＋help 全量对齐；六维 81/80/81/76/78/74 仍不合并 | `D-880` | 2026-11-17 | 已落（批次 562–564） |
| 审计 P0 清零（驱动补 If-Match＋守卫）＋ B-552 四项（含 v18 报名唯一索引）＋ 全栈专项修复；六维 82/80/82/76/79/74 仍不合并 | `D-881` | 2026-11-18 | 已落（批次 565–567） |
| 丙部四项裁定落盘：多支部转架构隔离审计（四条 P0 框架缺口）、生产与换轨只走个人密码、例外归甲、性能取乙 | `D-882` | 2026-11-19 | 已落（批次 568） |
| 六维保守重校 80/78/79/73/76/71（六维均 <80）＋ 历史值隔离 `H26.5` ＋ active / reference 台账清理 | `D-883` | 2026-11-19 | 已落（批次 568） |
| 一次清仓：硬冲突 4＋软冲突 9 清零、G1/G2 守卫、spec 噪声 525→0、历史提交基线、`H10.8` / 先裁后清 / CASE-AI-010 | `D-884` | 2026-11-19 | 已落（批次 572） |
| 待裁清零：12 条口径裁定（收敛门 / 提交基线 / B-14/17/18/25/27/31/33/44 / F-4 / F-5⑥ / B-541-8 / H-16） | `D-885` | 2026-11-19 | 已落（批次 573） |
| 制度草案按主体派生待办 ＋ 改派换人；组织者分配的工作进「我的任务」；组长台承载面复核为已落地；种子补 `executor` | `D-886` | 2026-11-19 | 已落（批次 574） |
| 发展对象服务端硬门（无决议 422）＋ 一年考察期可配置；E4 扩到独立页；名册写口前置校验；issues 补 `domain`；L-13 两条复核关闭 | `D-887` | 2026-11-19 | 已落（批次 575） |
| 多支部键级隔离：schema v19（集合版本复合主键 / `sessions.branch_id` / `attachments.branch_id`）＋ 会话固化支部 ＋ 版本按支部读写 | `D-888` | 2026-11-19 | 已落（批次 576） |
| 公共门厅支部维度（`?branchId=` 可选，缺省不变）＋ v19 列说明；`B-568-1` 四条 P0 全清并出表 | `D-889` | 2026-11-19 | 已落（批次 577） |
| sample-diff 8.1–8.5 收口：六条样本支书全取保留 ＋ 四条可布尔化口径入判例；本批无代码、六维不加分 | `D-890` | 2026-11-19 | 已落（批次 578） |
| 副支书操作权三档参数（full/standard/custom × 四类动作）；主责仍在支书，参数只决定能否代操作 | `D-891` | 2026-11-20 | 已落（批次 579） |
| 全仓历史目标对账：作废 12 项、重规划 6 项、单项证据门；跨平台脚本包装 | `D-892` | 2026-11-20 | 已落（批次 580） |
| 前端美学 P0+P1+P2 一次收口：卡厚度 16/12、卡头 600、状态色令牌、越档与灰底卡 | `D-893` | 2026-11-20 | 已落（批次 581） |
| 评分即资产（H80 第 6 条）＋ 合并门槛两段（本机门 / 外部门）＋ EA 评价资产索引 | `D-894` | 2026-11-20 | 已落（批次 584） |
| 六维复核维持 80/78/79/73/76/71；审计 P2 归零、guards 121/873 | `D-895` | 2026-11-20 | 已落（批次 585） |
| 卡头单源收口：70 处迁移 `renderCardHeader` ＋ `variant:'panel'`；手写卡头 H3 归零 | `D-896` | 2026-11-20 | 已落（批次 586） |
| 前端存量清零：调色板状态色 / 假徽章 / 越档 h-8；三道守卫（调色板 / 徽章单源 / h-8） | `D-897` | 2026-11-21 | 已落（批次 587） |
| B-522-1：数字卡按内容收窄；日历网格登记特例；今天/归档空态补最近动态与下一步 | `D-898` | 2026-11-21 | 已落（批次 588） |
| B-500-7b-2：兜底 instrument ＋ 7 类对账守卫；commit body 强制「资产命中」机检 | `D-899` | 2026-11-21 | 已落（批次 589） |
| 前端一致性收口：两条表单 SD（SD-66/67）＋ 错误态可操作化 ＋ 行高压准 | `D-900` | 2026-11-21 | 已落（批次 590） |
| 清账门 H50.3 ＋ `open-items-guard`；外部门单列 EA §四；旧计划归档；service:ensure | `D-901` | 2026-11-21 | 已落（批次 591） |
| 前端 lens 清账：16 条按规则修、1 条冻结、3 条不成立；表态单一写口（服务端待裁） | `D-902` | 2026-11-21 | 已落（批次 592） |
| 工作树复原（4 文件回 HEAD）＋ BOM 唯一性守卫；存量 10 文件 BOM 归一 | `D-903` | 2026-11-21 | 已落（批次 593） |
| `.trae` 宣称对账：24 计划 ＋ 18 spec 逐条判定；归档件未勾项须逐行 `concluded` | `D-904` | 2026-11-21 | 已落（批次 594） |
| evidence 准入（H26.3a）：只留被引用读数；99.1MB→114KB；外部门补 M-01 | `D-905` | 2026-11-21 | 已落（批次 595） |
| 表态上服务端：按人存、只本人可撤、匿名单向隐藏；矩阵 163 | `D-906` | 2026-11-22 | 已落（批次 596） |
| `.ctx` 瘦身：同一事实只出现一次；ACTIVE_CONTEXT §2 收到 12 条、EA 91→44KB、TIMESTAMPS 备注迁日志 | `D-907` | 2026-11-22 | 已落（批次 597） |
| `.trae` 收尾：归档件逐行结论；分享包删除；过程件清零；终验 P0/P1/P2=0 | `D-908` | 2026-11-22 | 已落（批次 598） |
| `.trae` 清零：documents 25 ＋ specs 18 删除；守卫改「若存在则查」 | `D-909` | 2026-11-22 | 已落（批次 599） |
| 守卫三层收敛：probe:stage ＋ 52 源件并 5 件；预算软告警 | `D-910` | 2026-11-22 | 已落（批次 600） |
| help 外抽尝试后撤回（守卫写死扫描面）；content 去重经核查不做删改 | `D-911` | 2026-11-22 | 已落（批次 601） |
| backlog 复核：`B-541-10` 作废、其余保持触发；`C-5` 存量 1709 继续在办 | `D-912` | 2026-11-22 | 已落（批次 602） |
| 顶栏控件梯：六成员桌面 36 / 移动 44，判例＋特例；六维重评 77/75/74/69/73/67 | `D-913` | 2026-11-22 | 已落（批次 603） |
| C-5 撤销（text-xs 是说明句合法档）；棘轮改人话；四项改进项收口＋外部准则探查 | `D-914` | 2026-11-23 | 已落（批次 604） |
| D2 处置 46/46（5 规则＋41 条 countSkip）、C2 37 pass；`W7` 机检 | `D-915` | 2026-11-23 | 已落（批次 605） |
| 乙部允许清空：`open-items-guard ②` 由 rows ≥ 1 改为「表头必须在」 | `D-916` | 2026-11-23 | 已落（批次 606） |
| 提交文字收口：只改写 6 条格式异常标题，其余历史保持原样 | `D-917` | 2026-11-23 | 已落（批次 608） |
| 六维严格重评 78/77/75/70/72/70；测试维按 full 实测扣分 | `D-918` | 2026-11-24 | 已落（批次 613） |
| P-6：不做画布，块配置改「序号 ＋ 启停 ＋ ▲▼」逐行卡；全支部统一、停块不联动派生 | `D-919` | 2026-11-24 | **已撤销（`D-921`）** |
| P-5：上报表单热区从 40×40 summary 上移到卡头 CTA；不做统计合卡 | `D-920` | 2026-11-24 | **已撤销（`D-921`）** |
| 三处 UI 全部回滚；UI 改动须支书逐项书面指令 ＋ 原则/规则/判例依据，禁止以修测试为由改产品 | `D-921` | 2026-11-24 | 已落（批次 619） |
| 文档不按行号绑定代码：三件取证文档可指代码（文件＋括注符号），其余 md 由 R6 守卫 | `D-922` | 2026-11-24 | 已落（批次 621） |
| 门禁改 precommit、full 限次；批次号单调与续/更正相邻；UI 授权门与文档白名单入宪法 | `D-923` | 2026-11-24 | 已落（批次 622） |
| P-7 选 ①：恢复深链展开日历卡（calendarCardShouldOpen ＋ _pinnedOpen）；P-5/P-6 仍回滚 | `D-924` | 2026-11-24 | 已落（批次 623） |
| 主色按场域分色（登录 / 党委 / 支部治理四台党建红）；指标卡改回等分等高、行高 1.25 | `D-925` | 2026-11-25 | 已落（批次 627） |
| 括注准入：字段状态 / 只读标记不得进括注；机械清零 128 处 | `D-926` | 2026-11-25 | 已落（批次 628） |
| 按钮组三层算法；党小组右栏一次一段、左栏两行 | `D-927` | 2026-11-25 | 已落（批次 629） |
| mock 时效：补 4 场 11 月已完活动；草稿不进「今日会议」 | `D-928` | 2026-11-25 | 已落（批次 630） |
| 死代码分两类：`?dev` 收主机名门、六项开关登记、死代码清点入口 | `D-929` | 2026-11-25 | 已落（批次 631） |
| 判例转规范须给数值判据 ＋ 机检或人工核；38 条人工核登记 `B-632-1` | `D-930` | 2026-11-25 | 已落（批次 632） |
| 死代码第一类：入口可达性审计为准，删 7 个不可达模块；服务端 import 也算入口种子 | `D-931` | 2026-11-25 | 已落（批次 635） |
| 上报党委：卡头可见 CTA（发起上报）＋ 三项统计与列表同卡 | `D-932` | 2026-11-25 | 已落（批次 637） |
| 块配置面由 chip 堆叠改表格式（行＝块，列＝块名/归属/启用/顺序） | `D-933` | 2026-11-25 | 已落（批次 637） |
| mock 滚动窗口：只平移派生窗口（演示态窗口末日为「今天」），种子与守卫不动 | `D-934` | 2026-11-25 | 已落（批次 637） |
| 提交／推送纪律：不主动 push；一次指令一条 commit；批次粒度判据与「指令」行机检 | `D-935` | 2026-11-25 | 已落（批次 637） |
| 表单外壳收口：6 处单字段提示迁 openFormModal；登记流入分三组；成员档案两步 | `D-936` | 2026-11-25 | 已落（批次 638） |
| 活动详情：报名跟随按钮＋参与区只留真实名单＋成员与分工归管理；会议页四块、纪要入议程项 | `D-937` | 2026-11-25 | 已落（批次 638） |
| 编号体系：SD 按域重排六段（1xx–6xx）＋ 独立注册表 ＋ 六类机检守卫 | `D-938` | 2026-11-26 | 已落（批次 639） |
| 编号规则母本收敛到 `OPERATIONS_GUIDE §9.6/§9.7`；SSOT 复述准则＝「有对账 ∧ 已登记」，建登记表＋S23 | `D-939` | 2026-11-26 | 已落（批次 640） |
| 日期口径改 `fmtLocalDate`；向导 3 表「删死类 ＋ 棘轮记 3」；判例守卫改「AI 逐条核对」 | `D-940` | 2026-11-26 | 已落（批次 641） |
| 判例复核更正 3 条＋机检只定位原则入库；测试预算按静态口径校准；根 README 改产品 README | `D-941` | 2026-11-26 | 已落（批次 642） |
| 结构三 lens 审查定稿：目标树 ADR（S1–S4）＋ 人工核项对话内呈现规则（CASE-AI-013） | `D-942` | 2026-11-26 | 已落（批次 643） |
| 三条在册人工核由 AI 逐条核完并闭环；口径定为「能核的 AI 核，核不了的直接问支书」 | `D-943` | 2026-11-28 | 已落（批次 644） |
| 部署模板契约改为仓库自带静态机检（不引 systemd/nginx 环境依赖）；unit 唯一权威＝install.sh 内联段 | `D-944` | 2026-11-28 | 已落（批次 647） |
| 安全加固：登录失败限流（8 次/5 分钟）＋ 安全响应头（nosniff/SAMEORIGIN/Referrer-Policy，不设 CSP）＋ 请求体 413 与生产禁演示回退入 daily 断言 | `D-945` | 2026-11-29 | 已落（批次 650） |
| 全局收口：`server/routes` ≤6k 执行（纯模块下沉）＋ P-10 授权修复 ＋ 完成边界＝AI 侧完成、外部门挂账 | `D-946` | 2026-12-02 | 已落（批次 685–693） |
| 批次合并：同类项必须合并；文件数不再是拆分理由；未推送跨层可用 `续`（同批最多 2 条）；验证预算按 smoke / changed / daily 分层 | `D-947` | 2026-12-02 | 已落（批次 694） |
| 写门矩阵 evidence 由 `#L行号` 改为 `::符号` 锚；守卫行号引用必须为 0 | `D-948` | 2026-12-02 | 已落（批次 694 续） |
| 五个 `.todo` 页签列表与详情合并为一张主从卡（5 块 → 4 块）；补详情区可访问名称 | `D-949` | 2026-12-02 | 已落（批次 694 续） |
| About 不删除、整件隔离：迁 `archive/about/`，系统引用 / 守卫 / 页数全部脱钩 | `D-950` | 2026-12-03 | 已落（批次 695） |
| 活动发布假失败：语义写链路暂停防抖排程、收口一次冲刷，成功后不得再弹「已被他人更新」 | `D-951` | 2026-12-03 | 已落（批次 697） |
| 考察代录：保留「对象须在工作组」写门，例外弹窗改文案指路「先登记工作分工」 | `D-952` | 2026-12-03 | 已落（批次 697） |
| P-12 移动端登录主操作 ≤480 抬 44（页签已 44 不动）；L-13 #7/#8 收口；#9 行内任命与守卫冲突登记 `P-13` | `D-953` | 2026-12-05 | 已落（批次 699） |
| 党委支部目录做操作台：运行中支部可行内任命支书；改名 / 状态 / 名册导入仍在支部设置页 | `D-954` | 2026-12-05 | 已落（批次 700） |
| 工作概况六台各用独立版式（共享原子）；支书/副支书任务流纳入下位委员与组长只读待办；#2 由 7 块降 5 块，支书先行 | `D-955` | 2026-12-05 | 已落（批次 701，其余五台 702–704） |
| 工作台信息盘点先行；主卡统一「待办 / 动态」；主从双栏仅六台概况；演示档日历按演示今天派生 | `D-956` | 2026-12-06 | 已落（批次 704） |
| Q6 改为禁止任意 12/13px 字号（必须落命名档）；浅底保留待专项 | `D-957` | 2026-12-06 | 已落（批次 704 续） |
| 视觉评审先修缓存根因（review no-store）；今日页过期口径、筛选条填满、文字动作命中区、SD-607 全局布局基线 | `D-958` | 2026-12-06 | 已落（批次 706） |
| 便携版：根目录 `启动.exe`（SEA）＋ 版本目录 / `current`；数据 `data/prod|review` 隔离；保留期与升级回滚 | `D-959` | 2026-12-06 | 已落（批次 707） |
| 目录简并：`archive/` 收非日志归档；`.ctx/logs/archive` 不搬；历史日志合并碎片 / 拍平 specs | `D-960` | 2026-12-07 | 已落（批次 708） |
| 文件治理阶段 1：README 角色与命名、成员指南移 docs、CHANGELOG 复位、migrations 并入 data | `D-961` | 2026-12-13 | 已落（批次 709） |
| 文件治理阶段 2：`server/scripts` 按用途分 test / ops / data / audit 四组 | `D-962` | 2026-12-13 | 已落（批次 710） |
| 文件治理阶段 2：`docs/src/config` 并入 `core/config`，deploy.js 随迁 | `D-963` | 2026-12-13 | 已落（批次 711） |
| 文件治理阶段 3：内容层实质重复审计，无文档需要合并；README-server 维持冻结 | `D-964` | 2026-12-13 | 已落（批次 712） |
| 测试与门禁产物治理：runner 注入临时 UPLOAD_DIR，测试不写仓库上传目录 | `D-965` | 2026-12-18 | 已落（批次 713） |
| 治理收尾：丢弃 pre-709 stash；B-708-1 / B-708-2 结案；active 投影刷新 | `D-966` | 2026-12-19 | 已落（批次 714） |
| 推送门禁：precommit / full 红项修复（考勤冻结 getAdapter / 周报挂载 / 远端探测 403）＋ 陈旧断言改准；授权推送 | `D-967` | 2026-12-19 | 已落（批次 715） |

## D-955 2026-12-05 — 工作概况分角色：六台独立版式、支书纳入下位待办、支书先行落地

> **评议 → 裁定 → 落点**：批次 701 按支书产品向 grill 的三项回答裁定工作概况改造口径。
> - **裁定**：① 六台采用**每台独立版式**，做法＝独立组合、共享原子（结论带 / 任务流 / 信息流 / 条线表 / 已处理仍是共享出口，不复制六套 DOM）；② 支书 / 副支书的任务流包含**本人 ＋ 下位（组织 / 宣传 / 纪检 / 党小组组长）待办**，下位行只读督办、不复制写动作，也不抬高结论带「待办」数；③ #2 `secretary.overview` 由 7 块降为 5 块（周期归档并入任务流、知情查看并入信息流）；④ #10 `disc.attendance` 6 / `disc.inspection` 5 **保留例外**。
> - **授权出处（H40.4 三件）**：① 支书 AskUserQuestion 选「③ 每台独立版式」、答「看自己和下位的其他委员乃至于党小组组长的待办」、明确「功能 / 美学有自信时允许特例尝试」；② 规则指针 `H10.1` 最小三成本、`DS_06`、`TAB_BLOCK_BASELINE`、`D-921`；③ 本条 `D-955`。
> - **未选**：① 六台共用同一骨架只换数据（身份差异表达不足）；② 支书只看本人待办（督办面缺失）；③ 为压到 ≤4 强拆纪检考勤 / 考察（把不同心智塞进同卡）。
> - **影响**：`work-overview.js` 拆出 `work-overview-config.js`（角色配置 / 指标色）与 `work-overview-secretary.js`（支书任务流＋信息流）；`TAB_BLOCK_BASELINE` `secretary.overview` 7 → 5；L-13 #1 / #2 闭环。其余五台按计划 702–704 分批。
> - **读数**：`work-overview-layers` 10/10；`test:changed --since HEAD` **671 绿 172.4s**；`test:daily` **270 绿 124.0s**；真机 `workspace/secretary.html?tab=overview` 出现「任务流 / 信息流」＋ 组织 / 宣传 / 纪检 / 党小组组长四胶囊，控制台 0 error（仅 Tailwind CDN 警告）。
> - **落点**：`docs/src/components/governance/views/work-overview-config.js`、`work-overview-secretary.js`、`work-overview.js`；`docs/src/entries/tabs/secretary/overview-tab.js`；`server/test/work-overview-layers.test.mjs`、`style-baseline.mjs`、`copy-screen-guard.test.mjs`、`color-ratchet-guard.test.mjs`、`component-ratchet-guard.test.mjs`、`workbench-revision-contract.test.mjs`；IA 台账 #1 / #2。

## D-954 2026-12-05 — 党委支部目录做操作台：行内任命支书，改名 / 状态 / 名册导入不前置

> **评议 → 裁定 → 落点**：P-13 在批次 699 因守卫 `party-branch-directory-context`「目录只创建和选择」回滚并待裁。支书 2026-12-05 经产品向追问选 **②「目录做操作台，行内任命」**。
> - **裁定**：党委「支部管理」目录行内提供「任命」入口（运行中支部）；写链只复用 `appointSecretary`，不复制第二套；改名 / 状态 / 名册导入仍只在 `branch-config.html` 的所选支部上下文。
> - **授权出处（H40.4 三件）**：① 支书 AskUserQuestion ② 原话；② 规则指针 `H40.4` ＋ 守卫 `party-branch-directory-context`（本批改口径：允许 `appointSecretary` / `branch-appoint`，仍禁 `renameBranch|setBranchActive|branch-rename|branch-status-toggle|branch-roster-file`）；③ 本条 `D-954`。
> - **未选**：① 任命只在设置页（目录保持纯目录）；③ 目录只给深链、不给写入。
> - **影响**：目录与设置页的写入口边界从「单一维护页」改为「任命可前置、其余维护仍在设置页」；成员选择器只出现在任命浮窗，目录表不新增个人明细列。
> - **读数**：`party-branch-directory-context` / `validation-site-coverage` / `workbench-revision-contract` / `component-ratchet` / `copy-guard` / `style-ratchet` 全绿（288 断言）；真机读数见 `.ctx/evidence/2026-12-05/p13-branch-appoint-inline.md`。
> - **落点**：`docs/src/entries/tabs/party-committee/branches-tab.js`；`server/test/party-branch-directory-context.test.mjs`；`server/test/form-loop-registry.mjs`（`pc-branch-appoint-inline`）；IA 台账 #9；`CLAUDE.md` 丙部删 `P-13`。

## D-953 2026-12-05 — P-12 手机档命中区＋ L-13 三条收口；行内任命与守卫冲突不自选

> **评议 → 裁定 → 落点**：支书 2026-12-05 经 AskUserQuestion 选 P-12 ①「仅移动端抬到 ≥44」，并提醒「注意之前的判例 / 特例」；同轮选 L-13 的 #8 / #7 / #9 三条。
> - **P-12 裁定**：只对 ≤480 手机档把登录流程主操作（统一身份认证 / 账号密码登录 / 支部确认刷新）与两个输入框抬到 44（`SD-606` / `CASE-DESIGN-047`）；桌面 36 / 输入 40 不变。
> - **判例核对**：组长台 `role="tab"` 实测 44×44，台账「22」是页签行外文字动作；按 `SD-113`「两档一致，不做只改移动端分叉」**不改页签**；移动端三任务仍按 2026-11-15 T9 的 ≤640 44 档。
> - **L-13 收口**：#8 组织台考察表覆盖活动＋专班；#7 专班复盘提交派生纪检待批注待办、处理完销待办，组织台按 `reviewStatus` 回显状态与批注并可重提；#6 / #11 经取证早已闭环，只改台账。
> - **未落地（H40.4 冲突）**：#9 行内任命与守卫 `workbench-revision-contract`「支部目录只创建和选择，任命 / 改名 / 状态维护统一在支部设置页」直接冲突；未按「修测试」改产品行为，也未改守卫，登记丙部 `P-13` 待支书裁定。
> - **未选**：P-12 ② 全局控件 44（改桌面密度）；P-12 ③ 维持现状改 M-01 口径；L-13 #1 首屏统计下沉（本轮未选）。
> - **读数**：375 / 390 登录页 <44 由 5 → 3（余跳过链接 / 开发勾选 / 返回主页文字链）；页签 6 枚均 44×44（`.ctx/evidence/2026-12-05/p12-mobile-touch.md`）；`test:changed` **80 文件全绿（201.0s）**、`test:daily` **270 全绿（116.2s）**、`numbering-audit` 0 条。
> - **落点**：`docs/src/styles.css`（文末 ≤480 登录段）；`org/inspection-tab.js`；`org/taskforce-tab-blocks.js`；`disc/review-tab.js`；`DS_03 §12.7`；`NUMBERING_REGISTRY`（SD-606）；`CASES.md` / `CASES_INDEX.md`；IA 台账；`CLAUDE.md` 丙部删 `P-12`、增 `P-13`。

## D-952 2026-12-03 — 考察代录例外承诺与写门不一致：只改文案指路

> **评议 → 裁定 → 落点**：批次 697 Gate A 真机发现，纪检「考察代录」提交被 403「考察对象不是该考察父工作组成员」拒绝，而例外弹窗承诺「点仍由我继续即可经办」，承诺与写门不一致。支书 2026-12-03 经 AskUserQuestion 选 ①。
> - **裁定**：保留写门（考察对象须已登记在该活动工作分工中）；`NUDGE_TEXTS['inspection-upload'].why` 增加前置说明「未登记时请先到活动详情 → 工作分工登记该同志，再回来代录」。
> - **未选**：② 支委层代录免工作组成员校验（放松「考察对象 ∈ 父工作组成员」口径）；③ 建活动自动写入应到名单为工作组成员（改变工作组成员语义：分工 → 参会）。
> - **读数**：服务端吐出新文案（抓取 `/src/components/ui/modal.js` 命中）；`test:changed --since HEAD` 159/159（19.9s）；`test:daily` 270 全绿（119.9s）。
> - **落点**：`docs/src/components/ui/modal.js`（`NUDGE_TEXTS` 单一源，仅 inspection 键）。

## D-951 2026-12-03 — 活动发布假失败：写链暂停防抖排程、收口一次冲刷

> **评议 → 裁定 → 落点**：Gate A 真机走查（支书 / 组织委员 / 纪检）发现：发布活动后服务端已 201 创建成功，界面却弹「已被他人更新，请刷新后重试」——成功提示被降级成失败，用户会重复创建。
> - **裁定**：`writeActivityWithSOP` 在「创建活动 → 实例化 SOP 任务」期间暂停快照防抖排程（`suspendSnapshotScheduling`），链路收口显式 `flushSnapshot()` 一次后再恢复（`try/finally`）并发系统通知；成功后不得再出现假 409。
> - **未选**：① 只把 409 从成功提示里吞掉（用户仍会看到「数据已被他人更新」且不清因）；② 把防抖间隔加长（只降低概率，不同步基线）。
> - **根因证据**：审查库 `snapshot_conflicts` 记录 `notices` / `activities` / `tasks` 三类冲突；服务端日志显示「POST /activities 201 → POST /snapshot 409 → 重试 200」。
> - **真机读数**：修复后发布第三次活动日志为「POST /activities 201 → POST /snapshot **200** → POST /system-notices 201 → POST /snapshot **200**」，无 409；活动与 9 条 SOP 任务均落库。
> - **落点**：`docs/src/data/data-adapter-sync.js`（暂停/恢复排程）、`docs/src/data/data-adapter.js`（再导出）、`docs/src/services/activity/decision-tree.js`（收口冲刷）。

## D-950 2026-12-03 — About 隔离：保留文件、与系统脱钩

> **评议 → 裁定 → 落点**：支书 2026-12-03 明确「about 不是删除，而是隔离出来，与整体系统脱钩」；此前 About 虽已撤路由，但仍被 `about-freeze` / `no-about-route` 两组守卫和 help / function-catalog / 文档指针绑在系统内。
> - **裁定**：`about.html` / `about.css` / `about-entry.js` / `ABOUT_PAGE_DESIGN.md` 整体迁至 `archive/about/`；删除导航 / help 页面清单 / `function-catalog` 关于卡 / PRODUCT_IA 附节 / ARCHITECTURE / DOC_MAP / README / SNAPSHOT 指针；删除 `about-freeze` 与 `no-about-route` 两组守卫及其基线。
> - **未选**：① 只撤链接、文件留在 docs（仍可直达，不算脱钩）；② 直接删除文件（支书明确要求保留）。
> - **读数**：页面数 26→25；`audit-tabs` 仍 P0/P1/P2 0；E6 存量 12→11；hex 基线 811→743；`test:changed` 872/872（1 skip E4）。
> - **落点**：`archive/about/`、`docs/help.html`、`docs/src/core/domain/function-catalog.js`、`server/test/{component-ratchet-guard,navigation-guard,color-ratchet-guard,style-ratchet-guard,module-load}.test.mjs`、`.ctx/SNAPSHOT.md`、`.ctx/TIMESTAMPS.md`。

## D-949 2026-12-02 — 待办五页签主从合卡：5 块 → 4 块

> **评议 → 裁定 → 落点**：`TAB_BLOCK_BASELINE` 有 14 个页签 >4 块，其中 5 个 `.todo` 页签同为「页头 ＋ 页顶折叠条 ＋ 列表 ＋ 详情 ＋ 反馈」5 块；支书 AskUserQuestion 选「体验：页签与 a11y」并批准本计划。
> - **裁定**：`todo-tab-shell.js` 的列表卡与详情卡合并为一张卡内的 2:1 主从两栏（窄屏上下堆叠）；保留 `data-ws-memo="todo-shell"`、`data-ws-todo-detail` 与全部事件绑定；详情区补 `role="region"` ＋ `aria-label="待办详情"`。
> - **未选**：① 合并页顶折叠条（会改五台共享壳的入口语义）；② 保持两卡只登记例外（体验分不再前进）。
> - **读数**：`TAB_BLOCK_BASELINE` 五条 5→4；`audit-tabs --all` **P0 0 / P1 0 / P2 0**，exception **44→34**，超 4 块页签 **14→9**；`component-ratchet`（含 A7）149/149。
> - **落点**：`docs/src/components/record/todo-tab-shell.js`、六个 `entries/tabs/*/todo-tab.js` 的 `?v=20261202a`、`server/test/style-baseline.mjs`、`server/test/component-ratchet-guard.test.mjs`、`.ctx/evidence/2026-12-03/tab-audit/summary.md`。

## D-948 2026-12-02 — 写门矩阵证据改符号锚：行号引用 35→0

> **评议 → 裁定 → 落点**：批次 687–692 每次下沉都要重定位 `write-policy-matrix` 的 `#L行号`（本轮又改 6 处）；行号取证把「实现移动」变成「矩阵必红」。
> - **裁定**：35 处 `文件#L行` / `文件:行号` 全部改 `文件::符号`（`registerWorkgroupRoutes` / `createMemberRouter` / `createMemberRow` / `createAuthRouter` / `createUploadsRouter` / `createBranchRosterRouter` / `createIaaaRouter` / `createCommitteeRouter` / `createReportRouter` / `createSystemNoticesRouter`）；守卫改为「行号引用必须 0、符号锚 ≥35 且真实存在」并保留反例自证。
> - **未选**：① 保留行号并自动改签（每批仍需维护）；② 只写文件路径不写符号（取证退化为文件名）。
> - **读数**：`write-policy-evidence-guard` ＋ `write-policy-matrix` **7/7**；矩阵条数 / 门名 / status / 路径零变化。
> - **落点**：`server/security/write-policy-matrix.mjs`、`server/test/write-policy-evidence-guard.test.mjs`。


## D-947 2026-12-02 — 批次合并与验证预算：同类项合并 ＋ 按需调用

> **评议 → 裁定 → 落点**：支书指出「批次颗粒度太细，批次次数急速膨胀；把住 harness 规则，适度合并同类项；测试效率太低、唤醒频次太高，无法按需调用」。实测：665–693 共 29 批，`server/routes` ≤6k 一个目标拆 6 批；daily 136s、guards 248s、module-load E4 55s；`test:changed` 对任一 `server/**` 改动回落全量 daily。
> - **批次合并**：同一验收读数 / 同一 `D` / 同一目录族必须合并为一条 commit；**文件数不再是拆分理由**（软上限 60）；拆分只允许「已推送补救 / 未推送跨层且需独立回滚（`续`，同批最多 2 条）/ 独立发布点」；未命中一律 `amend`。
> - **验证预算**：编辑循环＝`test:smoke` ＋ `test:changed --since <ref>`；批次收尾＝daily ＋ changed；全量 guards 只在 precommit / 推送前；`module-load` 编辑可 `MODULE_LOAD_SKIP_E4=1`（门禁禁止）。
> - **机检**：`check-batch-commits.mjs` 对「相邻两条 `指令：` 完全相同且未标续」判红。
> - **未选**：① 保持按文件拆批（批次号继续膨胀）；② 取消 `test:guards` 层（会丢静态判据）；③ 把所有测试压进 daily（墙钟与 flake 风险更高）。
> - **落点**：`CLAUDE.md H20.3/H20.6/H25`、`server/scripts/check-batch-commits.mjs`、`server/scripts/run-smoke.mjs`、`server/scripts/run-changed.mjs`、`server/scripts/run-coverage.mjs`、`server/test/module-load.test.mjs`、`content/05_ai_coding/CONTEXT_MANAGEMENT.md`、`.ctx/evidence/2026-12-02/coverage.txt`。

## D-946 2026-12-02 — 全局收口裁定：routes ≤6k 执行 ＋ P-10 授权 ＋ 完成边界

> **评议 → 裁定 → 落点**：支书令「快速做全局检查，什么工作已经做了、什么工作还没有做；尚未做的在 2 个轮次内全部完成，必须完成了才能收尾」。全局实测：S1–S4 枚举 8/8、D2 规则 11 条、E6 已降到 12（批次 685）；但 `D-942` 目标态里的 `server/routes ≤6k` 从未验收（实测 11,525 行），P-10 待授权，外部门 5 项待支书。三轮问询后裁定：
> - **routes ≤6k：执行**——纯判定 / 门禁 / 存储模块下沉 `server/data` / `server/security` / `server/services`，路由只留薄装配；目标树 §3.2 路径同批改准并加机检（`module-load::E8`）。
> - **P-10：授权修复**——`taskforce-view.js` 两处 `statusText(t.status)` / `statusText(tf.status)` 改传对象，并补文案回归判据（`taskforce-history-copy`）。
> - **完成边界：AI 侧完成、外部门挂账**——完成＝本机门禁全绿 ＋ 结构数值目标（E6 ≤12、routes ≤6k）达成 ＋ 台账一致 ＋ commit 机检通过；外部门 5 项按 `EA §四` 继续挂账，不阻断收尾。
> **未选**：① 把 6k 视为已由 S3 验收（S3 只验了矩阵条数与语义端点，未验行数）；② 等外部门齐备再收尾（需支书真机与凭据，非 AI 可完成）。
> **落点**：`content/03_doc_system/STRUCTURE_TARGET.md §一/§3.2/§四/§八`、`server/data` / `server/security` / `server/services`、`server/test/module-load.test.mjs`（E8）、`docs/src/components/record/taskforce-view.js`、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ENGINEERING_ASSESSMENT.md §四`。

## D-945 2026-11-29 — 安全加固：登录失败限流 ＋ 安全响应头 ＋ 回归断言入 daily（批次 650）

> **评议 → 裁定 → 落点**：EA §2.2 残项只写「共享口令仅非生产回退」，而 README-server 明载「无 CORS / 无安全响应头」；登录口虽有口令校验但无失败限流。
> - **登录失败限流**：`server/routes/auth.js` 进程内 `(personId + IP)` 计数，窗口内失败达上限 ⇒ 429（带 `retryAfterMs`），登录成功即清零；只计「未知人员 / 口令错误」，停用账号（transferOut）与迁移别名失败不计；阈值 `LOGIN_RATE_MAX`（缺省 8）/ `LOGIN_RATE_WINDOW_MS`（缺省 5 分钟）可由 env 调。
> - **安全响应头**：新增 `server/security-headers.js`，挂三条**低风险**头（`X-Content-Type-Options: nosniff` / `X-Frame-Options: SAMEORIGIN` / `Referrer-Policy: strict-origin-when-cross-origin`）；**不设 CSP**（内联脚本与 CDN 字体收窄 CSP 会断加载链，风险大于收益，留待单独评估）。挂载点＝`server/app.js` 第 25 行原空行**就地替换**，保 README-server 取证行号零位移。
> - **回归断言入 daily**：`security-hardening` 增 4 条（限流 429 / 三头在位 / 请求体超 2MB 413 / 生产形态注入 `SEED_FALLBACK=false`）；`DAILY_TEST_BUDGET` 静态 263→267，`SSOT_REGISTRY` / `ACTIVE_CONTEXT` / `EA` / `server/README` 读数同批改准。
> - **未选**：① 收窄 CSP（会断页面）；② 分布式限流（当前单实例内存足够，多实例再评估）；③ 再收紧请求体上限（`/snapshot` 需 24MB，2MB JSON 已够业务）。
> - **读数**：`security-hardening` 15/15；`auth-password` / `auth` / `run-mode` / `session-ttl` / `doc-*` 97/97；`test:daily` **270 全绿 212.0s**（含 +4 断言）。
> - **落点**：`server/security-headers.js`、`server/app.js`、`server/routes/auth.js`、`server/test/security-hardening.test.mjs`、`server/test-tier-registry.mjs`、`content/03_doc_system/SSOT_REGISTRY.md`。
> - **重评（评分即资产）**：三条新增控制（限流 / 响应头 / 413 与禁回退断言）证据充分，安全维由 77 升至 **80**；共享口令回退属 85+ 门槛项不改，故止于 80。EA §一 / §2.2 / §5.2、ACTIVE_CONTEXT §1、TIMESTAMPS 同批改准。复评触发：新增写口 / 读口或限流阈值调整。

## D-944 2026-11-28 — 部署模板契约机检口径（批次 647）

> **评议 → 裁定 → 落点**：`STRUCTURE_TARGET §六` 原写「CI 跑 `systemd-analyze verify` ＋ `nginx -t`」。复核发现：GitHub Actions runner 不保证 systemd 运行为 init、nginx 需额外安装；且 `deploy/README:56` 的既有口径是「依赖 root / systemd / cron / 真机的，一律标注仅真机、不假跑」。
> - **裁定**：改为**仓库自带静态契约校验** `deploy/verify-templates.mjs`（22 项：unit 必填字段 / nginx 两条硬要求 / cron / logrotate / 备份定时器），并入 `verify-linux.sh` 第 ⑦ 步由 CI `deploy-verify` job 覆盖；不新增 CI 环境依赖、不改 workflow 文件。
> - **单一源纪律**：systemd unit 的**唯一权威仍是 `install.sh` 内联段**，不另存 `.service` 模板（避免两份漂移）；校验脚本从 `install.sh` 抽取该段做断言。
> - **新增资产**：`deploy/logrotate.sample.conf`（覆盖 `server/backups/backup.log` 与 nginx 访问 / 错误日志）。
> - **未选**：① 在 CI 里装 nginx 跑 `nginx -t`（增依赖、且仍不等于真机转发）；② 抽出 `.service` 模板并让 `install.sh` 引用它（改安装脚本风险高，且收益只是形式）；③ 直接按原计划写 `systemd-analyze verify`（runner 上会假失败或需特权）。
> - **边界**：本批**不涨分**（`D-894`：无新证据不得重评）——只增「模板契约有机检」一条证据；systemd 起停 / nginx 实转发 / 签收仍是外部门。
> - **读数**：`node deploy/verify-templates.mjs` → **22/22** 全通过。
> - **落点**：`deploy/verify-templates.mjs`、`deploy/logrotate.sample.conf`、`deploy/verify-linux.sh`、`deploy/README.md`。

## D-943 2026-11-28 — 三条在册人工核 AI 核完并闭环（批次 644）

> **评议 → 裁定 → 落点**：支书 2026-11-28 指出「如果需要我确认，直接在对话中 ask 我即可；三条在册人工核，请优先 AI 核，AI 核不了也是用 ask 的方式核对」。本批把 `B-632-1` / `B-637-1` / `B-640-1` 逐条核完并闭环。
> - **B-632-1（判例覆盖余 7 条）**：INST-003 母本「活动后 7 天内闭环 / 支部党员大会与党课须补课」↔ `policy-defaults.js` 的 `makeup.deadlineDays: 7`、`branchAssembly/partyClass: true` 一致；INST-004 母本「1500 / 1200」↔ `thoughtReport.wordHint: 1500`、`wordSoftMin: 1200` 一致；AI-005 在 `server/test` 内 grep 无 `POST /api/v1/snapshot` 直连写；AI-004 抽样 `server/scripts/**` 未见写文件却缺存在性守卫的脚本；AI-001 / 002 / 013 判过程，保留过程纪律。**结论：无一条需要支书判断。**
> - **B-637-1（批次粒度）**：`check-batch-commits --limit 12` → 违规 0；告警 3 条均为 634–636「body 缺指令行」，早于 `D-935` 生效，属历史登记；无「连续两批同域收口」。
> - **B-640-1（SSOT 取舍）**：§三 五行排除理由 4 条成立；第 5 条（各文档断言数）措辞与批次 642 新增的「测试断言预算」行有张力，补一句「预算常量值已单列在册」即消除。
> - **口径落定**：人工核先由 AI 逐条核（给命令与读数）；AI 核不了的**当场用 `AskUserQuestion` 问**，不再写进台账等支书自己翻（承 `H20.3-7` / `CASE-AI-013`）。
> - **未选**：① 三条继续留在 `REVIEW_QUEUE` 等你逐条看——已核完，留着只是重复成本；② 为 AI-001/002/013 补断言——判过程，补了会变假绿（`H25`）。
> - **读数**：`case-guard-coverage` 65 条 → 有机检 58 / 仅人工核 7（该 7 条为过程纪律，非待办）；`check-batch-commits --limit 12` 违规 0。
> - **落点**：`.ctx/REVIEW_QUEUE.md`（删三行）、`content/03_doc_system/SSOT_REGISTRY.md §三`（措辞改准）、`.ctx/evidence/2026-11-28/case-human-review-closure.md`（核对证据）。

## D-942 2026-11-26 — 结构深改定稿：目标树 ADR ＋ 人工核项对话内呈现（批次 643）

> **评议 → 裁定 → 落点**：支书要求「系统审查文件管理结构，先调查后设计」「六维实事求是全部提分至 80+」「用好原则 / 规则 / 判例」，并选定**深度重划分层边界**、**先结构定稿再按维提分**、外部验证由 AI 做、支书只做签收；另口头追加「凡需人工核查的，直接呈现在对话里，减少我打开文件的成本」。
> - **三 lens 独立审查**（`H21`：一 lens 一提示、互不读报告）：A 前端边界（16 条）· B 服务端分层（21 条）· C 文档治理（23 条，复核后确认 11 / 误判 2 / 部分 1 / 一致 1）。证据分别落 `.ctx/evidence/2026-11-26/structure-lens-a.md`、`.ctx/evidence/2026-11-26/structure-lens-b.md`、`.ctx/evidence/2026-11-26/structure-lens-c.md`。
> - **结构结论**：分层总体成立；四类真问题——30 个前端文件 ≥800 行、`server/routes` 1.07 万行而 `services` 仅 6 件、`components/governance` 混放四类职责、`data/` 适配器与种子迁移平铺。目标态：≥800 行文件 **30 → ≤12**、`routes` **≤6k 行**、反向依赖边只减不增。
> - **裁定**：目标树与迁移批次落 `content/03_doc_system/STRUCTURE_TARGET.md`（ADR）；S1a/S1b（前端归位）→ S2（服务端低风险抽取）→ S3（语义路由拆域 ＋ gates 归组）→ S4（超大文件拆分）逐批一条 commit、不 push；新守卫 E4（文件行数）/ E5（依赖方向）并入 `module-load`，不新起文件。
> - **未选**：① 轻量「只调文档」——架构分涨不动；② 先提分后结构——搬迁会重跑测试且架构分难涨；③ 本轮拆 `styles.css` / `README-server` / `DATA_MODEL`——高风险低收益，延后单列。
> - **人工核呈现**：`CLAUDE.md H20.3` 增第 7 条（看什么 / 判据 / 通过长什么样三列）；判例 `CASE-AI-013`（AI 协作域 013）；`CASES_INDEX` 64 → 65。
> - **顺手修（lens C 发现）**：`server/scripts/run-changed.mjs` 的 DOC_GUARD 仍匹配已并入的 `docs-governance` / `ctx-hygiene`，改 `content/` 时不会选中 `doc-lifecycle-guard`——补正则；`GUARD_INVENTORY:399` 的陈旧读数改为无数字指针。
> - **文档同步**：`ARCHITECTURE §五` 白名单 7 → **10**、补齐 `.ctx` 三件 / `docs` 六根页与四目录 / `03` 五件 / `02` 两件 / `04` 两件 / `insights` 一件 / `05` 八件；`DOC_MAP §五` 补三行并把 `docs/src` 改 8 子目录、`workspace` 改 8 页。
> - **读数**：`numbering-audit` 五类 0；`ssot-audit` 5 条 0 红；`case-guard-coverage` 65 条 → 有机检 58 / 人工核 7；`doc-consistency` ＋ `doc-lifecycle` ＋ 其余四守卫全绿；daily / guards 见执行日志。
> - **落点**：`content/03_doc_system/STRUCTURE_TARGET.md`、`ARCHITECTURE.md`、`DOC_MAP.md`、`03/README.md`、`CASES.md`（AI-013）、`CASES_INDEX.md`、`NUMBERING_REGISTRY.md`、`GUARD_INVENTORY.md`、`CLAUDE.md`、`server/scripts/run-changed.mjs`、`.ctx/evidence/2026-11-26/structure-lens-{a,b,c}.md`。

## D-941 2026-11-26 — 判例复核更正 / 机检只定位 / 预算校准 / README 产品化（批次 642）

> **评议 → 裁定 → 落点**：支书三问——① 「所谓人工核，AI 能否直接核对？」② `.ctx` 与 `content` 及根目录文件必须对齐最新工程状态，**根 README 必须是产品 README**，并构思更好的文档组织方式；③ 本轮待办**全部完成**才写 commit。支书三轮作答：机检能转的全转但**不要膨胀**（检查只为定位，改正靠 AI 按原则 / 规则 / 判例执行）；README 改产品化，工程信息由另两份根 README 与 `docs/README.md` 承接；允许结构性调整。
> - **判例复核更正**：上一轮判「无覆盖」的 9 条里 3 条属误判——`CASE-INST-001` 早已由 `issue-anonymity.test.mjs` ①（提交回执脱敏 / 存储层必含 `_realPersonId` / 党委空列表 / 支书视角不含身份键）覆盖；`CASE-DESIGN-014` 由 `todo-deriver-domain.test.mjs` ② 部分覆盖；`CASE-AI-003` 由 `doc-lifecycle` R1/R2 部分覆盖。**误判根因**＝只按判例「证据指针」判断，未进测试文件读断言原文。改判后读数 **58 有机检 / 6 仅人工核**（真覆盖 12 / 部分 9 / 人工核 2 / 过程纪律 4）。
> - **机检原则入库**：`CLAUDE.md H25` 增一句「机检只负责定位；改正由 AI 按原则 / 规则 / 判例执行——不得为覆盖而堆断言」；`TEST_AND_VERIFICATION.md` 增「判例什么时候不该转机检」一节（判的是过程 / 只能测形式 / 维护代价大于收益 三条判据 ＋ 人工核须写抽查判据）。
> - **测试预算校准**：`DAILY_TEST_BUDGET` / `GUARDS_TEST_BUDGET` 按 `countTestCases`（静态 `test()` 调用点，与 `test-tier-guard::T4` 同源）实测校准为 **263 / 915**；此前台账与常量混用运行期读数。`SSOT_REGISTRY §三` 新增「测试断言预算」行；`doc-consistency::S14` 新增 ⑱ 一族两处 `eq`（实然值直接 import registry 常量）。
> - **文档对齐**：`server/README.md` 四档读数（27/207、29/246、107/824、99/791）改准为 32/263 与 81/915，并补 guards 实测墙钟；`README-server.md` 测试行改为读数指针（不重复预算数）；`content/03_doc_system/README.md` 补 `NUMBERING_REGISTRY` / `SSOT_REGISTRY` 两行；`CASES_INDEX` 计数 63 → **64**（ai-coding 11 → 12）并把 DESIGN-045/046 归回 design 段；`.ctx` 八文件（AC / EA / ACTIVE_RULINGS / REVIEW_QUEUE / TIMESTAMPS / README / AGENTS / evidence 台账）逐项对齐。
> - **README 产品化**：根 README 重排为「它解决什么（谁在用 / 一天里发生什么 / 换组织改哪四处）→ 三分钟试用 → 部署自己的实例 → 上线形态与边界 → 换组织 → 功能说明 → 功能地图（附录）→ 真机台账与测试 → 去哪找什么」；合并两份「快速开始」，`## ` 由 9 个编号章重排为 11 个产品章；工程细节（目录 / 测试清单 / `?v=` / 发版 / 运行档 / 纪律）下沉 `docs/README.md` 的 `#dev-path` 节；`<!--FUNC-MAP:*-->` 三锚点与 `S14` 四句真机台账原文原样保留。
> - **未选**：① 给 9 条判例新写守卫（3 条已有覆盖，余 6 条只能测形式或判过程，会变假绿）；② 把 README 工程段整体删除（会丢 `S7` 单一源登记锚点与 `S10` 守卫登记处，改为下沉 ＋ 指针）；③ 预算按运行期断言数登记（与 `T4` 静态口径不同源，永远对不上）。
> - **读数**：`case-guard-coverage` 58 / 6（总 64）；`ssot-audit` 5 条 0 红；`doc-consistency` 23/23；`npm run test:guards` 0 红；`npm run test:daily` 见执行日志。
> - **落点**：三份 `CASES.md`、`.ctx/evidence/2026-11-26/case-guard-ai-review.md`、`CLAUDE.md`、`TEST_AND_VERIFICATION.md`、`server/test-tier-registry.mjs`、`server/test/doc-consistency.test.mjs`、`SSOT_REGISTRY.md`、两份 `README` ＋ `docs/README.md`、`.ctx` 八文件。

## D-940 2026-11-26 — 日期口径 / 向导死类与棘轮 / 判例守卫改 AI 核对（批次 641）

> **评议 → 裁定 → 落点**：`B-639-2` 的 5 红（`date-canon::D1c` ＋ `filter-row::S12/S13` ＋ `table-contract::T4/T5`）与 `B-632-1` 的 27 条「仅人工核」。支书三轮作答：① 向导 3 张表＝**删死类 ＋ 记棘轮 3**（不迁引擎）；② 判例＝**AI 直接核对**，不靠脚本字符串匹配；③ 日期＝**一并修**。
> - **日期**：`activity-entry.js` 两处 `String(x).slice(0,10)` → `fmtLocalDate(x)`（已 import）；修掉「本地 00:00–08:00 写入显示前一天」的真 bug；`SLICE10_BASELINE` 同批删两行（只减不增）。
> - **向导**：3 张表与 9 个数据格删 `text-xs`——实测 `.data-table th/td` 直接声明 13px（特异性 0,1,1）已覆盖该工具类，**屏幕零变化**；`filter-row::S12` 加 ALLOW 一条、`table-contract::T4` 基线记 3，并把**合计上限 7 → 10**（记实：该合计在向导 3 表存在期间一直 >7，只因 per-file 断言先抛而未暴露；上限此后只减不增，迁引擎后应回落 7）。
> - **判例**：AI 逐条核对 27 条 → 真覆盖 11 / 部分覆盖 7 / 无覆盖 9；证据台账 `.ctx/evidence/2026-11-26/case-guard-ai-review.md`（每条带断言原文与 `file:line`）。判例「守卫」行按判定补写；`case-guard-coverage` 读数 36/63 → **55/64 有机检、9 人工核**。
> - **未选**：① 迁 `renderDataTable`（屏幕几乎不变，但要把模板字符串改成挂载渲染，开关 / ▲▼ / 保存三代交互需真机复验——低频高危流程，收益不抵风险）；② 给 `T5` 开例外（零判据变松）；③ 只更新 D1c 基线（bug 留着）。
> - **顺手改准**：`DS_03:362`「党委台（3 个页签）」→ **4**（母本 `PARTY_COMMITTEE_DESIGN.md` 已写「2026-11-19 页签数改准为 4」，catalog 亦 4）。
> - **读数**：`date-canon` 4/4；`filter-row`＋`table-contract` 32/32；`case-guard-coverage` 9 人工核 / 55 有机检；`npm run test:guards` **0 红**；`test:daily` 见执行日志。
> - **落点**：`activity-entry.js`、`org-setup-wizard.js`、`filter-row.test.mjs`、`table-contract-guard.test.mjs`、`date-canon-guard.test.mjs`、三份 `CASES.md`、`DS_03`、证据台账。

## D-939 2026-11-26 — 编号规则 harness 化 ＋ SSOT 复述准则与登记制（批次 640）

> **评议 → 裁定 → 落点**：支书指出「新的编号规则应当有规则有 harness」「信息是否都实现了单一信息源？哪些值得反复提及？必须有原则、规则或判例，不能自说自话」。只读实测出两处硬伤：① 编号规则正文分散在 `§9.1/§9.2/§9.3`（H/T/D）、`§32.2`（判例编号）、注册表 §四（SD）三处；R1「只增不改」与 R7「新号分配」只有人工核。② `TAB_CATALOG.length = 46`，但文档有 3 处写 45（`DS_03` SD-509 行、`GUARD_INVENTORY` 两处）、2 处写 45（`content/05_ai_coding/README`），跨 8 批无人发现——因为 `S14` 的对账表是手写白名单，新增复述不会自动被对账。
> - **裁定（支书三轮作答）**：① 编号规则母本＝`OPERATIONS_GUIDE §9`，注册表只留清单；② 允许重复的唯一条件＝「有对账守卫 ∧ 已登记」；③ **连整改一起做**。
> - **编号 harness**：新增 `§9.6 全家族编号总则` ＋ `§9.7 编号通用纪律`（四条布尔判据 ＋ 判例编号规则自 §32.2 整段迁入）；注册表 §四 降为「§9 的机检投影」（每条 R 标注 §9.x）；新增判据 `semanticsDrift`（语义指纹，唯一改义通道 `--rebaseline D-xxx`）、`assignmentGap`（§七 分配流水 ≡ §二 清单）、`retiredReuse` 改读 §六 退役表。
> - **SSOT**：新增 `§1.5 SSOT 复述准则`（原则 / 唯一条件 / 三种例外形态 / 边界）；新建 `SSOT_REGISTRY.md`（4 条在册事实 ＋ 5 条「为什么不登记」）；`doc-consistency::S23`（登记 ≡ 实测双向相等 ＋ 唯一源 / 守卫存在性 ＋ 三反例）；`S14` 补两族逐处对账（注册页签数 / 写口矩阵条数）；判例 `CASE-AI-012`。
> - **未选**：① 注册表做编号母本（§9 会失去运行规范地位，H/T 规则也得搬）；② 只登记不要求守卫（挡不住第二处写错数）；③ 一律禁止重复（会拆掉 S14 已建成的对账体系，且反最小三成本）；④ 把六维分数也进 S23（已有 `ctx-hygiene ⑫` ＋ `evaluation-asset ⑤`，再登一次＝同一事实两套守卫）。
> - **读数**：`ssot-audit` 4 条事实 ≡ 实测 0 红；`numbering-audit` 定义 70 / 五类 0（新增两类 0）；`doc-consistency` 23/23（含 S23 三反例）；页签数 45 的陈旧写法 **5 处 → 0**；`test:daily` 见执行日志。
> - **落点**：`OPERATIONS_GUIDE`（§1.5 / §9.6 / §9.7 / §32.2 指针）、`NUMBERING_REGISTRY`（§四 加列 / §六 退役表 / §七 流水）、`SSOT_REGISTRY`（新）、`numbering-audit.mjs` ＋ `numbering-fingerprint.json`（新）、`ssot-audit.mjs`（新）、`doc-consistency`（S14 ＋ S23）、`CASES.md` / `CASES_INDEX`、五处 45 → 46。

## D-938 2026-11-26 — 编号体系按域重排 ＋ 独立注册表 ＋ 守卫（批次 639）

> **评议 → 裁定 → 落点**：支书选区评论「文档系统中存在编号混乱」，要求单独开一轮彻底解决。只读实测出五类病灶：定义分散 4 处（§12.9 / §12.15 / DS_06 §二 / §4.3·§4.27.1·§12.7）、7 条无总表条目、SD-33…36 双登记未声明主次、`SD-01` 前导零、三处范围声明互不相同（1…67 / 1…59 / 1…70）、无任何编号守卫。
> - **裁定（支书 2026-11-26 三轮 AskUserQuestion）**：Q1 **按域重排**（不冻结）；Q2 **独立注册表 ＋ 脚本**；Q3 **全局编号**（SD / CASE / H / D / B / L 进注册表，测试内局部序号排除）。
> - **落点**：新建 `content/03_doc_system/NUMBERING_REGISTRY.md`（§一 命名空间与下一号 / §二 70 条清单 / §三 生成的定义位置 / §四 八条规则 / §五 其他家族 / §六 边界）＋ `server/scripts/numbering-audit.mjs`（`zeroPad` / `undefined` / `unregistered` / `duplicate` / `retiredReuse` / `rangeMismatch` / `nextFreeStale`）＋ `doc-consistency::S22`（真实仓库全绿 ＋ 六类反例逐条必红）。
> - **迁移**：一次性脚本按 §二 映射替换活动面 50 文件 / 534 处（范围语句与斜杠并列语句整体跳过、人工改写为「旧号 a…b」并指向注册表）；**历史日志与 `archive/` 不重写**（`H26.1`）。
> - **未选**：① 冻结旧号只补守卫（Q1 备选）——旧号本身按批次累积，越晚越难读；② 把总表塞进 `DS_03 §12.9`（计划原写法）——该节本体是「主题与语义色」，塞组件 / 布局条目会弄坏节义，改由注册表 §二 承担总表职责；③ 把测试内序号并入全仓注册表——会把注册表变成第二份测试清单。
> - **边界**：本批只动编号与登记，不动任何规则条文；`B-` / `L-` 由台账生命周期自管，不进机检（注册表 §六 写明）。
> - **读数**：`numbering-audit` 定义 70 / 引用 566 / 五类 0；活动面 `SD-\d{1,2}` 计数 0；`doc-consistency` S22 绿；`test:daily` 见执行日志。
> - **落点**：注册表、`numbering-audit.mjs`、`doc-consistency.test.mjs`、`DS_03`（§12.9 / §12.15 表头注 ＋ 范围声明改准）、`DOC_MAP`、`TIMESTAMPS`。

## D-936 2026-11-25 — 表单外壳收口（批次 638）

> **评议 → 裁定 → 落点**：21 处手拼外壳 vs 9 处声明式；`DS_03 §4.27` M-2（>6 字段分组）与 §4.12（>8 字段换载体）各被一张长表撞上。支书裁定：只收外壳＋拆两张长表，其余 1–3 字段浮窗不动结构。
> - **执行**：退回/驳回（3）＋新增/改名党小组（2）＋活动单句提示（1）共 **6 处**迁 `openFormModal`（`openFormModal` 增 `description` 走 `.modal-note`）；登记流入 7 字段分「身份/归属/备注」三组；成员档案改两步（基本/制度变更，`person.html` 维持只读）。
> - **未选**：把 19 个短浮窗一并重写（收益低、回归面大）；给 `person.html` 加编辑区（违反「只读查阅走独立页」判例）。
> - **读数**：`form-loop`（上报党委/党小组/待办）18/18；`ui-first-screen-order` F10 更新后绿；`style-ratchet` 101/101；`color` 82/82；基线按实况只降：RAW_INPUT 192→189 / 57→56，hex 815→814 / 42→41，FREE_SPACING 1192→1148。
> - **落点**：`modal.js`、`todo-tab.js`、`group-progress-tab.js`、`activity-entry.js`、`member-flow-tab.js`、`person-edit-modal.js`、`style-baseline.mjs`。

## D-937 2026-11-25 — 活动详情与支委会会议页结构（批次 638）

> **评议 → 裁定 → 落点**：支书「报名要能跟随页面滚动随时点到」「会议页 7 块要收」「纪要并入议程项」。
> - **活动详情**：报名＝下一步行＋**跟随滚动按钮**（仅可报名且未报名出现；点击滚到报名区并聚焦，不直接提交）；参与区只显示该场真实名单（正式会议＝应到；可报名活动＝报名名单，**删空的「报名名单」tab**）；成员与分工编辑收进页尾管理动作。
> - **会议页**：四块——会议头 / 议程主列（含「从来源提取议程」折叠）/ 右栏（参会范围＋表决汇总）/ 纪要（并入每项议程展开）。
> - **未选**：三视图合一（不同问句，违反 `CASE-DESIGN-040`）；会议页只删「提取议程」的最小改法（仍超 SD-57）。
> - **读数**：F10 / committee-meeting-density / page-sweep 16/16 / activity-member-privacy / agenda-flow 全绿；`test:daily` 见执行日志。
> - **落点**：`activity-entry.js`、`party-committee-meeting-entry.js`、`styles.css`（`.detail-signup-cta`）、`DS_06 SD-69/70`、`ui-first-screen-order.test.mjs`。

## D-932 2026-11-25 — 上报党委：卡头可见 CTA ＋ 统计与列表同卡（批次 637）

> **评议 → 裁定 → 落点**：`P-5` 待裁项。原入口是 40×40 空壳 `<summary aria-label="发起上报">`，屏幕上无可读文案；三项统计在列表卡之外独立一条。
> - **裁定（支书 2026-11-25）**：选「卡头 CTA ＋ 合卡」——「发起上报」改为列表卡头可见按钮（文字＋图标位），三项统计并入列表卡；记录行改分隔线（卡内不套卡）。
> - **未选**：维持空壳 summary（「找得到」不达标）；入口移到页头（与列表对象分离）。
> - **读数**：上报页真机 1440 / 390 各一次（无溢出）；`form-loop` 上报表单选择器同步。
> - **落点**：`docs/src/entries/tabs/secretary/report-up-tab.js`。

## D-933 2026-11-25 — 块配置面改表格式（批次 637）

> **评议 → 裁定 → 落点**：`P-6` 待裁项。原配置面是三组 chip 堆叠（业务模块 / 产出块 / 工作流块，后者另带 ▲▼）。
> - **裁定（支书 2026-11-25）**：选「表格式配置」——行＝块，列＝块名 / 归属 / 启用（勾选）/ 顺序（仅工作流块）。
> - **写路径不动**：仍写 `S.modHidden / S.bHidden / S.wbHidden / S.wbOrder`，服务端净化零改动。
> - **未选**：chip 堆叠（不可扫描、批量开关成本高）；逐行卡（618 已回滚）。
> - **读数**：`block-config-ui-e2e` 选择器同步（行 `data-wz-row` ＋ 勾选 `data-wz-chip`）；`branch-module-catalog` 绿。
> - **落点**：`docs/src/components/governance/org-setup-wizard.js`（`party-config-tab` 与 `wizard.html` 共用）。

## D-934 2026-11-25 — mock 滚动窗口：只平移派生窗口（批次 637）

> **评议 → 裁定 → 落点**：`P-9` 待裁项。种子窗口固定 `2026-08-01~11-30`，跨月后「今天」页重新变旧。
> - **裁定（支书 2026-11-25）**：选「只平移派生窗口」——演示态（数据源 mock）把 `DEMO_WINDOW.to` 当「今天」，只影响今天页与近期窗口的派生；API 形态继续用系统日期；种子、`mock-integrity`、`demo-window-guard` 判据不动。
> - **未选**：整库锚点化（动 seed / mock-adapter / demo-window 与 5 条守卫，风险与成本高）；暂不（跨月即失真）。
> - **读数**：`today-summary` 10/10、`demo-window-guard` 5/5、`mock-integrity` 2/2。
> - **落点**：`docs/src/data/mock/demo-window.js`（`demoTodayKey` / `demoTodayDate`）、`docs/src/services/governance/today-summary.js`。

## D-935 2026-11-25 — 提交／推送纪律与批次粒度（批次 637）

> **评议 → 裁定 → 落点**：支书 2026-11-25「我只能 commit，没有明确指示不允许 push；commit 颗粒度太细导致批次膨胀」。
> - **裁定**：① **不得主动 push**，只在书面指示后推送，push 与批次解耦（可积累多条 commit）；② **一次指令＝一个批次＝一条 commit**（默认），同一指令内的收口 / 补记 / 机检修正不得另开批次，未推送前用 `--amend` / `reset --soft` 并入；`批次 N 续 / 更正` 只用于已推送后的补救；③ 拆分门槛＝>30 文件或跨「前端＋服务端＋契约」三层；④ 机检＝批次 body 必含 `指令：` 行，人工核＝`REVIEW_QUEUE B-637-1`。
> - **为什么**：627–632 一个专项拆 6 批、633–636 又 4 次收口；批次号按提交计数而非指令计数是膨胀根源。
> - **未选**：按验收面分批（推送与批次仍脱钩，无法压住收口膨胀）；按时段合并（与指令边界不一致）。
> - **读数**：`check-batch-commits --limit 1` → 0 违规（含新增「指令：」行检查）；`case-guard-coverage` 经解析修订后 36 有机检 / 27 仅人工核（原 25 / 38）。
> - **落点**：`CLAUDE.md H20.3 / H20.5 / H20.6 / H25`；`server/scripts/check-batch-commits.mjs`；`server/scripts/case-guard-coverage.mjs`；`.ctx/REVIEW_QUEUE.md B-637-1`。

## D-827 2026-11-01 — 数据表表头去灰

> **评议 → 裁定 → 落点**：支书批「同一页 `<thead>` 表头显灰、`tbody` 的 `<th scope="row">` 显白，莫名的灰显脏」→ `.data-table th` 与 `.data-table thead th` 均不再声明 `background`，统一白底透出 ＋ 1px 下边框，两条规则本体保留 → `content/04_web_design/design-system/DS_03_COMPONENTS.md §4.3`（表格样式单一源）；守卫 `ui-control-system-guard::V9`。

## D-828 2026-11-01 — 可点行状态柔和化

> **评议 → 裁定 → 落点**：可点行用 `--surface-hover`（neutral-200）灰底，灰显得脏且与静态行难分 → 行取 `--radius-sm`（8px）；hover 底改 `--app-accent-tint`（主题 10%），灰底只承担静态分隔；3px 主题左条改 `::before` ＋ `opacity` 过渡（`--transition-fast`）；`:active` 用 `--app-accent-active-bg`；焦点环 `outline-offset:-2px` 压在行内随圆角走；删除死类 `list-row--selected` → `DS_04 §5.2` ＋ `DS_03 §12.15 SD-43`；守卫 `hover-state-guard::H11`（`H2` 放行装饰伪元素 opacity）。

## D-829 2026-11-01 — 嵌入视图不再套卡

> **评议 → 裁定 → 落点**：知情查看里出现「卡套卡」与双卡头 → `workgroup-view.js` / `taskforce-view.js` 新增 `embedded` 形态，嵌入时不渲染自身 `div.card` 与卡头；`insight-view.js` 对其他党小组区去掉 `card` 外层并向两者传 `embedded: true`；真机 `#secretary-insight-card .card = 0`、卡头只剩 1 个 → `docs/src/components/record/{workgroup-view,taskforce-view,insight-view}.js`；守卫 `card-summary-hero-guard::G4`。

## D-830 2026-11-01 — `section` 语义两条硬判据

> **评议 → 裁定 → 落点**：全站 `section` 既有无名也有嵌套，读屏 `region` 与视觉分区不一致 → `section` 必须有可访问名称（`aria-label` 或指向存在 id 的 `aria-labelledby`）、同页不得嵌套；`div` 管布局、`article` 管独立记录、`aside` 管次要信息；本轮只收两条硬判据、不重排既有 59 处分区 → `DS_03 §12.15 SD-55`；守卫 `a11y-tree::A10`。

## D-831 2026-11-01 — 只读由权限派生

> **评议 → 裁定 → 落点**：4 处卡头写死「· 只读」，换角色不跟随 → 新增 `core/domain/view-capability.js`（`RESOURCE_WRITE_ROLES` / `canWriteResource` / `readonlyMeta`），4 处文案改为派生；未登记的 kind（如知情查看）恒只读；角色键只取 `constants.js::ROLE_KEYS` → `docs/src/core/domain/view-capability.js` ＋ 四个 record 组件；守卫 `frontend-foundations-guard::F12`。

## D-832 2026-11-01 — 指标 / 状态与动作 / 导航分色

> **评议 → 裁定 → 落点**：全局概览几乎全是主题色，功能色没起注意力引导作用 → 指标与状态（待答复 / 待赋权 / 待归档 / 待补课 / 待汇报 / 组员汇报 / 逾期）改用功能色文字档，纯计数用 `--neutral-800`；动作 / 导航 / 选中态仍用主题色 → `DS_01 §2.10`（`work-overview.js::METRIC_TONE` ＋ `overview-dispatch-bar.js` 待答复条）；守卫 `ui-color-semantics::C6–C8`。

## D-833 2026-11-01 — 输入控件单一源

> **评议 → 裁定 → 落点**：裸 `<input class="input-flat">` 散落各页、绕开组件 → `form-field.js` 新增布局中立 `textInput` / `selectInput` 并经 `forms.js` 对外；新代码不得直接写裸控件，存量按 `style-baseline.mjs::RAW_INPUT_BASELINE` 逐文件只减不增（首批迁 5 文件，全站 251→192 处 / 58→57 文件）→ `DS_03 §12.15 SD-56`；守卫 `field-shell-guard::R1–R3`。

## D-834 2026-11-01 — 搜索框收窄

> **评议 → 裁定 → 落点**：独占一行的搜索框被 `flex: 1 1 160px` 拉满整卡 → `.lf-kw` 改 `flex: 0 1 var(--lf-kw-max, 320px)`（≤320px，可逐处覆盖），≤640px 满宽 → `docs/src/styles.css` 的 `.lf-kw` 段；守卫 `field-shell-guard::R1–R3`（输入单一源同批）。

## D-835 2026-11-01 — 关键词自动补全用原生 `datalist`

> **评议 → 裁定 → 落点**：筛选关键词没有补全、反复手输 → `list-filter.js` 支持 `keyword.suggestions`（数组或 `(rows) => string[]`），生成原生 `<datalist>`（去重、截断 50 条），工作组 / 专班已接入；不引第三方库 → `docs/src/components/ui/list-filter.js`；判据并入 `DS_03 §12.15 SD-56`。

## D-836 2026-11-01 — 待办跳转只经动作表与统一导航

> **评议 → 裁定 → 落点**：6 个 `todo-tab.js` 各自维护 tabMap、直点 DOM 页签按钮或写死 `workspace/*.html?tab=` → 新增 `core/domain/todo-actions.js`（`TODO_ACTIONS` ＋ `resolveTodoAction`，actionKey 优先、actionType 兜底、roleOverrides / scopeOverrides）与 `core/session/workspace-nav.js::goToWorkspaceTab`（只认 `data-ws-tab-btn`，可写 `PendingTarget`）；按钮文案由动作表派生 → `docs/src/core/domain/todo-actions.js` ＋ `docs/src/core/session/workspace-nav.js`；守卫 `tab-nav::G1–G4`。

## D-837 2026-11-02 — 页签覆盖口径改用 45 catalog

> **评议 → 裁定 → 落点**：`workbench-audit-coverage` 仍钉 2026-10 的 67 页签旧台账，而现行注册表是 45 页签 → 支书裁定「直接改用新口径」：旧 67 台账只作归档存在（W5），现行覆盖改由 `catalog.mjs`（45 键 ≡ capabilities ≡ `TAB_BLOCK_BASELINE`）＋ `endpoint-map.mjs` 承担（W1–W4）→ `server/test/workbench-audit-coverage.test.mjs`；审计资产 `server/scripts/audit-tabs.mjs` ＋ `audit/*`。

## D-838 2026-11-02 — F1 以基线登记为准

> **评议 → 裁定 → 落点**：F1 若直接用 DOM measured 判红，会因条件块显隐与同构列表变化误报 → F1 只认 `TAB_BLOCK_BASELINE` 的非空 `reason`：>4 且已登记记 `exception`，`reason` 为空才判 P1；DOM measured 仅作复核线索，不参与红绿 → `content/05_ai_coding/TAB_AUDIT_PLAYBOOK.md` §2.3 / §5、`DS_06 §五`。

## D-839 2026-11-02 — 破坏性 CRUD 不在共享库真删

> **评议 → 裁定 → 落点**：解散 / 归档 / 删除活动若在演示库真删会污染数据 → C2 默认在 `:memory:` 临时库做 create → 回读 → PATCH → 校验 → DELETE；破坏性流程只做软回滚或静态写门证明，报告记 `exception` ＋ `reason`；`--base` 连共享服务时 C2 自动 `skip`（原因 `shared-db`）→ `server/scripts/audit/checks-crud.mjs`、`endpoint-map.mjs`、`TAB_AUDIT_PLAYBOOK.md` §2.3 / §八。

## D-840 2026-11-02 — `requireAuth` 系统性风险记 exception

> **评议 → 裁定 → 落点**：C1 探针在 `disc.attendance` / `leader.attendance` / `org.taskforce` 三处命中 `PATCH /api/v1/signups/:id` 仅 `requireAuth`，visitor 可写 → 这是跨页签的系统性风险，按页签重复计 P0 只会放大噪声；统一记 `exception` 并回链 `ENGINEERING_ASSESSMENT` 阻断风险 2，修复仍按服务端写权限专项排 → `server/scripts/audit/severity.mjs`、`TAB_AUDIT_PLAYBOOK.md` §2.3、`GUARD_INVENTORY §十五`。

## D-841 2026-11-02 — 六维重评（批次 526）

> **评议 → 裁定 → 落点**：支书 2026-11-02 裁定本轮重打六维，证据为本轮 45 页签审计 + 既有测试 / 权限 / 部署证据；**不因「做了工具」自动加分**。
> - **测试与发布质量 78 → 80（+2）**：catalog 守卫（45 键 ≡ capabilities ≡ baseline）＋ 内存库 CRUD 往返 ＋ 最终 P0/P1=0 补上了「页签 → 读 / 写口 → 权限门」的常驻覆盖空白；审计脚本不进 `test:daily`，故只加 2 分。
> - **业务与数据正确性 78 → 78**：D1/D2 对账（roster 50）与 C2 往返证明现有主流程正确，未发现新的业务缺陷；不加分。
> - **安全与权限 52 → 52**：C1 只再次证实 3 个 `requireAuth` 例外，未放宽任何门、未补写权限；不加分。
> - **最小三成本体验（含前端与交互） 68 → 68**：F1–F8 全绿与局部 aria / section / 死入口修复不足以证明三成本实质下降；41 页签未重构；不加分。
> - **架构与可维护性 74 → 74**：审计分层与单一源是正面证据，但与 `page-sweep` / `module-load` / `a11y-tree` 部分重叠，未降低跨层变更成本；不加分。
> - **运行、部署与跨组织复用 62 → 62**：本轮无部署 / 多支部新证据（**证据不足**），维持原分。
> - 阻断风险逐条复核：5 条全部保留，无闭环、无新增（证据见 `.ctx/ENGINEERING_ASSESSMENT.md` §一）。
> - 落点：`.ctx/ENGINEERING_ASSESSMENT.md` §一 / §二 / §5.2。

## D-842 2026-11-02 — 审计简并：audit 只做报告层

> **评议 → 裁定 → 落点**：`page-sweep` / `module-load` / `a11y-tree` / `audit-tabs` 四处都能判「分页 / H2 / 权限」，改一处口径要改四个脚本 → 支书裁定「audit 只做报告层、不替代 daily 门禁」，把四类漂移口径收进唯一表：F2 只判控件行数 ≤2、F4 只认 H2 恰 1、F7 统一 `hasPager()`、C1 `requireAuth` 写口记 exception；daily 的既有断言保留、不删 → `content/05_ai_coding/AUDIT_CANON.md` ＋ `server/scripts/audit/{checks-front,dom-probe,checks-data}.mjs`。

## D-843 2026-11-02 — M1–M3 与「独立对象池」例外

> **评议 → 裁定 → 落点**：信息经济只有 F1–F8 的版面判据，重复卡头与多条筛选条无人管 → 新增 M1（顶层块 >4 须有 `TAB_BLOCK_BASELINE` 理由）、M2（同页 H3 文本重复 ≥2）、M3（同页 `.lf-bar` >1）；4 个双列表页签（`org.talent` / `disc.review` / `disc.inspection` / `leader.members`）两个列表各自独立、不可合并，登记为「独立对象池」例外而不删规则 → `server/scripts/audit/checks-economy.mjs` ＋ `economy-exceptions.mjs`。

## D-844 2026-11-02 — 数据契约 47 表单一源

> **评议 → 裁定 → 落点**：换轨前无法机器判定「库结构 ≡ 功能实际」，mock 与 API 两种形态的字段漂移只能靠人记 → 建 `server/data/domain-contract.mjs`（47 表：34 资源 + 7 语义 + 6 工作组；`required` / `enums` / `seedCount` / `aliases` / `deprecated`）＋ fixtures ＋ `data-contract.test.mjs`；人为读版落 `content/04_web_design/data/DATA_CONTRACT.md`；parity 口径为值对照 26 表、结构 41 表。保留 JSON 宽表、不做列规范化 → `server/data/domain-contract.mjs`、`server/test/data-contract.test.mjs`、`content/04_web_design/data/DATA_CONTRACT.md`。

## D-845 2026-11-02 — 换轨管线与拒绝降级

> **评议 → 裁定 → 落点**：部署在即，数据换轨没有可演练、可回滚的单一入口 → `export-all`（48 表 ＋ `manifest.json`：schemaVersion / 行数 / sha256）、`import-all`（默认 dry-run、`--apply` 单事务、版本与 id 冲突校验、契约 required / enums）、`preflight-cutover`（版本 / 空库 / 基线账号 / 演示残留 / 孤儿外键 / 附件一致性）；`db.js` 迁移前自动备份、`user_version > SCHEMA_VERSION` 拒绝启动；副本演练 48 表 / 542 行逐表行数与 sha256 一致，preflight exit 0 → `server/scripts/{export-all,import-all,preflight-cutover}.mjs`、`server/db.js`、`deploy/CUTOVER_RUNBOOK.md`。

## D-846 2026-11-02 — 六维重评（批次 527）

> **评议 → 裁定 → 落点**：支书 2026-11-02 裁定按本批证据重打六维，证据为审计简并、数据契约与换轨演练；**不因「写了脚本」自动加分**。
> - **运行、部署与跨组织复用 62 → 68（+6）**：换轨从「有文档」变成「可演练、可回滚、可拒绝降级」——48 表 / 542 行 export → dry-run → apply 一致，preflight exit 0，迁移前备份与降级拒绝均实测；单实例多支部硬边界不变，故只加 6 分。
> - **最小三成本体验 68 → 68**：P2 4→3、exception 47，M1–M3 补了信息经济判据，但 41 页签仍未重构、无用户实测；不加分。
> - **测试与发布质量 80 → 80**：`data-contract` 6 条进 daily、audit 仍不进 daily；覆盖形态有增、发布时长未降；不加分。
> - **业务与数据正确性 78 → 78**、**安全与权限 52 → 52**、**架构与可维护性 74 → 74**：契约与分层是正面证据，但 JSON 宽表、通用写口、跨层同批维护三项残项未变；不加分。
> - 阻断风险逐条复核：5 条全部保留，无闭环、无新增（离轨相关的新增边界记入 §一 残项，不升级为阻断项）。
> - 落点：`.ctx/ENGINEERING_ASSESSMENT.md` §一 / §二 / §5.2。

## D-847 2026-11-03 — 写权限单一源：权限矩阵

> **评议 → 裁定 → 落点**：审计按「中间件是不是 `requireAuth`」判越权，误伤 `signups` 这类 handler 级 guard → 建 `server/security/write-policy-matrix.mjs`（141 行：135 enforced / 4 self-service / 2 public / 0 known-risk），守卫断言 Express 运行期写路由 ≡ 矩阵；C1 改为矩阵判定 + 高风险抽样，`--probe-writes` 才逐口重探 → `server/security/write-policy-matrix.mjs`、`server/test/write-policy-matrix.test.mjs`、`server/scripts/audit/checks-crud.mjs`、`AUDIT_CANON.md`。

## D-848 2026-11-03 — 会话 3 小时过期与两档运行形态

> **评议 → 裁定 → 落点**：支书 2026-11-03 裁定「改成 3 个小时过期」→ `SESSION_TTL_HOURS` 缺省 3（旧 `SESSION_TTL_DAYS` 兼容换算），过期 token 在 `/auth/me` 与受保护写口 401 并删除会话行；production 档缺口令 / 多支部拒绝启动；新增 `npm run start:review` 缺省使用 `server/data.review.db`，视觉检验不写生产库 → `server/routes/auth.js`、`server/run-mode.js`、`server/scripts/start-review.mjs`、`deploy/env.production.example`。

## D-849 2026-11-03 — 多支部同实例设计稿

> **评议 → 裁定 → 落点**：支书要求「服务端要考虑多支部情况，需要有所设计」→ 设计四阶段（读口统一过滤 / 快照按支部 / 党委跨支部显式范围 / 索引），上线仍坚持一实例一支部，Phase 1–2 完成前不得打开 `ALLOW_MULTI_BRANCH` → `content/04_web_design/evolution/ARCHITECTURE_EVOLUTION.md §十`；`server/run-mode.js` 拒绝文案回链该节。

## D-850 2026-11-03 — 上线残项单一台账

> **评议 → 裁定 → 落点**：审计 / 换轨 / 部署 / 前端残项分散在多处 → 归总为 `L-01`…`L-21`（launch-blocker / post-launch / backlog 三档）；本批关闭 L-01/L-03/L-04/L-05/L-06/L-07，L-02 降级为 post-launch（Linux 真机未验）→ `.ctx/ENGINEERING_ASSESSMENT.md §四「上线残项」`。

## D-851 2026-11-03 — 六维重评（上线专项）

> **评议 → 裁定 → 落点**：按本批证据逐维重打，不因「写了工具」自动加分。
> - **业务与数据 78 → 79（+1）**：契约漂移修正 + 48 表 / 577 行往返一致。
> - **安全与权限 52 → 66（+14）**：矩阵 141 行 / 0 known-risk + 6 条缺口修复 + 3 小时会话 + 快照 P0；多支部读过滤仍未实现，故不到 70。
> - **最小三成本 68 → 68**：P2 3→2、exception 47→44，但无实质 UI 重构与用户实测。
> - **测试与发布 80 → 83（+3）**：矩阵 / 红队 / 缺口 / 会话 / 运行档五组测试进 daily。
> - **架构与可维护 74 → 76（+2）**：权限判据单源化，但新增同批维护点。
> - **运行部署 68 → 73（+5）**：严格 preflight exit 0 + 两档运行 + review 隔离；install/update 未真机验证。
> - 阻断风险：第 2 条部分闭环、第 4 条会话过期闭环、其余保留。
> - 落点：`.ctx/ENGINEERING_ASSESSMENT.md §一 / §二 / §5.2`。

## D-852 2026-11-03 — `.ctx` 三层与 Active Context 预算

> **评议 → 裁定 → 落点**：支书批「`.ctx` 内容多、权责边界不清、更新频率不一致，容易污染上下文；但也有很多可复用资产」→ 裁定 **`.ctx` 是仓库、不是 active context**：新增 `.ctx/ACTIVE_CONTEXT.md` 作为唯一热投影（≤300 行 / 30KB）；规则 / 判例 / 方法正文先进 `content/01–05`，`.ctx/ACTIVE_RULINGS.md` 只留跨域摘要 + 16 领域索引；`SNAPSHOT` 删除批次小结、改由 `EXECUTION_LOG_INDEX` 承接；`ENGINEERING_ASSESSMENT` / `REVIEW_QUEUE` 标 `reference`；`ACTIVE_RULINGS` / `SNAPSHOT` 路径不移动（分别约 44 / 93 处引用）→ `.ctx/ACTIVE_CONTEXT.md`、`.ctx/README.md`、`.ctx/AGENTS.md`、`CLAUDE.md H26.4`、`content/05_ai_coding/{CONTEXT_MANAGEMENT,DOCUMENT_GOVERNANCE}.md`；守卫 `ctx-hygiene-guard::⑤–⑦`、`docs-governance-guard::G6`、`doc-consistency::S14/S15`。

## D-853 2026-11-03 — CLAUDE 宪法化与乙部清账

> **评议 → 裁定 → 落点**：支书批「乙部膨胀；甲部引用框太多、大多是沿革；CLAUDE 形成于 AI 不强的时期，应按最前沿 prompt / context engineering 重做」→ 裁定 **CLAUDE＝宪法 + 路由**：规则写正文祈使句；历史进 logs；细则进 content/05；甲部引用框 ≤15（只留「原话即规则」与守卫锚点）；乙部只留 ≤12 行真任务（假任务 / 冻结件 / 已完成删除，真任务排 530–532）；丙部只留 4 条真待裁；目标 ≤600 行 / 85KB（实际 197 行 / 17.5KB，10 个引用框）。不删除 H 编号与守卫锚点（H21/H21.3/H40.2/H20.2/H20.3/评议待办节头/批次 521 五编句）→ `CLAUDE.md`、`content/05_ai_coding/{CONTEXT_MANAGEMENT,DOCUMENT_GOVERNANCE,PARALLEL_SKILL_AUDIT,REVIEW_AND_EXPRESSION}.md`；守卫 `ctx-hygiene-guard::⑧–⑨`、`doc-consistency` R 表、`claude-parallel-audit`、`ia-critical-guard`、`ui-preflight-context`。

## D-854 2026-11-03 — 丙部四项裁定

> **评议 → 裁定 → 落点**（支书 grill-me 后裁定）：
> - **B-502-5 旧 token / 旧链接**：不做兼容跳转；账号改名同一事务内**删除旧会话**，旧 token 一律 401；旧书签带旧学号时按 404 处理并提示重新登录。落 `server/routes/member.js`（`DELETE FROM sessions` + `sessionsInvalidated:true`）、`server/test/account-rename.test.mjs`。
> - **B-519-3 成功色文字档**：`--status-success-text` 已存在（DS_01 §2.4），不新增；关闭。
> - **B-521-1 SD 判据表**：维持 `CASES` 迁移登记，不回迁 `DS_03 §12`；`DS_03 §12.6` 已是指针，避免双源。
> - **B-522-1 低密度卡**：先收拢「今天 / 归档」重复卡与空白区，不先补内容；用 `density-audit.json` 复测；排入批次 532。

## D-855 2026-11-04 — 乙部余项合并批与长期项收口

> **评议 → 裁定 → 落点**（支书 grill-me 四问后裁定，本批合并为批次 533）：
> - **B-500-7 待办派生服务端化**：先做**最小 Plan B**（服务端只读派生端点 + 客户端切读 + 兼容降级）；**完整 Plan B 的阶段门槛必须登记在乙部**（`B-500-7b`：七类 unsupported 组服务端化 → 纯函数抽零依赖叶子件 → 客户端本地派生摘除 → 读面前置解耦 → 缓存/性能）。落 `server/routes/todo-groups.js`、`docs/src/data/api-adapter.js`、`docs/src/components/record/todo-tab-shell.js`、`CLAUDE.md 乙部`。
> - **B-500-1 第五轮 P2/P3**：**全量对账**——逐条对现行代码机检，仍命中的修掉，已消失的留证据；本批关账。
> - **B-515-6 真缺陷与 e2e**：**9 条 precommit e2e 必须全部跑通**，不得留到发布前；4 条真缺陷中 2 条经探针证伪（写链已改资源 API / 权限判据已含 `deputy-leader`），向导校验与待批复种子补齐。
> - **B-515-5 / B-522-2 长期棘轮**：各迁一批（`text-xs` 23 处 · help.html 532 → 167 处），同批建 / 收紧守卫棘轮（`TEXT_XS_BASELINE`、help.html 从 `allowNew` 改 `false`），两条转持续任务 `C-5` 并移出乙部。
> - 判据 / 落点：`CLAUDE.md 乙部`、`server/test/style-ratchet-guard.test.mjs::Q6`、`server/test/color-ratchet-guard.test.mjs::H7`、`content/04_web_design/design-system/DS_02_TYPE_AND_SIZE.md §3.2.2`。

## D-856 2026-11-04 — 界面信号统一、颜色单一权威与完整 Plan B 一期

> **评议 → 裁定 → 落点**（支书四轮 grill 后裁定，批次 536）：
> - **左条**：删除所有状态型 / 装饰型左侧强调条（hover、选中、当前、状态、提示、装饰）；身份与品牌改圆点 / 徽章，引述改全框 / 底色；只留 1px 结构边。落 `DS_03` SD-25 / §12.11 / §4.2、`DS_04 §5.2`、`UI_REVIEW_CHECKLIST ③-3`、`CASES` CASE-DESIGN-033；守卫 `hover-state-guard::H11`、`ui-control-system-guard::V7`、`ui-contrast-guard::K6` 改判「不得再有状态左条」。
> - **焦点**：沿用 SD-27 / DS_04 §5.7 单环（2px 实线、仅键盘触发、`box-shadow:none`），**不加宽、不收窄、不新增双层环 / 光晕 / 边框叠加**；输入族保持「只变边框」现状。回潮由 `FOCUS-1…5` / `ui-focus-ring::F1–F6` 守住。
> - **颜色**：`styles.css` 为唯一权威；`constants.js` / `tailwind-config.js` 做受守卫镜像（T12/T13 逐值相等）；`about.css` 从 `allowNew` 改 `false`（内容不动）；渲染层彩色 `rgba()` 清零；help 内联徽标改文档页类；`btn-action` / toast 用专用令牌（暗色不覆写，保持浅底深字）。顶栏「写入活动」实底 CTA 按 V-3 保持。
> - **完整 Plan B**：7 类实时组全部服务端化；测试先行＝先用客户端结果做标准答案、再逐字段对账、再加双支部夹具；服务端为默认源，客户端只留展示派生，失败兜底不得生成新业务事实。`B-500-7b-1` 已完成，`B-500-7b-2` 前置已达、**不以上线为前提**。
> - **数据分层**：`CLAUDE.md H32` 增补「服务端算业务事实 / 客户端算展示派生 / 兜底不得生成新事实」。

## D-857 2026-11-07 — CLAUDE 三层恢复、通知受众 fail-closed 与 SD-60 行动行

> **评议 → 裁定 → 落点**（支书 `/plan` 三项要求后裁定，批次 535）：
> - **CLAUDE 三层**：温层从 0 行恢复为「触发式任务表 + H60–H80」；热层 H10–H50、冷层 H90–H100；乙部删除批次历史叙述，完成项整行删除。守卫新增层边界、温层 3–60 行、乙部 ≤18 行且无「已核实完成 / 已清出」、触发表指针 `existsSync`。落 `CLAUDE.md`、`server/test/doc-lifecycle-guard.test.mjs`、`server/test/claude-parallel-audit.test.mjs::C4`、`server/test/ui-preflight-context.test.mjs::P5`。
> - **通知受众 fail-closed**：系统通知无受众＝不可读；广播必须显式 `audience:['all']`；未登录一律不可读；`project-auth-granted` 定向到被赋权人且授权人姓名由服务端按名册复算；存量迁移标 `legacyUnscoped`。落 `docs/src/services/governance/notice.js`、`server/system-notice-kinds.js`、`server/routes/system-notices.js`、`server/scripts/migrate-notice-audience.mjs`、`server/test/notice-audience-failclosed.test.mjs`。
> - **UI 行动行**：SD-60 四类排布（长组件伸缩 / 多短按钮 / 单枚低价值 / 筛选条），`.card-head` ≥641 不换行、标题让位、aside 不拆组；新增 `action-row-wrap-guard`。落 `DS_06 §二`、`DS_03 §4.2`、`docs/src/styles.css`、`CASE-DESIGN-034`。
> - **未登录公共入口**：只研究不改；三方向（A 最小收紧 / B 学院级入口 / C 公共门户）落 `content/04_web_design/evolution/PUBLIC_ENTRANCE.md`，进丙部 V-11 待裁。

## D-858 2026-11-08 — 党委内容域与公共门厅

> **评议 → 裁定 → 落点**（V-11 三方向比选后，支书裁定取 B 学院级公共门厅并同时立党委内容域，批次 536）：
> - **读面**：未登录只看党委公开内容——党委公开通知全文、党委公开活动摘要、公开资料（列表 / 详情 / 下载）与登录入口；登录后看党委与支部并集。党委组织员获得活动写入、下发、公开与多域写权。
> - **数据边界**：党委内容与支部内容同表，以 `ownerScope='committee'` ＋ `branchId='pc-gsm'` 标识；下发目标支部写 `['all']` 或支部 id。支部侧生成副本，副本只改执行字段（时间 / 地点 / 组织者 / 考勤），与原件手动同步，不自动回写；本支部已有副本时，支部列表隐藏党委原件。
> - **公开边界**：`publishScope` 三档（`branch` / `login` / `public`）；`public` 只归党委，必须有未来有效期，撤下与过期一律 fail-closed（匿名接口 404）；公开、撤下、有效期变更与匿名下载写入 `publication_audits` 留痕。
> - **通知与名册**：党委下发到支部的通知限支部内可见，同文重复下发按 24 小时限频；党委可导入支部名册、接收支部上报与提案，处置仍在支部侧。
> - **品牌**：未登录门厅品牌为党徽 ＋「光华管理学院党建平台」，不出现具体支部名、成员姓名、统计卡与工作组。
> - **未选方案**：A 最小收紧（无法承载公开内容）、C 公共门户（超出当前需求）；多支部 Phase 3–4 不以上线为前提，`ALLOW_MULTI_BRANCH` 保持关闭。
> - **落点**：`server/routes/resources/semantic-routes.js`（党委内容语义端点）、`server/routes/resources/branch-scope.js`、`server/routes/public-portal.js`、`server/routes/resources/publication-audit.js`、`docs/index.html`、`content/02_institution/SYSTEM_ROLE_PERMISSION.md §9a.1`、`content/04_web_design/evolution/PUBLIC_ENTRANCE.md`、`content/04_web_design/evolution/ARCHITECTURE_EVOLUTION.md §十`。

## D-859 2026-11-08 — 测试瘦身：结果优先、守卫按需

> **评议 → 裁定 → 落点**（支书 2026-11-08 补充裁定第 3 条，批次 537）：
> - **问题**：`test:daily` 已胀到 255 文件 / 1872 断言 / 约 150s，且**结论与过程混跑**——改一个样式要等全部静态守卫与域回归；同时 `server/package.json` 的 `test:daily` 显式清单长 8518 字符，超过 Windows 命令行 8191 上限，Linux 也因 `set X=1&&` 语法不能跑。
> - **裁定**：测试目的＝**暴露结果错误**；结果正确时不检查过程，结果错误时才按需看过程 ⇒ 四层：`daily` 只留**结果门禁**（权限 / 会话 / 数据契约与迁移 / 核心业务结果 / 构建可运行），`guards` 收**静态守卫**（样式 / 字号 / 颜色 / 动效 / 结构 / 文案 / 文档 / 行号 / 页签密度）按需跑，`precommit`＝daily＋guards＋非核心域回归＋e2e，`weekly` 留慢速普查。**不删任何测试文件或断言**，只改分层与触发方式；precommit / full 仍覆盖全部文件。
> - **读数**：daily 255 → **43 文件 / 294 断言**；guards **93 文件 / 759 断言**；precommit 158 文件（含 38 个 e2e）；weekly 2。daily 墙钟实测 **≈123s（并发 4）/ ≈148s（并发 8）**——**未达 ≤60s**：43 文件串行成本约 500s（bcrypt ＋ SQLite / uploads 写盘），并发不再线性加速；压到 60s 需砍到约 20 个文件，会丢登录 / 权限 / 迁移门禁，故保留覆盖并把差距计入 README。后续提速方向＝降测试内固定成本（共享 bootstrap 夹具 / 测试档降 bcrypt 轮数），不是删判据。
> - **未选方案**：① 继续把守卫留在 daily（改样式即等全量，违背「过程按需」）；② 直接删守卫 / 降 `skip`（丢判据，违反 H25）；③ 只把 daily 压到约 20 个文件换 60 秒（丢登录 / 权限 / 迁移结果门禁）。三条均不取。
> - **落点**：`server/test-tier-registry.mjs`（四层 ＋ 四个预算常量）、`server/scripts/{tier-runner,run-daily,run-guards,run-precommit,run-changed}.mjs`、`server/package.json`（`test:daily` / `test:guards` / `test:precommit` / `test:changed`，去掉 `set X=1&&`）、`server/test/test-tier-guard.test.mjs`（T1/T3/T4/T5）、`server/test/doc-consistency.test.mjs::S16`、`server/test/contract-doc-guard.test.mjs`（新增）、`server/test/test-isolation-guard.test.mjs::I1`、四个自查登记守卫（`claude-parallel-audit::C7` / `container-width-guard::C5` / `lf-bar-structure-guard::L5` / `roster-filter-guard::R5`）、`CLAUDE.md H25`、`server/README.md`、`README-server.md`、`server/AGENTS.md`、`server/test/AGENTS.md`。

## D-860 2026-11-08 — 测试瘦身二阶段与安全 / 体验 / 部署梯度

> **评议 → 裁定 → 落点**（支书要求「评分必须带证据卡、未达证据的检查点不加分」，批次 538；只改评分子本与台账，不改代码）：
> - **测试（83 → 85）**：daily **27 文件 / 207 断言 / 60.9s** 全绿，guards **99 文件 / 791 tests / 96.1s** 全绿；四层 runner 按 `test-tier-registry.mjs` 单一源执行，CI `daily.yml` 接 `test:daily` 与 `deploy-verify`。补的是「分层 runner 可复跑 + 结果门禁达时」。
> - **安全（66 → 78）**：B / E / G 三批证据——`security-hardening` 8/8（G4 名册提案复核 / G5 副本同步复核 / L-09 派发位 403 / v14 生成列与索引 / 读口分页 / 公共下载限频 429）、`multi-branch-read-filter` 9 组、`personal-password` 21/21、上传门党委 201 / 普通成员 403。共享口令仍作回退保留；`ALLOW_MULTI_BRANCH` 仍关闭。
> - **体验（68 → 74）**：C 波 2 条 B 项 ＋ 院级内容动作收敛 ＋ 下发通知空态；F 波 5 个 C 页签 IA 三问出结论（1 归档为 A、4 保留改 CTA）；H 波 5 个用户任务在 1440 / 390 双档 PASS，同批修复 `branch-doc` 与 `references` 院级过滤。**75 暂不授予**：用户任务为自动走查、未获真人签收；未登录资料查询页仍只给登录提示。
> - **部署（73 → 74）**：`deploy/verify-linux.sh` 本地 Git Bash 5/6（`bash -n` / `doctor` / `smoke` / `preflight` 过；`package` 因 msys `tar` 失败），PowerShell `package` 断言过；CI 增 `deploy-verify` job。**75 暂不授予**：CI job 未实跑绿、`package` 在 msys `tar` 未过；**80 需真机**。
> - **业务 79 → 80**：G4 / G5 写入前复核 + v14 审计索引 + 党委公开通知写口。**架构 76 → 77**：契约类落地 + registry runner 单源；行号 / 版本戳维护成本仍在。
> - **未选方案**：① 按「功能已做完」直接给体验 75 / 部署 75（违反「未达证据不加分」）；② 把自动走查记作真人签收（证据不成立）；③ 把 CI job 已配置记作已跑绿。三条均不取。
> - **证据卡**：

| AI 假设 | 人类意图 | 偏差类型 | 泛化规则 |
|---|---|---|---|
| 用户任务走查 PASS 即等于体验达标，可给 75 | 走查是自动取证，真人签收才算体验验收；未登录资料查询页 GAP 未闭不加分 | 证据强度高估（自动 → 人工） | 加分必须写清证据类型；自动走查只能作下限，不得替代真人签收 |
| CI job 已配置即等于部署可验证 | 未实跑绿、`package` 未过即证据不成立 | 配置 ≠ 运行结果 | 部署类加分只认「本机 / CI 实跑读数」，配置只登记不记分 |
| 测试文件减少即等于测试变强 | 分层只改「哪一层跑」，覆盖不减；加分来自结果门禁达时与 runner 单源 | 手段 ≠ 判据 | 测试类加分按「结果门禁读数 + 覆盖未减」计，不按文件数计 |

> **落点**：`.ctx/ENGINEERING_ASSESSMENT.md`（§一 六维与证据行 / §二 各维结论 / §四 L-02·L-09·L-10·L-11·L-12·L-13 / §5.2 当前值）、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/logs/2026-11-EXECUTION_LOG.md`（批次 538）。

## D-861 2026-11-09 — 六维评分批判性修正

> **评议 → 裁定 → 落点**（支书 2026-11-09 要求「六维分数立即修正」，批次 539 波次 S；只改 `.ctx` 台账与评估文档，不改代码 / 不改测试 / 不 commit / 不 bump）：
> - **业务 80 → 79**：D2 只对 3 个计数（`org.roster` 50 = 50、`secretary.group-progress` 3 = 3、`party-committee.branches` 1 = 1）；C2 在 46 页签 **0 pass**（34 skip / 12 exception），只有 `:memory:` 手工往返；`L-16` 表决名单服务端重算未闭。
> - **安全 78 → 77**：上传门代码 `server/routes/uploads.js:68-74` 已用 `requireUploader` 放行 `party-staff`（`security-hardening.test.mjs:304-324` 常驻断言 party-staff 201 / 普通成员 403），但 `server/security/write-policy-matrix.mjs:534-538` 仍登记 `requireCommissioner` / 支委层——唯一机读源与运行期不同批。
> - **体验 74 → 72**：H 波 5 个用户任务实为 **4/5 PASS**（任务 5 未登录资料查询只给登录提示，`R2` GAP）；`B11`（`org.talent` 录入考察沉底）未动；`R1` 台账仍写「只登记不修」，与已修代码不一致。
> - **测试 85 → 83**：daily 60.9s 来自断言 **294 → 207**（12 条域回归移出 daily）；CI `daily` / `deploy-verify` 均无实跑读数；`CLAUDE.md` 乙部 `B-500-7b-2` 仍写「daily 294 断言全绿」。
> - **架构 77 / 部署 74 维持**：本轮无新增可复跑证据。
> - **未选方案**：① 维持原分只加注（等于「已给分不回收」）；② 只调测试分、不动安全 / 体验（同批证据同源，分维口径不一致）；③ 顺手改代码 / 测试 / 版本戳把分补回来（越出「只改台账」授权）。三条均不取。
> - **证据卡**：

| AI 假设 | 人类意图 | 偏差类型 | 泛化规则 |
|---|---|---|---|
| D2「计数对账一致」即可代表业务对账覆盖 | 只有 3 个计数被测，其余未测即未覆盖 | 抽样当全量 | 加分须写明样本量；「对账一致」必须给分母 |
| C2 在 `:memory:` 手工往返一次即写口已覆盖 | 46 页签 C2 0 pass（skip / exception），不能算日常门禁 | 一次性手工当常驻 | 写口覆盖只认常驻 tier 内的 pass，skip / exception 不计 |
| 测试断言减少但时长达标即测试变强 | 60.9s 是覆盖变窄换来的，须同报移出清单 | 手段当判据 | 时长与覆盖必须成对报，只报其一不得加分 |
| 上传门代码改了即安全口径已对齐 | 矩阵仍是唯一机读源，代码先行、矩阵未改即单源破裂 | 实现当权威 | 权限类加减分以「矩阵 ≡ 运行期门」为准，代码先行不算 |
| 自动走查 4/5 可记作 5 个任务全部 PASS | 未登录资料查询 GAP 未闭；自动走查不能替代真人签收 | 证据强度高估 | 体验验收按「任务分母 + 未闭 GAP + 签收人」三项计 |

> **落点**：`.ctx/ENGINEERING_ASSESSMENT.md`（§一 六维与证据行 / §二 2.1·2.2·2.3·2.5 / §5.2）、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md`、`.ctx/evidence/2026-11-08/user-task-test.md`（R1 改准）、`.ctx/TIMESTAMPS.md`。**未改代码 / 测试 / 版本戳，未 commit。**

## D-862 2026-11-09 — 批次 539：待办计算化 + 分工页美学 + 体验 / 部署提分

> **评议 → 裁定 → 落点**（支书 2026-11-09 要求「更新批次 539 最终评分与台账」；只改 `.ctx` 台账与 `CLAUDE.md` 乙部读数，不改代码 / 不 commit / 不 bump）：
> - **业务 79 → 80**：待办「P0 漏提醒」修复——组织委员前置门由「有待办行」改「有成员发展数据」，空 `todos` 库不再吞发展节点 / 半年考察提醒；发展节点 / 半年考察 / 模块周期三类派生迁入 `todo-derive.js` 单一源（`server/routes/todo-groups.js` 删掉约 130 行复刻）；纪检「考勤 / 考察待确认」改由服务端派生（11 类组全同源）；`count === items.length` 成为唯一计数口径（议程派生行另计 `agendaCount`）；演示单据种子行（`todo_seed_*` / `mc-seed-*` / `mcr-seed-*`）纳入 `server/demo-data-guard.js` 的生产演示数据门。**81 不授予**：D2 / C2 覆盖未扩、`L-16` 表决名单重算未闭。
> - **安全维持 77**：`server/security/write-policy-matrix.mjs:534-536` 把 `POST /api/v1/uploads` 登记为 `requireAuth + (party-staff | requireCommissioner)` / `roleGate: 支委层或 party-staff`，唯一机读源与运行期 `requireUploader` 同批一致，补上 `D-861` 的失分项；但多支部读过滤未接线、`ALLOW_MULTI_BRANCH` 仍关闭，**78 不授予**。
> - **体验 72 → 77**：`secretary.work-map` 责任关系由主从两栏改单列对象列表（14 项逐行摊平、行载体走 `list-row.js`、≤640 展开整段说明）；`R2` 未登录资料查询接入匿名门厅读口（`references.js` → `loadPublicPortal`，含匿名下载 / 失败重试 / 「去登录」附注），补上 `D-861` 的 GAP；IA 三条（`party-committee.dispatch` / `leader.write` / `org.member-flow`）落结论；`disc.review` 复盘页动作收敛。**未做**：5 个 B 中 `party-committee.branches` 因既有契约（目录只创建 / 选择）回退。**78 不授予**：真人签收未完成（自动走查 ＋ 截图不计验收）。
> - **测试维持 83**：daily **27 文件 / 210 断言 / 63.5s**、guards **99 文件全绿**；断言 207 → 210 为待办 P0 回归净增，覆盖未缩；`CLAUDE.md` 乙部 `B-500-7b-2` 的「daily 294 断言」同批改准为「daily 210 断言（结果门禁）」。**CI 未实跑，84 不授予**。
> - **架构维持 77**：11 类待办派生收成 `todo-derive.js` 单源；行号 / 版本戳维护成本未降。
> - **部署 74 → 76**：`deploy/package.mjs:269-273` 改在 `OUT_DIR` 下用相对文件名调 `tar`、`deploy/verify-linux.sh:42-48` 用 `cygpath -u` 转 POSIX（修 msys 把 `D:` 当远程主机）；`VERIFY_TMPDIR=D:\…\.tmp` 下 **6/6 · 退出码 0**（语法 3/3 · doctor · 起服务 · smoke --login · preflight strict 阻断 0 / 警告 0 · package 460 文件 / 12.9 MB / 断言 0 命中），PowerShell 侧 package 回归退出 0。**77 / 80 不授予**：GitHub Actions `deploy-verify` 未实跑、真机 `install` / `update` 未验（`L-02`）。
> - **未选方案**：① 把「自动走查 + 截图」记作真人签收换体验 78（证据强度不足）；② 把 `verify-linux` 6/6 记作 CI 已绿、部署给 77（本机无 `gh`、本批不推送）；③ 越过「目录只创建 / 选择」契约强改 `party-committee.branches`（改 IA 契约须先裁定）。三条均不取。
> - **证据卡**：

| AI 假设 | 人类意图 | 偏差类型 | 泛化规则 |
|---|---|---|---|
| 待办提醒有服务端组即覆盖完整 | 前置门以「有待办行」为条件会吞掉提醒，须按业务数据判 | 前置条件当业务判据 | 派生组的启用门必须由业务数据决定，不得由别的派生产物决定 |
| 服务端按客户端口径复刻三类派生可接受 | 复刻即双源，改一处必漏一处；应进同一个叶子件 | 实现形态当单一源 | 派生规则只允许一份实现；双端只能 import，不得复刻 |
| 计数含派生批次行是既有口径 | 计数须等于条目数，附加行数另设字段 | 字段混用 | `count` 只数 `items`；任何附加计数必须有独立字段名 |
| verify 5/6 属环境差异、不必修 | 同一根因同时打中打包与校验两处，须同批修 | 环境归因掩盖根因 | 平台报错先定位根因；同一根因的多处调用须同批修 |
| 部署容器 6/6 等于 CI 已绿 | 未在 GitHub Actions 实跑即无读数，配置不算证据 | 本地等价当远端结果 | 部署加分只认目标环境实跑；本地等价仅作下限 |

> **落点**：`.ctx/ENGINEERING_ASSESSMENT.md`（§一 六维与证据行 / 阻断风险注 / §二 2.1–2.6 / §四 L-02·L-12 / §5.2）、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md §A`、`.ctx/logs/2026-11-EXECUTION_LOG.md`（批次 539）、`.ctx/logs/EXECUTION_LOG_INDEX.md`、`.ctx/TIMESTAMPS.md`、`CLAUDE.md` 乙部 `B-500-7b-2`、`.ctx/evidence/2026-11-09/*/summary.md`。**未改代码 / 测试 / 版本戳，未 commit。**

## D-863 2026-11-10 — 批次 540：前端交互契约与议程 / 表格 / 详情重设计

> **评议 → 裁定 → 落点**（支书 2026-11-10 要求「更新批次 540 判例、评分与台账」；只改文档 / 台账，不改代码、不 commit、不 bump）：
> - **前端交互契约**：待办 / 今天的一行被点后必须发生什么写成契约——每个动作键声明 `mode`（`inline` / `switch` / `direct`）、`kind`、`label` 与六台 `roleOverrides`；`switch` 未命中本台页签时 **fail-closed**（内容区给「本台无该模块」＋ 同义落点），禁 toast-only、禁静默留页、禁整页 `?tab=`。29 类动作 × 6 台已登记，`todo-jump-contract` 全绿。
> - **议程分类与待议池**：来源 → 类型（决策 / 讨论 / 同步）→ 待议池由一份纯函数算（`agenda-classify.js`，六类 ＋ 另纳入两类），客户端与服务端**同源 import**，服务端出 `GET /api/v1/committee/agenda-candidates`；`agenda-classify` 断言六类 × 四反例 × 两端逐项一致 × 双支部过滤。
> - **表格契约**：同列同语义 ≥3 行走 `renderDataTable`；列宽三档、行高 40、`colspan` 插行详情、横滚与首列吸附、列宽拖动、灰字分层；手写 `<table>` 只减不增（`table-contract-guard::T1–T7`）。
> - **详情与分工**：活动详情收为「对象头 → 信息 → 参与 → 议程 → 收口」四段，管理动作进页尾折叠；支部分工视图 4 → 2（责任关系 / 关系矩阵，「按项目」为转置故删除）。
> - **图标着色**：图标只经 `icons.js`；色值只许 `currentColor` / `none` / `var(--token)`；状态色经 `--tint` 取 `-text` 档；hex 扫描含 data-URI 的 `%23`（`icon-color-guard::G1–G5`）。`sidebar` / `person-picker` / `custom-select` / `archive-entry` 四处字面色同批收口。
> - **六维评分**：业务 **80 → 81**（议程链路同源分类，残项 `L-16` 未闭）；安全 **77**（本批不动写口与读面）；体验 **77 → 78**（跳转 / 议程 / 表格 / 详情 / 概况与分工 / SVG 六组落地，**80 不授予**：真人 5 任务签收未完成）；测试 **83 → 84**（daily 29 / 233 / 77.0s、guards 101 / 809，**85 不授予**：CI 未实跑）；架构 **77 → 78**（三份契约 ＋ 两处共享纯函数）；部署 **76**（无新增目标环境证据）。
> - **未选方案**：① 把「自动走查 ＋ 双档截图」记作真人签收换体验 80（证据强度不足）；② 把本机分层读数记作 CI 已绿换测试 85（配置与本地等价都不计）；③ 为凑分把 `L-16` 表决名单重算顺手写进服务端（越出「只改台账」授权，且须支书先定口径）。三条均不取。
> - **证据卡**：

| AI 假设 | 人类意图 | 偏差类型 | 泛化规则 |
|---|---|---|---|
| 待办点不动时弹一句 toast 也算「有反馈」 | 点在待办行上，用户要的是「到得了」；本台没有该模块时必须给出同义落点 | 反馈当落点 | 交互契约按「点了之后必须发生什么」写；未命中一律 fail-closed ＋ 同义落点，toast 不作兜底 |
| 同一事项在客户端判一次、服务端再判一次，各写一份类型即可 | 来源与类型只允许一份实现，两端 import 同一函数 | 双源并存 | 跨端派生必须同源 import；新增来源同批改契约、分类表与验收 |
| 表格各页手写 `<table>` 更自由，样式可以局部调 | 同列同语义 ≥3 行必须走同一组件出口；列宽 / 行高 / 截断只许一套 | 局部自写当灵活 | 组件出口纪律（`H31`）适用于表格；手写存量按棘轮只减不增并带反例守卫 |
| 详情页把信息全摊开就是「信息全」 | 首屏按事项轴分段，管理动作退到页尾；块数以「一眼看到主路径」为准 | 信息量当信息架构 | 块数判据同样适用于页面（详情页纳入 SD-57 同族）；超限部分折叠到页尾 |
| 同一份数据多给几种排法，用户总能找到顺手的 | 同一问句的另一种排法不立新视图；转置、平铺、矩阵各留一套只会增加选择成本 | 排列当问句 | 视图数按「问句数」计；同一问句的另一种排法并入已有视图的行内展开 |
| 图标用色只要「点缀色允许」就够了 | 同句后半要求「不单独承担状态语义，须同时有文字标签」 | 半句引用 | 带例外的规范须整句引完「允许 ＋ 例外 ＋ 兜底」（判例 `CASE-AI-009`） |

> **落点**：`content/04_web_design/design-system/CASES.md`（CASE-DESIGN-036…041）、`content/05_ai_coding/CASES.md`（CASE-AI-009）、`content/03_doc_system/CASES_INDEX.md`（＋6 design / ＋1 ai，域入口计数同步）、`.ctx/REVIEW_QUEUE.md`（四条新检查要点）、`.ctx/ENGINEERING_ASSESSMENT.md`（§一 / §二 2.1–2.6 / §四 L-12 / §5.2）、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md §A`、`.ctx/logs/2026-11-EXECUTION_LOG.md`（批次 540）、`.ctx/logs/EXECUTION_LOG_INDEX.md`、`.ctx/TIMESTAMPS.md`。**未改代码 / 测试 / 版本戳，未 commit。**

## D-864 2026-11-10 — 批次 541：全仓漏网之鱼审计与 P2 统一清理

> **评议 → 裁定 → 落点**（支书 2026-11-10 要求「更新批次 541 最终评分与台账」；本批只改文档 / 台账，不改代码、不 commit、不 bump）：
> - **审计口径**：本轮按「全仓漏网之鱼」重扫——页签全量审计、代码健康评审余项与批次 540 收尾 P2 一并进同一张台账，按 **A / B / C / D / E 五类**分拣，**31 条**：A 11（本批已修）· B 11（带触发条件）· C 2（误报关闭）· D 4（重复，并入宿主）· E 3（不构成工程任务，出表）。台账＝`.ctx/evidence/2026-11-10/p2-cleanup-ledger.md`；B 类落 `.ctx/REVIEW_QUEUE.md`（`B-541-1…11`）。
> - **分拣判据（布尔化）**：A 类＝真缺陷或判据被写坏且本批可修；B 类＝事实成立但开通条件未成立，**必须写触发**，触发未成立不得开工；C 类＝复核证据不成立，关闭不再复核；D 类＝与他条重复或已被常驻守卫覆盖；E 类＝不是工程任务（口径 / 节奏 / 冻结件 / 只能支书本人操作）。**禁止把 B 类当 A 类顺手改**，也禁止把 C 类挂账。
> - **本轮修复面**：① P0——今天页定位键改聚合组键 `groupKey`（`today-tab.js`，待办本体 id 不是行键），支书台考勤 / 考察 / 复盘补同义落点（`todo-actions.js`，支书台无该页签时不再落到「意见反馈」）；② 数据——应到口径单一源 `roster-eligibility.js`（滞留保留身份、应到剔除；已转出前置剔除）、服务端按支部 `config.policyOverrides` 算有效策略（`todo-groups.js`）、专班 `sourceType` 写入口径；③ 安全——公共门厅过期 / 缺失有效期一律 404 fail-closed（`public-portal.js`）、定向通知与支委层兜底同时比对支部（`notice.js`）；④ 守卫与判据——`icon-color-guard` 白名单只免生成点、`styles.css` data-URI hex 退场、判例与 `F10` 对齐、SD-62…SD-65 回填、跳转契约改精确等值并补最小 DOM 真渲、首屏块数改结构化计数、议程页禁本地自判；⑤ P2 S 项——制度下发 409、无附件不出下载链、限频表清理、提案迁移 v15 唯一、档案 422、枚举 422、审计基线、F6 误报复核；⑥ `G-1…G-8` 守卫补齐。
> - **六维评分**：业务 **81 → 82**（应到口径 / `policyOverrides` / `sourceType` / P2 数据项修复；**83 不授予**：`L-16` 表决名单重算未闭、D2 / C2 覆盖未扩）；安全 **77 → 79**（过期 `public` 与定向通知越读修复；**80 不授予**：多支部读过滤未接线、`ALLOW_MULTI_BRANCH` 仍关闭、门函数断言未补）；体验 **78 → 79**（A 类 11 条与今日 / 支书台落点落地；**80 不授予**：真人 5 任务签收仍未完成）；测试 **84 维持**（daily **29 文件 / 246 断言 / 101.6s**、guards **101 文件 / 809 tests / 152.9s** 全绿；**85 不授予**：CI 两 job 仍未实跑）；架构 **78 → 79**（待办读权限单源 `todo-read-policy.mjs`、P2 五类台账、契约 / 守卫同批补齐；**80 不授予**：行号 / 版本戳维护成本未降）；部署 **76 维持**（本批不动 `deploy/**` 与运行档，CI `deploy-verify` 未实跑）。
> - **审计未取终摘要**：`audit-tabs --all` 全量超时未出 summary；本次读数沿用守卫代理报告 **P0 0 / P1 0**，并新增 **3 条真实 P2 基线漂移**（`secretary.calendar` 10 vs 3、`secretary.report-up` 14 vs 4、`visitor.activities` 9 vs 3），登记 `L-22` / `B-541-1`，待支书裁定「按 DOM 实测重基线」。**不盲改 `TAB_BLOCK_BASELINE`**。
> - **未选方案**：① 按 DOM 实测直接改三处 `TAB_BLOCK_BASELINE` 把 P2 清零（会把真漂移洗白，且基线是「实测 ↔ 登记」的锚点）；② 把 B 类 11 条并入本批一起改（开通条件未成立，等于绕过触发条件）；③ 用全量审计未跑完为由把 P2 记 0（未覆盖不等于无问题）。三条均不取。
> - **证据卡**：

| AI 假设 | 人类意图 | 偏差类型 | 泛化规则 |
|---|---|---|---|
| 全量审计没跑完，先按「无新增问题」记账 | 没跑完只能说明没覆盖，必须显式写出缺口与替代证据来源 | 未覆盖当无问题 | 审计未出 summary 时只认替代报告并标注覆盖缺口，P2 数不得回落 |
| 基线漂移把 `TAB_BLOCK_BASELINE` 改成 DOM 实测就修好了 | 基线是「实测 ↔ 登记」的比对锚点，盲改会把真漂移洗白 | 同步当修复 | 漂移先定口径（重基线 / 收块）再由支书裁定，裁定前不得动基线 |
| P2 清单逐条修完即可清空 | P2 须按 A/B/C/D/E 分拣，B 类留队列并写触发条件 | 修完当关账 | 清账按类落处置；B 类未写触发即视为未分拣 |
| 过期内容只要不在列表里露出就够 | 过期 / 缺失有效期一律视为不公开，服务端 404 fail-closed | 状态标签当权限 | 可见性判据必须进服务端读口，缺一即拒绝，不给探测差异 |
| 定向通知 `audience` 命中即可读 | 定向通知还须比对支部，命中只是必要条件之一 | 命中一项当全条件 | 多条件可见性逐条判，任一缺失即不可读 |

> **落点**：`.ctx/evidence/2026-11-10/p2-cleanup-ledger.md`（分拣与已修勾选）、`.ctx/REVIEW_QUEUE.md`（`B-541-1…11`）、`.ctx/ENGINEERING_ASSESSMENT.md`（§一 / §二 2.1–2.6 / §四 `L-12`·`L-22` / §5.2）、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md §A`、`.ctx/logs/2026-11-EXECUTION_LOG.md`（批次 541）、`.ctx/logs/EXECUTION_LOG_INDEX.md`、`.ctx/TIMESTAMPS.md`。**未改代码 / 测试 / 版本戳，未 commit。**

## D-865 2026-11-11 — 六维评分保守回调

> **评议 → 裁定 → 落点**（支书 2026-11-11 要求「六维评分更保守」；只改 `.ctx` 文档 / 台账，不改代码、不 commit、不 bump）：
> - **业务与数据 82 → 81**：工作组 / 活动 / 专班三层关系仍有口径冲突（专班是否独立成层、工作组与活动挂靠哪层未统一）；党小组台账判据与专班考勤口径未统一；`L-16` 表决名单服务端重算未闭；D2 只对 3 个计数、C2 在 46 页签 0 pass。批次 541 的应到口径单源、`policyOverrides`、`sourceType` 与四项 P2 数据修复仍计在基线内，不撤销。**需补证据**：三层关系与党小组 / 专班口径判据表落 content、D2 全量分母、C2 逐页签 pass。
> - **安全与权限 79 → 78**：过期 `public` 与定向通知两处越读已修，但多支部读过滤未接线到生产读面、共享口令回退仍在、CI 两个 job 未跑、门函数 ≡ 角色集合断言未补。**需补证据**：读过滤接读面后复核 0 known-risk、门函数断言、共享口令退出回退的部署证据、CI run id。
> - **最小三成本体验 79 → 78**：P2 三处真实块数漂移（`secretary.calendar` 10 vs 3、`secretary.report-up` 14 vs 4、`visitor.activities` 9 vs 3）说明块数口径可漂移而未被日常审计发现；真人 5 任务签收未完成。**需补证据**：`L-22` 裁定后块数不再漂移、真人签收 5 个用户任务（签收人 ＋ 日期）。
> - **测试与发布质量 84 → 83**：daily **246 断言 / 101.6s**、guards **809 tests / 166.3s** 全绿，但 CI 两个 job 未实跑；P2 基线漂移说明审计仍有盲区。**需补证据**：CI 首跑绿（run id / 日志）、P2 裁定后基线稳定。
> - **架构与可维护性 79 → 78**：对象模型（工作组 / 活动 / 专班 / 党小组）边界未定，三层挂靠关系仍在台账、读面与设计稿各写一份；待办读权限与应到口径两条单源已改善。**需补证据**：对象模型边界判据表、行号 / 版本戳维护成本下降的读数。
> - **运行、部署与跨组织复用 76 维持**：无新增目标环境证据，`deploy/verify-linux.sh` 6/6 读数继续有效。
> - **未选方案**：① 维持 `D-864` 分数只加注（同批证据已指出多层口径未统一，只加注等于不回收）；② 只回调个别维度、其余维持（同源证据跨维，分维口径不一致）；③ 顺手改代码 / 测试 / 契约把分补回来（越出「只改 `.ctx` 台账」授权）。三条均不取。
> - **证据卡**：

| AI 假设 | 人类意图 | 偏差类型 | 泛化规则 |
|---|---|---|---|
| 三条单源收口即可代表对象模型已经定清 | 工作组 / 活动 / 专班 / 党小组的层级与挂靠关系仍是各写一份，单源只覆盖其中一条链路 | 局部单源当全局定清 | 对象模型的加减分以「层级与挂靠关系有一份判据表」为准，不以单条链路收口替代 |
| 权威读数全绿即可维持高分 | 审计仍有盲区（P2 三处真实漂移未被日常发现），CI 未跑即无跨环境证据 | 读数全绿当覆盖完整 | 测试 / 体验分须同时给「绿读数 ＋ 覆盖盲区 ＋ CI 读数」，缺一不得维持原分 |
| 多支部开关关闭、写门未放宽即可按原分记账 | 读过滤未接线、共享口令回退仍在，风险仍在生产侧 | 未放宽当已闭环 | 安全分按「风险项是否闭环」计，不以「本批没有放宽」计 |
| 上批给过的分默认延续 | 分是当前证据的成熟度，证据不足即回调 | 存量分数当既得 | 每轮按证据重算，回调必须写「为何回调 ＋ 需补证据」，不得静默保留 |

> **落点**：`.ctx/ENGINEERING_ASSESSMENT.md`（§一 六维与证据行 / 阻断风险注 / §二 2.1–2.6 / §5.2）、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md §A`、`.ctx/logs/DECISION_LOG.md`（月度索引）、`.ctx/TIMESTAMPS.md`。**未改代码 / 测试 / 版本戳，未 commit。**
>
## D-866 2026-11-11 — 产品对象模型 / 组长权限 / 上会广播 / URL 形态

> **评议 → 裁定**（支书 2026-11-11 四项选择；本条目只记录裁定，不含实现）：
> - **工作组对象模型**：采纳「**党小组 → 活动 / 专班 → 工作组**」三层；工作组不设「指导支委」。与仓库现状的差异：现行 `DATA_MODEL` 把活动 / 专班当业务层、工作组当执行载体、党小组当独立组织单元，三层顺序与挂靠关系没有一份判据表；本裁定把党小组置为组织归属层，活动 / 专班挂 `hostGroupId`，工作组挂活动 / 专班 `workgroupId`，不再加指导支委字段。
> - **党小组组长**：采纳 A「组内全权 ＋ 支部提案」：本组活动建 / 改 / 考勤 / 材料 / 归档 / 通知 / 工作组全权；支部级活动只可提案，不直接发布。
> - **上会与广播**：采纳 A「统一上会事项 ＋ 回执」：保留八类来源；状态 `pending→queued→on-agenda→decided→closed/rejected`；回执到提案人，排期到支委，决议通知支委 ＋ 提案人 ＋ 受影响人；建会收口支书 / 副支书，其他支委可提案。
> - **URL 形态**：采纳 B「去后缀 ＋ 兼容」：服务端已支持无后缀（`express.static extensions:['html']`）；只改链接生成层 `page-url.js` / `object-route.js`，旧 `.html` 保持 200，不做 301、不目录化、不改 SPA，开关可回滚。
> - **未选方案**：工作组 B 活动容器 / C 统一 WorkItem；组长 B 提案＋支书发布 / C 共管；上会 B 只支委可报 / C 任何角色＋附议；URL A 只美化手输 / C 彻底 SPA。理由见 2026-11-11 产品调研：B/C 分别带来专班表合并、第二套报备、提案实体与迁移成本；A URL 不解决站内链接，C 会触发 26 页入口与冻结件重做。
> - **落点**：待写产品设计稿（对象模型判据表、权限矩阵、上会状态机、URL 生成单一源）；本条目**未改代码 / 未 commit / 未 bump**。

## D-867 2026-11-11 — 三项子裁定 ＋ URL B 实施

> **评议 → 裁定 → 落点**（支书 2026-11-11 三项追问的选择；URL 取「先做」）：
> - **支部级专班**：存在。`taskforces.hostGroupId` 可空；支部级专班 `organizingScope='branch'`、`hostGroupId=null`，承办方记为支委会；与支部级活动同构。
> - **决议默认受众**：支委层 ＋ 提案人 ＋ 受影响人；全支部知悉须由支书在记录决议时显式勾选。
> - **组长提案可见性**：全体支委可见（统一事项池）；事项池读权限保持 `requireCommissioner`，组长只新增提交口。
> - **URL B 实施**：`page-url.js::pageHref()` 为唯一后缀变换；`resolveDocumentUrl()` 内联调用；`object-route.js` 详情页去后缀；登录 / 登出 / 深链 / 跨台重定向等 `location` 调用统一经 `pageHref()`；`link-normalize.js` 在侧栏与登录页安装，对初始 DOM 与新增节点统一改写站内锚点。`help` / `about` 冻结面跳过；旧 `.html` 保持 200，不做 301；回滚只改 `URL_STYLE`。
> - **未选方案**：① 只改静态 `href`（`docs` 内 375 处 / 100 文件，测试断言 751 处，分类成本与回归面过大）；② 301 到无后缀（地址栏仍显示 `.html` 的旧链接不会变短，且多一次跳转）；③ 彻底 SPA（越出本轮范围，触发 26 页入口重做）。
> - **读数**：`test:guards` **101 文件全绿 / 101.8s**；`test:daily` **29 文件 / 246 断言 / 73.7s** 全绿；真机（Playwright）登录后 URL＝`http://localhost:3000/workspace/secretary?tab=today`，站内 `.html` 锚点剩余 **0**（`help` / `about` 除外）。
> - **落点**：`docs/src/core/base/page-url.js`、`docs/src/core/base/link-normalize.js`（新）、`docs/src/core/domain/object-route.js`、`docs/src/components/shell/{sidebar,header,tab-bar,workspace-shell}.js`、`docs/src/entries/**` 重定向点、`server/test/**` 期望值；设计稿 `content/04_web_design/evolution/OBJECT_MODEL_AND_COMMITTEE_FLOW.md §五 / §七`。

## D-868 2026-11-11 — 对象模型落地（专班承办方 + 工作组挂靠唯一）

> **评议 → 裁定 → 落点**（支书要求「研究清楚活动 / 专班 / 工作组关系」后实施）：
> - **关系定案**：活动与专班是两类并列业务对象，互不挂靠；工作组是二者各自 1:1 的执行载体，不是第三类业务对象，也不是中间层；党小组是承办归属层。
> - **专班补字段**：`organizingScope`（`party-group|branch|null`）、`hostGroupId`（条件必填）、`legacyScope`（历史缺省标记）、`scopeFilledBy/At`（补选留痕）。新记录必须显式选择承办方，不猜；历史缺省显示「待补」，由组织委员 / 支书一次性补选后锁死。
> - **工作组挂靠**：`kind === sourceType`、`sourceId` 非空且指向同支部真实行；不新增 `activityId/taskforceId` 第二套键。
> - **专班不产生考勤**：`work-map.js` 专班产出改为 `['考察','材料']`。
> - **落点**：`content/04_web_design/data/DATA_MODEL.md §附二`、`server/routes/resources/workgroup-routes.js`、`server/routes/resources/index.js`、`docs/src/services/activity/taskforce.js`、`docs/src/entries/tabs/org/taskforce-tab.js`、`docs/src/core/domain/work-map.js`、`server/test/object-model-guard.test.mjs`。

## D-869 2026-11-11 — 支委提案（统一上会事项）与回执

> **评议 → 裁定 → 落点**：
> - **实体**：新增 `committee_proposals` / `committee_proposal_events`（schema v16，运行时域，种子为空）。
> - **状态机**：`pending → queued → on-agenda → decided → closed|rejected`；纯函数单一源 `docs/src/core/domain/committee-proposal.js`，非法迁移返回 `null`。
> - **权限**：组长 / 副组长可提；支委可受理 / 驳回；支书 / 副支书可排期 / 决议 / 归档；来源对象与会议均须同支部。
> - **议程**：只收 `queued` 提案，按现有「意见反馈」类落池，附 `proposalId/proposedBy`，不新增第九类。
> - **回执**：6 个系统通知 kind；提交 → 支委层，受理 / 驳回 / 归档 → 提案人，排期 / 决议 → 支委层 ＋ 提案人 ＋ 受影响人。
> - **决议回写**：`passed` 且无 `sourceId` 时生成同支部 `draft` 活动 / 专班并回指；已有对象不改状态，避免绕过既有审批门。
> - **落点**：`server/routes/committee-proposals.js`（新）、`server/db.js` v16、`server/data/domain-contract.mjs`、`server/system-notice-kinds.js`、`server/routes/system-notices.js`、`server/routes/committee.js`、`docs/src/services/governance/committee-proposal.js`（新）、`docs/src/entries/tabs/{leader/overview-tab,secretary/committee-meeting-tab}.js`、`server/test/committee-proposal-{state,routes}.test.mjs`。

## D-870 2026-11-12 — 三台专项探查 P0 收口

> **评议 → 裁定 → 落点**：
> - **提案 ↔ 议程单一事实**：`decide` 在事务内回写会议议程项 `result`；`recordAgendaResult` 对 `kinds:['proposal']` 只转发 `decide`，不二次写；排期幂等；`canRead` 纳入 `affectedPersonIds`。
> - **支委会写门**：建会 / 改议程 / 记录决议仅支书 / 副支书（党委 `party-staff` 保留入口）；普通活动写权不动，进一步收紧留丙部。
> - **报表读权**：`GET /report/export`、`GET /report/:domain` 收为支书 / 副支书 / 组织委员 / 党委；宣传与纪检委员不默认放开。
> - **宣传台闭环权**：看板移除「确认完成」，活动结束权归组织者 / 支书；专班收尾提示保留。
> - **组长进展读口**：组长仅本组、支委层看支部、其他角色 403；组归属单一源 `party-group-scope.js`。
> - **Harness**：M7/M8 迁移期望由 `SCHEMA_VERSION` 派生；S6 台账行号全量同步；新增写门矩阵 evidence 行号守卫。
> - **未选**：报表放开给全部支委（隐私面过大）；建会写门连普通活动一并收紧（误伤归档 / 议程链）；组长范围算法本批迁服务端（改动面过大，只先加读门）。
> - **落点**：`server/routes/committee-proposals.js`、`resources/gates.js`、`resources/index.js`、`report.js`、`leader-progress.js`、`docs/src/services/activity/agenda-follow-up.js`、`docs/src/services/governance/committee-proposal.js`、`docs/src/entries/tabs/prop/kanban-tab.js`、`docs/src/core/domain/party-group-scope.js`（新）、`server/test/{committee-flow-guard,committee-meeting-gate,report-read-gate,leader-progress-gate,prop-kanban-scope,write-policy-evidence-guard}.test.mjs`（新）。

## D-871 2026-11-13 — 547 边界闭环（真机流程 / 消息页 / issue-unread）

> **评议 → 裁定 → 落点**：
> - 专班三条真机流失败根因＝写块在默认收起的 `<details>` 内；修测试 `open` 链先点 `summary`，不改产品。
> - `messages-entry.js` 使用 `emptyStateHtml` 漏 import，独立页抛 `pageerror`、写私信按钮不渲染；补 import。
> - `issue-unread` 的 `secretary-review` 保留键此前只允许提交人 / 被指派人写；清支书角标是支书 / 副支书的读后动作 ⇒ 允许其写 `unread:false`，其余角色仍 403。
> - 落点：`server/test/form-loop-registry.mjs`、`docs/src/entries/pages/messages-entry.js`、`server/routes/resources/semantic-routes.js`、`server/security/write-policy-matrix.mjs`、`server/test/issue-unread-gate.test.mjs`。

## D-872 2026-11-13 — L-16 表决名单采「建会冻结快照」

> **评议 → 裁定 → 落点**：支书在对话中裁定：建会时按 `users` + 组织归属算一次 `voteConfig.voterIds` 并冻结；会议期间不随组织变动，组织变动下次建会生效。**未选**：每次读时重算（同一会议名单前后可能变化，需处理已投票但失去资格的人）；冻结+变更重算（实现与审计最复杂）。落点：`server/routes/committee.js`（待实现）、`.ctx/REVIEW_QUEUE.md` `B-541-5`、`EA L-16`。

## D-873 2026-11-13 — L-22 / B-541-1 三处 IA 块数按实测重基线

> **评议 → 裁定 → 落点**：支书在对话中裁定：`secretary.calendar` 10 / `secretary.report-up` 14 / `visitor.activities` 9 按 DOM 实测重基线，改 `TAB_BLOCK_BASELINE` 三处并复核例外理由。**未选**：收拢 UI 到 3/4/3（改动面大、可能删有用入口）；分页签处理（需逐页评审）。落点：`server/test/style-baseline.mjs::TAB_BLOCK_BASELINE`（待实现）、`.ctx/REVIEW_QUEUE.md` `B-541-1`、`EA L-22`。

## D-874 2026-11-14 — D-873 复核：三处块数 10/14/9 为探针误报，改探针口径、基线不改

> **评议 → 裁定 → 落点**：实现 D-873 前先证伪——`10 / 14 / 9` 逐条拆开是行内节点：`secretary.calendar` 10 = 9 个图例行内 `span` + 1 张卡；`visitor.activities` 9 = 8 个 SVG 节点（`line`/`rect`/`circle`）+ 1 张卡；`secretary.report-up` 14 = 3 张卡 + 1 个 `.disclosure-host` + 10 个列表行内 `span`/`p`。根因：`dom-probe.mjs::expandBlocks` 把「无子元素的行内叶子」也 push 成顶层块，与自身口径（块＝语义容器）不符。支书裁定「先修探针再按真实块数复核」→ 探针改为「子树有语义容器就只认语义容器；一个都没有时容器整体算 1 块」；修后实测 **2 / 4 / 2**（差额落在表头口径：基线含页头、探针排除页头），三处均 ≤ 4，按 `D-838` 保持 `TAB_BLOCK_BASELINE` 不改，L-22 / `B-541-1` 以「探针误报」关闭。**未选**：按字面登记 10/14/9（把行内元素固化成块定义，日后密度问题不告警）；只修探针不关 L-22（留僵尸条目）。落点：`server/scripts/audit/dom-probe.mjs`、`.ctx/evidence/2026-11-14/d873-block-remeasure.md`、`.ctx/ENGINEERING_ASSESSMENT.md §四 L-22`。

## D-875 2026-11-14 — 提交 / 分支 / 台账三项纪律加固

> **评议 → 裁定 → 落点**：支书指出三处 harness 缺口并裁定：① **提交粒度**——每批 1–3 个按逻辑拆分的 commit（学批次 515 / 516），禁止为回填 hash 追加第二个 commit；执行日志不落 commit hash，改动事实用 `git log --grep "批次 N｜"` 检索；收尾跑 `server/scripts/check-batch-commits.mjs` 自检。② **分支与合并**——`release/2026-11-launch` 自批次 523 累积、30 commit 领先 main 且无远端；取「达标后合并回 main」：合并门槛＝六维均 ≥80 ＋ `test:full` 绿 ＋ `audit-tabs --all` P0/P1=0 ＋ 支书确认；合并后回 main 直做，下一个发布点再开新分支；push 必须支书确认。③ **乙部门槛**——`B-500-7b-2` 与 `B-522-1` 标注「六维均 ≥80 后启动」（当前 81 / 78 / 78 / 83 / 78 / 76）。**未选**：立即合并（失去发布隔离、回滚粒度粗）；长期续用同一条 release 分支（main 长期滞后）；把 5 条 perf P2 升级为真问题（真机重测 p50 2–3ms、不复现）。落点：`CLAUDE.md H20.3 / H20.5 / H26.1 / 乙部`、`content/05_ai_coding/{DOCUMENT_GOVERNANCE,CONTEXT_MANAGEMENT}.md`、`server/scripts/check-batch-commits.mjs`、`.ctx/evidence/2026-11-14/p2-perf-recheck.md`、`.ctx/ACTIVE_CONTEXT.md §1 / §3`。

## D-876 2026-11-15 — 删除活动保留报名 / 表决留痕行 + 活动快照

> **评议 → 裁定 → 落点**：跨层专项发现活动删除事务级联物理删除 `signups` 与 `agenda_votes`，与既有判据「报名记录须保留；只能撤回 / 取消 / 作废，不得物理删除」冲突。支书裁定取「**保留留痕行 + 快照**」：删除活动时两类行不删，同事务写入 `activitySnapshot { id, title, date, type, scenarioId, deletedAt }`，活动本身仍可物理删除；匿名表决仍不得出现 `personId→选项` 映射。**未选**：禁止删除有记录的活动（支书误建时清理成本过高）；活动软删除（读口 / 导出 / 统计全要加过滤，改动面最大）。落点：`server/routes/resources/index.js::deleteActivityCascade`、`docs/src/data/mock-adapter.js`（前端 mock 同口径）、`README-server.md §5.5/§6.1`、`content/04_web_design/data/DATA_MODEL.md`、`server/test/activity-delete.test.mjs`。

## D-877 2026-11-15 — 六维按行业基线严格重评（门槛不降，本批不合并）

> **评议 → 裁定 → 落点**：支书令「重新探查评分，用行业要求约束，做到批判性、严格、不过度自信，该下调就下调；门槛不降」。按 `ENGINEERING_ASSESSMENT §一 行业基线` 重打：业务 **76**（81→76）、安全 **68**（78→68）、体验 **72**（78→72）、测试 **70**（83→70）、架构 **72**（78→72）、部署 **65**（76→65），**六维均 <80 ⇒ 不满足 `H20.5`，未合并回 main**。硬扣分：`npm audit --omit=dev` 4 条（1 critical `proxy-addr` / 2 high `body-parser`·`nodemailer` / 1 moderate `qs`）；CI 仅 `daily.yml`（precommit/full/audit 未进 CI）；`test:full` 1489s > H25 1200s；`L-02` Linux 真机未验；无 observability；无 a11y 常驻守卫；双算派生未摘（`B-500-7b-2`）。**未选**：维持旧分（掩盖 critical 依赖与 CI 缺口）；为凑合并门槛上调（违背支书「该降就降」）。落点：`ENGINEERING_ASSESSMENT §一/§二`、`.ctx/ACTIVE_CONTEXT.md §1/§3`。

## D-878 2026-11-15 — 六维补齐后重评：78 / 78 / 78 / 74 / 76 / 74（仍 <80，继续不合并）

> **评议 → 裁定 → 落点**：支书批准 `close-six-dim-gaps` spec，按「M1 敢用 → M2 好用 → M3 可交接」补齐；补完按**同一行业基线**重评：业务 **78**、安全 **78**、体验 **78**、测试 **74**、架构 **76**、部署 **74**，**六维仍均 <80 ⇒ 继续不合并回 main**（门禁不降，不为凑分上调）。已补证据：`npm audit --omit=dev` **0**；46 页签 **P0 0 / P1 0 / P2 0**（审计工具修复后 191s 真实读数）；匿名 `GET /archiveRecords` 越读修复；支部解析 fail-closed 且 `todo-groups` 与 `todos` 同判；党委进入支部服务端只读（403 `readOnly:true` 四条写口实测）＋ `branch_visits` 留痕（v17）；结构化日志 / 浅深健康检查 / 指标 / 30 分钟节流告警 / 备份每日巡跑 / systemd unit＋timer；恢复演练 57 表 · 864256 B · integrity 前后各一次 ok · exit 0；daily **254**、guards **109 文件 / 836**、夜间四片矩阵已配置。**未给 80 的四条硬缺口**：① CI 无 run id（未推送）、无安全扫描；② `test:full` 自 1489s 后未重跑、无覆盖率、flake 无隔离；③ `L-02` Linux 真机 install/update/preflight 未验、timer 未实触发；④ 共享口令回退（`L-11`）、routes 仍 87 处 / docs 77 处回落未清、无类型检查、真机签收（T11）未完成。**未选**：按「大部分完成」给 80（违背支书「该降就降、门槛不降」）；把多支部整体关掉当完成（违背「N=1 是特例」裁定）。落点：`ENGINEERING_ASSESSMENT §一/§二`、`.ctx/ACTIVE_CONTEXT.md §1/§3`、`.ctx/logs/2026-11-EXECUTION_LOG.md` 批次 554–558。

## D-879 2026-11-16 — 壳层顺手与「数字说真话」：六维 79 / 79 / 80 / 75 / 77 / 74（仍不合并）

> **评议 → 裁定 → 落点**：支书自查指出「页头与页签命中区偏小、侧栏与页签 12px」，并令其后的全栈探查继续找出可改进点。三路取证后逐条请支书裁定：壳层**全局**（页头 / 页签 / 侧栏页脚两档 44px＋13px，卡片与表格分批）；计算**八条全修**；三处支部越权**本轮一并堵**；列表**硬上限 2000 ＋ 水合不截断**（支书质疑 500 过小：200 人支部年考勤约 6000 行）。业务口径四条另裁：未录＝「待录入」且导出留空、表决分母保持冻结并单列「已转出，不计」、`in_progress` 不计逾期但单列「已过截止」、上报按本地日＋CSV 日期列。**落点**：`docs/src/styles.css`、`components/shell/tab-bar.js`、`core/base/date.js`、`services/governance/secretary-overview.js`、`services/activity/{attendance,vote-config,committee-vote}.js`、`server/services/reporting.js`、`server/routes/{uploads.js,resources/{index,gates,semantic-routes,write-validation}.js}`、`server/test/{date-canon-guard,multi-branch-five-proof,resource-write-validation-guard}`。**结论**：六维 **79 / 79 / 80 / 75 / 77 / 74**，仍有四维 <80（架构 77 / 测试 75 / 部署 74 / 业务·安全 79）⇒ **继续不合并**。**未选**：只改移动端（两档分叉）；统一 500（数据截断风险）；把「已转出」按实时应到重算（表决结果不可回溯）。

## D-880 2026-11-17 — 字段错配 / 安全边界 / help / 乐观锁：六维 81 / 80 / 81 / 76 / 78 / 74（仍不合并）

> **评议 → 裁定 → 落点**：支书令「继续查前端、后端、计算与显示逻辑，特别是姓名写成学号这类张冠李戴；更新 help 对齐前沿能力」。三路只读审计（字段错配 / help / 全栈逻辑）后逐条请支书裁定：① 五项字段错配**全修并加契约字段守卫**；② 契约枚举冲突**以实现为准改契约**（`branches: active|inactive`、工作组成员 `active|removed`）；③ 并发整行覆盖做**全资源 `If-Match`**（缺头 428 / 过期 409＋`latest`），`updatedAt` 打底取**应用层回填＋写路径统一**（不加 schema 列）；④ 批次拆为 **562（正确性与安全）/ 563（help）/ 564（乐观锁）** 三条 commit；⑤ help **功能/流程优先、技术压后**；⑥ 三项偏好（空态下一步、门厅截断提示、跨组口径服务端化）全部纳入。**落点**：`docs/src/services/{governance/todo,member/person,governance/issues}.js`、`components/record/{report-inbox,report-entry,other-groups-view,insight-view,todo-tab-shell}.js`、`data/{api-adapter,data-adapter}.js`、`server/data/domain-contract.mjs`、`server/routes/{report,public-portal}.js`、`server/routes/resources/{index,semantic-routes,write-validation}.js`、`server/db.js`（`backfillUpdatedAt`）、`server/server.js`、`docs/help.html`、`server/test/{contract-field-usage-guard,if-match}.test.mjs`。**结论**：六维 **81 / 80 / 81 / 76 / 78 / 74**，仍有三维 <80（测试 76 / 架构 78 / 部署 74）⇒ **继续不合并**。读数：daily **32 文件 / 259 断言 / 100.5s**；guards **111 文件 / 381 项 / 153.3s** 全绿；`If-Match` 真机三态 428 / 409＋`latest` / 200；跨组汇总 32/10、0/0、4/1（实到 ≤ 应到）。**未选**：只修显示可见错配（契约枚举暗雷保留）；以契约为准改实现（历史行迁移成本）；只加 `updatedAt` 不加锁（并发丢字段仍在）；help 只修错不补能力（帮助页继续落后）。**边界**：动作型语义 PATCH 与聚合根行不强制 `If-Match`（由状态机留痕与集合级 `_versions` 承担）；`test:full`、CI run id、Linux 真机仍未补。

## D-881 2026-11-18 — 审计 P0 清零 / B-552 / 全栈专项：六维 82 / 80 / 82 / 76 / 79 / 74（仍不合并）

> **评议 → 裁定 → 落点**：支书令「再查全仓待办与 P0/P1/P2 是否真问题；有判例按判例，无判例就问；无急件则做前端 / 后端 / 全栈 / 计算专项」。盘点结论：唯一阻断是**本仓自己引入的审计 P0 23**（564 上 If-Match 后驱动仍发裸 PATCH）。两项无既有判例事项经支书裁定：① 报名查重**加 v18 唯一索引＋保留最早一条、其余标 `duplicateOf` 不删**；② 44 条审计例外**发布前同批复核＋三类归档**。其余按既有规则处理：`D-849` 一实例一支部（L-10 不升 P1）、`L-11` 共享口令维持回退、`H30` 一改具改（台账三套值统一）、`H25` full 红项分诊（环境 / 陈旧 / 真回归）。**落点**：`server/scripts/audit/{checks-crud,checks-data}.mjs`、`server/test/audit-write-version-guard.test.mjs`、`server/db.js`（v18）、`server/routes/resources/{index,semantic-routes,signup-write-guard,write-validation}.js`、`server/routes/{committee,committee-proposals,system-notices,leader-progress,uploads}.js`、`docs/src/{data/api-adapter,services/activity/attendance,components/record/report-inbox,components/governance/activity-progress,components/ui/list-filter,core/base/utils}.js`、`content/04_web_design/data/{DATA_CONTRACT,DATA_MODEL}.md`、`.ctx/evidence/2026-11-18/`。**结论**：六维 **82 / 80 / 82 / 76 / 79 / 74**，仍有三维 <80 ⇒ **继续不合并**。读数：daily **261 / 127.0s**；guards **112 文件 / 385 项 / 158.0s**；`audit-tabs` **P0 0 / P1 0 / P2 2 / exception 44**；`test:full` 1779s（红项已逐文件分诊修复，未整体重跑）。**未选**：只修 P0 不做专项（支书要求推进）；把性能两项（门户附件全表解析、考察 N+1）一并重写（无判据、改动面大，登记触发条件）；把例外复核做成每日守卫（支书记已裁定不新增）。**边界**：`test:full` 与 CI run id、Linux 真机仍未补。

## D-882 2026-11-19 — 丙部四项裁定落盘（多支部转架构审计 / 生产只走个人密码 / 例外归类 / 性能取乙）

> **评议 → 裁定 → 落点**：支书令「丙部直接在对话框问、给足上下文、落盘后清理 CLAUDE」。四项逐条询问并获裁定：
> - **P-1（多支部）**：支书原话「这还是接入 mock 数据阶段下的考虑对吗？……我们的系统【架构】（框架而不是内容）是否隔离好了多支部？」⇒ 议题从「产品档位」转为**架构级多支部隔离审计**（只读取证，26 条 `file:line`）。结论：**读 / 写 / 报表面已收口**（`server/routes/resources/branch-scope.js:346-441`、`:305-311`、`:443-458`；`server/routes/report.js:80`；`server/routes/todo-groups.js:164`；`server/routes/leader-progress.js:85-106`），通用读口未登记域 fail-closed（`branch-scope.js:298`），双支部夹具在位（`server/test/multi-branch-five-proof.test.mjs:24-60`、30 个测试文件用 `br-b2`）。**但仍存在四条 P0 框架缺口**：① 集合版本键无支部维度——`collection_versions(name PRIMARY KEY)` 全局键（`server/db.js:69`、`server/routes/resources/snapshot-versions.js:84-104`），两支部互相触发 409 并泄露写入节奏；② 身份模型单支部——`sessions` 无支部列（`db.js:47-51`）、`users.branchId` 单值（`domain-contract.mjs:88`）、每请求现取（`auth.js:45-47`），无兼跨支部路径；③ 公共门厅只认党委 owner（`server/routes/public-portal.js:125,136`、`server/routes/public-info.js:35`）；④ 附件表无支部列（`db.js:52-59`），下载按上传人当前支部反推（`uploads.js:113-127`），归属随人员变动漂移。**P1**：12 域 `br-b1` 白名单回落且显式 `branchId:null` 也走回落（`branch-scope.js:23-36`、`:288-299`）；路由内 `|| DEFAULT_BRANCH_ID` 实测 **85 处 / 12 文件**（既有「87 处」口径须复核）；约 44 表无 DB 级下推；`publication_audits` 无支部列。**裁定**：`L-10` 维持 post-launch、不升 P1（一实例一支部下无风险），缺口由 `B-568-1` 承载；`ALLOW_MULTI_BRANCH` 开关条件不变（`D-849`）。
> - **P-2（共享口令）**：支书原话「真实采用一定是用个人密码！我期待的是统一数据倒闸换轨，应该为倒闸换轨做好准备」⇒ **生产与换轨路径只用个人密码**，共享口令仅演示；补齐换轨前置检查与 runbook（缺个人密码即告警 / 阻断），`B-568-2`。
> - **P-3（审计例外归类）**：取 **甲**——两条 C2 同归「驱动跳过」，台账不再拆第三类。
> - **P-4（两项性能）**：取 **乙**——本批做 `/portal` SQL 投影（排除附件正文，接下载同源限频）与考察行级权限 id 集下推（照 `server/routes/leader-progress.js:85-106` 先例），`B-568-3`。
> **未选**：P-1 按产品档位只在甲 / 乙 / 丙间选（支书已把问题提到框架层，档位选择回答不了）；P-2 保留共享口令到上线后稳定版（与「换轨只用个人密码」冲突）；P-3 拆「无配方」第三类（只影响台账精度）；P-4 等触发（支书已定本批做）。**落点**：`CLAUDE.md` 乙部 `B-568-1…3`、丙部清空；`.ctx/ACTIVE_CONTEXT.md`；`.ctx/ENGINEERING_ASSESSMENT.md §四 L-10 / L-11`。

## D-883 2026-11-19 — 六维保守重校（80 / 78 / 79 / 73 / 76 / 71）＋ 历史值隔离规则 `H26.5`

> **评议 → 裁定 → 落点**：支书批注「对于评分一定不要过于乐观！保持谨慎！」。按同一证据、按未闭项折算重校，**只下调不上调**：业务 **82 → 80**、安全 **80 → 78**、体验 **82 → 79**、测试 **76 → 73**、架构 **79 → 76**、部署 **74 → 71**；六维均 <80 ⇒ 继续不合并（门槛不降）。
> - **业务 80**：审计 P0 已清零、读口全 2xx 属实；但 D2 计数对账仅 3 页签、C2 写口往返 0 pass、三层（党小组 / 活动·专班 / 工作组）判据表仍未落 content、宽表无业务索引。原 82 把「工具与一次性修复」计成了「业务正确性成熟」。
> - **安全 78**：矩阵 162 条 / 0 known-risk、个人密码 21/21 属实；但多支部四条 P0 框架缺口在（`D-882`）、共享口令回退仍在、CI 两个 job 无 run id、矩阵未断言门函数 ≡ 角色集合。原 80 未扣「框架层未隔离」。
> - **体验 79**：46 页签 P0/P1 = 0 属实；但 44 条 exception 无固定复核节奏、真人 5 任务签收未做、`B-522-1` 低密度卡与空态未做、a11y 存量未清。原 82 以自动走查替代真人验收。
> - **测试 73**：daily 261 / guards 385 全绿属实；但 `test:full` 1779s 红项修复后**未整体重跑**、CI 无 run id、Linux 真机未验、无覆盖率、flake 无隔离。原 76 距行业基线仍差四项。
> - **架构 76**：三条单一源与四个测试 runner 属实；但路由回落实测 85 处、双算派生未摘、多支部请求级上下文未建、express 5 被守卫耦合阻塞、无类型检查。原 79 未扣多支部框架缺口。
> - **部署 71**：`verify-linux` 6/6、空库 `preflight --strict` exit 0 属实；但 `L-02` 真机未验、`deploy-verify` 无 run id、timer 未实触发、告警外部送达未验、单节点 SQLite、附件与会话手工搬、共享口令不得进生产。原 74 只靠容器等价读数。
> **同批立规**：`CLAUDE.md` 新增 **`H26.5` 历史值隔离**——active 与 reference 台账同一指标只留一个当前值 ＋ `D-xxx` 指针，历史值只进 `.ctx/logs/` 与 git；守卫 `ctx-hygiene-guard::⑪`（历史标记与评分元组同行即红、六维元组每文件至多一处、`ENGINEERING_ASSESSMENT §一` 不得再开「重评 / 旧评分」小节）。**清理**：`ACTIVE_CONTEXT` 三处旧元组、`ACTIVE_RULINGS` 旧元组与「47 表」、`ENGINEERING_ASSESSMENT §一` 五个「重评」小节与「旧评分」段迁出（正文保留在 `D-877…D-881`），§二 六个小标题同步当前值。
> **未选**：维持 82 / 80 / 82 / 76 / 79 / 74（与未闭项不符，支书已明确批注）；为凑合并门槛上调（违背「该降就降」）；把六维改成一个总分（`D-862` 已禁平均）。**落点**：`.ctx/ENGINEERING_ASSESSMENT.md §一 / §二 / §5.2`、`.ctx/ACTIVE_CONTEXT.md §1 / §2`、`.ctx/ACTIVE_RULINGS.md §A`、`CLAUDE.md H26.5`、`server/test/doc-lifecycle-guard.test.mjs::⑪`。

## D-884 2026-11-19 — 一次清仓：规则硬冲突 4 条＋软冲突 9 条清零，G1/G2 守卫与历史基线

> **评议 → 裁定 → 落点**：支书令「一次查清全仓待办 / P0/P1/P2；有规则按规则，无规则先 grill；原则、规则、判例要完备且无冲突；先解冲突、再清余毒；按阶段执行并清理 active context」。三路只读审计（spec 未勾 / 代码残留与数量 / 规则冲突）后，按 `H30` 先裁后清：
> - **硬冲突 4**：① 四层名称以 `test-tier-registry.mjs` 单一源为准 ⇒ `daily/guards/precommit/weekly`，`test:full` 改为「跨层全量 runner」；② 生产共享口令以 `D-882` 为准 ⇒ `ACTIVE_CONTEXT` / `EA L-11` / `server/README` 改「生产不回退，仅非生产演示」；③ commit 上限以 `H20.3` 为准 ⇒ `DOCUMENT_GOVERNANCE` 改「最多两条」；④ 矩阵条数以代码为准 ⇒ `server/README` 141 → 162。
> - **软冲突 9**：审计 canon / playbook / guard inventory 不再写死 P2 与 exception 条数（改指 evidence）；>4 块页签拆成「基线分母 14 / 实际超限 6」；guards 区分「runner 项数 385」与「静态调用点预算 837/860」；`.ctx` 白名单 9→10；党委台页签 5→4；`26=18+8` 与 `15 独立页入口` 加口径标签；EA 旧「809→335」删除；`F6–F9`→`F6–F10`；`45`→`46`。
> - **新守卫**：`single-fact-consistency::G1`（矩阵 / 表数 / 页签 / 党委台页签 / 白名单 / 四层名 ≡ 代码，含反例自证）、`spec-task-consistency::G2`（父项已勾而子项未勾的台账噪声，历史 525 处按「checklist 回勾 ＋ 错父项改 `[ ]`」清零后基线置空，只减不增）。
> - **提交自检**：支书裁定「设历史基线」——`check-batch-commits --limit 1` 为收尾门禁；`--limit >1` 只作历史体检，历史 6 条告警不追罚、不改写 message。
> - **规则与判例**：新增 `H10.8`（特例三档：有规则 / 有原则无细则 / 无原则→丙部 grill）、`H30`「先裁后清」；新增 `CASE-AI-010`（同一指标多值并存）。
> **未选**：一次性把 15 个 spec 的 525 处子项全部回勾（会产生大量未经核对的假勾）；只清文档不建守卫（下轮必复发）；把历史 6 条 commit 追补改写（违反 `H26.1`）。
> **落点**：`CLAUDE.md`（`H10.8` / `H25` / `H30` / `H20.3`）、`server/README.md`、`content/05_ai_coding/{DOCUMENT_GOVERNANCE,AUDIT_CANON,TAB_AUDIT_PLAYBOOK,GUARD_INVENTORY,CASES}.md`、`content/03_doc_system/CASES_INDEX.md`、`content/04_web_design/contracts/PARTY_COMMITTEE_DESIGN.md`、`server/test/{single-fact-consistency,spec-task-consistency}.test.mjs`、`server/test-tier-registry.mjs`、`.ctx/{ACTIVE_CONTEXT,ACTIVE_RULINGS,ENGINEERING_ASSESSMENT,SNAPSHOT,AGENTS}.md`、`.trae/specs/**` 回勾。

## D-885 2026-11-19 — 待裁清零：12 条口径裁定落盘并代码化（批次 573）

> **评议 → 裁定 → 落点**：支书令「待裁先 grill 裁定、落盘到 plan 再执行」。`repo-convergence-and-rule-completeness.md §二 F` 的 12 条已在三轮 grilling 中逐条裁定，本批全部落盘并落点：
> - **收敛门**：`B-500-7b-2` / `B-522-1` **严格保留「六维 ≥80 才启动」**；未选「改成阶段门 / 先做后补分」——门一降，合并判定就失效。
> - **提交自检**：`check-batch-commits` 设历史基线，`--limit 1` 为收尾门禁；未选「追补改写历史 6 条 message」（违反 `H26.1`）。
> - **SOP-B-14**：副组长为**独立身份键**（`deputy-leader` ≠ `leader`），只共享工作台；未选「身份键合一」（会让两人共用账号、无法各自留痕）。
> - **SOP-B-17**：解除组织者指定时补一条**「更正」通知**；未选「只收权、不通知」（原组织者会继续按旧分工行事）。
> - **SOP-B-18**：工作流状态标签改**「待支委会审议 / 已审议」**；未选「保留支委扩大会旧称」（与现行会议类型不一致）。
> - **SOP-B-25**：**两项都做**——按制度领域派生对应主体待办 ＋ 草案改派写口；未选「只做派生」（改派仍靠线下口头）。
> - **SOP-B-27**：进入「发展对象」必须有支委会提案/决议，否则 422；一年考察期默认拦截、可配置放行；未选「只留前端同码门」（直调 API 可绕）。
> - **SOP-B-33**：**不补**「清单全空」夹具（演示库不可达）；未选「专门造空支部」（为一次性点检改种子）。
> - **SOP-B-44**：本阶段补「运行时真装配」守卫（`getDataSource()==='api'`）；未选「继续只守源码调用」（假装配无法发现）。
> - **SOP-F-4**：支委会档**未通过＝退回待批**（不终止）；未选「维持终止」（一次否决即锁死，组织者只能重建活动）。
> - **SOP-F-5-⑥**：取 **① 不做**（培养联系人考察记录仍按人去纪检查考察总表）；未选②③（新增入口无制度依据）。
> - **SOP-B-31**：组织者本人任务**随活动完成自动销项**；未选「组织者手工确认」（多一步且易滞留）。
> - **B-541-8 / H-16**：按现况改准——`DOC_MAP` EA 行已无旧评分数字（本批复核确认），`OPERATIONS_GUIDE` 术语指针对齐 `README-members §八`；未选「标快照」（快照会把旧口径永久化）。
>
> **同批闭环（规则/文档）**：`SOP-B-14` 写入 `SYSTEM_ROLE_PERMISSION.md §9a0`；`SOP-B-18` 同步 `definitions.js` 与 `DATA_MODEL.md` 状态表；`G1` 增「工作流标签 ≡ DATA_MODEL ＋ 旧标签零命中」断言。
> **边界**：`SOP-B-33` / `SOP-F-5-⑥` 裁定为「不做」，只在 `REVIEW_QUEUE` 留一行并删除，不再进乙部。
> **落点**：`content/02_institution/SYSTEM_ROLE_PERMISSION.md`、`content/03_doc_system/OPERATIONS_GUIDE.md`、`content/04_web_design/data/DATA_MODEL.md`、`docs/src/workflow/definitions.js`、`server/test/single-fact-consistency.test.mjs`、`.ctx/REVIEW_QUEUE.md`。

## D-886 2026-11-19 — 制度草案按主体派生待办 ＋ 改派换人；组织者分配进「我的任务」（批次 574）

> **评议 → 裁定 → 落点**：按计划 §三「批次 574」实施 `SOP-B-25` ①② 与 `SOP-B-31` ①③；`SOP-B-31` ② 复核为已落地（`leader/my-tasks-section.js`，2026-10-19 U-35），本批不重写。
> - **SOP-B-25 ①**：制度草案（`purpose='institution' && status='draft'`）按**既有**「领域 → 主体」判据（`work-map.js::institutionSubjectOfDomain`，不另写映射）派生一条推进待办；领域未登记 ⇒ 支书。派生链在 `todo.js::InstitutionTodoDeriver`。
> - **SOP-B-25 ②（改派）**：沿用草案编辑面已有的「制度内容领域」写口（`updateInstitutionDraft({domain})`）；保存后**先撤旧条、再按新领域派生** ⇒ 待办随主体换人，不新造审批流。
> - **SOP-B-31 ①**：活动「工作分工」（`assignments` 表）里指派给本人的具体工作也进「我的任务」，行 id 前缀 `wa:`；勾掉复用工作分工写口（`updateWorkAssignment`）。
> - **SOP-B-31 ③**：演示种子 `SEED_TASKS` 每行补 `executor`（`organizer`/`deep`）；服务端播种同源生效。
> - **未选**：为改派新建一套审批流（既有领域写口已足够）；为「我的任务」新增页签（改 46 页签口径与 tab 审计基数，收益不抵成本）；服务端接管该派生（与 `LifecycleTodoDeriver` 同层属提醒类，服务端 `todo-groups` 只接管实时组）。
> **边界**：草案待办是**按角色的提醒**，不参与实时组统计；活动完结后组织者分配的工作同样不列出（避免陈旧条）。
> **落点**：`docs/src/services/governance/todo.js`、`docs/src/services/branch/branch-doc.js`、`docs/src/services/activity/agenda-follow-up.js`、`docs/src/services/activity/activity.js`、`docs/src/core/domain/todo-actions.js`、`docs/src/components/record/todo-jump.js`、`docs/src/entries/tabs/{visitor/projects-tab,leader/my-tasks-section}.js`、`docs/src/data/mock/seed.js`、`server/test/{institution-todo-derive,my-project-tasks,todo-jump-contract}.test.mjs`、`content/04_web_design/design-system/CASES.md`。

## D-887 2026-11-19 — 发展对象服务端硬门 ＋ 考察期可配置；E4 扩面；名册写口前置校验（批次 575）

> **评议 → 裁定 → 落点**：按计划批次 575 清 `SOP-B-27` / `SOP-B-44` / `B-552-3` / `SOP-B-32` / `B-547-2` / `L-13`。
> - **SOP-B-27 服务端硬门**：`POST /members/:id/develop-stage` 进入「发展对象」前必须存在支委会讨论通过留痕（`member_change_requests` 该人 `toStage='发展对象' && meetingResult='passed'`），否则 422；一年考察期＝`member.activistMinMonths`（默认 12，登记 `POLICY_OVERRIDABLE` 组织域，0 ＝ 不设期限），缺起始日 / 未满均 422。
> - **SOP-B-44 运行时守卫扩面**：`E4` 样本由 3 个工作台扩到「3 工作台 ＋ 5 独立页（activity / notice / messages / archive / person）」，判据不变（运行时 `dataset.dataSource === 'api'`、首屏 `/api/v1/` 4xx 归零）。
> - **B-552-3 名册写口前置校验**：空补丁（`{}` / 仅 id）直接返回「没有可保存的字段」，不发请求；非党委的 `role` / `branchId` 先剔除，剔除后为空同样不发请求（根因：名册行带 `branchId` 会撞 party-staff 门）。
> - **SOP-B-32**：`DATA_MODEL §2.16` issues 表补 `domain` 行（枚举单一源 `ISSUE_DOMAINS`）；同批平移 `README-server.md` 20 处 `DATA_MODEL.md` 行号引用与 `TERMINOLOGY.md` 两处。
> - **B-547-2**：`org/todo-tab.js:209` 注释改为指向 `.ctx/REVIEW_QUEUE.md B-547-2`（触发条件写明）。
> - **L-13**：复核 `org.talent`（卡头 CTA）与 `disc.attendance`（单一层级视图）均已在 2026-11-08 波次 C 落地 ⇒ 台账 A 35/B 11 → **A 37/B 9**，两条未闭项标「已闭环」，不写代码。
> **未选**：讨论门按「提案即可」放宽（与 `D-553` 前置口径冲突）；考察期无起始日时默认放行（无法证明满一年，取拒）；E4 另立新文件（同一守卫、同一判据，避免第二套装配断言）；为 `domain` 行重排 DATA_MODEL（只为加一行，取表内插入 ＋ 行号平移）。
> **边界**：讨论门只管「积极分子 → 发展对象」这一步；`developStageSince` 缺失即 422（提示补起始日）。
> **落点**：`server/routes/member.js`、`docs/src/core/domain/policy-defaults.js`、`docs/src/entries/pages/settings-entry.js`、`docs/src/services/member/person.js`、`docs/src/entries/tabs/org/todo-tab.js`、`content/04_web_design/data/DATA_MODEL.md`、`content/03_doc_system/TERMINOLOGY.md`、`README-server.md`、`server/test/{permission-gate,module-load,roster-write-precheck,docs-governance-guard}.test.mjs`、`server/test-tier-registry.mjs`。

## D-888 2026-11-19 — 多支部键级隔离：schema v19 ＋ 会话固化支部 ＋ 版本按支部（批次 576）

> **评议 → 裁定 → 落点**：按计划批次 576 清 `B-568-1` 的键级三条（版本键 / 会话支部 / 附件归属）。
> - **schema v19（`multi-branch-keys`）**：① `collection_versions` 重建为 `(branch_id, name)` 复合主键，旧行按 `br-b1` 灌入；② `sessions` 加 `branch_id`（登录固化，历史空列回落用户支部）；③ `attachments` 加 `branch_id`（上传固化，历史空值回退上传人现支部）。
> - **版本读写按支部**：`readCollectionVersions` / `bumpCollectionVersion` / `replaceCollectionsAtomic` / `_allCollectionVersions` / `_snapshotVersionConflicts` 全部带 `branchId`（缺省 `br-b1`）；快照与 `/snapshot/versions` 取 `actorBranchId(req.actor) || ?branchId || br-b1` ⇒ 两支部各自 bump，不再互触 409。
> - **附件下载**：优先读记录 `branch_id`；空值（v19 前的历史行）回退上传人现支部，保持旧口径。
> - **迁移期兼容**：v18 仍会调 `bumpCollectionVersion` 而当时表无支部列 ⇒ 读/写函数先探测列存在，无列走旧 SQL（迁移顺序不被破坏）。
> **未选**：给 `attachments` 直接写 NOT NULL（历史行无法回填，取可空 ＋ 读侧回退）；版本键用 `branch||name` 单列字符串（复合主键更直观、SQL 索引直接可用）；会话缺失支部时按请求现取（违反「不得每请求现取」，取回落一次并在登录固化）。
> **边界**：单支部 `br-b1` 行为逐字节不变；`ALLOW_MULTI_BRANCH` 仍关闭，生产仍一实例一支部。
> **落点**：`server/db.js`（v19 / 版本函数）、`server/routes/resources/snapshot-versions.js`、`server/routes/resources/index.js`、`server/routes/auth.js`、`server/routes/uploads.js`、`server/test/multi-branch-five-proof.test.mjs`、`README-server.md`（两处行号改签）。

## D-889 2026-11-19 — 公共门厅支部维度；`B-568-1` 四条 P0 全清并出表（批次 577）

> **评议 → 裁定 → 落点**：按计划批次 577 清 `B-568-1` 最后一条（公共门厅），并把四条 P0 收口。
> - **门厅支部维度**：`/api/public/portal`、`/notices/:id`、`/activities/:id`、`/documents/:id`、`/documents/:id/download` 接受可选 `?branchId=`；未带 ⇒ 现行为逐字节不变（只党委内容）；带上 ⇒ 党委内容 ∪ 该支部 `public` 且未过期内容。判定函数仍单一源（`isPublicNow`）。
> - **附件**：上一批已把归属固化到行内 `branch_id`；本批仅补文档口径。
> - **收口**：`DATA_MODEL` 附三记录 v19 三列与门厅参数；`CLAUDE` 乙部删除 `B-568-1`，丙部脚注改为「已落地并出表」；`ACTIVE_CONTEXT` 数据/风险/下一批同步。
> **未选**：门厅强制支部段（无登录时不知道看哪个支部，且现行为是上线口径）；把支部 `login` 范围内容也放进匿名门厅（`D-858` 已限定匿名只读 `public`）。
> **边界**：`ALLOW_MULTI_BRANCH` 仍关闭；生产仍一实例一支部；前端门厅客户端不传 `branchId` 时行为不变。
> **落点**：`server/routes/public-portal.js`、`server/test/public-portal.test.mjs`、`content/04_web_design/data/DATA_MODEL.md`（附三）、`CLAUDE.md` 乙部/丙部脚注、`.ctx/ACTIVE_CONTEXT.md`。

## D-890 2026-11-19 — sample-diff 8.1–8.5 收口：六条样本全取保留 ＋ 四条口径入判例（批次 578）

> **评议 → 裁定 → 落点**：按计划批次 578 完成分层抽样与支书逐样本裁定；同批按 `H25` 修复 guards 暴露的 574–577 遗留红项（不 skip、不删断言）。
> - **8.1 分层**：高风险面取全量——权限矩阵（162 条 ≡ 运行期写路由）、`/snapshot` 与集合版本门、会话 TTL、production 多支部启动断言，由定向测试与守卫断言核查；低风险文档 / 台账按 574–577 合计 44 个改动文件抽 3 条（≈7%）。
> - **8.2 第一轮（设计口径，全取推荐）**：① `SOP-B-27` 缺 `developStageSince` 维持 422 硬拦；② 公共门厅未带 `?branchId=` 保持现行为（只党委内容，`D-858` 不动）；③ 活动完结后组织者分配项一并不列出。
> - **8.2 第二轮（低风险文档，3/44）**：① 副组长独立身份键保留——支书追问「遗留键」所指，经说明 `commissioner` / `initiator` 两个兼容键与组长 / 副组长无关（两人同用组长台），未提异议，按保留记录；② `DATA_MODEL` issues 表 `domain` 行保留；③ `README-server` 20 处 `DATA_MODEL.md` 行号机械平移保留。
> - **8.3 / 8.4 泛化**：四条可布尔化口径写入 `content/05_ai_coding/TEST_AND_VERIFICATION.md`（缺证据即拒 / 缺省可见性冻结 / 派生随来源终止 / 提问自解释）；逐条比对既有规则无冲突，按 `H10.8` 第一档执行，无需另裁。
> - **8.5 下轮应用**：本批内以「按规则回查本轮六条裁定」执行，Top-5 命中 5/5，另记 1 次表达偏差（遗留键未先给定义）并已改正，详见执行日志批次 578。
> - **同批修复（guards 门禁）**：① 写门矩阵 `member.js` / `auth.js` evidence 行号漂移（10 处）改指实际 handler；② 回落单一源——新增 `branchOrDefault` / `resolveVersionBranchId`，收口 `auth` / `uploads` / `resources` 三文件四处，删 `BRANCH_FALLBACK_BASELINE` 的 uploads 僵尸条目；③ 设置页考察期输入改走 `forms.textInput`（裸输入 / a11y / `text-xs` 三守卫同批归零）；④ `policy-defaults` 日期键改正则取前缀，删 D1c 僵尸基线；⑤ `permission-gate` 测试日期改本地口径；⑥ guards 静态调用点按实然 861 登记、daily 上限与 `DAILY_TEST_BUDGET=262` 取齐；⑦ `roster-write-precheck` 三用例合并为一（断言不减）。
> **偏差记录**：spec 8.2 原文「一次一个样本」，实际按「一轮 ≤3 问、两轮共 6 样本」执行；判据（逐条记录保留 / 改 / 拒与理由）未降，偏差在此登记。
> **未选**：把「遗留键」当缺陷单独立项（无运行期影响，只增噪声）；为低风险文档再抽第三轮（3/44 已落在 5–10% 区间）；把 guards 红项改 `skip` 或上调预算掩盖（`H25` 禁止）；本批借「做了审查」加分（无新业务证据，六维维持）。
> **边界**：除上述守卫收口外不改业务行为；多支部版本隔离与门厅缺省可见性语义不变。
> **落点**：`content/05_ai_coding/TEST_AND_VERIFICATION.md`、`.trae/specs/harden-launch-and-permissions/tasks.md`（8.1–8.5 回勾）、`.ctx/ENGINEERING_ASSESSMENT.md`、`.ctx/ACTIVE_CONTEXT.md`、`server/security/write-policy-matrix.mjs`、`server/routes/{auth,uploads}.js`、`server/routes/resources/{index,branch-scope}.js`、`docs/src/entries/pages/settings-entry.js`、`docs/src/core/domain/policy-defaults.js`、`server/{test-tier-registry.mjs,test/{test-tier-guard,branch-resolve-single-source-guard,date-canon-guard,permission-gate,roster-write-precheck}.test.mjs}`。

## D-891 2026-11-20 — 副支书操作权三档参数：主责仍在支书（批次 579）

> **评议 → 裁定 → 落点**：支书 2026-11-20 裁定「副书记或许确实有地方不同权，设计为可更改的参数」；补充口径「很多主责还都是支书的」。
> - **关系**：副支书是独立账号键（`deputy-secretary` ≠ `secretary`），与支书同页同台；主责归支书，任务 / 提醒 / 统计 / 逾期优先打给支书，无支书才回落副支书。
> - **参数**：`POLICY_DEFAULTS.role.deputySecretary`（`full` 默认 / `standard` / `custom` + 四个 `allow` 布尔），登记 `POLICY_OVERRIDABLE`（支书域）。参数只决定副支书能否代操作，不转移主责。
> - **四类动作**：`activityEdit`（活动信息编辑与发布）· `branchNotice`（全支部通知发布）· `rosterStage`（名册阶段推进与确认）· `branchConfig`（制度参数与支部配置）。
> - **单一判据**：前端 `docs/src/core/domain/deputy-capability.js`；服务端 `server/routes/resources/deputy-policy.js`（`requireSecretaryAction` + `deputyResourceDeny`）；设置中心「支部治理 · 支部制度参数 · 副支书操作权」三档下拉 + `custom` 四项开关。
> - **接线**：`member.js` 的 confirm / develop-stage / residence-status 改用 `requireSecretaryAction(...,'rosterStage')`；`resources/index.js` 的 config 与 rollback 用 `branchConfig`；`gates.js` 对 deputy 的 activities / 全支部 notices 收紧；`inspector.js` 的活动信息编辑改用 `activityEdit`。
> - **共享面修复**：`work-overview.js` 的概况 / 待办组 / 待批计数纳入副支书；`wizard-entry.js` 副支书可进本支部向导；正职优先回落规则保持。
> **未选**：全量角色 × 动作矩阵（与权限矩阵单源、守卫、审计冲突）；默认 `standard`（会改变上线现状）；把主责随参数转给副支书（支书明确否证）。
> **边界**：默认 `full` ＝ 与改造前行为一致；party-staff 与其他角色口径不变；主责仍按 `secretary` 派生。
> **落点**：`docs/src/core/domain/{policy-defaults,deputy-capability}.js`、`server/routes/resources/deputy-policy.js`、`server/routes/{member.js,routes/resources/{index,gates}}.js`、`docs/src/{components/governance/work-overview.js,components/record/inspector.js,entries/pages/{settings-entry,wizard-entry}.js}`、`server/test/deputy-policy.test.mjs`、`server/security/write-policy-matrix.mjs`、`content/02_institution/SYSTEM_ROLE_PERMISSION.md`。

## D-892 2026-11-20 — 全仓历史目标对账：作废 12 项、重规划 6 项、单项证据门（批次 580）

> **评议 → 裁定 → 落点**：按支书「不要局限乙部，放眼全仓库历史登记」的要求，完成只读盘点并落台账。
> - **作废 / 删除**：`B-3`（活动材料页已存在）、`F-3/F-4/F-5`（批次 539 已落地）、`B-8/B-9`（前提消失）、`L-08/L-11/L-12/L-16`（EA 已关闭或已定策）、`B-541-11/H-12/H-18`（3 批无触发）。
> - **重规划**：`L-10` 改「逐读口取证 + 开关演练」；`L-02` / CI run id / 真人签收移入外部门；`L-14/L-15` 合并为「先出方案」；`L-17` 改可测阈值（≥1 万行或 p95 >200ms）。
> - **单项证据门**：`B-522-1`（清单 8 页覆盖率 100%，并入批次 582–583）、`B-500-7b-2`（客户端兜底调用数 = 0 + 7 类对账 8/8，批次 584 后）；取消「六维 ≥80 才启动」。
> - **同一事实**：`L-13` 统一 A 37 / B 9 / C 0；`EA` guards 读数取当前值；`SNAPSHOT` 改 schema v19 / 业务 50 表。
> - **跨平台脚本**：`server/package.json` 的 `set X=1&&` 改 `scripts/with-env.mjs`（node 实现，不新增依赖）。
> **未选**：保留观察项（无触发判据只会继续膨胀）；等六维全局 ≥80（与涨分互锁）；把「外部门」继续挂本机待办。
> **边界**：只改台账与脚本包装，不改业务行为；已关闭项证据仍在 `p2-cleanup-ledger.md` 与 git。
> **落点**：`.ctx/evidence/2026-11-20/backlog-reconcile.md`、`.ctx/REVIEW_QUEUE.md`、`.ctx/ENGINEERING_ASSESSMENT.md §四`、`.ctx/SNAPSHOT.md`、`.ctx/ACTIVE_CONTEXT.md`、`CLAUDE.md` 乙部、`server/package.json`、`server/scripts/with-env.mjs`。

## D-893 2026-11-20 — 前端美学 P0+P1+P2 一次收口：卡厚度 / 卡头 / 状态色 / 越档（批次 581）

> **评议 → 裁定 → 落点**：支书 2026-11-20「前端美学 P0+P1+P2 一次做完」。原计划分 581–583 三批，因同一批文件被机械替换覆盖，合并为一批执行（偏差登记）。
> - **P0 卡厚度**：`DS_03 §4.2 / §4.21.2` 统一为 `.card-standard` 16 / `.card-compact` 12；`p-5` 退出卡内边距；60 个文件 137 处 `card … p-5` 机械替换为 `card … card-standard`；新增 `card-consistency-guard`（卡内边距 / 手写 H3 / 两个出口）。
> - **P0 卡头**：27 处手写 `<h3 class="… font-bold …">` 统一为 `font-semibold`（16/600）；守卫禁止再出现 `font-bold` 手写卡头。⚠ `renderCardHeader` 全量迁移未做（27 处仍手写），登记为后续。
> - **P1**：`text-amber-800` 25 处 + `text-amber-700` 全量改 `text-[var(--status-warning-text)]`（并删暗色僵尸补丁）；`party-committee/review-tab` 删本地 `STATUS_META`、三枚假徽章改 `badgeHtml`、`ring-2` 高亮改 1px 主题边、`rounded-md` 改 `rounded-lg`；三处无名 `<section>` 补 `aria-labelledby` 并降 `p-4`；专班阶段胶囊两处改 `badgeHtml`（去内联 hex）；3 处数字卡 `p-3` → `p-4`；设置页 3px 左条删除；纪检导出 / 打印 / 提交按钮去 `h-8`；`gray-400` 说明字改 `gray-500`；活动 / 资料 / 日历灰底卡改白底。
> - **P2**：今天页计数改 `--neutral-800`、整卡主题淡底撤除；`cs-search-input` 改 13px / 34px；两处单行条卡 `py-3` → `py-2.5`；「请刷新重试」改「请稍后重试」。
> **未选**：把守卫基线抬高掩盖存量；跳过 B-522-1 的低密度页整改（该项仍未完成，保留单项证据门）。
> **边界**：`text-amber-700` 全量替换后删除暗色补丁；`taskforce-tab` hex 清零 ⇒ `HEX_FILE_BASELINE` 44 → 43；`party-workbench-layout` 断言更新为新卡厚度口径。
> **读数**：guards **119 文件 / 867 用例 / 145.8s** 全绿；`module-load` **5/5**；daily **32 文件 / 265 断言 / 113.0s**。
> **落点**：`content/04_web_design/design-system/DS_03_COMPONENTS.md`、`docs/src/**`（约 100 文件）、`server/test/style-ratchet-guard.test.mjs`、`server/test/party-workbench-layout.test.mjs`、`server/test/{style-baseline,hex-hardcode-guard}.mjs`。

## D-894 2026-11-20 — 评分即资产 ＋ 合并门槛两段（批次 584）

> **评议 → 裁定 → 落点**：支书 2026-11-20「每次给分数都伴随评价，评价本身是改进依据与迭代抓手，必须复用知识并写成 Harness 规则」；同轮已裁「合并门槛拆两段」「单项证据门」。
> - **H80 第 6 条「评分即资产」**：每次评分必须同时产出「评价对象 / 证据 `file:line` / 结论 / 可执行改进项 / 复评触发条件」；当前值进 `EA §一/§二/§5.2`，读数进 `.ctx/evidence/`，判例进 `TEST_AND_VERIFICATION.md`；开工先按 Top-5 稀疏检索资产索引，命中写进 `next_prompt`；无新证据不得重评，分数变化必须附新读数。
> - **H20.5 两段门槛**：本机门（daily ＋ guards 绿、`audit-tabs --all` P0/P1=0、工作树干净、六维诊断已刷新）＋ 支书确认即可合并；外部门（`L-02` 真机、CI run id、真人签收、SMTP 实投）只阻断上线。六维 <80 只作诊断。
> - **评价资产索引**：`EA §5.2` 增八行表（六维 ＋ 前端美学 ＋ 台账），每行「已有资产 → 下一改进项（判据 ＋ 落点）」；`EA §二` 2.1–2.6 每节末补「下一改进项 + 复评触发」。
> - **守卫**：`evaluation-asset-guard` 4 条（改进项指针 / 资产索引六维 / H20.5 两段 / 反例自证）。
> **未选**：保留「六维 ≥80」硬门（与 `B-522-1` / `B-500-7b-2` 单项证据门互锁，已由 `D-892` 解除）；把评分细则搬进 `CLAUDE.md` 正文（会超预算，改为 H 节一行 ＋ 指针）。
> **边界**：六维当前值不因本批变化（本批为方法规则，无新证据）；`EA §5.2` 表内不写评分元组，避免 `ctx-hygiene-guard::⑪`（六维元组每文件至多一处）。
> **读数**：定向 `evaluation-asset-guard` ＋ `test-tier-guard` ＋ `spacing-ratchet-guard` **13/13** 绿；guards 预算 121 文件 / 873 用例。
> **落点**：`CLAUDE.md`（H20.5 / H80）、`.ctx/ENGINEERING_ASSESSMENT.md`（§二 / §5.2）、`server/test/evaluation-asset-guard.test.mjs`、`server/test-tier-registry.mjs`、`.ctx/ACTIVE_CONTEXT.md`。

## D-895 2026-11-20 — 六维复核维持 ＋ 批次 579–585 收尾（批次 585）

> **评议 → 裁定 → 落点**：按 `H80` 第 6 条「评分即资产」，只用批次 579–585 新证据复核，不自造分数。
> - **不加分（维持 80 / 78 / 79 / 73 / 76 / 71）**：批次 579–584 的增量属既有基线内加固——副支书参数（`D-891`）、台账对账（`D-892`）、前端美学收口与 3 份新守卫（`D-893` / `D-894`）；外部缺口一条未闭（CI 无 run id、Linux 真机未验、真人签收未做、SMTP 未实投），D2 只对 3 个计数、C2 仍 0 pass。
> - **读数变化**：audit-tabs `--all` **P0 0 / P1 0 / P2 0 · exception 44**（P2 由 2 降 0，批次 565 后首次归零）；guards **121 文件 / 873 用例** 全绿；daily **265 断言 / 116.0s** 全绿。
> - **单项证据门未达**：`B-522-1`（8 页覆盖率 100%）、`B-500-7b-2`（客户端兜底调用数 = 0）均未启动，保留在乙部；`renderCardHeader` 全量迁移同列改进项。
> **未选**：因 P2 归零上调体验分（O-1 门：分数变化必须有新证据，且 P2 归零只证明审计口径内无项，真人签收仍缺）。
> **落点**：`.ctx/ENGINEERING_ASSESSMENT.md §一 / §2.5 / §5.2`、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/TIMESTAMPS.md`、`.ctx/evidence/2026-11-20/tab-audit/summary.md`。

## D-896 2026-11-20 — 卡头单源收口：70 处迁移 renderCardHeader（批次 586）

> **评议 → 裁定 → 落点**：计划 §五 美学验收要求「卡头只从 `renderCardHeader` 出」，批次 581 只统一字重未迁移出口；支书要求计划工作全部落地。
> - **迁移**：`docs/src` 70 处页面级 / 面板级卡头（29 文件，含内嵌面板与「标题 + 徽章 / 计数」同排写法）改 `renderCardHeader`；同排副题 / 徽章 / 按钮收进 `meta` / `actions`。
> - **面板档**：`renderCardHeader` 增 `variant: 'panel'`（14px / 600，`.card-head--panel`，底距 `--space-2`），避免另造第二套卡头。
> - **守卫**：`card-consistency-guard::②` 改为「`docs/src` 不得出现 `text-base|text-sm` + `font-semibold` 的手写卡头 H3」；静态页 `docs/search.html` 单列白名单（无法装配模块）。
> - **连带**：`page-title-guard::P5`、`ui-first-screen-order::F4` 断言改认 `renderCardHeader({ title: … })`；`copy-guard` 导语候选由 100 降 95，下限下调 90（只有标题的卡片不再产字面文本块）；`activity-entry` 行号 +1 引起 `CASES` / `DS_03` / `date-canon` 基线改签。
> **未选**：保留手写卡头并放宽守卫；把 `help.html` / `about.html` 纳入迁移（前者为文档页独立字级，后者冻结件）。
> **边界**：静态页 `docs/search.html` 3 处卡头保留手写（无 JS 装配）；`B-522-1` 低密度卡与空态仍待内容 / IA 决策，不在本批。
> **读数**：guards **121 文件 / 873 用例**全绿；daily **265 断言 / 122.8s** 全绿；真机设置 / 今天 / 活动详情三页 PASS（标题单行、右侧不重叠不溢出、无横向滚动）。
> **落点**：`docs/src/components/shell/page-frame.js`、`docs/src/styles.css`、`docs/src/**`（29 文件）、`server/test/{card-consistency-guard,page-title-guard,ui-first-screen-order,copy-guard,date-canon-guard}.test.mjs`、`content/04_web_design/design-system/{DS_03_COMPONENTS,CASES}.md`。

## D-897 2026-11-21 — 前端存量清零：调色板状态色 / 假徽章 / 越档 h-8（批次 587）

> **评议 → 裁定 → 落点**：支书「有规则的没有遵照规则；特例没有遵照特例」；本轮独立探查取证 286 处调色板文字、38 文件手拼徽章、8 处 h-8。
> - **状态文字**：出勤三态、必填星号、错误态、备注、条件提示改 `--status-*-text`；`group-view` 的 `{label,cls}` 改 `{label,tone}`，四处消费点统一 `badgeHtml`；`report-up` 本地 STATUS_META 同步改 tone。
> - **假徽章**：组织向导 2 处、成员变更面板 2 处、复盘 / 汇报状态胶囊改 `badgeHtml`。
> - **h-8**：日历周 / 日前后翻页 4 处改 `.btn-sm`；只保留「图标关闭 / 低频上传 / 导出 CSV」白名单。
> - **守卫**：`status-palette-text-guard`（按文件棘轮 286 处只减不增 ＋ 卡不得挂调色板底）、`badge-single-source-guard`（38 文件基线只减不增）、`button-height-guard`（h-8 白名单）。
> **未选**：一次性清空全部 286 处调色板文字（语义映射风险高、批次过大）；把 `about.css` 纳入扫描（冻结件）。
> **边界**：`styles.css` 暗色补丁表与静态页 `search.html` 不在守卫扫描面；灰底卡本轮实测已为 0。
> **读数**：三道新守卫 7/7 绿；`module-load` E1/E5 绿；真机首页数字卡收窄后无横向溢出。
> **落点**：`docs/src/**`（10 文件）、`server/test/{status-palette-text-guard,badge-single-source-guard,button-height-guard}.test.mjs`、`DS_03 §4.21.2`。

## D-898 2026-11-21 — B-522-1：低密度卡收窄与空态补内容（批次 588）

> **评议 → 裁定 → 落点**：支书裁定「只改真正低密度的 3 类等尺寸卡 ＋ 给今天/归档补最近动态与下一步」。
> - **数字卡收窄**：新增 `.stat-grid--content` / `.metric-band--cards--content`（`auto-fit minmax(0,max-content)` ＋ `justify-content:start`），只挂首页四数与概况结论带；≤1024 回落两列等宽。真机首页四卡 133.6–157.6px，不再等分铺满。
> - **日历特例**：月历 31 格登记为网格语义特例（`DS_03 §4.21.2` ＋ `DS_06 SD-57`），不计入低密度卡。
> - **今天页**：`today-summary` 增 `recent`（过去 3 条可见活动，同一可见性单一源）；「要办」卡尾并入「最近动态」＋「下一步：<动作组> · N 项」，不新增顶层块。
> - **归档页**：空态补「最近归档 3 条 ＋ 下一步：补齐材料后可归档」，数据取本页 `archiveRecords`。
> - **证据门**：`.ctx/evidence/2026-11-21/density-8pages.md` 8 页逐页读数；归档空态因演示库待归档 34 未触发，如实登记为源级核验。
> **未选**：8 页逐页重排；只收卡片不补内容。
> **读数**：今天页首屏空白 0.715 → 0（内容越过视口 124px，信息量增加）；首页 / 概况栅格同源；`ui-first-screen-order` 块数不变。
> **落点**：`docs/src/{styles.css,components/dashboard/stats.js,components/governance/work-overview.js,entries/tabs/today/today-tab.js,entries/tabs/prop/archive-tab.js,services/governance/today-summary.js}`、`docs/index.html`、`DS_03` / `DS_06`。

## D-899 2026-11-21 — B-500-7b-2：兜底 instrument ＋ 资产命中机检（批次 589）

> **评议 → 裁定 → 落点**：支书裁定「保留失败兜底，但把兜底调用数变成可核读数」，并要求「复用评价知识写成 Harness 规则」再加一层机检。
> - **instrument**：`todo-tab-shell` 增 `_deriveFallbackCount`（仅失败 / mock 分支自增一次）＋ `window.__TODO_DERIVE_FALLBACK__` 只读 getter。
> - **守卫** `todo-derive-instrument-guard`：ok 分支必须 `skipActionKeys`、自增只一处且在 ok return 之后、`UNSUPPORTED_GROUP_KEYS` 必须为空（7 类对账全绿）、反例自证。
> - **Harness**：`check-batch-commits` 增「body 必须有 `资产命中：` 行，且至少一个 `EA §` / `D-xxx`」；`CLAUDE H80-6` 同步一句；`evaluation-asset-guard` 增 1 条断言。
> - **乙部**：`C-3`（无判据）删除；`C-4` 随 587 完成删除；`B-522-1` / `B-500-7b-2` 按单项证据门完成即删；`C-5` 保留棘轮。
> **未选**：删除客户端派生兜底（失败即整块不可用）；只加计数不加守卫。
> **边界**：真机读数以「服务端 ok 路径页面正常渲染服务端组」为准，instrument 的 0 调用由守卫静态锁定；归档空态未取到真机渲染证据（演示库非空）。
> **读数**：`todo-derive-instrument-guard` 3/3、`evaluation-asset-guard` 5/5、`test-tier-guard` 7/7 绿；`check-batch-commits --limit 1` 对缺「资产命中」判红（反例）。
> **落点**：`docs/src/components/record/todo-tab-shell.js`、`server/test/{todo-derive-instrument-guard,evaluation-asset-guard}.test.mjs`、`server/scripts/check-batch-commits.mjs`、`CLAUDE.md`。

## D-900 2026-11-21 — 前端一致性收口：两条表单 SD ＋ 错误态可操作化（批次 590）

> **评议 → 裁定 → 落点**（两轮 grill 六项）：① 议程项 / 发起 / 讨论项徽章统一改 `badgeHtml(..., 'info')`，暗色不再挂 indigo；② 全仓清账分三阶段（590 前端一致性 → 591 清账与 Harness）；③ 堵「留尾巴」采用「新规则 ＋ 守卫」，规则正文进阶段 591；④ 外部门四项单列 `EA §四`，不混入乙部；⑤ 旧计划 9 个未勾项逐条对账后归档；⑥ 两项「有原则无细则」（必填语义 / 筛选行可访问名）先补 SD 再改代码并给守卫。
> - **SD-66 / SD-67**：`required:true` ⇒ 控件 `required` ＋ `aria-required`，错误行 `role="alert"` ＋ `aria-describedby` ＋ `aria-invalid`；筛选行控件必须有 `<label for>` 或 `aria-label`，首项文本不充当名字。判例 `CASE-DESIGN-042` / `043`；守卫 `form-field-guard`（4 条，含反例自证）。
> - **错误态可操作化**：专班登记任务 / 成员流动待确认 / 支委会待议池与提案池 / 会前草案下拉 / 工作概况 —— 失败一律给「重新载入」或点选重试，不透 `error.message` 与 HTTP 状态码；`person-edit-modal` 的失败原因留在浮窗内（`#pe-save-err`）。
> - **行高端口改准**：`DS_03 §4.21.1` 由 32/40/48 改为 **44/48/56**，与 `styles.css:297-299` 与 SD-15 一改具改。
> **未选**：保留 `status-badge` 自建菜单（改为就地补 `aria-expanded/controls` ＋ 方向键，不引入 `menu-button` 的第二套视觉）；一次性清空调色板（维持按文件棘轮）。
> **边界**：删 `html.theme-dark` 的 `purple/rose` 4 条僵尸补丁后，dark 补丁计数下降；`stats.js` hex 清零按收基线纪律删条目（文件数 43 → 42）；`ui-control-system-guard` 控件面下限 200 → 199（考勤下拉改走 `selectInput`）。
> **读数**：guards **126 文件 / 888 断言全绿（146.1s）**；daily **265 / 120.3s**；真机两页 PASS（反馈页三态骨架＋列表；支书台支委会待议池渲染，控制台 0 error）。
> **落点**：`docs/src/**`（约 40 文件）、`content/04_web_design/design-system/{DS_03_COMPONENTS,CASES}.md`、`content/03_doc_system/CASES_INDEX.md`、`server/test/{form-field-guard,style-baseline,terminology-baseline,docs-governance-guard,date-canon-guard,ui-control-system-guard,test-tier-registry}`。

## D-901 2026-11-21 — 清账门：把「留尾巴」做成机检（批次 591）

> **评议 → 裁定 → 落点**：支书追问「乙部还有未完成工作，为什么计划不统一完成、是否是 AI 逃逸」⇒ 根因是四条 open 源（乙部 / `REVIEW_QUEUE` / 计划未勾项 / `EA §四`）没有统一的收尾口径，AI 每批只清眼前那一类。
> - **规则**：`CLAUDE.md` 甲部新增 `H50.3 计划收尾清账门`——每份计划验收必须附清账表，处置四类 open 源；每条只落「已闭环 / 已排批次 / 明确作废 / 外部门」四态之一。
> - **机检**：新增 `open-items-guard`（5 条）——① `REVIEW_QUEUE` 表行不得出现「已闭环」；② 乙部每条四要素齐且状态 ∈ {在办, 待触发}，`待触发` 必带触发条件；③ `.trae/documents/*.md` 有 `- [ ]` 时须 `<!-- parked: D-xxx -->` 或 `status: archived`；④ `EA §四` 必须有「外部门」小节并列出 L-02 / CI / 签收 / SMTP；⑤ 反例自证。
> - **外部门单列**：`EA §四` 新增「外部门（不阻断本机合并）」表——L-02 Linux 真机 / CI run id / 真人签收 / SMTP 实投，责任人统一为支书；乙部、计划清账表、`next_prompt` 只引用不复制。
> - **旧计划归档**：`.trae/documents/2026-11-02-audit-consolidation-and-cutover.md` 9 个未勾项逐条给出结论（均为「已完成」并附现行证据）后标 `status: archived`。
> - **服务守护**：新增 `server/scripts/ensure-service.mjs` ＋ `npm run service:ensure`，`H20.1` 增第 0 步；实测停服后 4s 恢复到 200。
> - **台账清理**：`REVIEW_QUEUE` 删 `B-552-1…6` 六条已闭环行。
> **未选**：只加规则不加守卫（会重复出现「规则在、执行靠自觉」）；把外部门混进乙部（`H50.1` 明令假任务不入表）。
> **边界**：`open-items-guard` 只判结构不判语义（判不了「结论是否真的成立」）；计划文件的 `- [ ]` 允许保留，只要整体已 archived 或逐项 parked。
> **读数**：`open-items-guard` 5/5 绿（含反例自证）；`test-tier-guard` 7/7（registry 127 文件 / 893 断言）；`service:ensure` 停服 → 4s 恢复 200。
> **落点**：`CLAUDE.md`（H20.1 / H50.3）、`.ctx/ENGINEERING_ASSESSMENT.md §四`、`.ctx/REVIEW_QUEUE.md`、`.trae/documents/2026-11-02-audit-consolidation-and-cutover.md`、`server/scripts/ensure-service.mjs`、`server/package.json`、`server/test/doc-lifecycle-guard.test.mjs`、`server/test-tier-registry.mjs`。

## D-902 2026-11-21 — 前端 lens 清账：20 条不一致逐条落（批次 592）

> **评议 → 裁定 → 落点**：支书要求「前端单独用 parallel agents 对照既有原则 / 规则 / 判例查不一致，报后按授意修」。两个独立 lens（视觉 / 交互与数据真值）各出一份带 `file:line` 的报告，支书裁定「19 条一次修完」。
> - **按规则修 16 条**：手拼徽章 → `badgeHtml`（work-map / assign / issue-form）；「已打回」tone 统一 warning；「开放中」success → warning；正式答复与汇报块改令牌底；专班通过 / 拒绝改 `btn-accent-soft` / `btn-outline`；成员变更预载失败补错误态＋重试（H32）；表态收进 `IssueStore.toggleReaction` 单一写口；赋权待办双跳转改单一路径；名册来源徽章 neutral；未读统一 warning；`p-2.5` / `gap-2.5` 归 12 / 8 档；考勤「已补」改 success 令牌；person-picker 补 `aria-controls`；references 三个 `label` 补 `for`；消息撰写框补 `aria-label`；日历移动端日详情补 dialog 语义 + Esc + 回焦。
> - **不修 1 条（冻结件）**：`about-entry.js` 的 `role=button` 死按钮属 `about-freeze-guard` 冻结面，冻结优先。
> - **判为不成立 3 条**：`feedback-tab` 用 `badgeVariantClass` 已属徽章单源；`activity-entry` 无「只读查看」胶囊；考勤行键盘落点=原生复选框属 2026-11-04 Task 3.1 既有裁定（不重开）。
> **未选**：给表态新增服务端写口（`PATCH /issues/:id` 是支委处置门，改权限面须支书裁）⇒ 登记 `REVIEW_QUEUE B-592-1`，未裁前不加端点。
> **边界**：`toggleReaction` 在 api 形态仍只改本机缓存（刷新回落），已在代码注释与队列双处写明；真机点赞验证受沙箱进程回收限制（BLOCKED-BY-ENV），以「页面与两个模块 200 ＋ guards/daily 全绿」代替。
> **读数**：guards **127 文件 / 893 断言全绿（140.2s）**；daily **265 / 108.5s**；`localstorage-key-guard` 删 `gsm1921-issue-cache` 僵尸登记后 10/10。
> **落点**：`docs/src/**`（约 15 文件）、`server/test/navigation-guard.test.mjs`、`docs/src/data/cache-registry.js`、`.ctx/REVIEW_QUEUE.md`。

## D-903 2026-11-21 — 工作树复原与 BOM 唯一性守卫（批次 593）

> **事实 → 裁定 → 落点**：23:48–23:49 一批写入把 4 个文件改成旧值并累加 BOM（`ACTIVE_CONTEXT` / `backup-daily.ps1` 各 3 个 BOM；`TIMESTAMPS` / `DECISION_LOG` 回退到 `D-901`；`TIMESTAMPS` 末行被截断），另有 59 个文件被改成 CRLF（无内容差异），同批 `server/test/**` 整批重写。
> - **裁定**：以 HEAD（`725591797`，`D-902`）为唯一正确版本；只对 4 个文件 `git checkout`，再 `git checkout -- .` 清行尾噪声；不做 `reset --hard`、不做 `git clean`。
> - **实测**：复原后 `git status --porcelain` = 0；`ACTIVE_CONTEXT` 头部回到单 BOM ＋ `---`。
> - **根因与防复发**：PowerShell `Set-Content -Encoding UTF8` 反复重写会累加 BOM（本次在 10 个存量文件里也测到 2–8 个 BOM：`tab-loading.css`、`.ctx/logs/archive/2026-10/specs/**` 8 份、`server/scripts/backup.ps1` 8 个）。新增 `bom-and-eol-guard`（3 条：BOM 唯一性 / frontmatter 锚点 / 反例自证），并把存量 10 个文件统一为「`.ps1` 保留单 BOM，其余 0 BOM」。
> - **顺手修**：`doc-consistency` 的 `read()` 不剥单 BOM，导致 S13 把有 frontmatter 的 `.ctx` 文件误判为「无 frontmatter」（2 行红）；改为解析前剥掉可选单 BOM。
> **未选**：把 BOM 一律禁用（PowerShell 5.1 读非 ASCII `.ps1` 需要单 BOM）；把 CRLF 噪声提交成一次「行尾归一」（会污染 blame，且 `core.autocrlf=true` 下无内容差异）。
> **读数**：`bom-and-eol-guard` 3/3；`doc-consistency` 21/21、`ctx-hygiene` 12/12、`docs-governance` 31/31、`test-tier-guard` 7/7（74/74 合计）；daily **265 / 118.4s**。
> **落点**：`server/test/bom-and-eol-guard.test.mjs`、`server/test/doc-consistency.test.mjs`、`server/test-tier-registry.mjs`（128 文件 / 896 断言）、10 个存量 BOM 文件。

## D-904 2026-11-21 — `.trae` 宣称对账：判定四态 ＋ 归档自洽守卫（批次 594）

> **评议 → 裁定 → 落点**：支书要求「`.trae` 所有文档宣称的工作在结果上已实现，重叠取最后一次状态」⇒ `.trae/` 被 gitignore、不可回滚也不备份，结论只能就地写回。
> - **裁定**：判定只用四态（已实现 / 已被后续覆盖 / 外部门 / 作废）；优先级按批次 590–593 的 `ACTIVE_CONTEXT` 与 `D-900`–`D-903`，不按文档日期。
> - **就地标注**：24 份计划（23 归档 ＋ 本计划 active 至 595）＋ 18 个 spec 全部补 `status: archived` ＋ `archived_at` ＋ 一句话 `archived_note`；正文不改。
> - **未勾项逐行 `concluded`**：24 行 `- [ ]` 逐行给结论（外部门 5 类：L-02 / CI run id / SMTP / M-01 / 真人签收；已排批次：precommit；已实现 2 项；已被覆盖 3 项），保留原勾选状态作审计痕迹。
> - **守卫加强**：`open-items-guard` 新增 ⑥「已归档 spec 仍留无结论未勾项即红」＋ ⑦ 反例——归档声明必须与内容自洽，不能靠加 `status` 掩盖未勾项。
> **未选**：按文档日期排优先级（会与 D-900–D-903 的现行结论冲突）；删正文未勾项（破坏审计痕迹）。
> **读数**：`open-items-guard` 7/7；guards **128 文件 / 898 断言全绿（154.7s）**；`doc-consistency` 21/21。
> **落点**：`.trae/documents/**`（24）、`.trae/specs/**`（18 × 3 文件）、`server/test/doc-lifecycle-guard.test.mjs`、`server/test-tier-registry.mjs`（898）、本文件与执行日志批次 594 节。

## D-905 2026-11-21 — evidence 准入：只留被引用的读数（批次 595）

> **评议 → 裁定 → 落点**：支书两次明确「不是完整备份到 evidence，evidence 也要一起清理，留下真正重要的信息、知识、智慧；历史 evidence 不再重要」⇒ 证据库的职能从「全量留档」改为「只存被 active 台账引用的读数」。
> - **裁定**：`CLAUDE.md` 新增 `H26.3a`——`.ctx/evidence/` 只存被 active 台账引用或被守卫 / 脚本消费的 `.md` / 小型 `.json`；不存截图、压缩包、原始日志；读数转写进 `DECISION_LOG` / `EA` / `ACTIVE_CONTEXT` 后原始件即删，需要时重跑再生。
> - **执行**：删前抽查并转写 6 组读数（恢复演练 / 跨层扫描 / perf 重测 / 页签例外 / 移动端仿真 / 用户任务走查），再整目录 `git rm`；保留 10 份被台账引用的 `.md`，另恢复 2 份被守卫消费的 fixture（`touch-forms.json` / `batch525-filter.json`）。结果 **1272 文件 / 99.1 MB → 12 文件 / 217 KB**。
> - **同批清引用**：`EA` 里 `2026-11-10/activity-detail/` 目录引用改为文字结论（双档实测通过），避免守卫判「引用不存在的证据」。
> - **守卫**：新增 `evidence-hygiene-guard`（4 条：禁 png/jpg/zip ／ 台账双向引用 ／ 单文件 ≤256 KB ／ 反例自证），登记 129 文件 / 902 断言。
> - **外部门**：`EA §四` 补 `M-01`（移动端三任务：回执 / 表决 / 查考勤），`open-items-guard::④` 机检项 4 → 5；AI 375 仿真通过只作下限，不计真人验收。
> **未选**：把证据全量搬到归档目录（支书明确不备份）；保留 `findings.json` 与截图（可重跑再生）；删 `.trae-html-share-packages/*.zip`（仓库内无生成入口，保留并记一行）。
> **边界**：运行态 `server/backups/`、`server/data*.db*`、`server/uploads/` 不属过程件，保留。
> **读数**：`evidence-hygiene-guard` 4/4；`open-items-guard` 7/7；guards **129 文件 / 902 断言全绿（173.7s）**；daily **265 / 128.9s**。
> **落点**：`.ctx/evidence/**`（1272 → 12）、`CLAUDE.md H26.3a`、`.ctx/README.md`、`.ctx/ENGINEERING_ASSESSMENT.md §四`、`server/test/doc-lifecycle-guard.test.mjs`、`server/test-tier-registry.mjs`。

## D-906 2026-11-22 — 意见反馈「表态」上服务端：按人存、匿名单向隐藏（批次 596）

> **评议 → 裁定 → 落点**：支书对 `B-592-1` 裁定「上服务端，按人存」⇒ 普通成员的表态不再只落本机缓存。
> - **写口**：`POST /api/v1/issues/:id/reactions`（`requireAuth`；同支部 + 可读该反馈；只增删本人 personId）。
> - **出口**：只回 `reactionCounts` 与 `myReactions`；`reactions` 原始 personId 数组**一律不出库**——匿名反馈不得借表态反查（与 `_realPersonId` 同口径）。
> - **不放宽原门**：`PATCH /issues/:id` 仍只支委层处置；成员直调 403。
> - **矩阵**：162 → 163（156 enforced / 5 self-service / 2 public / 0 known-risk）。
> - **前端**：`IssueStore.toggleReaction` 改 async（乐观更新 + 失败回滚 + 可读错误）；`reactions.js` / `issue-list.js` 只读计数与我的表态。
> **未选**：取消表态（支书选保留并按人存）；把表态并入 `PATCH /issues/:id`（会放宽处置门）。
> **读数**：`issue-reactions.test.mjs` 4/4（toggle / 出口无身份 / 401 / PATCH 403）；`write-policy-matrix` 与 `permission-gate` 全绿。
> **落点**：`server/routes/resources/index.js`、`server/security/write-policy-matrix.mjs`、`docs/src/{services/governance/issues.js,data/api-adapter.js,components/feedback/reactions.js,components/feedback/issue-list.js}`、`server/test/issue-reactions.test.mjs`。

## D-907 2026-11-22 — `.ctx` 瘦身：同一事实只出现一次（批次 597）

> **评议 → 裁定 → 落点**：支书要求「`.ctx` 必须瘦身，非极重要 / 不影响执行的信息只出现一次」⇒ 删除镜像与逐批沿革，只留当前投影与指针。
> - **ACTIVE_CONTEXT**：§2 由 46 条收到 **12 条**（只留仍影响下一步的）；§1 合并重复的六维 / 评分两条；27.1 KB → **7.8 KB**。
> - **EA**：§二 每维只留「证据 2–3 句 ＋ 下一改进项」（`evaluation-asset-guard` 依赖保留）；§一 表格压到 2 句；P0–P14 总账改一行指针；`L` 表只留未闭；§六改状态表；91.1 KB → **44 KB**。
> - **DECISION_LOG 索引**：2026-09 / 2026-11 巨型概要压为条数 ＋ 主题词；145.4 KB → **4.2 KB**。
> - **TIMESTAMPS**：>80 字备注逐字迁 `.ctx/logs/2026-11-EXECUTION_LOG.md` 附节；纯代码行不再逐条登记（git 为准）；113.1 KB → **49 KB / 216 登记行**；预算 31,400 → **9,000**（只降）。
> - **SNAPSHOT**：§I 树 / §III 页面表降为摘要＋指针；28 KB → **10.7 KB**。**EXECUTION_LOG_INDEX** 删逐条索引：34.4 → **11 KB**。**REVIEW_QUEUE** 删「全局评估总表」镜像、附录压表：17.2 → **9.8 KB**。
> - **守卫**：`ctx-hygiene ⑤` 增「§2 ≤14 条 ＋ ≤16KB」；`⑦` SNAPSHOT 250 → **150 行**。
> **未选**：删 10 月日志（唯一历史，保留）；删 `TIMESTAMPS` 行到 200 以下（`S13` 登记面下限）；把规则正文搬进 `.ctx`（`H26.3` 禁止）。
> **读数**：`.ctx` 顶层 8 文件 **293.9 KB → 140 KB**（TIMESTAMPS 保留 216 行以过 `S13 ≥200` / `N1 ≥210`）；`ctx-hygiene` / `doc-consistency` / `docs-governance` / `evaluation-asset` / `open-items` 同跑 **76/76**。
> **落点**：`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,TIMESTAMPS,SNAPSHOT,REVIEW_QUEUE}.md`、`.ctx/logs/{DECISION_LOG,EXECUTION_LOG_INDEX,2026-11-EXECUTION_LOG}.md`、`server/test/{ctx-hygiene-guard,timestamps-note-baseline}.mjs`。

## D-908 2026-11-22 — `.trae` 收尾与过程件清零（批次 598）

> **评议 → 裁定 → 落点**：支书要求「`.trae` 所有宣称在结果上已实现；临时 / 工作过程文件全部清理」⇒ 补最后 9 行逐行结论，并把「归档件仍留未勾项」纳入守卫。
> - **逐行结论**：`2026-11-02-audit-consolidation-and-cutover.md` 的 9 行 `- [ ]` 各加 `<!-- concluded: 已完成（九项核验结论表 #N） -->`。
> - **守卫加强**：`open-items-guard ③` 对 documents 复用 specs ⑥ 的同口径——**归档件仍留未勾项时每行必须有 concluded**，不能靠 `status: archived` 掩盖。
> - **过程件**：删除 `.trae-html-share-packages/`（10 个 zip / 6.5 MB，仓库内无生成入口）；`.tmp/` 清空；`.browsers/**/*.log` 已为 0。
> **未选**：保留分享包（支书裁定删）；把 `.trae` 标 `status: archived` 当作结论（守卫已不允许）。
> **读数**：guards **129 文件 / 902 断言全绿（138.9s）**；daily **265 / 107.4s**；`audit-tabs --all` **P0 0 / P1 0 / P2 0 / exception 44**；`.tmp` 0 文件。
> **落点**：`.trae/documents/2026-11-02-audit-consolidation-and-cutover.md`、`server/test/doc-lifecycle-guard.test.mjs`、`.trae-html-share-packages/`（删除）。

## D-909 2026-11-22 — `.trae` 清零与守卫解耦（批次 599）

> **评议 → 裁定 → 落点**：支书问「`.trae` 的 spec 和 documents 还有残存价值吗？没有可删除」⇒ 全部已归档且未勾项全有结论，结论已在 `.ctx/logs`，保留只剩维护成本。
> - **删除**：`.trae/documents`（25）与 `.trae/specs`（18）整目录删除；`.trae` 被 gitignore，不可回滚，删除前结论已写入执行日志批次 599 节。
> - **守卫解耦**：`open-items-guard ③` 改「若 `.trae/**` 存在则校验 archived ＋ 逐行 `concluded`」；删 ⑥ 与 `spec-task-consistency`（3 条）；4 文件 7 处注释出处改「历史 spec（已删）」。
> - **规则改准**：`CLAUDE.md H50.3` ③ 「`.trae/**`（如存在）」；守卫说明同步外部门五项。
> **未选**：保留 `.trae` 作审计痕迹（支书裁定删）；为删除再加备份（`H26.3a` 不备份过程件）。
> **读数**：guards **129/902 → 128/898**；`.trae` 文件数 43 → 0。
> **落点**：`.trae/**`（删除）、`server/test/doc-lifecycle-guard.test.mjs`、`server/test-tier-registry.mjs`、`CLAUDE.md H50.3`。

## D-910 2026-11-22 — 守卫三层收敛：探针优先、归并不删断言（批次 600）

> **评议 → 裁定 → 落点**：支书「守卫最重要的是探测，其次才是改错；太多守卫容易因硬编码过拟合」⇒ 采三层：结果探针 / 语义守卫 / 样式棘轮归并件。
> - **探针**：`npm run probe:stage` 只报 6 步断点（服务 / 核心页 / 写口 / 契约表 / docs 链接 / 层计数），不维护白名单。
> - **归并**：52 个样式 / 文档 / 导航类守卫 → 5 个（`doc-lifecycle` / `style-ratchet` / `color-ratchet` / `component-ratchet` / `navigation`），源件包进独立块作用域，断言逐条保留。
> - **预算**：`test-tier-guard` 改软告警（超登记值 WARN，超 25% 才红）；`H25` 增「新增守卫先并入归并件」。
> - **引用**：29 个 md 的守卫名 / 断言号前缀批量改指归并件，`§0.2` 与 README 测试清单同批对齐。
> **未选**：删断言到 ≤600（会丢覆盖）；保留 52 个源件（文件数不降）。
> **偏差**：目标 ≤80 文件实到 **81**；断言仍 **898**（未删）；guards 墙钟 157s→260s。
> **读数**：`probe:stage` 6/6；guards 81 文件 / 898 断言全绿（260.5s）；daily 265 全绿；`doc-consistency` 21/21。
> **落点**：`server/test/{doc-lifecycle,style-ratchet,color-ratchet,component-ratchet,navigation}-guard.test.mjs`、`server/scripts/probe-stage.mjs`、`server/test-tier-registry.mjs`、`server/test/test-tier-guard.test.mjs`、`CLAUDE.md H25`、`content/**` 29 文件引用。

## D-911 2026-11-22 — help 外抽评估：撤回并转 backlog（批次 601）

> **评议 → 裁定 → 落点**：`help.html` 315KB 把样式 / 脚本与正文混在一起 ⇒ 只搬不改，抽 `docs/src/help.{css,js}`，页面换 `<link>` / `<script src>`。
> - **移出**：`<style>` 25.9KB → `help.css`；内联 `<script>` 1.6KB → `help.js`；带 `?v=20261120a`。
> - **content 去重缩小范围**：`SD-57` 等为跨文档引用（非重复定义）；`OPERATIONS_GUIDE §19`（规则）与 `TERMINOLOGY.md`（词条）职责不同 ⇒ 不删不改。
> **未选**：删 help 章节（会破 `validation-site-coverage` 覆盖）；改守卫扫描面以便外抽（违背「实现不改判据」）。
> **结果：外抽撤回**——`help.html` 恢复内联，`help.css` / `help.js` 删除；3 条样式判据写死扫 `docs/help.html`，按「探测优先、不为实现改判据」原则留给 backlog（判据改成按目录扫描后再做）。
> **偏差**：content −20% 与 help −27KB 均未达成；本批只留下「外抽会触发哪些硬编码扫描面」这一结论。
> **读数**：`help.html` 315KB（回原状）；`style-ratchet` / `component-ratchet` 222/222。
> **落点**：`docs/help.html`（已恢复）；backlog 记「help 外抽待守卫扫描面目录化」。

## D-912 2026-11-22 — backlog 复核与 C-5 状态（批次 602）

> **评议 → 裁定 → 落点**：支书要求「完成所有剩余工作」⇒ 先把可判定的 backlog 逐条落态，再把真正未完成的 `C-5` 以存量读数固定。
> - **B-541-10 作废**：`server/package.json` 全部为 `node scripts/*.mjs`，无 PowerShell / Windows 专有语法；表达式索引并入 `B-541-6`。按 `H50.3` 写理由并删行。
> - **B-541-2/3/4/6/7 保持触发**：读过滤 / 画布 UI / 宽表阈值 / 组件散件均未到触发条件；复核结论写 `REVIEW_QUEUE`。
> - **C-5 继续在办**：`docs/**` 的 `text-xs` 存量 **1709 处**；一次批量上迁会同时冲击字号 / 密度 / 视觉验收，下一批按「先正文段、后辅助标签、逐文件棘轮」推进。
> **未选**：本批强行批量替换 `text-xs`（风险高、无真机读数）；把外部门伪装完成。
> **读数**：`REVIEW_QUEUE` B 类 6 → 5；`text-xs` 1709；guards 81/898 全绿（161.1s）；daily 265 全绿。
> **落点**：`.ctx/REVIEW_QUEUE.md`、`.ctx/ACTIVE_CONTEXT.md §3`、`content/**` 12 文件刷卡。

## D-913 2026-11-22 — 顶栏控件梯（判例＋特例）与六维批判重评（批次 603）

> **评议 → 裁定 → 落点**：支书指出「`a` 改了 `button` 没改」属逃逸，且六维需重新批判评估 ⇒ 把顶栏收成一个控件族两档值，并按证据重评六维。
> - **顶栏控件梯**：`#app-header` 六个可交互控件（汉堡 / 登录 / 我的档案 / 台主 CTA / 一键汇报 / 铃铛）桌面 36、移动 44，命中区均 ≥44×44。上一轮把汉堡留 44 是未经裁定的自造例外（`H27` E4），本批撤销。
> - **特例只三类**：`.role-label`（指示件）、`.party-emblem-wrapper`（图片）、`#branch-view-exit.btn-text`（金底条内联文字）；新增顶栏控件默认进梯，出梯须支书裁定并登记 `CASE-DESIGN-044`。
> - **六维重评（逐维支书确认）**：业务 **77** · 安全 **75** · 体验 **74** · 测试 **69** · 架构 **73** · 部署 **67**。两条新反面证据：① 评分台账测试读数漂移（129/902 vs 81/898）未被守卫 ⑫ 拦住；② 顶栏同族漏改。其余按支书口径收紧下调。
> **未选**：把汉堡单独留 44 并称「移动入口特例」（无裁定、无登记）；全站 36（破移动命中区）；只改顶栏而不登记判例。
> **读数**：daily **32 / 265 全绿（131.5s）**；guards **81 文件全绿（159.4s）**（`S5` 曾判红 239→240，改令牌后 **236**，基线同步下调）；`probe:stage` 6/6；`audit-tabs --all` 46 页签 P0/P1/P2 0 / exception 44（239.7s）。
> **落点**：`docs/src/styles.css`；`content/04_web_design/design-system/{DS_03_COMPONENTS,CASES,DESIGN_SYSTEM}.md`；`content/03_doc_system/CASES_INDEX.md`；`content/05_ai_coding/UI_REVIEW_CHECKLIST.md`；`server/test/{component-ratchet-guard.test.mjs,style-baseline.mjs}`；`.ctx/{ENGINEERING_ASSESSMENT,ACTIVE_CONTEXT,ACTIVE_RULINGS}.md`。

## D-914 2026-11-23 — C-5 撤销、「棘轮」改人话、四项改进项收口与外部准则探查（批次 604）

> **评议 → 裁定 → 落点**：支书问「C-5 是否真是持续性任务」「棘轮是什么意思」，并要求「能收尾的工作必须有明确验收标准的守卫」＋用 `web-design-guidelines` 查漏。
> - **C-5 撤销**：`text-xs`（12px）是 DS_02 明文允许的「说明句」档（正文段才要 13px），「1709 处全部上迁」与设计规则冲突，不是任务。乙部删行；新增由 `style-ratchet-guard::Q6` 的只减不增基线守住。
> - **「棘轮」改人话**：`CLAUDE.md H25` 定义「棘轮＝只减不增的存量基线」；active 台账（ACTIVE_CONTEXT / EA / REVIEW_QUEUE）改写为「只减不增基线」。
> - **四项改进项收口**：`B-603-1` 对象模型单一源（定义只在 `OBJECT_MODEL §2.1`，`PARTY_COMMITTEE_DESIGN §2.7` 只留指针；`single-fact-consistency::⑥`）；`B-603-2` 矩阵门名必须都有处理分支（`write-policy-matrix` 新增断言）；`B-603-4` EA 测试读数 ≡ `test-tier-registry`（`evaluation-asset-guard::⑤`）；`B-603-3` 体验不设数字目标，验收＝逐文件不超基线、不出现新文件。
> - **外部准则探查（web-design-guidelines）**：findings 两处实修——`help.html` 焦点注释与 `FOCUS-2` 矛盾（「2px 环」实为只变边框色）改准；`index.html` 两枚党徽补 `width/height`（48 / 56）。其余逐族对照落 `UI_REVIEW_CHECKLIST ⑨`，明确三条特例：`Intl.*` 不采用（本地时区口径 `D-780`）、`text-wrap: balance` 不采用、内联 `onclick` 8 处保留（仅 stopPropagation，非 div 伪按钮，未启 CSP）。
> **未选**：把 `text-xs` 全量迁 13px（违反 DS_02）；把「压到 200 以下」当任务（无验收终点）；为凑分改六维（本批无新加减分证据）。
> **读数**：daily **32 文件 / 266 断言全绿（124.2s）**；guards **81 文件全绿（182.2s）**；`probe:stage` 6/6；专项断言新增 3 条（矩阵门名 / EA 读数 / 对象单一源）均带反例自证。
> **落点**：`CLAUDE.md`（H25 ＋ 乙部）；`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,REVIEW_QUEUE,TIMESTAMPS}.md`；`content/04_web_design/contracts/PARTY_COMMITTEE_DESIGN.md`；`content/05_ai_coding/UI_REVIEW_CHECKLIST.md`；`docs/{help,index}.html`；`server/test/{write-policy-matrix,evaluation-asset-guard,single-fact-consistency}.test.mjs`。

> **续（批次 604 续）**：外部准则里能布尔化的五条落成机检，并入 `component-ratchet-guard` 源件 16
> `viewport-and-touch-guard`（每条带反例）：`TC-1` `scroll-padding-top ≡ #app-header height`（`html` 补 56px 后逐值比对）；
> `TC-2` `touch-action: manipulation` 覆盖九类可交互控件；`TC-3` `.sidebar-nav` 与 `.modal-body` 双 `overscroll-behavior: contain`；
> `TC-4` `-webkit-tap-highlight-color: transparent`；`TC-5` 静态页 `<img>` 必须 alt ＋ 数值宽高、JS 模板必须 alt。
> 同批改正登记漂移：批次 604 写 guards「实然 901」，实测 **898**（多记 3 条）⇒ 本批实测 **905**（含新增 7 条）并同步 registry / EA / ACTIVE_CONTEXT。
> 二次探查（规则指针可靠性）：D-910 归并后 21 处文档仍引用已不存在的守卫文件名（`docs/src/AGENTS.md` 验证命令、`server/README.md` 清单、DS_02 / DS_03 / Q 集）⇒ 全部改为归并件名 ＋ 源件号；
> 新守卫 `doc-lifecycle-guard` 源件 5 `guard-citation-guard`（GC-1 引用即存在 / GC-2 反例；归并对照台账 `GUARD_INVENTORY.md` 豁免）。
> **读数**：`component-ratchet-guard` 129 条全绿；`doc-lifecycle-guard` 55 条全绿（GC-1 扫 94 个 `.md`、0 悬空）；真机（Playwright 390×844）`touch-action: manipulation`、`tap-highlight rgba(0,0,0,0)`、
> `scroll-padding-top: 56px`、无横向溢出、控制台 0 error、首 Tab 落 skip link 且 `outline: solid`；guards **81 文件 / 905 断言全绿**、daily **32 / 266 全绿**。
> **落点**：`docs/src/styles.css`（`html` 两声明）；`docs/{help,login}.html`（党徽尺寸归一为属性）；`content/05_ai_coding/UI_REVIEW_CHECKLIST.md` ⑨；
> `server/test/{component-ratchet-guard.test.mjs,doc-lifecycle-guard.test.mjs,test-tier-registry.mjs}`；`docs/src/AGENTS.md`；`server/README.md`；`content/04_web_design/design-system/{DS_02_TYPE_AND_SIZE,DS_03_COMPONENTS}.md`；`content/05_ai_coding/{REVIEW_QUESTION_SET,TEST_AND_VERIFICATION}.md`；`.ctx/{ENGINEERING_ASSESSMENT,ACTIVE_CONTEXT,TIMESTAMPS}.md`。

## D-915 2026-11-23 — D2 处置完整性、C2 往返复跑（`B-605-1` 收口 · 批次 605）

> **评议 → 裁定 → 落点**：乙部唯一在办项 `B-605-1`（D2 扩面 ＋ C2 复跑）是否真的可收尾。
> - **D2 口径改为「46/46 显式处置」**：46 个页签中只有 5 个是「列表行＝单一集合长度」；其余 41 个是派生视图，强行对账会造出假 P0（实测 `disc.review` 的 13 = activityReviews 11 ＋ taskforceReviews 2）。故每个页签必须二选一：写对账规则，或写 `countSkip` 理由。
> - **C2 旧读数作废**：全量审计实测 C2 **37 pass** / 12 destructive exception（有理由）/ 207 skip；EA 旧写「0 pass」为陈旧值。
> - **机检**：`workbench-audit-coverage::W7`（有规则或理由、`total` 规则必须带 `countSelector`、规则数 ≥ 5 只增不减，含两条反例）。
> **未选**：给 41 个派生视图硬凑「单一集合」规则（会产出假 P0）；把 D2 做成点分段后再对账（审计不驱动交互，成本高于收益）。
> **读数**：`--all --only D,C` → P0 0 / P1 0 / P2 0 · exception 12；D1 46 pass、D2 5 pass、C2 37 pass。
> **落点**：`server/scripts/audit/endpoint-map.mjs`（5 规则 ＋ 41 `countSkip`）；`server/test/workbench-audit-coverage.test.mjs::W7`；`server/test-tier-registry.mjs`（daily 264）；`CLAUDE.md` 乙部（`B-605-1` 删行，`B-605-2` 多支部读过滤接线在办）；`.ctx/{ENGINEERING_ASSESSMENT,ACTIVE_CONTEXT,TIMESTAMPS}.md`。

## D-916 2026-11-23 — 乙部允许清空：`open-items-guard ②` 只核表头（批次 606）

> **评议 → 裁定 → 落点**：`B-605-2` 收口后乙部按 `H50.1`「完成即删」删到 0 行，`open-items-guard ②` 的 `rows.length ≥ 1` 判红——与 `H20.3`「乙部当前无未完成项」的合法状态自相矛盾。
> - **裁定**：母本（`H50.1` / `H20.3`）优先；守卫改为「乙部表头（`| ID |` / `| 目标批次 |`）必须在、数据行可为 0」，并补反例（无表头判红）。守的还是「表格口径被改坏」，不再要求「至少一行」。
> - **未选**：① 保留 `rows ≥ 1` 并塞一行占位（造假任务，违反 `H50.1`）；② 直接删掉该断言（失去「表格被改坏」的探测）。
> **读数**：`doc-lifecycle-guard` 定向 **55/55**；guards 全量绿。
> **落点**：`server/test/doc-lifecycle-guard.test.mjs::②` ＋ 反例⑤；`CLAUDE.md` 乙部（`B-605-2` 删行）；`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,REVIEW_QUEUE,TIMESTAMPS}.md`。

## D-917 2026-11-23 — release 分支提交文字收口：只改写 6 条格式异常标题（批次 608）

> **评议 → 裁定 → 落点**：合并 main 前体检 `main..HEAD` 88 条——违规 0、告警 63；其中 6 条标题格式异常（`550a` / `549a` / `547a` / `542（续）` / `542（续2）` / `538 补正`）。
> - **裁定（支书确认）**：只改写这 6 条标题（`批次 N 续：` / `批次 N 更正：`），其余 82 条保持原样；改写后 `main..HEAD` 全部 hash 变化，先留 `refs/backup/pre-reword`，并把执行日志 4 处旧 hash 引用改为 `git log --grep` 检索。
> - **未选**：① 全量重写 88 条（断掉大量正文互引，收益不足）；② 不改写（保留 `550a` 等不可检索标题）。
> **读数**：`check-batch-commits --limit 90` → 违规 0、告警 **63 → 53**（余下均为规则晚于提交的政策性告警）。
> **落点**：本文件 D-917；`.ctx/logs/2026-11-EXECUTION_LOG.md`（批次 608 节与 4 处 hash 引用）；`refs/backup/pre-reword`（回滚点）。

## D-918 2026-11-24 — 六维严格重评：78/77/75/70/72/70（批次 613）

> **评议 → 裁定 → 落点**：支书要求「按实际再做一次六维评分并给提分建议」，并明确允许测试维按证据下调（先 grill 后落地）。
> - **加分证据**：多支部读面逐口取证 ＋ 开关演练 26/26；CI run `45232134920`（daily / deploy-verify / install-linux 三 job success）；Linux 安装/更新全链；IA A 40 / B 6；D2 46/46、C2 37 pass；备份 `integrity_check=ok`；`npm audit --omit=dev` 0。
> - **扣分证据**：full 长期未绿，本批一次修掉 12 处夹具 / 守卫漂移（71 条行号、2 处陈旧断言、2 处迁移夹具、1 处 DOM-id 误判）——测试维护质量实证不足；共享口令仍作非生产回退；systemd / nginx 真机段未验；双适配器与组件散件未收敛。
> - **裁定分**：业务 **78**（+1）· 安全 **77**（+2）· 体验 **75**（+1）· 测试 **70**（+1，先按 69→65 的扣分逻辑准备，full 修绿后回调到 70）· 架构 **72**（−1）· 部署 **70**（+3）。
> **未选**：测试维直接给 75+（full 刚恢复，不把一次修复当长期稳定）；部署给 75（真机段仍未验）。
> **读数**：`test:full` 修后复跑见执行日志批次 612；daily 264 / guards 907。
> **落点**：`EA §一 / §2.x / §5.2`；`ACTIVE_CONTEXT §1`；`TIMESTAMPS`。

> **本文件续编说明**：本文件按批追加、不改写既有条目；当前止于 `D-967`**（共 **141** 条）。

## D-931 2026-11-25 — 死代码第一类删除：入口可达性审计为准，7 个不可达模块清除（批次 635）

> **评议 → 裁定 → 落点**：支书第 3 项「①根本不能调用 ②根本无需使用」两类处置中的第一类收尾。
> - **口径**：把 `server/scripts/dead-code-audit.mjs` 升级为**入口可达性审计**——入口＝HTML `<script src>` ＋ `entries/workspace/*-entry.js` ＋ **服务端对 `docs/src` 的 import**；边＝静态 import ＋ 能力表动态规格（按 `capabilities/` 解析）；三面（入口图 / 能力表 / 全文引用）都不命中的才判不可达。
> - **删除 7 个**：`core/domain/party-overview.js`、`entries/tabs/{disc,leader,org,prop,visitor}/my-dispatch-tab.js`（IA 62→45 遗留）、`entries/tabs/party-committee/issue-review-tab.js`。
> - **救回 1 个**：`core/domain/party-group-scope.js` 被 `server/routes/leader-progress.js` 直接 import——首轮误判不可达，`page-sweep` 立即红；审计补「服务端种子」后恢复，作为口径反例写进本条目。
> - **不删**：零引用导出 334 个只登记（多为测试导出 / 动态属性），`H10.4` 要求判据可机检，此处只能人工核。
> - **机检**：`component-ratchet-guard::D3` 内联同口径扫描，断言不可达集合为空。
> **读数**：审计 模块 324 / 不可达 0 / 零引用导出 334；`component-ratchet` 132/132；`page-sweep` 16/16（163.6s）；`test:daily` 266 全绿 109.6s。
> **落点**：`server/scripts/dead-code-audit.mjs`、7 个删除文件、`server/test/component-ratchet-guard.test.mjs`、`.ctx/TIMESTAMPS.md`（`party-overview` 行改记 `party-group-scope` 的「不可删」事实）。

## D-930 2026-11-25 — 判例—守卫覆盖审计：判例转规范须给数值判据 ＋ 机检或人工核（批次 632）

> **评议 → 裁定 → 落点**：回答支书「我的每一次判例给你带来了什么」——审计 63 条判例的守卫覆盖。
> - **实测**：`server/scripts/case-guard-coverage.mjs` → 有机检 **25** 条、仅人工核 **38** 条、「声称有机检但找不到」**0** 条；清单 `.ctx/evidence/2026-11-25/case-guard-coverage.md`。
> - **结论**：判例写进文档这一步有效（无虚报守卫）；失效点在「判据没数值化、守卫只覆盖发现问题的那个节点」——本轮已由 `CASE-DESIGN-045` / `046` 与 `D-898 → D-925` 改判实证。
> - **规则**：`H10.4` 补一句——判例转规范时必须同时给「数值判据」与「机检或人工核登记」，人工核须进 `REVIEW_QUEUE` 并写复评触发；只写「以后都应如此」视为未落地。
> - **排期**：38 条人工核逐条处置登记 `B-632-1`（补守卫或降级登记），不作一次性批量改动。
> **未选**：为 38 条一次性补 38 个守卫（多数缺可机检的数值面，硬写会制造恒真守卫）。
> **读数**：`case-guard-coverage` 63 条 / 三分类如上；`doc-lifecycle` / `doc-consistency` / `open-items` 全绿（收尾批同批跑）。
> **落点**：`CLAUDE.md H10.4`；`server/scripts/case-guard-coverage.mjs`；`.ctx/evidence/2026-11-25/case-guard-coverage.md`；`.ctx/ENGINEERING_ASSESSMENT.md §2.5`；`.ctx/REVIEW_QUEUE.md B-632-1`。

## D-929 2026-11-25 — 死代码分两类处置：`?dev` 收主机名门 ＋ 非生产开关登记 ＋ 清点入口（批次 631）

> **评议 → 裁定 → 落点**：支书第 3 项「登录开发模式的代码是不是死代码、全系统还有多少、两类怎么处理」，选 **「分两类处置」**。
> - **① 根本不能调用**：登录页 9 张身份卡在生产不生成 DOM（`_DEV_ALLOWED` 为假时元素为 null），属已死分支；本轮**不盲删**，先立清点入口 `server/scripts/dead-code-audit.mjs`（输出孤立模块与零外部引用导出，删除须人工复核）。
> - **② 生产不需要但运维有用**：`?dev=1` 改为**主机名门为必要条件**（生产域名下拼参数不再能进开发登录）；`ALLOW_MULTI_BRANCH` / `IAAA_MOCK` / `DISABLE_PASSWORD_CHECK` / `ALLOW_DEMO_DATA` / `SANDBOX_MODE` / `?dev` 六项登记进 `server/run-mode.js` 头注「仅非生产开关」清单。
> - **读数**：`component-ratchet-guard` 131/131（新增 D1 / D2 两条：主机名门 ＋ 开关清单 ＋ 清点脚本存在）；清点现状＝模块 331 / 疑似孤立 0（静态口径下界）/ 零外部引用导出 335。
> **未选**：批量删除 335 个零引用导出（无法排除动态取属性，误删即白屏）；只建清单不动 `?dev`（生产可被拼参数绕过）。
> **落点**：`docs/src/entries/pages/login-entry.js`、`server/run-mode.js`、`server/scripts/dead-code-audit.mjs`、`server/test/component-ratchet-guard.test.mjs`。

## D-928 2026-11-25 — mock 时效：补 11 月已完场次 ＋ 草稿不再充当「今日会议」（批次 630）

> **评议 → 裁定 → 落点**：支书第 6 项「打开今天还是 9 月的支部大会」，选 **「滚动窗口重做 ＋ 修缺陷」**。
> - **数据**：活动 38 → 42，补 4 场 11 月已完成场次（`act-41` 主题党日 11-04 / `act-42` 党小组会 11-08 / `act-43` 支委会 11-13 / `act-44` 主题党日 11-19）；`act-40`（11-25）保留为草稿样本。
> - **缺陷**：`today-summary` 的「今日会议」与「最近动态」均加 `!draft` 过滤，草稿不再计入；新增单测 ⑬。
> - **契约**：`domain-contract` 同步 `activities 38→42`、派生 `workgroups 46→50`、`workgroup_members 103→107`（每场活动派生 1 组 ＋ 1 组织者成员）。
> - **守卫**：`demo-window-guard::W3` 由「11 月只放计划态」改判为「以最新活动日为锚，最近 28 天 ≥4 场非草稿，且必须保留 ≥1 条草稿样本」。
> **未选**：把整库锚点化改为运行时滚动平移（需数据层重构，登记为后续批次 `P-9`）；只改文案不补数据。
> **读数**：`demo-window-guard` 5/5；`today-summary` 10/10；`data-contract` 7/7；`test:daily` 266 全绿 189.6s。
> **落点**：`docs/src/data/mock/activities.js`、`docs/src/services/governance/today-summary.js`、`server/data/domain-contract.mjs`、`server/test/{demo-window-guard,today-summary}.test.mjs`。

## D-927 2026-11-25 — 按钮组三层算法 ＋ 党小组主从栏降密（批次 629）

> **评议 → 裁定 → 落点**：支书第 8 项「该一行时不在一行、该分行时不分行」与第 7 项「党小组织看得眼睛胀」，分层选 **「三层算法」**。
> - **裁定**：页头组间可换行；卡头 `.card-head__actions` ≥641 组内 `nowrap`（≤640 随 aside 整组掉行后才折行）；表单底部新增唯一出口 `.form-actions`（`nowrap` ＋ 子项 `flex:0 0 auto`），按钮恒同组。党小组右栏三段改为「一次展开一段」（组员汇报改 `<details>` 折叠，台账默认展开、变更记录维持原折叠），左栏行三行压两行。
> - **未选**：一律不换行（窄屏靠横滚）；每台工作台单独定义优先级（工作量大，先跑三层算法一轮再评估）。
> - **读数**：`style-ratchet-guard` 100/100（W7 新增两层 nowrap 断言）；`test:daily` 全绿。
> - **落点**：`docs/src/styles.css`（`.card-head__actions` / `.form-actions`）、`entries/tabs/secretary/{group-progress-tab,committee-meeting-tab}.js`、`entries/tabs/{leader/overview,org/taskforce}-tab.js`；`DS_06 SD-60` 增三层算法；`CASE-DESIGN-046`。

## D-926 2026-11-25 — 括注准入：字段状态与只读标记不得进括注（批次 628）

> **评议 → 裁定 → 落点**：支书八项专项第 1 项「括弧里此地无银的表达比比皆是，所有括弧都要过一遍」，选 **「全面瘦身」**。
> - **裁定**：括注只承载三类信息——判据口径、枚举示例、派生关系；**不得**承载字段状态（必填 / 选填 / 可空 / 可选 / 多选）、只读标记、日期范围、单位换算。必填只保留标签星号 ＋ 一处图例；只读一律由 `view-capability.js::readonlyMeta` 派生。
> - **执行**：新增可复用清点脚本 `server/scripts/copy-parens-audit.mjs`（`--apply` 只做机械删除）；本轮机械清零字段状态 117 处（含「（多选）」）、只读标记 11 处，涉及 41 个文件 77 行；示例 / 口径 / 派生关系括注保留。
> - **未选**：只清首屏（会出现同字段两种写法）；把示例与口径也一并删除（会丢判据）。
> - **读数**：`copy-parens-audit` 复扫 FIELD_STATUS 0 / READONLY 0；`copy-guard` 25/25（新增 `C5b` 基线 0）；`test:daily` 266 全绿 123.5s。
> - **落点**：`DS_03 §4.18.2 C5`（含 C5b 判据）；`server/scripts/copy-parens-audit.mjs`；`server/test/copy-guard.test.mjs`；`docs/src/**` 41 文件。

## D-925 2026-11-25 — 脏乱繁专项第一批：主色按场域分色 ＋ 指标卡改回等分 ＋ 图标只给可数值化状态上色（批次 627）

> **评议 → 裁定 → 落点**：支书就八项脏乱繁专项提出两轮口径问答（AskUserQuestion，2026-11-25），本批落地其中三项视觉决策。
> - **主色**：选 **「按场域分色」**——登录页、党委台与支部治理四台（secretary / org / prop / disc）以 `<html data-accent-scope="party">` 固定党建红；个人台（成员 / 组长 / 支部只读）与访客台保留 7 套主题。实现：`ACCENT_COLORS` 增 `party-red`（base `#CE1126`，亮/暗各 9 token），`theme.js::resolveAppliedAccentRole` 优先返回；`party-red` 不进 `ACCENT_PALETTE`（设置页仍 7 项）。
> - **指标卡**：选 **「恢复等分并修字」**——`.stat-grid--content` / `.metric-band--cards--content` 由 `auto-fit minmax(0,max-content)` 改 `repeat(4, minmax(0,1fr))` ＋ `align-items:stretch`；`.stat-card__value` 行高 `1` → `1.25`。原「按内容收窄」（`D-898`）作废，`DS_06` 条文改写并补判例 `CASE-DESIGN-045`。
> - **图标着色**：选「全部都要有颜色」的目标，口径收敛为 **指标 / 状态类一律走 `--tint` 并按数据取功能色，导航 / 动作类保持 `currentColor` 继承**；`DS_03 §4.11.2` 原条文已覆盖，不新增规则，只把「考勤按出勤率取色」写进判例证据。
> - **顺带改判**：待答复直达条是动作入口，底色由 info 状态色改回主题 soft 三件套（`overview-dispatch-bar.js`），C7 守卫同步改判；另修 3 处蓝色越位（选中按钮 / 蓝字动作 / 行动条）。
> **未选**：主操作统一党建红（会压掉个人台主题）；默认主题改红（切换后仍变色）；保留收窄只设下限（1440 下仍留大块空白）。
> **读数**：`color-ratchet-guard` 70/70（T1 由 7 主题改 7 主题 ＋ 1 场域色，T14 新增场域声明检查）；`style-ratchet-guard` 99/99（W6 新增等分与行高断言）；`test-tier-guard` 7/7。
> **落点**：`docs/src/core/domain/constants.js`、`core/boot/theme.js`、6 个 html、`styles.css`、`components/{shell/header,governance/overview-dispatch-bar}.js`、`entries/tabs/secretary/feedback-tab.js`、`entries/pages/settings-entry.js`；`server/test/{color-ratchet-guard,style-ratchet-guard,style-baseline}.test/mjs`；`DS_01` / `DS_06` / design `CASES.md` / `CASES_INDEX.md`。

## D-924 2026-11-24 — P-7 选 ①：恢复「深链展开日历卡」（批次 623）

> **评议 → 裁定 → 落点**：回滚后 `page-sweep S21` 红；支书就 `P-7` 三选项选 **①「恢复『深链展开日历卡』」**（AskUserQuestion，2026-11-24）——即**书面批准该 UI 行为**。
> - **裁定**：恢复 `calendarCardShouldOpen(navTarget)`（`?activityId=` / `?view=activities` 也展开）＋ `_pinnedOpen`（重绘不关闭，直到用户手动收起）；`P-5` / `P-6` 仍保持回滚，不再动。
> - **未选**：② 改 S21 判据为「首帧不展开」；③ 暂不处理、暂不推送。
> - **读数**：`page-sweep S21` 9.3s **绿**；`block-config-ui-e2e` 1/1（块配置仍为回滚态）。
> - **落点**：`docs/src/entries/tabs/{org,leader,prop,disc}/overview-tab.js` ＋ `shared/activity-calendar-tab.js`；`CLAUDE.md` 丙部删 `P-7`；`D-921` 加「P-7 经本条目恢复其一」指针（正文不改写）。

## D-923 2026-11-24 — 门禁、批次号与 UI 授权的规则落地（批次 622）

> **评议 → 裁定 → 落点**：支书问「为什么这么多 full？如何兼顾效率与安全」「commit 编号为何混乱」「原则/规则/判例为何没发挥」。
> - **裁定**：① 本机推送门禁由 `test:full` 降为 `service:ensure ＋ test:precommit`（覆盖 294/296）；`test:full` 只用于发布前 / 夜间，同一推送候选最多 1 次且必须 `test:full:safe`；② 批次号在时间线上单调不减，`续` / `更正` 必须紧邻同批次上一条，一批最多 2 条；③ UI 改动必须逐项书面指令 ＋ 原则/规则/判例指针 ＋ `D-xxx`，禁止以修测试为由改产品；④ 文档指代码只限三件白名单且不写行号。
> - **未选**：保留 full 作每次推送门禁（单次 30 分钟、本 session 跑了 7 次以上，收益不足）；改写已 push 的历史乱序提交（破坏可追溯）。
> - **落地**：`CLAUDE.md H25`（门禁与 full 预算）· `H20.5`（批次号规则）· `H40.4`（UI 授权门）· `H30`（文档白名单）；`check-batch-commits.mjs` 增「单调不减 ＋ 续/更正紧邻」机检；项目 memory 两处（工程键 `-p2-…` 与基线键）写入同一组硬约束。
> - **读数**：`check-batch-commits --limit 1` → 违规 0 / 告警 0；`--limit 30` → 告警 5 条（均为已 push 的存量乱序，按「不改写」登记）。
> - **边界**：历史异常清单（`612 → 616 更正 → 612 续`、`611 准备`、`607–611` 合并、`610` 并入 609）只登记，不改写。

## D-922 2026-11-24 — 文档不再按行号绑定代码（批次 621）

> **评议 → 裁定 → 落点**：支书问「所谓『引用不一致』指什么？文档与代码谁引用谁？代码应该相对独立一点」。
> - **裁定**：文档**不按行号绑定代码**；引用格式＝「`文件` ＋ 紧跟括注的符号（`文件`（`SYMBOL`））」。只有三件取证文档允许指代码：`README-server.md`、`content/04_web_design/data/DATA_MODEL.md`、`content/03_doc_system/ARCHITECTURE.md`；其余 markdown 由 `doc-lifecycle-guard::R6` 机械判红。方法文档（`content/05_ai_coding/**`）里的 `文件:行号` 是**报告证据格式**（`H21`），不属「文档指代码」，R6 豁免。
> - **未选**：① 保留行号 ＋ 自动改签（仍会周期性红，且代码被文档牵着走）；② 彻底解耦（README 不指代码，失去「照着找」的便利）。
> - **执行**：一次性脚本把 69 份 md 的 `文件:行号` 去行号（318 处全式 ＋ 67 处短式归并）；`README-server.md` 的 380 处引用改为「文件 ＋ 括注符号」；`doc-lifecycle-guard` 的 R1–R6 改准（文件存在 / 符号存在 / 取证文档无行号 / 全库无真实代码行号，含反例）。
> - **读数**：R1–R6 6/6；`doc-lifecycle ＋ doc-consistency ＋ evaluation-asset ＋ test-tier` 88/88。
> - **落点**：`README-server.md`、`content/**`（69 份）；`server/test/doc-lifecycle-guard.test.mjs`；`CLAUDE.md H30`（批次 622 补口径）。

## D-921 2026-11-24 — 三处 UI 全部回滚；UI 改动须逐项批准（批次 619）

> **评议 → 裁定 → 落点**：支书 2026-11-24 指出「最近三天没有一个决策事关前端方向」，要求把错误 UI 恢复，并明确「UI 的问题必须要有明确的指令；以及原则、规则、判例支持」。
> - **裁定**：`346e831d4`（4 台概况 `calendarCardShouldOpen`）、`2b8a28477`（`_pinnedOpen`）、`0b72e5738`（块配置逐行卡 ＋ 上报卡头 CTA）**三处 UI 全部回滚**到 11-24 之前；`D-919` / `D-920` 撤销；`P-5` / `P-6` 回丙部；新增 `P-7`（深链是否展开日历卡）待裁。
> - **后续（`D-924`）**：`P-7` 经支书 2026-11-24 选 ① **恢复其一**（深链展开日历卡）；`P-5` / `P-6` 仍保持回滚。
> - **新硬规则**：任何 `docs/**` 会改变可见形态 / 交互行为的改动，必须 ① 支书逐项书面指令（引原话）② 原则 / 规则 / 判例指针 ③ 落 `D-xxx`；缺一不得动代码；**禁止以「修测试 / 修守卫」为由修改产品行为**；交付必列「UI 变更清单」。
> - **未选**：① 只回滚日历卡、保留 618（支书口径是全部回滚）；② 改 `page-sweep S21` 判据让它变绿（等于用测试让步掩盖产品取舍，且未获授权）。
> - **读数**：回滚后 `block-config-ui-e2e` 1/1、`form-loop` 上报两条 2/2；`page-sweep S21` **如实红**（34s，断言「活动日历折叠卡未展开（深链丢落点）」）。
> - **落点**：`CLAUDE.md H40.4`（批次 622 落）＋ 丙部 `P-5/P-6/P-7`；IA 台账回 A 40 / B 6；`WORKFLOW_BLOCK_CONTRACT §8.5` 回「待定稿」；`REVIEW_QUEUE` `B-541-4` 复登；`EA §四`；`ACTIVE_CONTEXT`；`TIMESTAMPS`。
> - **边界**：619 不推送（`P-7` 未裁，precommit / full 各有 1 条已知红）；测试口径与取样落定等纯测试改动保留。

## D-919 2026-11-24 — P-6 裁定：不做画布，块配置改「逐行卡」表单（批次 618）

> **状态：已撤销（`D-921` · 2026-11-24 三处 UI 全部回滚）**，下列正文只作沿革。

> **评议 → 裁定 → 落点**：丙部 `P-6`（画布 UI /「块决定 tab」范围）挂批两轮未决；支书 2026-11-24 当面裁定「不用画布了，做好配置功能的优美形态」。
> - **裁定**：取消 L4 画布（`WORKFLOW_BLOCK_CONTRACT §8.5 B` 的三栏拖拽作废）；「块决定 tab」落到**工作流块逐行卡**——序号 / 块名（chip 本体＝启停开关）/ 显式状态 / ▲▼ 排序；**全支部统一**；停块**不联动**停任务派生 / 通知。
> - **未选**：① 按支部可配 ＋ 停块联动停派生（牵 `allowedPages` 身份门与待办派生源，另案）；② 本季度不做（支书已要求落地）。
> - **影响**：`org-setup-wizard.js` 步骤②；DOM 契约 `[data-wz-chip="wblock"]` / `[data-wz-move]` 不变（`block-config-ui-e2e` 判据未改）。
> - **落点**：`WORKFLOW_BLOCK_CONTRACT §8.5`；`CLAUDE.md` 丙部删 `P-6`；执行日志批次 618。

## D-920 2026-11-24 — P-5 裁定：上报表单热区上移到卡头 CTA（批次 618）

> **状态：已撤销（`D-921` · 2026-11-24 三处 UI 全部回滚）**，下列正文只作沿革。

> **评议 → 裁定 → 落点**：丙部 `P-5`（F-2：`secretary.report-up` 唯一写入口是 40×40 空壳 summary）；支书 2026-11-24 裁定「只上移热区到卡头」。
> - **裁定**：卡头新增「填写上报表单 / 收起表单」CTA（`aria-controls`，`aria-expanded` 运行期同步）；原生 `summary` 保留（键盘 / 读屏直达）；**不做**统计合卡。
> - **未选**：① 热区 ＋ 三项统计与列表状态合卡（改首屏信息密度与审计 D2 计数，另批）；② 维持现状（支书已定改）。
> - **影响**：`report-up-tab.js`；`form-loop-registry` 同批同步行号；IA 台账 F-2 由 B 改 A。
> - **落点**：`.ctx/evidence/2026-11-08/tab-review-ledger.md §四 #11` 与计数行；`EA §四` `L-13`；`CLAUDE.md` 丙部删 `P-5`。

## D-956 2026-12-06 — 工作台概况信息盘点、「待办 / 动态」双卡、主从双栏登记与全站视觉统一（批次 704）

> **评议 → 裁定 → 落点**：支书就 UI 一致性审查 `B-703-1…12` 逐条提问后裁定（grill-me 后写计划执行）。
> - **信息先行**：六台「每日必须 / 每周必须 / 低频例外 / 现状缺口」先落 `PRODUCT_IA §工作台信息盘点`；版式按盘点实现，复用既有原子（结论带 / 条线表 / 列表行 / 徽章 / 空态 / 日历卡）。
> - **命名**：用户可见「任务流 / 信息流」统一改 **「待办 / 动态」**；五台动态卡头＝标题「动态」＋`角色 · 只读`（只读由 `readonlyMeta` 派生），卡内保留角色化小标题；`data-wo-layer` 内部契约值不变。
> - **去重**：待办只放可执行项，活动归动态＋页内日历；动态只放知情事实行，不重复结论带 / 条线表的聚合计数。
> - **双栏**：仅六台工作概况可用 `minmax(0,2fr) + minmax(18rem,1fr)`，≥1024 生效、≤1023 并入主列；组织 / 组长动态在左，其余待办在左；白名单守卫 `style-ratchet-guard::C0b`。
> - **规则文本**：SD-502 判例指针改为由 `workbench-audit-coverage` 承担；SD-314 删除与 SD-511 冲突的现行句；`CASES_INDEX` 计数 46→47 / 65→66；卡内标题 700→600；冻结特例写入 DS_03 §4.21（侧栏页脚 / 首页计数块 / 日历双栏 / 侧栏浅灰选中态）。
> - **下位督办**：保留前 3 条并标「共 N」；「待 X」用 info，逾期 / 缺勤用 warning。
> - **演示日历**：mock 档默认月与「今天」格按 `displayTodayDate()`（演示窗口末日 11-30）派生，API 档系统日期（`P-9` / `D-934` 同口径）；A9 转绿。
> **未选**：退回旧「任务流 / 信息流」骨架（与信息盘点不符）；把主从双栏开放到任意列表页；下位只做聚合计数不给条目；保持演示档 12 月空停点。
> **读数**：`work-overview-layers` 34/34；`a11y-tree` 9/9（A9 `todayStop=true` / A10 六台 section 0 无名 0 嵌套）；`audit-tabs --all` 46 页签 **P0 0 / P1 0 / P2 0** · exception 34（205.8s，输出落系统临时目录）；`frontend-foundations` 12/12（F10 增演示档默认月断言）；`module-load` E1/E3/E6；`date-canon` 4/4；`doc-lifecycle` / `doc-consistency` 全绿；`test:daily` **32 文件 / 270 断言全绿**（132.0s）。
> **落点**：`content/04_web_design/PRODUCT_IA.md`；`content/04_web_design/design-system/{DS_02,DS_03,DS_04}.md`；`content/03_doc_system/CASES_INDEX.md`；`docs/src/components/governance/views/{work-overview,work-overview-secretary,work-overview-role-info}.js`；`docs/src/components/record/calendar.js`；`docs/src/data/data-adapter-state.js`；`server/test/{work-overview-layers,ui-phase2-urgent,style-ratchet-guard,style-baseline,frontend-foundations-guard,date-canon-guard}.mjs`；`.ctx/{ACTIVE_CONTEXT,TIMESTAMPS,REVIEW_QUEUE}.md`。

## D-957 2026-12-06 — Q6 字号守卫改口径：禁止任意 12/13px 绕过命名档；浅底保留（批次 704 续）

> **评议 → 裁定 → 落点**：支书 2026-12-06 就 704 续字号与浅底两项追问后裁定。
> - **字号**：12px 与 13px 的差异是「行高是否随档」——`text-[Npx]` 只设字号、行高继承 1.5；`text-xs` / `text-body-sm` 携 16px / 1.5 行高。全站 40 处 `text-[12px]` 改 `text-xs`、26 处 `text-[13px]` 改 `text-body-sm`；`text-[11px]` 保留给 Overline 标签，`<p>` 上不得用。
> - **Q6 改口径**：原 Q6 统计 `text-xs` 字面量，支书裁定「计数不是正确代理」（12px→xs 视觉不变却会涨计数）。改为**禁止 `text-[12px]` / `text-[13px]` 任意值**（必须落命名档），判据从「存量只减」改为「出现即红」；`TEXT_XS_BASELINE` 不再消费。
> - **浅底**：支书认为浅底若设计得当是好的，警惕的是大面积铺色；本批**不改** `bg-amber-50` / `bg-blue-50`，保留 `B-703-9` 待专项（需大面积色块截图再裁）。
> **未选**：直接上调 Q6 基线（等于放宽棘轮）；把浅底全部改中性（支书认为可能更丑且未确认替代更好）。
> **读数**：`style-ratchet + color + component` **300/300**；`work-overview-layers + copy-screen + ui-first-screen` **32/32**；`module-load E1/E6`；`text-[12px]/[13px]` 实测 **0**。
> **落点**：`docs/src/**` 24 件（批量归一）；`server/test/{style-ratchet-guard,color-ratchet-guard,work-overview-layers}.test.mjs`；`content/04_web_design/design-system/DS_02_TYPE_AND_SIZE.md`；`.ctx/{REVIEW_QUEUE,ACTIVE_CONTEXT,logs}`。

## D-958 2026-12-06 — 视觉评审先修缓存根因；今日页过期口径、筛选条填满、文字动作命中区、SD-607 全局布局基线（批次 706）

> **评议 → 裁定 → 落点**：支书在前端视觉评审中报 6 类不一致；取证确认首因是 `?v=20261120a` 资源被 immutable 缓存，704 改 JS/CSS 后评审仍看旧代码。
> - **缓存**：review 档 `?v=` 资源改 `no-store`，生产保持 immutable；`module-load E9` 守响应头，`E4` 扩到支书台 10 页签冒烟（无错误卡 / 无 console error）。
> - **今日页**：只留今天到期＋未处理逾期；活动结束后不再以活动名常驻，派生待办标「来自 X 月活动」；>30 天或来源活动已归档 / 取消移出今天（仍在待办可见）。谁决定＝系统按状态 / 截止日，支书通过活动管理结束 / 归档；不新增手工置顶字段。
> - **筛选条**：SD-510 改「搜索吃第 1 行余量、第 2 行分面等分、清除 auto」；`.lf-kw` 去 320 封顶，facet `.lf-select` `flex:1 1 0`；`filter-row S14` 增静态断言与反例。
> - **文字动作**：`.btn-text` 桌面 ≥32 / 移动 ≥44 命中高，padding 外扩＋负 margin 保持字位；`style-ratchet D4b` 守。
> - **下位角色条**：旧胶囊改为与指标带同栅格的四等分小卡（角色 / 在办 / 逾期），`work-overview-layers W11` 守结构。
> - **全局布局**：新增 `SD-607`（容器 72/80rem、指标卡四等分、筛选条填满、文字动作 32/44、下位角色条同栅格），正文 DS_06，DS_03 只登记编号与守卫。
> - **指标卡宽度**：1103 视口实测 4 卡各 **245px**（>220），当前四等分足够；不改容器。若复测 <220 再走 80rem。
> **未选**：直接 bump `?v=`（会污染发布戳）；把筛选条改单行（支书接受两排，只要填满）；手工置顶 / 隐藏（需后端字段，另批）；把指标卡改回按内容收窄（`D-898` 已作废）。
> **读数**：`module-load E4`（10 页签）＋ `E9`；`today-summary` 9/9；`filter-row` 18/18；`style-ratchet + test-tier` 110/110；`work-overview-layers` 11/11；1103 视口 4 卡 245px。
> **落点**：`server/app.js`；`docs/src/{styles.css,services/governance/today-summary.js,entries/tabs/today/today-tab.js,components/governance/views/work-overview-secretary.js}`；`server/test/{module-load,today-summary,filter-row,style-ratchet-guard,work-overview-layers}.test.mjs`；`content/04_web_design/design-system/{DS_03,DS_04,DS_06}.md`；`content/05_ai_coding/{CONTEXT_MANAGEMENT,UI_REVIEW_CHECKLIST,TEST_AND_VERIFICATION}.md`；`CLAUDE.md`；`NUMBERING_REGISTRY.md`；`.ctx/{ACTIVE_CONTEXT,TIMESTAMPS,logs}`。

## D-959 2026-12-06 — 便携版形态：根目录 `启动.exe` ＋ 版本目录 ＋ 数据同级隔离 ＋ 有上限的垃圾保留期（批次 707）

> **评议 → 裁定 → 落点**：支书指出长期痛点是「每次都要 AI 帮忙启动服务」，要求测试 / 真实部署都能在本地文件夹直接双击；同时追问 exe 是否产生垃圾、测试与真实数据如何隔离、缓存 / 删除内容 / 旧版本会不会把 C 盘撑满。支书明确「最终产品形态是网页应用，不是应用商店 App」，具体形态由 AI 定夺。
> - **形态**：本地 Web 应用。`启动.exe` 只做「起 Node 服务 ＋ 开默认浏览器 ＋ 停止 / 重置 / 升级开关」，页面与接口仍在 `docs` / `server`，不做 Electron、不塞进 exe。
> - **运行时**：Node 官方 SEA（Node 24）＋ `postject` 注入；exe 兼作脚本运行时，服务端迁移脚本调用自身 `.mjs` 时由启动器透传。
> - **目录**：`app/current.txt` ＋ `app/versions/<版本>`（保留最近 2 版）＋ 共用 `app/node_modules`；数据固定 `data/prod` 与 `data/review`，升级不动 `data/`。
> - **隔离**：生产 3000、测试 3100；测试入口 `启动测试版.cmd`；两档不共库、不共附件；旧库迁移必须显式 `--migrate-legacy`。
> - **垃圾控制**：日志 14 天 / 20MB、备份 7 份、旧版本 2 个、review 7 天归档重置、每月 VACUUM、退出 WAL checkpoint；业务软删除与归档**不自动物理删**；容量阈值只告警（数据 500MB / 附件 2GB）。
> - **首启登录**：生产档生成随机口令写 `secret.env` 与 `首启登录.txt`；按 `D-882` 生产只认个人密码，因此首启把口令写成基线账号（党委 1 ＋ 角色 6）的个人口令散列，正式使用前逐个改真实学号与口令。
> - **升级**：停服检查 → 备份库 → 解包新版本 → 切 `current.txt` → 健康检查 → 失败回滚指针与库、删除失败版本目录；同版本包拒绝原地覆盖；健康检查必须异步 `spawn`（常驻服务用 `spawnSync` 会永久阻塞）。
> - **安全边界**：只监听 `127.0.0.1`；不写注册表、不装系统服务、不需管理员；不做托盘 / 开机自启 / 自动联网更新（离线 `--update <zip>`）。
> - **Harness**：`config/launcher.json` 读取容忍 UTF-8 BOM（否则静默退回默认端口并误判「服务已在运行」）；新增静态守卫 `portable-layout-guard`（数据隔离 / 保留期 / 升级回滚 / 构建黑名单 / 反例自证）。
> **未选**：Electron / 应用商店安装包（支书明确产品是网页应用）；把应用整体塞进单个 exe（无法增量升级、每次全量重打包）；数据写系统用户目录（支书要求与 exe 同级，便于整体拷走）；自动删除业务数据（有误删风险）；生产继续允许共享口令（与 `D-882` 冲突）。
> **读数**：构建 `启动.exe` **88.1MB**，`--version` 自检通过（isSea / Node 24.16.0 / abi 137）；`smoke-portable` **7/7**（review 起停、review 重置、prod 起服务 / 库 / secret / 首启登录 200）；升级 v1→v2 成功切成新版本；缺版本目录与坏版本两类失败均自动回滚指针与库；`portable-layout-guard` 5/5；`test:daily` **270 全绿**（126.9s）。
> **落点**：`deploy/portable/launcher.cjs`；`deploy/{build-portable,maintain,update-portable,smoke-portable}.mjs`；`server/seed-baseline.js`（`BASELINE_PASSWORD` 写个人口令散列）；`server/server.js`（绑 `127.0.0.1`、退出 WAL checkpoint）；`server/test/{portable-layout-guard.test.mjs,test-tier-registry.mjs}`；`content/04_web_design/deploy/DEPLOYMENT_GUIDE.md §2.4`；`README.md`；`deploy/README.md`；`.ctx/{ACTIVE_CONTEXT,REVIEW_QUEUE,TIMESTAMPS,logs}`。

## D-960 2026-12-07 — 目录简并与归档边界：`archive/` 收非日志归档，`.ctx/logs/archive` 只做 provenance（批次 708）

> **评议 → 裁定 → 落点**：支书 2026-12-07 指出文件夹过多，要求判断哪些可简并 / 不必存在；经两轮 grill 明确：大改目录结构、归档统一到 `archive/`、计划移到 `archive/plans`、压历史日志、保依赖清重复，并授权继续全局探查。
> - **`archive/` 的范围**：只收**非日志归档**——`about/`（关于页实现）、`plans/`（已完成批次计划）、`design/`（原 `content/04_web_design/evolution/archive/`）。规范正文仍回 `content/03–05`。
> - **`.ctx/logs/archive` 不搬**：它是 provenance（历史原文），被 67 个文件、324 处引用，且 `H26.1` 要求历史正文不改写；搬移只会制造死链。`archive/README.md` 与 `CLAUDE H26` 明写这是唯一例外。
> - **历史日志压缩**：只合并碎片、拍平 2026-10 specs（41 目录 × 3 文件 → 41 单文件），原文保留；有守卫依赖的 7 个 2026-10 审计文件保持独立。
> - **计划清理**：`.trae/documents` 的 26 份已完成计划移入 `archive/plans` 并入库；当前批次计划仍留 `.trae/documents`。
> - **零引用清理**：删除 `server/.ctx-evidence-tmp-ws.png`、`server/scripts/sync-form-loop-lines.mjs`、`server/scripts/run-tests.ps1`、5 个空目录；本机临时目录与 `dist` 解压目录删除，`server/backups` 只留 7 份。
> **未选**：把 `.ctx/logs/archive` 搬到 `archive/logs`（324 处引用 / 历史不可改写）；合并 `content/insights` 或 `server/migrations`（引用多、收益低）；把 `server/scripts` 再分子目录（59 个脚本路径全改）；用 `git filter-repo` 改写历史。
> **读数**：`.ctx/logs/archive` 170 → **64 文件**；`2026-10/specs` 41 目录 → **0 目录 / 41 文件**；根目录可见目录 12 → 8；`dist` 只留 zip（47.1MB）；`server/backups` 15 → 7；`test:daily` 270 全绿；`test:guards` 81 文件全绿（175.1s）。
> **落点**：`archive/{README.md,plans/,design/}`；`.ctx/logs/archive/**`；`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,REVIEW_QUEUE,TIMESTAMPS,logs}`；`CLAUDE.md H26`；`.ctx/{AGENTS.md,README.md}`；`content/03_doc_system/{DOC_MAP,OPERATIONS_GUIDE,NUMBERING_REGISTRY}.md`；`content/05_ai_coding/{FILE_OPERATION_RULES,REVIEW_QUESTION_SET,PARALLEL_SKILL_AUDIT}.md`；`server/test/{doc-lifecycle-guard,doc-consistency,component-ratchet-guard,ui-redundancy-guard}.test.mjs`；`.gitignore`。

## D-961 2026-12-13 — 文件与上下文治理阶段 1：README 角色、成员指南改名、CHANGELOG 复位、migrations 并入 data（批次 709）

> **评议 → 裁定 → 落点**：支书指出文件 / 文件夹过多，要求系统性治理；既有待办不动；上下文可合并、文件可合并或出新版；善用 CHANGELOG / README 等常见命名。经两轮 grill：先暂存工作树；全仓目录重排；README 系保守改名；代码目录先做 migrations 并入 data 与 server/scripts 分组；内容层 insights 不动，任何合并先看实质内容；分三阶段。
> - **阶段 1（本批）**：根 README 收为产品入口（保留机器校验的 FUNC-MAP / 测试清单 / 单一源组件块）；`README-members.md` → `docs/MEMBERS_GUIDE.md`；`docs/README.md` 收为前端索引，开发细节并入 `CONTRIBUTING.md`；`CHANGELOG.md` 补 `[Unreleased]` 用户可见变更；`server/migrations` → `server/data/migrations`。
> - **README-server 冻结**：55 处活跃引用、`README-server.md:587` 行号锚定、`doc-consistency` 多项计数守卫；阶段 1 只登记为“后端契约版”，新版放阶段 3。
> - **命名规则**：`README.md` 目录入口；`AGENTS.md` 仅 6 份；`CHANGELOG` / `CONTRIBUTING` / `CLAUDE` 仅根；`README-server` 是唯一登记在册的根级变体；`README-*` 其他变体不再新增。
> - **阶段 2（710）**：`server/scripts` 分 test / ops / data / audit；`docs/src/config` → `core` 待确认。
> - **阶段 3（711）**：内容层“实质重复”审计；README-server 新版；evolution / module 仅在有重复时合并。
> **未选**：直接重写 README-server（行号与计数连锁）；合并 content/insights（257 处引用，且它是跨类经验入口）；把 workspace 树一次全搬（数百文件、只能整批回滚）。
> **读数**：根 README 338 → **208 行**；docs/README 104 → **48 行**；CONTRIBUTING 84 → **106 行**（吸收工程段）；`README-members.md` 0 残留；`server/migrations` 0 残留；`doc-lifecycle + doc-consistency + contract-doc + identity + catalog-sync` **101/101**；`test:daily` 270 全绿；`test:guards` 81 文件全绿（222.7s）。
> **落点**：`README.md`；`README-server.md`（仅路径文本）；`docs/{README.md,MEMBERS_GUIDE.md}`；`CONTRIBUTING.md`；`CHANGELOG.md`；`server/{db.js,routes/auth.js,data/migrations/legacy-person-ids.js}`；`server/test/{identity-student-id-guard,doc-lifecycle-guard,doc-consistency,form-loop-registry}.test.mjs`；`server/test-tier-registry.mjs`；`content/03_doc_system/DOC_MAP.md`；`content/05_ai_coding/{DOCUMENT_GOVERNANCE,FILE_OPERATION_RULES}.md`；`content/04_web_design/data/DATA_MODEL.md`；`docs/src/data/seed/legacy-person-ids.js`；`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,TIMESTAMPS,logs}`。

## D-962 2026-12-13 — 阶段 2 前半：server/scripts 按用途分四组（批次 710）

> **评议 → 裁定 → 落点**：阶段 1（`D-961`）完成后支书指示「继续执行阶段 2 和 3」。本批只做阶段 2 的第一半：把 `server/scripts` 42 个平铺入口按用途分组，不碰运行逻辑。
> - **分组**：`test/` 12（四层 runner、改动面选跑、探针、验收台、harness 包装、`with-env`）· `ops/` 12（启停、备份恢复、清理、账号、邮件）· `data/` 5（导入导出、演示库重建、存量迁移）· `audit/` 13（页签 / 换轨 / 死码 / 编号 / SSOT / 文案机检，与既有审计实现件同层）。
> - **引用面一次改完**：42 个入口 `git mv`；`server/package.json` 15 条脚本、`server/db.js` 迁移前备份 spawn、测试 12 处路径拼装、`deploy/**`（install / update / systemd / cron / launcher）、`README-server.md`（同行文本，不增删行）、`content/**` 与 `.ctx` 台账同步。
> - **守卫**：`doc-lifecycle-guard` 增 A9（顶层四组白名单）/A10（旧平铺入口不得回潮），预算 **925→927**；`server/scripts/README.md` 做唯一索引；`DOC_MAP` 增 `server/scripts/` 行。
> **未选**：保留顶层薄包装（双击可用但文件数继续增长）；把 `audit/` 实现件再拆子目录（`checks-*.mjs` 与入口同层更易读）。
> **读数**：顶层平铺 **42 → 0**；`node --check` **54/54**；定向守卫 9 文件全绿；`test:changed --since HEAD` **全绿 212.7s**；`test:daily` **270 全绿**（107.5s）；`test:guards` **112 断言全绿**（269.9s）。
> **落点**：`server/scripts/{README.md,test/,ops/,data/,audit/}`；`server/package.json`；`server/db.js`；`server/test/{test-tier-guard,backup-restore,data-lifecycle-guard,doc-consistency,doc-lifecycle-guard,test-isolation-guard,workbench-audit-coverage,personal-password}.test.mjs`；`deploy/**`；`README-server.md`；`server/README.md`；`content/**`；`.ctx/**`。

## D-963 2026-12-13 — 阶段 2 后半：docs/src/config 并入 core，deploy.js 随迁（批次 711）

> **评议 → 裁定 → 落点**：阶段 2 前半（`D-962`）把脚本分四组后，前端只剩一个单文件目录 `docs/src/config/`（仅 `deploy.js`）。本批把它并入 `core/config/`，目录数与 `core` 子域一致（base / domain / boot / session / config）。
> - **路径**：`git mv docs/src/config/deploy.js docs/src/core/config/deploy.js`；5 处相对 import（data-adapter ×2、help / login entry、services/core/auth）改 `../core/config/` 或 `../../core/config/`；2 个页面 `modulepreload` 与 `server/app.js` 动态注入路由同步改 `/src/core/config/deploy.js`；nginx 精确匹配、deploy 脚本与文档路径一次改完。
> - **守卫**：`version-stamp::S9` 原本依赖外部 `APP_ENV=production` 才有 no-cache 语义，改为测试内临时置 `APP_ENV=production` 并在 `finally` 还原（不改产品行为、不删断言）。
> - **顺手修**：`evolution` 两份文档 5 条归档链接仍指向自身 `archive/`（批次 708 已迁到仓库根 `archive/design/`），同批改准并补 `link-integrity` 复跑。
> **未选**：保留 `docs/src/config` 单文件目录（目录数不降）；把 deploy.js 移到 `core/base`（它读环境、不是零依赖叶子）。
> **读数**：`src/config` 目录 1 → 0；28 文件路径同步；`version-stamp` 21/21、`link-integrity` 5/5、文档守卫 90/90；`test:changed --since HEAD` 全绿 239.9s；`test:daily` 270 全绿（139.2s）；`test:guards` 112 断言全绿（295.2s）。
> **落点**：`docs/src/core/config/deploy.js`；`docs/src/{data,entries/pages,services/core}`；`docs/{help,login}.html`；`server/app.js`；`server/.env.example`；`server/README.md`；`server/test/{version-stamp,publicity-static-guard,security-hardening,seed-baseline}.test.mjs`；`deploy/{nginx.sample.conf,package.mjs,verify-templates.mjs,install.sh,CUTOVER_RUNBOOK.md,README.md}`；`README-server.md`；`README.md`；`CONTRIBUTING.md`；`docs/README.md`；`content/03_doc_system/{ARCHITECTURE,DOC_MAP}.md`；`content/04_web_design/{deploy/**,evolution/**,design-system/**,contracts/**}`；`content/05_ai_coding/**`；`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,TIMESTAMPS,logs}`。

## D-964 2026-12-13 — 阶段 3：内容层实质重复审计，无文档需要合并（批次 712）

> **评议 → 裁定 → 落点**：按计划「先审计、不先搬目录」，对 13 组候选做 50 字窗重合度实测（脚本一次性运行，读数记在本条）。
> - **README-server ↔ 母本**：SYSTEM_ROLE_PERMISSION 命中 **0.5%**（2 块，174 / 93 字，均为授权表与任命规则）；DATA_MODEL **0.9%**（5 块，125 / 118 / 93 / 84 / 84 字，均为字段表与档案规则）；DEPLOYMENT_GUIDE **0.1%**（1 块 87 字，nginx 放行注）；server/README **0.7%**（1 块 338 字，命令行示例）。合计仍不到 1.5%，且都是「表格 / 命令片段」在同一事实上的两种呈现。
> - **module 四份 ↔ PRODUCT_IA / WORKFLOW_BLOCK_CONTRACT**：**0%**（≥80 字块 0）。
> - **evolution 两份 ↔ ARCHITECTURE / PARTY_COMMITTEE_DESIGN**：**0–0.3%**（≥80 字块 0）。
> - **裁定**：① 不合并 `module/` 与 `evolution/`（无实质重复，合并只会制造受众混淆）；② `README-server.md` **维持冻结**，不重写为索引——删那 7 个小块要整体平移行号，牵动 55 处引用、`:587` 锚点与多项计数守卫，收益（约 1.5% 文本）远小于风险；③ 唯一可留的重复是「授权表 / 字段表」两处，已在 README-server 注明母本，后续若出「后端契约版 v2」须专项处理（判据：行号引用与计数守卫同批全绿）。
> **未选**：直接重写 README-server（行号与计数连锁，收益不足）；合并 module 四份为一份（0% 重复）；把 evolution 并入 ARCHITECTURE（0.3% 重复，且 evolution 记录「为什么 / 何时失效」的论证，受众不同）。
> **读数**：13 组候选；≥80 字重合块 8 个（全部在 README-server ↔ 母本）；其余 10 组 0 块；无文件移动、无段落删除。
> **落点**：`.ctx/logs/{2026-11-DECISION_LOG,2026-11-EXECUTION_LOG}.md`；`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,TIMESTAMPS}`；`content/03_doc_system/NUMBERING_REGISTRY.md`。

## D-965 2026-12-18 — 测试与门禁产物治理：runner 统一注入临时 UPLOAD_DIR（批次 713）

> **评议 → 裁定 → 落点**：支书指出每次 gate / 测试都「生成大量文件又删除」，要求优先审查、找出生成源并系统治理。
> - **生成源（实测）**：`server/data/paths.mjs::UPLOAD_DIR` 缺省指向仓库 `server/uploads`；`tier-runner` 与 `run-suite` 均未注入 `UPLOAD_DIR` ⇒ `server-base`（硬编码 `../uploads`、`unlinkSync` 不在 finally）、`branch-resource-isolation`、`multi-branch-five-proof` 每次运行都在仓库写再删（`branch-scope-*.pdf` / `<uuid>.png`）；存量 9 个旧 `.png`；17 个 `mkdtempSync` 测试中 `db-migration` 唯一未清理。
> - **做法**：两个 runner 启动时 `mkdtempSync(join(tmpdir(), 'gsm-*-uploads-'))`，`testEnv()` / spawn env 注入 `UPLOAD_DIR`（已显式设置时尊重调用方），进程退出 `rmSync`；`server-base` 改为导入 `routes/uploads.js::UPLOAD_DIR` 且清理入 `finally`；`db-migration` 补 `after` 清理；删除 `server/uploads` 9 个旧 `.png`。
> - **守卫与规则**：`test-isolation-guard` 增 I6（不得硬编码仓库上传目录）/ I7（runner 注入与退出清理接线），预算 927→929；规则落 `TEST_AND_VERIFICATION`（判例）、`server/README.md`、`server/test/AGENTS.md`、`CLAUDE.md H25`。
> **未选**：让 `paths.mjs` 在测试进程下默认改道（子进程各自临时目录且无人清理，反而泄漏）；逐测试手改（runner 一处注入覆盖四层 ＋ 全量）；改业务上传逻辑（`server/uploads` 仍是运行期真实目录）。
> **读数**：`test:daily` 前后 `server/uploads` 清单均为空（0 增 0 删）；定向 6 文件 57/57；daily **270 全绿**（142.5s）；guards **112 全绿**（248.5s）；numbering / ssot 绿。
> **落点**：`server/scripts/test/tier-runner.mjs`；`server/run-suite.mjs`；`server/test/{server-base,db-migration,test-isolation-guard}.test.mjs`；`server/test-tier-registry.mjs`；`CLAUDE.md H25`；`server/README.md`；`server/test/AGENTS.md`；`content/05_ai_coding/TEST_AND_VERIFICATION.md`；`.ctx/{ACTIVE_CONTEXT,ENGINEERING_ASSESSMENT,TIMESTAMPS,logs}`；`content/03_doc_system/NUMBERING_REGISTRY.md`。

## D-966 2026-12-19 — 治理收尾：丢弃 stash、B-708-1/2 结案、active 投影刷新（批次 714）

> **评议 → 裁定 → 落点**：治理三阶段与测试产物治理落地后，队列与工作树还留有已失效项：`stash@{0}: pre-709-worktree`（13 文件，内容为回到 708 前的旧档案路径，apply 会让 `doc-lifecycle-guard::A2/A3` 变红）；`B-708-1`（`server/scripts` 分四组）已由批次 710 · `D-962` 完成；`B-708-2`（README-server 拆分）已由批次 712 · `D-964` 审计裁定维持冻结。
> - **做法**：`git stash drop`（已获支书确认）；`REVIEW_QUEUE` 删 `B-708-1` / `B-708-2` 两行（闭环即删），保留 `B-708-3`（insights）/ `B-708-4`（evidence）待触发；同步 `ACTIVE_CONTEXT` 保鲜字段与 `TIMESTAMPS`。
> **未选**：`git stash apply` 挑拣（内容全部是被 708–712 取代的旧路径）；把 `B-708-2` 降级保留（裁定已出、无后续动作，按 `H50.1` 不留）。
> **读数**：`git stash list` 空；`REVIEW_QUEUE` 18 → 16 条；文档守卫 87/87；numbering / ssot 绿。
> **落点**：`.ctx/REVIEW_QUEUE.md`；`.ctx/{ACTIVE_CONTEXT,TIMESTAMPS}`；`.ctx/logs/{2026-11-DECISION_LOG,2026-11-EXECUTION_LOG}.md`；`.ctx/logs/DECISION_LOG.md`；`content/03_doc_system/NUMBERING_REGISTRY.md`。

## D-967 2026-12-19 — 推送门禁（precommit / full）与红项修复；授权推送到 origin/main（批次 715）

> **评议 → 裁定 → 落点**：支书 2026-12-19 书面授权按计划推进 715（推送与外部门）。推送前跑本机门禁：precommit 首轮红 12 条、逐条定位修复后全绿；full:safe 首轮 1 条 403 红，修复后定向复验。
> - **真回归（2）**：`docs/src/services/activity/attendance.js` 用 `getAdapter()` 却未导入（批次 677 切出时遗漏）⇒ 组长 / 纪检考勤上传报「应到名单未能冻结」；`prop/archive-tab-render.js` 周报折叠挂载调用不存在的 `refreshArchivePage` ⇒ `#weekly-content` 永不挂载（改调 `weekly-tab.js::renderContent(ctx, host)`）。
> - **真缺陷（1）**：`data-adapter-probe.js` 远端探测无角色门重拉 `authAudit` ⇒ 成员 / 组长页每次探测吃一次 403；改为与 init 同门 `canReadAuthAudit()`。
> - **陈旧断言（4 组）**：`module-config-e2e`（P-6 表格化后的 checkbox 行）、`party-committee-review`（P-5 后 `#rq-submit-btn` 与 `hidden`）、`page-sweep::S0`（常量迁 `misc.js`）/`S22`（条线配置迁 `work-overview-config.js`）/`S19`（709 后根 README 不复制页签计数：有计数则对账、无计数须留 README-server 指针）。
> - **环境**：`mock-integrity` 需 `:3000`（首轮服务离线；保持 review 服务在线后 2/2）。
> **读数**：precommit 复跑全绿（daily 136.7s · guards 283.1s · precommit 层 3 片 2421.8s · 残留 0）；full:safe 1768.1s（非 e2e 绿 · e2e-A 绿 · e2e-B 仅 403 一条红，修后定向复验绿）；修复后 daily 99.1s、guards 205.5s、version-stamp/esm/import-path/frontend-foundations 37/37。
> **未选**：把 403 当 flaky 忽略（成员每次探测都会 403）；不带 full 直接 push。
> **落点**：`docs/src/services/activity/attendance.js`；`docs/src/entries/tabs/prop/archive-tab-render.js`；`docs/src/data/data-adapter-probe.js`；`server/test/{module-config-e2e,party-committee-review,page-sweep}.test.mjs`；`.ctx/{ACTIVE_CONTEXT,TIMESTAMPS,logs,ENGINEERING_ASSESSMENT}`；`content/03_doc_system/NUMBERING_REGISTRY.md`。







