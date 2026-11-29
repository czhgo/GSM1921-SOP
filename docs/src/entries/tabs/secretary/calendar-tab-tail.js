// role: [工程师]+[AI]
// entries/tabs/secretary/calendar-tab-tail.js — 议程材料提示 / 拟上会清单 / 右栏与日历的渲染后装饰（S4 批次 666 自 calendar-tab.js 切出）
// 边界：只做「已渲染 DOM 的补丁」与议程候选归集；状态与议程行构造经 core。

import { getAppState, setState } from '../../../core/base/state.js?v=20261120a';
import { showToast, escHtml as esc, todayLocal, describeWriteError } from '../../../core/base/utils.js?v=20261120a';
import { renderDisclosure } from '../../../components/ui/disclosure.js?v=20261120a';
import { populateMonthSelector, renderCalendarByActivities } from '../../../components/record/calendar.js?v=20261120a';
import { renderInspectorFromState, _draftMaterialCount } from '../../../components/record/inspector.js?v=20261120a';
// 2026-11-01 批次 524（#7）：待办深链消费（PendingTarget）+ 复用既有活动锚点定位
import { PendingTarget } from '../../../core/session/pending-target.js?v=20261120a';
import { focusActivityAnchor } from '../../../components/ui/detail-anchor.js?v=20261120a';
// Task 6：支书「活动管理」内的条目走 locate——同页 inspector 预览 + 「打开完整页」。
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';
import { computeSecretaryStats } from '../../../services/core/roles.js?v=20261120a';
import { PersonPicker } from '../../../components/governance/pickers/pickers.js?v=20261120a';
import { renderWorkgroupPermissionEditor, readWorkgroupPermissionEditor } from '../../../components/governance/panels/workgroup-permissions.js?v=20261120a';
import { openModal, closeModal, confirmNudge, confirmWriteWithoutGrant, confirmAction } from '../../../components/ui/modal.js?v=20261120a';
// 批次 524（F · 输入单一源）：布局中立的控件积木（只出控件本体，不套 label / 外边距）
import { textInput, selectInput } from '../../../components/ui/forms.js?v=20261120a';
import { DecisionTreeState, renderWorkflowPanel, writeActivityWithSOP } from '../../../services/activity/decision-tree.js?v=20261120a';
import { loadActivities, listBrandProposals } from '../../../services/activity/activity.js?v=20261120a';
import { icon } from '../../../core/base/icons.js?v=20261120a';
import { liveMembers, PersonStore, getPersonName } from '../../../services/member/person.js?v=20261120a';
// 数据域接线收口（2026-09-03）：支部成员名单经 services/member/person.js 获取（原直连 mock PEOPLE）
// 实时视图（非快照）：成员增删即时可见——见 services/member/person.js liveMembers 说明
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
import { NoticeStore } from '../../../services/governance/notice.js?v=20261120a';
import { BranchService } from '../../../services/core/runtime.js?v=20261120a';
import { DEFAULT_BRANCH_ID, ACTIVITY_CLASSIFICATION, classifyActivityType, normalizeActivityType, dotDarkVars, SCENARIO_WRITE_IDS, SCENARIO_LABELS, ROLE_LABELS, PROJECT_ROLES, ACTIVITY_SCOPES, isBranchLevelScenario } from '../../../core/domain/constants.js?v=20261120a';
// 责任党小组清单唯一来源（2026-10-21 批次 499：活动必须落到唯一责任党小组）
import { loadPartyGroups } from '../../../services/member/party-group.js?v=20261120a';
// R1-A 点⑤（2026-09-09）：强调色渲染统一 person-aware 动态解析（替代模块级 resolveAccentRole 快照）
import { getAppliedAccentColors } from '../../../core/boot/theme.js?v=20261120a';
import { collectAgendaRows, buildAgendaCandidates, AGENDA_CANDIDATE_GROUPS } from './agenda-form.js?v=20261120a';
import { defaultVoteConfig, isDecisionScenario, resolveVoterIds, resolveParticipantIds, isAnonymousForced } from '../../../services/activity/vote-config.js?v=20261120a';
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { getBranchIdOfPerson, getBranchById, getBranchOutputBlocks, applyWorkflowBlockPolicy, getWorkflowBlockFieldPolicy, getWorkflowBlockParticipantPolicy } from '../../../services/branch/branch.js?v=20261120a';
import { generateId } from '../../../core/base/id.js?v=20261120a';
import { validateAgendaStructure } from '../../../services/activity/agenda-relations.js?v=20261120a';
// 支部文件读侧收敛点（2026-09-10）：会前草案下拉经 branch-doc 服务读取（按归属支部过滤，跨支部不可见）
import { listDocs as listBranchDocs, isAgendaDraftDoc } from '../../../services/branch/branch-doc.js?v=20261120a';
// L3 S4（2026-09-03）：主题党日工作流块 manifest 驱动试点（入口守卫 + 表单元数据单一源）
import { BLOCK_MANIFESTS, THEME_PARTY_DAY_MANIFEST, THREE_MEETINGS_MANIFESTS } from '../../../workflow/blocks/manifests.js?v=20261120a';
// B1（2026-09-12）：党委下钻支部的演示只读视图判定（单一源 = services/core/branch-demo-nav.js）
import { isReadonlyBranchDrilldown } from '../../../services/core/branch-demo-nav.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 党委活动（院级内容 · 批次 534 · Task 9）：院级 / 源自党委标识 + 未采用时的采用入口。
// 判据与语义端点组装单一源＝services/activity/committee-activity.js。
import { badgeHtml, badgeVariantClass } from '../../../components/ui/badges.js?v=20261120a';
import { isCommitteeActivity, isCommitteeCopy, canAdopt, adoptActivity } from '../../../services/activity/committee-activity.js?v=20261120a';
// 2026-10-25 IA 62→45：本页**只承担活动生命周期**——原「活动查询」折叠区（`renderQueryView`）与
//   「党小组活动」独立卡已删：关键词 / 类别 / 品牌 / 党小组活动统一为日历工具栏的筛选控件（同一屏、一次点击）；
//   项目赋权整卡（`mountActivityProjectAuth`）已移出——专班赋权回组织台「专班管理」，活动赋权在活动详情
//   （工作组组织者 / 深度参与者编辑器），本页不再同时承担「生命周期」与「权限分配」。

import { _getWritePanelContainer, _addAgendaRow, _currentBranchId, _reportCalendarDataError } from './calendar-tab-write-core.js?v=20261120a';

// ── 写入表单议程行的「已附材料 N 件」同款提示（SOP-B-13 第 4 项 · D-305 / D-490）───────────────
// 与活动详情页（components/record/inspector.js::_agendaTypeBadges）同款：同一口径函数 `_draftMaterialCount`、
// 同一文案与 `title`；**只展示、不拦写入、不提供第二个材料库入口**（材料本体仍归那份草案）。
// ⚠ **位置：追加在本文件末尾**——在文件中段插入会整体位移既有的 `文件:行号` 引用
// （同 2026-09-21 批次 121「置于文件末尾」的处置）。
// 绑定走 `#wp-agenda-list` 的事件委托：`change` 覆盖「选中会前草案」；`click` 覆盖「删除议程」那处
// 只清空 select.value、不发 change 的复位路径。
function _agendaDocMaterialEl(select) {
  const row = select?.closest?.('.wp-agenda-row');
  if (!row) return null;
  let el = row.querySelector('.wp-agenda-doc-material');
  if (!el) {
    el = document.createElement('p');
    el.className = 'wp-agenda-doc-material text-xs text-gray-500 mt-1 hidden';
    el.title = '过程材料（试点意见 / 征求意见 / 修改说明）随草案归档，本处只作数量提示';
    el.textContent = '已附材料 0 件';
    (row.querySelector('.wp-agenda-doc-hint') || select).insertAdjacentElement('afterend', el);
  }
  return el;
}

async function _syncAgendaDocMaterial(select) {
  const el = _agendaDocMaterialEl(select);
  if (!el) return;
  if (!select.value) { el.classList.add('hidden'); return; }
  try {
    // 经 branch-doc 服务读（与下拉同源；按 id 取单份，同 inspector.js 的单条解析口径）
    const doc = (await listBranchDocs()).find((d) => d.id === select.value);
    if (!doc) { el.classList.add('hidden'); return; }
    el.textContent = `已附材料 ${_draftMaterialCount(doc)} 件`;
    el.classList.remove('hidden');
  } catch (e) {
    _reportCalendarDataError('[calendar] 已附材料数量计算失败', e);
    el.classList.add('hidden');
  }
}

function _syncAllAgendaDocMaterials() {
  document.querySelectorAll('#wp-agenda-list .wp-agenda-doc').forEach((s) => { _syncAgendaDocMaterial(s); });
}
document.addEventListener('change', (e) => { if (e.target?.closest?.('#wp-agenda-list')) _syncAllAgendaDocMaterials(); });
document.addEventListener('click', (e) => { if (e.target?.closest?.('#wp-agenda-list')) _syncAllAgendaDocMaterials(); });

// ════════════════════════════════════════════════════════════════
//  「拟上会」清单（2026-09-21 批次 127 · `SOP-B-33` 取（乙）档 · `D-411` 建议档）
// ════════════════════════════════════════════════════════════════
// 归集单一源 = `agenda-form.js::buildAgendaCandidates`（纯函数）；本处只做 IO 与呈现。
// 落点＝**议程编辑的既有面**（写入活动的「会议议程」区）——不新开页面、不按来源各做导入口；
// 勾中的事项**直接成为议程行**（item / kinds / 引用字段按类目给定，与会前草案下拉同一判据）。
// ⚠ 本段置于文件末尾（紧邻既有的两处 `document` 级监听）：**不改动上文任何行的行号**——
//   `README-server.md:587` 与本文件的 `文件:行号` 引用按 R-87 守卫逐条核，位移会指错地方。

/** 拉取四类来源（各取既有出口；任一类失败只少一类、不阻断表单）。三个源按需动态载入（避免为一段 UI 撑大本页静态依赖图） */
async function _loadAgendaCandidateSources() {
  const out = { taskforceProposals: [], issues: [], draftDocs: [], members: [], stageEntries: {} };
  const [{ TaskForceRecordStore }, { IssueStore }, { loadStageEntryDates }] = await Promise.all([
    import('../../../services/activity/taskforce.js?v=20261120a'),
    import('../../../services/governance/issues.js?v=20261120a'),
    import('../../../services/member/member-confirmation.js?v=20261120a'),
  ]);
  try { out.taskforceProposals = TaskForceRecordStore.listCommitteeRequests(); }
  catch (e) { _reportCalendarDataError('[calendar] 专班待议加载失败', e); }
  try {
    await IssueStore.loadAll();
    out.issues = IssueStore.getAll().filter(i => i.status === 'open' && !i.hidden && !i.mergedInto);
  } catch (e) { _reportCalendarDataError('[calendar] 意见反馈加载失败', e); }
  try {
    const docs = await listBranchDocs();
    out.draftDocs = docs.filter(isAgendaDraftDoc); // 同一判据（含制度草案 / 待党员大会表决，2026-09-21 批次 129）
  } catch (e) { _reportCalendarDataError('[calendar] 制度草案加载失败', e); }
  try { out.members = PersonStore.getMembers(); }
  catch (e) { _reportCalendarDataError('[calendar] 成员档案读取失败', e); }
  try { out.stageEntries = loadStageEntryDates(); }
  catch (e) { _reportCalendarDataError('[calendar] 发展推进档案读取失败', e); }
  try { out.brandProposals = listBrandProposals().map(bp => ({ ...bp, proposal: { ...bp.proposal, proposedByName: bp.proposal && bp.proposal.by ? (PersonStore.getById(bp.proposal.by)?.name || '') : '' } })); }
  catch (e) { _reportCalendarDataError('[calendar] 品牌认定提案加载失败', e); }
  return out;
}

/** 清单行（checkbox 上带齐议程行所需入参，勾选后不再二次查表） */
function _agendaCandidateRowHtml(c) {
  return `
    <label class="flex items-start gap-2 p-2 rounded-lg hover:bg-white cursor-pointer">
      <input type="checkbox" class="wp-cand-check mt-0.5" data-ref-id="${esc(c.refId)}"
        data-item="${esc(c.item)}" data-host="${esc(c.host)}"
        data-kinds="${esc((c.kinds || []).join(','))}" data-branch-doc-id="${esc(c.branchDocId || '')}"
        data-brand-activity-id="${esc(c.brandActivityId || '')}"
        data-to-stage="${esc(c.toStage || '')}" data-person-ids="${esc((c.personIds || []).join(','))}">
      <span class="flex-1 min-w-0">
        <span class="block text-xs font-medium text-gray-700">${esc(c.text)}</span>
        <span class="block text-xs text-gray-500 mt-0.5">${esc(c.meta)}</span>
      </span>
    </label>`;
}

/** 清单主体（按类目分组；**整张清单为空 → 一行空态、不报错**） */
function _agendaCandidatesHtml(rows) {
  if (!rows.length) {
    return emptyStateHtml({ text: "暂无可上会事项", variant: 'inline' });
  }
  let html = '';
  for (const g of AGENDA_CANDIDATE_GROUPS) {
    const list = rows.filter(r => r.group === g.key);
    if (!list.length) continue;
    html += `<div class="mb-1.5">`;
    html += `<p class="text-xs font-medium text-gray-600 px-1">${esc(g.label)} · ${list.length}<span class="text-gray-500 font-normal ml-1.5">${esc(g.hint)}</span></p>`;
    html += list.map(_agendaCandidateRowHtml).join('');
    html += `</div>`;
  }
  html += `<div class="pt-1.5 mt-1 border-t border-gray-100 flex items-center gap-2">`;
  html += `<button type="button" data-action="agenda-candidates-add" class="text-xs px-3 py-1.5 rounded-lg btn-accent text-white font-medium">加入本场议程</button>`;
  html += `<span class="text-xs text-gray-500">勾选后可一次加入多条（加入后即成为议程行，可再逐条改写）</span>`;
  html += `</div>`;
  return html;
}

/** 异步归集并填充清单（只跑一次；点击一律走文件末尾那处 document 级委托） */
async function _hydrateAgendaCandidates(host) {
  if (!host || host.dataset.bound) return;
  host.dataset.bound = '1';
  host.innerHTML = '<p class="text-xs text-gray-500 px-1 py-1">正在归集…</p>';
  const rows = buildAgendaCandidates(await _loadAgendaCandidateSources());
  host.innerHTML = _agendaCandidatesHtml(rows);
}

/** 清单内点击（document 级委托，见文件末尾）：展开/收起清单 + 勾选后一次加入本场议程 */
function _onAgendaCandidatesClick(e) {
  const toggle = e.target.closest('[data-action="agenda-candidates-toggle"]');
  if (toggle) {
    const host = _getWritePanelContainer()?.querySelector('#wp-agenda-candidates');
    if (host) {
      const willShow = host.classList.contains('hidden');
      host.classList.toggle('hidden', !willShow);
      if (willShow) _hydrateAgendaCandidates(host); // 首次展开才拉数据（异步归集）
    }
    return;
  }
  const btn = e.target.closest('[data-action="agenda-candidates-add"]');
  if (!btn) return;
  const host = btn.closest('#wp-agenda-candidates');
  const container = _getWritePanelContainer();
  if (!host || !container) return;
  const picked = [...host.querySelectorAll('.wp-cand-check:checked')];
  if (!picked.length) { showToast('info', '请先勾选要加入议程的事项'); return; }
  for (const cb of picked) {
    const kinds = String(cb.dataset.kinds || '').split(',').map(s => s.trim()).filter(Boolean);
    const personIds = String(cb.dataset.personIds || '').split(',').map(s => s.trim()).filter(Boolean);
    _addAgendaRow(container, cb.dataset.item || '', cb.dataset.host || '', kinds,
      cb.dataset.branchDocId || '', cb.dataset.toStage || '', personIds, cb.dataset.brandActivityId || '');
  }
  picked.forEach(cb => { cb.checked = false; }); // 已加入 → 取消勾选（可继续勾别的）
  showToast('success', `已加入 ${picked.length} 条议程`);
}
// document 级委托（与上文两处 `#wp-agenda-list` 监听同法）：展开按钮在清单宿主之外、
// 清单内容又是异步填入 ⇒ 只能在 document 上委托（宿主/面板重渲染都不影响）。
document.addEventListener('click', (e) => {
  if (e.target?.closest?.('[data-action="agenda-candidates-toggle"]') || e.target?.closest?.('#wp-agenda-candidates')) {
    _onAgendaCandidatesClick(e);
  }
});

// ════════════════════════════════════════════════════════════════
//  右栏活动卡 → 活动完整页出口（2026-10-18 脏专项 Task 17）
// ════════════════════════════════════════════════════════════════
// 口径：共享 inspector 的右栏活动卡点击只落本页详情/摘要，缺「完整页」出口 ⇒ 渲染后逐卡补一枚
//   「查看活动详情」深链（复用既有 `activity.html?id=`，与左栏活动条目 / 活动查询同落点）。
// ⚠ 不改共享 `components/record/inspector.js`（六台共用）：本函数只做**本台渲染后的装饰**，
//   列表卡与详情态都保证有出口；链接点击用 capture 截住，避免被卡片自身的「进详情」处理器吞掉。
export function _decorateInspectorActivityLinks() {
  const host = document.getElementById('inspector-cards');
  if (!host) return;
  if (!host.dataset.secDetailLinkGuard) {
    host.dataset.secDetailLinkGuard = '1';
    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-sec-activity-open]')) e.stopPropagation();
    }, true);
  }
  const linkOf = (actId) => {
    const href = objectDetailHref('activity', actId, { entry: 'owner-workspace' });
    if (!href) return null;
    const a = document.createElement('a');
    a.href = `./${href}`;
    a.className = 'inline-block mt-1 text-xs text-accent transition-colors hover:bg-[var(--app-accent-tint)]';
    a.dataset.secActivityOpen = '1';
    a.textContent = '打开完整页 →';
    a.title = '打开活动详情完整页';
    return a;
  };
  host.querySelectorAll('[data-act-id]').forEach((card) => {
    const actId = card.dataset.actId;
    if (!actId || card.querySelector('[data-sec-activity-open]')) return;
    // 共享 inspector 已按「当日清单 + 就地动作」渲染完整出口（查看详情 / 写纪要 / 考勤），
    // 不再叠加第二枚同义链接。
    if (card.querySelector('[data-inspector-actions]')) return;
    const link = linkOf(actId);
    if (link) card.appendChild(link);
  });
  // 详情态：共享详情面板已带支书专属深链；若整块仍无出口（口径变更 / 非支书身份），补在标题之后。
  if (!document.querySelector('#inspector-content a[href*="activity.html"]')) {
    const st = getAppState() || {};
    if (st.viewMode === 'detail' && st.selectedActivityId) {
      const link = linkOf(st.selectedActivityId);
      if (link) document.getElementById('inspector-date-title')?.insertAdjacentElement('afterend', link);
    }
  }
}

// ════════════════════════════════════════════════════════════════
//  党委活动在支部活动管理台的就地入口（2026-11-08 批次 536 · Task 9）
// ════════════════════════════════════════════════════════════════
// 为什么做「渲染后装饰」而不改共享日历：`components/record/calendar.js` 是六台共用的日历渲染，
//   日历条目本身是 `role="button"`（不能内嵌第二枚按钮）。故本台只做两件事：
//   ① 给已渲染的条目补「院级 / 源自党委（上级 vN）」小徽章；
//   ② 在同一张日历卡内加一行「院级活动待采用」（标题伸缩 + 采用按钮，遵守 SD-512 行动行排布）。
// 采用成功后整页重载——服务端副本是唯一事实，不在本地另造第二份状态。
let _committeeMarkObserver = null;

/** 当前账号 + 解析后的 branchId（采用判据需要支部命中） */
function _committeeUser() {
  const me = AuthStore.getCurrentUser();
  return me ? { ...me, branchId: me.branchId || _currentBranchId() } : null;
}

/** 「院级活动待采用」行：只在有可采用活动时出现（无则整块收起，不占版面） */
export function _renderCommitteeStrip() {
  const host = document.getElementById('committee-activity-strip');
  if (!host) return;
  const user = _committeeUser();
  const pending = loadActivities().filter((a) => canAdopt(user, a));
  if (!pending.length) {
    host.hidden = true;
    host.innerHTML = '';
    return;
  }
  host.hidden = false;
  host.innerHTML = `
    <div class="rounded-xl border border-gray-100 bg-white px-4 py-3">
      <p class="text-xs text-gray-600 mb-2">院级活动待采用 <span class="tabular-nums">${pending.length}</span></p>
      <div class="space-y-2">
        ${pending.map((a) => `
          <div class="flex flex-wrap items-center gap-2">
            ${badgeHtml('院级', 'brand')}
            <span class="text-sm font-medium text-gray-800 min-w-0 flex-1 truncate" title="${esc(a.title || '')}">${esc(a.title || '未命名')}</span>
            <span class="text-xs text-gray-500 flex-shrink-0">${esc(a.date || '待定')}</span>
            <button type="button" class="btn-accent btn-sm flex-shrink-0" data-committee-adopt="${esc(a.id)}">采用</button>
          </div>`).join('')}
      </div>
      <p class="mt-2 text-xs text-gray-500">采用后生成本支部副本；日期 / 地点 / 承办党小组 / 报名 / 考勤等执行信息在副本中维护。</p>
    </div>`;
}

/** 采用入口（事件委托；成功后重载页面）
 *  批次 537 波次 1：与活动详情页 `#committee-adopt-btn` 共用 `modal.js::confirmAction`（同一确认函数），
 *  共用 `adoptActivity` 写口与成功刷新，避免「列表直写、详情有确认」两出口行为相反。 */
export function _bindCommitteeStrip() {
  const host = document.getElementById('committee-activity-strip');
  if (!host || host.dataset.committeeBound === '1') return;
  host.dataset.committeeBound = '1';
  host.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-committee-adopt]');
    if (!btn || btn.disabled) return;
    const stripRow = loadActivities().find((a) => String(a.id) === String(btn.dataset.committeeAdopt)) || null;
    const confirmed = await confirmAction({
      id: 'committee-adopt',
      title: '采用到本支部',
      bodyHtml: `<p class="text-sm text-gray-700">把「${esc(stripRow?.title || btn.dataset.committeeAdopt)}」采用到本支部？<br>影响：生成本支部副本（不改动党委原件）；日期 / 地点 / 承办党小组 / 报名 / 考勤等执行信息在副本中维护。重复采用返回同一副本。</p>`,
      confirmLabel: '采用',
    });
    if (!confirmed) return;
    btn.disabled = true;
    const res = await adoptActivity(btn.dataset.committeeAdopt);
    if (!res.ok) {
      btn.disabled = false;
      showToast('error', res.error || res.reason || '采用失败');
      return;
    }
    await showToast('success', res.data?.idempotent ? '本支部已采用该活动（副本已存在）' : '已采用到本支部');
    window.location.reload();
  });
}

/** 给已渲染的日历条目补来源徽章（院级 / 源自党委 + 上级 vN） */
export function _decorateCommitteeRows() {
  const grid = document.getElementById('cal-main-grid');
  if (!grid) return;
  const byId = new Map(loadActivities().map((a) => [String(a.id), a]));
  grid.querySelectorAll('.cal-activity-item[data-act-id], .cal-list-item[data-act-id]').forEach((item) => {
    if (item.querySelector('[data-committee-mark]')) return;
    const act = byId.get(String(item.dataset.actId || ''));
    if (!act) return;
    const copy = isCommitteeCopy(act);
    if (!copy && !isCommitteeActivity(act)) return;
    const mark = document.createElement('span');
    mark.dataset.committeeMark = '1';
    mark.className = `badge ${badgeVariantClass(copy ? 'neutral' : 'brand')}`;
    mark.textContent = copy ? '源自党委' : '院级';
    item.appendChild(mark);
    if (copy) {
      const ver = document.createElement('span');
      ver.dataset.committeeMark = '1';
      ver.className = 'text-[11px] text-gray-500 flex-shrink-0';
      ver.textContent = `上级 v${Number(act.sourceVersion) || 1}`;
      item.appendChild(ver);
    }
  });
}

/** 日历切换视图会重绘条目 ⇒ 用观察器把徽章补回（有 `data-committee-mark` 守卫，不会自激） */
export function _watchCommitteeRows() {
  const grid = document.getElementById('cal-main-grid');
  if (!grid || typeof MutationObserver === 'undefined') return;
  _committeeMarkObserver?.disconnect();
  _committeeMarkObserver = new MutationObserver(() => _decorateCommitteeRows());
  _committeeMarkObserver.observe(grid, { childList: true, subtree: true });
}

