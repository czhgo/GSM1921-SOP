// role: [工程师]+[AI]
// server/services/committee/committee-vote-service.js —— 建会冻结表决名单（纯判定）
// 2026-12-02 批次 692：从 `routes/committee.js` 原样切出（路由只留端点）。

import { DEFAULT_BRANCH_ID, resolveCommitteeIds } from '../../../docs/src/core/domain/constants.js';
import { getRosterConfig, rosterEligibleIds } from '../../../docs/src/core/domain/roster-eligibility.js';

const listTable = (db, table) => db.prepare(`SELECT data FROM ${table}`).all().map((r) => JSON.parse(r.data));

export function resolveFrozenVoterIds(db, activity) {
  const scope = activity?.voteConfig?.voterScope;
  const branchId = activity?.branchId || DEFAULT_BRANCH_ID;
  const members = listTable(db, 'users').filter((u) => u && (u.branchId || DEFAULT_BRANCH_ID) === branchId);
  const eligible = new Set(rosterEligibleIds(members, getRosterConfig()));
  if (scope === 'committee') {
    const committee = resolveCommitteeIds(members);
    if (committee.error) return { error: committee.error };
    return { ids: committee.ids.map(String).filter((id) => eligible.has(id)) };
  }
  if (scope === 'formal-only' || scope === 'formal-plus-prep') {
    const stages = scope === 'formal-only' ? ['正式党员'] : ['正式党员', '预备党员'];
    return {
      ids: members.filter((u) => eligible.has(String(u.id)) && stages.includes(u.developStage)).map((u) => String(u.id)),
    };
  }
  return { error: `表决范围无效：voterScope(${scope || '缺失'})，只支持 committee / formal-only / formal-plus-prep` };
}
