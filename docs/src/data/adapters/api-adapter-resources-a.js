// role: [工程师]+[AI]
// data/adapters/api-adapter-resources-a.js — API 适配器资源分组（S4 批次 683 自 api-adapter.js 切出）
// 只声明资源方法；HTTP 底座在 api-adapter-helpers.js，入口 api-adapter.js 合并为 ApiAdapter。

import { _get, _post, _patch, _put, _delete, _request, recordRowVersions } from './api-adapter-helpers.js?v=20261120a';

export const RESOURCE_ADAPTERS_A = {
  activities: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/activities${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/activities', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/activities/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/activities/${id}`);
    },

    archive(id) {
      return _post(`/api/v1/activities/${id}/archive`);
    },

    // 2026-09-21 批次 132：品牌认定＝提案 → 支委会通过后确定 ⇒ 本口**只能取消**（服务端同门同语义）
    revokeBrand(id) {
      return _post(`/api/v1/activities/${id}/brand`);
    },
  },

  tasks: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/tasks${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/tasks', data);
    },

    update(taskId, patch) {
      return _patch(`/api/v1/tasks/${taskId}`, patch);
    },
  },

  attendances: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/attendances${query ? '?' + query : ''}`);
    },

    listByActivity(activityId) {
      return _get(`/api/v1/attendances?activityId=${activityId}`);
    },

    create(data) {
      return _post('/api/v1/attendances', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/attendances/${id}`, patch);
    },
  },

  inspections: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/inspections${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/inspections', data);
    },
  },

  taskforces: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/taskforces${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/taskforces', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/taskforces/${id}`, patch);
    },

    dissolve(id, data) {
      return _post(`/api/v1/taskforces/${encodeURIComponent(id)}/dissolution`, data);
    },

    delete(id) {
      return _delete(`/api/v1/taskforces/${id}`);
    },
  },

  notices: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/notices${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/notices', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/notices/${id}`, patch);
    },
  },

  todos: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/todos${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/todos', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/todos/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/todos/${id}`);
    },
  },

  assignments: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/assignments${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/assignments', data);
    },

    // 批次 359（`D-750` 续答「全 CRUD」）：补 `update` / `delete`（服务端「通用资源 CRUD」对 29 个资源名
    //   本就有 `PATCH /<资源名>/:id` 与 `DELETE /<资源名>/:id` ⇒ 前端补齐即可，**服务端零改动**）。
    update(id, patch) {
      return _patch(`/api/v1/assignments/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/assignments/${id}`);
    },
  },

  makeupTasks: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      // 注：服务端按资源名注册路由（/makeupTasks），非连字符形式 —— 与 resources.js 对齐
      return _get(`/api/v1/makeupTasks${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/makeupTasks', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/makeupTasks/${id}`, patch);
    },
  },

  fileSpaceRecords: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      // T-218：路径统一为 /api/v1/{name}（与 server RESOURCE_TABLES 键名一致，原 /files 未实现）
      return _get(`/api/v1/fileSpaceRecords${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/fileSpaceRecords', data);
    },

    // 2026-10-02 批次 343（`D-744` D 档写口纪律）：补 `update` / `delete` 两件——
    //   使本资源与 `branchDocs` 同形（四件套），调用点不再**直连 `fetch`**（原 `prop/archive-tab.js`）。
    update(id, patch) {
      return _patch(`/api/v1/fileSpaceRecords/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/fileSpaceRecords/${id}`);
    },
  },

  imageRecords: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      // T-218：路径统一为 /api/v1/{name}（原 /images 未实现）
      return _get(`/api/v1/imageRecords${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/imageRecords', data);
    },

    // 同上（批次 343 · `D-744` D 档）：补 `update` / `delete` 两件（照片标注 / 删除照片走写口）。
    update(id, patch) {
      return _patch(`/api/v1/imageRecords/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/imageRecords/${id}`);
    },
  },

  experienceDeposits: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      // T-218：路径统一为 /api/v1/{name}（原 /experiences 未实现）
      return _get(`/api/v1/experienceDeposits${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/experienceDeposits', data);
    },

    // 批次 352（`D-746`）：补 `update` / `delete` 两件（经验沉淀「作废（软）」走统一写口；
    //   四件套口径同批次 343 `D-745`——此前该域只有 list/create，作废会抛
    //   「getAdapter(...)[resource].update is not a function」）
    update(id, patch) {
      return _patch(`/api/v1/experienceDeposits/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/experienceDeposits/${id}`);
    },
  },

  // ════════════════════════════════════════════════════════════════
  //  T-209 全栈同步：新增 8 个数组域 + 3 个聚合域接口
  //  写路径以服务层 → mockDB → persist() 快照写穿为主（这些域在 MockAdapter
  //  同样不暴露独立 CRUD），list() 供 init() 拉取；create/update 提供接口对称性。
  // ════════════════════════════════════════════════════════════════

  signups: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/signups${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/signups', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/signups/${id}`, patch);
    },
  },

  activityReviews: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/activityReviews${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/activityReviews', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/activityReviews/${id}`, patch);
    },
  },

  taskforceReviews: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/taskforceReviews${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/taskforceReviews', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/taskforceReviews/${id}`, patch);
    },
  },

  propTasks: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/propTasks${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/propTasks', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/propTasks/${id}`, patch);
    },
  },

  periodicArchives: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/periodicArchives${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/periodicArchives', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/periodicArchives/${id}`, patch);
    },
  },

  archiveRecords: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/archiveRecords${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/archiveRecords', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/archiveRecords/${id}`, patch);
    },

    // R2-40：归档材料删除同步服务端行（原只有 create/update ⇒ 前端删除后刷新又回来）。
    delete(id) {
      return _delete(`/api/v1/archiveRecords/${id}`);
    },
  },

  externalDispatches: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      // T-208 文件流外发确认：服务端与前端共用 /externalDispatches
      return _get(`/api/v1/externalDispatches${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/externalDispatches', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/externalDispatches/${id}`, patch);
    },
  },

  actSubRecords: {
    // 对象聚合域（actId → subRecords）：list 返回 [ { id:'__root__', body } ] 或 []
    list() {
      return _get('/api/v1/actSubRecords');
    },

    // 整体替换聚合对象
    update(body) {
      return _patch('/api/v1/actSubRecords/__root__', { body });
    },
  },

  tfSubRecords: {
    list() {
      return _get('/api/v1/tfSubRecords');
    },

    update(body) {
      return _patch('/api/v1/tfSubRecords/__root__', { body });
    },
  },

  branchDocs: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/branchDocs${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/branchDocs', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/branchDocs/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/branchDocs/${id}`);
    },
  },

  // 支委会「待议池」（2026-11-10 批次 540 波次 2）：只读汇总口，服务端按支部 / 角色过滤，
  // 并算好去重键 / 类型 / 应到 / 待议天数（`H32` 服务端算业务事实）。
  // 分类单一源 = docs/src/core/domain/agenda-classify.js（服务端同一函数）。
  agendaCandidates: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/committee/agenda-candidates${query ? '?' + query : ''}`);
    },
  },

  // 2026-11-08 批次 536 · 党委工作台「院级内容」写口（Task 8 前端接线）。
  // 服务端实现 = server/routes/resources/semantic-routes.js（`requireRole(PARTY_STAFF_ROLE)`；
  //   `ownerScope='committee'` 与 `branchId='pc-gsm'` 由服务端固定，本组不传）。
  // 读侧沿用 `_get`：党委内容按 ownerScope 过滤，`_withSelectedBranch` 附加的 branchId 不改变结果集。
  // 新增的 publication / dispatch / cancel / archive / withdraw 均为行级语义端点，不接受整表覆盖。
  committeeContent: {
    activities: {
      list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return _get(`/api/v1/committee/activities${query ? '?' + query : ''}`);
      },

      create(data) {
        return _post('/api/v1/committee/activities', data);
      },

      update(id, patch) {
        return _patch(`/api/v1/committee/activities/${encodeURIComponent(id)}`, patch);
      },

      cancel(id) {
        return _post(`/api/v1/committee/activities/${encodeURIComponent(id)}/cancel`);
      },

      archive(id) {
        return _post(`/api/v1/committee/activities/${encodeURIComponent(id)}/archive`);
      },

      updatePublication(id, patch) {
        return _patch(`/api/v1/committee/activities/${encodeURIComponent(id)}/publication`, patch);
      },

      dispatch(id, body) {
        return _post(`/api/v1/committee/activities/${encodeURIComponent(id)}/dispatch`, body);
      },
    },

    documents: {
      list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return _get(`/api/v1/committee/documents${query ? '?' + query : ''}`);
      },

      create(data) {
        return _post('/api/v1/committee/documents', data);
      },

      update(id, patch) {
        return _patch(`/api/v1/committee/documents/${encodeURIComponent(id)}`, patch);
      },

      withdraw(id) {
        return _post(`/api/v1/committee/documents/${encodeURIComponent(id)}/withdraw`);
      },
    },

    // 2026-11-08 批次 537 波次 1：党委公开通知（服务端 semantic-routes.js → committee-notices.js）。
    // 归属 / 来源 / 受众 / 类型 / 日期由服务端强制；publishScope 只收 login / public。
    notices: {
      list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return _get(`/api/v1/committee/notices${query ? '?' + query : ''}`);
      },

      create(data) {
        return _post('/api/v1/committee/notices', data);
      },

      update(id, patch) {
        return _patch(`/api/v1/committee/notices/${encodeURIComponent(id)}`, patch);
      },

      withdraw(id) {
        return _post(`/api/v1/committee/notices/${encodeURIComponent(id)}/withdraw`);
      },
    },
  },

  // 意见反馈支部内闭环（D-824）：必须登录、读写按所属支部校验；匿名真身保存在服务端，但没有揭名端点权限。
  //   GET /issues: 未登录 401、支部账号只读本支部、党委返回空列表（保持 bootstrap 兼容）
  //   POST /issues: 仅支部账号可提交，branchId 由服务端按会话确定
  //   PATCH /issues/:id: 支委层处置，并校验反馈属于操作者支部
  //   POST /issues/:id/reactions: 按人表态（只写本人；出口只回计数与 myReactions，D-906）
  //   /issues/reveal: 兼容端点保留但始终拒绝；不得把反馈当作向党委上报的渠道
  //   正式表决「真无记名」仍是独立数据边界。
  issues: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return _get(`/api/v1/issues${query ? '?' + query : ''}`);
    },

    create(data) {
      return _post('/api/v1/issues', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/issues/${id}`, patch);
    },

    /** 表态：按人存、只本人可撤（D-906）；服务端只回 `reactionCounts` / `myReactions`。 */
    toggleReaction(id, key) {
      return _post(`/api/v1/issues/${id}/reactions`, { key });
    },

    /** 历史兼容端点；按 D-824 当前所有揭名请求均由服务端拒绝。 */
    reveal() {
      return _get('/api/v1/issues/reveal');
    },
  },

  users: {
    // `includeTransferredOut`：治理侧读「历史行」（移出成员）时显式请求；默认在册名册不含移出行（F-08）。
    // `branchId`：党委未选支部时服务端对支部明细返回空表（server/routes/resources/branch-scope.js::resourceRowsForActor）；
    //   支部管理行内名册（branches-tab.js::ensureBranchMembersLoaded）按支部逐个读取 ⇒ 支部参数必须透传到 query，
    //   否则党委视角拿到的永远是空名册。
    list(params = {}) {
      const query = new URLSearchParams();
      if (params && params.includeTransferredOut) query.set('includeTransferredOut', '1');
      if (params && params.branchId) query.set('branchId', String(params.branchId));
      const serialized = query.toString();
      return _get(`/api/v1/users${serialized ? '?' + serialized : ''}`);
    },
    // 2026-09-06 立项⑥ A波：users 双形态写口补齐（server RESOURCE_TABLES 通用 CRUD 已存在：
    // POST /api/v1/users / PATCH /users/:id / DELETE /users/:id，party-staff 门）
    create(data) {
      return _post('/api/v1/users', data);
    },

    update(id, patch) {
      return _patch(`/api/v1/users/${id}`, patch);
    },

    delete(id) {
      return _delete(`/api/v1/users/${id}`);
    },
  },

  // C-2 方案 B（2026-09-11 支书批）：名册成员变更确认链「支书阶段写入」语义端点
  // server POST /api/v1/members/:id/develop-stage —— requireRole(SECRETARY_AND_DEPUTY_ROLES；副书同权 2026-09-11)
  // + 同支部 + 字段白名单(仅 developStage)；通用 PATCH /users/:id 仅 party-staff 可写，支书端成员变更确认链经此会被 403 阻断，故单列语义写口。
  // R-10（2026-09-11 支书裁定）：名册三条写链语义端点补齐（角色/白名单见 server/routes/member.js）
  //   · setResidenceStatus 在册状态镜像（支书/副支书）· updateProfile 名册档案维护（组织委员）
  //   · create 名册新增（组织委员）· transferOut 移出软标记（组织委员发起 / 支书·副支书确认）
  //   · intake 成员流动流入登记（组织委员 + 支书/副支书；2026-09-14 批次 30 裁定 Q-23-10）
  //   · undoTransferOut 撤销流出清软标记（同 transferOut 角色集；2026-09-14 批次 29，Q-23-5）
  // R-11（2026-09-14 批次 29，Q-23-5）：撤销流出语义端点 —— 清除 transferOut 软标记使账号恢复；
  //   仅走 profile 补丁不会清除该标记（/login 仍按停用 401），故单列。
  members: {
    getProfile(id) {
      return _get(`/api/v1/members/${encodeURIComponent(id)}/profile`);
    },

    setDevelopStage(id, developStage, developStageSince) {
      // developStageSince（进入当前阶段日期）可选：随阶段同笔落档（2026-09-28 服务端化）
      const body = { developStage };
      if (developStageSince) body.developStageSince = developStageSince;
      return _post(`/api/v1/members/${id}/develop-stage`, body);
    },

    setResidenceStatus(id, body) {
      return _post(`/api/v1/members/${id}/residence-status`, body);
    },

    updateProfile(id, patch) {
      return _patch(`/api/v1/members/${id}/profile`, patch);
    },

    create(data) {
      return _post('/api/v1/members', data);
    },

    // 2026-09-14 批次 30（支书裁定 Q-23-10）：成员流动「流入登记」语义端点 ——
    // 与 create 同一实现体、写门为 MEMBER_FLOW_ROLES（组织委员 + 支书/副支书，§9i）；
    // 名册新增仍走 create（R-10 组织委员专属），不扩大名册越权面。
    intake(data) {
      return _post('/api/v1/members/intake', data);
    },

    transferOut(id, body) {
      return _post(`/api/v1/members/${id}/transfer-out`, body || {});
    },

    undoTransferOut(id) {
      return _post(`/api/v1/members/${id}/undo-transfer-out`, {});
    },

    // R7-01（2026-10-22）：人员主键重命名（学号即 id）。服务端仅党委组织员可调用，
    // 一个事务内同步 users.id / sessions / 各业务表 JSON 引用并写 auth_audit。
    renameAccount(id, newPersonId) {
      return _post(`/api/v1/members/${encodeURIComponent(id)}/account-rename`, { newPersonId });
    },
  },

  // P1 党委后台（2026-09-02）：支部实例 API 通路（server branches 表已在 RESOURCE_TABLES 白名单）
  branches: {
    list(params = {}) {
      const query = new URLSearchParams(params).toString();
      // 批次 564 补：`?branchId=` 定向读支部整行（党委向导 `ensureBranchConfigLoaded`）同样是「本机读到的
      //   该行 updatedAt」⇒ 必须登记，否则其后 PATCH /branches/:id/config 无戳可带，服务端一律 428。
      return _get(`/api/v1/branches${query ? '?' + query : ''}`)
        .then((rows) => { recordRowVersions('branches', rows); return rows; });
    },

    create(data) {
      return _post('/api/v1/branches', data);
    },

    // Task 7.5（2026-10-26）：名册整表导入 —— 单事务替换（服务端 PUT /branches/:id/roster）。
    // 只调一次；失败时服务端整体回滚，前端旧名册不变。
    replaceRoster(id, members) {
      return _put(`/api/v1/branches/${encodeURIComponent(id)}/roster`, { members });
    },

    update(id, patch) {
      return _patch(`/api/v1/branches/${id}`, patch);
    },

    // L2/L3 支部工作流配置（2026-09-03）：config 子路由（本支书/party-staff 专属，防治理字段误写）
    // configPatch = { modules?: {...}|null, blocks?: {...}|null }——undefined key 不改
    // 2026-09-09 审计内核：opts.why=依据/出处（可选）→ PATCH body.why，由服务端落到留痕行
    updateConfig(id, configPatch, opts = {}) {
      const body = { config: configPatch };
      if (opts && opts.why !== undefined) body.why = opts.why;
      return _patch(`/api/v1/branches/${id}/config`, body);
    },

    // 2026-09-09 审计内核 B2：单键配置回滚端点（server PATCH /branches/:id/config/rollback）
    // body = { targetEntryAt?, index?, why? }（定位二选一；why=回滚依据可选）
    rollbackConfig(id, body) {
      return _patch(`/api/v1/branches/${id}/config/rollback`, body || {});
    },

    delete(id) {
      return _delete(`/api/v1/branches/${id}`);
    },
  },

  // B-499-9：任命与支委身份配置的语义写口（服务端同一事务落 branch/users/任期记录或 users/auth_audit）
};
