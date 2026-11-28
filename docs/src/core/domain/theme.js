// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  docs/src/core/domain/theme.js —— **固定语义色与深色三件套**（S4 抽取 · 批次 665 · D-942）
//  自 `constants.js` **原样切出**（逐行机械搬迁）：`_C` 唯一硬编码色值源 / 深色提亮表 / 角色色 /
//    任务三态色 / 活动类别色（党建红·党徽金）。`constants.js` 以 `export *` 再导出，导入面不变。
//  边界：`_C` 仍是全仓**唯一硬编码色值源**（DESIGN_SYSTEM §2.8）；内联 hex 只允许出现在本文件。
// ════════════════════════════════════════════════════════════════

// ── 深色三件套（固定语义色历史辅助）────────────────────────────────
// 按「同色系提亮一档」为每个颜色条目补 bgDark/textDark/borderDark（映射来自 _TEXT_DARK_MAP）。
// 批次 507 起：固定语义标签统一走 styles.css `[data-tone]` 表；本表仅保留 `textDark`
// 供实色圆点（--acc-dot-dark）提亮复用，不再由模板写 --acc-bg/text/border-dark。
// _C ＝ 本文件**唯一硬编码色值源**（DESIGN_SYSTEM §2.8）：其余颜色一律引用此处、不再写裸 hex；表项名＝语义名/色阶名。
// ⚠ 大小写即语义：amber600 / blue500 / emerald500 写小写（沿用 _TEXT_DARK_MAP 原有键的字符形态）——accDarkParts 按串精确查表、不做归一化，改大写即查不到而回落 slate300。
export const _C = {
  black: '#000', sky700: '#0369A1', emerald700: '#047857', emerald600: '#059669', cyan700: '#0E7490',
  sky500: '#0EA5E9', emerald500: '#10b981', green600: '#16A34A', blue700: '#1D4ED8', green500: '#22C55E',
  cyan400: '#22D3EE', blue600: '#2563EB', emerald400: '#34D399', sky400: '#38BDF8', blue500: '#3b82f6',
  green400: '#4ADE80', gray600: '#4B5563', indigo600: '#4F46E5', blue400: '#60A5FA', gray500: '#6B7280',
  violet600: '#7C3AED', sky300: '#7DD3FC', amber800: '#92400E', slate400: '#94A3B8', red800: '#991B1B',
  redBrandDeep: '#9B0000', gray400: '#9CA3AF', yellow700: '#A16207', indigo300: '#A5B4FC', violet400: '#A78BFA', partyRed: '#B91C1C',
  orange700: '#C2410C', violet300: '#C4B5FD', slate300: '#CBD5E1', partyRedBrand: '#CE1126', amber600: '#d97706',
  red600: '#DC2626', red400: '#F87171', orange400: '#FB923C', amber400: '#FBBF24', red50: '#FEF2F2',
  yellow50: '#FEFCE8', partyGold: '#FFD700', white: '#fff',
};
/** 日间文字色 → 深色提亮色（键/值均取自 _C；键的字符形态原样保留，勿改大小写）——本表汇总 d8 组件内联标签 / d10 表态组件与状态图标 / S6 强调色提亮（亮色保持自身，violet-400→violet-300）三批补充。 */
const _TEXT_DARK_MAP = {
  [_C.red800]: _C.red400, [_C.yellow700]: _C.amber400, [_C.gray600]: _C.slate400, [_C.partyRed]: _C.red400, [_C.orange700]: _C.orange400,
  [_C.sky700]: _C.sky400, [_C.violet600]: _C.violet400, [_C.gray500]: _C.slate400, [_C.cyan700]: _C.cyan400, [_C.indigo600]: _C.indigo300,
  [_C.green500]: _C.green400, [_C.sky500]: _C.sky400, [_C.blue600]: _C.blue400, [_C.blue700]: _C.blue400, [_C.emerald700]: _C.emerald400,
  [_C.amber800]: _C.amber400, [_C.amber600]: _C.amber400, [_C.blue500]: _C.blue400, [_C.emerald500]: _C.emerald400, [_C.redBrandDeep]: _C.red400, [_C.partyRedBrand]: _C.red400,
  [_C.green600]: _C.green400, [_C.emerald600]: _C.emerald400, [_C.red600]: _C.red400, [_C.sky300]: _C.sky300, [_C.violet400]: _C.violet300,
};
function _hexToRgbStr(hex) {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
}
export function _applyDark(map) {
  const out = {};
  for (const [k, v] of Object.entries(map)) {
    const d = _TEXT_DARK_MAP[v.text] || _C.slate300;
    out[k] = { ...v, bgDark: `rgba(${_hexToRgbStr(d)}, 0.16)`, textDark: d, borderDark: `rgba(${_hexToRgbStr(d)}, 0.35)` };
  }
  return out;
}

/**
 * 为颜色对象映射表补深色三件套（bgDark/textDark/borderDark）——现行仅 `textDark` 供实色圆点提亮复用。
 * @param {Object<string,{bg:string,text:string,border:string}>} map
 * @returns 深色三件套增强版映射表
 */
export function applyDark(map) {
  return _applyDark(map);
}

/**
 * accent hex → 深色三件套分量（供模板按需取用 bg/text/border）。
 * @param {string} hex — 日间文字色
 * @returns {{ bg:string, text:string, border:string }}
 */
export function accDarkParts(hex) {
  const d = _TEXT_DARK_MAP[hex] || _C.slate300;
  return {
    bg: `rgba(${_hexToRgbStr(d)}, 0.16)`,
    text: d,
    border: `rgba(${_hexToRgbStr(d)}, 0.35)`,
  };
}

/**
 * 内联实色圆点深色提亮（d9）：深色系 hex → 同色系提亮色；本身已亮的色（500 色阶等）保持原色，深色下无需提亮。
 * 配合 styles.css `html.theme-dark [style*="--acc-dot-dark"]` 覆盖规则。
 * @param {string} hex — 日间圆点背景色（深色文字色或亮色均可）
 * @returns {string} — '--acc-dot-dark:<提亮色>;'
 */
export function dotDarkVars(hex) {
  // 映射表 key 大小写混用（#d97706 小写 / #9B0000 混合），归一化后查询避免漏配
  const d = _TEXT_DARK_MAP[hex] || _TEXT_DARK_MAP[hex.toUpperCase()] || _TEXT_DARK_MAP[hex.toLowerCase()] || hex;
  return `--acc-dot-dark:${d};`;
}

// ── 角色颜色 ────────────────────────────────────────────────────

export const ROLE_COLORS = _applyDark({
  'deputy-secretary':  { bg: 'rgba(185, 28, 28, 0.10)',   text: _C.partyRed,  border: 'rgba(185, 28, 28, 0.30)' },  // 党建红（同支书）
  leader:              { bg: 'rgba(34, 197, 94, 0.15)',  text: _C.green500,  border: 'rgba(34, 197, 94, 0.40)' },  // 翠绿#22C55E
  commissioner:        { bg: 'rgba(194, 65, 12, 0.15)',  text: _C.orange700,  border: 'rgba(194, 65, 12, 0.30)' },  // 同纪检#C2410C
  'org-commissioner':  { bg: 'rgba(14, 165, 233, 0.10)',  text: _C.sky500,  border: 'rgba(14, 165, 233, 0.30)' },  // 天蓝#0EA5E9
  'prop-commissioner': { bg: 'rgba(37, 99, 235, 0.10)',   text: _C.blue600,  border: 'rgba(37, 99, 235, 0.30)' },  // 海蓝#2563EB
  'disc-commissioner': { bg: 'rgba(194, 65, 12, 0.10)',   text: _C.orange700,  border: 'rgba(194, 65, 12, 0.30)' },  // 深橙#C2410C
  organizer:           { bg: 'rgba(14, 165, 233, 0.10)', text: _C.sky700,  border: 'rgba(14, 165, 233, 0.30)' },  // 天蓝#0369A1（sky-700，角色色系冷色）
  deep:                { bg: 'rgba(124, 58, 237, 0.10)', text: _C.violet600,  border: 'rgba(124, 58, 237, 0.30)' },  // 紫罗兰#7C3AED（violet-600，与组织者区分）
  participant:         { bg: 'rgba(107, 114, 128, 0.10)', text: _C.gray500, border: 'rgba(107, 114, 128, 0.30)' },  // 中性灰（默认身份，红不再充当参与者角色色，2026-08-01 修正）
  initiator:           { bg: 'rgba(79, 70, 229, 0.10)', text: _C.indigo600,  border: 'rgba(79, 70, 229, 0.30)' },  // 靛蓝#4F46E5（indigo-600，发起人）
  all:                 { bg: 'rgba(14, 116, 144, 0.08)',  text: _C.cyan700,  border: 'rgba(14, 116, 144, 0.20)' },
  secretary:           { bg: 'rgba(185, 28, 28, 0.10)',   text: _C.partyRed,  border: 'rgba(185, 28, 28, 0.30)' },  // 党建红（不动）
});

// ── 任务三态展示色（2026-11-04 批次 534 · Task 6.4）────────────────
// 病灶：待处理 / 进行中的色点三元组在 activity-view / inspector / taskforce-view / report-inbox /
//   leader/write-tab 各写一份，改一处就出现同屏两色。收敛到本表，消费方只引用、不再写 hex。
// 值逐字取自改造前字面量（对应 _C.gray400 / _C.amber600 / _C.green600）⇒ 零观感变化；颜色源仍是 `_C`。
export const TASK_STATUS_TONE = Object.freeze({
  pending:     { label: '待处理', color: _C.gray400 },
  in_progress: { label: '进行中', color: _C.amber600 },
  completed:   { label: '已完成', color: _C.green600 },
});

// ── 活动类别颜色（两大类：三会一课=党建红 / 主题党日=党建金）──
// 支书 2026-07-31 指示：活动顶层分类为两大类，三会一课固定分类，主题党日使用正交维度
// 2026-10-23 批次 505：**固定语义色，只消费本文件的品牌常量**（党建红 #CE1126 / 党徽金 #FFD700 /
//   金黄字 #A16207），**不读任何主题 token**——用户把主题从红切到蓝，三会一课徽章仍是党建红、
//   主题党日仍是亮金（spec SD-105）。只用于徽章 / 圆点 / 左条等小面积标记，不得整卡铺色。
const ACTIVITY_CAT_COLOR = _applyDark({
  // ── 三会一课系（党建红 #CE1126：text / bg / border 三件套统一到同一党建红，不再用 #991B1B 深红）──
  'branch-party-meeting': { bg: 'rgba(206, 17, 38, 0.08)',  text: _C.partyRedBrand, border: 'rgba(206, 17, 38, 0.25)' },  // 支部党员大会
  'branch-committee':      { bg: 'rgba(206, 17, 38, 0.08)',  text: _C.partyRedBrand, border: 'rgba(206, 17, 38, 0.25)' },  // 支委会
  'party-group-meeting':   { bg: 'rgba(206, 17, 38, 0.08)',  text: _C.partyRedBrand, border: 'rgba(206, 17, 38, 0.25)' },  // 党小组会
  'party-lecture':         { bg: 'rgba(206, 17, 38, 0.08)',  text: _C.partyRedBrand, border: 'rgba(206, 17, 38, 0.25)' },  // 党课
  // ── 主题党日系（党徽金 #FFD700，2026-08-01 支书要求"再亮一些"，原 #D4AF37 偏灰/脏）──
  'theme-party':           { bg: 'rgba(255, 215, 0, 0.12)', text: _C.yellow700, border: 'rgba(255, 215, 0, 0.35)' },  // 主题党日
  // ── 默认 ──
  'default':               { bg: 'rgba(107, 114, 128, 0.08)', text: _C.gray600, border: 'rgba(107, 114, 128, 0.25)' },
});

/** scenarioId → 活动类别键 映射 */
const SCENARIO_TO_CATEGORY = {
  'branch-party-meeting': 'branch-party-meeting',
  'branch-committee':     'branch-committee',
  'party-group-meeting':  'party-group-meeting',
  'party-lecture':        'party-lecture',
  // 组织生活会：会议内容（批评与自我批评），由党小组会等三会形式召开（支书 2026-08-01/2026-08-07 决策）
  //   ⚠ 2026-09-22 批次 143：不再单列场景键——组织生活会活动直接记**承接它的那个三会形式**的 scenarioId
  'theme-party':          'theme-party',
};

/**
 * 根据活动对象返回对应的颜色。优先级：scenarioId → domain → 默认灰色
 * @param {Object} activity — { scenarioId?, domain?, activityType?, duration? }
 * @returns {{ bg:string, text:string, border:string }}
 */
export function getActivityColor(activity) {
  if (!activity) return ACTIVITY_CAT_COLOR.default;

  // 1) scenarioId 直接映射
  if (activity.scenarioId && SCENARIO_TO_CATEGORY[activity.scenarioId]) {
    return ACTIVITY_CAT_COLOR[SCENARIO_TO_CATEGORY[activity.scenarioId]];
  }

  // 2) 兜底
  return ACTIVITY_CAT_COLOR.default;
}

export const ACTIVITY_CATEGORY_COLORS = ACTIVITY_CAT_COLOR;
