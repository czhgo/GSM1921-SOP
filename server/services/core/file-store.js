// role: [工程师]+[AI]
// server/services/core/file-store.js —— 上传目录物理文件删除（仅删 basename，杜绝路径穿越）
// 2026-12-02 批次 692：从 `routes/uploads.js` 原样切出，供路由与写口处理器共用。

import path from 'node:path';
import fs from 'node:fs';
import { UPLOAD_DIR } from '../../data/paths.mjs';

export function deleteUploadedFile(filePath) {
  if (!filePath || typeof filePath !== 'string') return;
  const name = path.basename(filePath);
  if (!name || name === '.' || name === '..') return;
  const full = path.join(UPLOAD_DIR, name);
  try {
    if (fs.existsSync(full)) fs.unlinkSync(full);
  } catch (e) {
    console.warn('[uploads] 物理文件删除失败：', e);
  }
}
