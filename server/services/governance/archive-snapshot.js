// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/services/governance/archive-snapshot.js —— **归档规则快照**（S3 抽取 · 批次 662 · D-942；689 下沉 services）
//  自 `index.js` **原样切出**（逐行机械搬迁）：周期归档「按提交时支部规则冻结」的快照构造与提交冻结。
//  调用方：`index.js` 的归档上下文写口（新提交 / 合并行）与 `snapshot-routes.js` 的快照写穿冻结。
//  边界：规则单一源 = 支部 `config.policyOverrides.archive.periodic` ＋ `POLICY_DEFAULTS`；周期派生 = `deriveArchivePeriod`。
// ════════════════════════════════════════════════════════════════
import { POLICY_DEFAULTS } from '../../../docs/src/core/domain/policy-defaults.js';
import { deriveArchivePeriod } from '../../../docs/src/services/governance/periodic-archive.js';

export function _archiveSnapshotForActor(db, actor, submittedAt, report = {}) {
  let branchId = actor?.branchId || null;
  if (!branchId && actor?.id) {
    const userRow = db.prepare('SELECT data FROM users WHERE id = ?').get(actor.id);
    if (userRow) branchId = JSON.parse(userRow.data).branchId || null;
  }
  const branchRow = branchId ? db.prepare('SELECT data FROM branches WHERE id = ?').get(branchId) : null;
  const config = branchRow ? (JSON.parse(branchRow.data).config || {}) : {};
  const unit = config.policyOverrides?.archive?.periodic?.unit || POLICY_DEFAULTS.archive.periodic.unit;
  const version = Math.max(1, Number(config.periodicArchiveVersion) || 1);
  const periodDate = report.periodRange || report.weekRange || submittedAt || new Date();
  const period = deriveArchivePeriod(unit, periodDate);
  return {
    id: 'branch-periodic-archive', version, unit: period.unit,
    periodKey: period.key, periodLabel: period.label, periodRange: period.range,
  };
}

export function _freezeArchiveSnapshots(db, writes, actor) {
  const write = writes.find((item) => item.table === 'periodic_archive_submissions');
  if (!write) return;
  const previous = new Map(db.prepare('SELECT id, data FROM periodic_archive_submissions').all()
    .map((row) => [row.id, JSON.parse(row.data)]));
  write.rows = write.rows.map((raw) => {
    const row = { ...raw };
    const before = previous.get(row.id);
    if (before?.archivePolicySnapshot) {
      row.archivePolicySnapshot = before.archivePolicySnapshot;
      return row;
    }
    delete row.archivePolicySnapshot;
    // 已提交的存量记录没有规则快照时保留未知态，不用当前规则猜历史。
    if (before?.status === 'submitted' || row.status !== 'submitted') return row;
    row.archivePolicySnapshot = _archiveSnapshotForActor(db, actor, row.submittedAt, row);
    return row;
  });
}
