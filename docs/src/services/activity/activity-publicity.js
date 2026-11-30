// role: [工程师]+[AI]
// services/activity/activity-publicity.js — 外出提醒清单 ＋ 宣传初稿状态与写口（S4 批次 676 自 activity.js 切出）
// 边界：只承载这两组判据 / 写口；活动主读口在 activity-read.js，其余活动写口仍在 activity.js。
// 调用方仍从 activity.js 取（再导出不变）。

import { mockDB } from '../../core/domain/domain.js?v=20261120a';
import { persist } from '../../data/data-adapter.js?v=20261120a';
import { loadActivities } from './activity-read.js?v=20261120a';

// ════════════════════════════════════════════════════════════════
//  外出提醒清单（2026-09-19 批次 94 · SOP-B-19）
//  出处＝母本《常见工作场景快速指南》「外出活动（额外项）——提醒清单」5 项（逐字）：
//    「生成（写入）外出活动时，向组织者弹出以下提醒；随后自动收起在一处，组织者可随时展开查看。
//      该清单是提醒，不是必填项，也不作系统校验」。
//  ⚠ 它是**提醒**——不拦截写入、不要求逐项勾选、不写任何状态；清单内容单一源即此处，勿在页面另写字面量。
//  ⚠ 「外出」判据＝活动主源既有维度 `isOutdoor`（`content/04_web_design/data/DATA_MODEL.md:162`；
//    支书台写入链早已落该字段），**未新造字段**。
// ════════════════════════════════════════════════════════════════

/** 外出活动提醒清单（母本 5 项，逐字） */
export const OUTDOOR_CHECKLIST = [
  '出发前人员清点',
  '安全须知告知',
  '交通方式确认（按经费审批规则执行）',
  '经费审批（按经费审批规则执行）',
  '返回后人员清点',
];

/** 该活动是不是外出活动（读既有 isOutdoor 维度；'true' 字符串一并认，与 inspector.js 展示口径一致） */
export function isOutdoorActivity(activity) {
  const v = activity && activity.isOutdoor;
  return v === true || v === 'true';
}

// ════════════════════════════════════════════════════════════════
//  宣传初稿的承载与「审核 → 定稿」位（2026-09-19 批次 94 · SOP-B-38）
//  出处＝母本《宣传委员工作流程指南》「审核深度参与者（被分工者）撰写的宣传初稿（摘要+配图，
//        系统后台同步）并定稿」（验收同口径）；与 `D-1-③`（被分工者写、宣传委员审核成稿归档）、
//        `D-287`（上传一律组织者、代码中不设「深度参与者」身份）一致。
//  承载形态（本项待定项①，工程侧 ⇒ 自决）：**并入活动详情既有的「宣传」子记录**
//        （`mockDB.actSubRecords[activityId].publicity`，服务端表 act_sub_records）——
//        不新开独立对象、不加 tab、不新增表；待定项③（与「宣传记录」既有字段的关系）同解＝**并存**：
//        同一条记录同时承载 标题 / 撰写人 / 渠道 / 时间 ＋ 初稿状态位。
//  状态位（待定项②，工程侧 ⇒ 自决）：draft 初稿 → reviewing 待审核 → finalized 已定稿；
//        退回即回到 draft（带一句退回说明）。定稿去向＝既有宣传材料归档链（OutputType.PUBLICITY
//        → 宣传委员归档），**不新增落点**。
//  ⚠ 判据/标签单一源即此处，勿在页面另写第二份。
// ════════════════════════════════════════════════════════════════

export const PUBLICITY_DRAFT_STATUS = { DRAFT: 'draft', REVIEWING: 'reviewing', FINALIZED: 'finalized' };
export const PUBLICITY_DRAFT_LABELS = { draft: '初稿', reviewing: '待审核', finalized: '已定稿' };
/** 该子记录的初稿状态（缺省/未知 → 初稿） */
export function publicityDraftStatusOf(rec) {
  const s = rec && rec.draftStatus;
  return PUBLICITY_DRAFT_LABELS[s] ? s : PUBLICITY_DRAFT_STATUS.DRAFT;
}

/** 某活动的宣传子记录数组（缺省空数组；**返回内部引用**，写口请走 setPublicityDraftStatus） */
function publicityOf(activityId) {
  const subs = mockDB.actSubRecords && mockDB.actSubRecords[activityId];
  return (subs && Array.isArray(subs.publicity)) ? subs.publicity : [];
}

/**
 * 全支部「宣传初稿」清单（行带所属活动）。
 * @param {{status?: 'draft'|'reviewing'|'finalized'}} [params] 缺省 = **只列待审核**
 */
export function listPublicityDrafts({ status = PUBLICITY_DRAFT_STATUS.REVIEWING } = {}) {
  const out = [];
  for (const a of loadActivities()) {
    publicityOf(a.id).forEach((rec, index) => {
      const st = publicityDraftStatusOf(rec);
      if (status && st !== status) return;
      out.push({ activity: a, rec, index, status: st });
    });
  }
  return out;
}

/**
 * 改某条宣传子记录的初稿状态（**单一写口**）。
 * @param {{activityId:string, index:number, status:string, actorId:string, note?:string}} params
 * @returns {{ok:boolean, reason?:string}}
 */
export function setPublicityDraftStatus({ activityId, index, status, actorId, note } = {}) {
  if (!PUBLICITY_DRAFT_LABELS[status]) return { ok: false, reason: '未知的初稿状态' };
  const subs = mockDB.actSubRecords && mockDB.actSubRecords[activityId];
  const list = subs && subs.publicity;
  if (!Array.isArray(list) || !Number.isInteger(index) || index < 0 || index >= list.length) {
    return { ok: false, reason: '该宣传记录不存在' };
  }
  const rec = list[index];
  rec.draftStatus = status;
  rec.draftStatusAt = new Date().toISOString();
  rec.draftStatusBy = actorId || '';
  if (status === PUBLICITY_DRAFT_STATUS.REVIEWING) delete rec.draftReturnNote;
  if (status === PUBLICITY_DRAFT_STATUS.FINALIZED) rec.finalizedAt = rec.draftStatusAt;
  if (note) rec.draftReturnNote = String(note);
  // 单一写口落盘：与 leader/write-tab.js::saveActSubs 同款（Immutable 替换 + persist）
  mockDB.actSubRecords = { ...mockDB.actSubRecords, [activityId]: subs };
  persist();
  return { ok: true };
}
