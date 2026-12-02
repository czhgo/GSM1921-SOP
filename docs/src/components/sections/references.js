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
/** 院级资料（党委自有内容）：登录后按 D-858 与本支部文件并集展示；写口仍只归党委。 */
import {
  _isCommitteeDoc, _subjectLabelOf, _iconSVG, _formatIcon, _formatSize, _extFromName, _esc, _readFileAsDataURL, _discussionLabel, _isInstitutionDoc, _fmtDateTime, _personName, _institutionStatusOf, _institutionBadge, _institutionTypeBadge, SITE_GROUPS, OFFICIAL_DOCS,
} from './references-helpers.js?v=20261120a';
import {
  openEditor, saveDocAction, openPublishModal, setInstitutionStatus, uploadFile, deleteDoc,
} from './references-doc-actions.js?v=20261120a';

export class ReferencesModule {
  static _searchTerm = '';
  static _branchDocs = [];
  static _currentUser = null;
  static _isCommissioner = false;
  /** 制度文本管理者（支书/副支书）：制度类条目发布/停用/上传新版仅其可操作 */
  static _isInstitutionManager = false;
  /** 「只看制度」过滤开关（默认全部） */
  static _onlyInstitution = false;
  /** 未登录时可见的党委公开资料（公共门厅匿名读口；不含支部名与成员字段） */
  static _publicDocs = [];
  static _publicDocsState = { loading: false, loaded: false, error: '' };

  static init() {
    ReferencesModule._onlyInstitution = false;
    ReferencesModule._bindSearch();
    ReferencesModule._bindBranchDocAdd();
    // 支部文件行内动作：宿主 #ref-branch-docs-list 常驻、行由引擎重绘 → 事件委托只挂一次
    ReferencesModule._bindBranchDocList();
    ReferencesModule._loadAuth();
    ReferencesModule._loadBranchDocs()
      .then(() => (ReferencesModule._currentUser ? null : ReferencesModule._loadPublicDocs()))
      .then(() => ReferencesModule.render());
  }

  static _loadAuth() {
    ReferencesModule._currentUser = AuthStore.getCurrentUser();
    ReferencesModule._isCommissioner = ReferencesModule._currentUser
      ? AuthStore.isCommissioner(ReferencesModule._currentUser.role)
      : false;
    ReferencesModule._isInstitutionManager = ReferencesModule._currentUser
      ? isInstitutionManager(ReferencesModule._currentUser.role)
      : false;
  }

  static async _loadBranchDocs() {
    try {
      // 支部隔离读侧收敛点（2026-09-10）：经 services/branch/branch-doc.js listDocs 读取——
      // 按当前归属支部过滤（支书/副支书/其它角色←本支部；党委/未登录无归属则不过滤）。
      // 勿再直读 adapter 的 branchDocs 全量（那会绕过隔离、跨支部可见）。
      ReferencesModule._branchDocs = await listDocs();
    } catch (e) {
      console.warn('[references] 支部文件加载失败：', e);
      ReferencesModule._branchDocs = [];
    }
  }

  /** 未登录公开资料：只走匿名公共门厅读口（服务端白名单投影，不含支部名 / 成员字段） */
  static async _loadPublicDocs() {
    const state = ReferencesModule._publicDocsState;
    if (state.loading) return;
    state.loading = true;
    state.error = '';
    ReferencesModule.render();
    try {
      const data = await loadPublicPortal({ limit: 20 });
      ReferencesModule._publicDocs = data.documents;
      state.loaded = true;
    } catch (e) {
      ReferencesModule._publicDocs = [];
      state.error = (e && e.message) ? e.message : '加载失败';
    } finally {
      state.loading = false;
      ReferencesModule.render();
    }
  }

  static _bindSearch() {
    const input = document.getElementById('ref-search-input');
    if (!input) return;
    input.addEventListener('input', () => {
      ReferencesModule._searchTerm = input.value.trim().toLowerCase();
      ReferencesModule.render();
    });
  }

  static _bindBranchDocAdd() {
    const btn = document.getElementById('ref-branch-doc-add-btn');
    if (btn) btn.addEventListener('click', () => openEditor(ReferencesModule, ));
  }

  static render() {
    ReferencesModule._renderSites();
    ReferencesModule._renderOfficialDocs();
    ReferencesModule._renderBranchDocs();
  }

  static _renderSites() {
    const grid = document.getElementById('ref-sites-grid');
    if (!grid) return;

    let sites = SITE_GROUPS;
    if (ReferencesModule._searchTerm) {
      const q = ReferencesModule._searchTerm;
      sites = sites.filter(s => s.title.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q));
    }

    // 站点卡片接统一检索引擎（人工维护的短列表：≤8 行 → 不渲染检索条、页数 ≤1 不出翻页控件，观感不变）。
    // 宿主原为网格容器（grid grid-cols-… gap-4）：引擎会在宿主内再包 .lf-root/.lf-list 两层，
    // 网格类须随行容器下移（否则卡片会挤在网格首列）→ 清宿主类、网格布局交 listClass 承载。
    grid.className = '';
    renderFilteredList(grid, {
      stateKey: 'references-sites',
      rows: sites,
      keyword: null, // 检索仍由页头「搜索资料」统一筛三列（引擎此处只需分页口径统一）
      facets: [],
      countUnit: '个',
      listClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4',
      emptyMessage: '未找到匹配的站点',
      rowHtml: (s) => `
      <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="ref-site-card">
        <div class="ref-site-icon">${_iconSVG(s.icon)}</div>
        <div class="ref-site-info">
          <span class="ref-site-title">${s.title}</span>
          <span class="ref-site-desc">${s.desc}</span>
        </div>
      </a>
    `,
    });
  }

  static _renderOfficialDocs() {
    const list = document.getElementById('ref-docs-list');
    const empty = document.getElementById('ref-docs-empty');
    const count = document.getElementById('ref-result-count');
    if (!list) return;

    let docs = OFFICIAL_DOCS;
    if (ReferencesModule._searchTerm) {
      const q = ReferencesModule._searchTerm;
      docs = docs.filter(d => d.title.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q));
    }

    if (count) count.textContent = `共 ${docs.length} 项`;

    if (docs.length === 0) {
      list.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    // 官方文件列表接统一检索引擎（人工维护的短列表：≤8 行 → 无检索条/翻页控件；空态与计数仍在引擎外）
    renderFilteredList(list, {
      stateKey: 'references-official-docs',
      rows: docs,
      keyword: null, // 检索仍由页头「搜索资料」统一筛（含 desc）
      facets: [],
      countUnit: '项',
      listClass: 'space-y-3',
      emptyMessage: '未找到匹配的资料',
      rowHtml: (d) => `
      <div class="ref-doc-item">
        <div class="ref-doc-left">
          <div class="ref-doc-info">
            <span class="ref-doc-title">${d.title}</span>
            <span class="ref-doc-meta">${d.desc}</span>
          </div>
        </div>
        <div class="ref-doc-right">
          <a class="ref-download-btn" href="${d.url}" target="_blank" rel="noopener noreferrer">查看官方原文</a>
        </div>
      </div>
    `,
    });
  }

  // ═══════════════ 支部文件列表（普通文件 + 制度文本，立项⑧）═══════════════

  static _renderBranchDocs() {
    const list = document.getElementById('ref-branch-docs-list');
    const empty = document.getElementById('ref-branch-docs-empty');
    const loginHint = document.getElementById('ref-branch-docs-login-hint');
    const addBtn = document.getElementById('ref-branch-doc-add-btn');
    if (!list) return;

    ReferencesModule._ensureBranchFilterToolbar();

    // 保持匿名可访：支部文件需登录后可见（支书 2026-08-18 裁决）；
    // 批次 539 R2：匿名不再只给登录提示——同一宿主展示党委公开资料（匿名门厅读口）＋ 下载入口，
    //   「去登录」降为附注（登录后才看得到所属支部文件）。
    if (!ReferencesModule._currentUser) {
      ReferencesModule._setBranchFilterVisible(false);
      if (addBtn) addBtn.classList.add('hidden');
      ReferencesModule._renderPublicDocs(list, empty, loginHint);
      return;
    }
    ReferencesModule._setBranchFilterVisible(true);
    ReferencesModule._syncFilterToggle();
    if (loginHint) loginHint.classList.add('hidden');
    if (addBtn) addBtn.classList.toggle('hidden', !ReferencesModule._isCommissioner);

    let docs = ReferencesModule._branchDocs.map((doc) => ({
      ...doc,
      status: doc.status || 'archived',
    }));
    if (!ReferencesModule._isCommissioner) {
      // 成员可见：**现行 / 已停用**的制度文本（全员可读）+ 已归档普通文件（现状不变）；
      // 会前草案（status=draft）维持现状仅支委可见；2026-09-21 批次 129：**制度草案 / 待党员大会表决**
      // 同属「尚未成为现行版」，与普通文件草案一样**仅支委层可见**（不让草案提前对全员公开）。
      // 院级资料按 D-858 对登录成员并集展示（服务端已按 publishScope 过滤，本层不再二次收紧）
      docs = docs.filter((doc) => _isCommitteeDoc(doc) || (_isInstitutionDoc(doc)
        && doc.status !== INSTITUTION_DRAFT && doc.status !== INSTITUTION_PENDING_PARTY_MEETING)
        || doc.status === 'archived');
    }
    if (ReferencesModule._onlyInstitution) {
      docs = docs.filter((doc) => _isInstitutionDoc(doc));
    }
    if (ReferencesModule._searchTerm) {
      const q = ReferencesModule._searchTerm;
      docs = docs.filter(d =>
        (d.title || '').toLowerCase().includes(q) ||
        (d.desc || '').toLowerCase().includes(q) ||
        (d.fileName || '').toLowerCase().includes(q) ||
        (d.bodyText || '').toLowerCase().includes(q)
      );
    }
    // 支部文件排序：updatedAt/uploadedAt 倒序（最新在前）
    docs = [...docs].sort((a, b) =>
      String(b.updatedAt || b.uploadedAt || '').localeCompare(String(a.updatedAt || a.uploadedAt || '')));

    if (docs.length === 0) {
      list.innerHTML = '';
      if (empty) {
        empty.innerHTML = emptyStateHtml({
          variant: 'inline',
          text: ReferencesModule._onlyInstitution
            ? (ReferencesModule._isInstitutionManager
              ? '暂无制度文本——可在「写入文件」中选择「制度文本」发布（支书/副支书）'
              : '暂无制度文本')
            : '暂无支部文件',
        });
        empty.classList.remove('hidden');
      }
      return;
    }
    if (empty) empty.classList.add('hidden');

    // 支部文件列表接统一检索引擎（keyword null + facets [] → 只出分页，检索仍由页头「搜索资料」统一筛；
    // 行 HTML 原样迁为 rowHtml；行内动作已由 _bindBranchDocList 委托在宿主上，不随引擎重绘失效）
    renderFilteredList(list, {
      stateKey: 'references-branch-docs',
      rows: docs,
      keyword: null,
      facets: [],
      countUnit: '条',
      listClass: 'space-y-3',
      emptyMessage: '暂无支部文件',
      rowHtml: (d) => (_isInstitutionDoc(d)
        ? ReferencesModule._renderInstitutionRow(d)
        : ReferencesModule._renderDocRow(d)),
    });
  }

  /**
   * 未登录公开资料渲染（批次 539 R2）。
   * 只消费匿名门厅投影（标题 / 摘要 / 格式 / 大小 / 下载），不出现支部名与成员字段；
   * 载荷、空态、失败态沿用本页既有形态（骨架 / emptyStateHtml / ref-doc-item 行）。
   */
  static _renderPublicDocs(list, empty, loginHint) {
    const state = ReferencesModule._publicDocsState;
    const loginAction = `<a href="${getBasePath()}login.html" class="btn-accent btn-party-solid inline-block px-3 py-1.5 rounded-lg text-xs font-medium text-white" style="text-decoration:none;">去登录</a>`;

    if (empty) empty.classList.add('hidden');
    if (loginHint) loginHint.classList.add('hidden');

    if (state.loading) {
      list.innerHTML = skeletonHtml(3, { variant: 'list', ariaText: '正在加载公开资料…' });
      return;
    }
    if (state.error) {
      list.innerHTML = emptyStateHtml({
        variant: 'panel',
        text: `公开资料加载失败：${state.error}`,
        actionHtml: '<button type="button" class="btn-outline btn-sm" data-public-docs-retry>重试</button>',
      });
      return;
    }

    let docs = ReferencesModule._publicDocs;
    const q = ReferencesModule._searchTerm;
    if (q) {
      docs = docs.filter((d) => [d.title, d.summary, d.fileName]
        .some((value) => String(value || '').toLowerCase().includes(q)));
    }

    if (!docs.length) {
      list.innerHTML = emptyStateHtml({
        variant: 'panel',
        text: q ? '未找到匹配的公开资料' : '暂无公开资料',
        actionHtml: q ? '' : loginAction,
      });
      return;
    }

    list.innerHTML = docs.map((d) => ReferencesModule._renderPublicDocRow(d)).join('');
    if (loginHint) {
      loginHint.innerHTML = emptyStateHtml({
        variant: 'panel',
        text: '以上为党委公开资料；登录后可查看所属支部文件',
        actionHtml: loginAction,
      });
      loginHint.classList.remove('hidden');
    }
  }

  /** 公开资料行：沿用本页 ref-doc-item 行型（不复用门厅样式），下载走匿名下载口 */
  static _renderPublicDocRow(d) {
    const title = d.title || d.fileName || '未命名资料';
    const fmt = String(d.format || _extFromName(d.fileName) || '').toLowerCase();
    const size = _formatSize(d.fileSize);
    const meta = [d.updatedAt ? String(d.updatedAt).slice(0, 10) : '', d.summary || '']
      .filter(Boolean).join(' · ');
    return `
      <div class="ref-doc-item">
        <div class="ref-doc-left">
          ${fmt ? _formatIcon(fmt) : ''}
          <div class="ref-doc-info">
            <span class="ref-doc-title">${_esc(title)}</span>
            ${meta ? `<span class="ref-doc-meta">${_esc(meta)}</span>` : ''}
          </div>
        </div>
        <div class="ref-doc-right">
          ${size ? `<span class="ref-doc-size">${size}</span>` : ''}
          <a class="ref-download-btn" href="${_esc(publicDocumentDownloadUrl(d.id))}" download="${_esc(d.fileName || title)}">${icon('download', { className: 'w-3.5 h-3.5' })}下载</a>
        </div>
      </div>
    `;
  }

  /** 普通文件行（维持现状模板：类型徽标 + 标题/元信息 + 下载 + 支委修改/删除） */
  static _renderDocRow(d) {
    const href = d.filePath ? withSelectedBranchScope(d.filePath) : (d.fileData || '#');
    const downloadable = href && href !== '#';
    const downloadAttr = downloadable ? `download="${_esc(d.fileName || d.title || '文件')}"` : '';
    const fileTarget = d.filePath ? 'target="_blank" rel="noopener noreferrer"' : '';
    const isCommittee = _isCommitteeDoc(d);
    const statusText = isCommittee
      ? `院级资料 · ${d.publishScope === 'public' ? '公开' : '登录可见'}`
      : (d.status === 'draft' ? '会前草案' : '已归档');
    // 院级资料的写口只归党委，支部侧不呈现修改 / 删除（点了也会被服务端拒绝）
    const actions = ReferencesModule._isCommissioner && !isCommittee ? `
      <button type="button" class="btn-outline ref-doc-action-btn" data-action="edit" data-id="${_esc(d.id)}">修改</button>
      <button type="button" class="btn-outline ref-doc-action-btn ref-doc-action-danger" data-action="delete" data-id="${_esc(d.id)}">删除</button>
    ` : '';
    return `
      <div class="ref-doc-item" data-id="${_esc(d.id)}">
        <div class="ref-doc-left">
          ${_formatIcon(d.format || _extFromName(d.fileName))}
          <div class="ref-doc-info">
            <span class="ref-doc-title">${_esc(d.title || d.fileName || '未命名文件')}</span>
            <!-- 2026-11-10 批次 541：meta 拆两行（状态 / 说明各占一行，12px），不再挤成一行截断 -->
            <span class="ref-doc-meta">${_esc(statusText)}${_discussionLabel(d)}</span>
            ${d.desc || d.fileName ? `<span class="ref-doc-meta">${_esc(d.desc || d.fileName || '')}</span>` : ''}
          </div>
        </div>
        <div class="ref-doc-right">
          ${_formatSize(d.fileSize) ? `<span class="ref-doc-size">${_formatSize(d.fileSize)}</span>` : ''}
          <a class="ref-download-btn" href="${href}" ${downloadAttr} ${fileTarget}>${icon('download', { className: 'w-3.5 h-3.5' })}下载</a>
          ${actions}
        </div>
      </div>
    `;
  }

  /** 制度文本行：制度徽标 + 状态（现行 / 草案 / 待党员大会表决 / 已退回 / 停用）+ 网页内读正文
   *  + 历史版本折叠 + 支书操作（草案：修改草案；现行：上传新版 / 停用；停用：重新启用）
   *  2026-09-21 批次 129（制度链）：草案态与「待党员大会表决」态由审议链推进，界面只呈现与放「修改草案」入口 */
  static _renderInstitutionRow(d) {
    const uid = String(d.id).replace(/[^\w-]/g, '_');
    const href = d.filePath ? withSelectedBranchScope(d.filePath) : (d.fileData || '#');
    const downloadable = href && href !== '#';
    const downloadAttr = downloadable ? `download="${_esc(d.fileName || '附件')}"` : '';
    const fileTarget = d.filePath ? 'target="_blank" rel="noopener noreferrer"' : '';
    const isCurrent = d.status === 'current';
    const isDraft = d.status === INSTITUTION_DRAFT;
    const versionNo = d.version || 1;
    const histCount = Array.isArray(d.versions) ? d.versions.length : 0;

    let actions = '';
    if (ReferencesModule._isInstitutionManager) {
      if (isDraft) {
        actions += `<button type="button" class="btn-outline ref-doc-action-btn" data-action="edit" data-id="${_esc(d.id)}">修改草案</button>`;
      } else if (isCurrent) {
        actions += `<button type="button" class="btn-outline ref-doc-action-btn" data-action="publish-version" data-id="${_esc(d.id)}">上传新版</button>`;
        actions += `<button type="button" class="btn-outline ref-doc-action-btn" data-action="disable" data-id="${_esc(d.id)}">停用</button>`;
      } else if (d.status === 'disabled') {
        actions += `<button type="button" class="btn-outline ref-doc-action-btn" data-action="enable" data-id="${_esc(d.id)}">重新启用</button>`;
      }
      // 「待党员大会表决」态不出操作：下一步在支部党员大会议程上（既有会议议程），本列表不另开入口
    }

    // 2026-11-10 批次 541：meta 拆两行——首行「状态 / 版本」，次行「领域 · 说明 · 更新时间 · 发布人」
    const metaTop = [];
    if (isCurrent) metaTop.push(`制度文本 · 现行版 v${versionNo}`);
    else if (isDraft) metaTop.push(d.reviewResult === 'rejected'
      ? `制度文本 · 草案 v${versionNo}（支委会审议未通过，已退回修改）`
      : `制度文本 · 草案 v${versionNo}（待支委会审议）`);
    else if (d.status === INSTITUTION_PENDING_PARTY_MEETING) metaTop.push(`制度文本 · v${versionNo}（支委会审议通过，待党员大会表决）`);
    else metaTop.push(`制度文本 · 已停用（最近版本 v${versionNo}）`);
    const metaSub = [];
    if (isDraft && d.reviewResult === 'rejected' && d.reviewNote) metaSub.push(`退回意见：${_esc(d.reviewNote)}`);
    // 制度内容（领域）→ 起草与监督主体（2026-10-05 批次 378 · 判据单一源 `work-map.js::INSTITUTION_DOMAINS`）
    const domLabel = d.domain && INSTITUTION_DOMAIN_LABELS[d.domain];
    metaSub.push(domLabel
      ? `制度内容领域：${domLabel} · 起草与监督：${_subjectLabelOf(institutionSubjectOfDomain(d.domain))}`
      : '制度内容领域未登记（未定起草与监督主体）');
    if (d.desc) metaSub.push(_esc(d.desc));
    const updTime = _fmtDateTime(d.updatedAt || d.uploadedAt);
    if (updTime) metaSub.push(`更新于 ${updTime}`);
    const pubName = _personName(d.versionBy || d.uploadedBy);
    if (pubName) metaSub.push(`${pubName} 发布`);

    const readPanel = ReferencesModule._renderInstitutionReadPanel(d);
    const histPanel = ReferencesModule._renderInstitutionHistoryPanel(d, isCurrent);

    return `
      <div class="ref-doc-item" data-id="${_esc(d.id)}" style="display:flex;flex-direction:column;align-items:stretch;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;">
          <div class="ref-doc-left">
            ${_institutionTypeBadge(d)}
            <div class="ref-doc-info">
              <span style="display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;">
                <span class="ref-doc-title">${_esc(d.title || '未命名制度')}</span>
                ${_institutionBadge(d)}
              </span>
              <span class="ref-doc-meta">${metaTop.join(' · ')}</span>
              <span class="ref-doc-meta">${metaSub.join(' · ')}</span>
            </div>
          </div>
          <div class="ref-doc-right">
            ${_formatSize(d.fileSize) ? `<span class="ref-doc-size">${_formatSize(d.fileSize)}</span>` : ''}
            ${downloadable
              ? `<a class="ref-download-btn" href="${href}" ${downloadAttr} ${fileTarget}>${icon('download', { className: 'w-3.5 h-3.5' })}下载附件</a>`
              : ''}
            ${actions}
          </div>
        </div>
        <div class="ref-doc-folds" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;">
          <details class="ref-doc-fold" id="ref-read-${uid}-fold">
            <summary class="ref-doc-action-btn">阅读正文</summary>
            <div id="ref-read-${uid}" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--neutral-100);">
              ${readPanel}
            </div>
          </details>
          ${histCount > 0 ? `<details class="ref-doc-fold" id="ref-hist-${uid}-fold">
            <summary class="ref-doc-action-btn">历史版本 (${histCount})</summary>
            <div id="ref-hist-${uid}" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--neutral-100);">${histPanel}</div>
          </details>` : ''}
        </div>
      </div>
    `;
  }

  /** 网页内读正文（renderDocBody 安全渲染；按状态给一句抬头，无正文时纯文本降级提示） */
  static _renderInstitutionReadPanel(d) {
    const bodyHtml = d.bodyText ? renderDocBody(d.bodyText) : '';
    const parts = [];
    const status = d.status;
    if (status === 'disabled') {
      parts.push('<p style="font-size:0.7rem;color:#B45309;margin:0 0 8px;">该制度当前已停用，以下为最近版本正文（仅供查阅）。</p>');
    } else if (status === INSTITUTION_DRAFT) {
      parts.push('<p style="font-size:0.7rem;color:#B45309;margin:0 0 8px;">以下为制度草案正文——<b>尚未经支委会审议</b>，不是现行版；审议通过后才成为现行版。</p>');
    } else if (status === INSTITUTION_PENDING_PARTY_MEETING) {
      parts.push('<p style="font-size:0.7rem;color:#1D4ED8;margin:0 0 8px;">支委会已审议通过并决定报送党员大会表决——<b>党员大会表决通过后才成为现行版</b>。</p>');
    }
    if (bodyHtml) {
      parts.push(`<div style="font-size:0.8125rem;line-height:1.8;color:var(--neutral-700);word-break:break-word;">${bodyHtml}</div>`);
    } else {
      parts.push('<p style="font-size:0.75rem;color:var(--neutral-500);margin:0;">本制度暂未录入网页正文，请查看附件（若有）或线下文本。</p>');
    }
    return parts.join('');
  }

  /** 历史版本折叠列表（版本号/时间/发布人/说明/可展开看正文；含现行版本身） */
  static _renderInstitutionHistoryPanel(d) {
    const versions = buildDocVersionsView(d); // 升序：v1 … vN（只读视图，含 by/at/note）
    const statusText = (v) => {
      if (v.status === 'superseded') return '历史归档';
      if (v.status === 'disabled') return '已停用';
      return '现行';
    };
    return versions.map((v) => {
      const isTop = v.version === (d.version || 1);
      const meta = [
        `<b style="color:var(--neutral-800);">v${v.version}</b>`,
        `<span style="color:${statusText(v) === '现行' ? '#047857' : 'var(--neutral-500)'};">${statusText(v)}</span>`,
        v.at ? _fmtDateTime(v.at) : '',
        v.by ? `${_personName(v.by)} 发布` : '',
        v.title && v.title !== d.title ? `《${_esc(v.title)}》` : '',
      ].filter(Boolean).join(' · ');
      const note = v.note ? `<div style="font-size:0.7rem;color:var(--neutral-500);margin-top:2px;">版本说明：${_esc(v.note)}</div>` : '';
      const bodyHtml = v.bodyText ? renderDocBody(v.bodyText) : '';
      const body = bodyHtml
        ? `<details style="margin-top:6px;"><summary style="cursor:pointer;font-size:0.7rem;color:var(--primary-700);">查看 v${v.version} 正文</summary>
            <div style="font-size:0.8125rem;line-height:1.8;color:var(--neutral-700);word-break:break-word;margin-top:6px;padding:8px;background:var(--neutral-50);border-radius:var(--radius-sm);">${bodyHtml}</div>
          </details>`
        : '';
      return `
        <div style="padding:8px 0;${isTop ? '' : 'border-bottom:1px solid var(--neutral-100);'}">
          <div style="font-size:0.72rem;color:var(--neutral-500);line-height:1.6;">${meta}</div>
          ${note}
          ${body}
        </div>`;
    }).join('');
  }

  /** 列表事件委托（2026-09-14 批次 37：宿主 #ref-branch-docs-list 常驻、行由统一检索引擎重绘 →
   *  委托只挂一次，见 init；覆盖普通文件修改/删除 + 制度（上传新版/停用/重新启用）+ 正文/历史面板切换） */
  static _bindBranchDocList() {
    const list = document.getElementById('ref-branch-docs-list');
    if (!list) return;
    list.addEventListener('click', (e) => {
      // 匿名公开资料失败重试（批次 539 R2）：列表由本函数重绘，故走宿主委托
      if (e.target.closest('[data-public-docs-retry]')) {
        ReferencesModule._loadPublicDocs();
        return;
      }
      const btn = e.target.closest('.ref-doc-action-btn');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === 'edit') openEditor(ReferencesModule, id);
      else if (action === 'delete') deleteDoc(ReferencesModule, id);
      else if (action === 'publish-version') openPublishModal(ReferencesModule, id);
      else if (action === 'disable') setInstitutionStatus(ReferencesModule, id, 'disabled');
      else if (action === 'enable') setInstitutionStatus(ReferencesModule, id, 'current');
      else if (btn.dataset.togglePanel) {
        // 2026-10-25 Task 3：阅读正文 / 历史版本已改原生 details，此分支保留为兼容旧标记（当前无调用点）
        const panel = document.getElementById(btn.dataset.togglePanel);
        if (!panel) return;
        const closed = panel.classList.toggle('hidden');
        btn.textContent = closed ? btn.dataset.labelClose : btn.dataset.labelOpen;
      }
    });
  }

  /** 「只看制度」过滤工具栏（惰性建一次；仅登录后显示） */
  static _ensureBranchFilterToolbar() {
    const list = document.getElementById('ref-branch-docs-list');
    if (!list || document.getElementById('ref-branch-doc-filter')) return;
    const bar = document.createElement('div');
    bar.id = 'ref-branch-doc-filter';
    bar.style.cssText = 'display:none;align-items:center;justify-content:space-between;margin-bottom:10px;';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ref-filter-institution';
    btn.className = 'ref-doc-action-btn';
    btn.textContent = '只看制度';
    btn.title = '筛选支部文件中的制度文本';
    btn.addEventListener('click', () => {
      ReferencesModule._onlyInstitution = !ReferencesModule._onlyInstitution;
      ReferencesModule._syncFilterToggle();
      ReferencesModule.render();
    });
    bar.appendChild(btn);
    list.insertAdjacentElement('beforebegin', bar);
  }

  static _setBranchFilterVisible(show) {
    const bar = document.getElementById('ref-branch-doc-filter');
    if (bar) bar.style.display = show ? 'flex' : 'none';
  }

  static _syncFilterToggle() {
    const btn = document.getElementById('ref-filter-institution');
    if (!btn) return;
    const on = ReferencesModule._onlyInstitution;
    btn.style.background = on ? 'var(--primary-50)' : '';
    btn.style.color = on ? 'var(--primary-700)' : '';
    btn.style.borderColor = on ? 'var(--primary-300)' : '';
  }

}
