// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  端点映射数据片（S4 批次 680 自 endpoint-map.mjs 切出）
//  · 口径与维护规则见入口 endpoint-map.mjs 头部；本文件只放数据与 read/write 小工具。
// ════════════════════════════════════════════════════════════════

// 数据片 A：支书台 / 组织台 / 宣传台
import { read, write, SRC } from './endpoint-map-base.mjs';

export const ENDPOINT_MAP_A = {
  // ── 支书台（10）────────────────────────────────────────────────
  'secretary.today': {
    source: SRC.secretaryToday,
    read: read('users', 'todos', 'notices', 'activities', 'attendances', 'inspections',
      'activityReviews', 'taskforceReviews', 'handoffs', 'issues', 'partyGroups', 'milestones'),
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
  'secretary.todo': {
    source: SRC.secretaryTodo,
    read: read('todos', 'handoffs', 'activities', 'inspections', 'attendances', 'users', 'issues',
      'memberConfirmations', 'partyGroups'),
    write: [
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/handoffs', 'requireAuth', 'handoff-create'),
      write('POST', '/api/v1/handoffs/:id/confirm', 'requireAuth', 'handoff-confirm'),
      write('POST', '/api/v1/member-confirmations/:id/decide', 'SECRETARY_AND_DEPUTY_ROLE_SET', 'member-confirm-decide'),
    ],
    destructive: [],
    count: [],
    countSkip: '统计为待办派生（逾期 / 今日 / 本周），无单一集合计数',
  },
  'secretary.overview': {
    source: SRC.secretaryOverview,
    read: read('activities', 'attendances', 'tasks', 'todos', 'notices', 'reviewRequests',
      'periodicArchives', 'archiveRecords', 'users', 'issues', 'partyGroups'),
    write: [
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('PATCH', '/api/v1/periodicArchives/:id', 'committee-only', 'periodic-archive-review'),
      write('POST', '/api/v1/issues', 'requireAuth', 'issue-submit', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '汇总页混合多集合指标（复合视图），无单一集合计数',
  },
  'secretary.calendar': {
    source: SRC.secretaryCalendar,
    read: read('activities', 'partyGroups', 'users', 'attendances', 'notices', 'branchDocs', 'branches'),
    write: [
      write('POST', '/api/v1/activities', 'ACTIVITY_WRITE_ROLES', 'activity-create'),
      write('PATCH', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-update'),
      write('DELETE', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-delete'),
      write('POST', '/api/v1/activities/:id/archive', 'requireAuth', 'activity-archive'),
      write('POST', '/api/v1/activities/:id/brand', 'requireAuth', 'activity-brand'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('POST', '/api/v1/notices', 'notice-publish', 'notice-publish'),
      write('POST', '/api/v1/branchDocs', 'requireCommissioner', 'branch-doc-upload'),
      write('POST', '/api/v1/uploads', 'requireCommissioner', 'file-upload'),
    ],
    destructive: [
      { flow: 'activity-delete', reason: '活动删除会级联清理考勤/分工/文件；审计只做创建→更新→软回滚，不真删存量' },
    ],
    count: [],
    countSkip: '日历 / 表单页，无行计数列表',
    // C3：本页是唯一使用 data-action 写动作的页签；非写动作登记为只读 UI。
    actionMap: {
      'wp-submit': 'activity-create',
      'agenda-add': 'activity-update',
      'agenda-add-vote-pair': 'activity-update',
      'agenda-remove': 'activity-update',
      'agenda-candidates-add': 'activity-update',
      'wp-auth-add': 'activity-update',
    },
    knownReadOnlyActions: ['wp-cancel', 'wp-back', 'select-template', 'agenda-candidates-toggle'],
  },
  'secretary.committee-meeting': {
    source: SRC.secretaryCommittee,
    read: read('activities', 'agendaVotes', 'users', 'partyGroups', 'branches', 'activityReviews'),
    write: [
      write('POST', '/api/v1/activities', 'ACTIVITY_WRITE_ROLES', 'activity-create'),
      write('PATCH', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-update'),
      write('POST', '/api/v1/agenda-votes', 'requireAuth', 'agenda-vote-create'),
      write('POST', '/api/v1/agenda-votes/:id/annotate', 'requireCommissioner', 'agenda-vote-annotate'),
      write('POST', '/api/v1/agenda-votes/lock', 'SECRETARY_AND_DEPUTY_ROLES', 'agenda-vote-lock'),
      write('POST', '/api/v1/branches/:id/branch-commissioners', 'SECRETARY_AND_DEPUTY_ROLE_SET', 'branch-commissioner-assign'),
      write('POST', '/api/v1/notices', 'notice-publish', 'notice-publish'),
    ],
    destructive: [],
    count: [],
    countSkip: '议程表为按会议类型筛选的活动派生视图，无单一集合计数',
  },
  'secretary.group-progress': {
    source: SRC.secretaryGroup,
    read: read('partyGroups', 'users', 'activities', 'activityReviews', 'attendances', 'issues', 'todos'),
    write: [
      write('POST', '/api/v1/partyGroups', 'secretary', 'group-create'),
      write('PATCH', '/api/v1/partyGroups/:id', 'secretary', 'group-rename'),
      write('DELETE', '/api/v1/partyGroups/:id', 'secretary', 'group-dissolve', { destructive: true, reason: '解散为软删除（status=dissolved）且会批量清空成员 partyGroup；审计仅创建/删除自带试点组，不碰既有组' }),
      write('POST', '/api/v1/issues', 'requireAuth', 'group-ask-leader', { selfService: true }),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
    ],
    destructive: [
      { flow: 'group-dissolve', reason: '解散为软删除（status=dissolved）且会批量清空成员 partyGroup；审计仅创建/删除自带试点组，不碰既有组' },
    ],
    count: [
      { ui: '.gp-group-row', collection: 'partyGroups', endpoint: 'GET /api/v1/partyGroups', filter: "row.status === 'active'" },
    ],
  },
  'secretary.notification': {
    source: SRC.secretaryNotification,
    read: read('notices', 'users', 'todos', 'issueUnread', 'partyGroups'),
    write: [
      write('POST', '/api/v1/notices', 'notice-publish', 'notice-publish'),
      write('PATCH', '/api/v1/notices/:id', 'notice-manage', 'notice-edit'),
      write('DELETE', '/api/v1/notices/:id', 'notice-manage', 'notice-delete'),
      write('POST', '/api/v1/system-notices', 'requireAuth', 'system-notice-create'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
    ],
    destructive: [
      { flow: 'notice-delete', reason: '删除通知会从受众视野移除；审计只删除自带试点草稿（创建→更新→删除）' },
    ],
    count: [
      // 2026-11-23 批次 605（B-605-1）：已发布通知按「共 N 条」对账；党委下发（source=committee）不进本列表。
      { ui: '#notification-list-area .lf-count', countSelector: '#notification-list-area .lf-count', collection: 'notices', mode: 'total', filter: "row.source !== 'committee'" },
    ],
  },
  'secretary.report-up': {
    source: SRC.secretaryReportUp,
    read: read('activities', 'tasks', 'assignments', 'users', 'attendances', 'notices', 'todos', 'partyGroups'),
    write: [
      write('POST', '/api/v1/tasks', 'task-row', 'task-create'),
      write('PATCH', '/api/v1/tasks/:id', 'task-row', 'task-update'),
      write('POST', '/api/v1/assignments', 'assignment-row', 'assignment-create'),
      write('PATCH', '/api/v1/assignments/:id', 'assignment-row', 'assignment-update'),
      write('POST', '/api/v1/notices', 'notice-publish', 'notice-publish'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
    ],
    destructive: [],
    count: [{ ui: '#rq-list div[data-rq-id]', mode: 'rows', collection: 'reviewRequests', filter: "row.branchId === 'br-b1'" }],
  },
  'secretary.work-map': {
    source: SRC.secretaryWorkMap,
    read: read('tasks', 'assignments', 'activities', 'users', 'todos', 'partyGroups'),
    write: [
      write('POST', '/api/v1/tasks', 'task-row', 'task-create'),
      write('PATCH', '/api/v1/tasks/:id', 'task-row', 'task-update'),
      write('DELETE', '/api/v1/tasks/:id', 'task-row', 'task-delete'),
      write('POST', '/api/v1/assignments', 'assignment-row', 'assignment-create'),
      write('PATCH', '/api/v1/assignments/:id', 'assignment-row', 'assignment-update'),
      write('DELETE', '/api/v1/assignments/:id', 'assignment-row', 'assignment-delete'),
    ],
    destructive: [
      { flow: 'assignment-delete', reason: '删除分工属治理动作；审计不真删存量，只验证越权 403 与静态写门' },
    ],
    count: [],
    countSkip: '模块地图为能力注册表派生，无数据集合计数',
  },
  'secretary.feedback': {
    source: SRC.secretaryFeedback,
    read: read('issues', 'issueUnread', 'users', 'todos', 'partyGroups'),
    write: [
      write('POST', '/api/v1/issues', 'requireAuth', 'issue-submit', { selfService: true }),
      write('PATCH', '/api/v1/issues/:id', 'requireRole', 'issue-dispose'),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '反馈计数按状态分组派生（4 条 · 1 开放…），无单一集合计数',
  },

  // ── 组织台（8）─────────────────────────────────────────────────
  'org.today': {
    source: SRC.orgToday,
    read: read('users', 'todos', 'notices', 'activities', 'attendances', 'inspections', 'issues',
      'memberConfirmations', 'handoffs', 'partyGroups', 'milestones'),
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
  'org.todo': {
    source: SRC.orgTodo,
    read: read('todos', 'handoffs', 'activities', 'inspections', 'users', 'issues', 'memberConfirmations', 'partyGroups'),
    write: [
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/handoffs', 'requireAuth', 'handoff-create'),
      write('POST', '/api/v1/handoffs/:id/confirm', 'requireAuth', 'handoff-confirm'),
      write('POST', '/api/v1/member-confirmations/:id/decide', 'SECRETARY_AND_DEPUTY_ROLE_SET', 'member-confirm-decide'),
    ],
    destructive: [],
    count: [],
    countSkip: '统计为待办派生（逾期 / 今日 / 本周），无单一集合计数',
  },
  'org.overview': {
    source: SRC.orgOverview,
    read: read('activities', 'attendances', 'tasks', 'todos', 'notices', 'reviewRequests',
      'periodicArchives', 'archiveRecords', 'users', 'issues', 'partyGroups'),
    write: [
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/reviewRequests', 'branch-committee', 'review-request-create'),
      write('PATCH', '/api/v1/periodicArchives/:id', 'committee-only', 'periodic-archive-review'),
      write('POST', '/api/v1/issues', 'requireAuth', 'issue-submit', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '汇总页混合多集合指标（复合视图），无单一集合计数',
  },
  'org.roster': {
    source: SRC.orgRoster,
    read: read('users', 'memberFlows', 'memberConfirmations', 'partyGroups', 'attendances', 'branches'),
    write: [
      write('POST', '/api/v1/members', 'ORG_COMMISSIONER_ROLES', 'member-create'),
      write('POST', '/api/v1/members/intake', 'member-flow', 'member-intake'),
      write('PATCH', '/api/v1/members/:id/profile', 'requireAuth', 'member-profile-edit', { selfService: true }),
      write('POST', '/api/v1/members/:id/transfer-out', 'MEMBER_FLOW_ROLES', 'member-transfer-out'),
      write('POST', '/api/v1/members/:id/undo-transfer-out', 'MEMBER_FLOW_ROLES', 'member-transfer-undo'),
      write('POST', '/api/v1/member-confirmations', 'ORG_COMMISSIONER_ROLE_SET', 'member-confirm-submit'),
      write('POST', '/api/v1/memberFlows', 'member-flow', 'member-flow-create'),
      write('PATCH', '/api/v1/memberFlows/:id', 'member-flow', 'member-flow-update'),
      write('PATCH', '/api/v1/users/:id', 'branch-commissioner', 'user-role-assign'),
    ],
    destructive: [
      { flow: 'member-transfer-out', reason: '转出会停用账号并移出名册；审计只验证写门与越权 403，不做真实转出' },
    ],
    count: [
      // 名单页是分页表（list-filter 每页 10 行）⇒ 与接口数组对账必须用「共 N」总数，不能数当页行。
      { ui: '.roster-row', countSelector: '.lf-count', collection: 'users', mode: 'total', filter: "row.branchId != null && row.transferOut !== true" },
    ],
  },
  'org.talent': {
    source: SRC.orgTalent,
    read: read('inspections', 'attendances', 'thoughtReports', 'users', 'memberConfirmations',
      'activityReviews', 'partyGroups'),
    write: [
      write('POST', '/api/v1/inspections', 'inspection', 'inspection-create'),
      write('PATCH', '/api/v1/inspections/:id', 'inspection', 'inspection-update'),
      write('POST', '/api/v1/inspection-appeals', 'requireAuth', 'inspection-appeal', { selfService: true }),
    ],
    destructive: [],
    count: [
      // 2026-11-23 批次 605（B-605-1）：分页列表按「共 N 人」对账（名单口径＝有支部归属）。
      { ui: '#talent-list .lf-count', countSelector: '#talent-list .lf-count', collection: 'users', mode: 'total', filter: 'row.branchId != null' },
    ],
  },
  'org.thought-review': {
    source: SRC.orgThought,
    read: read('thoughtReports', 'users', 'partyGroups'),
    write: [],
    readOnlyReason: '思想汇报总表为只读汇总；本人提交入口在成员台「成长」页，本页不承载写动作',
    destructive: [],
    count: [],
    countSkip: '三组（未交 / 待初阅 / 待补充）是按周期从 thoughtReports ＋ 名册派生的例外清单，不对应单一集合长度',
  },
  'org.taskforce': {
    source: SRC.orgTaskforce,
    read: read('taskforces', 'workgroups', 'workgroupMembers', 'workgroupGrants', 'signups',
      'taskforceReviews', 'activityReviews', 'activities', 'todos', 'notices', 'users'),
    write: [
      write('POST', '/api/v1/taskforces', 'requireAuth', 'taskforce-create'),
      write('PATCH', '/api/v1/taskforces/:id', 'requireAuth', 'taskforce-update'),
      write('POST', '/api/v1/taskforces/:id/dissolution', 'requireAuth', 'taskforce-dissolution'),
      write('POST', '/api/v1/signups', 'requireAuth', 'signup-create', { selfService: true }),
      write('PATCH', '/api/v1/signups/:id', 'requireAuth', 'signup-review'),
      write('POST', '/api/v1/activityReviews', 'committee-or-organizer', 'activity-review-create'),
      write('PATCH', '/api/v1/activityReviews/:id', 'committee-or-organizer', 'activity-review-update'),
      write('POST', '/api/v1/taskforceReviews', 'committee-or-organizer', 'taskforce-review-create'),
      write('PATCH', '/api/v1/taskforceReviews/:id', 'committee-or-organizer', 'taskforce-review-update'),
      write('POST', '/api/v1/workgroups/:id/members', 'requireAuth', 'workgroup-member-add'),
      write('PUT', '/api/v1/workgroups/:id/members', 'requireAuth', 'workgroup-member-save'),
      write('DELETE', '/api/v1/workgroups/:id/members/:personId', 'requireAuth', 'workgroup-member-remove'),
      write('POST', '/api/v1/workgroups/:id/tasks', 'requireAuth', 'workgroup-task-create'),
      write('PATCH', '/api/v1/workgroups/:id/tasks/:taskId', 'requireAuth', 'workgroup-task-update'),
      write('POST', '/api/v1/workgroups/:id/outputs', 'requireAuth', 'workgroup-output-create'),
      write('POST', '/api/v1/workgroups/:id/coordinate', 'requireAuth', 'workgroup-coordinate'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
      write('POST', '/api/v1/notices', 'notice-publish', 'notice-publish'),
    ],
    destructive: [
      { flow: 'taskforce-dissolution', reason: '解散专班走语义端点并联动工作组状态；审计只验证写门，不真解散' },
    ],
    count: [{ ui: '#tf-bucket-active [data-tf-id]', mode: 'rows', collection: 'taskforces', filter: "row.status === 'active'" }],
  },
  'org.member-flow': {
    source: SRC.orgMemberFlow,
    read: read('memberFlows', 'users', 'partyGroups', 'memberConfirmations', 'branches'),
    write: [
      write('POST', '/api/v1/members/intake', 'member-flow', 'member-intake'),
      write('POST', '/api/v1/members/:id/transfer-out', 'MEMBER_FLOW_ROLES', 'member-transfer-out'),
      write('POST', '/api/v1/members/:id/undo-transfer-out', 'MEMBER_FLOW_ROLES', 'member-transfer-undo'),
      write('POST', '/api/v1/memberFlows', 'member-flow', 'member-flow-create'),
      write('PATCH', '/api/v1/memberFlows/:id', 'member-flow', 'member-flow-update'),
      write('POST', '/api/v1/member-confirmations', 'ORG_COMMISSIONER_ROLE_SET', 'member-confirm-submit'),
      write('PATCH', '/api/v1/users/:id', 'branch-commissioner', 'user-role-assign'),
    ],
    destructive: [
      { flow: 'member-transfer-out', reason: '转出停用账号，不在审计库执行真实转出' },
    ],
    count: [{ ui: '#flow-table-host tbody tr:not(.is-empty)', anchor: '#flow-table-host table', mode: 'rows', collection: 'memberFlows' }],
  },

  // ── 宣传台（5）─────────────────────────────────────────────────
  'prop.today': {
    source: SRC.propToday,
    read: read('users', 'todos', 'notices', 'activities', 'attendances', 'issues',
      'archiveRecords', 'propTasks', 'milestones'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/issue-unread', 'requireAuth', 'issue-unread', { selfService: true }),
      write('POST', '/api/v1/attendance-appeals', 'requireAuth', 'attendance-appeal', { selfService: true }),
    ],
    destructive: [],
    count: [],
    countSkip: '「要办」按动作分组的待办派生视图（数据源 todos 由 D1 覆盖），无单一集合计数',
  },
  'prop.todo': {
    source: SRC.propTodo,
    read: read('todos', 'handoffs', 'activities', 'notices', 'archiveRecords', 'users', 'issues'),
    write: [
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/handoffs', 'requireAuth', 'handoff-create'),
      write('POST', '/api/v1/handoffs/:id/confirm', 'requireAuth', 'handoff-confirm'),
    ],
    destructive: [],
    count: [],
    countSkip: '统计为待办派生（逾期 / 今日 / 本周），无单一集合计数',
  },
  'prop.overview': {
    source: SRC.propOverview,
    read: read('activities', 'archiveRecords', 'periodicArchives', 'tasks', 'todos', 'notices', 'users', 'issues'),
    write: [
      write('POST', '/api/v1/tasks', 'task-row', 'task-create'),
      write('PATCH', '/api/v1/tasks/:id', 'task-row', 'task-update'),
      write('PATCH', '/api/v1/todos/:id', 'todo-row', 'todo-complete', { selfService: true }),
      write('POST', '/api/v1/periodicArchives', 'committee-only', 'periodic-archive-submit'),
    ],
    destructive: [],
    count: [],
    countSkip: '汇总页混合多集合指标（复合视图），无单一集合计数',
  },
  'prop.kanban': {
    source: SRC.propKanban,
    read: read('activities', 'propTasks', 'archiveRecords', 'todos', 'users', 'notices', 'partyGroups'),
    write: [
      write('POST', '/api/v1/propTasks', 'committee-only', 'prop-task-create'),
      write('PATCH', '/api/v1/propTasks/:id', 'committee-only', 'prop-task-update'),
      write('DELETE', '/api/v1/propTasks/:id', 'committee-only', 'prop-task-delete'),
      write('PATCH', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-update'),
      write('POST', '/api/v1/todos', 'todo-row', 'todo-create'),
    ],
    destructive: [
      { flow: 'prop-task-delete', reason: '宣传任务删除属治理动作；审计只验证越权 403 与静态写门' },
    ],
    count: [],
    countSkip: '看板按状态分列，无行计数列表',
  },
  'prop.archive': {
    source: SRC.propArchive,
    read: read('activities', 'archiveRecords', 'externalDispatches', 'fileSpaceRecords',
      'imageRecords', 'branchDocs', 'periodicArchives', 'users'),
    write: [
      write('POST', '/api/v1/activities/:id/archive', 'requireAuth', 'activity-archive'),
      write('PATCH', '/api/v1/activities/:id', 'ACTIVITY_WRITE_ROLES', 'activity-update'),
      write('POST', '/api/v1/activities/:id/brand', 'requireAuth', 'activity-brand'),
      write('POST', '/api/v1/archiveRecords', 'committee-only', 'archive-record-create'),
      write('PATCH', '/api/v1/archiveRecords/:id', 'committee-only', 'archive-record-update'),
      write('DELETE', '/api/v1/archiveRecords/:id', 'committee-only', 'archive-record-delete'),
      write('POST', '/api/v1/externalDispatches', 'committee-only', 'external-dispatch-create'),
      write('PATCH', '/api/v1/externalDispatches/:id', 'committee-only', 'external-dispatch-update'),
      write('POST', '/api/v1/fileSpaceRecords', 'requireCommissioner', 'file-space-create'),
      write('POST', '/api/v1/imageRecords', 'requireCommissioner', 'image-record-create'),
      write('POST', '/api/v1/branchDocs', 'requireCommissioner', 'branch-doc-upload'),
      write('PATCH', '/api/v1/periodicArchives/:id', 'committee-only', 'periodic-archive-review'),
      write('POST', '/api/v1/uploads', 'requireCommissioner', 'file-upload'),
    ],
    destructive: [
      { flow: 'archive-record-delete', reason: '归档记录删除会联动物理文件；审计只删除自带试点元数据并清理' },
    ],
    count: [
      // 2026-11-23 批次 605（B-605-1）：归档记录列表需切段才渲染（默认段为待归档），D2 不点击切段；
      //   默认段的行列表为「待归档活动」派生视图，不对应单一集合长度。
    ],
    countSkip: '归档记录列表需切段才渲染（默认段为待归档），默认段为活动派生视图，无单一集合计数',
  },
};
