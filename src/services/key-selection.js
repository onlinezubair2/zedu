// src/services/key-selection.js
// Pick the answer key that matches a scanned sheet by its metadata.
//
// Real-world model: a teacher scans a BATCH of sheets for the SAME exam, so the
// whole batch shares one TEST ID. The scrambled SET# (01-99) is what selects
// the answer key; the TEST ID identifies the exam/paper sitting. Some students
// mis-write their TEST ID, so:
//   - the key is always chosen by SET#, scoped to the batch's exam when known;
//   - the TEST ID is used to WARN (never to switch exams or block grading).
//
// selectKeyForSheet matching order (within the candidate/scoped pool):
//   1. same SET# and same TEST ID
//   2. same SET# (any TEST ID)  <- a mis-written TEST ID still grades correctly
//   3. fallback to the first key, flagged (`notice: 'set'`)
//
// Pure and DOM-free so it is unit-testable and shared by every grading path.
import { normaliseSetNumber, normaliseTestId } from '../utils/exam-metadata.js';

/**
 * @typedef {{ set?:string, testId?:string }} KeyLike
 * @typedef {{ set?:string|null, testId?:string|null }} SheetMeta
 * @typedef {{
 *   key:KeyLike,
 *   notice:('set'|null),
 *   testIdMismatch:boolean,
 *   matchedSet:string|null,
 *   matchedTestId:string|null,
 * }} Selection
 */

/**
 * Choose the answer key for a scanned sheet's metadata.
 * @param {KeyLike[]} keys - candidate keys (non-empty)
 * @param {SheetMeta} sheet - metadata read from the sheet
 * @param {{expectedTestId?:string|null}} [opts] - the batch's expected TEST ID
 * @returns {Selection}
 */
export function selectKeyForSheet(keys, sheet = {}, opts = {}) {
  if (!Array.isArray(keys) || keys.length === 0) {
    throw new Error('selectKeyForSheet: keys array required');
  }
  const set = normaliseSetNumber(sheet.set);
  const testId = normaliseTestId(sheet.testId);
  const expectedTestId = normaliseTestId(opts.expectedTestId);

  // Scope the candidate pool to the batch's exam (TEST ID) when we know it, so a
  // student's mis-written TEST ID can never select a different exam's key.
  let pool = keys;
  let testIdMismatch = false;
  if (expectedTestId) {
    const scoped = keys.filter((k) => normaliseTestId(k && k.testId) === expectedTestId);
    if (scoped.length > 0) {
      pool = scoped;
      if (testId && testId !== expectedTestId) testIdMismatch = true;
    }
  }

  if (set) {
    const sameSet = pool.filter((k) => normaliseSetNumber(k && k.set) === set);
    if (sameSet.length > 0) {
      if (testId) {
        const exact = sameSet.find((k) => normaliseTestId(k && k.testId) === testId);
        if (exact) return { key: exact, notice: null, testIdMismatch, matchedSet: set, matchedTestId: testId };
      }
      return { key: sameSet[0], notice: null, testIdMismatch, matchedSet: set, matchedTestId: null };
    }
    // Readable SET# but no key for it: fall back, flag the mismatch.
    return { key: pool[0], notice: 'set', testIdMismatch, matchedSet: null, matchedTestId: null };
  }

  // Unreadable SET#: unambiguous with a single key; otherwise flag.
  if (pool.length === 1) {
    return { key: pool[0], notice: null, testIdMismatch, matchedSet: null, matchedTestId: null };
  }
  return { key: pool[0], notice: 'set', testIdMismatch, matchedSet: null, matchedTestId: null };
}

// --- Batch context ---------------------------------------------------------
// A batch is one exam: all legitimate sheets share one TEST ID. We learn it as
// the most frequent readable TEST ID seen so far (majority vote, tie-break to
// the earliest seen), so a few mis-written IDs do not derail the batch and the
// estimate self-corrects as more sheets arrive.
function dominantTestId(counts, firstSeenIndex) {
  let best = null;
  let bestN = 0;
  for (const [tid, n] of counts) {
    if (n > bestN || (n === bestN && best !== null && firstSeenIndex.get(tid) < firstSeenIndex.get(best))) {
      best = tid;
      bestN = n;
    }
  }
  return best;
}

/**
 * Create a batch-scoped key selector. Feed it every decoded sheet as it arrives
 * (observe), then ask for the key (select). The expected TEST ID is the batch
 * majority so far; until any TEST ID has been seen it is null (SET# only).
 * @param {KeyLike[]} keys
 * @param {{expectedTestId?:string|null, lockTestId?:boolean}} [opts]
 */
export function createBatchKeyContext(keys, opts = {}) {
  const testIdCounts = new Map();
  const firstSeen = new Map();
  let seq = 0;
  let lockedExpected = normaliseTestId(opts.expectedTestId);

  function observe(sheet) {
    const tid = normaliseTestId(sheet && sheet.testId);
    if (!tid) return;
    if (!firstSeen.has(tid)) firstSeen.set(tid, seq++);
    testIdCounts.set(tid, (testIdCounts.get(tid) || 0) + 1);
  }

  function expectedTestId() {
    if (opts.lockTestId && lockedExpected) return lockedExpected;
    const dom = dominantTestId(testIdCounts, firstSeen);
    if (dom) lockedExpected = dom;
    return lockedExpected;
  }

  function select(sheet) {
    return selectKeyForSheet(keys, sheet, { expectedTestId: expectedTestId() });
  }

  return {
    keys,
    observe,
    select,
    expectedTestId,
    stats: () => ({ counts: Object.fromEntries(testIdCounts), expected: expectedTestId() }),
  };
}

export default { selectKeyForSheet, createBatchKeyContext };
