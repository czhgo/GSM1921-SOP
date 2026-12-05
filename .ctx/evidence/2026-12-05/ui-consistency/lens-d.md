# lens D · 无障碍 / 键盘 / 命中区

- 覆盖：46 页签 + 25 HTML + 387 源文件静态扫描。
- 一致：6 类（25/25 静态页有 skip-link；登录/检索输入有 label；全局 Enter/Space 委托；折叠 aria-expanded 0 缺；role=tab 0 缺；纯图标按钮 0 缺）。
- 不一致：3 类 / 79 处；冲突：4；无规则：2。P0=0，P1=11。

## P1

1. `docs/help.html:310` — `<section>` 无 aria-label / aria-labelledby，仅内嵌 h2。
2. `docs/help.html:667/777/1902` — 另外三处匿名 section。
3. `components/sections/help-catalog.js:88` — 动态 section 只有 id 无名称。
4. `components/governance/wizard/org-setup-wizard.js:308` — `<section class="org-config-page">` 无名称。
5. `org/taskforce-tab-blocks.js:81` — 运行时被注入 `taskforce-tab-drawer.js:127` 的 section 内，构成嵌套（静态 A3 按文件、A10 不开抽屉，漏判）。
6. `panels/workgroup-member-editor.js:75/94` — 经 `taskforce-tab-blocks.js:222` 渲染进同一抽屉 section，同源嵌套。
7. `components/feedback/issue-detail.js:121` — textarea 仅 placeholder，无标签。
8. `disc/inspection-tab.js:614` — 逐人考察 textarea 无标签。
9. `pages/thought-report-entry.js:175/186` — 打回意见 / 重交正文 textarea 无标签。
10. `feedback/issue-dispatch-view.js:296/373/461` — 评论输入仅 placeholder。
11. 命中区：269 个 <44 读数来自 2026-10-31 旧快照，新增控件无回归口径。

## P2

- `help.html:339` 起 20 张内容表 `<th>` 无 scope；`org-setup-wizard.js` 手写表同缺。
- `org-setup-wizard.js:494` — `type=file class=hidden` 被 A2 计为无标签（静态误报边界）。
- `a11y-baseline.mjs` 记 labels 82 / sections 18 / roleButtons 4，实测 71 / 6 / 3，未下调。

## 冲突

- A2/A3/A5 写“必须/为 0”，基线却允许 82/18/4 长期为绿。
- 静态按文件判 vs 运行时全局 Enter/Space 委托（`bootstrap.js:92-102`），3 处可点行被误判。
- SD-313 要求同页不嵌套，A3 只按单文件栈深度、A10 只 6 页，跨文件组合漏检。
- 命名规范与守卫计数口径不一致（基线只减不增，无下调节点）。

## 无规则

- 帮助页静态内容表的 scope/caption 无判据（SD-315 只管数据表组件）。
- 非模态抽屉（专班详情）焦点模型无条款。
