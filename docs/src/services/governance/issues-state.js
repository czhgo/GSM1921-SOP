// role: [工程师]+[AI]
// services/governance/issues-state.js — 反馈缓存共享状态（S4 批次 684：IssueStore 两片共用一份）
// 用法：读写 issueCache.value（原模块级 let _issuesCache 的等价替换）。

export const issueCache = { value: null };
