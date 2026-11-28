// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  docs/src/core/domain/accent.js —— **主题色板（7 主题 × 亮/暗 × 9 显式 token）**（S4 抽取 · 批次 665 · D-942）
//  自 `constants.js` **原样切出**（逐行机械搬迁）：ACCENT_COLORS / 旧键回落 / token 取值 / 实底按钮取色。
//  `constants.js` 以 `export *` 再导出，导入面不变。
//  边界：每主题每部分是手选 hex（批次 505）；不得用 color-mix / rgba(主题色) / brightness 运行时派生。
// ════════════════════════════════════════════════════════════════

// ── 主题色板（7 主题 × 亮/暗 × 9 显式 token）────────────────────
// 2026-10-23 批次 505（spec `redesign-theme-palette-and-density` Task 1/2）：
//   · 主题由 10 个削减为 7 个：金 / 红 / 橙 / 绿 / 青 / 蓝 / 紫；天蓝、雾紫、亮蓝退场（紫只留一个、蓝只留一个）。
//   · 每主题的每一部分都是**手选 hex**：浅底 / 边框 / 深字 / 实底 / 实底字 / hover / active 各自独立设计，
//     **不许**再用 `color-mix` / `rgba(主题色)` / `filter: brightness` 运行时派生——旧「一条公式十色共用」
//     把橙压成褐、绿压成灰绿、亮蓝压成钢蓝，是「灰度太高、太脏」的根因。
//   · 气质「沉稳但是鲜活」：softBg 低彩度（与白/深底 1.08–1.35）、softText 同色相压深、strongBg 中等彩度；
//     高饱和只允许出现在小面积语义标记与实底按钮。
//   · 验收（逐项实测见 DESIGN_SYSTEM.md §2.11）：softText vs softBg ≥4.5:1 且 ≤12:1；
//     strongInk vs strongBg ≥4.5:1；strongBg vs 卡片/页面底 ≥3:1；softBg vs 白/深底 1.08–1.35；
//     strongBg HSL 饱和度 ≤85%（固定语义色除外）。
//   · **固定语义色不入本表、不随主题切换**：党徽金 `#FFD700`、三会一课党建红 `#CE1126`、
//     主题党日亮金 + 金黄字 `#A16207` 仍走 `_C.partyGold` / `_C.partyRedBrand` / `_C.yellow700`；
//     主题金是另一档更沉稳的琥珀金，两者不要求同值（支书口径「党徽金 ≠ 主题金」）。
export const ACCENT_COLORS = {
  gold: {
    key: 'gold', label: '金',
    light: { base: '#A97A12', softBg: '#FBF3DC', softBorder: '#E8D5A3', softText: '#6E4E08', strongBg: '#9A6B0F', strongInk: '#FFFFFF', strongHover: '#91650D', hoverBg: '#F6EAC6', activeBg: '#F0DFAC' },
    dark:  { base: '#E0B24C', softBg: '#2F2717', softBorder: '#54441E', softText: '#E8C97A', strongBg: '#C89A34', strongInk: '#1E1503', strongHover: '#BD9231', hoverBg: '#38301C', activeBg: '#423821' },
  },
  red: {
    key: 'red', label: '红',
    light: { base: '#A32B24', softBg: '#FBEEEC', softBorder: '#EFC8C2', softText: '#7A201B', strongBg: '#9B2C22', strongInk: '#FFFFFF', strongHover: '#932920', hoverBg: '#F7E2DE', activeBg: '#F2D3CE' },
    dark:  { base: '#E0796F', softBg: '#372220', softBorder: '#5C332E', softText: '#F0B5AC', strongBg: '#D25A4E', strongInk: '#1C0A08', strongHover: '#CA564B', hoverBg: '#402925', activeBg: '#49302C' },
  },
  // 场域固定色（2026-11-25 批次 627 · D-925）：登录 / 党委 / 支部治理四台固定党建红，忽略个人主题；
  //   不进 ACCENT_PALETTE（设置页只列 7 项用户主题），仅由 theme.js::resolveAppliedAccentRole 按
  //   <html data-accent-scope="party"> 解析。
  'party-red': {
    key: 'party-red', label: '党建红',
    light: { base: '#CE1126', softBg: '#FBEBEC', softBorder: '#F1C6CB', softText: '#8E0F1C', strongBg: '#A81527', strongInk: '#FFFFFF', strongHover: '#96121F', hoverBg: '#F6DEE1', activeBg: '#F0CCD1' },
    dark:  { base: '#F26E79', softBg: '#3A171B', softBorder: '#5E252B', softText: '#F6AAB2', strongBg: '#E04A56', strongInk: '#1F0A0D', strongHover: '#D24350', hoverBg: '#431D23', activeBg: '#4C232A' },
  },
  orange: {
    key: 'orange', label: '橙',
    light: { base: '#B45B33', softBg: '#FBF0E9', softBorder: '#EDCDB9', softText: '#7A3A16', strongBg: '#A9502A', strongInk: '#FFFFFF', strongHover: '#A04B27', hoverBg: '#F7E4D8', activeBg: '#F2D8C7' },
    dark:  { base: '#E39B6F', softBg: '#33241A', softBorder: '#573827', softText: '#EDBA96', strongBg: '#C1663B', strongInk: '#1E0F07', strongHover: '#BE643A', hoverBg: '#3C2B1F', activeBg: '#453225' },
  },
  green: {
    key: 'green', label: '绿',
    light: { base: '#2F6B4F', softBg: '#EDF5F0', softBorder: '#C4DCD0', softText: '#1F5238', strongBg: '#2B6449', strongInk: '#FFFFFF', strongHover: '#285F45', hoverBg: '#E3F0E9', activeBg: '#D8E9E0' },
    dark:  { base: '#7CC4A0', softBg: '#1A2C24', softBorder: '#2F4E3E', softText: '#9FD3B6', strongBg: '#4E9B76', strongInk: '#07130E', strongHover: '#49936F', hoverBg: '#21342B', activeBg: '#273C32' },
  },
  cyan: {
    key: 'cyan', label: '青',
    light: { base: '#0F6D7B', softBg: '#E9F4F6', softBorder: '#B9DCE2', softText: '#0B4F5A', strongBg: '#0C6371', strongInk: '#FFFFFF', strongHover: '#0B5E6B', hoverBg: '#DFEFF2', activeBg: '#D3E7EB' },
    dark:  { base: '#63B8C7', softBg: '#162A30', softBorder: '#254A52', softText: '#8FCBD6', strongBg: '#2A93A6', strongInk: '#04161A', strongHover: '#278B9D', hoverBg: '#1D333A', activeBg: '#243C44' },
  },
  blue: {
    key: 'blue', label: '蓝',
    light: { base: '#3D4E9C', softBg: '#EEF0F9', softBorder: '#C8CEE9', softText: '#2B3A78', strongBg: '#36468F', strongInk: '#FFFFFF', strongHover: '#324287', hoverBg: '#E4E8F5', activeBg: '#DAE0F0' },
    dark:  { base: '#8F9EDB', softBg: '#1D2645', softBorder: '#303C5E', softText: '#A9B6E0', strongBg: '#667AD4', strongInk: '#0A0E1C', strongHover: '#6275CB', hoverBg: '#242F52', activeBg: '#2B375E' },
  },
  purple: {
    key: 'purple', label: '紫',
    light: { base: '#6D5382', softBg: '#F4F0F7', softBorder: '#D8CCE2', softText: '#523C66', strongBg: '#654C7A', strongInk: '#FFFFFF', strongHover: '#5F4873', hoverBg: '#ECE4F1', activeBg: '#E4DBEC' },
    dark:  { base: '#B79FCB', softBg: '#2B2439', softBorder: '#443654', softText: '#C3B0D6', strongBg: '#8E75AE', strongInk: '#140E1B', strongHover: '#8971A8', hoverBg: '#332B43', activeBg: '#3B324D' },
  },
};

/**
 * 旧键 → 主题键回落映射（批次 505）。
 * 两类键并表：① 已删除的重复色相（天蓝 / 亮蓝 → blue，雾紫 / deep → purple）；
 * ② 历史 localStorage 与调用方仍在用的**角色键 / 色板旧键**（无覆盖时默认 gold）。
 * 角色 → 主题收敛为 7 项（与 spec 建议一致）：
 *   默认 / 普通成员 → gold；支书 / 副支书 / 党委组织员 → red；纪检（含遗留 commissioner）→ orange；
 *   组长 / 副组长 → green；组织委员 / 组织者 → cyan；宣传委员 / 发起人 → blue；深度参与者 → purple。
 * 色板旧键：participant（金）→ gold；all（旧色板「青」档）→ cyan。
 */
export const ACCENT_KEY_ALIASES = {
  sky: 'blue',
  'light-blue': 'blue',
  secretary: 'red',
  'deputy-secretary': 'red',
  'party-staff': 'red',
  'disc-commissioner': 'orange',
  commissioner: 'orange',
  leader: 'green',
  'deputy-leader': 'green',
  'org-commissioner': 'cyan',
  organizer: 'cyan',
  'prop-commissioner': 'blue',
  initiator: 'blue',
  deep: 'purple',
  participant: 'gold',
  all: 'cyan', // 遗留色板键「全体相关」在旧色板里是「青」档 ⇒ 保留青的观感
};

/**
 * 任意主题键 / 角色键 / 已删除旧键 → 7 主题键之一（无法识别 → 'gold'）。
 * @param {string} key
 * @returns {'gold'|'red'|'orange'|'green'|'cyan'|'blue'|'purple'}
 */
export function normalizeAccentKey(key) {
  const k = typeof key === 'string' ? key.trim() : '';
  if (ACCENT_COLORS[k]) return k;
  return ACCENT_KEY_ALIASES[k] || 'gold';
}

/** 主题键 / 角色键 / 主题表内 hex → 主题条目（hex 查表供 solidAccentStyle 等按旧入参取色；未知 → gold） */
function _accentEntry(value) {
  const raw = typeof value === 'string' ? value.trim().toLowerCase() : '';
  for (const entry of Object.values(ACCENT_COLORS)) {
    if (entry.light.base.toLowerCase() === raw || entry.dark.base.toLowerCase() === raw) return entry;
  }
  return ACCENT_COLORS[normalizeAccentKey(raw)];
}

/** 主题条目的 9 个 token（按亮/暗取一套；未知 mode 按亮色） */
function _accentTokens(role, mode) {
  const entry = _accentEntry(role);
  return mode === 'dark' ? entry.dark : entry.light;
}

// ── 主题色个性化（支书指令 2026-08-06：侧边栏设置，所有角色均可选）──
// 语义色（ROLE_COLORS：日历任务色点/考察等级/参与者标识）与活动类别色（ACTIVITY_CAT_COLOR）全站固定，
// 不受此设置影响；主题色（按钮/标签/选中态/交互强调）可通过「主题选择」个性化。

/**
 * 「主题色」选色板（批次 505：10 → 7 项，紫只一个、蓝只一个）
 * key = 主题键（查 ACCENT_COLORS），label = 颜色名，hex = 该主题亮色 base（色块预览用）。
 * 主题键与角色键解耦：角色经 ACCENT_KEY_ALIASES 收敛到本表 7 项。
 */
export const ACCENT_PALETTE = [
  { key: 'gold',   hex: ACCENT_COLORS.gold.light.base,   label: '金（默认）' },
  { key: 'red',    hex: ACCENT_COLORS.red.light.base,    label: '红' },
  { key: 'orange', hex: ACCENT_COLORS.orange.light.base, label: '橙' },
  { key: 'green',  hex: ACCENT_COLORS.green.light.base,  label: '绿' },
  { key: 'cyan',   hex: ACCENT_COLORS.cyan.light.base,   label: '青' },
  { key: 'blue',   hex: ACCENT_COLORS.blue.light.base,   label: '蓝' },
  { key: 'purple', hex: ACCENT_COLORS.purple.light.base, label: '紫' },
];

/**
 * 解析当前生效的主题键（冻结读取点：只读全局键，服务访客与首帧兜底）
 * 优先读取 localStorage workflowos_accent_role，未设置 / 非法 / 已删除旧键 → 归一后回落 gold。
 * @param {string} preferredRole — 页面默认角色键（保留以兼容调用方；默认值不再取角色色）
 * @returns {string} 生效的主题键（7 项之一）
 */
export function resolveAccentRole(preferredRole) {
  const stored = localStorage.getItem('workflowos_accent_role');
  return normalizeAccentKey(stored || '');
}

/**
 * 获取主题的 9 个 token（平面对象 + 兼容别名）
 * 平面 token：base / softBg / softBorder / softText / strongBg / strongInk / strongHover / hoverBg / activeBg
 * strongHover 只服务「实底按钮 hover 同色相加深」，与 hoverBg（浅底 hover）语义不同，勿混用。
 * 兼容别名（指向新 token，供旧消费方逐步迁移）：bg / border / text / strong / ink / hover / active；
 * accentRgba / accentBorder 为历史命名，同样指向 softBg / softBorder。
 * @param {string} role — 主题键 / 角色键 / 旧键（经 normalizeAccentKey 归一）
 * @param {'light'|'dark'} [mode='light']
 * @returns {{ accent:string, base:string, softBg:string, softBorder:string, softText:string,
 *   strongBg:string, strongInk:string, strongHover:string, hoverBg:string, activeBg:string,
 *   bg:string, border:string, text:string, strong:string, ink:string, hover:string, active:string,
 *   accentRgba:string, accentBorder:string }}
 */
export function getAccentColors(role, mode = 'light') {
  const t = _accentTokens(role, mode);
  return {
    accent: t.base,
    base: t.base,
    softBg: t.softBg,
    softBorder: t.softBorder,
    softText: t.softText,
    strongBg: t.strongBg,
    strongInk: t.strongInk,
    strongHover: t.strongHover,
    hoverBg: t.hoverBg,
    activeBg: t.activeBg,
    // 兼容别名（批次 505；批次 506 消费方迁移后删）
    bg: t.softBg,
    border: t.softBorder,
    text: t.softText,
    strong: t.strongBg,
    ink: t.strongInk,
    hover: t.hoverBg,
    active: t.activeBg,
    accentRgba: t.softBg,
    accentBorder: t.softBorder,
  };
}

// ── 主题色消费口径（批次 505 改写）────────────────────────────────
// 旧「按 accent 感知亮度分流」的推导（深色浅底深字 / 浅色压深字 / 夜间 color-mix 提亮 / 金色特例
// DEEP_ACCENT_RULES）全部退场——每主题浅底深字已在 ACCENT_COLORS 表里手选，消费方只读 token。
// 批次 507：内联主题色样式改读 --app-accent-soft-* 别名（亮/暗由 styles.css 选边），
// 不再写元素级 --acc-*-dark 变量；固定语义色标记统一走 styles.css 的 [data-tone] 表。
// header 身份标签例外：主题色实底 + 白字（见 header.js _roleLabelHTML）。

/** 感知亮度（WCAG relative luminance 近似），用于「深浅」判定 */
function _relativeLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** 感知亮度对外出口（header 身份标签等需按 accent 明暗分流白字对比的消费点复用，勿各自手写） */
export const relativeLuminance = _relativeLuminance;

/**
 * 实底按钮取色（查表）：底 = 该主题 `strongBg`，字 = `strongInk`。
 * 批次 505 起**无亮度分流**：亮金底深字与深色底白字都由主题表逐项手选，不再用感知亮度阈值判定。
 * @param {string} role — 主题键 / 角色键 / 主题表内 hex（兼容四处旧注入点传 accent hex）
 * @param {'light'|'dark'} [mode='light']
 * @returns {{ bg:string, text:string, strong:string, ink:string, strongHover:string }}（strong / ink 为旧字段别名）
 */
export function accentButtonColors(role, mode = 'light') {
  const t = _accentTokens(role, mode);
  return { bg: t.strongBg, text: t.strongInk, strong: t.strongBg, ink: t.strongInk, strongHover: t.strongHover };
}

/**
 * 主题色「浅底深字」内联样式（批次 507：只消费注入别名，不再写元素级日/夜内联变量）。
 * `--app-accent-soft-bg` / `--app-accent-soft-text` 在 styles.css 已按亮/暗选边，
 * 切换主题或日夜均自动跟随（旧 `--acc-*` 内联变量退场）。
 * @returns {string} 内联样式串（background / color）
 */
export function solidAccentStyle() {
  return 'background:var(--app-accent-soft-bg);color:var(--app-accent-soft-text)';
}
