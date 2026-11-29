// role: [工程师]+[AI]
// entries/pages/settings-entry-state.js — 设置页跨区块共享状态（S4 批次 670 自 settings-entry.js 切出）
// 边界：只放可变状态对象，不 import 任何模块；各区块模块读 / 写同一对象，避免跨模块改 import 绑定。

export const SETTINGS_STATE = {
  role: '',
  sectionId: 'appearance',
  session: { role: '', personId: '' },
  mywsModel: null,
  mywsLoadSeq: 0,
  govSeq: 0,
  govBranchId: '',
  bwsModel: null,
};
