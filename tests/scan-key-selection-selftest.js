// Self-test for SET#/Test-ID based answer-key selection (key-selection.js).
// Verifies a scanned sheet's metadata chooses the matching key, most-specific
// first (set+Test ID, then set), with a safe documented fallback otherwise.
import { test, check, summary } from './_testkit.mjs';
import { selectKeyForSheet, createBatchKeyContext } from '../src/services/key-selection.js';
import QuickScanView from '../src/views/quick-scan-view.js';

const keys = [
  { id: 'k01', set: '01', questions: [] },
  { id: 'k02', set: '02', questions: [] },
  { id: 'k07', set: '07', questions: [] },
  { id: 'k15', set: '15', questions: [] },
];

test('exact SET# match selects the matching key (no notice)', () => {
  const r = selectKeyForSheet(keys, { set: '07' });
  check('picks key 07', r.key.id === 'k07');
  check('no notice', r.notice === null);
  check('matchedSet reported', r.matchedSet === '07');
});

test('SET# numeric forms normalise (7, "7", "07" all -> key 07)', () => {
  check('number 7', selectKeyForSheet(keys, { set: 7 }).key.id === 'k07');
  check('string 7', selectKeyForSheet(keys, { set: '7' }).key.id === 'k07');
  check('string 07', selectKeyForSheet(keys, { set: '07' }).key.id === 'k07');
});

test('legacy letter set on a key still matches (B -> 02)', () => {
  const legacy = [{ id: 'kB', set: 'B', questions: [] }, { id: 'k01', set: '01' }];
  check('letter B key matches set 02', selectKeyForSheet(legacy, { set: '02' }).key.id === 'kB');
});

test('Test ID refines the match when several keys share a set', () => {
  const multi = [
    { id: 's05-t123', set: '05', testId: '123' },
    { id: 's05-t456', set: '05', testId: '456' },
    { id: 's05-any', set: '05' },
  ];
  const exact = selectKeyForSheet(multi, { set: '05', testId: '456' });
  check('exact set+testId wins', exact.key.id === 's05-t456');
  check('matchedTestId reported', exact.matchedTestId === '456');
  const setIdOnly = selectKeyForSheet(multi, { set: '05', testId: '999' });
  check('unmatched testId falls back to a key of the same set', setIdOnly.key.set === '05');
});

test('Test ID normalises (123, "123", "0123" invalid -> null)', () => {
  const multi = [{ id: 'a', set: '05', testId: '123' }, { id: 'b', set: '05', testId: '456' }];
  check('numeric 123', selectKeyForSheet(multi, { set: '05', testId: 123 }).key.id === 'a');
  check('string 0123 is invalid -> first of set', selectKeyForSheet(multi, { set: '05', testId: '0123' }).key.id === 'a');
});

test('unmatched SET# falls back to first key with a set notice', () => {
  const r = selectKeyForSheet(keys, { set: '99' });
  check('falls back to first', r.key.id === 'k01');
  check('set notice', r.notice === 'set');
});

test('unreadable SET# with a single key is unambiguous (no notice)', () => {
  const r = selectKeyForSheet([{ id: 'only', set: '05' }], { set: null });
  check('uses the only key', r.key.id === 'only');
  check('no notice', r.notice === null);
});

test('unreadable SET# with multiple keys falls back with a notice', () => {
  const r = selectKeyForSheet(keys, { set: null });
  check('falls back to first', r.key.id === 'k01');
  check('set notice', r.notice === 'set');
});

test('scanned set "00" is invalid -> treated as unreadable', () => {
  const r = selectKeyForSheet(keys, { set: '00' });
  check('falls back to first', r.key.id === 'k01');
});

test('empty key list throws (caller must guard)', () => {
  let threw = false;
  try { selectKeyForSheet([], { set: '01' }); } catch { threw = true; }
  check('throws on empty keys', threw === true);
});

// --- Batch strategy: one exam per batch, TEST ID by majority, mis-writes safe ---
const examKeys = [
  { id: 'examA-s01', set: '01', testId: '123' },
  { id: 'examA-s02', set: '02', testId: '123' },
  { id: 'examB-s01', set: '01', testId: '999' }, // a different exam, same set
];

test('batch context learns the majority TEST ID', () => {
  const ctx = createBatchKeyContext(examKeys);
  ['123', '123', '999', '123'].forEach((t) => ctx.observe({ testId: t }));
  check('expected = 123 (majority)', ctx.expectedTestId() === '123');
});

test('mis-written TEST ID still grades by SET within the batch exam', () => {
  const ctx = createBatchKeyContext(examKeys);
  ['123', '123', '123'].forEach((t) => ctx.observe({ testId: t }));
  // Student wrote 999 by mistake, but SET 02 is correct for exam A.
  const sel = ctx.select({ set: '02', testId: '999' });
  check('picks exam-A key (testId 123), not exam B', sel.key.id === 'examA-s02');
  check('flags the TEST ID mismatch', sel.testIdMismatch === true);
});

test('correct TEST ID is not flagged and picks exact key', () => {
  const ctx = createBatchKeyContext(examKeys);
  ['123', '123'].forEach((t) => ctx.observe({ testId: t }));
  const sel = ctx.select({ set: '01', testId: '123' });
  check('exact exam-A set-01 key', sel.key.id === 'examA-s01');
  check('no mismatch', sel.testIdMismatch === false);
});

test('mis-written TEST ID can never switch to another exam key', () => {
  const ctx = createBatchKeyContext(examKeys);
  ['123', '123', '123'].forEach((t) => ctx.observe({ testId: t }));
  // Wrote exam B's TEST ID 999 but the batch is exam A; SET 01 exists in both.
  const sel = ctx.select({ set: '01', testId: '999' });
  check('stays on exam A set-01', sel.key.id === 'examA-s01');
});

// D-065 pre-seed: an exam profile's assigned TEST ID scopes the selection even
// when the sheet carries no readable SET#.
test('pre-seeded expectedTestId scopes selection by the profile id', () => {
  const profileKeys = [
    { id: 'p-405-s01', set: '01', testId: '405' },
    { id: 'p-406-s01', set: '01', testId: '406' },
    { id: 'p-other-s01', set: '01', testId: '001' },
  ];
  const sel = selectKeyForSheet(profileKeys, { set: null, testId: '405' }, { expectedTestId: '405' });
  check('scoped to profile TEST ID 405', sel.key.id === 'p-405-s01');
  check('no set notice', sel.notice === null);
  // A mis-read TEST ID still grades against the profile id's set key (not a
  // different exam's key), flagged as a mismatch.
  const misread = selectKeyForSheet(profileKeys, { set: null, testId: '404' }, { expectedTestId: '405' });
  check('mis-read grades profile key', misread.key.id === 'p-405-s01');
  check('mis-read flagged', misread.testIdMismatch === true);
});

// quick-scan gradeSheets: per-sheet key selection by set+testId, and the single
// key is wrapped so scoring actually runs (regression: used to score 0/0).
function stubView(keys) {
  const view = Object.create(QuickScanView.prototype);
  view._allKeys = keys;
  view._renderSummary = () => {};
  return view;
}
const qset = (ans) => ({
  id: 'x', set: '05', testId: '123',
  questions: [{ id: 1, type: 'MCQ_4', answer: ans, section: 'S', subject: 'G', marks: 1 }],
});
const readA = [{ questionId: 1, option: 'A', fillRatio: 0.9 }, { questionId: 1, option: 'B', fillRatio: 0.05 }];

test('quick-scan gradeSheets scores against the matched set key (not 0/0)', () => {
  const view = stubView([qset('A'), { id: 'k2', set: '06', questions: [{ id: 1, type: 'MCQ_4', answer: 'C', section: 'S', subject: 'G', marks: 1 }] }]);
  const out = view.gradeSheets([{ reads: readA, setNumber: '05', testId: '123' }]);
  check('one graded', out.graded === 1);
  check('matched set 05', out.rows[0].matchedSet === '05');
  check('full marks with correct key', out.rows[0].total.score === 1 && out.rows[0].total.max === 1);
});

test('quick-scan gradeSheets picks different keys for different sheets', () => {
  const view = stubView([
    { id: 'k05', set: '05', questions: [{ id: 1, type: 'MCQ_4', answer: 'A', section: 'S', subject: 'G', marks: 1 }] },
    { id: 'k06', set: '06', questions: [{ id: 1, type: 'MCQ_4', answer: 'B', section: 'S', subject: 'G', marks: 1 }] },
  ]);
  const out = view.gradeSheets([
    { reads: readA, setNumber: '05' }, // A correct for set 05
    { reads: [{ questionId: 1, option: 'B', fillRatio: 0.9 }], setNumber: '06' }, // B correct for set 06
  ]);
  check('both full marks', out.rows[0].total.score === 1 && out.rows[1].total.score === 1);
  check('row key ids differ', out.rows[0].keySetId === 'k05' && out.rows[1].keySetId === 'k06');
});

test('quick-scan batch: a wrong TEST ID on one sheet still grades by Set', () => {
  const view = stubView([
    { id: 'eA-05', set: '05', testId: '123', questions: [{ id: 1, type: 'MCQ_4', answer: 'A', section: 'S', subject: 'G', marks: 1 }] },
    { id: 'eA-06', set: '06', testId: '123', questions: [{ id: 1, type: 'MCQ_4', answer: 'B', section: 'S', subject: 'G', marks: 1 }] },
    { id: 'eB-05', set: '05', testId: '999', questions: [{ id: 1, type: 'MCQ_4', answer: 'C', section: 'S', subject: 'G', marks: 1 }] },
  ]);
  const out = view.gradeSheets([
    { reads: readA, setNumber: '05', testId: '123' },
    { reads: [{ questionId: 1, option: 'B', fillRatio: 0.9 }], setNumber: '06', testId: '123' },
    { reads: readA, setNumber: '05', testId: '999' }, // wrong TEST ID, but SET 05 -> answer A right
  ]);
  check('expected TEST ID 123', out.expectedTestId === '123');
  check('all three full marks', out.rows.every((r) => r.total.score === 1));
  check('wrong-ID sheet graded by exam-A set-05 key', out.rows[2].keySetId === 'eA-05');
  check('wrong-ID sheet flagged', out.rows[2].testIdMismatch === true);
  check('one mismatch counted', out.testIdMismatches === 1);
});

summary();
