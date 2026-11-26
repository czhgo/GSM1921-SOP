# 判例 ↔ 守卫 AI 逐条核对（批次 641 · `D-940`；承接 `B-632-1`）

> **口径**：本表由 AI 逐条读「判例结论」与「守卫断言原文」后判定，**不依赖脚本字符串匹配**。三档：**真覆盖**（断言直接判该结论）/ **部分覆盖**（只判一部分，余项人工核）/ **无覆盖**（判人工核，写复评触发）。
> 脚本 `server/scripts/case-guard-coverage.mjs` 只用于复算读数；它的三分类里「部分覆盖」会并入「有机检」，故本表额外标出余项。
> 核对对象：`B-632-1` 记录的 27 条「仅人工核」判例（63 条总数中的其余 36 条此前已判有机检，不在本表复查）。

| 判例 | 结论（一句话） | 候选守卫 | AI 判定 | 依据（断言原文片段 / `file:line`） |
|---|---|---|---|---|
| CASE-INST-001 | 匿名反馈对工作人员隐藏提交人，真实身份只留服务端受保护字段 | `issue-anonymity` | 真覆盖 | `server/test/issue-anonymity.test.mjs:107` ①「提交回执脱敏 · 存储层记真身」；`:134` 断言 `_realPersonId` 必在场；`:137` 其余身份键不得出现；`:150-151` 支书视角不含身份键 |
| CASE-INST-002 | 建议处置与品牌认定归支委会（支书主持，副支书同权） | `agenda-classify` | 部分覆盖 | 上会类型同源有断言（`agenda-classify` 两端一致）；「职权归属 / 谁主持」无断言 · 人工核 |
| CASE-INST-003 | 过程时限属可配置制度参数，母本数字即默认值 | — | 人工核（写抽查判据） | 未找到「代码默认值 ≡ 母本表格数字」的断言；抽查判据＝改参数默认值时比对代码与母本表 · 复评触发＝下次动该参数 |
| CASE-INST-004 | 字数属支部可调，推导项必须标注「依族例登记」 | — | 人工核（写抽查判据） | 同上（字数表）；抽查判据＝改字数表时核对「依族例登记」标注 · 复评触发＝下次动字数表 |
| CASE-INST-005 | 不硬凑缺键，另立 `§9h` 把 config 写权文档化 | `write-policy-matrix` ＋ `permission-gate` | 部分覆盖 | 矩阵 163 条与运行期路由相等有断言（`write-policy-matrix` R2）；「`§9h` 语义与副支书同权」无断言 · 人工核 |
| CASE-DESIGN-001 | 链接色不承担「跳转」语义 | `link-color-guard` | 真覆盖 | `color-ratchet-guard.test.mjs:1787` L2「纯文本链接不得用 Tailwind 蓝」；`:1805` L3「`.link` 单一源：色取 `--color-link`」 |
| CASE-DESIGN-002 | 中性控件按下不得闪红（三源分色） | `style-ratchet-guard` | 真覆盖 | `style-ratchet-guard.test.mjs:2439` 断言 `--surface-active` 存在且不得为红（`:2434` 注释即本判例病灶） |
| CASE-DESIGN-003 | 按压反馈禁用位移 | `style-ratchet-guard` | 真覆盖 | `:2452` H7「按压反馈唯一源：反馈档 + 1px 内阴影，且无位移 / 缩放」 |
| CASE-DESIGN-004 | 选中态不得借用 hover / active 灰底 | `hover-state-guard`（并入 style-ratchet） | 真覆盖 | `:2216` 归并件声明 hover / active / selected 三态；`:2695` 断言 `.list-row[data-selected="true"]` 选中规则存在 |
| CASE-DESIGN-005 | 实底按钮 hover 不得落中性灰 | `color-ratchet-guard` | 部分覆盖 | `color-ratchet-guard.test.mjs:669-674` 断言 `strong-hover` 为第 9 token 且注入；**具体落色不落灰**无断言 · 人工核 |
| CASE-DESIGN-006 | 输入焦点不得「双答」 | `component-ratchet-guard` | 真覆盖 | `component-ratchet-guard.test.mjs:391` F2「`.input-flat:focus` 边框切主题色，零 outline / 零 box-shadow」；`:412` F3 键盘一致 |
| CASE-DESIGN-007 | 禁用与只读不得都用 opacity 压低 | `component-ratchet-guard` | 真覆盖 | `:438` F5「禁用 / 只读分态：两者都存在且声明不同（禁用灰底 / 只读透明边）」 |
| CASE-DESIGN-008 | 原生 select 不得出现第二套外观 | `component-ratchet-guard` | 真覆盖 | `:450` F6「select 统一：本地增强 / `data-cs-enhanced` / `.input-flat` 全局增强，例外逐条登记」 |
| CASE-DESIGN-009 | 过渡时长与属性散写 | `style-ratchet-guard` | 真覆盖 | `:3087` M2 时长白名单；`:3118` M3 属性白名单（不得 all / 布局属性） |
| CASE-DESIGN-010 | 活动类别色被状态色顶替 | `activity-tone-guard` | 真覆盖 | `activity-tone-guard.test.mjs:205` A2「类别徽章不得直接写 neutral/info」；`:240` A3 语义隔离 |
| CASE-DESIGN-011 | 深链落点不消费参数 | `navigation-guard`（合并 link-target / archive-deeplink） | 部分覆盖 | `navigation-guard.test.mjs:158` L6「裸文件名渲染 href/src 目标必须真实存在」——只判**落点存在**；「消费参数 / 失败可见提示」无断言 · 人工核 |
| CASE-DESIGN-012 | 通知点击落到工作台首页 | `navigation-guard`（合并 notice-deeplink） | 部分覆盖 | `navigation-guard.test.mjs:3` 归并来源含 `notice-deeplink-guard`；「`targetType+targetId` 必带、页面级兜底为 0」无断言 · 人工核 |
| CASE-DESIGN-013 | 会议状态「待召开」双状态机 | `state-enum-guard` | 真覆盖 | `state-enum-guard.test.mjs:221` G8「派生器单源：`deriveActivityStatus` / `deriveMeetingStatus` 必须导出，返回值 ⊆ 五态」；`:213` 禁止本地第二套 `meetingStatus()` |
| CASE-DESIGN-014 | 归档完成后才派生、无法销项的待办 | `todo-deriver-domain` | 部分覆盖 | `server/test/todo-deriver-domain.test.mjs:113` ②「活动归档 → prop archive 待办，domain=归档宣传」；「关闭条件未齐不生成 / 派生时点」无断言 · 人工核 |
| CASE-DESIGN-015 | 工作关系表 5 列、第 5 列全空 | `table-contract-guard` | 部分覆盖 | 结构与列宽有断言（T3「≥5 列须给 columns / colgroupHtml」）；「无内容列不保留列位」无断言 · 人工核 |
| CASE-DESIGN-016 | mock 种子写入派生结果字段 | `mock-api-parity-structure` | 部分覆盖 | `mock-api-parity-structure.test.mjs:325` S5「50 表契约 required / enums 与落库行一致」——判**结构一致**；「种子不得存派生结果」无断言 · 人工核 |
| CASE-DESIGN-035 | 公共门厅未登录不出现支部名与成员字段 | `public-portal-leak-guard` | 真覆盖 | `public-portal-leak-guard.test.mjs:105` ②「静态扫描投影函数体与 `res.json` 不含敏感键」；`:129` ③ 运行期毒行「敏感键一个不漏不出去」 |
| CASE-AI-001 | 前序总结说完成，实测 7 处遗漏 | — | 过程纪律 | 判的是「过程怎么做」而非产物状态；断言只能测形式、会变假绿 · 抽查判据＝接续会话先 Grep 复核 |
| CASE-AI-002 | 「听起来合理」不能当制度依据 | — | 过程纪律 | 同上 · 抽查判据＝制度性表述必须给母本出处 |
| CASE-AI-003 | 改名只改文件名，引用残留 | `doc-lifecycle` | 部分覆盖 | R1/R2 判「带符号引用可解析」；「旧标识一次清零」人工核 · 复评触发＝下次改名 |
| CASE-AI-004 | 破坏性脚本必须单次执行、执行前备份、脚本内守卫 | — | 过程纪律 | 同上 · 抽查判据＝脚本含存在性守卫且执行前有备份 |
| CASE-AI-005 | e2e 必须走前端数据层，不得直打快照接口 | — | 过程纪律 | 同上 · 抽查判据＝e2e 变更里不出现直打 `/api/v1/snapshot` 的写入 |

## 汇总

| 判定 | 条数 | 判例 |
|---|---|---|
| 真覆盖 | 12 | INST-001 / DESIGN-001 / 002 / 003 / 004 / 006 / 007 / 008 / 009 / 010 / 013 / 035 |
| 部分覆盖 | 9 | INST-002 / INST-005 / AI-003 / DESIGN-005 / 011 / 012 / 014 / 015 / 016 |
| 人工核（写抽查判据） | 2 | INST-003 / INST-004 |
| 过程纪律（不可机检） | 4 | AI-001 / 002 / 004 / 005 |

> 合计 27。**部分覆盖**在 `case-guard-coverage.mjs` 里会并入「有机检」，故脚本读数会大于「真覆盖」条数；台账以本表为准，脚本只做复算。

## 复核修订（批次 642）

上一轮（批次 641）判出「9 条仅人工核」，其中 3 条经复核属误判，原因与更正如下：

- **误判原因**：只按判例的「证据指针」字段判断有无对应守卫，未进测试文件读断言原文；`INST-001` 的证据指针只写了制度文档，而 `issue-anonymity.test.mjs` 的 ① 已逐项断言（提交回执脱敏 / 存储层必含真身 / 党委空列表 / 支书视角不含身份键）。
- **更正 1**：`CASE-INST-001` → **真覆盖**（`issue-anonymity.test.mjs:107/134/137/150-151`）。
- **更正 2**：`CASE-DESIGN-014` → **部分覆盖**（`todo-deriver-domain.test.mjs:113` ② 判「归档 → 党委归档待办派生与域归属」）。
- **更正 3**：`CASE-AI-003` → **部分覆盖**（`doc-lifecycle` R1/R2 判引用可解析）。
- **余 6 条不改判**：`INST-003` / `INST-004` 属母本数字与代码取值的一致性，不写断言（会随制度调整变假绿），改登记**抽查判据**；`AI-001/002/004/005` 判的是过程怎么做，断言只能测形式，登记**过程纪律**。
- **原则**：机检只负责定位问题；改正由 AI 按原则 / 规则 / 判例执行，不为覆盖而堆断言（`CLAUDE.md H25`）。

