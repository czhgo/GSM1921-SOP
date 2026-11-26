# 判例 ↔ 守卫 AI 逐条核对（批次 641 · `D-940`；承接 `B-632-1`）

> **口径**：本表由 AI 逐条读「判例结论」与「守卫断言原文」后判定，**不依赖脚本字符串匹配**。三档：**真覆盖**（断言直接判该结论）/ **部分覆盖**（只判一部分，余项人工核）/ **无覆盖**（判人工核，写复评触发）。
> 脚本 `server/scripts/case-guard-coverage.mjs` 只用于复算读数；它的三分类里「部分覆盖」会并入「有机检」，故本表额外标出余项。
> 核对对象：`B-632-1` 记录的 27 条「仅人工核」判例（63 条总数中的其余 36 条此前已判有机检，不在本表复查）。

| 判例 | 结论（一句话） | 候选守卫 | AI 判定 | 依据（断言原文片段 / `file:line`） |
|---|---|---|---|---|
| CASE-INST-001 | 匿名反馈对工作人员隐藏提交人，真实身份只留服务端受保护字段 | — | 无覆盖 → 人工核 | 未找到能直接判「接口不返回 `_realPersonId`」的断言；复评触发＝下次改反馈接口 / 导出 |
| CASE-INST-002 | 建议处置与品牌认定归支委会（支书主持，副支书同权） | `agenda-classify` | 部分覆盖 | 上会类型同源有断言（`agenda-classify` 两端一致）；「职权归属 / 谁主持」无断言 · 人工核 |
| CASE-INST-003 | 过程时限属可配置制度参数，母本数字即默认值 | — | 无覆盖 → 人工核 | 制度参数默认值属文本口径；复评触发＝下次改该参数或加可调项 |
| CASE-INST-004 | 字数属支部可调，推导项必须标注「依族例登记」 | — | 无覆盖 → 人工核 | 文本口径；复评触发＝下次改字数表或推导项 |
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
| CASE-DESIGN-014 | 归档完成后才派生、无法销项的待办 | — | 无覆盖 → 人工核 | 未找到判「派生时点 / 关闭条件未齐不生成待办」的断言；复评触发＝下次改归档或待办派生 |
| CASE-DESIGN-015 | 工作关系表 5 列、第 5 列全空 | `table-contract-guard` | 部分覆盖 | 结构与列宽有断言（T3「≥5 列须给 columns / colgroupHtml」）；「无内容列不保留列位」无断言 · 人工核 |
| CASE-DESIGN-016 | mock 种子写入派生结果字段 | `mock-api-parity-structure` | 部分覆盖 | `mock-api-parity-structure.test.mjs:325` S5「50 表契约 required / enums 与落库行一致」——判**结构一致**；「种子不得存派生结果」无断言 · 人工核 |
| CASE-DESIGN-035 | 公共门厅未登录不出现支部名与成员字段 | `public-portal-leak-guard` | 真覆盖 | `public-portal-leak-guard.test.mjs:105` ②「静态扫描投影函数体与 `res.json` 不含敏感键」；`:129` ③ 运行期毒行「敏感键一个不漏不出去」 |
| CASE-AI-001 | 前序总结说完成，实测 7 处遗漏 | — | 无覆盖 → 人工核 | 方法类（对话总结复核）；复评触发＝下次出现「按总结续做」的任务 |
| CASE-AI-002 | 「听起来合理」不能当制度依据 | — | 无覆盖 → 人工核 | 方法类；复评触发＝下次写制度性表述 |
| CASE-AI-003 | 改名只改文件名，引用残留 | — | 无覆盖 → 人工核 | 方法类；相邻机检为 `doc-lifecycle` R1/R2（引用可解析），但「改名一次清零」仍靠人工核 |
| CASE-AI-004 | 破坏性脚本必须单次执行、执行前备份、脚本内守卫 | — | 无覆盖 → 人工核 | 方法类；复评触发＝下次写批量改写脚本 |
| CASE-AI-005 | e2e 必须走前端数据层，不得直打快照接口 | — | 无覆盖 → 人工核 | 方法类；复评触发＝下次新增 e2e |

## 汇总

| 判定 | 条数 | 判例 |
|---|---|---|
| 真覆盖 | 11 | DESIGN-001 / 002 / 003 / 004 / 006 / 007 / 008 / 009 / 010 / 013 / 035 |
| 部分覆盖 | 7 | INST-002 / INST-005 / DESIGN-005 / DESIGN-011 / DESIGN-012 / DESIGN-015 / DESIGN-016 |
| 无覆盖（人工核） | 9 | INST-001 / INST-003 / INST-004 / DESIGN-014 / AI-001 / AI-002 / AI-003 / AI-004 / AI-005 |

> 合计 27。**部分覆盖**在 `case-guard-coverage.mjs` 里会并入「有机检」，故脚本读数会大于「真覆盖」条数；台账以本表为准，脚本只做复算。
