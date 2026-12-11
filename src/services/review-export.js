// src/services/review-export.js
// Review-queue audit export (Stage 2 approved scope).
//
// A review audit is NOT a finalized-results export. It reuses buildJSON() for
// the result payload, then wraps it with review-specific metadata so the
// artifact identifies itself as a session-only review audit.
//
// Decision history is session-only: the Review Queue keeps accept/reject/
// mark-empty decisions in memory, and resolveReviewItem() persists only the
// resolved state. This module never reconstructs decisions from persisted state.

import { buildJSON } from './reports.js';
import { resultStatus } from './results.js';
import { t } from '../utils/i18n.js';

export const REVIEW_EXPORT_TYPE = 'review-queue-export';
export const REVIEW_EXPORT_ARTIFACT_KIND = 'review-audit';
export const REVIEW_EXPORT_DECISION_PERSISTENCE = 'session-only';

function safePart(value, fallback) {
  const text = String(value ?? '').trim();
  if (!text) return fallback;
  return text.replace(/[^A-Za-z0-9._-]+/g, '-');
}

/**
 * Build the review-audit filename.
 * @param {{examId?: string|number|null, roll?: string|number|null}} input
 * @returns {string} `review-<examId>-<roll>.json`
 */
export function reviewExportFileName({ examId, roll } = {}) {
  return `review-${safePart(examId, 'exam')}-${safePart(roll, 'unknown')}.json`;
}

/**
 * Review summary from the persisted review-item states.
 * `resolved` means exactly `state === 'resolved'` (the same semantics used by
 * resultStatus); every other item is open.
 */
export function reviewSummary(result) {
  const items = Array.isArray(result?.reviewItems) ? result.reviewItems : [];
  const resolved = items.filter((item) => item && item.state === 'resolved').length;
  return {
    total: items.length,
    resolved,
    open: items.length - resolved,
  };
}

function auditLogFields(auditLog) {
  if (Array.isArray(auditLog)) {
    return {
      auditLog: auditLog.map((event) => ({ ...event })),
      auditLogAvailable: true,
      auditLogSource: 'current-session',
    };
  }
  return {
    auditLog: [],
    auditLogAvailable: false,
    auditLogSource: 'not-available',
  };
}

function identityFields(result, exam) {
  const snapshot = result?.identitySnapshot || {};
  return {
    id: result?.id ?? null,
    examId: result?.examId ?? exam?.id ?? null,
    setId: result?.setId ?? null,
    rollNumber: result?.rollNumber ?? null,
    studentId: result?.studentId ?? null,
    studentName: result?.studentName ?? snapshot.studentName ?? null,
    sheetId: result?.sheetId ?? null,
    templateId: result?.templateId ?? null,
    testId: result?.testId ?? null,
    createdAt: result?.createdAt ?? null,
    status: resultStatus(result),
    attachment: result?.attachment ?? null,
    className: snapshot.className ?? null,
  };
}

/**
 * Build the review-audit JSON payload.
 * Throws when the result is not complete; the Export action is complete-only.
 *
 * @param {{result: object, exam?: object, auditLog?: Array}} input
 * @returns {object} review-audit payload
 */
export function buildReviewExport({ result, exam = {}, auditLog } = {}) {
  if (!result || typeof result !== 'object') {
    throw new Error('buildReviewExport requires a result object');
  }
  if (resultStatus(result) !== 'complete') {
    throw new Error('Review audit export requires a complete result');
  }

  const source = JSON.parse(buildJSON([result], exam, true));

  return {
    ...source,
    exportType: REVIEW_EXPORT_TYPE,
    artifactKind: REVIEW_EXPORT_ARTIFACT_KIND,
    draft: false,
    exam: {
      id: exam?.id ?? result.examId ?? '',
      name: exam?.name ?? '',
    },
    result: identityFields(result, exam),
    reviewSummary: reviewSummary(result),
    reviewItems: Array.isArray(result.reviewItems)
      ? result.reviewItems.map((item) => ({ ...item }))
      : [],
    ...auditLogFields(auditLog),
    decisionPersistence: REVIEW_EXPORT_DECISION_PERSISTENCE,
    decisionHistoryNotice: t('review.export.decisionNotice'),
  };
}

/**
 * Serialize a review-audit payload as pretty JSON.
 * @param {object} payload
 * @returns {string}
 */
export function serializeReviewExport(payload) {
  return JSON.stringify(payload, null, 2);
}

export default {
  REVIEW_EXPORT_TYPE,
  REVIEW_EXPORT_ARTIFACT_KIND,
  REVIEW_EXPORT_DECISION_PERSISTENCE,
  reviewExportFileName,
  reviewSummary,
  buildReviewExport,
  serializeReviewExport,
};
