// role: [工程师]+[AI]
// server/scripts/test/run-smoke.mjs — 编辑循环快速集（2026-12-02 `D-947`）
//
// 为什么：daily 136s / guards 248s，编辑循环每改一处都跑全量既慢又掩盖局部回归。
//   本文件只跑「最快且最能拦住写口 / 契约 / 结构塌方」的一小组，目标 ≤30s。
// 口径：文件清单不新增测试、不改分层；仍由 `tier-runner` 调度。
//   `MODULE_LOAD_SKIP_E4=1` 只在本脚本注入（编辑循环跳过 55s 真机 E4）。
// 用法：cd server && npm run test:smoke
import { runTier } from './tier-runner.mjs';

const SMOKE_FILES = [
  'esm-parse-guard.test.mjs',
  'write-policy-matrix.test.mjs',
  'auth.test.js',
  'permission-gate.test.mjs',
  'data-contract.test.mjs',
  'module-load.test.mjs',
];

process.exit(await runTier('smoke', SMOKE_FILES, { env: { MODULE_LOAD_SKIP_E4: '1' } }));
