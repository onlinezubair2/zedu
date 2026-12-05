// Self-test for P2.6 mark confidence (bands, tiers, routing, numeric, set, flags).
import { test, check, summary } from './_testkit.mjs';
import {
  computeMarkConfidence,
  tierFor,
  bandBubble,
  routeQuestion,
  readDigitColumn,
  assembleNumeric,
  readSetCode,
  sheetAnomalies,
  REVIEW_REASONS,
  STATES,
  EMPTY_MAX,
  MARKED_MIN,
  TIER_AUTO,
} from '../src/services/mark-confidence.js';

test('band edges: empty <= 0.09, marked >= 0.14, between -> review', () => {
  check('0.05 empty', bandBubble(0.05).decision === 'empty');
  check('0.09 empty', bandBubble(0.09).decision === 'empty');
  check('0.10 review', bandBubble(0.10).decision === 'review');
  check('0.13 review', bandBubble(0.13).decision === 'review');
  check('0.14 marked', bandBubble(0.14).decision === 'marked');
  check('0.20 marked', bandBubble(0.20).decision === 'marked');
});

test('review-band bubble carries no confidence and reason band-review', () => {
  const b = bandBubble(0.12);
  check('decision review', b.decision === 'review');
  check('confidence 0', b.confidence === 0);
  check('reason band-review', b.reason === REVIEW_REASONS.BAND_REVIEW);
});

test('confidence formula 0.70 + 0.29*min(d,1)', () => {
  // empty d = (0.09 - fill)/0.05. fill 0.052 -> d=0.76 -> 0.92 area
  const c052 = computeMarkConfidence(0.052, 'empty');
  check('empty fill 0.052 confidence >=0.92 (auto-accept edge)', c052 >= 0.92);
  const cDeep = computeMarkConfidence(0.0, 'empty'); // d=1.8 -> clamped
  check('empty fill 0 confidence 0.99', Math.abs(cDeep - 0.99) < 1e-9);
  const cMark = computeMarkConfidence(0.20, 'marked'); // d=1.2 clamped
  check('marked fill 0.20 confidence 0.99', Math.abs(cMark - 0.99) < 1e-9);
});

test('tiers: >=0.92 auto, 0.70-0.92 review, <0.70 manual', () => {
  check('0.95 auto', tierFor(0.95) === 'auto');
  check('0.92 auto', tierFor(0.92) === 'auto');
  check('0.80 review', tierFor(0.80) === 'review');
  check('0.70 review', tierFor(0.70) === 'review');
  check('0.69 manual', tierFor(0.69) === 'manual');
});

test('unattempted floor: all options <= 0.09 -> unattempted, no review', () => {
  const r = routeQuestion({
    questionId: 1, selectionMode: 'single',
    options: [{ option: 'A', fill: 0.02 }, { option: 'B', fill: 0.03 }, { option: 'C', fill: 0.01 }, { option: 'D', fill: 0.02 }],
  });
  check('state unattempted', r.state === STATES.UNATTEMPTED);
  check('no reason', r.reason === null);
  check('empty selection', r.selection.length === 0);
});

test('single-select clear mark selects it', () => {
  const r = routeQuestion({
    questionId: 2, selectionMode: 'single',
    options: [{ option: 'A', fill: 0.02 }, { option: 'B', fill: 0.30 }, { option: 'C', fill: 0.03 }, { option: 'D', fill: 0.02 }],
  });
  check('state marked', r.state === STATES.MARKED);
  check('selects B', r.selection.length === 1 && r.selection[0] === 'B');
});

test('single-select equal-high options -> ambiguous-margin review', () => {
  const r = routeQuestion({
    questionId: 3, selectionMode: 'single',
    options: [{ option: 'A', fill: 0.30 }, { option: 'B', fill: 0.29 }, { option: 'C', fill: 0.02 }, { option: 'D', fill: 0.02 }],
  });
  check('state review', r.state === STATES.REVIEW);
  check('reason ambiguous-margin', r.reason === REVIEW_REASONS.AMBIGUOUS_MARGIN);
});

test('multi-select decides each option independently', () => {
  const r = routeQuestion({
    questionId: 4, selectionMode: 'multi',
    options: [{ option: 'A', fill: 0.30 }, { option: 'B', fill: 0.31 }, { option: 'C', fill: 0.02 }, { option: 'D', fill: 0.02 }],
  });
  check('state marked', r.state === STATES.MARKED);
  check('selects A and B', r.selection.includes('A') && r.selection.includes('B'));
  check('not C/D', !r.selection.includes('C') && !r.selection.includes('D'));
});

test('faint-empty: fill 0.04 but grey ratio 0.85 -> faint-or-unread', () => {
  const r = routeQuestion({
    questionId: 5, selectionMode: 'single',
    options: [
      { option: 'A', fill: 0.04, innerGreyRatio: 0.85 },
      { option: 'B', fill: 0.01, innerGreyRatio: 0.99 },
      { option: 'C', fill: 0.01, innerGreyRatio: 0.99 },
      { option: 'D', fill: 0.01, innerGreyRatio: 0.99 },
    ],
  }, { paperBaseline: 230 });
  check('state review', r.state === STATES.REVIEW);
  check('reason faint-or-unread', r.reason === REVIEW_REASONS.FAINT_OR_UNREAD);
});

test('digit column: one mark selects, two marks digit-ambiguous', () => {
  const one = readDigitColumn('d0', [{ value: '3', fill: 0.25 }, { value: '4', fill: 0.02 }]);
  check('one mark -> 3', one.value === '3' && one.state === STATES.MARKED);
  const two = readDigitColumn('d1', [{ value: '3', fill: 0.25 }, { value: '4', fill: 0.24 }]);
  check('two marks -> digit-ambiguous', two.state === STATES.REVIEW && two.reason === REVIEW_REASONS.DIGIT_AMBIGUOUS);
  const none = readDigitColumn('d2', [{ value: '3', fill: 0.02 }]);
  check('none -> empty', none.state === STATES.EMPTY);
});

test('assembleNumeric: leading blanks ignored, interior gap -> digit-gap', () => {
  // filled-empty-filled is a true interior gap.
  const cols = [
    { columnId: 'd0', value: '1', state: STATES.MARKED, reason: null },
    { columnId: 'd1', value: null, state: STATES.EMPTY, reason: null },
    { columnId: 'd2', value: '5', state: STATES.MARKED, reason: null },
  ];
  const r = assembleNumeric(cols);
  check('interior blank -> digit-gap', r.state === STATES.REVIEW && r.reason === REVIEW_REASONS.DIGIT_GAP);

  const lead = assembleNumeric([
    { columnId: 'd0', value: null, state: STATES.EMPTY, reason: null },
    { columnId: 'd1', value: '7', state: STATES.MARKED, reason: null },
  ]);
  check('leading blank ignored -> 7', lead.text === '7' && lead.state === STATES.MARKED);

  const allBlank = assembleNumeric([
    { columnId: 'd0', value: null, state: STATES.EMPTY, reason: null },
  ]);
  check('all blank -> unattempted', allBlank.state === STATES.UNATTEMPTED);
});

test('set-code: exactly one selects, zero/two -> set-unknown', () => {
  const one = readSetCode([{ value: 'A', fill: 0.20 }, { value: 'B', fill: 0.02 }]);
  check('one -> A', one.set === 'A' && one.state === STATES.MARKED);
  const zero = readSetCode([{ value: 'A', fill: 0.02 }, { value: 'B', fill: 0.02 }]);
  check('zero -> set-unknown', zero.state === STATES.REVIEW && zero.reason === REVIEW_REASONS.SET_UNKNOWN);
  const two = readSetCode([{ value: 'A', fill: 0.20 }, { value: 'B', fill: 0.21 }]);
  check('two -> set-unknown', two.reason === REVIEW_REASONS.SET_UNKNOWN);
});

test('sheet anomaly: near-blank flagged', () => {
  const a = sheetAnomalies(0.1, [], 0.001);
  check('near-blank flagged', a.reasons.includes(REVIEW_REASONS.NEAR_BLANK_SHEET));
  const ok = sheetAnomalies(0.1, [], 0.5);
  check('normal not flagged', ok.reasons.length === 0);
});

test('sheet anomaly: unattempted outlier needs >=10 batch sheets', () => {
  const batch = new Array(11).fill(0.1); // median 0.1, mad 0
  const few = sheetAnomalies(0.9, batch.slice(0, 5), 0.5);
  check('fewer than 10 -> not evaluated', few.reasons.length === 0);
  const batch2 = [0.10, 0.11, 0.09, 0.10, 0.10, 0.11, 0.09, 0.10, 0.10, 0.11];
  const many = sheetAnomalies(0.95, batch2, 0.5);
  check('>=10 batch -> outlier flagged', many.reasons.includes(REVIEW_REASONS.UNATTEMPTED_RATE_OUTLIER));
});

test('constants are the documented initial values', () => {
  check('EMPTY_MAX 0.09', EMPTY_MAX === 0.09);
  check('MARKED_MIN 0.14', MARKED_MIN === 0.14);
  check('TIER_AUTO 0.92', TIER_AUTO === 0.92);
});

summary();
