// role: [工程师]+[AI]
// data/adapters/api-adapter-resources-b.js — API 适配器资源分组（S4 批次 683 自 api-adapter.js 切出）
// 只声明资源方法；HTTP 底座在 api-adapter-helpers.js，入口 api-adapter.js 合并为 ApiAdapter。

import { _get, _post, _patch, _put, _delete, _request, recordRowVersions } from './api-adapter-helpers.js?v=20261120a';

export const RESOURCE_ADAPTERS_B = {
  appointments: {
    apply(data = {}) {
      const { branchId, ...body } = data;
      return _post(`/api/v1/branches/${encodeURIComponent(branchId)}/appointments`, body);
    },
  },

  branchCommissioners: {
    apply(data = {}) {
      const { branchId, ...body } = data;
      return _post(`/api/v1/branches/${encodeURIComponent(branchId)}/branch-commissioners`, body);
    },
  },

  // P2 党委后台（2026-09-02）：支书任期记录 API 通路
  appointmentRecords: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/appointmentRecords${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/appointmentRecords', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/appointmentRecords/${id}`, patch);
    },
  },

  // P3 党委后台（2026-09-02）：支部上报审批 API 通路（支部提交 / 党委批驳）
  reviewRequests: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/reviewRequests${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/reviewRequests', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/reviewRequests/${id}`, patch);
    },
  },

  // R-23（2026-09-13）：思想汇报（服务端建表 thought_reports 后随快照写穿同步；
  //   init() 拉取本资源填充 mockDB.thoughtReports，系统通知 authorize 据服务端表复算提交人）
  thoughtReports: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/thoughtReports${query ? '?' + query : ''}`);
    },
  },

  // 2026-09-14 批次 25：党小组一等实体（服务端 party_groups 表；写门 = 支书/副支书，
  //   服务端 RESOURCE_WRITE_GATE.partyGroups='secretary' 同源把关）
  partyGroups: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/partyGroups${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/partyGroups', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/partyGroups/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/partyGroups/${id}`);
    },
  },

  // 2026-09-14 批次 25：成员流动台账（服务端 member_flows 表；写门 = 组织委员 + 支书/副支书，
  //   服务端 RESOURCE_WRITE_GATE.memberFlows='member-flow' 同源把关）
  memberFlows: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/memberFlows${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/memberFlows', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/memberFlows/${id}`, patch);
    },
  },

  memberChangeRequests: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/member-change-requests${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/member-change-requests', data);
    },

    approve(id) {
      return _post(`/api/v1/member-change-requests/${id}/approve`);
    },

    confirm(id) {
      return _post(`/api/v1/member-change-requests/${id}/confirm`);
    },

    // Task 3（2026-10-26）：转移/取消标注（行级语义端点；白名单 status/cancelledAt/transferredOutAt）
    annotate(id, patch) {
      return _post(`/api/v1/member-change-requests/${id}/annotate`, patch || {});
    },
  },

  committeeBroadcasts: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/committeeBroadcasts${query ? '?' + query : ''}`);
    },
  },

  // 2026-09-01 线上支委会表态（与 server/routes/committee.js 同构）
  agendaVotes: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/agenda-votes${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/agenda-votes', data);
    },

    // Task 3（2026-10-26）：转移标注（行级语义端点；白名单仅 transferredOutAt）
    annotate(id, patch) {
      return _post(`/api/v1/agenda-votes/${id}/annotate`, patch || {});
    },
  },

  // 2026-11-11 支委提案（D-869；语义端点，不进快照）
  committeeProposals: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/committee/proposals${query ? '?' + query : ''}`);
    },
    get(id) {
      return _get(`/api/v1/committee/proposals/${encodeURIComponent(id)}`);
    },
    create(data) {
      return _post('/api/v1/committee/proposals', data);
    },
    update(id, data) {
      return _request(`/api/v1/committee/proposals/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
    events(id) {
      return _get(`/api/v1/committee/proposals/${encodeURIComponent(id)}/events`);
    },
  },

  // 工作组成员、授权、任务、产出与应到名单均走语义 API，不进入全量快照。
  workgroups: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/workgroups${query ? '?' + query : ''}`);
    },
    members: {
      list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return _get(`/api/v1/workgroup-members${query ? '?' + query : ''}`);
      },
      saveAll(id, data) { return _request(`/api/v1/workgroups/${encodeURIComponent(id)}/members`, { method: 'PUT', body: JSON.stringify(data) }); },
      add(id, data) { return _post(`/api/v1/workgroups/${encodeURIComponent(id)}/members`, data); },
      remove(id, personId) { return _delete(`/api/v1/workgroups/${encodeURIComponent(id)}/members/${encodeURIComponent(personId)}`); },
    },
    // 2026-10-21 批次 499：跨组招募协调标记（组织委员不因此获得活动写权）
    coordinate(id, data) { return _post(`/api/v1/workgroups/${encodeURIComponent(id)}/coordinate`, data || {}); },
    grants: {
      list(id) { return _get(`/api/v1/workgroups/${encodeURIComponent(id)}/grants`); },
      listMine() { return _get('/api/v1/workgroup-grants'); },
      create(id, data) { return _post(`/api/v1/workgroups/${encodeURIComponent(id)}/grants`, data); },
      revoke(id, grantId) { return _post(`/api/v1/workgroups/${encodeURIComponent(id)}/grants/${encodeURIComponent(grantId)}/revoke`); },
    },
    tasks: {
      list(id) { return _get(`/api/v1/workgroups/${encodeURIComponent(id)}/tasks`); },
      create(id, data) { return _post(`/api/v1/workgroups/${encodeURIComponent(id)}/tasks`, data); },
      update(id, taskId, patch) { return _patch(`/api/v1/workgroups/${encodeURIComponent(id)}/tasks/${encodeURIComponent(taskId)}`, patch); },
    },
    outputs: {
      list(id) { return _get(`/api/v1/workgroups/${encodeURIComponent(id)}/outputs`); },
      create(id, data) { return _post(`/api/v1/workgroups/${encodeURIComponent(id)}/outputs`, data); },
    },
  },

  attendanceRosters: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/attendance-rosters${query ? '?' + query : ''}`);
    },
    get(activityId) { return _get(`/api/v1/activities/${encodeURIComponent(activityId)}/expected-roster`); },
    freeze(activityId, personIds) {
      return _request(`/api/v1/activities/${encodeURIComponent(activityId)}/expected-roster`, {
        method: 'PUT', body: JSON.stringify({ personIds, frozen: true }),
      });
    },
  },

  // 待办「实时派生组」服务端只读端点（批次 532 · B-500-7 最小 Plan B）：
  //   服务端实现 = `server/routes/todo-groups.js`；只读 GET，读权限门与 `GET /todos` 同口径
  //   （本人 / 本角色；跨人 / 跨角色一律 403）。
  //   兼容期：客户端仍在本地派生同样的组（`components/record/todo-tab-shell.js`），
  //   本口失败 / mock 数据源 / 返回空 ⇒ 回落客户端派生（可见结果不变）。
  todoGroups: {
    get({ role, personId } = {}) {
      const params = new URLSearchParams();
      if (role) params.set('role', role);
      if (personId) params.set('personId', personId);
      const query = params.toString();
      return _get(`/api/v1/todo-groups${query ? '?' + query : ''}`);
    },
  },

  // 2026-11-17 批次 562（Task 10）：跨组「应到 / 实到」只读汇总。
  //   服务端实现 = `server/routes/resources/semantic-routes.js`（GET /api/v1/group-attendance-summary）；
  //   口径单一源 = `core/domain/roster-eligibility.js`；前端不再逐组现算（`H32` 计数只在服务端算）。
  groupAttendanceSummary: {
    get() { return _get('/api/v1/group-attendance-summary'); },
  },

  // 2026-11-15 六维补齐 T3：党委台「支部管理」页的运维健康读数（只读 GET，无写门）。
  //   服务端实现 = `server/routes/health.js`；页面只经本门面取数（`CLAUDE.md H32`：不直连 fetch）。
  //   `deep()` 在任一项检查失败时返回 503 —— `_request` 会抛错并带 `.body`，调用方按 body 展示降级原因。
  opsHealth: {
    shallow() {
      return _get('/api/v1/health');
    },
    deep() {
      return _get('/api/v1/health/deep');
    },
    metrics() {
      return _get('/api/v1/health/metrics');
    },
  },

  // 2026-11-15 六维补齐 T14：党委台「进入某支部」只读查看（留痕 ＋ 一键退出）。
  //   服务端实现 = `server/routes/resources/semantic-routes.js`（POST / PATCH）；
  //   只读强制在服务端 `server/branch-view.js::createBranchViewGuard`，本组只做门面（H32）。
  //   `context()` 读 `GET /bootstrap` 的 `viewContext`（与后端同形投影；无进入记录 ⇒ null）。
  branchVisits: {
    async context() {
      const payload = await _get('/api/v1/bootstrap');
      return (payload && typeof payload === 'object' && payload.viewContext) || null;
    },
    enter(branchId) {
      return _post('/api/v1/committee/branch-visits', { branchId: String(branchId) });
    },
    exit(id) {
      return _patch(`/api/v1/committee/branch-visits/${encodeURIComponent(String(id))}`, {});
    },
  },

  // ════════════════════════════════════════════════════════════════
  //  2026-09-23 批次 163（T1）：三域补服务端对源 —— 语义端点组
  // ════════════════════════════════════════════════════════════════
  // 体例同 agendaVotes：**语义端点域、故意不进快照 payload**（写口走这些端点，防抖快照会以陈旧缓存覆盖），
  //   `init()` 逐域 `list()` 拉取填充 mockDB 缓存（供服务层同步读），写在 api 形态经这些方法落服务端。
  // 服务端实现 = `server/routes/resources.js` 末「语义端点：三委数据交接 / 成员变更确认队列 / 批次里程碑」段；
  //   表 = `server/db.js::SEMANTIC_TABLES`。
  handoffs: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/handoffs${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/handoffs', data);
    },

    confirm(id) {
      return _post(`/api/v1/handoffs/${id}/confirm`);
    },
  },

  memberConfirmations: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/member-confirmations${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/member-confirmations', data);
    },

    decide(id, body) {
      return _post(`/api/v1/member-confirmations/${id}/decide`, body || {});
    },
  },

  // 批次里程碑：只读（内容单一源 = docs/data/milestones.json，服务端由 seed.js 播种）
  milestones: {
    list() {
      return _get('/api/v1/milestones');
    },
  },

  // ════════════════════════════════════════════════════════════════
  //  2026-09-24 批次 169：四处「只有本机一份」的收口 —— 语义端点组
  // ════════════════════════════════════════════════════════════════
  // 体例同 handoffs / memberConfirmations：**语义端点域、故意不进快照 payload**，
  //   `init()` 逐域 `list()` 拉取填充 mockDB 缓存（供服务层同步读），写在 api 形态经这些方法落服务端。
  // 服务端实现 = `server/routes/resources.js` 末「语义端点：申诉队列 / 反馈未读标记 / 授权审计留痕」段；
  //   表 = `server/db.js::SEMANTIC_TABLES`。
  // 出勤申诉队列（services/activity/attendance.js；提交＝本人、处置＝支委层＋组长）
  attendanceAppeals: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/attendance-appeals${query ? '?' + query : ''}`);
    },
    create(data) {
      return _post('/api/v1/attendance-appeals', data);
    },
    patch(id, body) {
      return _patch(`/api/v1/attendance-appeals/${id}`, body || {});
    },
  },

  // 考察申诉队列（services/activity/inspection.js；同出勤申诉口径）
  inspectionAppeals: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/inspection-appeals${query ? '?' + query : ''}`);
    },
    create(data) {
      return _post('/api/v1/inspection-appeals', data);
    },
    patch(id, body) {
      return _patch(`/api/v1/inspection-appeals/${id}`, body || {});
    },
  },

  // 意见反馈「逐人未读标记」（services/governance/issues.js::IssueNotify；读态＝被指派人本人 / 支书「待终审」位）
  issueUnread: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/issue-unread${query ? '?' + query : ''}`);
    },
    set(body) {
      return _post('/api/v1/issue-unread', body || {});
    },
  },

  // 授权审计留痕（services/core/auth.js；只增不改的治理档案）
  authAudit: {
    list() {
      return _get('/api/v1/auth-audit');
    },
    create(data) {
      const body = { ...(data || {}) };
      const branchId = body.branchId;
      delete body.branchId;
      const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      return _post(`/api/v1/auth-audit${query}`, body);
    },
  },
};
