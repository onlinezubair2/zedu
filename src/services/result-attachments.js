// src/services/result-attachments.js
// D-023 reconcile pass: finish pending result-to-student links and remove links
// whose authoritative result no longer exists.
//
// The actual database mutations are injected so the App controller remains the
// only writer. This service is pure orchestration and is unit-testable.

import { PROMOTION_STATUSES, evaluatePromotionState } from './promotion-state.js';

export const RESULT_LINK_KIND = 'student';

/**
 * Reconcile pending result attachments and orphan links.
 *
 * @param {object} adapters
 * @param {Function} adapters.getAllResults
 * @param {Function} adapters.getLink
 * @param {Function} adapters.getStudent
 * @param {Function} adapters.upsertLink
 * @param {Function} adapters.updateResult
 * @param {Function} adapters.getLinks
 * @param {Function} adapters.removeLink
 * @param {Function} [adapters.getAllExams]
 * @param {Function} [adapters.updateExam]
 * @returns {Promise<{completed:number, repaired:number, removed:number,
 *   examsUpdated:number}>}
 */
export async function reconcileResultAttachments({
  getAllResults,
  getLink,
  getStudent,
  upsertLink,
  updateResult,
  getLinks,
  removeLink,
  getAllExams,
  updateExam,
}) {
  const results = (await getAllResults()) || [];
  const resultIds = new Set(results.map((result) => result.id));
  let completed = 0;
  let repaired = 0;

  for (const result of results) {
    if (result.attachment !== 'pending' || !result.studentId) continue;

    let link = await getLink({ cloneId: result.id, kind: RESULT_LINK_KIND });
    if (link && link.targetId !== result.studentId) {
      await removeLink({ cloneId: result.id, kind: RESULT_LINK_KIND });
      link = null;
    }

    if (!link) {
      const student = await getStudent(result.studentId);
      if (!student) continue;
      await upsertLink({
        cloneId: result.id,
        kind: RESULT_LINK_KIND,
        targetId: result.studentId,
      });
      repaired += 1;
    }

    const saved = await updateResult({ ...result, attachment: 'done' });
    const index = results.findIndex((row) => row.id === result.id);
    if (index >= 0) results[index] = saved ?? { ...result, attachment: 'done' };
    completed += 1;
  }

  let removed = 0;
  const links = (await getLinks()) || [];
  for (const link of links) {
    if (link.kind !== RESULT_LINK_KIND) continue;
    if (resultIds.has(link.cloneId)) continue;
    await removeLink({ cloneId: link.cloneId, kind: link.kind });
    removed += 1;
  }

  // Recalculate Quick Scan promotion status from authoritative persisted records.
  // The D-023 pass may repair links, but it must never declare a promotion
  // complete while unresolved identities or pending attachments remain.
  let examsUpdated = 0;
  if (typeof getAllExams === 'function' && typeof updateExam === 'function') {
    const authoritativeResults = (await getAllResults()) || results;
    const resultsByExam = new Map();
    for (const result of authoritativeResults) {
      if (!resultsByExam.has(result.examId)) resultsByExam.set(result.examId, []);
      resultsByExam.get(result.examId).push(result);
    }
    const exams = (await getAllExams()) || [];
    for (const exam of exams) {
      if (!exam?.quickScanSessionId && !exam?.quickScan && !exam?.quickScanPromotionStatus) {
        continue;
      }
      const state = evaluatePromotionState({
        exam,
        results: resultsByExam.get(exam.id) || [],
      });
      const statusChanged = exam.quickScanPromotionStatus !== state.status;
      const completedAtNeedsSet = state.status === PROMOTION_STATUSES.COMPLETE && !exam.completedAt;
      const completedAtNeedsClear = state.status !== PROMOTION_STATUSES.COMPLETE && exam.completedAt;
      if (!statusChanged && !completedAtNeedsSet && !completedAtNeedsClear) continue;

      const updatedExam = { ...exam, quickScanPromotionStatus: state.status };
      if (state.status === PROMOTION_STATUSES.COMPLETE) {
        updatedExam.completedAt = exam.completedAt ?? Date.now();
      } else {
        delete updatedExam.completedAt;
      }
      await updateExam(updatedExam);
      examsUpdated += 1;
    }
  }

  return { completed, repaired, removed, examsUpdated };
}

export default { RESULT_LINK_KIND, reconcileResultAttachments };
