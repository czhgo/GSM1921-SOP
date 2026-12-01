// role: [工程师]+[AI]
// services/governance/issues-notify.js — 反馈未读标记与通知编排（S4 批次 684 切出）
import {
  _isApiMode, UNREAD_KEY_PREFIX,
} from './issues-helpers.js?v=20261120a';
import { getAdapter } from '../../data/data-adapter.js?v=20261120a';
import { mockDB } from '../../core/domain/domain.js?v=20261120a';

export function _unreadServerRows() {
  return Array.isArray(mockDB.issueUnread) ? mockDB.issueUnread : null;
}

/** 读某人的未读 issueId 集合（api 形态取服务端缓存、mock 形态取本机键；顺序＝写入序） */
export function _readUnreadIds(assigneeId) {
  const rows = _unreadServerRows();
  if (rows) return rows.filter(r => r.assigneeId === assigneeId && r.unread === true).map(r => r.issueId);
  try { return JSON.parse(localStorage.getItem(UNREAD_KEY_PREFIX + assigneeId) || '[]'); } catch { return []; }
}

/** api 形态：把一次未读标记同步到服务端（fire-and-forget；本地已乐观记，下次 init 以服务端为准） */
export function _syncUnreadToServer(assigneeId, issueId, unread) {
  if (!_isApiMode()) return;
  try {
    const call = getAdapter().issueUnread.set({ assigneeId, issueId, unread: !!unread });
    if (call && typeof call.catch === 'function') {
      call.catch((e) => console.warn('[IssueNotify] api 形态未读标记落服务端失败（本地已记，下次 init 以服务端为准）：', e));
    }
  } catch (e) {
    console.warn('[IssueNotify] api 形态未读标记落服务端失败（本地已记，下次 init 以服务端为准）：', e);
  }
}

/** 写某人的未读标记（api 形态＝服务端缓存行 + 同发端点；mock 形态＝本机键原路径） */
export function _writeUnread(assigneeId, issueId, unread) {
  const rows = _unreadServerRows();
  if (rows) {
    const id = `${assigneeId}:${issueId}`;
    const idx = rows.findIndex(r => r.id === id);
    const next = { id, assigneeId, issueId, unread: !!unread, at: new Date().toISOString() };
    mockDB.issueUnread = idx >= 0
      ? [...rows.slice(0, idx), { ...rows[idx], ...next }, ...rows.slice(idx + 1)]
      : [...rows, next];
    _syncUnreadToServer(assigneeId, issueId, unread);
    return;
  }
  try {
    const key = UNREAD_KEY_PREFIX + assigneeId;
    const set = new Set(JSON.parse(localStorage.getItem(key) || '[]'));
    if (unread) set.add(issueId); else set.delete(issueId);
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {}
}


export const IssueNotify = {
  /** 标记某条指派为未读（被指派人维度） */
  markUnread(assigneeId, issueId) {
    _writeUnread(assigneeId, issueId, true);
  },
  /** 标记已读 */
  markRead(assigneeId, issueId) {
    _writeUnread(assigneeId, issueId, false);
  },
  /** 获取未读反馈 ID 列表 */
  getUnread(assigneeId) {
    return _readUnreadIds(assigneeId);
  },
  /** 获取未读数 */
  getUnreadCount(assigneeId) {
    return this.getUnread(assigneeId).length;
  },
  /** 标记某 issue 为「待终审」未读（支书维度） */
  markSecretaryReviewPending(issueId) {
    _writeUnread('secretary-review', issueId, true);
  },
  markSecretaryReviewRead(issueId) {
    _writeUnread('secretary-review', issueId, false);
  },
  getSecretaryReviewUnread() {
    return _readUnreadIds('secretary-review');
  },
};

// ════════════════════════════════════════════════════════════════
//  事项领域（第二档字段）· 单一源 —— 2026-09-21 批次 126（`SOP-B-32` 取甲档 · `D-550`）
//  四类照母本《常见工作场景快速指南》「意见建议类型」表（content/02_institution/sop/
//  常见工作场景快速指南.md:439-444）：制度建设建议 / 活动组织建议 / 工作流程建议 / 其他建议；
//  「建议归口」逐条照该表「处理方式」列（支委会讨论制度修改 / 支书转相关党小组组长处理 /
//  支书提交相关条条委员研究 / 支书提交支委会研究）。
//  ⚠ 本批只做「**给出建议归口**」（呈现给填写人 / 处置人），**不自动改派单**——是否指派、指派给谁，
//    仍由处置人在既有「指派」动作里决定（既有承载＝人工指派五类目标，未改）。
//  消费点：components/feedback/issue-form.js（表单第三档 + 实时提示）· components/feedback/issue-detail.js（详情元信息）·
//    entries/tabs/secretary/feedback-tab.js（支书台详情元信息）。勿在业务层另写第二份四类名单。
//  2026-09-22 批次 155：补母本该表第三列「**反馈时间**」（`replyHint`）——母本《常见工作场景快速
//    指南》「意见建议类型」表（`:439-444`）逐条＝下次支委会后 / 1周内 / 2周内 / 1个月内；系统此前
//    只有「建议归口」（＝该表「处理方式」列），**反馈时间无对应物**（欠拟合）。落点同 `suggest`：
//    本单一源出值、同 3 个展示点呈现（**只呈现母本写的时限口径，不改任何流转 / 不设催办门**）。
// ════════════════════════════════════════════════════════════════
