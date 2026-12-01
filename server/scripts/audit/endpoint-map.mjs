// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/scripts/audit/endpoint-map.mjs —— 页签 → 读口 / 写口 / 权限门 映射（单一源）
//
//  口径（2026-11-02 批次 526 · Wave 1-B）：
//   · 键集合必须与 `server/test/style-baseline.mjs::TAB_BLOCK_BASELINE` 的 45 个键逐字一致；
//   · `read`：该页签首屏实际依赖的 GET 口（以 docs/src/services/** 与页面 import 为准）；
//   · `write`：该页签可见写动作可落到的服务端写口（以 server/routes/** + gates.js 为准），每条必须有 `gate`；
//   · `destructive`：不可在演示/共享库真实执行的流程，必须有 reason（审计只做写门证明或自带探针的软回滚）；
//   · `count`：UI 计数与接口数组长度的对账规则（`collection` 定集合，`filter` 为可选 JS 表达式，变量名 `row`；
//     `mode: 'rows' | 'total'` 缺省 `rows`，`total` 从 `.lf-count` 的「共 N」读取，分页页签必须用 `total`）；
//   · `write` 可选 `resource` / `idFrom: 'created' | 'read:<collection>' | 'fixed:<id>'`：C2 用真实 id 替换
//     `:id`（缺省按路径自动推断：`/<res>` POST 取创建 id，`/<res>/:id` 复用创建 id，`/<res>/:id/<sub>` 取列表首行）；
//   · `deadEntry: true`：页面可见写动作落到必然 403/404 的端点（真死入口），C2 直接判 P0，留待修页面/门。
//
//  ⚠ 本文件是「人工核对后落表」的资产：新增页签 / 端点必须同批补表；C4 会静态核对 gate 是否存在。
// ════════════════════════════════════════════════════════════════

import { ENDPOINT_MAP_A } from './endpoint-map-part-a.mjs';
import { ENDPOINT_MAP_B } from './endpoint-map-part-b.mjs';

// S4 批次 680：数据按台分两片，入口按原序合并（键序不变）。
export const ENDPOINT_MAP = { ...ENDPOINT_MAP_A, ...ENDPOINT_MAP_B };

/**
 * 把页签级 `destructive: [{ flow, reason }]` 回填到对应 `write` 项
 * （接口契约要求写项自带 `destructive: true` 与 `reason`；页签级数组供编排层汇总，二者同源）。
 */
for (const entry of Object.values(ENDPOINT_MAP)) {
  const reasons = new Map((entry.destructive || []).map((item) => [item.flow, item.reason]));
  for (const item of entry.write || []) {
    if (!reasons.has(item.flow)) continue;
    item.destructive = true;
    item.reason = item.reason || reasons.get(item.flow);
  }
}

/** 允许 C3 直接放行的只读动作（仅 UI 开合 / 选择模板，不落库） */
export const KNOWN_READ_ONLY_ACTIONS = new Set([
  'wp-cancel', 'wp-back', 'select-template', 'agenda-candidates-toggle',
]);

/** 只读页签（无写口时必须在条目内写 readOnlyReason；此处供报告汇总） */
export const READ_ONLY_TABS = Object.freeze({
  'org.thought-review': '思想汇报总表只读汇总；本人提交入口在成员台「成长」页',
});

/** 45 键自检：与 TAB_BLOCK_BASELINE 对齐由外部 runner / 守卫负责；此处仅导出计数。 */
export const ENDPOINT_MAP_KEYS = Object.freeze(Object.keys(ENDPOINT_MAP));

