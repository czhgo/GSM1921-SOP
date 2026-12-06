// server/test/filter-row.test.mjs — 筛选行与表格样式单一源（2026-09-14 批次 27）
// 两层法（DATA_CONSISTENCY_CHECKLIST §0）：
//   结构层 S1–S7：静态扫描防回潮
//     S1 类族在位（styles.css 必须定义 .lf-* 与 .data-table 族）
//     S2 唯一检索引擎不得再出现 chip 分面（改下拉）
//     S3 全站表格只允许 .data-table 一种类（2026-09-14 批次 39：原专用 .vs-matrix 已并入矩阵单一源）
//     S4 表头/单元格重复声明不得回潮（各表勿再各写一遍）
//     S5 单档统一（清 10px 下拉死规则 / 触发器不再补 h-8）
//     S6 筛选行禁 chip（声明 .lf-bar 的文件不得用 .chip-option）
//     S7 自写搜索框必须落在 .lf-kw（筛选行载体单一源）
//     S8 分页控件单一源（.page-btn / .page-num；当前页 .is-current，禁借 .chip-accent-on）
//     S9 选人载体：select 列人名只允许「任命 / 指派到人」四处例外（§4.13 语义两分）
//     S10 分页内置统一引擎（凡经引擎渲染的表一律分页；翻页控件走 .page-btn/.page-num 单一源）
//     S11 翻页标记单一源（class="page-btn"/"page-num" 只允许由 components/ui/pager.js 产出）
//     S12 手写表格收敛台账（`<table` 只允许出现在登记在案的位置）
//   口径层 D1：单档口径同源（.lf-btn / .data-table / .input-flat 全站只剩 38px 高 × 13px 字一套）
//   口径层 D2：档位算式显式（内边距 + 显式行高 + 边框 = 38），禁靠 UA 或 CDN 工具类给行高
// node-only（不启浏览器）：纯静态扫描 + 样式文本解析。
//
// 例外说明：docs/help.html 的 <table class="doc-table"> 属帮助页专用文档样式（支书裁定帮助页
//   可独立于工作台设计系统），不在本守卫范围内；本守卫只扫 docs/src（工作台应用层）。

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC_DIR = join(ROOT, 'docs', 'src');
const CSS = join(SRC_DIR, 'styles.css');

function walkJs(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkJs(full, out);
    else if (name.endsWith('.js')) out.push(full);
  }
  return out;
}

const rel = (f) => f.slice(SRC_DIR.length + 1).replace(/\\/g, '/');
const read = (f) => readFileSync(f, 'utf8');
const lines = (f) => read(f).split(/\r?\n/);

// ── 结构层 ──────────────────────────────────────────────────────────

test('S1 筛选行与表格类族在 styles.css 单一源在位', () => {
  const css = read(CSS);
  for (const cls of ['.lf-bar', '.lf-kw', '.lf-select', '.lf-btn']) {
    assert.ok(css.includes(cls), `styles.css 须定义筛选行类族 ${cls}（各表不得再各写一套 flex/padding）`);
  }
  assert.ok(css.includes('.data-table'), 'styles.css 须定义表格类族 .data-table');
  for (const sel of ['.data-table thead tr', '.data-table th', '.data-table tbody tr', '.data-table td']) {
    assert.ok(css.includes(sel), `表格单一源须含 ${sel}（表头/行线/悬停/内边距口径）`);
  }
});

test('S2 统一检索引擎的分面：两形态（默认下拉；chip 须走 .chip-option 单一源）', () => {
  // ⚠ 2026-10-01 批次 319（支书裁定「这个筛选器请全面移除。我 prefer div 这种格式。但是可以用 span
  //   这样的小胶囊」＋「**具体问题一定要具体分析**」）：**本条取代**原「分面一律下拉、引擎不得引用
  //   chip 类」（2026-09-14 批次 27 裁定）。引擎现按 `facetStyle` 渲染两形态：`dropdown`（**默认**，
  //   未迁移页原样）与 `chip`（**逐页 opt-in**）。本条**仍守**的边界：① 形态开关必须在位（防「悄悄
  //   改默认」无人察觉）；② 不得自造第二套胶囊类名——胶囊本体统一复用表单多选的 `.chip-option` /
  //   `.chip-accent-on`（＝判据·甲 的「选中态随主题色」）。
  const src = read(join(SRC_DIR, 'components', 'ui', 'list-filter.js'));
  assert.match(src, /facetStyle/, '分面须有形态开关 facetStyle（默认 dropdown；chip 逐页 opt-in）');
  assert.match(src, /class="input-flat text-xs lf-select"/, 'dropdown 形态须仍为 .lf-select 下拉');
  assert.match(src, /class="btn-tab chip-option/, 'chip 形态须复用 .chip-option 单一源类（且族类 btn-tab 在前，B4 棘轮）');
  assert.ok(!/lf-chip/.test(src), '不得自造第二套胶囊类名（lf-chip）；胶囊统一复用 .chip-option');
  assert.match(src, /\.lf-bar/, '检索条容器须用 .lf-bar 单一源');
  assert.match(src, /<table class="data-table/, '结果区表格须用 .data-table 单一源');
});

test('S3 全站表格只用单一源类（.data-table）', () => {
  // 原状：8 张真表格各写一遍 w-full text-xs / w-full text-left，表头三套模式并存 → 必收敛。
  // 批次 39：原「专用 .vs-matrix」已并入 relation-matrix，全站表格类族收成 .data-table 一套，白名单不再保留第二项。
  const ALLOW = new Set(['data-table']);
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    lines(f).forEach((line, i) => {
      for (const m of line.matchAll(/<table\s+class="([^"]*)"/g)) {
        const cls = m[1].split(/\s+/).filter(Boolean);
        if (!cls.length || !ALLOW.has(cls[0])) offenders.push(`${rel(f)}:${i + 1} class="${m[1]}"`);
      }
    });
  }
  assert.deepEqual(offenders, [], '表格 class 必须以 data-table 打头；行内不得再补 w-full/text-xs，也不得再自造专用表格类');
});

test('S4 表头/单元格重复声明不得回潮', () => {
  const BAD = [
    /py-2 px-3 text-left text-gray-500 font-medium/,      // 旧表头模式 A
    /<th class="py-/,                                      // 任何仍带内边距档的表头
    /<td class="(py-2 px-3|py-1\.5 px-3|px-2 py-1\.5)/,    // 旧单元格内边距档
    /border-b border-gray-50 hover:bg-gray-50/,            // 行线/悬停重复声明
  ];
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    lines(f).forEach((line, i) => {
      const t = line.trimStart();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return; // 注释里的历史说明不算
      for (const re of BAD) if (re.test(line)) offenders.push(`${rel(f)}:${i + 1}`);
    });
  }
  assert.deepEqual([...new Set(offenders)], [], '表格内边距/行线/悬停一律由 .data-table 提供，各表勿再重复声明');
});

test('S5 控件档位唯一：清 10px 下拉死规则 + 触发器不再补 32px', () => {
  const css = read(CSS);
  assert.ok(!/select\.input-flat\.text-\\\[10px\\\]/.test(css) && !/\.cs-trigger\.input-flat\.text-\\\[10px\\\]/.test(css),
    'styles.css 不得残留 text-[10px] 下拉档死规则（已被规范禁止；大字模式字号覆盖规则不属此列）');
  const cs = read(join(SRC_DIR, 'components', 'ui', 'custom-select.js'));
  assert.ok(!/classList\.add\('h-8'\)/.test(cs),
    '下拉触发器不得再补 h-8（32px）——须与 input-flat 同为 38px，否则同排底部错位');
});

test('S6 筛选行分面胶囊只许经引擎 opt-in（页面不得自写 .chip-option）', () => {
  // ⚠ 2026-10-01 批次 319（支书裁定「推翻筛选行禁 chip」）**取代**原「筛选行一律下拉、禁止分面 chip」
  //   （2026-09-14 批次 27 裁定）。**新边界**：chip 只能由 `ui/list-filter.js` 按 `facetStyle: 'chip'`
  //   渲染（引擎＝单一源，**豁免本检查**）；**页面侧仍不得自写** `.chip-option`——自写即绕过引擎，
  //   等于回到「各页手写筛选」。表单内多选仍归 `FORM_ALLOW` 两处（那属**表单域**，不属筛选行）。
  const ENGINE = 'components/ui/list-filter.js';
  const FORM_ALLOW = new Set([
    'entries/tabs/secretary/assign-tab.js',       // 赋权管理：工作程序/工作方法多选
    'entries/tabs/secretary/notification-tab.js', // 通知受众多选
  ]);
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    const r = rel(f);
    const src = read(f);
    if (!src.includes('lf-bar')) continue;
    if (FORM_ALLOW.has(r) || r === ENGINE) continue;
    lines(f).forEach((line, i) => {
      if (/chip-option/.test(line)) offenders.push(`${r}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [], '筛选行内的分面胶囊须经引擎 facetStyle: chip 渲染，页面不得自写 .chip-option');
});

test('S7 自写搜索框须落在 .lf-kw（筛选行载体单一源）', () => {
  // 防回潮：新增的筛选搜索框若自写 flex-1 min-w-[140px] 就会重新长出第二套载体。
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    if (rel(f) === 'components/governance/pickers/person-picker.js') continue; // 选人器内嵌搜索（表单内，非筛选行）
    lines(f).forEach((line, i) => {
      if (!/input-flat/.test(line)) return;
      if (!/placeholder="搜索/.test(line)) return;
      if (/lf-kw/.test(line)) return;
      offenders.push(`${rel(f)}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [], '筛选行搜索框须写 class="input-flat text-xs lf-kw"');
});

test('S8 分页控件单一源（禁借 chip 选中态）', () => {
  // 原状 6 处分页控件形态不一（26 / 32px），其中四处借 .chip-accent-on 表当前页——
  // 该类的 !important 反而掩盖了「当前页按钮缺基础边框与底色」，且 chip 语义被挪用。
  const css = read(CSS);
  for (const cls of ['.page-btn,', '.page-num {', '.page-num.is-current {']) {
    assert.ok(css.includes(cls), `styles.css 须定义分页类族（缺 ${cls}）`);
  }
  assert.ok(!/html\.theme-dark \.qv-page-btn/.test(css),
    '分页控件颜色取主题变量即可，不应再有 .qv-page-btn 深色覆盖补丁');
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    lines(f).forEach((line, i) => {
      if (/page-btn|page-num/.test(line) && /chip-accent-on/.test(line)) offenders.push(`${rel(f)}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [], '分页控件不得再借 .chip-accent-on 表当前页（应写 .page-num.is-current）');
});

// S9（2026-09-14 批次 31，支书裁定）
// §4.13 原写「禁止用 select 下拉罗列人名」，而全站实测有 4 处仍在用下拉列人名，且其中两处是
//   「支委角色 或 具体成员」的混合指派（分工到人 / 落实责任人），硬换 PersonPicker 会丢掉
//   「按角色指派」这一档。支书裁定把口径写成**语义两分**（选名单成员 → PersonPicker；
//   任命 / 指派到人 → 允许下拉），据实登记 3 处例外并锁白名单，禁新代码再长出第 4 处。
test('S9 选人载体：用 select 列人名的只允许「任命 / 指派到人」三处例外（详见 DESIGN_SYSTEM §4.13）', () => {
  const ALLOW = new Set([
    'components/governance/wizard/org-setup-wizard.js',                // 换组织向导内任命
    'entries/tabs/secretary/workforce-panel.js',     // 支书台分工到人（角色 或 到人）
    'components/governance/panels/resolution-followup-manager.js',     // 决议落实责任人（同口径）
  ]);
  // 判据：某行 `<option>` 的内容直接插值「人名变量」（p / m / person / member 的 .name）。
  // 注：不可按「文件里既有 <select> 又有人源」判——那样会把「下拉选活动/类型 + 同一文件另有
  //     PersonPicker / 姓名展示」的正常页面全判为违规（实测 8 处假阳性），故必须逐行看选项内容。
  const OPT_NAME = /<option[^>]*>\$\{[^}]*\b(p|m|person|member)\.name\b/;
  const readByRel = (r) => read(join(SRC_DIR, ...r.split('/')));
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    const r = rel(f);
    if (ALLOW.has(r)) continue;
    lines(f).forEach((line, i) => {
      if (OPT_NAME.test(line)) offenders.push(`${r}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [],
    `select 列人名只允许 §4.13 登记的四处例外；新代码请改用 PersonPicker（选名单成员）或先登记例外：\n${offenders.join('\n')}`);
  // 白名单防僵尸：四处若已不再用下拉列人名，须从白名单移除（否则白名单会长期掩盖回潮）
  const stale = [...ALLOW].filter((r) => !lines(join(SRC_DIR, ...r.split('/'))).some((l) => OPT_NAME.test(l)));
  assert.deepEqual(stale, [], `以下文件已不再用下拉列人名，应从 S9 白名单移除：\n${stale.join('\n')}`);
});

// S10（2026-09-14 批次 34，支书实报「涉及人/活动等可能无限增长的表格仍有部分没分页」）
// 判据：分页必须是**引擎级能力**（一处实现、N 处受益），而不是各页各写一版；
//   凡经 renderFilteredList 渲染的表一律分页（禁调用点私自关掉），翻页控件走 .page-btn/.page-num 单一源。
test('S10 分页内置统一引擎（翻页控件单一源；调用点不得私自关掉分页）', () => {
  const src = read(join(SRC_DIR, 'components', 'ui', 'list-filter.js'));
  const pager = read(join(SRC_DIR, 'components', 'ui', 'pager.js'));
  assert.match(src, /pageSize:\s*10/, '统一引擎须内置分页缺省 10 条/页');
  assert.match(pager, /data-lf-page/, '翻页控件单一源（pager.js）须渲染翻页控件（data-lf-page）');
  assert.match(pager, /class="page-btn"|class="page-num/, '翻页控件须走 .page-btn / .page-num 单一源（批次 28）');
  assert.ok(pager.includes('if (pages <= 1)'), '页数 ≤1 须不渲染翻页控件（小表零负担）');
  // ⚠ 2026-10-01 批次 319：原断言「引擎不得出现 .chip-accent-on」是**筛选行禁 chip 时代的产物**——
  //   该禁令已由支书同日推翻（分面胶囊＝合法用途）⇒ 本断言的**真实意图收窄为「分页位不得借它」**
  //   （同 S8 口径）。引擎内该类的唯一合法落点＝分面胶囊的选中态（`facetStyle: 'chip'`）。
  assert.ok(!/chip-accent-on/.test(pager), '翻页控件不得借 .chip-accent-on 表当前页（应写 .page-num.is-current）');
  assert.ok(!/page[^\n]{0,60}chip-accent-on|chip-accent-on[^\n]{0,60}page/.test(src),
    '引擎不得把 .chip-accent-on 用于分页位（该类只许用于分面胶囊选中态）');
  // 调用点不得私自关掉分页：全站 renderFilteredList 调用点零 `pageSize: 0`
  const optOut = [];
  for (const f of walkJs(SRC_DIR)) {
    const text = read(f);
    if (!/renderFilteredList\(/.test(text)) continue;
    text.split(/\r?\n/).forEach((line, i) => {
      if (/pageSize:\s*0\b/.test(line)) optOut.push(`${rel(f)}:${i + 1}`);
    });
  }
  assert.deepEqual(optOut, [], `经统一引擎渲染的表一律分页；如需例外须先在规范里登记：\n${optOut.join('\n')}`);
});

// S11（2026-09-14 批次 38，支书裁定「分页须是引擎级能力，不得各页各写一版」）
// 判例：批次 34 把分页做进引擎后，全站**仍有 6 处手写翻页控件**（归档库 / 反馈列表 / 查询视图 /
//   成员活动列表 / 考勤总表 / 支书台反馈），形态与类名各写一遍（.archive-page-btn / .issue-page-btn /
//   .qv-page-btn / .feedback-page-btn / .visitor-act-page-btn / att-table-prev…）——即「能力散落在调用点」。
// 判据：翻页**标记**（class="page-btn" / class="page-num"）全站只允许由 components/ui/pager.js 产出；
//   消费方只能读 `[data-lf-page]`，不得自带标记字面量。
test('S11 翻页标记单一源：page-btn / page-num 只允许由 components/ui/pager.js 产出', () => {
  const ALLOW = new Set(['components/ui/pager.js']);
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    const r = rel(f);
    if (ALLOW.has(r)) continue;
    lines(f).forEach((line, i) => {
      const t = line.trimStart();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return; // 注释里的历史说明不算
      if (/class="page-btn"|class="page-num/.test(line)) offenders.push(`${r}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [],
    `翻页标记须由 components/ui/pager.js 单一源产出（消费方只读 [data-lf-page]）：\n${offenders.join('\n')}`);
  // 防僵尸：单一源本身须仍在产出标记
  //   2026-09-30 批次 297-2 改准判据：族谱归一后「按钮必须带族类」（`button-system-guard::B4`）
  //   ⇒ 标记类不再独占 class 属性（现形如 `class="page-btn btn-tab"`）。**判据本意不变**
  //   （`page-btn` 仍须由本文件产出），只把「紧跟引号」放宽为「后接空白或引号」。
  const pager = read(join(SRC_DIR, 'components', 'ui', 'pager.js'));
  assert.match(pager, /class="page-btn[\s"]/, 'pager.js 须仍产出翻页标记（否则白名单掩盖了回潮）');
});

// S12（2026-09-14 批次 39）
// 判例：批次 37 全量审计时发现「未接引擎的手写渲染」仍有 13 处以上（表格 4 处 + 卡片列表 9 处以上），
//   其中表格各自手写 `<table>` 外壳——即「表格渲染能力散落在调用点」。
// 判据：全站 `<table` 只允许出现在**登记在案**的位置；新写一处表必须先进本台账（而不是各页各写一遍）。
test('S12 手写表格收敛台账：`<table` 只允许出现在登记在案的位置', () => {
  const ALLOW = new Map([
    ['components/ui/list-filter.js', '统一检索引擎（表格模式单一源：.data-table 外壳由本件产出）'],
    ['components/ui/relation-matrix.js', '「人 × 项目」矩阵单一源'],
    ['entries/tabs/disc/attendance-tab.js', '考勤明细（导出 / 打印专用明细表；分页已走单一源 pager.js）'],
    ['entries/tabs/secretary/group-progress-tab.js', '党小组清单（行数＝党小组数，天然有界）'],
    ['entries/tabs/party-committee/branches-tab.js', '党委支部目录（角色范围固定，行表数据采用统一 .data-table 样式）'],
    ['entries/pages/branch-readonly-entry.js', '党委只读支部名册（规模可达 50 人，统一 .data-table 样式并提供检索分页）'],
    ['components/governance/pickers/person-profile-sections.js', '档案内嵌 list 字段表：字段级嵌套表，非独立数据视图；使用 .data-table 单一源类'],
    ['components/governance/views/work-overview.js', '工作概况条线表：六行固定条线，天然有界；使用 .data-table + tableHeadHtml'],
    ['components/governance/wizard/org-setup-wizard.js', '换组织向导第②步 3 张配置表（模块 14 / 产出块 4 / 工作流 6，行数有界）；暂不迁引擎，见 D-940'],
  ]);
  const offenders = [];
  for (const f of walkJs(SRC_DIR)) {
    const r = rel(f);
    if (ALLOW.has(r)) continue;
    lines(f).forEach((line, i) => {
      const t = line.trimStart();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return; // 注释里的历史说明不算
      if (/<table\b/.test(line)) offenders.push(`${r}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [],
    `新写的表格须先进 S12 台账（或接入 list-filter / relation-matrix 单一源）：\n${offenders.join('\n')}`);
  // 防僵尸：台账里的位置须确实仍是手写表，否则应从台账移除
  const stale = [...ALLOW.keys()].filter((r) => !read(join(SRC_DIR, ...r.split('/'))).includes('<table'));
  assert.deepEqual(stale, [], `以下位置已不再手写表格，应从 S12 台账移除：\n${stale.join('\n')}`);
});

// ── 口径层 ──────────────────────────────────────────────────────────

test('D1 单档口径同源：全站只剩「40px 控件 / 13px 字」一套（2026-10-23 Task 6 抬档）', () => {
  const css = read(CSS);
  // 2026-10-23 批次 506：控件档由 38 抬到 40（内边距 8+8 ＋ 行高 22 ＋ 边框 2），
  //   `.lf-btn` 按位置取 36（8+8+18+2），不再写死 height。
  assert.match(css, /\.lf-btn\s*\{[^}]*padding:\s*8px 10px/, '.lf-btn 内边距须为 8px 10px（36px 档的推导源）');
  assert.match(css, /\.lf-btn\s*\{[^}]*line-height:\s*18px/, '.lf-btn 须显式声明行高 18px（8+8+18+2=36）');
  assert.match(css, /\.data-table\s*\{[^}]*font-size:\s*0\.8125rem/, '.data-table 字号须与全站正文同（0.8125rem）');
  assert.match(css, /\.data-table\s*\{[^}]*line-height:\s*1\.25rem/, '.data-table 行高须为 1.25rem（13px 正文配 20px 行高）');
  assert.match(css, /\.lf-btn\s*\{[^}]*font-size:\s*0\.8125rem/, '.lf-btn 字号须为 0.8125rem');
  // 输入框档：上下 8px + 行高 22px + 边框 2px = 40px
  assert.match(css, /\.input-flat\s*\{[^}]*padding:\s*8px 16px/, '输入框须为 8px 16px 内边距（40px 档）');
  assert.match(css, /\.input-flat\s*\{[^}]*line-height:\s*22px/, '输入框须显式声明行高 22px（8+8+22+2=40）');
  // 并档断言：旧的「第二档」数值不得回潮（34px 控件 / 12px 表格正文 / 14px 表单控件）
  assert.ok(!/\.lf-btn\s*\{[^}]*height:\s*34px/.test(css), '不得残留 34px 旧档（批次 33 已并档）');
  assert.ok(!/\.data-table\s*\{[^}]*font-size:\s*0\.75rem/.test(css), '不得残留 12px 表格正文（批次 33 已并为 13px）');
  assert.ok(!/\.input-flat\s*\{[^}]*font-size:\s*0\.875rem/.test(css), '不得残留 14px 表单控件（批次 33 已并为 13px）');
});

// D2（2026-09-14 批次 31；批次 33 并为单档 38px）
// 病灶：S1–S8 与 D1 只比对「CSS 里写的数字」，而实际渲染高度由
//   「内边距 + 行高 + 边框」算出——行高一项原先没显式声明，靠 UA 默认或 Tailwind CDN 的
//   text-* 工具类提供：环境一变（离线、CDN 被挡、裸 input 取继承行高）就退化，
//   同一表单内曾实测出 42 / 43 / 47 三值并存（触发器 43、无 text 类的裸输入框 47）。
//   故把算式本身锁死：五处载体的高度必须由显式行高算出，且等于规范档位。
test('D2 档位算式显式（内边距 + 显式行高 + 边框 = 40），禁靠 UA 或 CDN 工具类给行高', () => {
  // 去注释：说明文字里含「行高」「38px」等字样，不剥掉会被当成声明误读
  const css = read(CSS).replace(/\/\*[\s\S]*?\*\//g, ' ');
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const bodyOf = (sel) => {
    const m = css.match(new RegExp(`(?:^|[}\\n;])\\s*${escRe(sel)}\\s*\\{([^}]*)\\}`));
    return m ? m[1] : null;
  };
  const decl = (body, prop) => {
    const m = body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
    return m ? m[1].trim() : null;
  };
  const num = (v) => {
    const s = String(v).trim();
    const n = parseFloat(s);
    return /rem\b/.test(s) ? Math.round(n * 16) : Math.round(n); // rem 按根字号 16px 折算
  };
  const vpad = (body) => {
    const top = decl(body, 'padding-top');
    const bottom = decl(body, 'padding-bottom');
    if (top && bottom) return [num(top), num(bottom)];
    const sh = decl(body, 'padding');
    if (!sh) return null;
    const parts = sh.split(/\s+/).map(num);
    return [parts[0], parts.length >= 3 ? parts[2] : parts[0]];
  };

  const CASES = [
    ['.input-flat', 40, '表单输入框'],
    ['input.input-flat.text-xs', 40, '筛选行关键词框'],
    ['select.input-flat.text-xs', 40, '原生下拉'],
    ['.cs-trigger.input-flat', 40, '下拉触发器'],
    ['.cs-trigger.input-flat.text-xs', 40, '下拉触发器（带 text-xs 类名）'],
  ];
  const bad = [];
  for (const [sel, want, label] of CASES) {
    const b = bodyOf(sel);
    if (!b) { bad.push(`${sel}（${label}）未在 styles.css 定义`); continue; }
    const lh = decl(b, 'line-height');
    const vp = vpad(b);
    if (!vp) { bad.push(`${sel}（${label}）未声明内边距`); continue; }
    if (!lh) {
      bad.push(`${sel}（${label}）未显式声明 line-height —— 高度将随 UA / CDN 工具类变动`);
      continue;
    }
    const h = num(lh) + vp[0] + vp[1] + 2; // 边框上下各 1px
    if (h !== want) bad.push(`${sel}（${label}）算式得 ${h}px，应为 ${want}px（内边距 ${vp[0]}/${vp[1]} + 行高 ${num(lh)} + 边框 2）`);
  }
  assert.deepEqual(bad, [], `档位算式须与规范一致，两载体同式：\n${bad.join('\n')}`);
});

// D3（2026-09-15 批次 47-B，支书特批第 6 次改 styles.css）
// 病灶（支书实报「人作首列的表格字体很小」）：表格正文 13px 只声明在 `<table>`（`.data-table`）上，
//   数据格**继承**它；而 workspace 页依赖 CDN Tailwind，其 `.text-xs`(12px) 与本文件同特异性（0,1,0），
//   CDN 注入的样式表在 styles.css 之后 → 数据格挂 `class="text-xs"` 时**生产环境实际渲染 12px**。
//   继承永远输给直接声明，故单档必须**直接声明到 th/td 上**（特异性 0,1,1 > 单类工具类），
//   这样不论 Tailwind 在场与否，渲染一致——这也是「离线真机量测」重新有效的前提。
test('D3 表格单档须直接声明到 th/td（禁只靠 <table> 继承，防 CDN 工具类压过）', () => {
  const css = read(CSS);
  const m = /\.data-table\s+th\s*,\s*\.data-table\s+td\s*\{([^}]*)\}/.exec(css);
  assert.ok(m, 'styles.css 须有 `.data-table th, .data-table td { … }` 规则（单档直接声明）');
  const body = m[1];
  assert.match(body, /font-size:\s*0\.8125rem/, 'th/td 须直接声明 font-size: 0.8125rem（13px，单档）');
  assert.match(body, /line-height:\s*1\.25rem/, 'th/td 须直接声明 line-height: 1.25rem（20px）');
});

// S13（2026-09-15 批次 47-B）：数据格**元素自身**不得挂小字类。
// 口径：「辅助小字」只允许出现在单元格**内部**（副标题 / 徽标），一旦挂到 `<td>`/`<th>` 自身，
//   就把「数据」降到了辅助档（支书实报的那类）。命中即违规，无例外台账（新正当例外须先来登记）。
test('S13 数据格不得挂小字类（text-xs / text-[1Npx] 只许出现在单元格内部）', () => {
  const hits = [];
  for (const f of walkJs(SRC_DIR)) {
    read(f).split(/\r?\n/).forEach((line, i) => {
      if (/<(td|th)\s[^>]*class="[^"]*\btext-(?:xs|\[1[0-9]px\])\b/.test(line)) {
        hits.push(`${rel(f)}:${i + 1}  ${line.trim().slice(0, 110)}`);
      }
    });
  }
  assert.deepEqual(hits, [],
    `数据格自身不得挂辅助小字类（把「数据」降到辅助档；支书实报的「表格字体小」即此）：\n${hits.join('\n')}`);
});

// S14（2026-11-01 批次 525 · #2）：筛选条最多两行。
// 病灶：`.lf-bar` 原为 `flex-direction: column`，每个 `data-seg` 独占一行、`reset` 无条件另起一行
//   ⇒ 活动日历实测 4 行 ≈184px、意见反馈 4 行、纪检考勤 3 行。
// 判据：`.lf-bar` 可折行（flex-wrap: wrap）且不得回到 column；`.lf-bar__row` 不生成盒子
//   （display: contents ⇒ 段与段同排、段内控件也同排）；reset 不得被 `flex-basis:100%` 钉成整行。
/** 取选择器列表中精确包含 selector 的第一条规则体（剥注释，避免说明文字里的花括号干扰） */
function cssRuleBody(css, selector) {
  const src = String(css).replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(src))) {
    const sels = m[1].split(',').map((s) => s.trim());
    if (sels.includes(selector)) return m[2];
  }
  return '';
}

/** 分析筛选条布局规则，返回违规列表（空 = 合法；供正例与反例共用） */
function analyzeLfBarLayout(css) {
  const bad = [];
  const bar = cssRuleBody(css, '.lf-bar');
  const row = cssRuleBody(css, '.lf-bar__row');
  if (!bar) bad.push('.lf-bar 规则缺失');
  if (!/flex-wrap:\s*wrap\b/.test(bar)) bad.push('.lf-bar 缺少 flex-wrap: wrap（筛选条须可折行）');
  if (/flex-direction:\s*column\b/.test(bar)) bad.push('.lf-bar 不得 flex-direction: column（会把每段挤成独立一行）');
  if (!/display:\s*contents\b/.test(row)) bad.push('.lf-bar__row 须 display: contents（段内控件直接参与外层折行）');
  // 批次 706 · D-958：搜索吃余量、分面等分，不得再留大块空白
  const kw = cssRuleBody(css, '.lf-kw');
  if (!/flex:\s*1\s+1\s+/.test(kw)) bad.push('.lf-kw 须 flex: 1 1 …（搜索框吃掉第 1 行余量）');
  if (/max-width:\s*320px/.test(kw)) bad.push('.lf-kw 不得 max-width: 320px（第 1 行会留大块空白）');
  const facet = cssRuleBody(css, '.lf-bar__row[data-seg="facet"] > .cs-select');
  if (!/flex:\s*1\s+1\s+0/.test(facet)) bad.push('.lf-bar__row[data-seg="facet"] > .cs-select 须 flex: 1 1 0（分面等分剩余宽度）');
  const noComment = String(css).replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(noComment))) {
    const sels = m[1];
    if (!/(?:data-seg="reset"|\.lf-clear|\.lf-btn)/.test(sels)) continue;
    if (/(?:flex|flex-basis)\s*:\s*[^;]*\b100%/.test(m[2])) {
      bad.push('reset / 清除按钮不得 flex-basis:100%（会独占整行）');
      break;
    }
  }
  return bad;
}

test('S14 筛选条两行布局：可折行、段内控件同排、reset 不独占整行', () => {
  const css = read(CSS);
  assert.deepEqual(analyzeLfBarLayout(css), [],
    `筛选条布局不合规（批次 525 · #2 要求最多两行）：\n${analyzeLfBarLayout(css).join('\n')}`);
  // 反例①：退回逐段独占一行
  const columnCss = '.lf-bar { display: flex; flex-direction: column; flex-wrap: wrap; }\n.lf-bar__row { display: contents; }';
  assert.ok(analyzeLfBarLayout(columnCss).some((s) => s.includes('column')),
    '反例（.lf-bar 仍为 column）未被判红');
  // 反例③：搜索框仍 320 封顶 / 分面不收窄
  const narrowCss = '.lf-bar { display: flex; flex-wrap: wrap; }\n.lf-bar__row { display: contents; }\n'
    + '.lf-kw { flex: 1 1 240px; max-width: 320px; }\n.lf-bar__row[data-seg="facet"] > .lf-select { flex: 0 0 auto; }';
  assert.ok(analyzeLfBarLayout(narrowCss).some((s) => s.includes('320px')),
    '反例（搜索框仍 320px 封顶）未被判红');
  // 反例②：reset 被钉成整行
  const resetCss = '.lf-bar { display: flex; flex-wrap: wrap; }\n.lf-bar__row { display: contents; }\n.lf-bar__row[data-seg="reset"] { flex-basis: 100%; }';
  assert.ok(analyzeLfBarLayout(resetCss).some((s) => s.includes('reset')),
    '反例（reset flex-basis:100%）未被判红');
  // 反例③：行仍生成盒子（段与段不会同排）
  const blockCss = '.lf-bar { display: flex; flex-wrap: wrap; }\n.lf-bar__row { display: flex; }';
  assert.ok(analyzeLfBarLayout(blockCss).some((s) => s.includes('display: contents')),
    '反例（.lf-bar__row 仍为 flex 盒）未被判红');
});

// S15（2026-11-01 批次 525 · #2）：四页真机 1440 读数 ≤2 行 / ≤96px。
// 真机读数由 `server/.tmp/verify-525-filter.mjs`（Playwright）产出，证据落在
//   `.ctx/evidence/2026-11-01/batch525-filter.json`；本守卫只读证据做棘轮（daily 不引 playwright）。
const FILTER_EVIDENCE = join(ROOT, '.ctx', 'evidence', '2026-11-01', 'batch525-filter.json');
const FILTER_PAGES = ['calendar', 'issue-list', 'feedback', 'attendance'];

function validateFilterReport(report) {
  const bad = [];
  const pages = Array.isArray(report?.pages) ? report.pages : [];
  for (const want of FILTER_PAGES) {
    if (!pages.some((p) => p.page === want)) bad.push(`缺少 ${want} 的真机读数`);
  }
  for (const p of pages) {
    const rows = Number(p.rows);
    const height = Number(p.height1440 ?? p.height);
    if (!Number.isFinite(rows) || rows > 2) bad.push(`${p.page}：${rows} 行（上限 2）`);
    if (!Number.isFinite(height) || height > 96) bad.push(`${p.page}：${height}px（上限 96）`);
  }
  return bad;
}

test('S15 四页真机 1440 筛选条高度 ≤96px（≤2 行）', () => {
  assert.ok(existsSync(FILTER_EVIDENCE), `缺少真机证据 ${FILTER_EVIDENCE}（先跑 verify-525-filter.mjs）`);
  const report = JSON.parse(readFileSync(FILTER_EVIDENCE, 'utf8'));
  assert.deepEqual(validateFilterReport(report), [],
    `四页筛选条超过两行 / 96px：\n${validateFilterReport(report).join('\n')}`);
  // 反例：4 行 184px 的合成读数必须判红
  const bad = { pages: FILTER_PAGES.map((page) => ({ page, rows: 4, height1440: 184 })) };
  assert.ok(validateFilterReport(bad).length === FILTER_PAGES.length * 2, '反例（4 行 184px）未被判红');
});
