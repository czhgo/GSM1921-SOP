---
title: "CLAUDE — 项目宪法与路由"
type: governance
role: "[工程师]+[AI]"
last_updated: "2026-12-06"
status: active
---

# CLAUDE.md

> **定位（2026-11-03 批次 529 改准）**：本文件是**宪法 + 路由**，不是历史档案。每次会话只读 **本文件 + `.ctx/ACTIVE_CONTEXT.md`**；细则 / 判例 / 方法按指针去 `content/01–05`；历史去 `.ctx/logs/`。
> **预算**：≤600 行 / ≤85KB；甲部引用框 ≤15；乙部 ≤18 行；丙部 ≤4 条。超出时先降级细节，不堆叙述。
> **H 编号保留**：H10–H100 编号与顺序不变；子节只合并不改号（H26.1–4 保留标题、压缩正文）。

# 甲部：通用流程与指导思想（Harness）

# 热层：每次工作必读

## H10. 总纲

**H10.1 最小三成本＝最高验收标准。** 每个界面 / 流程必须通过「找得到、看得懂、点得动」三关；不能用「功能已实现」替代体验验收。

**H10.2 `content/04_web_design/` 的规范必须外部可读。** 设计文档写给不看代码的人也能执行；只写「是什么、为什么、怎么判」，不写实现流水。

**H10.3 表达四禁。** 不得使用极端词（最/唯一/彻底）、反论（不是…而是…）、等号式定义（A＝B 当口号）、`=≠` 符号论证；规则直接写「必须 / 不得」。

**H10.4 扩充规则五条同时满足。** ① 有真实判例；② 能布尔化；③ 有单一落点；④ 有守卫或检查方式；⑤ 不与既有规则冲突；缺一不立。**判例转规范时必须同时给「数值判据」与「机检或人工核登记」**（人工核须进 `REVIEW_QUEUE` 并写复评触发）；只写一句「以后都应如此」视为判例未落地（`D-930`）。

**H10.5 排序按逻辑，不按时间。** 文档、清单、代码目录一律按「先总后分、先规则后示例、先主路径后边界」排；时间线只进日志。

**H10.6 不替支书定性。** 涉及制度、角色、权限、产品取向的取舍，AI 只给选项、证据、推荐与影响；裁定权归支书。

**H10.7 主客回环。** 每条结论必须能回到「谁在什么场景下做什么判断」；只写抽象原则、不写适用场景的，视为未完成。

**H10.8 特例判定三档。** 有规则 ⇒ 按规则执行；有原则无细则 ⇒ 按原则执行并登记判例；无原则 ⇒ 进丙部并用 grilling 问支书，AI 不自行定档。

## H20. 标准化工作流

### H20.1 审查（每次启动时必做）

0. 跑 `cd server; npm run service:ensure`：探测 `http://127.0.0.1:3000/login.html`，非 200 时自动以 detached 方式拉起 `npm run start:review`（最多等 30s）。服务不可用不得继续需要真机的步骤。
1. 读取 `.ctx/ACTIVE_CONTEXT.md`（当前状态 / 当前判断 / 下一步）。
2. 阅读本文件甲部约束与乙部在办项。
3. 需要系统形态 / 文件时间时再读 `.ctx/SNAPSHOT.md` / `.ctx/TIMESTAMPS.md`（reference，按需）。

### H20.2 执行（单次迭代标准流程）

> **多视角审查前置**：涉及脏乱繁 / 最小三成本 / 功能与美观 / 全栈数据结构设计的改动，先按 **H21** 完成独立审查与支书裁定，再进入实施。

1. **定范围**：写清改哪些文件、不改哪些文件、验收判据。
2. **先证伪**：能复现的先复现；不能复现的写「无法复现」与证据，不猜。
3. **最小改动**：只改与目标直接相关的代码 / 文档；不顺手重构。
4. **当场验证**：定向测试 + 必要的真机检查；失败先定位根因，不连续重试同一命令。

### H20.3 收尾（每批必做）

1. **commit 主记录**：默认**一批一条** commit；确需拆分时最多两条（跨批或独立回滚点），第二条必须以 `批次 N 续：…` / `批次 N 更正：…` 开头，**不得出现两条都以 `批次 N｜` 开头**。message 按模板 `批次 N｜为什么｜改动面｜验证读数｜D/任务号`，body 写 `指令：<书记这次要什么的一句话>`、关键验证命令与回滚方式；**「验证读数」段必须覆盖本批全部合并子项**（`H20.6`），不得只写最后一个子项；改动事实以 `git show <hash>` 为准（`H26.1`）。**禁止为回填 hash 追加第二个 commit**；收尾跑 `node server/scripts/audit/check-batch-commits.mjs`（`--limit 1` 为收尾门禁；`--limit >1` 只作历史体检、告警不追罚；不接入 daily）。
2. **执行日志**：只写「为什么 / 拿不准 / 边界 / 读数」，不复述逐文件 diff / 改动清单，**不写 commit hash**；改动事实用 `git log --grep "批次 N｜"` 检索。
3. **决策日志**：追加新 `D-xxx`（如有裁定）。
4. **刷新投影**：`.ctx/ACTIVE_CONTEXT.md`（状态 / 风险 / 下一步 / `latest_decision`）；`.ctx/SNAPSHOT.md` 仅结构变化时更新；`.ctx/TIMESTAMPS.md` 登记改过的文件。
5. **当场验证**：定向测试；发布前跑 `npm run test:daily` 与 `node scripts/audit/audit-tabs.mjs --all`（P0/P1=0）。
6. **输出 `next_prompt`（六要素，缺一即未完成）**：
   1. **未完成项**及 ID（乙部无则写「乙部当前无未完成项」）；
   2. **恢复上下文**要点（下轮先读哪两个文件、当前判断与风险）；
   3. **执行顺序**（先做什么、再做什么）；
   4. **Skill 提醒**（涉及可调用 Skill 的场景必须标注 skill 名）；
   5. **专项台账快照**（`ENGINEERING_ASSESSMENT §四` 的现行专项、状态、下轮建议）；
   6. **本批 commit hash**（无 commit 须说明原因）。

   丙部有未决必须逐条列出；**未输出 next_prompt 视为工作未完成**，不得回报「已完成」。

7. **人工核项直接呈现**：凡需支书人工核查的事项，交付报告须在**对话内**以「**看什么 / 判据 / 通过长什么样**」三列呈现，不得只给文件路径让其自行查找（2026-11-26 支书口径；判例 `CASE-AI-013`）。

### H20.4 支书指示分级

| 档 | 触发 | 处理 |
|---|---|---|
| **探索性** | 「看看 / 想想 / 有没有可能」 | 先给方案与证据，不直接改代码；可先做只读探查。 |
| **命令性** | 「做 / 改 / 落地」 | 直接执行；遇边界写清，不反复请示。 |
| **禁止性** | 「不要 / 不得 / 别」 | 视为硬约束；同族场景一并检查，不只改字面一处。 |

### H20.5 分支与合并

- **main 直做**：单文件勘误、纯文档 / 台账修正、单批可完成且无需外部评审的改动。
- **必须开分支**：连续多批的发布准备、跨层（前端 ＋ 服务端 ＋ 契约）改动、需要 PR 评审或需保留回滚点的改动。
- **合并门槛（两段 · 2026-11-20 `D-892` 裁定）**：
  - **本机门**（全部满足且支书确认即可合并）：`test:daily` ＋ `test:guards` 绿；`audit-tabs --all` P0 / P1 = 0；工作树无意外改动；六维诊断表已刷新。**六维 <80 只作诊断，不再单独阻断合并**。
  - **外部门**（上线前一次性补齐，由支书授权）：Linux 真机 `L-02`、CI run id、真人签收、SMTP 实投。外部门不阻断本机合并，只阻断上线。
- **PR 正文五段**：批次范围 / 验证读数（daily、full）/ 换轨与审计读数 / 未闭环项 / 回滚方式。
- **合并后回 main 直做**；下一个发布点再从 main 开新 release 分支，不长期续用同一条分支。
- **推送默认禁（2026-11-25 `D-935`）**：**不得主动 push**；只有支书书面指示后才推送，且允许连续积累多条 commit 后一次推送（push 与批次解耦）。禁止 force push main。
- **批次号与相邻（2026-11-24 `D-923`）**：批次号在 git 时间线上**单调不减**；`续` / `更正` 必须**紧邻**同批次上一条；一个批次最多 2 条，第三条开新批次。机检 `node server/scripts/audit/check-batch-commits.mjs --limit 1`（含单调 / 相邻检查；历史乱序条目只登记、不改写）。

### H20.6 批次粒度与合并（2026-12-02 `D-947` 改准）

- **一次支书指令 = 一个批次 = 一条 commit**（默认）。同一指令内的收口、补记、机检修正**不得另开批次**；未推送前用 `git commit --amend`（或 `reset --soft` 重提）并入同一条。
- **同类项必须合并**：同一验收读数 / 同一 `D` / 同一目录族的多文件改动，合并进同一条 commit；开工先列「本指令同类项清单」，不得按文件或子模块逐条开批。
- **拆分只允许三种情形**：① 已推送后的补救（`续 / 更正`）；② 未推送但**跨层且需独立回滚**（`续`，仍算同一批次，最多 2 条）；③ 独立发布点。未命中三情形一律 `amend` 并入同一条。
- **文件数不再是拆分理由**：单批改动面软上限 **60 个文件**，超过先问支书；第三条必须等新指令。
- **机检**：`check-batch-commits.mjs` 要求批次 body 含 `指令：<一句话>`（缺行判红）；**相邻两条批次 commit 的 `指令：` 行完全相同且都不是 `续 / 更正` → 判红**（同一指令被拆成多批）；**人工核**：`REVIEW_QUEUE B-637-1` 复核「批次号增长与指令数同阶」，复评触发＝**连续两批为同域收口**。

## H21. 多代理独立审查协议

**H21 协议八条**

1. **独立审查**：每个代理只加载一个 skill；主代理不得给多个 lens 混合提示。
2. **独立性**：不读其他代理报告；各自从源码 / 页面 / 数据独立取证。
3. **证据**：每条发现必须带 `file:line`；无证据的发现不入汇总。
4. **汇总三分类**：共识 / 分歧 / 待裁定；不得把分歧压成共识。
5. **人类裁定**：用 AskUserQuestion 给互斥选项；裁定权归属支书，不得替支书决定。
6. **落 spec**：结论落 `spec.md` / `tasks.md` / `checklist.md`，任务可验收。
7. **复盘**：按 sample-diff-learning 记录「AI 假设 / 人类意图 / 偏差类型 / 泛化规则」。
8. **不重复劳动**：同一文件同一问题只由一个 lens 主审，其他 lens 只做交叉验证。

**H21.1 判例与路线图（指针）**：2026-10-19 三路 lens 判例见 `content/05_ai_coding/PARALLEL_SKILL_AUDIT.md §8`；Round 1–4 路线图见同手册 §9。逐轮启动，不得同时开四轮。

**H21.3 批判性 IA 审查**：每个入口先问三问——「这个 tab 是否必须存在」「这张卡是否改变一个决策」「这枚链接是否指向对的对象」；**mock 可删改**，mock 数据只是验证辅助，不得让 mock 结构决定产品结构；**数据适配功能**，不是功能适配数据。详细判据见同手册 §11 与 `AP-IA-01…05`。

**H21.4 角色与启动纪律**

- 主代理：拆 lens、发独立提示、收报告、做汇总，不改子代理结论。
- 子代理：只加载一个 skill、只读自己的证据面、输出 `file:line` 与可复现命令。
- 汇总：共识 / 分歧 / 待裁定三栏；分歧必须保留反方证据，不得平均成一句。
- 裁定：用 AskUserQuestion 给互斥选项；支书未裁前不进入实施。
- 启动：逐轮启动；前一轮裁定落 spec 后再开下一轮；不得同时开四轮。
- 复盘：每轮结束按 sample-diff-learning 记录偏差与泛化规则；未记录视为未完成。
- 禁止：用「多代理」代替真实验证；用「共识」压掉反例；把子代理报告直接当最终结论。

**H21.5 每轮产出**

- 报告必须写覆盖范围 / 未覆盖范围 / 证据条数，缺一不算完成。
- 结论落 `spec.md` / `tasks.md` / `checklist.md`，任务可验收。
- 决策记录必须含未选方案与不选理由，不得静默丢弃。
- 可复用偏差写回 `content/05_ai_coding/TEST_AND_VERIFICATION.md` 判例节。

## H25. 测试系统（AI 必知）

- **四层**（档位登记单一源＝`server/test-tier-registry.mjs`）：
  - **`test:daily`（结果门禁，每次改完必跑）**：服务启动 / 登录与会话 / 权限与写门 / 数据契约与迁移 / 核心业务结果（党委内容、公开门厅、名册、考勤、待办派生）/ 构建可运行。只回答「结果对不对」，不检查过程。
  - **`test:guards`（静态守卫，按需跑）**：样式 / 字号 / 间距 / 颜色 / 动效 / 结构 / 文案 / 文档 / 行号 / 页签密度。改样式或文档时跑；`test:changed` 按改动面自动选。**预算为软告警**（超出登记值打印 WARN，超 25% 才红）；新增守卫须先并入现有归并件，不新起文件（`D-910`）。**「棘轮」＝只减不增的存量基线**：基线数只能降，新增即判红；active 台账写人话「只减不增基线」。
  - **`test:precommit`（提交前 / 发布前）**：daily ＋ guards ＋ 非核心域回归 ＋ Playwright e2e；缺 Playwright 明确报错，不跳层、不假绿。
  - **`test:weekly`（慢速视觉 / 审计普查）**：precommit 与 full 仍覆盖其判据，不因分层丢检查。
- **`test:full` 是跨层全量 runner**（`run-suite.mjs` 跑全目录），不是第四层；时限口径＝**分片后单片 ≤1200s**，夜间档（`nightly.yml` 按 `SWEEP_SHARD=1..4` 四片并行）分片执行，单次全量用时不再作放行依据。
- **分层只决定「哪一层跑」，不决定「跑不跑」**：precommit / full 覆盖全部文件；不得以「不在 daily」为理由删测试、删断言或改 `skip`。
- **验证顺序**：编辑循环＝`test:smoke` ＋ `test:changed --since <ref>` 选中项；改样式 / 文档补 `test:guards`；收尾跑 `test:daily`；**收到 push 指示后**才跑 `test:precommit`；发布前 `test:full`。
- **测试数据收尾（批次 703）**：写业务数据的测试 / harness 必须在 `finally` 清本次创建的行；标题用 `[HARNESS]` 前缀（`server/test/harness-markers.mjs`），一次性脚本经 `node scripts/test/harness-run.mjs -- <cmd>`；批次收尾与 precommit 跑 `node scripts/ops/cleanup.mjs --db data.review.db --test-residue --verify`，残留即红。**测试不得写仓库目录**：上传走 runner 注入的临时 `UPLOAD_DIR`，临时目录须 `finally`/`after` 清理（守卫 `test-isolation-guard::I6/I7`）。
- **验证预算与按需调用（2026-12-02 `D-947`）**：
  1. **编辑循环**＝`npm run test:smoke`（≤30s）＋ `npm run test:changed -- --since <ref>` 选中项；**不跑** daily / guards 全量，同一文件连续编辑不重复跑全量。
  2. **批次收尾**＝`test:daily` ＋ `test:changed`（选中 guards 子集）；**全量 guards 只在 precommit / 推送前**，不再每批跑 248s 全量。
  3. `module-load` 编辑循环可用 `MODULE_LOAD_SKIP_E4=1` 跳 55s 真机 E4；**收尾 / precommit / CI 不得设置**（守卫会判红）。
  4. `test:full` 仍只用于发布前 / 夜间；同一推送候选最多 1 次。
- **本机门禁与 full 轮次预算（2026-11-24 `D-923`）**：
  - 修复循环＝定向（改到哪个文件跑哪个）＋ `test:daily`；改样式 / 文档补 `test:guards`。
  - 收到 push 指示后，推送前本机门禁＝`npm run service:ensure` ＋ `npm run test:precommit`（覆盖 293/295 个文件；仅当改动触及 `click-cost` / `copy-screen-guard` 时补跑这两件）。
  - `test:full` 只用于发布前与夜间分片；**同一推送候选最多 1 次**，且本机必须 `npm run test:full:safe`（备份 ＋ 两库残留清理）。
  - 红项先单跑红文件定位，禁止「整轮重跑碰运气」；full 墙钟不作放行依据（按分片单片 ≤1200s）。
- **不以 GetDiagnostics 代替测试**；不以「模块能 import」代替行为验证。
- **机检只负责定位；改正由 AI 按原则 / 规则 / 判例执行——不得为覆盖而堆断言**（`D-941`）。
- **红项分类**：环境 / 陈旧断言 / 真回归；不得把红改成 `skip` 或删断言。

## H26. 上下文与台账纪律

**H26 总则**：`.ctx` 是仓库，不是 active context；active context ＝ 本文件 + `.ctx/ACTIVE_CONTEXT.md`。规则 / 判例 / 方法正文进 `content/01–05`；`.ctx` 只留当前投影、索引与证据。

**H26.1 日志分层。** **git commit message 是第一主记录**；`EXECUTION_LOG` 只写「为什么 / 拿不准 / 边界 / 读数」，不得复述逐文件 diff / 改动清单，不落 commit hash。改动事实用 `git log --grep "批次 N｜"` / `git show <hash>` 取回；message 模板见 `H20.3`。

**H26.2 一文件一问答。** 每个台账只答一个问题；完成即删，沿革归 git。`ACTIVE_RULINGS` 只做索引，不存规则正文。

**H26.3 `.ctx` 准入。** 顶层白名单 **10 项**：`logs/`、`evidence/`、`TIMESTAMPS.md`、`SNAPSHOT.md`、`REVIEW_QUEUE.md`、`ACTIVE_RULINGS.md`、`ENGINEERING_ASSESSMENT.md`、`ACTIVE_CONTEXT.md`、`README.md`、`AGENTS.md`。新增文件未命中即先沉淀到 content，再归档。非日志归档（设计档案 / 已完成计划 / 关于页）进顶层 `archive/`；历史日志仍在 `.ctx/logs/archive/`，正文不改写。

> 历史锚点（守卫 `docs-governance::G12` 依赖）：批次 521 将设计系统分编为父索引 ＋ 五编；该句只作历史事实保留，不构成现行规则。

**H26.3a evidence 准入。** `.ctx/evidence/` 只存被 active 台账引用或被守卫 / 脚本消费的读数（`.md` / 小型 `.json`）；不存截图、压缩包与原始日志；读数转写进 `DECISION_LOG` / `EA` / `ACTIVE_CONTEXT` 后原始件即删，需要时重跑再生。守卫 `evidence-hygiene-guard`。

**H26.4 Active Context 预算与冲突。** `.ctx/ACTIVE_CONTEXT.md` ≤300 行 / ≤30KB；`latest_decision` 必须 ≥ 当月决策日志末条；冲突顺序＝当月 `DECISION_LOG` ＞ `ACTIVE_CONTEXT` ＞ `content` 权威 ＞ `SNAPSHOT` ＞ `ENGINEERING_ASSESSMENT` ＞ `logs` / `evidence`。

**H26.5 历史值隔离。** 同一指标在 active 文件（本文件、`.ctx/ACTIVE_CONTEXT.md`）与 reference 台账（`.ctx/ACTIVE_RULINGS.md`、`.ctx/ENGINEERING_ASSESSMENT.md`）只写**一个当前值 ＋ `D-xxx` 指针**；不得写「历史 / 旧值 / A → B」形式的旧读数，历史值只进 `.ctx/logs/` 与 git。守卫 `ctx-hygiene-guard::⑪`（历史标记与评分元组同行即红；六维元组每文件至多一处；`ENGINEERING_ASSESSMENT §一` 不得再开「重评 / 旧评分」小节）。

## H27. AI 逃逸捕捉

**定义**：本应 rule-based（确定性执行）却写成 AI 可自行取舍的软性表述＝逃逸点。

**五维扫描**：`E1` 规则软化 · `E2` 判据缺位 · `E3` 边界模糊 · `E4` 例外无闸 · `E5` 验证无闭环。详细流程并入 `H60.5` 第⑦行，不另设长节。

## H30. 一改具改原则与母本子本关系

- **一改具改**：改一条口径，必须全仓搜索所有引用（文档 / 代码 / 守卫 / 日志），一次改完；只改一处＝没改完。
- **母本优先**：母本（制度 / 设计规范 / 数据模型）与子本（实现 / README / 帮助页）冲突时，以母本为准；子本只做指针，不复述母本全文。
- **先删后加**：新增规则前先查是否已有同一规则；有则合并，不另起一份。
- **落点单一**：规范进 `content/03/04`，方法进 `content/05`，判例进 `CASES`，过程进 `.ctx/logs/`。
- **先裁后清**：同一事实出现冲突时，先按 `H26.4` 冲突顺序裁定并落 `D-xxx`，再一次改完全部引用；裁定前不得在两处同时写不同值。
- **文档指代码白名单（2026-11-24 `D-922`）**：只有 `README-server.md`、`content/04_web_design/data/DATA_MODEL.md`、`content/03_doc_system/ARCHITECTURE.md` 可指代码，且只写「文件 ＋ 括注符号」，**不写行号**；其余 markdown 由 `doc-lifecycle-guard::R6` 判红。`content/05_ai_coding/**` 的 `file:line` 只作报告证据格式（`H21`），不属「文档指代码」。

## H31. 组件复用纪律

- 同一 UI 语义只允许一个组件出口（按钮 / 输入 / 表格 / 徽章 / 分页 / 筛选条）；
- 新代码不得直接写裸控件或复制样式；存量按 `style-baseline.mjs` 的棘轮只减不增；
- 组件变更必须同批检查调用点，不做「只改组件、调用方各自兼容」。

## H32. 数据接入口径

- UI 不直接读 `mock/` 或 `localStorage`；只经 `data-adapter` / `api-adapter` 门面。
- 新数据域先定「表 / 字段 / 读写口 / 权限门 / 种子」五件，再写 UI。
- 活动内嵌数据与独立表的选择：能独立查询、授权、留痕的，建表；纯展示快照才内嵌。
- **服务端算业务事实**：跨人 / 跨设备必须一致、涉及权限 / 状态机 / 审计的派生（待办组、状态、计数、授权、截止）只在服务端算。
- **客户端算展示派生**：只影响本屏呈现、可从已授权数据无损推出的派生（分档 / 排序 / 格式化 / 筛选 / 折叠）才在客户端算。
- **兜底不造事实**：服务端失败时只能用同一份已拉取数据补展示；无法无损补展示即显示「加载失败，重试」，不得猜、不得生成新业务事实。

## H40. 文件修改检查清单

### H40.1 通用检查

1. 改前读 `DATA_CONSISTENCY_CHECKLIST §0.2` 相关规则；
2. 改中先数同类病灶规模（>1 处即建台账 + 真机覆盖）；
3. 改后更新守卫 / 基线 / README 清单；
4. 交付报告第一屏给提交命令与未提交规模；
5. 定向测试为主，交付前才跑全量。

### H40.2 UI 变更前置卡

- **何时读**：任务涉及 UI / 布局 / 交互改动时。
- **去哪读**：先读 `content/05_ai_coding/UI_REVIEW_CHECKLIST.md` 对应任务组，再读 `content/04_web_design/design-system/DS_03_COMPONENTS.md` / `DS_06_LAYOUT_AND_DENSITY.md` 对应条文（设计哲学与外包入口见 `content/04_web_design/design-system/DESIGN_SYSTEM.md §0`）。
- **答不出怎么办**：先补证据（真机 / 读数 / 现有判据），证据补齐前不动笔；不得凭手感加色块 / 加边框。
- **先确认资源新鲜**：review 档 `?v=` 资源必须 `no-store`，评审前硬刷新；否则看到的是旧 JS/CSS，结论不可信（`D-958`）。

### H40.3 常驻界面约束（批次 524 收口）

1. `section` 必须有可访问名称、同页不得嵌套；布局用 `div`。
2. 指标 / 状态用 `--status-*-text` 或 `--neutral-800`；动作 / 导航 / 选中态才用主题色。
3. 只读文案由 `view-capability.js::readonlyMeta` 派生，不写死「· 只读」。
4. 输入 / 下拉只经 `forms.js`；裸输入存量只减不增。
5. 待办跳转只经 `todo-actions.js` + `workspace-nav.js`。
6. 页签密度 / 筛选条 / 建议输入见 `DS_06 §二`（SD-509 / SD-510 / SD-511）。
7. 发布前跑 `audit-tabs --all`，P0/P1=0。

### H40.4 UI 改动授权门（2026-11-24 `D-921` / `D-923`）

- **触发**：`docs/**` 下任何会改变可见形态 / 交互行为的改动（含「为修测试而改产品行为」）。
- **必须齐三件才动代码**：① 支书逐项书面指令（引原话或 AskUserQuestion 选项）；② 原则 / 规则 / 判例指针（`DS_*` / `CASES` / `D-xxx`）；③ 落 `D-xxx`。
- **禁止**：以「修测试 / 修守卫」为由修改产品行为；测试判据与产品行为冲突时只登记待裁（丙部），不得自行择一。
- **交付**：报告必须单列「UI 变更清单」（文件 / 改了什么 / 授权出处）；无改动写「无」。
- **判例**：`CASE-AI-011`（未经批准改前端且改后不报告）。

## H50. 乙部与丙部生命周期

**H50.1 乙部只留在办项。**

- 写入：每条必须有 ID、一句话、判据 / 出处、状态、目标批次；
- 完成：确认已写执行日志后，**整行删除**，不标 ✅；
- 假任务 / 冻结件 / 只需支书本人操作的事项，不得留在乙部。

**H50.2 丙部只留待裁。**

- 触发：AI 拿不定主意，或发现需人类判断的产品 / 制度取向；
- 写法：问题 + 选项 + 推荐 + 影响；
- 裁定后：决策日志归档 → 执行 → 从丙部删除。

**H50.3 计划收尾清账门。**

- 每份计划的验收必须附「清账表」，处置四类 open 源：① 本文件乙部；② `.ctx/REVIEW_QUEUE.md`；③ `.trae/**` 未勾项（**如存在**；2026-11-22 `D-909` 起 `.trae` 已清零，守卫按「若存在则查」）；④ `.ctx/ENGINEERING_ASSESSMENT.md §四` 专项。
- 每条只能落四态之一：**已闭环**（删行）、**已排批次**（有判据与目标批次）、**明确作废**（写理由）、**外部门**（归 `EA §四` 外部门表）。
- 四类之外不得留「口头待办」；计划报「已完成」时清账表缺一即视为未完成。
- 守卫 `open-items-guard`：`REVIEW_QUEUE` 无「已闭环」行、乙部每条四要素齐、`.trae/**`（如存在）未勾项须 `<!-- parked: D-xxx -->` 或归档逐行 `concluded`、`EA §四` 外部门五项列全，且反例自证。

# 温层：修改时必读

> **触发式任务表**：按改动面读对应权威源；表外场景先查 `H90` 索引。
>
> | 触发 | 读什么 |
> |---|---|
> | 改 UI / 布局 / 字号 | `content/05_ai_coding/UI_REVIEW_CHECKLIST.md` + `DS_03 §4.21` + `DS_06` |
> | 改数据 / 派生 | `content/04_web_design/data/DATA_MODEL.md` + `H32` + `content/05_ai_coding/DATA_CONSISTENCY_CHECKLIST.md §0.2` |
> | 改权限 / 写口 | `content/02_institution/SYSTEM_ROLE_PERMISSION.md` + `server/security/write-policy-matrix.mjs` + `server/AGENTS.md` |
> | 评议 / 复盘 | `content/05_ai_coding/PARALLEL_SKILL_AUDIT.md §3/§4/§8` + `.ctx/REVIEW_QUEUE.md` |
> | 反思 / 学习闭环 | `H70` + `content/05_ai_coding/TEST_AND_VERIFICATION.md` |
> | 改 CLAUDE 本身 | `content/05_ai_coding/DOCUMENT_GOVERNANCE.md` + `content/05_ai_coding/CONTEXT_MANAGEMENT.md` 三层节 |

## H60. 支书评议工作流

**H60.1 入口**：支书说「评议 / 审查 / 复盘」即启动；先读 `REVIEW_QUESTION_SET` 与 `REVIEW_QUEUE` 未闭环。

### H60.2 提示词模板（指针）

完整模板见 `content/05_ai_coding/PARALLEL_SKILL_AUDIT.md §3` 与 `REVIEW_AND_EXPRESSION.md`；本文件不复制。

### H60.3 分流表

结论分「立即改 / 排批 / 只登记」三档；改判据与改实现同批，动同一 DOM / IA 的一次做完。

### H60.4 输出 schema（指针）

完整 schema 见 `content/05_ai_coding/PARALLEL_SKILL_AUDIT.md §4`；报告至少含覆盖范围、未覆盖范围、证据条数、共识 / 分歧 / 待裁定。

### H60.5 检查要点生命周期（指针）

触发式入库、去重、降级与废止规则见 `content/05_ai_coding/REVIEW_AND_EXPRESSION.md` 与 `REVIEW_QUEUE` 附录；本文件只留入口。

### H60.6 触发式入库（指针）

新检查要点先入 `REVIEW_QUEUE` 方法总索引，出现 2 次以上再升 `content/05_ai_coding`；细则见 `REVIEW_AND_EXPRESSION.md`。

**H60.7 归口**：评议产物必须归口到 `CLAUDE.md` 乙部（在办）、`REVIEW_QUEUE`（待议）或 `content`（规则 / 判例）；不得只留在会话里。

> H60.2–H60.6 的完整方法见 `content/05_ai_coding/REVIEW_AND_EXPRESSION.md` 与 `PARALLEL_SKILL_AUDIT.md`；本文件只留入口与归口。

## H70. 反思触发流

支书说「反思 / 值得思考」时，按六步执行：① 复述原话；② 找事实与假设；③ 找反例；④ 定判据；⑤ 落 content / 守卫；⑥ 回报改动与未决。不得只写感想。

## H80. 反馈学习闭环

1. 收到修正 → 提取 `ai_assumption / human_intent / divergence_type / generalization`；
2. 泛化规则必须能布尔化；
3. 规则写入 `content/05_ai_coding/TEST_AND_VERIFICATION.md` 或 `CLAUDE.md` 对应 H 节；
4. 与既有规则冲突时先问支书，不静默覆盖；
5. 下一轮按 Top-5 稀疏检索应用，并报告命中。
6. **评分即资产**（2026-11-20 支书裁定）：每次评分 / 评价必须同时产出「评价对象、证据 `file:line`、结论、**可执行改进项**、复评触发条件」；当前值进 `ENGINEERING_ASSESSMENT §一/§二/§5.2`，过程读数进 `.ctx/evidence/`，可复用判例进 `TEST_AND_VERIFICATION.md`。**开工前先按 Top-5 稀疏检索已有评价资产**，命中写进 `next_prompt`，不得重复探查同一结论；**无新证据不得重评**，分数变化必须附新读数。**commit body 必须写「资产命中：<EA §x / D-xxx>」**，由 `server/scripts/audit/check-batch-commits.mjs` 机检（批次 589）。

# 冷层：按需参考

## H90. 外部权威源索引

| 需要什么 | 去哪 |
|---|---|
| 战略 / 支书原话 | `content/01_strategy/SECRETARY_DIRECTIVES.md` |
| 制度 / 角色 / 权限 | `content/02_institution/SYSTEM_ROLE_PERMISSION.md`、`COMMISSIONER_DUTY_FRAMEWORK.md`、`sop/*` |
| 架构 / 单一事实源 | `content/03_doc_system/ARCHITECTURE.md` |
| 文档导航 / 术语 | `content/03_doc_system/DOC_MAP.md`、`TERMINOLOGY.md` |
| 设计 / 数据 / 部署 | `content/04_web_design/design-system/*`、`data/DATA_MODEL.md`、`deploy/DEPLOYMENT_GUIDE.md` |
| UI 审查（改界面时） | `content/05_ai_coding/UI_REVIEW_CHECKLIST.md`、`content/04_web_design/design-system/DS_03_COMPONENTS.md` / `DS_06_LAYOUT_AND_DENSITY.md` |
| 页签审计 | `content/05_ai_coding/TAB_AUDIT_PLAYBOOK.md`、`content/05_ai_coding/AUDIT_CANON.md` |
| AI 方法 / 判例 | `content/05_ai_coding/*` |
| 当前状态 | `.ctx/ACTIVE_CONTEXT.md` |
| 历史 / 证据 | `.ctx/logs/`、`.ctx/evidence/` |

## H100. 项目产出声明

本项目产出：① 可运行的支部管理网页系统；② 可复用的制度 / 设计 / 数据文档；③ 可复用的 AI 协作方法（`content/05_ai_coding`）。不以「代码量 / 文档量」作为产出证明；以「可运行、可验证、可交接」为准。

# 乙部：具体执行事项（常为新的）

> **规则**：只留在办项；每条有 ID、一句话、判据 / 出处、状态、目标批次；完成即整行删除（`H50.1`）。假任务 / 冻结件 / 只需支书本人操作的事项不入表。

## 持续任务

| ID | 事项 | 判据 / 出处 | 状态 |
|---|---|---|---|

## 评议待办 · 执行型（H60.7 归口）

| ID | 一句话结论 | 引用流程 | 状态 |
|---|---|---|---|

## 在办任务（批次 533 起）

| 目标批次 | 条目 | 一句话 | 判据 / 出处 | 状态 |
|---|---|---|---|---|

# 丙部：待决策事项

> 只留真待裁：问题 + 选项 + 推荐 + 影响；裁定后归档并删除（`H50.2`）。

| ID | 问题 | 选项 | 推荐 | 影响 |
|---|---|---|---|---|



> `P-1…P-4` 四项裁定已归档为 `D-882`（多支部转架构审计 / 生产只走个人密码 / 例外归甲 / 性能取乙）；多支部四条 P0 已按 `D-888` / `D-889` 落地并出表（v19 键级隔离 ＋ 门厅支部维度）。`P-5` / `P-6` / `P-9` 已由支书 2026-11-25 裁定并落地为 `D-932` / `D-933` / `D-934`（批次 637）；`P-7` 已按 `D-924` 归档（恢复深链展开日历卡）；`P-10` 已由支书 2026-12-02 授权并归档为 `D-946`（专班胶囊改传对象，批次 686）；`P-11` 已由支书 2026-12-03 裁定并归档为 `D-952`（考察代录只改文案指路，不放松写门）；`P-13` 已由支书 2026-12-05 裁定并归档为 `D-954`（目录做操作台，行内任命；改名 / 状态 / 名册导入仍在支部设置页）。
