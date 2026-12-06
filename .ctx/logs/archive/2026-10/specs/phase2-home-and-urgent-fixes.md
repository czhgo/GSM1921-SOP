# phase2-home-and-urgent-fixes

> 原目录 `2026-10/specs/phase2-home-and-urgent-fixes/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# Phase 2：急救四项与首页活动风采

## Why

三路审计（web-design-guidelines / design-with-taste / frontend-design）在 Phase 1 后留下的 P2 清单中，有四项属于「用户会误以为系统坏了」；首页「活动风采」则是名实不符最明显的区块：叫风采，却没有一张图，渐变底、蓝色 hover、整卡上浮同时存在。

本批先把这五件事做完，避免继续用装饰掩盖结构问题。

## 用户裁定（2026-10-19）

1. **下一批主攻**：急救包 + 首页重构。
2. **活动风采最终形态**：保留「活动风采」定位，做**真图位**；不改成「近期活动」。
3. **页标题统一范围**（后置）：定规范 + 四页重点（概况 / 待办 / 支委会 / 首页），其余触达即迁。
4. **零值口径**（后置）：零是事实就保留；只隐藏「整行全是 —」与 0/0。

## 本批范围

### 1. P2-4 日历小字对比度

- 证据：`styles.css` `.cal-cell-compact .cal-activity-tag` 为 `0.625rem`（10px），`calendar.js` 标签字色为 `color-mix(... 60%, #000)`，实测对比度 3.73:1。
- 修法：紧凑日历标签与任务标签统一到 **11px（0.6875rem）**；标签字色压深到 **72% + #000**，使浅底标签达到 4.5:1。
- 不改：日历格子尺寸、事件密度、类型色相。

### 2. P2-5 个人考勤空态

- 证据：`dashboard/stats.js` 在 `myTotal === 0` 时只显示「—」，没有任何说明。
- 修法：数值仍为「—」，标签改为「个人考勤（本月无记录）」；弹窗空态文案保持。
- 不改：出勤率口径、颜色阈值、可点卡行为。

### 3. P2-14 选人面板遮挡与双层遮罩

- 证据：`person-picker.js::_positionPanel` 向上展开时 `top` 允许到 8px，会盖住 56px 顶栏；触发按钮在 `modal.js` 弹窗内时，picker overlay（0.3 黑）叠加在弹窗遮罩（0.35 黑）上，形成双层遮罩。
- 修法：
  - 向上展开时 `top` 不低于顶栏底部 + 8px，并同步收缩面板高度。
  - 触发按钮位于 `[role="dialog"]` 内时，picker overlay 改为透明点击捕获层（不再叠加第二层黑）。
- 不改：焦点陷阱、Esc 回焦、40px 行高、无头像规则。

### 4. P2-15 非交互卡片 hover

- 证据：全局 `.card:hover` 改 `border-color: var(--primary-300)`，纯展示卡也被误认为可点；现有 `card--static` 是逐卡打补丁。
- 修法：默认 `.card:hover` 不再变色；新增 `.card--interactive:hover` 与 `cursor: pointer`，只给确需点击的卡（本批：首页个人考勤卡）。`card--static` 保留为兼容标记。
- 不改：卡片边框、圆角、阴影基线与页面布局。

### 5. 首页「活动风采」真图位

- 证据：`dashboard/gallery.js` 有 8 种类型渐变、`group-hover:text-blue-700`、`hover:-translate-y-1`；`imageRecords` 已有活动照片（`activityId` + `filePath`/`base64`），但首页从未读取。
- 修法：
  - 卡片改为白卡：顶部 16:9 真图位 + 下方类型 / 标题 / 日期 / 状态。
  - 图片源复用 `imageRecords`：同一活动取最新一张未作废照片；无图时显示中性占位（类型图标 + 「暂无活动照片」），不生成假图、不用渐变冒充图片。
  - 服务端图片经鉴权取 blob 后显示；无 token 或加载失败时回退占位。
  - 去掉蓝色标题 hover、整卡上浮；保留整卡点击进入活动详情。
- 不改：`galleryFeatured` / `galleryPinned` 排序与收录权；首页区块标题仍为「活动风采」。

## 第二批（2026-10-19 · 本批执行）

### 1. 页标题统一（四页重点）

- 单一层级：**H1 = 顶栏品牌**（全站唯一）；**H2 = 当前 tab 的页面标题**；**H3 = 分区 / 卡片标题**；更深层才用 H4。
- 统一组件：`components/shell/page-frame.js::renderTabHeader`（输出 H2 + 可选说明 + 可选动作）。
- 四页重点：
  - 全局概况：新增 H2「全局概况」；条线 / 待我处理由 H4 升为 H3。
  - 待办：新增 H2「待办」；「待答复与未读通知」由 span 升为 H3；「我的待办」与详情标题保持 H3。
  - 支委会：H2「支委会」改走统一组件；两支卡头保持 H3。
  - 首页：删除与 H1 同名的组织名 H2 与重复党徽；区块标题升为 H2；风采卡标题降为 H3。
- 其余页签触达即迁，不在本批一次性改 60+ 文件。

### 2. 零值处理

- **零是事实**：数值型表格单元格中的 0 照常显示，不再用 `—` 代替（如概况条线「在办 / 逾期」）。
- **缺数据才是 —**：没有值、未填报、无截止等继续用 `—`。
- **禁止 0/0**：分母为 0 时用 `—` 或文字说明，不显示「0/0 · 0%」。
- **整行全 — 不渲染**：一行所有业务字段都为空时，该行不出现。
- 写入 DESIGN_SYSTEM §4.26，作为后续新表的默认口径。

### 3. 数字对齐与状态列去重

- 数字列统一 `is-numeric`：**右对齐 + `tabular-nums`**；表头与单元格同时声明。
- 表头统一补 `scope="col"`（P2-1，同批顺手收口）。
- 状态列去重：
  - 支委会「状态」列：全部为「在任」时整列隐藏；出现「空缺」时显示。
  - 党小组「状态」列：全部为「在册」时整列隐藏；出现「已解散」时显示。
  - 隐藏用 `is-redundant`（`display:none`），不删除源码列，避免表头与卡片行结构分叉。

### 4. 卡片边界（P2-7 · sample-diff-learning）

本项最初被写成「一页一张主卡」，经支书用「跨组详情应当拆」这一样本纠正，记录为一次 diff：

| 字段 | 内容 |
|---|---|
| **AI 假设** | 「同款白卡」= 卡片太多 ⇒ 每页只留一张主卡，次级区全部改 hairline。 |
| **人类意图** | 白卡可以分开；判据不是数量，而是**排布是否符合工作 / 阅读单元**；跨组详情四个块应拆成并列卡。 |
| **分歧类型** | `scope_narrowing` + `priority_inversion`：把「分组错误」窄化成「数量过多」，并倒置了「阅读单元」与「卡片数量」的优先级。 |
| **泛化规则** | `若 blockA 与 blockB 的主行动 / 主问题不同 → 必须是两个独立容器；若相同 → 可合并。` 禁止卡中卡。 |
| **落点** | DESIGN_SYSTEM §4.2「卡片边界判据」；党小组「跨组进展」拆成四张并列卡。 |

**本批只改这一处**：概况 / 待办 / 支委会的卡片分别对应不同任务，保持分开；首页四张卡也保持分开。不做「一页一张主卡」的全局收敛。

## Acceptance

- 390 / 1440 下日历紧凑标签可读，浅底标签对比度 ≥ 4.5:1。
- 个人考勤为 0 时，卡片明确说明「本月无记录」。
- 选人面板不遮顶栏；弹窗内打开时只有一层遮罩；键盘路径不回归。
- 非交互卡片 hover 不再出现主题色边框；个人考勤卡仍可点且有 hover 反馈。
- 活动风采：有照片显示真图，无照片显示中性占位；无渐变、无蓝 hover、无上浮。
- 四页重点各只有一个 H2；首页不再有与 H1 同名的 H2 和重复党徽。
- 概况条线 0 值显示为 0；不再出现 0/0；数字列右对齐且等宽。
- 支委会 / 党小组状态列在全部正常时隐藏，异常时出现。

## Non-goals

- 不改 `imageRecords` 数据模型与上传接口。
- 不在本批做全站页标题迁移、零值全站治理、数字对齐。
- 不改后端 API、权限与审批链。

---

## tasks

# Tasks

- [x] Task 1: 日历小字对比度（P2-4）
  - [x] SubTask 1.1 `styles.css`：`.cal-cell-compact .cal-activity-tag` 与 `.cal-task-tag` 升到 11px
  - [x] SubTask 1.2 `calendar.js`：标签字色 mix 从 60% 压深到 72%
  - [x] SubTask 1.3 守卫：紧凑日历标签不得低于 11px；calendar.js 不再出现 60% mix

- [x] Task 2: 个人考勤空态（P2-5）
  - [x] SubTask 2.1 `stats.js`：`myTotal === 0` 时标签为「个人考勤（本月无记录）」
  - [x] SubTask 2.2 守卫：空态文案存在，数值仍为「—」

- [x] Task 3: 选人面板（P2-14）
  - [x] SubTask 3.1 `_positionPanel`：向上展开时 `top` 不低于顶栏底部 + 8px，并收缩高度
  - [x] SubTask 3.2 弹窗内打开时 overlay 改透明点击捕获层
  - [x] SubTask 3.3 守卫：定位 clamp 与 `role="dialog"` 分支存在

- [x] Task 4: 卡片 hover 语义（P2-15）
  - [x] SubTask 4.1 `styles.css`：默认 `.card:hover` 不变色；新增 `.card--interactive:hover`
  - [x] SubTask 4.2 `stats.js`：个人考勤卡加 `card--interactive`
  - [x] SubTask 4.3 守卫：`.card:hover` 不得出现 `primary-300`；交互类存在

- [x] Task 5: 首页活动风采真图位
  - [x] SubTask 5.1 `gallery.js`：删除渐变常量与蓝 hover / 上浮；白卡 + 16:9 图位
  - [x] SubTask 5.2 读取 `imageRecords`：同活动取最新未作废照片；base64 / 鉴权 blob 两条路径
  - [x] SubTask 5.3 无图占位：类型图标 + 「暂无活动照片」，中性底
  - [x] SubTask 5.4 `index.html`：活动风采外卡加 `card--static`
  - [x] SubTask 5.5 守卫：gallery 不含渐变与 `text-blue-700`；含 `data-gallery-img`

- [x] Task 6: 验证与提交
  - [x] SubTask 6.1 新增守卫 + 既有 ui-* / module-load / version-stamp
  - [x] SubTask 6.2 390 / 1440 真机复核：日历标签、考勤空态、选人面板、卡片 hover、活动风采
  - [x] SubTask 6.3 版本戳升一档并提交 commit（Why / What / Verification / Boundaries）

## 第二批（2026-10-19）

- [x] Task 7: 页标题统一（四页重点）
  - [x] SubTask 7.1 `page-frame.js` 新增 `renderTabHeader`（H2 + 可选说明 / 动作）
  - [x] SubTask 7.2 概况：H2「全局概况」；条线 / 待我处理 H4→H3
  - [x] SubTask 7.3 待办：H2「待办」；「待答复与未读通知」span→H3
  - [x] SubTask 7.4 支委会：H2 改走统一组件
  - [x] SubTask 7.5 首页：删除重复组织名 H2 与党徽；区块 H3→H2；风采卡 H4→H3
  - [x] SubTask 7.6 DESIGN_SYSTEM 写 H1/H2/H3 层级规范

- [x] Task 8: 零值处理
  - [x] SubTask 8.1 概况条线：0 显示为 0；逾期 0 用弱化数字
  - [x] SubTask 8.2 全站 0/0 清零（分母为 0 用 — 或文字）
  - [x] SubTask 8.3 DESIGN_SYSTEM 写零值口径

- [x] Task 9: 数字对齐与状态列去重
  - [x] SubTask 9.1 `data-table.js` 表头补 `scope="col"`
  - [x] SubTask 9.2 `styles.css` 新增 `is-numeric` / `is-redundant`
  - [x] SubTask 9.3 概况条线、支委会应到、党小组人数改数字列
  - [x] SubTask 9.4 支委会 / 党小组状态列全正常时隐藏

- [x] Task 10: 验证与提交
  - [x] SubTask 10.1 新增守卫 + 既有 ui-* / module-load / version-stamp / doc-consistency
  - [x] SubTask 10.2 1440 / 390 真机复核四页标题层级、0 值、数字对齐、状态列
  - [x] SubTask 10.3 版本戳升到 `20261018n` 并提交 commit（Why / What / Verification / Boundaries）

## 第三批（2026-10-19）

- [x] Task 11: 低风险三项
  - [x] SubTask 11.1 P2-10 待办组详情：非紧急时不再渲染空徽章行，标题回第一行
  - [x] SubTask 11.2 P2-12 六个工作台「返回主页」改中性文字链
  - [x] SubTask 11.3 P2-2 三处 `transition: all` 收成具体属性

- [x] Task 12: 移动端命中区（P2-6）
  - [x] SubTask 12.1 关闭 / 更多 / 危险控件在 ≤640px 抬到 36px
  - [x] SubTask 12.2 普通紧凑按钮与桌面尺寸不变

- [x] Task 13: 工作组「查看全部」
  - [x] SubTask 13.1 活动工作组与专班工作组各自生成「查看全部」
  - [x] SubTask 13.2 活动段按角色落 calendar / activities / monitor
  - [x] SubTask 13.3 专班段按角色落 taskforce / tf-view / monitor
  - [x] SubTask 13.4 守卫按注册表逐角色核对目标页签

- [x] Task 14: 卡片边界（P2-7 · sample-diff-learning）
  - [x] SubTask 14.1 记录 diff：AI 假设「一页一张主卡」 vs 人类意图「按阅读单元分组」
  - [x] SubTask 14.2 党小组「跨组进展」拆成四张并列卡，去掉外包卡
  - [x] SubTask 14.3 DESIGN_SYSTEM §4.2 写入卡片边界判据（含 Boolean 条件与反例）
  - [x] SubTask 14.4 守卫：跨组进展为无卡分区、四卡顺序正确、无卡中卡

- [x] Task 15: 验证与提交
  - [x] SubTask 15.1 新增 U12 守卫 + 既有 110 项相关测试全绿
  - [x] SubTask 15.2 1440 / 390 真机复核：工作组链接、跨组四卡、移动命中区
  - [x] SubTask 15.3 版本戳升到 `20261018o` 并提交 commit（Why / What / Verification / Boundaries）

---

## checklist

# Checklist

## 一、日历小字

- [x] 紧凑日历标签为 11px
- [x] 任务标签为 11px
- [x] 浅底标签字色压深后对比度 ≥ 4.5:1
- [x] 日历格子尺寸与事件密度未变

## 二、个人考勤空态

- [x] 无记录时数值为「—」
- [x] 标签明确写「本月无记录」
- [x] 有记录时不出现该后缀
- [x] 弹窗空态仍为「本月暂无考勤记录」

## 三、选人面板

- [x] 向上展开不遮住 56px 顶栏
- [x] 面板高度随可用空间收缩
- [x] 弹窗内打开只有一层遮罩
- [x] 焦点陷阱 / Esc 回焦 / 40px 行高未回归

## 四、卡片 hover

- [x] 纯展示卡 hover 不再出现主题色边框
- [x] 个人考勤卡仍可点、有 hover 反馈
- [x] `card--static` 既有卡外观不变

## 五、活动风采

- [x] 有照片的活动显示真图
- [x] 无照片的活动显示中性占位，不出现渐变
- [x] 标题 hover 不再变蓝
- [x] 卡片不再整卡上浮
- [x] 整卡点击仍进入活动详情
- [x] 390px 图位与文字不溢出

## 六、验证与提交

- [x] 新增守卫全绿
- [x] 既有 ui-* / module-load / version-stamp 全绿
- [x] 390 / 1440 截图复核通过
- [x] 版本戳升到 `20261018l`
- [x] commit 正文含 Why / What / Verification / Boundaries

## 七、页标题统一（第二批）

- [x] H1 只在顶栏出现一次
- [x] 概况：H2「全局概况」；条线 / 待我处理为 H3
- [x] 待办：H2「待办」；折叠条标题为 H3 语义
- [x] 支委会：H2 走统一组件；两个卡头为 H3
- [x] 首页：无重复组织名 H2、无重复党徽；4 个区块 H2；风采卡 H3
- [x] DESIGN_SYSTEM §4.25 写入层级规范

## 八、零值处理

- [x] 概况条线「在办 / 逾期」的 0 显示为 0
- [x] 逾期 0 使用弱化数字，不抢视觉
- [x] 全站无 `0/0`（分母为 0 用 — 或文字）
- [x] DESIGN_SYSTEM §4.26 写入零值口径

## 九、数字对齐与状态列

- [x] 表头统一 `scope="col"`
- [x] 数字列右对齐 + `tabular-nums`
- [x] 支委会「状态」列全在任时隐藏
- [x] 党小组「状态」列全在册时隐藏
- [x] 1440 / 390 实测无横向溢出

## 十、第二批提交

- [x] 新增 U8–U11 守卫全绿
- [x] 既有 96 项相关测试全绿
- [x] 版本戳升到 `20261018n`
- [x] commit 正文含 Why / What / Verification / Boundaries

## 十一、低风险三项

- [x] 待办组详情非紧急时标题在第一行
- [x] 六个工作台「返回主页」为中性文字链
- [x] 三处 `transition: all` 已收成具体属性
- [x] 既有 `transition: all` 基线下降

## 十二、移动端命中区

- [x] 「更多」触发器移动端 36px
- [x] 危险动作移动端 36px
- [x] 关闭按钮移动端 36px
- [x] 普通紧凑按钮与桌面尺寸不变

## 十三、工作组「查看全部」

- [x] 活动工作组与专班工作组各有一个「查看全部」
- [x] 活动段按角色落真实活动页签
- [x] 专班段按角色落真实专班页签
- [x] 不再出现「查看全部只到专班」的断链
- [x] 守卫按各台注册表逐角色核对

## 十四、卡片边界（P2-7）

- [x] 跨组进展不再套外包卡（无卡中卡）
- [x] 四张并列卡：选择党小组 → 组员汇报 → 活动复盘 → 活动与考勤
- [x] DESIGN_SYSTEM §4.2 写入卡片边界判据与 Boolean 条件
- [x] 概况 / 待办 / 支委会 / 首页保持分开（各卡对应不同任务）
- [x] U12 守卫通过

## 十五、第三批提交

- [x] 新增 U12 守卫全绿
- [x] 既有 110 项相关测试全绿
- [x] 1440 / 390 实测无横向溢出
- [x] 版本戳升到 `20261018o`
- [x] commit 正文含 Why / What / Verification / Boundaries
