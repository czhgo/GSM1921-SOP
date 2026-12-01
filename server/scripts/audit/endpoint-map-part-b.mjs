// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  端点映射数据片（S4 批次 680 自 endpoint-map.mjs 切出）
//  · 口径与维护规则见入口 endpoint-map.mjs 头部；本文件只放数据与 read/write 小工具。
// ════════════════════════════════════════════════════════════════

// 数据片 B：纪检台 / 组长台 / 成员台 / 党委台
import { read, write, SRC } from './endpoint-map-base.mjs';

export const ENDPOINT_MAP_B = {
  // ── 纪检台（6）─────────────────────────────────────────────────
  'disc.today': {
    source: SRC.discToday,
    read: read('users', 'todos', 'notices', 'activities', 'attendances', 'inspections',
      'activityReviews', 'issues', 'handoffs', 'milestones'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('PATCH', '/api/v1/attendances/:id', 'requireAuth', 'attendance-confirm'),
      write('PATCH', '/api/v1/inspections/:id', 'inspection', 'inspection-confirm'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/attendance-appeals', 'requireAuth', 'attendance-appeal', { selfService: true }),
      write('POST', '/api/v1/inspection-appeals', 'requireAuth', 'inspection-appeal', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '「要办」按动作分组的待办派生视图（数据源 todos 由 D1 覆盖），无单一集合计数',
  },
  'disc.todo': {
    source: SRC.discTodo,
    read: read('todos', 'handoffs', 'activities', 'inspections', 'attendances', 'users', 'issues', 'memberConfirmations'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/handoffs', 'requireAuth', 'handoff-create'),
      write('POST', '/api/v1/handoffs/:id/confirm', 'requireAuth', 'handoff-confirm'),
      write('PATCH', '/api/v1/attendances/:id', 'requireAuth', 'attendance-confirm'),
      write('PATCH', '/api/v1/inspections/:id', 'inspection', 'inspection-confirm'),
      write('POST', '/api/v1/member-confirmations/:id/decide', 'SECRETARY_AND_DEPUTY_ROLE_SET', 'member-confirm-decide'),
    ],
    destructive: [],
    count: [],
    countSkip: '统计为待办派生（逾期 / 今日 / 本周），无单一集合计数',
  },
  'disc.overview': {
    source: SRC.discOverview,
    read: read('activities', 'attendances', 'tasks', 'todos', 'notices', 'reviewRequests',
      'periodicArchives', 'archiveRecords', 'users', 'issues', 'inspections'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('PATCH', '/api/v1/attendances/:id', 'requireAuth', 'attendance-confirm'),
      write('PATCH', '/api/v1/inspections/:id', 'inspection', 'inspection-confirm'),
      write('POST', '/api/v1/issues', 'requireAuth', 'issue-submit', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '汇总页混合多集合指标（复合视图），无单一集合计数',
  },
  'disc.attendance': {
    source: SRC.discAttendance,
    read: read('activities', 'attendances', 'signups', 'makeupTasks', 'taskforces', 'users',
      'partyGroups', 'handoffs', 'notices', 'attendanceAppeals', 'issueUnread'),
    write: [
      write('POST', '/api/v1/attendances', 'requireAuth', 'attendance-create'),
      write('PATCH', '/api/v1/attendances/:id', 'requireAuth', 'attendance-update'),
      write('POST', '/api/v1/makeupTasks', 'committee-only', 'makeup-task-create'),
      write('PATCH', '/api/v1/signups/:id', 'requireAuth', 'signup-review'),
      write('PATCH', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-update'),
      // 2026-11-02 修正：本页确认考勤后的通知走 `addSystem('attendance-confirmed', …)`
      // （docs/src/entries/tabs/disc/attendance-tab.js:711）⇒ 写口是 system-notices，不是 `/notices`。
      write('POST', '/api/v1/system-notices', 'attendance-confirmed', 'attendance-confirmed-notice'),
      write('PATCH', '/api/v1/attendance-appeals/:id', 'requireRole', 'attendance-appeal-dispose'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/handoffs', 'requireAuth', 'handoff-create'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
    ],
    destructive: [],
    count: [],
    countSkip: '考勤明细按当前活动筛选，无单一集合计数',
  },
  'disc.review': {
    source: SRC.discReview,
    read: read('activityReviews', 'taskforceReviews', 'activities', 'notices', 'users', 'todos', 'partyGroups'),
    write: [
      write('POST', '/api/v1/activityReviews', 'committee-or-organizer', 'activity-review-create'),
      write('PATCH', '/api/v1/activityReviews/:id', 'committee-or-organizer', 'activity-review-update'),
      write('POST', '/api/v1/taskforceReviews', 'committee-or-organizer', 'taskforce-review-create'),
      write('PATCH', '/api/v1/taskforceReviews/:id', 'committee-or-organizer', 'taskforce-review-update'),
      write('PATCH', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-update'),
      // 2026-11-02 修正：本页「超期/重提提醒」走 `_notifyReviewOrganizer` → `addSystem(kind, …)`
      // （docs/src/entries/tabs/disc/review-tab.js:45/426/530，kind=review-overdue-reminder /
      // review-resubmit-reminder）⇒ 写口是 system-notices，不是 `/notices`。
      write('POST', '/api/v1/system-notices', 'review-overdue-reminder', 'review-overdue-reminder'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
    ],
    destructive: [],
    count: [
      // 2026-11-23 批次 605（B-605-1）：实测 UI 13 = activityReviews 11 ＋ taskforceReviews 2 ——
      //   本列表是**两类复盘合并视图**，不对应单一集合长度，故不登记行计数（改为 countSkip）。
    ],
    countSkip: '活动复盘监督列表是 activityReviews ＋ taskforceReviews 的合并视图（实测 13 = 11 ＋ 2），无单一集合计数',
  },
  'disc.inspection': {
    source: SRC.discInspection,
    read: read('inspections', 'inspectionAppeals', 'activities', 'users', 'handoffs',
      'workgroupMembers', 'workgroups', 'partyGroups'),
    write: [
      write('POST', '/api/v1/inspections', 'inspection', 'inspection-create'),
      write('PATCH', '/api/v1/inspections/:id', 'inspection', 'inspection-confirm'),
      write('DELETE', '/api/v1/inspections/:id', 'inspection', 'inspection-delete'),
      write('PATCH', '/api/v1/inspection-appeals/:id', 'requireRole', 'inspection-appeal-dispose'),
      write('POST', '/api/v1/handoffs', 'requireAuth', 'handoff-create'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
    ],
    destructive: [
      { flow: 'inspection-delete', reason: '删除考察记录不可逆；审计只验证写门与确认/打回，不删存量' },
    ],
    count: [],
    countSkip: '考察监督按人聚合（长表另含考察记录），无单一集合计数',
  },

  // ── 组长台（6）─────────────────────────────────────────────────
  'leader.today': {
    source: SRC.leaderToday,
    read: read('users', 'todos', 'notices', 'activities', 'attendances', 'inspections',
      'issues', 'partyGroups', 'milestones'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/attendance-appeals', 'requireAuth', 'attendance-appeal', { selfService: true }),
      write('POST', '/api/v1/inspection-appeals', 'requireAuth', 'inspection-appeal', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '「要办」按动作分组的待办派生视图（数据源 todos 由 D1 覆盖），无单一集合计数',
  },
  'leader.todo': {
    source: SRC.leaderTodo,
    read: read('todos', 'handoffs', 'activities', 'inspections', 'attendances', 'users', 'issues'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/handoffs/:id/confirm', 'requireAuth', 'handoff-confirm'),
      write('PATCH', '/api/v1/attendances/:id', 'requireAuth', 'attendance-confirm'),
    ],
    destructive: [],
    count: [],
    countSkip: '统计为待办派生（逾期 / 今日 / 本周），无单一集合计数',
  },
  'leader.overview': {
    source: SRC.leaderOverview,
    read: read('activities', 'attendances', 'tasks', 'todos', 'notices', 'users', 'issues', 'partyGroups'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('PATCH', '/api/v1/attendances/:id', 'requireAuth', 'attendance-confirm'),
    ],
    destructive: [],
    count: [],
    countSkip: '汇总页混合多集合指标（复合视图），无单一集合计数',
  },
  'leader.write': {
    source: SRC.leaderWrite,
    read: read('activities', 'partyGroups', 'users', 'todos', 'branches', 'branchDocs', 'notices'),
    write: [
      write('POST', '/api/v1/activities', 'ACTIVITY_WRITE_ROLES', 'activity-create'),
      write('PATCH', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-update'),
      write('DELETE', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-delete', { destructive: true, reason: '活动删除会级联；审计只做创建→更新→回滚，不真删' }),
      write('POST', '/api/v1/activities/:id/brand', 'requireAuth', 'activity-brand'),
      write('POST', '/api/v1/notices', 'notice-publish', 'notice-publish'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
    ],
    destructive: [
      { flow: 'activity-delete', reason: '活动删除会级联；审计只做创建→更新→回滚，不真删' },
    ],
    count: [{ ui: '#leader-activity-readonly-list .lf-count', countSelector: '#leader-activity-readonly-list .lf-count', collection: 'activities', mode: 'total', filter: "row.direction === 'top-down'" }],
  },
  'leader.attendance': {
    source: SRC.leaderAttendance,
    read: read('activities', 'attendances', 'signups', 'users', 'partyGroups', 'taskforces',
      'makeupTasks', 'attendanceAppeals', 'issueUnread'),
    write: [
      write('POST', '/api/v1/attendances', 'requireAuth', 'attendance-create'),
      write('PATCH', '/api/v1/attendances/:id', 'requireAuth', 'attendance-update'),
      write('PATCH', '/api/v1/signups/:id', 'requireAuth', 'signup-review'),
      write('PATCH', '/api/v1/attendance-appeals/:id', 'requireRole', 'attendance-appeal-dispose'),
      write('POST', '/api/v1/makeupTasks', 'committee-only', 'makeup-task-create'),
      write('POST', '/api/v1/tasks', 'task-row', 'task-create'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '考勤明细为组内按活动筛选的派生视图，无单一集合计数',
  },
  'leader.members': {
    source: SRC.leaderMembers,
    read: read('users', 'todos', 'issues', 'activities', 'attendances', 'inspections',
      'partyGroups', 'activityReviews', 'issueUnread'),
    write: [
      write('POST', '/api/v1/issues', 'requireAuth', 'issue-request-report', { selfService: true }),
      write('PATCH', '/api/v1/issues/:id', 'requireRole', 'issue-dispose'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/inspections', 'inspection', 'inspection-create'),
    ],
    destructive: [],
    count: [],
    countSkip: '组员进度 / 卡点为按党小组派生的子集（需运行时组名），无静态可判的单一集合计数',
  },

  // ── 成员台（7）─────────────────────────────────────────────────
  'visitor.today': {
    source: SRC.visitorToday,
    read: read('users', 'todos', 'notices', 'activities', 'attendances', 'inspections',
      'issues', 'milestones', 'partyGroups'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/attendance-appeals', 'requireAuth', 'attendance-appeal', { selfService: true }),
      write('POST', '/api/v1/inspection-appeals', 'requireAuth', 'inspection-appeal', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '「要办」按动作分组的待办派生视图（数据源 todos 由 D1 覆盖），无单一集合计数',
  },
  'visitor.todo': {
    source: SRC.visitorTodo,
    read: read('todos', 'handoffs', 'activities', 'attendances', 'inspections', 'users', 'issues'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/handoffs/:id/confirm', 'requireAuth', 'handoff-confirm'),
      write('POST', '/api/v1/attendance-appeals', 'requireAuth', 'attendance-appeal', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '统计为待办派生（逾期 / 今日 / 本周），无单一集合计数',
  },
  'visitor.overview': {
    source: SRC.visitorOverview,
    read: read('activities', 'attendances', 'todos', 'notices', 'users', 'issues', 'tasks'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '汇总页混合多集合指标（复合视图），无单一集合计数',
  },
  'visitor.activities': {
    source: SRC.visitorActivities,
    read: read('activities', 'signups', 'users', 'todos', 'notices', 'partyGroups'),
    write: [
      write('POST', '/api/v1/signups', 'requireAuth', 'signup-create', { selfService: true }),
      write('PATCH', '/api/v1/signups/:id', 'requireAuth', 'signup-withdraw', { selfService: true }),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
    ],
    destructive: [],
    count: [],
    countSkip: '活动列表为成员可见范围派生（按权限过滤），无单一集合计数',
  },
  'visitor.projects': {
    source: SRC.visitorProjects,
    read: read('activities', 'taskforces', 'workgroups', 'workgroupMembers', 'tasks', 'todos', 'users', 'partyGroups'),
    write: [
      write('PATCH', '/api/v1/tasks/:id', 'task-row', 'project-task-complete', { selfService: true }),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/signups', 'requireAuth', 'signup-create', { selfService: true }),
      write('PATCH', '/api/v1/signups/:id', 'requireAuth', 'signup-withdraw', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '专班列表为成员参与范围派生，无单一集合计数',
  },
  'visitor.attendance': {
    source: SRC.visitorAttendance,
    read: read('activities', 'attendances', 'signups', 'makeupTasks', 'attendanceAppeals', 'users', 'tasks'),
    write: [
      write('POST', '/api/v1/attendance-appeals', 'requireAuth', 'attendance-appeal', { selfService: true }),
      write('POST', '/api/v1/handoffs', 'requireAuth', 'handoff-create'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '个人考勤按当前人筛选，无单一集合计数',
  },
  'visitor.growth': {
    source: SRC.visitorGrowth,
    read: read('inspections', 'attendances', 'thoughtReports', 'activityReviews', 'users',
      'tasks', 'inspectionAppeals'),
    write: [
      write('POST', '/api/v1/thoughtReports', 'thought-report', 'thought-report-submit', { selfService: true }),
      write('PATCH', '/api/v1/thoughtReports/:id', 'thought-report', 'thought-report-update', { selfService: true }),
      write('POST', '/api/v1/inspection-appeals', 'requireAuth', 'inspection-appeal', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '个人成长档案为多集合拼接，无单一集合计数',
  },

  // ── 党委台（4）────────────────────────────────────────────────
  'party-committee.dispatch': {
    source: SRC.partyDispatch,
    read: read('reviewRequests', 'branches', 'users', 'appointmentRecords', 'notices', 'issues',
      'memberChangeRequests', 'authAudit', 'snapshotVersions'),
    write: [
      write('PATCH', '/api/v1/reviewRequests/:id', 'party-staff', 'review-request-decide'),
      write('POST', '/api/v1/branches', 'party-staff', 'branch-create'),
      write('PATCH', '/api/v1/branches/:id/config', 'party-staff', 'branch-config-update'),
      write('PATCH', '/api/v1/branches/:id/config/rollback', 'party-staff', 'branch-config-rollback'),
      write('POST', '/api/v1/branches/:id/appointments', 'PARTY_STAFF_ROLE', 'branch-secretary-appoint'),
      // 2026-11-02 修正：本页「下发通知」实际走 `NoticeStore.addSystem('committee-dispatch', …)`
      // （docs/src/entries/tabs/party-committee/dispatch-tab.js:154）⇒ 写口是 system-notices 的
      // `committee-dispatch` kind（server/system-notice-kinds.js:454），不是通用 `/notices`
      // （后者只含支书/副支书/组织/宣传，党委角色必然 403）。此处按真实端点归位。
      write('POST', '/api/v1/system-notices', 'committee-dispatch', 'committee-dispatch'),
      write('POST', '/api/v1/report/trigger', 'party-staff', 'report-trigger'),
      write('POST', '/api/v1/auth-audit', 'requireAuth', 'auth-audit-create'),
    ],
    destructive: [],
    count: [],
    countSkip: '下发事项为跨支部派生视图，无单一集合计数',
  },
  // 2026-11-08 批次 536（spec Task 8）：院级内容＝党委活动 + 院级资料两个子视图。
  // 读口 / 写口与 api-adapter.js::committeeContent 一一对应；写门均为 requireRole(PARTY_STAFF_ROLE)，
  // 文件本体走既有 POST /api/v1/uploads（requireCommissioner）。
  'party-committee.gov-content': {
    source: SRC.partyContent,
    read: read('committeeActivities', 'committeeDocuments', 'branches'),
    write: [
      write('POST', '/api/v1/committee/activities', 'PARTY_STAFF_ROLE', 'committee-activity-create'),
      write('PATCH', '/api/v1/committee/activities/:id', 'PARTY_STAFF_ROLE', 'committee-activity-update'),
      write('POST', '/api/v1/committee/activities/:id/cancel', 'PARTY_STAFF_ROLE', 'committee-activity-cancel'),
      write('POST', '/api/v1/committee/activities/:id/archive', 'PARTY_STAFF_ROLE', 'committee-activity-archive'),
      write('PATCH', '/api/v1/committee/activities/:id/publication', 'PARTY_STAFF_ROLE', 'committee-activity-publication'),
      write('POST', '/api/v1/committee/activities/:id/dispatch', 'PARTY_STAFF_ROLE', 'committee-activity-dispatch'),
      write('POST', '/api/v1/committee/documents', 'PARTY_STAFF_ROLE', 'committee-document-create'),
      write('PATCH', '/api/v1/committee/documents/:id', 'PARTY_STAFF_ROLE', 'committee-document-update'),
      write('POST', '/api/v1/committee/documents/:id/withdraw', 'PARTY_STAFF_ROLE', 'committee-document-withdraw'),
      write('POST', '/api/v1/uploads', 'requireCommissioner', 'file-upload'),
    ],
    destructive: [],
    count: [{ ui: '[data-activity-row]', anchor: '#pc-content-activity-list', mode: 'rows', collection: 'committeeActivities', endpoint: 'GET /api/v1/committee/activities' }],
  },
  'party-committee.review': {
    source: SRC.partyReview,
    read: read('reviewRequests', 'branches', 'users', 'appointmentRecords', 'issues', 'memberChangeRequests'),
    write: [
      write('PATCH', '/api/v1/reviewRequests/:id', 'party-staff', 'review-request-decide'),
      write('POST', '/api/v1/reviewRequests', 'branch-committee', 'review-request-create'),
      write('POST', '/api/v1/auth-audit', 'requireAuth', 'auth-audit-create'),
    ],
    destructive: [],
    count: [{ ui: '#pc-review-pending-host article[data-rq-card]', mode: 'rows', collection: 'reviewRequests', filter: "row.status === 'pending'" }],
  },
  'party-committee.branches': {
    source: SRC.partyBranches,
    read: read('branches', 'users', 'appointmentRecords', 'reviewRequests', 'branchDocs', 'activities', 'notices'),
    write: [
      write('POST', '/api/v1/branches', 'party-staff', 'branch-create'),
      write('PATCH', '/api/v1/branches/:id/config', 'party-staff', 'branch-config-update'),
      write('PATCH', '/api/v1/branches/:id/config/rollback', 'party-staff', 'branch-config-rollback'),
      write('POST', '/api/v1/branches/:id/appointments', 'PARTY_STAFF_ROLE', 'branch-secretary-appoint'),
      write('PUT', '/api/v1/branches/:id/roster', 'requireAuth', 'branch-roster-save'),
      write('DELETE', '/api/v1/branches/:id', 'party-staff', 'branch-delete'),
      write('POST', '/api/v1/auth-audit', 'requireAuth', 'auth-audit-create'),
    ],
    destructive: [
      { flow: 'branch-delete', reason: '删除支部会移除其组织档案与配置；审计只验证写门，不真删' },
    ],
    count: [
      { ui: 'tr[data-branch-card]', collection: 'branches', endpoint: 'GET /api/v1/branches' },
    ],
  },
};
