// role: [工程师]+[AI]
// server/services/core/upload-policy.js —— 上传类型白名单 / 大小上限 / 文件名编码还原
// 2026-12-02 批次 692：从 `routes/uploads.js` 原样切出。

export const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/msword': '.doc', 'video/mp4': '.mp4' };
export const MAX_SIZE = 10 * 1024 * 1024; // 10MB（spec §12 决策）

export function decodeOriginalName(name) {
  if (typeof name !== 'string' || !name) return name;
  const decoded = Buffer.from(name, 'latin1').toString('utf8');
  return decoded.includes('\uFFFD') ? name : decoded;
}
