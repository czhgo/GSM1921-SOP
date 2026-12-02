// server/routes/system-notices.js — 系统派生通知端点
// R-22（2026-09-13）：把「系统派生通知」的生成权收到服务端。前端不再自述可信标记，
// 由本端点按注册表（server/system-notice-kinds.js）复算授权、生成文案并落库。
//   POST /api/v1/system-notices  body = { kind, sourceId, payload }
//     · 未登录 → 401（requireAuth）
//     · kind 不在注册表 → 400（附可懂文案）
//     · authorize 不通过 → 403
//     · 通过 → 由 build 生成通知写入 notices 表 → 201 + 新通知
// 2026-12-02 批次 690：来源解析 / 模型收口 / 受众策略判定下沉 `services/core/system-notice-service.js`。
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { requireAuth } from './auth.js';
import { SYSTEM_NOTICE_KINDS, audiencePolicyOf } from '../system-notice-kinds.js';
// R-26③（2026-10-05 批次 388）：日期口径统一到**本地**（服务端单一源 `services/reporting.js`）
import { today as todayLocal } from '../services/reporting.js';
import { actorBranchId, resourceBranchId } from '../data/branch-scope.js';
import { bumpCollectionVersion } from '../db.js';
import {
  hasAudience, isBroadcastNotice, normalizeSystemNotice, noticeSource,
} from '../services/core/system-notice-service.js';

export function createSystemNoticesRouter(db) {
  const router = Router();

  router.post('/system-notices', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!actor) return res.status(401).json({ error: '未登录' });

    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const kind = typeof body.kind === 'string' ? body.kind.trim() : '';
    const def = SYSTEM_NOTICE_KINDS[kind];
    if (!def) {
      return res.status(400).json({ error: `未知的系统通知类型：${kind || '（空）'}` });
    }

    const payload = (body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload))
      ? body.payload
      : {};
    const ctx = { actor, sourceId: body.sourceId != null ? String(body.sourceId) : null, payload, db };

    let allowed = false;
    try {
      allowed = def.authorize(ctx) === true;
    } catch (e) {
      // authorize 内部异常按「不通过」处理（fail-closed），并留日志便于排查
      console.warn(`[system-notices] authorize 异常（kind=${kind}）：`, e);
      allowed = false;
    }
    if (!allowed) {
      return res.status(403).json({ error: `无权限：当前身份不能触发「${kind}」系统通知` });
    }

    const resolvedSource = noticeSource(db, kind, ctx.sourceId, payload);
    const sourceBranchId = resolvedSource
      ? resourceBranchId(db, resolvedSource.resource, resolvedSource.row)
      : null;
    const ownBranch = actorBranchId(actor);
    if (ownBranch && resolvedSource && !sourceBranchId) {
      return res.status(403).json({ error: '无权限：无法确认业务记录的支部归属' });
    }
    if (ownBranch && sourceBranchId && ownBranch !== sourceBranchId) {
      return res.status(403).json({ error: '无权限：不能为其他支部触发系统通知' });
    }

    // B-552-5（2026-11-18 批次 566）：幂等键——调用方可选 `eventKey`；同一 `eventKey`（同一支部）重复投递
    //   只保留一条并返回既有记录（200，不新增）。无 `eventKey` 时行为不变。
    const eventKey = typeof body.eventKey === 'string' ? body.eventKey.trim() : '';
    const eventScopeBranchId = sourceBranchId || ownBranch || null;
    if (eventKey) {
      const existing = db.prepare("SELECT data FROM notices WHERE json_extract(data,'$.eventKey') = ?").all(eventKey)
        .map((raw) => JSON.parse(raw.data))
        .find((row) => (row.branchId || null) === eventScopeBranchId);
      if (existing) {
        // 幂等键必须指向同一通知类型与同一来源：不匹配时 409 报错，不得把旧记录当成本次结果返回。
        // 来源 id 以落库坐标 `targetId` 为准（模板由 sourceId 派生 targetId；`sourceId` 字段本身不落库）。
        const existingSourceId = existing.sourceId ?? existing.targetId ?? '';
        if (existing.systemKind !== kind || String(existingSourceId) !== String(ctx.sourceId ?? '')) {
          return res.status(409).json({ error: `eventKey 已用于其他通知（kind=${existing.systemKind || '—'}）` });
        }
        return res.status(200).json(existing);
      }
    }

    let built;
    try {
      built = def.build(ctx);
    } catch (e) {
      console.warn(`[system-notices] build 失败（kind=${kind}）：`, e);
      return res.status(500).json({ error: '系统通知生成失败' });
    }
    // 2026-11-07 批次 535：落库保留 systemKind，供读侧策略 / 存量迁移识别来源（不再只靠 kind='system'）。
    built.systemKind = built.systemKind || kind;
    // CASE-AI-004（2026-11-07 批次 535）：写侧受众策略——required 必须有受众，broadcast 必须显式 all。
    const policy = audiencePolicyOf(kind);
    if (policy === 'required' && !hasAudience(built)) {
      return res.status(422).json({ error: `系统通知「${kind}」缺少受众，已拒绝落库` });
    }
    if (policy === 'broadcast' && !isBroadcastNotice(built)) {
      return res.status(422).json({ error: `广播通知「${kind}」必须显式 audience:['all']` });
    }
    // id/publishDate 由服务端补齐并覆盖，杜绝客户端携带同名锚点字段
    const id = `ntc-${randomUUID().slice(0, 8)}`;
    const notice = normalizeSystemNotice({
      ...built,
      ...((sourceBranchId || ownBranch) ? { branchId: sourceBranchId || ownBranch } : {}),
      ...(eventKey ? { eventKey } : {}),
      id,
      publishDate: todayLocal(),
    });
    db.prepare('INSERT OR REPLACE INTO notices (id, data) VALUES (?, ?)').run(id, JSON.stringify(notice));
    // R10-D02：系统通知是语义写口，必须推进 notices 版本，否则别的设备整表快照会删掉它。
    bumpCollectionVersion(db, 'notices');
    res.status(201).json(notice);
  });

  return router;
}
