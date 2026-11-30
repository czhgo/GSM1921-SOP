// role: [工程师]+[AI]
// ui-phase2-urgent.test.mjs — Phase 2 急救四项 + 首页活动风采真图位守卫（2026-10-19）
//
// 判据来源：`历史 spec（已删）`。
// 本文件只做静态回归：防止「已修的四项」被后续批次悄悄改回旧形态。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

/** 取出某个选择器后紧跟的 `{ ... }` 规则块（只取第一处） */
function ruleBlock(css, selector) {
  const idx = css.indexOf(selector);
  assert.notEqual(idx, -1, `缺选择器：${selector}`);
  const open = css.indexOf('{', idx);
  const close = css.indexOf('}', open);
  assert.ok(open !== -1 && close !== -1, `选择器无规则块：${selector}`);
  return css.slice(open + 1, close);
}

test('U1 日历小字：紧凑活动标签与任务标签均 ≥ 11px', () => {
  const css = read('docs/src/styles.css');
  const compact = ruleBlock(css, '.cal-cell-compact .cal-activity-tag');
  const task = ruleBlock(css, '.cal-task-tag');
  assert.match(compact, /font-size:\s*0\.6875rem/, '紧凑日历标签应为 11px（0.6875rem）');
  assert.match(task, /font-size:\s*0\.6875rem/, '日历任务标签应为 11px（0.6875rem）');
  assert.doesNotMatch(compact, /font-size:\s*0\.625rem/, '紧凑日历标签不得回落到 10px');
});

test('U2 日历标签字色：固定 tone 类（tint-fill + data-tone），不再用文字 color-mix 压深', () => {
  const src = read('docs/src/components/record/calendar.js');
  // 2026-10-23 批次 506：文字色不再由 `color-mix(主题色 N%, #000)` 派生，改为固定语义 tone
  //   （`.tint-fill` + `data-tone`），浅底深字取自固定语义色表，不随主题切换改色。
  assert.match(src, /cal-activity-tag[^`]*tint-fill[^`]*data-tone="\$\{_activityTone\(act\)\}"/,
    '活动标签应挂 tint-fill 与固定 tone（不随主题变）');
  assert.match(src, /data-tone="\$\{_roleTone\(t\.executor\)\}"/, '任务标签应挂固定角色 tone');
  assert.doesNotMatch(src, /color-mix\(in srgb/, '日历不得再用 color-mix 派生文字 / 底色');
});

test('U3 个人考勤空态：数值为「—」，不得再加第三行「本月无记录」', () => {
  // 2026-11-01 批次 523 支书裁定（对照线上 czhgo.github.io 同款）：数字卡只保留「数值 / 标签」两行，
  //   无记录由数值位「—」表达（与线上一致），第三行注记被删除——它把四张卡从 78px 撑到 96px。
  //   判据同时保留「空态不得改成 0 / 空白」的旧意图，并反向断言注记不得回潮。
  // 2026-11-16 T7（支书裁定「未录统一待录入」）：本月**有应到场次但一条未录** → 数值位显示「待录入」；
  //   「—」只留给「本月没有应到场次」。判据随之改准（仍是逐字匹配，不放宽「不得改成 0 / 空白」）。
  const src = read('docs/src/components/dashboard/stats.js');
  assert.doesNotMatch(src, /本月无记录/, '空态不得再加第三行「本月无记录」（数值位「—」即表达）');
  assert.doesNotMatch(src, /stat-card__note/, '首页数字卡不得渲染 .stat-card__note 第三行');
  assert.match(src, /value: myTotal > 0 \? \(myRate === null \? '待录入' : `\$\{myPresent\}\/\$\{myTotal\}`\) : '—'/,
    '无应到场次显示「—」；有应到场次但未录显示「待录入」——不得改成 0 或空白');
  // 反例自检：旧写法必须被同一口径判红（防断言空转）。
  assert.match("note: myTotal === 0 ? '本月无记录' : '',", /本月无记录/);
  assert.match('<p class="text-xs stat-card__note">x</p>', /stat-card__note/);
});

test('U4 卡片 hover：默认无 hover 规则，只有 card--interactive 才给主题色边框与淡底', () => {
  const css = read('docs/src/styles.css');
  // 2026-10-23 批次 506（SD-403）：静态卡不得有 hover 背景/边框反馈 ⇒ `.card:hover` 整条退场。
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  assert.equal(bare.indexOf('.card:hover'), -1, '默认卡片不得再有 hover 规则（静态卡无反馈）');
  // 2026-10-28 Task 4：可点卡 hover 由「浅红描边」改为主题色描边 ＋ 10% 主题淡底（判据加强，
  //   同时核底色与「不得阴影 / 上浮」；不再接受 primary-300 的单一颜色反馈）。
  const interactive = ruleBlock(css, '.card--interactive:hover');
  assert.match(interactive, /border-color:\s*var\(--app-accent\)/, '.card--interactive:hover 描边须取主题色');
  assert.match(interactive, /background-color:\s*var\(--app-accent-tint\)/, '.card--interactive:hover 须给 10% 主题淡底');
  assert.doesNotMatch(interactive, /box-shadow/, '.card--interactive:hover 不得加阴影');
  assert.doesNotMatch(interactive, /transform:\s*translate/, '.card--interactive:hover 整卡不得位移');
  const stats = read('docs/src/components/dashboard/stats.js');
  assert.match(stats, /card--interactive/, '首页个人考勤卡应显式声明 card--interactive');
  // 2026-10-29 P2：hover 只给可点卡；可点卡仍是数字组单一语法（图标在左 ＋ .stat-card__body）。
  assert.match(stats, /s\.interactive \? 'card--interactive cursor-pointer' : ''/,
    '只有可点卡才挂 card--interactive（展示卡不得有 hover 伪装）');
  assert.match(stats, /card--interactive cursor-pointer' : ''[\s\S]{0,400}stat-card__body/,
    '可点卡仍须保持「图标在左 ＋ .stat-card__body（数值/标签）」结构');
});

test('U5 选人面板：向上展开有顶栏安全线；弹窗内不再叠第二层黑遮罩', () => {
  const js = read('docs/src/components/governance/pickers/person-picker.js');
  assert.match(js, /const topSafe = headerEl/, '向上展开应计算顶栏安全线');
  assert.match(js, /top = Math\.max\(topSafe, rect\.top - GAP - panelH\)/, '向上展开的 top 不得越过顶栏安全线');
  assert.match(js, /closest\('\[role="dialog"\]'\)/, '应识别「在弹窗内打开」');
  assert.match(js, /person-picker-overlay--passive/, '弹窗内应使用透明点击捕获层');
  const css = read('docs/src/components/person-picker.css');
  assert.match(ruleBlock(css, '.person-picker-overlay--passive'), /background:\s*transparent/,
    '透明点击捕获层应无底色');
});

test('U6 活动风采：真图位、无渐变、无蓝 hover、无整卡上浮', () => {
  const src = read('docs/src/components/dashboard/gallery.js');
  assert.doesNotMatch(src, /GALLERY_TYPE_GRADIENTS|linear-gradient/, '活动风采不得再用类型渐变冒充图片');
  assert.doesNotMatch(src, /text-blue-700|hover:-translate-y-1|hover:shadow-lg/, '活动风采不得再用蓝 hover 与整卡上浮');
  assert.match(src, /data-gallery-img/, '活动风采应输出真图位');
  assert.match(src, /mockDB\.imageRecords/, '真图应复用 imageRecords，不新造数据源');
  assert.match(src, /暂无活动照片/, '无图时应显示中性占位');
  const html = read('docs/index.html');
  const galleryTag = (html.match(/<div[^>]*id="dashboard-gallery-card"[^>]*>/) || [''])[0];
  assert.match(galleryTag, /card--static/, '活动风采外卡应为展示卡（card--static）');
});

test('U7 活动风采卡可键盘触发', () => {
  const src = read('docs/src/entries/pages/main-entry.js');
  // 2026-10-25 Task 3（组件契约）：整卡 div[role=button] 改为「H3 > 原生链接」——
  //   键盘可达性由 `<a>` 承担，不再需要 role="button" 与 keydown 补救。
  const gallery = read('docs/src/components/dashboard/gallery.js');
  // Task 6（2026-10-26）口径更新：标题仍为 H3 > A，但 href 由 objectDetailHref 统一生成、
  //   缺 id 时降级为纯文本（不再直写 `activity.html?id=`）。断言改为「标题内由 resolver 产出的原生链接」。
  assert.match(gallery, /gallery-card__title">\$\{detailHref[\s\S]{0,240}<a[^>]*data-gallery-activity-id=/, '活动风采卡标题应为原生链接（H3 > A，href 经统一路由）');
  assert.doesNotMatch(gallery, /role="button"/, '活动风采卡不得再用 div[role=button]');
  assert.doesNotMatch(src, /data-gallery-activity-id\]\[role="button"\]/, '键盘补救脚本应已删除（链接自带键盘可达）');
});

// ── 第二批：页标题 / 零值 / 数字对齐 ─────────────────────────────

const OVERVIEW = 'docs/src/components/governance/views/work-overview.js';
const TODO_SHELL = 'docs/src/components/record/todo-tab-shell.js';
const COMMITTEE = 'docs/src/entries/tabs/secretary/committee-meeting-tab.js';
const GROUP = 'docs/src/entries/tabs/secretary/group-progress-tab.js';
const INDEX = 'docs/index.html';
const FOUR_PAGES = [OVERVIEW, TODO_SHELL, COMMITTEE, INDEX];

test('U8 页标题层级：四页重点各一个 H2，卡头 H3，首页抬头块按裁定恢复', () => {
  const frame = read('docs/src/components/shell/page-frame.js');
  assert.match(frame, /export function renderTabHeader/, 'page-frame 应提供 renderTabHeader');
  assert.match(frame, /<h2 class="page-frame__title">/, 'renderTabHeader 应输出 H2');

  const overview = read(OVERVIEW);
  // 2026-10-19 结构收口：概况标题参数化（默认「工作概况」，支书台显式「全局概况」），
  // work-overview 只负责按 title 渲染 H2；支书台在 overview-tab 传值。
  assert.match(overview, /renderTabHeader\(\{ title \}\)/, '概况 H2 应由 work-overview 参数化渲染');
  assert.match(read('docs/src/entries/tabs/secretary/overview-tab.js'), /title: '全局概况'/, '支书台概况应显式传「全局概况」');
  // 2026-10-20 界面细化：原「条线」是内部管理词，支书裁定改为「工作分工」。
  // 2026-10-25 Task 4（同屏纵向一致）：分区头改走单一源 renderCardHeader（其 H3 由
  //   page-frame G10 核对）；断言从字面 `<h3 class="section-head__title">` 改为调用与标题，
  //   覆盖「H3 载体 + 文案」不变。
  assert.match(overview, /renderCardHeader\(\{ title: '工作分工' \}\)/, '工作分工须为 H3（renderCardHeader）');
  // 2026-10-20：分区标题改由单一常量 ACTIONS_TITLE 输出（结论带第二枚指标已改称「待办」），
  //   层级仍是 H3；断言钉住「常量值 + H3 载体」，避免改文案时漏掉语义。
  assert.match(overview, /const ACTIONS_TITLE = '待我处理';/, '待我处理标题文案应单一源');
  assert.match(overview, /renderCardHeader\(\{ title: ACTIONS_TITLE \}\)/, '待我处理须为 H3（renderCardHeader）');
  assert.doesNotMatch(overview, /<h4[^>]*section-head__title/, '分区标题不得再用 H4');

  const todo = read(TODO_SHELL);
  // 2026-10-19 结构收口：待办页标题由页签承担，不再在内容区重复 H2。
  assert.doesNotMatch(todo, /renderTabHeader\(\{ title: '待办' \}\)/, '待办不再重复页签同名 H2');
  // 2026-10-25 Task 3（组件契约）：标题不得进入交互元素 ⇒ 折叠条标题改为兄弟 H3，
  //   `<summary>` 只用 aria-labelledby 关联；`role=heading` 进 summary 的写法已判红。
  assert.match(todo, /<h3[^>]*id="todo-strip-title"/, '折叠条标题应为 summary 的兄弟 H3');
  assert.doesNotMatch(todo, /<summary[^>]*>\s*<span[^>]*role="heading"/,
    '标题不得进入 summary（须为兄弟节点，用 aria-labelledby 关联）');
  assert.match(todo, /<summary[^>]*aria-labelledby="todo-strip-title"/, 'summary 应用 aria-labelledby 关联标题');

  const cm = read(COMMITTEE);
  assert.match(cm, /renderTabHeader\(\{[\s\S]*?title: '支委会'/, '支委会 H2 应走统一组件');
  assert.doesNotMatch(cm, /<h2 class="font-title-cn/, '支委会不得再手写第二套 H2');

  // 2026-10-19 支书裁定：首页恢复抬头式品牌块（党徽 + 工作台标题），标题文案由 JS 按登录态写入。
  const html = read(INDEX);
  assert.doesNotMatch(html, /光华管理学院本科生党支部/, '首页不得出现硬编码示例支部名');
  assert.match(html, /id="dashboard-hero-title"/, '首页抬头标题须走专属 id');
  assert.doesNotMatch(html, /<h3/, '首页区块标题应升为 H2，不再保留 H3');
  // 2026-11-08 批次 536 · Task 7：未登录公共门厅在首页追加 3 个区块 H2（重要通知 / 近期活动 / 公开资料），
  //   与工作台的 4 个区块 H2 + 1 个抬头 H2 并存；两态由 JS 二选一显示。
  assert.equal((html.match(/<h2/g) || []).length, 8, '首页应有 8 个 H2：工作台 4 区块 + 1 抬头 + 门厅 3 区块');

  const gallery = read('docs/src/components/dashboard/gallery.js');
  assert.match(gallery, /<h3 class="gallery-card__title">/, '风采卡标题应为 H3');
});

test('U9 零值口径：真实的 0 显示为 0；不得出现 0/0', () => {
  const src = read(OVERVIEW);
  assert.doesNotMatch(src, /row\.active \|\| '—'/, '在办 0 不得再用「—」代替');
  // 2026-11-10 批次 540 波次 5：在办计数外套一层纯计数色（`--neutral-600`），数值仍直接输出（含 0）。
  assert.match(src, /\$\{row\.active\}<\/span><\/td>/, '在办应直接输出数值（含 0）');
  // 2026-10-26 Task 3.3：零值是数据，不是装饰 ⇒ 由 `.wo-zero`（neutral-600）承担弱化，
  //   不再用 neutral-400（最浅中性色只留装饰）。判据从「字面 text-gray-400」改为「专用弱化类」。
  assert.match(src, /class="wo-zero">0</, '逾期 0 应显示弱化数字 0（.wo-zero）');
  assert.match(read('docs/src/styles.css'), /\.wo-zero\s*\{[^}]*color:\s*var\(--neutral-600\)/,
    '零值弱化档应为 neutral-600（不得回到 neutral-400）');
  for (const file of FOUR_PAGES) {
    assert.doesNotMatch(read(file), /0\/0/, `${file} 不得出现 0/0`);
  }
});

test('U10 数字对齐与状态列去重：scope / is-numeric / is-redundant 齐备', () => {
  const table = read('docs/src/components/ui/data-table.js');
  assert.match(table, /<th scope="col"/, '表头应补 scope="col"');

  const css = read('docs/src/styles.css');
  assert.match(css, /\.data-table \.is-numeric\s*\{[^}]*text-align:\s*right/, '数字列应右对齐');
  assert.match(css, /\.data-table \.is-numeric\s*\{[^}]*font-variant-numeric:\s*tabular-nums/, '数字列应等宽');
  assert.match(css, /\.data-table \.is-redundant\s*\{[^}]*display:\s*none/, '冗余列应可隐藏');

  assert.match(read(COMMITTEE), /showStatus = roster\.some/, '支委会应计算状态列是否冗余');
  // 2026-11-01 Task 4：党小组改主从双栏，不再有独立「状态」列；已解散组收为左栏单行摘要（不逐行占列）。
  assert.match(read(GROUP), /已解散：\$\{esc\(dissolved/, '党小组左栏应把已解散组收在单行摘要，不单列状态列');
});

test('U11 DESIGN_SYSTEM 写入标题层级与零值口径', () => {
  const ds = read('content/04_web_design/design-system/DS_03_COMPONENTS.md');
  assert.match(ds, /### 4\.25 标题层级与文档大纲/, '应新增 §4.25 标题层级');
  assert.match(ds, /### 4\.26 零值与空行/, '应新增 §4.26 零值口径');
  assert.match(ds, /H1 只在顶栏出现一次/, '标题规则应写明 H1 唯一');
  assert.match(ds, /0 是事实就显示 0/, '零值规则应写明 0 是事实');
});

test('U12 卡片边界：党小组主从双栏两卡，活动台账单表不套外包卡', () => {
  const src = read(GROUP);
  // 2026-11-01 Task 4：主从双栏＝左栏组列表卡 + 右栏组详情卡；裸 h4 / section 折叠壳已撤
  assert.match(src, /data-gp-layout/, '应为主从双栏容器');
  assert.match(src, /function _groupRailHtml/, '缺左栏组列表');
  assert.match(src, /function _groupDetailHtml/, '缺右栏组详情');
  assert.ok(!src.includes('_progressSectionHtml'), '进展区折叠壳已撤（右栏直接呈现）');
  assert.doesNotMatch(src, /(^|\n)\s*<section\b/, '不得回退到无名称 section 分区');
  // S4 批次 674：汇报 / 变更记录两段切到 group-progress-reports.js，本文件只留调用点；
  //   故按模板调用 `${fn(` 定位阅读顺序（导入行 / 函数定义不会命中）。
  const order = ['${_ledgerSectionHtml(', '${reportsSectionHtml(', '${historySectionHtml('];
  const positions = order.map((fn) => src.indexOf(fn));
  assert.ok(positions.every((p) => p >= 0), `右栏三段缺一：${order.join(' / ')}`);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions,
    '右栏阅读顺序应为：活动台账 → 组员汇报 → 变更记录');

  const ds = read('content/04_web_design/design-system/DS_03_COMPONENTS.md');
  assert.match(ds, /#### 卡片边界判据/, 'DESIGN_SYSTEM 应写入卡片边界判据');
  assert.match(ds, /卡中卡/, '应明文禁止卡中卡');
});
