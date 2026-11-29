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
export function renderContent(ctx) {
  const container = document.getElementById('prop-tab-content');
  if (!container) return;

  const pendingArchives = getArchiveGapActivities().filter(isActivityArchived);
  // B4（2026-09-12）：宣传概况「待归档活动 N 个」判据 = 已结束未归档活动 → 归档页同判据列明细并可直接归档；2026-10-18 繁专项 Task 15：活动归档判据统一走 isActivityArchived（不再用活动状态判断已归档）。
  const endedUnarchived = getEndedUnarchivedActivities().filter(a => !isActivityArchived(a));
  // 2026-11-01 批次 525（Task 5 · 页签收敛 ≤4）：本页原 8 个顶层块（周报折叠 / 上传材料动作条 /
  //   待归档活动 / 宣传初稿 / 归档缺口 / 已归档展示折叠 / 归档模板折叠，加页头）。收敛为四块：
  //   ① 归档待办（三张动作面合卡分段；「上传材料」并入卡头）
  //   ② 归档记录（唯一筛选条）
  //   ③ 回看（活动风采 ＋ 照片墙）
  //   ④ 低频查阅（周期归档报送 ＋ 归档模板与材料标准，两个折叠项）。
  const archivedRecordCount = _loadArchiveRecords().length;
  const publicityDrafts = listPublicityDrafts();
  // 2026-10-24 批次 508：三段动作面全空时在主体位置给空态说明（去向：已归档记录在下方折叠区）；
  //   「上传材料」恒在卡头可见（不藏入口，空态也能直接补材料）。
  const actionFacesEmpty = endedUnarchived.length === 0 && publicityDrafts.length === 0 && pendingArchives.length === 0;
  container.innerHTML = `
    ${renderTabHeader({ title: '档案归档', description: '待归档活动、宣传初稿与待补材料；归档后即可回看。' })}
    ${_renderTodoCard({ endedUnarchived, publicityDrafts, pendingArchives, actionFacesEmpty })}
    ${_renderRecordsFold(archivedRecordCount)}
    ${_renderReviewCard(ctx)}
    ${_renderLowFreqCard()}
  `;

  // 周报（归档特例）折叠区：懒挂 `weekly-tab.js`（实现单一源，本页只提供宿主容器）
  // 2026-10-25 Task 3：原生 details——展开态在 `open` 属性上，不再用 `_weeklyOpen` + `.hidden`。
  const wDetails = container.querySelector('#archive-weekly');
  const wHost = container.querySelector('#archive-weekly-host');
  if (wDetails && wHost) {
    bindDisclosures(container);
    const mountWeekly = () => {
      if (!wHost.dataset.weeklyMounted) _mountWeekly(wHost, ctx);
    };
    if (wDetails.open) mountWeekly();
    wDetails.addEventListener('toggle', () => {
      if (wDetails.open) mountWeekly();
    });
  }

  // 活动风采收录列表（**分页仍走统一检索引擎**：本页只留「归档记录」一条检索条 ⇒ 此处不传
  //   keyword / facets，引擎按「只要分页」模式隐藏检索条，行数达门槛仍分页——见 `page-sweep` P11；
  //  写口单一源 = services/activity/activity.js::setGalleryFeatured）
  const gHost = container.querySelector('#prop-gallery-list');
  if (gHost) {
    renderFilteredList(gHost, {
      stateKey: 'prop-gallery-candidates',
      rows: listGalleryCandidates(),
      countUnit: '个',
      listClass: 'space-y-2',
      emptyMessage: '无可收录的活动',
      // 排序权重（2026-09-30 批次 298）：置顶 ＞ 已收录；组内按活动日期倒序
      sort: (a, b) => ((isGalleryPinned(b) ? 1 : 0) - (isGalleryPinned(a) ? 1 : 0))
        || ((isGalleryFeatured(b) ? 1 : 0) - (isGalleryFeatured(a) ? 1 : 0))
        || String(b.date || '').localeCompare(String(a.date || '')),
      rowHtml: _galleryRowHtml,
    });
    // 置顶 / 收录 撤下（容器委托；列表重绘后仍有效）
    gHost.addEventListener('click', (e) => {
      const me = AuthStore.getCurrentUser() || {};
      const pinBtn = e.target.closest('.gallery-pin-btn');
      if (pinBtn) {
        const res = setGalleryPinned({ activityId: pinBtn.dataset.activityId, on: pinBtn.dataset.on !== 'true', by: me.personId, role: me.role });
        if (!res.ok) { showToast('error', res.reason || '操作失败'); return; }
        showToast('success', pinBtn.dataset.on === 'true' ? '已取消置顶' : '已置顶（首页排在最前）');
        renderContent(ctx);
        return;
      }
      const btn = e.target.closest('.gallery-feature-btn');
      if (!btn) return;
      const res = setGalleryFeatured({ activityId: btn.dataset.activityId, on: btn.dataset.on !== 'true', by: me.personId, role: me.role });
      if (!res.ok) { showToast('error', res.reason || '操作失败'); return; }
      showToast('success', btn.dataset.on === 'true' ? '已从活动风采撤下' : '已收录到活动风采');
      renderContent(ctx);
    });
  }

  // 归档记录列表：统一检索引擎（关键词 活动名/材料名 + 分面 类别/状态；≤8 行自动不渲染检索条）
  renderFilteredList(container.querySelector('#archive-list'), {
    stateKey: 'prop-archive-records',
    rows: _loadArchiveRecords(),
    keyword: { keys: ['activityName', 'fileName'], placeholder: '搜索活动名称 / 材料名…' },
    facets: [
      { key: 'category', label: '类别' },
      { key: 'status', label: '状态', format: (v) => ARCHIVE_STATUS_LABEL[v] || v },
    ],
    countUnit: '条',
    listClass: 'space-y-2',
    emptyMessage: '无匹配的归档记录',
    sort: (a, b) => String(b.archiveDate || '').localeCompare(String(a.archiveDate || '')),
    rowHtml: _archiveRowHtml,
  });

  // 归档推进按钮（B3 2026-09-12）：改用列表容器事件委托（见下方 #archive-list 委托）——
  // 旧实现按渲染时一次性 querySelectorAll 绑定，筛选/搜索重写 #archive-list 后新按钮无监听 → 点击全失效。

  // B4：待归档活动区只读（2026-10-21 批次 498 支书裁定）——
  //   「归档活动」是活动生命周期动作，归支书 / 本场组织者在活动详情办理；宣传台只归档材料。
  //   此处保留只读清单（哪些活动材料仍未归档）作为提示，不给第二个写口。
  // 待归档活动：分页仍走统一检索引擎（批次 47-H / Q-23-40）——不传 keyword / facets ⇒ 不出检索条
  //   （本页只留「归档记录」一条），行数达门槛仍分页；空段由 _renderTodoPanel 给空态说明。
  const endedHost = container.querySelector('#archive-ended-list');
  if (endedHost) {
    renderFilteredList(endedHost, {
      stateKey: 'archive-ended-unarchived',
      rows: endedUnarchived,
      countUnit: '个',
      listClass: 'space-y-2',
      emptyMessage: '无待归档活动',
      rowHtml: _endedUnarchivedCardHtml,
    });
  }

  // 归档待办分段（待归档 / 初稿 / 缺口）：切段重绘本页（分段态随模块自持）
  container.querySelectorAll('.archive-seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.seg === getTodoSegment()) return;
      setTodoSegment(btn.dataset.seg);
      renderContent(ctx);
    });
  });

  // ── SOP-B-38 宣传初稿审核位（2026-09-19 批次 94）：定稿 / 退回修改 ──
  // 状态位与写口单一源 = services/activity/activity.js::setPublicityDraftStatus（勿在此另写状态名）。
  container.querySelector('#prop-publicity-draft-list')?.addEventListener('click', (e) => {
    const finalizeBtn = e.target.closest('.pdraft-finalize');
    const returnBtn = e.target.closest('.pdraft-return');
    if (!finalizeBtn && !returnBtn) return;
    e.preventDefault();
    e.stopPropagation();
    const btn = finalizeBtn || returnBtn;
    const activityId = btn.dataset.activityId;
    const index = parseInt(btn.dataset.idx);
    const actorId = AuthStore.getCurrentUser()?.personId;
    let res;
    if (finalizeBtn) {
      res = setPublicityDraftStatus({ activityId, index, status: PUBLICITY_DRAFT_STATUS.FINALIZED, actorId });
      if (res.ok) showToast('success', '已定稿——该宣传成稿可走归档（材料标准检查清单照既有流程）');
    } else {
      const note = window.prompt('退回说明（可留空）——将随留痕显示给撰写人：', '') || '';
      res = setPublicityDraftStatus({ activityId, index, status: PUBLICITY_DRAFT_STATUS.DRAFT, actorId, note });
      if (res.ok) showToast('success', '已退回修改（回到初稿状态）');
    }
    if (!res.ok) { showToast('error', `操作失败：${res.reason}`); return; }
    renderContent(ctx);
  });

  // 模板下载按钮（T-304 A 档：假提示 → 真实文件下载）
  container.querySelectorAll('.archive-tpl-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tpl = ARCHIVE_TEMPLATES.find(t => t.name === btn.dataset.tplName);
      if (!tpl) return;
      _downloadTemplate(tpl);
    });
  });

  // 已归档材料下载（T-304 A 档：mock base64 直下 / server 带鉴权拉取；事件委托防搜索重渲染失效）
  container.querySelector('#archive-list')?.addEventListener('click', async (e) => {
    // B3（2026-09-12）：归档推进按钮同走容器委托——筛选/搜索重写列表后仍可弹出材料确认浮窗
    const advanceBtn = e.target.closest('.archive-advance-btn');
    if (advanceBtn) {
      e.stopPropagation();
      const record = _loadArchiveRecords().find(r => r.id === advanceBtn.dataset.recordId);
      if (!record || record.status === 'archived') return;
      _showArchiveAdvancePopover(record, advanceBtn, ctx);
      return;
    }
    // C④ 2026-09-10 裁定：行内可选外发按钮（上传不再强制弹窗，点击此处才唤起外发确认）
    const dispatchBtn = e.target.closest('.archive-dispatch-btn');
    if (dispatchBtn) {
      const record = _loadArchiveRecords().find(r => r.id === dispatchBtn.dataset.recordId);
      if (!record) return;
      _promptExternalDispatch(record.activityId, record.activityName, ctx, () => renderContent(ctx));
      return;
    }
    // 批次 352b（`D-746`）：外发记录「作废（软）」——支委直接作废 / 其余人报支委会（单一源弹窗）
    const dispatchVoidBtn = e.target.closest('.archive-dispatch-void-btn');
    if (dispatchVoidBtn) {
      const rec = loadExternalDispatches().find(d => d.id === dispatchVoidBtn.dataset.edId);
      if (!rec) return;
      openVoidModal({
        resource: 'externalDispatches', id: rec.id, label: '外发记录',
        subject: rec.refLabel || rec.id,
        onDone: () => renderContent(ctx),
      });
      return;
    }
    // 2026-09-22 批次 145（支书裁定二）：党建平台上报留痕——与「标记已发送」并列的第二枚（只留痕、不对接）
    const platformBtn = e.target.closest('.archive-platform-btn');
    if (platformBtn) {
      const record = _loadArchiveRecords().find(r => r.id === platformBtn.dataset.recordId);
      if (!record) return;
      _markPlatformReported(record);
      showToast('success', '已留痕：该活动材料标记为已上报北京大学智慧党建平台');
      renderContent(ctx);
      return;
    }
    const dlBtn = e.target.closest('.archive-file-dl-btn');
    if (dlBtn) {
      const record = _loadArchiveRecords().find(r => r.id === dlBtn.dataset.recordId);
      if (!record || !record.fileName) return;
      dlBtn.disabled = true;
      const ok = await _downloadArchiveFile(record);
      dlBtn.disabled = false;
      if (ok) showToast('success', `「${record.fileName}」已下载`);
      else showToast('error', `「${record.fileName}」下载失败`);
      return;
    }
    // D 档文件闭环：材料删除（mock 删本地记录；server 连物理文件一起删）
    const delBtn = e.target.closest('.archive-file-del-btn');
    if (delBtn) {
      const record = _loadArchiveRecords().find(r => r.id === delBtn.dataset.recordId);
      if (!record || !record.fileName) return;
      if (!await confirmDanger({ id: 'archive-file-delete', title: `删除材料「${record.fileName}」`, bodyHtml: `<p class="text-sm text-gray-700">从档案归档中删除这条材料。<br>影响：本活动的材料清单少一条${record.filePath ? '，服务器上的物理文件一并删除' : ''}；活动与归档记录本身不变。<br><b>不可恢复</b>。</p>`, confirmLabel: '删除' })) return;
      await _deleteArchiveFile(record);
      showToast('success', `材料「${record.fileName}」已删除`);
      renderContent(ctx);
    }
  });

  // 照片墙（批次 120 · 支书 2026-09-20 定案「建，并入档案归档」）：
  //   上传 → 上传接口拿 URL（不用记录内 base64）；标注 → imageRecords 写口；按拍摄日期分组展示。
  //   展开 / 标注按钮走 #photo-wall-groups 容器委托（分组由本页重渲染重建，防「点了没反应」，见批次 119）。
  container.querySelector('#photo-upload-btn')?.addEventListener('click', () => _showPhotoUploadModal(ctx));
  const photoHost = container.querySelector('#photo-wall-groups');
  if (photoHost) {
    photoHost.addEventListener('click', (e) => {
      const moreBtn = e.target.closest('.pw-more-btn');
      if (moreBtn) {
        e.stopPropagation();
        _photoGroupExpanded.add(moreBtn.dataset.photoDate);
        renderContent(ctx);
        return;
      }
      const annoBtn = e.target.closest('.pw-annotate-btn');
      if (annoBtn) {
        e.stopPropagation();
        const rec = _loadImageRecords().find(r => r.id === annoBtn.dataset.photoId);
        if (rec) _showPhotoAnnotateModal(rec, ctx);
        return;
      }
      // 批次 352（`D-746`）：照片「作废（软）」——支委直接作废 / 其余人报支委会（单一源弹窗）
      const voidBtn = e.target.closest('.pw-void-btn');
      if (voidBtn) {
        e.stopPropagation();
        const rec = _loadImageRecords().find(r => r.id === voidBtn.dataset.photoId);
        if (rec) {
          openVoidModal({
            resource: 'imageRecords', id: rec.id, label: '照片',
            subject: rec.title || rec.fileName || '未命名照片',
            onDone: () => renderContent(ctx),
          });
        }
      }
    });
    _hydratePhotoThumbs(photoHost);
  }

  // 上传材料按钮（attachments 双模式：mock base64 / server multipart）
  // 2026-11-15 T8：卡头 `#archive-upload-btn` 与空态「上传材料」共用同一写口（同一次 _showArchiveUploadModal）
  container.querySelectorAll('#archive-upload-btn, [data-archive-upload-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      _showArchiveUploadModal(ctx);
    });
  });

  // 材料页深链（2026-10-20）：本场活动的归档行 / 待归档卡滚到视野。
  // 2026-10-24 批次 508：归档行在「已归档展示」折叠区内——折叠时无法布局，定位必然落空。
  //   ⇒ 先把折叠区展开，再定位；定位函数返回 false（找不到该活动 / 仍不可见）时给明确提示，
  //   不再「滚了但页面没动」的静默失败。
  if (ctx?.focusActivityId) {
    const fold = document.getElementById('archive-display-fold');
    if (fold) fold.open = true;
    if (!focusActivityAnchor(container, ctx.focusActivityId)) {
      showToast('info', '未找到该活动的归档行（可能尚未归档或材料未上传）');
    }
  }
}

/** 活动风采「收录」管理（2026-09-29 批次 294 · 支书裁：「活动是否上传到活动风采」＝宣传委员之权）。
 *  收录 / 撤下写主源 `galleryFeatured`；候选与判据单一源 = services/activity/activity.js
 *  （`listGalleryCandidates` / `isGalleryFeatured` / `setGalleryFeatured`）——本页不另写判据。 */

// ── S4 批次 669：拆分模块的消费面（导入面不变，页面装配仍只 import 本件）──
import { _loadArchiveRecords, ARCHIVE_STATUS_LABEL, ARCHIVE_TEMPLATES, getTodoSegment, setTodoSegment, setArchiveRefresh } from './archive-tab-core.js?v=20261120a';
import { _mountWeekly, _galleryRowHtml, _archiveRowHtml, _endedUnarchivedCardHtml, _markPlatformReported, _renderTodoCard, _renderTodoPanel, _renderRecordsFold, _renderReviewCard, _renderLowFreqCard } from './archive-tab-render.js?v=20261120a';
import { _downloadTemplate, _showArchiveAdvancePopover, _promptExternalDispatch, _downloadArchiveFile, _deleteArchiveFile, _showArchiveUploadModal } from './archive-tab-act.js?v=20261120a';
import { _showPhotoUploadModal, _photoGroupExpanded, _loadImageRecords, _showPhotoAnnotateModal, _hydratePhotoThumbs } from './archive-tab-photo.js?v=20261120a';

setArchiveRefresh(renderContent);
