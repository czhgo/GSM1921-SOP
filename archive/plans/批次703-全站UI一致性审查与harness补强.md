# 批次 703 计划：全站 UI 一致性审查、明确违规修复与 harness 补强

> 支书本轮口径（AskUserQuestion 已答）：
> - 审查范围：**全站逐面审**（46 页签 ＋ 全部独立页）。
> - 母本与 701/702 新形态冲突：**逐条列出待裁**，AI 不自行择一。
> - 执行边界：**报告 ＋ 修复全部“不一致”**（“规则冲突 / 无规则”只报告，待裁后再改）。
> - 报告落点：`.ctx/evidence/2026-12-05/` ＋ 对话摘要，不新增顶层文档。
> - 守卫盲区：**同批补高价值机检**；其余登记后续。
> - 测试数据：**自动清理 ＋ 收尾门禁**；先清当前残留。

---

## 一、Summary

本批做三件事，分两条同批次 commit（跨层、可独立回滚，符合 `H20.6 ②`）：

1. **703（harness 层）**：完成全站 UI 一致性审查取证；建立“测试数据结束必清”的自动机制与收尾门禁；清掉 review 库现有测试残留。
2. **703 续（UI 层）**：修复审查中“规则明确、实现偏离”的全部不一致；补高价值守卫；同步台账 / IA / 基线理由。

“规则冲突”与“无规则可依”只出清单、给选项与影响，**不改 UI、不改母本**，等支书逐条裁定。

---

## 二、Current State Analysis（已取证，均为只读）

### 2.1 四路独立 lens 的初步读数（全站审查会在执行时扩展到 46 页签）

| lens | 覆盖 | 一致 | 不一致 | 冲突 | 无规则 |
|---|---|---|---|---|---|
| A 工作概况 / 页签密度 | 六台 overview + 基线 + 文案 | 6 | 16 | 4 | 7 |
| B 组件单一源 / 表单 | 6 个近期文件 + 组件守卫 | 12 | 16 | 6 | 6 |
| C 颜色 / 字号 / 间距 / 动效 | 5 个近期文件 + DS_01/02/03/04 | 11 | 10 | 4 | 4 |
| D 规则 / 判例完备性 | 规则母本 + 守卫 + 新形态 | 6 | 8 | 8 | 7 |

> 这些是“近期改动面”的读数，不是全站最终数；执行时按 §三 A 扩展并合并去重，报告必须给最终的四类计数。

### 2.2 已复核的 P0 / P1 事实（执行时先修）

- **section 嵌套 / 卡中卡**：`secretary/overview-tab.js:150` 的周期归档是完整 `<section class="card">`，被 `work-overview-secretary.js:149` 注入任务流 `<section id="wo-actions">`；知情查看 `<section id="secretary-insight-card">`（`overview-tab.js:81`）被注入信息流 `<section>`（`work-overview-secretary.js:119` 内）。真机守卫 `a11y-tree.test.mjs:536-584` 会判红，但它登记在 precommit，批次收尾没跑。
- **文案承诺与行为不符**：`work-overview-secretary.js:51` 写“点标题可到相关对象”，`:39-45` 的行是 `rowType: 'display'`，不可点、无 href。
- **支书筛选滚动失效**：`work-overview.js:741` 找 `[data-wo-layer="actions"]`，支书分支没有该标记（只有 `id="wo-actions"`）。
- **裸 `#` 锚点**：`work-overview-secretary.js:23` 的 `href="#wo-sub-*"` 在 `<base href="../">` 下会解析到 `docs/#...`；同页既有锚点已走 `docAnchorHref`（`work-overview.js:184`）。
- **卡头第二出口**：`work-overview-secretary.js:121/144`、`work-overview-role-info.js:152` 手写 `<h3>`；`card-consistency-guard::②` 的正则只匹配 `<h3 class=`（`style-ratchet-guard.test.mjs:3633`），属性顺序一变即绕过。
- **新文件零守卫**：`work-overview-layers.test.mjs:24-28`、`page-navigation-url.test.mjs` 只读 `work-overview.js`，不读 `work-overview-secretary.js` / `work-overview-role-info.js`。
- **基线 / IA 过期**：`style-baseline.mjs:921-980` 五台 reason 仍写旧骨架；`PRODUCT_IA.md:92-127` 仍写支书 7 块 / 两独立卡；`leader/overview-tab.js:145-155` 的提案卡未计入基线。
- **测试残留**：`data.review.db` 实测 56 行——activities 3（`act-d7085957` / `act-ba92499c` / `act-737f5ba0`，标题“诊断测试活动 12-03…”）、tasks 27、workgroups 3、notices 3、attendances 19、attendance_rosters 1；`cleanup --test-residue` 干跑命中 0（匹配规则只覆盖 b31 / 走查前缀，且删除表缺 `attendance_rosters`）。
- **写库自动化现状**：`click-cost` 走 devLogin（mock，不落库）；`form-loop / page-sweep / agenda-flow` 均自托管临时库；真正写 review 库的是一次性走查脚本，既不在 test 也不在 scripts，不受 `test-isolation-guard` 约束（`test-isolation-guard.test.mjs:26-31`）。

### 2.3 待裁冲突（只报告，不改）

- 新形态“任务流＋信息流” vs 母本“三区总览 / 执行层仪表盘”（`DESIGN_SYSTEM.md:72-73`、`DS_03_COMPONENTS.md:474,510`）。
- 双栏 `2fr + 1fr` vs `DS_02 §3.4 G-4`“页面不得自定列数”（`DS_02_TYPE_AND_SIZE.md:284`）。
- 同口径指标同屏两次（下位胶囊 vs 分组头；结论带 vs 信息流；条线缺口 vs 信息流）。
- 同一批活动两处（任务流“看详情”＋信息流＋页内日历卡）。
- `text-[12px]` vs `text-xs`（DS_02 §3.2 与 Q6 棘轮只计 `text-xs`）。
- 纯计数 `--neutral-600` vs DS_01 §2.10 的 `--neutral-800`。
- “待…”徽章 `info` vs `warning`。
- 内嵌标题 600 vs DS_03 §4.3 的 700（`page-frame.js:56` 自身也是 600）。
- 非 `.card` 浅底块（`amber-50` / `border-amber-100`）是否允许。
- 规则文本错误：SD-502 → CASE-015 指针错配；SD-314 与 SD-511 的 datalist 表述自相矛盾。

---

## 三、Proposed Changes

### A. 全站审查执行（703）

**A1. 审查面清单（执行时落 evidence）**

- 46 个注册页签：`server/scripts/audit/catalog.mjs`（键集合 ≡ `TAB_BLOCK_BASELINE`）。
- 独立页：`docs/*.html` 18 个 ＋ `docs/workspace/*.html` 8 个（`Glob` 实读，不写死）。
- 每面记录：页面 / 角色 / 首屏主对象 / 块数 / 控件数 / 结论。

**A2. 五个独立 lens（互不读取对方报告）**

| lens | 只审什么 | 主规则源 |
|---|---|---|
| L1 版式 / 密度 / 首屏 | 块数、首屏顺序、主对象、折叠、双栏、表格宽 | `DS_06`、`DS_05 §10.5`、`SD-509/510/512`、`TAB_BLOCK_BASELINE` |
| L2 组件 / 表单 / 交互 | list-row、badge、empty-state、forms、modal、按钮族、嵌套可点 | `DS_03`、`H31`、`component-ratchet`、`form-loop` |
| L3 颜色 / 字号 / 间距 / 动效 | token、hex、状态色、字号档、间距五档、圆角、动效、暗色 | `DS_01/02/04`、`color/style-ratchet` |
| L4 无障碍 / 键盘 / 命中区 | section、可访问名、Tab/Enter、焦点、44 热区、表格语义 | `DS_03 §12.15`、`DS_04 §6.3`、`a11y-tree`、`touch-target` |
| L5 规则 / 判例完备性 | 是否存在规则、是否互相冲突、守卫是否覆盖、判例是否过期 | `DESIGN_SYSTEM`、`DS_01–06`、`CASES.md`、`UI_REVIEW_CHECKLIST`、守卫源件 |

**A3. 分类口径（执行时严格按此判）**

- **一致**：有规则且实现符合。
- **不一致**：有明确规则，实现偏离，且修复不涉及产品取向（本批修）。
- **规则冲突**：两条规则 / 母本与已批准形态正面相撞（只报告 + 待裁选项）。
- **无规则可依**：DS / SD / CASE / 守卫均无落点（只报告 + 建议新增编号）。
- 每条必须 `file:line`；无证据不入报告。报告含覆盖范围 / 未覆盖范围 / 证据条数。

**A4. 产出**

- `.ctx/evidence/2026-12-05/ui-consistency/summary.md`：四类总表、P0/P1/P2、待裁清单、覆盖读数。
- 同目录 `lens-a.md … lens-e.md`：每 lens 原始证据与分类。
- 对话摘要：只给最终计数、P0/P1、待裁表；不贴长清单。
- 待裁项写入 `.ctx/REVIEW_QUEUE.md`（`B-703-n`，含证据与推荐选项），不写 CLAUDE 丙部（超过 4 条）。

### B. 测试数据“结束必清”机制（703）

**B1. 先清当前残留（精确、不误删）**

1. `node server/scripts/backup.mjs --out server/backups/pre-703 --db data.review.db`（与 `test-full-safe.mjs:42-49` 同法）。
2. 只删已证实的 3 场及派生行：`activities` / `tasks` / `workgroups` / `workgroup_members` / `notices` / `attendances` / `attendance_rosters`；按 `activityId` / `targetId` / `sourceId` 反查，单事务；删后复核 `activities 45→42`、`notices 12→9`、`users 51` 不变。
3. 不删 sessions、不删演示种子（`act-\d+` / `tf-\d{3}` / 51 人 / `seed_meta.mode=demo`）。

**B2. 扩展 `server/scripts/cleanup.mjs`**

- 活动规则增第 4 条：`id GLOB 'act-[0-9a-f]*'` **且**标题以 `诊断测试活动` / `[HARNESS]` 开头（双条件）。
- 删除清单补齐：`attendance_rosters`、`inspections`、`assignments`、`activity_reviews`、`signups`、`agenda_votes`、`archive_records`、`file_space_records`、`image_records`、`act_sub_records`（`__root__` 聚合键）；能复用 `deleteActivityCascade` 语义就复用，不手写第二套。
- 新增 `--verify`：只读检测，命中即退出码 1；`--test-residue` 干跑 0 命中仍返 0 的行为不再当门禁。
- `test:clean` 支持 `--db` 透传；默认提示两库（主库 / review 库）。

**B3. 创建即可清理的标记与清单**

- 新增 `server/test/harness-markers.mjs`：`HARNESS_TITLE_PREFIX = '[HARNESS]'`、`harnessTitle(subject)`；要求一切写业务数据的 harness 标题用它，并在 `description` 写同标记。
- 新增 `server/scripts/harness-run.mjs -- <command>`：启动前取 `activities / notices / taskforces` 的 id 基线 → 跑命令 → `finally` 按“新增 id ∩ 标记 ∩ 本次时间窗 ∩ 测试账号”删除 → `cleanup --verify`；任一条件不满足只报告不删。
- 一次性走查脚本统一经该包装器执行；脚本本体不得直连 `:3000` 写业务数据。

**B4. 收尾门禁与规则登记**

- `server/scripts/run-precommit.mjs`：测试后追加 `cleanup --db data.review.db --test-residue --verify`，有残留判红；批次收尾同样执行一次。
- `CLAUDE.md H25` 增一条：写业务数据的测试 / harness 必须 `finally` 清理；批次收尾跑 `cleanup --verify`；残留即红。
- `content/05_ai_coding/TEST_AND_VERIFICATION.md` 增方法节与判例；`GUARD_INVENTORY.md` 登记。
- 扩展 `test-isolation-guard.test.mjs`：新增“写 `:3000` 的脚本必须经 `harness-run` 或带 marker”静态判据 + 反例自证（并入现有守卫，不新起文件，`D-910`）。

### C. 明确违规修复（703 续，只修“不一致”）

**P0（行为 / 守卫 / 结构）**

1. 支书 slot 去 `section` / 去卡中卡：`_periodicReviewSectionHtml` 改为无 `section`、无 `.card` 的分区片段（`div` + H4 + 列表）；`secretary-insight-card` 改为 `div`，标题降为 H4；`_mountPeriodicReview` / `_mountInsightCard` 查询路径同步。
2. 支书筛选滚动：任务流卡补 `data-wo-layer="actions"`（或 `_scrollToLayer` 角色分支），保证“逾期”筛选后定位。
3. 下位行可点承诺：`_subordinateRows` 在 `item.actionData.scope/sourceId` 可解析时用 `rowType: 'nav'` ＋ `objectDetailHref`；否则保持 display 并把导语改为“只读展示”，不再承诺可点。
4. 锚点归一：`#wo-sub-*` 一律 `docAnchorHref`。
5. 基线 / IA 同步：更新 `TAB_BLOCK_BASELINE` 五台 reason（任务流＋信息流＋页内卡的真实构成）；更新 `PRODUCT_IA.md` 六台块数与卡片清单；`leader` 提案卡计入基线或写进 reason。

**P1（组件 / 表单 / 可访问性）**

6. 三处手写卡头改 `renderCardHeader`（`titleId` 保留 `wo-task-title` / `wo-info-title`）；`leader/overview-tab.js:31-34` 提案卡同步。
7. 只读文案派生：卡头 meta 的“只读”改由 `readonlyMeta('insight', AuthStore.getCurrentUser())` 产出（`docs/src/core/domain/view-capability.js:41`），保留“督办 / 速览”政策词。
8. `taskforce-tab-review.js`：`textInput` 补 `ariaLabel`；按钮改用按钮族类，去掉 `text-[12px] px-3 py-2`。
9. `org/inspection-tab.js`：手拼徽章改 `badgeHtml`；状态文字改 `--status-*-text` / `--neutral-*`；可点 `<tr>` 补 Enter / Space；卡头 CTA 改 `.btn-accent-soft`；动态 `textarea` 补 `aria-label`。
10. `party-committee/branches-tab.js`：空态改 `emptyStateHtml`；新建支部输入改 `textInput`；行内按钮去掉尺寸工具类。
11. `work-overview.js:208` 的 `btn-outline text-accent` 改 `.btn-accent-soft`（DS_03 §12.2）。
12. 同页 meta 字号统一：附注 / 说明句用 12px 档；不再出现 12/13/14 三档混用（按 DS_02 §3.2 选择携行高档位类）。
13. 清死代码：`prop/overview-tab.js` / `disc/overview-tab.js` 中已无对应文本的“卡点/在办/条线缺口”DOM 补丁（`R2-30` 同族）；同步更新五个 overview-tab 文件头注释。
14. 去重 `_activityRows`：抽到 `work-overview-role-info.js` 单一实现，入参 `{ windowDays | limit }`；修正 `work-overview-secretary.js:70-78` 的 UTC 回退（改本地日期加减，避免“近 7 天”变 8 天）。

**P2（台账 / 守卫）**

15. `DS_03` / `DS_02` / `DS_06` 的旧描述与规则冲突留给 §D 待裁，不在本批改写。
16. `DESIGN_SYSTEM.md` 原则 10③、`DS_03:392/474/510` 的新旧形态冲突：只登记，不改。

### D. 待裁清单（报告，含选项 / 推荐 / 影响）

每条落 `REVIEW_QUEUE B-703-n`，对话内给表。至少包含：

| ID | 问题 | 选项（推荐在前） | 影响 |
|---|---|---|---|
| B-703-1 | 任务流＋信息流 vs 三区总览 / 执行层仪表盘母本 | ① 保留新形态，改写母本并回链 D-955；② 回滚新形态按母本做 | 工作概况六台版式与 DS 正文 |
| B-703-2 | 双栏 2/3＋1/3 vs DS_02 G-4 禁自定列数 | ① 允许工作台主从双栏并登记例外；② 收敛到统一栅格类；③ 退回单栏 | 所有双栏页 |
| B-703-3 | 同口径指标同屏两次 | ① 信息流只放知情事实、去计数；② 保留双呈现并登记判例；③ 只保留结论带 | 六台信息流内容 |
| B-703-4 | 同一批活动两处（任务流 / 信息流 / 日历卡） | ① 任务流只放可执行项，信息流放知情；② 保留并登记 | 活动列表密度 |
| B-703-5 | `text-[12px]` vs `text-xs` 与 Q6 棘轮 | ① 一律 `text-xs` 并调整 Q6 基线；② 保留 `text-[12px]` 并放宽 Q6；③ 只允许说明句例外 | 字号一致性与守卫 |
| B-703-6 | 纯计数 `neutral-600` vs `neutral-800` | ① 改回 `neutral-800` 并同步守卫；② 保留 `neutral-600` 并改 DS | 指标 / 条线表颜色 |
| B-703-7 | “待…”徽章 `info` vs `warning` | ① 按 D-832 指标口径用 info；② 按状态用途用 warning | 徽章语义 |
| B-703-8 | 内嵌标题 600 vs 700 | ① 统一 600（跟 `renderCardHeader`）；② 统一 700（改 DS + 组件） | 卡头字重 |
| B-703-9 | 非 `.card` 浅底块 `amber-50` 是否允许 | ① 允许并写边界；② 改中性底 / hairline | 批注块视觉 |
| B-703-10 | SD-502 判例指针错配、SD-314 与 SD-511 矛盾 | ① 修正规则文本；② 保留并登记 | 规则可信度 |
| B-703-11 | 下位待办粒度：逐条标题 vs 聚合计数 | ① 只显示聚合计数＋入口；② 保留逐条（前 3）并标“共 N” | 督办深度与隐私 |
| B-703-12 | 信息流 / 任务流术语与卡头命名 | ① 六台统一“任务流 / 信息流”；② 各台保留角色化命名 | 术语一致性 |

### E. 高价值守卫补强（703 续）

- **卡头属性顺序**：`style-ratchet-guard` 的 `card-consistency::②` 改 `/<h3\b[^>]*class="([^"]*)"/g`，覆盖任意属性顺序；加反例自证。
- **新文件覆盖**：`work-overview-layers.test.mjs` 增读 `work-overview-secretary.js` / `work-overview-role-info.js` 的骨架断言（任务流 / 信息流 / 下位条 / 角色信息流），不复制 10 条。
- **锚点守卫**：`page-navigation-url.test.mjs` 扫描新增 overview 文件，禁裸 `href="#`（白名单仅 `docAnchorHref` 包装）。
- **只读派生**：`frontend-foundations-guard` 的 F12 扩到 overview 卡头，禁无 `readonlyMeta` 的字面“只读”。
- **section 嵌套**：`a11y-tree` 的 A10 页面清单加入六台 overview（当前只有支书台），防止只读一行就回潮。
- **测试数据**：`test-isolation-guard` 增 harness 标记 / 包装器判据；`cleanup --verify` 作为收尾门禁。
- 每条新判据必须有反例自证；不新起守卫文件（`D-910`）。

---

## 四、Assumptions & Decisions

1. 全站审查以“维度 lens”分工，不以“页面分组”分工；同一维度口径统一，避免同一页被不同标准判两次。
2. “不一致”修复不改变产品取向；遇到需要取舍（重复呈现、双栏比例、字号档、颜色档、规则文本）一律进 §D 待裁，不自行择一（`H10.6`）。
3. 测试数据清理只删“可证明是测试创建”的行：标记 / 基线差集 / 时间窗 / 测试账号四闸同时满足；演示种子硬隔离。
4. 本批不 bump `?v=`（发版时统一）；真机复看需硬刷新或换源，报告注明。
5. 两条 commit：`703`（审查报告＋测试数据机制＋残留清理）、`703 续`（UI 修复＋守卫补强）；不 push（`D-935`）。
6. 若 UI 修复文件数超过 60，先停手问支书，不硬拆第三条批次。

---

## 五、Verification

### 审查（703）

```powershell
cd server
npm run service:ensure
node scripts/audit-tabs.mjs --all          # P0 / P1 = 0
npm run test:daily
```

- 报告核对：46 页签 + 26 个独立页全覆盖；每 lens 有覆盖 / 未覆盖 / 证据条数；四类计数与 evidence 文件一致；无 `file:line` 的发现不入报告。

### 测试数据（703）

```powershell
cd server
node scripts/backup.mjs --out backups/pre-703 --db data.review.db
node scripts/cleanup.mjs --db data.review.db --test-residue --apply
node scripts/cleanup.mjs --db data.review.db --test-residue --verify   # 退出码 0
```

- 读数：activities 45→42、notices 12→9、tasks 27→0、attendance_rosters 1→0、users 51 不变；`verify` 0 残留。
- 门禁演示：人为插入一条 `[HARNESS]` 记录 → `--verify` 判红 → 清理后绿。

### UI 修复（703 续）

```powershell
cd server
node --test test/work-overview-layers.test.mjs test/a11y-tree.test.mjs test/copy-screen-guard.test.mjs `
  test/component-ratchet-guard.test.mjs test/color-ratchet-guard.test.mjs test/style-ratchet-guard.test.mjs `
  test/module-load.test.mjs test/workbench-revision-contract.test.mjs test/page-navigation-url.test.mjs `
  test/form-loop-sweep.test.mjs test/test-isolation-guard.test.mjs
npm run test:changed -- --since HEAD
npm run test:daily
```

- 真机（Playwright / Trae 内置浏览器）：六台 overview 1440 / 390；section 嵌套 0；下位行可点/不可点与文案一致；逾期筛选滚动到位；无 console error。
- `audit-tabs --all` P0/P1=0；`test:guards` 相关子集全绿。
- 收尾 `node server/scripts/check-batch-commits.mjs --limit 1` 违规 0。

---

## 六、Out of Scope

- 不修任何“规则冲突 / 无规则”项；不自行改写 DS / SD / CASE 正文（待裁后另批）。
- 不新增产品功能；不改权限 / 数据模型 / 服务端写口。
- 不 bump 版本戳；不 push；不跑 `test:full`（发布前再做）。
