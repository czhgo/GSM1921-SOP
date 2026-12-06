# clarify-doc-scope-and-review-question-set

> 原目录 `2026-10/specs/clarify-doc-scope-and-review-question-set/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 文档分职、旧轮倒查与守卫精简 Spec

## Why

连着几轮专项（506 主题色、507 链接与按压、508 字段外壳）暴露的不是「没想到某个细节」，而是**知识系统没有分职**：

1. **规范与判例混居**——`DESIGN_SYSTEM` 里 SD 规则、论证、历史判例、操作步骤写在同一节；读者无法判断「哪句是必须遵守的法条、哪句只是某次的边界说明」。上一版 spec 试图用「六段结构」把它们装进同一份文档，方向错了：**应该是文档之间各司其职，不是一份文档里堆六段**。
2. **审查靠 lens，不靠清单**——每轮换一个视角就换一批盲区；`.trae/specs` 里躺着 **35 个 spec**，从未被交叉复盘成「问题集」。
3. **`.ctx` 又脏又全**——8 类文件混放（evidence / logs / archive / rulings / assessment / queue / snapshot / timestamps），既是最重要的信息源，也是最难检索的地方；过去做过的「阶段小结」没有延续，落地过的总结后续被弃用。
4. **守卫泛滥**——`server/test` 264 个文件里约 **70 个** 属于 guard/truth/integrity/contract/parity/baseline；大量断言重叠，故障时只报「某处不符合」，定位成本高。

四件事的共同根因：**CLAUDE / AGENTS 只写了「要做什么」，没写「触发条件、唯一落点、怎么检查」⇒ AI 按最近一次上下文行事（逃逸）**。

## What Changes

- **文档四类分职（BREAKING）**：规范（法条）/ 判例库 / 索引（README、DOC_MAP）/ 过程记录（`.ctx`）各自只放一类内容，用编号互相引用，禁止混写。
- **旧轮倒查（≥40 轮）**：把 `.trae/specs` 35 个 spec ＋ 执行日志最近 40 条作为样本，产出「审查问题集 v1」与「历史命中矩阵」。
- **`.ctx` 治理**：定义 5 类桶与唯一归属；恢复「每批一次阶段小结」并以 `SNAPSHOT.md` 为唯一载体；对「过去落地后被弃用」做根因分析并给出防逃逸三件套。
- **守卫精简（BREAKING）**：清点 70 个守卫 → 重叠矩阵 → 合并到目标数量（以「故障可定位」为约束，而非越少越好）；**本批不新增第三个文档守卫，只加 1 个合并守卫**。
- **README / AGENTS**：README 只讲「作用 / 不负责 / 流向 / 是否留原始材料」；AGENTS 只讲「操作」，两者都不承载规范条文。

## Impact

- Affected specs: 文档治理（03）、AI 协作方法论（05）、设计系统索引（04）、审查协议（CLAUDE H21）、乙部生命周期（H50.1）
- Affected code / docs:
  - `content/03_doc_system/`（`OPERATIONS_GUIDE` 新增 §32 文档分职、`DOC_MAP` 目录作用表、新建 `CASES_INDEX.md`）
  - `content/04_web_design/design-system/`（规范正文去判例、新建 `CASES.md`）
  - `content/05_ai_coding/`（`REVIEW_QUESTION_SET.md`、`REVIEW_AND_EXPRESSION.md` 增「漏项原因」、`PARALLEL_SKILL_AUDIT.md` 前置步骤）
  - `.ctx/`（新增 `README.md`、`AGENTS.md`；`SNAPSHOT.md` 恢复为阶段小结；`EXECUTION_LOG_INDEX.md` 增「已被 content 吸收」列）
  - 11 个新 README ＋ 6 个 `AGENTS.md`
  - `server/test/`（新增 1 个 `doc-lifecycle-guard.test.mjs`；合并/删除一批重复守卫）

## ADDED Requirements

### Requirement: 文档四类分职

系统 SHALL 把知识拆成四类载体，每类只承担一种职能：

| 类别 | 唯一职责 | 允许内容 | 禁止内容 | 落点 |
|---|---|---|---|---|
| **规范（法条）** | 说「必须／不得」 | 适用范围、SHALL 编号、布尔判据、守卫指针 | 判例正文、历史沿革、操作步骤 | `DESIGN_SYSTEM` / `DATA_MODEL` / `SYSTEM_ROLE_PERMISSION` / `DEPLOYMENT_GUIDE` / `OPERATIONS_GUIDE` |
| **判例库** | 说「为什么／边界在哪」 | 编号、场景、结论、反例、生效条件 | 新增要求（判例不得产生规范效力） | `content/03_doc_system/CASES_INDEX.md` ＋ 各域 `CASES.md` |
| **索引** | 说「东西在哪」 | 目录作用、权威源指针、阅读顺序 | 规范条文、判例正文 | 各目录 `README.md`、`DOC_MAP.md` |
| **过程记录** | 说「当时发生了什么」 | 时间线、证据、逐条过程 | 规则、结论沉淀（须迁 `content`） | `.ctx/logs`、`.ctx/evidence` |

#### Scenario: 新增一条设计规则
- **WHEN** 作者要加「选中态必须用主题 soft」
- **THEN** 在 `DESIGN_SYSTEM` 只写 `SD-25`（适用范围＋布尔判据＋守卫指针），把「待办行曾是 `#F3F4F6`」写进 `04/design-system/CASES.md` 并编号；两边互相引用，任一侧不重复另一侧正文

#### Scenario: 判例不得升级为要求
- **WHEN** 判例里出现「以后都应该这样」
- **THEN** 该句必须迁到规范侧成为带编号的 SHALL，否则判例侧删掉这句话

### Requirement: 审查问题集（≥40 轮倒查）

系统 SHALL 提供跨轮次的问题清单，且其条目必须来自对既有 spec 的倒查，而不是凭记忆。

#### Scenario: 下一轮换主题审查
- **WHEN** 开始一轮与色彩无关的审查
- **THEN** 仍须逐条回答清单（有 / 无 / 不适用＋理由），并输出「命中矩阵」

### Requirement: `.ctx` 分桶与阶段小结

系统 SHALL 让 `.ctx` 每个文件只有一个归属桶，并恢复「每批一次阶段小结」。

#### Scenario: 一批工作结束
- **WHEN** 批次收尾
- **THEN** `SNAPSHOT.md` 追加一段 5 行小结（做了什么 / 结论 / 未决 / 已迁 content 的条目 / 下批入口），并在执行日志留指针

### Requirement: 守卫最优数量

系统 SHALL 用「故障可定位」为约束精简守卫，而不是以数量为目标。

#### Scenario: 合并两个重叠守卫
- **WHEN** 两个守卫检查同一文件的同一规则族
- **THEN** 合并为一个，保留信息量最大的断言（fail 能指出文件＋根因），并做故障注入验证仍能报出

### Requirement: README 只讲作用

系统 SHALL 让 README 只回答「这个文件夹负责什么 / 不负责什么 / 知识流向 / 是否保留原始材料 / 何时需要更新」。

#### Scenario: 新人找部署
- **WHEN** 打开仓库根 README
- **THEN** 能按「去哪找什么」表走到 `deploy/README.md`，再进权威文档，全程不读代码

### Requirement: AGENTS 只讲操作

系统 SHALL 在 6 个高频目录提供 `AGENTS.md`，写明读什么、改什么、禁什么、怎么验、跨目录找谁、常见坑。

#### Scenario: AI 改 docs/src
- **WHEN** 任务落在 `docs/src/**`
- **THEN** 先读 `docs/src/AGENTS.md`，按其中命令自检后再提交

### Requirement: 防逃逸三件套

系统 SHALL 让每条长期纪律同时具备：**触发条件**（何时必须做）、**唯一落点**（写在哪）、**检查方式**（守卫或人工检查点）。

#### Scenario: 「阶段小结」不再被遗忘
- **WHEN** 批次收尾
- **THEN** CLAUDE H50.1 写明触发条件（批次收尾）、唯一落点（`SNAPSHOT.md`）、检查方式（`docs-governance-guard` 校验小结段存在）

## MODIFIED Requirements

### Requirement: 多代理独立审查协议（H21）

增加前置步骤：每轮先跑问题集并输出命中矩阵，再分 lens；未输出命中矩阵的轮次不算完成。

### Requirement: 乙部生命周期（H50.1）

完成项删除前，若产生可复用结论，必须先按四类分职落到对应载体（规范 / 判例 / 索引），并在 `EXECUTION_LOG_INDEX` 标「已被 content 吸收」。

### Requirement: 文档导航（DOC_MAP）

增加「目录作用表」与「四类载体索引」两节；目录作用表是 README 覆盖的唯一权威。

## REMOVED Requirements

### Requirement: 规范文档内嵌判例与沿革

**Reason**: 同一节里法条、判例、沿革混写，读者无法判断效力层级；上一轮用「六段结构」补救，反而把混写制度化。
**Migration**: 规范侧只留 SHALL 与判据；判例迁入各域 `CASES.md`；沿革压成一行指针回链执行日志。

### Requirement: 用新增守卫解决每个新问题

**Reason**: 70 个守卫里大量断言重叠，故障定位成本高于收益。
**Migration**: 新问题优先并入既有守卫或问题集；确需新增时，同批提交「与哪个守卫重叠、为何不能合并」的说明。

---

## tasks

# Tasks

> 边界：本批只做**文档与守卫**，不改产品代码与视觉。
> 并行边界：Task 1（倒查）与 Task 2（分职）都要动 `content/`，串行；Task 3（.ctx）独立；Task 4/5（README/AGENTS）可并行；Task 6（守卫精简）最后，因为它要读 4/5 的最终结构。

- [x] Task 1: 旧轮倒查 ≥40 轮 → 审查问题集 v1
  - [x] SubTask 1.1 样本面：`.trae/specs` 全部 **35 个** spec（名单见 spec 附录）＋ `.ctx/logs/2026-10-EXECUTION_LOG.md` 最近 **40 条**批次 ＋ `.ctx/logs/archive/2026-10/AUDIT_*.md` **12 份**审计。
  - [x] SubTask 1.2 每份样本抽「用户反馈原句 / 根因 / 修复动作」三元组；同一根因跨轮合并，统计出现轮次。
  - [x] SubTask 1.3 产出 `content/05_ai_coding/REVIEW_QUESTION_SET.md`：**14–20 条**布尔问题，按命中频次排序，四组（语义 / 状态 / 闭环 / 结构）；每条含判据、真实反例、守卫或人工检查点、误报边界、来源轮次。
  - [x] SubTask 1.4 产出 `content/05_ai_coding/QUESTION_HIT_MATRIX.md`：35 行 × N 列的命中表（`●` 命中 / `○` 不适用 / 空 未覆盖），用于下一轮查漏。
  - [x] SubTask 1.5 标出 **低频高危**条目（只出现 1 次但代价高，如「归档空壳」「深色键变灰」），单独成组，避免被频次排序挤掉。

- [x] Task 2: 文档四类分职
  - [x] SubTask 2.1 `content/03_doc_system/OPERATIONS_GUIDE.md` 新增 §32「文档分职与判例编号」：四类载体表（职责 / 允许 / 禁止 / 落点）、判例编号规则（`D-` 决策 / `SD-` 设计 / `SR-` 制度 / `OP-` 运行）、「判例不得产生规范效力」。
  - [x] SubTask 2.2 新建 `content/03_doc_system/CASES_INDEX.md`（判例总索引：编号 / 一句话 / 所属域 / 链接 / 对应规范编号）与三个域判例库：`04_web_design/design-system/CASES.md`、`02_institution/CASES.md`、`05_ai_coding/CASES.md`。
  - [x] SubTask 2.3 规范侧抽样迁移（不全量重写）：把 `DESIGN_SYSTEM` 中 SD-22…SD-32 的判例性文字抽到 `04/design-system/CASES.md`，正文只留「适用范围 + 布尔判据 + 守卫指针 + 判例编号」；其余 SD 条目登记为后续批次。
  - [x] SubTask 2.4 `DOC_MAP.md` 增两节：「目录作用表」（一级/二级目录 × 作用 / README / AGENTS / 权威源 / 是否留原始材料）与「四类载体索引」。
  - [x] SubTask 2.5 规范侧自检：五份规范文件（`DESIGN_SYSTEM` / `DATA_MODEL` / `SYSTEM_ROLE_PERMISSION` / `DEPLOYMENT_GUIDE` / `OPERATIONS_GUIDE`）各抽 3 节，确认「不含判例正文、SHALL 均有编号、均有守卫或人工检查点」；不达标处只补骨架，不重写正文。

- [x] Task 3: `.ctx` 治理与阶段小结复建
  - [x] SubTask 3.1 逻辑分桶（不物理移动，避免断链）：`evidence/`（原始证据）、`logs/`（过程）、`logs/archive/`（历史）、`state/`（`ACTIVE_RULINGS` / `SNAPSHOT` / `REVIEW_QUEUE` / `ENGINEERING_ASSESSMENT` / `TIMESTAMPS`）、`index/`（`EXECUTION_LOG_INDEX`）。
  - [x] SubTask 3.2 新建 `.ctx/README.md`：桶表、每桶「该放什么 / 不该放什么 / 谁来读」、检索入口、与 `content/` 的同步判据（可复用且能布尔化 → content；一次性证据 → evidence；两者 → 双向指针）。
  - [x] SubTask 3.3 读 `SNAPSHOT.md` 现状，恢复「每批一次 5 行小结」：做了什么 / 结论 / 未决 / 已迁 content 的条目 / 下批入口；并补本批小结。
  - [x] SubTask 3.4 弃用根因实证：找出至少 1 个「曾落地、后来无人执行」的机制（候选：阶段小结 / 复盘 / 判例归档），写出「指令缺哪一环导致 AI 逃逸」的因果链。
  - [x] SubTask 3.5 防逃逸三件套落地：`CLAUDE H50.1` 与 6 个 `AGENTS.md` 中，每条长期纪律必须同时有触发条件、唯一落点、检查方式。

- [x] Task 4: README 体系（只讲作用）
  - [x] SubTask 4.1 模板：**作用 / 不负责什么 / 文件清单（一句话）/ 权威源指针 / 知识流向 / 是否保留原始材料 / 维护触发器**；明确「不写规范条文、不写沿革（压一行指针）」。
  - [x] SubTask 4.2 重写现有 6 个（`content/README.md`、`01…05/README.md`、`insights/README.md`）；`04` 同时删 `DATA_MODEL` 重复行、刷 `last_updated`、补 §12.11–12.14 与四个新守卫指针。
  - [x] SubTask 4.3 新增 11 个：`docs/README.md`、`deploy/README.md`、`.ctx/README.md`（与 Task 3.2 合并）、`content/02_institution/sop/README.md`、`content/04_web_design/{data,deploy,design-system,evolution,module}/README.md`、`content/01_strategy/references/README.md`、`content/05_ai_coding/README.md`（已有则按模板重写）。
  - [x] SubTask 4.4 根 `README.md` 增「去哪找什么」路由表（用户手册 / 部署 / 设计 / 文档治理 / AI 协作 / 证据）。

- [x] Task 5: AGENTS.md（只讲操作）
  - [x] SubTask 5.1 模板：**读什么（≤3）/ 改什么 / 禁什么（3 条硬禁）/ 验证命令（定向＋全量，可直接复制）/ 交接口 / 常见坑**。
  - [x] SubTask 5.2 落地 6 个：`docs/src`、`server`、`server/test`、`content/04_web_design`、`content/05_ai_coding`、`.ctx`。
  - [x] SubTask 5.3 每个 AGENTS 必须含「防逃逸三件套」示例（至少一条：触发条件 / 唯一落点 / 检查方式）。

- [x] Task 6: 守卫精简（先研究，再执行）
  - [x] SubTask 6.1 清点：`server/test` 264 个文件中约 70 个 guard 类，逐条填「检查对象 / 断言数 / 覆盖文件 / 近 3 批命中次数 / 与谁重叠」。
  - [x] SubTask 6.2 重叠矩阵 → 合并提案：按「同一文件族 / 同一规则族」给出组，估算目标数量（以「任一故障能被唯一守卫定位」为约束，不设固定数字）。
  - [x] SubTask 6.3 本批**只执行 3 组**合并（其余登记后续批次），建议优先级：
    ① 颜色族：`theme-palette` ＋ `gold-accent` ＋ `ui-color-semantics` ＋ `activity-tone`；
    ② 交互族：`field-shell` ＋ `hover-state` ＋ `density-spacing` ＋ `button-system` ＋ `ui-control-system`；
    ③ 文档族：`doc-consistency` ＋ `doc-line-ref` ＋ `frontmatter-freshness` ＋ `timestamps-note`。
  - [x] SubTask 6.4 每组合并后做**故障注入**（故意改坏一处），确认新守卫仍报错且报出「文件 + 根因」；不满足则不合。
  - [x] SubTask 6.5 输出 `content/05_ai_coding/GUARD_INVENTORY.md`（清点表 + 合并记录 + 目标数量 + 后续批次清单），作为长期维护基线。

- [x] Task 7: 只加 1 个新守卫
  - [x] SubTask 7.1 新增 `server/test/doc-lifecycle-guard.test.mjs`，一次覆盖：README 覆盖与必填字段、6 个 AGENTS 存在与命令块、规范侧不含判例正文（抽样白名单）、`SNAPSHOT` 有本批小结段、`CASES_INDEX` 每条判例有归属域。
  - [x] SubTask 7.2 登记 `test-tier-registry.mjs` 与 `package.json::test:daily`；说明「为何不拆成 3 个守卫」（避免守卫生殖）。
  - [x] SubTask 7.3 非空转：目录数、AGENTS 数、判例数、小结段数四类下限断言。

- [x] Task 8: 文档与验证
  - [x] SubTask 8.1 执行日志批次 509（Why / What / Verification / Boundaries / sample-diff：把六轮反馈写成问题集条目，并标命中矩阵）。
  - [x] SubTask 8.2 `TIMESTAMPS` 增行（新守卫、问题集、命中矩阵、判例库、README/AGENTS），备注总量控制在预算内。
  - [x] SubTask 8.3 定向（新守卫 + 合并后的三族 + `doc-*` / `timestamps` / `frontmatter`）→ daily → 全量三通道；版本戳 bump；中文提交（不 push）。

# Task Dependencies

- Task 1 是 Task 3.4（弃用根因）与 Task 6（重叠判断）的输入。
- Task 2 的「目录作用表」是 Task 4/7 的输入。
- Task 6 依赖 Task 4/5 落地后的目录结构；Task 6.3 的合并必须逐组过 6.4 才继续下一组。
- Task 7 最后写，避免重复断言。

---

## checklist

# Checklist

## 分职（不是「六段堆一起」）

- [x] 四类载体（规范 / 判例 / 索引 / 过程）在 `OPERATIONS_GUIDE §32` 有唯一职责表与禁止项
- [x] 规范侧（五份）不含判例正文：抽样 15 节，均只有「适用范围 + 编号 + 判据 + 守卫/检查点 + 判例编号」
- [x] 判例库三类文件存在，且每条判例有编号、所属域、对应规范编号
- [x] `CASES_INDEX` 能反查：给一个 SD 编号，能在 1 跳内找到它的判例；反之亦然
- [x] 判例中没有「以后都应如此」这类越权表述（抽检 10 条）
- [x] README / AGENTS 不含规范条文（抽检 5 份）

## 旧轮倒查（≥40 轮）

- [x] 样本面达标：35 个 spec ＋ 40 条批次日志 ＋ 12 份审计，清单写进问题集附录
- [x] 问题集 14–20 条，四组齐全，每条有：判据 / 真实反例 / 守卫或人工检查点 / 误报边界 / 来源轮次
- [x] 命中矩阵 35 行 × N 列，`●`/`○` 语义写明，能一眼看出哪轮漏了什么
- [x] 低频高危单列成组（≥3 条），未被频次排序吞掉
- [x] `H21` 与 `PARALLEL_SKILL_AUDIT` 增加「先跑问题集、输出命中矩阵」前置步骤

## .ctx 治理

- [x] 五桶定义写进 `.ctx/README.md`，每个现有文件都能归到唯一桶
- [x] `.ctx/README.md` 写明：该放什么 / 不该放什么 / 谁来读 / 与 content 的同步判据
- [x] `SNAPSHOT.md` 恢复为「每批 5 行小结」载体，并有本批小结
- [x] 至少 1 个「曾落地后弃用」的机制被实证分析，并给出指令缺环（触发/落点/检查）
- [x] 防逃逸三件套写进 `CLAUDE H50.1` 与 6 个 AGENTS（每条纪律都能答出三问）

## README

- [x] 7 字段模板已定义，且明确「不写规范条文、不写沿革」
- [x] 现有 6 个按模板重写；`04` 的重复 `DATA_MODEL` 行已删、日期已刷、§12.11–12.14 与四个新守卫已入索引
- [x] 新增 11 个 README（`docs/`、`deploy/`、`.ctx/`、`02/sop`、`04` 五子目录、`01/references`、`05`）
- [x] 根 `README.md` 有「去哪找什么」路由表
- [x] 抽检 3 个 README：能只读它就说清「这个文件夹负责什么、不负责什么、知识流向哪」

## AGENTS

- [x] 6 个目录各有 `AGENTS.md`，6 字段齐全
- [x] 验证命令可直接复制执行（定向＋全量，含时长纪律）
- [x] 每个 AGENTS 至少 1 条「防逃逸三件套」示例

## 守卫精简

- [x] `GUARD_INVENTORY.md` 清点表覆盖全部 guard 类（约 70 个），列「断言数 / 覆盖对象 / 近 3 批命中 / 重叠对象」
- [x] 给出目标数量与推导依据（以「故障可定位」为约束，不是拍数字）
- [x] 本批完成 3 组合并，其余登记后续批次
- [x] 每组合并后做故障注入：故意改坏一处，新守卫仍报错并指出「文件 + 根因」
- [x] 合并后断言总数不减少信息量：原守卫能报的故障，新守卫仍能报（逐条对照记录）

## 只加 1 个守卫

- [x] `docs-governance-guard` 一次覆盖：README 覆盖与字段、6 个 AGENTS、规范侧无判例、SNAPSHOT 小结、CASES_INDEX 归属
- [x] 已登记 daily 与分层预算
- [x] 非空转下限断言：目录数 / AGENTS 数 / 判例数 / 小结段数
- [x] 报告写明「为何不拆成 3 个守卫」

## 验证

- [x] 定向全绿（含合并后三族与新守卫）
- [x] `npm run test:daily` 全绿
- [x] 全量三通道 0 失败
- [x] 执行日志批次 509 已写入（含命中矩阵摘要）
- [x] `TIMESTAMPS` 已增行且备注在预算内
- [x] 版本戳 bump；中文提交（不 push）
