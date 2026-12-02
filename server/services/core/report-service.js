// role: [工程师]+[AI]
// server/services/core/report-service.js —— 报表读权与上报窗口校验
// 2026-12-02 批次 692：从 `routes/report.js` 原样切出。

import { SECRETARY_AND_DEPUTY_ROLES } from '../../../docs/src/core/domain/constants.js';
import { checkDate } from '../../security/gates/write-validation.js';
import { resolveWindow } from '../reporting.js';

export const REPORT_READ_ROLES = new Set([...SECRETARY_AND_DEPUTY_ROLES, 'org-commissioner', 'party-staff']);

export function resolveWindowError(query = {}) {
  const errors = [];
  for (const field of ['from', 'to']) {
    const value = query?.[field];
    if (value === undefined || value === null || value === '') continue;
    const error = checkDate(field, value);
    if (error) errors.push(error);
  }
  if (!errors.length) {
    const { from, to } = resolveWindow(query);
    if (from > to) errors.push('from 不得晚于 to');
  }
  return errors.length ? errors.join('；') : null;
}

export const safeFileToken = (value) => String(value || '').replace(/[^0-9A-Za-z-]/g, '');
