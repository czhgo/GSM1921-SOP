// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  person-picker.js — 通用人员选择组件
//  功能：点击触发按钮弹出选择面板，支持搜索/筛选/单选/多选
//  数据源：从 ../mock/people.js 导入 PEOPLE
//  用途：赋权管理、考察记录、专班成员选择等所有涉及写入人名的场景
//  样式：提取至 person-picker.css，主题色通过 CSS 变量 --pp-* 注入
// ════════════════════════════════════════════════════════════════

import { liveMembers, PersonStore } from '../../../services/member/person.js?v=20261120a';
// 数据域接线收口（2026-09-03）：支部成员名单经 services/member/person.js 获取（原直连 mock PEOPLE）
// 实时视图（非快照）：成员增删即时可见——见 services/member/person.js liveMembers 说明
const PEOPLE = liveMembers();
import { getPersonById } from '../../../services/member/person.js?v=20261120a';
// 党小组清单单一源（活组按 seq 升序；2026-09-14 批次 29 收敛——见文件头「党小组清单」说明）
import { groupOptions } from '../../../services/member/party-group.js?v=20261120a';
import { icon } from '../../../core/base/icons.js?v=20261120a';
import { ROLE_LABELS, ACCENT_COLORS } from '../../../core/domain/constants.js?v=20261120a';

import { emptyStateHtml } from '../../ui/empty-state.js?v=20261120a';
// ── 辅助：强调色 + 透明度 → CSS 颜色 ──────────────────────────
// 2026-11-04 批次 534（Task 5.4）：渲染层彩色 rgba 清零，改用 color-mix（与 rgba 同值，纯 CSS 计算）。
function hexToAlpha(color, alpha) {
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
}

// ── 辅助：简易加深 hex（每通道减 30） ──────────────────────────
function darkenHex(hex) {
  return '#' + [1, 3, 5].map(i =>
    Math.max(0, parseInt(hex.slice(i, i + 2), 16) - 30).toString(16).padStart(2, '0')
  ).join('');
}

// ── 辅助：HTML 属性转义（禁用项 title/标签可含用户备注） ───────
function _escAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ── 党小组清单：**不再在模块加载期派生**（2026-09-14 批次 29 硬编码审查评议·全局彻查）──
// 原状：`const PARTY_GROUPS = [...new Set(PEOPLE.map(p => p.partyGroup))]` ——
//   ① 展开 liveMembers() 的 Proxy 会把**实时视图物化成加载期快照**（与 2026-09-13 揪出的
//      「const PEOPLE = PersonStore.getMembers()」同属一类病灶：此后增删/改名永久陈旧）；
//   ② 组清单的真正单一源是党小组一等实体（services/member/party-group.js::groupOptions()，活组按 seq 升序）。
// 现改为每次开面板现取 groupOptions()：支书台「新增 / 改名 / 解散党小组」即时反映，
//   且无成员的活组也能出现在筛选项里（原派生法会漏掉它）。

// ── 发展阶段标签映射 ───────────────────────────────────────────
const STAGE_LABELS = {
  '正式党员': '正式',
  '预备党员': '预备',
  '发展对象': '发展',
  '积极分子': '积极',
};

// ── 发展阶段 → 固定语义 tone（不随主题）──
const STAGE_TONE = {
  '正式党员': 'danger',
  '预备党员': 'info',
  '发展对象': 'warning',
  '积极分子': 'success',
};

// ════════════════════════════════════════════════════════════════
//  PersonPicker 类
// ════════════════════════════════════════════════════════════════

export class PersonPicker {
  /**
   * @param {Object} options
   * @param {'single'|'multi'}  options.mode       - 选择模式：单选/多选
   * @param {string}            options.placeholder - 触发按钮占位文字
   * @param {Function}          [options.filter]    - 人员筛选函数 (person) => boolean
   * @param {Function}          [options.onSelect]  - 选中回调 (personIds: string[]) => void
   * @param {string[]}          [options.initialIds]- 初始选中的人员 ID 列表
   * @param {string}            [options.accentColor] - 主题色 hex，默认 '#CE1126'
   * @param {string[]}          [options.disabledIds] - 禁用（可见但不可勾选）的人员 ID 列表
   *   （支书 2026-09-06 ①批：滞留者「可见但不可选」——灰态 + aria-disabled + title 备注，
   *    不再依赖 filter 把滞留者整体剔除；批量全选只选可用项）
   * @param {Function}          [options.disabledLabel] - (person)=>string 禁用项短标签（如「滞留」）
   * @param {Function}          [options.disabledTitle] - (person)=>string 禁用项悬浮备注（默认「该人员当前不可选」）
   */
  constructor(options = {}) {
    this._mode = options.mode || 'single';
    this._placeholder = options.placeholder || '选择人员';
    this._filter = options.filter || null;
    this._onSelect = options.onSelect || null;
    this._disabled = new Set(options.disabledIds || []);
    this._disabledLabel = options.disabledLabel || null;
    this._disabledTitle = options.disabledTitle || null;
    this._selected = new Set((options.initialIds || []).filter(id => !this._disabled.has(id)));
    this._searchQuery = '';
    this._activeGroup = '全部';
    this._panelOpen = false;
    this._accent = options.accentColor || '#CE1126';
    // 2026-09-01 支书裁决：参与人/待讨论名单支持「按阶段批量选择」（正式党员/预备党员/发展对象/积极分子）
    this._stageBatch = options.stageBatch || false;

    // 预计算主题色 CSS 变量（注入到 wrapper 上，供 person-picker.css 使用）
    this._cssVars = {
      '--pp-accent': this._accent,
      '--pp-accent-06': hexToAlpha(this._accent, 0.06),
      '--pp-accent-10': hexToAlpha(this._accent, 0.10),
      '--pp-accent-12': hexToAlpha(this._accent, 0.12),
      '--pp-accent-20': hexToAlpha(this._accent, 0.20),
      '--pp-accent-25': hexToAlpha(this._accent, 0.25),
      '--pp-accent-darker': darkenHex(this._accent),
    };

    // DOM 引用
    this._container = null;
    this._triggerBtn = null;
    this._panelEl = null;
    this._overlayEl = null;

    // 过滤后的人员列表（缓存）
    this._filteredPeople = this._applyFilter(PEOPLE);

    // 可达性状态（Task 5）：打开前的焦点 / body overflow 原值 / 重定位监听
    this._lastFocused = null;
    this._prevBodyOverflow = null;

    // 事件监听器引用（用于清理）
    this._boundDocClick = null;
    this._boundKeydown = null;
    this._boundReposition = null;
  }

  // ── 辅助：在元素上注入主题色 CSS 变量 ──────────────────────────
  _applyCssVars(el) {
    Object.entries(this._cssVars).forEach(([key, value]) => {
      el.style.setProperty(key, value);
    });
  }

  // ── 过滤逻辑 ────────────────────────────────────────────────

  _applyFilter(people) {
    return this._filter ? people.filter(this._filter) : [...people];
  }

  /**
   * 2026-10-26 批次 513：按当前来源（活动/专班工作组）收窄可选人员。
   * 考察记录的对象必须是父工作组成员（服务端已硬校验）；前端不再让人选到必被拒的人。
   * @param {Function|null} filter - (person) => boolean；null = 恢复全量
   * @param {{clear?: boolean}} [opts] - clear=true 时清空已选并回调
   */
  setFilter(filter, { clear = false } = {}) {
    this._filter = filter || null;
    this._filteredPeople = this._applyFilter(PEOPLE);
    if (clear) {
      this._selected.clear();
      this._onSelect?.([]);
    } else {
      const visible = new Set(this._filteredPeople.map((p) => p.id));
      for (const id of [...this._selected]) if (!visible.has(id)) this._selected.delete(id);
    }
    this._renderTrigger();
    this._renderList();
  }

  _getVisiblePeople() {
    let list = this._filteredPeople;
    // 党小组筛选
    if (this._activeGroup !== '全部') {
      list = list.filter(p => p.partyGroup === this._activeGroup);
    }
    // 搜索
    if (this._searchQuery) {
      const q = this._searchQuery.toLowerCase();
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.studentId.toLowerCase().includes(q)
      );
    }
    return list;
  }

  // ── 渲染入口 ────────────────────────────────────────────────

  /**
   * 将组件渲染到指定容器
   * @param {HTMLElement} container - 容器元素
   */
  render(container) {
    if (!container) return;
    this._container = container;
    this._renderTrigger();
  }

  // ── 触发按钮 ────────────────────────────────────────────────

  _renderTrigger() {
    if (!this._container) return;

    const selectedNames = this._getSelectedNames();
    const hasSelection = this._selected.size > 0;

    const wrapper = document.createElement('div');
    wrapper.className = 'person-picker-wrapper';
    this._applyCssVars(wrapper);

    // 触发按钮
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'person-picker-trigger ';
    btn.setAttribute('aria-expanded', 'false');
    // SD-316 同族：aria-expanded 必须与 aria-controls 成对（面板 id 每实例唯一，同页可挂多个选人器）。
    if (!this._panelId) this._panelId = `pp-panel-${Math.random().toString(36).slice(2, 8)}`;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-controls', this._panelId);

    if (hasSelection) {
      if (this._mode === 'multi') {
        btn.innerHTML = `
          <span class="person-picker-trigger-name">${selectedNames}</span>
          <span class="person-picker-trigger-badge">${this._selected.size}</span>
        `;
      } else {
        btn.innerHTML = `<span class="person-picker-trigger-name">${selectedNames}</span>`;
      }
    } else {
      btn.innerHTML = `<span class="person-picker-trigger-placeholder text-gray-500">${this._placeholder}</span>`;
    }

    // 下拉箭头
    const arrow = document.createElement('span');
    arrow.className = 'person-picker-arrow';
    arrow.innerHTML = icon('chevronDown', { className: 'w-3.5 h-3.5', extra: ' aria-hidden="true"' });
    btn.appendChild(arrow);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._togglePanel();
    });

    this._triggerBtn = btn;
    wrapper.appendChild(btn);
    this._container.innerHTML = '';
    this._container.appendChild(wrapper);
  }

  // ── 面板开关 ────────────────────────────────────────────────

  _togglePanel() {
    if (this._panelOpen) {
      this._closePanel();
    } else {
      this._openPanel();
    }
  }

  _openPanel() {
    if (this._panelOpen) return;
    this._panelOpen = true;

    // 记录打开前的焦点（通常是触发按钮），关闭时回焦
    this._lastFocused = document.activeElement;
    // 打开时锁 body 滚动，保留原值以便关闭时恢复
    this._prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    this._triggerBtn?.setAttribute('aria-expanded', 'true');

    if (this._triggerBtn) {
      this._triggerBtn.classList.add('open');
      const arrow = this._triggerBtn.querySelector('.person-picker-arrow');
      if (arrow) arrow.classList.add('open');
    }

    this._createPanel();
    this._bindGlobalEvents();
  }

  _closePanel() {
    if (!this._panelOpen) return;
    // 闭环修复（2026-09-14 批次 32）：多选关闭面板 = 用户认为「选完了」，把当前选中集再回调一次，
    //   覆盖不经过 item 点选的变更路径（「按阶段批量」chips）；单选在该路径已回调，不重复。
    if (this._mode === 'multi') this._fireOnSelect();
    this._panelOpen = false;
    this._triggerBtn?.setAttribute('aria-expanded', 'false');

    // 恢复触发按钮样式
    if (this._triggerBtn) {
      this._triggerBtn.classList.remove('open');
      const arrow = this._triggerBtn.querySelector('.person-picker-arrow');
      if (arrow) arrow.classList.remove('open');
    }

    // 移除遮罩与面板（二者现为 body 同级节点，需分别移除）
    if (this._overlayEl) {
      this._overlayEl.remove();
      this._overlayEl = null;
    }
    if (this._panelEl) {
      this._panelEl.remove();
    }
    this._panelEl = null;

    // 解绑全局事件
    this._unbindGlobalEvents();

    // 恢复 body 滚动（打开前原值；空串也照原样还原）
    if (this._prevBodyOverflow !== null) {
      document.body.style.overflow = this._prevBodyOverflow;
      this._prevBodyOverflow = null;
    }

    // 关闭后归还焦点：优先回到打开前的焦点（触发按钮），已脱离文档则退回触发按钮
    const focusTarget = this._lastFocused && this._lastFocused.isConnected
      ? this._lastFocused
      : this._triggerBtn;
    this._lastFocused = null;
    requestAnimationFrame(() => focusTarget?.focus());
  }

  // ── 面板创建 ────────────────────────────────────────────────

  _createPanel() {
    // 遮罩层（纯视觉 backdrop，无语义内容：点击空白关闭）
    const overlay = document.createElement('div');
    // P2-14：触发按钮在 modal 内时，弹窗已有一层 0.35 黑遮罩；picker 再叠 0.3 会变成双层黑。
    // 此情形只保留透明点击捕获层，仍有「点空白关闭」，但不再加深画面。
    const insideDialog = !!(this._triggerBtn && this._triggerBtn.closest('[role="dialog"]'));
    overlay.className = insideDialog
      ? 'person-picker-overlay person-picker-overlay--passive'
      : 'person-picker-overlay';
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this._closePanel();
    });
    this._overlayEl = overlay;

    // 面板主体（dialog 语义 + modal 焦点管理）
    const panel = document.createElement('div');
    panel.className = 'person-picker-panel card rounded-xl shadow-xl';
    if (this._panelId) panel.id = this._panelId;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', '选择人员');

    // 定位面板（在触发按钮下方）
    this._positionPanel(panel);

    // ── 面板头部 ──
    const header = document.createElement('div');
    header.className = 'person-picker-header';
    header.innerHTML = `
      <div class="person-picker-header-row">
        <h4 class="person-picker-title ">选择人员</h4>
        <button type="button" class="btn-outline btn-icon person-picker-close-btn" aria-label="关闭">
          ${icon('close', { stroke: 'var(--neutral-500)', className: 'w-3.5 h-3.5', extra: ' aria-hidden="true"' })}
        </button>
      </div>
      <div class="person-picker-search-wrap">
        ${icon('search', { className: 'person-picker-search-icon', extra: ' aria-hidden="true"' })}
        <input type="text" class="person-picker-search " placeholder="搜索姓名或学号…" aria-label="搜索人员" />
      </div>
    `;
    panel.appendChild(header);

    // 关闭按钮事件
    header.querySelector('.person-picker-close-btn').addEventListener('click', () => this._closePanel());

    // 搜索框事件
    const searchInput = header.querySelector('.person-picker-search');
    searchInput.addEventListener('input', (e) => {
      this._searchQuery = e.target.value.trim();
      this._renderList();
    });

    // ── 党小组筛选 Tab ──
    const tabBar = document.createElement('div');
    tabBar.className = 'person-picker-tabs';

    // 组清单现取（活组单一源）：支书台增/改名/解散即时反映（见文件头「党小组清单」说明）
    const groups = ['全部', ...groupOptions()];
    groups.forEach(group => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'person-picker-tab ';
      tab.textContent = group === '全部' ? '全部' : group.replace('党小组', '');
      tab.dataset.group = group;

      if (group === this._activeGroup) {
        tab.classList.add('active');
      }

      tab.addEventListener('click', () => {
        this._activeGroup = group;
        tabBar.querySelectorAll('.person-picker-tab').forEach(t => {
          t.classList.toggle('active', t.dataset.group === this._activeGroup);
        });
        this._renderList();
      });

      tabBar.appendChild(tab);
    });
    panel.appendChild(tabBar);

    // ── 人员列表 ──
    const listContainer = document.createElement('div');
    listContainer.className = 'person-picker-list';
    panel.appendChild(listContainer);

    // ── 按阶段批量选择（支书 2026-09-01：参与人/待讨论名单集体选项；multi + stageBatch 时显示）──
    if (this._mode === 'multi' && this._stageBatch) {
      const batchBar = document.createElement('div');
      batchBar.className = 'person-picker-batch';
      batchBar.innerHTML = `<span class="person-picker-batch-label">按阶段批量</span>`
        + Object.keys(STAGE_LABELS).map(stage =>
          `<button type="button" class="btn-tab person-picker-batch-chip" data-stage="${stage}">${stage}</button>`).join('');
      panel.insertBefore(batchBar, listContainer);
      this._batchEl = batchBar;
      batchBar.querySelectorAll('.person-picker-batch-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const stage = chip.dataset.stage;
          const target = this._getVisiblePeople().filter(p => p.developStage === stage);
          if (target.length === 0) return;
          const allSelected = target.every(p => this._selected.has(p.id));
          target.forEach(p => { allSelected ? this._selected.delete(p.id) : this._selected.add(p.id); });
          this._renderList();
          this._updateFooterCount();
          this._renderTrigger();
        });
      });
    }

    // ── 底部操作栏（多选模式） ──
    if (this._mode === 'multi') {
      const footer = document.createElement('div');
      footer.className = 'person-picker-footer';

      const countSpan = document.createElement('span');
      countSpan.className = 'person-picker-count ';
      countSpan.textContent = `已选 ${this._selected.size} 人`;
      footer.appendChild(countSpan);

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = 'person-picker-confirm ';
      confirmBtn.textContent = '确认选择';
      confirmBtn.addEventListener('click', () => {
        this._fireOnSelect();
        this._closePanel();
        this._renderTrigger();
      });
      footer.appendChild(confirmBtn);

      panel.appendChild(footer);
    }

    // 组装：overlay 与 panel 均直接挂 body 且为同级节点。
    // 修复（2026-08-06）：panel 曾作为 overlay 子节点，其 z-index 601 只在
    // overlay(600) 的层叠上下文内生效，根层叠下整体仅 600，会被 z-index 更高
    // 的浮层（如 status-badge-popover）压住。同级挂载后 panel 自身 z-index 801
    // 在根层叠上下文生效，确保选人浮窗始终浮在最上端。
    document.body.appendChild(overlay);
    document.body.appendChild(panel);

    this._panelEl = panel;

    this._renderList();

    requestAnimationFrame(() => searchInput.focus());
  }

  // ── 面板定位 ────────────────────────────────────────────────
  // 修复（2026-08-06）：重写为「永不溢出视口」的确定性定位。
  // 规则：优先放触发按钮下方；下方放不下且上方够时翻到上方；
  // 面板高度按可用空间收敛（下限 160px），宽度收敛到视口内，
  // 保证「确认选择」等底部操作栏始终可见可点。
  _positionPanel(panel) {
    if (!this._triggerBtn) {
      // 无触发按钮时居中
      panel.style.top = '50%';
      panel.style.left = '50%';
      panel.style.transform = 'translate(-50%, -50%)';
      return;
    }

    const rect = this._triggerBtn.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const GAP = 6;
    const MIN_PANEL_H = 160;
    const MAX_PANEL_H = 520;
    const PANEL_W = Math.min(380, viewportW - 16);
    // P2-14：顶部 56px 是固定顶栏——面板向上展开时不得盖住它。
    const headerEl = document.getElementById('app-header');
    const topSafe = headerEl
      ? Math.min(viewportH - MIN_PANEL_H, Math.max(8, headerEl.getBoundingClientRect().bottom + 8))
      : 8;

    const belowH = viewportH - rect.bottom - GAP;
    const aboveH = rect.top - GAP - topSafe;
    // 下方放得下（>= 下限）优先下方；否则上方放得下才翻到上方
    const placeBelow = belowH >= MIN_PANEL_H && (aboveH < MIN_PANEL_H || belowH >= aboveH);

    let top, panelH;
    if (placeBelow) {
      top = Math.max(topSafe, rect.bottom + GAP);
      panelH = Math.min(MAX_PANEL_H, Math.max(MIN_PANEL_H, belowH));
      panelH = Math.min(panelH, viewportH - top - 8); // 兜底不溢出视口底
    } else {
      panelH = Math.min(MAX_PANEL_H, Math.max(MIN_PANEL_H, aboveH));
      panelH = Math.min(panelH, Math.max(0, aboveH));   // 兜底不越过顶栏安全线
      top = Math.max(topSafe, rect.top - GAP - panelH);
    }

    panel.style.width = `${PANEL_W}px`;
    panel.style.maxHeight = `${Math.max(120, panelH)}px`;
    panel.style.top = `${top}px`;
    panel.style.left = `${Math.max(8, Math.min(rect.left, viewportW - PANEL_W - 8))}px`;
  }

  // ── 人员列表渲染 ────────────────────────────────────────────

  _renderList() {
    const listEl = this._panelEl?.querySelector('.person-picker-list');
    if (!listEl) return;

    const people = this._getVisiblePeople();

    if (people.length === 0) {
      listEl.innerHTML = `
        <div class="person-picker-empty ">
          ${emptyStateHtml({ text: this._searchQuery ? '未找到匹配的人员' : '暂无可选人员', variant: 'inline' })}
        </div>
      `;
      return;
    }

    listEl.innerHTML = people.map(person => {
      const isSelected = this._selected.has(person.id);
      const isDisabled = this._disabled.has(person.id);
      const disabledLabel = isDisabled ? ((this._disabledLabel && this._disabledLabel(person)) || '不可选') : '';
      const disabledTitle = isDisabled
        ? ((this._disabledTitle && this._disabledTitle(person)) || '该人员当前不可选')
        : '';
      const stageTone = STAGE_TONE[person.developStage] || 'neutral';
      const stageLabel = STAGE_LABELS[person.developStage] || person.developStage;
      const roleLabel = person.role ? (ROLE_LABELS[person.role] || person.role) : '';

      // 行结构（2026-10-18 Task 6）：无头像；姓名主（14px/500）+ 学号/党小组/角色次（12px）；
      // 阶段徽章仅为弱化标签（无边框），选中态由整行底色 + 右侧勾表达。
      return `
        <button type="button" class="btn-tab person-picker-item ${isSelected ? 'selected' : ''}${isDisabled ? ' disabled' : ''}"
             data-person-id="${person.id}"
             aria-pressed="${isSelected}"
             ${isDisabled ? `aria-disabled="true" title="${_escAttr(disabledTitle)}"` : ''}>
          <span class="person-picker-item-info">
            <span class="person-picker-item-name-row">
              <span class="person-picker-item-name">${person.name}</span>
              ${isDisabled ? `<span class="person-picker-item-lock">${_escAttr(disabledLabel)}</span>` : ''}
              <span class="person-picker-item-stage tint-fill" data-tone="${stageTone}">${stageLabel}</span>
            </span>
            <span class="person-picker-item-meta">
              <span class="person-picker-item-meta-text">${person.studentId}</span>
              <span class="person-picker-item-meta-text">${person.partyGroup.replace('党小组', '')}</span>
              ${roleLabel ? `<span class="person-picker-item-role">${roleLabel}</span>` : ''}
            </span>
          </span>
          ${isSelected ? icon('check', { strokeWidth: 2.5, stroke: this._accent, className: 'w-4 h-4 person-picker-check', extra: ' aria-hidden="true"' }) : ''}
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('.person-picker-item').forEach(item => {
      item.addEventListener('click', () => {
        const personId = item.dataset.personId;
        this._handleSelect(personId);
      });
    });

    // 更新按阶段批量 chips 激活态（当前可见范围内该阶段全部已选则高亮）
    if (this._batchEl) {
      const visible = this._getVisiblePeople();
      this._batchEl.querySelectorAll('.person-picker-batch-chip').forEach(chip => {
        const target = visible.filter(p => p.developStage === chip.dataset.stage);
        chip.classList.toggle('active', target.length > 0 && target.every(p => this._selected.has(p.id)));
      });
    }
  }

  // ── 选中逻辑 ────────────────────────────────────────────────

  _handleSelect(personId) {
    if (this._mode === 'single') {
      // 单选：切换选中，立即回调并关闭
      if (this._selected.has(personId)) {
        this._selected.delete(personId);
      } else {
        this._selected.clear();
        this._selected.add(personId);
      }
      this._fireOnSelect();
      this._closePanel();
      this._renderTrigger();
    } else {
      // 多选：切换选中，刷新列表
      if (this._selected.has(personId)) {
        this._selected.delete(personId);
      } else {
        this._selected.add(personId);
      }
      this._renderList();
      this._updateFooterCount();
      // 多选模式下也实时更新触发按钮
      this._renderTrigger();
      // 闭环修复（2026-09-14 批次 32）：点选即回调。
      //   触发器徽标在点选时已经变化（用户据此认为「已选好」），若回调仍压到「确认选择」才触发，
      //   依赖回调渲染的从属输入行（如考察的「逐人考察内容」）就会与「已选 N 人」脱节——
      //   提交时才报必填，而填写框从未出现（支书实报的考察上传非闭环）。
      this._fireOnSelect();
    }
  }

  _updateFooterCount() {
    const countEl = this._panelEl?.querySelector('.person-picker-count');
    if (countEl) {
      countEl.textContent = `已选 ${this._selected.size} 人`;
    }
  }

  // ── 回调触发 ────────────────────────────────────────────────

  _fireOnSelect() {
    if (this._onSelect) {
      this._onSelect([...this._selected]);
    }
  }

  // ── 全局事件 ────────────────────────────────────────────────

  _bindGlobalEvents() {
    this._boundKeydown = (e) => {
      // Esc 关闭：_closePanel 内统一回焦触发按钮
      if (e.key === 'Escape') {
        e.preventDefault();
        this._closePanel();
        return;
      }
      if (e.key !== 'Tab' || !this._panelEl) return;

      // 焦点陷阱：Tab / Shift+Tab 在面板内循环，不落到遮罩后的页面
      const focusables = this._getFocusableElements();
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !this._panelEl.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !this._panelEl.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', this._boundKeydown);

    // 视口尺寸 / 转屏变化后按触发按钮的新位置重定位，390px 面板不出屏
    this._boundReposition = () => {
      if (this._panelOpen && this._panelEl) this._positionPanel(this._panelEl);
    };
    window.addEventListener('resize', this._boundReposition);
    window.addEventListener('orientationchange', this._boundReposition);
  }

  _unbindGlobalEvents() {
    if (this._boundKeydown) {
      document.removeEventListener('keydown', this._boundKeydown);
      this._boundKeydown = null;
    }
    if (this._boundReposition) {
      window.removeEventListener('resize', this._boundReposition);
      window.removeEventListener('orientationchange', this._boundReposition);
      this._boundReposition = null;
    }
  }

  // 面板内可聚焦元素（按 DOM 顺序，供 Tab 循环）
  _getFocusableElements() {
    if (!this._panelEl) return [];
    const selector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), '
      + 'textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
    return [...this._panelEl.querySelectorAll(selector)]
      .filter((el) => !el.hasAttribute('aria-hidden') && (el.offsetWidth > 0 || el.offsetHeight > 0));
  }

  // ── 公开 API ────────────────────────────────────────────────

  /**
   * 获取当前选中的人员 ID 列表
   * @returns {string[]}
   */
  getSelected() {
    return [...this._selected];
  }

  /**
   * 获取当前选中人员的姓名列表
   * @returns {string[]}
   */
  getSelectedNames() {
    return this._getSelectedNames().split('、').filter(Boolean);
  }

  /**
   * 设置选中的人员 ID 列表
   * @param {string[]} ids
   */
  setSelected(ids) {
    // 批量全选只选可用项：禁用 id（滞留等）一律不入选中集
    this._selected = new Set((ids || []).filter(id => !this._disabled.has(id)));
    this._renderTrigger();
  }

  /**
   * 清空选中
   */
  clearSelection() {
    this._selected.clear();
    this._renderTrigger();
  }

  /**
   * 销毁组件，清理 DOM 和事件
   */
  destroy() {
    // 销毁前先断回调（2026-09-14 批次 32 实测）：多选模式 _closePanel() 会回调 onSelect，
    // 而「回调 → 调用方整体重渲染 → 销毁旧实例」会绕回本函数成环（表现为页面卡死到超时）。
    this._onSelect = null;
    this._closePanel();
    if (this._container) {
      this._container.innerHTML = '';
    }
    this._container = null;
    this._triggerBtn = null;
  }

  // ── 内部辅助 ────────────────────────────────────────────────

  _getSelectedNames() {
    return [...this._selected]
      .map(id => {
        const person = getPersonById(id);
        return person ? person.name : '';
      })
      .filter(Boolean)
      .join('、');
  }
}
