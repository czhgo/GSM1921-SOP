// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  work-overview-role-info.js — 组织 / 宣传 / 纪检 / 组长 / 成员五台的「信息流」
//  2026-12-05 批次 702：按支书「每台独立版式」口径，五台各用一组信息流速览；
//  与 task 卡共用同一 grid 容器，块数与既有基线一致（不新增顶层 stack-section）。
// ════════════════════════════════════════════════════════════════

import { listRowHtml, listGroupHtml } from '../../ui/list-row.js?v=20261120a';
import { emptyStateHtml } from '../../ui/empty-state.js?v=20261120a';
import { badgeHtml } from '../../ui/badges.js?v=20261120a';
import { escHtml as esc } from '../../../core/base/utils.js?v=20261120a';
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { getPersonName } from '../../../services/member/person.js?v=20261120a';
import { WORK_DOMAIN } from '../../../services/governance/todo.js?v=20261120a';
import { renderCardHeader } from '../../shell/page-frame.js?v=20261120a';
import { readonlyMeta } from '../../../core/domain/view-capability.js?v=20261120a';

const INFO_TITLE = {
  'org-commissioner': '运行摘要',
  'prop-commissioner': '项目与归档',
  'disc-commissioner': '异常与进度',
  leader: '本组动态',
  visitor: '我的动态',
};

function _domainOf(group) {
  return group?.domain || (group?.items || [])[0]?.domain || WORK_DOMAIN.NONE;
}

function _countRow(label, value, tone = 'neutral') {
  return listRowHtml({
    rowType: 'display',
    title: label,
    trailing: badgeHtml(String(value), tone, { extraClass: 'tabular-nums' }),
  });
}

function _section(title, rows, emptyText) {
  return `<div class="mt-3 first:mt-0">
    <div class="text-[12px] font-medium text-[var(--neutral-700)] mb-1">${esc(title)}</div>
    ${rows.length ? listGroupHtml(rows) : emptyStateHtml({ text: emptyText, variant: 'inline' })}
  </div>`;
}

/** 活动行单一实现（秘书版与五台信息流共用）；limit 由调用方给，时间窗在调用方筛。 */
export function buildActivityRows(activities = [], limit = 3) {
  return activities.slice(0, limit).map((activity) => {
    const href = objectDetailHref('activity', activity.id, { entry: 'workspace-aggregate' });
    return listRowHtml({
      rowType: href ? 'nav' : 'display',
      href: href || undefined,
      title: activity.title || '未命名活动',
      meta: `${activity.date || ''}${activity.type ? ` · ${activity.type}` : ''}`,
    });
  });
}

function _activityRows(activities = [], limit = 3) {
  return buildActivityRows(activities, limit);
}

function _taskforceRows(taskforces = [], limit = 3) {
  return taskforces.slice(0, limit).map((tf) => {
    const href = objectDetailHref('taskforce', tf.id, { entry: 'workspace-aggregate' });
    const status = tf.status === 'recruiting' ? '招募中' : '进行中';
    return listRowHtml({
      rowType: href ? 'nav' : 'display',
      href: href || undefined,
      title: tf.name || '未命名专班',
      meta: `${status}${tf.deadline ? ` · 截止 ${tf.deadline}` : ''}`,
    });
  });
}

function _memberRows(memberRows = [], limit = 3) {
  return memberRows.slice(0, limit).map((row) => listRowHtml({
    rowType: 'display',
    title: getPersonName(row.personId) || row.personId,
    meta: `在办 ${row.active || 0} · 逾期 ${row.overdue || 0}`,
  }));
}

function _orgInfo(ctx) {
  const recruiting = (ctx.taskforces || []).filter((tf) => tf.status === 'recruiting').length;
  const memberPending = (ctx.todoGroups || [])
    .filter((group) => _domainOf(group) === WORK_DOMAIN.MEMBER_DEV)
    .reduce((sum, group) => sum + (group.count || (group.items || []).length || 0), 0);
  return [
    _section(`专班运行（招募中 ${recruiting}）`, _taskforceRows(ctx.taskforces), '暂无在办专班'),
    _section('活动日历', _activityRows(ctx.activities), '近期暂无活动'),
    _section('成员流动', [_countRow('待处理成员事项', memberPending, memberPending ? 'info' : 'neutral')], '暂无成员流动事项'),
  ].join('');
}

function _propInfo(ctx) {
  return [
    _section('宣传任务', [
      _countRow('待接收', ctx.propTasksPending, ctx.propTasksPending ? 'info' : 'neutral'),
      _countRow('进行中', ctx.propTasksInProgress),
    ], '暂无宣传任务'),
    _section('档案归档', [_countRow('待归档', ctx.pendingArchive, ctx.pendingArchive ? 'info' : 'neutral')], '暂无待归档'),
    _section('活动动态', _activityRows(ctx.activities), '近期暂无活动'),
  ].join('');
}

function _discInfo(ctx) {
  return [
    _section('考勤异常', [
      _countRow('缺勤', ctx.absentCount, ctx.absentCount ? 'warning' : 'neutral'),
      _countRow('补课待完成', ctx.makeupPending, ctx.makeupPending ? 'info' : 'neutral'),
    ], '暂无考勤异常'),
    _section('考察', [
      _countRow('待确认', ctx.inspectionPending, ctx.inspectionPending ? 'info' : 'neutral'),
      _countRow('超期', ctx.overdueInspections, ctx.overdueInspections ? 'warning' : 'neutral'),
    ], '暂无考察'),
    _section('复盘', [
      _countRow('待批注', ctx.reviewUploaded, ctx.reviewUploaded ? 'info' : 'neutral'),
      _countRow('待确认', ctx.reviewPending),
    ], '暂无复盘'),
  ].join('');
}

function _leaderInfo(ctx) {
  return [
    _section('本组活动', _activityRows(ctx.activities), '近期暂无本组活动'),
    _section('组员进展', _memberRows(ctx.memberRows), '暂无组员进展'),
    _section('考勤概况', [
      _countRow('在册记录', ctx.attendance.length),
      _countRow('缺勤', ctx.absentCount, ctx.absentCount ? 'warning' : 'neutral'),
    ], '暂无考勤记录'),
  ].join('');
}

function _visitorInfo(ctx) {
  return [
    _section('我的活动', _activityRows(ctx.activities), '近期暂无活动'),
    _section('我的专班', _taskforceRows(ctx.taskforces), '暂无在办专班'),
    _section('我的考察', [
      _countRow('待确认', ctx.inspectionPending, ctx.inspectionPending ? 'info' : 'neutral'),
      _countRow('超期', ctx.overdueInspections, ctx.overdueInspections ? 'warning' : 'neutral'),
    ], '暂无考察'),
  ].join('');
}

const BUILDERS = {
  'org-commissioner': _orgInfo,
  'prop-commissioner': _propInfo,
  'disc-commissioner': _discInfo,
  leader: _leaderInfo,
  visitor: _visitorInfo,
};

/** 角色信息流卡。角色未登记时返回空串，不猜内容。 */
export function renderRoleInfo({ role, ctx }) {
  const build = BUILDERS[role];
  if (!build) return '';
  const readOnly = readonlyMeta('insight', { role });
  return `<section class="card rounded-xl card-standard" aria-labelledby="wo-info-title" data-wo-layer="info">
    ${renderCardHeader({ title: INFO_TITLE[role] || '信息流', titleId: 'wo-info-title', meta: `${esc(readOnly)}速览` })}
    ${build(ctx)}
  </section>`;
}

/** 任务流 / 信息流共用一个 stack-section（块数与既有基线一致）；infoFirst 决定左右顺序。 */
export function renderTaskInfoGrid({ taskCardHtml, infoCardHtml, infoFirst = false, role }) {
  const cards = infoFirst ? `${infoCardHtml}${taskCardHtml}` : `${taskCardHtml}${infoCardHtml}`;
  return `<div class="stack-section" data-wo-layer="task-info" data-wo-role="${esc(role)}">
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">${cards}</div>
  </div>`;
}
