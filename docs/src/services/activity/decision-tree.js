// role: [工程师]+[AI]
// services/activity/decision-tree.js — 统一决策树服务
// 从 ws-leader-entry.js 和 ws-secretary-entry.js 中提取的共享逻辑
// 包含：配置管理、状态管理、场景映射、工作流面板渲染、活动写入
import { BranchService } from '../core/runtime.js?v=20261120a';
import { showToast, _fmtDate, smoothScroll } from '../../core/base/utils.js?v=20261120a';
import { sopDatabase, instantiateSOP, renderWorkflow } from '../../workflow/index.js?v=20261120a';
import { icon } from '../../core/base/icons.js?v=20261120a';
import { NoticeStore } from '../governance/notice.js?v=20261120a';
// P2b（2026-09-03）：写活动场景选择清单单一源 = core/domain/constants.js SCENARIO_WRITE_IDS/SCENARIO_LABELS
//   （与 calendar-tab WRITE_TEMPLATES 同源，勿再手写四子会清单）
import { SCENARIO_WRITE_IDS, SCENARIO_LABELS } from '../../core/domain/constants.js?v=20261120a';
// M4 场景注册化：经注册表读取 SOP 场景能力（sop-scenarios），行为零变化——能力缺省时回退直接读 sopDatabase
import { getCapabilities } from '../../core/boot/registry.js?v=20261120a';
import '../../capabilities/sop-scenarios.js?v=20261120a';

/**
 * 经注册表读取场景（M4 场景注册化消费点）
 * 优先使用 sop-scenarios 能力的 get()，未注册/未命中时回退 sopDatabase（与既有行为一致）。
 * @param {string} scenarioId
 * @returns {Object|undefined}
 */
function getScenario(scenarioId) {
  const cap = getCapabilities({ scope: 'scenario' }).find(c => c.id === 'sop-scenarios');
  if (cap && typeof cap.get === 'function') {
    const sc = cap.get(scenarioId);
    if (sc) return sc;
  }
  return sopDatabase.scenarios.find(s => s.scenarioId === scenarioId);
}

// ════════════════════════════════════════════════════════════════
//  决策树配置预设
// ════════════════════════════════════════════════════════════════

export const DECISION_TREE_CONFIGS = {
  leader: {
    L1: [
      { value: 'party-group-meeting', label: '党小组会', color: '#CE1126' },
      { value: 'theme-party', label: '主题党日', color: '#FFD700' },
    ],
    // 主题党日正交维度（多选）
    THEME_PARTY_DIMENSIONS: {
      isJoint: [
        { value: false, label: '独立开展' },
        { value: true, label: '共建开展' },
      ],
      isOutdoor: [
        { value: false, label: '校内' },
        { value: true, label: '校外' },
      ],
      carriers: [
        { value: '理论学习', label: '理论学习' },
        { value: '实践参访', label: '实践参访' },
        { value: '交流座谈', label: '交流座谈' },
        { value: '其他', label: '其他' },
      ],
    },
    // L2 活动形式（支书 2026-08-01 活动分类：党小组会无子分类，主题党日 L2=活动载体）
    L2: {
      'party-group-meeting': [
        { value: 'party-group-meeting', label: '党小组会' },
      ],
      'theme-party': [
        { value: '理论学习', label: '理论学习' },
        { value: '实践参访', label: '实践参访' },
        { value: '交流座谈', label: '交流座谈' },
        { value: '其他', label: '其他' },
      ],
    },
    L3: [
      { value: 'short', label: '短期' },
      { value: 'long', label: '长期' },
    ],
    L4: [
      { value: 'top-down', label: '自上而下' },
      { value: 'bottom-up', label: '自下而上' },
    ],
    // 承办党小组选项不再在配置里写死组名——运行时由调用方传入活组清单（见 hostGroups 函数），
    // 口径单一源 = services/member/party-group.js::groupOptions()。
    SCENARIO_MAP: {
      'party-group-meeting': 'party-group-meeting',
      'theme-party': 'theme-party',
    },
  },

  secretary: {
    L1: [
      { value: 'three-meetings', label: '三会一课', icon: '三', iconColor: '#CE1126', iconBg: 'color-mix(in srgb, var(--party-red) 10%, transparent)', hasSub: true },
      { value: 'theme-party', label: '主题党日', icon: '主', iconColor: '#FFD700', iconBg: 'color-mix(in srgb, var(--party-gold) 12%, transparent)', scenarioId: 'theme-party' },
    ],
    L1Sub: {
      // P2b（2026-09-03）：四子会写入选项目录 = SCENARIO_WRITE_IDS/LABELS 派生（单一源，勿手写）
      'three-meetings': SCENARIO_WRITE_IDS['three-meetings'].map((scenarioId) => ({
        value: scenarioId, label: SCENARIO_LABELS[scenarioId], scenarioId,
      })),
    },
    // 主题党日正交维度（多选）
    THEME_PARTY_DIMENSIONS: {
      isJoint: [
        { value: false, label: '独立开展' },
        { value: true, label: '共建开展' },
      ],
      isOutdoor: [
        { value: false, label: '校内' },
        { value: true, label: '校外' },
      ],
      carriers: [
        { value: '理论学习', label: '理论学习' },
        { value: '实践参访', label: '实践参访' },
        { value: '交流座谈', label: '交流座谈' },
        { value: '其他', label: '其他' },
      ],
    },
    L3: [
      { value: 'short', label: '短期', desc: '单次活动，1天内完成' },
      { value: 'long', label: '长期', desc: '跨天或持续一段时间的活动' },
    ],
    L4: [
      { value: 'top-down', label: '自上而下', desc: '支委/支书发起，向下部署' },
      { value: 'bottom-up', label: '自下而上', desc: '党小组/成员提议，向上申报' },
    ],
  },
};

/**
 * 承办党小组选项（不再写死组名）：活组清单由调用方传入（口径单一源 =
 * services/member/party-group.js::groupOptions()，新增/改名/解散后随渲染即时可见）。
 * 保留「组长本组必在选项内」的既有语义：本组若不在活组清单（如历史数据），补入，
 * 保证默认预选命中本组、改选后仍能回选本组（不改权限）。
 * @param {string[]} [options] 活组名清单
 * @param {string} [myGroup]   组长所属党小组（可缺省）
 * @returns {string[]} 承办党小组可选项
 */
export function hostGroups(options = [], myGroup = '') {
  const list = Array.isArray(options) ? [...options] : [];
  if (myGroup && !list.includes(myGroup)) list.push(myGroup);
  return list;
}

// ════════════════════════════════════════════════════════════════
//  DecisionTreeState — 决策树状态管理
// ════════════════════════════════════════════════════════════════

export class DecisionTreeState {
  constructor(configKey) {
    this.configKey = configKey;
    this.config = DECISION_TREE_CONFIGS[configKey];
    this.selections = {};
    this.step = 1;
    this.showPanel = false;
    this.submitting = false;
    // R3-02：写入活动内嵌「项目赋权」的待提交名单也属**临时编辑态**，必须随 reset 清空；
    // 否则取消 / Esc / 遮罩关闭后旧名单残留，下一次写入会被静默授权到新活动。
    this.pendingAuth = [];
    this._resetSelections();
  }

  _resetSelections() {
    this.selections = { L1: null, L1Sub: null, L2: null, L3: null, L4: null, hostGroup: null };
  }

  reset() {
    this._resetSelections();
    this.step = 1;
    this.showPanel = false;
    this.submitting = false;
    // R3-02：取消 = 放弃本次编辑 —— 待提交赋权名单不得跨会话残留
    this.pendingAuth = [];
  }

  select(key, value) {
    this.selections[key] = value;
  }

  get(key) {
    return this.selections[key];
  }

  getAll() {
    return this.selections;
  }

  /** 根据决策树选择映射工作流定义ID */
  mapToDefinitionId() {
    const { L1, L3 } = this.selections;
    if (L1 === 'theme-party' || L1 === 'theme-day') return 'theme-party-day';
    return L3 === 'long' ? 'long-term' : 'short-term';
  }

  /** 根据决策树选择获取 scenarioId */
  getScenarioId() {
    const { L1, L1Sub } = this.selections;
    if (this.configKey === 'leader') {
      return this.config.SCENARIO_MAP[L1] || null;
    }
    // secretary
    if (L1 === 'theme-party') return 'theme-party';
    return L1Sub || null;
  }

  /** 获取场景标题 */
  getScenarioTitle() {
    const sid = this.getScenarioId();
    if (!sid) return '';
    const sc = getScenario(sid);
    return sc ? sc.title : '';
  }

  /** 获取已选路径的文字摘要 */
  getSelectionPath() {
    const { L1, L1Sub, L2, L3, L4 } = this.selections;
    const parts = [];

    if (this.configKey === 'secretary') {
      if (L1 === 'three-meetings') {
        const sub = this.config.L1Sub['three-meetings'].find(o => o.value === L1Sub);
        parts.push(sub ? sub.label : '三会一课');
      } else if (L1 === 'theme-day') {
        parts.push('主题党日');
      }
    } else {
      const l1Opt = this.config.L1.find(o => o.value === L1);
      if (l1Opt) parts.push(l1Opt.label);
    }

    if (L2) {
      const l2Opts = this.config.L2[L1] || [];
      const l2 = l2Opts.find(o => o.value === L2);
      if (l2) parts.push(l2.label);
    }

    if (L3) parts.push(L3 === 'short' ? '短期' : '长期');
    if (L4) parts.push(L4 === 'top-down' ? '自上而下' : '自下而上');

    return parts.join(' / ');
  }

  /** 渲染 SOP 预览（leader 专用） */
  renderSopPreview() {
    const { L1 } = this.selections;
    if (!L1) return '<p class="text-gray-500">请先选择组织场景</p>';

    const scenarioId = this.getScenarioId();
    const scenario = getScenario(scenarioId);
    if (!scenario) return '<p class="text-gray-500">未找到对应SOP模板</p>';

    const tasks = scenario.tasks.filter(t => t.timeOffset !== null);
    // 服务层不 import 组件（module-load::E3 分层方向）⇒ 用 empty-state 的**静态类标记**，
    // 样式仍归 styles.css 单一源；页面侧同一空态一律走 emptyStateHtml。
    if (tasks.length === 0) return '<p class="empty-state empty-state--inline"><span class="empty-state__text">该场景暂无需按时间安排的事项</span></p>';

    const phases = [
      { label: '会前准备', test: t => typeof t.timeOffset === 'number' && t.timeOffset < 0 },
      { label: '会中实施', test: t => t.timeOffset === 0 },
      { label: '会后归档', test: t => typeof t.timeOffset === 'number' && t.timeOffset > 0 },
      // 2026-09-22 批次 143（支书裁定「党课通知提前量不设固定值」）：不设固定提前量的任务单列一组，
      // 界面**不显示假的具体数字**（如原党课通知的 T-3），只标「时间由组织者自定」。
      { label: '时间由组织者自定', test: t => typeof t.timeOffset !== 'number' },
    ];

    return phases.map(phase => {
      const phaseTasks = tasks.filter(phase.test);
      if (phaseTasks.length === 0) return '';
      return `
        <div class="mb-2">
          <div class="font-medium text-gray-700 mb-1">${phase.label}（${phaseTasks.length}项）</div>
          ${phaseTasks.slice(0, 4).map(t => `
            <div class="pl-2 py-0.5 flex items-center gap-1">
              <span class="text-gray-500">·</span>
              <span>${typeof t.timeOffset === 'number' ? `T${t.timeOffset >= 0 ? '+' : ''}${t.timeOffset}` : '（时间由组织者自定）'} ${t.title}</span>
            </div>
          `).join('')}
          ${phaseTasks.length > 4 ? `<div class="pl-2 text-gray-500">...及其他${phaseTasks.length - 4}项</div>` : ''}
        </div>
      `;
    }).join('');
  }

  /**
   * 该场景任务链里**派给深度参与者**的节点（`executor==='deep'`）——写入表单那一排
   * 「逐项选择是否在系统内完成」勾选的**项清单单一源**（2026-09-23 批次 156，母本《常见工作场景快速指南》:120）。
   * ⚠ 只认既有 SOP 任务链（与 `instantiateSOP` 同一条链、同一条「无时间锚点不实例化」判据），**不另列清单**；
   *   当前全库只有主题党日链含深参节点 ⇒ 该排勾选自然只在该场景出现。
   * @returns {Array<{taskId: string, title: string}>}
   */
  deepItems() {
    const scenario = getScenario(this.getScenarioId());
    if (!scenario) return [];
    return (scenario.tasks || [])
      .filter((t) => t.executor === 'deep' && t.timeOffset !== null)
      .map((t) => ({ taskId: t.taskId, title: t.title }));
  }
}

// ════════════════════════════════════════════════════════════════
//  共享函数：工作流面板渲染
// ════════════════════════════════════════════════════════════════

/**
 * 渲染工作流可视化面板（leader 和 secretary 共用）
 * @param {string} panelId - 面板 DOM ID（如 'leader-workflow' 或 'secretary-workflow'）
 * @param {string} anchorId - 锚点元素 ID
 * @param {string} definitionId - 工作流定义ID
 * @param {string} activityTitle - 活动标题
 * @param {'after'|'append'} [insertMode='after'] - 插入模式：'after' 插入到锚点之后，'append' 插入到锚点内部末尾
 */
export function renderWorkflowPanel(panelId, anchorId, definitionId, activityTitle, insertMode = 'after') {
  const anchor = document.getElementById(anchorId);
  if (!anchor) return;

  // 移除已有面板
  const existing = document.getElementById(panelId);
  if (existing) existing.remove();

  const panel = document.createElement('div');
  panel.id = panelId;
  panel.className = 'workflow-panel-card';
  panel.innerHTML = `
    <div class="workflow-panel-title">
      ${icon('clock')}
      工作流追踪 — ${activityTitle || '新活动'}
    </div>
    <div id="${panelId}-content"></div>
  `;

  if (insertMode === 'append') {
    anchor.appendChild(panel);
  } else {
    anchor.after(panel);
  }

  const contentEl = document.getElementById(`${panelId}-content`);
  if (contentEl) {
    try {
      renderWorkflow(contentEl, definitionId, false);
    } catch (err) {
      console.warn(`[decision-tree] renderWorkflow failed:`, err);
      contentEl.innerHTML = '<p class="text-xs text-gray-500 text-center py-4">工作流渲染失败</p>';
    }
  }

  smoothScroll(panel, { block: 'start' });
}

// ════════════════════════════════════════════════════════════════
//  共享函数：活动写入（创建活动 + 实例化SOP + 创建任务节点）
// ════════════════════════════════════════════════════════════════

/**
 * 写入活动：创建活动 → 实例化SOP → 创建任务节点
 * @param {object} activityData - 活动数据
 * @param {string} scenarioId - SOP场景ID
 * @param {string} targetDate - T-0 日期
 * @returns {Promise<{activity: object, taskCount: number}>}
 */
export async function writeActivityWithSOP(activityData, scenarioId, targetDate) {
  // 0. 原则7（同一套数据）：本次创建若已内联赋权组织者，顶层 organizer 随之派生同步。
  //   与 services/core/auth.js::_syncTopLevelOrganizer 同一口径（取 assignments 中首个 organizer 的 personId）。
  //   全仓 41 处读端（归档 / 首页 / 复盘卡 / inspector 等）消费顶层 activity.organizer；
  //   此前本链未做同步 ⇒ 组长指定他人为组织者后顶层仍是创建组长本人，同一台内两处显示互相矛盾
  //   （2026-09-17 批次 64 dogfood 实测）。**未指定组织者时保持调用方传入值不变**（原行为）。
  const orgAssign = Array.isArray(activityData.assignments)
    ? activityData.assignments.find(a => a.role === 'organizer')
    : null;
  const payload = orgAssign ? { ...activityData, organizer: orgAssign.personId } : activityData;

  // 活动批准门（2026-09-22 批次 150 · 支书裁定「把它做成一个可开关的支部制度参数（默认关）」）：
  // 仅当支部把参数打开时改写写入态——关闭时 gatePatch=null ⇒ **原样写入，零行为变化**。
  // 判据与补丁形状的单一源在 services/activity/activity.js::pendingApprovalPatchOnWrite（勿在此另写第二份）；
  // 档位读 core/domain/policy-defaults.js::activityApprovalMode（call-time）。此处动态引入以不动本文件行号
  // （README-server.md 有指向本文件的 `文件:行号` 引用）。
  const [{ activityApprovalMode }, { pendingApprovalPatchOnWrite }] = await Promise.all([
    import('../../core/domain/policy-defaults.js?v=20261120a'),
    import('./activity.js?v=20261120a'),
  ]);
  const gatePatch = pendingApprovalPatchOnWrite(activityApprovalMode());

  // 1.5（2026-12-03 批次 697 · Gate A 真机）创建与任务写入期间暂停防抖排程：创建会排一次 800ms
  //   防抖快照，任务循环耗时可能超过它，导致快照在链路中途用旧版本基线抢先上传；随后系统通知
  //   还会推进 notices 版本 ⇒ 成功提示被降级成「已被他人更新」假失败（实测：活动已创建却报失败）。
  //   暂停期间只登记 waiter，链路收口显式 `flushSnapshot()` 一次，再恢复排程并发送通知。
  //   动态引入以不动本文件既有行号。
  const { suspendSnapshotScheduling, resumeSnapshotScheduling, flushSnapshot } =
    await import('../../data/data-adapter.js?v=20261120a');

  let activity;
  let createdCount = 0;
  suspendSnapshotScheduling();
  try {
    // 1. 创建活动
    activity = await BranchService.createActivity(gatePatch ? { ...payload, ...gatePatch } : payload);
    console.info('[DecisionTree] createActivity 成功, id=' + activity.id);

    // 2. 实例化 SOP 任务节点
    const taskNodes = instantiateSOP([scenarioId], targetDate);
    console.info('[DecisionTree] instantiateSOP 生成 ' + taskNodes.length + ' 个任务节点');

    // 3. 为每个任务节点创建 Task
    for (const node of taskNodes) {
      try {
        await BranchService.createTask({
          activityId: activity.id,
          taskId: node.taskId || '',
          title: node.title,
          executor: node.executor,
          supervisor: node.supervisor,
          timeOffset: node.timeOffset,
          // 2026-09-22 批次 143：不设固定提前量的任务无日期锚点（node.date = null）⇒ 落空串，
          // 日历按「挂在活动当天」呈现（不显示假的具体日期）。
          date: node.date instanceof Date ? _fmtDate(node.date) : (node.date || ''),
          desc: node.desc || '',
          status: 'pending',
          scenarioId: node.scenarioId || scenarioId,
        });
        createdCount++;
      } catch (taskErr) {
        console.warn('[DecisionTree] createTask 失败: ' + node.title, taskErr);
      }
    }

    // 3.5 链路收口：一次把活动 / 任务写穿（失败不阻断创建；调用方后续 persist 会再试）
    try {
      await flushSnapshot();
    } catch (e) {
      console.warn('[DecisionTree] 活动写入后快照冲刷失败（后续写会自动重试）：', e);
    }
  } finally {
    resumeSnapshotScheduling();
  }

  // 自动广播（混合模式落地）：活动创建后通知建核心群（现场协调在微信群）
  // 待批活动**不广播**建群通知（2026-09-22 批次 151 · 支书裁定「只支委层可见」）：还没批就通知组织者/组长，
  // 等于从通知这一侧把「尚未获批的活动」传出去；批准门关闭时不产生待批活动 ⇒ 本判据恒真（零行为变化）。
  if (!gatePatch) await _broadcastActivityCreated(activity);

  return { activity, taskCount: createdCount };
}

// ── 自动广播（2026-08-30 支书批准，混合模式落地）────────────────
// 活动创建后：站内通知组织者/组长「请前往微信群建核心群」——现场协调在微信群，
// 资料归档交接在系统（支书 2026-08-30 裁决）。通知失败不影响活动创建主流程。
// 2026-10-25 批次 512：改为**返回 Promise 并由调用方 await**——API 形态下服务端生成通知会推进
//   `notices` 集合版本；若在通知落库前就发起整表快照，会拿旧 baseline 撞 409（leader 建活动实测）。
function _broadcastActivityCreated(activity) {
  try {
    // R-22（2026-09-13）：系统派生通知改由服务端生成（kind 注册表复算授权；活动锚点 targetType/targetId
    // 由服务端按 sourceId 派生，活动归档时随 NoticeStore.archiveBySource 一并归档）
    return Promise.resolve(NoticeStore.addSystem('activity-created-broadcast', activity.id, {
      activityTitle: activity.title || '新活动',
      date: activity.date || '',
      location: activity.location,
    })).catch((e) => {
      console.warn('[DecisionTree] 建群广播失败（不影响活动创建）：', e);
    });
  } catch (e) {
    console.warn('[DecisionTree] 建群广播失败（不影响活动创建）：', e);
    return Promise.resolve();
  }
}