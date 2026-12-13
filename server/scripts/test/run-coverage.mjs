// role: [工程师]+[AI]
// server/scripts/test/run-coverage.mjs — daily 套件覆盖率读数（2026-12-02 `D-947`）
//
// 为什么：EA §2.5 行业基线要求「有覆盖率读数」；本项目此前只有断言数，没有行 / 分支覆盖。
// 口径：用 Node 内置 `--experimental-test-coverage` 跑 `dailyFiles`（结果门禁全集），
//   只产读数，不设覆盖率门槛（避免为达标堆测试）；读数落 `.ctx/evidence/YYYY-MM-DD/coverage.txt`。
// 用法：cd server && npm run test:coverage
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dailyFiles } from '../../test-tier-registry.mjs';
import { TEST_DIR, chunk, testEnv } from './tier-runner.mjs';

const now = new Date();
const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const outDir = join(import.meta.dirname, '..', '..', '.ctx', 'evidence', date);
const outFile = join(outDir, 'coverage.txt');
mkdirSync(outDir, { recursive: true });

let output = '';
let code = 0;
for (const slice of chunk(dailyFiles)) {
  const res = spawnSync(
    process.execPath,
    ['--test', '--experimental-test-coverage', '--test-concurrency=4', ...slice.map((f) => join(TEST_DIR, f))],
    { encoding: 'utf8', env: testEnv() },
  );
  output += `${res.stdout || ''}${res.stderr || ''}`;
  if (res.status !== 0) code = 1;
}
writeFileSync(outFile, output);
console.log(`[coverage] → ${outFile}`);
process.exit(code);
