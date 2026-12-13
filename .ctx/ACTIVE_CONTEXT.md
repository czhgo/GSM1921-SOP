---
title: "Active Context — 当前判断入口"
type: active_context
role: "[AI]"
layer: active
last_updated: "2026-12-13"
last_verified: "2026-12-13"
latest_decision: "D-964"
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
- **六维（`D-918` 重评＋`D-945` 校准＋`D-947`~`D-949` 续提分）**：业务 **78** / 安全 **80** / 体验 **76** / 测试 **73** / 架构 **73** / 部署 **70**；只作诊断，不单独阻断合并（`D-894`）。
- **审计**：46 页签 **P0 0 / P1 0 / P2 0 / exception 34**（**2026-12-06 批次 704 全站复跑 `--all`**；输出在系统临时目录，历史落盘读数 source：`.ctx/evidence/2026-12-03/tab-audit/summary.md`）；**无 P0/P1/P2 缺陷**；余项＝真人签收（外部门）＋ **9 个超 4 块页签**（均登记理由，`TAB_BLOCK_BASELINE`）。D2 处置 46/46（**11 条规则 pass ＋ 35 条 `countSkip`**；2026-11-30 D 维全站复跑 150.6s，P0/P1/P2 0；source：`.ctx/evidence/2026-11-30/tab-audit/summary.md`）、C2 pass 37 / destructive 例外。
- **测试（四层）**：daily **32 文件 / 267 断言**；guards **81 文件 / 927 断言**（预算上限；静态 `test()` 调用点口径，与 `test-tier-guard::T4` 同源）；`npm run probe:stage` 6 步断点探针。source：`server/test-tier-registry.mjs`。**guards 当前 0 红**（2026-12-13 批次 710 全量 269.9s）。**按需调用**：`test:smoke`（≤31s）＋ `test:changed --since`（域映射）＋ `test:coverage`（daily 套件 line **64.78%** / branch **69.11%** / funcs 44.40%，source：`.ctx/evidence/2026-12-03/coverage.txt`）。
- **换轨**：`preflight-cutover --strict` exit 0；契约 50 表；生产只走个人密码（`D-882`）。source：`deploy/CUTOVER_RUNBOOK.md`。
- **分支 / CI**：当前在 `main`（已合并 `release/2026-11-launch` 88 条）；远端 main = `f3c94848b`；619–636 已推送（含脏乱繁专项七批 ＋ 五次收口）；CI run `45573630775`（daily / deploy-verify / install-linux 三 job success）@ `f3c94848b`；`P-7` 已按 `D-924` 恢复深链展开；**637 起不主动 push**（`D-935`）。
- **结构**：S1a/S1b ✅（批次 645/646，`data/` 与 `governance` 分组）· S2 ✅（648，纯判定下沉）· 结构守卫 E6/E7（649，≤800 行 / 依赖方向只减不增）· S3 ✅（653–664，`semantic-routes` 1619→40、`resources/index.js` 2021→263、gates 归组）· **S4 ✅ 枚举 8/8**（665–672），批次 674–685 按数值目标续拆 20 个近阈值文件（E6 存量 30→**12**，docs/src 9 ＋ server 3，含冻结件 2 ⇒ **数值目标「≤12」达成**；逐文件读数与切分清单见 `content/03_doc_system/STRUCTURE_TARGET.md` §四 执行进度）。**routes ≤6k ✅**（批次 687–692：`server/routes` 11,525→**5,990**；store/branch-scope → `data/`，gates/deputy → `security/`，写口处理器与其余判定 → `services/`；E8 断言固化 5,990）。判据与目标树见同文件（`D-942`）；lens 证据：`.ctx/evidence/2026-11-26/structure-lens-a.md`、`.ctx/evidence/2026-11-26/structure-lens-b.md`、`.ctx/evidence/2026-11-26/structure-lens-c.md`。**scripts 四组**（710）：42 入口 → `test` 12 · `ops` 12 · `data` 5 · `audit` 13；`config`→`core`（711）。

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

- `L-02`（**外部门**）Linux：CI `install-linux` 全链已绿（run `45573630775`）；批次 698 代码审查修 env 行内注释 / rsync 兜底 / 跨盘打包，本机 `verify-linux` **7/7**、模板 **24 项**；systemd / useradd / cron / nginx 待真机。
- `M-01`（**外部门**）手机验收台已备；批次 698 增「手机档」判定，375/390 自动化对照无横滚；`P-12` 已裁并落地（`D-953` / `SD-606`）：≤480 登录主操作与输入框 44，页签实测 44；三任务真机点击待支书完成。
- `CI`（**外部门**）daily / deploy-verify / install-linux 三 job 已绿（run `45573630775`）；nightly 安装步已加 3 次重试，`suite-shard` 4/4、本机片 1 实跑 **895s**（`.ctx/evidence/2026-12-04/nightly-shard1.md`；红项均归陈旧路径 / 行号 / 断言，已逐文件复验绿）；真实四片 run id 待 push 后取。
- `L-13` 页签 IA：A 44 / B 2 / C 0（批次 699 收口 #6/#7/#8/#11，批次 700 收口 #9 行内任命 `D-954`）；**超 4 块页签**均登记例外。
- `L-14` / `L-15` 工作流新维度：先出方案；`L-17` 宽表阈值：单表 ≥ 1 万行触发；`L-18` 组件散件：随改动收敛。

### 下一批任务

0. **Gate A 真机（批次 697）**：支书 / 组织委员 / 纪检三身份走查；已修「活动发布成功后假弹『已被他人更新』」（`D-951`，写链暂停防抖排程＋收口一次冲刷）；已验 发布 → 组织委员可见 → 考勤录入 19 条落库 → 材料与归档页「考勤 已收 19 条」。考察代录的例外承诺与写门不一致已由支书裁定（`D-952`：保留写门，弹窗文案指路「先在工作分工登记该同志」）；归档提交闸门已验（缺材料弹「仍要归档」）。**批次 698 已用一次性脚本走通闭环**：支书建活动 → 工作分工登记考察对象 → 纪检上传考察 → 支书确认 → 支书归档（5 步 2xx，考察 confirmed / 活动 archived / 任务全 completed / 归档记录在；`.ctx/evidence/2026-12-04/gate-a-loop.md`）。审查库原有 3 场「诊断测试活动」，批次 703 已连同 53 行派生数据清除（收尾规则见 §3-4）。
1. **结构 S4 ✅ ＋ 业务 D2 ✅**：批次 665–672 完成 8/8 枚举目标（`constants` / `calendar-tab` / `taskforce-tab` / `todo` / `archive-tab` / `settings-entry` / `activity-entry` / `data-adapter`；后者 1736→364，拆 state / aux / sync / probe，门面再导出不变）；批次 673 把 D2 对账规则 5→11（六个单集合页签真机 DOM 取证，D 维全站 46 页签 pass 11 / skip 0 / P0-P2 0）；批次 674–685 按 **数值目标**续拆 20 个近阈值文件（E6 存量 30→**12**，含 2 冻结件 ⇒ 目标达成；逐文件读数见 `STRUCTURE_TARGET §四`）。**余项＝外部门（需支书本人或授权）**；`server/routes` ≤6k 与 P-10 已于批次 686–692 闭环（routes 5,990 · `D-946`）。
2. **外部门 5 项（批次 698 已把代码可证部分做完）**：`L-02` 仅剩 systemd / useradd / cron / nginx 真机段；`M-01` 仅剩真机三任务（`P-12` 已落地，命中区见 `D-953`）；`/signoff` 仅剩真人勾选；SMTP 仅剩第三方实投（`--remote` 已备）；nightly 仅剩真实四片 run id（重试已加固）。
3. **backlog（触发即做）**：**UI 一致性审查（批次 703）**：总表 `.ctx/evidence/2026-12-05/ui-consistency/summary.md`，分 lens `.ctx/evidence/2026-12-05/ui-consistency/lens-a.md` / `.ctx/evidence/2026-12-05/ui-consistency/lens-b.md` / `.ctx/evidence/2026-12-05/ui-consistency/lens-c.md` / `.ctx/evidence/2026-12-05/ui-consistency/lens-d.md` / `.ctx/evidence/2026-12-05/ui-consistency/lens-e.md`；批次 704 已按裁定落 9 条（1/2/3/4/7/10/11/12/13，`D-956`）；余 4 条视觉收口（5/6/8/9）在 `704 续`，见 `REVIEW_QUEUE B-703-5/6/8/9`。`L-13`（余 1 条：#10 考察筛选条例外；#1 / #2 已由批次 701 支书版式闭环，`D-955`）、`L-14`·`L-15`（方案见 `WORKFLOW_BLOCK_CONTRACT §8.5`，形态已按 `D-933` 定稿）、`L-17`（`probe:scale` 未触发）、`L-18`（组件散件随改动收敛）。**工作概况六台版式已全部落地**（批次 701 支书 / 副支书；批次 702 组织 / 宣传 / 纪检 / 组长 / 成员；口径 `D-955`，规格见 `.trae/documents/批次701-工作概况分角色改造与代码审查修复.md §三 C`）。
4. **测试数据收尾（批次 703）**：review 库 56 行测试残留已清；新规则＝写库 harness 标题用 `[HARNESS]`、经 `scripts/test/harness-run.mjs` 执行、批次收尾 / precommit 跑 `cleanup --test-residue --verify`；规则落 `CLAUDE H25` 与 `TEST_AND_VERIFICATION`。
5. **UI 一致性（703 / 704 / 706）**：703 修违规 + 补守卫；704 待办/动态、双栏、A9、字号归一；706 修 review 缓存根因、今日页、筛选条、文字命中区、SD-607（`D-956`/`D-957`/`D-958`）。余 `B-703-9` 大面积浅底待专项。
5. **已撤销**：`C-5`（`D-914`）——`text-xs` 是 DS_02 允许的「说明句」档，不设「全部上迁 13px」任务；新增由 `style-ratchet-guard::Q6` 的只减不增基线守住。
6. **627–644 收口**：脏乱繁专项七批（`D-925`…`D-937`）、编号体系与 harness（`D-938` / `D-939`）、SSOT 复述准入（`D-939`）、判例 AI 核对与 guards 归零（`D-940`）、判例复核更正 ＋ 机检只定位 ＋ 预算校准 ＋ README 产品化（`D-941`）、结构三 lens 与目标树 ADR ＋ 人工核对话内呈现（`D-942`）、三条在册人工核 AI 核完并闭环（`D-943`，证据 `.ctx/evidence/2026-11-28/case-human-review-closure.md`）均已落；`REVIEW_QUEUE` 余 `B-639-1`（编号分配纪律，触发即核）。新增任何 SD / CASE / H / D 编号前先读 `NUMBERING_REGISTRY §一`「下一号」并同批写 §七 流水（`numbering-audit` 机检）。
7. **707–712 收口**：便携版、目录治理、README 角色与命名、migrations 并入 data、`scripts` 分组、`config` 并入 core、内容重复审计（`D-959`–`D-964`）。余项 `B-707/708` 触发做。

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
