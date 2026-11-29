// role: [工程师]+[AI]
// entries/tabs/prop/archive-tab-render.js — 档案页卡片与折叠区渲染（S4 批次 669 自 archive-tab.js 切出）

// role: [工程师]+[AI]
// 宣传委员工作台 Tab：档案归档（T-279 M3 拆分，照 M2 样板）
// 归档记录纯读 + 材料标准/模板 + 归档推进浮窗（材料确认清单）+ 上传宣传材料（attachments 双模式）。

import { icon } from '../../../core/base/icons.js?v=20261120a';
import { solidAccentStyle, activityTypeBadgeVariant, isActivityArchived } from '../../../core/domain/constants.js?v=20261120a';
import { POLICY_DEFAULTS } from '../../../core/domain/policy-defaults.js?v=20261120a';
// 活动类型胶囊（批次 301）：类别色走单一源（三会一课＝brand 红 / 主题党日＝gold 金），渲染唯一源 badge.js
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a'; // 扎口出口（批次 304 收回，勿直连 badge.js）
import { showToast, downloadCSV, downloadBlob, downloadUrl, _fmtDate, escHtml, escHtml as esc, todayLocal } from '../../../core/base/utils.js?v=20261120a';
// 2026-10-21 批次 497：本 tab 四个浮层（上传材料 / 文件外发 / 上传照片 / 标注照片）全部改走 `openModal`，
//   不再自建 overlay（统一 dialog 语义、sticky footer 与取消语义）。
import { openModal, closeModal, confirmDanger } from '../../../components/ui/modal.js?v=20261120a';
import { persist, getAuthToken, getApiBaseUrl, getAdapter } from '../../../data/data-adapter.js?v=20261120a';
import { withSelectedBranchScope } from '../../../data/adapters/api-adapter.js?v=20261120a';
import { mockDB } from '../../../core/domain/domain.js?v=20261120a';
import { bumpToken } from '../../../core/base/version-token.js?v=20261120a'; // P0 域缓存失效（spec §二.3）
import { loadActivities, listPublicityDrafts, setPublicityDraftStatus, PUBLICITY_DRAFT_STATUS, listGalleryCandidates, setGalleryFeatured, setGalleryPinned, isGalleryFeatured, isGalleryPinned } from '../../../services/activity/activity.js?v=20261120a';
import { isApiMode } from '../../../services/core/runtime.js?v=20261120a';
import { AuthStore, currentUserId } from '../../../services/core/auth.js?v=20261120a';
import { getPersonName } from '../../../services/member/person.js?v=20261120a';
// 批次 352（`D-746` · `D-744`② 业务过程类余项）：照片记录「作废（软）」——统一写口 ＋ 支委层判据
import * as SoftVoid from '../../../services/governance/soft-void.js?v=20261120a';
import { openVoidModal } from '../../../components/ui/void-record.js?v=20261120a';
import { addExternalDispatch, loadExternalDispatches, loadActiveDispatches } from '../../../services/activity/external-dispatch.js?v=20261120a';
// R2-40：归档材料写口（mock/api 同源）——api 落 archive_records、mock 落 localStorage
import { ArchiveStore } from '../../../services/activity/archive.js?v=20261120a';
// A② 归档缺口判据单一源（支书台「宣传材料待归档」实时组同源）：已归档但无归档记录的活动
import { getArchiveGapActivities, getEndedUnarchivedActivities } from '../../../services/governance/secretary-overview.js?v=20261120a';
// 统一检索引擎（支书 2026-09-13 裁定）：第一列是活动的表格一律接入（关键词 + 分面；≤8 行自动不渲染检索条）
import { renderFilteredList } from '../../../components/ui/list-filter.js?v=20261120a';
import { renderTabHeader, renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 批次 524（F · 输入单一源）：布局中立的控件积木（只出控件本体，不套 label / 外边距）
import { textInput, selectInput } from '../../../components/ui/forms.js?v=20261120a';
// 材料页深链 focusActivityId 的通用定位（只滚动 + 闪烁，不另造筛选器）
import { focusActivityAnchor } from '../../../components/ui/detail-anchor.js?v=20261120a';
import { renderDisclosure, bindDisclosures } from '../../../components/ui/disclosure.js?v=20261120a';
// Task 6：档案行位于跨对象聚合面（非活动所属工作台）⇒ direct 完整详情页；缺 id 退回纯文本行。
import { objectDetailHref } from '../../../core/domain/object-route.js?v=20261120a';

/** 活动行链接单一出口（Task 6.6：原生 a 即键盘可达；hover 下划线 + 箭头作为可点线索）。 */
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
import { _activityLinkHtml, _loadArchiveRecords, ARCHIVE_CATEGORY_STYLE, ARCHIVE_STATUS_LABEL, ARCHIVE_STATUS_STYLE, ARCHIVE_TEMPLATES, TODO_SEGMENTS, SEG_ON_CLASSES, SEG_OFF_CLASSES, _todoSegment, refreshArchivePage } from './archive-tab-core.js?v=20261120a';
import { _loadImageRecords, _renderPhotoWallSection } from './archive-tab-photo.js?v=20261120a';
import { _showArchiveUploadModal } from './archive-tab-act.js?v=20261120a'; // 上传入口在 act；两件只互引函数声明（ESM 延迟环安全）

export function _renderGallerySection() {
  const all = listGalleryCandidates();
  if (!all.length) return '';
  const featured = all.filter(isGalleryFeatured);
  return `
    <div class="mb-6">
      <div class="flex items-center gap-2 mb-1.5">
        <h4 class="text-sm font-bold text-gray-700">活动风采</h4>
        <span class="text-xs px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">已收录 ${featured.length} 项</span>
      </div>
      <div id="prop-gallery-list"></div>
    </div>`;
}

/** 归档记录折叠块（2026-11-01 Task 5）：本页**唯一检索条**挂在这里；id 保留 `archive-display-fold`
 *  （材料页 focusActivityId 深链按该 id 展开，见下方深链分支与 archive-deeplink-guard）。 */
export function _renderRecordsFold(count) {
  return `
    <details class="card rounded-xl p-4 mb-6" id="archive-display-fold">
      <summary class="font-title-cn text-sm font-bold text-gray-700 cursor-pointer select-none">
        归档记录
        <span class="text-xs font-normal text-gray-500 ml-1.5">${count} 条</span>
      </summary>
      <div class="mt-4"><div id="archive-list"></div></div>
    </details>`;
}

/** 回看卡（2026-11-01 Task 5）：活动风采 ＋ 照片墙合并为一块（纵向两段）；
 *  收录 / 置顶、照片上传 / 标注 / 作废等写口原样保留。 */
export function _renderReviewCard(ctx) {
  const galleryCount = listGalleryCandidates().length;
  const photoCount = _loadImageRecords().length;
  return `
    <section class="card rounded-xl p-4 mb-6" id="archive-review-card" aria-labelledby="archive-review-title">
      ${renderCardHeader({
        title: '回看',
        titleId: 'archive-review-title',
        meta: `活动风采 ${galleryCount} · 照片 ${photoCount}`,
      })}
      <div class="space-y-6">
        ${_renderGallerySection()}
        ${_renderPhotoWallSection(ctx)}
      </div>
    </section>`;
}

/** 低频查阅卡（2026-11-01 Task 5）：周报折叠 ＋ 模板与材料标准折叠合并为一块（两个折叠项）。 */
export function _renderLowFreqCard() {
  return `
    <section class="card rounded-xl p-4" id="archive-lowfreq-card" aria-labelledby="archive-lowfreq-title">
      ${renderCardHeader({ title: '低频查阅', titleId: 'archive-lowfreq-title', meta: '周报 · 模板与材料标准' })}
      <div class="space-y-2">
        ${_renderWeeklySlot()}
        ${_renderTemplateFold()}
      </div>
    </section>`;
}

/** 归档模板与材料标准折叠项（原独立折叠卡；2026-11-01 Task 5 并入低频查阅卡） */
export function _renderTemplateFold() {
  return renderDisclosure({
    id: 'archive-template-fold',
    title: '归档模板与材料标准',
    meta: '下载',
    level: 4,
    bodyHtml: `
      <div class="space-y-2 pt-1">
        ${ARCHIVE_TEMPLATES.map(t => `
          <div class="flex items-center justify-between p-2.5 rounded-lg bg-gray-50">
            <div>
              <span class="text-xs font-medium text-gray-700">${t.name}</span>
              <span class="text-xs px-1.5 py-0.5 rounded-full ${ARCHIVE_CATEGORY_STYLE[t.category]} ml-1.5">${t.category}</span>
            </div>
            <button class="btn-outline archive-tpl-btn text-xs px-3 py-1.5" data-tpl-name="${t.name}">下载</button>
          </div>
        `).join('')}
        <p class="help-note pt-1"><a href="./help.html#card-dom38-archive" class="help-note__link">见帮助 · 档案归档</a></p>
      </div>`,
  });
}

/** 收录行（收 / 撤一枚开关；判据单源见 _renderGallerySection）
 *  ⚠ 2026-09-29 批次 295：**减文案**（贴合 §4.18 C4 每屏文案/控件比）——去掉类型 chip、
 *  「活动日期：」前缀、以及「已收录」徽标（**按钮已说**：是「撤下」就说明已收录 ⇒ UI 自明）。 */
export function _galleryRowHtml(a) {
  const on = isGalleryFeatured(a);
  const pinned = isGalleryPinned(a);
  const btnCls = on
    ? 'bg-white text-gray-600 border-gray-200 hover:bg-surface-hover'
    : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100';
  return `
      <div class="p-3 rounded-xl bg-white border border-gray-100 flex items-center justify-between gap-3">
        ${_activityLinkHtml(a.id, 'flex-1 min-w-0', `
          <div class="text-sm font-medium text-gray-800 truncate">${escHtml(a.title || '未命名活动')}</div>
          <span class="text-xs text-gray-500">${escHtml(a.date || '—')} <span class="text-accent" aria-hidden="true">→</span></span>`, a.title || '未命名活动')}
        ${on ? `<button type="button" class="btn-outline gallery-pin-btn text-xs px-3 py-1.5 rounded-lg border transition-colors flex-shrink-0 ${pinned ? 'bg-amber-50 text-[var(--status-warning-text)] border-amber-200 hover:bg-amber-100' : 'bg-white text-gray-600 border-gray-200 hover:bg-surface-hover'}"
                data-activity-id="${escHtml(a.id)}" data-on="${pinned ? 'true' : 'false'}">${pinned ? '取消置顶' : '置顶'}</button>` : ''}
        <button type="button" class="btn-outline gallery-feature-btn text-xs px-3 py-1.5 rounded-lg border transition-colors flex-shrink-0 ${btnCls}"
                data-activity-id="${escHtml(a.id)}" data-on="${on ? 'true' : 'false'}">${on ? '撤下' : '收录到活动风采'}</button>
      </div>`;
}

// ── 周报（归档特例）折叠区（批次 367 · `#10` 单一轴）───────────────────────────────
// 支书 2026-10-04 逐字裁：「**周报作为 归档的一个 特例即可！！**」⇒ 原独立「周报报送」页签**降为
//   本页页内折叠区**（页签 10 → 9）。**实现单一源仍是 `entries/tabs/prop/weekly-tab.js`**
//   （本页只提供宿主容器 `#archive-weekly-host`，**不复制表单 / 不另写状态**）。
//   2026-10-25 Task 3：展开态由 `<details open>` 承载（原 `_weeklyOpen` 模块变量已删）。

/** 懒挂周报内容到宿主容器（`weekly-tab.js` 的 `refreshArchivePage(ctx, host)` 已支持传入宿主） */
export function _mountWeekly(host, ctx) {
  host.dataset.weeklyMounted = '1';
  import('./weekly-tab.js?v=20261120a').then(m => {
    if (host.isConnected) m.refreshArchivePage(ctx, host);
  });
}

/** 折叠项骨架（默认收起；标题聚焦周期归档，周期来自支部制度参数）。
 *  2026-11-01 Task 5：并入「低频查阅」卡（与模板标准同卡两个折叠项），不再自带外框。
 *  原「归档兜底不自伤」短路已撤（D-807④ 2026-10-06）：支书/副支书不再进入本台
 *  （代归档在支书台本台浮窗直执）⇒ 本页只有宣传委员可达，周报折叠区恒呈现。 */
export function _renderWeeklySlot() {
  return renderDisclosure({
    id: 'archive-weekly',
    title: '周期归档报送',
    meta: `当前按${POLICY_DEFAULTS.archive.periodic.unit === 'month' ? '月' : '周'}`,
    open: false,
    level: 4,
    bodyHtml: '<div id="archive-weekly-host" class="pt-2"></div>',
  });
}

/** 归档待办卡（2026-11-01 Task 5）：原「待归档活动 / 宣传初稿 / 归档缺口」三张并列卡合一，
 *  段内互斥切换（三段计数恒可见）；「上传材料」并入卡头右侧（入口不藏，空态也能直接补材料）。 */
export function _renderTodoCard({ endedUnarchived, publicityDrafts, pendingArchives, actionFacesEmpty }) {
  const counts = { ended: endedUnarchived.length, draft: publicityDrafts.length, gap: pendingArchives.length };
  const segBtn = ({ key, label }) => {
    const on = _todoSegment === key;
    const cls = on ? SEG_ON_CLASSES.join(' ') : `${SEG_OFF_CLASSES.join(' ')} hover:bg-[var(--surface-hover)]`;
    return `<button type="button" class="btn-tab archive-seg-btn px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-200 ${cls}"
      data-seg="${key}" aria-pressed="${on ? 'true' : 'false'}">${label} <span class="tabular-nums">${counts[key]}</span></button>`;
  };
  return `
    <section class="card rounded-xl p-4 mb-6" id="archive-todo-card" aria-labelledby="archive-todo-title">
      ${renderCardHeader({
        title: '归档待办',
        titleId: 'archive-todo-title',
        meta: `待归档 ${counts.ended} · 初稿 ${counts.draft} · 缺口 ${counts.gap}`,
        actions: `<button id="archive-upload-btn" class="btn-accent-soft flex-shrink-0 flex items-center justify-center gap-1.5">
          ${icon('upload', { className: 'w-3.5 h-3.5' })}<span>上传材料</span>
        </button>`,
      })}
      <div class="flex items-center gap-2 mb-3" role="group" aria-label="归档待办分段">
        ${TODO_SEGMENTS.map(segBtn).join('')}
      </div>
      ${_renderTodoPanel({ endedUnarchived, publicityDrafts, pendingArchives, actionFacesEmpty })}
    </section>
`;
}

/** 归档待办分段内容（2026-10-24 批次 508 的全局空态并入本卡）：
 *  某段为 0 时仍给该段空态说明；三段全空给全局空态（去向＝已归档记录在下方折叠区）。
 *  2026-11-15 T8（`close-six-dim-gaps`）：全局空态改为「一句现状 ＋ 唯一动作」——动作复用卡头既有的
 *    「上传材料」（同一 `_showArchiveUploadModal`，不新开写口）；**不新增块**（本页首屏已到 SD-509 上限 4 块）。 */
export function _renderTodoPanel({ endedUnarchived, publicityDrafts, pendingArchives, actionFacesEmpty }) {
  if (actionFacesEmpty) {
    // 2026-11-21 批次 588 · B-522-1：空态补「最近归档 3 条 ＋ 下一步动作」，避免整卡大块空白；
    //   数据取本页同一份 `archiveRecords`，纯展示派生，不新增请求、不新增顶层块。
    const recent = (_loadArchiveRecords() || [])
      .filter((r) => r && r.status === 'archived')
      .sort((a, b) => String(b.archivedAt || '').localeCompare(String(a.archivedAt || '')))
      .slice(0, 3);
    const recentRows = recent.map((r) => `
      <div class="flex items-center gap-2 text-xs">
        <span class="text-gray-700 flex-1 min-w-0 truncate">${esc(r.title || '未命名')}</span>
        <span class="text-gray-500 flex-none tabular-nums">${esc(String(r.archivedAt || r.date || '').split('T')[0])}</span>
      </div>`).join('');
    return `<div data-archive-empty role="status">
      ${emptyStateHtml({
        text: '暂无可归档内容 · 可先上传材料',
        variant: 'panel',
        actionHtml: '<button type="button" class="btn-outline" data-archive-upload-action>上传材料</button>',
      })}
      <div class="mt-3 pt-3 border-t border-gray-100 space-y-2" data-archive-recent>
        <div class="flex items-center justify-between gap-2">
          <h4 class="font-title-cn text-sm font-semibold text-gray-700">最近归档</h4>
          <span class="text-xs text-gray-500">下一步：补齐材料后可归档</span>
        </div>
        ${recentRows || emptyStateHtml({ text: '暂无归档记录', variant: 'inline', className: 'py-2' })}
      </div>
    </div>`;
  }
  if (_todoSegment === 'draft') {
    if (!publicityDrafts.length) return emptyStateHtml({ text: '暂无待审核的宣传初稿', variant: 'inline', className: 'py-3' });
    return `<p class="text-xs text-gray-500 mb-2">退回时可写一句修改说明。</p>
      <div class="space-y-2" id="prop-publicity-draft-list">${publicityDrafts.map(_publicityDraftRowHtml).join('')}</div>`;
  }
  if (_todoSegment === 'gap') {
    if (!pendingArchives.length) return emptyStateHtml({ text: '暂无归档缺口（已归档活动均已补齐宣传材料）', variant: 'inline', className: 'py-3' });
    return `<div class="space-y-2" id="archive-pending-list">${pendingArchives.filter(isActivityArchived).map(_pendingArchiveRowHtml).join('')}</div>`;
  }
  if (!endedUnarchived.length) return emptyStateHtml({
    text: '暂无待归档活动',
    variant: 'inline',
    className: 'py-3',
    actionHtml: '<button type="button" class="btn-outline" data-archive-upload-action>上传材料</button>',
  });
  return `<p class="text-xs text-gray-500 mb-2">活动归档由支书或本场组织者办理；此处只提示材料是否已补齐。</p>
    <div id="archive-ended-list"></div>`;
}

/** 引擎行渲染器（批次 47-H）：待归档活动一卡 */
export function _endedUnarchivedCardHtml(a) {
  return `
      <div class="p-3 rounded-xl bg-white border border-gray-100 flex items-center justify-between gap-3" data-archive-id="${escHtml(a.id)}">
        ${_activityLinkHtml(a.id, 'flex-1 min-w-0', `
          <div class="flex items-center gap-2 mb-0.5">
            <span class="text-sm font-medium text-gray-800 truncate">${escHtml(a.title || '未命名活动')}</span>
            ${a.type ? badgeHtml(escHtml(a.type), activityTypeBadgeVariant(a.type)) : ''}
            <span class="text-xs px-1.5 py-0.5 rounded-full border bg-amber-50 text-[var(--status-warning-text)] border-amber-200 shrink-0">已结束·未归档</span>
          </div>
          <span class="text-xs text-gray-500">活动日期：${escHtml(a.date || '—')} <span class="text-accent" aria-hidden="true">→</span></span>`, '查看活动详情')}
      </div>`;
}

/** SOP-B-38 宣传初稿（待审核）单行：被分工者交上来的初稿在这里审核 → 定稿 / 退回修改。
 *  判据与状态标签单一源 = services/activity/activity.js（listPublicityDrafts 缺省只列待审核）。
 *  定稿后的去向＝既有宣传材料归档链（OutputType.PUBLICITY），本区块不新开落点。 */
export function _publicityDraftRowHtml(r) {
  return `
      <div class="p-3 rounded-xl bg-white flex items-center justify-between gap-3">
        ${_activityLinkHtml(r.activity.id, 'flex-1 min-w-0', `
          <div class="flex items-center gap-2 mb-0.5">
            <span class="text-sm font-medium text-gray-800 truncate">${escHtml(r.rec.title || '未命名初稿')}</span>
            <span class="text-xs px-1.5 py-0.5 rounded-full border bg-sky-50 text-sky-700 border-sky-200 shrink-0">待审核</span>
          </div>
          <span class="text-xs text-gray-500">${escHtml(r.activity.title || '未命名活动')} · 撰写人 ${escHtml(r.rec.author || (r.rec.recordedBy ? getPersonName(r.rec.recordedBy) : '未署名'))}${r.rec.channel ? ' · 渠道 ' + escHtml(r.rec.channel) : ''} <span class="text-accent" aria-hidden="true">→</span></span>`, '查看活动详情')}
        <div class="flex items-center gap-2 flex-shrink-0">
          <button type="button" class="btn-accent-soft pdraft-finalize text-xs px-3 py-1.5" data-activity-id="${escHtml(r.activity.id)}" data-idx="${r.index}" style="cursor:pointer;">定稿</button>
          <button type="button" class="btn-outline pdraft-return text-xs px-3 py-1.5" data-activity-id="${escHtml(r.activity.id)}" data-idx="${r.index}" style="cursor:pointer;">退回修改</button>
        </div>
      </div>`;
}

/** 归档缺口单行（A② 2026-09-10）：已归档但宣传材料未提交的活动，带 data-archive-id 锚点。
 *  与「归档记录」列表区分：此处是「缺材料」的活动，记录列表是已建的材料条目。 */
export function _pendingArchiveRowHtml(a) {
  const dateLabel = a.archivedAt || a.date || '—';
  const typeLabel = a.type ? badgeHtml(escHtml(a.type), activityTypeBadgeVariant(a.type)) : '';
  return `
      <div class="p-3 rounded-xl bg-amber-50/60 border border-dashed border-amber-200 flex items-center justify-between gap-3" data-archive-id="${escHtml(a.id)}">
        ${_activityLinkHtml(a.id, 'flex-1 min-w-0', `
          <div class="flex items-center gap-2 mb-0.5">
            <span class="text-sm font-medium text-gray-800 truncate">${escHtml(a.title || '未命名活动')}</span>
            ${typeLabel}
            <span class="text-xs px-1.5 py-0.5 rounded-full border bg-amber-50 text-[var(--status-warning-text)] border-amber-200 shrink-0">待归档</span>
          </div>
          <span class="text-xs text-gray-500">活动日期：${escHtml(dateLabel)} · 宣传材料未提交（归档缺口） <span class="text-accent" aria-hidden="true">→</span></span>`, '查看活动详情')}
      </div>`;
}

/** 单条归档记录行（第一列 = 活动名；行内操作按钮经 #archive-list 容器委托绑定，筛选重渲染后仍有效） */
export function _archiveRowHtml(r) {
  const statusStyle = ARCHIVE_STATUS_STYLE[r.status];
  const isFinal = r.status === 'archived';
  const isInProgress = r.status === 'in_progress';
  const advanceLabel = r.status === 'pending' ? '开始归档' : '确认归档';
  const advanceBtn = !isFinal
    ? `<button class="btn-accent-soft archive-advance-btn text-xs px-3 py-1.5" data-record-id="${r.id}" style="cursor:pointer;">${advanceLabel}</button>`
    : '';
  // 归档中状态显示进度
  const progressHtml = isInProgress && r._checklistState
    ? `<span class="text-xs text-blue-600">材料 ${r._checklistState.checked}/${r._checklistState.total}</span>`
    : '';
  // 已归档状态显示完成标记
  const doneHtml = isFinal
    ? `<span class="text-xs text-green-700">✓</span>`
    : '';
  // 已归档材料（上传过文件）显示下载按钮 + 行内外发按钮/状态徽标
  const fileBtn = r.fileName
    ? `<button class="btn-outline archive-file-dl-btn text-xs px-2.5 py-1.5 inline-flex items-center gap-1" data-record-id="${r.id}" title="下载 ${escHtml(r.fileName)}" style="cursor:pointer;">${icon('download', { className: 'w-3 h-3' })} 下载</button>
      <button class="btn-outline archive-file-del-btn text-xs px-2.5 py-1.5" data-record-id="${r.id}" title="删除该材料（连物理文件）" style="cursor:pointer;">删除</button>`
    : '';
  // C④ 2026-09-10 裁定：外发改行内可选——未外发显示「标记已发送」按钮，已外发以徽标呈现状态
  // B4（2026-09-12）：无材料文件时不再静默隐藏入口 → 给出可见依据提示（避免「入口完全不可见」）
  const dispatchHtml = r.fileName
    ? _renderDispatchCell(r)
    : `<span class="text-xs text-gray-500 flex-shrink-0">上传材料后可标记外发</span>`;
  // 2026-09-22 批次 145（支书裁定二「归档页补一个」）：党建平台上报留痕——与既有那枚「标记已发送（微信/对外）」
  //   并列、两个动作分开记（母本 `宣传委员工作流程指南.md:49` 步 7；同文件 `:88` 周报步 4 已指周报页那枚）。
  const platformHtml = _renderPlatformCell(r);
  // 实体条目可点（2026-09-12 支书裁定）：归档记录行关联活动 → 左区包一层活动详情深链
  //（复用既有深链 activity.html?id=，与待归档区/visitor 活动动态同源；行内操作按钮不受影响）
  const titleBlock = `
      <div class="flex items-center gap-2 mb-0.5">
        <span class="text-sm font-medium text-gray-800 truncate">${r.activityName}</span>
        <span class="text-xs px-1.5 py-0.5 rounded-full ${ARCHIVE_CATEGORY_STYLE[r.category] || ARCHIVE_CATEGORY_STYLE['其他']} shrink-0">${r.category}</span>
        <span class="text-xs px-1.5 py-0.5 rounded-full border ${statusStyle} shrink-0">${ARCHIVE_STATUS_LABEL[r.status]}</span>
        ${progressHtml}${doneHtml}
        <span class="ml-auto text-accent" aria-hidden="true">→</span>
      </div>
      <span class="text-xs text-gray-500">归档日期：${r.archiveDate}${r.fileName ? ` · 材料：${escHtml(r.fileName)}` : ''} · 上传人：${escHtml(r.uploadedBy ? (getPersonName(r.uploadedBy) || r.uploadedBy) : '登记时未采集')}</span>`;
  const leftBlock = _activityLinkHtml(r.activityId, 'flex-1 min-w-0', titleBlock, '查看关联活动详情');
  return `
    <div class="p-3 rounded-xl bg-white flex items-center justify-between gap-3"${r.activityId ? ` data-archive-id="${r.activityId}"` : ''}>
      ${leftBlock}
      <div class="flex items-center gap-2 flex-shrink-0">${fileBtn}${platformHtml}${dispatchHtml}${advanceBtn}</div>
    </div>`;
}

/** 行内外发单元（C④ 2026-09-10）：未外发 → 行内微操作按钮；已外发 → 状态徽标 ＋ 作废键。
 *  状态语义与 externalDispatches（refType=publicity，refLabel=宣传材料：<活动名>）一致，不改数据模型。
 *  批次 352b（`D-746`）：读侧改走 `loadActiveDispatches()`（已作废的出列）；有记录时并列一枚「作废」。 */
export function _renderDispatchCell(r) {
  const label = `宣传材料：${r.activityName || '未命名活动'}`;
  const recs = loadActiveDispatches().filter(d => d.refType === 'publicity' && d.refLabel === label);
  if (recs.length === 0) {
    return `<button class="btn-action btn-action-amber archive-dispatch-btn" data-record-id="${r.id}" style="cursor:pointer;">标记已发送（微信/对外）</button>`;
  }
  const latest = recs[recs.length - 1];
  const confirmed = recs.some(d => d.confirmedAt);
  const badge = `<span class="text-xs px-1.5 py-0.5 rounded-full border shrink-0 ${confirmed ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-[var(--status-warning-text)] border-amber-200'}">${confirmed ? '已确认收到' : '已外发·待确认'}</span>`;
  const voidKey = latest.voidPending && !latest.voided
    ? '<span class="text-xs text-gray-500">待支委会确认</span>'
    : `<button class="btn-action btn-action-gray archive-dispatch-void-btn" data-ed-id="${escHtml(latest.id)}" title="软作废：该外发记录出列（发送方与接收方同时不再显示）、留痕可回查；支委可直接作废，其余人报支委会确认" style="cursor:pointer;">作废</button>`;
  return `${badge}${voidKey}`;
}

// ── 党建平台上报留痕（2026-09-22 批次 145 · 支书裁定二「归档页补一个（推荐）」）─────────────
// 与既有「标记已发送（微信/对外）」并列、**两个动作分开记**：那枚管材料外发（`externalDispatches`），
// 本枚管**报送北京大学智慧党建平台**的留痕。机制照**周报页同款**（`entries/tabs/prop/weekly-tab.js:242-243`）：
//   落 `platformReportedAt` / `platformReportedBy` 两个字段、`persist()` 落库；**只留痕、不对接**
//   （对接方是外部系统，本仓无接口）。归档记录一行一类材料、同一活动可多行 ⇒ 留痕**按活动聚合**
//   （与上面那枚按 `refLabel='宣传材料：<活动名>'` 聚合同口径），行内只是呈现位。
/** 活动聚合键（与「标记已发送」按活动名聚合同口径） */
export function _platformReportKey(r) {
  return r.activityId || r.activityName || r.id;
}

/** 该活动是否已留痕；返回留痕所在记录（无则 null） */
export function _platformReportOf(r) {
  const key = _platformReportKey(r);
  return _loadArchiveRecords().find(x => _platformReportKey(x) === key && x.platformReportedAt) || null;
}

/** 行内单元：未留痕 → 行内按钮；已留痕 → 状态徽标（同周报页口径） */
export function _renderPlatformCell(r) {
  const rec = _platformReportOf(r);
  if (rec) {
    return `<span class="text-xs px-1.5 py-0.5 rounded-full border bg-violet-50 text-violet-700 border-violet-200 shrink-0" title="上报留痕：${(rec.platformReportedAt || '').slice(0, 16).replace('T', ' ')}">已上报党建平台</span>`;
  }
  return `<button class="btn-outline archive-platform-btn text-xs px-2.5 py-1.5 shrink-0" data-record-id="${r.id}" title="材料已报送北京大学智慧党建平台（党旗飘飘）时，在此留痕——只留痕、不对接" style="cursor:pointer;">标记已上报党建平台</button>`;
}

/** 标记「已上报党建平台」：写该活动的**全部**归档记录（同活动多行同步）＋ persist 落库 */
export function _markPlatformReported(record) {
  const me = AuthStore.getCurrentUser();
  const at = new Date().toISOString();
  const by = (me && (me.personId || me.id)) || '';
  const key = _platformReportKey(record);
  for (const r of _loadArchiveRecords().filter(x => _platformReportKey(x) === key)) {
    r.platformReportedAt = at;
    r.platformReportedBy = by;
  }
  persist();
}
