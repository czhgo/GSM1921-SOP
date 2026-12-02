// role: [工程师]+[AI]
// components/sections/references.js → references-doc-actions.js（S4 批次 685 切出：写入 / 修改 / 删除浮窗）
// 边界：接收组件类 M（静态状态宿主），只做浮窗与写链；列表与页壳留在 references.js。

// role: [工程师]+[AI]
// 参考资料板块 — 网站群展示 + 官方文件（党内法规位阶排序）+ 支部文件（支委写入/全员下载）

import { icon } from '../../core/base/icons.js?v=20261120a';
import { getBasePath, showToast, fmtLocalDateTime } from '../../core/base/utils.js?v=20261120a';
import { getAdapter, getDataSource, getAuthToken, getApiBaseUrl } from '../../data/data-adapter.js?v=20261120a';
import { withSelectedBranchScope } from '../../data/adapters/api-adapter.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { loadActivities } from '../../services/activity/activity.js?v=20261120a';
// 立项⑧（E 批）：支部文件增强——制度文本（版本化 + 现行/停用态 + 网页读正文）纯逻辑服务
// 2026-09-21 批次 129：制度链（草案 → 支委会审议 → 现行版 / 退回修改）——草案态与修改口同源于该服务
import {
  isInstitutionManager, saveDoc, publishNewVersion, setDocStatus,
  updateInstitutionDraft, INSTITUTION_DRAFT, INSTITUTION_PENDING_PARTY_MEETING,
  buildDocVersionsView, renderDocBody, listDocs,
} from '../../services/branch/branch-doc.js?v=20261120a';
// 统一检索引擎（2026-09-14 批次 37）：本页三处列表（站点网格 / 官方文件 / 支部文件）各接一个实例
import { renderFilteredList } from '../ui/list-filter.js?v=20261120a';
import { openModal, closeModal, confirmDanger } from '../ui/modal.js?v=20261120a';
// 制度内容（领域）→ 对应【主体】：判据单一源（2026-10-05 批次 378 · `SOP-B-25` 第 ② 项「按草案落地」）
import {
  INSTITUTION_DOMAINS, INSTITUTION_DOMAIN_LABELS, institutionSubjectOfDomain, ORG_SUBJECT_LABELS,
} from '../../core/domain/work-map.js?v=20261120a';
import { ROLE_LABELS, COMMITTEE_OWNER_ID } from '../../core/domain/constants.js?v=20261120a';
// 未登录公共门厅读口（匿名 `/api/public/*`，只返回党委公开、未过期内容）——批次 539 R2
import { loadPublicPortal, publicDocumentDownloadUrl } from '../../data/adapters/public-portal-client.js?v=20261120a';

import { emptyStateHtml, skeletonHtml } from '../ui/empty-state.js?v=20261120a';
import {
  _subjectLabelOf, _extFromName, _esc, _readFileAsDataURL, _isInstitutionDoc,
} from './references-helpers.js?v=20261120a';

  // ── 写入 / 修改 / 删除（制度文本经 services/branch/branch-doc.js 纯逻辑；附件上传仍在本模块）──

export function openEditor(M, docId) {
    const editing = docId ? M._branchDocs.find(d => d.id === docId) : null;
    // 2026-09-21 批次 129：编辑**制度草案**＝起草人修改（正文预填、保存后仍是草案）；其余编辑维持现状
    const editingDraft = !!(editing && _isInstitutionDoc(editing) && editing.status === INSTITUTION_DRAFT);
    const MODAL_ID = 'ref-branch-doc';

    // 用途：仅新增时可选（制度文本仅支书/副支书可见该选项）；编辑普通文件维持现状，不含转制度入口
    const purposeOptions = ['doc'].concat(M._isInstitutionManager ? ['institution'] : []);
    const purposeSelectHtml = editing ? '' : `
      <div>
        <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-modal-purpose">用途</label>
        <select id="ref-modal-purpose" class="input-flat w-full">
          ${purposeOptions.map((p) => `<option value="${p}">${p === 'institution' ? '制度文本' : '普通文件'}</option>`).join('')}
        </select>
      </div>
    `;
    // 制度文本区：正文 textarea + 指引 + 版本说明/修改说明
    //   新建：保存即现行版 v1（可勾「先存为草案」→ 落草案态，经支委会审议后生效，2026-09-21 批次 129）
    //   编辑制度草案：正文预填，保存后**仍是草案**（不升版本号、不影响现行版）
    const instBoxHtml = (editing && !editingDraft) ? '' : `
      <div id="ref-modal-inst-box" class="${editingDraft ? 'space-y-3.5' : 'hidden space-y-3.5'}">
        <div>
          <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-modal-domain">制度内容（领域） <span style="color:var(--status-error-text);">*</span></label>
          <select id="ref-modal-domain" class="input-flat w-full">
            <option value="">请选择制度内容（领域）</option>
            ${INSTITUTION_DOMAINS.map((dm) => `<option value="${dm.id}"${(editingDraft && editing.domain === dm.id) ? ' selected' : ''}>${dm.label} —— 起草与监督：${_subjectLabelOf(dm.subject)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-modal-body">正文（文本 / Markdown）</label>
          <textarea id="ref-modal-body" class="input-flat w-full" rows="10"
            placeholder="输入制度正文。支持简单 Markdown：# 标题、**加粗**、- 列表、1. 列表、行内 code、代码块">${editingDraft ? _esc(editing.bodyText || '') : ''}</textarea>
          <p class="text-body-sm mt-1.5" style="color:var(--neutral-500);">${editingDraft
            ? '保存后仍是草案（不改变现行版与版本号）；修改完可再次提交支委会审议。'
            : '保存后即为「制度 · 现行版 v1」；之后再改正文请用列表上的「上传新版」，旧版自动归档可查。'}</p>
        </div>
        <div>
          <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-modal-note">${editingDraft ? '修改说明' : '版本说明'}</label>
          <input id="ref-modal-note" class="input-flat w-full" placeholder="${editingDraft ? '如：按支委会退回意见修改第三条' : '如：本制度经支委会审议，自发布之日起施行'}" value="${editingDraft ? _esc(editing.reviseNote || '') : ''}" />
        </div>
        ${editing ? '' : `<label class="flex items-start gap-2 text-xs" style="color:var(--neutral-600);">
          <input type="checkbox" id="ref-modal-as-draft" class="mt-0.5" style="cursor:pointer;">
          <span>先存为<b>草案</b>（经支委会审议通过后才成为现行版；草案不对全员公开）</span>
        </label>`}
      </div>
    `;

    openModal({
      id: MODAL_ID,
      title: editingDraft ? '修改制度草案' : (editing ? '修改支部文件' : '写入支部文件'),
      width: '480px',
      bodyHtml: `
        <div class="space-y-3.5">
          ${purposeSelectHtml}
          <div>
            <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-modal-title">标题 <span style="color:var(--status-error-text);">*</span></label>
            <input id="ref-modal-title" class="input-flat w-full" placeholder="如：积极分子考察表模板 / 支部例会制度" value="${editing ? _esc(editing.title || '') : ''}" />
          </div>
          <div>
            <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-modal-desc">描述</label>
            <textarea id="ref-modal-desc" class="input-flat w-full" rows="2" placeholder="可选：文件用途 / 说明">${editing ? _esc(editing.desc || '') : ''}</textarea>
          </div>
          ${instBoxHtml}
          <div>
            <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" id="ref-modal-file-label" for="ref-modal-file">${editing ? '替换文件（可选，不选则保留原文件）' : '选择文件 <span style="color:var(--status-error-text);">*</span>'}</label>
            <input id="ref-modal-file" type="file" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xlsx,.mp4"
              class="block w-full text-xs file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[var(--app-accent-soft-bg)] file:text-[var(--app-accent-soft-text)] file:text-xs hover:file:bg-[var(--app-accent-active-bg)] transition-colors cursor-pointer" style="color:var(--neutral-600);" />
          </div>
          <div id="ref-modal-status" class="hidden text-xs rounded-lg px-3 py-2"></div>
        </div>`,
      footerHtml: `
        <button id="ref-modal-cancel" type="button" data-modal-cancel="${MODAL_ID}" class="btn-outline text-xs px-3 py-1.5">取消</button>
        <button id="ref-modal-confirm" type="button" class="btn-accent text-xs px-3 py-1.5">${editing ? '保存' : '写入'}</button>`,
      onMount: (card) => {
        const statusEl = card.querySelector('#ref-modal-status');
    const showStatus = (type, msg) => {
      statusEl.classList.remove('hidden');
      statusEl.textContent = msg;
      statusEl.style.background = type === 'error' ? 'var(--primary-50)' : '#ECFDF5';
      statusEl.style.color = type === 'error' ? 'var(--primary-700)' : '#047857';
    };

    // 用途切换：制度文本 ⇄ 普通文件的正文区/文件要求联动
    const purposeSel = card.querySelector('#ref-modal-purpose');
    const instBox = card.querySelector('#ref-modal-inst-box');
    const fileLabel = card.querySelector('#ref-modal-file-label');
    if (purposeSel && instBox) {
      const syncPurpose = () => {
        const inst = purposeSel.value === 'institution';
        instBox.classList.toggle('hidden', !inst);
        fileLabel.innerHTML = inst
          ? '附件（可选；正文与附件可并存，正文优先网页阅读）'
          : '选择文件 <span style="color:var(--status-error-text);">*</span>';
      };
      purposeSel.addEventListener('change', syncPurpose);
    }

    card.querySelector('#ref-modal-confirm').addEventListener('click', async () => {
      const purpose = purposeSel ? purposeSel.value : 'doc';
      const title = card.querySelector('#ref-modal-title').value.trim();
      const desc = card.querySelector('#ref-modal-desc').value.trim();
      const bodyTextEl = card.querySelector('#ref-modal-body');
      const bodyText = bodyTextEl ? bodyTextEl.value : '';
      const noteEl = card.querySelector('#ref-modal-note');
      const note = noteEl ? noteEl.value.trim() : '';
      const fileInput = card.querySelector('#ref-modal-file');
      const file = fileInput.files && fileInput.files[0];
      // 2026-09-21 批次 129：新建制度时可勾「先存为草案」（编辑路径无此勾选位）
      const asDraft = card.querySelector('#ref-modal-as-draft')?.checked === true;
      // 制度内容（领域）：2026-10-05 批次 378（`SOP-B-25` ②）——决定「起草与监督」归哪个主体
      const domainEl = card.querySelector('#ref-modal-domain');
      const domain = domainEl ? domainEl.value : '';

      if (!title) { showStatus('error', '请填写标题'); return; }
      if (purpose === 'institution' && !domain) { showStatus('error', '请选择制度内容（领域）'); return; }
      if (!editing) {
        if (purpose === 'institution') {
          if (!bodyText.trim() && !file) { showStatus('error', '请填写制度正文（文本/Markdown），或上传附件'); return; }
        } else if (!file) {
          showStatus('error', '请选择要上传的文件');
          return;
        }
      }

      const confirmBtn = card.querySelector('#ref-modal-confirm');
      confirmBtn.disabled = true;
      try {
        await saveDocAction(M, { docId, purpose, title, desc, bodyText, note, file, asDraft, domain });
        // 批次 48（2026-09-17，支书裁定 Q-23-46「补一条成功提示」）：**原先成功分支只有 `closeModal()`**
        //   ——浮窗一关，用户**没有任何「存成了」的反馈**（而失败分支有 `showStatus`，形成单边）。
        //   这是**用户可见**的静默：本仓的「成功路径」三段判据里第 ① 段（成功提示）在此**结构上不可能满足**。
        //   修法＝补一条 toast（浮窗随即关闭，故提示须落在全局 toast 而非面板内状态区）。
        //   ⚠ 同文件「上传新版」分支是**同一形态**（成功仅 `closeModal()`），按 R-67「同一病灶只修一处＝没修完」**同批一并修**。
        const savedMsg = editingDraft ? `已保存「${title}」（仍为草案）`
          : (asDraft ? `已存为草案「${title}」（待支委会审议）` : `已保存「${title}」`);
        showToast('success', savedMsg);
        closeModal(MODAL_ID);
      } catch (e) {
        confirmBtn.disabled = false;
        showStatus('error', e.message || '操作失败');
      }
    });
      },
    });
  }

  /** 保存统一走 services/branch/branch-doc.js（含用途/状态/版本语义 + 支书权限校验）；
   *  2026-09-21 批次 129：**编辑制度草案**走 `updateInstitutionDraft`（起草人修改，不升版本号），
   *  其余（新建制度／新建·编辑普通文件）仍走 `saveDoc`。 */
export async function saveDocAction(M, { docId, purpose = 'doc', title, desc, bodyText = '', note = '', file, asDraft = false, domain = '' }) {
    const by = M._currentUser ? M._currentUser.personId : null;
    const role = M._currentUser ? M._currentUser.role : null;
    let fileMeta = {};
    if (file) fileMeta = await uploadFile(M, file);

    const cur = docId ? M._branchDocs.find((d) => d.id === docId) : null;
    const editingInstitutionDraft = !!(cur && _isInstitutionDoc(cur) && cur.status === INSTITUTION_DRAFT);
    const fileFields = file
      ? {
        fileName: fileMeta.fileName,
        fileSize: fileMeta.fileSize,
        format: fileMeta.format,
        filePath: fileMeta.filePath || null,
        fileData: fileMeta.fileData || null,
      }
      : {};
    const res = editingInstitutionDraft
      ? await updateInstitutionDraft({ id: docId, title, desc, bodyText, note, by, role, domain, ...fileFields })
      : await saveDoc({
        id: docId || undefined, purpose, title, desc, bodyText, note, by, role, asDraft, domain, ...fileFields,
      });
    if (!res.ok || !res.doc) throw new Error(res.reason || '保存失败');
    M._branchDocs = docId
      ? M._branchDocs.map((d) => (d.id === docId ? res.doc : d))
      : [...M._branchDocs, res.doc];
    M.render();
  }

  /** 上传新版（仅支书/副支书入口）：正文表单预填现行版 → publishNewVersion */
export function openPublishModal(M, docId) {
    const doc = M._branchDocs.find((d) => d.id === docId);
    if (!doc || !_isInstitutionDoc(doc)) return;
    const MODAL_ID = 'ref-branch-doc-publish';

    openModal({
      id: MODAL_ID,
      title: '上传新版（制度文本）',
      width: '560px',
      bodyHtml: `
        <div class="space-y-3.5">
          <div>
            <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-pub-title">标题 <span style="color:var(--status-error-text);">*</span></label>
            <input id="ref-pub-title" class="input-flat w-full" value="${_esc(doc.title || '')}" />
          </div>
          <div>
            <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-pub-body">正文（文本 / Markdown，已预填现行版）</label>
            <textarea id="ref-pub-body" class="input-flat w-full" rows="12" style="font-family:inherit;">${_esc(doc.bodyText || '')}</textarea>
          </div>
          <div>
            <label class="text-xs font-medium mb-1.5 block" style="color:var(--neutral-500);" for="ref-pub-note">版本说明</label>
            <input id="ref-pub-note" class="input-flat w-full" placeholder="如：根据支委会意见修订第三条" />
          </div>
          <p class="text-body-sm" style="color:var(--neutral-500);">保存后：当前「现行版 v${doc.version || 1}」自动归档为历史版本（成员仍可展开查阅），正文更新为「现行版 v${(doc.version || 1) + 1}」。</p>
          <div id="ref-pub-status" class="hidden text-xs rounded-lg px-3 py-2"></div>
        </div>`,
      footerHtml: `
        <button id="ref-pub-cancel" type="button" data-modal-cancel="${MODAL_ID}" class="btn-outline text-xs px-3 py-1.5">取消</button>
        <button id="ref-pub-confirm" type="button" class="btn-accent text-xs px-3 py-1.5">发布新版</button>`,
      onMount: (card) => {
        const statusEl = card.querySelector('#ref-pub-status');
    const showStatus = (type, msg) => {
      statusEl.classList.remove('hidden');
      statusEl.textContent = msg;
      statusEl.style.background = type === 'error' ? 'var(--primary-50)' : '#ECFDF5';
      statusEl.style.color = type === 'error' ? 'var(--primary-700)' : '#047857';
    };

    card.querySelector('#ref-pub-confirm').addEventListener('click', async () => {
      const title = card.querySelector('#ref-pub-title').value.trim();
      const bodyText = card.querySelector('#ref-pub-body').value;
      const note = card.querySelector('#ref-pub-note').value.trim();
      if (!title) { showStatus('error', '请填写标题'); return; }
      if (!bodyText.trim() && !doc.fileName) { showStatus('error', '请填写新版正文（当前制度无附件可依附）'); return; }

      const by = M._currentUser ? M._currentUser.personId : null;
      const role = M._currentUser ? M._currentUser.role : null;
      const confirmBtn = card.querySelector('#ref-pub-confirm');
      confirmBtn.disabled = true;
      try {
        const res = await publishNewVersion({ id: docId, title, bodyText, note, by, role });
        if (!res.ok || !res.doc) throw new Error(res.reason || '发布失败');
        M._branchDocs = M._branchDocs.map((d) => (d.id === docId ? res.doc : d));
        M.render();
        // 批次 48（2026-09-17）：与上方「制度写入」成功分支**同一形态的静默**（原只有 `closeModal()`），
        //   按 R-67 同批一并补提示（两分支同源，见上处注释的支书裁定 Q-23-46，2026-09-17）。
        showToast('success', `已发布「${title}」新版本`);
        closeModal(MODAL_ID);
      } catch (e) {
        confirmBtn.disabled = false;
        showStatus('error', e.message || '操作失败');
      }
    });
      },
    });
  }

  /** 停用 / 重新启用（仅支书/副支书入口） */
export async function setInstitutionStatus(M, id, status) {
    const doc = M._branchDocs.find((d) => d.id === id);
    if (!doc || !_isInstitutionDoc(doc)) return;
    const name = doc.title || '未命名制度';
    const confirmed = status === 'disabled'
      ? await confirmDanger({ id: 'institution-disable', title: `停用制度《${name}》`, bodyHtml: `<p class="text-sm text-gray-700">结束该制度的现行效力。<br>影响：列表不再标注「现行」，成员侧不再以现行制度展示；历史版本仍可查阅。<br>可恢复：可随时重新启用。</p>`, confirmLabel: '停用' })
      : await confirmDanger({ id: 'institution-enable', title: `重新启用制度《${name}》`, bodyHtml: `<p class="text-sm text-gray-700">把该制度恢复为现行。<br>影响：列表重新标注「现行」，全体成员可读。<br>可恢复：可再次停用。</p>`, confirmLabel: '启用' });
    if (!confirmed) return;

    const by = M._currentUser ? M._currentUser.personId : null;
    const role = M._currentUser ? M._currentUser.role : null;
    try {
      const res = await setDocStatus({ id, status, by, role });
      if (!res.ok || !res.doc) { window.alert(res.reason || '操作失败'); return; }
      M._branchDocs = M._branchDocs.map((d) => (d.id === id ? res.doc : d));
      M.render();
    } catch (e) {
      console.warn('[references] 制度停用/启用失败：', e);
      window.alert(e.message || '操作失败');
    }
  }

export async function uploadFile(M, file) {
    if (getDataSource() === 'api') {
      const token = getAuthToken();
      const baseUrl = getApiBaseUrl();
      const fd = new FormData();
      fd.append('file', file);
      const resp = await fetch(`${baseUrl}/api/v1/uploads`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `上传失败(${resp.status})`);
      }
      const meta = await resp.json();
      return {
        fileName: meta.filename || file.name,
        fileSize: meta.size || file.size,
        format: _extFromName(meta.filename || file.name),
        filePath: meta.path,
        fileData: null,
      };
    }
    // mock 模式：base64 dataURL 持久化
    const dataUrl = await _readFileAsDataURL(file);
    return {
      fileName: file.name,
      fileSize: file.size,
      format: _extFromName(file.name),
      filePath: null,
      fileData: dataUrl,
    };
  }

export async function deleteDoc(M, id) {
    const doc = M._branchDocs.find(d => d.id === id);
    if (!doc) return;
    // 制度文本不提供删除（有版本链留痕）：结束效力走「停用」，历史版本始终可查
    if (_isInstitutionDoc(doc)) {
      window.alert('制度文本不支持删除：请使用「停用」结束其效力，历史版本仍可查阅。');
      return;
    }
    if (!await confirmDanger({ id: 'branch-doc-delete', title: `删除支部文件「${doc.title || doc.fileName}」`, bodyHtml: '<p class="text-sm text-gray-700">删除这份支部文件。<br>影响：文件从「支部文件」列表移除，成员不再可查。<br><b>不可恢复</b>。</p>', confirmLabel: '删除' })) return;
    try {
      await getAdapter().branchDocs.delete(id);
      M._branchDocs = M._branchDocs.filter(d => d.id !== id);
      M.render();
    } catch (e) {
      console.warn('[references] 删除支部文件失败：', e);
      window.alert(e.message || '删除失败');
    }
  }
