// role: [工程师]+[AI]
// entries/pages/activity-entry-context.js — 详情页页面级常量与内存态（S4 批次 670 自 activity-entry.js 切出）
// 边界：两套详情（活动 / 专班）共用的 DOM 宿主与登录人快照；`participationView` 用对象属性保证跨模块可写。

import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { getActivityTypeColors } from '../../core/domain/constants.js?v=20261120a';
import { pageHref } from '../../core/base/page-url.js?v=20261120a';
import { getBasePath } from '../../core/base/utils.js?v=20261120a';

const cardEl = document.getElementById('activity-detail-card') || document.getElementById('taskforce-detail-card');
const backBtn = document.getElementById('activity-back-btn') || document.getElementById('taskforce-back-btn');
backBtn?.addEventListener('click', () => {
  if (window.history.length > 1) window.history.back();
  else window.location.href = pageHref(getBasePath() + 'index.html');
});

export const ACTIVITY_TYPE_COLORS = getActivityTypeColors();
export const currentUser = AuthStore.getCurrentUser();
export const myId = currentUser?.personId || '';
export const selectedBranchId = new URLSearchParams(window.location.search).get('branchId') || '';

// 参与视图内存态（读 / 写都经对象属性，跨模块赋值合法）
export const ACTIVITY_PAGE_STATE = { participationView: '' };

export { cardEl, backBtn };
