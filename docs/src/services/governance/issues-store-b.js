// role: [工程师]+[AI]
// services/governance/issues-store-b.js — IssueStore 方法片 b（S4 批次 684 切出）
import {
  _peekSubmitterToken, _stripStoredIdentity, _sanitizeIssue, _rawById, _readRevealTraces, _syncIssueToApi, _noteIssueChange, _currentPersonId, _writeBranchId, _visibleIssues, _currentRole, DRAFT_KEY, CACHE_KEY, MIGRATED_KEY, SUBMITTER_TOKEN_KEY, _sanitizeIssues,
} from './issues-helpers.js?v=20261120a';
import { IssueNotify } from './issues-notify.js?v=20261120a';
import { issueCache } from './issues-state.js?v=20261120a';
import { hashSubmitterToken } from '../../core/domain/constants.js?v=20261120a';
import { generateId } from '../../core/base/id.js?v=20261120a';
import { todayLocal } from '../../core/base/utils.js?v=20261120a';

export const ISSUE_STORE_B = {
  requestReport(targetPersonId, targetRole = null, note = '') {
    if (!targetPersonId) return null;
    const by = _currentPersonId();
    const now = todayLocal();
    const noteText = (note || '').trim();
    const issue = {
      id: generateId('report-req', '-'),
      number: this.nextNumber(),
      branchId: _writeBranchId(),
      title: noteText ? `了解进展：${noteText}` : '了解进展：请同步当前进度',
      body: noteText || '请同步当前进度',
      kind: 'report',
      reportCategory: 'progress',
      scope: 'report',
      types: ['request'],
      status: 'open',
      closedReason: null,
      closedAt: null,
      submittedBy: by,       // 支书发起
      requestedBy: by,       // 标记"了解进展"来源
      requestedAt: now,
      requestedNote: noteText,
      assignee: targetPersonId,
      assigneeRole: targetRole || null,
      dispatchHistory: [{ from: null, to: targetPersonId, by, at: now, note: noteText || '了解进展' }],
      comments: [],
      participants: [by, targetPersonId],
      commentCount: 0,
      reactions: { thumbsUp: [], thumbsDown: [], eyes: [], hooray: [] },
      mentions: [],
      references: [],
      resultPending: false,
    };
    issueCache.value = issueCache.value || [];
    issueCache.value.push(issue);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：请汇报请求 → 写版本 +1
    // 被请汇报人工作台「我的处置」角标 +1
    IssueNotify.markUnread(targetPersonId, issue.id);
    return issue;
  },

  /** 汇报人确认已收到答复 → 关闭闭环 */
  confirmReport(issueId) {
    const issue = _rawById(issueId);
    if (!issue) return null;
    if (!Array.isArray(issue.comments)) issue.comments = [];
    issue.comments.push({
      id: generateId('cmt', '-'),
      author: _currentPersonId(),
      authorRole: null,
      body: '已收到答复',
      createdAt: todayLocal(),
      kind: 'verdict',
      hidden: false, hiddenBy: null, hiddenReason: null, hiddenAt: null,
    });
    issue.status = 'closed';
    issue.closedReason = 'completed';
    issue.closedAt = todayLocal();
    issue.resultPending = false;
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：汇报闭环确认 → 写版本 +1
    return _sanitizeIssue(issue);
  },

  /** 我发起的汇报（全部状态；受众投影）；出口脱敏 */
  getMyReports(userId) {
    return _sanitizeIssues(_visibleIssues(issueCache.value || []).filter(i =>
      i.kind === 'report' && i.submittedBy === userId && !i.hidden && !i.mergedInto
    ));
  },

  /** 支书请我汇报、尚未提交的请求（受众投影）；出口脱敏 */
  getReportRequestsFor(userId) {
    return _sanitizeIssues(_visibleIssues(issueCache.value || []).filter(i =>
      i.kind === 'report' && i.requestedBy && i.assignee === userId &&
      i.status === 'open' && !i.hidden && !i.mergedInto
    ));
  },

  /** 支书待答复/待终审的汇报（开放中，含成员主动汇报与请求后的回应；受众投影）；出口脱敏 */
  getSecretaryPendingReports() {
    return _sanitizeIssues(_visibleIssues(issueCache.value || []).filter(i =>
      i.kind === 'report' && i.status === 'open' && !i.hidden && !i.mergedInto
    ));
  },

  /** 某人发起的全部汇报（受众投影）；出口脱敏 */
  getReportsBySubmitter(personId) {
    return _sanitizeIssues(_visibleIssues(issueCache.value || []).filter(i =>
      i.kind === 'report' && i.submittedBy === personId && !i.hidden && !i.mergedInto
    ));
  },

  /** 受众投影后的全部内部汇报（汇总面单一读口；含已关闭，供按工作组 / 党小组再分组）；出口脱敏 */
  getVisibleReports() {
    return _sanitizeIssues(_visibleIssues(issueCache.value || []).filter(i =>
      i.kind === 'report' && !i.hidden && !i.mergedInto
    ));
  },

  /** 支书隐藏反馈（不在公开列表显示） */
  hideIssue(issueId) {
    return this.editIssue(issueId, { hidden: true });
  },

  /** 支书取消隐藏 */
  unhideIssue(issueId) {
    return this.editIssue(issueId, { hidden: false });
  },

  /**
   * 支书合并反馈：将 sourceId 合并到 targetId
   * - source 标记 mergedInto=targetId 并隐藏
   * - target 评论时间线追加一条 merge 事件
   */
  mergeIssue(sourceId, targetId) {
    const source = _rawById(sourceId);
    const target = _rawById(targetId);
    if (!source || !target) return null;
    source.mergedInto = targetId;
    source.hidden = true;
    source.status = 'closed';
    source.closedReason = 'duplicate';
    source.closedAt = todayLocal();
    if (!Array.isArray(target.comments)) target.comments = [];
    target.comments.push({
      id: generateId('cmt-merge', '-'),
      author: _currentPersonId(),
      authorRole: _currentRole(),
      body: `合并自 #${source.number || source.id}：${source.title || ''}`,
      createdAt: todayLocal(),
      kind: 'verdict',
      hidden: false, hiddenBy: null, hiddenReason: null, hiddenAt: null,
    });
    target.commentCount = (target.commentCount || 0) + 1;
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：合并 → 写版本 +1
    _syncIssueToApi(source); // API 形态：处置写回服务端
    _syncIssueToApi(target);
    return { source: _sanitizeIssue(source), target: _sanitizeIssue(target) };
  },

  /** 被指派给某人的反馈（开放中；受众投影）；出口脱敏 */
  getAssignedTo(userId) {
    return _sanitizeIssues(_visibleIssues(issueCache.value || []).filter(i =>
      i.assignee === userId && i.status === 'open' && !i.hidden && !i.mergedInto
    ));
  },

  /** 被指派给某角色的反馈（开放中；受众投影）；出口脱敏 */
  getAssignedToRole(role) {
    return _visibleIssues(issueCache.value || []).filter(i =>
      i.assigneeRole === role && i.status === 'open' && !i.hidden && !i.mergedInto
    ).map(_sanitizeIssue);
  },

  /**
   * 我提交 / 参与的反馈（成员台「我的处置」用，2026-09-15 支书裁定「每个人都可以参与答复」）：
   * 满足任一即算「我的」——① 本人提交（`submittedBy===userId`）② 列在参与者（`participants`）中
   * ③ **本浏览器提交过**（`tokenHash` 与本地随机令牌的哈希相符）。不含工作汇报（`kind='report'`）。
   *
   * 第 ③ 条是 2026-09-17（支书裁定「加不可反查的本人标识」）新增的 —— 补的正是
   * **正式部署下本区恒空**这个用户可见缺口：api 形态把 `submittedBy`/`participants` 一律按对外匿名
   * 脱敏（`server/seed.js::seedIssues`），①② 因此在正式部署下**结构上认不出人**。
   * 而提交时客户端本就带了一个**随机令牌**（`SUBMITTER_TOKEN_KEY`，与 personId 无关），
   * 服务端只存它的哈希 `tokenHash`（本就随 `GET /api/v1/issues` 返回）⇒ 浏览器拿本地令牌
   * 自算哈希、自己比对即可「认出我提交过哪几条」，而 **tokenHash 本身推不出提交人**
   * （含支书、含拿到常规读出口数据的人）——自认需求得到满足，且不额外扩大真身可见面。
   * ⚠ 身份口径（D-824）：API 服务端把真身另存 `_realPersonId`，不经常规出口暴露，也不经 tokenHash 泄露；
   * 本机 mock 不留存真身。tokenHash 只判重/限频，「防刷线」与「身份留存线」互不影响。
   *
   * ⚠ 如实登记的边界：令牌在本浏览器本地（localStorage）⇒ **换设备 / 清除浏览器数据后无法回认**
   * （这是「不可反查」的必然代价：没有身份就没有跨设备的找回依据）。同浏览器内换登录账号亦然——
   * 本判据认的是「这台浏览器提交过」，不认「这个账号提交过」。
   *
   * 按 viewer 所属支部过滤（跨支部 issue 不可见）。**出口脱敏**（不含真身；自认只认 tokenHash）。
   */
  getMyIssues(userId) {
    if (!userId) return [];
    const myToken = _peekSubmitterToken();
    const myHash = myToken ? hashSubmitterToken(myToken) : null;
    return _sanitizeIssues(_visibleIssues(issueCache.value || []).filter(i =>
      i.kind !== 'report' && !i.hidden && !i.mergedInto &&
      (i.submittedBy === userId || (i.participants || []).includes(userId) ||
        (!!myHash && i.tokenHash === myHash))
    ));
  },

  /** 支书设置 milestone */
  setMilestone(id, milestoneId) {
    return this.editIssue(id, { milestone: milestoneId });
  },

  /** 导出为 JSON（供支书手动同步到 issues.json）；出口脱敏，不导出匿名身份字段。 */
  exportJSON() {
    return JSON.stringify({
      version: 1,
      updatedAt: todayLocal(),
      issues: _sanitizeIssues(issueCache.value || []),
    }, null, 2);
  },

  // ── 写链回写（**内部写链专用**，非读出口）─────────────────────────────────
  // 背景：常规读出口（getById/getAll/filter…）一律脱敏，
  //   故「取记录 → 就地改 → 回写缓存」这类既有写链（components/feedback/issue-detail.js 的评论口）必须
  //   ① 取**原始记录**（否则改动落在副本上，静默丢失）；② 回写缓存并让服务端 PATCH 保留其受保护字段。

  /** 写链专用：取原始记录（live 对象；API 缓存已脱敏，mock 缓存也不持久化真身）。展示/出口一律走 getById */
  getRawById(id) {
    return _rawById(id);
  },

  /**
   * 写链专用：把内存缓存（递归剔除身份字段）序列化回 localStorage 缓存键（与 CACHE_KEY 同键）。
   * @returns {boolean} 是否写成功（失败由调用方告警并登记，不得静默吞掉）
   */
  persistCacheFromWrite() {
    try {
      issueCache.value = _stripStoredIdentity(issueCache.value || []);
      localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value || []));
      return true;
    } catch { return false; }
  },

  // ── 受保护真实提交人：本轮不开放任何前端揭名出口 ───────────────────────

  /** 保留旧调用兼容，但不读取真身、不写揭名日志；服务端也会拒绝该端点。 */
  async getIssuesForPartyReview() {
    return { rows: [], traced: false, trace: null, forbidden: true };
  },

  /** 旧版前端留痕读取兼容；当前没有前端揭名操作会新增该类记录。 */
  getRevealTraces() {
    return _readRevealTraces();
  },

  // ── 旧数据迁移 ──

  /** 从 FeedbackStore 旧数据迁移 */
  migrateFromFeedbackStore() {
    if (localStorage.getItem(MIGRATED_KEY)) return 0;
    try {
      const raw = localStorage.getItem('gsm1921-feedback-submissions');
      if (!raw) { localStorage.setItem(MIGRATED_KEY, '1'); return 0; }
      const oldList = JSON.parse(raw);
      issueCache.value = issueCache.value || [];
      let added = 0;
      oldList.forEach((f, i) => {
        const newIssue = {
          id: f.id || ('issue-migrated-' + i),
          number: this.nextNumber(),
          branchId: _writeBranchId(), // 存量旧反馈无支部 → 按当前口径归部署默认支部
          title: f.painPointFile || f.scenarioName || '迁移的反馈 #' + (i + 1),
          body: [f.painPointDetail, f.proposedFix].filter(Boolean).join('\n\n'),
          scope: f.scope || 'scenario',
          types: ['bug'],
          status: f.status === 'done' ? 'closed' : 'open',
          closedReason: f.status === 'done' ? 'completed' : null,
          closedAt: f.status === 'done' ? f.submittedAt : null,
          submittedBy: f.submittedBy || '匿名',
          submittedAt: f.submittedAt || todayLocal(),
          assignee: null,
          milestone: null,
          reactions: { thumbsUp: [], thumbsDown: [], eyes: [], hooray: [] },
          mentions: [],
          references: [],
          comments: (f.comments || []).map((c, ci) => ({
            id: 'cmt-migrated-' + i + '-' + ci,
            author: c.author || '匿名',
            body: c.text || '',
            createdAt: c.date || f.submittedAt,
            hidden: false, hiddenBy: null, hiddenReason: null, hiddenAt: null,
          })),
          participants: [f.submittedBy, ...(f.comments || []).map(c => c.author)].filter(Boolean),
          commentCount: (f.comments || []).length,
        };
        issueCache.value.push(newIssue);
        added++;
      });
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value));
        localStorage.setItem(MIGRATED_KEY, '1');
        // 归一：迁移完成后清理旧键，避免历史提交数据残留污染（P2）
        localStorage.removeItem('gsm1921-feedback-submissions');
      } catch {}
      return added;
    } catch { return 0; }
  },

  /** 清除缓存（开发调试用） */
  clearCache() {
    issueCache.value = null;
    try {
      localStorage.removeItem(CACHE_KEY);
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
  },
};
