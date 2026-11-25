// server/test/block-config-ui-e2e.test.mjs — L3 S3 支部「工作流块」配置区 E2E（回炉 v3，对齐换组织向导，2026-09-09）
// 党委组织员登录 →「支部配置」tab（换组织向导 embed）→ 步骤②「模块/块组合」→ 目标支部 br-b1
// → 断言工作流块 manifest 目录 chips（含制度来源标签）
// → 停用 theme-party-day（data-wz-chip="wblock"）→ 保存本步 → reload 重进持久化（置灰）→ 恢复默认回归。
// 现行 UI 事实（2026-11-25 批次 637 · D-933：chip 堆叠改表格式）：
//   工作流块行 = `[data-wz-row="wblock"][data-id=<manifest blockId>]`，列＝块名 / 制度来源 / 启用 / 顺序；
//   启用开关 = 行内 `input[data-wz-chip="wblock"]`（checked=启用）；状态下 = 未勾选；写口不变
//   PATCH /branches/:id/config（config.blocks.workflowBlocks.hiddenBlockIds）。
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
async function loginParty(page) {
  await page.goto(`${base}/login.html`, { waitUntil: 'domcontentloaded' });
  await page.fill('#student-id', '9000000001');
  await page.fill('#password', '123456');
  await Promise.all([
    page.waitForURL('**/workspace/party-committee', { timeout: 10000 }),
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

/** 进换组织向导步骤②「模块/块组合」（目标支部 br-b1）
 *  2026-10-21 批次 501：可切支部的 guided 向导在独立页 `/wizard.html`（党委台「支部管理」不再挂 `#pc-wizard-host`）。 */
async function gotoWizardStep2(page) {
  // `?branch=br-b1` = 向导入口的目标支部；目录行只有 summary，完整 config 由组件挂载时按支部补取。
  await page.goto(`${base}/wizard.html?branch=br-b1`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#wz-branch-select', { timeout: 15000 });
  await page.selectOption('#wz-branch-select', 'br-b1');
  await page.waitForFunction(() => document.querySelector('#wz-branch-select')?.value === 'br-b1', null, { timeout: 8000 });
  await page.waitForSelector('[data-wz-step]', { timeout: 10000 });
  for (let i = 0; i < 4; i++) {
    if (await page.$('[data-wz-chip="wblock"]')) break;
    const next = await page.$('[data-wz-act="next"]');
    if (!next) break;
    await next.click();
    await page.waitForTimeout(250);
  }
  await page.waitForSelector('[data-wz-chip="wblock"]', { timeout: 10000 });
}

/** 读取工作流块表格行态（id/label/enabled） */
async function wblockChips(page) {
  return page.evaluate(() => [...document.querySelectorAll('[data-wz-row="wblock"]')].map((tr) => ({
    id: tr.dataset.id,
    label: (tr.querySelector('td')?.textContent || '').trim(),
    prov: (tr.querySelectorAll('td')[1]?.textContent || '').trim(),
    enabled: !!tr.querySelector('input[data-wz-chip="wblock"]')?.checked,
  })));
}
/** 等向导保存的 config PATCH 落库（确定性闭环） */
function configPatchPromise(page) {
  return page.waitForResponse(
    (r) => r.url().includes('/api/v1/branches/br-b1/config') && r.request().method() === 'PATCH',
    { timeout: 15000 },
  );
}

test('S3 工作流块配置区：manifest 目录呈现 → 停用保存 → 重进持久化 → 恢复默认', async () => {
  const party = await newPage();
  try {
    await loginParty(party);
    await gotoWizardStep2(party);

    // ① 工作流块 chips 呈现（manifest 目录 + 制度来源标签；默认全开无置灰）
    let chips = await wblockChips(party);
    assert.ok(chips.some(c => c.id === 'theme-party-day'), '主题党日块 chip 呈现');
    assert.ok(chips.some(c => c.id === 'taskforce'), '专班块 chip 呈现');
    const themeChip = chips.find(c => c.id === 'theme-party-day');
    const tfChip = chips.find(c => c.id === 'taskforce');
    assert.ok(themeChip.label.includes('主题党日组织块') && themeChip.prov.includes('通用制度'),
      `主题党日标注「通用制度」，实际：${themeChip.label} · ${themeChip.prov}`);
    assert.ok(tfChip.prov.includes('支部自创'), `专班块标注「支部自创」，实际：${tfChip.prov}`);
    assert.equal(chips.every(c => c.enabled), true, '默认全开（全部勾选）');

    // ② 停用 theme-party-day → 保存本步
    await party.click('[data-wz-chip="wblock"][data-id="theme-party-day"]');
    const save1 = configPatchPromise(party);
    await party.click('[data-wz-act="save-step"][data-step="2"]');
    await save1;
    await party.waitForFunction(() => {
      const b = document.querySelector('input[data-wz-chip="wblock"][data-id="theme-party-day"]');
      return b && b.checked === false;
    }, null, { timeout: 8000 });

    // ③ 重进配置页（reload，自服务端重读）→ theme-party-day 未勾选（持久化）
    await party.reload({ waitUntil: 'domcontentloaded' });
    await gotoWizardStep2(party);
    chips = await wblockChips(party);
    assert.equal(chips.find(c => c.id === 'theme-party-day')?.enabled, false, '停用持久化：重进后未勾选');
    assert.equal(chips.find(c => c.id === 'taskforce')?.enabled, true, '专班块保持启用');

    // ④ 恢复默认（全开）→ reload 重进回归
    // 2026-11-04 批次 533：恢复默认已从原生 confirm 改为 `confirmDanger` 确认面（SD-311），
    //   不再触发浏览器 dialog 事件；改为点确认面主按钮。
    const resetResp = configPatchPromise(party);
    await party.click('[data-wz-act="reset-modules"]');
    await party.waitForSelector('[data-nudge-confirm]', { timeout: 8000 });
    await party.click('[data-nudge-confirm]');
    await resetResp;
    await party.reload({ waitUntil: 'domcontentloaded' });
    await gotoWizardStep2(party);
    const afterReset = await wblockChips(party);
    assert.equal(afterReset.length > 0 && afterReset.every(c => c.enabled), true, '恢复默认后工作流块全开');

    console.log('[S3] 工作流块配置区: 表格式呈现 + 停用持久化 + 恢复默认 闭环通过');
  } finally {
    await party.close();
  }
});
