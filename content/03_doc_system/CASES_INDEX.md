---
title: "判例库总索引"
type: index
role: "[工程师]+[AI]"
last_updated: "2026-12-05"
status: active
related_files: [OPERATIONS_GUIDE.md, DOC_MAP.md, content/04_web_design/design-system/CASES.md, content/02_institution/CASES.md, content/05_ai_coding/CASES.md]
---

# 判例库总索引

> **本文件回答什么**：判例**有哪些、在哪、对应哪条规范**——只做目录，不承载判例正文或规范条文。
> **不回答什么**：判例正文 → 各域 `CASES.md`；规范条文 → 各域规范文件；编号与分职规则 → [OPERATIONS_GUIDE.md §32](OPERATIONS_GUIDE.md#32-文档分职与判例编号2026-10-24-立)。
> **谁什么时候读**：`[工程师]+[AI]`，改一条规范前先在这里找它有没有判例；新增判例时先取号再落文。

## 登记规则

- 判例编号格式 `CASE-<域>-<三位序号>`，域取 `DESIGN` / `DATA` / `INST` / `AI`，一经登记不改号。
- 新增判例：先在本表取下一个空号 → 写入所属域的 `CASES.md` → 回填本表 → 在对应规范条目写「判例：CASE-…」。
- 判例与规范**双向指针缺一不可**；只写判例不链规范，或只删规范不链判例，均视为迁移未完成（`OPERATIONS_GUIDE.md §32.3`）。
- 本表是索引：只记编号与去向，不复述判例正文，也不承载规范条文。

## 判例总表

| 判例编号 | 一句话 | 所属域 | 文件链接 | 对应规范编号 | 首次出现轮次 |
|---|---|---|---|---|---|
| CASE-DESIGN-001 | 链接色只承担跳转语义，蓝色留给信息态 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-404 | 批次 507 |
| CASE-DESIGN-002 | 中性控件按下不得闪红，按压三源分开 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-108 | 批次 507 |
| CASE-DESIGN-003 | 按压反馈只用内阴影，不用位移 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-405 | 批次 507 |
| CASE-DESIGN-004 | 选中态用主题 soft 三件套，不借灰底 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-109 | 批次 508 |
| CASE-DESIGN-005 | 实底按钮 hover 同色相加深，不落灰 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-110 | 批次 508 |
| CASE-DESIGN-006 | 输入焦点只答一次，键盘环单独出 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-305 | 批次 508 |
| CASE-DESIGN-007 | 禁用与只读两态可辨，不用 opacity 混同 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-306 | 批次 508 |
| CASE-DESIGN-008 | 原生 select 一律经 enhanceSelects | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-307 | 批次 508 |
| CASE-DESIGN-009 | 过渡时长与属性收敛到唯一源 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-406 | 批次 508 |
| CASE-DESIGN-010 | 活动类别 tone 单一源，状态色不借类别色 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-111 | 批次 508 |
| CASE-DESIGN-011 | 深链目标页必须消费参数，失败须可见 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-407 | 批次 508 |
| CASE-DESIGN-012 | 消息入口先落唯一全貌，不再兜底到工作台 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-408 | 批次 510 |
| CASE-DESIGN-013 | 活动状态只能一套派生，不得页签本地再算 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-602 | 批次 510 |
| CASE-DESIGN-014 | 待归档待办在关闭条件齐备时生成，归档动作销项 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-602 | 批次 510 |
| CASE-DESIGN-015 | 空列不保留列位，改为删列或主从两栏 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-502 | 批次 510 |
| CASE-DESIGN-016 | mock 只存事实，派生结果不写种子 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-602 | 批次 510 |
| CASE-DESIGN-017 | 并列项必须同层：工作组不与专班 / 党小组同排 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-504 | 批次 511 |
| CASE-DESIGN-018 | 标题不进交互元素；同类折叠同一原语 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-308 / SD-309 | 批次 511 |
| CASE-DESIGN-019 | 一功能一页签；跨台重复注册必须降级 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-505 | 批次 511 |
| CASE-DESIGN-020 | 分组胶囊全宽可见；判据必须含断点与对比度 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-506 | 批次 512 |
| CASE-DESIGN-021 | 动作按钮须有描边/底色；btn-ghost 只作行载体 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-409 | 批次 512 |
| CASE-DESIGN-022 | 关键宽表定列宽模板，末列不吃余量 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-507 | 批次 512 |
| CASE-DESIGN-023 | 详情入口按 direct/locate/none 分流，归档只读 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-410 | 批次 512 |
| CASE-DESIGN-024 | 主题色层与功能色层并列，功能色只小面积 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-112 | 批次 512 |
| CASE-DESIGN-025 | 分组胶囊要主题 soft 底 ＋ 3px ＋ 600，可见不等于恢复 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-508（关联 SD-201 / SD-503 / SD-506） | 批次 513 |
| CASE-DESIGN-026 | 改到存在 ≠ 可感知：胶囊 10% 淡底无边框、链接下划线 110→0 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-411 / SD-113（关联 SD-201 / SD-503 / SD-506 / SD-508） | 批次 514 |
| CASE-DESIGN-027 | 加载态禁止压暗 ＋ 插加载行硬替换；骨架 / 120ms / 180ms / ≤1s | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-412（关联 SD-406） | 批次 514 |
| CASE-DESIGN-028 | 焦点环对白卡仅 1.40:1，键盘用户看不到焦点 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-305（关联 SD-112） | 2026-10-28（美学专项 Task 7） |
| CASE-DESIGN-029 | 卡头副题只写范围 ＋ 约束，不得承载操作指令 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-312 | 2026-10-28（美学专项 Task 7） |
| CASE-DESIGN-030 | 把「卡片数字」执行成去图标，属过度解读原则 4；点缀色单列不计主色 | design | [CASES.md](../04_web_design/design-system/CASES.md) | §一 原则 4（关联 SD-112） | 2026-10-28（Task 3） |
| CASE-DESIGN-031 | 焦点修两轮才查出四套颜色 ＋ 全局 6px 光晕；先穷尽来源再动手 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-305（关联 SD-107 / §5.7） | 2026-10-28（批次 520） |
| CASE-DESIGN-032 | 判例修不完，原则才收敛；同类分支第三次就停手盘点，原则要能机检并带反例 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-305（P1）；关联 P2–P7 | 2026-10-29（M3 自检） |
| CASE-DESIGN-033 | 左条退出界面信号：选中用 soft 底 ＋ 字重，状态 / 装饰左条清零 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-109（关联 SD-112 / §4.2） | 2026-11-04（批次 534） |
| CASE-DESIGN-034 | 卡头按钮被机械分行：标题让位、aside 不拆组；换行发生在「组」一级才算问题 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-512（关联 SD-509 / SD-510） | 2026-11-07（批次 535） |
| CASE-DESIGN-035 | 公共门厅未登录不出现支部名 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-604（门厅公开面与匿名字段白名单） | 2026-11-08（批次 536；SD 编号 2026-11-10 批次 541 回填） |
| CASE-DESIGN-036 | 待办跳转未命中须可见提示＋同义落点，不得只弹 toast | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-413（导航契约 §二；关联 SD-407） | 2026-11-10（批次 540；SD 编号批次 541 回填） |
| CASE-DESIGN-037 | 议程来源→类型→待议池同源分类，两端不得各判 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-605（议程契约 §一–§三；关联 SD-602） | 2026-11-10（批次 540；SD 编号批次 541 回填） |
| CASE-DESIGN-038 | 同列同语义 ≥3 行一律走 data-table，手写表只减不增 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-315（表格契约 §一–§四；关联 SD-507） | 2026-11-10（批次 540；SD 编号批次 541 回填） |
| CASE-DESIGN-039 | 活动详情首屏收四段，管理动作进页尾折叠 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-509 ＋ SD-512 | 2026-11-10（批次 540） |
| CASE-DESIGN-040 | 同一问句的另一种排法不立新视图（分工 4→2） | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-112 ＋ SD-509 | 2026-11-10（批次 540） |
| CASE-DESIGN-041 | 图标只经 icons.js，SVG 色值禁 hex（含 data-URI 的 %23） | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-115（正文 §4.11.2） | 2026-11-10（批次 540） |
| CASE-DESIGN-042 | 必填只写星号不够：控件 required/aria-required＋错误行 role=alert | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-316（正文 §4.3） | 2026-11-21（批次 591） |
| CASE-DESIGN-043 | 筛选行控件必须有字段级可访问名，首项文本不充当名字 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-317（正文 §4.3） | 2026-11-21（批次 591） |
| CASE-DESIGN-044 | 顶栏控件梯：六成员两档（36/44）；指示件与内联件为例外 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-513（正文 §12.7） | 2026-11-22（批次 603） |
| CASE-DESIGN-045 | 等尺寸指标卡收窄过度（1440 下 132–150px、空白 44%–50%、不等高、行高 1）；改为容器等分等高、行高 1.25 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-509 ＋ `DS_03 §4.21.2` | 2026-11-25（批次 627） |
| CASE-DESIGN-046 | 按钮组「该一行时不在一行」：守卫只锁外层；定三层算法（页头组间 / 卡头组内 / 表单按钮恒同组） | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-512 | 2026-11-25（批次 629） |
| CASE-DESIGN-047 | 手机档登录页主操作 36 / 输入 40 命中区不足；定 ≤480 抬到 44，页签已 44 不动 | design | [CASES.md](../04_web_design/design-system/CASES.md) | SD-606 | 2026-12-05（批次 699） |
| CASE-DATA-001 | api 形态不得回退 mock；本地 resolve 不算写成功 | data | [CASES.md](../04_web_design/design-system/CASES.md) | SD-603 | 批次 513 |
| CASE-INST-001 | 匿名反馈改裁为支部内闭环、无系统揭名入口 | institution | [CASES.md](../02_institution/CASES.md) | `SYSTEM_ROLE_PERMISSION §9j`（SR 待编号） | 2026-10-16（D-824） |
| CASE-INST-002 | 意见处置与品牌认定归支委会，支书主持 | institution | [CASES.md](../02_institution/CASES.md) | `SYSTEM_ROLE_PERMISSION §9j`（SR 待编号） | 2026-09-18 |
| CASE-INST-003 | 过程时限统一属可配置制度参数 | institution | [CASES.md](../02_institution/CASES.md) | `SYSTEM_ROLE_PERMISSION §9l`（SR 待编号） | 2026-09-17 |
| CASE-INST-004 | 思想汇报字数依同族登记推导为可调 | institution | [CASES.md](../02_institution/CASES.md) | `SYSTEM_ROLE_PERMISSION §9l`（SR 待编号） | 2026-09-21（批次 124） |
| CASE-INST-005 | config 写权不硬凑角色键，另立 §9h | institution | [CASES.md](../02_institution/CASES.md) | `SYSTEM_ROLE_PERMISSION §9h/§9f`（SR 待编号） | 2026-09-09 |
| CASE-AI-001 | 前序总结说完成，实测 7 处遗漏 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `CONTEXT_MANAGEMENT.md`「对话总结虚假完成陷阱」 | T94（会话交接） |
| CASE-AI-002 | 「听起来合理」不能当制度依据 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `CONTEXT_MANAGEMENT.md`「上下文丢失后制度推断陷阱」 | 原 KNOWN_PITFALLS §4（2026-09-04 并入） |
| CASE-AI-003 | 改名只改文件名，引用残留 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `DOCUMENT_GOVERNANCE.md`「一改具改执行」 | 原 KNOWN_PITFALLS §2（2026-09-04 并入） |
| CASE-AI-004 | 批量脚本重复执行误覆盖源文件 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `FILE_OPERATION_RULES.md`「批量脚本沙箱重复执行」 | T-282（2026-08-24 立规） |
| CASE-AI-005 | e2e 绕过前端写穿，被冲刷覆盖 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `TEST_AND_VERIFICATION.md`「浏览器 e2e 写穿断言」 | 2026-08-27（e2e-login 回归） |
| CASE-AI-006 | Tab 渲染竞态：冻结 ctx ＋ marker 不清 ＋ 持久绑定标记 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `TEST_AND_VERIFICATION.md`「非闭环类缺陷的守卫写法」＋ `CLAUDE.md H25` | 批次 512 |
| CASE-AI-007 | 系统通知无受众被当广播，匿名读到定向赋权；安全默认 fail-closed | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `CLAUDE.md H32` ＋ `DATA_MODEL §2.9` | 2026-11-07（批次 535） |
| CASE-AI-008 | CLAUDE 层标记漂移：温层被搬空仍宣称三层；结构规则要有结构守卫 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `CLAUDE.md H26` / `H50` | 2026-11-07（批次 535） |
| CASE-AI-009 | 只引「点缀色」允许、漏引「不承担状态语义」；带例外的规范须整句引 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `DESIGN_SYSTEM §一 原则 4` ＋ SD-115 | 2026-11-10（批次 540） |
| CASE-AI-010 | 同一指标多值并存（评分 / 矩阵 141 vs 162 / 页签 4 vs 5）；当前值必须单一源且跨文件相等 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `CLAUDE.md H26.5` / `H30` ＋ G1 / G2 | 2026-11-19（批次 572） |
| CASE-AI-011 | 未经批准改前端且改后不报告；UI 改动须「书面指令 ∧ 规则指针 ∧ D-xxx」三件齐，并单列 UI 变更清单 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `CLAUDE.md H40.4` / `H10.6` | 2026-11-24（批次 619） |
| CASE-AI-012 | 同一事实在多文档各写一遍却无对账（页签数 45 vs 46 并存 8 批）；允许复述 ⇔ 有对账 ∧ 已登记，登记 ≡ 实测双向相等 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `OPERATIONS_GUIDE §1.5` / `§9.6` · `doc-consistency::S23` | 2026-11-26（批次 640） |
| CASE-AI-013 | 交付把人工核事项写成文件路径；须在对话内以「看什么 / 判据 / 通过长什么样」三列呈现 | ai-coding | [CASES.md](../05_ai_coding/CASES.md) | `CLAUDE.md H20.3-7` ＋ `H10.1` | 2026-11-26（批次 643） |

## 域入口

| 域 | 判例文件 | 现有条数 |
|---|---|---|
| design（网站设计） | [04_web_design/design-system/CASES.md](../04_web_design/design-system/CASES.md) | 46 |
| data（数据真相） | [04_web_design/design-system/CASES.md](../04_web_design/design-system/CASES.md) | 1 |
| institution（制度） | [02_institution/CASES.md](../02_institution/CASES.md) | 5 |
| ai-coding（AI 协作） | [05_ai_coding/CASES.md](../05_ai_coding/CASES.md) | 13 |
| **合计** | 三份 `CASES.md` | **65** |
