// role: [工程师]+[AI]
// entries/tabs/prop/archive-tab-core.js — 档案页共享常量与读取 helper（S4 批次 669 自 archive-tab.js 切出）
// 边界：状态位 / 分段样式 / 状态样式 / 材料标准 / 归档记录读取；**零同目录 import**。

// role: [工程师]+[AI]
// 宣传委员工作台 Tab：档案归档（T-279 M3 拆分，照 M2 样板）
// 归档记录纯读 + 材料标准/模板 + 归档推进浮窗（材料确认清单）+ 上传宣传材料（attachments 双模式）。

import { icon } from '../../../core/base/icons.js?v=20261120a';
import { solidAccentStyle, activityTypeBadgeVariant, isActivityArchived } from '../../../core/domain/constants.js?v=20261120a';
import { POLICY_DEFAULTS } from '../../../core/domain/policy-defaults.js?v=20261120a';
// 活动类型胶囊（批次 301）：类别色走单一源（三会一课＝brand 红 / 主题党日＝gold 金），渲染唯一源 badge.js
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a'; // 扎口出口（批次 304 收回，勿直连 badge.js）
import { showToast, downloadCSV, downloadBlob, downloadUrl, _fmtDate, escHtml, todayLocal } from '../../../core/base/utils.js?v=20261120a';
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

export function _activityLinkHtml(activityId, className, innerHtml, title) {
  const href = objectDetailHref('activity', activityId, { entry: 'archive-row' });
  if (!href) return `<div class="${className}">${innerHtml}</div>`;
  return `<a href="./${href}" class="${className} hover:text-accent" title="${escHtml(title || '查看活动详情')}">${innerHtml}</a>`;
}

// ── 档案归档 ─────────────────────────────────────────────
// 种子数据已提升为全局（data/mock/seed.js SEED_ARCHIVE_RECORDS，loadDB 时注入），
// 保证产出物区/关闭条件等跨页同源读取；本页只做纯读。
export function _loadArchiveRecords() {
  return mockDB.archiveRecords || [];
}

export const ARCHIVE_CATEGORY_STYLE = {
  '新闻稿': 'bg-[var(--neutral-50)] text-gray-700',
  '照片': 'bg-[var(--neutral-50)] text-gray-700',
  '视频': 'bg-[var(--neutral-50)] text-gray-700',
  '其他': 'bg-[var(--neutral-50)] text-gray-600',
};
export const ARCHIVE_STATUS_LABEL = { pending: '待归档', in_progress: '归档中', archived: '已归档' };
export const ARCHIVE_STATUS_STYLE = {
  pending: 'bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)] border-[var(--badge-warning-border)]',
  in_progress: 'bg-[var(--badge-info-bg)] text-[var(--badge-info-text)] border-[var(--badge-info-border)]',
  archived: 'bg-[var(--badge-success-bg)] text-[var(--badge-success-text)] border-[var(--badge-success-border)]',
};

// ── 材料标准数据 ──
export const MATERIAL_STANDARDS = [
  { category: '新闻稿', standard: '含标题、正文、配图（3张以上）、署名，Word + PDF 双格式' },
  { category: '照片', standard: '原图（≥3MB），横版为主，含全景+特写，命名：日期_活动名_序号' },
  { category: '视频', standard: '1080p 及以上，稳定画面，含字幕更佳，MP4 格式' },
  { category: '其他', standard: '根据材料类型确保完整性和可追溯性' },
];

// ── 模板数据 ──
export const ARCHIVE_TEMPLATES = [
  { id: 'tpl1', name: '活动新闻稿模板', category: '新闻稿', format: 'Word' },
  { id: 'tpl2', name: '照片归档清单模板', category: '照片', format: 'Excel' },
  { id: 'tpl3', name: '视频元数据表模板', category: '视频', format: 'Excel' },
];

// ── 归档待办分段（2026-11-01 · Task 5 页签收敛 ≤4）──────────────────────────
//   「待归档活动 / 宣传初稿 / 归档缺口」原是三张并列卡（同一批「活动+归档状态」的三种展示面），
//   合并为一张「归档待办」卡内三段互斥切换；分段态随模块自持（照 disc/attendance-tab 一级分段笔法）。
export let _todoSegment = 'ended';
export function getTodoSegment() { return _todoSegment; }
export function setTodoSegment(v) { _todoSegment = v; }
export const TODO_SEGMENTS = [
  { key: 'ended', label: '待归档' },
  { key: 'draft', label: '初稿' },
  { key: 'gap', label: '缺口' },
];
/** 分段钮激活态类（本台沿用考勤台分段笔法：主题浅底 + 主题色字/边框，不新增 CSS 类族） */
export const SEG_ON_CLASSES = ['bg-[var(--app-accent-soft-bg)]', 'border-[var(--app-accent)]', '[color:var(--app-accent-soft-text)]'];
export const SEG_OFF_CLASSES = ['bg-white', 'border-neutral-200', 'text-gray-600'];


export const UPLOAD_MAX_MOCK_MB = 2;  // mock 模式 localStorage 容量约束（base64 膨胀 ~33%）
export const UPLOAD_MAX_SERVER_MB = 10; // 与 server/routes/uploads.js 服务端限制一致

// 整页刷新回调（主模块注册；子模块不反向 import 主模块）
let _refreshArchivePage = null;
export function setArchiveRefresh(fn) { _refreshArchivePage = fn; }
export function refreshArchivePage(ctx) { _refreshArchivePage?.(ctx); }
