// role: [工程师]+[AI]
// 党委工作台「支部管理」页内区：支部配置 → 换组织向导（2026-09-06 支书 R3/R4：向导吸收合并原 party-config）
// **2026-10-04 批次 374（支书圈乙）：本模块不再注册为 tab**——`支部配置` 并入「支部管理」页内区
//   （管理 ⊃ 配置）⇒ 党委台 **7 → 6 页签**；导出 `mountPartyConfig({ wizardHost, deployHost })`，
//   **宿主 id `#pc-wizard-host` / `#pc-deploy-panel` 一字未改** ⇒ e2e / 台账选择器零改签（只换落点 tab）。
// 支书 2026-09-03 裁定：原「工作台配置」定位不对 + UI 过重 → 已移出支书日常台收拢党委台；本次再升级为
// 5 步引导式「换组织向导」（组织信息/模块块组合/角色分工/术语制度+工作单/验证与重置），
// 裸开关清单收进步骤②；主体渲染下沉共享组件 components/governance/wizard/org-setup-wizard.js
// （party-config 内容区 与 wizard.html 独立页 同源，防止两处未同步的情况）。
// 权限：党委台仅 party-staff 进入（canSwitchBranch 任意支部）；现任支书走独立页 wizard.html?branch=
// 写口：branch 服务既有校验语义（config 写口 = party-staff / 本支部现任支书）+ 即时生效留痕。

import { AuthStore } from '../../../services/core/auth.js?v=20261120a';
import { mountOrgSetupWizard } from '../../../components/governance/wizard/org-setup-wizard.js?v=20261120a';
import { getAuthToken, getApiBaseUrl, getDataSource } from '../../../data/data-adapter.js?v=20261120a';
import { describeWriteError, escHtml } from '../../../core/base/utils.js?v=20261120a';

// ════════════════════════════════════════════════════════════════
//  「部署与对接」面板（2026-09-29 批次 273 新增）
//  由来（支书）：「能不能用一个 wizard 界面，让我可以配置需要改变的内容！」
//  档位 = **A（只读状态 ＋ 可复制配置）**：
//    · 逐项显示「已配 / 未配」（服务端 `GET /api/v1/setup/setup-status` 只回**有没有**，**绝不回值**）；
//    · 列出「**你还需要改什么**」＋每条的怎么办；
//    · 给一段**可一键复制**的环境变量模板（只有键名与占位，不含任何真实值）；
//    · 密钥（口令等）**不入库、不回显**——这是本档的安全底线。
//  为什么放这里：党委台「支部配置」**只有 party-staff 能进**（服务端同门），且这是**部署期**用的东西，
//    不该出现在支部日常台。（刻意不做成新 tab/新页面：避免动页面与页签计数类守卫。）
// ════════════════════════════════════════════════════════════════
async function renderDeployPanel(host) {
  if (!host) return;
  if (getDataSource() !== 'api' || !getAuthToken()) {
    host.innerHTML = `<p class="text-sm text-gray-600">部署与对接仅在服务端形态可用；当前使用演示数据。</p>`;
    return;
  }
  host.innerHTML = `<p class="text-sm text-gray-600" role="status">正在读取当前配置…</p>`;
  let data;
  try {
    const resp = await fetch(`${getApiBaseUrl()}/api/v1/setup/setup-status`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    });
    if (!resp.ok) {
      let body = null;
      try { body = await resp.json(); } catch { body = null; }
      const error = new Error(body && typeof body.error === 'string' ? body.error : '');
      error.status = resp.status;
      error.type = resp.status === 401 ? 'AuthError'
        : resp.status === 403 ? 'PermissionError'
        : 'ApiError';
      error.body = body;
      throw error;
    }
    data = await resp.json();
  } catch (e) {
    // 401 / 403 才说权限；5xx 说稍后重试——状态码与原始异常一律不上界面（describeWriteError 单一源）
    host.innerHTML = `<p class="text-sm text-red-700" role="alert">读取失败：${escHtml(describeWriteError(e))}</p>`;
    return;
  }

  const bad = (data.checklist || []).filter((c) => !c.ok);
  // ⚠ 必须转义：`envTemplate` 里满是 `<强口令>` 这类占位符，直接进 innerHTML 会被浏览器当成标签**吃掉**
  //   （2026-09-29 批次 273 自查发现）。只转这三个字符即可，`<pre>` 里不需要更复杂的转义。
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const row = (label, okv, extra = '') =>
    `<li class="flex items-start gap-2 py-1"><span>${okv ? '✅' : '⚠'}</span>`
    + `<span class="text-gray-700">${label}</span>${extra ? `<span class="text-gray-500">${extra}</span>` : ''}</li>`;

  host.innerHTML = `
    <div class="space-y-4">
      <p class="text-xs text-gray-500">部署与对接 · 只读自查（密钥一概不回显）</p>
      <p class="font-title-cn text-base font-bold text-gray-800 mt-0.5">
        ${bad.length === 0 ? '全部就绪' : `还需处理 ${bad.length} 项`}</p>

      <ul class="text-xs mt-2">
        ${row(`运行形态 ${data.deploy.appEnv}`, data.deploy.appEnv === 'production', `Node ${data.deploy.node}`)}
        ${(data.checklist || []).map((c) => row(c.short || c.label, c.ok)).join('')}
      </ul>

      ${bad.length ? `<details class="rounded border border-amber-200 bg-amber-50 p-3">
        <summary class="text-xs font-bold text-[var(--status-warning-text)] cursor-pointer">逐项怎么改（${bad.length}）</summary>
        <ol class="text-xs text-amber-900 mt-1 list-decimal pl-5 space-y-1">
          ${bad.map((c) => `<li><b>${c.short || c.label}</b> · ${c.howto}</li>`).join('')}
        </ol></details>` : ''}

      <p class="mt-3 text-xs text-gray-600">库里现状：党委 ${data.db.partyStaff} · 支部 ${data.db.branches} ·
         已归属 ${data.db.members} · 待确认归属 ${data.db.unassigned} · 历史账号残留 ${data.db.demoAccounts} · 库表 v${data.db.schemaVersion}</p>

      <details>
        <summary class="text-xs text-gray-600 cursor-pointer">环境变量模板（可复制）</summary>
        <p class="text-xs text-gray-500 mt-1">${data.codeHint || ''}</p>
        <button id="pc-copy-env" class="btn-outline mt-2 text-xs px-3 py-1.5">
          复制环境变量模板</button>
        <span id="pc-copy-msg" class="text-xs text-green-700 ml-2"></span>
        <pre class="mt-2 text-xs leading-5 bg-gray-50 border border-gray-200 rounded p-2 overflow-x-auto">${esc(data.envTemplate)}</pre>
      </details>
    </div>`;

  const btn = host.querySelector('#pc-copy-env');
  if (btn) {
    btn.addEventListener('click', async () => {
      const msg = host.querySelector('#pc-copy-msg');
      try {
        await navigator.clipboard.writeText(data.envTemplate || '');
        if (msg) msg.textContent = '已复制（粘到 /etc/gsm1921.env 再把 <…> 换成你的值）';
      } catch {
        if (msg) msg.textContent = '浏览器不允许自动复制，请手动选中上面的文本';
      }
    });
  }
}

/** 段落挂载（**2026-10-04 批次 374 · 支书圈乙**：`支部配置` 并入「支部管理」页内区 ⇒ 本模块**不再注册为 tab**）。
 *  宿主由调用方给（`branches-tab.js` 的「支部配置」卡内）；**`#pc-wizard-host` / `#pc-deploy-panel` id 一字未改**
 *  ⇒ e2e / 台账选择器零改签（只换落点 tab）。部署与对接面板与向导**并列**、挂在最后（不动既有 DOM 顺序）。 */
export function mountPartyConfig({ wizardHost, deployHost, branchId = null, navigationMode = 'guided', canSwitchBranch = true } = {}) {
  renderDeployPanel(deployHost);
  if (!wizardHost) return;
  // 党委台能力仅 party-staff 可见；组件内再按 actor 角色兜底（非 party-staff 渲染无权限卡）
  const me = (typeof AuthStore?.getCurrentUser === 'function') ? AuthStore.getCurrentUser() : null;
  mountOrgSetupWizard(wizardHost, {
    actor: { personId: me && (me.personId || me.id), role: me ? me.role : '' },
    canSwitchBranch,
    branchId,
    embed: true,
    navigationMode,
  });
}
