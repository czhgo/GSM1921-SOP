// server/test/module-config-e2e.test.mjs — 支部模块停用 E2E（回炉 v3，对齐换组织向导，2026-09-09）
// 党委组织员(9000000001)登录 → 独立页 `/wizard.html`（换组织向导，步骤②「模块/块组合」）
// → 目标支部 br-b1 → 停用「活动管理」(calendar) 业务模块 → 保存本步（即时生效 + 留痕）
// → 支书(2300010001)工作台「活动管理」tab 消失、核心组「待办」仍固定
// → 党委台「恢复默认（全开）」→ 支书台刷新「活动管理」回归。
// 现行 UI 事实：原 #pc-branch-select/[data-pc-module]/#pc-save/#pc-reset 已并入向导；
//   业务模块 chips = data-wz-chip="module" data-id=<secretary 工作台 tab id>；
//   保存/恢复默认 = data-wz-act="save-step" data-step="2" / data-wz-act="reset-modules"。
// 自包含：createApp(:memory:) + seedDatabase + 账号密码登录。

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed.js';

let server, base, browser;

before(async () => {
  const app = createApp({ dbPath: ':memory:' });
  await seedDatabase(app.locals.db);
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true });
});
after(async () => {
  if (browser) await browser.close();
  if (server) {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});

async function newPage() {
  const page = await browser.newPage();
  await page.route('**://fonts.googleapis.com/**', (r) => r.abort());
  await page.route('**://fonts.gstatic.com/**', (r) => r.abort());
  await page.route('**://cdn.tailwindcss.com/**', (r) => r.abort());
  return page;
}
async function login(page, sid, urlPart) {
  await page.goto(`${base}/login.html`, { waitUntil: 'domcontentloaded' });
  await page.fill('#student-id', sid);
  await page.fill('#password', '123456');
  await Promise.all([
    page.waitForURL(`**/workspace/${urlPart}`, { timeout: 10000 }),
    page.click('button[type="submit"]'),
  ]);
  // P0-2 形态断言（2026-09-23 支书裁定「形态必须可断言」）：本文件真机用例必须在 API 形态下跑
  await page.waitForFunction(async () => (await import('/src/data/data-adapter.js?v=20261120a')).getRuntimeMode().source === 'api', null, { timeout: 20000 });
}
async function clickTab(page, sel, text) {
  await page.waitForFunction(({ s, t }) => {
    const b = [...document.querySelectorAll(s)].find(x => x.textContent.includes(t));
    return b && b.isConnected;
  }, { s: sel, t: text }, { timeout: 12000 });
  await page.evaluate(({ s, t }) => {
    [...document.querySelectorAll(s)].find(b => b.textContent.includes(t))?.click();
  }, { s: sel, t: text });
}

/** 直达换组织向导步骤②「模块/块组合」（目标支部 br-b1）
 *  2026-10-21 批次 501：党委台「支部管理」已不再挂 `#pc-wizard-host`（并入 branch-config 的 sections 只读），
 *  可切支部的 guided 向导在独立页 `/wizard.html`（D-825 起党委在该页可代配置）。 */
async function gotoWizardStep2(page) {
  // `?branch=br-b1` = 向导入口的目标支部（党委可切支部；不带则默认目录第一个支部）。
  // 目录行只有 summary（headerTitle），完整 config 由组件挂载时按支部补取（批次 501）。
  await page.goto(`${base}/wizard.html?branch=br-b1`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#wz-branch-select', { timeout: 15000 });
  await page.selectOption('#wz-branch-select', 'br-b1');
  await page.waitForFunction(() => document.querySelector('#wz-branch-select')?.value === 'br-b1', null, { timeout: 8000 });
  // 不在步骤②则「下一步」前进（草稿恢复可能在②，直接跳过）
  await page.waitForSelector('[data-wz-step]', { timeout: 10000 });
  for (let i = 0; i < 4; i++) {
    if (await page.$('[data-wz-chip="module"][data-id="calendar"]')) break;
    const next = await page.$('[data-wz-act="next"]');
    if (!next) break;
    await next.click();
    await page.waitForTimeout(250);
  }
  await page.waitForSelector('[data-wz-chip="module"][data-id="calendar"]', { timeout: 10000 });
}

/** chip 状态（2026-12-19 批次 715：P-6 后模块开关为表格式 checkbox 行——标签在同行首列，停用＝未勾选） */
function chipState(page, kind, id) {
  return page.evaluate(({ kind, id }) => {
    const b = document.querySelector(`[data-wz-chip="${kind}"][data-id="${id}"]`);
    if (!b) return null;
    const row = b.closest('tr');
    const label = row?.querySelector('td')?.textContent.trim() || '';
    const stateText = b.closest('label')?.querySelector('[data-wz-state]')?.textContent.trim() || '';
    return { label, stateText, dimmed: b.checked === false };
  }, { kind, id });
}

/** 等向导「保存本步/恢复默认」的 config PATCH 落库（确定性闭环） */
function configPatchPromise(page) {
  return page.waitForResponse(
    (r) => r.url().includes('/api/v1/branches/br-b1/config') && r.request().method() === 'PATCH',
    { timeout: 15000 },
  );
}

async function secretaryTabLabels(page) {
  return page.evaluate(() => [...document.querySelectorAll('.secretary-tab-btn')].map(b => b.textContent.trim()));
}
async function waitSecretaryTab(page, label) {
  await page.waitForFunction((l) => [...document.querySelectorAll('.secretary-tab-btn')].some(b => b.textContent.includes(l)), label, { timeout: 15000 });
}
async function waitNoSecretaryTab(page, label) {
  await page.waitForFunction((l) => {
    const btns = [...document.querySelectorAll('.secretary-tab-btn')];
    return btns.length > 0 && !btns.some(b => b.textContent.includes(l));
  }, label, { timeout: 15000 });
}

test('党委「支部配置」向导：停用业务模块 → 支书台消失（核心组仍在）→ 恢复默认回归', async () => {
  const party = await newPage();
  try {
    // ① 党委登录 → 支部配置（换组织向导）→ 步骤② 业务模块 chips（br-b1 默认全开）
    await login(party, '9000000001', 'party-committee');
    await gotoWizardStep2(party);
    const calOn = await chipState(party, 'module', 'calendar');
    assert.equal(calOn?.dimmed, false, '默认「活动管理」模块开启（不置灰）');
    assert.ok(calOn?.label.includes('活动管理'), `chips 展示模块名，实际：${calOn?.label}`);
    // 核心组（工作台页签）固定不可关：不应出现 core 可点 chip（today/todo/overview）
    const coreChip = await party.$('[data-wz-chip="module"][data-id="today"]');
    assert.equal(coreChip, null, '核心组「今天」非业务模块 chip（固定不可关）');

    // ② 停用「活动管理」(calendar) → 保存本步（PATCH /branches/br-b1/config）
    await party.click('[data-wz-chip="module"][data-id="calendar"]');
    const save1 = configPatchPromise(party);
    await party.click('[data-wz-act="save-step"][data-step="2"]');
    await save1;
    await party.waitForFunction(() => {
      const b = document.querySelector('[data-wz-chip="module"][data-id="calendar"]');
      const s = b?.closest('label')?.querySelector('[data-wz-state]')?.textContent.trim();
      return b && !b.checked && s === '停用';
    }, null, { timeout: 8000 });

    // ③ 支书(2300010001)登录支书台 →「活动管理」tab 消失、核心组「待办」仍固定（跨会话 = 服务端已持久化）
    const sec = await newPage();
    await login(sec, '2300010001', 'secretary');
    await waitNoSecretaryTab(sec, '活动管理');
    let labels = await secretaryTabLabels(sec);
    assert.ok(!labels.includes('活动管理'), `停用后支书台无活动管理，实际：${labels.join('/')}`);
    assert.ok(labels.includes('待办'), '核心待办仍固定');
    await sec.close();

    // ④ 党委台重进（reload）→ 停用态持久化（置灰仍读自服务端）
    await party.reload({ waitUntil: 'domcontentloaded' });
    await gotoWizardStep2(party);
    assert.equal((await chipState(party, 'module', 'calendar'))?.dimmed, true, '重进配置页：活动管理仍停用（持久化）');

    // ⑤ 恢复默认（全开）→ 支书台刷新「活动管理」回归
    // 2026-11-04 批次 533：恢复默认已从原生 confirm 改为 `confirmDanger` 确认面（SD-311），
    //   不再触发浏览器 dialog 事件；改为点确认面主按钮。
    const resetResp = configPatchPromise(party);
    await party.click('[data-wz-act="reset-modules"]');
    await party.waitForSelector('[data-nudge-confirm]', { timeout: 8000 });
    await party.click('[data-nudge-confirm]');
    await resetResp;
    await party.waitForFunction(() => {
      const b = document.querySelector('[data-wz-chip="module"][data-id="calendar"]');
      return b && b.checked;
    }, null, { timeout: 8000 });

    const sec2 = await newPage();
    await login(sec2, '2300010001', 'secretary');
    await waitSecretaryTab(sec2, '活动管理');
    labels = await secretaryTabLabels(sec2);
    assert.ok(labels.includes('活动管理'), `恢复默认后活动管理回归，实际：${labels.join('/')}`);
    await sec2.close();

    console.log('[module-config] 停用「活动管理」→ 支书台消失/核心组在 → 恢复默认回归 闭环通过');
  } finally {
    await party.close();
  }
});
