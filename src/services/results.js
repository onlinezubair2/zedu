// src/services/results.js
// Result record semantics for P1.2 (plan/05 §5.2).
//
// A result is the graded, complete view of one roll's marks: answers,
// per-section / subject / total scores, rank, percentile, grade and identity
// metadata, plus an optional review trail (reviewItems[]) and an attachment
// lifecycle marker (D-023). The one rule that matters everywhere is completeness:
// a result is complete only while every review item is resolved. This module
// owns that rule as a single gate (resultStatus) so exports and reports can
// rely on one helper instead of scattering the condition.
//
// Convention (plan/03 §3.4): pure functions only; the DB layer persists records.

import {
  RESULT_STATUSES,
  ATTACHMENT_STATUSES,
  REVIEW_ITEM_REASONS,
} from '../utils/types.js';

// Single source of truth for result completeness (P1.2 status semantics).
// A result is `complete` only when it has no unresolved review item; anything
// with a single unresolved item drops back to `pending-review`. Export and
// report code call this helper, never a copy of the check.
export function resultStatus(result) {
  const unresolved = (result.reviewItems || []).filter(
    (item) => item && item.state !== 'resolved',
  ).length;
  return unresolved > 0
    ? RESULT_STATUSES.PENDING_REVIEW
    : RESULT_STATUSES.COMPLETE;
}

export function resultIsComplete(result) {
  return resultStatus(result) === RESULT_STATUSES.COMPLETE;
}

// Normalize a raw review item into the persisted shape.
function normalizeReviewItem(item, index) {
  return {
    id: item.id || `rvi-${index}`,
    questionId: item.questionId ?? '',
    reason: item.reason || REVIEW_ITEM_REASONS.MARGINAL,
    state: item.state === 'resolved' ? 'resolved' : 'open',
    note: item.note || '',
    reviewedBy: item.reviewedBy || null,
  };
}

// Add a review item to a result and recompute its status in one step (P1.2
// status transition). Returns a new result object; the caller persists it.
export function addReviewItem(result, item) {
  if (!result || typeof result !== 'object') {
    throw new Error('addReviewItem requires a result object');
  }
  if (!Object.values(REVIEW_ITEM_REASONS).includes(item.reason)) {
    throw new Error(
      `Unknown review item reason "${item.reason}". Expected one of ${Object.values(REVIEW_ITEM_REASONS).join(', ')}`,
    );
  }
  const reviewItems = (result.reviewItems || []).slice();
  reviewItems.push(normalizeReviewItem(item, reviewItems.length));
  return { ...result, reviewItems, status: resultStatus({ ...result, reviewItems }) };
}

// Resolve a review item by id. No-op if the id is unknown (idempotent).
export function resolveReviewItem(result, reviewItemId) {
  const reviewItems = (result.reviewItems || []).map((item) =>
    item.id === reviewItemId ? { ...item, state: 'resolved' } : item,
  );
  return { ...result, reviewItems, status: resultStatus({ ...result, reviewItems }) };
}

// Light validation of a P1.2 result record. Throws with a readable message on
// the first structural problem; returns undefined when the record is valid.
export function validateResult(record) {
  if (!record || typeof record !== 'object') {
    throw new Error('result must be an object');
  }
  for (const key of [
    'examId',
    'setId',
    'rollNumber',
    'studentId',
    'sheetId',
    'createdAt',
  ]) {
    if (!(key in record) || record[key] === undefined || record[key] === null) {
      throw new Error(`result missing required field "${key}"`);
    }
  }
  if (!Object.values(RESULT_STATUSES).includes(record.status)) {
    throw new Error(
      `result.status must be one of ${Object.values(RESULT_STATUSES).join(', ')}`,
    );
  }
  if (
    record.attachment !== undefined &&
    !Object.values(ATTACHMENT_STATUSES).includes(record.attachment)
  ) {
    throw new Error(
      `result.attachment must be one of ${Object.values(ATTACHMENT_STATUSES).join(', ')}`,
    );
  }
  for (const item of record.reviewItems || []) {
    if (
      !Object.values(REVIEW_ITEM_REASONS).includes(item.reason) ||
      !Object.values(['open', 'resolved']).includes(item.state)
    ) {
      throw new Error(`invalid review item: ${JSON.stringify(item)}`);
    }
  }
  return undefined;
}
