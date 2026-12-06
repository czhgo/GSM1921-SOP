# run-round8-9-audits-and-polish

> 原目录 `2026-10/specs/run-round8-9-audits-and-polish/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 第八轮最小三成本 ＋ 第九轮功能与美观 / 全栈数据结构 Spec

## Why

支书要求在两轮「审查 → 修复」之后再走至少 3–4 轮，本轮同时启动第八轮（最小三成本）与第九轮（功能与美观＋全栈数据结构）。四路只读审查已跑完：

- 最小三成本：P1 7 / P2 10 / P3 按 8 屏；最贵的是「同一落点多个名字、待办跳到台却不到条、步骤条指向零控件、同一事实多处计数」。
- 功能与美观：P1 5 / P2 12 / P3 按 14 屏；新发现「通知发布假成功、上报无失败态、可点 div 键盘不可达、首屏无加载态」。
- 全栈数据结构：P1 5 / P2 12 / P3 6 主题；最危险的是「种子修复会把运行时治理结果回滚」与「专班成员/贡献只写兼容镜像」。
- 反方质询：两轮最容易重犯「报告即闭环」（L4），且「一个权威处理位」若执行成「删掉其他入口」会撞 `D-825` 与代录/兜底制度。

支书已圈定四个口径：① 三成本用**信息 / 操作 / 适应学习**；② 第八轮**续审＋对账** Round 2；③ 第九轮**先诊断后实施**；④ 数据结构**只诊断＋出方案**（不改 schema）。

## What Changes

### A. 第八轮：最小三成本（续审＋对账 → 实测 → 修 P1）

- **旧账对账**：Round 2 的 36 条、R5-B/C 与 R6/R7 的 P3 中与本轮同面的条目，逐条回读当前 HEAD，标「已消解（附证据）/ 仍存在 / 已裁不做」，编号沿用旧号，新现象另立 `R8-*`。
- **真机三段实测**（补 Round 2「未实测」的硬伤）：至少 2 个跨角色任务，记录「找入口（点击/跳转）→ 理解权限（是否需读说明/是否 403）→ 完成操作（落库且可回看）」：① 支书建一场活动（复用 `click-cost::C1`）；② 纪检确认一条考勤（当前零覆盖）。
- **修 P1 七条**：材料页一名到底、纪检待办带 id 直达、材料页步骤条与控件一致、功能目录路径改准＋守卫、页签计数单一源、建活动命名与只读态、活动详情「下一步」动作行。
- **判据修正**：`CLAUDE.md B-502-1` 的「学习/使用/维护」改准为权威源的「信息/操作/适应学习」，维护成本归 `ENGINEERING_ASSESSMENT §2.4`，不混入用户成本。

### B. 第九轮 9A：全栈数据结构（只诊断＋出方案，不改 schema）

- 产出**权威源 / 派生口径矩阵**：每个业务事实一行（权威表与字段、写口、读口、派生还是存储、跨支部归属、权限门、现有守卫）。
- 产出 **schema 方案**（只出方案、不实施）：Todo `branchId`（v11）、列表分页与真实列索引、JSON 宽表拆分的触发条件；与 P13 / `B-500-4` / 多支部形态裁定同批再议。
- **修 4 条不改 schema 的 P1**：① 种子修复把 `assignments/agenda/isBrand/brandName/members` 移出 seedOwned（禁止回滚治理结果）；② 专班报名/贡献改走工作组主源；③ 活动 ↔ 工作组创建/编辑/归档同事务同步；④ `workgroup_tasks/outputs` 首屏装载，未装载不显示 0。
- **文档对齐**：只改本轮修到的实体字段；`DATA_MODEL` 全量契约缺口（10+ 实体）登记下一轮，不在本批硬塞。

### C. 第九轮 9B：功能与美观（先修「假成功/不可达/无失败态」，再收视觉语法）

- **功能 P1**：通知发布判返回值、上报党委失败态与提交中禁用、可点容器键盘可达、壳层刷新失败复用错误卡、独立业务页首屏加载态（`aria-busy`）。
- **视觉/可访问 P2（选做 8 条）**：标题层级（党委 H1→H2、设置卡头 H2→H3）、删卡片 hover 阴影/上浮、删除动作改 `.btn-danger`、返回按钮可见、`transition-all` 收敛为颜色/透明度、帮助注释统一 `.help-note`、登录错误 `role=alert`＋`aria-invalid`、名册字段级错误。
- **先定交互语法再铺开**：只动 2–3 个共享载体（页签切换过渡、结果就地反馈、列表↔详情层级），不 62 tab 全站加动效；动效 token 单一源 ＋ 至少 1 条守卫。
- **待裁定不代裁**：登录页品牌渐变与 §5.3、首页 hero 党徽与 §4.25、同名页签是否加范围后缀、支书台「反馈与回复」改名。

### D. 不做（本轮明确排除）

- 不删任何「代录 / 兜底 / 监督 / 审批留痕」入口（`D-825`、`REVIEW_QUEUE` B 判据优先于「一个权威处理位」）。
- 不改 schema、不加索引、不拆宽表（只出方案）。
- 不重做 62 tab 视觉，不做全站动效换皮。
- 不重审 R6/R7 已消解项；P3 不照单执行，先重钉行号再并入实施批。

## Impact

- Affected specs：`audit-round2-minimum-three-costs`（本轮续审）、`round5-dirty-audit-and-truth-baseline`、`plan-four-round-audit-program`（第九轮拆为 9A/9B）、`run-round6-7-audits-and-cross-group-hosting`（R6/R7 报告作为输入）。
- Affected code：`docs/src/entries/**`、`docs/src/components/**`、`docs/src/services/member/**`、`docs/src/services/activity/**`、`docs/src/data/{seed-manifest,seed-drift,mock-adapter,data-adapter}.js`、`server/{db,seed-repair}.js`、`server/routes/resources/**`、相关测试与守卫。
- Affected docs：`CLAUDE.md` 乙部（口径改准＋本轮登记）、`DATA_MODEL.md`（仅本轮修到的实体）、`README.md` / `README-server.md`（计数与路径）、`.ctx/**` 台账。

## ADDED Requirements

### Requirement: 三成本口径唯一

第八轮 SHALL 使用「信息成本 / 操作成本 / 适应学习成本」，并以「找入口 → 理解权限 → 完成操作」三段取证。

#### Scenario: 口径对账
- **WHEN** 报告引用「维护成本」
- **THEN** 标为工程维度并指向 `ENGINEERING_ASSESSMENT §2.4`，不计入用户三成本

### Requirement: 旧账先对账再续审

#### Scenario: 每条旧项三态
- **WHEN** 开始第八轮
- **THEN** Round 2 的 36 条逐条标「已消解（附 `文件:行号`）/ 仍存在 / 已裁不做」；已消解项不得重新当新问题

#### Scenario: 编号可追溯
- **WHEN** 发现新问题
- **THEN** 用 `R8-*` 新号，并在报告中写「与旧号的关系」

### Requirement: 真实任务三段实测

#### Scenario: 支书建活动
- **WHEN** 记录实测
- **THEN** 给出点击数/跳转数/是否需读说明/是否 403/落库与回看结果

#### Scenario: 纪检确认考勤
- **WHEN** 记录实测
- **THEN** 同上；并记录「从待办进入是否需要二次定位目标行」

### Requirement: 一个权威处理位 ≠ 删入口

#### Scenario: 拟合并/删除入口
- **WHEN** 判定某入口为重复
- **THEN** 必须先证明它不属于「代录 / 兜底 / 监督 / 审批留痕 / 知情查看」五类正当处理位，否则不得删

### Requirement: 权威源 / 派生口径矩阵

#### Scenario: 每个业务事实一行
- **WHEN** 产出数据轮诊断
- **THEN** 每行给：权威表与字段、写口（函数/路由）、读口、派生还是存储、跨支部归属、权限门、现有守卫

#### Scenario: schema 只出方案
- **WHEN** 发现需要 v11 / 索引 / 拆表
- **THEN** 只写方案与触发条件，不实施；与 P13 / `B-500-4` 同批再议

### Requirement: 种子修复不得回滚运行时治理结果

#### Scenario: 升级首启
- **WHEN** `seed_meta` 触发 seed repair
- **THEN** `assignments / agenda / isBrand / brandName / members` 等业务动作写入的字段不发生回滚；测试断言 repair 前后逐字节不变

### Requirement: 镜像与主源同笔

#### Scenario: 专班报名审核通过
- **WHEN** 成员加入专班
- **THEN** 同时写 `workgroup_members`（主源）与兼容镜像；成员数、考察父键、权限判断均按主源

#### Scenario: 活动归档
- **WHEN** 活动被归档
- **THEN** 对应工作组同事务置 `archived`；历史只读，成员/任务/产出写口拒绝

### Requirement: 失败必须可见、加载必须可感知

#### Scenario: 写口返回空/抛错
- **WHEN** 通知发布或上报党委失败
- **THEN** 不出现成功提示；原位给 `role="alert"` 与重试；提交中禁用防重复

#### Scenario: 首屏数据未到
- **WHEN** 材料 / 个人档案 / 设置页初始化
- **THEN** 容器 `aria-busy="true"` ＋ 最小骨架；完成后切换为 false

## MODIFIED Requirements

### Requirement: 卡片与动效语法

卡片不得用 `hover:shadow-*` / `hover:-translate-y-*` 伪装可点；`transition-all` 收敛为颜色/透明度/位移；动效 token 单一源，遵循 `prefers-reduced-motion`。

### Requirement: 标题与帮助注释

全站 H1 唯一；首页不再出现与顶栏同名的组织名 H2；设置卡头用 H3。帮助注释只用 `.help-note` / `.help-note__link`，不得手写第二种链接风格。

### Requirement: 页签与计数单一源

页签总数由注册表现算；`README.md` / `README-server.md` / `page-sweep` 不再各写一份；沿革移 `.ctx` 日志。

## REMOVED Requirements

无（本轮不删任何制度入口；待裁定项保留原状）。

---

## tasks

# Tasks

- [x] Task 0: 旧账对账（先做，防止重审产生两套编号）
  - [x] SubTask 0.1 建一张对账表：Round 2 的 36 条 ＋ R5-B/C 的 45 条 ＋ R6 的 21 条 P3 ＋ R7 的 23 条 P3 ＋ `B-500-1/2/5/6/7`、`B-502-3/4/6`
  - [x] SubTask 0.2 每条给「当前 HEAD 是否仍存在（`文件:行号`）/ 已裁或待裁 / 归第八或第九轮」；已消解项写证据，不再重开
  - [x] SubTask 0.3 把 `CLAUDE.md B-502-1` 的三成本措辞改准为「信息 / 操作 / 适应学习」，维护成本指向 `ENGINEERING_ASSESSMENT §2.4`

- [x] Task 1: 第八轮真机三段实测（只测 2 个高频任务，不做 62 tab 全量）
  - [x] SubTask 1.1 支书建一场活动：复用 `click-cost::C1`，记录点击/跳转/是否需读说明/是否 403/落库与回看
  - [x] SubTask 1.2 纪检确认一条考勤：从待办进入 → 定位目标行 → 确认 → 回看；记录是否需二次定位、是否带 id
  - [x] SubTask 1.3 产出 `R8-*` 读数表（含「与 Round 2 静态结论的差异」），落 `.ctx/logs/2026-10-AUDIT_R8_THREE_COSTS.md`

- [x] Task 2: 第八轮 P1 修复（7 条，均不改 schema）
  - [x] SubTask 2.1 材料页一名到底：统一可见名为「材料与归档」，清 `材料闭环` 可见文案与 `写纪要` 名实不符
  - [x] SubTask 2.2 纪检待办带 `focusActivityId/recordId` 直达并高亮；未命中才 toast
  - [x] SubTask 2.3 材料页第②步并入①行内（或补真实控件），步骤条与控件一致
  - [x] SubTask 2.4 `function-catalog` 两条导航路径改准 ＋ `catalog-sync` 增断言（usage 页签名 ∈ 角色 capability label 集）
  - [x] SubTask 2.5 页签计数单一源：`page-sweep` 只留当前基线并由注册表现算；README 计数纳入对账，沿革移日志
  - [x] SubTask 2.6 建活动命名统一「写入活动」；`openActivityWriteEntry` 找不到顶栏按钮时直接打开表单；只读下钻不渲染该按钮
  - [x] SubTask 2.7 活动详情标题下加「下一步」动作行（按角色 1 主 2 次），材料入口并入

- [x] Task 3: 第九轮 9A 诊断（只读产出，不改 schema）
  - [x] SubTask 3.1 产出权威源 / 派生口径矩阵：每个业务事实一行（权威表字段 / 写口 / 读口 / 派生或存储 / 跨支部归属 / 权限门 / 现有守卫）
  - [x] SubTask 3.2 产出 schema 方案（不实施）：Todo `branchId` v11、列表分页与真实列索引、JSON 宽表拆分触发条件；写明与 P13 / `B-500-4` / 多支部形态裁定的依赖
  - [x] SubTask 3.3 落 `.ctx/logs/2026-10-AUDIT_R9_DATA_STRUCTURE.md`；含跨层抽查矩阵与「同一事实多处写/读」清单

- [x] Task 4: 9A 数据 P1 修复（4 条，均不改 schema）
  - [x] SubTask 4.1 种子修复语义：`assignments / agenda / isBrand / brandName / members` 移出 seedOwned（`agenda` 拆基底与运行时结果）；补「repair 前后运行时字段不变」测试
  - [x] SubTask 4.2 专班报名审核与代录贡献改走工作组主源（`workgroups.members` / `workgroups.outputs`）；旧镜像只读；服务端加成员不清空历史 contributions
  - [x] SubTask 4.3 活动 ↔ 工作组同步函数：创建 / 编辑 / 归档 / 删除四处同事务同步 `name/status/organizingScope/hostGroupId/recruitmentScope/coordinator`；归档工作组必须 `archived`
  - [x] SubTask 4.4 `workgroup_tasks/outputs` 首屏装载（init 批量或首页按可见组批量）；未装载显示「加载中」而不是 0

- [x] Task 5: 9B 功能 P1（5 条）
  - [x] SubTask 5.1 通知发布判返回值：失败不提示成功，原位 `role="alert"` ＋ 重试
  - [x] SubTask 5.2 上报党委：提交中禁用、`try/catch`、失败保留表单并给可恢复提示
  - [x] SubTask 5.3 可点容器键盘可达：能改 `<a>` 的改 `<a>`；容器补 `role="button" tabindex="0"` ＋ Enter/Space（复用 `list-row.js` 写法）
  - [x] SubTask 5.4 壳层刷新失败复用 `tab-bar` 错误卡，不再只 `console.error`
  - [x] SubTask 5.5 材料 / 个人档案 / 设置首屏加载态：`aria-busy` ＋ 最小骨架

- [x] Task 6: 9B 视觉与可访问 P2（选做 8 条）
  - [x] SubTask 6.1 标题层级：党委页内 H1→H2；设置卡头 H2→H3
  - [x] SubTask 6.2 删卡片 `hover:shadow-*` / `hover:-translate-y-*`
  - [x] SubTask 6.3 删除动作改 `.btn-danger`，编辑改 `.btn-outline`
  - [x] SubTask 6.4 独立页返回按钮改 `.btn-outline` 或 `<a>`
  - [x] SubTask 6.5 `transition-all` 收敛为颜色/透明度/位移（全仓 25 处，分屏改）
  - [x] SubTask 6.6 帮助注释迁移 `.help-note` / `.help-note__link`（本轮迁移其余屏；`party-committee-meeting-entry.js` 剩 9 处登记 `B-503-6`）
  - [x] SubTask 6.7 登录错误 `role="alert"` ＋ `aria-invalid` ＋ 聚焦首错
  - [x] SubTask 6.8 名册新增字段级错误（`aria-invalid` ＋ 聚焦首错），不用全局 toast 代替

- [x] Task 7: 台账、验证与交付
  - [x] SubTask 7.1 文档：`CLAUDE.md` 乙部登记本轮与待裁项；`DATA_MODEL` 只改本轮修到的实体；`README*` 计数/路径改准；执行日志批次 503（Why/What/Verification/Boundaries/sample-diff）
  - [x] SubTask 7.2 待裁定项单列：登录页渐变 vs §5.3、首页 hero 党徽 vs §4.25、同名页签范围后缀、支书台「反馈与回复」改名
  - [x] SubTask 7.3 守卫：新增「写口失败不得提示成功」「可点非原生控件必须键盘可达」「卡片不得 hover 阴影/上浮」至少各 1 条；登记 `test-tier-registry`（预算只降不升）
  - [x] SubTask 7.4 验证：定向测试 → `npm run test:daily` → `SWEEP_SHARD=all`（带 `DISABLE_PASSWORD_CHECK=1` / `DEMO_READONLY=0`）→ 六项文档守卫
  - [x] SubTask 7.5 版本戳 bump ＋ `version-stamp`；中文提交（不 push），体例：批次 503 ＋ Why / What / Verification / Boundaries

# Task Dependencies

- Task 0 必须先做（对账决定 1/2/5/6 的实际条目）
- Task 1 依赖 Task 0 的旧项清单（实测对象取「仍存在」的 P1）
- Task 2 依赖 Task 1 的读数（以真机证据决定保留/合并/改法）
- Task 3 可与 Task 1/2 并行（只读诊断），但 Task 4 依赖 Task 3 的矩阵结论
- Task 5 与 Task 4 可并行（不同文件面）；Task 6 在 Task 5 后（避免同一组件两次改）
- Task 7 最后

---

## checklist

# Checklist

## 口径与对账

- [x] 第八轮全文使用「信息成本 / 操作成本 / 适应学习成本」；「维护成本」只作为工程维度并指向 `ENGINEERING_ASSESSMENT §2.4`
- [x] `CLAUDE.md B-502-1` 的措辞已改准，不再出现「学习/使用/维护」三成本混用
- [x] 旧账对账表覆盖 Round 2（36）＋ R5-B/C（45）＋ R6 P3（21）＋ R7 P3（23）＋ 相关 `B-500/B-502` 项
- [x] 每条旧项有「已消解（附 `文件:行号`）/ 仍存在 / 已裁不做」三态之一；已消解项未被重新当新问题
- [x] 新发现使用 `R8-*` 编号并写明与旧号的关系

## 第八轮实测与修复

- [x] 支书建活动实测给出：点击数 / 跳转数 / 是否需读说明 / 是否 403 / 落库与回看结果
- [x] 纪检确认考勤实测给出：从待办进入是否带 id、是否需要二次定位目标行、确认后是否可回看
- [x] 材料页全站只有一个可见名（「材料与归档」），`材料闭环` 仅存在于历史日志或已删除
- [x] 纪检待办跳转带 `focusActivityId` / `recordId` 并高亮目标行；未命中才 toast
- [x] 材料页步骤条每一步都有对应控件或明确动作，不存在「进行中但零控件」
- [x] `function-catalog` 的导航路径与真实入口一致，`catalog-sync` 新增断言通过
- [x] 页签总数只由注册表现算；`README*` / `page-sweep` 不再各写一份
- [x] 建活动入口统一为「写入活动」；只读下钻不渲染该按钮；找不到顶栏按钮时有直接打开表单的兜底
- [x] 活动详情标题下有「下一步」动作行（按角色 1 主 2 次），材料入口并入

## 数据结构（只诊断＋不改 schema）

- [x] 权威源 / 派生口径矩阵覆盖至少 12 个业务事实，每行含「权威表字段 / 写口 / 读口 / 派生或存储 / 跨支部归属 / 权限门 / 现有守卫」
- [x] schema 方案单列（Todo `branchId`、分页与索引、宽表拆分触发条件），明确「本轮不实施」
- [x] 种子修复不再回滚 `assignments / agenda / isBrand / brandName / members`；有「repair 前后运行时字段逐字节不变」测试
- [x] 专班报名审核通过后，`workgroup_members` 主源可见；代录贡献写 `workgroup_outputs`；旧镜像只读
- [x] 活动创建 / 编辑 / 归档 / 删除四处同事务同步工作组；归档后工作组为 `archived`，成员/任务/产出写口拒绝
- [x] 首页工作组进度在 API 形态下不再恒为「任务 —」；未装载显示「加载中」
- [x] 本轮没有任何迁移/schema 改动；`db-migration` 版本仍为 v10

## 功能与美观

- [x] 通知发布失败时不出现成功提示，原位 `role="alert"` ＋ 重试
- [x] 上报党委提交中禁用；失败保留已填内容并给可恢复提示
- [x] 首页活动行、考勤统计卡、归档条目、「我的处置」卡：键盘 Tab 可达，Enter/Space 等效
- [x] 工作台刷新路径的 tab 异常显示统一错误卡（不再只 `console.error`）
- [x] 材料 / 个人档案 / 设置首屏有 `aria-busy` ＋ 最小骨架
- [x] 党委页内 H1→H2、设置卡头 H2→H3；全站 H1 唯一
- [x] 卡片无 `hover:shadow-*` / `hover:-translate-y-*`
- [x] 删除动作使用 `.btn-danger`；编辑使用 `.btn-outline`；独立页返回按钮可见
- [x] `transition-all` 已按屏收敛为颜色/透明度/位移（`ui-motion-guard::M2` 实测 0 处剩余）
- [x] 帮助注释统一 `.help-note` / `.help-note__link`（未迁移 9 处已列于 `B-503-6`）
- [x] 登录错误 `role="alert"` ＋ `aria-invalid` ＋ 聚焦首错
- [x] 名册新增字段级错误（`aria-invalid` ＋ 聚焦首错）
- [x] 「先定语法再铺开」：只动 2–3 个共享载体，未做 62 tab 全站动效

## 边界与待裁

- [x] 未删除任何「代录 / 兜底 / 监督 / 审批留痕 / 知情查看」入口；每条拟合并项都有五类正当性判定
- [x] 登录页品牌渐变、首页 hero 党徽、同名页签后缀、支书台改名四项单列待裁，未自行改
- [x] 本轮未改 schema / 索引 / 宽表；未重审 R6/R7 已消解项

## 验证与交付

- [x] 新增守卫：写口失败不得提示成功（F9）、可点非原生控件必须键盘可达（F8）、卡片不得 hover 阴影/上浮（M1/M2）（至少各 1 条）
- [x] 新守卫已登记 `test-tier-registry`，预算只降不升（文件 218 / 断言 1409，均写明理由）
- [x] 定向测试全绿
- [x] `npm run test:daily` 全绿（1412 / 1412）
- [x] `SWEEP_SHARD=all`（带 `DISABLE_PASSWORD_CHECK=1` / `DEMO_READONLY=0`）三通道 0 失败（node 1414 · e2e-A 57+1skip · e2e-B 179 · 1079.4s）
- [x] `doc-consistency` / `doc-line-ref` / `link-integrity` / `timestamps-note-guard` / `frontmatter-freshness` / `version-stamp` 全绿（61 / 61）
- [x] 版本戳已 bump（`20261022d`）；执行日志批次 503（Why / What / Verification / Boundaries / sample-diff）已落
- [x] 已提交（不 push），提交信息含 Why / What / Verification / Boundaries
