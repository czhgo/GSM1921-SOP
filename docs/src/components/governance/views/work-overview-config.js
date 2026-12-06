// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  work-overview-config.js — 六台工作概况的角色配置与统计 helper
//  2026-12-05 批次 701 自 work-overview.js 切出：work-overview 已到 1157 行（上限 1158），
//  分角色版式需要新模块；此处只放纯配置与纯函数，不碰 DOM / 数据源。
// ════════════════════════════════════════════════════════════════

import { isTodoExpired, WORK_DOMAIN } from '../../../services/governance/todo.js?v=20261120a';
import { ROLE_LABELS } from '../../../core/domain/constants.js?v=20261120a';

/** 角色中文名：visitor 在档案角色表里叫「普通参与者」，工作台口径统一称「普通成员」 */
function _roleLabel(role) {
  if (role === 'visitor') return '普通成员';
  return ROLE_LABELS[role] || role;
}

/** 结论带指标色单一源（2026-11-01 批次 524 支书裁定）：指标与状态用功能色，动作 / 导航 / 选中态仍用主题色。 */
const METRIC_TONE = {
  pending: 'var(--status-info-text)',
  overdue: 'var(--status-warning-text)',
  normal: 'var(--neutral-800)',
};

function _mergeStats(...parts) {
  return parts.reduce((acc, part) => ({
    active: acc.active + (part?.active || 0),
    overdue: acc.overdue + (part?.overdue || 0),
  }), { active: 0, overdue: 0 });
}

/** 待办聚合组 → 在办 / 逾期（组内逐条判定，逾期口径与待办页同源 isTodoExpired） */
function _todoStats(groups, today) {
  let active = 0;
  let overdue = 0;
  (groups || []).forEach((group) => {
    active += group.count || (group.items || []).length || 1;
    overdue += (group.items || []).filter((item) => isTodoExpired(item, today)).length;
  });
  return { active, overdue };
}

function _activityStats(activities, today) {
  const list = activities || [];
  return {
    active: list.length,
    overdue: list.filter((a) => a.date && a.date < today).length,
  };
}

function _taskforceStats(taskforces, today) {
  const list = taskforces || [];
  return {
    active: list.length,
    overdue: list.filter((tf) => tf.deadline && tf.deadline < today).length,
  };
}

function _groupDomain(group) {
  return group?.domain || (group?.items || [])[0]?.domain || WORK_DOMAIN.NONE;
}

function _isTaskforceGroup(group) {
  const key = String(group?.groupKey || '');
  const actionKey = String(group?.actionKey || '');
  return actionKey.startsWith('taskforce-') || key.includes('taskforce');
}

function _isGroupActivity(activity) {
  return String(activity?.type || '').includes('党小组');
}

function _gap(...parts) {
  return parts.filter(Boolean).join(' · ');
}

function _daysOverdue(deadline, today) {
  if (!deadline || deadline >= today) return 0;
  const end = new Date(`${deadline}T00:00:00`);
  const now = new Date(`${today}T00:00:00`);
  if (Number.isNaN(end.getTime()) || Number.isNaN(now.getTime())) return 1;
  return Math.max(1, Math.round((now - end) / 86400000));
}

/** 四个数的统一形态：逾期与待办在前，在办退到第三位，第四数按职责替换。 */
function _metrics(fourth) {
  return [
    { key: 'overdue', kind: 'filter', label: '逾期', icon: 'warning', color: METRIC_TONE.overdue, value: (totals) => totals.overdue, warning: true, ariaLabel: '筛选逾期待办' },
    { key: 'actions', kind: 'scroll', href: '#wo-actions', label: '待办', icon: 'list', color: METRIC_TONE.normal, value: (totals) => totals.actions, ariaLabel: '查看待办事项' },
    { key: 'active', label: '在办', kind: 'scroll', href: '#wo-lines', icon: 'flag', color: METRIC_TONE.normal, value: (totals) => totals.active, ariaLabel: '查看工作分工表' },
    { ...fourth, key: 'fourth', kind: 'scroll', href: '#wo-lines', ariaLabel: `查看${fourth.label}分工` },
  ];
}

/**
 * 六台配置单一源：角色键 → { metrics, lines, lineOf(...) }。
 * lines 的顺序即条线表行序；某条线无数据时行仍保留（渲染为「—」）。
 */
export const ROLE_OVERVIEW_CONFIG = {
  secretary: {
    metrics: _metrics({ label: '待答复', icon: 'message', color: METRIC_TONE.pending, value: (totals) => totals.answer }),
    lines: [
      {
        key: 'org', label: '组织', ownerRole: 'org-commissioner', tab: 'calendar', actionLabel: '活动管理',
        stats: (c) => _mergeStats(
          _todoStats(c.todoGroups.filter((g) => {
            const domain = _groupDomain(g);
            return domain === WORK_DOMAIN.MEMBER_DEV
              || (domain === WORK_DOMAIN.PROJECT && !_isTaskforceGroup(g));
          }), c.today),
          _activityStats(c.activities.filter((a) => !_isGroupActivity(a)), c.today),
        ),
        gap: (c) => c.pendingAuth ? `待赋权 ${c.pendingAuth} 个` : '',
        gapAction: 'auth',
        gapTab: 'calendar',
        targetOf: (c) => {
          const pool = c.pendingAuthList && c.pendingAuthList.length ? c.pendingAuthList : c.activities;
          const act = (pool || []).find((a) => !_isGroupActivity(a));
          return act ? { kind: 'activity', id: act.id } : null;
        },
      },
      {
        key: 'prop', label: '宣传', ownerRole: 'prop-commissioner', tab: 'todo', actionLabel: '待办',
        stats: (c) => _todoStats(c.todoGroups.filter((g) => _groupDomain(g) === WORK_DOMAIN.ARCHIVE), c.today),
        gap: (c) => c.pendingArchive ? `待归档 ${c.pendingArchive} 个` : '',
        targetOf: (c) => {
          const group = (c.todoGroups || []).find((g) => _groupDomain(g) === WORK_DOMAIN.ARCHIVE);
          return group ? { kind: 'group', id: group.groupKey } : null;
        },
      },
      {
        key: 'disc', label: '纪检', ownerRole: 'disc-commissioner', module: 'attendance-inspection',
        tab: 'todo', actionLabel: '待办',
        stats: (c) => ({
          active: c.attendance.length + c.makeupPending + c.inspections.length,
          overdue: c.overdueInspections + c.makeupOverdue,
        }),
        gap: (c) => _gap(
          c.makeupPending ? `补课待完成 ${c.makeupPending} 项` : '',
          c.overdueInspections ? `考察超期 ${c.overdueInspections} 条` : '',
        ),
        targetOf: (c) => {
          const group = (c.todoGroups || []).find((g) => {
            const domain = _groupDomain(g);
            return domain === WORK_DOMAIN.ATTENDANCE || domain === WORK_DOMAIN.INSPECTION;
          });
          return group ? { kind: 'group', id: group.groupKey } : null;
        },
      },
      {
        key: 'group', label: '党小组', ownerRole: 'leader', module: 'party-group-meeting',
        tab: 'group-progress', actionLabel: '党小组',
        stats: (c) => _activityStats(c.activities.filter(_isGroupActivity), c.today),
        gap: () => '',
      },
      {
        key: 'tf', label: '专班', ownerRole: 'org-commissioner', module: 'taskforce',
        tab: 'overview', actionLabel: '知情查看',
        stats: (c) => _taskforceStats(c.taskforces, c.today),
        gap: (c) => c.recruitingTaskforces ? `招募中 ${c.recruitingTaskforces} 个` : '',
      },
    ],
    lineOf(item) {
      if (item.kind === 'taskforce' || _isTaskforceGroup(item)) return 'tf';
      if (['attendance', 'makeup', 'inspection', 'review'].includes(item.kind)) return 'disc';
      if (item.kind === 'archive') return 'prop';
      if (item.kind === 'group' || _isGroupActivity(item)) return 'group';
      const domain = item.domain || WORK_DOMAIN.NONE;
      if (domain === WORK_DOMAIN.ARCHIVE) return 'prop';
      if (domain === WORK_DOMAIN.ATTENDANCE || domain === WORK_DOMAIN.INSPECTION) return 'disc';
      if (domain === WORK_DOMAIN.PROJECT && _isTaskforceGroup(item)) return 'tf';
      return 'org';
    },
  },

  'org-commissioner': {
    metrics: _metrics({ label: '待赋权', icon: 'shield', color: METRIC_TONE.pending, value: (totals) => totals.pendingAuth }),
    lines: [
      {
        key: 'tf', label: '专班', ownerRole: 'org-commissioner', module: 'taskforce',
        tab: 'taskforce', actionLabel: '专班管理',
        stats: (c) => _taskforceStats(c.taskforces, c.today),
        gap: (c) => c.recruitingTaskforces ? `招募中 ${c.recruitingTaskforces} 个` : '',
        gapTab: 'taskforce',
      },
      {
        key: 'activity', label: '活动', ownerRole: 'org-commissioner', tab: 'overview', actionLabel: '活动日历', segment: 'calendar',
        stats: (c) => _activityStats(c.activities, c.today),
        gap: (c) => c.pendingAuth ? `待赋权 ${c.pendingAuth} 个` : '',
        gapTab: 'calendar',
      },
      {
        key: 'member-flow', label: '成员流动', ownerRole: 'org-commissioner', tab: 'member-flow', actionLabel: '成员流动',
        stats: (c) => _todoStats(c.todoGroups.filter((g) => _groupDomain(g) === WORK_DOMAIN.MEMBER_DEV), c.today),
        gap: (c) => {
          const pending = c.todoGroups
            .filter((g) => _groupDomain(g) === WORK_DOMAIN.MEMBER_DEV)
            .reduce((sum, g) => sum + (g.count || 0), 0);
          return pending ? `成员事项 ${pending} 项` : '';
        },
        gapTab: 'member-flow',
      },
    ],
    lineOf(item) {
      if (item.kind === 'taskforce') return 'tf';
      if ((item.domain || '') === WORK_DOMAIN.MEMBER_DEV) return 'member-flow';
      return 'activity';
    },
  },

  'prop-commissioner': {
    metrics: _metrics({ label: '待归档', icon: 'archive', color: METRIC_TONE.pending, value: (totals) => totals.pendingArchive }),
    lines: [
      {
        key: 'tasks', label: '宣传任务', ownerRole: 'prop-commissioner', tab: 'kanban', segment: 'tasks', actionLabel: '宣传任务',
        stats: (c) => ({ active: c.propTasksOpen, overdue: 0 }),
        gap: (c) => c.propTasksOpen ? `待接收 ${c.propTasksPending} 项 · 进行中 ${c.propTasksInProgress} 项` : '',
      },
      {
        key: 'archive', label: '档案归档', ownerRole: 'prop-commissioner', tab: 'archive', actionLabel: '档案归档',
        stats: (c) => ({ active: c.pendingArchive, overdue: 0 }),
        gap: (c) => c.pendingArchive ? `待归档 ${c.pendingArchive} 个` : '',
      },
      {
        key: 'activity', label: '活动', ownerRole: 'prop-commissioner', tab: 'kanban', actionLabel: '项目看板',
        stats: (c) => _activityStats(c.activities, c.today),
        gap: () => '',
      },
    ],
    lineOf(item) {
      if (item.kind === 'prop-task') return 'tasks';
      if (item.kind === 'archive' || (item.domain || '') === WORK_DOMAIN.ARCHIVE) return 'archive';
      return 'activity';
    },
  },

  'disc-commissioner': {
    metrics: _metrics({ label: '待补课', icon: 'book', color: METRIC_TONE.pending, value: (totals) => totals.makeupPending }),
    lines: [
      {
        key: 'attendance', label: '考勤', ownerRole: 'disc-commissioner', module: 'attendance-inspection',
        tab: 'attendance', actionLabel: '考勤管理',
        stats: (c) => ({ active: c.attendance.length, overdue: c.absentCount }),
        gap: (c) => c.absentCount ? `缺勤 ${c.absentCount} 人` : '',
      },
      {
        key: 'makeup', label: '补课', ownerRole: 'disc-commissioner', module: 'attendance-inspection',
        tab: 'attendance', segment: 'makeup', actionLabel: '考勤管理',
        stats: (c) => ({ active: c.makeupPending, overdue: c.makeupOverdue }),
        gap: (c) => c.makeupPending ? `待补课 ${c.makeupPending} 项` : '',
      },
      {
        key: 'inspection', label: '考察', ownerRole: 'disc-commissioner', module: 'attendance-inspection',
        tab: 'inspection', actionLabel: '考察管理',
        stats: (c) => ({ active: c.inspections.length, overdue: c.overdueInspections }),
        gap: (c) => _gap(
          c.inspectionPending ? `待确认 ${c.inspectionPending} 条` : '',
          c.overdueInspections ? `超期 ${c.overdueInspections} 条` : '',
        ),
      },
      {
        key: 'review', label: '复盘', ownerRole: 'disc-commissioner', tab: 'review', actionLabel: '复盘',
        stats: (c) => ({ active: c.reviewPending, overdue: 0 }),
        gap: (c) => c.reviewUploaded ? `待批注 ${c.reviewUploaded} 条` : '',
      },
    ],
    lineOf(item) {
      if (item.kind === 'makeup') return 'makeup';
      if (item.kind === 'inspection') return 'inspection';
      if (item.kind === 'review') return 'review';
      return 'attendance';
    },
  },

  leader: {
    metrics: _metrics({ label: '组员汇报', icon: 'usersGroup', color: METRIC_TONE.pending, value: (totals) => totals.memberAnswer }),
    lines: [
      {
        key: 'activity', label: '本组活动', ownerRole: 'leader', tab: 'write', actionLabel: '本组活动',
        stats: (c) => _activityStats(c.activities, c.today),
        gap: () => '',
      },
      {
        key: 'members', label: '组员', ownerRole: 'leader', tab: 'members', actionLabel: '组员进展',
        stats: (c) => ({ active: c.memberActive, overdue: c.memberOverdue }),
        gap: (c) => c.memberAnswer ? `待答复 ${c.memberAnswer} 人` : '',
      },
      {
        key: 'attendance', label: '考勤', ownerRole: 'leader', tab: 'attendance', actionLabel: '考勤管理',
        stats: (c) => ({ active: c.attendance.length, overdue: c.absentCount }),
        gap: (c) => c.absentCount ? `缺勤 ${c.absentCount} 人` : '',
      },
      {
        key: 'inspection', label: '考察', ownerRole: 'leader', tab: 'members', segment: 'inspection', actionLabel: '考察管理',
        stats: (c) => ({ active: c.inspections.length, overdue: c.overdueInspections }),
        gap: (c) => c.inspectionPending ? `待确认 ${c.inspectionPending} 条` : '',
        targetOf: (c) => {
          const record = (c.inspections || [])[0];
          return { kind: 'inspection', id: record?.personId || '', section: 'inspection' };
        },
      },
    ],
    lineOf(item) {
      if (item.kind === 'activity') return 'activity';
      if (item.kind === 'attendance') return 'attendance';
      if (item.kind === 'inspection') return 'inspection';
      return 'members';
    },
  },

  visitor: {
    metrics: _metrics({ label: '待汇报', icon: 'message', color: METRIC_TONE.pending, value: (totals) => totals.reportPending }),
    lines: [
      {
        key: 'activity', label: '我的活动', ownerRole: 'visitor', tab: 'activities', actionLabel: '活动动态',
        stats: (c) => _activityStats(c.activities, c.today),
        gap: () => '',
      },
      {
        key: 'tf', label: '我的专班', ownerRole: 'visitor', tab: 'projects', actionLabel: '项目分工',
        stats: (c) => _taskforceStats(c.taskforces, c.today),
        gap: () => '',
      },
      {
        key: 'report', label: '我的汇报', ownerRole: 'visitor', actionKind: 'dispatch', actionLabel: '我的处置',
        stats: (c) => ({ active: c.reportPending, overdue: 0 }),
        gap: (c) => c.reportAnswerGap ? `待答复 ${c.reportAnswerGap} 条` : '',
      },
      {
        key: 'inspection', label: '我的考察', ownerRole: 'visitor', tab: 'growth', segment: 'inspection', actionLabel: '我的考察',
        stats: (c) => ({ active: c.inspections.length, overdue: c.overdueInspections }),
        gap: (c) => c.inspectionPending ? `待确认 ${c.inspectionPending} 条` : '',
        targetOf: (c) => {
          const record = (c.inspections || [])[0];
          return { kind: 'inspection', id: record?.personId || '', section: 'inspection' };
        },
      },
    ],
    lineOf(item) {
      if (item.kind === 'activity') return 'activity';
      if (item.kind === 'taskforce') return 'tf';
      if (item.kind === 'report') return 'report';
      if (item.kind === 'inspection') return 'inspection';
      return 'activity';
    },
  },
};

export { _gap, _daysOverdue, _isTaskforceGroup, _isGroupActivity, _roleLabel, _groupDomain };
