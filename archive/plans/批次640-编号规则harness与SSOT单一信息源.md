# 批次 640 · 编号规则 harness 化 ＋ SSOT 单一信息源（原则 / 规则 / 判例 / 守卫 / 整改）

> 状态：待支书批准。**不 push**（`D-935`）。一次指令默认一条 commit（`H20.6`）；本批跨「文档 ＋ 守卫 ＋ 台账」三层且改动面 >30 文件，按 `H20.6` 允许拆第二条（仍用 `批次 640 续`）。
> 裁定来源：支书 2026-11-26 三轮作答——① 编号规则母本＝`OPERATIONS_GUIDE §9`（注册表只留清单）；② 允许重复的唯一条件＝「有对账守卫 ＋ 登记」；③ **连整改一起做**。

## 一、摘要（两件事，一件是前一件的样板）

1. **编号规则 harness 化**：把批次 639 建的注册表从「八条散文规则 ＋ 六类机检」补成「**每条规则都有一条判据**」——新增 `R1 语义指纹`、`R7 分配流水`、`R2 退役表`；母本收敛到 `OPERATIONS_GUIDE §9.6`，注册表 §四 降为「§9 的机检投影」（每条 R 标注 §9.x 条款号）。
2. **SSOT 单一信息源**：新增原则（`§1.2 复述准则`）＋ 规则（`SSOT_REGISTRY` 登记 ≡ 实测）＋ 判例（`CASE-AI-012`）＋ 守卫（`doc-consistency::S23` ＋ `ssot-audit.mjs`）＋ **本批整改**（把实测出的 3 处陈旧值改准、2 族事实补对账）。

> 为什么两件事放一批：编号规则本身就是「信息重复」的重灾区（§9.1/§9.2/§9.3 写 H/T/D、§32.2 写判例编号、注册表 §四 写 SD）——用同一套 SSOT 判据把编号规则收口，等于给新规则做了一次真实样板。

## 二、现状证据（只读实测，2026-11-26）

| 事实 | 读数 / 病灶 |
|---|---|
| 编号规则正文所在地 | `OPERATIONS_GUIDE §9.1/§9.2/§9.3`（H/T/D ＋ 日志编号）、`§32.2`（判例编号 ＋ 规范编号 D/SD/SR/OP）、`NUMBERING_REGISTRY §四`（SD ＋ 通用八条）→ **同一件事三处正文** |
| 编号规则机检覆盖率 | R3/R4/R5/R6/R8 有机检；**R1「只增不改」与 R7「新号由本表分配」只有人工核**（`B-639-1`） |
| 退役号 | 只有一行注释 `<!-- retired-ids: 无 -->`，不是可核对的表 |
| SSOT 已有资产 | `ARCHITECTURE §十`（母本→子本，约 25 条，**只管文件权威，不管事实值重复**）；`§32.3` 三条硬规（判例不产生效力 / 规范只写五件事 / 索引不承载条文）；`H30` 一改具改＋母本优先；单源守卫：`terminology-map`＋H-T5、`branch-resolve-single-source-guard`、`state-enum-guard::G8`、`evaluation-asset-guard::⑤`、`ctx-hygiene-guard::⑫` |
| SSOT 缺口 | `doc-consistency::S14` 手写 **27 条** `eq(...)` 对账，但**没有任何机制强制「下次新增复述必须被对账」**；事实一旦被复述且漏写 `eq`，就只剩人工发现 |
| **实测漂移（本批要修的）** | `TAB_CATALOG.length = 46`、`TAB_BLOCK_BASELINE = 46`，但文档有 **3 处写「45 页签」**：`DS_03_COMPONENTS.md:1545`（SD-509 行）、`GUARD_INVENTORY.md:105`、`GUARD_INVENTORY.md:386`；另 4 处写 46（`TAB_AUDIT_PLAYBOOK` 标题/§、`DS_06:37`、`DS_06:125`）。**同一事实 7 处、4 对 3 错，长期未被发现** |
| 已对账（登记即可，不改正文） | 页面数 26（S14 页面数合计/根页/工作台）、资源表 50（S14 资源表数）、角色键 13（S14 角色键三档）、六维分数（`ctx-hygiene ⑫` ＋ `evaluation-asset ⑤`）、决策日志条数/末条（S14 四条） |
| 无对账（本批补 `eq`） | **写口 163 条**（`README-server` / `ACTIVE_CONTEXT` / `ACTIVE_RULINGS` / `ENGINEERING_ASSESSMENT`，含 156/5/2/0 拆分）；**注册页签 46**（见上，7 处） |
| 历史值（不改，登记例外） | 「67 页签」＝已退役旧台账（`D-837`），出现在 `OPERATIONS_GUIDE:579`（列归档证据）、`GUARD_INVENTORY:381`、`TAB_AUDIT_PLAYBOOK:116`——三处都带「旧 / 归档 / 不再作为现行口径」限定 |

## 三、改动清单

### A. 编号规则母本收敛 —— `content/03_doc_system/OPERATIONS_GUIDE.md`

1. 新增 `### 9.6 全家族编号总则`（放在 §9.5 之后），一张表六行：

| 家族 | 形态 | 唯一分配处 | 规则条款 |
|---|---|---|---|
| `SD-nnn` | 三位六段 | `NUMBERING_REGISTRY §一` | 本小节 ＋ §9.7 |
| `CASE-<域>-nnn` | 域内三位 | 同左 §一 | 本小节 ＋ §9.7 |
| `H<nn>[.n]` | 能力桶（十位一桶） | `CLAUDE.md` 甲部 | §9.1 |
| `D-nnn` | 三位，跨月不断号 | `.ctx/logs/YYYY-MM-DECISION_LOG.md` | §9.3 |
| `B-<批次>-n` | 批次-序号 | `.ctx/REVIEW_QUEUE.md` | 本小节 |
| `L-nn` | 两位上线项 | `.ctx/ENGINEERING_ASSESSMENT.md §四` | 本小节 |
| `T<轮>-<序>` / `M-n` / `AP-IA-nn` / 测试内 `S/W/F/T/N/G/R/E` | 局部或已退役 | 各自文档 | §9.2／不纳入 |

2. 新增 `### 9.7 编号通用纪律`（四条，布尔化）：只增不改（改义须 `D-xxx` ＋ 指纹重基线）；退役不复用（进注册表 §六 退役表）；禁前导零；新号必须先改注册表「下一号」再写条文。
3. `### 32.2 判例编号规则` 正文**整段迁入 §9.7**，`§32.2` 只留一句「判例编号规则见 §9.7」（`H30` 落点单一；`§32.1` 五类载体表不动）。
4. 新增 `### 1.2 SSOT 复述准则`（在 §1.1 权威层级之后），三条：

- **原则**：信息的**唯一源**负责给值；其余位置只给**指针**。判断句式＝「这句话删掉，读者会失去信息，还是只是少一次跳转？」失去信息＝可在唯一源之外复述；只是少跳转＝必须改指针。
- **允许复述的唯一条件**：该事实**有对账守卫**（每次复述都被机检比对到唯一源）**且**已登记进 `SSOT_REGISTRY §三`。缺任一条即不允许复述。
- **允许原样保留旧值的三种形态**（不进登记、由 S23 白名单）：① 带「旧 / 已退役 / 归档 / 不再作为现行口径」限定；② 带 `D-xxx` 的裁定沿革；③ 位于 `.ctx/logs/**`、`archive/**`、`evidence/**`。

### B. 注册表改造 —— `content/03_doc_system/NUMBERING_REGISTRY.md`

1. §四 每条 R **加一列「§9 条款」**（R1/2/7 → §9.7，R3 → §9.6，R4/5/6 → §9.6，R8 → §9.7）；段首加一句「本节是 §9.6/§9.7 的**机检投影**，规则正文在 §9，本节只写判据与脚本入口」。
2. 新增 `## 七、分配流水`（机器核对用），表头 `| 批次 | 日期 | 号（区间或单号） | 动作 | D |`；初始六行按六段写 `SD-101…SD-115` / `SD-201…SD-205` / `SD-301…SD-317` / `SD-401…SD-413` / `SD-501…SD-515` / `SD-601…SD-605`，动作＝`迁移立号`，D＝`D-938`。
3. 原 `<!-- retired-ids: 无 -->` 注释**升为 `§六 退役号` 表**（`| 号 | 退役批次 | 原因 | 承接号 |`），当前空表；脚注保留一条 `<!-- retired-ids: 无 -->` 供脚本兼容（脚本优先读表）。

### C. 脚本改造 —— `server/scripts/numbering-audit.mjs`

| 新增判据 | 判据 | 输出类名 |
|---|---|---|
| 语义指纹 | `server/scripts/numbering-fingerprint.json`（`{ "SD-101": "<sha256 前 12 位>" }`）与 §二「旧号｜一句话」归一化（去空白）后的哈希逐条比对；不一致即红，提示 `--rebaseline D-xxx` | `semanticsDrift` |
| 分配流水 | §七 展开区间得到号集合；须**等于** §二 号集合（多＝未登记分配，少＝流水缺行）；`动作=退役` 的号必须出现在 §六 退役表 | `assignmentGap` |
| 退役表 | §六 表内的号不得出现在任何定义点（替换现有注释读取） | `retiredReuse`（沿用） |

- 新增开关 `--rebaseline <D号>`：重写指纹文件，并在 §七 追加一行 `| 批次 | 日期 | 号 | 改义 | D-xxx |`；同日多次重基线拒绝（防滥改）。
- `--check` 输出继续走五类汇总，新增两类并入同一汇总行。

### D. SSOT 登记表 —— 新建 `content/03_doc_system/SSOT_REGISTRY.md`

- frontmatter（`type: index`，`last_updated: 2026-11-26`），头注写「回答什么 / 不回答什么 / 谁什么时候读 / 机检是谁」。
- `§一 原则`＝§1.2 三条的指针（不复述，只写一句 ＋ 指针）。
- `§二 判定`：`允许复述 ⇔ 有对账守卫 ∧ 已登记`；三条例外形态（同 §1.2）。
- `§三 事实登记表`（机器解析段）：

| 事实 | 匹配式（正则） | 唯一源 | 允许出现处 | 对账守卫 | 状态 |
|---|---|---|---|---|---|
| 注册页签数 46 | `46\s*(个)?页签` | `server/scripts/audit/catalog.mjs::TAB_CATALOG` | `TAB_AUDIT_PLAYBOOK.md`、`AUDIT_CANON.md`、`DS_06_LAYOUT_AND_DENSITY.md`、`DS_03_COMPONENTS.md`、`GUARD_INVENTORY.md`、`README.md`、`README-server.md`、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ENGINEERING_ASSESSMENT.md` | `doc-consistency::S14【注册页签数】` | active |
| 写口 163 条 | `163\s*条` | `server/security/write-policy-matrix.mjs` | `README-server.md`、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md`、`.ctx/ENGINEERING_ASSESSMENT.md` | `doc-consistency::S14【写口矩阵条数】` | active |
| 页面数 26 | `26\s*个页面\|页面\s*26` | `docs/` 实况（S14 计算） | `README.md`、`README-server.md`、`.ctx/ACTIVE_CONTEXT.md`、`ARCHITECTURE_EVOLUTION.md`、`OBJECT_MODEL_AND_COMMITTEE_FLOW.md` | `doc-consistency::S14【页面数（合计）】` | active |
| 资源表数 50 | `50\s*张` | `server/db.js::RESOURCE_TABLES` | `.ctx/ACTIVE_CONTEXT.md`、`SNAPSHOT.md` | `doc-consistency::S14【资源表数】` | active |
| 角色键 13 | `13\s*键` | `docs/src/core/domain/constants.js::ROLE_KEYS` | `SYSTEM_ROLE_PERMISSION.md`、`DATA_MODEL.md`、`README-server.md` | `doc-consistency::S14【角色键数（合计）】` | active |
| 六维分数 | `78\s*/\s*77\s*/\s*75` | `EA §一` | `.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md`、`.ctx/ENGINEERING_ASSESSMENT.md` | `ctx-hygiene-guard::⑫` | active |
| 决策日志条数/末条 | `11[0-9]\s*条\|D-9\d{2}` | 当月 `DECISION_LOG` | `.ctx/ACTIVE_CONTEXT.md`、`EA`、`.ctx/logs/DECISION_LOG.md` | `doc-consistency::S14【决策日志条目数】` | active |
| 旧 67 页签台账 | `67\s*页` | —（历史，无唯一源） | `OPERATIONS_GUIDE.md`、`GUARD_INVENTORY.md`、`TAB_AUDIT_PLAYBOOK.md` | 无（例外形态①：带「旧 / 归档」限定） | legacy |

- `§四 整改记录`：`| 批次 | 事实 | 改了什么 | 读数 |`，本批写 45→46 三处 ＋ 两族补 `eq`。
- `§五 边界`：本表只管「**给人读的文档里的事实值**」；代码注释里的临时读数、`logs/` 历史、测试断言内的期望值不在此列。

### E. 守卫 —— `server/test/doc-consistency.test.mjs`（并入，`D-910`）

1. **新增 `S23 SSOT 登记 ≡ 实测`**（读 `SSOT_REGISTRY §三`）：
   - 每行的 `唯一源` 与 `对账守卫` 必须**真实存在**（源：文件存在 ＋ 含指定导出；守卫：`文件::test 名` 能解析到该测试文件的 `test('...')` 标题，复用 S9 的解析方式）；
   - 每行的 `匹配式` 在活动面（`content/**`、`README*.md`、`.ctx` 顶层、`CLAUDE.md`，排除 `logs/archive/evidence`）实测出现文件集合必须**逐项等于**登记集合：多出→红「新增复述未登记」；缺少→红「登记过期」；
   - **反例自证三件**（临时目录）：① 多出一处出现；② 登记了一处不存在的出现处；③ 登记一个不存在的守卫 id——逐条必红。
2. **`S14` 补两族 `eq`**：`【注册页签数】`（源 `TAB_CATALOG.length`，覆盖 7 个文件的锚点）＋ `【写口矩阵条数】`（源 `write-policy-matrix` 的矩阵长度与 156/5/2/0 拆分，覆盖 4 个文件）。
3. `GUARD_INVENTORY.md` 的 `doc-consistency` 行改 `S1–S23` 并同步断言数。

### F. 整改（Q3「连整改一起做」）

| # | 文件 | 改什么 | 判据 |
|---|---|---|---|
| F1 | `DS_03_COMPONENTS.md:1545` | SD-509 行「7 台 × 45 页签」→ **46** | S14【注册页签数】 |
| F2 | `GUARD_INVENTORY.md:105` | 「45 页签 catalog ≡ …」→ **46 页签** | 同上 |
| F3 | `GUARD_INVENTORY.md:386` | 「`catalog.mjs`（45 页签 ＋ …）」→ **46 页签** | 同上 |
| F4 | 三处「67 页签」 | **不改正文**，在 `SSOT_REGISTRY §三` 登记为 legacy 例外（已带「旧 / 归档」限定） | S23 白名单生效 |
| F5 | `README-server.md` / `.ctx/ACTIVE_CONTEXT.md` / `.ctx/ACTIVE_RULINGS.md` / `.ctx/ENGINEERING_ASSESSMENT.md` 的 163 条 | **不改数值**，只补 `eq` 对账（数值本轮实测一致） | S14【写口矩阵条数】 |

> 若 F5 实测发现某处数字与矩阵不符，**以矩阵为准改文档数值**，并在 `§四 整改记录` 写明（预期 0 处）。

### G. 判例 —— `content/05_ai_coding/CASES.md` 新增 `CASE-AI-012`

- **场景（真实发生）**：`TAB_CATALOG` 与 `TAB_BLOCK_BASELINE` 都是 46，但 `DS_03 SD-509 行`、`GUARD_INVENTORY` 两处在批次 525 改口径时停在了 45；三份文档写 45、四份写 46，跨 8 批无人发现。
- **根因**：`S14` 对账表是**手写白名单**——新增复述不会自动进对账；「页签数」不在白名单里，写错也不会红。
- **结论**：允许复述的条件＝「有对账守卫 ∧ 已登记」；登记表与实测集合必须**双向相等**（多出与缺少都红）。
- **边界**：只管「给人读的文档事实值」；历史值带限定词可原样保留；代码注释的临时读数不登记。
- **对应规范编号**：`OPERATIONS_GUIDE §1.2`（本批新增）。
- **守卫**：`doc-consistency::S23`。
- 同批登记 `CASES_INDEX.md`（ai-coding 11→12）。

### H. 台账

- `D-939`（本批裁定：编号母本收敛 ＋ SSOT 复述准则 ＋ 登记制；含未选方案）。
- 执行日志 640；`ACTIVE_CONTEXT`（`latest_decision` / §2 增一条 / §3 增一条）；`TIMESTAMPS`（新文件 ＋ 改动文件）；`EA §2.5`（编号 harness 覆盖率 ＋ SSOT 守卫读数）；`REVIEW_QUEUE` 新增 `B-640-1`（SSOT 登记表人工核：事实是否「值得重复」这一判断仍靠人，复评触发＝新增一类事实或新增复述）。
- 注册表 §五 的 D 下一号 `939 → 940`。

## 四、假设与决定

| 项 | 决定 | 理由 |
|---|---|---|
| 编号规则母本 | `OPERATIONS_GUIDE §9.6/§9.7` | 支书 Q1；`§32.2` 迁出后留指针，`H30` 落点单一 |
| 注册表定位 | 清单 ＋ 分配流水 ＋ 机检投影 | 清单与流水天然是「表」，写成散文会漂 |
| 「值得重复」的门槛 | 有对账守卫 ∧ 已登记（支书 Q2） | 可布尔化、可机检；不用「感觉重要」判 |
| 整改范围 | 连整改一起做（支书 Q3） | 发现即修，避免「规则建了、错还在」 |
| 指纹粒度 | 每 ID 一条「旧号｜一句话」哈希 | 覆盖语义变更；措辞修订走 `--rebaseline D-xxx` 留痕 |
| 流水粒度 | 区间行（六段）＋ 单号行 | 70 条逐行会淹掉后续增量 |
| 守卫落点 | 并入 `doc-consistency`（S23） | `D-910`：不新起测试文件 |
| `67 页` | 不删、登记 legacy | 它是「旧台账已退役」的实证，删了就丢沿革（`H26.1`） |
| 不改什么 | 不动 `S14` 已有的 27 条 `eq` 口径；不改任何产品行为；不 push | 最小改动 |

## 五、验证

1. `node server/scripts/numbering-audit.mjs --check` → 五类 ＋ 新增 `semanticsDrift` / `assignmentGap` 全 0。
2. `node server/scripts/numbering-audit.mjs --rebaseline D-939` 的反例：先手工改 §二 一句话 → `--check` 必红 `semanticsDrift`；重基线后回绿且 §七 多一行。
3. `cd server; node --test test/doc-consistency.test.mjs` → 23/23（含 S23 三反例 ＋ S14 两族新 eq）。
4. `cd server; npm run test:guards` → 除已知 `B-639-2` 的 5 红（`table-contract` S12/S13/T4/T5、`date-canon` D1c，本批不碰）外无新增红。
5. 全仓 grep `45 页签` → 0（三处已改；`TAB_AUDIT_PLAYBOOK` 的 46 保持）。
6. `cd server; npm run test:daily` → 全绿。
7. `node server/scripts/check-batch-commits.mjs --limit 1` → 0 违规。
8. **不 push**。

## 六、清账表（`H50.3`）

| open 源 | 条目 | 处置 |
|---|---|---|
| ① 乙部 | 空表 | 已闭环 |
| ② `REVIEW_QUEUE` | `B-632-1` / `B-637-1` / `B-639-1` | 保持登记（不属本批） |
| ② `REVIEW_QUEUE` | `B-639-2`（5 红：表格 3 处 ＋ 日期 2 处） | **不属本批**；表格结构变更须支书授权（`H40.4`） |
| ② `REVIEW_QUEUE` | 新增 `B-640-1`（SSOT 事实取舍人工核） | 已排批次：本批登记，复评触发＝新增一类事实 |
| ③ `.trae/**` | 本计划 | 执行完登记结果 |
| ④ `EA §四` | `L-02` / `M-01` / `/signoff` / SMTP / nightly | 外部门，不属本批 |

## 七、风险与回滚

- **风险 1：S23 过严**——登记集合写死会让「新写一句话提到 46 页签」变成红。控制：报错文案直接给出「加进 `SSOT_REGISTRY §三` 的哪一列」，并在 §五 边界写明「只有事实值算，纯引用短语（如「46 页签专项」）也按出现处计，需登记」。
- **风险 2：指纹把措辞微调判红**——控制：`--rebaseline D-xxx` 一条命令解决，且同批只允许一次（防掩盖批量改义）。
- **风险 3：§32.2 迁移打断外部引用**——控制：全仓 `git grep "§32.2"` 一次改完（`H30` 一改具改），`§32.2` 保留标题与一句指针，锚点不断。
- **回滚**：整批一条 commit（超 30 文件时第二条以 `批次 640 续：` 开头），`git revert <hash>` 回到 639 状态；指纹文件与登记表随批回退。

## 附：本批不做

- 不重建 `S14` 的 27 条对账（只新增 2 族）。
- 不给 `B-639-2` 的 5 红开口子（表格结构化须支书授权）。
- 不把 `B-`/`L-` 纳入机检（台账自管，见注册表 §六）。
- 不动 `ARCHITECTURE §十`（它管文件权威，本批管事实值，两者互补不重叠；在 `SSOT_REGISTRY §五 边界` 写明分工）。
