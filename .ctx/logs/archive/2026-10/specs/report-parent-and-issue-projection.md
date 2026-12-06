# report-parent-and-issue-projection

> 原目录 `2026-10/specs/report-parent-and-issue-projection/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 汇报父键与反馈受众投影（批次 498）

## Why

- 一键汇报当前没有父键（不选活动/专班），卡点与请示无法按事项汇总；但个人汇报（学习、生活困难）没有工作组可挂，强制会逼人填假父键。支书裁定：**可选父键＋上下文自动带**。
- 「支部向党委报告」是独立对象 `ReviewRequest`（审批闭环、党委写门），不是一键汇报。支书裁定：**不并入，仅给入口链接**。
- 服务端 `GET /issues` 只按支部过滤：同支部任何成员可直连接口读到他人的内部汇报（带真实提交人）与被隐藏反馈。支书裁定：**内部汇报＝支书层＋当事人；隐藏反馈＝支书层＋处置人**。
- 宣传台「归档活动」与支书/组织者的活动关闭是两个写口，且按母本宣传委员只归档材料。支书裁定：**宣传台撤掉该动作**。
- 党委账号未选支部时部分写门仍回落 `br-b1`。支书裁定：**拒绝并提示先选支部**。

## What

1. **汇报父键**：`Issue`（kind=report）新增 `workgroupId` / `sourceType`（activity|taskforce）/ `sourceName` 快照；提交时可关联活动或专班，不选则为个人汇报。顶栏入口带可选选择器；从活动/专班详情页打开时按 URL 上下文预选。
2. **受众投影单一源**：`issues.js` 导出 `canReadIssue(row, viewer)`；前端全部读口（getAll/filter/getById/count）与服务端 `GET /issues` 共用同一判据。内部汇报只给支书层、汇报人、被请求人、被指派人；隐藏反馈只给支书层与处置人（含按角色指派）。
3. **党委报告入口**：一键汇报浮窗给一条「要报党委？去上报党委」链接（仅支书/副支书可见），对象不合并。
4. **宣传台撤归档**：移除「归档活动」按钮与写链，材料归档保留；活动归档仍由支书/组织者在活动详情办理。
5. **支部归属**：`ownBranch` 不再回落 `br-b1`；党委未选支部时写门拒绝，返回可读提示「请先选择支部」。

## Verification

- 新增 `issue-audience-projection.test.mjs`：普通成员读不到他人汇报与隐藏反馈；支书全量；被指派人可见；前端与服务端同判据。
- 新增 `report-workgroup-key.test.mjs`：父键随汇报落库并可回读；跨支部父键拒绝；个人汇报父键为空合法。
- 新增 `workgroup-branch-scope.test.mjs`：党委未选支部写工作组/活动被拒，提示含「选择支部」。
- 归档动作守卫：宣传台不再调用 `archiveActivity`。
- `npm run test:daily` 0 断言失败；`page-sweep` 16/16。

## Boundaries

- 不把 `ReviewRequest` 并入 Issue；不改审批状态机。
- 不强制所有汇报挂父键；不为个人汇报造虚拟工作组。
- 不扫描前端全部 `|| 'br-b1'`（存量 43 处属数据生命周期专项），本批只收服务端写门。
- 不改活动/专班工作组的父键规则。

---

## tasks

# Tasks

- [x] Task 1: 受众判据
  - [x] SubTask 1.1 `core/domain/issue-visibility.js::canReadIssue`（report / hidden / assignee / assigneeRole / 当事人）
  - [x] SubTask 1.2 前端读口统一经 `_visibleIssues` 投影
  - [x] SubTask 1.3 服务端 `GET /issues` 复用同一判据
- [x] Task 2: 汇报父键
  - [x] SubTask 2.1 `submitReport` 接受 `workgroupId`，派生 `sourceType/sourceId/sourceName`；API 形态真正落库
  - [x] SubTask 2.2 `report-entry` 可选关联选择器；活动/专班页按上下文预选
  - [x] SubTask 2.3 服务端 `POST /issues` 校验父键归属并落库
  - [x] SubTask 2.4 一键汇报浮窗加「上报党委」链接（仅支书层）
- [x] Task 3: 宣传台撤归档动作
  - [x] SubTask 3.1 移除「归档活动」按钮与写链，保留只读提示
- [x] Task 4: 支部归属
  - [x] SubTask 4.1 `ownBranch` 去回落，写门在无支部时拒绝
  - [x] SubTask 4.2 错误文案统一「请先选择支部」
- [x] Task 5: 顺带修复（真机暴露）
  - [x] SubTask 5.1 角色级未读保留键 `secretary-review` 落库（F-17）
  - [x] SubTask 5.2 通知快照门：`undefined` 与 `false` 等价，消除普通成员误判 403
  - [x] SubTask 5.3 待办过期刷新只写本人行，不替他人落库
- [x] Task 6: 测试与验证
  - [x] SubTask 6.1 新增三件回归测试 + 归档动作守卫
  - [x] SubTask 6.2 `test:daily` 1309/1309；`page-sweep` 16/16
  - [x] SubTask 6.3 bump 版本（20261021a）、日志、提交

# Dependencies

- Task 1 先于 Task 2（父键落库后读口要能投影）
- Task 3/4 独立

---

## checklist

# Checklist

## 一、受众
- [x] 普通成员直连 `GET /issues` 拿不到他人汇报
- [x] 普通成员拿不到隐藏反馈
- [x] 支书/副支书全量可见
- [x] 被指派人 / 被请求人能读到与自己相关的行
- [x] 前端与服务端判据同源（`canReadIssue`）

## 二、父键
- [x] 可选关联活动 / 专班；不选＝个人汇报
- [x] 活动 / 专班详情页打开汇报时自动预选
- [x] 跨支部父键被拒（403）、不存在被拒（400）
- [x] 列表与详情能显示关联对象
- [x] API 形态汇报真正落库（原只写本机缓存）

## 三、党委与归档
- [x] 一键汇报内有「上报党委」链接（仅支书层）
- [x] 宣传台无「归档活动」动作
- [x] 活动归档仍可在支书 / 组织者侧完成

## 四、支部归属
- [x] 党委未选支部写操作被拒且提示可读
- [x] 支部账号不受影响

## 五、读数
- [x] 新增回归测试 9/9
- [x] `test:daily` 1309/1309、0 断言失败
- [x] `page-sweep` 16/16

## 六、遗留（下一批）
- [ ] 真机暴露：跨角色派生待办（visitor 页为 prop 等角色新建 todo）被行级写门 403，导致同一次 flush 的成功提示变「未保存成功」；需把派生限定为本角色/本人，或改为服务端派生
- [ ] 演示库 seed todos 已做一次性修复（只更新既有 seed 行，不新增数据）
