# consolidate-modal-surface

> 原目录 `2026-10/specs/consolidate-modal-surface/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 浮层承载面专项（批次 497）

## Why

第四轮交接把「浮窗已知例外」列为三项（代提交复盘、宣传归档 overlay、内联两列表单），实测后判定范围被低估：

- 唯一浮窗守卫 `ui-modal-form-guard` 的 G3 只扫 `openModal(` 调用点，**自建浮层根本不在扫描面内**；白名单为空造成「零例外」的假绿。
- `docs/src` 仍有 **12 处自建浮层 / 7 文件**：其中 **7 处是写入口**（上传宣传材料、文件外发、上传照片、标注照片、写支部文件、上传新版、一键汇报），关闭即丢已填内容；5 处是只读/确认（参与者摘要、关闭受阻、结束工作组、表决结果、归档详情），无 `role="dialog"` 之外还缺焦点接管与 inert，`a11y-tree` 照不到。
- 同一病灶 ≥3 处 ⇒ 按项目传统升级专项（§12.2），先改引擎与守卫，再回收调用点，不做逐页补丁。

## What

1. **守卫扩容**：`ui-modal-form-guard` 新增「浮层唯一实现」判据——`docs/src/**` 中作为对话框使用的 `position:fixed;inset:0` / `fixed inset-0` 必须走 `openModal`；非对话框固定层（toast / 同步横幅 / 锚定 popover）进白名单并写理由。
2. **迁移 7 个写入口**到 `openModal`：动作进 `footerHtml`，关闭 / Esc / 遮罩统一走 `onCancel`，清理临时资源（objectURL、未提交选择）。
3. **迁移 5 个只读/确认浮层**到 `openModal`：统一 header 纯文本标题、焦点接管、背景 inert、关闭按钮。
4. **复盘表单拆分**：`renderActivityReviewFormHtml` 增加 `showActions` 选项；页面内联保留按钮，`secretary-delegate-review` 浮窗把「提交复盘」放进 footer。
5. **同源改准**：`DESIGN_SYSTEM §4.27 M-4` 的高度口径与代码/守卫一致（`min(92dvh, 900px)`）。

## Verification

- `node --test server/test/ui-modal-form-guard.test.mjs` 全绿，且新判据能报出改造前的 12 处（先红后绿，非空转）。
- `a11y-tree`、`page-sweep`、`module-load`、`form-loop-sweep`、`copy-screen-guard`、`ui-redundancy-guard` 全绿。
- 真机：上传材料 / 上传照片 / 写支部文件 / 一键汇报 / 代提交复盘五窗，390px 与 1440px 各看一次；Esc / 遮罩 / × 三条路径关闭后无残留状态。
- `npm run test:daily` 0 断言失败。

## Boundaries

- 不改页签名、权限、数据模型与业务语义。
- 不重写表单字段与校验；只改承载形态、动作位置与关闭语义。
- 只读浮层只补对话框语义与视觉区，不新增内容。
- 不处理 `window.confirm` / `window.alert` 原生对话框（不在 `openModal` 体系内），留待专项裁定。

---

## tasks

# Tasks

- [x] Task 0: 恢复绿基线
  - [x] SubTask 0.1 刷 `组织委员工作流程指南.md` frontmatter 与 TIMESTAMPS 表行（批次 496 漏刷）
- [x] Task 1: 守卫扩容
  - [x] SubTask 1.1 新增自建浮层扫描（`position:fixed;inset:0` / `fixed inset-0`）+ 非对话框白名单
  - [x] SubTask 1.2 先跑出改造前清单（7 文件 / 12 处），登记为证据
- [x] Task 2: 写入口迁移（7）
  - [x] SubTask 2.1 `prop/archive-tab.js` 上传宣传材料 / 文件外发 / 上传照片 / 标注照片
  - [x] SubTask 2.2 `components/sections/references.js` 写支部文件 / 上传新版
  - [x] SubTask 2.3 `components/record/report-entry.js` 一键汇报
- [x] Task 3: 只读/确认迁移（5）
  - [x] SubTask 3.1 `components/record/inspector.js` 参与者摘要 / 关闭受阻
  - [x] SubTask 3.2 `entries/tabs/org/taskforce-tab.js` 结束工作组
  - [x] SubTask 3.3 `entries/tabs/secretary/todo-tab.js` 表决结果
  - [x] SubTask 3.4 `entries/pages/archive-entry.js` 归档详情
- [x] Task 4: 复盘表单拆分
  - [x] SubTask 4.1 `services/governance/review.js` 增加 `showActions`（默认 true）
  - [x] SubTask 4.2 `secretary-delegate-review` 提交按钮进 footer，保留原提交语义与代填留痕
- [x] Task 5: 文档与版本
  - [x] SubTask 5.1 `DESIGN_SYSTEM §4.27 M-4` 高度口径改准
  - [x] SubTask 5.2 bump 版本戳；同步 import 版本后缀
- [x] Task 6: 验证与记录
  - [x] SubTask 6.1 守卫子集 + 真机普查
  - [x] SubTask 6.2 `test:daily`
  - [x] SubTask 6.3 执行日志 + 中文提交

# Dependencies

- Task 1 先于 Task 2/3（先有判据，再改实现）
- Task 2 / 3 / 4 互不依赖，可按文件并行
- Task 5 依赖 2/3/4 完成（import 后缀统一）

---

## checklist

# Checklist

## 一、守卫
- [x] 自建浮层扫描能报出 12 处（改造前证据：7 文件）
- [x] 白名单只含非对话框固定层，且每条写理由
- [x] `ui-modal-form-guard` 全绿（7/7）

## 二、写入口
- [x] 7 处写入口全部走 `openModal`
- [x] 提交 / 取消固定在 footer，不随 body 滚动
- [x] Esc / 遮罩 / × 三条路径均触发 `onCancel`，无残留 objectURL / 未提交选择
- [x] 失败留在浮窗内，已填内容不丢

## 三、只读/确认
- [x] 5 处只读/确认全部走 `openModal`
- [x] 每窗有纯文本标题、焦点移入、关闭后焦点回还
- [x] 背景 inert 生效

## 四、复盘表单
- [x] 页面内联仍显示提交按钮
- [x] 代提交复盘浮窗的提交按钮在 footer
- [x] 代填留痕与提交语义不变

## 五、文档与读数
- [x] §4.27 M-4 与代码一致
- [x] a11y-tree 5/5 / page-sweep 16/16 / module-load 4/4 / form-loop 台账 S0–S6 / prop 四条流程全绿
- [x] `test:daily` 0 断言失败
