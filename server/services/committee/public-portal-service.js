// role: [工程师]+[AI]
// server/services/committee/public-portal-service.js —— 公共门厅投影 / 下载限频 / 附件安全
// 2026-12-02 批次 691：从 `routes/public-portal.js` 原样切出（路由只留注册与响应）。

import path from 'node:path';
import { getRow, isPublicNow } from '../../data/store.js';
import { UPLOAD_DIR } from '../../data/paths.mjs';
import { COMMITTEE_OWNER_ID } from '../../../docs/src/core/domain/constants.js';

// ── 响应白名单（单一源；改这里必须同批改 server/test/public-portal-leak-guard.test.mjs）──
export const PUBLIC_ACTIVITY_FIELDS = Object.freeze([
  'id', 'title', 'type', 'date', 'location', 'publicSummary', 'publishExpiresAt',
]);
export const PUBLIC_NOTICE_FIELDS = Object.freeze([
  'id', 'title', 'content', 'priority', 'publishDate', 'publishExpiresAt',
]);
export const PUBLIC_DOCUMENT_FIELDS = Object.freeze([
  'id', 'title', 'summary', 'format', 'fileName', 'fileSize', 'updatedAt', 'publishExpiresAt', 'downloadUrl',
]);

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 50;
export const NOT_FOUND_BODY = Object.freeze({ error: 'not found' });

const DOCUMENT_DOWNLOAD_PATH = '/api/public/documents/';

// ── 下载限频（2026-11-08 波次 B · 进程内）──
const DOWNLOAD_RATE_WINDOW_MS = 60_000;
const DOWNLOAD_RATE_DEFAULT = 60;
const DOWNLOAD_RATE_MAX_IPS = 2048;
const downloadHits = new Map();
let downloadHitsPrunedAt = 0;

function pruneDownloadHits(now) {
  for (const [ip, hits] of downloadHits) {
    const kept = hits.filter((ts) => now - ts < DOWNLOAD_RATE_WINDOW_MS);
    if (kept.length) downloadHits.set(ip, kept);
    else downloadHits.delete(ip);
  }
  downloadHitsPrunedAt = now;
}

export function downloadRateLimit(req) {
  const raw = Number.parseInt(String(process.env.PUBLIC_DOWNLOAD_RATE_LIMIT ?? ''), 10);
  const max = Number.isFinite(raw) && raw > 0 ? raw : DOWNLOAD_RATE_DEFAULT;
  const now = Date.now();
  const ip = String(req.ip || (req.socket && req.socket.remoteAddress) || 'unknown');
  if (now - downloadHitsPrunedAt >= DOWNLOAD_RATE_WINDOW_MS) pruneDownloadHits(now);
  const hits = (downloadHits.get(ip) || []).filter((ts) => now - ts < DOWNLOAD_RATE_WINDOW_MS);
  if (hits.length >= max) {
    downloadHits.set(ip, hits);
    return { retryAfterMs: Math.max(1, DOWNLOAD_RATE_WINDOW_MS - (now - hits[0])) };
  }
  hits.push(now);
  if (!downloadHits.has(ip) && downloadHits.size >= DOWNLOAD_RATE_MAX_IPS) {
    pruneDownloadHits(now);
    while (downloadHits.size >= DOWNLOAD_RATE_MAX_IPS) {
      const oldest = downloadHits.keys().next().value;
      if (oldest === undefined) break;
      downloadHits.delete(oldest);
    }
  }
  downloadHits.set(ip, hits);
  return null;
}

/** 测试钩子（不改运行行为）：当前限频表规模 / 主动清理过期项 */
export const __downloadRateState = () => downloadHits.size;
export function __pruneDownloadRateHits(now = Date.now()) {
  pruneDownloadHits(now);
}

const CONTENT_TYPES = Object.freeze({
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  mp4: 'video/mp4',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  csv: 'text/csv; charset=utf-8',
  zip: 'application/zip',
});

const UPLOAD_ROOT = path.resolve(UPLOAD_DIR);
const UPLOAD_URL_BASE = '/api/v1/uploads/';

export function isPublicNotice(row, now, branchId = null) {
  if (!isPublicNow(row, now)) return false;
  return row.branchId === COMMITTEE_OWNER_ID || (!!branchId && row.branchId === branchId);
}

export function isPublicActivity(row, now, branchId = null) {
  if (!isPublicNow(row, now) || row.archived === true || row.status !== 'published') return false;
  if (row.ownerScope === 'committee') return true;
  return !!branchId && row.branchId === branchId;
}

export function isPublicDocument(row, now, branchId = null) {
  if (!isPublicNow(row, now)) return false;
  return row.branchId === COMMITTEE_OWNER_ID || (!!branchId && row.branchId === branchId);
}

/** 时间戳（非法 / 缺失 ⇒ 0，排到末位；只影响展示顺序，不影响是否公开） */
export function timeOf(value) {
  const ts = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(ts) ? ts : 0;
}

export function sortDesc(rows, timeFn) {
  return rows.slice().sort((a, b) => timeFn(b) - timeFn(a));
}

export function parseLimit(raw) {
  const n = Number.parseInt(String(raw === undefined ? '' : raw), 10);
  if (!Number.isFinite(n)) return DEFAULT_LIMIT;
  return Math.min(MAX_LIMIT, Math.max(1, n));
}

function extOf(fileName) {
  const m = /\.([a-zA-Z0-9]+)$/.exec(String(fileName || ''));
  return m ? m[1].toLowerCase() : '';
}

export function documentUpdatedAt(row) {
  return row.updatedAt || row.uploadedAt || row.versionAt || null;
}

function documentSummary(row) {
  const text = row.summary ?? row.publicSummary ?? row.desc;
  return typeof text === 'string' ? text : '';
}

function documentDownloadUrl(id) {
  return `${DOCUMENT_DOWNLOAD_PATH}${encodeURIComponent(String(id))}/download`;
}

function hasDownloadableFile(row) {
  if (!row || typeof row !== 'object') return false;
  if (decodeFileData(row.fileData)) return true;
  return typeof row.filePath === 'string' && row.filePath.trim() !== '';
}

// ── 列表 SQL 投影（2026-11-19 · `D-882`）────────────────────────────────
const LIST_PROJECTION = Object.freeze({
  notices: ['id', 'title', 'content', 'priority', 'publishDate', 'publishExpiresAt', 'publishScope', 'branchId'],
  activities: ['id', 'title', 'type', 'date', 'location', 'publicSummary', 'publishExpiresAt', 'publishScope', 'ownerScope', 'archived', 'status'],
  branch_docs: ['id', 'title', 'summary', 'publicSummary', 'desc', 'format', 'fileName', 'fileSize',
    'updatedAt', 'uploadedAt', 'versionAt', 'publishExpiresAt', 'publishScope', 'branchId', 'filePath'],
});

/** `fileData` 可下载性（与 `decodeFileData` 同口径的 SQL 近似：data URL，或 base64 字符集且非空） */
const FILE_DATA_OK_SQL = `CASE
  WHEN json_extract(data, '$.fileData') IS NULL THEN 0
  WHEN trim(json_extract(data, '$.fileData')) = '' THEN 0
  WHEN json_extract(data, '$.fileData') LIKE 'data:%' AND instr(json_extract(data, '$.fileData'), ',') > 0 THEN 1
  WHEN json_extract(data, '$.fileData') NOT GLOB '*[^A-Za-z0-9+/=' || char(9) || char(10) || char(13) || ' ]*'
    AND length(trim(json_extract(data, '$.fileData'))) >= 8 THEN 1
  ELSE 0 END AS "fileDataOk"`;

export function listPublicProjected(db, table) {
  const cols = LIST_PROJECTION[table].map((key) => `json_extract(data, '$.${key}') AS "${key}"`).join(', ');
  const extra = table === 'branch_docs' ? `, ${FILE_DATA_OK_SQL}` : '';
  return db.prepare(`SELECT ${cols}${extra} FROM ${table}`).all();
}

// ── 响应投影（逐键白名单；导出供静态守卫直接喂「毒行」验证不漏字段）──────────
export function projectPublicActivity(row) {
  return {
    id: row.id,
    title: row.title ?? null,
    type: row.type ?? null,
    date: row.date ?? null,
    location: row.location ?? null,
    publicSummary: row.publicSummary ?? null,
    publishExpiresAt: row.publishExpiresAt ?? null,
  };
}

export function projectPublicNotice(row) {
  return {
    id: row.id,
    title: row.title ?? null,
    content: row.content ?? null,
    priority: row.priority ?? null,
    publishDate: row.publishDate ?? null,
    publishExpiresAt: row.publishExpiresAt ?? null,
  };
}

export function projectPublicDocument(row, opts = {}) {
  const downloadable = opts.fileDataDownloadable === undefined
    ? hasDownloadableFile(row)
    : (opts.fileDataDownloadable === true || (typeof row.filePath === 'string' && row.filePath.trim() !== ''));
  return {
    id: row.id,
    title: row.title ?? null,
    summary: documentSummary(row),
    format: row.format || extOf(row.fileName),
    fileName: row.fileName || '',
    fileSize: row.fileSize ?? null,
    updatedAt: documentUpdatedAt(row),
    publishExpiresAt: row.publishExpiresAt ?? null,
    // 批次 541：无附件不出下载链（键保留、值置 null；有附件才由服务端计算地址，不取原行）
    downloadUrl: downloadable ? documentDownloadUrl(row.id) : null,
  };
}

// ── 下载：附件解码与路径安全 ────────────────────────────────────────────
export function decodeFileData(fileData) {
  if (typeof fileData !== 'string' || !fileData.trim()) return null;
  const raw = fileData.trim();
  const dataUrl = /^data:([^,]*),(.*)$/s.exec(raw);
  if (dataUrl) {
    const meta = dataUrl[1] || '';
    const isBase64 = /;base64$/i.test(meta);
    const mime = meta.replace(/;base64$/i, '').trim();
    try {
      const buffer = isBase64
        ? Buffer.from(dataUrl[2], 'base64')
        : Buffer.from(decodeURIComponent(dataUrl[2]), 'utf8');
      return buffer.length ? { buffer, mime } : null;
    } catch {
      return null;
    }
  }
  if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) return null;
  const buffer = Buffer.from(raw, 'base64');
  return buffer.length ? { buffer, mime: '' } : null;
}

export function resolveUploadFilePath(filePath) {
  if (typeof filePath !== 'string' || !filePath.trim()) return null;
  const raw = filePath.trim();
  let rel;
  if (raw.startsWith(UPLOAD_URL_BASE)) {
    rel = raw.slice(UPLOAD_URL_BASE.length);
  } else if (path.isAbsolute(raw)) {
    rel = path.relative(UPLOAD_ROOT, path.resolve(raw));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  } else {
    rel = raw;
  }
  if (rel.split(/[\\/]+/).some((seg) => seg === '..')) return null;
  const full = path.resolve(UPLOAD_ROOT, rel);
  if (full !== UPLOAD_ROOT && !full.startsWith(UPLOAD_ROOT + path.sep)) return null;
  return full;
}

export function safeDownloadName(row) {
  const raw = String(row.fileName || row.title || 'download');
  const base = path.basename(raw).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return base || 'download';
}

export function contentDisposition(fileName) {
  const ascii = fileName.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

export function contentTypeOf(row, override) {
  if (override) return override;
  const format = String(row.format || extOf(row.fileName)).replace(/^\./, '').toLowerCase();
  return CONTENT_TYPES[format] || 'application/octet-stream';
}

export function readRow(db, table, id) {
  try {
    return getRow(db, table, id);
  } catch {
    return null;
  }
}
