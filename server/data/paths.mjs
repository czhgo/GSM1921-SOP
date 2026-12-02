// role: [工程师]+[AI]
// server/data/paths.mjs —— 运行期路径单一源（供 routes 与 services 共用，避免 services → routes 反向依赖）
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 上传目录（2026-09-18 批次 80 · P1-③）：可由 env UPLOAD_DIR 配置；缺省值不变＝server/uploads。
// 相对路径按进程启动目录解析（与 DB_PATH 同口径）；目录不存在时启动即建。
export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../uploads');
