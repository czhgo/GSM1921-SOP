// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/services/member/person-fields.js — 成员档案纯字段工具（S2 抽取 · 批次 648 · D-942）
//
//  为什么有本文件：`routes/member.js` 里的「人员主键重命名 / 整月差」是**纯函数**（不碰 db / req / res），
//    放在路由层会抬高单文件体积、也不便单测。本文件承接这两个纯判定；`routes/member.js` 改为 import
//    并再导出（符号面不变：`account-rename.test.mjs` 仍从 `routes/member.js` 取 `renamePersonRefs`）。
//  边界：零副作用、不 import 任何服务端运行时；入参非法一律安全返回，不抛错。
// ════════════════════════════════════════════════════════════════

/**
 * 人员主键重命名（纯函数，可单测）：递归替换 JSON 中**精确等于旧 id** 的字符串引用。
 * · 数组元素逐项递归（含嵌套对象/数组）；
 * · 对象键也按同口径替换（历史 `personStages: { <personId>: stage }` 这类以人员 id 为键的映射）；
 * · 仅「整值相等」才替换——备注、审计原文等自由文本里出现旧 id 时保持原样（不做子串改写）。
 * @param {*} value 任意 JSON 值
 * @param {string} from 旧人员 id
 * @param {string} to 新人员 id
 * @returns {*} 替换后的新值（不修改入参）
 */
export function renamePersonRefs(value, from, to) {
  if (typeof value === 'string') return value === from ? to : value;
  if (Array.isArray(value)) return value.map((item) => renamePersonRefs(item, from, to));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      out[key === from ? to : key] = renamePersonRefs(item, from, to);
    }
    return out;
  }
  return value;
}

/** 整月差（`YYYY-MM-DD` → 今天）；非法日期 → null */
export function fullMonthsBetween(ymd, now) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ''));
  if (!m) return null;
  const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  let months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - mo);
  if (now.getDate() < d) months -= 1;
  return months;
}
