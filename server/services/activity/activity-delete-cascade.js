// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/services/activity/activity-delete-cascade.js —— **活动物理删除级联**（S3 抽取 · 批次 664 · D-942；689 下沉 services）
//  自 `index.js` **原样切出**（逐行机械搬迁）：同事务清理子记录 / 附件引用 / 聚合键并推进集合版本；
//    `D-876`：报名与表决属历史留痕，不随活动物理删除（写 `activitySnapshot` 快照）。
// ════════════════════════════════════════════════════════════════
import { readCollectionVersions, bumpCollectionVersion, rebuildShadowTables } from '../../db.js';
import { activityCreationDeny, activityOrganizerExceptionDeny, activityOperationAllowed, activityWorkgroupUpdate, attendanceWriteDeny, attendanceConfirmDeny, isAttendanceConfirmOnlyChange, createActivityWorkgroup, createTaskforceWorkgroup, syncActivityWorkgroup, taskforceScopeDeny, taskforceScopePatchDeny } from './workgroup-policy.js';

/** 活动物理删除事务：级联清理业务记录、附件引用与子记录聚合键，并推进快照集合版本。
 *  D-876（2026-11-15 支书裁定）：报名与表决属历史留痕，不随活动物理删除——在同一事务内
 *  给每行写 `activitySnapshot`（标题 / 日期 / 类型 / 场景 / 删除时间）；匿名表决只加快照。 */
export function deleteActivityCascade(db, id) {
  return db.transaction(() => {
    const existingRow = db.prepare('SELECT data FROM activities WHERE id = ?').get(id);
    if (!existingRow) return { found: false, versions: {}, filePaths: [] };
    const existing = JSON.parse(existingRow.data);
    const deletedAt = new Date().toISOString();
    db.prepare('DELETE FROM activities WHERE id = ?').run(id);

    const changed = new Set(['activities']);
    const filePaths = new Set();
    const deleteMatching = (tableName, collection, predicate) => {
      let count = 0;
      for (const row of db.prepare(`SELECT id, data FROM ${tableName}`).all()) {
        const data = JSON.parse(row.data);
        if (!predicate(data)) continue;
        if (data.filePath) filePaths.add(data.filePath);
        db.prepare(`DELETE FROM ${tableName} WHERE id = ?`).run(row.id);
        count++;
      }
      if (count && collection) changed.add(collection);
    };
    // 保留型子记录（D-876）：只补活动快照，不动其它字段；匿名表决仍不写 personId→选项映射。
    const stampActivitySnapshot = (tableName, collection, predicate) => {
      const snapshot = {
        id: existing.id ?? id,
        title: existing.title ?? null,
        date: existing.date ?? null,
        type: existing.type ?? null,
        scenarioId: existing.scenarioId ?? null,
        deletedAt,
      };
      let count = 0;
      for (const row of db.prepare(`SELECT id, data FROM ${tableName}`).all()) {
        const data = JSON.parse(row.data);
        if (!predicate(data)) continue;
        db.prepare(`UPDATE ${tableName} SET data = ? WHERE id = ?`)
          .run(JSON.stringify({ ...data, activitySnapshot: snapshot }), row.id);
        count++;
      }
      if (count && collection) changed.add(collection);
    };

    for (const [tableName, collection] of [
      ['tasks', 'tasks'], ['attendances', 'attendances'], ['inspections', 'inspections'],
      ['assignments', 'assignments'], ['activity_reviews', 'activityReviews'], ['makeup_tasks', 'makeupTasks'],
    ]) deleteMatching(tableName, collection, (row) => row.activityId === id);
    stampActivitySnapshot('signups', 'signups', (row) => row.sourceType === 'activity' && row.sourceId === id);
    deleteMatching('notices', 'notices', (row) => row.targetType === 'activity' && row.targetId === id);
    deleteMatching('todos', 'todos', (row) => row.sourceType === 'activity' && row.sourceId === id);
    deleteMatching('archive_records', 'archiveRecords', (row) => row.activityId === id);
    deleteMatching('file_space_records', 'fileSpaceRecords', (row) =>
      row.activityId === id || (row.sourceType === 'activity' && row.sourceId === id));
    deleteMatching('image_records', 'imageRecords', (row) => row.activityId === id);
    stampActivitySnapshot('agenda_votes', null, (row) => row.activityId === id);

    // 活动工作组随活动删除；它自己的成员、授权、任务、产出与冻结名单一并清理。
    // 其他工作组的任务/产出仍属于原工作组，只解除已删除活动的引用，保留历史记录。
    const activityWorkgroups = db.prepare('SELECT id, data FROM workgroups').all()
      .map((row) => ({ id: row.id, ...JSON.parse(row.data) }))
      .filter((row) => row.sourceType === 'activity' && row.sourceId === id);
    const activityWorkgroupIds = new Set([...activityWorkgroups.map((row) => row.id), syncActivityWorkgroup({ id }).id]);
    for (const table of ['workgroup_members', 'workgroup_grants', 'workgroup_tasks', 'workgroup_outputs']) {
      for (const row of db.prepare(`SELECT id, data FROM ${table}`).all()) {
        const data = JSON.parse(row.data);
        if (activityWorkgroupIds.has(data.workgroupId)) db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(row.id);
      }
    }
    for (const row of db.prepare('SELECT id, data FROM workgroups').all()) {
      const data = JSON.parse(row.data);
      if (activityWorkgroupIds.has(row.id) || (data.sourceType === 'activity' && data.sourceId === id)) {
        db.prepare('DELETE FROM workgroups WHERE id = ?').run(row.id);
      }
    }
    for (const row of db.prepare('SELECT id, data FROM attendance_rosters').all()) {
      if (JSON.parse(row.data).activityId === id) db.prepare('DELETE FROM attendance_rosters WHERE id = ?').run(row.id);
    }
    for (const table of ['workgroup_tasks', 'workgroup_outputs']) {
      for (const row of db.prepare(`SELECT id, data FROM ${table}`).all()) {
        const data = JSON.parse(row.data);
        if (data.activityId === id) {
          db.prepare(`UPDATE ${table} SET data = ? WHERE id = ?`).run(JSON.stringify({ ...data, activityId: null }), row.id);
        }
      }
    }

    const aggregateRow = db.prepare("SELECT data FROM act_sub_records WHERE id = '__root__'").get();
    if (aggregateRow) {
      const root = JSON.parse(aggregateRow.data);
      const aggregate = root && root.body && typeof root.body === 'object' && !Array.isArray(root.body)
        ? root.body : root;
      if (Object.prototype.hasOwnProperty.call(aggregate, id)) {
        delete aggregate[id];
        const nextRoot = root && root.body && typeof root.body === 'object' && !Array.isArray(root.body)
          ? { ...root, body: aggregate } : { id: '__root__', body: aggregate };
        db.prepare("UPDATE act_sub_records SET data = ? WHERE id = '__root__'")
          .run(JSON.stringify(nextRoot));
        changed.add('actSubRecords');
      }
    }

    // 文件系统写入无法与 SQLite 回滚；仅在事务提交后删除文件，且保留仍被引用的文件。
    const removableFiles = [];
    for (const filePath of filePaths) {
      const stillReferenced = ['branch_docs', 'file_space_records', 'image_records', 'archive_records']
        .some((table) => db.prepare(`SELECT data FROM ${table}`).all()
          .some((row) => JSON.parse(row.data).filePath === filePath));
      if (!stillReferenced) {
        db.prepare('DELETE FROM attachments WHERE path = ?').run(filePath);
        removableFiles.push(filePath);
      }
    }

    const versions = {};
    for (const collection of changed) versions[collection] = bumpCollectionVersion(db, collection);
    return { found: true, versions, filePaths: removableFiles };
  })();
}
