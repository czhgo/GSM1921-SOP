# lens A · 版式 / 密度 / 首屏

- 覆盖：46 个注册页签全部对照 `TAB_BLOCK_BASELINE`；8 个工作台外壳；17 个根页；深读 14 页。
- 一致：18（容器五档全命中；表格均有滚动容器；窄屏降级 4 例；9 条 >4 块 reason 非空）。
- 不一致：5（P1 3 / P2 2）。
- 冲突：4；无规则：3。

## P1

1. `docs/src/entries/tabs/disc/inspection-tab.js:111` — 口径说明在筛选条（:114）与总表（:122）之前且未折叠，主对象被压后 → DS_05 §10.5 B-1（`DS_05:137`）。
2. `docs/src/entries/tabs/leader/attendance-tab.js:185-190` — 长导语 `LEADER_SCOPE_DESC_HTML`（:56）整段在表单与考勤表前 → B-1。
3. `docs/src/entries/tabs/disc/inspection-tab.js:114,130,212` — 同页并存静态“人视图”筛选条、督办内建条、总表引擎条，违反“一页一个筛选条” → SD-510 / M3（`DS_06:53,155`）。

## P2

4. `docs/src/entries/tabs/prop/kanban-tab.js:59-62` — “去档案归档”单链接独立成条、与页头并列，可并入卡头 → DS_06 原则 8/10。
5. `docs/src/entries/pages/activity-materials-entry.js:219` — 步骤条 `grid grid-cols-3` 无断点降级 → DS_06 原则 9。
6. `docs/src/entries/tabs/org/inspection-tab.js:206,210` — 详情键值 `grid grid-cols-2` 无断点。
7. `server/test/style-baseline.mjs:881-883` — baseline 的 blocks 含页头而 SD-509 不计页头，登记值恒多 1（记账口径）。

## 冲突

- `DS_06:125` 写“只处理 6 个超 4 块页签”，现状 9 条（页头不计仍 5 条）。
- `DS_06:23` 原则 4“选择器不单独成块” vs `style-baseline:963-966` 把 disc.attendance 分段条计为顶层块。
- `DS_02:269-275` activity/taskforce 为 48rem vs `DS_06:96` SD-514 要求主体 ≥1024 双列；实测 48rem。
- `server/scripts/audit/catalog.mjs:88,94` 注释“45 项”与 `:18 CATALOG_SIZE=46` 不一致。

## 无规则

- `docs/help.html:34,286` 起：文档页“说明即正文”，B-1 无主对象二分。
- `docs/settings.html:42`：页级左分组 + 右内容两栏无 SD 编号。
- “去向条 / 与页头并列的单链接”是否计顶层块，SD-509 未定义（prop.kanban 按块计）。

## 未覆盖

- 其余 38 页签未逐行读 render；17 独立页未核 JS 注入后的真实首屏顺序；未起真机、未做 390/1440 DOM 实测。
