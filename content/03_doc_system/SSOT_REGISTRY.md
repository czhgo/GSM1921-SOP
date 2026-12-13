---
title: "SSOT 事实登记表（允许重复的唯一条件）"
type: index
role: "[工程师]+[AI]"
last_updated: "2026-12-14"
status: active
related_files: [OPERATIONS_GUIDE.md, ARCHITECTURE.md, NUMBERING_REGISTRY.md, content/05_ai_coding/TEST_AND_VERIFICATION.md, server/test/doc-consistency.test.mjs]
---

# SSOT 事实登记表

> **本文件回答什么**：同一个事实值**为什么可以在多个文件出现**、出现在哪些文件、由谁对账。任一处出现不在本表登记范围内，`doc-consistency::S23` 判红。
> **不回答什么**：原则与判定（→ [OPERATIONS_GUIDE.md §1.5](OPERATIONS_GUIDE.md)）；哪个文件是谁的母本（→ [ARCHITECTURE.md §十](ARCHITECTURE.md#十单一事实源注册表与权威源治理)）；编号（→ [NUMBERING_REGISTRY.md](NUMBERING_REGISTRY.md)）。
> **谁什么时候读**：`[工程师]+[AI]`。**要在一份文档里写下某个数字 / 枚举 / 阈值之前**，先查本表：已在册⇒照写（有对账）；不在册⇒要么改指针，要么补对账并加一行。
> **机检**：`node server/scripts/audit/ssot-audit.mjs --check`（并入 `doc-consistency::S23`）。

---

## 一、原则（指针，不复述）

- 唯一源给值，其余位置给指针；判断句式「删掉这句，读者会失去信息，还是只是少一次跳转」→ 见 [OPERATIONS_GUIDE.md §1.5](OPERATIONS_GUIDE.md)。
- 文件权威（母本→子本）→ 见 [ARCHITECTURE.md §十](ARCHITECTURE.md#十单一事实源注册表与权威源治理)。本表与它分工：**它管「文件之间谁说了算」，本表管「同一个值可以在几处出现」**。

## 二、判定（布尔）

- **允许复述 ⇔ 有对账守卫 ∧ 已登记**（两条缺一不可）。
- **允许原样保留旧值**：① 带「旧 / 已退役 / 归档 / 不再作为现行口径」限定；② 带 `D-xxx` 的裁定沿革；③ 在 `.ctx/logs/**`、`archive/**`、`.ctx/evidence/**`。
- **口径**：本表只登「给人读的文档里的事实值（计数 / 枚举 / 阈值 / 分数）」；代码注释里的临时读数、测试断言内的期望值、日志与档案不登记。

## 三、事实登记表（机器解析段）

> 列义：`匹配式` 是识别该事实的正则；`唯一源` 形如 `文件::导出符号`；`对账守卫` 形如 `测试文件::断言标签`；`状态` ∈ `active` / `legacy`（legacy＝历史值，只核「出现处」不核守卫）。

| 事实 | 匹配式 | 唯一源 | 允许出现处 | 对账守卫 | 状态 |
|---|---|---|---|---|---|
| 注册页签数 46 | `(?<!\d)46\s*(?:个)?页签` | `server/scripts/audit/catalog.mjs::TAB_CATALOG` | `content/04_web_design/design-system/DS_03_COMPONENTS.md`、`content/04_web_design/design-system/DS_06_LAYOUT_AND_DENSITY.md`、`content/05_ai_coding/AUDIT_CANON.md`、`content/05_ai_coding/GUARD_INVENTORY.md`、`content/05_ai_coding/TAB_AUDIT_PLAYBOOK.md`、`content/05_ai_coding/README.md`、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ENGINEERING_ASSESSMENT.md` | `server/test/doc-consistency.test.mjs::S14【注册页签数】` | active |
| 写口矩阵 163 条 | `(?<!\d)163\s*条` | `server/security/write-policy-matrix.mjs::WRITE_POLICY_MATRIX` | `README-server.md`、`.ctx/ACTIVE_CONTEXT.md`、`.ctx/ACTIVE_RULINGS.md`、`.ctx/ENGINEERING_ASSESSMENT.md` | `server/test/doc-consistency.test.mjs::S14【写口矩阵条数】` | active |
| 角色键 13 键 | `(?<!\d)13\s*键` | `docs/src/core/domain/constants.js::ROLE_KEYS` | `content/02_institution/SYSTEM_ROLE_PERMISSION.md`、`content/04_web_design/data/DATA_MODEL.md`、`README-server.md` | `server/test/doc-consistency.test.mjs::S14【角色键数（合计）】` | active |
| 旧 67 页签台账（已退役） | `(?<!\d)67\s*页` | —（历史值，无唯一源） | `content/03_doc_system/OPERATIONS_GUIDE.md`、`content/05_ai_coding/GUARD_INVENTORY.md`、`content/05_ai_coding/TAB_AUDIT_PLAYBOOK.md` | 无（例外形态①：三处均带「旧 / 归档 / 不再作为现行口径」限定） | legacy |
| 测试断言预算 267 / 915 | `(?<!\d)(?:26\d|9[0-9]{2})\s*断言` | `server/test-tier-registry.mjs::DAILY_TEST_BUDGET`＋`GUARDS_TEST_BUDGET` | `.ctx/ACTIVE_CONTEXT.md`、`.ctx/ENGINEERING_ASSESSMENT.md` | `server/test/doc-consistency.test.mjs::S14【测试断言预算】` | active |

### 为什么只有五行（不登记的事实）

| 事实 | 实测出现处 | 为什么不进表 |
|---|---|---|
| 页面数 26 | 1 处（`.ctx/ACTIVE_CONTEXT.md`） | 已是单处，无需「允许重复」 |
| 资源表数 50 | 1 处（`.ctx/ACTIVE_CONTEXT.md`） | 同上 |
| 六维分数 78/77/75/70/72/70 | `.ctx/ACTIVE_CONTEXT.md`、`EA §一`、`.ctx/ACTIVE_RULINGS.md` | 已有专属守卫 `ctx-hygiene-guard::⑫`（三处一致）＋ `evaluation-asset-guard::⑤`；再进本表＝同一事实两套守卫，违反 `H30` 先删后加 |
| 决策日志条数 / 末条编号 | 3 处（`ACTIVE_CONTEXT` / `EA` / `DECISION_LOG.md`） | 已有 `S14` 四条 `eq` 对账；`11x 条` 的正则会把「113 条 file 字段」「134 条路由」等无关事实误并，故不设正则 |
| 各文档断言数、基线数 | 分散 | 属「代码注释 / 测试断言」口径，本表边界（§二）已排除；**预算常量值已单列在册**（见上表「测试断言预算」行），此处指各文档里分散的断言计数 |

## 四、整改记录

| 批次 | 事实 | 改了什么 | 读数 |
|---|---|---|---|
| 640 | 注册页签数 | `DS_03` SD-509 行、`GUARD_INVENTORY` 两处、`README` 两处的页签数 45 → **46** | `TAB_CATALOG.length = 46`、`TAB_BLOCK_BASELINE = 46` |
| 640 | 注册页签数 / 写口矩阵 | `S14` 新增两族 `eq`（此前无对账） | 见 `doc-consistency::S14` |
| 640 | 旧 67 页签台账 | 不改正文，登记为 `legacy`（三处均带「旧 / 归档」限定） | 3 处 |
| 642 | 测试断言预算 | 新增登记（daily 263 / guards 915，静态 `test()` 调用点口径）；`ACTIVE_CONTEXT` / `EA` 四处读数改准，`S14` 新增 `【测试断言预算】` 一族两处 `eq` | 见 `doc-consistency::S14` |

## 五、边界（本表不假装覆盖什么）

1. **不判语义**：同一事实在两处写了不同口径但都能匹配正则时，本表只核「出现处集合」，数值对错由对账守卫判。
2. **不判代码注释与测试期望值**（§二 口径）。
3. **不判历史**：`logs/`、`archive/`、`evidence/` 一律不扫。
4. **不替代 `ARCHITECTURE §十`**：文件权威仍归 §十；本表只解决「值可以出现在几处」。
5. **新增事实的流程**：先确认它真的「值得重复」（删掉会不会丢信息）→ 写进 §三（匹配式 ＋ 唯一源 ＋ 出现处 ＋ 对账守卫）→ 在 `S14` 或对应守卫补对账 → 同批跑 `ssot-audit --check`。
