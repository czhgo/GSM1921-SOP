// role: [工程师]+[AI]
// components/ui/modal-form.js — 表单浮窗 openFormModal（S4 批次 679 自 modal.js 切出）
// 边界：只承载「字段转表单 → openModal → 提交/错误/忙态」；模态底座（open/close/焦点/取消）在 modal.js。

import { escHtml, describeWriteError } from '../../core/base/utils.js?v=20261120a';
import { openModal, closeModal, setModalBusy, shouldCloseOnResult } from './modal.js?v=20261120a';
/**
 * 快速创建表单浮窗（统一体例：body 分组 fieldset / footer sticky / 取消清临时状态 / 提交态）
 * @param {Object} options
 * @param {string} options.id - 浮窗标识
 * @param {string} options.title - 标题（纯文本）
 * @param {Array} options.fields - 字段定义 [{key, label, type, placeholder, required, options, group}]
 *   `group` 相同且连续的字段归入同一 fieldset；不传则归入 `groupTitle` 一组。
 * @param {Function} options.onSubmit - 提交回调，参数为字段值对象；可返回 Promise / false / {ok:false,errors}
 * @param {string} [options.submitLabel='保存'] - 提交按钮文字
 * @param {string} [options.groupTitle='填写内容'] - 未指定 group 时的分组标题
 * @param {string} [options.accentColor] - 强调色
 * @param {Object} [options.initialValues] - 初始值（编辑模式）
 * @param {string} [options.size='md'] - 尺寸档 sm/md/lg
 * @param {boolean} [options.footerSticky=true] - 页脚动作是否吸底
 * @param {Function} [options.onCancel] - 取消（含 Esc / 遮罩 / ×）时清理临时状态
 */
/**
 * 开发期判定（未知字段类型要「开发期报错、生产期降级」）：
 * 静态站点无打包器，用本地/文件协议作为开发期判据。
 */
function _isDevEnv() {
  try {
    const { protocol, hostname } = window.location;
    return protocol === 'file:' || hostname === '' || hostname === 'localhost'
      || hostname === '127.0.0.1' || hostname === '::1';
  } catch (_) {
    return false;
  }
}

export function openFormModal({
  id, title, fields, onSubmit, submitLabel = '保存',
  accentColor = 'var(--app-accent)', initialValues = {},
  size = 'md', footerSticky = true, onCancel = null,
  groupTitle = '填写内容', description = '',
}) {
  const labelStyle = 'display:block;font-weight:500;color:var(--neutral-700);margin-bottom:4px;';
  const controlStyle = 'color:var(--neutral-700);';
  const fieldId = (key) => `${id}-${key}`;
  const errorHtml = (fid, key) =>
    `<p class="text-xs text-red-600 mt-1" id="${escHtml(fid)}-err" data-field-error="${escHtml(key)}" role="alert" hidden></p>`;
  // 未知 type：开发期直接报错（不静默变 text），生产期回退 text 但留告警；
  // 已知 type 原样透传（email / tel / url / number / date / time 要触发对应键盘与选择器）
  const inputType = (t) => {
    const known = ['text', 'number', 'date', 'time', 'email', 'tel', 'url', 'password'];
    if (!t) return 'text';
    if (known.includes(t)) return t;
    if (_isDevEnv()) {
      console.error(`[modal] 未知字段类型：${t}（openFormModal: ${id}）`);
      throw new Error(`未知字段类型：${t}`);
    }
    console.warn(`[modal] 未知字段类型：${t}，已回退为 text`);
    return 'text';
  };

  const fieldHtml = (f) => {
    const val = initialValues[f.key] != null ? initialValues[f.key] : '';
    const fid = fieldId(f.key);
    const reqMark = f.required ? '<span style="color:var(--status-error-text);">*</span>' : '';
    const requiredAttr = f.required ? ' required aria-required="true"' : '';
    const label = `<label for="${escHtml(fid)}" style="${labelStyle}" class="text-body-sm">${escHtml(f.label)}${reqMark}</label>`;
    if (f.type === 'select') {
      const opts = (f.options || []).map((o) => `<option value="${escHtml(o.value)}" ${String(val) === String(o.value) ? 'selected' : ''}>${escHtml(o.label)}</option>`).join('');
      return `<div style="margin-bottom:14px;">${label}<select id="${escHtml(fid)}" data-field="${escHtml(f.key)}" class="input-flat w-full"${requiredAttr}>${opts}</select>${errorHtml(fid, f.key)}</div>`;
    }
    if (f.type === 'textarea') {
      return `<div style="margin-bottom:14px;">${label}<textarea id="${escHtml(fid)}" data-field="${escHtml(f.key)}" rows="3" placeholder="${escHtml(f.placeholder || '')}" class="input-flat-sm w-full" style="${controlStyle}resize:vertical;"${requiredAttr}>${escHtml(val)}</textarea>${errorHtml(fid, f.key)}</div>`;
    }
    return `<div style="margin-bottom:14px;">${label}<input id="${escHtml(fid)}" data-field="${escHtml(f.key)}" type="${escHtml(inputType(f.type))}" value="${escHtml(val)}" placeholder="${escHtml(f.placeholder || '')}" class="input-flat-sm w-full" style="${controlStyle}"${requiredAttr} />${errorHtml(fid, f.key)}</div>`;
  };

  // 分组：连续同 group 的字段归入一个 fieldset（体例要求 body 可分组，短表单也不另写样式）
  const groups = [];
  for (const f of fields) {
    const name = f.group || '';
    if (!groups.length || groups[groups.length - 1].name !== name) groups.push({ name, fields: [] });
    groups[groups.length - 1].fields.push(f);
  }
  const fieldsHtml = groups.map((g, i) => `
    <fieldset class="modal-fieldset">
      <legend class="modal-fieldset__legend">${escHtml(g.name || groupTitle)}</legend>
      <div class="modal-fieldset__body">${g.fields.map(fieldHtml).join('')}</div>
    </fieldset>`).join('');

  const formId = `${id}-modal-form`;
  // 说明句唯一出口（DS_03 M-8）：调用方只传纯文本，不各写 `<p style>`。
  const descHtml = description ? `<p class="modal-note">${escHtml(description)}</p>` : '';
  const bodyHtml = `<form id="${escHtml(formId)}" data-modal-form="${escHtml(id)}" novalidate>${descHtml}${fieldsHtml}</form>`;

  const footerHtml = `
    <p class="modal-form-error" data-modal-error role="alert" hidden></p>
    <button type="button" data-modal-cancel="${escHtml(id)}" class="btn-outline" style="cursor:pointer;">取消</button>
    <button type="submit" form="${escHtml(formId)}" data-modal-submit="${escHtml(id)}" class="btn-accent">${escHtml(submitLabel)}</button>`;

  return openModal({
    id,
    title,
    bodyHtml,
    size,
    footerHtml,
    footerSticky,
    onCancel,
    accentColor,
    onMount: (panel) => {
      const fieldEl = (key) => Array.from(panel.querySelectorAll('[data-field]')).find((el) => el.dataset.field === key);
      const errorEl = (key) => Array.from(panel.querySelectorAll('[data-field-error]')).find((el) => el.dataset.fieldError === key);
      const submitBtn = panel.querySelector(`[data-modal-submit="${id}"]`);
      const cancelBtn = panel.querySelector(`[data-modal-cancel="${id}"]`);
      const generalError = panel.querySelector('[data-modal-error]');
      const clearErrors = () => {
        panel.querySelectorAll('[data-field-error]').forEach((el) => {
          el.innerHTML = '';
          el.hidden = true;
        });
        panel.querySelectorAll('[data-field]').forEach((el) => {
          el.removeAttribute('aria-invalid');
          const described = el.getAttribute('aria-describedby') || '';
          if (described.endsWith('-err')) el.removeAttribute('aria-describedby');
        });
        if (generalError) { generalError.textContent = ''; generalError.hidden = true; }
      };
      /** 用户修正字段时清除该字段的错误态（aria-invalid / 错误文本），避免旧错误久挂 */
      const clearFieldError = (key) => {
        const control = fieldEl(key);
        const errEl = errorEl(key);
        if (control) {
          control.removeAttribute('aria-invalid');
          if (errEl && control.getAttribute('aria-describedby') === errEl.id) control.removeAttribute('aria-describedby');
        }
        if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
      };
      /** 渲染字段错误行（aria-invalid / aria-describedby）并聚焦首个错误字段 */
      const showErrors = (errors) => {
        let firstControl = null;
        Object.entries(errors || {}).forEach(([key, raw]) => {
          const msg = String(raw == null ? '' : raw).trim();
          if (!msg) return;
          const control = fieldEl(key);
          const errEl = errorEl(key);
          if (!control) return;
          if (errEl) {
            errEl.innerHTML = escHtml(msg);
            errEl.hidden = false;
          }
          control.setAttribute('aria-invalid', 'true');
          if (errEl) control.setAttribute('aria-describedby', errEl.id);
          if (!firstControl) firstControl = control;
        });
        firstControl?.focus();
      };
      /** 失败留在浮窗内：不关窗、不丢已填内容 */
      const showGeneralError = (msg) => {
        if (!generalError) return;
        generalError.textContent = String(msg || '提交失败，请稍后重试');
        generalError.hidden = false;
      };
      const setBusy = (busy) => {
        // 提交中：面板与提交按钮 aria-busy；四条关闭路径由 `_requestCancel` 早退统一挂起
        setModalBusy(id, busy);
        if (submitBtn) {
          submitBtn.disabled = busy;
          submitBtn.textContent = busy ? '提交中…' : submitLabel;
          submitBtn.classList.toggle('opacity-50', busy);
        }
        if (cancelBtn) cancelBtn.disabled = busy;
      };

      const formEl = panel.querySelector(`[data-modal-form="${id}"]`);
      // 用户一改动该字段就清掉它的错误态（spec：字段错误在修正后清除 aria-invalid）
      const onFieldEdit = (e) => {
        const key = e.target?.dataset?.field;
        if (key) clearFieldError(key);
      };
      formEl?.addEventListener('input', onFieldEdit);
      formEl?.addEventListener('change', onFieldEdit);

      // 提交（取消由 openModal 统一处理：取消 = 放弃本次编辑）
      formEl?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (submitBtn?.disabled) return;
        clearErrors();
        const values = {};
        panel.querySelectorAll('[data-field]').forEach((el) => {
          values[el.dataset.field] = el.value;
        });
        setBusy(true);
        try {
          const result = await onSubmit(values);
          // 契约：只有显式 true / {ok:true} 才关窗；undefined / false / {ok:false} 一律保留
          if (shouldCloseOnResult(result)) { closeModal(id); return; }
          if (result && result.ok === false) {
            const errors = result.errors && typeof result.errors === 'object' ? result.errors : null;
            const hasFieldErrors = !!errors && Object.keys(errors).length > 0;
            if (hasFieldErrors) showErrors(errors);
            if (result.reason) showGeneralError(result.reason);
            else if (!hasFieldErrors) showGeneralError('提交未完成，请稍后重试');
          } else if (result === undefined) {
            // 调用方忘记 return：不再被当成功；给出通用失败文案
            showGeneralError('提交未完成，请稍后重试');
          }
          setBusy(false);
        } catch (err) {
          // 不直接展示 err.message（可能含 HTTP 状态/技术串），统一走 describeWriteError
          showGeneralError(describeWriteError(err));
          setBusy(false);
        }
      });
    }
  });
}
