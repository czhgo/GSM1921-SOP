// role: [工程师]+[AI]
import { pageHref } from '../../../core/base/page-url.js?v=20261120a';
//   · 支书 2026-10-01 裁「发展数据**整页并入人才库**」＋「**考察就是维护人才库的过程！！**」
//     ＋「人才库是**长期维护**的系统（以考察数据为主）」⇒ 本页＝人才库卡片（全量在册成员、只读）
//     ＋ **活动参与汇总**（＝参与工作情况，考察主体）。
//   · **发展阶段变更的写入位＝个人总表（`person.html`）**（同批裁定）⇒ 卡片提示行直达个人总表；
//     「发展数据」页签已摘除，其候选卡/管线概览不再保留（逐人明细仍可在名册与个人总表查）。
//   · 不在本页平铺全量成员档案维护：成员档案写入仍以「成员名册」为唯一全量写位。
//   · **「录入考察」＝卡头主 CTA**（2026-11-08 波次 C · IA-B11 / E03）：原在页底折叠区（2 点击 / 2 屏），
//     现置于「成员发展」卡头右侧；一次点击展开页内考察块并按需挂载既有 `inspection-tab.js`。
//     卡内「考察记录（活动 / 专班）」折叠块保留（查已有考察 + 就地补录），不复制表单。
//   · 读侧数据不动写（除页面跳转与考察录入外无其它保存/报送控件）。
// 保留「人才库=只读画像、名册=档案维护」页内注释与引导文案。

import { loadInspectionRecords } from '../../../services/activity/inspection.js?v=20261120a';
// ⚠ 2026-10-01 批次 321（支书 V-10 取「乙：整页并入人才库」）：原「发展数据」tab 的**活动参与汇总**卡
//   并入本页——「参与工作情况」正是**考察**的主体，支书原话「**考察就是维护人才库的过程！！**」。
import { listActivityParticipationByPerson } from '../../../services/activity/attendance.js?v=20261120a';
// R2-15（2026-10-20）：预备期月数改由制度参数派生（原 12/9 写死在本页）
import { POLICY_DEFAULTS } from '../../../core/domain/policy-defaults.js?v=20261120a';
import { loadThoughtReports } from '../../../services/governance/thought-report.js?v=20261120a';
import { PersonStore, getPersonName } from '../../../services/member/person.js?v=20261120a';
// 数据域接线收口（2026-09-03）：支部成员名单经 services/member/person.js 获取（原直连 mock PEOPLE）
import { getResidenceOf } from '../../../services/member/roster.js?v=20261120a';
// Q-21-3 收敛（2026-09-13）：在册状态枚举单一源 = core/domain/constants.js（原经 roster.js 转出）
import { RESIDENCE } from '../../../core/domain/constants.js?v=20261120a';
// B5（2026-09-12）：搜索 + 阶段/党小组筛选已统一接入 components/ui/list-filter.js（分面枚举由引擎 auto 派生）
import { listPendingConfirmations, lastApprovedStageChange } from '../../../services/member/member-confirmation.js?v=20261120a';
import { escHtml as esc, getBasePath, smoothScroll, flashHighlight } from '../../../core/base/utils.js?v=20261120a';
// 统一检索引擎（2026-09-13 表格统一化批次 A）：成员卡列表接入关键词 + 分面（替代原手写三控件显隐过滤）
import { renderFilteredList, personKeyword, personFacets, roleLabelOf } from '../../../components/ui/list-filter.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
import { bindDisclosures } from '../../../components/ui/disclosure.js?v=20261120a';
// 批次 540 波次 1：待办「考察 / 半年核对」跳转的定位目标（talent→inspection）
import { PendingTarget } from '../../../core/session/pending-target.js?v=20261120a';

// 发展阶段顺序（发展流程正向：入党申请人 → 积极分子 → 发展对象 → 预备党员 → 正式党员）
const STAGE_ORDER = ['积极分子', '发展对象', '预备党员', '正式党员'];

// 发展阶段徽标配色（固定语义 tone，不随主题）
const STAGE_TONE = {
  '积极分子': 'cyan',
  '发展对象': 'warning',
  '预备党员': 'info',
  '正式党员': 'success',
};

/** 缺省发展阶段（档案未标注阶段的人员归此组，置于末位） */
const STAGE_OTHER = '未标注';

// ── S1–S4 滞留党员：行内「滞留」徽标（在校不展示，减少噪音；详情/名册可查备注与留痕）──
function _residenceChipHtml(p) {
  const rs = getResidenceOf(p);
  if (rs.residenceStatus !== RESIDENCE.DETAINED) return '';
  return `<span class="text-xs px-1.5 py-0.5 rounded-full bg-amber-50 text-[var(--status-warning-text)] border border-amber-100" title="${esc(rs.residenceNote || '滞留：组织关系保留、应到剔除、通知照发')}">滞留</span>`;
}

/** 文本截断（发展观察摘要行用） */
function _truncate(text, len) {
  const s = String(text || '').trim();
  return s.length > len ? s.slice(0, len) + '…' : s;
}

/**
 * 距今天的**整月**数（R2-15：原按年月差，忽略日 ⇒ 每月同日前后最多一个月偏差）。
 * 口径：只有「日」达到起始日才算满一个月；dateStr 非法返回 0。
 */
function _monthsSince(dateStr, now = new Date()) {
  const d = new Date(String(dateStr || '').slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return 0;
  let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
  if (now.getDate() < d.getDate()) months -= 1;
  return Math.max(0, months);
}

/**
 * 发展提示（按 member-confirmation / thought-report / inspection 数据推算；无依据返回空数组）
 * 规则（全部可解释、不造假；**考察与汇报各占一条，不再互相遮蔽**，2026-10-18 繁专项 Task 14）：
 *  1. 有待支书确认的阶段/在册变更 → 「{…}变更待支书确认（from → to）」
 *  2. 发展中（非正式党员）且无考察记录 → 行内短标签「考察：待积累」（整句空态在页首汇总一次）
 *  3. 发展中且无思想汇报归档 → 「汇报：尚未归档思想汇报」
 *  4. 预备党员：最后一次经成员变更确认进入预备党员阶段满一年 → 「预备期已满…，可启动转正流程」；
 *     满 9 个月未满一年 → 「预备期将满…，可筹备转正申请」
 * @returns {Array<{cls:string,label?:string,text:string,jump?:boolean}>}
 */
function _devTips(person, counts, ctx) {
  const tips = [];
  const mc = ctx.pendingByPerson.get(person.id);
  if (mc) {
    tips.push({
      cls: 'bg-amber-50 text-[var(--status-warning-text)] border border-amber-100',
      text: `${mc.action === 'residence' ? '在册状态' : '发展阶段'}变更待支书确认（${mc.from || ''} → ${mc.to || ''}）`,
    });
  }
  const inspCount = counts.insp[person.id] || 0;
  const thoughtCount = counts.thought[person.id] || 0;
  if (person.developStage && person.developStage !== '正式党员') {
    // 2026-10-20：无考察记录改出行内短标签——整句空态改由页首汇总**只出现一次**
    //   （同句在多人卡上各渲染一遍属同屏复述，见 copy-screen-guard C3）。
    if (inspCount === 0) tips.push({ cls: 'bg-gray-50 text-gray-500 border border-gray-100', label: '考察', text: '待积累' });
    if (thoughtCount === 0) tips.push({ cls: 'bg-gray-50 text-gray-500 border border-gray-100', label: '汇报', text: '尚未归档思想汇报' });
  }
  if (person.developStage === '预备党员') {
    const ch = lastApprovedStageChange(person.id);
    if (ch && ch.at) {
      const months = _monthsSince(ch.at);
      // R2-15：12/9 个月由制度参数派生，不在页面重复字面量。
      const full = POLICY_DEFAULTS.member?.probation?.completeMonths ?? 12;
      const prep = POLICY_DEFAULTS.member?.probation?.prepMonths ?? 9;
      if (months >= full) {
        tips.push({ cls: 'bg-green-50 text-green-700 border border-green-100', text: `预备期已满（${String(ch.at).slice(0, 10)} 起满一年），可启动转正流程`, jump: true });
      } else if (months >= prep) {
        tips.push({ cls: 'bg-green-50 text-green-700 border border-green-100', text: `预备期将满（${String(ch.at).slice(0, 10)} 起），可筹备转正申请`, jump: true });
      }
    }
  }
  return tips;
}

// ════════════════════════════════════════════════════════════════
//  活动参与汇总（自 `development-tab.js` 迁入 · 原 SOP-B-30 / D-396 · 2026-10-01 批次 321）
//  口径（**原样不带改**）：参与＝出勤 / 已补（线上参会只免补课、不计入出席，故不计入）；请假 / 缺勤不计。
//  列＝数据里出现过的活动类别（动态）；行＝有考勤记录的人（按参与次数降序）。
//  ⚠ 为什么并入这里：支书 2026-10-01 裁「发展数据**整页并入人才库**」＋「考察**就是**维护人才库的过程」
//    ⇒ 参与汇总属**考察数据**，理应与人才库同屏（其余「发展数据」候选卡不再保留：阶段/推进的
//    **写入位已移个人总表**，逐人明细仍可在名册与个人总表查）。
// ════════════════════════════════════════════════════════════════

function _participationCardHtml(part) {
  return `
    <div class="card rounded-xl card-standard mt-4">
      ${renderCardHeader({ title: '活动参与汇总', meta: `${part.rows.length} 人 · 按人员查看` })}
      <div class="overflow-x-auto"><div id="org-part-list"></div></div>
      <p class="text-xs text-gray-500 mt-2 mb-0">参与＝出勤 / 已补；请假 / 缺勤不计。</p>
    </div>
  `;
}

function _participationHeadHtml(types) {
  return `<tr>
            <th scope="col">姓名</th>
            <th scope="col">学号</th>
            <th scope="col">所属党小组</th>
            ${types.map(t => `<th scope="col">${esc(t)}</th>`).join('')}
            <th scope="col">合计</th>
          </tr>`;
}

function _participationRowHtml(p, types) {
  return `
          <tr>
            <td data-label="姓名" class="font-medium text-gray-800"><a href="${getBasePath()}person.html?id=${encodeURIComponent(p.personId)}" class="hover:text-accent transition-colors" title="查看完整档案（学号 / 党小组可在档案补全）">${esc(p.name)}</a></td>
            <td data-label="学号" class="text-gray-600">${esc(p.studentId || '—')}</td>
            <td data-label="所属党小组" class="text-gray-600">${esc(p.partyGroup || '—')}</td>
            ${types.map(t => `<td data-label="${esc(t)}" class="text-gray-600">${p.counts[t] || 0}</td>`).join('')}
            <td data-label="合计" class="text-gray-800 font-medium">${p.total}</td>
          </tr>`;
}

export function renderContent(ctx) {
  const container = document.getElementById('org-tab-content');
  if (!container) return;

  // B5（2026-09-12）：统一统计范围 = 本支部在册成员（branchId 非空，不含党委组织员等非本支部人员），
  // 与「成员名册」_branchMembers 同口径（旧实现直取 PersonStore.getMembers 多算 1 人）。
  const people = PersonStore.getMembers().filter(p => p.branchId !== null && p.branchId !== undefined);
  const inspections = loadInspectionRecords();
  const thoughts = loadThoughtReports();
  const pendings = listPendingConfirmations();

  // 一次性分组（每人查表 O(1)）
  const inspCount = {};
  const lastInsp = {};
  for (const r of inspections) {
    if (!r || !r.personId) continue;
    inspCount[r.personId] = (inspCount[r.personId] || 0) + 1;
    const prev = lastInsp[r.personId];
    if (!prev || String(r.recordedAt || '').localeCompare(String(prev.recordedAt || '')) > 0) lastInsp[r.personId] = r;
  }
  const thoughtCount = {};
  for (const t of thoughts) {
    if (t && t.personId) thoughtCount[t.personId] = (thoughtCount[t.personId] || 0) + 1;
  }
  const pendingByPerson = new Map(pendings.filter(r => r && (r.action === 'developStage' || r.action === 'residence')).map(r => [r.personId, r]));

  // 行序按发展阶段（未标注置末位）——原「按阶段分组」的视觉分组由分面「发展阶段」承担
  const stageRank = (p) => {
    const i = STAGE_ORDER.indexOf(p.developStage);
    return i === -1 ? STAGE_ORDER.length : i;
  };
  const rows = [...people].sort((a, b) => stageRank(a) - stageRank(b));

  // 发展提示一次性推算（顶部统计条「提示计数」与卡片共用，避免重复计算）
  // 2026-10-18 Task 14：每人可同时有考察缺口与汇报缺口两条提示（不再互斥遮蔽）
  const tipByPerson = new Map();
  for (const p of people) tipByPerson.set(p.id, _devTips(p, { insp: inspCount, thought: thoughtCount }, { pendingByPerson }));
  const tipCount = [...tipByPerson.values()].filter((tips) => tips.length > 0).length;
  // 无考察记录的发展中成员：整句空态在页首汇总一次（避免逐卡复述同一句）
  const inspGapCount = people.filter((p) => p.developStage && p.developStage !== '正式党员' && !inspCount[p.id]).length;

  // 活动参与汇总（自「发展数据」并入，见上方注释块）：与考勤同源，随记录即时更新
  const part = listActivityParticipationByPerson();

  // 统一检索引擎行渲染（关键词 + 分面；≤8 行引擎自动不渲染检索条）
  const rowHtml = (p) => {
        const stageTone = STAGE_TONE[p.developStage] || 'neutral';
        const last = lastInsp[p.id];
        const tips = tipByPerson.get(p.id) || [];
        const inlineTips = tips.filter((tip) => !tip.jump);
        const jumpTips = tips.filter((tip) => tip.jump);
        // 姓名 → 成员档案独立页（同标签页；人名现取 getPersonName）
        const archiveHref = `${getBasePath()}person.html?id=${encodeURIComponent(p.id)}`;
        // 实体条目可点（2026-09-12 支书裁定）：成员卡 = 成员实体 → 点击 1 跳直达「成员名册」并高亮该成员
        //（复用既有深链 workspace/org.html?tab=roster&highlight=<personId>，与 development-tab「去名册发起变更」同源）
        // 2026-09-13：卡内姓名改为真实 <a>（档案页）——HTML 不允许 <a> 嵌套，故整卡跳转改由下方事件委托承担
        // 2026-11-15 Task 4.2：整卡补 role="button" / tabindex="0" / aria-label 与 Enter·Space；
        //   卡内含姓名 <a>（档案页）⇒ 带 data-nested-actions 标记（嵌套交互白名单同批登记）。
        return `
          <div class="p-3 rounded-xl bg-white border border-gray-50 hover:border-gray-100 transition-colors">
            <div class="talent-card block cursor-pointer" data-roster-jump="${esc(p.id)}" role="button" tabindex="0" aria-label="查看成员名册并高亮：${esc(getPersonName(p.id))}" title="查看成员档案（成员名册）" data-nested-actions="true">
              <div class="flex items-center gap-2 flex-wrap">
                <a href="${archiveHref}" class="text-sm font-semibold text-gray-800 hover:text-accent transition-colors" title="查看完整档案">${esc(getPersonName(p.id))}</a>
                <span class="tint-pill" data-tone="${stageTone}">${esc(p.developStage || STAGE_OTHER)}</span>
                ${p.partyGroup ? `<span class="text-xs text-gray-500">${esc(p.partyGroup)}</span>` : ''}
                ${_residenceChipHtml(p)}
              </div>
              ${last ? `
                <div class="text-xs text-gray-500 mt-1 truncate" title="${esc(last.content || '')}${last.recordedAt ? '（' + esc(String(last.recordedAt).slice(0, 10)) + '）' : ''}">
                  最近考察：${esc(_truncate(last.content || last.role || '', 28))}${last.recordedAt ? `（${esc(String(last.recordedAt).slice(0, 10))}）` : ''}
                </div>` : ''}
              ${inlineTips.map((tip) => `<div class="mt-1.5 text-xs leading-5 px-2 py-1 rounded-lg border ${tip.cls}">${tip.label ? `<span class="font-medium">${esc(tip.label)}</span>：` : ''}${esc(tip.text)}</div>`).join('')}
            </div>
            ${jumpTips.map((tip) => `<button type="button" class="btn-outline talent-person-jump mt-1.5 text-body-sm px-2 py-1 rounded-lg w-full text-left ${tip.cls} hover:bg-surface-hover transition-colors" data-person-id="${p.id}" style="cursor:pointer;">${esc(tip.text)} · 去个人总表 →</button>`).join('')}
          </div>`;
  };

  // 「录入考察」卡头主 CTA（2026-11-08 波次 C）：空态（本支部无成员）时禁用并给出可见原因；
  //   表单内部仍按原校验提示（选专班 / 选人员 / 逐人填写），不在入口重复校验。
  const canRecordInspection = people.length > 0;
  const inspCtaReason = canRecordInspection ? '' : '暂无成员档案，无法录入考察';
  const inspCtaHtml = `<button type="button" class="btn-accent btn-sm talent-insp-cta"${canRecordInspection ? '' : ` disabled title="${inspCtaReason}"`}>录入考察</button>${inspCtaReason ? `<span class="text-xs text-gray-500">${inspCtaReason}</span>` : ''}`;

  container.innerHTML = `
    ${renderTabHeader({ title: '人才库', description: '成员发展观察、考察摘要与活动参与汇总。' })}
    <div class="card rounded-xl card-standard">
      ${renderCardHeader({
        title: '成员发展',
        meta: `<span>成员 <span class="tabular-nums font-medium text-gray-700">${people.length}</span> 人</span>
          <span>考察摘要 <span class="tabular-nums font-medium text-gray-700">${inspections.filter(r => r && r.personId).length}</span> 条</span>
          <span>思想汇报已归档 <span class="tabular-nums font-medium text-gray-700">${thoughts.filter(t => t && t.personId).length}</span> 篇</span>
          <span>发展提示 <span class="tabular-nums font-medium ${tipCount > 0 ? 'text-[var(--status-warning-text)]' : 'text-gray-700'}">${tipCount}</span> 人</span>`,
        actions: inspCtaHtml,
      })}
      <!-- 2026-10-01 批次 315（支书 V-9 取甲「全删」）：本块原为「人才库 = 发展观察（只读画像）…本页读侧数据不动写」
           整段说明，**已整块删除**——页面自己能说清；这类「本页是什么 / 写位在哪」属**替界面说话**
           （判据同 2026-09-29 批次 295 删同类空态解释）。支书原话：「要学会 用 UI 设计让信息 speak for themselves」。
           同批（支书 V-11）：「† 口径」里删去「不含党委组织员等非本支部人员」一句——本仓即**支部系统**，
           在册成员的取值本不含非本支部人员，多这一句只是把界面上本已成立的事再讲一遍。 -->

      <div id="talent-list"></div>
      ${inspGapCount ? `<p class="text-xs text-gray-500 mt-2 mb-0">${inspGapCount} 人尚无考察记录，发展材料待积累</p>` : ''}
    </div>
    ${_participationCardHtml(part)}
    <div id="talent-insp-host" class="mt-4"></div>`;

  // 统一检索引擎：关键词（姓名/学号）+ 分面（党小组/发展阶段/角色/在册）——≤8 行引擎自动不渲染检索条
  // ⚠ 2026-10-01 批次 319（支书 V-12 取「丁：先改最重的两处」）：本页为**首批迁移页之一** ⇒
  //   分面改 `chip` 形态（**搜索框 ＋ span 小胶囊**，值平铺可见）；胶囊走引擎单一源、选中态随主题色。
  renderFilteredList(container.querySelector('#talent-list'), {
    stateKey: 'org-talent-table',
    rows,
    keyword: personKeyword(),
    facets: personFacets({ roleLabel: roleLabelOf }),
    countUnit: '人',
    listClass: 'grid grid-cols-1 md:grid-cols-2 gap-2',
    emptyMessage: '暂无成员档案',
    rowHtml,
  });

  // 活动参与汇总（自「发展数据」并入）：同一张表接统一检索引擎；stateKey 沿用原键 ⇒ 状态保持不丢。
  // ⚠ 形态与上方人才库卡列表**同页同形**（chip）——一页之内不得混用两种筛选形态（2026-10-01 批次 321）。
  renderFilteredList(container.querySelector('#org-part-list'), {
    stateKey: 'org-participation-summary',
    rows: part.rows,
    keyword: personKeyword(),
    facets: personFacets({ roleLabel: roleLabelOf }),
    countUnit: '人',
    emptyMessage: '暂无可汇总的活动参与记录',
    table: { colSpan: 4 + part.types.length, responsive: true, headHtml: _participationHeadHtml(part.types) },
    rowHtml: (p) => _participationRowHtml(p, part.types),
  });

  // ⚠ 2026-10-01 批次 321（支书 V-10 取「甲：阶段变更移到个人总表」）：原「去发展数据 →」跳转已废——
  //   「发展数据」页签并入本页，**阶段推进的写入位＝个人总表（`person.html`）** ⇒ 该按钮改为直达个人总表。
  // 事件委托（2026-10-25 Task 1.5）：改挂**本次 renderContent 新建**的 `#talent-list`（行随筛选重绘但宿主
  //   在位），不再用持久容器 `#org-tab-content` 上的 dataset 标记 ⇒ 离开再回来新控件仍有监听。
  const talentList = container.querySelector('#talent-list');
  if (talentList) {
    const jumpToRoster = (personId) => {
      window.location.href = pageHref(getBasePath() + 'workspace/org.html?tab=roster&highlight=' + encodeURIComponent(personId));
    };
    talentList.addEventListener('click', (e) => {
      const btn = e.target.closest('.talent-person-jump');
      if (btn && btn.dataset.personId) {
        window.location = getBasePath() + 'person.html?id=' + encodeURIComponent(btn.dataset.personId);
        return;
      }
      // 成员卡整体深链名册（原 <a> 直链）：卡内真实链接（姓名 → 档案页）优先，不与其抢跳
      if (e.target.closest('a')) return;
      const card = e.target.closest('.talent-card');
      if (card && card.dataset.rosterJump) {
        jumpToRoster(card.dataset.rosterJump);
      }
    });
    // 键盘同权（Task 4.2）：整卡 role="button"，Enter / Space 与点击同路；
    //   卡内链接 / 按钮自行处理，不由整卡劫持。
    talentList.addEventListener('keydown', (e) => {
      if (e.target.closest('a,button,input,textarea,select')) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.talent-card');
      if (!card || !card.dataset.rosterJump) return;
      e.preventDefault();
      jumpToRoster(card.dataset.rosterJump);
    });
  }

  // 「录入考察」页内动作位（2026-10-03 批次 366 · `#10` 单一轴 甲档）：原独立「考察上传」页签
  //   （本台 12 → 11）降为本页动作位——**折叠区展开时才挂载**既有实现 `inspection-tab.js`
  //   （**实现单一源，不复制表单**）；支书依据＝V-10 原话「**考察就是维护人才库的过程！！**」。
  _renderInspectionSlot(container, ctx);
  // 2026-11-08 波次 C（IA-B11 / IA-E03）：写入位提到卡头——「录入考察」原在页底折叠区（2 点击 / 2 屏），
  //   现为「成员发展」卡头右侧主 CTA：一次点击＝展开页内考察块 ＋ 挂载既有实现 ＋ 打开录入表单。
  container.querySelector('.talent-insp-cta')?.addEventListener('click', () => {
    const details = container.querySelector('#talent-insp');
    const host = container.querySelector('#talent-insp-host');
    if (!details || !host) return;
    if (!details.open) details.open = true;
    _mountInspection(container.querySelector('#talent-insp-body'), ctx).then(() => {
      const body = container.querySelector('#talent-insp-body');
      const formBtn = body?.querySelector('#btn-org-upload-insp');
      // 表单未展开才点（已展开时该钮是「收起录入」，不得反向折叠）
      if (formBtn && !body.querySelector('#org-insp-form-panel')) formBtn.click();
      smoothScroll(host, { block: 'start' });
      body?.querySelector('#org-insp-tf-select')?.focus();
    });
  });
  // 批次 540：待办跳转（考察 / 半年核对）落到本页——展开考察块并定位成员（缺 id 给显式提示）
  _consumePendingTarget(container, ctx);
}

/** 页内定位提示（与待办壳同语法：`data-nav-target-missing`，一次只留一条） */
function _pendingHint(container, text) {
  if (!container) return;
  container.querySelectorAll('[data-nav-target-missing]').forEach((el) => el.remove());
  const hint = document.createElement('div');
  hint.dataset.navTargetMissing = '1';
  hint.setAttribute('role', 'status');
  hint.className = 'card rounded-xl p-3 mb-4 text-xs text-[var(--status-warning-text)] bg-amber-50 border border-amber-200';
  hint.textContent = text;
  container.prepend(hint);
}

/** 消费待办跳转目标（kind=inspection；talent→inspection 契约落点） */
function _consumePendingTarget(container, ctx) {
  const pending = PendingTarget.peek();
  if (!pending || pending.tab !== 'talent') return;
  const target = PendingTarget.consume();
  const host = container.querySelector('#talent-insp-host');
  const details = container.querySelector('#talent-insp');
  if (!host || !details) {
    _pendingHint(container, '未定位到具体条目（本页考察块未挂载）');
    return;
  }
  details.open = true;
  _mountInspection(container.querySelector('#talent-insp-body'), ctx).then(() => {
    const row = target.id ? container.querySelector(`[data-roster-jump="${target.id}"]`) : null;
    if (row) {
      smoothScroll(row, { block: 'center' });
      flashHighlight(row);
      return;
    }
    smoothScroll(host, { block: 'start' });
    _pendingHint(container, target.id
      ? '未定位到具体条目（该成员可能已移出列表）；已展开「考察记录（活动 / 专班）」。'
      : '未定位到具体条目（本次跳转未带对象编号）；已展开「考察记录（活动 / 专班）」。');
  });
}

// 考察块的挂载 promise（同一体例只 import 一次；卡头 CTA 与折叠摘要共用）
let _inspMountPromise = null;

function _mountInspection(body, ctx) {
  if (!body) return Promise.resolve();
  if (body.dataset.inspectionMounted === '1') return _inspMountPromise || Promise.resolve();
  body.dataset.inspectionMounted = '1';
  _inspMountPromise = import('./inspection-tab.js?v=20261120a').then((m) => {
    if (!body.isConnected) return;
    m.renderContent(ctx, body);
    _normalizeInspectionCopy(body);
  });
  return _inspMountPromise;
}

function _renderInspectionSlot(container, ctx) {
  const host = container.querySelector('#talent-insp-host');
  if (!host) return;
  // 2026-10-25 Task 3：原生 details——标题在 summary 外，展开态在 `open` 上（原 `_inspSlotOpen` 已删）。
  // 2026-11-08 波次 C：主入口已提到「成员发展」卡头 CTA；本块承担「查已有考察 + 就地补录」的档案面，
  //   不再与卡头 CTA 争夺同一入口措辞。批次 699（L-13 #8）：标题改「考察记录（活动 / 专班）」——
  //   组织台接收面覆盖纪检提交的活动类与专班类记录。
  host.innerHTML = `
    <div class="card rounded-xl card-standard disclosure-host">
      <h3 class="disclosure__title" id="talent-insp-title">考察记录（活动 / 专班）</h3>
      <details class="disclosure" id="talent-insp">
        <summary class="disclosure__summary" id="talent-insp-toggle" aria-labelledby="talent-insp-title"></summary>
        <div id="talent-insp-body" class="disclosure__body"></div>
      </details>
    </div>`;
  const details = host.querySelector('#talent-insp');
  const body = host.querySelector('#talent-insp-body');
  bindDisclosures(container);
  if (details?.open) _mountInspection(body, ctx);
  details?.addEventListener('toggle', () => {
    if (details.open) _mountInspection(body, ctx);
  });
}

/**
 * 统一内嵌考察子页的动作文案（2026-10-18 Task 14）：
 * 外层已叫「录入考察」，内层 `inspection-tab.js` 的「录入事项考察 / 收起表单 / 上传考察表单」属于同一动作的三种写法。
 * 这里只在**渲染后**把可见文案归一到「录入考察 / 收起录入」（不改子页实现、不复制表单）。
 * 2026-11-08 波次 C：内层重渲染后按钮是**新节点**，故每次 sync 重新取按钮（原固定引用会与新节点脱钩）。
 * @param {HTMLElement|null} body 内嵌考察宿主
 */
function _normalizeInspectionCopy(body) {
  if (!body) return;
  const sync = () => {
    const btn = body.querySelector('#btn-org-upload-insp');
    if (!btn) return;
    const panel = body.querySelector('#org-insp-form-panel');
    const open = !!panel && !panel.classList.contains('hidden');
    const label = open ? '收起录入' : '录入考察';
    if (btn.textContent !== label) btn.textContent = label;
  };
  sync();
  if (body.dataset.inspCopyObserved) return;
  body.dataset.inspCopyObserved = '1';
  new MutationObserver(sync).observe(body, { childList: true, subtree: true, characterData: true });
}
