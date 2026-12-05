# UI 一致性全站审查 · 汇总（2026-12-05 · 批次 703）

> 口径：46 个注册页签 ＋ 25 个独立 HTML 页（17 根页 ＋ 8 工作台），五路独立 lens；每条发现带 `file:line`。
> 分类：一致 / 不一致 / 规则冲突 / 无规则可依；“不一致”本批修，“冲突 / 无规则”只报告待裁。

## 一、覆盖与计数

| lens | 覆盖 | 一致 | 不一致 | 冲突 | 无规则 | P0 | P1 |
|---|---|---|---|---|---|---|---|
| A 版式 / 密度 / 首屏 | 46 页签 + 8 工作台 | 18 | 5 | 4 | 3 | 0 | 3 |
| B 组件 / 表单 / 交互 | 46 页签 + 25 HTML + 30 入口 | 12 | 14 | 2 组 | 3 | 0 | 8 |
| C 颜色 / 字号 / 间距 / 动效 | 391 js/css + 17 HTML | 6 | 18 | 6 | 4 | 0 | 9 |
| D 无障碍 / 键盘 / 命中区 | 46 页签 + 25 HTML + 387 文件 | 6 类 | 3 类 / 79 处 | 4 | 2 | 0 | 11 |
| E 规则 / 判例完备性 | 28 文件（规则 + 守卫 + 实现） | 4 | 5 | 3 | 5 | 0 | 7 |
| **合计** | 71 个界面 | **46** | **45** | **19** | **17** | **0** | **38** |

> 计数按各 lens 条目计；逐 lens 原文：`.ctx/evidence/2026-12-05/ui-consistency/lens-a.md`、`.ctx/evidence/2026-12-05/ui-consistency/lens-b.md`、`.ctx/evidence/2026-12-05/ui-consistency/lens-c.md`、`.ctx/evidence/2026-12-05/ui-consistency/lens-d.md`、`.ctx/evidence/2026-12-05/ui-consistency/lens-e.md`。无 P0（无打不开、数据错、死入口、未登记超限）。

## 二、P1 清单（38 条，按主题合并）

### 2.1 结构 / 行为（本批修）

- 支书概况 section 嵌套 / 卡中卡：`secretary/overview-tab.js:150`、`work-overview-secretary.js:142,149`；知情查看 `overview-tab.js:81` 注入信息流 section（`:119`）→ SD-313 / `a11y-tree`。
- 下位行“点标题可到相关对象”但 `rowType:'display'` 不可点：`work-overview-secretary.js:51` vs `:39-45`。
- 支书“逾期”筛选滚动目标缺失：`work-overview.js:741` 找 `data-wo-layer="actions"`，支书分支无此标记。
- 裸 `#` 锚点：`work-overview-secretary.js:23` 在 `<base href="../">` 下离开工作台。
- 卡头第二出口：`work-overview-secretary.js:121/144`、`work-overview-role-info.js:152`、`leader/overview-tab.js:31-34` 手写 H3；守卫正则 `style-ratchet-guard.test.mjs:3633` 只认 `<h3 class=`。
- 新文件零守卫：`work-overview-layers.test.mjs:24-28`、`page-navigation-url.test.mjs` 只读 `work-overview.js`。
- 基线 / IA 过期：`style-baseline.mjs:921-980` 五台 reason 写旧骨架；`PRODUCT_IA.md:92-127` 仍写支书 7 块 / 两独立卡；`leader` 提案卡未计入基线。

### 2.2 组件 / 表单 / 交互

- `org/inspection-tab.js:166` 可点 `tr` 无 Enter/Space；`:169/171/197` 手拼徽章；`:80-81` 调色板状态字；`:87` 手写 soft 三件套；`:372` 裸 textarea 无标签。
- `taskforce-tab-review.js:117/133` 输入无 label；`:118/134` 按钮写 `text-[12px] px-3 py-2`。
- `party-committee/branches-tab.js:346` 手写空态；`:305-306` 裸 input；`:299/344` 按钮尺寸工具类。
- 18 处手写卡头（`activity-entry-taskforce.js:205/213/220`、`activity-materials-entry.js:145/165/179`、`activity-entry.js:481/494/500`、`branch-config-entry.js:82/102` 等）。
- 4 组校验未登记：`party-committee/content-tab.js:391-394/588-591`、`org/member-flow-tab.js:397-399`、`leader/write-tab.js:1154`。
- 8 处输入无标签：`secretary/workforce-panel.js:79-80`、`settings-entry-policy.js:510/548/556`、`leader/attendance-tab.js:153-154` 等。

### 2.3 颜色 / 字号 / 间距 / 暗色

- `.status-badge` 用 `color-mix` 派生底色/边框/字色且无暗色：`styles.css:3704-3729`；popover 写死 `#fff`：`:3764`。
- 卡片挂调色板底色：`leader/members-tab.js:332`、`org/roster-tab.js:268`、`org/talent-tab.js:358`。
- `text-orange-700` / `bg-orange-100` 状态：`disc/attendance-tab.js:1432/1443/1452`、`leader/attendance-tab.js:276`（全站 19 处）。
- 必填星号 `text-red-600`（全站 84 处）。
- 自造浅底块：`leader/review-tab.js:222/228`；`work-overview-role-info.js` / `work-overview-secretary.js` 的 `text-[12px]` 16 处。
- 行内 `box-shadow` 环 + `color-mix`：`visitor/projects-tab.js:448`；`styles.css:4419/4424/5397`。

### 2.4 无障碍

- 匿名 section：`help.html:310/667/777/1902`、`help-catalog.js:88`、`org-setup-wizard.js:308`。
- 跨文件 section 嵌套：`org/taskforce-tab-blocks.js:81` → `taskforce-tab-drawer.js:127`；`workgroup-member-editor.js:75/94`。
- 无标签 textarea：`issue-detail.js:121`、`disc/inspection-tab.js:614`、`thought-report-entry.js:175/186`、`issue-dispatch-view.js:296/373/461`。
- 命中区证据只用 2026-10-31 旧快照（`touch-target-audit.mjs`），新增控件无回归口径。

### 2.5 规则 / 判例

- “信息流 / 任务流 / 下位督办 / 导航胶囊”无 SD 条文。
- 双栏 `2fr+1fr` 与 DS_02 G-4 禁自定列数冲突，且 `ui-first-screen-order:107` 强制另一套双栏。
- 空态两套口径（DS_03 C6 ≤30 字 vs DS_06 最近 3 条 + 1 动作）。
- H1 三套口径（DS_03:1091 / AUDIT_CANON:23 / UI_REVIEW_CHECKLIST:32）。
- D-935 被误引为设计裁定（DS_03:598、DS_06:89/102）。
- `filter-row::S15` 只读 2026-11-01 旧证据（`filter-row.test.mjs:462-463`）。
- `UI_REVIEW_CHECKLIST` 漏项：信息流 / 下位督办 / 双栏 / 只读派生 / 空态三件。

## 三、待裁冲突（12 条，已在 REVIEW_QUEUE 建 B-703-n）

| ID | 问题 | 选项（推荐在前） | 影响 |
|---|---|---|---|
| B-703-1 | 任务流＋信息流 vs 三区总览 / 执行层仪表盘母本 | ① 保留新形态改母本；② 回滚按母本 | 六台版式 + DS 正文 |
| B-703-2 | 双栏 2/3＋1/3 vs DS_02 G-4 | ① 登记双栏例外；② 统一栅格类；③ 退回单栏 | 所有双栏页 |
| B-703-3 | 同口径指标同屏两次 | ① 信息流去计数；② 保留并登记；③ 只留结论带 | 六台信息流 |
| B-703-4 | 同一批活动三处（任务流/信息流/日历卡） | ① 任务流只放可执行；② 保留并登记 | 活动列表密度 |
| B-703-5 | `text-[12px]` vs `text-xs` 与 Q6 棘轮 | ① 一律 text-xs 调基线；② 保留并放宽 Q6；③ 仅说明句例外 | 字号与守卫 |
| B-703-6 | 纯计数 neutral-600 vs 800 | ① 改回 800 同步守卫；② 保留 600 改 DS | 指标 / 条线表 |
| B-703-7 | “待…”徽章 info vs warning | ① 指标口径 info；② 状态用途 warning | 徽章语义 |
| B-703-8 | 内嵌标题 600 vs 700 | ① 统一 600；② 统一 700 | 卡头字重 |
| B-703-9 | 非 `.card` 浅底块 amber-50 是否允许 | ① 允许写边界；② 改中性底 / hairline | 批注块 |
| B-703-10 | SD-502 指针错配、SD-314 与 SD-511 矛盾 | ① 修正文本；② 保留登记 | 规则可信度 |
| B-703-11 | 下位待办粒度 | ① 聚合计数＋入口；② 逐条前 3 标“共 N” | 督办深度/隐私 |
| B-703-12 | 信息流 / 任务流命名 | ① 六台统一；② 角色化命名 | 术语一致性 |

## 四、无规则可依（17 条，建议新增/改写）

1. 工作概况「任务流 / 信息流」版式（DS_06 或 DS_03 §12.15 新 SD）。
2. 下位督办只读清单（粒度、可点、上限）。
3. 导航胶囊（`<a>`、非按钮、hover、44 热区）。
4. 双栏主从比例（与 G-4 收口）。
5. 信息流条数 / 时间窗 / 顺序常量化。
6. `extraSections` 注入主卡后的标题降级与禁卡中卡。
7. 信息流数据边界（只放知情事实）。
8. 只读文案派生（H40.3-3 升 SD）。
9. 角色卡命名单一源（`constants.js`）。
10. 空态页“3 条 + 1 动作”与卡级空态的合并口径。
11. 帮助页静态内容表语义（scope/caption）。
12. 非模态抽屉焦点模型。
13. `status-badge` 混合体（徽标 + 下拉触发器）。
14. 数据色注入（`--sb-color`）约束。
15. 看板 / 胶囊载体判据。
16. 顶层块计数是否含页头 / 选择器。
17. 去向条 / 单链接是否计块。

## 五、验证读数

- 审查方式：五路 Explore 只读并行；静态全量扫描 387 文件 + 46 页签对照 + 24 文件逐行核读。
- 测试数据：`cleanup --db data.review.db --test-residue --apply` 删除 **56 行**（activities 3 / tasks 27 / workgroups 3 / notices 3 / attendances 19 / attendance_rosters 1）；`--verify` 0 行；activities 45→42、notices 12→9、users 51 不变。
- `test-isolation-guard`：5/5（含新增 I5 清理 + 种子不动 + `--verify` 机检）。
- 备份：`server/backups/pre-703/data.db`（schema v19，users 51，sha256 78c5ec822805…）。

## 六、未覆盖

- 真机暗色对比度、390 命中区重采、焦点环视觉未在本轮实测（静态映射与旧快照核对）。
- 38 个页签未逐行读完 render 函数（共享渲染器 + 全量 grep 核对）。
- 服务端校验 / 业务层不在 UI 规则范围。
