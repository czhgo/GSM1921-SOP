// role: [工程师]+[AI]
// entries/tabs/prop/archive-tab-act.js — 档案下载 / 推进弹窗 / 宣传材料上传 / 对外留痕（S4 批次 669 自 archive-tab.js 切出）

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
import { ARCHIVE_CATEGORY_STYLE, ARCHIVE_STATUS_LABEL, MATERIAL_STANDARDS, UPLOAD_MAX_MOCK_MB, UPLOAD_MAX_SERVER_MB, refreshArchivePage } from './archive-tab-core.js?v=20261120a';
import { _archiveRowHtml } from './archive-tab-render.js?v=20261120a'; // 归档行渲染仍在 render，仅函数级互引

// ════════════════════════════════════════════════════════════════
//  T-304 A 档下载闭环：模板真实下载 + 材料下载
// ════════════════════════════════════════════════════════════════

/** 模板真实下载：新闻稿 → Word 兼容 .doc；照片/视频 → CSV（Excel 直开，UTF-8 BOM） */
export function _downloadTemplate(tpl) {
  const stamp = _fmtDate(new Date());
  if (tpl.category === '新闻稿') {
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"></head><body>
      <h1>${tpl.name}</h1>
      <p>标题：＿＿＿＿＿＿＿＿＿＿</p>
      <p><b>一、活动背景与目的</b>：2-3 句说明为何开展。</p>
      <p><b>二、活动过程</b>：按环节展开，突出亮点与互动。</p>
      <p><b>三、活动成效与反响</b>：引用参与者反馈。</p>
      <p><b>四、配图</b>：3 张以上原图，横版为主，命名：日期_活动名_序号。</p>
      <p><b>署名</b>：＿＿＿＿（撰稿人）</p>
      <p style="color:#999">（本模板由 GSM1921 系统生成，请按材料标准填写）</p>
    </body></html>`;
    downloadBlob(`${tpl.name}_${stamp}.doc`, new Blob([html], { type: 'application/msword' }));
  } else {
    const headers = tpl.category === '照片'
      ? ['序号', '照片文件名', '拍摄日期', '活动名称', '摄影者', '备注']
      : ['序号', '视频文件名', '拍摄日期', '活动名称', '时长', '分辨率', '是否含字幕', '备注'];
    downloadCSV(`${tpl.name}_${stamp}.csv`, headers, []);
  }
  showToast('success', `模板「${tpl.name}」已下载`);
}

/** 已归档材料下载：mock=base64 dataURL 直下；server=受保护静态下载（带鉴权拉取） */
export async function _downloadArchiveFile(record) {
  if (record.fileData) {
    const a = document.createElement('a');
    a.href = record.fileData;
    a.download = record.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  }
  if (record.filePath) {
    const baseUrl = getApiBaseUrl();
    const token = getAuthToken();
    const filePath = withSelectedBranchScope(record.filePath);
    const url = filePath.startsWith('http') ? filePath : `${baseUrl}${filePath}`;
    return downloadUrl(url, record.fileName, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  }
  return false;
}

/** 材料删除（D 档文件闭环）：mock 删本地记录；server 先调 DELETE 接口（联动删物理文件）再删内存记录 */
export async function _deleteArchiveFile(record) {
  if (record.filePath) {
    // server 上传时 fileSpaceRecords 记录 id 由服务端生成，按 filePath 匹配后删除
    const fsRec = (mockDB.fileSpaceRecords || []).find(f => f.filePath === record.filePath);
    if (fsRec) {
      try {
        // 2026-10-02 批次 343（`D-744` D 档写口纪律）：**统一走适配器写口**（原为直连 `fetch` DELETE）；
        //   api 形态＝`DELETE /api/v1/fileSpaceRecords/:id`（服务端联动删物理文件），
        //   mock 形态＝`MockAdapter` 就内存 + `_saveToStorage`。
        await getAdapter().fileSpaceRecords.delete(fsRec.id);
      } catch (e) {
        console.warn('[archive] 文件空间记录删除失败：', e);
      }
      mockDB.fileSpaceRecords = mockDB.fileSpaceRecords.filter(f => f.id !== fsRec.id);
    }
  }
  // R2-40：归档记录同步走服务层删除（api → DELETE /api/v1/archiveRecords/:id；mock → localStorage）
  await ArchiveStore.removeMaterial(record.id);
  bumpToken('archiveRecord'); // P0：档案材料删除写口
  persist();
  return true;
}

// ════════════════════════════════════════════════════════════════
//  归档推进浮窗：弹出材料确认清单，而非直接改状态标签
// ════════════════════════════════════════════════════════════════
export function _showArchiveAdvancePopover(record, _triggerBtn, ctx) {
  const isStart = record.status === 'pending';
  const nextStatus = isStart ? 'in_progress' : 'archived';
  const nextLabel = ARCHIVE_STATUS_LABEL[nextStatus];

  // 根据归档类别获取材料标准
  const categoryStandard = MATERIAL_STANDARDS.find(s => s.category === record.category) || MATERIAL_STANDARDS[MATERIAL_STANDARDS.length - 1];
  // 拆分材料标准为检查项
  const checklist = _parseChecklistFromStandard(categoryStandard.standard, record.category);

  // R5A-08：原自建 fixed 定位浮层（固定 380px / 无 dialog 语义 / 监听泄漏）统一迁到 openModal，
  //   复用 role=dialog、aria-modal、背景 inert、焦点接管与回还、Esc/遮罩取消。
  let bodyHtml = `<p class="text-xs text-gray-500 mb-3">${escHtml(record.activityName)} · <span class="px-1 py-0.5 rounded ${ARCHIVE_CATEGORY_STYLE[record.category] || ''}">${escHtml(record.category)}</span></p>`;

  if (isStart) {
    bodyHtml += `<p class="text-xs text-gray-600 mb-3">请确认以下材料标准是否满足：</p>`;
    bodyHtml += `<div class="space-y-2 mb-4">`;
    checklist.forEach((item, i) => {
      bodyHtml += `<label class="flex items-start gap-2.5 cursor-pointer group">`;
      bodyHtml += `<input type="checkbox" class="archive-checklist-item mt-0.5 rounded border-gray-300 text-blue-600 focus-ring" data-check-idx="${i}" />`;
      bodyHtml += `<span class="text-xs text-gray-700 leading-relaxed group-hover:text-[var(--neutral-900)]">${escHtml(item)}</span>`;
      bodyHtml += `</label>`;
    });
    bodyHtml += `</div>`;
    bodyHtml += `<div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 mb-4">`;
    bodyHtml += `<p class="text-[12px] text-[var(--status-warning-text)]">提示：未全部勾选也可推进状态，但请确保后续补齐。</p>`;
    bodyHtml += `</div>`;
  } else {
    bodyHtml += `<p class="text-xs text-gray-600 mb-3">确认将以下条目归档？归档后将从待处理列表移除。</p>`;
    bodyHtml += `<div class="rounded-lg bg-gray-50 px-3 py-2.5 mb-4 space-y-1.5">`;
    bodyHtml += `<div class="flex items-center justify-between text-xs"><span class="text-gray-500">活动名称</span><span class="text-gray-800 font-medium">${escHtml(record.activityName)}</span></div>`;
    bodyHtml += `<div class="flex items-center justify-between text-xs"><span class="text-gray-500">归档类别</span><span class="text-gray-800">${escHtml(record.category)}</span></div>`;
    bodyHtml += `<div class="flex items-center justify-between text-xs"><span class="text-gray-500">归档日期</span><span class="text-gray-800">${escHtml(record.archiveDate || '—')}</span></div>`;
    bodyHtml += `</div>`;
    bodyHtml += `<div class="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 mb-4">`;
    bodyHtml += `<p class="text-[12px] text-blue-700">材料标准：${escHtml(categoryStandard.standard)}</p>`;
    bodyHtml += `</div>`;
  }

  openModal({
    id: 'archive-advance',
    title: isStart ? '开始归档' : '确认归档',
    size: 'md',
    bodyHtml,
    footerHtml: `
      <button type="button" data-modal-cancel="archive-advance" class="btn-outline text-xs px-3 py-1.5" style="cursor:pointer;">取消</button>
      <button type="button" data-archive-advance-confirm class="btn-accent text-xs px-3 py-1.5">${nextLabel}</button>`,
    onMount: (panel) => {
      panel.querySelector('[data-archive-advance-confirm]')?.addEventListener('click', () => {
        if (isStart) {
          const checks = panel.querySelectorAll('.archive-checklist-item');
          const checkedCount = [...checks].filter(c => c.checked).length;
          record._checklistState = { checked: checkedCount, total: checks.length };
        }
        record.status = nextStatus;
        bumpToken('archiveRecord'); // P0：档案状态推进写口（pending→in_progress→archived，长度不变须显式 bump）
        persist();
        closeModal('archive-advance');
        showToast('success', `「${record.activityName}」${nextLabel}${isStart ? '，请按材料标准准备' : ''}`);
        refreshArchivePage(ctx);
      });
    },
  });
}

/**
 * 从材料标准文本解析出检查清单项
 */
export function _parseChecklistFromStandard(standard, category) {
  // 尝试按逗号/顿号分隔
  const parts = standard.split(/[，,、；;]/).map(s => s.trim()).filter(Boolean);
  if (parts.length >= 2) return parts;
  // 无法分隔时按类别返回默认清单
  const defaults = {
    '新闻稿': ['含标题', '正文完整', '配图3张以上', '署名', 'Word+PDF双格式'],
    '照片': ['原图≥3MB', '横版为主', '含全景+特写', '命名：日期_活动名_序号'],
    '视频': ['1080p及以上', '画面稳定', '含字幕', 'MP4格式'],
    '其他': ['材料完整性确认', '可追溯性确认'],
  };
  return defaults[category] || ['材料完整性确认', '可追溯性确认'];
}

// ── 上传宣传材料（attachments 双模式：mock base64 持久化 / server multipart 落盘）──
// spec §8 增量：宣传委员上传照片/简讯/报送 → 写入 archiveRecords（产出物区/关闭校验同源读取）。
// 两形态统一经 `ArchiveStore.createMaterial`（R2-40）：
// mock 模式：FileReader → base64 dataURL → MockAdapter.archiveRecords（localStorage，刷新可读）；
// server 模式：文件本体 POST /api/v1/uploads（multer 落盘 server/uploads/），
// 元数据 → fileSpaceRecords 宽表 + `POST /api/v1/archiveRecords`（archive_records 表），
// 两条记录都落库 ⇒ 刷新后产出物区/关闭校验仍能读到。


export function _showArchiveUploadModal(ctx) {
  const MODAL_ID = 'archive-upload';
  const activities = loadActivities();
  const apiMode = isApiMode();
  const maxMB = apiMode ? UPLOAD_MAX_SERVER_MB : UPLOAD_MAX_MOCK_MB;

  // T223 排序统一：关联活动下拉按 date 降序（新者在前），与全站一致
  const sortedActivities = [...activities].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const activityOptions = [
    { value: '', label: sortedActivities.length === 0 ? '（暂无活动，请先创建）' : '请选择关联活动' },
    ...sortedActivities.map(a => ({ value: a.id, label: `${a.title}（${a.date || '未定日期'}）` })),
  ];

  let selectedFiles = [];
  let previewUrls = [];
  /** 取消 / 关闭 / 上传成功后都要撤销预览 URL（M-5：取消＝放弃，不能留临时资源） */
  const cleanup = () => {
    previewUrls.forEach(u => URL.revokeObjectURL(u));
    previewUrls = [];
  };

  openModal({
    id: MODAL_ID,
    title: '上传宣传材料',
    width: '440px',
    bodyHtml: `
      <div class="space-y-3.5">
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium">关联活动 <span class="text-red-600">*</span></label>
          ${selectInput({ id: 'upload-activity', options: activityOptions, className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="upload-category">材料类别</label>
          ${selectInput({ id: 'upload-category', options: MATERIAL_STANDARDS.map(s => ({ value: s.category, label: s.category })), className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="upload-file">选择文件</label>
          <input id="upload-file" type="file" multiple
            accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xlsx,.mp4"
            class="block w-full text-xs text-gray-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-600 file:text-xs hover:file:bg-blue-100 transition-colors cursor-pointer" />
          <div id="upload-preview" class="mt-2 space-y-1.5"></div>
        </div>
        <div class="rounded-lg px-3 py-2 text-xs leading-relaxed ${apiMode ? 'bg-teal-50 text-teal-700 border border-teal-100' : 'bg-amber-50 text-[var(--status-warning-text)] border border-amber-100'}">
          ${apiMode
            ? '服务端模式：文件落服务器磁盘（jpg/png/pdf/doc/docx/xlsx/mp4，单文件 ≤' + maxMB + 'MB），元数据写入文件空间记录，产出物区同步可见。'
            : '本地模式：文件以 base64 存入本地存储（单文件 ≤' + maxMB + 'MB），刷新不丢失；产出物区/关闭校验同步可见。'}
        </div>
      </div>`,
    footerHtml: `
      <button id="upload-cancel" type="button" data-modal-cancel="${MODAL_ID}" class="btn-outline text-xs px-3 py-1.5">取消</button>
      <button id="upload-confirm" type="button" class="btn-accent-soft text-xs px-3 py-1.5" style="cursor:pointer">上传</button>`,
    onCancel: cleanup,
    onMount: (card) => {
      const renderPreview = () => {
        const previewEl = card.querySelector('#upload-preview');
        previewEl.innerHTML = selectedFiles.map((f, i) => {
          const isImage = f.type && f.type.startsWith('image/');
          const thumb = isImage
            ? `<img src="${previewUrls[i]}" class="w-9 h-9 rounded object-cover border border-gray-200 flex-shrink-0" alt="" />`
            : `<span class="w-9 h-9 rounded flex items-center justify-center flex-shrink-0 tint-fill" data-tone="info">${icon('fileText', { className: 'w-4 h-4' })}</span>`;
          return `<div class="flex items-center gap-2 p-2 rounded-lg bg-gray-50">
            ${thumb}
            <div class="flex-1 min-w-0">
              <p class="text-xs text-gray-700 truncate">${escHtml(f.name)}</p>
              <p class="text-xs text-gray-500">${(f.size / 1024).toFixed(1)} KB</p>
            </div>
            <button class="btn-outline btn-icon upload-file-remove" data-idx="${i}" aria-label="移除该文件">&times;</button>
          </div>`;
        }).join('') || '<p class="text-xs text-gray-500 text-center py-3">尚未选择文件</p>';
      };

      // 文件选择：过滤超限文件并渲染预览
      card.querySelector('#upload-file').addEventListener('change', (e) => {
        const files = Array.from(e.target.files || []);
        const maxBytes = maxMB * 1024 * 1024;
        const oversized = files.filter(f => f.size > maxBytes);
        if (oversized.length > 0) {
          showToast('error', `${oversized.map(f => f.name).join('、')} 超出 ${maxMB}MB 限制，已剔除`);
        }
        selectedFiles = files.filter(f => f.size <= maxBytes);
        cleanup();
        previewUrls = selectedFiles.map(f => URL.createObjectURL(f));
        renderPreview();
      });

      // 移除单个文件
      card.querySelector('#upload-preview').addEventListener('click', (e) => {
        const btn = e.target.closest('.upload-file-remove');
        if (!btn) return;
        const idx = Number(btn.dataset.idx);
        selectedFiles.splice(idx, 1);
        URL.revokeObjectURL(previewUrls[idx]);
        previewUrls.splice(idx, 1);
        renderPreview();
      });

      // 提交上传
      card.querySelector('#upload-confirm').addEventListener('click', async () => {
        const activityId = card.querySelector('#upload-activity').value;
        const category = card.querySelector('#upload-category').value;
        if (!activityId) {
          showToast('error', '请先选择关联活动');
          return;
        }
        if (selectedFiles.length === 0) {
          showToast('error', '请先选择文件');
          return;
        }
        const activity = activities.find(a => a.id === activityId);
        const confirmBtn = card.querySelector('#upload-confirm');
        confirmBtn.disabled = true;
        confirmBtn.textContent = '上传中…';
        try {
          const saved = await _handleArchiveUpload(selectedFiles, activityId, activity ? activity.title : '', category);
          if (saved > 0) {
            showToast('success', `已归档 ${saved} 项宣传材料`);
            // C④ 2026-09-10 裁定：上传成功不再无条件弹「文件外发确认」二次浮窗，
            // 外发改由归档行内「标记已发送（微信/对外）」按钮按需触发（见 _archiveRowHtml）。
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

/** 文件流外发确认（支书 2026-08-10 裁定；C④ 2026-09-10 改为行内按需触发）：
 *  材料已归档，如需微信外发则系统内标记闭环。「暂不外发」= 不写入任何记录（语义不变）。
 *  @param {Function} [onSent] 标记成功后的回调（行内场景用于重渲染显示状态徽标） */
export function _promptExternalDispatch(activityId, activityName, ctx, onSent) {
  const user = AuthStore.getCurrentUser();
  if (!user) return;
  const receiverOptions = [
    { value: 'secretary', label: '支书（审核）' },
    { value: 'disc-commissioner', label: '纪检委员（留档）' },
    { value: 'org-commissioner', label: '组织委员' },
  ];
  const MODAL_ID = 'external-dispatch';
  openModal({
    id: MODAL_ID,
    title: '文件外发确认',
    size: 'md',
    bodyHtml: `
      <div class="space-y-3.5">
        <div class="rounded-lg px-3 py-2 text-xs leading-relaxed bg-amber-50 text-[var(--status-warning-text)] border border-amber-100">
          宣传材料已归档到系统。若还需通过<b>微信</b>把文件发给对方确认（如新闻稿送支书审核），
          请在此标记「已外发」——对方收到后会在其工作台确认，形成可审计记录（谁 / 何时 / 发给谁 / 何时确认）。
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="ed-receiver">接收方</label>
          ${selectInput({ id: 'ed-receiver', options: receiverOptions, className: 'w-full' })}
        </div>
        <div>
          <label class="text-xs text-gray-500 mb-1.5 block font-medium" for="ed-note">备注</label>
          ${textInput({ id: 'ed-note', placeholder: '如：新闻稿终稿，请审核…', className: 'w-full' })}
        </div>
      </div>`,
    footerHtml: `
      <button id="ed-skip" type="button" data-modal-cancel="${MODAL_ID}" class="btn-outline text-xs px-3 py-1.5">暂不外发</button>
      <button id="ed-confirm" type="button" class="btn-accent-soft text-xs px-3 py-1.5" style="cursor:pointer">标记已通过微信发送</button>`,
    onMount: (panel) => {
      panel.querySelector('#ed-confirm').addEventListener('click', () => {
        const receiverRole = panel.querySelector('#ed-receiver').value;
        const note = panel.querySelector('#ed-note').value.trim();
        addExternalDispatch({
          refType: 'publicity',
          refLabel: `宣传材料：${activityName || '未命名活动'}`,
          senderId: user.personId,
          senderName: getPersonName(user.personId) || '宣传委员',
          receiverRole,
          note,
        });
        showToast('success', '已标记外发，对方确认后完成');
        closeModal(MODAL_ID);
        if (typeof onSent === 'function') onSent();
      });
    },
  });
}

export async function _handleArchiveUpload(files, activityId, activityName, category) {
  const today = todayLocal();
  // R2-10：上传留痕必须是**当前登录人**——写死 p12 会在换人/代上传后把审计链记到固定账号。
  // 无会话即拒绝写入（不清空已选文件之外的任何数据），提示重新登录。
  const uploadedBy = currentUserId();
  if (!uploadedBy) {
    showToast('error', '登录状态已失效，请重新登录后再上传');
    return;
  }
  let saved = 0;

  if (isApiMode()) {
    // ── server 模式：文件本体落盘 + 元数据入文件空间宽表 ──
    const token = getAuthToken();
    const baseUrl = getApiBaseUrl();
    for (const file of files) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        const resp = await fetch(`${baseUrl}/api/v1/uploads`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: fd,
        });
        if (!resp.ok) throw new Error(`上传失败(${resp.status})`);
        const { path } = await resp.json();
        // 元数据 → fileSpaceRecords（文件空间宽表：文件名/大小/路径）
        // 2026-10-02 批次 343（`D-744` D 档写口纪律）：**统一走适配器写口**（原为直连 `fetch` POST）
        const metaRow = await getAdapter().fileSpaceRecords.create({
          activityId, activityName, category,
          fileName: file.name, fileSize: file.size, filePath: path,
          status: 'archived', archiveDate: today, uploadedBy,
        });
        // 同步写入内存 fileSpaceRecords：persist() 的全量快照会按 mockDB 状态整表覆盖
        // server 端表（快照写穿清表缺口），不 push 则刚落库的元数据被空数组擦除
        mockDB.fileSpaceRecords.push(metaRow);
        // R2-40：归档记录走服务层写口（api → POST /api/v1/archiveRecords 落 archive_records 表；
        //   mock → MockAdapter 写 localStorage）。原实现只 push 内存 ⇒ api 形态刷新后记录消失，
        //   「产出物区/关闭校验」读不到刚上传的材料（服务端其实一直有 archive_records 表）。
        await ArchiveStore.createMaterial({
          activityId, activityName, archiveDate: today, category, status: 'archived',
          fileName: file.name, fileSize: file.size, filePath: path, uploadedBy,
        });
        saved++;
      } catch (err) {
        showToast('error', `「${file.name}」${err.message || '上传失败'}`);
      }
    }
  } else {
    // ── mock 模式：base64 dataURL 持久化（同样走 ArchiveStore，保持单一写口）──
    for (const file of files) {
      try {
        const dataUrl = await _readFileAsDataURL(file);
        await ArchiveStore.createMaterial({
          activityId, activityName, archiveDate: today, category, status: 'archived',
          fileName: file.name, fileSize: file.size, fileData: dataUrl, uploadedBy,
        });
        saved++;
      } catch (err) {
        showToast('error', `「${file.name}」读取失败`);
      }
    }
  }

  if (saved > 0) {
    bumpToken('archiveRecord'); // P0：档案材料上传写口
    persist();
  }
  return saved;
}

export function _readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}
