// role: [工程师]+[AI]
// entries/tabs/party-committee/content-tab-docs.js — 党委台「院级资料」渲染（S4 批次 674 自 content-tab.js 切出）
// 边界：只产资料列表 / 表单 HTML 与共用格式化；数据加载、写口与事件绑定仍在 content-tab.js。

import { escHtml as esc } from '../../../core/base/utils.js?v=20261120a';
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';
import { renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
import { emptyStateHtml } from '../../../components/ui/empty-state.js?v=20261120a';
import { textField, textareaField, selectField, fileField } from '../../../components/ui/forms.js?v=20261120a';

/** 发布范围文案（活动 / 资料共用；定义在此，content-tab.js 反向 import，保持单一源） */
export const PUBLISH_LABELS = { branch: '支部内部', login: '登录可见', public: '公开' };

const DOC_PUBLISH_OPTIONS = [
  { value: 'login', label: '登录可见' },
  { value: 'public', label: '公开' },
];
const DOC_ACCEPT = '.jpg,.jpeg,.png,.pdf,.doc,.docx,.xlsx,.mp4';

/** datetime-local 输入值（本地时区；无效值回空串） */
export function toLocalInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function formatDay(value) {
  return String(value || '').slice(0, 10) || '—';
}

/** 资料是否有可下载附件（有 filePath / fileData 才出入口，避免点了必然失败的下载） */
function documentDownloadable(row) {
  return Boolean(row && (row.filePath || row.fileData));
}

function docRowHtml(row) {
  const scope = PUBLISH_LABELS[row.publishScope || 'login'] || row.publishScope;
  const title = row.title || '未命名资料';
  const meta = [String(row.format || '').toUpperCase(), formatSize(row.fileSize)].filter(Boolean).join(' · ');
  return `
    <div class="py-3" data-doc-row="${esc(row.id)}">
      <div class="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h4 class="text-sm font-semibold text-gray-900">${esc(title)}</h4>
            ${badgeHtml(scope, row.publishScope === 'public' ? 'brand' : 'neutral')}
            <span class="text-sm text-gray-500">${esc(meta || '无文件信息')}</span>
          </div>
          <p class="mt-1 text-sm text-gray-600">${esc(row.summary || '无摘要')}</p>
          <p class="mt-1 text-sm text-gray-500">有效期：${esc(formatDay(row.publishExpiresAt))} · 上传：${esc(formatDay(row.uploadedAt))}</p>
        </div>
        <div class="card-head__actions" role="group" aria-label="「${esc(title)}」的操作">
          ${documentDownloadable(row) ? `<button type="button" class="btn-outline btn-sm" data-doc-act="download" data-id="${esc(row.id)}">下载</button>` : ''}
          <button type="button" class="btn-outline btn-sm" data-doc-act="edit" data-id="${esc(row.id)}">编辑</button>
          <button type="button" class="btn-danger btn-sm" data-doc-act="withdraw" data-id="${esc(row.id)}" ${(row.publishScope || 'login') !== 'public' ? 'disabled' : ''}>撤下</button>
        </div>
      </div>
    </div>`;
}

function docFormHtml(state) {
  const editing = Boolean(state.editingDocId);
  const draft = state.docDraft || {};
  const headActions = editing
    ? '<button type="button" class="btn-outline btn-sm" data-doc-form="cancel-edit">取消编辑</button>'
    : '';
  return `
    <div class="card card-standard" id="pc-content-doc-form-card">
      ${renderCardHeader({ title: editing ? '编辑院级资料' : '上传院级资料', titleId: 'pc-content-doc-form', actions: headActions })}
      <div id="pc-content-doc-form">
        ${textField({ id: 'pc-doc-title', label: '标题', required: true, value: draft.title || '', placeholder: '资料名称', autocomplete: 'off' })}
        ${textareaField({ id: 'pc-doc-summary', label: '摘要', value: draft.summary || '', rows: 2, hint: '公开可见时必填；不得写入成员个人数据' })}
        ${textareaField({ id: 'pc-doc-body', label: '正文', value: draft.bodyText || '', rows: 4, placeholder: '资料说明或正文' })}
        ${fileField({ id: 'pc-doc-file', label: '文件', accept: DOC_ACCEPT, required: !editing, hint: editing ? '不选则保留原文件' : '支持 jpg / png / pdf / doc / docx / xlsx / mp4，单个不超过 10MB' })}
        <div class="grid gap-3 sm:grid-cols-2">
          ${selectField({ id: 'pc-doc-scope', label: '发布范围', options: DOC_PUBLISH_OPTIONS, value: draft.publishScope === 'public' ? 'public' : 'login' })}
          ${textField({ id: 'pc-doc-expires', label: '有效期', type: 'datetime-local', value: toLocalInputValue(draft.publishExpiresAt), hint: '选择「公开」时必填，须晚于当前时间' })}
        </div>
        <div class="mt-4 flex flex-wrap justify-end gap-2 border-t border-gray-200 pt-4">
          ${editing ? '<button type="button" class="btn-outline btn-sm" data-doc-form="cancel-edit">取消编辑</button>' : ''}
          <button type="button" class="btn-accent btn-sm" data-doc-form="save">${editing ? '保存' : '上传并保存'}</button>
        </div>
      </div>
    </div>`;
}

/** 院级资料块（列表 + 上传 / 编辑表单） */
export function docsHtml(state) {
  const rows = state.documents;
  if (state.documentsError) {
    return `
      <div class="card card-standard">
        ${renderCardHeader({ title: '院级资料', titleId: 'pc-content-doc-list', meta: '加载失败' })}
        ${emptyStateHtml({
          variant: 'panel',
          text: `资料加载失败：${state.documentsError}`,
          actionHtml: '<button type="button" class="btn-outline btn-sm" data-content-retry>重试</button>',
        })}
      </div>`;
  }
  return `
    <div class="space-y-4">
      <div class="card card-standard">
        ${renderCardHeader({ title: '院级资料', titleId: 'pc-content-doc-list', meta: `${rows.length} 条` })}
        ${rows.length
          ? `<div class="divide-y divide-gray-200 border-y border-gray-200">${rows.map(docRowHtml).join('')}</div>`
          : emptyStateHtml({ variant: 'inline', text: '暂无院级资料 · 下一步：在下方上传第一份文件' })}
      </div>
      ${docFormHtml(state)}
    </div>`;
}
