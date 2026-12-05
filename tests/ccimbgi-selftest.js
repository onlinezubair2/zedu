// Self-test for P3.2 CCIMBGI dual binary-grayscale cross-check.
import { test, check, summary } from './_testkit.mjs';
import { crossCheckMark, REVIEW_REASONS, CCIMBGI_GREY_RATIO } from '../src/services/mark-confidence.js';

const PAPER = 230; // sheet paper baseline grey

test('filled bubble passes the greyscale cross-check', () => {
  // Real ink: inner mean grey very dark (ratio well below 0.75).
  const r = crossCheckMark({ decision: 'marked', innerGrey: 40 }, PAPER);
  check('confirmed', r.confirmed === true);
  check('no reason', r.reason === null);
  check('ratio below threshold', r.greyRatio <= CCIMBGI_GREY_RATIO);
});

test('grey smudge fails the greyscale reference -> diffuse-or-smudge', () => {
  // Binary pass said marked, but the region is only mildly grey (ratio ~0.9).
  const r = crossCheckMark({ decision: 'marked', innerGrey: Math.round(PAPER * 0.9) }, PAPER);
  check('not confirmed', r.confirmed === false);
  check('reason diffuse-or-smudge', r.reason === REVIEW_REASONS.DIFFUSE_OR_SMUDGE);
  check('ratio above threshold', r.greyRatio > CCIMBGI_GREY_RATIO);
});

test('empty decision needs no CCIMBGI (faint-empty handles it)', () => {
  const r = crossCheckMark({ decision: 'empty', innerGrey: PAPER }, PAPER);
  check('confirmed by default', r.confirmed === true);
  check('no reason', r.reason === null);
});

test('boundary: ratio at or below 0.75 is confirmed', () => {
  const r = crossCheckMark({ decision: 'marked', innerGrey: Math.floor(PAPER * 0.75) }, PAPER);
  check('ratio <= 0.75', r.greyRatio <= 0.75);
  check('confirmed at edge', r.confirmed === true);
});

test('custom grey ratio is honoured', () => {
  const r = crossCheckMark({ decision: 'marked', innerGrey: 200 }, PAPER, { greyRatio: 0.95 });
  check('200/230=0.87 <= 0.95 confirmed', r.confirmed === true);
  const r2 = crossCheckMark({ decision: 'marked', innerGrey: 200 }, PAPER, { greyRatio: 0.8 });
  check('0.87 > 0.8 -> review', r2.confirmed === false);
});

test('three distinct outcomes: filled / smudge / (binary handled upstream)', () => {
  const filled = crossCheckMark({ decision: 'marked', innerGrey: 30 }, PAPER);
  const smudge = crossCheckMark({ decision: 'marked', innerGrey: 210 }, PAPER);
  // Threshold artefact would fail the BINARY side upstream (decision would be
  // empty), so CCIMBGI confirms it without a grey reason. We assert the two
  // grey-side outcomes are distinct.
  check('filled confirmed', filled.confirmed === true);
  check('smudge routed', smudge.confirmed === false && smudge.reason === REVIEW_REASONS.DIFFUSE_OR_SMUDGE);
  check('outcomes differ', filled.confirmed !== smudge.confirmed);
});

summary();
