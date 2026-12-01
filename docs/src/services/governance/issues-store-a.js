// role: [工程师]+[AI]
// services/governance/issues-store-a.js — IssueStore 方法片 a（S4 批次 684 切出）
import {
  _isApiMode, _getSubmitterToken, _stripStoredIdentity, _hasBranchFeedbackAccess, _sanitizeIssue, _sanitizeDraft, _rawDrafts, _rawById, _syncIssueToApi, _noteIssueChange, _currentPersonId, _recomputeReactionView, _writeBranchId, _withinViewerBranch, _visibleIssues, _currentRole, _isDispositionRole, ISSUES_JSON_PATH, DRAFT_KEY, CACHE_KEY, CACHE_VERSION_KEY, CACHE_VERSION, _sanitizeIssues, REPORT_CATEGORIES,
} from './issues-helpers.js?v=20261120a';
import { IssueNotify } from './issues-notify.js?v=20261120a';
import { issueCache } from './issues-state.js?v=20261120a';
import { getAdapter, isDemoReadOnly, demoReadOnlyMessage } from '../../data/data-adapter.js?v=20261120a';
import { hashSubmitterToken, BRANCH_COMMISSION_ROLES } from '../../core/domain/constants.js?v=20261120a';
import { trackWrite } from '../../core/session/pending-writes.js?v=20261120a';
import { generateId } from '../../core/base/id.js?v=20261120a';
import { todayLocal } from '../../core/base/utils.js?v=20261120a';

export const ISSUE_STORE_A = {
  /**
   * 从权威源加载所有 issue（带 localStorage 缓存）
   * @returns {Promise<Array>} issues 列表
   */
  async loadAll() {
    // API 形态：以服务器为权威源（GET /api/v1/issues）；服务端出口已脱敏，真身只留在服务端受保护记录。
    if (_isApiMode()) {
      try {
        const rows = await getAdapter().issues.list();
        issueCache.value = Array.isArray(rows) ? rows : [];
        return _sanitizeIssues(issueCache.value);
      } catch (e) {
        console.warn('[IssueStore] API 形态加载反馈失败：', e);
        issueCache.value = [];
        // 2026-11-17 批次 553（`repair-field-mismatch-and-refresh-help` Task 7）：原实现吞错返回 []
        //   ⇒ 读面把「加载失败」显示成「暂无汇报」。现抛出可识别错误（name 前缀 + message 前缀），
        //   由读面区分「失败」与「确实没有」，显式给「加载失败，重试」。
        const err = new Error(`[IssueStore.loadAll] 意见反馈加载失败：${(e && e.message) ? e.message : String(e)}`);
        err.name = 'IssueLoadError';
        err.cause = e;
        throw err;
      }
    }
    // 加载意见域时顺手迁除旧草稿中的身份字段；浏览器本地存储不是受保护后台。
    _rawDrafts();
    // 优先从内存缓存读
    if (issueCache.value) return _sanitizeIssues(issueCache.value);
    // 缓存版本检查：版本不匹配则丢弃旧缓存，强制从 issues.json 重新加载
    try {
      const cachedVer = localStorage.getItem(CACHE_VERSION_KEY);
      if (cachedVer !== CACHE_VERSION) {
        localStorage.removeItem(CACHE_KEY);
        localStorage.setItem(CACHE_VERSION_KEY, CACHE_VERSION);
      }
    } catch {}
    // 其次从 localStorage 缓存读。mock 浏览器存储不具备服务端访问控制，读取时清理历史身份字段并回写。
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        issueCache.value = _stripStoredIdentity(parsed);
        if (JSON.stringify(issueCache.value) !== JSON.stringify(parsed)) {
          localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value));
        }
        return _sanitizeIssues(issueCache.value);
      }
    } catch {}
    // 最后从 issues.json 拉取
    try {
      const resp = await fetch(ISSUES_JSON_PATH);
      const data = await resp.json();
      issueCache.value = _stripStoredIdentity(data.issues || []);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
      return _sanitizeIssues(issueCache.value);
    } catch {
      issueCache.value = [];
      return [];
    }
  },

  /** 同步读取（需先调用 loadAll）——支部过滤 ＋ 受众投影（内部汇报 / 隐藏行不外泄）；出口脱敏 */
  getAll() {
    return _sanitizeIssues(_visibleIssues(issueCache.value || []));
  },

  /** 按 ID 获取（支部过滤 ＋ 受众投影：读不到的行按不存在处理）；出口脱敏 */
  getById(id) {
    return _sanitizeIssue(_visibleIssues(issueCache.value || []).find(i => i.id === id));
  },

  /** 按 number 获取（支部过滤 ＋ 受众投影）；出口脱敏 */
  getByNumber(num) {
    return _sanitizeIssue(_visibleIssues(issueCache.value || []).find(i => i.number === num));
  },

  /** 获取下一个可用 number（全库编号，不按支部过滤——支部间编号全局唯一） */
  nextNumber() {
    const list = issueCache.value || [];
    return list.reduce((max, i) => Math.max(max, i.number || 0), 0) + 1;
  },

  /** 过滤（支部过滤 ＋ 受众投影后再按维度筛选）；出口脱敏 */
  filter({ status, scope, type, milestone, keyword, kind } = {}) {
    let list = _visibleIssues(issueCache.value || []);
    if (status && status !== 'all') list = list.filter(i => i.status === status);
    if (scope && scope !== 'all') list = list.filter(i => i.scope === scope);
    if (type && type !== 'all') list = list.filter(i => (i.types || []).includes(type));
    if (milestone && milestone !== 'all') list = list.filter(i => i.milestone === milestone);
    // 批次 47-Q（2026-09-16，支书裁定「加过滤 + 种进同源」）：**按题种类过滤**。
    // 本域混装两类东西，语义判别字段就是 `kind`：
    //   · 匿名反馈（`docs/data/issues.json` 的 issue-001~004）——**无 `kind` 字段**（历史形态）；
    //   · 内部汇报（`kind: 'report'`，由「一键汇报 / 了解进展」生成）——**带名**（submittedBy/assignee 指向真人）。
    // 支部反馈入口**只显示前者**（内部汇报含真人归属与内部事项），故查询一律传 `kind: 'feedback'`
    // （`= 无 kind 或 kind!=='report'`）。入口须登录并由 `_withinViewerBranch` 按所属支部收口。
    if (kind) list = list.filter(i => (i.kind || 'feedback') === kind);
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(i =>
        (i.title || '').toLowerCase().includes(kw) ||
        (i.body || '').toLowerCase().includes(kw)
      );
    }
    return _sanitizeIssues(list);
  },

  /** 统计（支部过滤 ＋ 受众投影；`kind` 语义同 filter） */
  countByStatus({ kind } = {}) {
    let list = _visibleIssues(issueCache.value || []);
    if (kind) list = list.filter(i => (i.kind || 'feedback') === kind);
    return {
      total: list.length,
      open: list.filter(i => i.status === 'open').length,
      closed: list.filter(i => i.status === 'closed').length,
    };
  },

  // ── 草稿（localStorage）──

  /** 读取个人草稿；兼容清理旧浏览器草稿中的身份字段后再脱敏返回。 */
  getDrafts() {
    return _rawDrafts().map(_sanitizeDraft);
  },

  /**
   * 添加草稿（新建/评论/反应都先进草稿）
   * @param {Object} draft
   * @param {string} [authorOverride] 覆盖草稿作者（匿名提交时传「匿名」；身份不得落入浏览器草稿）
   */
  addDraft(draft, authorOverride) {
    // 2026-09-28 支书裁定「静态模式只保留侧边栏/about 等区别，所有数据都走服务器 API」：
    // 无 API 会话（mock 形态）= **只读演示**——反馈域是独立 localStorage 写链（不走 persist），
    // 故在此单独判。未登录访客可达的写口只有反馈提交一处，本判据即覆盖该面。
    if (isDemoReadOnly()) {
      throw Object.assign(new Error(demoReadOnlyMessage()), { type: 'DemoReadOnlyError' });
    }
    const list = _rawDrafts();
    const record = {
      draftId: generateId('dft', '-'),
      type: draft.type, // 'new-issue' | 'comment' | 'reaction'
      targetIssueId: draft.targetIssueId || null,
      payload: _stripStoredIdentity(draft.payload),
      author: authorOverride || _currentPersonId(),
      createdAt: todayLocal(),
      status: 'pending', // pending | approved | rejected
      reviewNote: null,
    };
    list.push(record);
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(list)); } catch {}
    return _sanitizeDraft(record);
  },

  /**
   * 提交意见反馈（匿名提交由服务端受保护记录留存身份；本机 mock 不留存）
   * 匿名：submittedBy='匿名' + anonymous:true；服务端从登录会话记录 `_realPersonId`，不采信客户端身份。
   * 实名：按现口径记真实 personId（展示层经 PersonStore 解析姓名）。
   * 防刷：客户端随机令牌 → 只落 tokenHash（API 形态由服务端哈希，mock 形态本地哈希），仅用于判重/限频。
   * @returns {Promise<Object>} API 形态返回落库记录（服务端已脱敏）；mock 形态返回新建草稿（出口亦已脱敏）
   */
  async submitIssue({ title, body, scope, types = [], domain = '', anonymous = true } = {}) {
    if (!_hasBranchFeedbackAccess()) throw new Error('意见反馈仅限登录的支部成员在本支部内使用');
    const now = todayLocal();
    const token = _getSubmitterToken();
    // 支部归属：登录账号的所属支部（服务端会再次核验）；不接受未登录或党委账号。
    const branchId = _writeBranchId();
    if (_isApiMode()) {
      const record = await getAdapter().issues.create({
        title, body, scope, types, domain,
        branchId,
        anonymous: !!anonymous,
        submitterToken: token, // 服务端仅存其哈希（tokenHash），不留原始 token
        submittedAt: now,
      });
      issueCache.value = issueCache.value || [];
      // 服务端已按其口径落真身（`_realPersonId`）并回传脱敏记录 ⇒ 本机缓存同样不含真身。
      issueCache.value.push(record);
      _noteIssueChange();
      return _sanitizeIssue(record);
    }
    return this.addDraft({
      type: 'new-issue',
      payload: {
        title, body, scope, types, domain,
        branchId,
        submittedBy: anonymous ? '匿名' : _currentPersonId(),
        anonymous: !!anonymous,
        // mock 没有受保护的服务端存储，不持久化匿名提交人的真实身份。
        tokenHash: hashSubmitterToken(token),
        submittedAt: now,
      },
    }, anonymous ? '匿名' : undefined);
  },

  /** 支书审核通过：合并到 issues.json（实际操作：本地更新+提示支书保存文件） */
  approveDraft(draftId) {
    // 审核是写链：读取已清理身份字段的本机草稿；mock 形态不把匿名身份并入本地 issue 记录。
    const drafts = _rawDrafts();
    const d = drafts.find(x => x.draftId === draftId);
    if (!d) return null;
    d.status = 'approved';
    d.reviewNote = 'approved by secretary';
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch {}

    // 应用到本地缓存（模拟"合并到 issues.json"）
    if (d.type === 'new-issue') {
      const issue = {
        ...d.payload,
        id: generateId('issue', '-'),
        number: this.nextNumber(),
        // 支部归属：草稿携带优先（提交时已按写入口径落 branchId）；存量草稿缺省按当前口径补（部署默认支部）
        branchId: d.payload.branchId || _writeBranchId(),
        status: 'open',
        closedReason: null,
        closedAt: null,
        submittedAt: todayLocal(),
        reactions: { thumbsUp: [], thumbsDown: [], eyes: [], hooray: [] },
        mentions: [],
        references: [],
        comments: [],
        // 匿名反馈不记录任何参与者（防止经 participants 反查提交人）
        participants: d.payload.anonymous ? [] : [d.author],
        commentCount: 0,
      };
      issueCache.value = issueCache.value || [];
      // R-24（2026-09-13）：API 形态必须**落服务端**——原实现只写本地缓存，
      // 随后 loadAll() 用服务端数据覆盖 → 表现为「点通过提示成功但列表仍 0 条」。
      // 服务端不接受自述身份/编号字段（落库白名单），只提交内容字段，由服务端生成 id/number/时间。
      if (_isApiMode()) {
        // R11 P0-03：必须登记进等待点，且失败向上传播 —— 调用方的成功提示据此改报失败。
        // 旧实现只 console.warn ⇒「点通过提示成功、服务端其实没写进去」。
        const write = getAdapter().issues.create({
          title: issue.title, body: issue.body, scope: issue.scope, types: issue.types,
          branchId: issue.branchId,
          anonymous: issue.anonymous !== false,
          submitterToken: (d.payload && d.payload.submitterToken) || undefined,
        }).then((row) => {
          if (row) issueCache.value = [row, ...(issueCache.value || []).filter(x => x.id !== issue.id)];
          _noteIssueChange();
        });
        trackWrite(write);
        return _sanitizeIssue(issue);
      }
      issueCache.value.push(issue);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
      return _sanitizeIssue(issue);
    }
    if (d.type === 'comment') {
      const issue = _rawById(d.targetIssueId);
      if (issue) {
        issue.comments.push({
          id: generateId('cmt', '-'),
          author: d.author,
          body: d.payload.body,
          createdAt: todayLocal(),
          hidden: false, hiddenBy: null, hiddenReason: null, hiddenAt: null,
        });
        if (!issue.participants.includes(d.author)) issue.participants.push(d.author);
        issue.commentCount = (issue.commentCount || 0) + 1;
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
      }
    }
    if (d.type === 'reaction') {
      const issue = _rawById(d.targetIssueId);
      if (issue) {
        const list = issue.reactions[d.payload.type] || [];
        if (!list.includes(d.author)) list.push(d.author);
        issue.reactions[d.payload.type] = list;
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
      }
    }
    _noteIssueChange(); // P2：草稿审核通过并入 issues → 写版本 +1
    return _sanitizeDraft(d);
  },

  /** 支书驳回 */
  rejectDraft(draftId, reason) {
    const drafts = _rawDrafts();
    const d = drafts.find(x => x.draftId === draftId);
    if (!d) return null;
    d.status = 'rejected';
    d.reviewNote = reason;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch {}
    return _sanitizeDraft(d);
  },

  // ── 意见处置（支委层；2026-09-21 批次 126 · D-550 由「支书专属」放开）：直接修改缓存，API 形态经 _syncIssueToApi 写回服务端 ──
  // 写链经 `_rawById` 取原始记录并就地更新；API 缓存本身已脱敏，服务端 PATCH 合并白名单字段时保留受保护身份。

  /** 改状态（意见处置） */
  changeStatus(id, status, closedReason = null) {
    const issue = _rawById(id);
    if (!issue) return null;
    issue.status = status;
    if (status === 'closed') {
      issue.closedReason = closedReason || 'completed';
      issue.closedAt = todayLocal();
    } else {
      issue.closedReason = null;
      issue.closedAt = null;
    }
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：状态变更（含关闭/重开）→ 写版本 +1
    _syncIssueToApi(issue); // API 形态：处置写回服务端（mock 形态 no-op）
    return _sanitizeIssue(issue);
  },

  /** 支书软隐藏评论 */
  hideComment(issueId, commentId, reason) {
    const issue = _rawById(issueId);
    if (!issue) return null;
    const c = (issue.comments || []).find(c => c.id === commentId);
    if (!c) return null;
    c.hidden = true;
    c.hiddenBy = _currentPersonId();
    c.hiddenReason = reason;
    c.hiddenAt = todayLocal();
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：评论隐藏 → 写版本 +1
    _syncIssueToApi(issue); // API 形态：处置写回服务端
    return _sanitizeIssue(issue);
  },

  /** 支书编辑 issue */
  editIssue(id, updates) {
    const issue = _rawById(id);
    if (!issue) return null;
    Object.assign(issue, updates);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：编辑（隐藏/指派/隐藏/备注等汇聚点）→ 写版本 +1
    _syncIssueToApi(issue); // API 形态：处置写回服务端
    return _sanitizeIssue(issue);
  },

  /** 支书设置 assignee（旧接口，保留兼容；新代码用 assignIssue） */
  setAssignee(id, personId) {
    return this.editIssue(id, { assignee: personId });
  },

  // ── 2026-07-30 新增：反馈分发与处置（spec §3.1） ──────────────

  /**
   * 支书指派反馈给某人
   * @param {string} issueId
   * @param {string} assigneeId   被指派人 personId（如 '2400012355'）
   * @param {string} assigneeRole 被指派人角色键（'org-commissioner' | 'leader' | 'secretary' | ...）
   * @param {string} note         指派备注（可选）
   * @returns {Object|null} 更新后的 issue
   */
  assignIssue(issueId, assigneeId, assigneeRole, note = '') {
    const issue = _rawById(issueId);
    if (!issue) return null;
    const prevAssignee = issue.assignee || null;
    const by = _currentPersonId();
    const at = todayLocal();
    issue.assignee = assigneeId;
    issue.assigneeRole = assigneeRole || null;
    // 指派历史时间线
    if (!Array.isArray(issue.dispatchHistory)) issue.dispatchHistory = [];
    issue.dispatchHistory.push({ from: prevAssignee, to: assigneeId, by, at, note });
    // 同时作为评论时间线的一条 kind='dispatch' 事件
    if (!Array.isArray(issue.comments)) issue.comments = [];
    issue.comments.push({
      id: generateId('cmt', '-'),
      author: by,
      authorRole: _currentRole(),
      body: note ? `指派给 ${assigneeRole || assigneeId}：${note}` : `指派给 ${assigneeRole || assigneeId}`,
      createdAt: at,
      kind: 'dispatch',
      hidden: false, hiddenBy: null, hiddenReason: null, hiddenAt: null,
    });
    issue.commentCount = (issue.commentCount || 0) + 1;
    if (!issue.participants.includes(by)) issue.participants.push(by);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：指派 → 写版本 +1
    _syncIssueToApi(issue); // API 形态：处置写回服务端
    // 触发通知：被指派人工作台「我的处置」Tab 角标 +1
    if (assigneeId && assigneeId !== by) {
      IssueNotify.markUnread(assigneeId, issueId);
    }
    return _sanitizeIssue(issue);
  },

  /**
   * 表态（赞同 / 反对 / 关注 / 庆祝）唯一写口：mock 形态落本域缓存；api 形态写服务端。
   * 组件不得直接改 issue 对象或写 localStorage（H32：UI 只经数据层）。
   * 2026-11-22 批次 596 · `D-906`：按人存、只本人可撤；服务端出口只回
   * `reactionCounts` / `myReactions`（不回传 personId 数组，匿名反馈不得反查表态人）。
   * 失败回滚乐观更新并抛可读错误（H32 兜底不造事实）。
   * @param {string} issueId
   * @param {'thumbsUp'|'thumbsDown'|'eyes'|'hooray'} key
   * @returns {Promise<object|null>} 更新后的 issue（已脱敏）
   */
  async toggleReaction(issueId, key) {
    const issue = _rawById(issueId);
    if (!issue || !key) return null;
    const me = _currentPersonId();
    const prevReactions = JSON.parse(JSON.stringify(issue.reactions || {}));
    const prevCounts = issue.reactionCounts ? { ...issue.reactionCounts } : null;
    const prevMine = Array.isArray(issue.myReactions) ? [...issue.myReactions] : null;
    if (!issue.reactions || typeof issue.reactions !== 'object') issue.reactions = {};
    const list = Array.isArray(issue.reactions[key]) ? issue.reactions[key] : [];
    const idx = list.indexOf(me);
    if (idx >= 0) list.splice(idx, 1); else list.push(me);
    issue.reactions[key] = list;
    _recomputeReactionView(issue, me);
    if (_isApiMode()) {
      try {
        const res = await getAdapter().issues.toggleReaction(issueId, key);
        if (res && res.reactionCounts && typeof res.reactionCounts === 'object') issue.reactionCounts = res.reactionCounts;
        if (res && Array.isArray(res.myReactions)) issue.myReactions = res.myReactions;
        // 服务端为权威：不回传 personId 数组，本地也不再保留（避免二次展示身份）
        delete issue.reactions;
      } catch (e) {
        issue.reactions = prevReactions;
        if (prevCounts) issue.reactionCounts = prevCounts; else delete issue.reactionCounts;
        if (prevMine) issue.myReactions = prevMine; else delete issue.myReactions;
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
        _noteIssueChange();
        const err = new Error(`[IssueStore.toggleReaction] 表态未保存：${(e && e.message) ? e.message : String(e)}`);
        err.name = 'IssueReactionError';
        err.cause = e;
        throw err;
      }
    }
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // 表态 → 写版本 +1（列表 / 详情同步刷新）
    return _sanitizeIssue(issue);
  },

  /**
   * 添加评论 / 批复 / 处置结果
   * @param {string} issueId
   * @param {string} author       personId
   * @param {string} authorRole   角色键
   * @param {string} body         正文
   * @param {string} kind         'comment' | 'verdict' | 'dispatch' | 'result'
   * @returns {Object|null} 更新后的 issue
   */
  addComment(issueId, author, authorRole, body, kind = 'comment') {
    const issue = _rawById(issueId);
    if (!issue) return null;
    if (!Array.isArray(issue.comments)) issue.comments = [];
    const at = todayLocal();
    issue.comments.push({
      id: generateId('cmt', '-'),
      author,
      authorRole: authorRole || null,
      body,
      createdAt: at,
      kind,
      hidden: false, hiddenBy: null, hiddenReason: null, hiddenAt: null,
    });
    issue.commentCount = (issue.commentCount || 0) + 1;
    if (!issue.participants.includes(author)) issue.participants.push(author);
    // 处置结果提交后，标记 issue 为「待终审」（resultPending=true），等待支书关闭
    if (kind === 'result') {
      issue.resultPending = true;
      issue.resultSubmittedAt = at;
      // 触发支书工作台「待终审」高亮
      IssueNotify.markSecretaryReviewPending(issueId);
    }
    // 对外匿名（2026-09-12 裁定；2026-09-17 改裁更正措辞）：取消对提交人的定向通知/回推——答复一律公开在意见列表，
    // 若按 submittedBy 定向推送会泄露匿名提交人身份（支书追问只能公开留言）。
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：评论/答复/处置结果 → 写版本 +1（支书收件箱时间线渲染守卫失效）
    // API 形态：处置侧（支委层）的评论/批复/正式答复写回服务端
    //（成员汇报评论 authorRole ∉ 支委层 → 不触发；与服务端 PATCH /issues 同源，单一源 BRANCH_COMMISSION_ROLES）
    if (_isDispositionRole(authorRole)) _syncIssueToApi(issue);
    return _sanitizeIssue(issue);
  },

  /**
   * 关闭反馈（意见处置）
   * @param {string} issueId
   * @param {string} reason  'completed' | 'duplicate' | 'wontfix' | 'not_planned'
   * @param {string} note    关闭备注（可选）
   */
  closeIssue(issueId, reason = 'completed', note = '') {
    const issue = _rawById(issueId);
    if (!issue) return null;
    issue.status = 'closed';
    issue.closedReason = reason;
    issue.closedAt = todayLocal();
    issue.resultPending = false;
    // 关闭后清除「待终审」未读标记
    IssueNotify.markSecretaryReviewRead(issueId);
    if (note) {
      // 关闭备注作为 verdict 评论记录
      this.addComment(issueId, _currentPersonId(), _currentRole(), `关闭反馈（${reason}）：${note}`, 'verdict');
    }
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：关闭 → 写版本 +1
    _syncIssueToApi(issue); // API 形态：处置写回服务端
    return _sanitizeIssue(issue);
  },

  /** 重新开放（意见处置） */
  reopenIssue(issueId) {
    const issue = _rawById(issueId);
    if (!issue) return null;
    issue.status = 'open';
    issue.closedReason = null;
    issue.closedAt = null;
    issue.resultPending = false;
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：重开 → 写版本 +1
    _syncIssueToApi(issue); // API 形态：处置写回服务端
    return _sanitizeIssue(issue);
  },

  // ── 2026-08-10 新增：工作汇报闭环（kind='report'） ────────────

  /**
   * 成员主动发起工作汇报（发往支书；三类：进度/卡点/请示）
   * @param {{ category: 'progress'|'blocked'|'ask', body: string,
   *           workgroupId?: string|null, sourceType?: 'activity'|'taskforce'|null,
   *           sourceId?: string|null, sourceName?: string|null }} params
   *   workgroupId 为**可选父键**：有上下文的汇报带上，个人汇报留空；服务端会按支部与工作组复核。
   * @returns {Object|null} 新建的汇报 issue
   */
  async submitReport({ category = 'progress', body = '', workgroupId = null, sourceType = null, sourceId = null, sourceName = '' } = {}) {
    if (!body.trim()) return null;
    const by = _currentPersonId();
    const now = todayLocal();
    // API 形态：汇报与反馈同走 `POST /issues`（服务端派生标题、校验父键归属并落库）。
    // 原实现只写本机缓存与 localStorage，刷新后 `loadAll()` 用服务端列表覆盖 ⇒ 汇报静默丢失。
    if (_isApiMode()) {
      try {
        const row = await getAdapter().issues.create({
          kind: 'report',
          reportCategory: category,
          body: body.trim(),
          ...(workgroupId ? { workgroupId } : {}),
        });
        if (!row || !row.id) return null;
        issueCache.value = [...(issueCache.value || []), row];
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
        _noteIssueChange(); // P2：发起汇报 → 写版本 +1（支书收件箱新条）
        IssueNotify.markSecretaryReviewPending(row.id);
        return _sanitizeIssue(row);
      } catch (err) {
        console.warn('[IssueStore] 汇报写入失败：', err);
        return null;
      }
    }
    const issue = {
      id: generateId('report', '-'),
      number: this.nextNumber(),
      branchId: _writeBranchId(),
      title: `【${REPORT_CATEGORIES[category] || '进度'}汇报】`,
      body: body.trim(),
      kind: 'report',
      reportCategory: category,
      scope: 'report',
      types: [category],
      status: 'open',
      closedReason: null,
      closedAt: null,
      submittedBy: by,
      submittedAt: now,
      assignee: null, // 未指派 → 默认发往支书待答复
      assigneeRole: null,
      workgroupId: workgroupId || null,
      sourceType: sourceType || null,
      sourceId: sourceId || null,
      sourceName: sourceName || '',
      dispatchHistory: [],
      comments: [],
      participants: [by],
      commentCount: 0,
      reactions: { thumbsUp: [], thumbsDown: [], eyes: [], hooray: [] },
      mentions: [],
      references: [],
      resultPending: false,
    };
    issueCache.value = issueCache.value || [];
    issueCache.value.push(issue);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(issueCache.value)); } catch {}
    _noteIssueChange(); // P2：发起汇报 → 写版本 +1（支书收件箱新条）
    // 支书"待答复"高亮（复用 secretary-review 未读通道）
    IssueNotify.markSecretaryReviewPending(issue.id);
    return issue;
  },

  /**
   * 支书"了解进展"：请某人就某事项汇报（温和请求，界面措辞不用"要求"）
   * @param {string} targetPersonId — 被请汇报人 personId
   * @param {string} targetRole      — 被请汇报人角色键
   * @param {string} note            — 请汇报事项（选填）
   * @returns {Object|null} 新建的请求 issue
   */
};
