// role: [工程师]+[AI]
// server/test/harness-markers.mjs — 测试 / 走查数据的统一标记（批次 703）
//
// 口径：任何会向运行库写业务数据的 harness / 一次性脚本，标题必须以 HARNESS_TITLE_PREFIX 开头，
//   并在 description 写同标记；收尾清理与残留校验都只认这个标记（双字段，防标题被改后漏清）。
//   这不是测试断言库，不登记进 test-tier-registry。

export const HARNESS_TITLE_PREFIX = '[HARNESS]';

/** 生成带标记的标题：harnessTitle('诊断活动') → '[HARNESS] 诊断活动' */
export function harnessTitle(subject) {
  return `${HARNESS_TITLE_PREFIX} ${subject}`;
}

export function isHarnessTitle(title) {
  return String(title || '').startsWith(HARNESS_TITLE_PREFIX);
}
