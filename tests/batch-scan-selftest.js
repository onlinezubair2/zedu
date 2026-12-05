// Self-test for P2.8 intake + batch (session model, grouping, summary, failures,
// worker/fallback parity).
import { test, check, summaryAsync } from './_testkit.mjs';
import { toGrayscale, intakeStrategy, validateIntake } from '../src/services/sheet-intake.js';
import {
  createSession, addSheet, recordRead, recordFailure,
  groupByIdentity, summarize, FAILURE_REASONS, SHEET_STATES,
  levenshtein, batchTestIdConsensus,
} from '../src/services/batch-scan.js';
import { runOne, runBatch } from '../src/services/batch-runner.js';
import { readSheet } from '../src/services/omr-reader.js';
import { readSheetChunked } from '../src/services/omr-worker.js';

function cleanPayload(n = 3) {
  const questions = [];
  for (let i = 1; i <= n; i++) {
    const fills = [0.02, 0.02, 0.02, 0.02];
    fills[i % 4] = 0.30;
    questions.push({ questionId: i, selectionMode: 'single', options: fills.map((fill, k) => ({ option: 'ABCD'[k], fill })) });
  }
  return { questions };
}

function reviewPayload() {
  return { questions: [{ questionId: 1, selectionMode: 'single', options: [
    { option: 'A', fill: 0.30 }, { option: 'B', fill: 0.29 }, { option: 'C', fill: 0.02 }, { option: 'D', fill: 0.02 },
  ] }] };
}

test('toGrayscale accepts gray and RGBA', () => {
  const gray = toGrayscale({ data: new Uint8Array(100), width: 10, height: 10 });
  check('gray passthrough', gray.data.length === 100);
  const rgba = new Uint8Array(400);
  for (let i = 0; i < 400; i += 4) { rgba[i] = 255; rgba[i + 1] = 255; rgba[i + 2] = 255; rgba[i + 3] = 255; }
  const g2 = toGrayscale({ data: rgba, width: 10, height: 10 });
  check('rgba converted', g2.data.length === 100 && g2.data[0] === 255);
});

test('intakeStrategy detects image vs pdf and orientation', () => {
  const img = intakeStrategy({ type: 'image/jpeg', name: 'scan.jpg' }, { supportsImageOrientation: true });
  check('image kind', img.kind === 'image');
  check('from-image orientation', img.orientation === 'from-image');
  const pdf = intakeStrategy({ type: 'application/pdf', name: 'x.pdf' }, {});
  check('pdf kind', pdf.kind === 'pdf');
  check('exif fallback', pdf.orientation === 'exif');
});

test('validateIntake rejects tiny / empty', () => {
  check('empty rejected', validateIntake(null).reason === 'empty-image');
  check('tiny rejected', validateIntake({ width: 10, height: 10 }).reason === 'image-too-small');
  check('ok accepted', validateIntake({ width: 800, height: 1200 }).ok === true);
});

test('session: add + read + review + failure states', () => {
  const s = createSession({ examId: 'e1' });
  addSheet(s, { sheetId: 's1' });
  addSheet(s, { sheetId: 's2' });
  addSheet(s, { sheetId: 's3' });
  recordRead(s, 's1', readSheet(cleanPayload()));
  recordRead(s, 's2', readSheet(reviewPayload()));
  recordFailure(s, 's3', FAILURE_REASONS.QR_UNREADABLE);
  check('s1 read', s.sheets[0].state === SHEET_STATES.READ);
  check('s2 review', s.sheets[1].state === SHEET_STATES.REVIEW);
  check('s3 failed', s.sheets[2].state === SHEET_STATES.FAILED);
});

test('summarize counts read/review/failed/pending and failures', () => {
  const s = createSession();
  addSheet(s, { sheetId: 'a' });
  addSheet(s, { sheetId: 'b' });
  addSheet(s, { sheetId: 'c' });
  addSheet(s, { sheetId: 'd' });
  recordRead(s, 'a', readSheet(cleanPayload()));
  recordRead(s, 'b', readSheet(reviewPayload()));
  recordFailure(s, 'c', FAILURE_REASONS.QR_UNREADABLE);
  const sum = summarize(s);
  check('total 4', sum.total === 4);
  check('read 1', sum.read === 1);
  check('review 1', sum.review === 1);
  check('failed 1', sum.failed === 1);
  check('pending 1', sum.pending === 1);
  check('failure reason named', sum.failures[0].reason === FAILURE_REASONS.QR_UNREADABLE);
});

test('groupByIdentity orders pages within a group', () => {
  const s = createSession();
  addSheet(s, { sheetId: 'a', identity: 'roll1', pageIndex: 2 });
  addSheet(s, { sheetId: 'b', identity: 'roll1', pageIndex: 1 });
  addSheet(s, { sheetId: 'c', identity: null });
  const groups = groupByIdentity(s);
  check('two groups', groups.size === 2);
  const pages = groups.get('roll1');
  check('ordered by pageIndex', pages[0].pageIndex === 1 && pages[1].pageIndex === 2);
});

test('worker and main-thread fallback produce identical results', async () => {
  const payload = cleanPayload(5);
  const viaMain = readSheet(payload);
  const viaChunk = await readSheetChunked(payload);
  check('same review count', viaMain.reviewItems.length === viaChunk.reviewItems.length);
  check('same read count', viaMain.reads.length === viaChunk.reads.length);
  check('same status', viaMain.status === viaChunk.status);
});

test('runBatch groups, counts, and names failures', async () => {
  const intakes = [
    { sheetId: 'a', payload: cleanPayload(), identity: 'r1' },
    { sheetId: 'b', payload: reviewPayload(), identity: 'r2' },
    { sheetId: 'c', payload: cleanPayload(), validate: { ok: false, reason: 'image-too-small' } },
  ];
  const { summary: sum } = await runBatch(intakes);
  check('read 1', sum.read === 1);
  check('review 1', sum.review === 1);
  check('failed 1', sum.failed === 1);
  check('failure reason image-too-small', sum.failures[0].reason === 'image-too-small');
});

test('runOne returns ok result or named failure', async () => {
  const ok = await runOne({ id: 'x', payload: cleanPayload() });
  check('ok', ok.ok === true);
  const bad = await runOne({ id: 'y', payload: {}, validate: { ok: false, reason: 'file-too-large' } });
  check('failure reason', bad.ok === false && bad.reason === 'file-too-large');
});

test('levenshtein measures one-character edit distance', () => {
  check('identical', levenshtein('1001', '1001') === 0);
  check('one edit', levenshtein('1001', '1002') === 1);
  check('one edit insert', levenshtein('100', '1001') === 1);
  check('two edits', levenshtein('1001', '2011') === 2);
});

test('batchTestIdConsensus finds the majority and corrects one-off IDs', () => {
  const sheets = [
    { sheetId: 'a', testId: '1001' },
    { sheetId: 'b', testId: '1001' },
    { sheetId: 'c', testId: '1002' }, // one edit from majority -> correct to 1001
    { sheetId: 'd', testId: '1001' },
  ];
  const c = batchTestIdConsensus(sheets);
  check('majority is 1001', c.majority === '1001');
  check('one correction', c.corrections.length === 1);
  check('corrected a->majority', c.corrections[0].sheetId === 'c' && c.corrections[0].to === '1001');
});

test('batchTestIdConsensus leaves multi-edit IDs alone', () => {
  const sheets = [
    { sheetId: 'a', testId: '1001' },
    { sheetId: 'b', testId: '1001' },
    { sheetId: 'c', testId: '2011' }, // two edits -> not corrected
  ];
  const c = batchTestIdConsensus(sheets);
  check('no correction', c.corrections.length === 0);
});

test('batchTestIdConsensus ignores empty test IDs', () => {
  const sheets = [
    { sheetId: 'a', testId: null },
    { sheetId: 'b', testId: undefined },
    { sheetId: 'c', testId: '1001' },
    { sheetId: 'd', testId: '1001' },
  ];
  const c = batchTestIdConsensus(sheets);
  check('majority found', c.majority === '1001');
  check('no corrections', c.corrections.length === 0);
});

await summaryAsync();
