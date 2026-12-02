// server/routes/public-portal.js — 公共门厅（匿名只读）
// 2026-12-02 批次 691：响应投影 / 下载限频 / 附件安全原样下沉 `services/committee/public-portal-service.js`；
//   本文件只留路由注册、支部维度参数与响应组装。对外符号由本文件再导出，调用点不变。
import fs from 'node:fs';
import { Router } from 'express';
import { writePublicationAudit } from '../services/committee/publication-audit.js';
import {
  NOT_FOUND_BODY, parseLimit, sortDesc, listPublicProjected, isPublicNotice, isPublicActivity,
  isPublicDocument, timeOf, projectPublicActivity, projectPublicNotice, projectPublicDocument,
  documentUpdatedAt, downloadRateLimit, readRow, safeDownloadName, contentDisposition,
  decodeFileData, contentTypeOf, resolveUploadFilePath,
} from '../services/committee/public-portal-service.js';

export {
  PUBLIC_ACTIVITY_FIELDS, PUBLIC_NOTICE_FIELDS, PUBLIC_DOCUMENT_FIELDS,
  projectPublicActivity, projectPublicNotice, projectPublicDocument,
  __downloadRateState, __pruneDownloadRateHits,
} from '../services/committee/public-portal-service.js';

export function createPublicPortalRouter(db) {
  const router = Router();

  const notFound = (res) => res.status(404).json(NOT_FOUND_BODY);
  // 可选支部维度（批次 577）：只在显式带 `?branchId=` 时生效；缺省完全保持「只党委内容」
  const branchQueryOf = (req) => (typeof req.query.branchId === 'string' && req.query.branchId ? req.query.branchId : null);

  router.get('/portal', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    const limit = parseLimit(req.query.limit);

    const noticeRows = sortDesc(
      listPublicProjected(db, 'notices').filter((row) => isPublicNotice(row, now, branchQueryOf(req))),
      (row) => timeOf(row.publishDate),
    );
    const notices = noticeRows.slice(0, limit).map(projectPublicNotice);

    // `json_extract` 把 JSON 布尔取成 1/0 ⇒ 归一回 boolean，保证 `isPublicActivity` 的 `!== true` 判据不变。
    const activityRows = sortDesc(
      listPublicProjected(db, 'activities')
        .map((row) => ({ ...row, archived: row.archived === 1 || row.archived === true }))
        .filter((row) => isPublicActivity(row, now, branchQueryOf(req))),
      (row) => timeOf(row.date),
    );
    const activities = activityRows.slice(0, limit).map(projectPublicActivity);

    const documentRows = sortDesc(
      listPublicProjected(db, 'branch_docs').filter((row) => isPublicDocument(row, now, branchQueryOf(req))),
      (row) => timeOf(documentUpdatedAt(row)),
    );
    const documents = documentRows.slice(0, limit)
      .map((row) => projectPublicDocument(row, { fileDataDownloadable: Number(row.fileDataOk) === 1 }));

    // 截断提示（批次 562 · Task 10）：任一块被 limit 截掉即 hasMore=true；既有字段形状不变。
    const hasMore = noticeRows.length > notices.length
      || activityRows.length > activities.length
      || documentRows.length > documents.length;

    res.json({ notices, activities, documents, hasMore });
  });

  router.get('/notices/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const row = readRow(db, 'notices', req.params.id);
    if (!isPublicNotice(row, Date.now(), branchQueryOf(req))) return notFound(res);
    res.json(projectPublicNotice(row));
  });

  router.get('/activities/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const row = readRow(db, 'activities', req.params.id);
    if (!isPublicActivity(row, Date.now(), branchQueryOf(req))) return notFound(res);
    res.json(projectPublicActivity(row));
  });

  router.get('/documents/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const row = readRow(db, 'branch_docs', req.params.id);
    if (!isPublicDocument(row, Date.now(), branchQueryOf(req))) return notFound(res);
    res.json({
      ...projectPublicDocument(row),
      bodyText: typeof row.bodyText === 'string' ? row.bodyText : '',
    });
  });

  router.get('/documents/:id/download', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const limited = downloadRateLimit(req);
    if (limited) {
      res.setHeader('Retry-After', String(Math.ceil(limited.retryAfterMs / 1000)));
      return res.status(429).json({ error: 'too many requests', retryAfterMs: limited.retryAfterMs });
    }
    const row = readRow(db, 'branch_docs', req.params.id);
    if (!isPublicDocument(row, Date.now(), branchQueryOf(req))) return notFound(res);

    const fileName = safeDownloadName(row);
    const disposition = contentDisposition(fileName);

    // ① fileData（base64 / data URL）优先
    const decoded = decodeFileData(row.fileData);
    if (decoded) {
      writePublicationAudit(db, {
        resourceType: 'document',
        resourceId: row.id,
        action: 'download',
        actor: null,
        anonymous: true,
      });
      res.setHeader('Content-Type', contentTypeOf(row, decoded.mime));
      res.setHeader('Content-Disposition', disposition);
      return res.send(decoded.buffer);
    }

    // ② filePath（必须落在上传根目录内）
    const fullPath = resolveUploadFilePath(row.filePath);
    if (!fullPath) return notFound(res);
    let stat;
    try {
      stat = fs.statSync(fullPath);
    } catch {
      return notFound(res);
    }
    if (!stat.isFile()) return notFound(res);

    writePublicationAudit(db, {
      resourceType: 'document',
      resourceId: row.id,
      action: 'download',
      actor: null,
      anonymous: true,
    });
    return res.sendFile(fullPath, {
      headers: {
        'Content-Type': contentTypeOf(row),
        'Content-Disposition': disposition,
        'Cache-Control': 'no-store',
      },
    }, (err) => {
      if (err && !res.headersSent) notFound(res);
    });
  });

  return router;
}
