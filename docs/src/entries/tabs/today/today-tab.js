// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  entries/tabs/today/today-tab.js — 「今天」共享渲染组件（批次 299，B 版式）
// ════════════════════════════════════════════════════════════════
// 六角色工作台（支书/副书、组织、宣传、纪检、组长、普通成员）共用；
// 数据源 = services/governance/today-summary.js buildTodaySummary（实时同源派生，无第二份存储）。
// 本组件只读：不内建任何处理能力，全部点击直达对应处理处（≤1 跳）——
//   会议/分工行 → activity.html?id=…；到期/逾期行 → onNav('todo')（onNav 未提供则空操作）。
//
// 版式（2026-09-30 批次 299 · 支书裁定「B 行动 / 日程双卡」；2026-10-01 批次 320 按「工作类型＝动作性质」改准左卡分组；
//   **2026-10-01 批次 329 支书再裁「单一轴」：左卡只留一条轴＝`TodoActionType` 七类，卡名改「今天要办」，色条只表紧迫度**）：
//   左 2/3「要办」＝ **只有一个轴：按动作性质分组的 `TodoActionType` 七类**（审核 / 提交 / 赋权 / 参与 /
//     归档 / 阅读 / 追踪）。**逾期 / 今天到期不再单开段**——降为**行内色条**（红＝已逾期 · 金＝今天到期 ·
//     灰＝随时）；**今日分工 / 待我表态 / 未读通知 / 待我处理的汇报也不再各起段头**，而是**按动作性质归入七类**
//     （分工 / 表态 → `participate` 参与；通知 → `read` 阅读；汇报 → `review` 审核。映射单一源＝下方 `SOURCE_ACTION`）。
//     为什么改：支书评「**我并不知道 这几个h4排布是什么逻辑？我看不懂！！**」——原左卡把「紧迫度 / 动作性质 /
//     角色分工 / 事项来源」**四条轴混在同一层 h4 上**，读不出统一逻辑 ⇒ 收成一条轴。
//     每组**组标题＝动作性质＋计数**、**行内右端＝业务域小胶囊**（九域降为胶囊）——原「今天到期 / 本岗待办」
//     两段已由分组取代（支书评「信息量居然这么少…第一次进入的界面居然只是一个花瓶」）。
//   右 1/3「日程」＝ 今天（会议）→ 接下来（未来 7 天）一条时间轴（单一段头）＋ 卡头「看日历」入口（B02 合卡，单一卡头 / 单一空态）。
//   **信息自陈（形轴·2026-10-01 批次 329 收窄）**：**行左 3px 竖色条只表「紧迫度」**——红＝逾期 /
//   金＝今天到期 / 灰＝随时（**不再兼表角色分工 / 会议 / 通知**——同一形状只承担一件事）；**分类走胶囊**
//   （活动类型 / 业务域 / 来源标签）；有时间者走「时间轴行」（时间 ＋ 标题 ＋ 类型胶囊）。
//   紧迫度 → 行色条 ＋ 组内次序（位轴）：逾期 > 今天到期 > 无截止；组内按截止升序、**无截止者殿后**。
//   ⚠ 计数只留一处（§4.14）：各组计数只在**组标题**出现一次（`_segHead`；异步注入汇报时同步 +n）。
//   ⚠ 未读通知 / 待我表态 / 待处理的汇报**不再各起段头**——按 `SOURCE_ACTION` 归入「阅读 / 参与 / 审核」组；
//     未读通知跳转与顶栏铃铛同一落点 `notice.html?id=`；待处理汇报＝顶栏「一键汇报」角标同一集合。
// 字号：一律沿用 DESIGN_SYSTEM §3.2.2 档位表 + 今天/待办视觉基线（只取 12/13/14/16 四档）——
//   卡片/页面标题 16px · 段标题 h4 14px/600 · 计数 13px/500 · 行标题 13px · 胶囊与 meta 12px。
//   **正文区禁止 10/11px**（真源＝`.text-xs` 12px / `.text-sm` 14px / `text-body-sm` 13px）。
// 主题色 = 各工作台 accent 的样式变量（--app-accent 等，不新造体系，同 overview/统计卡用法）。
// 注入防护：标题/内容/截止等用户可控数据一律经 escHtml 后入 innerHTML。
// ════════════════════════════════════════════════════════════════

import { escHtml as esc, _fmtDate } from '../../../core/base/utils.js?v=20261120a';
import { icon } from '../../../core/base/icons.js?v=20261120a';
import { buildTodaySummary, TODO_ACTION_ORDER, TODO_ACTION_LABELS } from '../../../services/governance/today-summary.js?v=20261120a';
// 批次 47-I（Q-23-41 ②，支书 2026-09-15 裁定）：本组组员进展**由服务端汇总**——
// api 态打服务端汇总接口、mock 态调同一纯函数（单一入口 `loadMemberProgress`）。
import { loadMemberProgress } from '../../../services/member/member-progress.js?v=20261120a';
import { resolveVisibleTargets } from '../../../services/core/visibility.js?v=20261120a';
import { mockDB } from '../../../core/domain/domain.js?v=20261120a';
import { tokenOf } from '../../../core/base/version-token.js?v=20261120a'; // P0 域写版本戳（spec §二.4）
import { RESIDENCE_KEY } from '../../../services/member/roster.js?v=20261120a'; // 滞留覆盖 raw 源（roster 禁改不内改）
import { PREVIEW_KEY } from '../../../services/branch/org-base-data-preview.js?v=20261120a'; // 基础数据预览 raw 源
import { memoizeRender } from '../../../components/ui/memoize-render.js?v=20261120a'; // P2 渲染守卫（spec §四.1）
// 批4（2026-09-09 支书批「域参数」）：组长学期组员进展归集提醒开关（读侧注入后 = 当前支部有效默认）
import { POLICY_DEFAULTS } from '../../../core/domain/policy-defaults.js?v=20261120a';
// 批次 299「待我处理」两源——**单一源复用**，不另立取数口径：
//   · 未读通知 ＝ 顶栏铃铛同一取数（NoticeStore.list retention:'visible'）＋ 统一落消息详情（notice.html?id=）
//   · 待处理汇报 ＝ 顶栏「一键汇报」角标同一集合（IssueNotify.getUnread(我)）
import { NoticeStore } from '../../../services/governance/notice.js?v=20261120a';
import { IssueStore, IssueNotify } from '../../../services/governance/issues.js?v=20261120a';
// 批次 304「待我表态」三件——**判据与读口皆单一源**，不在本文件重写投票规则：
//   · 我是否应到表决人 ＝ `vote-config.js::isVoterOf`（角色无关，只看固化名单）
//   · 我是否已对某议程项表态 ＝ `committee-vote.js::hasVoted`
//   · 当前登录人 ＝ `AuthStore.getCurrentUser()`
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { isVoterOf } from '../../../services/activity/vote-config.js?v=20261120a';
import { hasVoted } from '../../../services/activity/committee-vote.js?v=20261120a';
// 活动类型胶囊（批次 301）：变体判据＝单一源 `activityTypeBadgeVariant`（三会一课＝brand 红 / 主题党日＝gold 金），
//   渲染唯一源＝`components/ui/badge.js`；**本文件不手写类型色值**。
import { activityTypeBadgeVariant, WORK_DOMAIN_COLORS, SEMESTER_REMIND_OPEN_MONTHS, SEMESTER_REMIND_FIRST_WEEK_LAST_DAY } from '../../../core/domain/constants.js?v=20261120a';
import { resolveDocumentUrl } from '../../../core/base/page-url.js?v=20261120a';
// 徽章扎口出口（2026-09-30 批次 304 改准）：`components/ui/badges.js` 是**唯一调用口**
//   （其文件头明写「调用方一律 import badges.js；内部实现文件 badge.js / status-badge.js 可各自演进」）；
//   批次 301 我直连了实现文件 `badge.js` ⇒ 本批收回归口，**零行为变化**。
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';
// 2026-10-18 繁专项 Task 7：汇报类行统一落到待办「待答复」收件箱（PendingTarget 一次性定位）。
// 提交入口只在「我的处置」；今天页只读、不重复提供提交位。
import { PendingTarget } from '../../../core/session/pending-target.js?v=20261120a';
// 批次 540 波次 1：待办行点击按**动作级**契约落地（`todo-actions.js` ＋ `workspace-nav.js` 单一出口），
//   不再一律 `data-go="todo"`；inline 类落到待办该行（行尾 / 浮窗才是完成位）。
import { resolveTodoAction } from '../../../core/domain/todo-actions.js?v=20261120a';
import { executeTodoAction, goToWorkspaceTab } from '../../../core/session/workspace-nav.js?v=20261120a';
// Task 6：「今天」是跨对象日程摘要，不属活动工作台 ⇒ direct；缺 id 不跳转。
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';

import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
import { renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 工作台主题色走 CSS 变量（各台 bootstrap 已按 accent 注入；缺省兜底党建红），同 overview/统计卡用法
const ACCENT = 'var(--app-accent)';

// ── P2 渲染守卫（2026-09-07 · spec §四.1）────────────────────────
// 今天卡为「读多写少」只读聚合视图：buildTodaySummary 内部已有 P0/P1 缓存，本守卫省的
// 是全链重算与 HTML 拼装/DOM 重建（每次无关 setState 切回/刷新都会触发整卡重建）。
// key = 今天日期 + 各数据源 tokenOf(todo/member/activity/signup/attendance/notice/issue) + 源数组
//   length 指纹 + member 覆盖/预览 raw 源（滞留覆盖 RESIDENCE_KEY / 基础数据预览 PREVIEW_KEY 的
//   写口不在 bump 链 → raw 内容比对兜底）+ 登录人/角色（同容器内容因人而异）。
//   批次 299 补 notice / issue 两枚（「待我处理」两源：通知标记已读与汇报状态变化都须落重建）。
// 命中 → 现 DOM 保留（只读卡无交互状态；旧行点击事件仍在）；marker 防跨 tab 内容误命中。
function _rawStorage(key) {
  try { return typeof localStorage === 'undefined' ? '' : (localStorage.getItem(key) || ''); } catch (_) { return ''; }
}
function _arrLen(arr) {
  return Array.isArray(arr) ? arr.length : 0;
}
function _todayMemoKey(personId, role) {
  return [
    `day=${_fmtDate(new Date())}`,
    `todo=${tokenOf('todo')}`,
    `member=${tokenOf('member')}|${_rawStorage(RESIDENCE_KEY)}|${_rawStorage(PREVIEW_KEY)}`,
    `activity=${tokenOf('activity')}+${_arrLen(mockDB.activities)}`,
    `signup=${tokenOf('signup')}+${_arrLen(mockDB.signups)}`,
    `attendance=${tokenOf('attendance')}+${_arrLen(mockDB.attendances)}`,
    `notice=${tokenOf('notice')}`,
    `issue=${tokenOf('issue')}`,
    // 批次 304 补 agendaVotes：今天页「待我表态」读该集合 ⇒ 我表态 / 支书截止后须重算
    //   （bump 点在源写口 services/activity/committee-vote.js；length 兜底覆盖幂等 upsert 情形）
    `votes=${tokenOf('agendaVotes')}+${_arrLen(mockDB.agendaVotes)}`,
    `person=${personId || ''}|role=${role || ''}`,
  ].join('|');
}

/** 'YYYY-MM-DD' → 中文月日+星期（如 '2026-09-06' → '9月6日 周日'）；非法返回 '' */
function _dateLabel(dateStr) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || ''));
  if (!m) return '';
  const y = +m[1], mo = +m[2], d = +m[3];
  const wd = ['日', '一', '二', '三', '四', '五', '六'][new Date(y, mo - 1, d).getDay()];
  return `${mo}月${d}日 周${wd}`;
}

/** 'YYYY-MM-DD' → '9/30'（近期安排行日期短标） */
function _shortDate(dateStr) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || ''));
  return m ? `${+m[2]}/${+m[3]}` : '';
}

// ── 信息自陈·形轴（2026-09-30 批次 299）──────────────────────────
// 状态由**行左 3px 竖色条**自陈（色随紧迫度/状态），不再用「圆点」点缀；分类走胶囊；
// 有时间者走时间轴行。
// 2026-10-26 Task 5：行式载体（w-full ＋ text-left）保留 `.btn-ghost`——它是**非动作行载体**
//   （整行点击跳转），白名单理由见 ui-control-system-guard::V5；纯文字动作「全部 ›」改 `.link`
//   （静态下划线 ＋ 尾随箭头），写入口「写入活动 / 看日历」改 `.btn-outline`（描边动作档）。

/** 卡尾「最近动态 / 下一步动作」（2026-11-21 批次 588 · B-522-1）：
 *  最近 3 条已发生活动（同一可见性单一源，纯展示派生）＋ 最高优先动作组的直达入口；
 *  两者都并进「要办」卡内，不新增顶层块（SD-509）。 */
function _recentStripHtml(recent = [], nextGroup = null) {
  const rows = recent.map((r) => _row(
    'var(--neutral-400)',
    `<span class="text-sm text-gray-700 flex-1 min-w-0 truncate">${esc(r.title)}</span><span class="text-xs text-gray-500 flex-none tabular-nums">${esc(String(r.date || '').slice(5))}</span>`,
    `data-go="activity" data-act-id="${esc(r.activityId)}" title="${esc(r.title)}"`,
  )).join('');
  const next = nextGroup
    ? `<button type="button" class="btn-text today-all flex-shrink-0 text-xs" data-today-all="todo">下一步：${esc(nextGroup.label)} · ${nextGroup.count} 项 ›</button>`
    : '';
  return `
    <div class="pt-3 border-t border-gray-100 space-y-2" data-today-recent>
      <div class="flex items-center justify-between gap-2">
        <h4 class="font-title-cn text-sm font-semibold text-gray-700">最近动态</h4>
        ${next}
      </div>
      ${rows || emptyStateHtml({ text: '暂无最近动态', variant: 'inline', className: 'px-1 py-2' })}
    </div>`;
}

/** 段标题（卡片内小分组）：h4 ＋ `text-sm`（14px/600）；`n` 给计数，`allKind` 给右上「全部 ›」 */
function _segHead(title, n = null, allKind = '') {
  const count = (n !== null && n > 0) ? _count(n) : '';
  const all = allKind
    ? `<button type="button" class="btn-text today-all flex-shrink-0 text-xs" data-today-all="${allKind}">全部 ›</button>`
    : '';
  return `
    <div class="flex items-center justify-between mb-2">
      <h4 class="font-title-cn text-sm font-semibold text-gray-700">${title}${count}</h4>
      ${all}
    </div>`;
}

/** 段头数字（仅 n>0 显示）：13px/500——**下级计数不得大于组标题**（层级：标题 14 > 计数 13） */
function _count(n) {
  return n > 0 ? `<span class="text-body-sm font-medium ml-2 tabular-nums" style="color:var(--neutral-800);">${n}</span>` : '';
}

/** 清单行（行式载体）：行首 6px 状态圆点（`bar`＝圆点色）。
 *  2026-11-04 批次 534：左侧 3px 竖色条退出界面信号，状态改由圆点 ＋ 行内文字表达。 */
function _row(bar, inner, attrs = '') {
  return `
    <button type="button" class="btn-ghost today-go w-full flex items-center gap-2 text-left"
      ${attrs}>
      <span class="w-1.5 h-1.5 rounded-full flex-shrink-0" style="background:${bar};" aria-hidden="true"></span>
      ${inner}
    </button>`;
}

/** 角色胶囊（分类标签：**只上标签形**，§2.9.3 U3）——只服务**项目角色**（组织者 / 深度参与者）；
 *  活动**类型**一律走 `_typeChip`（类别色），两者语义不同、色不得混。 */
function _chip(text) {
  if (!text) return '';
  return `<span class="text-xs px-2 py-1 rounded-full flex-shrink-0" style="background:var(--app-accent-soft-bg);color:var(--app-accent-soft-text);">${esc(text)}</span>`;
}

/** **活动类型**胶囊（批次 301）：走类别色单一源 —— 三会一课＝党建红（brand）· 主题党日系＝党徽金（gold）·
 *  其余＝中性灰。**不再与「角色」共用主题色胶囊**（角色≠活动类别，两者语义不同、色不得混）。 */
function _typeChip(type) {
  if (!type) return '';
  return badgeHtml(esc(type), activityTypeBadgeVariant(type));
}

// ── 左卡：要办 ───────────────────────────────────────────────
//  单一轴（2026-10-01 批次 329 · 支书裁「甲 单一轴＝动作性质」「甲 只表紧迫度」）：
//    · **分类轴**＝动作性质七类（`TodoActionType`；组序/组名＝`TODO_ACTION_*` 单一源）；
//    · **紧迫度轴**＝行左 3px 竖色条（红＝逾期 / 金＝今天到期 / 灰＝随时）——**同一形状只承担一件事**。

/** 事项来源 → 动作性质（**单一源映射**）：非待办来源（分工/表态/通知/汇报）并入哪一类。
 *  分工 / 表态 → `participate`（参与：我要到场 / 我要动嘴表态）；通知 → `read`（阅读）；汇报 → `review`（审核）。 */
const SOURCE_ACTION = { duty: 'participate', vote: 'participate', notice: 'read', report: 'review' };

/** 待办 → 统一行模型 `{key, bar, inner, attrs}`（key＝组内紧迫度排序键，无截止殿后）：
 *  行左 3px 条**只表紧迫度**（红＝逾期 / 金＝今天到期 / 灰＝随时）；分类走胶囊（业务域）。
 *  批次 540：行不再笼统 `data-go="todo"`，改 `data-go="action"` ＋ `actionKey/sourceId/todoId`，
 *  点击由 `todo-actions.js` 契约解析（switch / direct / inline 三模式，见 `runTodayAction`）。 */
function _todoEntry(it, today) {
  const overdue = !!it.deadline && it.deadline < today;
  const dueToday = !!it.deadline && it.deadline === today;
  // 逾期＝warning（与待办同源）；error 只留给阻断 / 失败。
  const bar = overdue ? 'var(--status-warning)'
    : dueToday ? 'var(--status-warning)' : 'var(--neutral-400)';
  const titleCls = overdue ? 'text-[var(--status-warning-text)] font-medium' : 'text-gray-800';
  const metaCls = overdue ? 'text-[var(--status-warning-text)] font-medium' : 'text-gray-500';
  // 2026-11-04 Task 3.7：早于今天的件必须标「逾期」，与「今日到期」的日期同屏时可区分——
  //   日期本身保留完整 ISO（行内 tabular-nums 不变，真机件按它核对截止 ≤ 今天），
  //   逾期 / 今日只在日期前加状态标签（不靠颜色单独承载信息）。
  const dueLabel = overdue
    ? badgeHtml('逾期', 'danger', { extraClass: 'flex-shrink-0' })
    : dueToday ? badgeHtml('今天', 'warning', { extraClass: 'flex-shrink-0' }) : '';
  return {
    key: it.deadline || '9999-12-31',
    bar,
    inner: `<span class="text-body-sm flex-1 min-w-0 truncate ${titleCls}">${esc(it.title || '未命名待办')}</span>
       ${_domainChip(it.domain, it.domainLabel)}
       ${it.sourceMonth ? `<span class="text-xs text-gray-500 flex-shrink-0">来自 ${esc(it.sourceMonth)}活动</span>` : ''}
       ${dueLabel}
       <span class="text-xs tabular-nums flex-shrink-0 ${metaCls}">${esc(it.deadline || '')}</span>`,
    attrs: `data-go="action" data-action-key="${esc(it.actionKey || '')}" data-source-id="${esc(it.sourceId || '')}" data-group-key="${esc(it.groupKey || '')}" data-todo-id="${esc(it.id || '')}" title="${esc(it.title || '')}"`,
  };
}

/** 行尾「可点」暗示（参与类 / 审核类共用同一枚标记，2026-11-04 Task 3.7） */
function _chevron() {
  return '<span class="text-xs text-gray-500 flex-shrink-0" aria-hidden="true">›</span>';
}

/** 今日分工 → 参与类行（角色走胶囊；点击进活动详情）。无截止 ⇒ 紧迫度＝灰（随时）。 */
function _dutyEntry(d) {
  return {
    key: '9999-12-31',
    bar: 'var(--neutral-400)',
    inner: `<span class="text-body-sm text-gray-800 flex-1 min-w-0 truncate">${esc(d.activityTitle || '未命名活动')}</span>
       ${_chip(d.role)}
       ${_chevron()}`,
    attrs: `data-go="activity" data-act-id="${esc(d.activityId)}" title="${esc(d.activityTitle || '')}"`,
  };
}

/** 待我表态 → 参与类行（判据单一源见 `_myVoteList`；点击进活动详情逐条表态） */
function _voteEntry(a) {
  return {
    key: '9999-12-31',
    bar: 'var(--neutral-400)',
    inner: `<span class="text-body-sm text-gray-800 flex-1 min-w-0 truncate">${esc(a.title || '未命名活动')}</span>
       ${_chevron()}`,
    attrs: `data-go="activity" data-act-id="${esc(a.id)}" title="${esc(a.title || '')}"`,
  };
}

/** 未读通知 → 阅读类行（与顶栏铃铛同一取数 `_unreadNotices`、统一落 `notice.html?id=`） */
function _noticeEntry(n) {
  return {
    key: '9999-12-31',
    bar: 'var(--neutral-400)',
    inner: `<span class="text-body-sm text-gray-800 flex-1 min-w-0 truncate">${esc(n.title || n.content || '未命名通知')}</span>
       <span class="text-xs tabular-nums text-gray-500 flex-shrink-0">${esc(n.publishDate || '')}</span>`,
    attrs: `data-go="notice" data-notice-id="${esc(n.id)}" title="${esc(n.title || '')}"`,
  };
}

/** 待处理汇报 → 审核类行（与顶栏「一键汇报」角标同一集合；点击进待办「待答复」并定位该条） */
function _reportEntry(i) {
  return {
    key: '9999-12-31',
    bar: 'var(--neutral-400)',
    inner: `<span class="text-body-sm text-gray-800 flex-1 min-w-0 truncate">${esc(i.title || i.body || '待处理汇报')}</span>
       ${_chevron()}`,
    attrs: `data-go="todo" data-report-id="${esc(i.id)}" title="${esc(i.title || '')}"`,
  };
}

/** 统一行载（左 3px 条只表紧迫度） */
function _entryRow(e) { return _row(e.bar, e.inner, e.attrs); }

/** **业务域**胶囊（`D-787` 合并后 **6 类**）：**只上标签形**（§2.9.3 U3）——域是**分类**不是状态、
 *  也不是「活动类别」，故默认不占功能色；色只留给「行左 3px 条」的紧迫度自陈。
 *  配色单一源＝`constants.js::WORK_DOMAIN_COLORS`（体例同 `ACTIVITY_CAT_COLOR`）；带色胶囊加
 *  `data-domain` 供真机锚定，深色态走固定语义 tone（不随主题）。 */
const DOMAIN_TONE = { project: 'danger' };
function _domainChip(domain, label) {
  if (!label) return '';
  const c = WORK_DOMAIN_COLORS[domain];
  if (!c) return `<span class="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600 flex-shrink-0">${esc(label)}</span>`;
  return `<span class="tint-pill" data-domain="${esc(domain)}" data-tone="${DOMAIN_TONE[domain] || 'neutral'}">${esc(label)}</span>`;
}

/**
 * **按动作性质分组**（2026-10-01 批次 320 立；**批次 329 收成单一轴**）：
 *   **为什么改**：支书评今天页「**我并不知道 这几个h4排布是什么逻辑？我看不懂！！**」——原左卡把
 *   「紧迫度 / 动作性质 / 角色分工 / 事项来源」**四条轴混在同一层 h4** 上 ⇒ 收成**一条轴＝动作性质**。
 *   **做法**：`TodoActionType` 七类摊开——**组标题 ＝ 动作性质 ＋ 计数**；**行内右端 ＝ 业务域小胶囊**；
 *   **行左 3px 条只表紧迫度**（红/金/灰）；**非待办来源按 `SOURCE_ACTION` 归入七类**
 *   （分工/表态 → 参与；通知 → 阅读；汇报 → 审核——汇报为异步，渲染后由 `_fillPendingReports` 注入）。
 *   ⚠ 组序 / 组名＝唯一源 `TODO_ACTION_ORDER` / `TODO_ACTION_LABELS`（`today-summary.js` 导出，与
 *     `byAction` 同源）；**空组不渲染**（空维度不占位）；计数只在组标题出现一次（§4.14）。
 */
function _actionGroupsBlock(s) {
  const today = s.date || '';
  const byType = new Map();
  const push = (at, e) => { if (!byType.has(at)) byType.set(at, []); byType.get(at).push(e); };

  // 主源：本岗在办待办（`byAction` 已按动作性质分好组）——**今天页只留今日到期与逾期**，
  // 不列全量未完成待办（2026-10-18 繁专项 Task 7；无截止/未来截止项留在待办 tab 查看）。
  for (const g of (Array.isArray(s.byAction) ? s.byAction : [])) {
    for (const it of (g.items || [])) {
      if (!today || !it.deadline || it.deadline > today) continue;
      push(g.actionType, _todoEntry(it, today));
    }
  }
  // 并入：今日分工 / 待我表态 → 参与；未读通知 → 阅读（汇报为异步，见 `_fillPendingReports`）
  for (const d of (Array.isArray(s.myDuties) ? s.myDuties : [])) push(SOURCE_ACTION.duty, _dutyEntry(d));
  let personId = '';
  try { personId = AuthStore.getCurrentUser()?.personId || ''; } catch (_) { personId = ''; }
  for (const a of _myVoteList(personId)) push(SOURCE_ACTION.vote, _voteEntry(a));
  for (const n of _unreadNotices()) push(SOURCE_ACTION.notice, _noticeEntry(n));

  const blocks = [];
  for (const at of TODO_ACTION_ORDER) {
    const entries = byType.get(at);
    if (!entries || !entries.length) continue;   // 空组不出现（空维度不占位）
    entries.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)); // 组内紧迫度升序、无截止殿后
    const rows = entries.map(_entryRow).join('');
    blocks.push(`<div data-action-group="${esc(at)}">${_segHead(TODO_ACTION_LABELS[at], entries.length)}<div class="space-y-2" data-action-rows="${esc(at)}">${rows}</div></div>`);
  }
  return blocks.join('');
}

/**
 * **待我表态**（同步，2026-09-30 批次 304 立；批次 329 改为**返回数据**供并入「参与」类）：
 *   我在本场**固化应到名单**内、活动为线上异步表决、尚未锁定、且我对它的议程**还没表态** ⇒ 列为待办。
 * 依据：支书 2026-09-30 原话「**即使是支部书记 / 其他支委 投票，在投票的时候也就是普通党员**」
 *   ⇒ **表态权与角色无关**（判据单一源＝`vote-config.js::isVoterOf`），且**每个人的清单各不相同**
 *   （「我不知道 每个人的 div 是否有所区别？」——正是此意：由名单决定，不由角色决定）。
 * 呈现：**每场只报一行**（进活动详情页逐条表态，不在桌面重复列议程明细）。
 */
function _myVoteList(personId) {
  if (!personId) return [];
  const votes = mockDB.agendaVotes || [];
  const list = [];
  for (const a of (mockDB.activities || [])) {
    if (!a || !isVoterOf(a, personId)) continue;
    if (a.voteConfig?.mode !== 'async' || a.votesLocked) continue;
    const pending = (Array.isArray(a.agenda) ? a.agenda : [])
      .filter(it => it && it.id && !hasVoted(votes, personId, it.id));
    if (!pending.length) continue;
    list.push(a);
  }
  return list.slice(0, 3);
}

/** 未读通知取数（同步，与顶栏铃铛**同源**）：`NoticeStore.list` ＋ `retention:'visible'` */
function _unreadNotices() {
  try {
    return NoticeStore.list({ activeOnly: true, sortBy: 'date', retention: 'visible' })
      .filter(n => n && !n.read).slice(0, 3);
  } catch (_) { return []; }
}

/** 待处理汇报实体填充（异步）：与顶栏「一键汇报」角标**同一集合** ⇒ **注入「审核」组**。
 *  无该组则**动态建组**（`review` 在 `TODO_ACTION_ORDER` 首位 ⇒ 前置）；有则该组计数同步 +n
 *  （§4.14：计数只留在组标题一处）。空集合则不动 DOM（不留空壳）。 */
async function _fillPendingReports(container, personId, onNav) {
  const groupsHost = container && container.querySelector('[data-today-groups]');
  if (!groupsHost) return;
  let issues = [];
  try {
    await IssueStore.loadAll();
    issues = IssueNotify.getUnread(personId)
      .map(id => IssueStore.getById(id)).filter(Boolean).slice(0, 3);
  } catch (err) {
    console.warn('[today-tab] 待处理汇报读取失败：', err);
    // 读口失败不得静默成空（批次 590 · UI ⑤.1）：给可重试提示，不伪装成「无汇报」。
    const strip = document.createElement('div');
    strip.className = 'px-1 py-2 flex items-center gap-2';
    strip.innerHTML = '<span class="text-xs text-[var(--status-error-text)]">汇报加载失败</span><button type="button" class="btn-outline btn-sm">重试</button>';
    strip.querySelector('button').addEventListener('click', () => {
      strip.remove();
      _hydrateReportRows(groupsHost, personId);
    });
    groupsHost.appendChild(strip);
    return;
  }
  if (!issues.length) return;
  const at = SOURCE_ACTION.report;
  const entries = issues.map(_reportEntry);
  const rowsHtml = entries.map(_entryRow).join('');
  let groupEl = groupsHost.querySelector(`[data-action-group="${at}"]`);
  if (groupEl) {
    const rowsHost = groupEl.querySelector(`[data-action-rows="${at}"]`);
    if (!rowsHost) return;
    rowsHost.insertAdjacentHTML('beforeend', rowsHtml);
    const headCount = groupEl.querySelector('h4 span');   // `_segHead` 的计数 span（h4 内唯一 span）
    if (headCount) headCount.textContent = String(rowsHost.querySelectorAll('.today-go').length);
  } else {
    groupsHost.insertAdjacentHTML('afterbegin',
      `<div data-action-group="${esc(at)}">${_segHead(TODO_ACTION_LABELS[at], entries.length)}<div class="space-y-2" data-action-rows="${esc(at)}">${rowsHtml}</div></div>`);
    groupEl = groupsHost.firstElementChild;
  }
  // 新注入行绑定点击（主渲染的 `.today-go` 循环已跑过）
  const fresh = Array.from(groupEl.querySelectorAll('.today-go')).slice(-entries.length);
  fresh.forEach(b => b.addEventListener('click', () => _navPending(b, onNav)));
  // 空态提示随首个分组出现而移除
  const emptyHint = container.querySelector('[data-today-empty]');
  if (emptyHint) emptyHint.remove();
}

/** 待处理汇报的落点：待办「待答复」收件箱（PendingTarget 一次性定位；onNav 未提供时为空操作） */
function _navPending(btn, onNav) {
  if (btn.dataset.go !== 'todo') return;
  const id = btn.dataset.reportId || '';
  PendingTarget.set(id ? { tab: 'todo', kind: 'report', id } : { tab: 'todo', kind: 'report' });
  if (typeof onNav === 'function') onNav('todo');
}

/**
 * 待办行的**动作级**落点（批次 540）：与待办页同一契约（`todo-actions.js` ＋ `workspace-nav.js`）。
 *  · switch / direct → `executeTodoAction`（含 fail-closed 可见提示与缺 id 提示）；
 *  · inline → 今天页只读，完成位在待办行尾 / 浮窗 ⇒ 切到待办并定位该行；
 *  · 未登记动作 → 落到待办并定位该行（不得只 toast）。
 * 批次 541：定位键改用**聚合组键**（待办页行键 `role:actionKey`）——待办本体 id 不是行键，
 *  用它作 PendingTarget.id 时选择器永不命中；无组键（非聚合来源）才退回待办本体 id。
 * @param {HTMLElement} btn `.today-go[data-go="action"]`
 * @param {string} role 本台角色键
 */
function runTodayAction(btn, role) {
  const groupKey = btn.dataset.groupKey || '';
  const todoId = btn.dataset.todoId || '';
  const todoLike = {
    id: todoId,
    // switch 落点的定位键：组键优先（组 → 行唯一的稳定键）
    pendingId: groupKey,
    actionKey: btn.dataset.actionKey || '',
    sourceId: btn.dataset.sourceId || '',
    role,
    items: btn.dataset.sourceId
      ? [{ id: btn.dataset.sourceId, sourceId: btn.dataset.sourceId }]
      : [],
  };
  const resolved = resolveTodoAction(todoLike, role);
  if (resolved && resolved.mode !== 'inline') {
    executeTodoAction(todoLike, role);
    return;
  }
  goToWorkspaceTab('todo', { kind: 'todo', id: groupKey || todoId || null }, role);
}

// ── 右卡：我的日程 ───────────────────────────────────────────────

/** 时间轴行：时间（tabular-nums）＋ 标题 ＋ 类型胶囊 ＋ ›；点击 → activity.html */
function _meetingRow(m) {
  return _row(ACCENT,
    `<span class="text-xs tabular-nums text-gray-500 w-11 flex-shrink-0">${esc(m.start || '—')}</span>
     <span class="text-body-sm text-gray-800 font-medium flex-1 min-w-0 truncate">${esc(m.title || '未命名会议')}</span>
     ${_typeChip(m.type)}
     <span class="text-xs text-gray-500 flex-shrink-0">›</span>`,
    `data-go="activity" data-act-id="${esc(m.activityId)}" title="${esc(m.title || '')}"`);
}

function _meetingRows(s) {
  return (Array.isArray(s.hasMeeting) ? s.hasMeeting : []).map(_meetingRow);
}

/** 「看日历」只读入口（2026-09-30 批次 310 支书裁定：全角色可从桌面日历跳转）：
 *  落各台同 id 的「活动日历」页签；2026-10-27 Task 6.4 起「写入活动」只留顶栏 CTA。
 *  2026-11-03 B-522-1：原独立「活动管理」段头与页签名同名，入口并进「日程」卡头右侧，段头撤销。 */
function _calendarEntryHtml() {
  return `<button type="button" class="btn-outline today-go flex items-center justify-center gap-2" data-go="calendar">看日历</button>`;
}

/** 近期安排（未来 7 天，不含今天）：灰条 ＋ 日期短标 ＋ 标题 ＋ 类型胶囊；点击 → 活动详情。
 *  日期与「今天」的会议时间同占行首固定宽列 ⇒ 同一条时间轴，不再各起段头。 */
function _upcomingRows(s) {
  const items = Array.isArray(s.upcoming) ? s.upcoming : [];
  return items.map(u => _row('var(--neutral-400)',
    `<span class="text-xs tabular-nums text-gray-500 w-11 flex-shrink-0">${esc(_shortDate(u.date))}</span>
     <span class="text-body-sm text-gray-800 flex-1 min-w-0 truncate">${esc(u.title || '未命名活动')}</span>
     ${_typeChip(u.type)}`,
    `data-go="activity" data-act-id="${esc(u.activityId)}" title="${esc(u.title || '')}"`));
}

/** 全空 → **一张卡：一句现状 + 唯一动作「看待办」**（`close-six-dim-gaps` T8）。
 *  2026-10-27 Task 6.4（脏乱繁 · 空态）：原「今天要办 / 日程」两卡各示一句空态、右卡尾部再放
 *    「写入活动 / 看日历」两枚入口 ⇒ 首屏两张等权大卡 + 两个下一步。现合并为一张卡的一行说明。
 *  2026-11-15 T8（DESIGN_SYSTEM §4.18 C6 / §12.16）：空态只留**一枚动作**——原「全部 ›」＋「看日历」
 *    两个并列出口撤掉，改为「看待办」；动作走统一导航契约 `workspace-nav.goToWorkspaceTab`，
 *    不依赖调用方是否传 `onNav`（未传时不会变死链）。 */
function _allEmptyHtml() {
  return `
    <div class="card rounded-xl card-standard" data-today-empty>
      ${renderCardHeader({ title: `要办` })}
      <div class="py-4">
        ${emptyStateHtml({
          text: '今天暂无待办与安排',
          variant: 'inline',
          actionHtml: '<button type="button" class="btn-outline" data-today-empty-go="todo">看待办</button>',
        })}
      </div>
    </div>`;
}

// ── 批4 组长学期组员进展提醒（leader.semesterReportReminder）────────────────────────────────
// ⚠ **授权说明（Q-23-41，2026-09-15 支书追问「我为什么会批准这些信息…这完全是滑稽！」）**：
//   本提醒**随批4「域参数」批次一起进仓**，全仓**没有**支书就该**具体功能**逐项批准的记录；
//   原注释写的「支书 2026-09-09 批」指的是**批4 这个批次整体**，**不等于逐项批准**（纪律见 CLAUDE.md **R-70**）。
// 2026-09-15 支书裁定（AskUserQuestion）：**保留提醒、改为服务端汇总**——
//   原「请在『组员进展』逐人归集…形成小组学期进展底稿」是**人工收集要求**（支书：「我从来没说过
//   要有一个**收集过程**」），**已删除**；现由服务端汇总四项（在办/超期/缺勤/考察待确认）**呈报实况**。
// 开关 = policy leader.semesterReportReminder.enabled（读侧注入后 = 当前支部有效默认）；
// 窗口 = 每年两学期开学首周（3 月 / 9 月 1–7 日，简单实现——与滞留复核窗非同构故不引入学期窗表）；
// 防重复弹 = 按人存 localStorage 键 gsm1921-pref-<personId>-semester-report-remind-<学期键>
// （学期键 'YYYY-H1'（3 月）/'YYYY-H2'（9 月）；首次查看/去归集即标记，本学年同窗不再弹）。
// 提醒窗（开学首周）= 单一源 constants.js（批次 530 · B-520-3）：月份与首周末日不再本地写字面量。
const LEADER_REMIND_OPEN_MONTHS = SEMESTER_REMIND_OPEN_MONTHS;
const LEADER_REMIND_FIRST_DAY_MAX = SEMESTER_REMIND_FIRST_WEEK_LAST_DAY;

/** 当前学期键（仅开学月返回 'YYYY-H1'/'YYYY-H2'；非开学月返回 null；纯函数供单测） */
export function leaderSemesterReportTermKey(now = new Date()) {
  const d = new Date(now);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const mo = d.getMonth() + 1;
  if (mo === LEADER_REMIND_OPEN_MONTHS[0]) return `${y}-H1`;
  if (mo === LEADER_REMIND_OPEN_MONTHS[1]) return `${y}-H2`;
  return null;
}

/** 是否处于开学首周提醒窗（3 月 / 9 月 1–7 日；纯函数供单测） */
export function isLeaderSemesterRemindWindow(now = new Date()) {
  const d = new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  const mo = d.getMonth() + 1;
  const day = d.getDate();
  return LEADER_REMIND_OPEN_MONTHS.includes(mo) && day <= LEADER_REMIND_FIRST_DAY_MAX;
}

function _lsrMarkKey(personId) {
  const term = leaderSemesterReportTermKey();
  if (!personId || !term) return null;
  return `gsm1921-pref-${personId}-semester-report-remind-${term}`;
}
function _lsrGet(key) {
  try { return key ? (typeof localStorage === 'undefined' ? null : localStorage.getItem(key)) : null; }
  catch { return null; }
}
function _lsrMark(key) {
  try { if (key && typeof localStorage !== 'undefined') localStorage.setItem(key, '1'); } catch { /* 忽略 */ }
}

/** 组长开学提醒条 HTML（关闭时返回 ''；数据/文案 = 简单引导，不引入新通知类型） */
function _leaderSemesterRemindHtml(personId) {
  const cfg = POLICY_DEFAULTS.leader && POLICY_DEFAULTS.leader.semesterReportReminder;
  if (!cfg || !cfg.enabled) return '';
  if (!isLeaderSemesterRemindWindow()) return '';
  const key = _lsrMarkKey(personId);
  if (!key || _lsrGet(key)) return ''; // 本学年同窗已提醒过
  return `
    <div class="card rounded-xl p-4" data-leader-sem-remind="1">
      <div class="flex items-start gap-3">
        <span class="flex-none w-8 h-8 rounded-lg flex items-center justify-center" style="background:var(--surface-card);color:var(--app-accent-soft-text);">${icon('bell', { className: 'icon-base w-4 h-4' })}</span>
        <div class="flex-1 min-w-0">
          <p class="font-title-cn text-sm font-semibold text-gray-800">本学期组员进展</p>
          <p class="text-xs text-gray-700 mt-2" data-lsr-facts>正在汇总…</p>
          <div class="flex flex-wrap items-center gap-2 mt-3">
            <button type="button" class="btn-accent font-medium" data-lsr-act="go">去「组员进展」看汇总</button>
            <button type="button" class="btn-outline" data-lsr-act="later">本学期已处理，不再提醒</button>
            <!-- 就近深链（2026-09-17 支书已裁）：本条提醒的开关就是本域可调参数，就地给去设置该分区的入口 -->
            <a href="./settings.html#domain-leader" class="text-xs text-gray-500 hover:text-gray-700 transition-colors">本条提醒开关 → 组长职责参数（设置）</a>
          </div>
        </div>
      </div>
    </div>`;
}

/** 呈报实况（批次 47-I，Q-23-41 ②）：展示**服务端汇总**的四项实况（不再要人手工归集）。
 *  api 态由服务端计算、mock 态同一纯函数；读取失败降级为文字提示，不崩页。
 *  `data-lsr-source` 标出数据来源（api / mock），供真机普查核对。 */
async function _fillLeaderSemesterFacts(block, personId) {
  const host = block.querySelector('[data-lsr-facts]');
  if (!host) return;
  try {
    const targets = resolveVisibleTargets('leader', personId);
    const { rows, source } = await loadMemberProgress({ personIds: targets.map(t => t.personId) });
    const sum = rows.reduce((a, r) => ({
      active: a.active + (r.active || 0),
      overdue: a.overdue + (r.overdue || 0),
      absent: a.absent + (r.absent || 0),
      inspPending: a.inspPending + (r.inspPending || 0),
    }), { active: 0, overdue: 0, absent: 0, inspPending: 0 });
    const gap = rows.filter(r => r.overdue > 0 || r.absent > 0 || r.inspPending > 0).length;
    host.textContent = `本组 ${rows.length} 人：在办 ${sum.active} 项 · 超期 ${sum.overdue} 项 · 缺勤未补 ${sum.absent} 次 · 考察待确认 ${sum.inspPending} 条 · 需跟进 ${gap} 人`;
    host.dataset.lsrSource = source;
  } catch (err) {
    console.warn('[today-tab] 组员进展汇总读取失败：', err);
    host.textContent = '汇总暂时读取失败（可稍后重试）';
  }
}

/** 开学提醒条交互：标记已提醒并收掉条（go=跳组员进展 tab；onNav 缺省则仅收条） */
function bindLeaderSemesterRemind(container, personId, onNav) {
  const block = container.querySelector('[data-leader-sem-remind]');
  if (!block) return;
  _fillLeaderSemesterFacts(block, personId); // 异步呈报实况（不阻塞首屏渲染）
  const dismiss = () => {
    const key = _lsrMarkKey(personId);
    if (key) _lsrMark(key);
    block.remove();
  };
  container.querySelectorAll('[data-lsr-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.lsrAct === 'go' && typeof onNav === 'function') onNav('members');
      dismiss();
    });
  });
}

/**
 * 渲染「今天」tab 共享组件（六工作台置首/登录落点；只读速览）
 * @param {HTMLElement} container — 工作台内容容器（各台从 AuthStore.getCurrentUser() 取 personId/role 后传入）
 * @param {Object} params
 * @param {string} params.personId — 当前登录人成员档案 id（如 p1/p13）
 * @param {string} params.role     — 待办角色键（如 secretary/org-commissioner/…）
 * @param {(tabId:string)=>void} [params.onNav] — 可空：切 tab 回调；到期/逾期行与「全部」跳转用
 *   （未提供则相关点击为空操作，组件仍可独立预览）。tabId 语义：'todo'=待办（含「待答复」汇报收件箱，
 *   汇报行另写 PendingTarget 定位）；'calendar'=各台同 id 的只读「活动日历」页签（2026-09-30 批次 310：全角色「看日历」落点）；
 *   会议「全部」用 'activities'（各工作台活动列表所在 tab 的语义 id，接线时按台映射/无则忽略）。
 * @param {()=>void} [params.onCreateActivity] — 可空：活动管理快捷入口「建活动」回调（直达既有「写入活动」入口）。
 *   仅接线的工作台传入（当前＝支书台）；未传入则不渲染该快捷入口（其余台的今日页形态不变）。
 */
export function renderTodayTab(container, { personId, role, onNav, onCreateActivity } = {}) {
  if (!container) return;

  // P2 渲染守卫：数据键未变且现 DOM 为上次真实产物 → 整卡保留（跳过 buildTodaySummary
  // 全链重算与 HTML/DOM 重建）。未命中 → 执行 render（重建路径，行为与改造前一致）。
  memoizeRender(container, _todayMemoKey(personId, role), () => {
    // 实时聚合；异常不崩页：保留卡头与骨架，卡内显式错误态（R3-U08：不得把失败伪装成「今天暂无」）
    let summary;
    let summaryError = false;
    try {
      summary = buildTodaySummary({ personId, role });
    } catch (err) {
      console.warn('[today-tab] buildTodaySummary 失败，已渲染错误态：', err);
      summaryError = true;
      summary = { date: '', hasMeeting: [], overdue: [], dueToday: [], myDuties: [], upcoming: [] };
    }
    const dateLabel = _dateLabel(summary.date) || _dateLabel(_fmtDate(new Date()));

    // 批4：组长开学周提醒条（仅组长角色；开关/窗口/防重复见 _leaderSemesterRemindHtml）
    const leaderSemReminder = role === 'leader' ? _leaderSemesterRemindHtml(personId) : '';

    // 左卡「要办」＝ **单一轴：动作性质七类**（2026-10-01 批次 329 · 支书裁「甲 单一轴＝动作性质」「甲 「今天要办」」）。
    //   ⚠ 原「逾期区 / 今天到期 / 本岗待办 / 今日分工 / 待我表态 / 未读通知 / 待我处理的汇报」七段
    //     已收成**一条轴**——「四轴混在同一层 h4」正是支书所斥「这几个 h4 排布是什么逻辑？我看不懂！！」的根源。
    //   ⚠ 「全部 ›」留在**卡标题行**（分组不再只有一个段头，链接留任一段头都显得只属于那一段）。
    //   ⚠ 卡片**首个子 div 须为标题行**（真机件 `today-action-groups-e2e` 以其定位「全部 ›」）。
    const actionGroupsHtml = _actionGroupsBlock(summary);
    const recentStrip = _recentStripHtml(summary.recent || [], (summary.byAction || [])[0] || null);
    const leftCard = summaryError
      ? `
      <div class="lg:col-span-2 card rounded-xl card-standard space-y-5 min-w-0">
        <div class="flex items-center justify-between">
          ${renderCardHeader({ title: `要办` })}
        </div>
        <div class="text-center py-8" data-today-error role="alert">
          <p class="text-sm text-gray-600">今天的汇总暂时读取失败</p>
          <button type="button" class="btn-outline mt-3" data-today-retry>重试</button>
        </div>
      </div>`
      : `
      <div class="lg:col-span-2 card rounded-xl card-standard space-y-5 min-w-0">
        <div class="flex items-center justify-between">
          ${renderCardHeader({ title: `要办` })}
          <button type="button" class="btn-text today-all flex-shrink-0 text-xs" data-today-all="todo">全部 ›</button>
        </div>
        <div data-today-groups class="space-y-5">${actionGroupsHtml}</div>
        ${actionGroupsHtml ? '' : `<div data-today-empty>${emptyStateHtml({ text: '今天暂无待办', variant: 'inline', className: 'px-1 py-2', actionHtml: '<button type="button" class="btn-outline" data-today-empty-go="todo">看待办</button>' })}</div>`}
        ${recentStrip}
      </div>`;
    // 右卡「日程」（B02）：今天与未来 7 天同属一条时间轴 ⇒ 合成一张卡、一个段头（日期与时间同占行首固定宽列），
    //   同屏只保留一个卡头与一个空态；「看日历」只读入口挂卡头右侧，原「今天 / 接下来」两个同名段头合并，
    //   段头右侧的「全部 ›」仍落各台活动列表（原会议段头的跳转保持不变）。
    const scheduleRows = [..._meetingRows(summary), ..._upcomingRows(summary)];
    const scheduleBlocks = scheduleRows.length
      ? `${_segHead('安排', scheduleRows.length, 'activities')}<div class="space-y-2">${scheduleRows.join('')}</div>`
      : '';
    const rightCard = `
      <div class="lg:col-span-1 space-y-5 min-w-0">
        <div class="card rounded-xl card-standard space-y-5">
          <div class="flex items-center justify-between gap-2">
            ${renderCardHeader({ title: `日程` })}
            ${_calendarEntryHtml()}
          </div>
          ${scheduleBlocks || emptyStateHtml({ text: '今天暂无安排', variant: 'inline', className: 'px-1 py-2' })}
        </div>
      </div>`;

    const body = summaryError
      ? `<div class="grid grid-cols-1 lg:grid-cols-3 gap-5">${leftCard}${rightCard}</div>`
      : (!actionGroupsHtml && !scheduleRows.length)
        ? _allEmptyHtml()
        : `<div class="grid grid-cols-1 lg:grid-cols-3 gap-5">${leftCard}${rightCard}</div>`;

    // 跨 tab 共享容器约定（同 todo/overview/assign/…）：本 tab 渲染时登记当前 tab 标记。
    // ⚠ 本 tab 此前缺此登记（2026-09-25 真机实测：活动管理 → 今天 → 活动管理，因 calendar-tab 的
    //   `dataset.currentTab` 守卫读到陈旧标记 'calendar' 而跳过整块重绘，残留上一 tab 内容）。
    //   本批的「建活动 / 看日历」与「+ 新建党小组活动」都要落回活动管理，故必须补上这一登记。
    container.dataset.currentTab = 'today';
    container.innerHTML = `
      <div class="space-y-4" data-ws-memo="today">
        <h2 class="page-frame__title">今天 · <span class="text-base font-normal text-gray-500">${esc(dateLabel)}</span></h2>
        ${leaderSemReminder}
        ${body}
      </div>`;

    // 行点击：会议/分工/近期安排 → 活动详情页；待办行 → 动作级落点（`runTodayAction`）；
    //   汇报行 → 待办「待答复」；通知 → 消息详情（同顶栏）；
    //   活动管理快捷入口：建活动 → onCreateActivity；看日历 → onNav('calendar')（各台同 id 的只读日历页签）
    // R3-U08：汇总失败时「重试」清掉本卡 memo 键后重走同一渲染链（数据未变也能真正重算）。
    container.querySelector('[data-today-retry]')?.addEventListener('click', () => {
      delete container.dataset.memoKey;
      renderTodayTab(container, { personId, role, onNav, onCreateActivity });
    });
    container.querySelectorAll('.today-go').forEach(btn => {
      btn.addEventListener('click', () => {
        const go = btn.dataset.go;
        if (go === 'activity') {
          const href = objectDetailHref('activity', btn.dataset.actId, { entry: 'today' });
          if (href) window.location = href;
        } else if (go === 'action') {
          runTodayAction(btn, role);
        } else if (go === 'todo' && typeof onNav === 'function') {
          if (btn.dataset.reportId) _navPending(btn, onNav);
          else onNav('todo');
        } else if (go === 'create-activity' && typeof onCreateActivity === 'function') {
          onCreateActivity();
        } else if (go === 'calendar' && typeof onNav === 'function') {
          onNav('calendar');
        } else if (go === 'notice') {
          _openNotice(btn.dataset.noticeId);
        }
      });
    });
    // 「全部」小链接：到期 → 'todo'；会议 → 'activities'（语义 id；无 onNav 则空操作）
    container.querySelectorAll('.today-all').forEach(btn => {
      btn.addEventListener('click', () => {
        if (typeof onNav !== 'function') return;
        onNav(btn.dataset.todayAll === 'todo' ? 'todo' : 'activities');
      });
    });
    // 空态唯一动作「看待办」：走统一导航契约（六台均注册 todo 页签；未命中时由 goToWorkspaceTab 给可见提示）
    container.querySelector('[data-today-empty-go]')?.addEventListener('click', () => {
      goToWorkspaceTab('todo', null, role);
    });
    // 待处理汇报**异步注入「审核」组**（与顶栏「一键汇报」角标同一集合；无组则动态建组）
    _fillPendingReports(container, personId, onNav);
    // 批4：组长开学周提醒条（去组员进展 / 本学期不再提醒 → 标记防重复弹并收条）
    bindLeaderSemesterRemind(container, personId, onNav);
  }, { marker: '[data-ws-memo="today"]' });
}

/** 未读通知直达（Task 3 · 2026-10-25：统一先落消息详情，不在导航前预写已读） */
function _openNotice(noticeId) {
  if (!noticeId) return;
  window.location.href = resolveDocumentUrl('notice.html', { searchParams: { id: noticeId } });
}
