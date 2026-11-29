// role: [工程师]+[AI]
// service.todo.js — 待办任务服务层（S4 批次 668 拆件后的**唯一对外出口**）
// 边界：枚举 / 域派生 / 聚合（todo-core）· TodoStore（todo-store）· 四个 Deriver 与种子（todo-derivers）；
//   本件只做**显式再导出**（符号面与拆前逐字相同，内部 helper 不外泄），导入方仍只 import 本文件。
export {
  TodoCategory, TODO_CATEGORY_LABELS, WORK_DOMAIN, _LEGACY_DOMAIN, WORK_DOMAIN_LABELS,
  DOMAIN_ORDER, inferDomain, _effDomain, REALTIME_GROUP_DOMAIN, realtimeGroupDomainOf,
  urgeRolesOf, TodoStatus, TODO_STATUS_LABELS, TodoSourceType, TodoActionType,
  DEFAULT_EXPANDED_CATEGORIES, isTodoExpired,
  DEVELOP_NODE_THRESHOLDS, buildDevelopNodeRemindGroup, halfYearPeriodOf,
  buildHalfYearInspectionRemindGroup, MODULE_CYCLE_ACTION_KEY, buildModuleCycleRemindGroup,
} from './todo-core.js?v=20261120a';
export {
  TodoStore,
} from './todo-store.js?v=20261120a';
export {
  NoticeTodoDeriver, InstitutionTodoDeriver, LifecycleTodoDeriver, VisitorTodoDeriver,
  SEED_TODOS, migrateStaleArchiveTodos, seedTodos,
} from './todo-derivers.js?v=20261120a';