# lens C · 颜色 / 字号 / 间距 / 动效

- 覆盖：`docs/src/**` 391 js/css + 17 html；72 个页签渲染/拆件 + 30 个独立页入口。
- 一致：6 类（焦点环统一、`rounded-md`=0、方括号间距=0、`text-[9/10px]`=0、JS 裸毫秒=0、状态填充当字=0）。
- 不一致：18；冲突：6；无规则：4。

## P1

1. `styles.css:3704-3706` — `.status-badge` 用 `color-mix(--sb-color …)` 派生底/边/字，违反 DS_01 §2.11 与 `docs/src/AGENTS.md` 硬禁②。
2. `styles.css:3704-3729` — 该徽章仅亮色、无 `html.theme-dark` 覆盖且混色写死 `#fff`，违反 DS_01 §7.1/§7.2。
3. `styles.css:3764` — `.status-badge-popover{background:#fff}` 暗色无对应，应用 `--surface-elevated`。
4. `leader/members-tab.js:332`、`org/roster-tab.js:268`、`org/talent-tab.js:358` — 卡片挂 `bg-amber-50 border-amber-200`，违反 DS_03 §4.21。
5. `disc/attendance-tab.js:1432/1443/1452`、`leader/attendance-tab.js:276` — `text-orange-700` / `bg-orange-100` 表状态（全站 19 处）。
6. `disc/attendance-tab.js:944/949`、`leader/attendance-tab.js:153/163` — 必填星号 `text-red-600`（全站 84 处）。
7. `leader/review-tab.js:222/228` — 自造浅底块 `bg-amber-50` / `bg-blue-50` + `border-*-100`（100 档不在 U4 白名单）。
8. `visitor/projects-tab.js:448` — 行内 `box-shadow 0 0 0 1.5px color-mix(--party-red)`，违反 DS_04 §5.7/§5.8 与硬禁②。
9. `styles.css:4419/4424/5397` — `box-shadow 0 0 0 3px rgba(...)` 发光环，违反 DS_04 §5.3。

## P2（存量）

- 116 处 `text-(green|red|blue|amber)-700` 调色板状态字。
- 247 处 `.5` 档自由间距（`px-2.5` / `gap-2.5` / `py-1.5`）。
- 69 处 `text-[12px]` / `text-[13px]` 承担正文（含 `work-overview-secretary.js:51/116/122`、`header.js:454`）。
- 76 处行内 hex（`report-inbox.js:273-274`、`taskforce-view.js:116-120` 等），暗色无回溯。
- `.status-badge` 5px/2px/9px/7px/6px 自由间距；`0.72rem`（11.52px）表外字号；`--radius-md`(12px) 与徽标 pill 口径不一。
- `.tint-pill` / `tint-section` 族无 DS 编号；`style="cursor:pointer"` 行内样式。

## 冲突

1. DS_01 §2.9.2 允许 `text-*-600/700` 状态字 vs DS_03 §4.21 禁一切调色板状态字（116 处两种判法）。
2. DS_01 §2.11 禁 `color-mix` 派生主题色 vs §2.13 自己规定 `[data-tone=party-red]` 用 `color-mix`（实现大量使用，守卫只查 accent 三件套）。
3. DS_04 §5.3 禁裸毫秒 vs 守卫 `BARE_DURATION_EXCEPTIONS`（`styles.css:712/3770/3790`）永久放行 3 条。
4. DS_03 §4.21.3 禁自由间距 vs 守卫只禁方括号任意值（数字档仅棘轮 1148，247 处 `.5` 合法）。
5. DS_02 §3.2.2 禁不携行高任意值类承担正文 vs 守卫只判档位成员（`text-[12px]` 43 处 / `text-[13px]` 26 处不判红）。
6. DS_01 §2.9.2 称深色映射是白名单镜像，实现登记 `emerald/orange` 映射（`styles.css:4970/4976/5348/5359`），orange 属禁色相。

## 无规则

- `.status-badge` 徽标 + 可点下拉混合体无条目（现取 12px）。
- JS 注入 hex 作数据色（`status-badge.js:24/67`）无数据色来源约束。
- 看板 / 胶囊载体在 §4.20 四类载体中无判据。
- `archive/about` 冻结件的暗色/字号判据无现行编号（仅 D-950）。
