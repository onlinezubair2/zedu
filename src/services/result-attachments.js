// src/services/result-attachments.js
// D-023 reconcile pass: finish pending result-to-student links and remove links
// whose authoritative result no longer exists.
//
// The actual database mutations are injected so the App controller remains the
// only writer. This service is pure orchestration and is unit-testable.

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
 * @returns {Promise<{completed:number, repaired:number, removed:number}>}
 */
export async function reconcileResultAttachments({
  getAllResults,
  getLink,
  getStudent,
  upsertLink,
  updateResult,
  getLinks,
  removeLink,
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

    await updateResult({ ...result, attachment: 'done' });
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

  return { completed, repaired, removed };
}

export default { RESULT_LINK_KIND, reconcileResultAttachments };
