// role: [工程师]+[AI]
// server/services/core/health-service.js —— 深检查 / 备份最新时间（纯读 + 文件系统探测）
// 2026-12-02 批次 692：从 `routes/health.js` 原样切出（路由只留端点）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** 备份根目录（与 backup.mjs 缺省输出同源） */
export const DEFAULT_BACKUP_DIR = path.join(SERVER_DIR, 'backups');

/** 单项检查：抛错即失败；只回失败代码，不回路径细节 */
function runCheck(id, fn) {
  try {
    const detail = fn();
    const check = { id, ok: true };
    if (detail !== undefined) check.detail = detail;
    return check;
  } catch (e) {
    return { id, ok: false, error: e?.code || 'failed' };
  }
}

/**
 * 最近一次备份时间（ISO）：现扫备份目录取最新修改项；目录不存在 / 为空 ⇒ null。
 * 备份脚本（`scripts/ops/backup.mjs`）是独立进程，运行中的服务只能从磁盘读这个事实。
 */
export function latestBackupAt(backupDir = DEFAULT_BACKUP_DIR) {
  try {
    let latest = 0;
    for (const name of fs.readdirSync(backupDir)) {
      const stat = fs.statSync(path.join(backupDir, name));
      if (stat.mtimeMs > latest) latest = stat.mtimeMs;
    }
    return latest ? new Date(latest).toISOString() : null;
  } catch (_) {
    return null;
  }
}

/**
 * 深检查（纯函数 + 文件系统探测；不做网络请求）。
 * @param {import('better-sqlite3').Database} db
 * @param {{backupDir?:string}} [options]
 */
export function deepHealth(db, { backupDir = DEFAULT_BACKUP_DIR } = {}) {
  let schemaVersion = null;
  const checks = [
    runCheck('db-read', () => {
      db.prepare('SELECT 1 AS ok').get();
    }),
    runCheck('schema-version', () => {
      schemaVersion = db.pragma('user_version', { simple: true });
      if (!(Number(schemaVersion) >= 1)) throw new Error('迁移尚未应用');
    }),
    runCheck('backup-dir-writable', () => {
      fs.mkdirSync(backupDir, { recursive: true });
      fs.accessSync(backupDir, fs.constants.W_OK);
    }),
  ];
  const ok = checks.every((check) => check.ok);
  return {
    ok,
    status: ok ? 'ok' : 'degraded',
    schemaVersion,
    checks,
    lastBackupAt: latestBackupAt(backupDir),
    checkedAt: new Date().toISOString(),
  };
}
