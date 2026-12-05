# lens B · 组件 / 表单 / 交互

- 覆盖：46/46 页签（79 个 tab JS）、25 个 HTML、30 个页面入口；深读 24 文件；全量模式扫描 + 棘轮对照。
- 一致：12（forms / badges / empty-state / list-row / pager / matrix / pickers / modal / filter-bar / custom-select 单一源；按钮四档；嵌套交互白名单双向一致）。
- 不一致：14；冲突：2 组；无规则：3。

## P1

1. `org/inspection-tab.js:166` — `tr` 有 `tabindex` 但仅 click，无 Enter/Space → DS_03 §4.20.4。
2. 18 处手写卡头 `<h3>`：`activity-entry-taskforce.js:205/213/220`、`activity-materials-entry.js:145/165/179`、`activity-entry.js:481/494/500`、`branch-config-entry.js:82/102` 等；守卫只匹配 `<h3 class=`（`style-ratchet-guard.test.mjs:3633`）。
3. `party-committee/content-tab.js:391-394/588-591` — 4 处校验用变量 `invalid` 传 toast，未登记 `form-loop-registry`。
4. `org/member-flow-tab.js:397-399` — `_showFlowFieldError` 内联报错未登记。
5. `leader/write-tab.js:1154` — `throw new Error('…请填写…')` 未登记（同文案 `calendar-tab-write-form.js:326` 已登记）。
6. `secretary/workforce-panel.js:79-80` — 两个原生 select 无 label / aria-label。
7. `settings-entry-policy.js:510/548/556` — 数字 input 无标签，同卡 `:541` 已用 `textInput({ariaLabel})`。
8. `leader/attendance-tab.js:153-154` — `<label>` 无 `for`、select 无 id（同类 `org/inspection-tab.js:62-63`、`notification-tab.js:148`）。

## P2

- 手拼徽章存量：`activity-entry-taskforce.js:208/215/225/226`、`taskforce-view.js:294`、`workgroup-member-editor.js:18/45/56`（基线内）。
- `dashboard/gallery.js:158` — 手写“暂无活动照片”，同文件 `:137` 已用 `emptyStateHtml`。
- `org/talent-tab.js:220` — `role="button"` 卡但 `.talent-card` 无样式、无 hover。
- `person-entry.js:410` — `window.alert` 校验提示。
- `org/taskforce-tab.js:167` — 自建 fixed 侧抽屉，不复用 `modal.js`。
- `issue-dispatch-view.js:316` — 同一 `(file,line)` 重复登记两条。

## 冲突

- 按钮高度三套口径：`DS_03:119` / `:1302` / `:1335-1337`。
- 输入高度两套：`DS_03:227,234`（38px）vs `:1333`（40px）。

## 无规则

- 布局中立 `textarea` 无单一源（`forms.js:9` 只有 `textareaField`，`style-baseline.mjs:803` 自承）。
- 固定侧抽屉（非 modal、非内联面板）无体例（`DS_03:1122` 排除）。
- `window.alert` 错误提示未收口（`DS_03:1150` 只规定 confirm→confirmDanger）。
