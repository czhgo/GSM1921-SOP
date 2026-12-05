// role: [工程师]+[AI]
// 组织委员工作台 Tab：考察上传（T-279 M3 拆分，照 M2 样板）
// 专班考察：专班负责人/组织委员上传 → 纪检委员确认 → 录入考察总表。
// 业务口径：考察依托工作组——考察记录挂工作组，考察对象为该工作组成员；sourceType/activityId/taskforceId 是工作组类型的投影。

import { loadInspectionRecords, saveInspectionRecords } from '../../../services/activity/inspection.js?v=20261120a';
import { reconfirmReturnedInspectionRecord, isInspectionHomePosition } from '../../../services/activity/inspection.js?v=20261120a';
import { TaskForceRecordStore } from '../../../services/activity/taskforce.js?v=20261120a';
import { anchorDetailToTrigger } from '../../../components/ui/detail-anchor.js?v=20261120a';
import { currentUserId } from '../../../services/core/auth.js?v=20261120a';
import { PersonPicker } from '../../../components/governance/pickers/pickers.js?v=20261120a';
// 「本位」nudge 确认弹窗（2026-09-23 支书裁定 · 单一源 = components/ui/modal.js::confirmNudge）
import { confirmNudge } from '../../../components/ui/modal.js?v=20261120a';
import { inspectionToLong } from '../../../services/activity/inspection.js?v=20261120a';
import { getPersonById, getPersonName } from '../../../services/member/person.js?v=20261120a';
import { SourceType, ParticipationLevel, isTaskforceActiveStatus } from '../../../core/domain/domain.js?v=20261120a';
import { showToast, escHtml as esc, getBasePath } from '../../../core/base/utils.js?v=20261120a';
import { solidAccentStyle } from '../../../core/domain/constants.js?v=20261120a';
import { generateId } from '../../../core/base/id.js?v=20261120a';
import { mockDB } from '../../../core/domain/domain.js?v=20261120a';
// 统一检索引擎（2026-09-13 表格统一化批次 A）：考察明细表接入关键词 + 分面（≤8 行引擎自动不渲染检索条）
import { renderFilteredList, personKeyword, personFacets, roleLabelOf } from '../../../components/ui/list-filter.js?v=20261120a';

import { renderCardHeader } from '../../../components/shell/page-frame.js?v=20261120a';
// 私有状态（随模块自持，不污染入口）
let _orgInspFormVisible = false;
let _orgInspPickerInstance = null;

/**
 * 渲染「录入考察」。**宿主可传入**（2026-10-03 批次 366：本件由独立页签降为「人才库」页内动作位，
 * 见 `capabilities/org-workspace.js` 注释；**实现单一源，不复制表单**）。
 * @param {Object} ctx 页面上下文（`accent` 等）
 * @param {HTMLElement} [container] 宿主容器（缺省＝本台 tab 内容容器 `#org-tab-content`，保持既有行为）
 */
export function renderContent(ctx, container) {
  container = container || document.getElementById('org-tab-content');
  if (!container) return;

  const { accent, accentRgba, accentBorder } = ctx;

  if (_orgInspPickerInstance) { _orgInspPickerInstance.destroy(); _orgInspPickerInstance = null; }

  const allRecords = loadInspectionRecords();
  const tfInspection = allRecords.filter(r => r.sourceType === SourceType.TASKFORCE);
  // L-13 #8（批次 699）：组织台是考察建档汇总位，接收面必须覆盖纪检提交的全部考察记录——
  //   活动类与专班类都可见，不能只显示专班一半。打回重提仍只收专班（上传方是专班负责人 / 组织委员）。
  const visibleRecords = allRecords;

  // 批次 119（支书定案二「与纪检对齐，可打回」）：纪检打回 → 交上传方（专班负责人 / 组织委员）重新确认。
  // 专班考察无成员侧申诉口（申诉队列按活动登记），此处只承载「记录被打回」这一条回退态。
  const returnedRecords = tfInspection.filter(r => r.returnedBy);

  // T223 专班新者在前（createdAt 降序）
  const activeTaskforces = TaskForceRecordStore.getAll()
    .filter(t => isTaskforceActiveStatus(t.status))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const formHtml = _orgInspFormVisible ? `
    <div class="mt-3 p-4 rounded-lg bg-white border border-gray-100 shadow-sm" id="org-insp-form-panel">
      <div class="text-xs font-bold text-gray-600 mb-3">按事项要求录入考察记录</div>
      <div class="mb-3">
        <label class="text-xs text-gray-500 mb-1.5 block font-medium">选择有明确考察要求的专班 <span class="text-red-600">*</span></label>
        <select id="org-insp-tf-select" class="input-flat w-full">
          <option value="">请选择专班</option>
          ${activeTaskforces.map(tf => `<option value="${tf.id}" data-name="${tf.name}" data-workgroup-id="${tf.workgroupId || `wg-taskforce-${tf.id}`}">${tf.name}（${tf.status === 'active' ? '运行中' : '招募中'}）</option>`).join('')}
        </select>
      </div>
      <div class="mb-3">
        <label class="text-xs text-gray-500 mb-1.5 block font-medium">选择人员 <span class="text-red-600">*</span></label>
        <div id="org-insp-person-picker-container"></div>
      </div>
      <div id="org-insp-content-rows" class="mb-3"></div>
      <div class="flex items-center gap-3">
        <button id="org-insp-form-submit" class="btn-accent text-sm px-4 py-1.5" style="cursor:pointer">提交考察</button>
        <button id="org-insp-form-cancel" class="btn-outline text-sm px-4 py-1.5" style="cursor:pointer;">取消</button>
      </div>
    </div>
  ` : '';

  const tagColor = { 'activity': 'bg-blue-50 text-blue-600', 'taskforce': 'bg-green-50 text-green-700' };
  const statusColor = { 'confirmed': 'bg-green-100 text-green-700', 'pending': 'bg-orange-100 text-orange-700' };

  container.innerHTML = `
    <div class="card rounded-xl card-standard">
      <div class="flex items-center justify-between mb-4">
        ${renderCardHeader({ title: `考察记录（活动 / 专班）` })}
        <button class="btn-md" id="btn-org-upload-insp" style="background:var(--app-accent-soft-bg);color:var(--app-accent-soft-text);border:1px solid var(--app-accent-soft-border);">${_orgInspFormVisible ? '收起表单' : '录入事项考察'}</button>
      </div>
      <div class="text-xs text-gray-500 mb-3">仅为制度、议程或事项明确要求的专班录入考察；工作组成员名单不会自动生成考察名单。提交后由纪检委员确认。</div>
      ${formHtml}
      <div class="overflow-x-auto ${_orgInspFormVisible ? 'mt-4 pt-3 border-t border-gray-100' : ''}">
        <div id="org-insp-list-host"></div>
        <div id="org-insp-detail" class="hidden mt-3"></div>
      </div>
      ${returnedRecords.length > 0 ? `
      <div class="mt-4 pt-3 border-t border-gray-100">
        <div class="text-xs font-bold text-gray-600 mb-2">纪检打回 · 待你确认（${returnedRecords.length}）</div>
        <div class="text-xs text-gray-500 mb-2">纪检打回，请重新确认后提交。</div>
        <div class="space-y-2">
          ${returnedRecords.map(r => `
            <div class="flex items-center gap-2 p-2 rounded-lg bg-white border border-amber-100">
              <span class="text-xs font-medium text-gray-800 min-w-[60px]">${esc(getPersonName(r.personId))}</span>
              <span class="text-xs text-gray-500 flex-1 min-w-0 truncate" title="${esc(r.returnReason || '')}">${esc(r.sourceName || '专班已下架')}${r.returnReason ? ` · ${esc(r.returnReason)}` : ''}</span>
              <button type="button" class="btn-accent org-return-confirm text-xs px-3 py-1.5 flex-shrink-0" data-id="${r.id}" style="cursor:pointer">确认并提交</button>
            </div>`).join('')}
        </div>
      </div>
      ` : ''}
    </div>
  `;

  // 绑定上传按钮（保态折叠 2026-09-06：对齐纪检会议考勤录入判例——表单已渲染
  //（#org-insp-form-panel 在 DOM）时，收起/展开只切该容器 hidden，不销毁
  // _orgInspPickerInstance、不重建 innerHTML，已选专班/人员/逐人考察内容保留；
  // 外部 re-render 仍按 _orgInspFormVisible 原逻辑整容器重建，属既有行为可接受）
  container.querySelector('#btn-org-upload-insp')?.addEventListener('click', () => {
    const panel = container.querySelector('#org-insp-form-panel');
    const btn = container.querySelector('#btn-org-upload-insp');
    if (!panel) { // 首次打开（表单未渲染）：走 _orgInspFormVisible 渲染表单 + 创建 picker
      _orgInspFormVisible = true;
      // 2026-11-08 波次 C：只重渲染**本件宿主**——原 `renderContent(ctx)` 会落到 `#org-tab-content`，
      //   把人才库整页替换成考察卡（卡头 CTA 一次点击即触发，故必须收在宿主内）。
      renderContent(ctx, container);
      return;
    }
    const collapsed = panel.classList.toggle('hidden');
    if (btn) btn.textContent = collapsed ? '录入事项考察' : '收起表单';
  });

  // 统一检索引擎（table 模式：rowHtml 返回 <tr>，避免把 <div> 塞进 <tbody>）——
  // 关键词（姓名/学号）+ 分面（党小组/发展阶段/角色/在册）；≤8 行引擎自动不渲染检索条
  const inspRows = visibleRecords.map((r) => {
    const long = inspectionToLong([r])[0];
    const m = getPersonById(r.personId) || {};
    return {
      ...long,
      // inspectionToLong 已把 sourceType 转成中文标签；标签颜色与「活动 / 专班」判断必须用原始值。
      sourceTypeRaw: r.sourceType,
      personId: r.personId,
      name: getPersonName(r.personId),
      partyGroup: m.partyGroup || '',
      developStage: m.developStage || '',
      role: m.role || '',
    };
  });
  const listHost = container.querySelector('#org-insp-list-host');
  renderFilteredList(listHost, {
    stateKey: 'org-inspection-table',
    rows: inspRows,
    keyword: personKeyword(),
    facets: personFacets({ roleLabel: roleLabelOf }),
    countUnit: '条',
    emptyMessage: '暂无考察记录',
    table: {
      colSpan: 5,
      responsive: true,
      headHtml: `<tr>
            <th scope="col">姓名</th>
            <th scope="col">来源</th>
            <th scope="col">标签</th>
            <th scope="col">考察内容</th>
            <th scope="col">状态</th>
          </tr>`,
    },
    rowHtml: (i) => `
            <tr class="cursor-pointer" data-interactive="true" tabindex="0" data-insp-detail="${esc(i.id)}" title="点击查看考察详情">
              <td data-label="姓名" class="font-medium text-gray-800"><a href="${getBasePath()}person.html?id=${encodeURIComponent(i.personId)}" class="hover:text-[var(--app-accent-soft-text)] transition-colors" title="查看完整档案">${esc(getPersonName(i.personId))}</a></td>
              <td data-label="来源" class="text-gray-600">${esc(i.source)}</td>
              <td data-label="标签"><span class="px-1.5 py-0.5 rounded text-xs ${tagColor[i.sourceTypeRaw] || 'bg-gray-50 text-gray-500'}">${i.sourceTypeRaw === 'activity' ? '活动' : '专班'}</span></td>
              <td data-label="考察内容" class="text-gray-600">${esc(i.content)}</td>
              <td data-label="状态"><span class="px-1.5 py-0.5 rounded-full text-xs ${statusColor[i.status] || 'bg-gray-100 text-gray-600'}">${i.status === 'confirmed' ? '已确认' : '待确认'}</span></td>
            </tr>`,
  });

  // 考察记录行 → 行下展开详情预览（支书 2026-08-11 裁定：卡片主体可点，展示该条考察记录详情）
  // 事件委托：引擎筛选重渲染后行仍可点
  listHost.addEventListener('click', (e) => {
    // 姓名链接（→ 成员档案页）优先，不触发行点击展开考察详情
    if (e.target.closest('a')) return;
    const row = e.target.closest('[data-insp-detail]');
    if (!row) return;
    {
      const rec = visibleRecords.find(r => r.id === row.dataset.inspDetail);
      const detailEl = container.querySelector('#org-insp-detail');
      if (!rec || !detailEl) return;
      const isOpen = detailEl.dataset.openId === rec.id;
      if (isOpen) {
        detailEl.classList.add('hidden');
        delete detailEl.dataset.openId;
        return;
      }
      const long = inspectionToLong([rec])[0];
      // 考察记录详情（支书 2026-08-11 四审纠正：深色=黑底白字 / 浅色=白底黑字，
      // 用 CSS 变量跟随主题——原 bg-gray-50/60 深色模式下无覆盖看不清；
      // 行列分隔线提升可读性，不再用高饱和实底+白字）
      const statusBadge = rec.status === 'confirmed'
        ? '<span class="px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">已确认</span>'
        : '<span class="px-1.5 py-0.5 rounded-full bg-amber-100 text-[var(--status-warning-text)] font-medium">待确认</span>';
      detailEl.innerHTML = `
        <div class="rounded-lg p-3" style="background:var(--neutral-50);border:1px solid var(--neutral-200);">
          <div class="flex items-center justify-between mb-2 pb-2" style="border-bottom:1px solid var(--neutral-200);">
            <p class="text-xs font-medium" style="color:var(--neutral-800);">考察记录详情</p>
            <span class="text-xs" style="color:var(--neutral-500);">上传人 ${getPersonName(rec.recordedBy) || '—'} · ${rec.recordedAt || '—'}</span>
          </div>
          <div class="text-xs">
            <div class="grid grid-cols-2 gap-x-6 py-1.5" style="border-bottom:1px solid var(--neutral-200);">
              <p style="color:var(--neutral-700);">姓名 <a href="${getBasePath()}person.html?id=${encodeURIComponent(rec.personId)}" class="hover:text-[var(--app-accent-soft-text)] transition-colors" style="color:var(--neutral-800);font-weight:500;" title="查看完整档案">${esc(long.name)}</a></p>
              <p style="color:var(--neutral-700);">来源 <span style="color:var(--neutral-800);font-weight:500;">${long.source}</span></p>
            </div>
            <div class="grid grid-cols-2 gap-x-6 py-1.5" style="border-bottom:1px solid var(--neutral-200);">
              <p style="color:var(--neutral-700);">参与层级 <span style="color:var(--neutral-800);font-weight:500;">${long.level}</span></p>
              <p style="color:var(--neutral-700);">状态 ${statusBadge}</p>
            </div>
            <div class="grid grid-cols-1 gap-x-6 py-1.5">
              <p style="color:var(--neutral-700);">考察内容 <span style="color:var(--neutral-800);font-weight:500;">${rec.content || rec.role || '—'}</span></p>
            </div>
          </div>
        </div>`;
      // 触点即落点（全局 UX 反思批次 2026-09-13）：详情紧贴被点的考察行展开并滚入视野
      //（此前单例面板固定在整张表之后，行数一多就要下滚寻找）
      anchorDetailToTrigger(detailEl, row);
      detailEl.dataset.openId = rec.id;
    }
  });

  // 纪检打回：上传方重新确认（批次 119 · 与考勤打回同规）——清打回痕、回「待确认」交纪检复核
  container.querySelectorAll('.org-return-confirm').forEach(btn => {
    btn.addEventListener('click', () => {
      const actorId = currentUserId();
      // P1-11：失效会话不猜人——不再回落到支书 p13。
      if (!actorId) { showToast('error', '登录态已失效，请重新登录'); return; }
      const res = reconfirmReturnedInspectionRecord(btn.dataset.id, { actorId });
      if (!res.ok) { showToast('error', '确认失败：该记录不存在'); return; }
      showToast('success', '已重新提交，等待纪检复核');
      renderContent(ctx, container);
    });
  });

  if (_orgInspFormVisible) {
    _initOrgInspForm(container, activeTaskforces, ctx);
  }
}

function _orgInspectionWorkgroupMemberIds(workgroupId) {
  if (!workgroupId) return new Set();
  return new Set((mockDB.workgroupMembers || [])
    .filter((row) => row.workgroupId === workgroupId && row.status !== 'removed' && row.personId)
    .map((row) => row.personId));
}

function _initOrgInspForm(container, activeTaskforces, ctx) {
  const { accent } = ctx;

  const pickerContainer = container.querySelector('#org-insp-person-picker-container');
  if (pickerContainer) {
    _orgInspPickerInstance = new PersonPicker({
      mode: 'multi',
      placeholder: '选择人员',
      accentColor: accent,
      onSelect: (ids) => {
        _renderOrgInspContentRows(ids);
      }
    });
    _orgInspPickerInstance.render(pickerContainer);
  }

  _renderOrgInspContentRows([]);

  // 2026-10-26 批次 513：专班考察对象必须是该专班工作组成员（服务端硬校验）。
  //   选专班后收窄人员选择器并清空旧选择，避免“选得到、提交必被拒”。
  const tfSelectForScope = container.querySelector('#org-insp-tf-select');
  const syncOrgPickerScope = () => {
    const tfId = tfSelectForScope?.value || '';
    if (!tfId) { _orgInspPickerInstance?.setFilter(null); return; }
    const wgId = tfSelectForScope?.selectedOptions?.[0]?.dataset.workgroupId || `wg-taskforce-${tfId}`;
    const ids = _orgInspectionWorkgroupMemberIds(wgId);
    _orgInspPickerInstance?.setFilter((p) => ids.has(p.id), { clear: true });
  };
  tfSelectForScope?.addEventListener('change', syncOrgPickerScope);

  container.querySelector('#org-insp-form-cancel')?.addEventListener('click', () => {
    // 保态折叠（同 toggle）：取消 = 收起，保留已选与逐人填写内容；仅提交成功后才重置会话
    const panel = container.querySelector('#org-insp-form-panel');
    if (panel) panel.classList.add('hidden');
    const btn = container.querySelector('#btn-org-upload-insp');
    if (btn) btn.textContent = '上传考察表单';
  });

  container.querySelector('#org-insp-form-submit')?.addEventListener('click', async () => {
    const tfSelect = container.querySelector('#org-insp-tf-select');
    const tfId = tfSelect?.value;
    const tfOption = tfSelect?.selectedOptions[0];
    if (!tfId) { showToast('error', '请选择专班'); return; }

    const tfName = tfOption?.dataset.name || tfId;
    // R4-D04：专班考察必须落稳定父键 workgroupId（显示仍用 name 快照）。
    const workgroupId = tfOption?.dataset.workgroupId || `wg-taskforce-${tfId}`;
    const selectedIds = _orgInspPickerInstance ? _orgInspPickerInstance.getSelected() : [];
    if (selectedIds.length === 0) { showToast('error', '请选择人员'); return; }
    // P1-11：recordedBy 必须是真实登录人；失效会话拒绝写入（不落到支书 p13）。
    const actorId = currentUserId();
    if (!actorId) { showToast('error', '登录态已失效，请重新登录'); return; }

    const records = [];
    for (const personId of selectedIds) {
      const contentEl = container.querySelector(`#org-insp-content-${personId}`);
      const content = contentEl ? contentEl.value.trim() : '';
      if (!content) { showToast('error', `请填写 ${getPersonName(personId)} 的考察内容`); return; }

      records.push({
        id: generateId('insp'),
        sourceType: SourceType.TASKFORCE,
        activityId: null,
        workgroupId,              // R4-D04：父键（改名/同名不断链）
        taskforceId: tfId,        // 兼容快照
        sourceName: tfName,       // 仅展示快照
        personId,
        level: ParticipationLevel.DEEP_PARTICIPATE,
        content,                 // 2026-09-04 补齐 P1-5：考察内容入 content 字段（原误写 role）
        role: '深度参与者',       // role 恢复为角色标签（与 level deep 语义一致）
        recordedBy: actorId, // A1-2026-09-05：真实操作人（组织委员建档位临时承载专班上传，负责人位待另裁）
        recordedAt: new Date().toISOString(),
        status: 'pending',
      });
    }

    // 本位 nudge（2026-09-23 支书裁定 · 单一源 `components/ui/modal.js::confirmNudge`）：
    //   **专班考察的上传本位＝该专班承担人（组织者）**；组织委员在本台是「**建档汇总**」位
    //   （CF §D 考察管理表「专班考察：上传/修改：上传=专班实际负责人；组织委员=建档汇总，不直接录原始数据」）
    //   ⇒ 由本台代录时属**例外代办** ⇒ **写库前**弹一次确认（点「仍由我继续」才继续）。
    //   本位操作人（本人即该专班组织者）走原路径、零打扰。弹窗**必须点按钮才能关**；「取消」＝放弃本次上传。
    if (!isInspectionHomePosition(actorId, SourceType.TASKFORCE, workgroupId)) {
      const _homeOk = await confirmNudge({ nudgeKey: 'taskforce-upload', context: tfName });
      if (!_homeOk) return;
    }

    const allRecords = loadInspectionRecords();
    allRecords.push(...records);
    saveInspectionRecords(allRecords);

    showToast('success', `专班考察上传成功，共 ${records.length} 条记录，等待纪检委员确认`);
    _orgInspFormVisible = false;
    if (_orgInspPickerInstance) { _orgInspPickerInstance.destroy(); _orgInspPickerInstance = null; }
    // 2026-11-08 波次 C：同「首次打开」——提交成功后只刷新本件宿主，不替换整个人才库页。
    renderContent(ctx, container);
  });
}

function _renderOrgInspContentRows(selectedIds) {
  const rowsContainer = document.getElementById('org-insp-content-rows');
  if (!rowsContainer) return;

  if (selectedIds.length === 0) {
    rowsContainer.innerHTML = '';
    return;
  }

  // 保态（2026-09-14 批次 32）：同组长台考察上传——重建前收下已填内容，改选人员不清空已写内容
  const kept = {};
  rowsContainer.querySelectorAll('textarea[id^="org-insp-content-"]').forEach((t) => {
    kept[t.id.slice('org-insp-content-'.length)] = t.value;
  });

  rowsContainer.innerHTML = `
    <div class="text-xs font-bold text-gray-600 mb-2">逐人考察内容</div>
    <div class="space-y-2 max-h-60 overflow-y-auto">
      ${selectedIds.map(pid => {
        const name = getPersonName(pid) || pid;
        return `
          <div class="flex items-start gap-2">
            <span class="text-xs font-medium text-gray-700 min-w-[3rem] pt-2">${name}</span>
            <textarea id="org-insp-content-${pid}" class="input-flat-sm w-full resize-none" rows="2" placeholder="请填写考察内容描述">${esc(kept[pid] || '')}</textarea>
          </div>
        `;
      }).join('')}
    </div>
  `;
}
