// role: [工程师]+[AI]
// components/sections/references.js → references-helpers.js（S4 批次 685 切出：渲染小工具与标签）
// 边界：纯展示 helper（图标 / 标签 / 格式化 / 状态徽章），无组件状态。

// role: [工程师]+[AI]
// 参考资料板块 — 网站群展示 + 官方文件（党内法规位阶排序）+ 支部文件（支委写入/全员下载）

import { icon } from '../../core/base/icons.js?v=20261120a';
import { getBasePath, showToast, fmtLocalDateTime } from '../../core/base/utils.js?v=20261120a';
import { getAdapter, getDataSource, getAuthToken, getApiBaseUrl } from '../../data/data-adapter.js?v=20261120a';
import { withSelectedBranchScope } from '../../data/adapters/api-adapter.js?v=20261120a';
import { AuthStore } from '../../services/core/auth.js?v=20261120a';
import { loadActivities } from '../../services/activity/activity.js?v=20261120a';
import { PEOPLE } from '../../data/mock/people.js?v=20261120a';
// 立项⑧（E 批）：支部文件增强——制度文本（版本化 + 现行/停用态 + 网页读正文）纯逻辑服务
// 2026-09-21 批次 129：制度链（草案 → 支委会审议 → 现行版 / 退回修改）——草案态与修改口同源于该服务
import {
  isInstitutionManager, saveDoc, publishNewVersion, setDocStatus,
  updateInstitutionDraft, INSTITUTION_DRAFT, INSTITUTION_PENDING_PARTY_MEETING,
  buildDocVersionsView, renderDocBody, listDocs,
} from '../../services/branch/branch-doc.js?v=20261120a';
// 统一检索引擎（2026-09-14 批次 37）：本页三处列表（站点网格 / 官方文件 / 支部文件）各接一个实例
import { renderFilteredList } from '../ui/list-filter.js?v=20261120a';
import { openModal, closeModal, confirmDanger } from '../ui/modal.js?v=20261120a';
// 制度内容（领域）→ 对应【主体】：判据单一源（2026-10-05 批次 378 · `SOP-B-25` 第 ② 项「按草案落地」）
import {
  INSTITUTION_DOMAINS, INSTITUTION_DOMAIN_LABELS, institutionSubjectOfDomain, ORG_SUBJECT_LABELS,
} from '../../core/domain/work-map.js?v=20261120a';
import { ROLE_LABELS, COMMITTEE_OWNER_ID } from '../../core/domain/constants.js?v=20261120a';
// 未登录公共门厅读口（匿名 `/api/public/*`，只返回党委公开、未过期内容）——批次 539 R2
import { loadPublicPortal, publicDocumentDownloadUrl } from '../../data/adapters/public-portal-client.js?v=20261120a';

import { emptyStateHtml, skeletonHtml } from '../ui/empty-state.js?v=20261120a';

export function _isCommitteeDoc(d) {
  return !!d && (d.ownerScope === 'committee' || d.branchId === COMMITTEE_OWNER_ID);
}
/** 主体引用 → 显示名（角色键 → 角色名；组织型主体 id → 组织名，如「支委会」） */
export function _subjectLabelOf(subjectId) {
  if (!subjectId) return '';
  return ORG_SUBJECT_LABELS[subjectId] || ROLE_LABELS[subjectId] || subjectId;
}

export const SITE_GROUPS = [
  {
    title: 'GSM1921-SOP 系统迭代',
    desc: 'SOP 引擎版本记录与更新日志',
    url: 'https://github.com/GSM1921-SOP',
    cat: 'system',
    icon: 'github',
  },
  {
    title: '光华管理学院官网',
    desc: '学院动态、通知公告、学术资源',
    url: 'https://www.gsm.pku.edu.cn/',
    cat: 'external',
    icon: 'globe',
  },
  {
    title: '北京大学党委组织部',
    desc: '发展党员流程、组织生活指导',
    url: 'https://zzb.pku.edu.cn/',
    cat: 'external',
    icon: 'shield',
  },
  {
    title: '共产党员网',
    desc: '党建知识库、学习材料、政策法规',
    url: 'https://www.12371.cn/',
    cat: 'external',
    icon: 'flag',
  },
  {
    title: '学习强国',
    desc: '时政新闻、理论文章、视频课程',
    url: 'https://www.xuexi.cn/',
    cat: 'tools',
    icon: 'book',
  },
];

// 官方文件（党内法规位阶排序：党章 → 条例 → 细则）
export const OFFICIAL_DOCS = [
  {
    id: 'official-01',
    title: '中国共产党章程',
    cat: 'party-doc',
    desc: '党的根本大法，全体党员必须遵守的行为准则',
    url: 'https://www.12371.cn/special/zggcdzc/zggcdzcqw/',
  },
  {
    id: 'official-02',
    title: '支部工作条例（试行）',
    cat: 'party-doc',
    desc: '党支部工作的基本遵循',
    url: 'https://www.12371.cn/2018/11/25/ARTI1543146320637564.shtml',
  },
  {
    id: 'official-03',
    title: '高校基层组织工作条例',
    cat: 'party-doc',
    desc: '高校党的基层组织设置和运行规范',
    url: 'https://www.12371.cn/2021/04/22/ARTI1619086314385347.shtml',
  },
  {
    id: 'official-04',
    title: '党员教育管理工作条例',
    cat: 'party-doc',
    desc: '党员教育管理的制度化规范文件',
    url: 'https://www.12371.cn/2019/05/21/ARTI1558449177626771.shtml',
  },
  {
    id: 'official-05',
    title: '发展党员工作细则',
    cat: 'party-doc',
    desc: '发展党员各环节程序性规范',
    url: 'https://www.12371.cn/2026/05/18/ARTI1779102179030620.shtml',
  },
];

export function _iconSVG(name) {
  if (name === 'github') return icon('github', { fill: 'currentColor', stroke: 'none', className: 'w-4 h-4' });
  return icon(name, { className: 'w-4 h-4' }) || icon('globe', { className: 'w-4 h-4' });
}

export function _formatIcon(format) {
  const map = {
    pdf: '<span class="ref-file-badge pdf">PDF</span>',
    md: '<span class="ref-file-badge md">MD</span>',
    doc: '<span class="ref-file-badge docx">DOC</span>',
    docx: '<span class="ref-file-badge docx">DOCX</span>',
    xls: '<span class="ref-file-badge xlsx">XLS</span>',
    xlsx: '<span class="ref-file-badge xlsx">XLSX</span>',
    png: '<span class="ref-file-badge img">IMG</span>',
    jpg: '<span class="ref-file-badge img">IMG</span>',
    jpeg: '<span class="ref-file-badge img">IMG</span>',
  };
  return map[format] || `<span class="ref-file-badge">${(format || 'FILE').toUpperCase()}</span>`;
}

export function _formatSize(bytes) {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function _extFromName(fileName) {
  const m = /\.([a-zA-Z0-9]+)$/.exec(fileName || '');
  return m ? m[1].toLowerCase() : '';
}

// HTML 转义（支部文件为用户输入，防注入）
export function _esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function _readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

/** 归档来源标签（2026-09-01 代码审查 P3）：已归档支部文件显示「经 XX 会议讨论通过」，留痕完整 */
export function _discussionLabel(d) {
  if (!d || d.status === 'draft' || !d.discussionActivityId) return '';
  try {
    const act = loadActivities().find((a) => a.id === d.discussionActivityId);
    return act && act.title ? ` · 经《${act.title}》讨论通过` : '';
  } catch (_) { return ''; }
}

// ── 立项⑧（E 批）制度文本展示小工具 ──────────────────────────

/** 用途归一：旧数据（无 purpose）视为普通文件（doc） */
export function _isInstitutionDoc(d) {
  return !!d && d.purpose === 'institution';
}

/** ISO 时间 → 本地 'YYYY-MM-DD HH:mm'（单一源 core/base/date.js::fmtLocalDateTime） */
export function _fmtDateTime(iso) {
  if (!iso) return '';
  return fmtLocalDateTime(iso) || String(iso).slice(0, 16);
}

/** 发布人 personId → 姓名（种子外人员回退 id） */
export function _personName(personId) {
  if (!personId) return '';
  const p = PEOPLE.find((x) => x.id === personId);
  return p ? p.name : String(personId);
}

/** 制度状态读法（2026-09-21 批次 129 加制度链三态）＋配色；沿用既有 ref-file-badge 盒型，颜色就地指定 */
export function _institutionStatusOf(d) {
  if (d.status === 'current') return { label: '现行', bg: '#D1FAE5', fg: '#047857' };
  if (d.status === INSTITUTION_DRAFT) {
    return d.reviewResult === 'rejected'
      ? { label: '已退回', bg: '#FEF3C7', fg: '#B45309' }
      : { label: '草案', bg: '#FEF3C7', fg: '#B45309' };
  }
  // 2026-11-04 批次 534（Task 6.5）：待表决态底/字改语义令牌（亮色值逐字相同，暗色随令牌成对翻转）。
  if (d.status === INSTITUTION_PENDING_PARTY_MEETING) return { label: '待党员大会表决', bg: 'var(--badge-info-bg)', fg: 'var(--badge-info-text)' };
  return { label: '停用', bg: 'var(--neutral-100)', fg: 'var(--neutral-500)' };
}

/** 制度状态徽标：现行（绿）/ 草案·已退回（黄）/ 待党员大会表决（蓝）/ 停用（灰） */
export function _institutionBadge(d) {
  const s = _institutionStatusOf(d);
  return `<span class="ref-file-badge" style="background-color:${s.bg};color:${s.fg};">${s.label}</span>`;
}

/** 制度类左侧「制度」标（36×24 盒型，色随状态） */
export function _institutionTypeBadge(d) {
  const s = _institutionStatusOf(d);
  return `<span class="ref-file-badge" style="background-color:${s.bg};color:${s.fg};">制度</span>`;
}

