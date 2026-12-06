# harden-mobile-and-primary-actions

> 原目录 `2026-10/specs/harden-mobile-and-primary-actions/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 移动端与主动作硬化 Spec

## Why

三路独立审计（web-design-guidelines / design-with-taste / frontend-design）给出高置信共识：桌面秩序已明显改善，但 **390px 表格失守、1440/390 页签被裁、待答复被折叠、指标重复且重心错、选人是假模态、行内动作仍等权**。这些不是审美偏好，而是任务可达性与主次问题。

## 已裁定

| 岔路口 | 裁定 |
|---|---|
| 390px 表格 | **卡式行**：≤640px 每行「标签：值 + 行尾动作」，桌面保留表格 |
| 主 CTA 颜色 | **角色色全强度**：主按钮用当前角色主题色，不再与深灰混成泥褐；金仍是金，红仍是红 |
| 待答复首屏 | **默认露 2 条**：其余与未读通知仍收起 |
| 页签溢出 | **渐隐 + 箭头**：保留现有 tab 尺寸/选中态，只补可发现性 |

## What Changes（Phase 1 · P0）

- **响应式表格**：`.data-table` 在 ≤640px 转为卡式行；每个 `<td>` 带 `data-label`；首列变行标题，末列动作保留在行尾。
- **页签溢出**：`.ws-tab-scroll` 保留外观，增加右侧渐隐与左右箭头；箭头只在可滚时出现。
- **待答复**：折叠条默认展开，前 2 条待答复可见；未读通知作为二级折叠；其余待答复进「查看全部」。
- **主 CTA**：`.btn-accent` 背景改 `var(--app-accent)` 全强度；白字对比度不足时用 `--app-accent-strong` 微调。
- **选人面板**：补焦点陷阱、`body` 锁滚动、resize/orientationchange 重定位；保留 40px 行与无头像。
- **指标去重**：删「待我处理」卡头/卡尾重复计数；「在办」降为脚注级；逾期口径标注「全口径」或「待办口径」。
- **行内动作**：党小组「设/改 + 更多（改名/解散）」；支委会「改派 + 更多（撤销）」；待办保持 1 主 + 更多。
- **首页深链**：`完整日历 →` 落 `calendar`，`查看全部 →` 落当前角色的工作组页；禁止静默回退到「今天」。

## 不在本批

- 不改品牌、不换字体、不重做页签外观。
- 不把活动风采/gallery 的渐变与图片问题塞进本批（列入 Phase 2）。
- 不做全站 68 页签一次性迁移。

## Impact

- `docs/src/styles.css`
- `docs/src/components/ui/data-table.js`
- `docs/src/components/shell/tab-bar.js`
- `docs/src/components/record/{todo-tab-shell,report-inbox,todo-list}.js`
- `docs/src/components/governance/{work-overview,person-picker}.js`
- `docs/src/entries/tabs/secretary/{group-progress-tab,committee-meeting-tab}.js`
- `docs/index.html`、`docs/src/entries/pages/main-entry.js`
- `server/test/**`

## ADDED Requirements

### Requirement: 窄屏表格卡式行

≤640px 时，数据表 SHALL 转为卡式行：每行一个对象，`td` 前显示字段名，末列动作保留在行尾；不得把操作列滑出屏外。

#### Scenario: 390px 党小组
- **WHEN** 用户在 390px 打开党小组
- **THEN** 每行显示「党小组：第一党小组 / 负责人：组长 罗文杰 · 副组长 未设 / 人数：17 人 · 党员 9 / 状态：在册」，行尾有「设/改」「更多」

#### Scenario: 390px 支委会
- **WHEN** 用户在 390px 打开支委会
- **THEN** 每位委员一行，身份/来源/状态以「标签：值」呈现；改派与撤销可见可点

### Requirement: 页签溢出可发现

页签容器 SHALL 在可滚动时显示右侧渐隐与左右箭头；箭头不改变 tab 尺寸、选中态与顺序。

#### Scenario: 1440px 支书台
- **WHEN** 页签内容超出容器
- **THEN** 右侧出现渐隐与右箭头；点箭头滚动到「反馈管理」；滚到末端右箭头消失

### Requirement: 待答复首屏露 2

待办页的「待答复与未读通知」SHALL 默认展开，前 2 条待答复直接可见；其余待答复与未读通知折叠。

#### Scenario: 打开待办
- **WHEN** 用户进入待办
- **THEN** 首屏能看到 2 条待答复 + 各自「去处理」；未读通知仍收起；「我的待办」紧随其后

### Requirement: 主 CTA 角色色全强度

`.btn-accent` SHALL 使用 `var(--app-accent)` 全强度，不再与深灰混合；白字对比度不足时用 `--app-accent-strong`，不得回到泥褐色。

#### Scenario: 支书新建支委会
- **WHEN** 支书看到「新建线上支委会」
- **THEN** 按钮是角色红实底白字，不是 `#875711` 泥褐

### Requirement: 选人面板可达

选择人员面板 SHALL 有焦点陷阱、打开时锁 body 滚动、resize/orientationchange 重定位；Esc 关闭并回焦触发按钮。

#### Scenario: Tab 循环
- **WHEN** 用户连续 Tab
- **THEN** 焦点在面板内循环，不落到遮罩后的页面

### Requirement: 指标单点

「待我处理」SHALL 只在结论带出现一次；「在办」SHALL 降为脚注级，不与逾期争夺视觉重心；逾期口径 SHALL 标注清楚。

#### Scenario: 全局概况
- **WHEN** 页面加载
- **THEN** 第一眼是逾期与待我处理；「在办 230」不再最大；卡头/卡尾不再重复 29

### Requirement: 行内动作 1 主 + 1 次

党小组与支委会 SHALL 每行最多 1 个主行动 + 1 个「更多」；危险动作进「更多」并二次确认。

#### Scenario: 党小组行
- **WHEN** 支书看一行
- **THEN** 只看到「设/改」与「更多」；改名/解散在更多里

### Requirement: 首页深链正确

首页「完整日历」「查看全部」SHALL 落到当前角色真实存在的页签；不得静默回退到「今天」。

#### Scenario: 支书点完整日历
- **WHEN** 点击「完整日历 →」
- **THEN** 落到支书台「活动管理」日历视图，而不是「今天」

## Phase 2（P1，下一批）

- 活动风采去渐变、去整圈红边，改白卡 + 左侧类型色 + 状态徽章；无图改名「近期活动」。
- 页级标题统一：每个 tab 一个 H2，卡头降 H3；删重复说明行。
- 零值/空行处理：「0 今日 / 0 本周」隐藏或写「无」；全为「—」的行不渲染。
- 数字右对齐 + `tabular-nums`；表格状态列去重。

## P2 观察清单（本轮不执行，先落盘防止上下文丢失）

> 下列条目来自三路审计的 P2 与部分 P1；**不是本轮承诺**，只作为下一轮选题池。每项都保留证据，避免下一轮重新发现。

| # | 级别 | 问题 | 证据 | 可讨论方向 | 不做的风险 |
|---|---|---|---|---|---|
| P2-1 | P2 | `th` 缺 `scope="col"`，读屏列语义弱 | `components/ui/data-table.js` | 统一补 `scope`；或改 `role="columnheader"` | 表格可读性止步于视觉 |
| P2-2 | P2 | 仍有 `transition: all`，属性变化不可控 | `components/person-picker.css` | 收成 `background/border/transform/opacity` 白名单 | 主题切换或布局变化时抖动 |
| P2-3 | P2 | 首页 H2 与 H1 同名、党徽重复 | `docs/index.html` 头部 | 保留一个 H1；品牌区只留一个徽记 | 页面语义层级重复 |
| P2-4 | P2 | 10px 日历标签对比度 3.73:1 | `styles.css` 日历图例段 | 11px + 更深字色；或改状态点 + 文字 | 年长用户读不清 |
| P2-5 | P2 | “个人考勤 —”无空态说明 | 首页统计卡 | 写「本月无记录」；或隐藏该卡 | 用户以为数据坏了 |
| P2-6 | P2 | 28px 命中区偏小（更多/关闭） | 待办、弹窗 | 移动端提到 32–36px；桌面保留 28 | 触控误点 |
| P2-7 | P2 | 所有区块同款白卡同边距，层级只靠字号 | 概况/待办/支委会 | 次级区改 hairline 无卡分区；或保留一张主卡 | 页面平、没有呼吸 |
| P2-8 | P2 | 首页四统计卡蓝/金/红/绿，只有未读有状态语义 | `dashboard/stats.js` | 中性底 + 仅未读红；或统一角色色 | 颜色噪音回潮 |
| P2-9 | P2 | 首页 3 个活动铺满 31 格日历，右栏 6 行拥挤 | `calendar.js`、首页布局 | 默认列表；或缩成月历 + 当日列表 | 首屏信息过载 |
| P2-10 | P2 | 待办详情任务名排第三行 | `secretary/todo-tab.js` | 任务名置顶；详情用定义列表 | 扫读时找不到对象 |
| P2-11 | P2 | 活动风采标题 hover 变蓝，与主题色无关 | `dashboard/gallery.js` | 改中性下划线；或主题色下划线 | 多出第四种链接色 |
| P2-12 | P2 | “← 返回主页”是第四种蓝，且与侧栏首页重复 | `workspace/secretary.html` | 删除；或改中性文字链 | 入口重复、颜色噪音 |
| P2-13 | P2 | “在任/在册”整列同值，状态列冗余 | 支委会、党小组 | 只在异常时显示状态；正常态留空 | 表格宽度浪费 |
| P2-14 | P2 | 选人面板 top=8 盖住页头、双层遮罩 | `person-picker.js/css` | 贴触发行浮层；或居中 dialog + 单一遮罩 | 视觉上像坏掉 |
| P2-15 | P2 | 非交互卡片仍有 hover 红边（全局 `.card:hover`） | `styles.css` | 只给 `[data-interactive="true"]` 卡片 hover | 误以为整卡可点 |
| P2-16 | P2 | 活动卡无图却叫“活动风采”，6 张渐变底 | `dashboard/gallery.js` | 改名「近期活动」；白卡 + 类型色左条 | 名实不符、装饰压语义 |

### P2 建议的选题顺序（待讨论）

1. **先修“误以为坏了”类**：P2-4、P2-5、P2-14、P2-15。
2. **再修“重复/冗余”类**：P2-3、P2-7、P2-8、P2-12、P2-13、P2-16。
3. **最后修“可读性/操作精度”类**：P2-1、P2-2、P2-6、P2-9、P2-10、P2-11。

---

## tasks

# Tasks

- [x] Task 1: 响应式表格卡式行
  - [x] SubTask 1.1 `data-table.js` 输出 `data-label`：调用方给 columns 增加 `label`，`td` 渲染 `data-label`
  - [x] SubTask 1.2 `styles.css` 新增 `@media (max-width: 640px)`：`.data-table` 行转块，`td` 前后用 `data-label`，末列动作不再滑出
  - [x] SubTask 1.3 党小组表、支委会两张表、概况条线表补 `data-label`；390px 每行可读、动作可见
  - [x] SubTask 1.4 补守卫：四张表在 390px 不横向溢出；`td` 带 `data-label`
  - [x] SubTask 1.5 390 顶栏：动作区 `nowrap` / 收缩，品牌名不被压断；「我的档案」收进「更多」或只留图标

- [x] Task 2: 页签溢出渐隐＋箭头
  - [x] SubTask 2.1 `tab-bar.js` 在 `.ws-tab-scroll` 外包一层定位容器，右侧渐隐与左右箭头
  - [x] SubTask 2.2 箭头只在可滚时出现；点击滚动 240px；滚到端点隐藏对应箭头
  - [x] SubTask 2.3 不改 tab 尺寸、选中态、顺序与分组；六台 tab 外观保持现状
  - [x] SubTask 2.4 补守卫：tab-bar 含箭头与渐隐；不出现 tab 尺寸改动

- [x] Task 3: 待答复默认露 2
  - [x] SubTask 3.1 `todo-tab-shell.js` 折叠条默认展开；`report-inbox` embedded 模式限制前 2 条
  - [x] SubTask 3.2 未读通知作为二级折叠；「查看全部待答复」入口保留
  - [x] SubTask 3.3 首屏顺序仍为「待答复 2 条 → 我的待办」；390px 不挤出
  - [x] SubTask 3.4 补守卫：details 默认 open；embedded 限制 2；未读仍折叠

- [x] Task 4: 主 CTA 角色色全强度
  - [x] SubTask 4.1 `styles.css` `.btn-accent` 背景改 `var(--app-accent)` 或 `--app-accent-strong`；不再 mix `#1F2937`
  - [x] SubTask 4.2 校验支书红、组织蓝、宣传、纪检、组长、成员六种主题下白字对比度 ≥ 4.5:1
  - [x] SubTask 4.3 补守卫：`.btn-accent` 不得出现 `color-mix(... #1F2937)`；主按钮用角色色令牌

- [x] Task 5: 选人面板可达
  - [x] SubTask 5.1 `person-picker.js` 增加 Tab/Shift+Tab 焦点陷阱，循环在面板内
  - [x] SubTask 5.2 打开时 `body` 锁滚动；关闭恢复；Esc 关闭并回焦触发按钮
  - [x] SubTask 5.3 监听 resize/orientationchange 重定位；390px 面板不出屏
  - [x] SubTask 5.4 补守卫：源码含焦点陷阱/锁滚动/重定位关键字

- [x] Task 6: 指标单点与重心
  - [x] SubTask 6.1 `work-overview.js` 删除「待我处理」卡头/卡尾重复计数，只留结论带与「共 N 项」溢出行
  - [x] SubTask 6.2 「在办」降为 18px 脚注级或标签「在办（存量）」；不与逾期争最大
  - [x] SubTask 6.3 逾期口径标注：概况「全口径」、待办「待办口径」，避免 62/67 被误读为 bug
  - [x] SubTask 6.4 补守卫：首屏同一 metric 只出现一次；「在办」不再使用 26px 主数值档

- [x] Task 7: 行内动作 1 主 + 1 次
  - [x] SubTask 7.1 党小组操作列改「设/改 + 更多」；改名/解散进更多并二次确认
  - [x] SubTask 7.2 支委会操作列改「改派 + 更多」；撤销进更多并二次确认
  - [x] SubTask 7.3 待办保持 1 主 + 更多；不再新增并列动作
  - [x] SubTask 7.4 补守卫：四页每行可见动作 ≤ 2；危险动作在菜单内

- [x] Task 8: 首页深链与入口
  - [x] SubTask 8.1 「完整日历 →」按角色落 `calendar` / 对应日历页签；不再 `tab=activities`
  - [x] SubTask 8.2 「查看全部 →」落当前角色真实工作组页签（`taskforce` / `tf-view`），不再静默回「今天」
  - [x] SubTask 8.3 深链失败时给可见提示，不静默清空参数
  - [x] SubTask 8.4 补守卫：index.html 的 `data-ws-tab` 值命中各台注册页签

- [x] Task 9: 验证、版本与提交
  - [x] SubTask 9.1 运行新增守卫 + 模块装配 + 文档一致性 + 按钮/表格/间距/行容器守卫
  - [x] SubTask 9.2 真机 1440/390：四张表、页签箭头、待答复 2 条、主 CTA 颜色、选人焦点陷阱
  - [x] SubTask 9.3 版本戳升到 `20261018k`；按 Why / What / Verification / Boundaries 提交 commit

# Task Dependencies

- Task 1、2、4 是基础样式/壳体，先完成
- Task 3、5、6、7、8 可并行
- Task 9 依赖全部任务

---

## checklist

# Checklist

## 一、窄屏表格

- [x] 390px 党小组每行显示「标签：值」；「设/改」「更多」可见可点
- [x] 390px 支委会每行显示姓名/身份/来源/状态/动作；无竖排单字
- [x] 390px 概况条线表每行可读；无页面横向溢出
- [x] 桌面 1440 仍保留表格语义与列对齐
- [x] `td` 带 `data-label`；守卫通过
- [x] 390 顶栏品牌名不被压断；「我的档案」不再折成三行

## 二、页签溢出

- [x] 1440 页签可滚时右侧有渐隐与右箭头
- [x] 点右箭头能看到「反馈管理」；到末端右箭头消失
- [x] 390 页签可滚动，箭头不遮挡选中态
- [x] tab 尺寸、选中态、顺序、分组未改

## 三、待答复

- [x] 待办页折叠条默认展开
- [x] 首屏能看到 2 条待答复 + 各自「去处理」
- [x] 其余待答复与未读通知仍折叠
- [x] 「我的待办」紧随其后；390px 不挤出

## 四、主 CTA

- [x] `.btn-accent` 使用角色色全强度，不再是 `#875711` 泥褐
- [x] 支书红 / 组织蓝等六种主题下白字对比度 ≥ 4.5:1
- [x] 主按钮仍每屏最多 1 个
- [x] 守卫通过

## 五、选人面板

- [x] Tab/Shift+Tab 在面板内循环，不逃到遮罩后
- [x] 打开时 body 不滚动；关闭恢复
- [x] Esc 关闭并回焦触发按钮
- [x] 390px 与转屏后面板不出屏
- [x] 40px 行、无头像、蓝链风格保持不变

## 六、指标

- [x] 「待我处理」不在卡头/卡尾重复
- [x] 「在办」不再用 26px 主数值档
- [x] 概况与待办的逾期口径有明确标注
- [x] 首屏第一眼仍是逾期与待我处理

## 七、行内动作

- [x] 党小组每行只看到「设/改」「更多」
- [x] 支委会每行只看到「改派」「更多」
- [x] 改名/解散/撤销在更多内，且有二次确认
- [x] 待办仍 1 主 + 更多

## 八、首页深链

- [x] 「完整日历 →」落到当前角色日历页签
- [x] 「查看全部 →」落到当前角色工作组页签
- [x] 不再静默回退到「今天」
- [x] `data-ws-tab` 命中各台注册页签

## 九、验证

- [x] 新增守卫 + 模块装配 + 文档一致性 + 按钮/表格/间距/行容器守卫全绿
- [x] 1440/390 截图复核：四张表、页签、待答复、主 CTA、选人
- [x] 键盘 Tab/Shift+Tab/Esc 实测通过

## 十、提交

- [x] 版本戳统一为 `20261018k`
- [x] commit 正文含 Why / What / Verification / Boundaries
