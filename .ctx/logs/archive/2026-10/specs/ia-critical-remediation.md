# ia-critical-remediation

> 原目录 `2026-10/specs/ia-critical-remediation/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# IA 批判性修复 Spec（tab 合并 / 链接真值 / 交接）

## Why

`.ctx/AUDIT_IA_CRITICAL.md` 六路审查确认：主要成本不是卡片数量，而是同一任务多入口、首屏历史统计、角色无关链接、`highlight` 无人消费、跨角色交接缺确认/回执。支书已裁定：
- Tab 合并/删除五项全做（A01/A02/A04/A05/A06；A03/A07 低风险一并）。
- 链接真值建新契约：`resolveMaterialHref` + `focusActivityId` + `[data-act-id]` + `highlightType`。
- 跨角色交接先做四项：D01/D06/D04/D08。
- 卡片顺序先做低风险六项：B02/B06/B07/B08/B10/B12。
- 数据适配功能：mock 可删改，不为旧数据削足适履。

## What Changes

### 1. Tab 合并/删除（67 → 62）

| 编号 | 动作 | 旧 id 兼容 | 落点 |
|---|---|---|---|
| A01 | 删除纪检台 `tf-view` | `?tab=tf-view` → `calendar` 别名；`taskforceId` → `taskforce.html?id=` | `disc-workspace.js`、`ws-disc`、`taskforce-list.js`、`workforce-duty-card.js` |
| A02 | 删除宣传台 `tf-view` | `?tab=tf-view` → `kanban` 别名 | `prop-workspace.js`、`ws-prop`、首页映射 |
| A03 | 组长台 `tf-view` 只留 `group` 段 | tab id 不动 | `leader/tf-view-tab.js`、`ws-leader` |
| A04 | 组织台 `tf-view` 并入 `taskforce` | `?tab=tf-view` → `taskforce` 别名 | `org/taskforce-tab.js` 加「我参与的」筛选 |
| A05 | 党委 `monitor` 并入 `branches` | `?tab=monitor` → `branches` 别名 | 待批复列、支部筛选迁 `branches`；保留隐私边界 |
| A06 | 党委 `governance-overview` 并入 `review`+`branches` | `?tab=governance-overview` → `review` 别名；`defaultTab=review` | `party-committee-workspace.js`、首页/通知落点 |
| A07 | 宣传 `kanban` 归档桶并入 `archive` | tab id 不动 | `kanban-tab.js` 只留进行态；「去归档」→ `?tab=archive` |

### 2. 链接真值契约

- 新增 `resolveMaterialHref({ role, isOrganizer, actId })`：材料页四行按角色返回本位 href 或 `null`（纯文本交接）。
- 新增 `focusActivityId`：目标 tab 预选本场活动；**不复用** `activityId`（避免被各台 `onNavTarget` 劫持）。
- 壳 `_objectHighlightSelector` 补 `[data-act-id]`；`highlight` 加 `highlightType`（p/a/t/rq/tr/mcr/group），壳只匹配对应类型。
- 先止死链：C04、C06、C07、C12。
- 再落角色化：C01、C02、C03、C05。
- 通知深链：F01 改读 `ctx.navTarget.hl`；F02 改落 `thought-report.html?id=`；F03 `sourceId` 传 groupKey 或补 `data-mc-request-id`；F07 仅 workspace 加 `tab=todo`；F09 3s 清理；F12 按角色渲染。
- 定位失败必须可见提示，不静默落默认 tab。

### 3. 跨角色交接四项

- **D01 考察确认**：确认白名单纪检/支书/副支书；禁止 `actorId === recordedBy`；落 `confirmedBy/confirmedAt`。
- **D06 会议考勤**：上传统一 `recordedBy:null`，由另一名支委确认；或明确「录入即确认」并改队列文案。
- **D04 自动交接**：auto 类型不派生接收方待办；toast/badge 改「已自动送达」；confirm 幂等 true。
- **D08 组织委员考察写门**：把组织委员正式纳入 `INSPECTION_ROLE_WRITE`（建档代录）或封掉组织台直写；两端口径同源。

### 4. 卡片顺序（低风险六项）

- B02 今天「日程」合并两卡。
- B06 支书活动统计「待赋权」可点锚点。
- B07 宣传归档：待归档/初稿前置，展示下沉，模板进帮助。
- B08 宣传任务：已提交折叠。
- B10 纪检复盘：并一张「复盘监督」卡。
- B12 组织名册：统计并入列表卡头，导入下沉。

## Impact

- 代码：`capabilities/*-workspace.js`、`entries/workspace/ws-*.js`、`entries/tabs/**`、`components/shell/workspace-shell.js`、`components/dashboard/taskforce-list.js`、`core/domain/system-notice-templates.js`、`services/governance/handoff.js`、`services/activity/inspection.js`、`services/activity/attendance.js`。
- 文档：`help.html`、`README-server.md §3.2`、`docs/SNAPSHOT` 页签数、`DATA_MODEL.md`（交接状态）。
- 不改表结构；不改后端权限链（D08 的写门属既有服务判据补齐）。

## Acceptance

- Tab 67→62（A01/A02/A04/A05/A06 各减 1；A03/A07 是组内段/页内区，不减页签），旧 id 全部有别名；首页/通知/履职卡落点同步；page-sweep tab 数/帮助页/README 计数全绿。
- 材料页四行按角色落点；`focusActivityId` 契约被目标 tab 消费；`[data-act-id]` 可高亮；定位失败有提示。
- 通知深链 F01/F02/F03/F07/F09/F12 真机可定位；无静默落默认。
- D01/D06/D04/D08 有接口/真机测试；A 台已办、B 台仍待办的反向待办清零。
- 卡片六项不改功能，只改顺序/折叠；真机复核。
- 守卫：tab 别名、链接真值、交接状态、help/README 计数。
- 未重写 68 页签；未改表结构。

## Non-goals

- 不做视觉改版；不一次性重写所有 tab。
- A08（成员台 projects/tf-view 收窄）、B01/B03/B04/B05/B09/B11、D02/D03/D05/D07/D09/D12 留后续复议。
- 宽表卡式化等 IA 裁定后再做。
- 不改后端 API 语义；D08 只补既有写门。

---

## tasks

# Tasks

- [x] Task 1: Tab 合并/删除（67 → 62）
  - [x] SubTask 1.1 A01 纪检 `tf-view` 删除 + `?tab=tf-view`→`calendar` 别名 + `taskforceId`→`taskforce.html?id=`
  - [x] SubTask 1.2 A02 宣传 `tf-view` 删除 + `?tab=tf-view`→`kanban` 别名
  - [x] SubTask 1.3 A03 组长 `tf-view` 只留 `group` 段；活动深链改 `calendar`
  - [x] SubTask 1.4 A04 组织 `tf-view` 并入 `taskforce`（加「我参与的」筛选）+ 别名
  - [x] SubTask 1.5 A05 党委 `monitor` 并入 `branches`（待批复列/筛选迁入，保留隐私边界）+ 别名
  - [x] SubTask 1.6 A06 党委 `governance-overview` 并入 `review`+`branches`；`defaultTab=review` + 别名
  - [x] SubTask 1.7 A07 宣传 `kanban` 归档桶并入 `archive`；「去归档」→`?tab=archive`
  - [x] SubTask 1.8 同步首页/通知/履职卡落点、help/README-server 页签数、page-sweep 基数
  - [x] SubTask 1.9 旧 id 别名测试：`?tab=<old>` 落承接 tab，不白屏

- [x] Task 2: 链接真值契约与材料页角色化
  - [x] SubTask 2.1 新增 `resolveMaterialHref({role,isOrganizer,actId})`，四行按角色返回 href 或 null
  - [x] SubTask 2.2 新增 `focusActivityId`；目标 tab 预选本场；壳补 `[data-act-id]`
  - [x] SubTask 2.3 先止死链：C04 宣传材料、C06 成员考勤管理、C07 支书去宣传台、C12 材料闭环入口
  - [x] SubTask 2.4 角色化落点：C01 考勤、C02 考察、C03 复盘、C05 对象契约
  - [x] SubTask 2.5 材料页可见性 C11 复用 `isActivityVisibleTo`
  - [x] SubTask 2.6 返回 C10 按 referrer 回原台原 tab
  - [x] SubTask 2.7 链接真值真机抽测：支书/组织/宣传/纪检/组长/成员各一条

- [x] Task 3: 通知与深链 navTarget
  - [x] SubTask 3.1 F01 `review&highlight` 改读 `ctx.navTarget.hl`；壳先下发再清参
  - [x] SubTask 3.2 F02 `thought-review&highlight` 改落 `thought-report.html?id=` 或补 `data-tr-id`
  - [x] SubTask 3.3 F03 `todo&highlight=<mcr>` 传 groupKey 或补 `data-mc-request-id`
  - [x] SubTask 3.4 F04/F05 通知受众与落点按角色；F06 `targetUrl` 优先级明确
  - [x] SubTask 3.5 F07 `todo&highlight` 仅 workspace 加 `tab=todo`；补消费
  - [x] SubTask 3.6 F09 `highlightType` + 3s 清理；F12 跨台链接按角色
  - [x] SubTask 3.7 定位失败可见提示；不静默落默认 tab

- [x] Task 4: 跨角色交接四项
  - [x] SubTask 4.1 D01 考察确认白名单 + 禁止自确认 + `confirmedBy/At`
  - [x] SubTask 4.2 D06 会议考勤 `recordedBy:null` + 另一支委确认（或明确录入即确认）
  - [x] SubTask 4.3 D04 auto 交接不派生待办 + toast/badge 改写 + confirm 幂等
  - [x] SubTask 4.4 D08 组织委员考察写门两端口径同源
  - [x] SubTask 4.5 接口/真机测试：A 台已办、B 台不再待办

- [x] Task 5: 卡片顺序低风险六项
  - [x] SubTask 5.1 B02 今天「日程」合并两卡
  - [x] SubTask 5.2 B06 支书「待赋权」可点锚点
  - [x] SubTask 5.3 B07 宣传归档：待归档/初稿前置、展示下沉、模板进帮助
  - [x] SubTask 5.4 B08 宣传任务「已提交」折叠
  - [x] SubTask 5.5 B10 纪检复盘并一张「复盘监督」卡
  - [x] SubTask 5.6 B12 组织名册统计并入列表卡头、导入下沉

- [x] Task 6: 守卫与验证
  - [x] SubTask 6.1 新增 tab 别名守卫（旧 id 落承接 tab）
  - [x] SubTask 6.2 新增链接真值守卫（角色化 href + focusActivityId + data-act-id）
  - [x] SubTask 6.3 新增交接状态守卫（自确认禁止 / auto 无待办）
  - [x] SubTask 6.4 page-sweep / doc-consistency / help/README 计数全绿
  - [x] SubTask 6.5 a11y 树与真机复核

- [x] Task 7: 提交
  - [x] SubTask 7.1 版本戳 bump；TIMESTAMPS / 执行日志更新
  - [x] SubTask 7.2 提交正文含 Why / What / Verification / Boundaries
  - [x] SubTask 7.3 确认未改表结构、未重写 68 页签

# Task Dependencies

- Task 2 依赖 Task 1 的 tab 落点（材料页目标 tab 可能变）
- Task 3 与 Task 2 可并行（壳协议与链接契约共享 `focusActivityId`，需先定契约）
- Task 4 独立，可并行
- Task 5 独立，可并行
- Task 6 依赖 Task 1–5
- Task 7 依赖 Task 6

---

## checklist

# Checklist

## 一、Tab 合并

- [x] 纪检 `tf-view` 已删，旧 id 落 `calendar`
- [x] 宣传 `tf-view` 已删，旧 id 落 `kanban`
- [x] 组长 `tf-view` 只留 `group`，活动深链落 `calendar`
- [x] 组织 `tf-view` 并入 `taskforce`，旧 id 有别名
- [x] 党委 `monitor` 并入 `branches`，旧 id 有别名，隐私边界保留
- [x] 党委 `governance-overview` 并入 `review`+`branches`，`defaultTab=review`
- [x] 宣传 `kanban` 归档桶并入 `archive`
- [x] 首页/通知/履职卡落点同步
- [x] tab 数 67→62（A03/A07 不减页签），help/README-server/page-sweep 计数一致
- [x] 旧 id 别名不白屏（`tab-alias-guard` 3/3）

## 二、链接真值

- [x] `resolveMaterialHref` 四行按角色返回 href 或 null
- [x] `focusActivityId` 被目标 tab 消费
- [x] 壳 `[data-act-id]` 可高亮复盘卡
- [x] C04/C06/C07/C12 死链已止
- [x] C01/C02/C03/C05 角色化落点
- [x] C11 可见性与活动详情同源
- [x] C10 返回按 referrer
- [x] 六角色真机抽测各一条（`material-link-truth` 6/6）

## 三、通知深链

- [x] F01 读 `ctx.navTarget.hl`，定位成功
- [x] F02 思想汇报深链可定位
- [x] F03 成员变更待办可定位
- [x] F04/F05 受众与落点按角色
- [x] F06 `targetUrl` 优先级明确
- [x] F07 首页不再带 `tab=todo`
- [x] F09 `highlightType` + 3s 清理
- [x] F12 跨台链接按角色
- [x] 定位失败有可见提示（`notice-deeplink-guard`）

## 四、跨角色交接

- [x] D01 考察禁止自确认，落确认人
- [x] D06 会议考勤不再自传自确认（明确录入即确认）
- [x] D04 auto 不派生待办，toast/badge 一致
- [x] D08 组织委员考察写门两端口径同源
- [x] A 台已办、B 台不再待办
- [x] 接口/真机测试通过（`handoff-state-guard` 10/10）

## 五、卡片顺序

- [x] B02 今天日程合并
- [x] B06 待赋权可点
- [x] B07 归档顺序重排
- [x] B08 已提交折叠
- [x] B10 复盘合并
- [x] B12 名册统计并入卡头
- [x] 六项不改功能，真机复核（page-sweep 62 tab 全绿）

## 六、守卫与验证

- [x] tab 别名守卫通过
- [x] 链接真值守卫通过
- [x] 交接状态守卫通过
- [x] page-sweep 全绿（16/16，SWEEP.tabs=62）
- [x] doc-consistency 全绿（21/21）
- [x] a11y 树不回归（6/6）
- [x] `npm run test:daily` 1239/1239 通过

## 七、边界

- [x] 未改表结构
- [x] 未重写 68 页签
- [x] A08 / B01/B03/B04/B05/B09/B11 / D02/D03/D05/D07/D09/D12 留后续
- [x] 宽表卡式化未提前做
