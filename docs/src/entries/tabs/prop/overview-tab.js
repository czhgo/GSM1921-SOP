// role: [工程师]+[AI]
// 宣传委员工作台 Tab：工作概况（T-279 M3 拆分）
// 2026-12-05 批次 702/703：版式＝结论带 + 任务流＋信息流 + 条线表 + 已处理；页内保留活动日历折叠卡。
// U3（2026-09-07）：先 beginOverviewShell 骨架/槽位占位 → 原地渲染概况（不推挤正文）。

import { renderWorkOverview } from '../../../components/governance/views/work-overview.js?v=20261120a';
import { currentUserId } from '../../../services/core/auth.js?v=20261120a';
import { beginOverviewShell } from '../../../components/governance/views/overview-dispatch-bar.js?v=20261120a';
import { calendarCardShouldOpen, renderCalendarCard } from '../shared/activity-calendar-tab.js?v=20261120a';

export async function renderContent(ctx) {
  const el = document.getElementById('prop-tab-content');
  if (!el) return null;
  const personId = currentUserId();
  // 失效会话不猜人（P1-11）：读口显式显示 —，不再回落到固定宣传委员 p12。
  if (!personId) {
    el.innerHTML = '<div class="card rounded-xl card-standard text-center"><p class="text-xs text-gray-500">—（登录态已失效，请重新登录）</p></div>';
    return null;
  }
  beginOverviewShell(el);
  const done = await renderWorkOverview(el, {
    role: 'prop-commissioner',
    personId,
    accent: ctx.accent,
    prefix: 'prop',
    title: '工作概况',
    // 2026-10-25 IA 62→45：活动日历页签降为本页折叠卡（共享只读日历，单一源不复制）。
    extraSections: [{
      html: '<div id="ov-calendar-card-host"></div>',
      mount: (host) => renderCalendarCard(host.querySelector('#ov-calendar-card-host'), undefined, {
        open: calendarCardShouldOpen(ctx?.navTarget),
      }),
    }],
  });
  return done;
}
