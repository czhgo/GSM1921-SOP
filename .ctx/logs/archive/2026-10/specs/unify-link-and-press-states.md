# unify-link-and-press-states

> 原目录 `2026-10/specs/unify-link-and-press-states/` 的三份文件已并入本文件（批次 708 归档压缩）。

## spec

# 统一链接语义色与按压态 Spec

## Why

同一页面里「跳转」有两种颜色（`text-accent` 主题色深字 18 处 vs `text-blue-*` 蓝色 132 处），读者无法从颜色判断「这是链接还是信息态」；而按压态用的是 `--surface-active: #FEE2E2`（党建红浅底，暗色 `#2A1A22`），约 20 个组件的 `:active` 都在复用它 ⇒ 按下任何中性按钮都会闪红。两处都是**令牌选错**，不是审美分歧。

## What Changes

- **链接语义色单一源**：新增 `.link` 组件类，颜色 = `--app-accent-soft-text`；hover 只加下划线（不改色，避免 hover 变浅掉对比度）；active 保持同色。全站**跳转类** `a` 内联色统一到 `.link` / `.text-accent`；蓝色退回「信息态」语义（`badge--info`、状态点、`bg-blue-*` 徽章），不再承担链接。
- **按压态单一源**：`--surface-active` 由党建红浅底改为中性灰（`var(--neutral-200)`，亮 `#E5E7EB` / 暗 `#334155`）；主题色控件按压走 `--app-accent-active-bg`；党建红实底按压走 `--party-red-active`（已存在，保持不变）。
- **按压动效**：新增 `--transition-press: 180ms ease-out` 与 `--press-shadow: inset 0 1px 2px …`；按钮 / 页签 / 分段 / chip / 下拉项 / `summary` / 分页钮的 `:active` 叠一层内阴影，**不加位移、不加缩放**。
- **规则沉淀**：细则写入 `DESIGN_SYSTEM.md`（§12.10 链接与按压 + SD-22…SD-24）；CLAUDE 热层本批**不动**（另立专项再精简）。
- **守卫**：新增 `link-color-guard`（`<a>` 上不得出现 `text-blue/sky/indigo`；`.link` 必须消费 softText）；`hover-state-guard` 增补按压断言（`--surface-active` 不得为红、主题控件 active 用 `activeBg`、内阴影唯一源）。

## Impact

- Affected specs: 组件层视觉语言（DESIGN_SYSTEM §二 / §十二）、交互三态（§12.8）
- Affected code:
  - `docs/src/styles.css`（令牌、`.link`、press 规则）
  - `docs/src/**/*.js`、`docs/index.html`（链接色迁移，约 43 文件）
  - `server/test/color-ratchet-guard.test.mjs`（新增）、`server/test/style-ratchet-guard.test.mjs`（增补）
  - `content/04_web_design/design-system/DESIGN_SYSTEM.md`

## ADDED Requirements

### Requirement: 链接语义色单一源

系统 SHALL 让所有页面内跳转链接使用同一主题色深字（`--app-accent-soft-text`），不得用 Tailwind 蓝色充当链接色。

#### Scenario: 同页两个跳转链接
- **WHEN** 首页同时出现「查看全部 →」与「完整日历 →」
- **THEN** 两者颜色相同，且 hover 都只加下划线，不出现蓝/主题色两种链接

#### Scenario: 信息态蓝色仍是蓝
- **WHEN** 某徽章表达「信息 / 待办」语义（`badge--info`、`bg-blue-*`）
- **THEN** 该蓝色保留（信息态），不受链接规则影响

### Requirement: 按压态配色与动效单一源

系统 SHALL 让中性控件的按压为中性灰、主题色控件的按压为主题色 `activeBg`、党建红实底为 `--party-red-active`；按压 SHALL 叠 1px 内阴影并过渡 180ms，不做位移与缩放。

#### Scenario: 点击中性页签
- **WHEN** 用户按下 `.btn-tab`
- **THEN** 背景变中性灰（不出现红色），并出现内阴影，松开 180ms 内回到常态

#### Scenario: 点击主题色选中页签
- **WHEN** 用户按下 `.btn-tab.active`
- **THEN** 背景为 `--app-accent-active-bg`（该主题的按压档），不落到中性灰

## MODIFIED Requirements

### Requirement: 交互三态（DESIGN_SYSTEM §12.8）

按压态由「`--surface-active` 统一红浅底」改为「中性灰 / 主题 `activeBg` / 党建红 `active` 三源」，并补 180ms 内阴影；hover 与 selected 口径不变。

## REMOVED Requirements

### Requirement: `--surface-active` 作为红浅底

**Reason**: 它把党建红带进了中性控件，构成「点一下闪红」的错误反馈。
**Migration**: 改指向 `var(--neutral-200)`；主题色控件改用 `--app-accent-active-bg`。

---

## tasks

# Tasks

> 顺序：先定令牌与组件类（单文件）→ 再迁移调用方（多文件，可并行）→ 守卫读最终值 → 文档 → 三次验证。
> 文件边界：Task 1 独占 `styles.css`；Task 2 只改 `docs/src/**/*.js` 与根 HTML，不动 `styles.css`。

- [x] Task 1: 令牌与组件类（`docs/src/styles.css`）
  - [x] SubTask 1.1 `--surface-active` 改 `var(--neutral-200)`（亮 `#E5E7EB` / 暗 `#334155`），删除深色段的红浅底覆盖。
  - [x] SubTask 1.2 新增 `--transition-press: 180ms ease-out`、`--press-shadow: inset 0 1px 2px rgba(15,23,42,.10)`（暗色 `rgba(0,0,0,.45)`）。
  - [x] SubTask 1.3 新增 `.link`（色 `--app-accent-soft-text`；hover 下划线 `underline-offset: 2px`；active 同色）；`.text-accent` 保留为别名。
  - [x] SubTask 1.4 按压规则：按钮 / 页签 / 分段 / chip / 下拉项 / `summary` / 分页钮 `:active` 叠 `--press-shadow`；`.btn-tab.active:active` 与主题色 chip 走 `--app-accent-active-bg`；按钮族 transition 换 `--transition-press`。

- [x] Task 2: 链接色迁移（`docs/src/**/*.js`、`docs/index.html`）
  - [x] SubTask 2.1 纯链接（`<a>` 且无 `bg-*`）：`text-blue-600/700/800`、`hover:text-blue-*`、`text-sky-*`、`text-indigo-*` → `text-accent`；hover 改 `hover:underline`。
  - [x] SubTask 2.2 信息态徽章 / 状态字（同串带 `bg-blue-*`、`badge--info`、`tint-*`）**保留蓝色**，逐条登记理由。
  - [x] SubTask 2.3 不得新增主题色 hex；迁移只换类名。

- [x] Task 3: 守卫
  - [x] SubTask 3.1 新增 `link-color-guard`：`<a>` 标签串内 `text-blue|sky|indigo` 计数为 0；`.link` 定义消费 `--app-accent-soft-text`；信息态白名单非空转。
  - [x] SubTask 3.2 `hover-state-guard` 增补：`--surface-active` 不得含红（`#FEE2E2` / `#2A1A22`）；主题色控件 active 断言 `--app-accent-active-bg`；`--press-shadow` 唯一源且无位移/缩放。
  - [x] SubTask 3.3 更新受影响基线（`style-baseline` / `hex-hardcode` / `ui-contrast` / `page-sweep` 如涉字色）。

- [x] Task 4: 文档与交付
  - [x] SubTask 4.1 `DESIGN_SYSTEM.md` 新增 §12.10（链接与按压）与 SD-22…SD-24；§12.8 三态表补按压三源。
  - [x] SubTask 4.2 执行日志批次 507（Why / What / Verification / Boundaries / sample-diff）。
  - [x] SubTask 4.3 定向 → daily → 全量；版本戳 bump；中文提交（不 push）。

# Task Dependencies

- Task 2 依赖 Task 1（`.link` 与 `text-accent` 就位后再迁移）。
- Task 3 依赖 Task 1、2（守卫读最终值）。
- Task 4 在各任务之后。

---

## checklist

# Checklist

## 链接

- [x] 全站 `<a>` 上不再出现 `text-blue-*` / `text-sky-*` / `text-indigo-*`（信息态徽章除外且逐条登记）
- [x] `.link` 颜色 = `--app-accent-soft-text`，hover 只加下划线，active 与常态同色
- [x] 首页「查看全部 →」与「完整日历 →」同色同 hover
- [x] `.text-accent` 仍可用（别名），无两套链接色

## 按压

- [x] `--surface-active` 亮/暗均为中性灰（`var(--neutral-200)`），不出现红
- [x] 主题色控件按压为 `--app-accent-active-bg`；党建红实底为 `--party-red-active`
- [x] 按钮 / 页签 / 分段 / chip / 下拉项 / `summary` / 分页钮按压均有 1px 内阴影
- [x] 按压过渡 180ms；无位移、无缩放
- [x] 静态行/卡仍无按压反馈

## 守卫

- [x] `link-color-guard` 全绿且非空转
- [x] `hover-state-guard` 按压断言全绿（三源 + 内阴影 + 无位移）
- [x] 既有基线逐条更新并注释理由，未削弱断言

## 文档与验证

- [x] `DESIGN_SYSTEM` §12.10 + SD-22…SD-24 已写入
- [x] 执行日志批次 507 已写入
- [x] 定向全绿；`npm run test:daily` 全绿；全量三通道 0 失败（红项只单跑诊断）
- [x] 版本戳 bump；中文提交（不 push）
