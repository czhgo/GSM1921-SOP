// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  work-overview-role-info.js — 组织 / 宣传 / 纪检 / 组长 / 成员五台的「动态」
//  2026-12-05 批次 702：按支书「每台独立版式」口径，五台各用一组动态速览；
//  2026-12-06 批次 704：主卡统一叫「动态」，只放知情事实（活动/专班/成员事项/待确认记录），
//    不再重复结论带与条线表的聚合计数；下位/角色差异只保留在卡内分段标题。
// ════════════════════════════════════════════════════════════════

import { listRowHtml, listGroupHtml } from '../../ui/list-row.js?v=20261120a';
import { emptyStateHtml } from '../../ui/empty-state.js?v=20261120a';
import { badgeHtml } from '../../ui/badges.js?v=20261120a';
import { escHtml as esc } from '../../../core/base/utils.js?v=20261120a';
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { getPersonName } from '../../../services/member/person.js?v=20261120a';
import { WORK_DOMAIN, TodoStatus } from '../../../services/governance/todo.js?v=20261120a';
import { ROLE_LABELS } from '../../../core/domain/constants.js?v=20261120a';
import { renderCardHeader } from '../../shell/page-frame.js?v=20261120a';
import { readonlyMeta } from '../../../core/domain/view-capability.js?v=20261120a';

function _domainOf(group) {
  return group?.domain || (group?.items || [])[0]?.domain || WORK_DOMAIN.NONE;
}

function _domainItemRows(ctx, domain, limit = 3) {
  const groups = (ctx.todoGroups || []).filter((group) => _domainOf(group) === domain);
  const items = groups
    .flatMap((group) => (group.items || []).map((item) => ({ ...item, flow: group.flow || item.flow || '' })))
    .filter((item) => item.status !== TodoStatus.COMPLETED);
  return items.slice(0, limit).map((item) => listRowHtml({
    rowType: 'display',
    title: item.title || '待办事项',
    meta: [item.deadline ? `截止 ${item.deadline}` : '', item.flow || ''].filter(Boolean).join(' · '),
  }));
}

function _section(title, rows, emptyText) {
  return `<div class="mt-3 first:mt-0">
    <div class="text-[12px] font-medium text-[var(--neutral-700)] mb-1">${esc(title)}</div>
    ${rows.length ? listGroupHtml(rows) : emptyStateHtml({ text: emptyText, variant: 'inline' })}
  </div>`;
}

/** 活动行单一实现（支书「动态」与五台动态共用）；limit 由调用方给，时间窗在调用方筛。 */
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

function _inspectionRows(records = [], limit = 3) {
  return records.slice(0, limit).map((record) => {
    const who = getPersonName(record.personId) || record.personId || '成员';
    const content = String(record.content || '考察记录').slice(0, 24);
    return listRowHtml({
      rowType: 'display',
      title: `${who} · ${content}`,
      meta: `${record.sourceType === 'activity' ? '活动' : '专班'}考察`,
      trailing: record.status === 'pending' ? badgeHtml('待确认', 'info') : '',
    });
  });
}

function _absenceRows(ctx, limit = 3) {
  return (ctx.attendance || [])
    .filter((record) => record.status === 'absent')
    .slice(0, limit)
    .map((record) => listRowHtml({
      rowType: 'display',
      title: `${getPersonName(record.personId) || record.personId || '成员'} · 缺勤`,
      meta: record.date || record.activityId || '考勤记录',
    }));
}

function _makeupRows(ctx, limit = 3) {
  return (ctx.makeups || [])
    .filter((task) => task.status === 'pending')
    .slice(0, limit)
    .map((task) => listRowHtml({
      rowType: 'display',
      title: `${getPersonName(task.personId) || task.personId || '成员'} · 补课`,
      meta: task.deadline ? `截止 ${task.deadline}` : '待完成',
    }));
}

function _reviewRows(ctx, limit = 3) {
  return (ctx.reviews || [])
    .filter((record) => record.reviewStatus !== 'confirmed')
    .slice(0, limit)
    .map((record) => listRowHtml({
      rowType: 'display',
      title: record.activity || record.sourceName || record.name || '复盘记录',
      meta: record.reviewStatus === 'uploaded' ? '待批注' : '待确认',
    }));
}

function _propTaskRows(ctx, limit = 3) {
  return (ctx.propTasks || [])
    .filter((task) => task.status === 'pending' || task.status === 'in_progress')
    .slice(0, limit)
    .map((task) => listRowHtml({
      rowType: 'display',
      title: task.title || task.name || '宣传任务',
      meta: `${task.status === 'pending' ? '待接收' : '进行中'}${task.deadline ? ` · 截止 ${task.deadline}` : ''}`,
    }));
}

function _orgInfo(ctx) {
  const recruiting = (ctx.taskforces || []).filter((tf) => tf.status === 'recruiting').length;
  return [
    _section(`专班运行（招募中 ${recruiting}）`, _taskforceRows(ctx.taskforces), '暂无在办专班'),
    _section('活动日历', _activityRows(ctx.activities), '近期暂无活动'),
    _section('成员流动', _domainItemRows(ctx, WORK_DOMAIN.MEMBER_DEV), '暂无成员流动事项'),
  ].join('');
}

function _propInfo(ctx) {
  return [
    _section('宣传任务', _propTaskRows(ctx), '暂无宣传任务'),
    _section('活动动态', _activityRows(ctx.activities), '近期暂无活动'),
    _section('归档待办', _domainItemRows(ctx, WORK_DOMAIN.ARCHIVE), '暂无待归档'),
  ].join('');
}

function _discInfo(ctx) {
  const pendingInspections = (ctx.inspections || []).filter((record) => record.status === 'pending');
  const overdueInspections = ctx.overdueInspectionRecords || [];
  return [
    _section('考勤异常', [..._absenceRows(ctx), ..._makeupRows(ctx)].slice(0, 3), '暂无考勤异常'),
    _section('考察', [..._inspectionRows(overdueInspections), ..._inspectionRows(pendingInspections)].slice(0, 3), '暂无考察'),
    _section('复盘', _reviewRows(ctx), '暂无复盘'),
  ].join('');
}

function _leaderInfo(ctx) {
  return [
    _section('本组活动', _activityRows(ctx.activities), '近期暂无本组活动'),
    _section('组员进展', _memberRows(ctx.memberRows), '暂无组员进展'),
    _section('考勤异常', _absenceRows(ctx), '暂无考勤异常'),
  ].join('');
}

function _visitorInfo(ctx) {
  const pendingInspections = (ctx.inspections || []).filter((record) => record.status === 'pending');
  return [
    _section('我的活动', _activityRows(ctx.activities), '近期暂无活动'),
    _section('我的专班', _taskforceRows(ctx.taskforces), '暂无在办专班'),
    _section('我的考察', _inspectionRows([...(ctx.overdueInspectionRecords || []), ...pendingInspections]).slice(0, 3), '暂无考察'),
  ].join('');
}

const BUILDERS = {
  'org-commissioner': _orgInfo,
  'prop-commissioner': _propInfo,
  'disc-commissioner': _discInfo,
  leader: _leaderInfo,
  visitor: _visitorInfo,
};

/** 角色动态卡。角色未登记时返回空串，不猜内容。 */
export function renderRoleInfo({ role, ctx }) {
  const build = BUILDERS[role];
  if (!build) return '';
  const readOnly = readonlyMeta('insight', { role });
  return `<section class="card rounded-xl card-standard" aria-labelledby="wo-info-title" data-wo-layer="info">
    ${renderCardHeader({
      title: '动态',
      titleId: 'wo-info-title',
      meta: `${ROLE_LABELS[role] || ''} · ${esc(readOnly)}`,
    })}
    ${build(ctx)}
  </section>`;
}

/** 待办 / 动态共用一个 stack-section（块数与既有基线一致）；infoFirst 决定左右顺序。 */
export function renderTaskInfoGrid({ taskCardHtml, infoCardHtml, infoFirst = false, role }) {
  const cards = infoFirst ? `${infoCardHtml}${taskCardHtml}` : `${taskCardHtml}${infoCardHtml}`;
  return `<div class="stack-section" data-wo-layer="task-info" data-wo-role="${esc(role)}">
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">${cards}</div>
  </div>`;
}
