// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
// leader-progress.js — 「本组组员进展」服务端汇总读接口（2026-09-15 批次 47-I · Q-23-41 ②）
// ════════════════════════════════════════════════════════════════
// 支书裁定（2026-09-15）：把「组长逐人归集」改为**服务端汇总**（原话：「照理说理想状态下，
//   我们的后台服务器已经自动把这个相关信息都后台计算汇总好了，特别是文字括号里面的内容那几项」）。
//
// 单一源：聚合口径**不在本文件重写**，直接 import 前端同源纯函数
//   `docs/src/services/member/member-progress.js::aggregateMemberProgress`（前端 mock 态亦调用它）——
//   与 `constants.js` / `config-clean.js` / `system-notice-templates.js` 同一惯例。
// 数据源：服务端四张表 `todos`（在办/超期）· `attendances`（缺勤）· `inspections`（考察待确认）·
//   `issues`（汇报态）——均为「id + data(JSON)」键值表。2026-11-01 性能批：personId 集**下推到 SQL**
//   预筛（`IN (…)`），不再四表全读后 JS 过滤；行序按 `rowid` 还原为原全表扫描序（`find()` 取首条口径不变）。
// ════════════════════════════════════════════════════════════════

import { DEFAULT_BRANCH_ID } from '../../docs/src/core/domain/constants.js';
import { LEADER_ROLES, BRANCH_READ_ROLES, groupOf } from '../../docs/src/core/domain/party-group-scope.js';
import { Router } from 'express';
import { requireAuth } from './auth.js';
import { aggregateMemberProgress } from '../../docs/src/services/member/member-progress.js';
// R-26③（2026-10-05 批次 388）：日期口径统一到**本地**（服务端单一源 `services/reporting.js`）
import { today as todayLocal } from '../services/reporting.js';
import { actorBranchId, branchSelectionError, createTableReader, resourceRowsForActor, selectedBranchRequiredError } from '../data/branch-scope.js';
import { checkDate } from '../security/gates/write-validation.js';

// 2026-12-02 批次 692：SQL 预筛工具下沉 `services/member/leader-progress-service.js`。
import {
  PERSON_IDS_MAX, placeholders, chunksFor, rowsMatching, usersByIds,
} from '../services/member/leader-progress-service.js';

export function createLeaderProgressRouter(db) {
  const router = Router();

  // GET /api/v1/leader/member-progress?personIds=p4,p5&today=YYYY-MM-DD
  // 返回：{ rows: [{ personId, active, overdue, absent, inspPending, reportState, reportKind, reportTitle }], today }
  // 「今天」由查询参数给定（缺省取服务端当日）——避免两端各自取时区导致超期判定口径未同步。
  router.get('/leader/member-progress', requireAuth(db), (req, res) => {
    const scopeDeny = branchSelectionError(req.actor, req.query.branchId);
    if (scopeDeny) return res.status(403).json({ error: scopeDeny });
    const selectionRequired = selectedBranchRequiredError(req.actor, req.query.branchId);
    if (selectionRequired) return res.status(400).json({ error: selectionRequired });
    const branchId = actorBranchId(req.actor) || req.query.branchId || null;
    const personIds = String(req.query.personIds || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!personIds.length) {
      return res.status(400).json({ error: 'personIds 必填（逗号分隔的人员 id）' });
    }
    if (personIds.length > PERSON_IDS_MAX) {
      return res.status(422).json({ error: `personIds 最多 ${PERSON_IDS_MAX} 个` });
    }
    // 读门（本批 P0-5）：组长只看本组；支委层 / 党委看支部；其他角色拒绝。
    const isLeader = LEADER_ROLES.has(req.actor.role);
    const isBranchReader = BRANCH_READ_ROLES.has(req.actor.role);
    if (!isLeader && !isBranchReader) {
      return res.status(403).json({ error: '无权限：仅党小组组长或支委层可查看成员进展' });
    }
    const requestedUsers = usersByIds(db, personIds);
    if (personIds.some((personId) => {
      const user = requestedUsers.get(personId);
      return !user || (branchId && (user.branchId || DEFAULT_BRANCH_ID) !== branchId);
    })) return res.status(403).json({ error: '无权限：只能查看所选支部成员进展' });
    if (isLeader) {
      const actorUser = usersByIds(db, [req.actor.id]).get(req.actor.id) || req.actor;
      const myGroup = groupOf(actorUser);
      const crossGroup = personIds.filter((personId) => groupOf(requestedUsers.get(personId)) !== myGroup);
      if (!myGroup || crossGroup.length) return res.status(403).json({ error: '无权限：只能查看本党小组成员进展' });
    }
    // 「今天」可由调用方给定，但必须是有日期语义的 `YYYY-MM-DD` 且与服务端当日相差 ≤1 天（防他端时区 / 手改口径判定超期）。
    const requestedToday = String(req.query.today || '').trim();
    if (requestedToday) {
      const invalidToday = checkDate('today', requestedToday);
      if (invalidToday) return res.status(422).json({ error: invalidToday });
      const serverToday = todayLocal();
      const driftDays = Math.abs(Date.parse(`${requestedToday}T00:00:00Z`) - Date.parse(`${serverToday}T00:00:00Z`)) / 86400000;
      if (driftDays > 1) return res.status(422).json({ error: 'today 与服务端当日相差不得超过 1 天' });
    }
    const today = requestedToday || todayLocal();
    // 请求级预载：支部过滤时逐行解析的关联行（activities 等）只读一次表，四张表共用同一 reader
    const branchReader = createTableReader(db);
    /** personId 集预筛 → 支部过滤（口径全在 branch-scope，本文件不重写） */
    const scopedRows = (table, columns) => resourceRowsForActor(
      db, table, rowsMatching(db, table, columns, personIds), req.actor, branchId, branchReader,
    );

    const rows = aggregateMemberProgress({
      persons: personIds.map((personId) => ({ personId })),
      todos: scopedRows('todos', ["json_extract(data, '$.personId')"]),
      attendance: scopedRows('attendances', ['person_id']),
      inspections: scopedRows('inspections', ["json_extract(data, '$.personId')"]),
      // 汇报态两处判据：`submittedBy`（本人上报）与 `assignee`（被点名待汇报）——取并集预筛
      issues: scopedRows('issues', ["json_extract(data, '$.submittedBy')", "json_extract(data, '$.assignee')"]),
      today,
    });

    res.json({ rows, today });
  });

  return router;
}
