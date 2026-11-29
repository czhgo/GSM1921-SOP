// role: [工程师]+[AI]
// entries/tabs/org/taskforce-tab-core.js — 专班共享读取 helper 与抽屉定位态（S4 批次 667 自 taskforce-tab.js 切出）
// 边界：成员 / 贡献行归一与只读解析；`_tfOpenId` 经 getter/setter 共享（避免拆件后跨模块改 import 绑定）。零同目录 import。

// role: [工程师]+[AI]
// 组织委员工作台 Tab：专班管理（T-279 M3 拆分，照 M2 样板）
// 看板式专班全生命周期管理 + 发布招募表单 + 专班详情（活动进展已迁出，见下）。
// 私有状态（PersonPicker 实例）随模块自持；共享数据（taskforce 分类）经 ctx 传入。
// 2026-10-20 第三轮 IA 判例④：活动视图已迁至「活动日历」页，本页不再消费 ctx.activities。

import { setState } from '../../../core/base/state.js?v=20261120a';
import { TaskForceRecordStore, isTaskforceOrganizer } from '../../../services/activity/taskforce.js?v=20261120a';
import { legacyParticipantAssignmentRows, workgroupMembers } from '../../../services/activity/workgroup-members.js?v=20261120a';
import { SignupStore, resolveSignupReviewer, SignupStatus, SIGNUP_ROLE_LABELS, SIGNUP_STATUS_LABELS } from '../../../services/activity/signup.js?v=20261120a';
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { loadTaskforceReviews, addTaskforceReview } from '../../../services/governance/review.js?v=20261120a';
import { TodoStore, TodoSourceType, TodoCategory, TodoActionType } from '../../../services/governance/todo.js?v=20261120a';
import { NoticeStore } from '../../../services/governance/notice.js?v=20261120a';
import { mockDB, ReviewStatus, isTaskforceTerminalStatus, isTaskforceActiveStatus, TASKFORCE_TERMINAL_STATUSES, TASK_TERMINAL_STATUSES, OUTPUT_TERMINAL_STATUSES } from '../../../core/domain/domain.js?v=20261120a'; // IA-C3 收敛单写入口 2026-09-06：ParticipationLevel 随考察写入口移除
import { persist } from '../../../data/data-adapter.js?v=20261120a';
import { settleWrites } from '../../../core/session/pending-writes.js?v=20261120a';
import { showToast, escHtml as esc, getBasePath, todayLocal, flashHighlight, smoothScroll, describeWriteError } from '../../../core/base/utils.js?v=20261120a';
import { generateId } from '../../../core/base/id.js?v=20261120a';
import { solidAccentStyle } from '../../../core/domain/constants.js?v=20261120a';
import { PersonPicker } from '../../../components/governance/pickers/pickers.js?v=20261120a';
import { renderWorkgroupPermissionEditor, readWorkgroupPermissionEditor } from '../../../components/governance/panels/workgroup-permissions.js?v=20261120a';
import { renderWorkgroupMemberEditor, bindWorkgroupMemberEditor } from '../../../components/governance/panels/workgroup-member-editor.js?v=20261120a';
import { getAdapter } from '../../../data/data-adapter.js?v=20261120a';
// 批次 524（F · 输入单一源）：recordFormShell ＋ 布局中立的控件积木（只出控件本体，不套 label / 外边距）
import { recordFormShell, textInput, selectInput } from '../../../components/ui/forms.js?v=20261120a';
import { listActiveGroups } from '../../../services/member/party-group.js?v=20261120a';
// 「本位」nudge 确认弹窗（2026-09-23 支书裁定 · 单一源 = components/ui/modal.js::confirmNudge）
// U-05：招募浮窗原为手写 overlay/panel（无 dialog 语义 / 无焦点接管）→ 改走同一组件的 openModal。
import { confirmNudge, confirmWriteWithoutGrant, openModal, closeModal, setModalBusy, confirmDanger } from '../../../components/ui/modal.js?v=20261120a';
// 转交组织者（SOP-G-2-② · 2026-10-01 批次 327 · 支书裁「乙：直接转交 ＋ 留痕」）：判据 / 写口 /
//   弹窗单一源＝`components/governance/panels/organizer-transfer.js`（本台只挂入口，不复制一份实现）。
import { canTransferOrganizer, openOrganizerTransfer, organizerOf } from '../../../components/governance/panels/organizer-transfer.js?v=20261120a';
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';
// 人×项目矩阵单一源（支书 2026-09-14 裁定：把宽表推广到其它二元关系域 → 本批「专班报名」域）
import { renderRelationMatrix } from '../../../components/ui/relation-matrix.js?v=20261120a';
import { getPersonName, PersonStore } from '../../../services/member/person.js?v=20261120a';
// 统一检索引擎（2026-09-13 表格统一化批次 A）：报名名单等按人段落接入关键词 + 分面
import { renderFilteredList, personKeyword, personFacets, roleLabelOf } from '../../../components/ui/list-filter.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 专班赋权（2026-10-25 IA 62→45）：自支书台「活动管理」整卡迁回本位——实现单一源仍是
//   `secretary/assign-tab.js::mountTaskforceProjectAuth`（本页只给落点宿主，不复制表单）。
import { mountTaskforceProjectAuth } from '../secretary/assign-tab.js?v=20261120a';
// Task 6：本台「专班管理」是对象所属工作台 ⇒ locate（同页面板 + 「打开完整页」）。
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';

// 抽屉当前打开的工作组 id + 详情 ctx（drawer 写、blocks 读；ESM 导入绑定只读 ⇒ 统一走存取器）
let _tfOpenId = null;
let _tfDetailCtx = null;
export function getTfOpenId() { return _tfOpenId; }
export function setTfOpenId(v) { _tfOpenId = v; }
export function getTfDetailCtx() { return _tfDetailCtx; }
export function setTfDetailCtx(v) { _tfDetailCtx = v; }

export function _tfById(tfId) {
  return TaskForceRecordStore.getAll().find(r => r.id === tfId) || null;
}

export function _tfAssignsOf(tf) {
  return workgroupMembers(tf.members);
}

export function _tfLegacyRowsOf(tf) {
  return legacyParticipantAssignmentRows(tf.members);
}

export function _tfAllRowsOf(tf) {
  return Array.isArray(tf.members) ? tf.members.filter((member) => member?.personId) : [];
}

// 贡献条目兼容两种形态：种子字符串摘要 / B批对象条目 {id,desc,by,at,verifiedStatus?}
export function _tfContribTextOf(c) {
  return typeof c === 'string' ? c : (c && (c.desc || c.description || c.title)) || (typeof c === 'string' ? c : JSON.stringify(c));
}
export function _tfContribMetaOf(c) {
  if (!c || typeof c === 'string') return '';
  const bits = [];
  if (c.by) bits.push(getPersonName(c.by));
  if (c.at) bits.push(String(c.at).slice(0, 16).replace('T', ' '));
  return bits.length ? ' · ' + bits.join(' ') : '';
}
// B批 R3-3：对象条目核验态徽标（字符串摘要=历史只读，无核验态）
export function _tfContribStatusOf(c) {
  if (!c || typeof c !== 'object' || !c.id) return '';
  if (c.verifiedStatus === 'approved') {
    return `<span class="text-[11px] px-1.5 py-0.5 rounded-full bg-green-50 text-green-700">已入档${c.verifiedBy ? ' · 核验人 ' + getPersonName(c.verifiedBy) : ''}</span>`;
  }
  if (c.verifiedStatus === 'rejected') {
    return `<span class="text-[11px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-700">已退回${c.rejectNote ? ' · ' + c.rejectNote : ''}</span>`;
  }
  return '<span class="text-[11px] px-1.5 py-0.5 rounded-full bg-amber-50 text-[var(--status-warning-text)]">待核</span>';
}

export function _tfSubsData(tfId) {
  const rec = (mockDB.tfSubRecords && mockDB.tfSubRecords[tfId]) || { inspection: [], materials: [] };
  return { inspection: rec.inspection || [], materials: rec.materials || [] };
}
export function _tfSaveSubs(tfId, tfSubs) {
  mockDB.tfSubRecords = { ...(mockDB.tfSubRecords || {}), [tfId]: tfSubs };
  persist();
}

/** 子记录表（统一检索引擎 table 模式）：返回块壳 shellHtml + 表格件 table/rowHtml（供 renderFilteredList 消费） */
export function _tfSubTableHtml(type, items, readOnly) {
  const label = type === 'inspection' ? '考察记录' : '材料记录';
  const tone = type === 'inspection' ? 'amber' : 'info';
  const fields = type === 'inspection'
    ? [{ key: 'person', label: '被考察人' }, { key: 'content', label: '考察内容' }, { key: 'result', label: '考察结论' }, { key: 'time', label: '时间' }]
    : [{ key: 'name', label: '材料名称' }, { key: 'author', label: '提交人' }, { key: 'note', label: '备注' }, { key: 'time', label: '时间' }];
  const cellOf = (item, key) => {
    if (key === 'time') return (item.recordedAt || '').slice(0, 16).replace('T', ' ') || '-';
    return item[key] || '-';
  };
  return {
    shellHtml: `
    <div class="mt-3">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <h5 class="text-xs font-bold font-title-cn tint-text" data-tone="${tone}">${label} (${items.length})</h5>
        ${readOnly
          ? '<span class="text-[11px] text-[var(--status-warning-text)] text-right">专班考察请统一到组织台『人才库』页底「录入考察」录入</span>'
          : `<button class="tint-action sub-add-btn text-xs px-3 py-1.5" data-tone="${tone}" data-type="${type}">+ 添加</button>`}
      </div>
      <div id="tf-sub-host-${type}"></div>
    </div>`,
    table: {
      responsive: true,
      headHtml: `<tr>
            ${fields.map(f => `<th scope="col">${f.label}</th>`).join('')}
            ${readOnly ? '' : '<th scope="col" class="w-12">操作</th>'}
          </tr>`,
      colSpan: fields.length + (readOnly ? 0 : 1),
    },
    // 行 HTML 原样；删除按数组原下标（引擎只传当页下标，故取 items.indexOf）
    rowHtml: (item) => `
    <tr>
      ${fields.map(f => `<td data-label="${f.label}" class="text-gray-700">${cellOf(item, f.key)}</td>`).join('')}
      ${readOnly ? '' : `<td data-label="操作" class="text-center"><button class="btn-outline btn-sm sub-del-btn" data-type="${type}" data-idx="${items.indexOf(item)}">删除</button></td>`}
    </tr>`,
  };
}

