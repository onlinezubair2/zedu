// src/services/promotion-state.js
// Central promotion completion-state evaluator (P4.5, D-023).
//
// A promotion is complete only when:
//   1. every expected matched/resolved result exists,
//   2. every required student attachment is done,
//   3. every scanned sheet is matched/resolved or explicitly excluded.
//
// No IndexedDB access here: callers pass authoritative persisted records.

export const PROMOTION_STATUSES = Object.freeze({
  PENDING: 'pending',
  PENDING_REVIEW: 'pending-review',
  PENDING_ATTACHMENTS: 'pending-attachments',
  COMPLETE: 'complete',
});

export function isExcludedReviewItem(item) {
  return item?.decision?.action === 'excluded';
}

export function isOpenReviewItem(item) {
  if (!item) return false;
  if (isExcludedReviewItem(item)) return false;
  return item.outcome !== 'matched';
}

function requiredResultsFor(exam, results) {
  if (Array.isArray(exam?.quickScanExpectedResults) && exam.quickScanExpectedResults.length > 0) {
    return exam.quickScanExpectedResults;
  }
  return results
    .filter((result) => result?.studentId)
    .map((result) => ({
      resultId: result.id,
      rollNumber: result.rollNumber,
      studentId: result.studentId,
    }));
}

/**
 * Evaluate the authoritative promotion state.
 *
 * @param {object} input
 * @param {object|null} input.exam - persisted exam record
 * @param {Array<object>} [input.results] - persisted results for the exam
 * @param {Array<object>} [input.attachmentErrors] - unresolved attachment errors
 * @returns {{status:string, complete:boolean, openReviewCount:number,
 *   excludedCount:number, requiredResultCount:number, missingResultCount:number,
 *   pendingAttachmentCount:number, attachmentErrorCount:number}}
 */
export function evaluatePromotionState({
  exam,
  results = [],
  attachmentErrors = [],
} = {}) {
  const reviewItems = Array.isArray(exam?.quickScanIdentityReview)
    ? exam.quickScanIdentityReview
    : [];
  const openReview = reviewItems.filter(isOpenReviewItem);
  const excluded = reviewItems.filter(isExcludedReviewItem);

  const resultByRoll = new Map();
  for (const result of results) {
    if (result?.rollNumber !== undefined && result?.rollNumber !== null) {
      resultByRoll.set(String(result.rollNumber), result);
    }
  }

  const required = requiredResultsFor(exam, results);
  const missingResults = required.filter(
    (item) => !resultByRoll.has(String(item.rollNumber)),
  );
  const pendingAttachments = required.filter((item) => {
    const result = resultByRoll.get(String(item.rollNumber));
    return !result || result.attachment !== 'done';
  });

  let status = PROMOTION_STATUSES.PENDING;
  if (openReview.length > 0) {
    status = PROMOTION_STATUSES.PENDING_REVIEW;
  } else if (missingResults.length > 0 || required.length === 0) {
    status = PROMOTION_STATUSES.PENDING;
  } else if (pendingAttachments.length > 0 || attachmentErrors.length > 0) {
    status = PROMOTION_STATUSES.PENDING_ATTACHMENTS;
  } else {
    status = PROMOTION_STATUSES.COMPLETE;
  }

  return {
    status,
    complete: status === PROMOTION_STATUSES.COMPLETE,
    openReviewCount: openReview.length,
    excludedCount: excluded.length,
    requiredResultCount: required.length,
    missingResultCount: missingResults.length,
    pendingAttachmentCount: pendingAttachments.length,
    attachmentErrorCount: attachmentErrors.length,
  };
}

export default { PROMOTION_STATUSES, evaluatePromotionState, isOpenReviewItem, isExcludedReviewItem };
