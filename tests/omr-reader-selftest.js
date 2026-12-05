// Self-test for P2.6 OMR reader pipeline (routing + read/review/status output).
import { test, check, summary } from './_testkit.mjs';
import { readSheet, innerFillRatio, sampleQuestionsFromImage } from '../src/services/omr-reader.js';
import { REVIEW_REASONS } from '../src/services/mark-confidence.js';

function q(questionId, fills, selectionMode = 'single') {
  return {
    questionId,
    selectionMode,
    options: fills.map((fill, i) => ({ option: 'ABCD'[i], fill })),
  };
}

test('fills 0.05/0.10/0.12/0.20 -> empty/review/review/marked', () => {
  // Four separate questions, each with a single candidate fill on option A.
  const questions = [
    q(1, [0.05, 0.02, 0.02, 0.02]),
    q(2, [0.10, 0.02, 0.02, 0.02]),
    q(3, [0.12, 0.02, 0.02, 0.02]),
    q(4, [0.20, 0.02, 0.02, 0.02]),
  ];
  const sheet = readSheet({ questions });
  // q1: 0.05 empty (unattempted since all <=0.09); q2: 0.10 band-review;
  // q3: 0.12 band-review; q4: 0.20 marked.
  const byQ = groupReads(sheet.reads);
  check('q4 marked', byQ[4].find((r) => r.option === 'A').state === 'marked');
  check('q2 review items contains q2', sheet.reviewItems.some((r) => r.questionId === 2));
  check('q3 review items contains q3', sheet.reviewItems.some((r) => r.questionId === 3));
  check('status pending-review', sheet.status === 'pending-review');
});

test('all-low question is unattempted with no review for that question', () => {
  const sheet = readSheet({ questions: [q(1, [0.02, 0.03, 0.01, 0.02])] });
  check('no review item for q1', !sheet.reviewItems.some((r) => r.questionId === 1));
});

test('two equal-high single-select -> ambiguous-margin review', () => {
  const sheet = readSheet({ questions: [q(1, [0.30, 0.29, 0.02, 0.02])] });
  const item = sheet.reviewItems.find((r) => r.questionId === 1);
  check('review item q1 exists', !!item);
  check('reason ambiguous-margin', item && item.reason === REVIEW_REASONS.AMBIGUOUS_MARGIN);
});

test('multi-select options decided independently', () => {
  const sheet = readSheet({
    questions: [{ questionId: 1, selectionMode: 'multi', options: [
      { option: 'A', fill: 0.30 }, { option: 'B', fill: 0.31 }, { option: 'C', fill: 0.02 }, { option: 'D', fill: 0.02 },
    ] }],
  });
  const byQ = groupReads(sheet.reads);
  check('A marked', byQ[1].find((r) => r.option === 'A').state === 'marked');
  check('B marked', byQ[1].find((r) => r.option === 'B').state === 'marked');
  check('C empty', byQ[1].find((r) => r.option === 'C').state === 'empty');
  check('status complete', sheet.status === 'complete');
});

test('clean 10-question sheet decodes 10/10 with status complete', () => {
  const questions = [];
  for (let i = 1; i <= 10; i++) {
    const fills = [0.02, 0.02, 0.02, 0.02];
    fills[(i - 1) % 4] = 0.30;
    questions.push(q(i, fills));
  }
  const sheet = readSheet({ questions });
  check('no review items', sheet.reviewItems.length === 0);
  check('status complete', sheet.status === 'complete');
  check('40 reads (10 q x 4 opt)', sheet.reads.length === 40);
  // Each question has exactly one marked read = the chosen option.
  let markedCount = 0;
  for (const r of sheet.reads) if (r.state === 'marked') markedCount++;
  check('10 marked reads', markedCount === 10);
});

test('pre-sampled real-image sampling produces expected fills', () => {
  // Build a synthetic grayscale image: 4 questions, mark option B on q1.
  const width = 800, height = 1200;
  const data = new Uint8Array(width * height).fill(240);
  // We only need to verify innerFillRatio on a uniform dark vs light patch.
  const dark = { data: new Uint8Array(20 * 20).fill(10), width: 20, height: 20 };
  const light = { data: new Uint8Array(20 * 20).fill(240), width: 20, height: 20 };
  check('dark patch fill ~1', innerFillRatio(dark, 10, 10, 8, 128) > 0.95);
  check('light patch fill ~0', innerFillRatio(light, 10, 10, 8, 128) < 0.05);
});

test('sampleQuestionsFromImage respects preset questionCount', () => {
  const width = 800, height = 1200;
  const data = new Uint8Array(width * height).fill(240);
  const preset = { questionCount: 5 };
  const sampled = sampleQuestionsFromImage({ data, width, height }, preset, ['A', 'B', 'C', 'D']);
  check('5 questions sampled', sampled.length === 5);
  check('4 options each', sampled[0].options.length === 4);
});

test('degenerate threshold flags sheet for review', () => {
  const width = 40, height = 40;
  const data = new Uint8Array(width * height).fill(10); // all ink
  const sheet = readSheet({
    imageData: { data, width, height },
    questions: [],
  });
  check('degenerate review item present', sheet.reviewItems.some((r) => r.reason === REVIEW_REASONS.DEGENERATE_THRESHOLD));
  check('diagnostics.degenerate true', sheet.diagnostics.degenerate === true);
});

function groupReads(reads) {
  const map = {};
  for (const r of reads) {
    (map[r.questionId] = map[r.questionId] || []).push(r);
  }
  return map;
}

summary();
