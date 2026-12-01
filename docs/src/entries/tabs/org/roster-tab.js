// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  组织委员工作台 Tab：成员名册（立项⑥ B波，2026-09-06；C 批成员变更确认复核接线）
// ════════════════════════════════════════════════════════════════
//  支书口径：名册全面网页化——网页上直接 新增/编辑 成员、改 分组/发展阶段/在册滞留、
//  移出（历史记录经支书确认转「已转出」，不删不匿名）。操作双形态持久（A波 PersonStore 写口已就绪：
//  saveMember/removeMember，mock 持久 / api users 落库——本 Tab 只消费、不重复实现）。
//
//  C 批（R4-1/R4-2/R4-3，支书裁定，2026-09-06）：
//   · 发展阶段 / 在册滞留 = 组织委员发起 → 支书确认生效（双层留痕、可退回）——
//     提交经 member-confirmation.submitMemberChange，生效前行格显示「待确认」；
//     C①-补（2026-09-10，**2026-09-28 服务端化**）：阶段变更时同源落档「进入当前阶段日期」为成员档案字段
//     `developStageSince`（原为本机键 gsm1921-dev-stage-overrides，已降级为遗留键），
//     恢复组织台发展节点提醒派生；
//   · 「移出」（2026-09-14 批次 25 起）= member-flow.js::registerOutflow（登记即生效）：
//     单人即登记流出（软标记移出 + 账号停用 + 记台账 + 留痕），原考勤/考察历史保留、可撤销；
//     旧「有历史 → 报支书确认（转「已转出」）」分支随流出登记即生效一并移除。
//
//  2026-09-13（支书 grill-me 面谈定案「模态内分流」）：
//   行内不再就地编辑；行内「编辑」统一打开成员档案编辑模态 components/governance/pickers/person-edit-modal.js——
//   模态内按写路径分组：姓名/学号/党小组（档案属性）直改即时生效；发展阶段/在册状态/在册备注
//   （制度变更）报支书确认后生效，逐行小标区分「立即生效」/「报支书确认」。本 Tab 仅保留入口
//   与「待确认」可见性（listPendingConfirmations）。
//
//  2026-09-14（批次 25，支书裁定「成员流动」复式台账）：原「成员流动」面板（名册卡之后）——流入/流出登记
//   （登记即生效）、对账行、台账表、撤销。**2026-09-28 批次 220 · R10：该面板已拆为独立 tab**（org/member-flow-tab.js，
//   判据＝一 tab 一问：名册答「有谁」、流动答「人怎么变」）⇒ 本 tab 只保留名册与行内「移出」这一行操作。
//   名册行内「移出」仍走 member-flow.js::registerOutflow（单人即登记流出：软标记移出 + 账号停用 + 记台账 + 留痕）。
//   硬规范：台账筛选/分页统一走检索引擎 components/ui/list-filter.js（迁移至「成员流动」tab 后仍适用）；
//   登记流出选人用 PersonPicker（同上）；登记/撤销角色门 = canRegisterFlow（组织委员 + 支书/副支书）。
//
//  本 Tab 职责边界（与「人才库」talent-tab 分工，避免重复建设）：
//   · 人才库 = 成员浏览 + 考察记录画像 + 成员状态详情维护（保持现状，不动）；
//   · 成员名册 = 名单管理主位：新增成员、经模态编辑档案、移出（成员变更确认复核链路）。
//     两处编辑同一数据链（PersonStore + roster 覆盖层），
//     任一改动即被应到口径（纪检考勤/支书复核卡）与对方界面读到。
//  数据/枚举单一源：PersonStore.getMembers（含 members 持久覆盖层 + 预览叠加）；
//    党小组 = services/member/party-group.js::groupOptions()（活组，按 seq 升序；运行时为准，禁写死组名）；
//    发展阶段 = org-base-data-preview 的 DEVELOP_STAGE_OPTIONS（由静态种子派生，禁造新枚举）；
//    在册状态 = core/domain/constants.js.RESIDENCE（单一源）。
//  在册滞留写链（与纪检/支书复核同源，防覆盖层与档案互相遮蔽）：
//    支书确认生效时先 roster.saveResidenceChange（RESIDENCE_KEY 覆盖 + 留痕）→ 再 saveMember 镜像进档案。
// ════════════════════════════════════════════════════════════════

import { PersonStore, getPersonName } from '../../../services/member/person.js?v=20261120a';
import { getRosterStats, getResidenceOf } from '../../../services/member/roster.js?v=20261120a';
import { listPendingConfirmations } from '../../../services/member/member-confirmation.js?v=20261120a';
import { DEVELOP_STAGE_OPTIONS } from '../../../services/branch/org-base-data-preview.js?v=20261120a';
// 党小组常态清单唯一来源（活组、按 seq 升序；新增/改名/解散后随渲染即时可见）
import { groupOptions } from '../../../services/member/party-group.js?v=20261120a';
import { AuthStore, currentUserId } from '../../../services/core/auth.js?v=20261120a';
// Q-21-3 收敛（2026-09-13）：在册状态枚举单一源 = core/domain/constants.js（原经 roster.js 转出）
import { ROLE_LABELS, RESIDENCE } from '../../../core/domain/constants.js?v=20261120a';
import { showToast, escHtml as esc, getBasePath, smoothScroll, flashHighlight } from '../../../core/base/utils.js?v=20261120a';
// 批次 540 波次 1：待办跳转的成员定位目标（roster→member）
import { PendingTarget } from '../../../core/session/pending-target.js?v=20261120a';
import { openModal, closeModal } from '../../../components/ui/modal.js?v=20261120a';
import { openFormModal } from '../../../components/ui/modal-form.js?v=20261120a';
// 统一成员档案编辑模态（成员名册行内「编辑」入口；模态内按字段分流：档案属性立即生效 / 制度变更报支书确认）
import { openPersonEditModal } from '../../../components/governance/pickers/pickers.js?v=20261120a';
// 纯逻辑（可单测）：新增表单校验
import { validateMemberForm } from '../../../services/member/roster-ui-logic.js?v=20261120a';
// `D-788` / `V-10b` 第三批（2026-10-05 · 支书圈「甲：粘贴/CSV ＋ 预览」）：自我描述批量导入服务
//   （纯函数：解析 → 表头关键词映射 → 净化 → 与名册匹配 → 预览；本模块不落库，确认由本 tab 逐行走 saveMember）
import { buildSelfProfileImport } from '../../../services/member/self-profile-import.js?v=20261120a';
// 统一检索引擎（2026-09-13 表格统一化批次 A）：名册列表接入关键词 + 分面（≤8 行引擎自动不渲染检索条）
// 2026-10-20 第三轮 IA 判例⑤：名册是核对表而非标签墙 ⇒ 4 组 chip（约 20 枚）收回
//   「搜索 + 党小组 / 发展阶段 / 在册状态 三个下拉」；角色是低频维度、不进主行（改在个人档案看）。
import { renderFilteredList, personKeyword, personFacets } from '../../../components/ui/list-filter.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';
// 成员流出登记（行内「移出」＝登记即生效）：2026-09-28 批次 220 · R10 拆分后，本 tab 只留「移出」这一
//   行操作；「成员流动」面板（登记流入 / 登记流出 / 对账行 / 台账表 / 撤销）已拆到独立 tab（org/member-flow-tab.js）。
import { registerOutflow } from '../../../services/member/member-flow.js?v=20261120a';
// 支部归属解析（当前操作人 → 支部 id）：台账/对账/登记同支部口径
import { getBranchIdOfPerson } from '../../../services/branch/branch.js?v=20261120a';
// 自定义圆角下拉增强（select.input-flat.text-xs → cs-trigger；与全局 observer 幂等）
import { enhanceSelects } from '../../../components/ui/custom-select.js?v=20261120a';

// 模块级 ctx 缓存：行内保存/删除/新增后整页刷新复用首次渲染的 accent
let _ctx = null;

// `D-788` / `V-10b` 第三批（2026-10-05）：自我描述「粘贴 / CSV 导入」草稿——
//   仅存**已解析预览**（未落库）；交互就地改 DOM，不触发整页重渲染（textarea 内容天然保态）。
let _spDraft = null;

/** 发展阶段展示排序（仅排序用，值仍出自 DEVELOP_STAGE_OPTIONS，不新增枚举） */
const STAGE_ORDER = ['正式党员', '预备党员', '发展对象', '积极分子'];

/** 名册主行只保留三个下拉维度（角色降级为档案字段，不进筛选行）——判例⑤的控件清单单一源。 */
const ROSTER_FACET_KEYS = ['partyGroup', 'developStage', 'residenceStatus'];

/** 名册分面（在册状态用固定枚举 + 读取 `getResidenceOf`）：
 *  自动派生会因「全部在校」而把该维度判成空值隐藏，且忽略留痕覆盖层；
 *  固定两项既保证三个下拉恒在，也与行内显示（getResidenceOf）同源。 */
const ROSTER_FACETS = personFacets()
  .filter((facet) => ROSTER_FACET_KEYS.includes(facet.key))
  .map((facet) => (facet.key === 'residenceStatus'
    ? {
      ...facet,
      label: '在册状态',
      options: [
        { value: RESIDENCE.CAMPUS, label: '在校' },
        { value: RESIDENCE.DETAINED, label: '滞留' },
      ],
      get: (person) => getResidenceOf(person).residenceStatus || RESIDENCE.CAMPUS,
    }
    : facet));

/** 支部层成员（党委组织员（组织级角色）不属于支部，不参与名册管理） */
function _branchMembers() {
  return PersonStore.getMembers().filter(p => p.branchId !== null && p.branchId !== undefined);
}

/** 操作人（审计/留痕 updatedBy；P1-11：失效会话 → null，禁止回落到组织委员 p11） */
function _actorId() {
  return currentUserId();
}

/** 写口取操作人：无登录人 → 提示重新登录并拒绝写入（宁可不写，也不记到别人名下） */
function _requireActor() {
  const id = _actorId();
  if (!id) showToast('error', '登录态已失效，请重新登录');
  return id;
}

/** 操作人角色（成员流动登记权限门 canRegisterFlow 入参） */
function _actorRole() {
  return AuthStore.getCurrentUser()?.role || null;
}

/** 当前操作人所属支部 id（台账/对账/登记同支部口径；无档案兜底 br-b1，与数据层缺省一致） */
function _branchId() {
  return getBranchIdOfPerson(_actorId());
}

/** 待支书确认索引（一致性刷新：渲染/移出共用同一来源 listPendingConfirmations）
 *  · out 集为**存量兼容**（Q-23-6，批次 29 复核保留）：移出改「登记即生效」（批次 26）后不再产生
 *    transferOut pending，但旧版落库请求经 localStorage 跨刷新仍会出现在队列里，
 *    故保留行内「移出待确认」小标与上方汇总计数，与 member-confirmation 的存量分支同源。 */
function _pendingMap() {
  const pends = listPendingConfirmations();
  return {
    stage: new Set(pends.filter(r => r.action === 'developStage').map(r => r.personId)),
    res: new Set(pends.filter(r => r.action === 'residence').map(r => r.personId)),
    out: new Set(pends.filter(r => r.action === 'transferOut').map(r => r.personId)),
    list: pends,
  };
}

// ════════════════════════════════════════════════════════════════
//  渲染入口
// ════════════════════════════════════════════════════════════════

export function renderContent(ctx) {
  _ctx = ctx || _ctx;
  const container = document.getElementById('org-tab-content');
  if (!container) return;

  const members = _branchMembers();
  const stats = getRosterStats({ type: '支部党员大会' }); // 支部三会+党课统一口径
  // 组统计以活组清单（groupOptions）为准；未分组 = 档案 partyGroup 为空（不属任何党小组）
  const groupStats = groupOptions().map(g => ({ g, s: getRosterStats({ type: '党小组会', groupId: g }) }));
  const ungroupedCount = members.filter(p => !p.partyGroup).length;
  const pend = _pendingMap();
  const pendParts = [];
  if (pend.stage.size) pendParts.push(`阶段变更 ×${pend.stage.size}`);
  if (pend.res.size) pendParts.push(`在册状态 ×${pend.res.size}`);
  if (pend.out.size) pendParts.push(`移出 ×${pend.out.size}`);

  // B12（2026-10-20）：原顶部独立统计卡与名册列表卡分离 ⇒ 统计并入列表卡头，只留一行摘要
  //   （在册 / 党员 / 待办），名册列表首屏可见；应到与分组明细收进卡头折叠区，低频查阅不占首屏。
  //   导入入口（_spImportHtml）仍在卡尾、默认收起，不进入首屏。
  container.innerHTML = `
    ${renderTabHeader({ title: '成员名册', description: '支部在册成员、党小组与在册状态维护。' })}
    <div class="space-y-4">
      <div class="card rounded-xl p-4 overflow-x-auto" id="roster-list-card">
        ${renderCardHeader({
          title: '在册成员',
          meta: `在册 ${members.length} · 党员 ${stats.partyTotal} · 待办 ${pend.list.length}`,
          actions: '<button id="roster-add-btn" type="button" class="btn-accent-soft text-xs px-3 py-1.5 whitespace-nowrap" style="cursor:pointer;">＋ 新增成员</button>',
        })}
        <details class="mb-3 rounded-lg border border-gray-100 bg-gray-50/50 px-3 py-2">
          <summary class="text-xs text-gray-600 cursor-pointer select-none">应到与待确认明细</summary>
          <div class="mt-2 flex items-center gap-x-4 gap-y-1 flex-wrap text-xs">
            <span class="px-2 py-1 rounded-full bg-white border border-gray-100"><span class="font-medium text-gray-700">支部应到 ${stats.expected} 人</span></span>
            ${groupStats.map(x => `<span class="text-gray-500">${esc(x.g)}应到 <span class="text-gray-700 font-medium">${x.s.expected}</span><span class="text-gray-500">/${x.s.partyTotal}</span></span>`).join('')}
            <span class="text-gray-500">未分组 <span class="text-gray-700 font-medium">${ungroupedCount}</span> 人</span>
            <a href="${getBasePath()}settings.html#domain-org" class="text-gray-500 hover:text-gray-700 transition-colors">滞留集中复核窗口 → 组织职责参数（设置）</a>
          </div>
          ${pendParts.length ? `
          <div class="flex items-center gap-1.5 flex-wrap mt-2">
            <span class="text-xs text-gray-500">待支书确认：</span>
            ${pendParts.map(t => badgeHtml(t, 'warning')).join('')}
          </div>` : ''}
        </details>
        <div id="roster-list-host"></div>
      </div>

      ${_spImportHtml()}
    </div>
  `;

  container.querySelector('#roster-add-btn')?.addEventListener('click', _openAddForm);
  // 统一检索引擎：关键词（姓名/学号）+ 三个下拉（党小组 / 发展阶段 / 在册状态）。
  // 2026-10-20 第三轮 IA 判例⑤：原 4 组 chip（约 20 枚按钮）把名册推下首屏；改回引擎默认的
  //   dropdown 形态（`.lf-select`，由全局 enhanceSelects 增强为圆角下拉）。少一次「值已在屏上」
  //   的便利，换来首屏约 60px（桌面）/ 120px（390px）与更低的误点率。
  const host = container.querySelector('#roster-list-host');
  renderFilteredList(host, {
    stateKey: 'org-roster-table',
    rows: members,
    keyword: personKeyword(),
    facets: ROSTER_FACETS,
    countUnit: '人',
    emptyMessage: members.length ? '无匹配成员' : '暂无成员',
    // 2026-11-04 Task 3.2：名册改**语义表格**——列头用 <th scope="col"> 与数据格关联；
    //   ≤640px 走既有 `data-responsive="cards"`（每格 `data-label` 带字段名），不再用 div 模拟表格。
    table: {
      colSpan: 6,
      responsive: true,
      className: 'data-table--fixed',
      // 2026-11-07 批次 535（SD-512 / 空间）：定宽列模板，避免「在册状态」被挤成竖排。
      colgroupHtml: `<colgroup>
            <col style="width:20%">
            <col style="width:12%">
            <col style="width:20%">
            <col style="width:16%">
            <col style="width:14%">
            <col style="width:18%">
          </colgroup>`,
      headHtml: `<tr>
            <th scope="col">姓名</th>
            <th scope="col">党小组</th>
            <th scope="col">发展阶段</th>
            <th scope="col">在册状态</th>
            <th scope="col">滞留备注</th>
            <th scope="col">操作</th>
          </tr>`,
    },
    rowHtml: (p) => _rowHtml(p, _pendingMap()),
  });
  _bindList(host);
  _bindSpImport(container);

  enhanceSelects(container);
  _consumePendingTarget(container);
}

/**
 * 批次 540：消费待办跳转目标（kind=member；roster→member 契约落点）。
 * 命中 → 滚动 + 闪烁该成员行；缺 id / 未命中 → 页内显式提示（不静默落页顶）。
 */
function _consumePendingTarget(container) {
  const pending = PendingTarget.peek();
  if (!pending || pending.tab !== 'roster') return;
  const target = PendingTarget.consume();
  const row = target.id ? container.querySelector(`tr[data-person-id="${target.id}"]`) : null;
  if (row) {
    smoothScroll(row, { block: 'center' });
    flashHighlight(row);
    return;
  }
  container.querySelectorAll('[data-nav-target-missing]').forEach((el) => el.remove());
  const hint = document.createElement('div');
  hint.dataset.navTargetMissing = '1';
  hint.setAttribute('role', 'status');
  hint.className = 'card rounded-xl p-3 mb-4 text-xs text-[var(--status-warning-text)] bg-amber-50 border border-amber-200';
  hint.textContent = target.id
    ? '未定位到具体条目（该成员可能已移出本支部名册）。'
    : '未定位到具体条目（本次跳转未带对象编号），已落到成员名册顶部。';
  container.prepend(hint);
}

/** 「待确认」小标（阶段/在册 pending 时显示；行内对应格下方） */
function _pendingPill(text, title) {
  return badgeHtml(text, 'warning', { extraClass: 'whitespace-nowrap', title: esc(title) });
}

/** 名单行（只读展示；编辑统一走成员档案模态，pending 显示「待确认」小标） */
function _rowHtml(p, pend) {
  const rs = getResidenceOf(p);
  const detained = rs.residenceStatus === RESIDENCE.DETAINED;
  const roleLabel = p.role && p.role !== 'participant' ? (ROLE_LABELS[p.role] || p.role) : '';
  const stagePend = pend.stage.has(p.id);
  const resPend = pend.res.has(p.id);
  const outPend = pend.out.has(p.id);
  return `
    <tr class="roster-row" data-person-id="${esc(p.id)}">
      <td data-label="姓名" class="min-w-0">
        <div class="text-sm font-medium text-gray-800 flex items-center gap-1.5 min-w-0">
          <span class="truncate">${esc(getPersonName(p.id))}</span>
          ${detained ? badgeHtml('滞留', 'warning', { extraClass: 'flex-shrink-0', title: esc(rs.residenceNote || '滞留：组织关系保留、应到剔除、通知照发') }) : ''}
        </div>
        ${roleLabel ? `<div class="text-xs text-gray-500 truncate">${esc(roleLabel)}</div>` : ''}
      </td>
      <td data-label="党小组" class="text-gray-800 truncate"><span class="text-xs">${p.partyGroup ? esc(p.partyGroup) : '<span class="text-gray-500">未分组</span>'}</span></td>
      <td data-label="发展阶段" class="min-w-0">
        <div class="flex flex-col gap-0.5 min-w-0">
          <span class="text-xs text-gray-800 truncate">${esc(p.developStage || '未登记（组织委员可在名册补）')}</span>
          ${stagePend ? _pendingPill('阶段变更·待确认', '待支书确认') : ''}
        </div>
      </td>
      <td data-label="在册状态" class="min-w-0">
        <div class="flex flex-col gap-0.5 min-w-0">
          <span class="text-xs truncate ${detained ? 'text-[var(--status-warning-text)]' : 'text-gray-800'}">${esc(rs.residenceStatus)}</span>
          ${resPend ? _pendingPill('在册状态·待确认', '待支书确认') : ''}
        </div>
      </td>
      <td data-label="滞留备注" class="text-gray-600 truncate" title="${esc(rs.residenceNote || '')}"><span class="text-xs">${esc(rs.residenceNote || '—')}</span></td>
      <td data-label="操作" class="whitespace-nowrap">
        <div class="flex items-center justify-end gap-1.5">
          <button type="button" class="btn-outline border border-gray-200 roster-edit btn-sm whitespace-nowrap" data-person-id="${esc(p.id)}" style="cursor:pointer;">编辑</button>
          <a href="${getBasePath()}person.html?id=${encodeURIComponent(p.id)}" class="btn-outline border border-gray-200 btn-sm whitespace-nowrap" style="text-decoration:none;">档案</a>
          ${outPend
            ? `<button type="button" class="btn-outline roster-del btn-sm whitespace-nowrap" data-person-id="${esc(p.id)}" title="已报送支书确认移出，处理完成前不可重复发起" disabled style="cursor:not-allowed;">移出待确认</button>`
            : `<button type="button" class="btn-danger roster-del btn-sm whitespace-nowrap" data-person-id="${esc(p.id)}" style="cursor:pointer;">移出</button>`}
        </div>
      </td>
    </tr>`;
}

/** 发展阶段选项按党建习惯排序（正式→预备→发展对象→积极分子；值集仍=种子派生） */
function _orderedStages() {
  return [...DEVELOP_STAGE_OPTIONS].sort((a, b) => {
    const ia = STAGE_ORDER.indexOf(a);
    const ib = STAGE_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}

/** 绑定名单卡交互（事件委托，随引擎筛选重渲染仍有效）：行内「编辑」→ 档案模态 / 「移出」→ 二次确认 */
function _bindList(root) {
  root.addEventListener('click', (e) => {
    const edit = e.target.closest('.roster-edit');
    if (edit) { _openEdit(edit.dataset.personId); return; }
    const del = e.target.closest('.roster-del');
    if (del) _askRemove(del.dataset.personId);
  });
}

/**
 * 行内「编辑」→ 统一成员档案编辑模态（防张冠李戴：模态按 personId 现取档案真相）。
 * 模态内按字段分流：姓名 / 届别 / 党小组立即生效（学号即人员主键，只读，改名走党委受控入口）；
 * 发展阶段 / 在册状态 / 在册备注报支书确认。
 * onSaved 重新渲染本表（回现值 + 刷新「待确认」小标）。
 */
function _openEdit(personId) {
  openPersonEditModal({
    personId,
    focusFields: ['name', 'enrollYear', 'partyGroup', 'developStage', 'residenceStatus', 'residenceNote'],
    sourceLabel: '成员名册',
    onSaved: () => renderContent(_ctx),
  });
}

// ════════════════════════════════════════════════════════════════
//  `D-788` / `V-10b` 第三批：自我描述「粘贴 / CSV 导入」（问卷批量回收）
//  支书口径（2026-10-05 圈「甲：粘贴/CSV ＋ 预览」）：表格整块粘贴 → 解析 → 预览 → 确认逐人落库。
//   · 解析 / 净化 / 匹配全在服务层（services/member/self-profile-import.js，纯函数、可单测）；
//   · 本区只负责：读输入 → 渲染预览表 → 逐行确认（matched 行走 PersonStore.saveMember({id,selfProfile})，
//     与「我的自我描述」本人自填走**同一写口**，服务端靶向判据已放行本人/组织委员）。
//   · 只导入 status==='matched' 的行；empty / unmatched / ambiguous 在预览标出原因、不落库。
// ════════════════════════════════════════════════════════════════

/** 状态 → 展示色（预览行小胶囊；文案 = 导入可否） */
const SP_STATUS = {
  matched: { text: '可导入', tone: 'success' },
  empty: { text: '无内容', tone: 'neutral' },
  unmatched: { text: '未匹配', tone: 'warning' },
  ambiguous: { text: '重名', tone: 'warning' },
};

/** 导入区 HTML（阅读型折叠 · 原生 details；默认收起，避免名册主视图被批量工具挤占）
 *  2026-10-25 Task 3：标题在 summary 外（兄弟 H3），summary 只用 aria-labelledby 关联；
 *  折叠态在 `open` 属性上，不再用 `.hidden`。 */
function _spImportHtml() {
  return `
    <div class="card rounded-xl p-4 disclosure-host" id="roster-sp-import-card">
      <h3 class="disclosure__title" id="roster-sp-title">导入自我描述（粘贴 / CSV）<span class="disclosure__meta">问卷批量回收 · 预览后逐人落库</span></h3>
      <details class="disclosure" id="roster-sp">
        <summary class="disclosure__summary" id="roster-sp-toggle" aria-labelledby="roster-sp-title"></summary>
        <div id="roster-sp-panel" class="disclosure__body space-y-2">
          <p class="text-xs text-gray-500">从问卷后台「导出」表格后，整块复制（含表头行）粘贴到此框（另存为 CSV 后复制亦可）；首行须为列名，且含「姓名」或「学号」列用于匹配。</p>
          <p class="text-xs text-gray-500">解析后先核对预览，只导入「可导入」行；未匹配 / 重名 / 无内容的行会标出原因，可补全后重试。</p>
          <textarea id="roster-sp-text" class="input-flat w-full text-xs" rows="5" placeholder="在此粘贴问卷表格（含表头行；Excel 复制为制表符分隔，CSV 为逗号分隔）…"></textarea>
          <div class="flex flex-wrap items-center gap-2">
            <button id="roster-sp-parse" type="button" class="btn-accent-soft text-xs px-3 py-1.5" style="cursor:pointer;">解析预览</button>
            <button id="roster-sp-clear" type="button" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">清空</button>
            <span id="roster-sp-status" class="text-xs text-gray-500"></span>
          </div>
          <div id="roster-sp-preview"></div>
        </div>
      </details>
    </div>`;
}

/** 预览表（统计条 + 逐行 姓名/学号/匹配/变更字段数/问题 + 确认按钮） */
function _spPreviewHtml(r) {
  const c = r.counts;
  const rows = r.rows.map((row) => {
    const meta = SP_STATUS[row.status] || SP_STATUS.unmatched;
    const who = row.name || row.studentId || '—';
    const problems = (row.problems || []).length
      ? `<span class="text-xs text-[var(--status-warning-text)]">${esc(row.problems.join('；'))}</span>`
      : '<span class="text-xs text-gray-500">—</span>';
    return `
      <div class="grid grid-cols-1 gap-1 md:gap-2 py-1.5 border-b border-gray-50 last:border-b-0 md:items-center md:[grid-template-columns:minmax(96px,1.2fr)_1fr_72px_72px_2fr]">
        <span class="text-xs text-gray-800 truncate">${esc(who)}</span>
        <span class="text-xs text-gray-500 truncate">${esc(row.studentId || '—')}</span>
        ${badgeHtml(meta.text, meta.tone, { extraClass: 'justify-self-start whitespace-nowrap' })}
        <span class="text-xs text-gray-600">${row.status === 'matched' ? `${row.fields} 项` : '—'}</span>
        ${problems}
      </div>`;
  }).join('');
  const n = c.matched;
  return `
    <div class="rounded-lg border border-green-200 bg-white p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs font-semibold text-gray-700">导入预览</p>
        <span class="text-xs text-gray-500">共 ${c.total} 行 · 可导入 <b class="text-green-700">${n}</b> · 未匹配 ${c.unmatched} · 重名 ${c.ambiguous} · 无内容 ${c.empty}</span>
      </div>
      <div class="hidden md:grid text-xs text-gray-500 pb-1 border-b border-gray-100" style="grid-template-columns:minmax(96px,1.2fr) 1fr 72px 72px 2fr;gap:8px;">
        <span>姓名</span><span>学号</span><span>匹配</span><span>变更字段</span><span>问题</span>
      </div>
      <div class="max-h-72 overflow-y-auto">${rows}</div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-gray-500">确认后：仅「可导入」行写入对应成员的自我描述（覆盖其自我描述字段；姓名 / 学号等档案字段不受影响）。</p>
        <button id="roster-sp-confirm" type="button" class="btn-accent px-3 py-1.5 text-xs font-medium" ${n ? '' : 'disabled style="cursor:not-allowed;opacity:.5;"'}>确认导入 ${n} 条</button>
      </div>
    </div>`;
}

/** 绑定导入区（就地改 DOM，不触发整页重渲染 ⇒ textarea 内容与草稿天然保态）
 *  2026-10-25 Task 3：折叠由原生 details 承担，这里不再绑 toggle 点击。 */
function _bindSpImport(container) {
  const panel = container.querySelector('#roster-sp-panel');
  const ta = container.querySelector('#roster-sp-text');
  const status = container.querySelector('#roster-sp-status');
  const host = container.querySelector('#roster-sp-preview');
  if (!panel) return;
  container.querySelector('#roster-sp-clear')?.addEventListener('click', () => {
    if (ta) ta.value = '';
    if (host) host.innerHTML = '';
    if (status) status.textContent = '';
    _spDraft = null;
  });
  container.querySelector('#roster-sp-parse')?.addEventListener('click', () => {
    _spDraft = null;
    if (host) host.innerHTML = '';
    const text = ta ? ta.value : '';
    if (!String(text || '').trim()) {
      if (status) status.textContent = '尚未粘贴问卷表格（含表头行）';
      showToast('info', '尚未粘贴问卷表格 —— 请粘贴含表头行的表格后再解析');
      return;
    }
    const r = buildSelfProfileImport(text, _branchMembers());
    if (!r.ok) {
      if (status) status.textContent = r.reason || '解析未通过';
      showToast('error', r.reason || '解析未通过');
      return;
    }
    _spDraft = r;
    if (host) host.innerHTML = _spPreviewHtml(r);
    if (status) status.textContent = `已解析 ${r.counts.total} 行 · 可导入 ${r.counts.matched} 条`;
    host?.querySelector('#roster-sp-confirm')?.addEventListener('click', _confirmSpImport);
  });
}

/**
 * 确认导入：逐行（仅 `matched`）走 PersonStore.saveMember({ id, selfProfile })——与本人自填同一写口。
 * 逐行 await（不并发）⇒ 逐条结果可归因；任一失败不影响其余，末尾汇总成功/失败。
 */
async function _confirmSpImport() {
  const r = _spDraft;
  if (!r || !r.rows) return;
  const importable = r.rows.filter((row) => row.status === 'matched' && row.personId);
  if (!importable.length) { showToast('error', '没有可导入的行（请检查匹配列与内容）'); return; }
  const by = _requireActor();
  if (!by) return;
  let okN = 0;
  const fails = [];
  for (const row of importable) {
    const res = await PersonStore.saveMember({ id: row.personId, selfProfile: row.selfProfile }, { by });
    if (res && res.ok) okN += 1;
    else fails.push(`${row.name || row.studentId}：${(res && res.reason) || '写入失败'}`);
  }
  // 一条汇总：有失败就报 error（列出成功数与失败项），不得同时报「成功（N 条失败）」和 error
  if (fails.length) {
    showToast('error', `已导入 ${okN} 名成员；${fails.length} 条未写入：${fails.join('；')}`);
  } else if (okN) {
    showToast('success', `已导入 ${okN} 名成员的自我描述`);
  }
  _spDraft = null;
  renderContent(_ctx); // 落库后整页刷新（草稿已清；导入区回到收起态）
}

// ════════════════════════════════════════════════════════════════
//  新增成员（openFormModal；姓名必填，党小组/阶段/在册状态选单枚举与数据一致）
// ════════════════════════════════════════════════════════════════
function _openAddForm() {
  const emptyOpt = { value: '', label: '—' };
  openFormModal({
    id: 'roster-add-member',
    title: '新增成员',
    accentColor: _ctx?.accent || 'var(--app-accent)',
    fields: [
      { key: 'name', label: '姓名', type: 'text', required: true, placeholder: '成员姓名' },
      { key: 'studentId', label: '学号', type: 'text', required: true, placeholder: '如 2400012345' },
      { key: 'enrollYear', label: '届别', type: 'text', placeholder: '如 2026' },
      { key: 'partyGroup', label: '党小组', type: 'select',
        options: [emptyOpt, ...groupOptions().map(g => ({ value: g, label: g }))] },
      { key: 'developStage', label: '发展阶段', type: 'select', required: true,
        options: [{ value: '', label: '请选择发展阶段' }, ..._orderedStages().map(s => ({ value: s, label: s }))] },
      { key: 'residenceStatus', label: '在册状态', type: 'select',
        options: [{ value: RESIDENCE.CAMPUS, label: '在校' }, { value: RESIDENCE.DETAINED, label: '滞留' }] },
      { key: 'residenceNote', label: '滞留备注', type: 'textarea', placeholder: '如：本学期起赴外校交换一学期' },
    ],
    submitLabel: '新增并加入名册',
    onSubmit: (values) => {
      // 学号唯一性：传入既有成员学号清单（非空学号与既有重复 → 拒绝）
      const existingStudentIds = _branchMembers().map(p => p.studentId).filter(Boolean);
      const v = validateMemberForm(values, { existingStudentIds });
      // 6.8：字段级错误（aria-invalid ＋ 聚焦首错）由 openFormModal 的 {ok:false, errors} 契约承接；
      //   另给一条全局提示，保证「点提交 → 有可见反馈」在任何视口/读屏下都成立（不是用 toast 代替字段错误）。
      if (!v.ok) {
        showToast('error', v.message);
        return { ok: false, errors: { [v.field || 'name']: v.message } };
      }
      _addMember(v.value);
      return true;
    },
  });
}

async function _addMember(val) {
  const actorId = _requireActor();
  if (!actorId) return;
  const payload = {
    name: val.name,
    studentId: val.studentId,
    enrollYear: val.enrollYear,
    partyGroup: val.partyGroup,
    developStage: val.developStage,
    residenceStatus: val.residenceStatus,
    residenceNote: val.residenceNote,
  };
  // 新成员直接录入「滞留」→ 档案自带首条留痕（from 在校 → to 滞留），支书复核卡可查
  if (payload.residenceStatus === RESIDENCE.DETAINED) {
    const entry = { from: RESIDENCE.CAMPUS, to: RESIDENCE.DETAINED, updatedBy: actorId, updatedAt: new Date().toISOString() };
    if (payload.residenceNote) entry.note = payload.residenceNote;
    payload.residenceHistory = [entry];
  }
  const r = await PersonStore.saveMember(payload, { by: actorId });
  if (r.ok) {
    showToast('success', `已新增成员「${(r.member && r.member.name) || val.name}」，名册与应到名单即时生效`);
    renderContent(_ctx);
  } else {
    showToast('error', r.reason || '新增失败，请重试');
  }
}

// ════════════════════════════════════════════════════════════════
//  移出名册（二次确认 → registerOutflow：登记即生效，软标记保留历史 + 账号停用 + 记台账）
// ════════════════════════════════════════════════════════════════

function _askRemove(personId) {
  const member = PersonStore.getMembers().find(m => m.id === personId);
  const name = (member && member.name) || personId;
  openModal({
    id: 'roster-del-confirm',
    title: '登记流出（移出名册）',
    accentColor: 'var(--status-error)',
    bodyHtml: `
      <p class="text-sm text-gray-700 mb-2">确认将「${esc(name)}」移出成员名册？</p>
      <p class="text-xs text-gray-500 mb-4">登记即生效：移出名册、账号停用，原考勤与考察历史保留；可在「成员流动」撤销纠正。</p>`,
    footerHtml: `
      <button type="button" data-roster-del-cancel class="btn-outline text-sm px-4 py-1.5" style="cursor:pointer;">取消</button>
      <button type="button" data-roster-del-ok class="btn-danger-solid text-sm px-4 py-1.5">确认登记流出</button>`,
    onMount: (panel) => {
      panel.querySelector('[data-roster-del-cancel]')?.addEventListener('click', () => closeModal('roster-del-confirm'));
      panel.querySelector('[data-roster-del-ok]')?.addEventListener('click', () => {
        closeModal('roster-del-confirm');
        _doRemove(personId, name);
      });
    },
  });
}

async function _doRemove(personId, name) {
  const by = _requireActor();
  if (!by) return;
  const r = await registerOutflow({
    personIds: [personId],
    by,
    role: _actorRole(),
    branchId: _branchId(),
  });
  if (r.movedCount > 0) {
    showToast('success', `已登记流出「${name}」并记入台账（原考勤与考察历史保留，账号停用）`);
    renderContent(_ctx);
  } else {
    const reason = (r.skipped && r.skipped[0] && r.skipped[0].reason) || r.reason || '移出失败，请重试';
    showToast('error', reason);
  }
}

