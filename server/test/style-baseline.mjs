// role: [工程师]+[AI]
// style-baseline.mjs — 「美学存量」基线数据（给 hex-hardcode-guard / control-font-guard 消费）
// 生成日期：2026-09-24（美学存量清理批）· 生成方式：按下方口径静态扫描 docs 全量文件后逐文件落表
// 口径与用法见两份守卫文件头部注释；本文件只放**数据**，不放判据。
// ⚠ 「收基线」= 删条目 / 减计数（缩减进度会自动前进）；**不得**为变绿而补条目或调大计数。

/** 硬编码 hex 基线：`文件 → { c: 处数, v: 该文件现存允许的 hex 值（小写） }`
 *  扫描范围＝docs 下全部 .js / .mjs / .css / .html（排除 docs/assets/vendor 第三方目录）
 *  抽取口径＝`#` + 3/4/6/8 位十六进制（CSS 颜色合法长度）+ 右侧词边界，且排除 HTML 实体（&#10003; 之类）
 *
 *  ── 存量清理（2026-09-25 美学与链接存量批）：**不改观感，逐处「原值 → 既有 :root 令牌」** ──
 *  换取原则＝只替换**与 `docs/src/styles.css :root` 令牌值逐字相等**的颜色字面量（同一位置前后色值肉眼等效：
 *  令牌值就是原字面量的值）；不做新造色、不碰 Tailwind 任意值类（`…-[#hex]`）、不碰 JS 颜色函数入参 /
 *  映射键 / `${hex}15` 类 alpha 拼接（那些 hex 是**逻辑入参**，换 var() 会坏）。5 个文件共清 **52 处**：
 *  `person-picker.css` 24→4（#9ca3af→--neutral-400 · #f3f4f6→--neutral-100 · #1f2937→--neutral-800 ·
 *  #e5e7eb→--neutral-200 · #6b7280→--neutral-500 · #d1d5db→--neutral-300 · #fde68a→--party-gold-light ·
 *  #ffffff→--neutral-0）· `roster-tab.js` 15→2（#3b82f6→--accent-blue · #ef4444→--functional-error ·
 *  #374151→--neutral-700）· `references.js` 23→17（#f3f4f6→--neutral-100 · #6b7280→--neutral-500 ·
 *  #ef4444→--functional-error）· `modal.js` 17→8（#3b82f6→--accent-blue · #ef4444→--functional-error ·
 *  #374151→--neutral-700）· `dashboard/stats.js` 19→15（#10b981→--functional-success ·
 *  #ef4444→--functional-error · #3b82f6→--functional-info · #9ca3af→--neutral-400）。
 *  ⚠ 剩下的 hex 多是**无同名令牌的 Tailwind 色阶**（#f9fafb / #fef3c7 / #94a3b8 …）或**深色态专用字面量**
 *  （`--acc-text-dark:#CBD5E1`），**不动**（不新造色）。
 *
 *  ── 存量清理（2026-09-26 美学存量清理续批）：再清 **50 处**（1957→1907），仍守同一等价性原则 ──
 *  本轮只动**「HTML `style="…"` 属性内、且与 :root 令牌值逐字相等」**的字面量（最保守的「纯 CSS 值语境」）：
 *  22 个文件 c 下调（`group-progress-tab.js` 15→7 · `signup-panel.js` 6→1 · `todo-tab.js` 6→1 ·
 *  `visitor/review-tab.js` 5→1 · `visitor/projects-tab.js` 11→10 · `assign-tab.js` 12→10 ·
 *  `report-entry.js` 6→4 · `report-inbox.js` 6→5 · `notification-tab.js` 8→7 · `today-tab.js` 8→6 ·
 *  `kanban-tab.js` 8→5 · `tasks-tab.js` 9→6 · `archive-tab.js` 4→2 · `writing`/`activity-entry`/`activities-tab`/
 *  `development-tab`/`members-tab`/`tab-bar`/`issue-list`/`taskforce-view`/`leader/write-tab` 各 −1~−2）；
 *  `taskforce-entry.js` 唯一一处清空 ⇒ 删条目（文件数 92→91）。
 *  ⚠ **有意不碰**（同批已核）：① `var(--app-accent, #B91C1C)` 兜底字面量——§2.8 兜底规则**明文规定**该写法
 *  （「归档/反馈/通知等非工作台页回退党建红 `#B91C1C`」），属**文档化约定**而非游离 hardcode；② `--acc-*-dark`
 *  深色态字面量（`#F87171`/`#FCA5A5` 等，本轮曾误改 7 处、已逐处还原）；③ JS 对象映射 **keys**（`{'#CE1126':…}`）
 *  与 `${c}15` 类 **alpha 拼接**（如 `taskforce-view.js::dotDarkVars`，换 `var()` 会拼坏）；④ Tailwind 任意值类
 *  `…-[#hex]`；⑤ 禁改文件（`styles.css` / `inspector.js` / `work-overview.js` / `secretary/overview-tab.js`）
 *  与 H4 top5 特批文件（`help.html` / `about.css` / `constants.js` / `taskforce-tab.js`）。
 *
 *  ── 存量清理（2026-09-26 美学存量清理末批 · 特批解禁批）：再清 **16 处**（1907→1891），口径与前两批同 ──
 *  支书「未完成的工作全面完成」⇒ 前几批标「需支书特批」的文件本批视为已特批，逐项处置：
 *  ① 仍守「HTML `style="…"` 属性内 + 与 `:root` 令牌值逐字等值 + 非 `var()` 兜底 + 非 `--acc-*-dark`
 *     深色态字面量 + 非 JS 函数入参」的最保守口径，清 16 处（5 个文件 c 下调）：
 *     `inspector.js` 23→19（#CE1126→--party-red ×3 · #9CA3AF→--neutral-400 ×1）·
 *     `work-overview.js` 16→12（#F59E0B→--functional-warning ×2 · #EF4444→--functional-error ×1 ·
 *     #3B82F6→--functional-info ×1）· `taskforce-tab.js` 58→54（#10B981→--functional-success ×3 ·
 *     #CE1126→--party-red ×1）· `secretary/overview-tab.js` 30→27（#EF4444→--functional-error ×1 ·
 *     #F59E0B→--functional-warning ×1 · #0EA5E9→--accent-sky ×1）·
 *     `disc/attendance-tab.js` 20→19（#0EA5E9→--accent-sky ×1）。
 *  ② **有意不碰**（逐处理由见执行报告）：`--tint:<hex>` 内联颜色变量（深色由 CSS color-mix + 单独
 *     `--acc-text-dark` 驱动，token 化会二次适配 ⇒ 改深色渲染）；`dotDarkVars('#hex')` 一类**函数入参**
 *     （函数按 hex 串查 `_TEXT_DARK_MAP` 映射表，换成 `var()` 会查不到 ⇒ 深色圆点回退浅色）；
 *     `#B91C1C`（与 `:root` 等值的只有角色识别色 `--accent-secretary/-deputy-secretary`，按值换令牌会把
 *     §2.8-①品牌统一层的党建红错标成②角色识别色）。
 *  ③ 同批 `about.css`（50 处）进 `EXCEPTIONS`：关于页＝文档页（§4.18.1），自带作用域隔离的 `--ab-*`
 *     暖纸色板，无全局同名令牌 ⇒ 不可清（不许新造色）。`help.html` 例外理由订正（其内联 `<style>` 是文档页
 *     调色板；`@media print` **不在** help.html，在 `docs/src/styles.css:4313`，且打印段用的是 `white`
 *     关键字与 `var()`，无需显式 hex）。
 *  ④ **`HEX_TOTAL_BASELINE` 有意保持 2025**（存量起点）：H4 据此显示 ↓134（2025−1891）。
 *     条目数 91 不变（无文件清零）；全站 distinct 值仍 168（被清的值在别处仍存）。
 *
 *  ── 存量清理（2026-09-26 · 深色覆盖段 token 化批）：再清 **138 处**（1891→1753），口径＝「深色段字面量 → var(--*)」──
 *  支书裁定（2026-09-26，本批）：把 `docs/src/styles.css` **深色覆盖段**（`html.theme-dark …` 规则体）里**与该段令牌深色值逐字相等**
 *  的颜色字面量换成 `var(--*)`。**等价性是硬前提**：这些规则只在 `html.theme-dark` 下匹配，被引令牌全站仅在
 *  `:root`（浅色）与 `html.theme-dark`（深色）定义过（无元素级/内联覆盖）⇒ `var()` 在此段解析出的值 ＝ 原字面量
 *  （逐字节等价），**浅色态不受影响**（这些规则在浅色下不匹配）。只动 `styles.css`（唯一 c 变动：467 → 329）。
 *  · 取令牌按**值对齐**：`#141D2F→--surface-card` · `#1A2438→--surface-elevated` · `#0B1220→--surface-page` ·
 *    `#111827→--neutral-50` · `#1E293B→--neutral-100` · `#334155→--neutral-200` · `#475569→--neutral-300` ·
 *    `#94A3B8→--neutral-400`（`.text-gray-400`）/`--neutral-500`（其余灰字）· `#CBD5E1→--neutral-600` ·
 *    `#E2E8F0→--neutral-700` · `#F1F5F9→--neutral-800` · `#F8FAFC→--neutral-900` ·
 *    `#34D399→--functional-success` · `#FBBF24→--functional-warning` · `#F87171→--functional-error` ·
 *    `#60A5FA→--functional-info`。⚠ `#1E293B`＝`--neutral-100` **也**＝`--surface-hover`（深色同值）⇒ 取名只是**名义**
 *    （等价性不受影响），本批**统一取中性阶**以免同名歧义。取值不新增、令牌取值一字未改。
 *  · **有意不碰**（同批已核，逐处理由见执行报告）：① `var(--acc-border-dark, #334155)` 的**兜底字面量**
 *    （§2.8 兜底约定，属「var 兜底」档，非「深色段属性值」档）；② 深色段内**不等于任何深色令牌值**的 80 处
 *    （`#64748B` · `#243244` · `#FB923C` · `#FCA5A5` · `#93C5FD` · `#4ADE80` · `#38BDF8` · `#A78BFA` ·
 *    `#22D3EE` · `#C4B5FD` · `#FDBA74` · `#FDE68A` · `#D97706` · `#1B1E24` · `#8A6D1F` · `#D4AF37` · `#C9A227` ·
 *    `#BEF264` · `#A3E635` · `#67E8F9` · `#6EE7B7` · `#FACC15` · `#86EFAC` · `#FCD34D` · `#FDE047` · `#D8B4FE` ·
 *    `#FDA4AF` · `#7DD3FC` · `#5EEAD4` · `#AEB6C2` · 及 `var()` 兜底 `#B91C1C`/`#CE1126`/`#6366F1`/`#6B7280`/
 *    混合目标 `#FFFFFF`/`#fff`）——**无同名深色令牌**，硬换会变观感（不新造色）；③ 令牌定义块
 *    `html.theme-dark { … }`（其 23 处 hex 是**令牌定义本身**）不动。
 *  · `HEX_TOTAL_BASELINE` **仍保持 2025**（存量起点）⇒ H4 本批显示 ↓272（2025−1753）；条目数 91 不变
 *    （无文件清零）；全站 distinct 值仍 168（被清的值仍存于令牌定义处）。**H5 不加条目**：本批是**同文件内
 *    字面量 → var()**，不是文件间搬移（`HEX_MOVE_LEDGER` 的 ①②③ 判据——值须已离开 `from`、已进入 `to`——不适用）。 */

// ── 存量清理（2026-09-26 · `core/domain/constants.js` 色值单一源批）：清 **70 处**（该文件 137→67）──
// 口径＝「裸 hex 字面量 → **同文件内唯一色值表 `_C` 的语义令牌名**」（**不是**跨文件搬移 ⇒ `HEX_MOVE_LEDGER` 不登记）：
//   · 映射键族 `_TEXT_DARK_MAP`（50 处）改为 `[_C.x]: _C.y`，由 `_C` 派生；
//   · 值 / 入参 / 兜底字面量 63 处改 `_C.*`（ROLE_COLORS · ACTIVITY_CAT_COLOR · ACCENT_COLORS · ACCENT_PALETTE ·
//     DEEP_ACCENT_RULES · solidAccentStyle · _ACTIVITY_TYPE_BASE · ACTIVITY_CLASSIFICATION · 两处 `|| '#CBD5E1'` 兜底）；
//   · 注释 / jsdoc 里 24 处 hex **保留**（说明性文字，非逻辑字面量）。
// 43 个色值此后各只出现一次（都在 `_C` 表内）；**值集合一字未变**（distinct 仍 45：注释里的 `#d4af37` / `#fee2e2` 仍在）
//   ⇒ H1/H2 判据不受影响，仅该文件 c 137→67（全站 distinct 168 与条目数 91 均不变）。

// ── 存量清理（2026-09-28 · 色彩二分批）：清 **74 处**（1619→1545）──
// 口径＝「`var(--tok, <硬编码兜底>)` 且 `--tok` 已在 `:root` 有正式默认值 ⇒ 删兜底（逐字等值 ⇒ 零观感变化）」＋
//   「`#EF4444`→`var(--functional-error)`（值等 ⇒ 零变化）」。含与 `classList.toggle(同一字面量)` 成对耦合的
//   Tailwind 任意值类 `[color:color-mix(in_srgb,var(--app-accent,#B91C1C)_60%,#000)]`——类串与 toggle 字面量含同一子串，
//   一次子串替换即成对同步；**23 文件 c 下调**（清单与「改前→改后」见执行报告）；`docs/src/services/governance/issues.js` 清零 ⇒ 删条目（81→80）。
//   distinct 值仍 167；`HEX_TOTAL_BASELINE` 有意保持 2025。**有意不碰**见下方 `HEX_FILE_BASELINE` 前的本批注。

// ── 2026-10-23 批次 505 重设（spec `redesign-theme-palette-and-density` Task 9）──
// 主题色板改为 **7 主题 × 亮/暗 × 8 个手选 hex**（112 个 token；其中与既有中性值重合的仅 #FFFFFF）。
// 因此 `constants.js` / `styles.css` 的 (文件, 值) 与处数**必然上涨**——这是「主题色只能在表内定义」的
// **明确例外**，不是新增游离 hardcode：
//   · 例外面 = `docs/src/core/domain/constants.js` 的 `ACCENT_COLORS` 表
//     ＋ `docs/src/styles.css` 的默认金 16 个原始变量；两处逐值来自同一张表（hex-hardcode-guard::H6 机检：
//     除 #FFFFFF 外，全部色板值只允许出现在这两个文件）。
//   · 同批 Task 4/5/7/8 已把 JS 内联派生（`--acc-text-dark: color-mix(...)` 等）清零 ⇒
//     23 个文件的 hex 条目按收基线纪律删除（appearance-controls / calendar / insight-view / issue-detail /
//     issue-form / modal / reactions / settings-entry / disc/review / leader/{attendance,inspection,members,review} /
//     org/{inspection,talent} / prop/tasks / secretary/{assign,feedback,work-map} / today / visitor/{inspection,projects,review}）。
//   · 处数 1545 → 1419、distinct 168 → 287、文件 74 → 51（全部按实况重算；H1/H2 仍逐文件判红）。
// 收基线纪律不变：不得为变绿补条目；新增游离值仍由 H1/H2 判红。
export const HEX_BASELINE = {
  // 2026-11-03 批次 533（B-522-2）：help.html 一轮令牌化 532 → 167 处（#4B5563 等 365 处改 var(--*)），
  //   保留 167 处不可令牌化色（徽标三联/二联、文档页暖纸色、角色色、3 处渐变）。同批把该文件从
  //   `allowNew` 例外改为**只减不增**棘轮（见 hex-hardcode-guard EXCEPTIONS 理由）。
  // 2026-11-04 批次 534（Task 6.1）：内联徽标两族 84 处改 `.doc-tag--ok` / `.doc-tag--warn` 类
  //   （色值收敛到页内 <style> 与既有令牌）⇒ 167 → **48** 处；值集不变（#ECFDF5 / #A7F3D0 仍在类定义里）。
  'docs/help.html': { c: 48, v: [
      '#0891b2', '#7c3aed', '#7c5a14', '#86efac', '#93c5fd', '#a7f3d0', '#b45309',
      '#b91c1c', '#bae6fd', '#ce1126', '#d97706', '#e5e7eb', '#ecfdf5', '#edeef0',
      '#eeeff2', '#f0dfa8', '#f1f2f4', '#f6d1d1', '#fafaf9', '#fcfcfb', '#fdba74',
      '#fdf2f2', '#fdfbf4', '#fff', '#fffbeb', '#fffbfb',
  ] },
  'docs/login.html': { c: 3, v: [
      '#7a0010', '#9b0000', '#e5e7eb',
  ] },
  'docs/src/about.css': { c: 50, v: [
      '#14161a', '#1b1e24', '#22262d', '#33383f', '#3b3226', '#6c6254', '#756b5d',
      '#7c5c14', '#7e7870', '#94897a', '#948e85', '#a80f1c', '#a9a398', '#aba191',
      '#c9a227', '#ce1126', '#e3c24f', '#e6dfd2', '#e8e4dc', '#f0ebe2', '#f6f2eb',
      '#faf8f4', '#fbe9e4', '#fdf1ea', '#fff', '#fff8ee', '#fffdf6',
  ] },
  'docs/src/components/dashboard/activity-panel.js': { c: 2, v: [
      '#6b7280', '#f9fafb',
  ] },
  'docs/src/components/dashboard/gallery.js': { c: 1, v: [
      '#6b7280',
  ] },
  'docs/src/components/governance/panels/member-change-panel.js': { c: 1, v: [
      '#b91c1c',
  ] },
  'docs/src/components/governance/views/notice-view.js': { c: 2, v: [
      '#3b82f6', '#fff',
  ] },
  'docs/src/components/governance/wizard/org-setup-wizard.js': { c: 7, v: [
      '#16a34a', '#ce1126', '#ef4444', '#ffd700',
  ] },
  'docs/src/components/governance/pickers/person-picker.js': { c: 2, v: [
      '#ce1126',
  ] },
  'docs/src/components/governance/views/query-view.js': { c: 2, v: [
      '#3b82f6',
  ] },
  'docs/src/components/governance/views/work-overview.js': { c: 1, v: [
      '#b91c1c',
  ] },
  'docs/src/components/person-picker.css': { c: 2, v: [
      '#92400e', '#fef3c7',
  ] },
  'docs/src/components/record/inspector.js': { c: 1, v: [
      '#ce1126',
  ] },
  'docs/src/components/record/report-inbox.js': { c: 3, v: [
      '#b91c1c', '#ef4444', '#f59e0b',
  ] },
  'docs/src/components/record/taskforce-view.js': { c: 5, v: [
      '#0d9488', '#10b981', '#10b98115', '#3b82f6', '#6366f1',
  ] },
  // 2026-12-02 批次 685（S4）：references.js 写入层切出 references-doc-actions.js、工具与静态表切出
  //   references-helpers.js ⇒ 原 14 处逐值分流：references.js 4 / helpers 6 / doc-actions 4（合计不变）。
  'docs/src/components/sections/references.js': { c: 4, v: [
      '#047857', '#1d4ed8', '#b45309',
  ] },
  'docs/src/components/sections/references-helpers.js': { c: 6, v: [
      '#047857', '#b45309', '#d1fae5', '#fef3c7',
  ] },
  'docs/src/components/sections/references-doc-actions.js': { c: 4, v: [
      '#047857', '#ecfdf5',
  ] },
  'docs/src/components/shell/header.js': { c: 2, v: [
      '#fff', '#ffffff',
  ] },
  // 2026-12-01 批次 682（S4）：FALLBACK_ACCENT 与色板说明随加载骨架切到 tab-bar-progress.js
  //   ⇒ tab-bar.js 清零（删条）、tab-bar-progress.js 登记（2 处），条目总数不变。
  'docs/src/components/shell/tab-bar-progress.js': { c: 2, v: [
      '#b91c1c', '#ffd700',
  ] },
  'docs/src/components/ui/relation-matrix.js': { c: 2, v: [
      '#1f2937',
  ] },
  'docs/src/components/ui/status-badge.js': { c: 1, v: [
      '#9ca3af',
  ] },
  // 2026-11-10 批次 540：`icons.js` 的 `stroke: '#FFF'` 示例删除（硬编码从唯一图标源向调用点传播的源），
  //   该文件 hex 清零 ⇒ 按收基线纪律删除条目，文件数 45 → 44。
  'docs/src/core/base/utils.js': { c: 12, v: [
      '#16a34a', '#1f2937', '#3b82f6', '#ef4444', '#eff6ff', '#f0fdf4', '#fef2f2',
      '#fff',
  ] },
  // 2026-11-29 批次 665（S4 第 1 批）：`core/domain/constants.js` 按域拆分（theme / accent / misc），
  //   逐值**整体搬移**（`HEX_MOVE_LEDGER` 逐值对照），处数 213 → 5 + 147 + 61（合计不变）：
  //   · constants.js 只留角色/活动标签与残留 3 值（#fee2e2 / #fef2f2 注释与兜底、#ffd700 党徽金）
  //   · theme.js ＝ _C 语义色表 + ROLE_COLORS + 活动类别色（61 处 / 45 值）
  //   · accent.js ＝ ACCENT_COLORS 主题色板 + accentButtonColors（147 处 / 139 值，含主题色例外面）
  'docs/src/core/domain/constants.js': { c: 5, v: [
      '#fee2e2', '#fef2f2', '#ffd700',
  ] },
  'docs/src/core/domain/accent.js': { c: 147, v: [
      '#04161a', '#07130e', '#0a0e1c', '#0b4f5a', '#0b5e6b', '#0c6371', '#0f6d7b', '#140e1b',
      '#162a30', '#1a2c24', '#1c0a08', '#1d2645', '#1d333a', '#1e0f07', '#1e1503', '#1f0a0d',
      '#1f5238', '#21342b', '#242f52', '#243c44', '#254a52', '#273c32', '#278b9d', '#285f45',
      '#2a93a6', '#2b2439', '#2b375e', '#2b3a78', '#2b6449', '#2f2717', '#2f4e3e', '#2f6b4f',
      '#303c5e', '#324287', '#33241a', '#332b43', '#36468f', '#372220', '#38301c', '#3a171b',
      '#3b324d', '#3c2b1f', '#3d4e9c', '#402925', '#423821', '#431d23', '#443654', '#453225',
      '#49302c', '#49936f', '#4c232a', '#4e9b76', '#523c66', '#54441e', '#573827', '#5c332e',
      '#5e252b', '#5f4873', '#6275cb', '#63b8c7', '#654c7a', '#667ad4', '#6d5382', '#6e4e08',
      '#7a201b', '#7a3a16', '#7cc4a0', '#8971a8', '#8e0f1c', '#8e75ae', '#8f9edb', '#8fcbd6',
      '#91650d', '#932920', '#96121f', '#9a6b0f', '#9b2c22', '#9fd3b6', '#a04b27', '#a16207',
      '#a32b24', '#a81527', '#a9502a', '#a97a12', '#a9b6e0', '#b45b33', '#b79fcb', '#b9dce2',
      '#bd9231', '#be643a', '#c1663b', '#c3b0d6', '#c4dcd0', '#c89a34', '#c8cee9', '#ca564b',
      '#ce1126', '#d24350', '#d25a4e', '#d3e7eb', '#d8cce2', '#d8e9e0', '#dae0f0', '#dfeff2',
      '#e04a56', '#e0796f', '#e0b24c', '#e39b6f', '#e3f0e9', '#e4dbec', '#e4e8f5', '#e8c97a',
      '#e8d5a3', '#e9f4f6', '#ece4f1', '#edba96', '#edcdb9', '#edf5f0', '#eef0f9', '#efc8c2',
      '#f0b5ac', '#f0ccd1', '#f0dfac', '#f1c6cb', '#f26e79', '#f2d3ce', '#f2d8c7', '#f4f0f7',
      '#f6aab2', '#f6dee1', '#f6eac6', '#f7e2de', '#f7e4d8', '#fbebec', '#fbeeec', '#fbf0e9',
      '#fbf3dc', '#ffd700', '#ffffff',
  ] },
  'docs/src/core/domain/theme.js': { c: 61, v: [
      '#000', '#0369a1', '#047857', '#059669', '#0e7490', '#0ea5e9', '#10b981', '#16a34a',
      '#1d4ed8', '#22c55e', '#22d3ee', '#2563eb', '#34d399', '#38bdf8', '#3b82f6', '#4ade80',
      '#4b5563', '#4f46e5', '#60a5fa', '#6b7280', '#7c3aed', '#7dd3fc', '#92400e', '#94a3b8',
      '#991b1b', '#9b0000', '#9ca3af', '#a16207', '#a5b4fc', '#a78bfa', '#b91c1c', '#c2410c',
      '#c4b5fd', '#cbd5e1', '#ce1126', '#d4af37', '#d97706', '#dc2626', '#f87171', '#fb923c',
      '#fbbf24', '#fef2f2', '#fefce8', '#ffd700', '#fff',
  ] },
  // 2026-11-04 批次 534（Task 6.5）：弹窗内联色改令牌（--surface-card / --neutral-900/700/500/400/300），
  //   仅剩无同名令牌的 #F9FAFB ⇒ 7 → **2** 处（1 处在注释里说明为什么不换）。
  'docs/src/data/data-adapter.js': { c: 2, v: [
      '#f9fafb',
  ] },
  'docs/src/entries/pages/about-entry.js': { c: 18, v: [
      '#0e7490', '#0ea5e9', '#15803d', '#2563eb', '#64748b', '#6b7280', '#900',
      '#b91c1c', '#c2410c', '#ce1126', '#fee', '#ffd700',
  ] },
  // 2026-11-04 批次 534（Task 6.5）：类别色兜底改 var(--neutral-500)（仅用于 tone 判定）⇒ 5 → 4 处。
  'docs/src/entries/pages/activity-entry.js': { c: 4, v: [
      '#6b7280', '#a16207', '#ce1126', '#ffd700',
  ] },
  'docs/src/entries/pages/archive-entry.js': { c: 1, v: [
      '#6b7280',
  ] },
  'docs/src/entries/pages/help-entry.js': { c: 4, v: [
      '#7a0010', '#ce1126', '#d1d5db', '#fdf2f2',
  ] },
  'docs/src/entries/tabs/disc/attendance-tab.js': { c: 7, v: [
      '#14b8a6', '#16a34a', '#94a3b8', '#ef4444', '#f59e0b',
  ] },
  'docs/src/entries/tabs/disc/inspection-tab.js': { c: 1, v: [
      '#94a3b8',
  ] },
  'docs/src/entries/tabs/leader/write-tab.js': { c: 9, v: [
      '#0e7490', '#10b981', '#3b82f6', '#475569', '#6b7280', '#ce1126', '#d1d5db',
      '#e5e7eb',
  ] },
  // 2026-11-29 批次 669（S4）：`archive-tab.js` 拆件后 #999 随上传弹窗进 act（处数 / 值不变）。
  'docs/src/entries/tabs/prop/archive-tab-act.js': { c: 1, v: [
      '#999',
  ] },
  // 2026-11-29 批次 666（S4）：`calendar-tab.js` 拆分，两处模板色随 WRITE_TEMPLATES 搬入 `calendar-tab-write-panel.js`
  //   ⇒ 条目改签（处数 / 值集一字不变；同日 H6 的色板例外不受影响）。
  'docs/src/entries/tabs/secretary/calendar-tab-write-panel.js': { c: 2, v: [
      '#ce1126', '#ffd700',
  ] },
  // 2026-11-30 批次 674（S4）：汇报区块切出后，类目色点随块入 reports；旧条目 c 6→1（余 #ce1126 的 accentColor）。
  'docs/src/entries/tabs/secretary/group-progress-tab.js': { c: 1, v: [
      '#ce1126',
  ] },
  'docs/src/entries/tabs/secretary/group-progress-reports.js': { c: 3, v: [
      '#16a34a', '#ef4444', '#f59e0b',
  ] },
  'docs/src/entries/tabs/secretary/notification-tab.js': { c: 1, v: [
      '#ce1126',
  ] },
  'docs/src/entries/tabs/visitor/activities-tab.js': { c: 6, v: [
      '#6b7280', '#ce1126', '#f9fafb',
  ] },
  'docs/src/entries/tabs/visitor/attendance-tab.js': { c: 2, v: [
      '#3b82f6',
  ] },
  'docs/src/entries/tabs/visitor/todo-tab.js': { c: 1, v: [
      '#ffd700',
  ] },
  'docs/src/services/activity/decision-tree.js': { c: 4, v: [
      '#ce1126', '#ffd700',
  ] },
  'docs/src/services/branch/branch-doc.js': { c: 1, v: [
      '#b45309',
  ] },
  'docs/src/services/branch/org-wizard-report.js': { c: 4, v: [
      '#ce1126', '#ffd700',
  ] },
  // 2026-10-31 P8：状态色拆「填充 / 文字」两层，亮色文字档新增 #047857（success）/ #991B1B（error）/
  //   #1D4ED8（info），暗色档沿用既有 #34D399 / #F87171 / #60A5FA ⇒ 处数 383 → 389（+6），值集 +1。
  //   只新增文字档 token 定义（4 段共 6 行），组件仍零裸 hex；收基线与实现同批。
  // 2026-11-03 批次 530（B-518-1 状态胶囊收口）：`.badge--warning` 的字色 `#92400E` 改取
  //   `var(--status-warning-text)`（该令牌亮色值即 #92400E，零观感变化）⇒ 按实况收基线 389 → **387**
  //   （另一处为历史批次已清未随注）。只减不增，未放宽任何判红面。
  // 2026-11-04 批次 534（Task 6.2 / 6.5 复核）：先按实况收基线 387 → 381；
  //   同批 Task 6.3 把 toast 的 #16a34a / #eff6ff 从 utils.js 搬入 --toast-* 令牌定义（见 HEX_MOVE_LEDGER），
  //   故 styles.css 处数 381 → **388**（+7：搬入 2 值 + 既有值在令牌定义中的新增引用；搬移合法性由 H5 逐值校验）。
  'docs/src/styles.css': { c: 388, v: [
      '#047857', '#16a34a', '#eff6ff',
      '#000', '#91650d', '#bd9231', '#0284c7', '#0369a1', '#059669', '#0b1220', '#0e7490', '#0ea5e9', '#0f172a',
      '#102a32', '#10b981', '#111827', '#12291f', '#141d2f', '#15803d', '#16233a',
      '#1a2438', '#1b1e24', '#1d4ed8', '#1d5a69', '#1e1503', '#1e293b', '#1e5c44',
      '#1f2937', '#22c55e', '#22d3ee', '#243244', '#251a38', '#2563eb', '#29456e',
      '#2a171a', '#2a1a22', '#2e2410', '#2e2510', '#2f2717', '#334155', '#34d399',
      '#374151', '#38301c', '#38bdf8', '#3b82f6', '#423821', '#475569', '#48346b',
      '#4a000a', '#4ade80', '#4b5563', '#4f46e5', '#54441e', '#5a2a2f', '#5c4718', '#5eead4',
      '#60a5fa', '#6366f1', '#64748b', '#67e8f9', '#6b7280', '#6e4e08', '#6ee7b7',
      '#7a0010', '#7a838f', '#7c3aed', '#7dd3fc', '#7e22ce', '#86efac', '#8a6d1f',
      '#8b5cf6', '#92400e', '#93c5fd', '#94a3b8', '#990c1b', '#991b1b', '#9a6b0f',
      '#9b0000', '#9ca3af', '#a16207', '#a3e635', '#a5b4fc', '#a5f3fc', '#a78bfa', '#a97a12',
      '#aeb6c2', '#b00e20', '#b91c1c', '#bae6fd', '#bbf7d0', '#bef264', '#bfdbfe',
      '#c2410c', '#c4b5fd', '#c89a34', '#c9a227', '#cbd5e1', '#ce1126', '#cffafe',
      '#d1d5db', '#d1fae5', '#d4af37', '#d8b4fe', '#d97706', '#dbeafe', '#dc2626',
      '#dcfce7', '#e0b24c', '#e0f2fe', '#e2e8f0', '#e5e7eb', '#e8c97a', '#e8d5a3',
      '#e9d5ff', '#ede9fe', '#ef4444', '#f0dfac', '#f0fdf4', '#f1f5f9', '#f3e8ff',
      '#f3f4f6', '#f59e0b', '#f6eac6', '#f87171', '#f8f9fa', '#f8fafc', '#f9fafb',
      '#fafaf5', '#fb923c', '#fbbf24', '#fbf3dc', '#fca5a5', '#fcd34d', '#fda4af',
      '#fdba74', '#fde047', '#fde68a', '#fecaca', '#fed7aa', '#fee2e2', '#fef2f2',
      '#fef3c7', '#fef9c3', '#ffd700', '#ffedd5', '#fff', '#fff7ed', '#fffbeb',
      '#ffffff',
  ] },
  // 2026-11-04 批次 534（Task 5.2）：`tailwind-config.js` 的 party / primary / neutral / surface
  //   全部改为 `var(--*)` 映射（色值只留 styles.css 一处）⇒ 该文件 hex 清零，按收基线纪律删条目。
};

/** 硬编码 hex 规模下限（守卫的非空转判据：低于此值说明抽取口径失效或台账被删减） */
// ⚠ 2026-11-04 批次 534（spec unify-ui-signals Task 5.5）：本批按**实况**重设三档基数——
//   处数 812 / 值 291 / 文件 45（tailwind-config hex 清零、activity-view 清零、help 徽标族收敛）。
//   `HEX_TOTAL_BASELINE` 由「存量起点」改为「当前实况」：本批起它随收基线同步下沉，
//   H4 的缩减读数以「上一批基线」为参照，不再固定盯 2025 起点。
//   H3 的防呆下限随实况下沉（文件 47→45、处数 1400→800）；**不是放宽**——真正的判红项是
//   H1（新增值）/ H2（处数上涨）/ 僵尸登记，本下限只防「台账被悄悄删空」。
// 2026-11-30 批次 674（S4）：`group-progress-tab.js` 的「组员汇报」区块切出，3 处类目色点随块搬入
//   `group-progress-reports.js` ⇒ 全站处数 814 → **812**（旧条目 c 6→1、新文件 c 3），逐值对照见 `HEX_MOVE_LEDGER`。
// 2026-12-02 批次 685（S4）：references 拆分后按实况收基线 812 → **811**（纯搬移；文件 44 → 46，
//   条数与三件文件合计同步）。只减不增，未放宽任何判红面。
export const HEX_TOTAL_BASELINE = 811;
// 93 → 92（2026-09-25）：`docs/settings.html` 整体重做后其硬编码 hex 清零 ⇒ 该条目按收基线纪律删除，
//   条目数随之 −1（H3 要求「基线条目数 ＝ 声明文件数」，两处必须同步动）。
//   `HEX_TOTAL_BASELINE` **有意保持 2025**：它是「存量起点」，H4 会据此显示 ↓15 的缩减进度（该文件真少了 15 处）。
//   2026-09-25 存量清理批再清 52 处（5 个文件 c 下调，见上 HEX_BASELINE 头注）⇒ H4 现显示 ↓68（2025−1957）；
//   条目数不变（92，无文件清零）；全站 distinct 值仍为 168（被清的值在其它文件仍存）。
//   2026-09-26 续批再清 50 处 ⇒ H4 现显示 ↓118（2025−1907）；`taskforce-entry.js` 清零删条目 ⇒ 条目数 92→91
//   （H3「条目数 ＝ 声明文件数」同步）；全站 distinct 值仍为 168（仍无值消失至零）。
//   2026-09-26 末批（特批解禁）再清 16 处 ⇒ 1907→1891（H4 ↓134）。
//   2026-09-26 深色覆盖段 token 化批再清 138 处（`styles.css` c 467→329，见上 HEX_BASELINE 头注）
//   ⇒ H4 现显示 ↓272（2025−1753）；条目数仍 91；全站 distinct 值仍为 168（被清的值仍存于令牌定义处，
//   **H5 不加条目**——本批是同文件内「字面量 → var()」，非文件间搬移）。
//   2026-09-28 颜色章法批（支书「新组件没章法」）：① `committee-meeting-tab.js` 唯一处 `#C8102E` 内联
//   主按钮底色改走语义类 `.btn-accent` ⇒ 该文件 hex 清零、按收基线纪律删条目，条目数 91→90；
//   ② `assign-tab.js` 三处主题色首字块内联（含硬编码兜底）收敛为语义类 `.accent-avatar` ⇒ c 10→3
//   （余 `#f87171`/`#fff` 为「危险」徽章深色字与 color-mix 白）；`group-progress-tab.js` 改走
//   `var(--app-accent-*)`（该处原即 rgba、非 hex）⇒ c 仍 7；`styles.css` 给 `--app-accent` 三件套补正式
//   默认值 + `.sel-accent-on` 去兜底 ⇒ c 仍 329（同批新增/移除的 hex 相抵）。全站 distinct 值仍 168。
//   2026-09-28 颜色存量批（支书裁定「色板外党建红 #C8102E 统一到规范值 #CE1126」）：
//   `docs/` 下 15 文件 / 34 处 `#C8102E` 全部改走 `var(--party-red)`（＝#CE1126，品牌统一层令牌，
//   逐处观感零变化——原值 #C8102E 与 #CE1126 均为党建红实底白字 CTA/党务标签；唯一例外：
//   `disc/inspection-tab.js` 的 PersonPicker `accentColor`（JS 入参，仅供 hexToRgba/darkenHex 解析、
//   不可换 var()）删去显式覆盖 ⇒ 回落到组件自带默认 `#CE1126`，与本批统一目标一致）。
//   ⇒ 9 个文件 hex 清零（form-shell / signup-panel / workspace-shell / notice-entry /
//   party-committee-meeting-entry / wizard-entry / party-committee{branches,dispatch,review}-tab）按收基线纪律删条目；
//   6 个文件 c 下调（header 6→5 · org-setup-wizard 18→8 · references 17→16 · disc/inspection-tab 12→11 ·
//   report-up-tab 5→3 · notice.js 3→2）。全站 distinct 值 168→167（`#c8102e` 全站消失）。
//   `HEX_TOTAL_BASELINE` 有意保持 2025（存量起点）。
//   2026-10-19 支书圈定现代金 #F5C518（默认金由深棕 #A16207 改回真金）：
//   ① `core/domain/constants.js` 的 participant.hex 改 `#F5C518`，并新增 `accentButtonColors` 的深字
//     `#1F2937`（两处）⇒ 该文件 c 由 67 按**实况**校准为 74（含历史未随注的 4 处），v 增补 `#f5c518`；
//   ② `styles.css` 的 `--accent-default` / `--app-accent-ink` / `--app-accent-text` 增补 `#f5c518` / `#1F2937`
//     ⇒ v 增补 `#f5c518`（c 维持 304，实测更低，H2 只判上涨）；
//   ③ 同批补齐历史漏登记：`components/ui/relation-matrix.js`（批次 485 新增文件，3 处 `#1f2937`/`#fff`）
//     ⇒ 文件数 74 → 75；全站 distinct 值 167 → 168。
//   2026-09-28 色彩二分批（支书三条裁定：状态 vs 强调二分 + 存量全清含 Tailwind 耦合）：
//   `docs/src/**` 内联样式的 `var(--tok, <硬编码兜底>)` 中，**`--tok` 已在 `:root` 有正式默认值者删兜底**
//   （＝`var(--app-accent,#B91C1C)` / `var(--app-accent, #B91C1C)` / `var(--app-accent-bg,rgba(185,28,28,0.1))` 等
//   ＋ `var(--accent-blue,#3B82F6)` / `var(--neutral-100, #F3F4F6)`）——**逐处与 `:root` 默认值逐字等值 ⇒ 观感零变化**
//   （含与 `classList.toggle(同一字面量)` 成对耦合的 Tailwind 任意值类 `[color:color-mix(in_srgb,var(--app-accent,#B91C1C)_60%,#000)]`：
//   因类串与 toggle 字面量含同一子串，**一次子串替换即成对同步**，两处逐字仍相同）；另 `#EF4444`→`var(--functional-error)`
//   （值等 `--functional-error`，status 语义相符，零观感变化）3 处（styles.css）+ 1 处（today-tab.js）。
//   ⇒ **23 文件 c 下调**（本轮实测合计 −74 处：1619→1545）·`HEX_BASELINE` 按实况重算条目 **81→80**
//   （`docs/src/services/governance/issues.js` 两处 `#b91c1c` 全在兜底里、删兜底后清零 ⇒ 按收基线纪律删条目）·
//   全站 distinct 值仍 **167**（被清的值仍存于 `_C` 表 / `styles.css` 令牌定义 / `tailwind-config.js` 等处）。
//   ⚠ 同批把若干**行已有存量漂移**的条目 c/v 一并按实况改准（如 `settings-entry.js` c 13→6：除本批 6 处 `#b91c1c` 外，
//   另有历史批次已清但未随注的 1 处）——属「收基线按实况」，非放宽。
//   **有意不碰**（同批逐处理由见执行报告）：`--tint` / `--tab-accent` / `--acc` / `--acc-border-dark` 等**元素级变量**的兜底
//   （由元素自设、删了会变观感）；`#fff` / `#000`（`--neutral-0` 深色态反转为 `#0F172A` ⇒ 与 `#fff` **非全态等值**，按值换会变深色观感；
//   `#000` 无同名令牌）；`#B91C1C`（＝`--accent-secretary` 角色识别色，与品牌层 `--party-red` 语义不同，按值换会把品牌红错标成②角色识别色）；
//   `#DC2626`（＝`--primary-600`，与 status 语义**不符** ⇒ 不许按值换；且多处为 `${hex}15`/`color-mix(...)` **函数入参**，换 var() 会坏）；
//   `#F87171`（深色提亮值，属已登记的 `--acc-*-dark` 元素级派生机制）。
//   2026-09-28 组织台「成员流动」拆 tab 批（R10：从 `org/roster-tab.js` 拆出 `org/member-flow-tab.js`）：
//   `#cbd5e1`（2 处，均在流入/流出登记浮窗的 `--acc-text-dark` 内联覆盖里）**随代码整体搬入新文件**
//   ⇒ 按收基线纪律**删 `org/roster-tab.js` 条目**（该文件 hex 清零）＋ 文件数声明 **80→79**（与实况同值）；
//   搬移合法性由 `HEX_MOVE_LEDGER` 逐值对照（H5）；全站 distinct 值数不变（167，无新值）。
//   2026-09-30 批次 297-2（「一键汇报」由各台页头收进顶栏全局固定位）：`components/record/report-entry.js`
//   的内联强调色与角标 `#fff` 全部改走令牌 / 语义类 ⇒ **该文件 hex 清零**，按收基线纪律删其条目、
//   文件数声明 **79→78**（与实况同值）；被清的两值（`#b91c1c` / `#fff`）在其它文件仍存 ⇒ distinct 值仍 167。
//   2026-09-30 批次 313（支书裁定「提醒机制」取甲+丙 ⇒ 撤「补课材料缺失 → 通知纪检」页顶小操作条）：
//   `entries/tabs/org/todo-tab.js` 唯一一处硬编码（浮窗入参 `accentColor: '#3B82F6'`）**随笔随删除的调用一并消失**
//   ⇒ **该文件 hex 清零**，按收基线纪律删其条目、文件数声明 **78→77**（与实况同值）；
//   `#3b82f6` 在其它 10+ 文件仍存（`utils.js` / `stats.js` / `notice-view.js` 等）⇒ distinct 值仍 167。
// ⚠ 2026-10-01 批次 321：`docs/src/entries/tabs/org/development-tab.js` 按支书 V-10 裁定「整页并入人才库」
//   **删除** ⇒ 其 hex 条目一并删、**文件数声明 77 → 76**（与实况同值；`H3` 的非空转下限同步下沉到 76）。
// ⚠ 2026-10-18 Task 7：`secretary/overview-tab.js` 改为六台共享概况外壳（不再直写主题色）
//   ⇒ 该文件 hex 清零，按收基线纪律删条目、文件数声明 75 → 74（与实况同值；H3 防呆下限同步下沉）。
// ⚠ 2026-10-20 第三轮 IA 收口：`org/thought-review-tab.js` hex 清零 ⇒ 条目删除、文件数 75 → **74**
//   （与实况同值；H3 防呆下限保持 74）。
// ⚠ 2026-10-23 批次 505（本批）：7 主题 × 亮/暗 × 8 token 的手选色板落地 ⇒ 按实况重设：
//   文件数 74 → **51**（23 个文件的内联派生清零、条目按纪律删除）、distinct 167/168 → **287**、
//   处数 → **1419**（见 HEX_BASELINE 头注）。上面历史注释里的 2025 / 74 / 168 均为各批当时的实况，
//   仅作审计线索，**不得**据此回调本批数值。
// ⚠ 2026-10-29 P1（焦点单信号）：`issue-list.js` / `kanban-tab.js` 的内联焦点色 `#ce1126`
//   已删除（改挂 `.focus-ring` 语义类，色只来自 --app-accent）⇒ 两条目清零删除，
//   文件数 51 → **49**（与实况同值）。
// ⚠ 2026-10-29 P2（数字组单一语法）：`secretary/report-up-tab.js` 页首统计三项的三处内联 hex
//   （#d97706 / #16a34a / #6b7280）改为语义 token（--status-warning-text / --status-success /
//   --status-error）⇒ 该文件 hex 清零，按收基线纪律删条目，文件数 49 → **48**（与实况同值）。
// ⚠ 2026-11-01 批次 524（E 功能色分工）：`overview-dispatch-bar.js` 待答复条由角色主题色 hex
//   （`accent = '#B91C1C'` + `1A/40` 透明后缀）改为 `--status-info-text` 功能色（状态指标不跟主题走）
//   ⇒ 该文件 hex 清零，按收基线纪律删条目，文件数 48 → **47**（与实况同值；H3 防呆下限同步下沉）。
// ⚠ 2026-11-04 批次 534（Task 5.2 / 6.4）：`tailwind-config.js` 与 `activity-view.js` hex 清零
//   ⇒ 删两条目，文件数 47 → **45**（与实况同值；H3 防呆下限同步下沉到 45）。
//   同批值数 300 → **291**（tailwind 的 Tailwind 默认色残留退场）。
// ⚠ 2026-11-10 批次 540（SVG 色彩契约）：`icons.js` 的 `stroke: '#FFF'` 示例删除、`person-picker.js` 的
//   `stroke: '#6B7280'` 改 `var(--neutral-500)` ⇒ 前者条目删除、后者 c 3 → 2；文件数 45 → **44**（与实况同值，
//   H3 防呆下限同步下沉）。**不是放宽**：判红项仍是 H1（新增值）/ H2（处数上涨）/ 僵尸登记。
// ⚠ 2026-11-21 批次 591（P2 清零）：`dashboard/stats.js` 的 15 处内联色全部改 `--status-*` / `--neutral-*`
//   ⇒ 该文件 hex 清零，按收基线纪律删条目，文件数 43 → **42**（与实况同值；H3 防呆下限同步下沉）。
// 2026-11-29 批次 665：constants.js 拆分出 theme.js / accent.js（constants 仍有残留 hex，条目保留）
//   ⇒ 文件条目 41 → **43**（与实况同值；处数 / 值数不变，逐值对照见 HEX_MOVE_LEDGER）。
// 2026-11-30 批次 674：`group-progress-tab.js` 汇报区块切出 ⇒ 旧条目保留（c 6→1，#ce1126）＋
//   新文件 `group-progress-reports.js` 登记（c 3）⇒ 文件条目 43 → **44**（H3「条目数 ＝ 声明文件数」同步；
//   处数 814→812、值数不变，逐值对照见 HEX_MOVE_LEDGER）。
// 2026-12-01 批次 682（S4）：`tab-bar.js` 的 FALLBACK_ACCENT 与色板说明随骨架切到 `tab-bar-progress.js`
//   ⇒ 条目按落点替换（tab-bar 删、progress 增），文件条目仍 **44**（处数 812 与值数 302 不变）。
export const HEX_FILE_BASELINE = 46;
export const HEX_VALUE_BASELINE = 302;

/** 搬移例外台账（**人工填写**；守卫**不自动放宽**）——2026-09-25 支书裁定「开搬移例外」。
 *
 *  背景：文件**搬移 / 拆分 / 重命名**会让颜色**从 A 文件移到 B 文件**。按逐文件 ratchet 的字面纪律，
 *  搬移会被判成「新文件新增 hardcode」而搬不干净（上一批 `assign-tab.js` 即因此只能搬功能落点、实现留一处）。
 *  ⇒ 支书裁定（2026-09-25）：允许因搬移导致颜色迁移时，**同批按新文件重设基线**（写清理由 ＋ 逐值对照），而不是被 ratchet 卡死。
 *
 *  怎么声明这是一次搬移（**必须人工填**，守卫绝不自动推断）：
 *   · `from`      搬出文件（旧）
 *   · `to`        搬入文件（新 / 拆分出的文件，可多个）
 *   · `values`    本次**搬走**的色值（小写；必须逐个列出——这是「逐值对照」的清单）
 *   · `fromValues` 搬移前 `from` 文件允许的**全部**值集（对照面：`values` 必须 ⊆ 它 ⇒ 只许搬家、不许借机加深色）
 *   · `reason`    为什么这算搬移（≥20 字；H1/H2 之外由 H5 逐条核）
 *
 *  纪律（H5 逐条机检，见 hex-hardcode-guard.test.mjs::H5）：
 *   ① 逐值对照可核：`values` 必须**已不在** `from` 当前源码里、且**已出现**在 `to` 当前源码里（是搬移、不是复制）；
 *   ② 值集合不得新增：`values` 必须 ⊆ `fromValues`（搬走的值只能是旧文件本来就允许的）；且 `to` 里不得出现
 *      「既非其原有基线允许值、也非从 `from` 搬来」的值（借搬移加深色）；
 *   ③ 非空转：文件真实存在、值集合可核、**全站 distinct 值数不得上升**（≤ `HEX_VALUE_BASELINE`）；
 *   ④ H1/H2 的收紧不被削弱：例外只覆盖本条 `to` 里点名的文件、且只覆盖本条 `values` 点名的值，其余一律照旧判红。
 *
 *  收尾：搬移批次结束、基线按新文件重设后，台账条目**保留**（它是「这次搬移合法」的凭据；删掉它，
 *   历史搬移就无从复核）。 */
export const HEX_MOVE_LEDGER = [
  {
    id: 'utils.js toast → styles.css（Task 6.3：toast 状态色收口到唯一权威）',
    from: 'docs/src/core/base/utils.js',
    to: ['docs/src/styles.css'],
    values: ['#16a34a', '#eff6ff'],
    fromValues: ['#16a34a', '#eff6ff'],
    reason: '2026-11-04 批次 534 · Task 6.3：toast 的 success / info 两档色值从 utils.js 的内联色'
      + '搬入 styles.css 的 --toast-* 令牌定义（唯一权威），utils 改为读 var(--toast-*)。'
      + '值逐字不变、观感零变化；同批把 #16a34a / #eff6ff 从 utils 移除，故按搬移例外登记。',
  },
  {
    id: 'notice.js → notice-view.js（G1 第③项：服务层不产 UI，通知视图层整块搬出）',
    from: 'docs/src/services/governance/notice.js',
    to: ['docs/src/components/governance/views/notice-view.js'],
    values: ['#fff', '#3b82f6'],
    fromValues: ['#3b82f6', '#fff'],
    reason: '2026-09-28 · G1 第③项「服务层不产 UI」：通知列表卡片 / 铃铛下拉浮窗 / 发布本组通知浮窗（含 2 处'
      + '硬编码色值）**逐字整块**由 services/governance/notice.js 搬到 components/governance/views/notice-view.js，'
      + '零行为变化、仅落点变化 ⇒ 按支书 2026-09-25 裁定的搬移例外重设基线（值集一字不变）。'
      + '同批 `services/governance/issues.js` 的「我的处置」视图段搬往 components/feedback/issue-dispatch-view.js，'
      + '该段本无硬编码色值 ⇒ 不生成台账条目。',
  },
  // 2026-10-23 批次 505（Task 4）：内联 `--acc-text-dark: color-mix(...)` 全量清零 ⇒
  //   历史条目「org-roster → org-member-flow / #cbd5e1」两侧都已无值，搬移不再成立，按收基线纪律删除。
  {
    id: 'core/domain/constants.js → theme.js + accent.js（S4 批次 665：按域拆分，逐值搬移）',
    from: 'docs/src/core/domain/constants.js',
    to: ['docs/src/core/domain/theme.js', 'docs/src/core/domain/accent.js'],
    values: [
      '#000', '#0369a1', '#04161a', '#047857', '#059669', '#07130e', '#0a0e1c', '#0b4f5a',
      '#0b5e6b', '#0c6371', '#0e7490', '#0ea5e9', '#0f6d7b', '#10b981', '#140e1b', '#162a30',
      '#16a34a', '#1a2c24', '#1c0a08', '#1d2645', '#1d333a', '#1d4ed8', '#1e0f07', '#1e1503',
      '#1f0a0d', '#1f5238', '#21342b', '#22c55e', '#22d3ee', '#242f52', '#243c44', '#254a52',
      '#2563eb', '#273c32', '#278b9d', '#285f45', '#2a93a6', '#2b2439', '#2b375e', '#2b3a78',
      '#2b6449', '#2f2717', '#2f4e3e', '#2f6b4f', '#303c5e', '#324287', '#33241a', '#332b43',
      '#34d399', '#36468f', '#372220', '#38301c', '#38bdf8', '#3a171b', '#3b324d', '#3b82f6',
      '#3c2b1f', '#3d4e9c', '#402925', '#423821', '#431d23', '#443654', '#453225', '#49302c',
      '#49936f', '#4ade80', '#4b5563', '#4c232a', '#4e9b76', '#4f46e5', '#523c66', '#54441e',
      '#573827', '#5c332e', '#5e252b', '#5f4873', '#60a5fa', '#6275cb', '#63b8c7', '#654c7a',
      '#667ad4', '#6b7280', '#6d5382', '#6e4e08', '#7a201b', '#7a3a16', '#7c3aed', '#7cc4a0',
      '#7dd3fc', '#8971a8', '#8e0f1c', '#8e75ae', '#8f9edb', '#8fcbd6', '#91650d', '#92400e',
      '#932920', '#94a3b8', '#96121f', '#991b1b', '#9a6b0f', '#9b0000', '#9b2c22', '#9ca3af',
      '#9fd3b6', '#a04b27', '#a16207', '#a32b24', '#a5b4fc', '#a78bfa', '#a81527', '#a9502a',
      '#a97a12', '#a9b6e0', '#b45b33', '#b79fcb', '#b91c1c', '#b9dce2', '#bd9231', '#be643a',
      '#c1663b', '#c2410c', '#c3b0d6', '#c4b5fd', '#c4dcd0', '#c89a34', '#c8cee9', '#ca564b',
      '#cbd5e1', '#ce1126', '#d24350', '#d25a4e', '#d3e7eb', '#d4af37', '#d8cce2', '#d8e9e0',
      '#d97706', '#dae0f0', '#dc2626', '#dfeff2', '#e04a56', '#e0796f', '#e0b24c', '#e39b6f',
      '#e3f0e9', '#e4dbec', '#e4e8f5', '#e8c97a', '#e8d5a3', '#e9f4f6', '#ece4f1', '#edba96',
      '#edcdb9', '#edf5f0', '#eef0f9', '#efc8c2', '#f0b5ac', '#f0ccd1', '#f0dfac', '#f1c6cb',
      '#f26e79', '#f2d3ce', '#f2d8c7', '#f4f0f7', '#f6aab2', '#f6dee1', '#f6eac6', '#f7e2de',
      '#f7e4d8', '#f87171', '#fb923c', '#fbbf24', '#fbebec', '#fbeeec', '#fbf0e9', '#fbf3dc',
      '#fefce8', '#fff', '#ffffff',
    ],
    fromValues: [
      '#000', '#0369a1', '#04161a', '#047857', '#059669', '#07130e', '#0a0e1c', '#0b4f5a',
      '#0b5e6b', '#0c6371', '#0e7490', '#0ea5e9', '#0f6d7b', '#10b981', '#140e1b', '#162a30',
      '#16a34a', '#1a2c24', '#1c0a08', '#1d2645', '#1d333a', '#1d4ed8', '#1e0f07', '#1e1503',
      '#1f0a0d', '#1f5238', '#21342b', '#22c55e', '#22d3ee', '#242f52', '#243c44', '#254a52',
      '#2563eb', '#273c32', '#278b9d', '#285f45', '#2a93a6', '#2b2439', '#2b375e', '#2b3a78',
      '#2b6449', '#2f2717', '#2f4e3e', '#2f6b4f', '#303c5e', '#324287', '#33241a', '#332b43',
      '#34d399', '#36468f', '#372220', '#38301c', '#38bdf8', '#3a171b', '#3b324d', '#3b82f6',
      '#3c2b1f', '#3d4e9c', '#402925', '#423821', '#431d23', '#443654', '#453225', '#49302c',
      '#49936f', '#4ade80', '#4b5563', '#4c232a', '#4e9b76', '#4f46e5', '#523c66', '#54441e',
      '#573827', '#5c332e', '#5e252b', '#5f4873', '#60a5fa', '#6275cb', '#63b8c7', '#654c7a',
      '#667ad4', '#6b7280', '#6d5382', '#6e4e08', '#7a201b', '#7a3a16', '#7c3aed', '#7cc4a0',
      '#7dd3fc', '#8971a8', '#8e0f1c', '#8e75ae', '#8f9edb', '#8fcbd6', '#91650d', '#92400e',
      '#932920', '#94a3b8', '#96121f', '#991b1b', '#9a6b0f', '#9b0000', '#9b2c22', '#9ca3af',
      '#9fd3b6', '#a04b27', '#a16207', '#a32b24', '#a5b4fc', '#a78bfa', '#a81527', '#a9502a',
      '#a97a12', '#a9b6e0', '#b45b33', '#b79fcb', '#b91c1c', '#b9dce2', '#bd9231', '#be643a',
      '#c1663b', '#c2410c', '#c3b0d6', '#c4b5fd', '#c4dcd0', '#c89a34', '#c8cee9', '#ca564b',
      '#cbd5e1', '#ce1126', '#d24350', '#d25a4e', '#d3e7eb', '#d4af37', '#d8cce2', '#d8e9e0',
      '#d97706', '#dae0f0', '#dc2626', '#dfeff2', '#e04a56', '#e0796f', '#e0b24c', '#e39b6f',
      '#e3f0e9', '#e4dbec', '#e4e8f5', '#e8c97a', '#e8d5a3', '#e9f4f6', '#ece4f1', '#edba96',
      '#edcdb9', '#edf5f0', '#eef0f9', '#efc8c2', '#f0b5ac', '#f0ccd1', '#f0dfac', '#f1c6cb',
      '#f26e79', '#f2d3ce', '#f2d8c7', '#f4f0f7', '#f6aab2', '#f6dee1', '#f6eac6', '#f7e2de',
      '#f7e4d8', '#f87171', '#fb923c', '#fbbf24', '#fbebec', '#fbeeec', '#fbf0e9', '#fbf3dc',
      '#fef2f2', '#fefce8', '#ffd700', '#fff', '#ffffff',
    ],
    reason: '2026-11-29 批次 665（S4 第 1 批）：constants.js 1203 → 773 行，主题色板与 _C 语义色表整块切到同目录 theme.js / accent.js，值逐字不变、导入面由 constants.js `export *` 兜住；constants 仍保留的 #fef2f2 / #ffd700 不在本条目 values 内（未搬移）。',
  },
  {
    id: 'secretary/group-progress-tab.js → group-progress-reports.js（S4 批次 674：汇报区块切出，类目色点随块搬移）',
    from: 'docs/src/entries/tabs/secretary/group-progress-tab.js',
    to: ['docs/src/entries/tabs/secretary/group-progress-reports.js'],
    values: ['#16a34a', '#ef4444', '#f59e0b'],
    fromValues: ['#16a34a', '#ef4444', '#f59e0b'],
    reason: '2026-11-30 批次 674（S4 第 9 批）：group-progress-tab.js 953 → 773 行，'
      + '「组员汇报（待答复）」区块（含 progress/blocked/ask 三类目色点）整块切到同目录 group-progress-reports.js，'
      + '值逐字不变、观感零变化；group-progress-tab.js 仍保留的 #ce1126（accentColor）不在本条目 values 内。',
  },
  {
    id: 'sections/references.js → references-helpers.js + references-doc-actions.js（S4 批次 685：写入层与工具切出）',
    from: 'docs/src/components/sections/references.js',
    to: [
      'docs/src/components/sections/references-helpers.js',
      'docs/src/components/sections/references-doc-actions.js',
    ],
    values: ['#d1fae5', '#ecfdf5', '#fef3c7'],
    fromValues: ['#047857', '#1d4ed8', '#b45309', '#d1fae5', '#ecfdf5', '#fef3c7'],
    reason: '2026-12-02 批次 685（S4 第 20 批）：references.js 1119 → 613 行，'
      + '工具 / 静态表切到 references-helpers.js、写入 / 修改 / 删除浮窗切到 references-doc-actions.js，'
      + '三个纯搬移值逐字不变、观感零变化；仍留在 references.js 的 #047857 / #b45309 不在本条目 values 内。',
  },
];


/** 控件小字基线：`文件 → { c: 站点数, sig: { '标签|小字类': 处数 } }`
 *  判据对象＝`<button>` / `<a>` / `<input>` / `<select>` 的 class 里出现 text-[9px] / text-[10px] / text-[11px]
 *  （只记 `标签|小字类` 签名，不记整串 class——else 同心圆：改圆角/内边距会误伤台账）
 *
 *  收基线（2026-09-25 美学与链接存量批）：**14 处已改准档位**（`text-[11px]` → `text-[13px]`，控件单档 13px）
 *  ——`org-setup-wizard.js`(2) · `resolution-followup-manager.js`(2) · `disc/attendance-tab.js`(4) ·
 *  `org/talent-tab.js`(1) · `org/todo-tab.js`(1) · `prop/archive-tab.js`(1) · `secretary/workforce-panel.js`(1) ·
 *  `today/today-tab.js`(1) · `leader/attendance-tab.js`(1)；这 9 个文件控件小字已清零 ⇒ 按收基线纪律**删除条目**。
 *  台账 12 文件 / 23 处 ⇒ **3 文件 / 9 处**（下表仅剩「本批不动」的 3 个文件，逐条理由见下）。
 *
 *  收基线（2026-09-26 美学存量清理续批）：`org/taskforce-tab.js` 5 处已改准档位（`text-[11px]`→`text-[13px]`，
 *  **只改字号档、padding 一字不动**）——上一批因「本批任务明列绝不改」而保留，本批该禁令已解 ⇒ 清掉该 5 处。
 *  该文件控件小字清零 ⇒ 删条目。台账 3 文件 / 9 处 ⇒ **2 文件 / 4 处**（仅剩 README 禁改清单 2 文件）。*
 *
 *  收基线（2026-09-26 美学存量清理末批 · 特批解禁批）：README 禁改清单**本批已特批** ⇒ 最后 4 处
 *  （`inspector.js` 3 处 · `work-overview.js` 1 处）也改准档位（`text-[11px]`→`text-[13px]`，**padding 一字未动**）。
 *  两文件控件小字**清零** ⇒ 按收基线纪律**删条目** ⇒ 台账 **0 文件 / 0 处**（全站控件小字存量归零）。
 *  ⚠ 台账清空后「非空转」不再靠数字下限，改由 **T3 的「空台账 ⇒ 全站实测须为 0」**判据承担（更强：
 *   台账被删空而存量还在时判红）；`CTRL_SMALL_TOTAL_BASELINE` / `CTRL_SMALL_FILE_BASELINE` 随之下调为 0。 */
export const CTRL_SMALL_BASELINE = {};

/** 控件小字规模下限（非空转判据）
 *  ⚠ 2026-09-25 随收基线**下调** 12→3 文件 / 23→9 处；2026-09-26 续批再下调 3→2 文件 / 9→4 处
 *   （`org/taskforce-tab.js` 5 处清零删条目）；**末批再把最后 2 文件 / 4 处清零 ⇒ 两台账均归 0**。
 *  此值只是「防台账被悄悄删空」的二级防呆；台账空置后，真正的防线是 T1（新增即红）与
 *   T3 的「空台账 ⇒ 全站实测控件小字必须为 0」（存量还在却把台账删空即红）。
 *   **不得**为变绿把它继续调大或补条目。 */
export const CTRL_SMALL_TOTAL_BASELINE = 0;
export const CTRL_SMALL_FILE_BASELINE = 0;

/** 全站 text-[9/10/11px] 计数（含非控件落点，只作缩减进度口径）
 *  口径变更（2026-09-26 末批）：`text-[9px]`/`text-[10px]` 定为**禁止档**（低于 §3.2 档位表最低档
 *   Overline 11px；判据与守卫＝`server/test/small-text-guard.test.mjs`）⇒ 现存 28 处 `text-[10px]`
 *   全数改到 `text-[11px]`（档位表内 Overline 档）。故按值基线由 `{'text-[11px]':321,'text-[10px]':49}`
 *   改写为 `{'text-[11px]':362,'text-[10px]':0}`（**不是**「为变绿补条目」——总量口径始终只报不判，
 *   此改是让台账与「9/10px 禁止」的新口径一致）。`SMALL_TEXT_TOTAL_BASELINE` 保持 370 起点不动。
 *  2026-10-24 Task 4.3：`secretary/todo-tab.js`（14 处）与 `org/roster-tab.js`（10 处）的 11px
 *   正文 / 元信息改 12px ⇒ 全站 11px 由 362 降到 338、文件数由 56 降到 54（收基线，只降不升）。 */
export const SMALL_TEXT_TOTAL_BASELINE = 346;
export const SMALL_TEXT_FILE_BASELINE = 54;
export const SMALL_TEXT_BY_VALUE_BASELINE = {"text-[11px]":338,"text-[10px]":0};

/** `text-xs`（12px Caption 档）存量棘轮（2026-11-03 批次 533 · B-515-5）
 *  口径：`docs/src` 下全部 `.js` / `.mjs` 中 `text-xs` 的出现次数；CSS 令牌定义、`about.css`（冻结件）、
 *  静态页 `docs/*.html` 不计入。
 *  判据：**正文段**上迁 13px（`.text-body-sm`）；标签 / meta / 计数 / 一行说明保持 12px。
 *  批次 533 实测 1771 处 / 116 文件（上批迁 18 + 本批迁 23 处正文段；同批新增表单错误等 20 处小字）。
 *  2026-11-15 `close-six-dim-gaps` T9（移动端三任务）：`entries/tabs/visitor/attendance-tab.js` 的
 *    三个行内动作（查看个人明细 / 去补课 / 我参加了但没记上）由 `text-xs` 改控件单档 `text-[13px]`
 *    ⇒ 全站实测 **1756 处 / 116 文件**，按「收基线＝同批下调」改准（只降不升）。
 *  2026-11-16 `polish-shell-and-display-truth` T2（页签 44 ＋ 13px）：`components/shell/tab-bar.js`
 *    的页签文字由 `text-xs` 改正文档 `.text-body-sm`（13px）⇒ 全站实测 **1755 处 / 116 文件**，
 *    同批下调（只降不升）。
 *  后续批次迁出正文段后**同批下调**本基线；不得为变绿上调。 */
// 2026-11-29 批次 666–669（S4）：四个大文件拆为同目录模块 ⇒ text-xs 文件数
//   116 → **127**（处数 1755 不动，纯切分；判红项仍是「处数 / 文件数上涨」，本处只按实况改准文件数）。
// 2026-11-30 批次 671（S4）：activity-entry 拆出 agenda / manage 两件 ⇒ 文件数 127 → **134**（处数不动）。
// 2026-11-30 批次 674（S4）：workspace-shell / content-tab / group-progress-tab 拆出 3 个新模块
//   （transfer / content-tab-docs / group-progress-reports ＋ ledger-cells 中含 text-xs 的 3 件）⇒ 文件数 134 → **137**（处数不动）。
// 2026-11-30 批次 675（S4）：party-committee-meeting-entry 拆出 sections（含 text-xs）⇒ 文件数 137 → **138**（处数不动）。
// 2026-12-01 批次 679（S4）：modal 拆出 modal-form（错误行含 text-xs，modal.js 仍留 nudge 按钮）⇒ 文件数 138 → **139**（处数不动）。
// 2026-12-01 批次 681（S4）：todo-tab-shell 拆出 realtime（作废原因 textarea 含 text-xs）⇒ 文件数 139 → **140**（处数不动）。
// 2026-12-02 批次 685（S4）：references 拆出 helpers / doc-actions（两件含 text-xs）⇒ 文件数 140 → **141**（处数不动）。
export const TEXT_XS_BASELINE = { total: 1755, files: 141 };

/** 「段落/导语档」基线（2026-09-27 文本档位统一批，给 `text-tier-guard.test.mjs` 消费）
 *  `文件 → { c: 处数, v: 出现档位（px） }`
 *
 *  口径（据既有事实推导，写进 `DESIGN_SYSTEM.md §3.2.2`）：**`<p>` 是说明/导语段落**，属正文说明类，
 *  按 §3.2 档位表应取 **Caption 12px 起**（`text-xs`）；而 **11px（Overline 档）是「分类标签形态」专用档**
 *  （§3.2 Overline 行：font-weight 600 + `letter-spacing` 0.12em + 大写；§3.2.1 亦把 11px 非控件口径
 *  定义为「＝本表 Overline 档」）。⇒ `<p>` 上出现 `text-[9px]/[10px]/[11px]` 即「把标签档当正文档用」，
 *  与同页其他说明段（12px）**字号与行高双双不一致**（11px 任意值类不携行高 ⇒ 继承 1.5 ⇒ 16.5px；
 *  `text-xs` 携固定行高 16px —— 实测证据见本批交付报告）。
 *
 *  本批处置（**从标准层统一，只改实报面**）：支书实报面＝「党小组与活动」tab ⇒
 *  `entries/tabs/secretary/group-progress-tab.js` 的 6 处 `<p>` 11px 已改到 `text-xs`（收基线删条目）；
 *  其余 27 文件 / 83 处为**存量台账**（不是正当例外），逐批收敛、新增即红。
 *  ⚠ 2026-09-29 批次 294：`entries/pages/settings-entry.js` 的 1 处 `<p>` 11px 随「此地无银」自明句删除而清零
 *    ⇒ 按收基线纪律删条目（总/文件数 84→83 · 28→27）。
 *  ⚠ 收基线＝删条目 / 减 c；不得为变绿补条目。 */
export const P_TEXT_TIER_BASELINE = {
  'docs/src/components/governance/pickers/person-edit-modal.js': { c: 2, v: [11] },
  // 2026-11-29 批次 667（S4）：`taskforce-tab.js` 拆件后 4 处段落 11px 随写块迁入 blocks（c 不变）。
  'docs/src/entries/tabs/org/taskforce-tab-blocks.js': { c: 4, v: [11] },
};

/** 段落/导语档规模（非空转下限；防台账被悄悄删空 ⇒ 与 P_TEXT_TIER_BASELINE 同批收基线）
 *  ⚠ 2026-10-01 批次 321：`org/development-tab.js`（原 c:2）随「整页并入人才库」**删除** ⇒
 *    文件数 **27 → 26**、处数 **83 → 81**（同批收基线；其 11px 站点随之消失）。
 *  ⚠ 2026-10-01 批次 329：`today/today-tab.js` 的**唯一** 11px `<p>`（旧「逾期区」段头）随
 *    「今天页收成单一轴」（逾期不再单开段）**清零** ⇒ 收基线删条目（`c:1`）：
 *    文件数 **26 → 25**、处数 **81 → 80**。
 *  ⚠ 2026-10-15 批次 447：复核发现 `disc/attendance-tab.js` 仅有小字控件、没有 11px `<p>`，
 *    该文件条目是误登记；按收基线纪律删除 ⇒ 文件数 **25 → 24**、段落处数 **80 → 79**。
 *  ⚠ 2026-10-18 工作台提质：党委 `branches-tab.js` 页头说明移除后 11px `<p>` 清零，
 *    按收基线纪律删除条目 ⇒ 文件数 **24 → 23**、段落处数 **79 → 73**。
 *  ⚠ 2026-10-18 Task 7：`secretary/overview-tab.js` 改为共享三层概况外壳，原 11px 元信息段随三卡下线
 *    ⇒ 按收基线纪律删除条目，文件数 **23 → 22**、段落处数 **73 → 72**。
 *  ⚠ 2026-10-18 Task 4：`party-committee-meeting-entry.js` 的 9 处 `<p>` 11px 改 12px 后清零
 *    ⇒ 按收基线纪律删除条目，文件数 **22 → 21**、段落处数 **72 → 63**。
 *  ⚠ 2026-10-22 批次 503：`leader/review-tab.js`（1）· `secretary/assign-tab.js`（4）·
 *    `secretary/notification-tab.js`（1）的 11px `<p>` 随帮助注释迁移 `.help-note` 清零
 *    ⇒ 按收基线纪律删条目，文件数 **17 → 14**、段落处数 **58 → 52**。
 *  ⚠ 2026-10-23 批次 505：全站 `text-[11px]` 统一并入 `text-xs`（12px）；11 个文件的段落档
 *    随之清零 ⇒ 按收基线删条目，文件数 **14 → 3**、段落处数 **52 → 7**。
 *  ⚠ 2026-10-24 Task 4.3：`secretary/todo-tab.js` 的 11px 正文 / 元信息全部改 `text-xs`（12px），
 *    其唯一 11px `<p>`（「报送人…」）随之清零 ⇒ 按收基线删条目，文件数 **3 → 2**、段落处数 **7 → 6**。 */
export const P_TEXT_TIER_TOTAL_BASELINE = 6;
export const P_TEXT_TIER_FILE_BASELINE = 2;

// 浮窗体部内联手写样式「只减不增」基线（`DS_03 §4.27 M-8` · 2026-11-25 批次 637 / `D-935`）：
//   INLINE_FONT_BASELINE     —— `docs/src/**/*.js` 内联 `font-size:0.x rem` 声明总数（现存 19）
//   INLINE_P_STYLE_BASELINE  —— 同范围 `<p style=` 手写段落样式总数（现存 18）
// 迁移一处即同批下调一行；不得为变绿上调。批次 637 已把 modal.js 的 nudge / 放弃确认 6 处迁到 `.modal-note`。
export const INLINE_FONT_BASELINE = 19;
export const INLINE_P_STYLE_BASELINE = 18;
/** 按值台账（只报不判；9/10px 是禁止档，恒为 0）——11 档总数 6（2026-10-24 Task 4.3 收基线） */
export const P_TEXT_TIER_BY_VALUE_BASELINE = { 11: 6, 10: 0, 9: 0 };

/** 「零引用类」台账（2026-09-28 死码清理批，给 `server/test/dead-selector-guard.test.mjs` 消费）
 *
 *  口径（守卫单一源）：扫 `docs` 下全部 `.css`（排除第三方 `docs/assets/vendor`）＋ `docs` 下 `.html` 页内
 *  `<style>` 的**类选择器**，与 `docs` 下全部 `.js` 与 `.html` 全量文本做**词边界命中**比对：
 *  `(?<![A-Za-z0-9_-])类名(?![A-Za-z0-9_-])`（词边界而非裸子串——裸子串会把 `ab-tl-dot` 误当 `tl-dot` 的引用）。
 *  「零命中且不在 `DYNAMIC_SELECTOR_WHITELIST`」的类 ⇒ **新增死类即红**。
 *
 *  ⚠ **词边界也判不了「动态拼接」**（如 `` `ab-edge--${e.type}` ``）：这些类进 `DYNAMIC_SELECTOR_WHITELIST`、
 *  由人工逐条登记生成处（守卫不自动推断）。
 *
 *  本批（2026-09-28）已把审计查出的**零引用类**删除（`styles.css` 65 类 · `about.css` 3 类）；
 *  余 **1 条**留在台账（见下）——`person-picker.css` 的 `inline-full`：该文件**不在本批授权改动面**
 *  （授权面＝`styles.css` / `about.css` / `docs/*.html` 页内 `<style>`），按「不许把拿不准的自行删掉」纪律
 *  **只登记、未删**，待后续批次处置。
 *  收基线纪律：本台账**只减不增**（删条目）；**不得**为变绿补条目、也**不得**把 `DYNAMIC_SELECTOR_WHITELIST`
 *  当台账用（动态者是「曾被误判」而非「允许的死码」）。 */
export const DEAD_SELECTOR_BASELINE = [
  {
    name: 'inline-full',
    reason: '`docs/src/components/person-picker.css:30` 的 `.person-picker-wrapper.inline-full`：经复核**确为零引用**'
      + '（`person-picker.js:179` 只写 `wrapper.className = "person-picker-wrapper"`，全仓无 `inline-full` 字面量；'
      + '非动态拼接）。**未删原因**＝该文件不在本批授权改动面（授权面仅 `styles.css` / `about.css` / 页内 `<style>`）'
      + '——按「拿不准 / 越面者单列报告、不自行删」纪律留台账，待后续批次处置。',
  },
];

/** 动态拼接 / 第三方运行时白名单（**只报不判**：这些类在 `docs` 下全部 `.js` 与 `.html` 里「字面零命中」，
 *  但由**模板字符串拼接**或**第三方库运行时**产生，删了会坏）。
 *  逐条给「生成处 / 生成方式」；守卫只豁免**这些具名类**，其余零引用一律判红（不放宽任何判红面）。
 *
 *  纪律（守卫逐条机检，见 Z3）：① 每条**必须仍是零引用**（若已能字面命中 ⇒ 应删条目：僵尸登记判红）；
 *  ② 必须**仍存在于 CSS**（否则应删条目）；③ 必须带 ≥20 字理由。 */
export const DYNAMIC_SELECTOR_WHITELIST = [
  {
    name: 'motion-collapse',
    reason: '动效工具类库（批次 508）：`docs/src/styles.css` 的可复用折叠类，供后续组件按需拼接 `.motion-collapse.is-open`；'
      + '当前无调用点属「库类尚未消费」，不是游离死码。',
  },
  {
    name: 'motion-press',
    reason: '动效工具类库（批次 508）：按压内阴影的统一工具类，现有组件走聚合 `:is(...):active` 规则；'
      + '本类保留给动态生成的按钮（如 custom-select 的「显示更多」）使用。',
  },
  {
    name: 'ab-edge--task',
    reason: '关于页工作流 SVG 连线：`docs/src/entries/pages/about-entry.js:637` 以 `` class: `ab-edge ab-edge--${e.type}` `` '
      + '按 `e.type ∈ {task, info, file}` 拼接（`.ab-edge--task` 走此路生成，非游离死类）。',
  },
  {
    name: 'ab-edge--info',
    reason: '同 `ab-edge--task`：由 `about-entry.js:637` 的 `` ab-edge--${e.type} `` 拼接生成（`info` 档）。',
  },
  {
    name: 'ab-edge--file',
    reason: '同 `ab-edge--task`：由 `about-entry.js:637` 的 `` ab-edge--${e.type} `` 拼接生成（`file` 档）。',
  },
  {
    name: 'ab-flow-line--task',
    reason: '关于页镜组流程线：`docs/src/entries/pages/about-entry.js:699` 以模板串 ab-flow-line ab-flow-line--${f.type} '
      + '按 `f.type ∈ {task, info, file}` 拼接（`.ab-flow-line--task` 走此路生成）。',
  },
  {
    name: 'ab-flow-line--info',
    reason: '同 `ab-flow-line--task`：由 `about-entry.js:699` 的 `` ab-flow-line--${f.type} `` 拼接生成（`info` 档）。',
  },
  {
    name: 'ab-flow-line--file',
    reason: '同 `ab-flow-line--task`：由 `about-entry.js:699` 的 `` ab-flow-line--${f.type} `` 拼接生成（`file` 档）。',
  },
  {
    name: 'lenis-smooth',
    reason: '第三方平滑滚动库 Lenis 在 `html` 上**运行时**追加的状态类（见 `docs/assets/vendor/lenis.min.js`；'
      + '`docs/src/about.css:32` 消费它改写 `scroll-behavior`）——库产类，源码无字面量，删了会坏。',
  },
  {
    name: 'lenis-stopped',
    reason: '同 `lenis-smooth`：Lenis 运行时追加在 `html` 上的停止态类（`docs/src/about.css:33` 消费）。',
  },
];

/** 规模下限（非空转判据）：低于此值说明抽取口径失效或扫描面被削 */
export const DEAD_SELECTOR_CSS_FILE_BASELINE = 5;   // styles.css + about.css + person-picker.css + help.html/login.html 页内 style
export const DEAD_SELECTOR_CLASS_BASELINE = 400;    // 全站 distinct 类选择器（实测 635）
export const DEAD_SELECTOR_CORPUS_FILE_BASELINE = 120; // docs/**/*.{js,html} 引用比对面文件数（实测远超）

/* ════════════════════════════════════════════════════════════════
   字号档位 / 间距棘轮基线（2026-10-31 · 低风险收口批）
   ────────────────────────────────────────────────────────────────
   口径单一源：
     · 字号 = `server/test/type-scale-guard.test.mjs`（源件 5）
       扫 `docs/src` 下全部 .css 的 `font-size`（`var(--text-*)` 按 :root 解析为 px）
       ＋ `docs` 下全部 .js/.mjs 的 `text-*`、`text-[Npx]`、行内 `font-size`。
       档位表内值（TYPE_TIER_ALLOWED）不登记；档位表外值按 (文件, 值) 登记，**只减不增**。
     · 间距 = `server/test/spacing-scale-guard.test.mjs`（S5/S6/S7）
       S5：styles.css 中「非 `var(--space-*)` 且非 0/auto」的 margin/padding/gap 声明；
       S6/S7：docs 下全部 .js/.mjs/.html 的 `style="…"` 内间距声明 / 含间距的属性处数。
   收基线纪律：删条目 / 减计数（进度自动前进）；**不得**为变绿补条目或调大计数。
   ════════════════════════════════════════════════════════════════ */

/** 档位表内值（与 `DS_02_TYPE_AND_SIZE.md §3.2.3` 同批；新增档位须先改文档再改此表） */
export const TYPE_TIER_ALLOWED = [11, 12, 13, 14, 15, 16, 18, 20, 22, 24];

/** 档位表外存量：`文件 → { <px>: 处数 }`
 *  说明（逐类）：
 *   · 17 / 19 / 21 / 23 / 27：`html.font-size-large` 的 +3px 派生档（只许在覆盖段出现，不作为新代码档位）；
 *   · 32：`about.css` 冻结件的展示字号（about-freeze-guard 锁定，不参与收敛）；
 *   · 8 / 9.6 / 10 / 10.4 / 11.2 / 11.52 / 12.48 / 12.8 / 13.6：rem 派生的小字/微间距旧值，逐批收敛。 */
export const TYPE_TIER_BASELINE = {
  'docs/src/about.css': { 32: 2 },
  'docs/src/components/governance/views/notice-view.js': { 10: 1 },
  'docs/src/components/governance/panels/organizer-transfer.js': { 11.52: 1, 12.8: 1 },
  'docs/src/components/person-picker.css': { 10: 2 },
  'docs/src/components/sections/references.js': { 11.2: 5, 11.52: 1 },
  'docs/src/components/shell/header.js': { 10: 1 },
  'docs/src/components/ui/modal.js': { 11.52: 2, 12.8: 4 },
  'docs/src/data/data-adapter.js': { 17: 1 },
  // 2026-11-29 批次 670（S4）：档位表外字号随工作分工块迁 widgets（值集不变）。
  'docs/src/entries/pages/activity-entry-widgets.js': { 12.48: 1, 13.6: 1 },
  'docs/src/entries/tabs/disc/review-tab.js': { 12.8: 1 },
  'docs/src/styles.css': {
    8: 1, 9.6: 1, 10: 2, 10.4: 1, 11.2: 12, 11.52: 3, 12.8: 1,
    17: 2, 19: 1, 21: 1, 23: 1, 27: 1,
  },
};
export const TYPE_TIER_TOTAL_BASELINE = 51;
export const TYPE_TIER_FILE_BASELINE = 11;

/** styles.css 非令牌间距声明数（S5；2026-11-22 批次 603 实测 236，随顶栏／页脚改令牌同批下调） */
export const SPACING_NON_TOKEN_BASELINE = 236;

/** 行内间距（S6/S7；2026-10-31 实测：声明 706 / 属性 560）
 *  扫描面＝docs 下全部 .js/.mjs/.html 的 `style="…"`（含模板串里的 style="…"）；
 *  声明＝属性体内 margin/padding/gap 家族且值不是 0/auto；属性＝含至少一条此类声明的 style 属性。 */
export const SPACING_INLINE_DECL_BASELINE = 706;
export const SPACING_INLINE_ATTR_BASELINE = 560;

/* ════════════════════════════════════════════════════════════════
   裸输入棘轮（2026-11-01 · 批次 524 · F · 输入单一源）
   ────────────────────────────────────────────────────────────────
   口径（守卫单一源＝`server/test/field-shell-guard.test.mjs::rawInputCount`）：
     `docs/src` 下全部 .js 里 `<input|select|textarea` 标签的 class 属性含 `input-flat` 即一处「裸输入」
     ——即绕开 `components/ui/forms.js`（textInput / selectInput / textField / selectField / dateField）
     直接手写控件。只收处数 >0 的文件。
   纪律：**只减不增**。新文件出现裸输入即红；某文件清零后须按收基线纪律删条目
   （R1 的僵尸检查会判红），并同步下调 `RAW_INPUT_TOTAL_BASELINE` / `RAW_INPUT_FILE_BASELINE`。
   2026-11-01 首批迁移（同口径实测 251 → 192，文件 58 → 57）：
     `org/taskforce-tab.js` 25→9 · `secretary/calendar-tab.js` 25→2 · `prop/archive-tab.js` 12→0
     （清零 ⇒ 不登记）· `disc/attendance-tab.js` 11→2 · `governance/pickers/person-edit-modal.js` 10→2；
     未迁部分＝textarea（无布局中立 helper）与选项由变量拼好的 select。
   ════════════════════════════════════════════════════════════════ */
export const RAW_INPUT_BASELINE = {
  'docs/src/components/feedback/issue-detail.js': 3,
  'docs/src/components/feedback/issue-dispatch-view.js': 4,
  'docs/src/components/feedback/issue-form.js': 4,
  'docs/src/components/feedback/issue-list.js': 4,
  'docs/src/components/governance/views/branch-filter.js': 1,
  'docs/src/components/governance/wizard/org-setup-wizard.js': 10,
  'docs/src/components/governance/pickers/person-edit-modal.js': 2,
  'docs/src/components/governance/views/query-view.js': 6,
  'docs/src/components/governance/panels/resolution-followup-manager.js': 3,
  'docs/src/components/governance/panels/signup-panel.js': 2,
  'docs/src/components/governance/panels/workgroup-member-editor.js': 2,
  'docs/src/components/notice/message-search-bar.js': 1,
  'docs/src/components/record/activity-view.js': 1,
  'docs/src/components/record/inspector.js': 9,
  'docs/src/components/record/report-entry.js': 2,
  'docs/src/components/record/report-inbox.js': 1,
  'docs/src/components/record/taskforce-view.js': 5,
  // 2026-12-01 批次 681（S4）：作废原因 textarea 随催办控制器切到 todo-tab-realtime.js ⇒ 条目随落点改签（1 处不变）。
  'docs/src/components/record/todo-tab-realtime.js': 1,
  // 2026-12-02 批次 685（S4）：写入浮窗随拆分迁入 references-doc-actions.js（9 处原样）。
  'docs/src/components/sections/references-doc-actions.js': 9,
  'docs/src/components/ui/list-filter.js': 2,
  // 2026-12-01 批次 679（S4）：`openFormModal` 切到 modal-form.js ⇒ 裸输入条目随落点改签（3 处不变）。
  'docs/src/components/ui/modal-form.js': 3,
  'docs/src/components/ui/void-record.js': 1,
  'docs/src/entries/pages/activity-entry-widgets.js': 4,
  'docs/src/entries/pages/branch-config-entry.js': 2,
  'docs/src/entries/pages/branch-readonly-entry.js': 3,
  'docs/src/entries/pages/messages-entry.js': 2,
  'docs/src/entries/pages/notice-entry.js': 2,
  'docs/src/entries/pages/party-committee-meeting-entry.js': 2,
  'docs/src/entries/pages/settings-entry-policy.js': 6,
  'docs/src/entries/pages/thought-report-entry.js': 2,
  'docs/src/entries/tabs/disc/attendance-tab.js': 2,
  'docs/src/entries/tabs/disc/inspection-tab.js': 3,
  'docs/src/entries/tabs/leader/attendance-tab.js': 4,
  'docs/src/entries/tabs/leader/inspection-tab.js': 5,
  'docs/src/entries/tabs/leader/write-tab.js': 6,
  'docs/src/entries/tabs/org/activity-calendar-tab.js': 1,
  'docs/src/entries/tabs/org/inspection-tab.js': 2,
  'docs/src/entries/tabs/org/member-flow-tab.js': 9,
  'docs/src/entries/tabs/org/roster-tab.js': 1,
  // 2026-11-29 批次 667（S4）：`taskforce-tab.js` 拆分后 9 处裸输入按落点改签（blocks 3 ＋ cards 2 ＋ recruit 4）。
  'docs/src/entries/tabs/org/taskforce-tab-blocks.js': 3,
  'docs/src/entries/tabs/org/taskforce-tab-cards.js': 2,
  'docs/src/entries/tabs/org/taskforce-tab-recruit.js': 4,
  'docs/src/entries/tabs/party-committee/branches-tab.js': 2,
  'docs/src/entries/tabs/party-committee/review-tab.js': 1,
  'docs/src/entries/tabs/prop/tasks-tab.js': 4,
  'docs/src/entries/tabs/prop/weekly-tab.js': 4,
  'docs/src/entries/tabs/secretary/assign-tab.js': 1,
  // 2026-11-29 批次 666（S4）：裸输入两处随写入表单搬入 `calendar-tab-write-panel.js`（处数不变）。
  'docs/src/entries/tabs/secretary/calendar-tab-write-panel.js': 2,
  'docs/src/entries/tabs/secretary/feedback-tab.js': 7,
  'docs/src/entries/tabs/secretary/group-progress-tab.js': 4,
  'docs/src/entries/tabs/secretary/notification-tab.js': 8,
  'docs/src/entries/tabs/secretary/overview-tab.js': 1,
  'docs/src/entries/tabs/secretary/report-up-tab.js': 2,
  'docs/src/entries/tabs/secretary/workforce-panel.js': 4,
  'docs/src/entries/tabs/shared/activity-calendar-tab.js': 1,
  'docs/src/entries/tabs/visitor/inspection-tab.js': 2,
  'docs/src/entries/tabs/visitor/thought-report-tab.js': 2,
  'docs/src/services/governance/review.js': 2,
};
export const RAW_INPUT_TOTAL_BASELINE = 188;
// 2026-11-29 批次 667（S4）：`taskforce-tab.js` 拆为 3 个含裸输入的模块 ⇒ 文件数 56 → **58**（处数 189 不动）。
// 2026-11-29 批次 670（S4）：`activity-entry.js` 5 处随工作分工块落 widgets（4）＋ 主件（0）⇒ 总处数 189 → 188；文件数不变。
export const RAW_INPUT_FILE_BASELINE = 58;

/* ════════════════════════════════════════════════════════════════
   页签顶层区块数基线（2026-11-01 · spec consolidate-tab-density-and-filter-bars Task 1）
   ────────────────────────────────────────────────────────────────
   口径：`role.tab → { blocks, reason }`，与 `docs/src/capabilities/*-workspace.js`
   注册的 46 个页签一一对应（键集合双向相等，由 `ui-first-screen-order.test.mjs`
   的 F6 机检；新增 / 删除页签未登记即红）。
   · blocks = 该页「用户可见的独立顶层区块」数（**本表历史口径含页头**；SD-509 判定页头不计，
     等价于 `blocks - 1 ≤ 4`；全表重基数列入 C-4，不在本批批量改数）；
   · 密度上限 = `TAB_BLOCK_LIMIT`（4）；blocks > 4 的条目必须有非空 reason（F7 机检）。
   数据源：`.ctx/evidence/2026-11-01/tab-inventory.json`（同批生成；改清单须同批改本表）。
   收基线纪律：只随页签收敛下调；**不得**为变绿放宽上限或删条目。
   ════════════════════════════════════════════════════════════════ */

/** 单页顶层区块密度上限（SD-509 页签密度；见 DS_06 §2） */
export const TAB_BLOCK_LIMIT = 4;

/** 基线规模（非空转下限：注册表 7 台共 46 个页签） */
export const TAB_BLOCK_TOTAL_BASELINE = 46;

/** 逐页签块数基线：`role.tab → { blocks, reason }`（reason 仅 >4 块时必填） */
export const TAB_BLOCK_BASELINE = {
  // 支书台（10）
  'secretary.today': { blocks: 3, reason: '' },
  'secretary.todo': { blocks: 4, reason: '' },
  'secretary.overview': {
    blocks: 7,
    reason: '共享骨架 5 块（页头 / 结论带 / 条线表 / 待我处理 / 我已处理）+ 支书专属「周期归档待审核」「知情查看」两卡',
  },
  'secretary.calendar': { blocks: 3, reason: '' },
  'secretary.committee-meeting': { blocks: 3, reason: '' },
  // 2026-11-01 Task 4：整页改主从双栏（左栏组列表 / 右栏组详情），活动台账合并原「复盘状态 + 活动与考勤」，
  //   变更记录降为右栏底部链接 ⇒ 5 → 2
  'secretary.group-progress': {
    blocks: 2,
    reason: '主从双栏（左栏组列表 + 右栏组详情）＋ 活动台账合并',
  },
  'secretary.notification': { blocks: 3, reason: '' },
  'secretary.report-up': { blocks: 4, reason: '' },
  'secretary.work-map': { blocks: 3, reason: '' },
  'secretary.feedback': { blocks: 3, reason: '' },
  // 组织台（8）
  'org.today': { blocks: 3, reason: '' },
  'org.todo': {
    blocks: 5,
    reason: '页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构）',
  },
  'org.overview': {
    blocks: 6,
    reason: '共享三层骨架 5 块 + 页内「活动日历」折叠卡（承接原活动日历页签）',
  },
  'org.roster': { blocks: 3, reason: '' },
  'org.talent': { blocks: 4, reason: '' },
  'org.thought-review': { blocks: 2, reason: '' },
  // 2026-11-01 Task 6：看板＋报名总表合为一卡两视图（筛选挂卡头），详情改右侧抽屉（五块折叠区，默认展开前两段），
  //   历史分工与核验代录合并为「贡献核验」，赋权记录折叠置后 ⇒ 6 → 4
  'org.taskforce': { blocks: 4, reason: '看板/总表同卡 + 详情抽屉 + 贡献合并' },
  'org.member-flow': { blocks: 3, reason: '' },
  // 宣传台（5）
  'prop.today': { blocks: 3, reason: '' },
  'prop.todo': {
    blocks: 5,
    reason: '页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构）',
  },
  'prop.overview': {
    blocks: 6,
    reason: '共享三层骨架 5 块 + 页内「活动日历」折叠卡',
  },
  'prop.kanban': {
    blocks: 5,
    reason: '待启动 / 进行中 / 宣传任务三块主体之外，另有独立的「去档案归档」去向条与页头并列',
  },
  // 2026-11-01 Task 5：待办合卡（待归档 / 初稿 / 缺口三段切换，上传材料并入卡头）+ 回看合并 + 低频查阅合并 ⇒ 8 → 4
  'prop.archive': {
    blocks: 4,
    reason: '待办合卡 + 回看合并 + 低频查阅合并',
  },
  // 纪检台（6）
  'disc.today': { blocks: 3, reason: '' },
  'disc.todo': {
    blocks: 5,
    reason: '页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构）',
  },
  'disc.overview': {
    blocks: 6,
    reason: '共享三层骨架 5 块 + 页内「活动日历」折叠卡',
  },
  // 2026-11-08 波次 C（IA-E05）：撤「确认与录入 / 数据查看」二级切换，矩阵与总表合为「考勤数据」一卡
  //   （共用一条筛选条 ⇒ 同页不再有第二条 .lf-bar）⇒ 段落结构＝页头 + 分段条 + 待确认 + 申诉 + 会议录入 + 考勤数据。
  'disc.attendance': {
    blocks: 6,
    reason: '单一层级视图：分段条（考勤/补课）+ 待确认考勤 + 出勤申诉 + 会议考勤录入 + 考勤数据（矩阵/总表合卡），加页头共 6 块',
  },
  'disc.review': { blocks: 4, reason: '' },
  'disc.inspection': {
    blocks: 5,
    reason: '督办清单 / 考察申诉 / 考察代录 / 考察总表四张功能卡并列（含页头 5 块）',
  },
  // 组长台（6）
  'leader.today': { blocks: 3, reason: '' },
  'leader.todo': {
    blocks: 5,
    reason: '页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构）',
  },
  'leader.overview': {
    blocks: 6,
    reason: '共享三层骨架 5 块 + 页内「活动日历」折叠卡',
  },
  'leader.write': { blocks: 3, reason: '' },
  'leader.attendance': { blocks: 2, reason: '' },
  // 2026-11-01 Task 7：卡点＋进度合为一卡（段内切换），复盘与其他党小组并入一张低频折叠卡，上传考察入卡头 ⇒ 7 → 4
  'leader.members': {
    blocks: 4,
    reason: '卡点/进度分段 + 汇报 + 复盘/其他组折叠 + 上传考察入卡头',
  },
  // 成员台（7）
  'visitor.today': { blocks: 3, reason: '' },
  'visitor.todo': {
    blocks: 5,
    reason: '页顶折叠条 + 我的待办 + 详情 + 页内「我经办的反馈」区（五台同构）',
  },
  'visitor.overview': {
    blocks: 5,
    reason: '无页内折叠卡，但共享骨架本身 5 块（含「我已处理」折叠）',
  },
  'visitor.activities': { blocks: 3, reason: '' },
  'visitor.projects': { blocks: 3, reason: '' },
  'visitor.attendance': { blocks: 4, reason: '' },
  'visitor.growth': { blocks: 4, reason: '' },
  // 党委台（4）
  'party-committee.dispatch': { blocks: 3, reason: '' },
  // 2026-11-08 批次 536（spec Task 8）：院级内容＝页头 + 子视图切换 + 列表卡 + 撰写卡（活动 / 资料同构）
  'party-committee.gov-content': { blocks: 4, reason: '' },
  'party-committee.review': { blocks: 2, reason: '' },
  'party-committee.branches': { blocks: 2, reason: '' },
};
