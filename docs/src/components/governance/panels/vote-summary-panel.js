// role: [工程师]+[AI]
// vote-summary-panel.js — 支书端表态汇总矩阵（议题 × 应到成员）
// 展示：应到/已表态/未表态统计 + 矩阵（选项标签随活动 optionSet：deliberative 同意/异议/附言、formal 赞成/反对/弃权；
//   异议红底高亮、附言完整显示）+ formal 票数统计（赞成/反对/弃权）+ quorumCheck 通过条件提示
// 操作：截止按钮（prompt 设置截止时间，留空立即截止 → lockVotes）→ votes-locked 事件冒泡
// 权限：canLock = 支书/副支书（副书同权 2026-09-11 裁定；server 同源 SECRETARY_AND_DEPUTY_ROLES）；
//   其余角色 canLock=false 时按钮位置改为明示「截止表态由支书/副支书操作」（不留静默空缺）
// 应到总数 = activity.voteConfig.voterIds.length（AV2 创建时固化）；旧活动/线下无 voteConfig 回退
//   committeeMembers.length。矩阵成员由调用方传入（有 voteConfig → voterIds 映射人员；无 → 权威支委名单
//   resolveVoterIds('committee')，过滤见 inspector.js；server/routes/committee.js 旧活动
//   回退名单同样按 users.role 派生（P1-09，勿再本地罗列支委成员）。选项集/标签权威 = vote-config.js OPTION_SETS（勿再本地硬编码）
// T8（2026-11-16 支书裁定）：**分母保持开会时冻结的 voterIds**（不改成实时应到）；开会后转出 / 滞留的成员
//   从未表态人数中移出，单列「已转出，不计」（判据 = vote-config.js::isVoterOutOfRoster，只用人员档案既有事实）。
import { fetchVotes, lockVotes, votedCountOf, tallyOf, ballotsOf } from '../../../services/activity/committee-vote.js?v=20261120a';
import { optionSetOf, isAnonymousActivity, isVoterOutOfRoster } from '../../../services/activity/vote-config.js?v=20261120a';
import { showToast, escHtml as esc } from '../../../core/base/utils.js?v=20261120a';
// R2-2（2026-09-06）：决议「待落实」跟进管理器（记录决议视图内勾选/保存/销项；本文件保留原版本串——
//   唯一引用方 components/record/inspector.js 属禁改文件无法同步 ?v=，改动经子模块新版本串保证取新代码）
import { loadActivities } from '../../../services/activity/activity.js?v=20261120a';
import {
  resolutionFollowupSectionHtml, bindResolutionFollowupSection,
} from './resolution-followup-manager.js?v=20261120a';
// 批次 39：表态矩阵并入单一源「人 × 项目」矩阵（原 .vs-matrix 自建实现撤除，Q-23-18 收敛）
import { renderRelationMatrix } from '../../ui/relation-matrix.js?v=20261120a';

// HTML 转义统一走 core/base/utils.js escHtml（2026-09-03 去重收口）

/**
 * quorumCheck 通过条件提示（跨层正确性 1.4）：与 `agenda-follow-up.js::quorumBlockMessage`
 * 的执行判据一致——出席（已表态，含弃权）需 > 应到/2、赞成需 > 应到/2，
 * 两者的最小整数均 = `Math.floor(total / 2) + 1`（不是 ceil(total/2)）。
 * @param {number} total 应到（有表决权）人数
 * @returns {string} 提示文案（HTML 片段，`>` 已转义）
 */
export function quorumConditionHint(total) {
  const need = Math.floor(total / 2) + 1;
  return `通过条件：出席 &gt; 应到/2 且 ≥ ${need} 人，赞成同样 ≥ ${need} 人（出席含弃权）`;
}

/**
 * 冻结应到名单的现状分类（T8，2026-11-16 支书裁定）：
 *   · 分母 = 开会时冻结的 `voteConfig.voterIds`（不改成实时应到）；
 *   · 开会后「已转出 / 滞留」且尚未表态的成员，从「未表态」移出、单列「已转出，不计」。
 * 纯函数（判据由调用方注入 `excludedOf`，便于单独验证计数）；不含任何颜色 / DOM。
 * @param {{voterIds:string[], votedIds:string[], excludedOf:(id:string)=>boolean}} params
 * @returns {{total:number, voted:number, pending:number, excluded:string[]}}
 */
export function frozenVoterCounts({ voterIds, votedIds, excludedOf }) {
  const roster = Array.isArray(voterIds) ? voterIds : [];
  const voted = new Set(Array.isArray(votedIds) ? votedIds : []);
  const excluded = roster.filter((id) => !voted.has(id) && excludedOf(id));
  return {
    total: roster.length,
    voted: voted.size,
    // 已表态（含不在名单内的历史票）不减分母；未表态 = 冻结名单 − 已表态 − 已转出/滞留
    pending: Math.max(0, roster.length - voted.size - excluded.length),
    excluded,
  };
}

export async function renderVoteSummary(container, { activity, committeeMembers, canLock }) {
  const votes = await fetchVotes(activity.id);
  const locked = activity.votesLocked === true;
  const items = Array.isArray(activity.agenda) ? activity.agenda.filter((item) => item?.agendaStep !== 'discussion') : [];
  // 无记名（2026-09-12 支书裁定）：矩阵/结果页只呈现「已投 / 未投 + 汇总计数」，
  //   逐人选项不落库亦不展示（参与记录仍可见，供催办与人数核验）；记名保持逐人现状。
  const anonymous = isAnonymousActivity(activity);
  const votedCount = votedCountOf(votes);
  // 应到总数：voteConfig.voterIds（创建时固化应到名单）优先；旧活动/线下无 voteConfig → committeeMembers.length
  // T8（2026-11-16）：分母 = 开会时冻结的名单，不改成实时应到；开会后转出 / 滞留者只从未表态里移出。
  const frozenIds = Array.isArray(activity.voteConfig?.voterIds)
    ? activity.voteConfig.voterIds
    : committeeMembers.map((m) => m.id);
  const total = frozenIds.length;
  const rosterCounts = frozenVoterCounts({
    voterIds: frozenIds,
    votedIds: ballotsOf(votes).map((v) => v.personId),
    excludedOf: isVoterOutOfRoster,
  });
  const os = optionSetOf(activity);
  const optionSet = activity.voteConfig?.optionSet;
  const labelOf = (pos) => (os.labels && os.labels[pos]) || pos;
  const options = (Array.isArray(os.options) && os.options.length > 0) ? os.options : [];
  const isFormal = optionSet === 'formal';
  const quorumCheck = activity.voteConfig?.quorumCheck === true;

  // 票数统计（计数行 tally：无记名直读、记名由逐人 position 现算；两形态同口径）
  const tally = tallyOf(votes);
  let tallyHtml = '';
  if (isFormal || anonymous) {
    const parts = options.map((p) => `${labelOf(p)} ${Number(tally[p]) || 0}`).join(' · ');
    tallyHtml = `<div class="vs-tally">票数统计：${parts} · 已表态 ${votedCount}/${total}${anonymous ? ' · 无记名（不展示个人选项）' : ''}</div>`;
  }
  // quorumCheck（支部党员大会硬校验）时显示通过条件提示（与 agenda-follow-up 判据同口径：
  //   出席 / 赞成均需 > 应到/2，即 ≥ floor(应到/2)+1）
  let quorumHtml = '';
  if (quorumCheck) {
    quorumHtml = `<div class="vs-quorum">${quorumConditionHint(total)}</div>`;
  }

  // R2-2 决议「待落实」区（仅含已记录「通过」的议程；支书/副支书可管理——canLock 副书同权 2026-09-13）
  const followupHtml = resolutionFollowupSectionHtml({ activity, canManage: canLock === true });

  container.innerHTML = `
    <div class="vote-summary">
      <div class="vs-head">
        <strong>表态汇总</strong>
        <span class="vs-stat" title="应到＝有表决权党员（预备党员无表决权）；分母为开会时冻结名单，不随成员变动回改">应到 ${total} · 已表态 ${votedCount} · 未表态 ${rosterCounts.pending}</span>
        ${locked ? '<span class="vs-locked">已截止</span>' : (canLock === true ? '<button class="btn-outline vs-lock" type="button">截止表态</button>' : '<span class="text-xs text-gray-500">截止表态由支书/副支书操作</span>')}
      </div>
      ${rosterCounts.excluded.length > 0
        ? `<div class="vs-stat">已转出，不计 ${rosterCounts.excluded.length}<span title="开会后转出 / 滞留的成员已不可能再表态，不计入未表态；应到总数仍为开会时冻结名单">（含转出与滞留；不影响应到分母）</span></div>`
        : ''}
      ${tallyHtml}
      ${quorumHtml}
      <!-- 批次 39：表态矩阵并入单一源「人 × 项目」矩阵（relation-matrix）——行＝议题、列＝应到成员，
           与既有 .vs-matrix 同向（转置由组件的「按人/按项目」能力天然具备）；异议红底/未投灰字经 cellClass 保留 -->
      <div id="vs-matrix-host"></div>
    </div>
    ${followupHtml}`;

  // 表态矩阵（批次 39 并入单一源 relation-matrix）：行＝议题 / 列＝应到成员，与既有 .vs-matrix 同向
  renderRelationMatrix(container.querySelector('#vs-matrix-host'), {
    stateKey: `vote-summary-${activity.id}`,
    mode: 'byItem',
    persons: committeeMembers.map((m) => ({ id: m.id, name: m.name })),
    items: items.map((it) => ({ id: it.id, title: it.item || '(无标题议题)' })),
    // colLimit 0＝不封顶：议题维＝本场活动的议程条数（有界，不随年份累积），不需要「最近 6 项」上限；
    // rowLimit 0＝人维不分页：本域人维是**列**（应到成员＝本场活动一份固定名单，单场有界），
    //   与「会随年份累积的人维」（考勤/考察/分工/报名）不同——表态矩阵须一屏看全表决分布，
    //   分页会把应到成员切到别的页，反而看不出全局（例外已在 relation-matrix.test.mjs S5 登记备案）。
    colLimit: 0,
    rowLimit: 0,
    personLabel: '成员',
    itemLabel: '议题',
    emptyText: '本活动暂无可表态的议题',
    cell: (pid, iid) => {
      const v = votes.find((x) => x.personId === pid && x.agendaItemId === iid);
      // 无记名：只呈现已投/未投（无逐人选项可展示）；记名：逐格显示选项 + 附言
      if (anonymous) return v ? '已投' : '未投';
      if (!v) return '—';
      return `${esc(labelOf(v.position))}${v.note ? `<span class="vs-note">${esc(v.note)}</span>` : ''}`;
    },
    // 「异议」红底 / 「未投」灰字：复用 styles.css 既有语义类 .vs-object / .vs-none（本组件不写样式）
    cellClass: (pid, iid) => {
      const v = votes.find((x) => x.personId === pid && x.agendaItemId === iid);
      if (!v) return 'vs-none';
      if (!anonymous && v.position === 'object') return 'vs-object';
      return '';
    },
  });

  // R2-2 决议落实事件绑定；操作完成后重取最新活动并整卡重绘（含矩阵票数刷新）
  const rerenderSummary = async () => {
    try {
      const fresh = loadActivities().find((x) => x.id === activity.id) || activity;
      await renderVoteSummary(container, { activity: fresh, committeeMembers, canLock });
    } catch (e) {
      console.warn('[vote-summary] 决议落实变更后重绘失败', e);
    }
  };
  bindResolutionFollowupSection({ root: container, activity, canManage: canLock === true, onChanged: rerenderSummary });

  const lockBtn = container.querySelector('.vs-lock');
  lockBtn?.addEventListener('click', async () => {
    // 防连点：截止落库期间禁用按钮（异步期间重复点击会重复锁定请求）
    if (lockBtn.dataset.processing === '1') return;
    const deadline = window.prompt('设置表态截止时间（留空立即截止）：', '');
    // 取消（prompt 返回 null）不截止
    if (deadline === null) return;
    // 输入非空但 Date.parse 无法解析 → 提示并中止（留空才视为立即截止；服务端再行精确校验）
    if (deadline.trim() && Number.isNaN(Date.parse(deadline))) {
      showToast('error', '截止时间格式无效');
      return;
    }
    lockBtn.dataset.processing = '1';
    lockBtn.disabled = true;
    lockBtn.style.opacity = '0.5';
    try {
      await lockVotes({ activityId: activity.id, votesLocked: true, voteDeadline: deadline.trim() || undefined });
      container.dispatchEvent(new CustomEvent('votes-locked', { bubbles: true }));
      // 成功路径恢复按钮（重绘为异步进行，若监听缺失/失败也不残留禁用态）
      lockBtn.dataset.processing = '';
      lockBtn.disabled = false;
      lockBtn.style.opacity = '';
    } catch (e) {
      console.warn('[vote-summary] 截止操作失败：', e);
      showToast('error', (e && e.message) || '截止操作失败');
      lockBtn.dataset.processing = '';
      lockBtn.disabled = false;
      lockBtn.style.opacity = '';
    }
  });
}
