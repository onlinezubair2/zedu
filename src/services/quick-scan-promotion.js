// src/services/quick-scan-promotion.js
// Turn a graded Quick Scan session into exam + key + result records (P4.5).
//
// Plan: a pure builder that resolves identities, applies explicit manual
// decisions, chooses the same key each sheet was graded with, and produces the
// records to persist.
// Execute: the resumable, idempotent write loop. A stable session id identifies
// the promotion; repeated attempts reuse the same exam, key ids and result ids.
// The actual mutations are injected so the App controller remains the only
// component that writes to the databases.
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
import {
  PROMOTION_STATUSES,
  evaluatePromotionState,
} from './promotion-state.js';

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

function studentKey(student) {
  return text(student.id) || text(student.roll);
}

function studentName(student) {
  const first = text(student.firstName);
  const last = text(student.lastName);
  if (first || last) return `${first} ${last}`.trim();
  return text(student.name);
}

function decisionFor(decisions, sheetId) {
  if (!decisions || !sheetId) return null;
  return decisions.get(sheetId) ?? null;
}

function applyDecision({ item, decision, students, selectedClassId }) {
  if (!decision) return item;
  item.decision = decision;
  if (decision.action === 'excluded') {
    item.outcome = IDENTITY_OUTCOMES.UNMATCHED;
    item.reason = 'manual-exclusion';
    item.studentId = null;
    item.studentName = null;
    item.manual = true;
    return item;
  }
  if (decision.action !== 'resolved') return item;

  const student = students.find((row) => studentKey(row) === text(decision.studentId));
  if (!student) {
    item.outcome = IDENTITY_OUTCOMES.UNMATCHED;
    item.reason = 'manual-student-missing';
    item.studentId = null;
    item.studentName = null;
    item.manual = true;
    return item;
  }

  item.outcome = IDENTITY_OUTCOMES.MATCHED;
  item.reason = null;
  item.rollNumber = text(student.roll) || text(student.id);
  item.externalId = text(student.externalId) || null;
  item.studentId = studentKey(student);
  item.studentName = studentName(student);
  item.classId = text(student.classId) || selectedClassId;
  item.manual = true;
  return item;
}

function copyKeyForExam(sourceKey, examId, sessionId) {
  const sourceId = text(sourceKey.id)
    || `${normaliseSetNumber(sourceKey.set) ?? '01'}-${normaliseTestId(sourceKey.testId) ?? ''}`;
  return {
    ...sourceKey,
    id: `keyset-${examId}-${sessionId}-${sourceId}`,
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
 * @param {string} [input.name] - alias used by the Quick Scan view
 * @param {string} [input.sessionId] - stable promotion identity
 * @param {string} [input.examId]
 * @param {Array<object>} [input.identityDecisions] - manual resolutions/exclusions
 * @param {number} [input.now]
 * @returns {{exam:object|null, keySets:Array, results:Array, outcomes:Array,
 *   counts:object, unresolved:Array, decisions:Array}}
 */
export function planQuickScanPromotion({
  sheets = [],
  rows = [],
  keys = [],
  students = [],
  classId = null,
  examName = '',
  name = '',
  sessionId = '',
  examId = null,
  identityDecisions = [],
  now = Date.now(),
} = {}) {
  const selectedClassId = text(classId) || null;
  const resolvedSessionId = text(sessionId) || null;
  const resolvedExamId = examId || (resolvedSessionId ? `exam-quick-${resolvedSessionId}` : newId('exam'));
  const decisions = new Map(
    (identityDecisions || [])
      .filter((decision) => decision && decision.sheetId)
      .map((decision) => [decision.sheetId, decision]),
  );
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
      // Keep the original decoded identity separate from any manual decision.
      decodedIdentity: sheet.rollNumber ?? sheet.identity ?? null,
      identity: sheet.rollNumber ?? sheet.identity ?? null,
      ...resolved,
      decision: null,
      manual: false,
    };
    applyDecision({
      item,
      decision: decisionFor(decisions, item.sheetId),
      students,
      selectedClassId,
    });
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
      const copy = copyKeyForExam(sourceKey, resolvedExamId, resolvedSessionId || 'session');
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
      exam: { id: resolvedExamId, name: examName || name, classId: selectedClassId, maxMarks: 1 },
      sheetId: sheet.sheetId,
      studentName: identity.studentName,
      className: identity.classId,
    });
    result.id = `result-${resolvedExamId}-${identity.rollNumber}`;
    result.studentId = identity.studentId;
    result.classId = identity.classId;
    result.identityOutcome = IDENTITY_OUTCOMES.MATCHED;
    result.decodedIdentity = identity.decodedIdentity ?? identity.rollNumber ?? null;
    result.identityReviewDecision = identity.decision ?? null;
    results.push(result);
  }

  const resolvedCounts = countsFor(outcomes);
  const unresolved = outcomes.filter((item) => item.outcome !== IDENTITY_OUTCOMES.MATCHED);
  const usedDecisions = outcomes
    .filter((item) => item.decision)
    .map((item) => ({ ...item.decision }));
  const maxMarks = results.reduce((max, result) => Math.max(max, Number(result.maxMarks) || 0), 0);

  const exam = results.length > 0
    ? {
      id: resolvedExamId,
      name: text(examName || name) || `Quick Scan ${new Date(now).toISOString().slice(0, 10)}`,
      classId: selectedClassId,
      maxMarks,
      createdAt: now,
      quickScan: true,
      quickScanSessionId: resolvedSessionId,
      quickScanPromotionStatus: PROMOTION_STATUSES.PENDING,
      quickScanExpectedResults: results.map((result) => ({
        resultId: result.id,
        rollNumber: result.rollNumber,
        studentId: result.studentId,
      })),
      quickScanIdentityCounts: resolvedCounts,
      quickScanIdentityReview: unresolved,
      quickScanIdentityDecisions: usedDecisions,
    }
    : null;

  return {
    exam,
    keySets,
    results,
    outcomes,
    counts: resolvedCounts,
    unresolved,
    decisions: usedDecisions,
  };
}

/**
 * Execute/resume a plan through injected App mutations.
 *
 * The session id is the idempotency key. The first attempt persists the exam as
 * pending; every retry reuses that exam and fills in missing keys/results. A
 * completed promotion returns the existing records without writing again.
 *
 * @param {object} input
 * @param {Function} input.createExam
 * @param {Function} input.createAnswerKey
 * @param {Function} input.saveScanResult
 * @param {Function} input.updateResult
 * @param {Function} [input.updateExam]
 * @param {Function} [input.getAllExams]
 * @param {Function} [input.getAllResults]
 * @param {Function} input.upsertLink
 * @returns {Promise<object>} the plan plus persisted results and errors
 */
export async function executeQuickScanPromotion({
  createExam,
  createAnswerKey,
  saveScanResult,
  updateResult,
  upsertLink,
  updateExam = async (exam) => exam,
  getAllExams = async () => [],
  getAllResults = async () => [],
  ...planInput
}) {
  const sessionId = text(planInput.sessionId);
  if (!sessionId) throw new Error('executeQuickScanPromotion: sessionId required');
  const requestedName = text(planInput.examName || planInput.name);

  const exams = (await getAllExams()) || [];
  const existingExam = exams.find((exam) => text(exam.quickScanSessionId) === sessionId) || null;
  const mergedDecisions = new Map(
    (planInput.identityDecisions || [])
      .filter((decision) => decision?.sheetId)
      .map((decision) => [decision.sheetId, decision]),
  );
  for (const decision of existingExam?.quickScanIdentityDecisions || []) {
    if (decision?.sheetId) mergedDecisions.set(decision.sheetId, decision);
  }
  const plan = planQuickScanPromotion({
    ...planInput,
    sessionId,
    examName: existingExam?.name || requestedName,
    examId: existingExam?.id || planInput.examId,
    identityDecisions: [...mergedDecisions.values()],
    now: existingExam?.createdAt ?? planInput.now,
  });

  if (!plan.exam || plan.results.length === 0) {
    return {
      ...plan,
      created: 0,
      newResults: 0,
      persistedResults: [],
      attachmentErrors: [],
      resumed: Boolean(existingExam),
      status: PROMOTION_STATUSES.PENDING,
      complete: false,
    };
  }

  if (existingExam?.quickScanPromotionStatus === PROMOTION_STATUSES.COMPLETE) {
    const existingResults = (await getAllResults(existingExam.id)) || [];
    const existingState = evaluatePromotionState({
      exam: existingExam,
      results: existingResults,
    });
    if (existingState.complete) {
      return {
        ...plan,
        exam: existingExam,
        created: existingResults.length,
        newResults: 0,
        persistedResults: existingResults,
        attachmentErrors: [],
        resumed: true,
        status: existingState.status,
        state: existingState,
        complete: true,
      };
    }
  }

  if (!existingExam) {
    await createExam(plan.exam);
  }
  for (const keySet of plan.keySets) {
    await createAnswerKey(keySet);
  }

  const existingResults = (await getAllResults(plan.exam.id)) || [];
  const byRoll = new Map(existingResults.map((result) => [result.rollNumber, result]));
  const persistedResults = [];
  const attachmentErrors = [];
  let newResults = 0;

  for (const planResult of plan.results) {
    let saved = byRoll.get(planResult.rollNumber) || null;
    if (!saved) {
      saved = await saveScanResult(planResult);
      byRoll.set(planResult.rollNumber, saved);
      newResults += 1;
    }

    if (saved.attachment !== 'done') {
      try {
        await upsertLink({
          cloneId: saved.id,
          kind: 'student',
          targetId: saved.studentId,
        });
        saved = await updateResult({ ...saved, attachment: 'done' });
        byRoll.set(saved.rollNumber, saved);
      } catch (error) {
        attachmentErrors.push({
          resultId: saved.id,
          message: error?.message ?? String(error),
        });
      }
    }
    persistedResults.push(saved);
  }

  const evaluatedExam = {
    ...(existingExam || plan.exam),
    ...plan.exam,
    quickScanExpectedResults: plan.exam.quickScanExpectedResults,
    quickScanIdentityDecisions: plan.decisions,
    quickScanIdentityReview: plan.unresolved,
  };
  const state = evaluatePromotionState({
    exam: evaluatedExam,
    results: [...byRoll.values()],
    attachmentErrors,
  });
  const updatedExam = {
    ...evaluatedExam,
    quickScanPromotionStatus: state.status,
  };
  if (state.complete) {
    updatedExam.completedAt = Date.now();
  } else {
    delete updatedExam.completedAt;
  }
  await updateExam(updatedExam);
  plan.exam = updatedExam;

  return {
    ...plan,
    created: persistedResults.length,
    newResults,
    persistedResults,
    attachmentErrors,
    resumed: Boolean(existingExam),
    status: state.status,
    state,
    complete: state.complete,
  };
}

export default { planQuickScanPromotion, executeQuickScanPromotion };
