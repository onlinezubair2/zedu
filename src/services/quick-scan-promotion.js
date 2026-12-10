// src/services/quick-scan-promotion.js
// Turn a graded Quick Scan session into exam + key + result records (P4.5).
//
// Plan: a pure builder that resolves identities, chooses the same key each
// sheet was graded with, and produces the records to persist.
// Execute: the D-023 ordered write loop, with the actual mutations injected so
// the App controller remains the only component that writes to the databases.
//
// Convention: no IndexedDB access here.

import { buildResultFromScan } from './grade-scan.js';
import { selectKeyForSheet } from './key-selection.js';
import { normaliseSetNumber, normaliseTestId } from '../utils/exam-metadata.js';
import {
  IDENTITY_OUTCOMES,
  IDENTITY_REASONS,
  resolveQuickScanIdentity,
} from './quick-scan-identity.js';

let sequence = 0;

function newId(prefix) {
  sequence += 1;
  return `${prefix}-${Date.now()}-${sequence}-${Math.random().toString(36).slice(2, 6)}`;
}

function text(value) {
  return String(value ?? '').trim();
}

function countsFor(outcomes) {
  const counts = {
    matched: 0,
    unmatched: 0,
    malformed: 0,
    ambiguous: 0,
  };
  for (const item of outcomes) {
    if (item.outcome in counts) counts[item.outcome] += 1;
  }
  return counts;
}

function copyKeyForExam(sourceKey, examId) {
  return {
    ...sourceKey,
    id: newId('keyset'),
    examId,
    set: normaliseSetNumber(sourceKey.set) ?? '01',
    testId: normaliseTestId(sourceKey.testId),
    questions: Array.isArray(sourceKey.questions) ? [...sourceKey.questions] : [],
    createdAt: sourceKey.createdAt ?? Date.now(),
  };
}

function keyForSheet({ sheet, row, keys }) {
  if (row && row.keySetId) {
    const byRow = keys.find((key) => key.id === row.keySetId);
    if (byRow) return byRow;
  }
  if (!Array.isArray(keys) || keys.length === 0) return null;
  try {
    return selectKeyForSheet(keys, { set: sheet.setNumber, testId: sheet.testId })?.key ?? null;
  } catch {
    return null;
  }
}

/**
 * Build the promotion plan without writing anything.
 *
 * @param {object} input
 * @param {Array<object>} input.sheets - accumulated decoded sheets
 * @param {Array<object>} [input.rows] - graded rows from gradeSheets()
 * @param {Array<object>} [input.keys] - Quick Scan key library rows
 * @param {Array<object>} [input.students] - EvalBeeRecords students
 * @param {string|null} [input.classId] - selected/exam class scope
 * @param {string} [input.examName]
 * @param {string} [input.examId]
 * @param {number} [input.now]
 * @returns {{exam:object|null, keySets:Array, results:Array, outcomes:Array,
 *   counts:object, unresolved:Array}}
 */
export function planQuickScanPromotion({
  sheets = [],
  rows = [],
  keys = [],
  students = [],
  classId = null,
  examName = '',
  examId = null,
  now = Date.now(),
} = {}) {
  const selectedClassId = text(classId) || null;
  const resolvedExamId = examId || newId('exam');
  const rowsBySheet = new Map();
  for (const row of rows) {
    if (row?.sheetId) rowsBySheet.set(row.sheetId, row);
  }

  const outcomes = [];
  const matched = [];

  for (const sheet of sheets) {
    const resolved = resolveQuickScanIdentity({
      // Never fall back to testId: a TEST ID is not a roll.
      rollNumber: sheet.rollNumber ?? null,
      externalId: sheet.externalId,
      students,
      classId: selectedClassId,
    });
    const item = {
      sheetId: sheet.sheetId ?? null,
      source: sheet.source ?? null,
      identity: sheet.rollNumber ?? sheet.identity ?? null,
      ...resolved,
    };
    outcomes.push(item);
    if (item.outcome === IDENTITY_OUTCOMES.MATCHED) {
      matched.push({ sheet, outcome: item });
    }
  }

  // Two sheets that resolve to the same canonical roll cannot both become
  // results in one exam. Mark the whole group ambiguous rather than picking one.
  const byRoll = new Map();
  for (const entry of matched) {
    const roll = entry.outcome.rollNumber;
    if (!byRoll.has(roll)) byRoll.set(roll, []);
    byRoll.get(roll).push(entry);
  }
  for (const group of byRoll.values()) {
    if (group.length <= 1) continue;
    for (const entry of group) {
      entry.outcome.outcome = IDENTITY_OUTCOMES.AMBIGUOUS;
      entry.outcome.reason = IDENTITY_REASONS.DUPLICATE_IN_SESSION;
      entry.outcome.studentId = null;
      entry.outcome.studentName = null;
    }
  }

  const promotable = matched.filter((entry) => entry.outcome.outcome === IDENTITY_OUTCOMES.MATCHED);
  const keyCopies = new Map();
  const keySets = [];
  const results = [];

  for (const entry of promotable) {
    const { sheet, outcome: identity } = entry;
    const row = rowsBySheet.get(sheet.sheetId);
    const sourceKey = keyForSheet({ sheet, row, keys });
    if (!sourceKey) {
      identity.outcome = IDENTITY_OUTCOMES.UNMATCHED;
      identity.reason = IDENTITY_REASONS.NO_KEY;
      identity.studentId = null;
      identity.studentName = null;
      continue;
    }

    if (!keyCopies.has(sourceKey.id)) {
      const copy = copyKeyForExam(sourceKey, resolvedExamId);
      keyCopies.set(sourceKey.id, copy);
      keySets.push(copy);
    }
    const examKey = keyCopies.get(sourceKey.id);

    const result = buildResultFromScan({
      scan: {
        reads: sheet.reads,
        rollNumber: identity.rollNumber,
        testId: sheet.testId,
        templateId: sheet.templateId,
        studentName: identity.studentName,
        reviewItems: sheet.reviewItems ?? [],
      },
      keySet: examKey,
      exam: { id: resolvedExamId, name: examName, classId: selectedClassId, maxMarks: 1 },
      sheetId: sheet.sheetId,
      studentName: identity.studentName,
      className: identity.classId,
    });
    result.id = newId('result');
    result.studentId = identity.studentId;
    result.classId = identity.classId;
    result.identityOutcome = IDENTITY_OUTCOMES.MATCHED;
    results.push(result);
  }

  const resolvedCounts = countsFor(outcomes);
  const unresolved = outcomes.filter((item) => item.outcome !== IDENTITY_OUTCOMES.MATCHED);
  const maxMarks = results.reduce((max, result) => Math.max(max, Number(result.maxMarks) || 0), 0);

  const exam = results.length > 0
    ? {
      id: resolvedExamId,
      name: text(examName) || `Quick Scan ${new Date(now).toISOString().slice(0, 10)}`,
      classId: selectedClassId,
      maxMarks,
      createdAt: now,
      quickScan: true,
      quickScanIdentityCounts: resolvedCounts,
      quickScanIdentityReview: unresolved,
    }
    : null;

  return {
    exam,
    keySets,
    results,
    outcomes,
    counts: resolvedCounts,
    unresolved,
  };
}

/**
 * Execute a plan through injected App mutations. The authoritative result is
 * written first with attachment pending, then the records link, then done.
 * A failed link leaves the result pending for the next reconcile pass.
 *
 * @param {object} input
 * @param {Function} input.createExam
 * @param {Function} input.createAnswerKey
 * @param {Function} input.saveScanResult
 * @param {Function} input.updateResult
 * @param {Function} input.upsertLink
 * @returns {Promise<object>} the plan plus created/persisted results and errors
 */
export async function executeQuickScanPromotion({
  createExam,
  createAnswerKey,
  saveScanResult,
  updateResult,
  upsertLink,
  ...planInput
}) {
  const plan = planQuickScanPromotion(planInput);
  if (!plan.exam || plan.results.length === 0) {
    return { ...plan, created: 0, persistedResults: [], attachmentErrors: [] };
  }

  await createExam(plan.exam);
  for (const keySet of plan.keySets) {
    await createAnswerKey(keySet);
  }

  const persistedResults = [];
  const attachmentErrors = [];

  for (const planResult of plan.results) {
    const saved = await saveScanResult(planResult);
    let persisted = saved;
    try {
      await upsertLink({
        cloneId: saved.id,
        kind: 'student',
        targetId: saved.studentId,
      });
      persisted = await updateResult({ ...saved, attachment: 'done' });
    } catch (error) {
      attachmentErrors.push({
        resultId: saved.id,
        message: error?.message ?? String(error),
      });
    }
    persistedResults.push(persisted);
  }

  return {
    ...plan,
    created: persistedResults.length,
    persistedResults,
    attachmentErrors,
  };
}

export default { planQuickScanPromotion, executeQuickScanPromotion };
