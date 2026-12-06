// role: [工程师]+[AI]
// portable-layout-guard.test.mjs — 便携版（根目录启动.exe）目录与生命周期静态守卫（批次 707）
//
// 病灶：便携版把「程序 / 数据 / 日志 / 备份 / 旧版本」都放在用户根目录，
//   一旦路径口径与保留期写错，就会造成 ① 测试数据写进真实库；② C 盘无上限膨胀；
//   ③ 升级失败后回滚不了。这些都不是运行时才暴露的问题，必须先静态钉住。
//
// 判据（可机检，均对源码正则取证）：
//   G1 数据隔离：prod 库 = data/prod/data.db，review 库 = data/review/data.review.db；
//      启动器不得把仓库内 server/data.db 当运行时库。
//   G2 保留期：启动器与维护脚本共用 config/launcher.json 的 logKeepDays / backupKeep /
//      appKeepVersions / reviewResetDays；默认值必须与构建脚本写出的配置一致。
//   G3 升级安全：切换前备份库、失败回滚 current 与库、健康检查用异步 spawn
//      （常驻服务不能用 spawnSync，否则升级会永久阻塞）。
//   G4 构建黑名单：.browsers / node_modules / test / uploads / backups / 库文件不进版本目录；
//      node_modules 单独复制到 app/node_modules 供各版本共用。
//   G5 反例自证：检测函数对「去掉 BOM 容错」「改回 spawnSync」的人为改写必须判红。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..');
const LAUNCHER = join(ROOT, 'deploy', 'portable', 'launcher.cjs');
const MAINTAIN = join(ROOT, 'deploy', 'maintain.mjs');
const UPDATE = join(ROOT, 'deploy', 'update-portable.mjs');
const BUILD = join(ROOT, 'deploy', 'build-portable.mjs');
const read = (f) => readFileSync(f, 'utf8');

test('G1 便携版数据隔离：prod / review 各写各的目录，不碰仓库运行时库', () => {
  assert.ok(existsSync(LAUNCHER), '缺少 deploy/portable/launcher.cjs');
  const src = read(LAUNCHER);
  assert.match(src, /mode === 'prod' \? 'data\.db' : 'data\.review\.db'/, 'prod / review 库名必须分开');
  assert.match(src, /path\.join\(ROOT, 'data', mode\)/, '数据根必须是 <exe同级>/data/<mode>');
  // 旧库只允许作为 --migrate-legacy 的复制来源，不得作为运行时写入口
  assert.match(src, /--migrate-legacy/, '旧库迁移必须显式开关');
  assert.doesNotMatch(src, /DB_PATH\s*=\s*path\.join\(ROOT, 'server'/, '不得把仓库 server/data.db 当运行时库');
});

test('G2 保留期默认值与配置键对齐（日志 14 天 / 备份 7 份 / 版本 2 个 / review 7 天）', () => {
  const launcher = read(LAUNCHER);
  for (const [key, value] of [['logKeepDays', 14], ['backupKeep', 7], ['appKeepVersions', 2], ['reviewResetDays', 7]]) {
    assert.match(launcher, new RegExp(`${key}:\\s*${value}`), `启动器默认 ${key} 必须为 ${value}`);
  }
  // 配置文件读取必须容忍 UTF-8 BOM（记事本 / PowerShell 写出会带 BOM，否则静默退回默认端口）
  assert.match(launcher, /replace\(\/\^\\uFEFF\//, 'config/launcher.json 读取必须剥离 BOM');
  const maintain = read(MAINTAIN);
  for (const key of ['logKeepDays', 'backupKeep', 'appKeepVersions', 'reviewResetDays']) {
    assert.match(maintain, new RegExp(key), `维护脚本必须消费 ${key}`);
  }
  const build = read(BUILD);
  for (const [key, value] of [['logKeepDays', 14], ['backupKeep', 7], ['appKeepVersions', 2], ['reviewResetDays', 7]]) {
    assert.match(build, new RegExp(`${key}:\\s*${value}`), `构建脚本写出的 ${key} 必须为 ${value}`);
  }
});

test('G3 升级安全：先备份、失败回滚、健康检查用异步 spawn', () => {
  const src = read(UPDATE);
  assert.match(src, /pre-update-/, '升级前必须备份数据库');
  assert.match(src, /已回滚 current/, '失败必须回滚 current 指针');
  assert.match(src, /已恢复更新前数据库备份/, '失败必须恢复数据库备份');
  assert.match(src, /spawn\(exe, \['--no-open'/, '健康检查必须异步 spawn 常驻服务');
  assert.doesNotMatch(src, /spawnSync\(exe, \['--no-open'/, '不得用 spawnSync 启动常驻服务（会永久阻塞升级）');
});

test('G4 构建黑名单：测试产物 / 依赖 / 库文件不进版本目录，依赖单独共用', () => {
  const src = read(BUILD);
  // 源文件里是正则字面量，库名写成 `data\.db`（带转义反斜杠），按原文匹配
  for (const pattern of ['.browsers', 'node_modules', 'test', 'uploads', 'backups', 'data\\.db']) {
    assert.ok(src.includes(pattern), `构建排除规则必须覆盖 ${pattern}`);
  }
  assert.match(src, /cpSync\(path\.join\(ROOT, 'server', 'node_modules'\), path\.join\(OUT, 'app', 'node_modules'\)/,
    'node_modules 必须复制到 app/node_modules 供各版本共用');
});

test('G5 反例自证：删掉 BOM 容错或改回 spawnSync，检测必须判红', () => {
  const launcher = read(LAUNCHER);
  const update = read(UPDATE);
  const hasBomTolerance = (s) => /replace\(\/\^\\uFEFF\//.test(s);
  const hasAsyncSpawn = (s) => /spawn\(exe, \['--no-open'/.test(s);
  assert.equal(hasBomTolerance(launcher), true, '正例：当前启动器应含 BOM 容错');
  assert.equal(hasBomTolerance(launcher.replace(/replace\(\/\^\\uFEFF\/[^;]*;/, '')), false, '反例：去掉 BOM 容错必须判红');
  assert.equal(hasAsyncSpawn(update), true, '正例：当前升级器应含异步 spawn');
  assert.equal(hasAsyncSpawn(update.replace(/spawn\(exe, \['--no-open'/, "spawnSync(exe, ['--no-open'")), false, '反例：改回 spawnSync 必须判红');
});
