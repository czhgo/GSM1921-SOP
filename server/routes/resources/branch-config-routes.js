// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/routes/resources/branch-config-routes.js —— **支部工作流模块配置写口**（S3 抽取 · 批次 659 · D-942）
//  自 `index.js::createResourcesRouter` **原样切出**（逐行机械搬迁）：
//    · PATCH /branches/:id/config（modules / blocks / workforce / 组织档案 / policyOverrides / capabilityPackages）；
//    · PATCH /branches/:id/config/rollback（单键回滚，CONFIG_ROLLBACK_KEYS 白名单）。
//  由 `index.js` 在**原注册点**调用 `registerBranchConfigRoutes(router, db)` ⇒ 路由集合与注册顺序不变。
//  边界：写权＝party-staff / 本支部现任支书 / 本副支书（按 `role.deputySecretary.branchConfig`）；域负责人仅本域
//    policyOverrides；净化唯一实现 = `services/branch/config-clean.js`（与前端 branch.js 同源）；留痕裁 CONFIG_HISTORY_MAX。
// ════════════════════════════════════════════════════════════════
import { requireAuth } from '../auth.js';
import { DEFAULT_BRANCH_ID } from '../../../docs/src/core/domain/constants.js';
import { sanitizeConfigModules, sanitizeConfigBlocks, sanitizeConfigWorkforce, sanitizeConfigOrg, sanitizeConfigPolicyOverrides, CONFIG_HISTORY_MAX, CONFIG_ROLLBACK_WHAT, CONFIG_ROLLBACK_KEYS } from '../../../docs/src/services/branch/config-clean.js';
import { CAPABILITY_PACKAGE_BY_ID } from '../../../docs/src/core/domain/capability-packages.js';
import { POLICY_DEFAULTS, POLICY_OVERRIDE_SECTIONS, policySectionsByRole } from '../../../docs/src/core/domain/policy-defaults.js';
import { bumpCollectionVersion } from '../../db.js';
import { deputyActionAllowed, deputyActionDenyReason } from '../../security/deputy-policy.js';
import { assertRowVersion } from '../../security/gates/write-validation.js';

export function registerBranchConfigRoutes(router, db) {
  // ── L2 支部工作流模块配置（2026-09-03 支书裁定：支部自治/支书操作/核心固定）────────
  // 支书/副支书管理本支部 modules、blocks 与 capabilityPackages；党委维护目录/模板，不代支部选配。
  // 党委组织员仍可管理组织档案、分工与制度参数；本端点不触碰顶层治理字段（name/type/secretaryId/status）。
  // 2026-09-06 换组织向导（支书 R4）：白名单扩 config.headerTitle/desc/themePreset（组织档案域，
  // 仍在 config 内、非治理字段）；配置变更统一追加 config.configChangeHistory（by/at/what/from/to）。
  // 2026-09-09 副书同权（支书批）：config 写权扩展本副支书（deputy-secretary 且归属该支部）——同现任支书。
  router.patch('/branches/:id/config', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!actor) return res.status(401).json({ error: '未登录' });
    const row = db.prepare('SELECT data FROM branches WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: '支部不存在' });
    const branch = JSON.parse(row.data);

    const isStaff = actor.role === 'party-staff';
    const isSecretary = !!branch.secretaryId && actor.id === branch.secretaryId;
    const isDeputyHere = actor.role === 'deputy-secretary' && (actor.branchId || DEFAULT_BRANCH_ID) === branch.id;
    // 批4（2026-09-09 支书批「域参数」）：域负责人（本支部纪检/组织/组长）仅可写自己域节 policyOverrides，
    //   与前端 branch.js::POLICY_SECTION_BY_DOMAIN_ROLE 同口径——一域可辖多节（2026-09-27 支书「补入口」批）。
    const DOMAIN_SECTIONS_BY_ROLE = policySectionsByRole();
    let domainSections = [];
    if (!isStaff && !isSecretary && !isDeputyHere && (actor.branchId || DEFAULT_BRANCH_ID) === branch.id) {
      domainSections = DOMAIN_SECTIONS_BY_ROLE[actor.role] || [];
    }
    const fullRights = isStaff || isSecretary || isDeputyHere;
    // 副支书操作权（2026-11-20 批次 579）：branchConfig 被支部参数关闭时，副支书不得改支部配置。
    if (isDeputyHere && !deputyActionAllowed(db, actor, 'branchConfig')) {
      return res.status(403).json({ error: deputyActionDenyReason('branchConfig') });
    }
    if (!fullRights && !domainSections.length) {
      return res.status(403).json({ error: '无权限：仅本支部现任支书/副支书或党委组织员可配置（域负责人仅可改本域参数）' });
    }

    const cfg = req.body?.config;
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
      return res.status(400).json({ error: 'body.config 须为对象' });
    }
    const hasModules = Object.prototype.hasOwnProperty.call(cfg, 'modules');
    const hasBlocks = Object.prototype.hasOwnProperty.call(cfg, 'blocks');
    const hasWorkforce = Object.prototype.hasOwnProperty.call(cfg, 'workforce');
    const hasOrg = ['headerTitle', 'desc', 'themePreset'].some(k => Object.prototype.hasOwnProperty.call(cfg, k));
    const hasPolicy = Object.prototype.hasOwnProperty.call(cfg, 'policyOverrides');
    const hasCapabilityPackages = Object.prototype.hasOwnProperty.call(cfg, 'capabilityPackages');
    if (!hasModules && !hasBlocks && !hasWorkforce && !hasOrg && !hasPolicy && !hasCapabilityPackages) {
      return res.status(400).json({ error: '至少提供 config.modules / config.blocks / config.capabilityPackages / config.workforce / 组织档案字段(headerTitle/desc/themePreset) / policyOverrides 之一' });
    }
    // 2026-10-21 批次 501（D-825，支书裁「党委就是管理后台」）：**推翻批次 448 的写门**——
    //   党委可代支部配置 modules / blocks / capabilityPackages（留痕行带 `byRole`，见下方 history）；
    //   支部（支书 / 副支书）仍可自行修改、后写覆盖。未选支部时仍按 branchScope 拒绝（不回落 br-b1）。
    // 域负责人（无全量权）只允许 policyOverrides 且仅自己域节
    if (!fullRights && (hasModules || hasBlocks || hasWorkforce || hasOrg || hasCapabilityPackages || !hasPolicy)) {
      return res.status(403).json({ error: '无权限：域负责人仅可配置本域参数（config.policyOverrides）' });
    }
    const prevConfig = { ...(branch.config || {}) }; const configVersionDeny = assertRowVersion(branch, req); if (configVersionDeny) return res.status(configVersionDeny.status).json(configVersionDeny.body); // 批次 564 Task 16：配置行走同一把锁（缺 If-Match ⇒ 428，过期 ⇒ 409＋latest）
    const nextConfig = { ...prevConfig };
    if (hasModules) {
      const m = cfg.modules;
      if (m === null) {
        nextConfig.modules = null; // 恢复默认（全开 + 注册顺序）
      } else if (!m || typeof m !== 'object' || Array.isArray(m)) {
        return res.status(400).json({ error: 'config.modules 须为对象 { hiddenTabIds, tabOrder } 或 null' });
      } else {
        nextConfig.modules = sanitizeConfigModules(m); // 净化唯一实现 = docs/src/services/branch/config-clean.js（与前端 branch.js 同源）
      }
    }
    if (hasBlocks) {
      const b = cfg.blocks;
      if (b === null) {
        nextConfig.blocks = null; // 恢复默认（产出块/工作流块全开 + 注册顺序）
      } else if (!b || typeof b !== 'object' || Array.isArray(b) || (!b.outputBlocks && !b.workflowBlocks)) {
        return res.status(400).json({ error: 'config.blocks 须为对象 { outputBlocks?, workflowBlocks? }（至少其一）或 null' });
      } else {
        nextConfig.blocks = sanitizeConfigBlocks(b); // 净化唯一实现 = docs/src/services/branch/config-clean.js（与前端 branch.js 同源）
      }
    }
    if (hasWorkforce) {
      const wf = cfg.workforce;
      if (wf === null) {
        nextConfig.workforce = null; // 恢复默认缺省分工（SOP 责任人列）
      } else if (!wf || typeof wf !== 'object' || Array.isArray(wf)) {
        return res.status(400).json({ error: 'config.workforce 须为对象 { moduleId: { ownerType, ownerId } } 或 null' });
      } else {
        nextConfig.workforce = sanitizeConfigWorkforce(wf); // 净化唯一实现 = docs/src/services/branch/config-clean.js（与前端 branch.js 同源）
      }
    }
    if (hasCapabilityPackages) {
      const requested = cfg.capabilityPackages;
      if (requested === null) {
        nextConfig.capabilityPackages = null;
      } else if (!requested || typeof requested !== 'object' || Array.isArray(requested)
        || requested.schemaVersion !== 1 || !requested.packages || typeof requested.packages !== 'object' || Array.isArray(requested.packages)) {
        return res.status(400).json({ error: 'config.capabilityPackages 须为 { schemaVersion: 1, packages: {...} } 或 null' });
      } else {
        const current = prevConfig.capabilityPackages?.packages || {};
        const incoming = {};
        for (const [id, selection] of Object.entries(requested.packages)) {
          const definition = CAPABILITY_PACKAGE_BY_ID.get(id);
          if (!definition || !selection || typeof selection !== 'object' || Array.isArray(selection)
            || selection.version !== definition.version || typeof selection.enabled !== 'boolean') {
            return res.status(400).json({ error: `业务能力包选择无效：${id}` });
          }
          if (!selection.enabled && !['optional', 'local'].includes(definition.applicability)) {
            return res.status(400).json({ error: `「${definition.name}」不是可由支部关闭的能力包` });
          }
          incoming[id] = selection.enabled === current[id]?.enabled && selection.version === current[id]?.version
            ? current[id]
            : { version: definition.version, enabled: selection.enabled, updatedBy: actor.id, updatedAt: new Date().toISOString() };
        }
        const merged = { ...current, ...incoming };
        for (const [id, selection] of Object.entries(merged)) {
          const definition = CAPABILITY_PACKAGE_BY_ID.get(id);
          if (selection.enabled && (definition?.dependencies || []).some((dependency) => merged[dependency]?.enabled === false)) {
            return res.status(409).json({ error: `「${definition.name}」依赖的能力包已停用` });
          }
        }
        nextConfig.capabilityPackages = { schemaVersion: 1, packages: merged };
      }
    }
    if (hasOrg) {
      // 组织档案域（headerTitle/desc/themePreset）：净化单一实现 = config-clean sanitizeConfigOrg
      const orgClean = sanitizeConfigOrg(cfg);
      if (Object.prototype.hasOwnProperty.call(orgClean, 'headerTitle')) nextConfig.headerTitle = orgClean.headerTitle;
      if (Object.prototype.hasOwnProperty.call(orgClean, 'desc')) nextConfig.desc = orgClean.desc;
      if (Object.prototype.hasOwnProperty.call(orgClean, 'themePreset')) nextConfig.themePreset = orgClean.themePreset;
      // headerTitle 不允许清空（空串净化时被丢弃）→ 写空回退支部名
      if (nextConfig.headerTitle === undefined && cfg.headerTitle !== undefined) nextConfig.headerTitle = branch.name || '';
    }
    if (hasPolicy) {
      // 批4 域参数：与前端 branch.js savePolicyOverrides 同语义（节=null 删除该节覆盖；净化唯一实现 =
      // config-clean sanitizeConfigPolicyOverrides；白名单节校验 POLICY_OVERRIDE_SECTIONS）。
      const p = cfg.policyOverrides;
      const prevPo = (prevConfig.policyOverrides && typeof prevConfig.policyOverrides === 'object' && !Array.isArray(prevConfig.policyOverrides))
        ? JSON.parse(JSON.stringify(prevConfig.policyOverrides))
        : {};
      const nextPo = { ...prevPo };
      if (!fullRights) {
        // 域负责人：只允许声明自己域节（一域可辖多节；null=恢复该域默认）
        if (p === null || p === undefined || typeof p !== 'object' || Array.isArray(p)
          || !Object.keys(p).some(k => domainSections.includes(k))
          || Object.keys(p).some(k => !domainSections.includes(k))) {
          return res.status(400).json({ error: `域负责人仅可配置本域参数（policyOverrides.${domainSections.join(' / ')}，或置 null 恢复该域默认）` });
        }
      }
      if (p === null) {
        nextConfig.policyOverrides = null; // 全量恢复默认（仅支书/副支书/党委）
      } else if (typeof p !== 'object' || Array.isArray(p)) {
        return res.status(400).json({ error: 'config.policyOverrides 须为对象（节 → 值/null）或 null' });
      } else {
        for (const sec of Object.keys(p)) {
          if (!POLICY_OVERRIDE_SECTIONS.includes(sec)) continue; // 白名单外节忽略
          if (!fullRights && !domainSections.includes(sec)) continue; // 域负责人收窄（前述 400 已兜底）
          if (p[sec] === null) {
            if (Object.prototype.hasOwnProperty.call(nextPo, sec)) delete nextPo[sec];
            continue;
          }
          const clean = sanitizeConfigPolicyOverrides({ [sec]: p[sec] });
          if (!clean || !clean[sec]) continue; // 全非法/空 → 该节不写
          nextPo[sec] = clean[sec];
        }
        nextConfig.policyOverrides = Object.keys(nextPo).length ? nextPo : null;
      }
      const oldArchiveUnit = prevPo.archive?.periodic?.unit || POLICY_DEFAULTS.archive.periodic.unit;
      const nextArchiveUnit = nextConfig.policyOverrides?.archive?.periodic?.unit || POLICY_DEFAULTS.archive.periodic.unit;
      const previousVersion = Math.max(1, Number(prevConfig.periodicArchiveVersion) || 1);
      nextConfig.periodicArchiveVersion = oldArchiveUnit === nextArchiveUnit ? previousVersion : previousVersion + 1;
    }

    // 配置变更留痕（2026-09-06 支书 R4：即时生效 + 留痕；低频可回滚，不设审批闸）
    // 逐键 diff prevConfig → nextConfig，有实质变化才追加 {by,at,what,from,to,why?}；空变化不产生冗余条目。
    // 2026-09-09 审计内核：body.why=依据/出处（可选，来源页回填如 REVIEW_QUEUE 附录编号）落到留痕行；
    // 历史保留最近 CONFIG_HISTORY_MAX 条（追加即裁剪最早）。
    const whyRaw = req.body && req.body.why;
    const why = typeof whyRaw === 'string' && whyRaw.trim() ? whyRaw.trim() : undefined;
    const history = Array.isArray(prevConfig.configChangeHistory) ? [...prevConfig.configChangeHistory] : [];
    const at = new Date().toISOString();
    const jsonEq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    for (const k of CONFIG_ROLLBACK_KEYS) {
      if (!jsonEq(prevConfig[k], nextConfig[k])) {
        const row = { by: actor.id, byRole: actor.role || null, at, what: k, from: prevConfig[k] ?? null, to: nextConfig[k] ?? null };
        if (why !== undefined) row.why = why;
        history.push(row);
      }
    }
    nextConfig.configChangeHistory = history.length > CONFIG_HISTORY_MAX ? history.slice(-CONFIG_HISTORY_MAX) : history;

    branch.config = nextConfig; branch.updatedAt = new Date().toISOString(); // 批次 564 Task 16：配置写推进版本戳（否则 If-Match 永远拦不住第二次并发写）
    db.prepare('UPDATE branches SET data = ? WHERE id = ?').run(JSON.stringify(branch), branch.id);
    bumpCollectionVersion(db, 'branches');
    res.json(branch);
  });

  // ── 配置单键回滚（2026-09-09 支书批「审计内核」B2：与前端 branch.js rollbackBranchConfig 同源）────────
  // PATCH /branches/:id/config/rollback —— body：{ targetEntryAt?, index?, why? }（定位二选一；
  // targetEntryAt=留痕条目 at；index=历史数组序号 0 起）。语义：定位一条单键变更 → 将其 to→from
  // 写回该配置键（跨键不动）→ 追加 { what:'rollback', from:回滚前该键现值, to:回滚值, by, why? } → 裁剪至上限。
  // 角色门（与 PATCH /branches/:id/config 同口径）：party-staff / 本支部现任支书 / 本副支书（同支部）。
  router.patch('/branches/:id/config/rollback', requireAuth(db), (req, res) => {
    const actor = req.actor;
    if (!actor) return res.status(401).json({ error: '未登录' });
    const row = db.prepare('SELECT data FROM branches WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: '支部不存在' });
    const branch = JSON.parse(row.data);
    const isStaff = actor.role === 'party-staff';
    const isSecretary = !!branch.secretaryId && actor.id === branch.secretaryId;
    const isDeputyHere = actor.role === 'deputy-secretary' && (actor.branchId || DEFAULT_BRANCH_ID) === branch.id;
    if (isDeputyHere && !deputyActionAllowed(db, actor, 'branchConfig')) {
      return res.status(403).json({ error: deputyActionDenyReason('branchConfig') });
    }
    if (!(isStaff || isSecretary || isDeputyHere)) {
      return res.status(403).json({ error: '无权限：仅本支部现任支书/副支书或党委组织员可回滚配置' });
    }
    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) ? req.body : {};
    const history = Array.isArray(branch.config && branch.config.configChangeHistory)
      ? [...branch.config.configChangeHistory]
      : [];
    let entry = null;
    if (typeof body.targetEntryAt === 'string' && body.targetEntryAt) {
      entry = history.find((e) => e && e.at === body.targetEntryAt) || null;
    } else if (Number.isInteger(body.index) && body.index >= 0 && body.index < history.length) {
      entry = history[body.index];
    }
    if (!entry) {
      return res.status(400).json({ error: '未找到该条变更记录（须提供 targetEntryAt 或 index）' });
    }
    // 2026-10-22 批次 501（`D-825`）：党委即管理后台，代配置含回滚——原「党委不能回滚 modules/blocks」随写门一并撤销；
    //   留痕（含回滚行）仍逐条追加，支部可再行覆盖。
    if (!CONFIG_ROLLBACK_KEYS.includes(entry.what)) {
      return res.status(400).json({ error: `该条为「${entry.what}」留痕（跨键/聚合/回滚），不支持单键回滚` });
    }
    const revert = entry.from === undefined ? null : entry.from;
    const liveVal = (branch.config || {})[entry.what] ?? null; // 回滚前该键实际现值（留痕 from 口径）
    const at = new Date().toISOString();
    const whyRaw = body.why;
    const why = typeof whyRaw === 'string' && whyRaw.trim() ? whyRaw.trim() : undefined;
    const rbRow = { by: actor.id, at, what: CONFIG_ROLLBACK_WHAT, from: liveVal, to: revert ?? null };
    if (why !== undefined) rbRow.why = why;
    history.push(rbRow);
    const nextConfig = {
      ...(branch.config || {}),
      [entry.what]: revert,
      configChangeHistory: history.length > CONFIG_HISTORY_MAX ? history.slice(-CONFIG_HISTORY_MAX) : history,
    };
    branch.config = nextConfig; branch.updatedAt = new Date().toISOString(); // 批次 564 Task 16：回滚同属配置写，推进版本戳（不让回滚成为绕过 If-Match 的后门）
    db.prepare('UPDATE branches SET data = ? WHERE id = ?').run(JSON.stringify(branch), branch.id);
    bumpCollectionVersion(db, 'branches');
    res.json(branch);
  });
}
