// role: [工程师]+[AI]
// entries/tabs/org/taskforce-tab-review.js — 专班详情「复盘」写块（批次 701 自 blocks 切出，
// 让 taskforce-tab-blocks.js 回到 E6 的 800 行以内；写链与判据不变）。

import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { loadTaskforceReviews, addTaskforceReview, updateReviewById } from '../../../services/governance/review.js?v=20261120a';
import { TodoStore, TodoSourceType, TodoCategory, TodoActionType, TodoStatus } from '../../../services/governance/todo.js?v=20261120a';
import { ReviewStatus } from '../../../core/domain/domain.js?v=20261120a';
import { showToast, escHtml as esc } from '../../../core/base/utils.js?v=20261120a';
import { generateId } from '../../../core/base/id.js?v=20261120a';
import { textInput, textareaField } from '../../../components/ui/forms.js?v=20261120a';
import { getPersonName } from '../../../services/member/person.js?v=20261120a';
import { badgeHtml } from '../../../components/ui/badges.js?v=20261120a';

const TF_REVIEW_STATUS_META = {
  [ReviewStatus.UPLOADED]: { label: '待纪检批注', tone: 'warning' },
  [ReviewStatus.ANNOTATING]: { label: '批注中', tone: 'warning' },
  [ReviewStatus.CONFIRMED]: { label: '已确认', tone: 'success' },
  [ReviewStatus.REJECTED]: { label: '已打回', tone: 'danger' },
};

/** 提交 / 重新提交后给纪检委员派生一条待批注待办（同源已有未完成条则不重复建） */
function _ensureTaskforceReviewTodo(tf) {
  const open = TodoStore.getBySource(TodoSourceType.TASKFORCE, tf.id)
    .some((t) => !t.voided && t.status !== TodoStatus.COMPLETED
      && (t.actionKey || t.actionType) === 'taskforce-review');
  if (open) return;
  TodoStore.create({
    title: `批注专班复盘「${tf.name}」`,
    description: '组织委员已提交专班复盘，请批注后确认或打回。',
    role: 'disc-commissioner',
    category: TodoCategory.REVIEW,
    priority: 'normal',
    deadline: null,
    sourceType: TodoSourceType.TASKFORCE,
    sourceId: tf.id,
    actionType: TodoActionType.REVIEW,
    actionKey: 'taskforce-review',
    actionData: { taskforceId: tf.id, sourceName: tf.name },
    flow: '专班复盘 → 纪检委员批注',
  });
}

/**
 * 渲染专班复盘块。
 * @param {HTMLElement} panel 详情面板
 * @param {Object} tf 专班
 * @param {Object} ctx 详情上下文
 * @param {(blockId:string)=>void} refresh 刷新回调（由 blocks / drawer 注入，避免循环 import）
 */
export function _tfRenderReviewBlock(panel, tf, ctx, refresh = () => {}) {
  const mount = panel.querySelector('#tf-sec-review');
  if (!mount) return;
  if (tf.status !== 'active') { mount.innerHTML = ''; return; }

  const currentUserId = AuthStore.getCurrentUser()?.personId || '';
  const tfReviewRecord = loadTaskforceReviews().find(r => r.sourceType === 'taskforce' && r.sourceName === tf.name) || null;
  const tfHasReview = !!tfReviewRecord && (tfReviewRecord.reviewContent || tfReviewRecord.reviewStatus !== ReviewStatus.NOT_SUBMITTED);

  const submitReview = () => {
    const contentEl = mount.querySelector('#tf-review-content');
    const content = (contentEl?.value || '').trim();
    if (!content) { showToast('error', '请填写专班复盘内容'); return; }
    if (!currentUserId) { showToast('error', '登录态已失效，请重新登录'); return; }
    const issues = (mount.querySelector('#tf-review-issues')?.value || '').split(/[；;]/).map(s => s.trim()).filter(Boolean);
    if (tfReviewRecord) {
      const updated = updateReviewById(tfReviewRecord.id, {
        reviewContent: content,
        issues,
        reviewStatus: ReviewStatus.UPLOADED,
        submittedAt: new Date().toISOString(),
        annotation: '',
      });
      if (!updated) { showToast('error', '复盘记录不存在'); return; }
    } else {
      addTaskforceReview({
        id: generateId('tfrev'),
        sourceType: 'taskforce',
        sourceName: tf.name,
        workgroupId: tf.workgroupId || `wg-taskforce-${tf.id}`,
        taskforceId: tf.id,
        organizerId: currentUserId,
        progress: '进行中',
        overdue: false,
        reviewStatus: ReviewStatus.UPLOADED,
        reviewContent: content,
        issues,
        submittedAt: new Date().toISOString(),
      });
    }
    _ensureTaskforceReviewTodo(tf);
    showToast('success', '专班复盘已提交，待纪检委员批注');
    refresh('tf-sec-review');
  };

  if (tfHasReview) {
    const statusMeta = TF_REVIEW_STATUS_META[tfReviewRecord.reviewStatus]
      || { label: tfReviewRecord.reviewStatus || '已提交', tone: 'success' };
    const rejected = tfReviewRecord.reviewStatus === ReviewStatus.REJECTED;
    const annotation = (tfReviewRecord.annotation || '').trim();
    mount.innerHTML = `
      <div class="mt-3">
        <div class="flex items-center justify-between mb-2">
          <h4 class="font-title-cn text-sm font-semibold text-gray-700">专班复盘</h4>
          ${badgeHtml(statusMeta.label, statusMeta.tone)}
        </div>
        <p class="text-body-sm text-gray-600">${esc(tfReviewRecord.reviewContent || '（已提交，待纪检委员批注）')}</p>
        ${tfReviewRecord.issues?.length ? `<p class="text-[12px] text-[var(--status-warning-text)] mt-1">问题：${esc(tfReviewRecord.issues.join('；'))}</p>` : ''}
        ${annotation ? `<div class="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-100">
          <div class="text-[12px] text-[var(--status-warning-text)] font-bold mb-1">纪检委员批注${tfReviewRecord.annotatedBy ? ` · ${esc(getPersonName(tfReviewRecord.annotatedBy))}` : ''}</div>
          <div class="text-[12px] text-[var(--status-warning-text)]">${esc(annotation)}</div>
        </div>` : ''}
        ${rejected ? `
        <div class="mt-2 text-[12px] text-[var(--status-error-text)]">纪检委员已打回，请修改后重新提交。</div>
        ${textareaField({ id: 'tf-review-content', label: '复盘内容', value: tfReviewRecord.reviewContent || '', placeholder: '专班任务完成情况、工作成果与不足', rows: 3, compact: true })}
        <div class="flex items-center gap-2 mt-2">
          ${textInput({ id: 'tf-review-issues', ariaLabel: '待改进问题', placeholder: '待改进问题（选填，多条用；分隔）', className: 'flex-1', value: (tfReviewRecord.issues || []).join('；') })}
          <button id="btn-submit-tf-review" class="btn-accent-soft btn-sm flex-shrink-0">重新提交复盘</button>
        </div>` : ''}
      </div>`;
    mount.querySelector('#btn-submit-tf-review')?.addEventListener('click', submitReview);
    return;
  }

  mount.innerHTML = `
    <div class="mt-3">
      <div class="flex items-center justify-between mb-2">
        <h4 class="font-title-cn text-sm font-semibold text-gray-700">专班复盘</h4>
        ${badgeHtml('未提交', 'warning')}
      </div>
      ${textareaField({ id: 'tf-review-content', label: '复盘内容', placeholder: '专班任务完成情况、工作成果与不足', rows: 3, compact: true })}
      <div class="flex items-center gap-2 mt-2">
        ${textInput({ id: 'tf-review-issues', ariaLabel: '待改进问题', placeholder: '待改进问题（选填，多条用；分隔）', className: 'flex-1' })}
        <button id="btn-submit-tf-review" class="btn-accent-soft btn-sm flex-shrink-0" >提交复盘</button>
      </div>
    </div>`;

  mount.querySelector('#btn-submit-tf-review')?.addEventListener('click', submitReview);
}
