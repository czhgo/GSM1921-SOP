---
title: "Active Context — 当前判断入口"
type: active_context
role: "[AI]"
layer: active
last_updated: "2026-12-01"
last_verified: "2026-11-30"
latest_decision: "D-945"
budget: "≤300 行 / ≤30KB"
source: [CLAUDE.md, .ctx/SNAPSHOT.md, .ctx/ENGINEERING_ASSESSMENT.md, .ctx/ACTIVE_RULINGS.md, .ctx/logs/2026-11-DECISION_LOG.md]
status: active
---

# Active Context — 当前判断入口

> **这是 active context，不是仓库。** 每次会话只读本文件 ＋ `CLAUDE.md`；其余 `.ctx` 文件按需读取。
> **`.ctx` 是仓库**：保存全量裁定、证据、日志、机器元数据。规则 / 判例 / 方法正文在 `content/01–05`；本文件只做当前投影。
> **预算**：≤300 行 / ≤30KB。超预算时把细节降级到参考文件并留指针，不得继续堆。
> **冲突顺序**：当月 `DECISION_LOG` ＞ 本文件 ＞ `content` 权威 ＞ `SNAPSHOT` ＞ `ENGINEERING_ASSESSMENT` ＞ `logs` / `evidence`。

## §1 系统现状（只读这一屏）

- **形态**：原生 ESM 多页应用 ＋ Node/Express ＋ better-sqlite3；页面 26 个（18 根 ＋ 8 工作台/只读视图）；工作台 7 个；党委台 4 页签。source：`.ctx/SNAPSHOT.md`。
- **URL**：无后缀已落地（`D-867`）；旧 `.html` 保持 200；站内锚点只经 `pageHref()`。
- **数据**：业务表 50 张；SQLite 宽表 `id + data(JSON)`；schema **v19**。source：`server/data/domain-contract.mjs`。
- **权限**：写入口矩阵 **163 条**（156 enforced / 5 self-service / 2 public / **0 known-risk**）；守卫断言运行期写路由 ≡ 矩阵。source：`server/security/write-policy-matrix.mjs`。
- **六维（`D-918` 重评＋`D-945` 校准）**：业务 **78** / 安全 **80** / 体验 **75** / 测试 **70** / 架构 **72** / 部署 **70**；只作诊断，不单独阻断合并（`D-894`）。
- **审计**：46 页签 **P0 0 / P1 0 / P2 0 / exception 44**（**2026-11-29 全站复跑 224.7s**，维度 F/D/C/E/M 全跑；source：`.ctx/evidence/2026-11-29/tab-audit/summary.md`）；**无 P0/P1/P2 缺陷**；余项＝真人签收（外部门）＋ **14 个超 4 块页签**（均登记理由，`TAB_BLOCK_BASELINE`）。D2 处置 46/46（**11 条规则 pass ＋ 35 条 `countSkip`**；2026-11-30 D 维全站复跑 150.6s，P0/P1/P2 0；source：`.ctx/evidence/2026-11-30/tab-audit/summary.md`）、C2 pass 37 / destructive 例外。
- **测试（四层）**：daily **32 文件 / 267 断言**；guards **81 文件 / 915 断言**（静态 `test()` 调用点口径，与 `test-tier-guard::T4` 同源）；`npm run probe:stage` 6 步断点探针。source：`server/test-tier-registry.mjs`。**guards 当前 0 红**（批次 641 清完 `B-639-2` 的 5 红）。
- **换轨**：`preflight-cutover --strict` exit 0；契约 50 表；生产只走个人密码（`D-882`）。source：`deploy/CUTOVER_RUNBOOK.md`。
- **分支 / CI**：当前在 `main`（已合并 `release/2026-11-launch` 88 条）；远端 main = `f3c94848b`；619–636 已推送（含脏乱繁专项七批 ＋ 五次收口）；CI run `45573630775`（daily / deploy-verify / install-linux 三 job success）@ `f3c94848b`；`P-7` 已按 `D-924` 恢复深链展开；**637 起不主动 push**（`D-935`）。
- **结构**：S1a ✅ ＋ S1b ✅（批次 645 / 646）：`data/` 分 `adapters/` `seed/` `mock/`，`components/governance` 分 `wizard/` `pickers/` `panels/` `views/`；部署模板契约机检 ✅（批次 647，`deploy/verify-templates.mjs` 22 项）。S2 ✅（批次 648，`workgroup-routes` / `todo-groups` / `member` 纯判定下沉 `services/{activity,governance,member}/`，原文件再导出保符号面）· 结构守卫 E6/E7（文件 ≤800 行 / 依赖方向只减不增基线，批次 649，`module-load` precommit 层）· **结构 S3 ✅**（批次 653–664）：`semantic-routes` 全量切片 1619→40 纯装配；`resources/index.js` 2021→263（意见反馈 / 支部配置 / 行级读投影 / 快照写穿 / 通用读口 / 通用写口 / 活动删除级联 / 能力只读判据）；`resources/gates/` 归组；矩阵 evidence 一律 `::符号`。**S4 ✅**（批次 665–672，枚举目标 8/8；批次 665 第 1 批：`core/domain/constants.js` 1203→773，按域切出 `theme.js` 155 / `accent.js` 232 / `misc.js` 77；批次 666 第 2 批：`entries/tabs/secretary/calendar-tab.js` 2126→**343**，切出 `calendar-tab-write-core/-form/-panel/-tail` 四件；批次 667 第 3 批：`entries/tabs/org/taskforce-tab.js` 1943→**474**，切出 `taskforce-tab-core/-drawer/-blocks/-cards/-recruit` 五件；批次 668 第 4 批：`services/governance/todo.js` 1772→**19** 纯出口，切出 `todo-enums/-core/-store/-derivers`；批次 669 第 5 批：`entries/tabs/prop/archive-tab.js` 1536→**335**，切出 `archive-tab-core/-render/-act/-photo`；批次 670 第 6 批：`entries/pages/settings-entry.js` 1701→**117**，切出 `settings-entry-state/-model/-core/-myws/-branch/-policy`，`entries/pages/activity-entry.js` 1508→**998**（部分拆分），切出 `activity-entry-context/-widgets/-taskforce`；批次 671 第 7 批：`entries/pages/activity-entry.js` 998→**800**，切出 `activity-entry-agenda` 95 / `activity-entry-manage` 188；批次 672 第 8 批：`data/data-adapter.js` 1736→**364**，切出 `data-adapter-state` 191 / `-aux` 152 / `-sync` 575 / `-probe` 151，门面再导出不变；批次 674 第 9 批：`components/shell/workspace-shell.js` 848→**761**（切出 `workspace-shell-transfer` 85）、`entries/tabs/party-committee/content-tab.js` 837→**730**（切出 `content-tab-docs` 121）、`entries/tabs/secretary/group-progress-tab.js` 953→**773**（切出 `group-progress-reports` 146 / `group-progress-ledger-cells` 59）；批次 675 第 10 批：`services/activity/taskforce.js` 804→**762**（切出 `taskforce-storage` 56）、`entries/pages/party-committee-meeting-entry.js` 896→**683**（切出 `party-committee-meeting-sections` 236）；批次 676 第 11 批：`services/activity/activity.js` 867→**760**（切出 `activity-read` 27 / `activity-publicity` 103，入口再导出保符号面）；批次 677 第 12 批：`services/activity/attendance.js` 1002→**758**（切出 `attendance-store` 40 / `attendance-appeals` 232，入口再导出保符号面）；批次 678 第 13 批：`services/member/person.js` 937→**700**（切出 `person-overlay` 249，PersonStore 门面与 `liveMembers` 留入口）；批次 679 第 14 批：`components/ui/modal.js` 912→**702**（切出 `modal-form` 217：openFormModal，11 处调用改路径）；批次 680 第 15 批：`services/governance/notice.js` 1131→**755**（切出 `notice-access` 405，入口再导出保符号面）、`server/scripts/audit/endpoint-map.mjs` 907→**51**（数据切 base 111 ＋ part-a 404 / part-b 374，入口按原序合并）；批次 681 第 16 批：`services/branch/branch.js` 1163→**664**（切出 `branch-policy` 534）、`components/record/todo-tab-shell.js` 1214→**716**（切出 `todo-tab-realtime` 553）；批次 682 第 17 批：`routes/resources/workgroup-routes.js` 1279→**670**（切出 `workgroup-policy` 651）、`components/shell/tab-bar.js` 1135→**781**（切出 `tab-bar-progress` 355）；E6 存量余 **15** 条（docs/src 12 ＋ server 3，含冻结件 2）按棘轮只减不增，每批 ≤3 文件）——目标与判据见 `content/03_doc_system/STRUCTURE_TARGET.md`（`D-942`）。lens 证据：`.ctx/evidence/2026-11-26/structure-lens-a.md`、`.ctx/evidence/2026-11-26/structure-lens-b.md`、`.ctx/evidence/2026-11-26/structure-lens-c.md`。

## §2 现行裁定摘要（只留仍影响下一步）

> 规则正文在 `content`；本条只给「一句话 ＋ D ＋ 落点」。全量索引见 `.ctx/ACTIVE_RULINGS.md §A/§B`，逐条沿革见当月 `DECISION_LOG`。

1. **多支部同实例只到设计稿**：Phase 1–2 完成前不得打开 `ALLOW_MULTI_BRANCH`；上线坚持一实例一支部。（`D-849` · `D-889`）→ `ARCHITECTURE_EVOLUTION §十`。
2. **会话 3 小时过期；production 多支部拒绝启动；review 档独立演示库；生产只走个人密码**。（`D-848` · `D-882`）→ `server/routes/auth.js`、`server/run-mode.js`。
3. **写权限唯一机读源＝矩阵**；新增写口未登记即判红。（`D-847`）→ `content/05_ai_coding/AUDIT_CANON.md`。
4. **公共门厅 fail-closed**：未登录只看未过期的党委公开内容；不存在 / 非公开 / 过期 / 无权统一 404。（`D-858`）→ `server/routes/public-portal.js`。
5. **测试四层**：daily 结果门禁、guards 静态按需、precommit / full 覆盖全量；不删测试与断言。（`D-859`）→ `server/test-tier-registry.mjs`、`CLAUDE.md H25`。
6. **六维只按证据加减分**；同一指标只留一个当前值；两段合并门槛（本机门 / 外部门）。（`D-894`）→ `EA §一 / §5.2`。
7. **evidence 只存被台账引用或被守卫消费的读数**；截图 / 压缩包 / 原始日志不留库。（`D-905`）→ `CLAUDE.md H26.3a`。
8. **URL 去后缀 ＋ 兼容**：`pageHref()` 单源，旧 `.html` 保持 200。（`D-867`）→ `content/04_web_design/evolution/OBJECT_MODEL_AND_COMMITTEE_FLOW.md`。
9. **对象模型**：党小组 → 活动 / 专班 → 工作组；活动与专班并列；工作组不设指导支委。（`D-866` · `D-868`）→ 同上 §五。
10. **副支书同页同台、独立账号键**；四类主责动作操作权由 `role.deputySecretary` 三档决定，主责归支书。（`D-891`）→ `docs/src/core/domain/deputy-capability.js`。
11. **前端三契约**：待办跳转 fail-closed、议程分类两端同源、表格 `renderDataTable` 单一出口。（`D-863`）→ `content/04_web_design/contracts/`。
12. **表态按人存、只本人可撤**；出口只回计数与 `myReactions`，匿名反馈不回传表态人。（`D-906`）→ `server/routes/resources/index.js`。
13. **编号规则只在 `OPERATIONS_GUIDE §9.6/§9.7` 写一次**；注册表只做清单 / 流水 / 机检投影；新号先改「下一号」再写条文。（`D-939`）→ `content/03_doc_system/NUMBERING_REGISTRY.md`。
14. **信息与口径纪律（批次 640–642 · `D-939` / `D-940` / `D-941`）**：SSOT 复述须「有对账守卫 ∧ 已登记」，登记 ≡ 实测双向相等（`SSOT_REGISTRY`、`OPERATIONS_GUIDE §1.5`、`S23`）；判例守卫由 AI 逐条核对并**进测试文件读断言原文**（真覆盖 / 部分 / 无覆盖，依据须带断言原文）；**机检只负责定位，改正由 AI 按原则 / 规则 / 判例执行**（`H25`）；测试预算按静态 `test()` 调用点口径与 registry 同源（`S14 ⑱`）。


## §3 当前风险与下一步

### 阻断级风险（5 条）

1. **多支部同实例会跨支部读出数据**：production 已硬拦；框架四条已落（`D-888` / `D-889`），开关仍关。
2. **通用写口权限**：矩阵 163 条 / 0 known-risk，6 条缺口已修。**闭环**。
3. **表决选民名单**：服务端建会冻结（`D-872`）。**闭环**。
4. **共享口令**：会话 3 小时过期，个人密码已落地；生产拒绝共享口令回退（`D-882`）。**部分闭环**。
5. **SQLite JSON 宽表**：万行前评估 `MIGRATIONS v2`。**保留**。

### 上线残项（详见 `EA §四`）

- `L-02`（**外部门**）Linux：CI `install-linux` 全链已绿（run `45572866398`）；systemd / useradd / cron / nginx 待真机。
- `M-01`（**外部门**）手机验收台已备（`npm run acceptance` → `/mobile`）；三任务真机点击待支书完成。
- `CI`（**外部门**）daily / deploy-verify / install-linux 三 job 已绿（run `45572866398`）；nightly 四片 run `45528018581` 均止于「安装 Playwright 浏览器」步（环境类，待重跑）。
- `L-13` 页签 IA：A 40 / B 6 / C 0；**14 个超 4 块页签**登记例外；F-2 已按 `D-932` 落地（卡头 CTA＋合卡）。
- `L-14` / `L-15` 工作流新维度：先出方案；`L-17` 宽表阈值：单表 ≥ 1 万行触发；`L-18` 组件散件：随改动收敛。

### 下一批任务

1. **结构 S4 ✅ ＋ 业务 D2 ✅**：批次 665–672 完成 8/8 枚举目标（`constants` / `calendar-tab` / `taskforce-tab` / `todo` / `archive-tab` / `settings-entry` / `activity-entry` / `data-adapter`；后者 1736→364，拆 state / aux / sync / probe，门面再导出不变）；批次 673 把 D2 对账规则 5→11（六个单集合页签真机 DOM 取证，D 维全站 46 页签 pass 11 / skip 0 / P0-P2 0）；批次 674–682 起按 **数值目标**续拆近阈值文件（674：`workspace-shell` 848→761 / `content-tab` 837→730 / `group-progress-tab` 953→773；675：`taskforce` 804→762 / `party-committee-meeting-entry` 896→683；676：`activity` 867→760；677：`attendance` 1002→758；678：`person` 937→700；679：`modal` 912→702；680：`notice` 1131→755 / `endpoint-map` 907→51；681：`branch` 1163→664 / `todo-tab-shell` 1214→716；682：`workgroup-routes` 1279→670 / `tab-bar` 1135→781；E6 存量 30→**15**）。**余项＝结构数值目标续拆（≥800 行文件 15 条 → ≤12，含 2 冻结件）＋ 外部门（需支书本人或授权）**。
2. **外部门 5 项（不阻断本机合并，需支书本人或授权）**：`L-02` systemd / useradd / cron / nginx 真机段；`M-01` 手机三任务（`npm run acceptance` → `/mobile`）；`/signoff` 签收；SMTP 第三方实投（需 `SMTP_*`）；nightly 四片重跑（run `45528018581` 均止于 Playwright 安装步，环境类）。
3. **backlog（触发即做）**：`L-13`（余 8 条，F-2 已按 `D-932` 落地）、`L-14`·`L-15`（方案见 `WORKFLOW_BLOCK_CONTRACT §8.5`，形态已按 `D-933` 定稿）、`L-17`（`probe:scale` 未触发）、`L-18`（组件散件随改动收敛）。
4. **已撤销**：`C-5`（`D-914`）——`text-xs` 是 DS_02 允许的「说明句」档，不设「全部上迁 13px」任务；新增由 `style-ratchet-guard::Q6` 的只减不增基线守住。
5. **627–644 收口**：脏乱繁专项七批（`D-925`…`D-937`）、编号体系与 harness（`D-938` / `D-939`）、SSOT 复述准入（`D-939`）、判例 AI 核对与 guards 归零（`D-940`）、判例复核更正 ＋ 机检只定位 ＋ 预算校准 ＋ README 产品化（`D-941`）、结构三 lens 与目标树 ADR ＋ 人工核对话内呈现（`D-942`）、三条在册人工核 AI 核完并闭环（`D-943`，证据 `.ctx/evidence/2026-11-28/case-human-review-closure.md`）均已落；`REVIEW_QUEUE` 余 `B-639-1`（编号分配纪律，触发即核）。新增任何 SD / CASE / H / D 编号前先读 `NUMBERING_REGISTRY §一`「下一号」并同批写 §七 流水（`numbering-audit` 机检）。

## §4 文件地图（读什么 / 不读什么）

| 层 | 文件 | 何时读 | 不读什么 |
|---|---|---|---|
| **active** | `CLAUDE.md` | 每次会话 | 历史沿革 |
| **active** | `.ctx/ACTIVE_CONTEXT.md`（本文件） | 每次会话 | 全量裁定、证据 |
| **温层** | `content/05_ai_coding/UI_REVIEW_CHECKLIST.md` | 改 UI / 布局 / 交互时 | 每次会话必读、规范正文 |
| reference | `.ctx/SNAPSHOT.md` | 需要目录 / 页面 / 表清单时 | 批次流水 |
| reference | `.ctx/ACTIVE_RULINGS.md` | 需要分域裁定索引时 | 规则正文 |
| reference | `.ctx/ENGINEERING_ASSESSMENT.md` | 定下一批 / 看评分证据时 | 活跃上下文默认不读 |
| reference | `.ctx/REVIEW_QUEUE.md` | 每批开工前扫未闭环 | 已闭环（已删） |
| reference | `.ctx/TIMESTAMPS.md` | 收尾核对 / 改文件后 | 叙述 |
| provenance | `.ctx/logs/YYYY-MM-*.md` | 追溯成因 / 裁定原文 | 不用于日常决策 |
| provenance | `.ctx/evidence/YYYY-MM-DD/` | 复核被引用读数 | 不用于日常决策 |
| knowledge | `content/01–05` | 按任务类型读 | 不重复 .ctx 状态 |

## §5 保鲜与冲突

- **更新触发**：每批收尾；每条新 `D-xxx`；六维评分变化；上线形态变化。
- **保鲜判据**：`latest_decision` ≥ 当月决策日志末条；`last_verified` ≥ 最新裁定日期。守卫：`ctx-hygiene-guard` / `docs-governance-guard`。
- **超预算处理**：先删「已不行动」的行；再把细节降级到 reference；最后才压缩措辞。
- **僵尸行**：连续 3 批未触发且不再影响动作的摘要行，删除或降级。
- **冲突处理**：当月决策日志 > 本文件 > content 权威 > SNAPSHOT > ASSESSMENT > logs；无 `D-xxx` 的冲突登记 `REVIEW_QUEUE` 或丙部。
