// role: [工程师]+[AI]
// entries/tabs/prop/archive-tab-photo.js — 照片墙与照片上传 / 标注（S4 批次 669 自 archive-tab.js 切出）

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
import { UPLOAD_MAX_SERVER_MB, refreshArchivePage } from './archive-tab-core.js?v=20261120a';

// ════════════════════════════════════════════════════════════════
//  照片墙（批次 120 · 支书 2026-09-20 定案「建，并入「档案归档」（推荐）」）
//  ── 两条路取齐（D-542）──
//  ① 统一走**既有上传接口**：文件本体 POST /api/v1/uploads（multer 白名单 / 单文件 ≤10MB）→ 拿回
//     `path`（/api/v1/uploads/<uuid>.png）存进图片记录；**不在记录里内嵌 base64**（记录体积、
//     白名单与 10MB 上限、按日期分组展示三处都与内嵌形态相抵）。
//  ② 既有内嵌 base64 的两处（本页「上传材料」/ 资料查询「支部文件」）**本批一字未改**——属既有实现。
//  ⚠ 本地（无服务端）模式**没有上传接口** ⇒ 上传按钮禁用并写明依据（不自造第二套 base64 通道）。
//  数据侧：图片记录域与 typedef 早已在（core/domain/domain.js::ImageRecord / mock-adapter CRUD /
//  data-adapter 拉取清单），本批补的是**界面消费者**（此前 `imageRecords` 无任何读渲染点）。
// ════════════════════════════════════════════════════════════════

/** 图片记录读口（API 模式由 data-adapter init() 按域拉取填充，与其它域同源）
 *  批次 352（`D-746`）：默认列表把已作废（`voided`）挡在外面（作废＝从墙上下架；留痕仍可回查）。 */
export function _loadImageRecords() {
  return SoftVoid.filterActive('imageRecords', mockDB.imageRecords || []);
}

/** 每个日期组默认展示张数（超出给「展开该日全部」）——分组内同构块不无限增长 */
export const PHOTO_GROUP_INIT = 9;
/** 已展开的日期组（随模块自持，重渲染后仍展开） */
export const _photoGroupExpanded = new Set();
/** 缩略图对象 URL 缓存（filePath → blob URL） */
export const _photoSrcCache = new Map();

/** 按拍摄日期分组（日期倒序；组内按上传时间倒序） */
export function _groupPhotosByDate(records) {
  const byDate = new Map();
  for (const r of records) {
    const d = r.date || '未标注日期';
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d).push(r);
  }
  return [...byDate.entries()]
    .sort((a, b) => String(b[0]).localeCompare(String(a[0])))
    .map(([date, rows]) => ({
      date,
      rows: rows.slice().sort((a, b) => String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || ''))),
    }));
}

/** 照片墙区块（页面中段；不新开 tab / 不新开页面） */
export function _renderPhotoWallSection(ctx) {
  const records = _loadImageRecords();
  const groups = _groupPhotosByDate(records);
  const canUpload = isApiMode();
  const uploadBtn = canUpload
    ? `<button id="photo-upload-btn" class="btn-accent-soft text-xs px-3 py-2 flex-shrink-0 flex items-center justify-center gap-1.5" style="cursor:pointer">
         ${icon('upload', { className: 'w-3.5 h-3.5' })}<span>上传照片</span>
       </button>`
    : `<button id="photo-upload-btn" class="btn-neutral text-xs px-3 py-2 flex-shrink-0 flex items-center justify-center gap-1.5" disabled title="照片走服务端上传接口（multipart），本地模式无此接口——请在服务端模式使用" style="cursor:not-allowed;">
         ${icon('upload', { className: 'w-3.5 h-3.5' })}<span>上传照片</span>
       </button>`;
  const hint = canUpload
    ? '活动照片走服务端上传接口（jpg / png，单张 ≤10MB），按拍摄日期分组展示；每张可标注标题与拍摄主体。'
    : '活动照片走服务端上传接口，本地模式无此接口——照片墙需在服务端模式使用。';
  return `
    <div class="mb-6" id="archive-photo-wall">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <div class="flex items-center gap-2">
          <h4 class="text-sm font-bold text-gray-700">照片墙</h4>
          <span class="text-xs px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">${records.length} 张 · ${groups.length} 个日期</span>
        </div>
        ${uploadBtn}
      </div>
      <p class="text-xs text-gray-500 mb-2">${hint}</p>
      <div id="photo-wall-groups" class="space-y-3">${groups.length
        ? groups.map(g => _photoGroupHtml(g)).join('')
        : emptyStateHtml({ text: '暂无照片', variant: 'inline', className: 'py-3' })}</div>
    </div>`;
}

/** 单个日期组（组内缩略图 + 标注入口；超出上限给展开按钮） */
export function _photoGroupHtml(group) {
  const expanded = _photoGroupExpanded.has(group.date);
  const shown = expanded ? group.rows : group.rows.slice(0, PHOTO_GROUP_INIT);
  const cards = shown.map(r => `
      <figure class="rounded-lg border border-gray-100 overflow-hidden bg-white" data-photo-id="${escHtml(r.id)}">
        <div class="w-full bg-gray-100 flex items-center justify-center overflow-hidden" style="height:96px;">
          <img data-photo-src="${escHtml(r.id)}" alt="${escHtml(r.title || '活动照片')}" style="width:100%;height:100%;object-fit:cover;" />
        </div>
        <figcaption class="p-2">
          <p class="text-xs text-gray-800 truncate" title="${escHtml(r.title || '未命名照片')}">${escHtml(r.title || '未命名照片')}</p>
          <p class="text-xs text-gray-500 truncate">拍摄主体：${escHtml(r.subject || '—')}</p>
          <div class="flex items-center gap-1.5 mt-1">
            <button type="button" class="btn-outline pw-annotate-btn px-2 py-1" data-photo-id="${escHtml(r.id)}" style="cursor:pointer;">标注</button>
            ${r.voidPending && !r.voided
              ? '<span class="text-xs text-gray-500">待支委会确认</span>'
              : `<button type="button" class="btn-action btn-action-gray pw-void-btn" data-photo-id="${escHtml(r.id)}" title="软作废：照片从墙上出列、留痕可回查；支委可直接作废，其余人报支委会确认">作废</button>`}
          </div>
        </figcaption>
      </figure>`).join('');
  const more = (!expanded && group.rows.length > PHOTO_GROUP_INIT)
    ? `<button type="button" class="btn-outline pw-more-btn text-xs px-3 py-1.5 mt-2" data-photo-date="${escHtml(group.date)}" style="cursor:pointer;">展开该日全部 ${group.rows.length} 张</button>`
    : '';
  return `
    <div class="rounded-xl border border-gray-100 p-3" data-photo-group="${escHtml(group.date)}">
      <div class="flex items-center gap-2 mb-2">
        <span class="text-xs font-semibold text-gray-700">${escHtml(group.date)}</span>
        <span class="text-xs text-gray-500">${group.rows.length} 张</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${cards}</div>
      ${more}
    </div>`;
}

/** 缩略图注水：服务端下载走 requireAuth + 支部隔离（带 Bearer），而 `<img src>` 带不上 token
 *  ⇒ 先带鉴权取回 blob 再置 objectURL；组内图多时逐个串行取（张数有限、避免瞬时并发）。 */
export async function _hydratePhotoThumbs(host) {
  for (const img of [...host.querySelectorAll('img[data-photo-src]')]) {
    const rec = _loadImageRecords().find(r => r.id === img.getAttribute('data-photo-src'));
    if (!rec) continue;
    try {
      if (rec.base64) { img.src = rec.base64; continue; }
      if (!rec.filePath) { img.alt = '该记录没有图片文件'; continue; }
      const url = await _photoObjectUrl(rec.filePath);
      if (img.isConnected) img.src = url;
    } catch (e) {
      if (img.isConnected) { img.alt = '图片加载失败'; img.title = (e && e.message) || '图片加载失败'; }
    }
  }
}

export async function _photoObjectUrl(filePath) {
  if (_photoSrcCache.has(filePath)) return _photoSrcCache.get(filePath);
  const baseUrl = getApiBaseUrl();
  const token = getAuthToken();
  const scopedPath = withSelectedBranchScope(filePath);
  const url = scopedPath.startsWith('http') ? scopedPath : `${baseUrl}${scopedPath}`;
  const resp = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!resp.ok) throw new Error(`缩略图加载失败(${resp.status})`);
  const objUrl = URL.createObjectURL(await resp.blob());
  _photoSrcCache.set(filePath, objUrl);
  return objUrl;
}

/** 上传照片浮窗（关联活动 / 拍摄日期 / 标题 / 拍摄主体 + 多选图片） */
export function _showPhotoUploadModal(ctx) {
  const MODAL_ID = 'photo-upload';
  const activities = [...loadActivities()].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const today = todayLocal();
  const activityOptions = [
    { value: '', label: '（不关联活动）' },
    ...activities.map(a => ({ value: a.id, label: `${a.title}（${a.date || '未定日期'}）` })),
  ];

  let selectedFiles = [];
  let previewUrls = [];
  const cleanup = () => {
    previewUrls.forEach(u => URL.revokeObjectURL(u));
    previewUrls = [];
  };

  openModal({
    id: MODAL_ID,
    title: '上传照片',
    width: '440px',
    bodyHtml: `
      <div class="space-y-3.5">
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-upload-activity">关联活动（可不选）</label>
          ${selectInput({ id: 'photo-upload-activity', options: activityOptions, className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-upload-date">拍摄日期</label>
          ${textInput({ id: 'photo-upload-date', type: 'date', value: today, className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-upload-title">标题</label>
          ${textInput({ id: 'photo-upload-title', placeholder: '如：主题党日合影（留空取文件名）', className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-upload-subject">拍摄主体</label>
          ${textInput({ id: 'photo-upload-subject', placeholder: '如：全体党员 / 主讲人 / 会场全景', className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-upload-file">选择图片</label>
          <input id="photo-upload-file" type="file" multiple accept=".jpg,.jpeg,.png"
            class="block w-full text-xs text-gray-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-600 file:text-xs hover:file:bg-blue-100 transition-colors cursor-pointer" />
          <div id="photo-upload-preview" class="mt-2 space-y-1.5"></div>
        </div>
        <div class="rounded-lg px-3 py-2 text-xs leading-relaxed bg-teal-50 text-teal-700 border border-teal-100">
          照片走服务端上传接口（jpg / png，单张 ≤10MB）落盘，元数据进图片记录；同批照片共用上方日期与标注。
        </div>
      </div>`,
    footerHtml: `
      <button id="photo-upload-cancel" type="button" data-modal-cancel="${MODAL_ID}" class="btn-outline text-xs px-3 py-1.5">取消</button>
      <button id="photo-upload-confirm" type="button" class="btn-accent-soft text-xs px-3 py-1.5" style="cursor:pointer">上传</button>`,
    onCancel: cleanup,
    onMount: (card) => {
      const renderPreview = () => {
        card.querySelector('#photo-upload-preview').innerHTML = selectedFiles.map((f, i) => `
          <div class="flex items-center gap-2 p-2 rounded-lg bg-gray-50">
            <img src="${previewUrls[i]}" class="w-9 h-9 rounded object-cover border border-gray-200 flex-shrink-0" alt="" />
            <div class="flex-1 min-w-0">
              <p class="text-xs text-gray-700 truncate">${escHtml(f.name)}</p>
              <p class="text-xs text-gray-500">${(f.size / 1024).toFixed(1)} KB</p>
            </div>
            <button class="btn-outline btn-icon photo-file-remove" data-idx="${i}" aria-label="移除该照片">&times;</button>
          </div>`).join('') || '<p class="text-xs text-gray-500 text-center py-3">尚未选择图片</p>';
      };

      card.querySelector('#photo-upload-file').addEventListener('change', (e) => {
        const maxBytes = UPLOAD_MAX_SERVER_MB * 1024 * 1024; // 与 server/routes/uploads.js 同一上限
        const files = Array.from(e.target.files || []);
        const oversized = files.filter(f => f.size > maxBytes);
        if (oversized.length > 0) showToast('error', `${oversized.map(f => f.name).join('、')} 超出 ${UPLOAD_MAX_SERVER_MB}MB 限制，已剔除`);
        selectedFiles = files.filter(f => f.size <= maxBytes);
        cleanup();
        previewUrls = selectedFiles.map(f => URL.createObjectURL(f));
        renderPreview();
      });

      card.querySelector('#photo-upload-preview').addEventListener('click', (e) => {
        const btn = e.target.closest('.photo-file-remove');
        if (!btn) return;
        const idx = Number(btn.dataset.idx);
        selectedFiles.splice(idx, 1);
        URL.revokeObjectURL(previewUrls[idx]);
        previewUrls.splice(idx, 1);
        renderPreview();
      });

      card.querySelector('#photo-upload-confirm').addEventListener('click', async () => {
        if (selectedFiles.length === 0) { showToast('error', '请先选择图片'); return; }
        const meta = {
          date: card.querySelector('#photo-upload-date').value || today,
          title: card.querySelector('#photo-upload-title').value.trim(),
          subject: card.querySelector('#photo-upload-subject').value.trim(),
          activityId: card.querySelector('#photo-upload-activity').value,
        };
        const confirmBtn = card.querySelector('#photo-upload-confirm');
        confirmBtn.disabled = true;
        confirmBtn.textContent = '上传中…';
        try {
          const saved = await _handlePhotoUpload(selectedFiles, meta);
          if (saved > 0) {
            showToast('success', `已上传 ${saved} 张照片，照片墙按拍摄日期分组展示`);
            cleanup();
            closeModal(MODAL_ID);
            refreshArchivePage(ctx);
          }
        } finally {
          confirmBtn.disabled = false;
          confirmBtn.textContent = '上传';
        }
      });
    },
  });
}

/** 上传本体：文件 → 上传接口（拿 path）→ 元数据 → imageRecords（服务端表 + 内存同源） */
export async function _handlePhotoUpload(files, meta) {
  const baseUrl = getApiBaseUrl();
  const token = getAuthToken();
  const me = AuthStore.getCurrentUser();
  let saved = 0;
  for (const file of files) {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const upResp = await fetch(`${baseUrl}/api/v1/uploads`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!upResp.ok) throw new Error(`上传失败(${upResp.status})`);
      const up = await upResp.json();
      const row = {
        date: meta.date,
        title: meta.title || file.name.replace(/\.[^.]+$/, ''),
        subject: meta.subject || '',
        activityId: meta.activityId || '',
        fileName: up.filename || file.name,
        filePath: up.path, // 上传接口拿 URL —— 记录内不内嵌 base64
        uploadedBy: (me && me.personId) || '',
        uploadedAt: new Date().toISOString(),
      };
      // 2026-10-02 批次 343（`D-744` D 档写口纪律）：**统一走适配器写口**（原为直连 `fetch` POST）
      const savedRow = await getAdapter().imageRecords.create(row);
      // 立即上屏：服务端已落库，此处只同步内存（不触发整表快照写穿，避免覆盖他人并发写）
      mockDB.imageRecords = [...mockDB.imageRecords, savedRow];
      saved++;
    } catch (err) {
      showToast('error', `「${file.name}」${(err && err.message) || '上传失败'}`);
    }
  }
  if (saved > 0) bumpToken('imageRecord'); // P0：照片上传写口
  return saved;
}

/** 标注浮窗（日期 / 标题 / 拍摄主体 / 关联活动） */
export function _showPhotoAnnotateModal(record, ctx) {
  const MODAL_ID = 'photo-annotate';
  const activities = [...loadActivities()].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const activityOptions = [
    { value: '', label: '（不关联活动）' },
    ...activities.map(a => ({ value: a.id, label: `${a.title}（${a.date || '未定日期'}）` })),
  ];

  openModal({
    id: MODAL_ID,
    title: '标注照片',
    width: '440px',
    bodyHtml: `
      <div class="space-y-3.5">
        <p class="text-xs text-gray-500">${escHtml(record.fileName || '照片')}</p>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-annotate-date">拍摄日期</label>
          ${textInput({ id: 'photo-annotate-date', type: 'date', value: record.date || '', className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-annotate-title">标题</label>
          ${textInput({ id: 'photo-annotate-title', value: record.title || '', className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-annotate-subject">拍摄主体</label>
          ${textInput({ id: 'photo-annotate-subject', value: record.subject || '', className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="photo-annotate-activity">关联活动（可不选）</label>
          ${selectInput({ id: 'photo-annotate-activity', options: activityOptions, value: record.activityId || '', className: 'w-full' })}
        </div>
      </div>`,
    footerHtml: `
      <button id="photo-annotate-cancel" type="button" data-modal-cancel="${MODAL_ID}" class="btn-outline text-xs px-3 py-1.5">取消</button>
      <button id="photo-annotate-confirm" type="button" class="btn-accent-soft text-xs px-3 py-1.5" style="cursor:pointer">保存</button>`,
    onMount: (card) => {
      card.querySelector('#photo-annotate-confirm').addEventListener('click', async () => {
        const patch = {
          date: card.querySelector('#photo-annotate-date').value || record.date || '',
          title: card.querySelector('#photo-annotate-title').value.trim(),
          subject: card.querySelector('#photo-annotate-subject').value.trim(),
          activityId: card.querySelector('#photo-annotate-activity').value,
        };
        try {
          await _savePhotoAnnotation(record.id, patch);
          showToast('success', '标注已保存');
          closeModal(MODAL_ID);
          refreshArchivePage(ctx);
        } catch (err) {
          showToast('error', `保存失败：${(err && err.message) || err}`);
        }
      });
    },
  });
}

/** 标注写口：2026-10-02 批次 343（`D-744` D 档）起**两形态统一走 `getAdapter().imageRecords.update`**
 *  （api＝`PATCH /api/v1/imageRecords/:id` 局部合并；mock＝就内存 + `_saveToStorage`）；
 *  原为「api 直连 `fetch` ＋ mock 就内存 + `persist()`」两套写法。 */
export async function _savePhotoAnnotation(id, patch) {
  const merged = await getAdapter().imageRecords.update(id, patch);
  mockDB.imageRecords = mockDB.imageRecords.map(r => (r.id === id ? merged : r));
  bumpToken('imageRecord'); // P0：照片标注写口
}
