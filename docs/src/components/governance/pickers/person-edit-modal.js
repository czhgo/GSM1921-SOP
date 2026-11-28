// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  components/governance/pickers/person-edit-modal.js — 统一成员档案编辑模态
// ════════════════════════════════════════════════════════════════
//  立项依据（支书 2026-09-13 裁定）：
//   「第一列是人」的表格很多，每张表只显示每个人的**字段子集**；可操作一律走本模态——
//     上区 = 该人**完整档案**（只读，逐字段标注归属）；下区 = 本处可改字段；
//     `focusFields` 命中的行用主题色浅底高亮（让操作者看清「本表负责哪些字段」）。
//
//  防张冠李戴（关键）：每次打开都按 opts.personId 现取 `PersonStore.getById(personId)`——
//     **绝不**采信调用方传入的成员对象 / 行数据，模态永远显示档案真相。
//
//  基座复用：遮罩 / Esc / 点击遮罩关闭 / 关闭按钮 一律复用 components/ui/modal.js 的 openModal
//    （不另造模态体系）；基座未提供的「焦点管理」由本模块在基座之上补齐：
//      · 打开时聚焦第一个可编辑输入
//      · 关闭时把焦点归还触发元素（经 MutationObserver 观测遮罩移除，覆盖 Esc/遮罩/按钮三条关闭路径）
//
//  ════════════════════════════════════════════════════════════════
//  模态内「按字段分流」（支书 2026-09-13 grill-me 面谈定案）：
//    同一模态里两类字段各走各的写路径，界面显式分组 + 逐行小标区分——
//      · 立即生效组（档案资料）name / enrollYear / partyGroup：
//        组织委员维护的档案属性，直改 `PersonStore.saveMember`，保存后即时写入档案；
//        **学号只读**（2026-10-22 R7-01：学号即人员主键，改名走党委「重命名账号」受控端点）。
//      · 报支书确认组（制度变更）developStage / residenceStatus / residenceNote：
//        走制度链 `submitMemberChange(...)` 提交申请 → 支书确认才生效，生效前保持现值。
//    保存流程：先算差异 → 直改字段先保存（失败则报错且不关闭）→ 再逐条报送确认
//      （任一条失败只报告，不影响已成功的直改）→ 汇总「已保存 N 项 · 已报送支书确认 M 项」→
//      回调 onSaved → 关闭。在册备注只在「在册状态发生变更」时可编辑且必填；状态不变时控件禁用
//      并标「随在册状态变更填写」——不留「可输入却存不进」的死入口（R7-02）。
// ════════════════════════════════════════════════════════════════

import { openModal, closeModal, setModalBusy } from '../../ui/modal.js?v=20261120a';
import { badgeHtml } from '../../ui/badges.js?v=20261120a';
// 批次 524（F · 输入单一源）：布局中立的控件积木（只出控件本体，不套 label / 外边距）
import { textInput, selectInput } from '../../ui/forms.js?v=20261120a';
import { PersonStore } from '../../../services/member/person.js?v=20261120a';
import { getBranchById } from '../../../services/branch/branch.js?v=20261120a';
// Q-21-3 收敛（2026-09-13）：在册状态枚举单一源 = core/domain/constants.js（原经 org-base-data-preview 转出）
import { ROLE_LABELS, DEVELOP_STAGES, RESIDENCE } from '../../../core/domain/constants.js?v=20261120a';
import { submitMemberChange } from '../../../services/member/member-confirmation.js?v=20261120a';
import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { showToast, escHtml as esc, getBasePath, todayLocal, describeWriteError, smoothScroll } from '../../../core/base/utils.js?v=20261120a';
// `D-788`（2026-10-05 · `V-10b`）：成员「自我描述」字段模型（**零依赖叶子**）——表单控件由它逐字段生成（单一源）
import {
  SELF_PROFILE_FIELDS, sanitizeSelfProfile,
  selfProfileListToText, selfProfileListFromText,
} from '../../../core/domain/self-profile.js?v=20261120a';

/** 模态 id（openModal / closeModal 定位键） */
const MODAL_ID = 'person-edit-modal';

/** 在册状态取值（单一源 = core/domain/constants.js 的 RESIDENCE；勿另写「在校/滞留」字面量） */
const RESIDENCE_OPTIONS = [RESIDENCE.CAMPUS, RESIDENCE.DETAINED];

/**
 * 字段归属标签（让操作者一眼知道该字段由谁维护；与 services/member/person.js 写口字段分组同源）：
 *   档案资料 = name/studentId/partyGroup（名册档案属性，组织委员 profile）
 *   支部治理 = developStage（负责人把关的语义端点）
 *   治理字段 = role/branchId（任命链字段，不在本处修改）
 *   在册管理 = residenceStatus/residenceNote/residenceHistory
 */
const FIELD_OWNER = {
  name: '档案资料',
  studentId: '档案资料',
  enrollYear: '档案资料',
  partyGroup: '档案资料',
  developStage: '支部治理',
  role: '治理字段',
  branchId: '治理字段',
  residenceStatus: '在册管理',
  residenceNote: '在册管理',
  residenceHistory: '在册管理',
  selfProfile: '本人可填',
};

/** 归属小标签（灰色 chip，仅供识别，不是可点击控件） */
function ownerTag(field) {
  const label = FIELD_OWNER[field] || '档案资料';
  return `<span class="text-[11px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-500 border border-gray-100 flex-shrink-0">${esc(label)}</span>`;
}

/** 完整档案行（只读）：字段名 + 值 + 归属标签；highlight=true → 主题色浅底高亮 */
function archiveRow({ label, valueHtml, field, highlight }) {
  return `<div class="flex items-center gap-2 px-3 py-2 border-b border-gray-50 last:border-b-0${highlight ? ' sel-accent-on' : ''}">
      <span class="text-xs text-gray-500 w-24 flex-shrink-0">${esc(label)}</span>
      <span class="text-xs text-gray-800 flex-1 min-w-0">${valueHtml}</span>
      ${ownerTag(field)}
    </div>`;
}

/** 发展阶段下拉（当前值不在枚举内时保留为「原值」选项，避免打开即产生伪变更） */
function stageSelect(current) {
  const extra = current && !DEVELOP_STAGES.includes(current) ? [current] : [];
  return selectInput({
    options: [...extra, ...DEVELOP_STAGES].map(v => ({ value: v, label: `${v}${extra.includes(v) ? '（原值）' : ''}` })),
    value: current,
    className: 'w-full',
    attrs: 'data-field="developStage"',
  });
}

/** 在册状态下拉（缺省值 = 在校） */
function residenceSelect(current) {
  const cur = RESIDENCE_OPTIONS.includes(current) ? current : RESIDENCE.CAMPUS;
  return selectInput({
    options: RESIDENCE_OPTIONS.map(v => ({ value: v, label: v })),
    value: cur,
    className: 'w-full',
    attrs: 'data-field="residenceStatus"',
  });
}

/** 「立即生效」小标（档案属性直改；浅底语义类，非可点击控件） */
const TAG_INSTANT = badgeHtml('立即生效', 'info');
/** 「报支书确认」小标（制度链；与名册「待确认」小标同源语义） */
const TAG_CONFIRM = badgeHtml('报支书确认', 'warning');

/** 字段分组容器：统一用 fieldset（浮窗体例 §body 分组），不再各写卡片 */
function groupBox({ title, desc, rows }) {
  return `<fieldset class="modal-fieldset">
      <legend class="modal-fieldset__legend">${esc(title)}</legend>
      ${desc ? `<p class="text-[11px] text-gray-500 mb-1.5">${esc(desc)}</p>` : ''}
      <div class="modal-fieldset__body">${rows}</div>
    </fieldset>`;
}

/** 可改字段行（标签 + input-flat 控件 + 右侧写路径小标）；≤640px 由 .modal-form-row 折行
 *  `errId` 给定时在控件下方留一处字段级错误位（R5A-11：错误文本 + aria-invalid + aria-describedby）。 */
function formRow(label, controlHtml, { required = false, tag = '', errId = '' } = {}) {
  return `<div class="modal-form-row">
      <label class="text-xs text-gray-500 w-24 flex-shrink-0 pt-2">${esc(label)}${required ? ' <span class="text-gray-500">*</span>' : ''}</label>
      <div class="flex-1 min-w-0">${controlHtml}${errId ? `<p id="${errId}" data-field-error hidden class="mt-1 text-xs text-red-600" role="alert"></p>` : ''}</div>
      <div class="flex-shrink-0 pt-1.5">${tag}</div>
    </div>`;
}

/** 字段级错误（就地）：错误文本 + aria-invalid + aria-describedby（同 org-setup-wizard 口径） */
function _showPersonEditError(input, errId, msg) {
  const errEl = errId ? document.getElementById(errId) : null;
  if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
  if (input) {
    input.setAttribute('aria-invalid', 'true');
    if (errId) input.setAttribute('aria-describedby', errId);
    if (typeof input.focus === 'function') input.focus();
  }
  return false;
}

/** 浮窗级错误（M-6）：固定错误位承载「为什么没保存」，不随 toast 消失，也不关浮窗 */
function _showSaveError(msg) {
  const el = document.getElementById('pe-save-err');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  smoothScroll(el, { block: 'nearest' });
}

/** 清空浮窗级错误（每次保存开始前调用，避免旧错留在屏上） */
function _clearSaveError() {
  const el = document.getElementById('pe-save-err');
  if (el) { el.textContent = ''; el.hidden = true; }
}

/** 今日日期键 'YYYY-MM-DD'（阶段推进「进入当前阶段日期」默认值；submitMemberChange 缺省亦为今日） */
function _todayKey() {
  return todayLocal();
}

/**
 * 「自我描述」单字段控件（`D-788`）：按叶子的 `type` 生成——`bool`→三态下拉（未填/是/否）、
 * `multi`→文本（多项以 `;` 分隔）、`list`→文本框（每行一条、子项以 `|` 分隔，格式单一源见叶子）、
 * `text`→单行输入。**字段清单与标签都由叶子给**（不在此另写字段名）。
 */
function selfProfileControl(f, sp) {
  const df = `selfProfile.${f.key}`;
  const v = sp[f.key];
  if (f.type === 'bool') {
    const opts = [['', '未填'], ['true', '是'], ['false', '否']];
    const sel = v === true ? 'true' : v === false ? 'false' : '';
    return selectInput({
      options: opts.map(([value, label]) => ({ value, label })),
      value: sel,
      className: 'w-full',
      attrs: `data-field="${df}"`,
    });
  }
  if (f.type === 'multi') {
    return textInput({
      value: (Array.isArray(v) ? v : []).join('; '),
      placeholder: '多项用 ; 分隔',
      className: 'w-full',
      attrs: `data-field="${df}"`,
    });
  }
  if (f.type === 'list') {
    const ph = `每行一条，子项用 | 分隔：${(f.itemFields || []).map((it) => it.label).join(' | ')}`;
    return `<textarea data-field="${df}" rows="2" class="input-flat text-xs w-full"
      placeholder="${esc(ph)}">${esc(selfProfileListToText(v, f.itemFields))}</textarea>`;
  }
  return textInput({
    value: v == null ? '' : v,
    placeholder: `${f.label}`,
    className: 'w-full',
    attrs: `data-field="${df}"`,
  });
}

/**
 * 15 个自述字段的分组（R3-09）：按「基本信息 / 组织关系 / 发展过程 / 自我描述」四段，
 * 每组一个可折叠 `<details>`（首组默认展开）。为什么折叠：15 个字段平铺总高 >3 屏，
 * 在 560px 浮窗里提交按钮会被推到很远；分组后默认只展开首组，找字段靠组标题而不是滚动。
 */
const SELF_PROFILE_GROUPS = [
  { title: '基本信息', keys: ['phone', 'grade', 'major'] },
  { title: '组织关系', keys: ['hasStudentWork', 'studentWorks', 'familiarWorks', 'familiarWorksOther'] },
  { title: '发展过程', keys: ['volunteered', 'volunteerHours', 'ledProject', 'keyProjects', 'futureDirections', 'futureDirectionsOther', 'honors'] },
  { title: '自我描述', keys: ['extraNote'] },
];

/** 「自我描述」整组（逐字段按叶子渲染；分组折叠；字段清单与标签仍由叶子给） */
function selfProfileGroup(sp) {
  return SELF_PROFILE_GROUPS.map((g, i) => {
    const fields = g.keys
      .map((k) => SELF_PROFILE_FIELDS.find((f) => f.key === k))
      .filter(Boolean);
    if (!fields.length) return '';
    return `<details class="modal-fieldset"${i === 0 ? ' open' : ''}>
        <summary class="modal-fieldset__summary">${esc(g.title)}（${fields.length} 项）</summary>
        <div class="modal-fieldset__body">
          ${fields.map((f) => formRow(f.label, selfProfileControl(f, sp), { tag: ownerTag('selfProfile') })).join('')}
        </div>
      </details>`;
  }).join('');
}

/** 从模态里读「自我描述」控件 → 净化后的 `selfProfile`（`list` 走叶子的文本 ⇄ 子表单一源） */
function readSelfProfile(panelEl) {
  const raw = {};
  for (const f of SELF_PROFILE_FIELDS) {
    const el = panelEl?.querySelector(`[data-field="selfProfile.${f.key}"]`);
    if (!el) continue;
    if (f.type === 'bool') raw[f.key] = el.value === '' ? null : el.value === 'true';
    else if (f.type === 'list') raw[f.key] = selfProfileListFromText(el.value, f.itemFields);
    else raw[f.key] = el.value; // text / multi（multi 由叶子按分隔符拆）
  }
  return sanitizeSelfProfile(raw);
}

/**
 * 打开成员档案编辑模态
 * @param {Object} opts
 * @param {string} opts.personId        — 目标成员 id（唯一权威键）
 * @param {string[]} [opts.focusFields] — 当前表负责的字段名（仅用于高亮，不改变可改范围）
 * @param {string} [opts.sourceLabel]   — 来源表名（模态顶部显示「来源：<sourceLabel>」）
 * @param {Function} [opts.onSaved]     — 保存成功回调 (member) => void
 */
export function openPersonEditModal(opts = {}) {
  const personId = opts.personId;
  // ① 每次都现取档案真相（防张冠李戴：不得使用调用方传入的成员对象 / 行数据）
  const member = PersonStore.getById(personId);
  if (!member) {
    showToast('error', '成员不存在或已移出');
    return;
  }

  const focusFields = Array.isArray(opts.focusFields) ? opts.focusFields : [];
  const hits = (f) => focusFields.includes(f);
  // `D-788`：`selfOnly`（本人自助填写）——只出「自我描述」一组、只写 `selfProfile`（其余档案字段归支委层）
  const selfOnly = opts.selfOnly === true;
  const spCurrent = sanitizeSelfProfile(member.selfProfile);
  const branch = getBranchById(member.branchId);
  const branchLabel = branch?.name || member.branchId || '—';
  const isDetained = member.residenceStatus === RESIDENCE.DETAINED;
  const history = Array.isArray(member.residenceHistory) ? member.residenceHistory : [];

  // ② 上区「只读档案」：只放**本处不可改**的字段（R3-09 去重——姓名 / 学号 / 届别 / 党小组 /
  //    发展阶段 / 在册状态 / 在册备注 在下方可改区已有控件，不再重复一遍）。
  //    selfOnly（本人自助）时这些字段对本人均不可改，故完整展示。
  const residenceStatusHtml = isDetained
    ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium text-[var(--status-warning-text)] bg-amber-50">${esc(RESIDENCE.DETAINED)}</span>`
    : `<span class="text-gray-800">${esc(member.residenceStatus || RESIDENCE.CAMPUS)}</span>`;
  const readonlyAll = [
    archiveRow({ label: '姓名', valueHtml: esc(member.name || '—'), field: 'name', highlight: hits('name') }),
    archiveRow({ label: '学号', valueHtml: esc(member.studentId || '—'), field: 'studentId', highlight: hits('studentId') }),
    archiveRow({ label: '届别', valueHtml: esc(member.enrollYear || '—'), field: 'enrollYear', highlight: hits('enrollYear') }),
    archiveRow({ label: '党小组', valueHtml: esc(member.partyGroup || '—'), field: 'partyGroup', highlight: hits('partyGroup') }),
    archiveRow({ label: '发展阶段', valueHtml: esc(member.developStage || '—'), field: 'developStage', highlight: hits('developStage') }),
    archiveRow({ label: '角色', valueHtml: esc(ROLE_LABELS[member.role] || member.role || '—'), field: 'role', highlight: hits('role') }),
    archiveRow({ label: '所属支部', valueHtml: esc(branchLabel), field: 'branchId', highlight: hits('branchId') }),
    archiveRow({ label: '在册状态', valueHtml: residenceStatusHtml, field: 'residenceStatus', highlight: hits('residenceStatus') }),
    archiveRow({ label: '在册备注', valueHtml: esc(member.residenceNote || '—'), field: 'residenceNote', highlight: hits('residenceNote') }),
    archiveRow({ label: '在册变更留痕', valueHtml: `<span class="text-gray-800">${history.length} 条</span>`, field: 'residenceHistory', highlight: hits('residenceHistory') }),
  ];
  const readonlyRows = (selfOnly ? readonlyAll : [
    // 学号即人员主键（R7-01）：模态只读展示；改名只走党委「重命名账号」受控端点
    archiveRow({ label: '学号', valueHtml: `${esc(member.studentId || '—')}<span class="ml-1 text-[11px] text-gray-500">（账号主键，改名走党委受控入口）</span>`, field: 'studentId', highlight: hits('studentId') }),
    archiveRow({ label: '角色', valueHtml: esc(ROLE_LABELS[member.role] || member.role || '—'), field: 'role', highlight: hits('role') }),
    archiveRow({ label: '所属支部', valueHtml: esc(branchLabel), field: 'branchId', highlight: hits('branchId') }),
    archiveRow({ label: '在册变更留痕', valueHtml: `<span class="text-gray-800">${history.length} 条</span>`, field: 'residenceHistory', highlight: hits('residenceHistory') }),
  ]).join('');
  // ③ 下区「可改字段」（按写路径分组：档案属性立即生效 / 自我描述本人可填 / 制度变更报支书确认）
  //    ⚠ `selfOnly`（本人自助）：只出「自我描述」一组；其余组与治理字段说明不出（本人无权写）。
  //    2026-11-25 批次 638 · D-936：非 selfOnly 拆两步（① 基本信息＋自我描述；② 制度变更），
  //      两段都在 DOM 内（hidden 切换），提交仍一次读全部 [data-field]，写路径与校验零变化。
  const step2Html = selfOnly ? '' : `<div data-pe-step="2" hidden>${groupBox({
    title: '制度变更 · 报支书确认',
    rows: [
      formRow('发展阶段', stageSelect(member.developStage), { tag: TAG_CONFIRM }),
      formRow('在册状态', residenceSelect(member.residenceStatus), { tag: TAG_CONFIRM }),
      formRow('在册备注', `<textarea data-field="residenceNote" rows="3" class="input-flat text-xs w-full" disabled placeholder="随在册状态变更填写；状态变更时必填说明" aria-describedby="pe-note-err">${esc(member.residenceNote || '')}</textarea><p class="mt-1 text-[11px] text-gray-500" data-note-hint>随在册状态变更填写</p><p id="pe-note-err" data-field-error hidden class="mt-1 text-xs text-red-600" role="alert"></p>`, { tag: TAG_CONFIRM }),
    ].join(''),
  })}</div>`;
  const formHtml = `
    <form id="${MODAL_ID}-form">
      <p id="pe-save-err" data-save-error hidden class="mb-3 text-xs text-[var(--status-error-text)]" role="alert"></p>
      <p class="text-xs text-gray-500 mb-2" data-pe-step-label>${selfOnly ? '填写自我描述' : '第 1 步 / 共 2 步 · 基本信息与自我描述'}</p>
      <div data-pe-step="1">
        ${selfOnly ? '' : groupBox({
          title: '档案资料 · 立即生效',
          rows: [
            formRow('姓名', textInput({ value: member.name || '', placeholder: '成员姓名', className: 'w-full', attrs: 'data-field="name" aria-describedby="pe-name-err"' }), { required: true, tag: TAG_INSTANT, errId: 'pe-name-err' }),
            formRow('届别', textInput({ value: member.enrollYear || '', placeholder: '入学年份 / 届别（如 2026，可空）', className: 'w-full', attrs: 'data-field="enrollYear"' }), { tag: TAG_INSTANT }),
            formRow('党小组', textInput({ value: member.partyGroup || '', placeholder: '党小组归属', className: 'w-full', attrs: 'data-field="partyGroup"' }), { tag: TAG_INSTANT }),
          ].join(''),
        })}
        ${selfProfileGroup(spCurrent)}
      </div>
      ${step2Html}
    </form>`;

  // 完整档案独立页入口（body 内按钮；标题保持纯文本）
  const archiveHref = `${getBasePath()}person.html?id=${encodeURIComponent(personId)}`;

  // R3-19：删「来源：…」行（与标题 / 打开按钮重复）；完整档案入口放在 body 内，标题保持纯文本
  const bodyHtml = `
    <div class="flex justify-end mb-3">
      <a href="${archiveHref}" class="btn-outline text-xs px-3 py-1.5" data-person-archive-link>查看完整档案 →</a>
    </div>
    <h4 class="text-xs font-semibold text-gray-700 mb-2">只读档案</h4>
    <div class="rounded-xl border border-gray-100 overflow-hidden mb-5">${readonlyRows}</div>
    <h4 class="text-xs font-semibold text-gray-700 mb-2">可改字段</h4>
    ${formHtml}
  `;

  const panel = openModal({
    id: MODAL_ID,
    // R3-01：标题只传纯文本（链接改为 body 内按钮）；openModal 以 textContent 写入，不再解释 HTML
    title: `${selfOnly ? '我的自我描述' : '成员档案'} · ${member.name || personId}`,
    bodyHtml,
    width: '560px',
    footerHtml: `
      <button type="button" data-modal-cancel="${MODAL_ID}" class="btn-outline text-sm px-4 py-1.5">取消</button>
      ${selfOnly ? '' : '<button type="button" data-pe-prev class="btn-outline text-sm px-4 py-1.5" hidden>上一步</button><button type="button" data-pe-next class="btn-outline text-sm px-4 py-1.5">下一步</button>'}
      <button type="submit" form="${MODAL_ID}-form" data-modal-submit="${MODAL_ID}" class="btn-accent text-sm px-4 py-1.5 font-medium"${selfOnly ? '' : ' hidden'}>保存</button>`,
    onMount: (panelEl) => {
      panelEl.querySelector(`#${MODAL_ID}-form`)?.addEventListener('submit', onSubmit);
      // R7-02：在册备注只在「在册状态发生变更」时可编辑且必填；状态不变时禁用并标注归属。
      const statusEl = panelEl.querySelector('[data-field="residenceStatus"]');
      const noteEl = panelEl.querySelector('[data-field="residenceNote"]');
      const noteHintEl = panelEl.querySelector('[data-note-hint]');
      const syncNoteState = () => {
        if (!noteEl) return;
        const changed = String(statusEl?.value || '') !== String(member.residenceStatus || RESIDENCE.CAMPUS);
        noteEl.disabled = !changed;
        noteEl.required = changed;
        noteEl.placeholder = changed ? '请填写在册变更原因 / 起止' : '随在册状态变更填写';
        if (noteHintEl) noteHintEl.textContent = changed ? '状态变更须填写说明' : '随在册状态变更填写';
        if (!changed) noteEl.value = member.residenceNote || '';
      };
      statusEl?.addEventListener('change', syncNoteState);
      syncNoteState();
      // 2026-11-25 批次 638 · D-936：两步切换（两段都在 DOM；保存只在第 2 步出现）
      const steps = [...panelEl.querySelectorAll('[data-pe-step]')];
      const prevBtn = panelEl.querySelector('[data-pe-prev]');
      const nextBtn = panelEl.querySelector('[data-pe-next]');
      const saveBtn = panelEl.querySelector(`[data-modal-submit="${MODAL_ID}"]`);
      const stepLabel = panelEl.querySelector('[data-pe-step-label]');
      const setStep = (n) => {
        steps.forEach((el) => { el.hidden = Number(el.dataset.peStep) !== n; });
        if (prevBtn) prevBtn.hidden = n === 1;
        if (nextBtn) nextBtn.hidden = n >= steps.length;
        if (saveBtn) saveBtn.hidden = steps.length > 1 && n !== steps.length;
        if (stepLabel) {
          stepLabel.textContent = steps.length > 1
            ? `第 ${n} 步 / 共 ${steps.length} 步 · ${n === 1 ? '基本信息与自我描述' : '制度变更（报支书确认）'}`
            : '填写自我描述';
        }
        panelEl.querySelector(`[data-pe-step="${n}"] [data-field]:not([disabled])`)?.focus();
      };
      nextBtn?.addEventListener('click', () => setStep(2));
      prevBtn?.addEventListener('click', () => setStep(1));
      if (steps.length > 1) setStep(1);
      // 打开时聚焦第一个可编辑输入
      panelEl.querySelector('[data-field]:not([disabled])')?.focus();
    },
  });

  // 关闭后的焦点归还由 openModal 统一负责（`_releaseInert`）；此处不再重复挂 MutationObserver
  // ——R3 复核发现原实现与基座双重归还，功能无害但属重复路径。

  /**
   * 保存：先算差异 → 直改字段先保存 → 再逐条报送支书确认 → 汇总 → 关闭。
   * 失败（直改保存失败）不关闭，便于修正；报送确认失败只报告，不影响已成功的直改。
   * @param {SubmitEvent} e
   */
  async function onSubmit(e) {
    e.preventDefault();
    const panelEl = panel;
    const btn = panelEl?.querySelector(`[data-modal-submit="${MODAL_ID}"]`);
    const cancelBtn = panelEl?.querySelector(`[data-modal-cancel="${MODAL_ID}"]`);
    const read = (f) => panelEl?.querySelector(`[data-field="${f}"]`)?.value ?? '';
    // 提交中：禁用主/次按钮 + 面板 aria-busy；Esc / 遮罩 / × / 取消四条路径由 modal.js 统一挂起
    const setSaving = (busy) => {
      setModalBusy(MODAL_ID, busy, `[data-modal-submit="${MODAL_ID}"]`);
      if (btn) btn.disabled = busy;
      if (cancelBtn) cancelBtn.disabled = busy;
    };

    // `selfOnly`（本人自助）：无档案控件 ⇒ 跳过姓名校验与档案差异，只算「自我描述」
    const next = selfOnly ? null : {
      name: String(read('name')).trim(),
      enrollYear: String(read('enrollYear')).trim(),
      partyGroup: String(read('partyGroup')).trim(),
      developStage: read('developStage'),
      residenceStatus: read('residenceStatus'),
      residenceNote: String(read('residenceNote')).trim(),
    };
    if (next && !next.name) {
      return _showPersonEditError(panelEl?.querySelector('[data-field="name"]'), 'pe-name-err', '成员姓名不能为空');
    }

    // 与档案真值逐字段比对 → 只提交有变更的字段（在册状态缺失 ≡ 在校，避免伪变更）
    const truthOf = (f) => (f === 'residenceStatus' && !member.residenceStatus ? RESIDENCE.CAMPUS : (member[f] ?? ''));
    const patch = {};
    if (next) {
      for (const f of Object.keys(next)) {
        if (String(next[f]) !== String(truthOf(f))) patch[f] = next[f];
      }
    }
    // 自我描述（`D-788`）：整对象比对，变了才提交（空对象 = 清空自我描述）
    const nextSp = readSelfProfile(panelEl);
    if (JSON.stringify(nextSp) !== JSON.stringify(spCurrent)) patch.selfProfile = nextSp;
    // R7-02：在册状态变更必须随附说明（备注不再是「可空且单独可存」的字段）
    if (next && 'residenceStatus' in patch && !next.residenceNote) {
      return _showPersonEditError(panelEl?.querySelector('[data-field="residenceNote"]'), 'pe-note-err', '在册状态变更须填写备注说明');
    }
    if (Object.keys(patch).length === 0) {
      showToast('info', '没有需要保存的变更');
      closeModal(MODAL_ID);
      return;
    }

    // 按写路径分组：档案资料立即生效 / 制度变更报支书确认
    const INSTANT_FIELDS = ['name', 'enrollYear', 'partyGroup'];
    const instantPatch = {};
    for (const f of INSTANT_FIELDS) if (f in patch) instantPatch[f] = patch[f];
    if ('selfProfile' in patch) instantPatch.selfProfile = patch.selfProfile; // `D-788`：自我描述同走成员档案写口
    const stageChanged = 'developStage' in patch;
    const resStatusChanged = 'residenceStatus' in patch;

    setSaving(true);
    _clearSaveError();

    // ① 立即生效组：档案属性直改（失败不关闭，便于修正后重试）
    let savedMember = member;
    let savedCount = 0;
    if (Object.keys(instantPatch).length) {
      let r;
      try {
        r = await PersonStore.saveMember({ id: member.id, ...instantPatch });
      } catch (err) {
        r = { ok: false, reason: describeWriteError(err) };
      }
      if (!r || !r.ok) {
        setSaving(false);
        _showSaveError(r?.reason || '保存未完成，请稍后重试');
        return;
      }
      savedMember = r.member || { ...member, ...instantPatch };
      savedCount = Object.keys(instantPatch).length;
    }

    // ② 报支书确认组：逐条提交制度链（任一条失败只报告，不影响已成功的直改）
    const by = AuthStore.getCurrentUser()?.personId;
    let submitted = 0;
    const errors = [];
    if (stageChanged) {
      const r = submitMemberChange({
        personId: member.id, kind: 'developStage', to: patch.developStage,
        by, entryDate: _todayKey(),
      });
      if (r.ok) submitted += 1; else errors.push(r.reason || '发展阶段变更报送失败');
    }
    if (resStatusChanged) {
      // 在册备注随在册状态变更一并提交（R7-02：状态变更必填说明）
      const r = submitMemberChange({
        personId: member.id, kind: 'residence', to: patch.residenceStatus,
        note: next.residenceNote, by,
      });
      if (r.ok) submitted += 1; else errors.push(r.reason || '在册状态变更报送失败');
    }

    setSaving(false);

    // 失败时只报失败、不报成功（同一次保存不得同时弹 error 与 success），浮窗保留便于修正。
    if (errors.length) {
      _showSaveError(errors.join('；'));
      if (savedCount > 0 && typeof opts.onSaved === 'function') {
        try { opts.onSaved(savedMember); } catch (err) { console.warn('[person-edit-modal] onSaved 回调异常：', err); }
      }
      return;
    }

    if (savedCount + submitted === 0) return; // 无实际落档：保留模态便于修正

    showToast('success', `已保存 ${savedCount} 项 · 已报送支书确认 ${submitted} 项`);
    if (typeof opts.onSaved === 'function') {
      try { opts.onSaved(savedMember); } catch (err) { console.warn('[person-edit-modal] onSaved 回调异常：', err); }
    }
    closeModal(MODAL_ID);
  }
}
