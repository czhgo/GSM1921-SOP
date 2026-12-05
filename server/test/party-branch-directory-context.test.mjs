import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const source = async (path) => readFile(new URL(path, root), 'utf8');

test('党委支部目录可创建、选择与任命；改名 / 状态 / 名册导入仍在配置上下文', async () => {
  const directory = await source('docs/src/entries/tabs/party-committee/branches-tab.js');
  const config = await source('docs/src/entries/pages/branch-config-entry.js');

  assert.match(directory, /createBranch/, '党委仍可从目录创建支部');
  assert.match(directory, /branch-readonly-enter/, '目录保留进入支部只读视图的入口');
  // P-13（批次 700 · D-954）：目录做操作台——运行中支部可行内任命支书；
  //   改名 / 状态 / 名册导入仍只在支部设置页，避免目录长出第二套维护写链。
  assert.match(directory, /appointSecretary/, '目录可行内任命支书');
  assert.match(directory, /branch-appoint/, '目录保留任命浮窗');
  assert.doesNotMatch(directory, /renameBranch|setBranchActive/,
    '目录不提供改名 / 状态变更写入口');
  assert.doesNotMatch(directory, /branch-rename|branch-status-toggle|branch-roster-file/,
    '目录不内嵌改名 / 状态维护与名册导入');
  assert.match(config, /renameBranch/, '选中支部配置页保留改名能力');
  assert.match(config, /appointSecretary/, '选中支部配置页保留任命能力');
  assert.match(config, /setBranchActive/, '选中支部配置页保留状态维护能力');
  assert.match(config, /mountBranchRosterImport/, '空支部名册导入保留在配置上下文');
  assert.match(config, /branch-readonly\.html\?branchId=/, '只读下钻仍绑定到所选支部');
});
