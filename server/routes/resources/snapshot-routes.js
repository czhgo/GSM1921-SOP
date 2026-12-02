// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/snapshot-routes.js —— **全量快照写穿 ＋ 集合版本基线**（S3 抽取 · 批次 662 · D-942）
//  自 `index.js` **原样切出**（逐行机械搬迁）：`POST /snapshot`（gzip 体 / 逐集合乐观锁 / 支部合并 / 行级
//    「保留未见行」投影 / 考察记录人复算 / 归档冻结 / 工作组同步）与 `GET /snapshot/versions`（init 基线）。
//  由 `index.js` 在**原注册点**调用 `registerSnapshotRoutes(router, db)` 与 `registerSnapshotVersionRoutes(router, db)`
//    ⇒ 路由集合与注册顺序不变。
//  边界：所有写门仍在本文件内复算（`scopedSnapshotWriteDeny` / `snapshotScopeDeny` / `_snapshot*GateDeny`），
//    不采信客户端；集合替换与版本 +1 同事务（`replaceCollectionsAtomic`）。
// ════════════════════════════════════════════════════════════════
import { gunzipSync } from 'node:zlib';
import { requireAuth } from '../auth.js';
import { replaceCollectionsAtomic } from '../../db.js';
import { SNAPSHOT_GUNZIP_MAX_BYTES } from '../../security/gates/write-validation.js';
import { signupSnapshotDeny } from '../../security/gates/signup-write-guard.js';
import { _snapshotBaseVersions, _snapshotWrites, _snapshotMissingVersions, _allCollectionVersions, _snapshotVersionConflicts, _normalizeSnapshotAliases, recordSnapshotConflicts } from '../../data/snapshot-versions.js';
import { _snapshotActivityApprovalGateDeny } from '../../security/gates/approval-gates.js';
import { _retainUngatedSnapshotRows, _snapshotResourceWriteGateDeny, _snapshotNoticeMessageGateDeny } from '../../security/gates/gates.js';
import { activityWorkgroupSyncUpdates, approvedTaskforceDissolutionWorkgroups, snapshotScopeDeny, taskforceStatusWorkgroups } from './workgroup-routes.js';
import { actorBranchId, createTableReader, mergeScopedSnapshotWrites, resolveVersionBranchId, resourceBranchId, scopedSnapshotWriteDeny } from '../../data/branch-scope.js';
import { canReadThoughtReport } from '../../../docs/src/services/governance/thought-report.js';
import { _hasFullRead, _canReadTodoRow, _canReadAttendanceRow, _canReadInspectionRow } from '../../services/governance/resource-read-projection.js';
import { _freezeArchiveSnapshots } from '../../services/governance/archive-snapshot.js';

export function registerSnapshotRoutes(router, db) {
  router.post('/snapshot', requireAuth(db), (req, res) => {
    let payload = req.body; if (Buffer.isBuffer(req.body) && req.body.length > SNAPSHOT_GUNZIP_MAX_BYTES) return res.status(413).json({ error: '快照请求体解压后超过 20MB 上限，已拒绝' }); // B-552-4：解析层可能已 inflate ⇒ 路由再按解压后字节数判一次（20MB）
    try {
      if (req.headers['content-encoding'] === 'gzip') {
        try {
          payload = JSON.parse(gunzipSync(req.body, { maxOutputLength: SNAPSHOT_GUNZIP_MAX_BYTES }).toString('utf8'));
        } catch (e) {
          if (e && e.code === 'ERR_BUFFER_TOO_LARGE') return res.status(413).json({ error: '快照请求体解压后超过 20MB 上限，已拒绝' }); // B-552-4
          // 沙箱代理（TRAE）会自动解压 gzip 请求体但保留 Content-Encoding 头：服务器收到的是已解压 JSON，gunzip 必然失败 → 回退直接 parse。
          payload = JSON.parse(req.body.toString('utf8'));
        }
      } else if (Buffer.isBuffer(req.body)) {
        payload = JSON.parse(req.body.toString('utf8'));
      }
    } catch (e) {
      return res.status(400).json({ error: '快照 payload 解析失败：' + e.message });
    }
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: '快照 payload 必须是 JSON 对象' });
    }
    const aliasResult = _normalizeSnapshotAliases(payload);
    if (aliasResult.error) return res.status(400).json({ error: aliasResult.error });
    payload = aliasResult.payload;
    if (Array.isArray(payload.signups)) {
      const signupResult = signupSnapshotDeny(db, payload.signups, req.actor);
      if (signupResult.error) return res.status(403).json({ error: signupResult.error });
      payload = { ...payload, signups: signupResult.rows };
    }
    // 请求级表读取器：本批写门的跨集合关联（activities / workgroups / users …）只读一次，逐行复用 Map。
    const read = createTableReader(db);
    const branchWriteDeny = scopedSnapshotWriteDeny(db, payload, req.actor, read);
    if (branchWriteDeny) return res.status(403).json({ error: branchWriteDeny });
    const snapshotWrites = _retainRowScopedSnapshotRows(db, _retainUngatedSnapshotRows(
      db,
      mergeScopedSnapshotWrites(db, _snapshotWrites(payload), req.actor, read),
      req.actor,
      read,
    ), req.actor, read);
    const validationPayload = { ...payload };
    for (const write of snapshotWrites) validationPayload[write.name] = write.rows;
    const scopeDeny = snapshotScopeDeny(db, validationPayload, req.actor, read);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    // R4-B01/F02：逐集合复算资源写门（notices / partyGroups / memberFlows / 文件元数据 + 无门集合的支部归属）
    const writeGateDeny = _snapshotResourceWriteGateDeny(db, snapshotWrites, req.actor, read);
    if (writeGateDeny) return res.status(403).json({ error: writeGateDeny });
    const snapshotDeny = _snapshotActivityApprovalGateDeny(db, validationPayload, req.actor, read) || _snapshotNoticeMessageGateDeny(db, validationPayload, req.actor, read);
    if (snapshotDeny) return res.status(403).json({ error: snapshotDeny });
    const baseVersions = _snapshotBaseVersions(payload);
    const missing = _snapshotMissingVersions(payload, baseVersions); if (missing.length) return res.status(428).json({ error: '快照被拒：payload 里的集合未随 `_versions` 给出基线版本（见本文件末「快照写穿的集合版本号协议」）', missingVersions: missing });
    if (baseVersions) { const conflicts = _snapshotVersionConflicts(db, payload, baseVersions, resolveVersionBranchId(req.actor, req.query.branchId)); if (conflicts.length) { recordSnapshotConflicts(db, conflicts); return res.status(409).json({ error: '数据已被他人更新，本次写入未生效（版本冲突，请刷新后重试）', conflicts }); } }
    const writes = _forceInspectionRecorders(db, snapshotWrites, req.actor, read);
    _freezeArchiveSnapshots(db, writes, req.actor);
    const workgroupUpdates = [
      ...taskforceStatusWorkgroups(db, validationPayload, req.actor, read),
      ...approvedTaskforceDissolutionWorkgroups(db, validationPayload, req.actor, read),
      // R9 Task 4.3：活动改名 / 组织落点变化 / 归档随快照写穿同步到活动工作组（前端编辑走 persist 快照）
      ...activityWorkgroupSyncUpdates(db, validationPayload, req.actor, read),
    ];
    const nextVersions = replaceCollectionsAtomic(db, writes, { workgroups: workgroupUpdates, branchId: resolveVersionBranchId(req.actor, req.query.branchId) });
    return baseVersions ? res.json({ versions: nextVersions }) : res.status(204).end();
  });
}

export function registerSnapshotVersionRoutes(router, db) {
  router.get('/snapshot/versions', requireAuth(db), (req, res) => {
    const versions = _allCollectionVersions(db, resolveVersionBranchId(req.actor, req.query.branchId));
    res.json({ versions: { ...versions, weeklyReports: versions.periodicArchives } });
  });
}

/** R10-D09（批次 504）：快照写穿的考察留痕必须由服务端复算，不能采信客户端。 */
function _forceInspectionRecorders(db, writes, actor, read) {
  return (writes || []).map((write) => {
    if (write.name !== 'inspections') return write;
    const rows = (write.rows || []).map((row) => {
      if (!row || typeof row !== 'object') return row;
      const prev = row.id
        ? (read ? read.get('inspections', row.id) : (() => { const found = db.prepare('SELECT data FROM inspections WHERE id = ?').get(String(row.id)); return found ? JSON.parse(found.data) : null; })())
        : null;
      const next = { ...row };
      // 新建行：记录人＝会话；已有行：保留原记录人（不允许经快照改署）。
      next.recordedBy = prev ? (prev.recordedBy || actor.id) : actor.id;
      if (next.confirmedBy !== undefined && next.confirmedBy !== prev?.confirmedBy) {
        next.confirmedBy = actor.id; next.confirmedAt = new Date().toISOString();
      }
      if (next.returnedBy !== undefined && next.returnedBy !== prev?.returnedBy) {
        next.returnedBy = actor.id; next.returnedAt = new Date().toISOString();
      }
      return next;
    });
    return { ...write, rows };
  });
}

/** 行级读投影集合：非支委层快照写穿时，保留「本次未出现且本人不可见」的存量行 */
const ROW_PROJECTED_SNAPSHOT_COLLECTIONS = new Set(['todos', 'thoughtReports', 'attendances', 'inspections']);

function _canReadProjectedRow(db, name, row, actor, read, ctx) {
  if (name === 'todos') return _canReadTodoRow(row, actor);
  if (name === 'thoughtReports') return canReadThoughtReport(row, { personId: actor?.id, role: actor?.role });
  if (name === 'attendances') return _canReadAttendanceRow(db, row, actor, read);
  if (name === 'inspections') return _canReadInspectionRow(db, row, actor, read, ctx);
  return true;
}

export function _retainRowScopedSnapshotRows(db, writes, actor, reader) {
  if (!actor || _hasFullRead(actor)) return writes;
  const own = actorBranchId(actor);
  if (!own) return writes;
  const read = reader || createTableReader(db);
  const ctx = {}; // 每请求共享：专班组织者集合只算一次（`D-882`）
  return writes.map((write) => {
    const { name, table, rows } = write;
    if (!ROW_PROJECTED_SNAPSHOT_COLLECTIONS.has(name)) return write;
    const incoming = new Set(rows.map((row) => String(row && row.id)));
    const retained = read.rows(table).filter((row) => row && row.id
      && !incoming.has(String(row.id))
      && resourceBranchId(db, name, row, read) === own
      && !_canReadProjectedRow(db, name, row, actor, read, ctx));
    return retained.length ? { ...write, rows: [...rows, ...retained] } : write;
  });
}
