# lens E · 规则 / 判例完备性

- 覆盖：14 个规则文件 + 9 个守卫/基线 + 5 个实现取证。
- 判定：一致 4 / 不一致 5 / 冲突 3 / 无规则 5；另守卫盲区 7、文档缺口 1。

## P1

1. 【无规则】“信息流”卡新增但全站无 SD：`work-overview-secretary.js:3,121`，content 全库无“信息流”设计条文。
2. 【无规则】“下位待办只读督办”无 SD：`work-overview-secretary.js:51`，content 全库无“下位”字样。
3. 【冲突】双栏被 DS_02 G-4 禁止（`:284`）却由 `ui-first-screen-order.test.mjs:107` 强制另一套双栏；`style-ratchet-guard.test.mjs:1422` C0 只查 `.card-grid`。
4. 【冲突】空态两套：`DS_03:774` C6（≤30 字 + 为什么空 + 下一步）vs `DS_06:46`（最近 3 条 + 1 动作），后者无守卫。
5. 【冲突】H1 三套：`DS_03:1091` / `AUDIT_CANON:23` / `UI_REVIEW_CHECKLIST:32`。
6. 【不一致】D-935 被误引为设计裁定：`DS_03:598`、`DS_06:89,102`；实际 D-935 是提交/推送纪律（`2026-11-DECISION_LOG.md:376`）。
7. 【守卫盲区】`filter-row::S15` 只读 2026-11-01 旧证据（`filter-row.test.mjs:462-463`）。

## P2

- 下位导航胶囊无 SD（`work-overview-secretary.js:17-29`）。
- 只读文案无 DS/SD，仅 `CLAUDE.md:228`；`activity-view.js:171`、`insight-view.js:109` 硬编码。
- 角色卡命名无单一源（`login-entry.js:111-120`）。
- 守卫编号漂移：`DS_06:39,136` / `DS_03:1548` 写 F6–F9，`AUDIT_CANON:42` / `TAB_AUDIT_PLAYBOOK:50` 写 F6–F10；`CASES.md:448` 明确 F10 不属块数。
- `UI_REVIEW_CHECKLIST:24` “一 tab 内卡片恰 1 个 H2”表述错位。
- `CASES.md:331`（CASE-029）证据仍指已改的 `taskforce-view.js` / `workgroup-view.js`。
- `CASES_INDEX.md:98` 记 design 46 条，实有 47（总数 65 应为 66）。
- `DS_03:438-440` 引三 token `--accent-org-commissioner` 等，`styles.css` 零命中。
- 守卫盲区：F12 只查 4 个 record 文件；`copy-guard` 判红面不含治理视图；`HAND_SPAN_RE` 只认双引号 `class="…text-xs…"`；`style-ratchet` 只禁 9/10px 任意值；`component-ratchet` 任意 `hidden` 免 width/height；`TAB_AUDIT_PLAYBOOK:55` F6 空态只 P2 待人工确认。
- `PRODUCT_IA.md` 无“信息流 / 任务流 / 下位”条目。

## 一致

- SD-510 / SD-511 / SD-512 / SD-509 本身在 DS、清单、AUDIT_CANON、守卫四处同口径（仅编号范围有误）。
