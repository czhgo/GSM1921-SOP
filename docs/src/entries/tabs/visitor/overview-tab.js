// role: [工程师]+[AI]
// 参与者工作台 Tab：工作概况（T-279 M3 拆分）
// 2026-12-05 批次 702/703：版式＝结论带 + 任务流＋信息流 + 条线表 + 已处理，仅自我聚合。
// U3（2026-09-07）：进入概况先骨架占位（内容容器兜底等高骨架卡，防首帧 0 高弹跳）。

import { renderWorkOverview } from '../../../components/governance/views/work-overview.js?v=20261120a';
import { currentUserId } from '../../../services/core/auth.js?v=20261120a';
import { beginOverviewShell } from '../../../components/governance/views/overview-dispatch-bar.js?v=20261120a';

export function renderContent(ctx) {
  const el = document.getElementById('visitor-tab-content');
  if (!el) return null;
  const personId = currentUserId();
  // 失效会话不猜人（P1-11）：读口显式显示 —，不再回落到固定参与者 p5。
  if (!personId) {
    el.innerHTML = '<div class="card rounded-xl card-standard text-center"><p class="text-xs text-gray-500">—（登录态已失效，请重新登录）</p></div>';
    return null;
  }
  beginOverviewShell(el);
  return renderWorkOverview(el, { role: 'visitor', personId, accent: ctx.accent, prefix: 'visitor', title: '我的工作概况' });
}
