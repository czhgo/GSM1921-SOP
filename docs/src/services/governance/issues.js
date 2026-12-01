// role: [工程师]+[AI]
// issues.js — GitHub Issue 风格意见反馈数据服务
// 权威源 docs/data/issues.json（mock）/ 服务端 issues 表（api） + localStorage 个人草稿
// ⚠ 2026-09-24 批次 169：**逐人未读标记**（`IssueNotify`）原只存本机键 `gsm1921-issue-unread-<assigneeId>`
//   ⇒ 清缓存即清零、换设备读不到。现 api 形态落服务端表 `issue_unread`（端点 `GET/POST /api/v1/issue-unread`，
//   见 server/routes/resources.js 末「反馈未读标记」段），`init()` 拉取填 `mockDB.issueUnread` 供同步读；
//   mock 形态原路径（本机键）一字未改。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { AuthStore } from '../core/auth.js?v=20261120a';
import { PersonStore } from '../member/person.js?v=20261120a';
import { bumpToken } from '../../core/base/version-token.js?v=20261120a'; // P2 渲染守卫失效（spec §四.1）
import { getDataSource, getAdapter, isDemoReadOnly, demoReadOnlyMessage } from '../../data/data-adapter.js?v=20261120a';
import { hashSubmitterToken, BRANCH_COMMISSION_ROLES, PARTY_STAFF_ROLE } from '../../core/domain/constants.js?v=20261120a';
// 2026-09-17 批次 49：处置写链（REST 直连，不走 persist）须自登记进成功提示的统一等待点
import { trackWrite } from '../../core/session/pending-writes.js?v=20261120a';
import { withinBranch, getBranchIdOfPerson } from '../branch/branch.js?v=20261120a';
import { canReadIssue } from '../../core/domain/issue-visibility.js?v=20261120a';
import { generateId, randomHex } from '../../core/base/id.js?v=20261120a';
// 批次 47-M（2026-09-16）：**补上缺失的 showToast 导入**——本文件有 11 处 `showToast(...)`，
//   却从未 import 它，页面也没有任何地方把它挂到 window 上 ⇒ 真机跑到这些行时**一律抛
//   `ReferenceError: showToast is not defined`**。后果（正是支书实报的那类「非闭环」）：
//     · 校验失败那几处（「请我汇报」行内 / 我发起汇报详情 / 待处置详情两处 / 我提交反馈详情）——
//       **抛在 `return` 之前**，于是「点提交后既无提示、也没反应」，用户看到的是一个死按钮，
//       而病灶（缺必填）连一句话都没说；
//     · 成功那几处（汇报已发出 / 评论已添加 / 已确认收到 / 处置结果已提交 / 说明已提交）——
//       **写已经落库，提示却抛在写之后**，于是「事情办成了，但界面一声不吭」，用户会以为没生效而重复提交。
//   之所以长期没被发现：这五处校验点的「载体不在位」旧理由（「需先有议题并进入评论态」等）把它们
//   一直挂在 machine:false 白名单里，**真机从未跑到这些行**（见批 47-M 台账注释）。
import { showToast, todayLocal } from '../../core/base/utils.js?v=20261120a';
// 统一检索引擎（2026-09-14 批次 37）：本 tab 三区各接一个实例（关键词 + 引擎内置分页）

/** 解析人员 ID → 姓名（反馈系统统一走 PersonStore 唯一解析源） */

import { ISSUE_STORE_A } from './issues-store-a.js?v=20261120a';
import { ISSUE_STORE_B } from './issues-store-b.js?v=20261120a';
// 兼容既有 import 面（各页 / 服务 / 测试仍从本文件取这些符号）。
export * from './issues-helpers.js?v=20261120a';
export { IssueNotify } from './issues-notify.js?v=20261120a';

// S4 批次 684：方法按段分两片，入口合并（方法经 this 调用，行为不变）。
export const IssueStore = { ...ISSUE_STORE_A, ...ISSUE_STORE_B };

export function deriveIssueDisplayState(issue) {
  if (!issue) return { key: 'unknown', label: '未知', badgeClass: 'bg-gray-100 text-gray-600' };
  if (issue.status === 'closed') {
    return { key: 'closed', label: '已关闭', badgeClass: 'bg-gray-100 text-gray-600' };
  }
  // 工作汇报分支（kind='report'）
  if (issue.kind === 'report') {
    // 支书"了解进展"请求、成员尚未回应 → 待汇报
    if (issue.requestedBy && !issue.resultPending) {
      return { key: 'to-report', label: '待汇报', badgeClass: 'bg-blue-100 text-blue-700' };
    }
    // 成员已提交汇报内容，等待支书答复 → 待答复
    if (issue.resultPending) {
      return { key: 'pending-review', label: '待答复', badgeClass: 'bg-amber-100 text-[var(--status-warning-text)]' };
    }
    return { key: 'open', label: '进行中', badgeClass: 'bg-green-100 text-green-700' };
  }
  // 开放中分支（意见反馈）
  if (issue.resultPending) {
    return { key: 'pending-review', label: '待终审', badgeClass: 'bg-amber-100 text-[var(--status-warning-text)]' };
  }
  if (issue.assignee) {
    // 有指派人，且评论时间线中存在 kind='result' 但 resultPending 还未触发（理论上不会）— 简化为「处置中」
    const hasResult = (issue.comments || []).some(c => c.kind === 'result');
    if (hasResult) {
      return { key: 'pending-review', label: '待终审', badgeClass: 'bg-amber-100 text-[var(--status-warning-text)]' };
    }
    return { key: 'assigned', label: '已指派', badgeClass: 'bg-blue-100 text-blue-700' };
  }
  return { key: 'open', label: '开放中', badgeClass: 'bg-green-100 text-green-700' };
}

/** api 形态的服务端未读表缓存（`init()` 自 `GET /api/v1/issue-unread` 拉取；mock 形态恒为 undefined） */

export const ISSUE_DOMAINS = [
  { value: 'institution', label: '制度建设建议', suggest: '支委会（讨论制度修改）', replyHint: '下次支委会后' },
  { value: 'activity', label: '活动组织建议', suggest: '相关党小组组长', replyHint: '1周内' },
  { value: 'workflow', label: '工作流程建议', suggest: '相关条条委员', replyHint: '2周内' },
  { value: 'other', label: '其他建议', suggest: '支委会（研究）', replyHint: '1个月内' },
];

/** 领域值 → 中文名（未知值原样回显，不吞） */
export function issueDomainLabel(value) {
  const hit = ISSUE_DOMAINS.find((d) => d.value === value);
  return hit ? hit.label : (value || '');
}

/** 领域值 → 建议归口（母本「处理方式」列；未选 / 未知 → 空串＝无可给的建议） */
export function issueDomainSuggest(value) {
  const hit = ISSUE_DOMAINS.find((d) => d.value === value);
  return hit ? hit.suggest : '';
}

/** 领域值 → 反馈时间（母本「反馈时间」列；未选 / 未知 → 空串＝无可给的时限口径） */
export function issueDomainReplyHint(value) {
  const hit = ISSUE_DOMAINS.find((d) => d.value === value);
  return hit ? (hit.replyHint || '') : '';
}

