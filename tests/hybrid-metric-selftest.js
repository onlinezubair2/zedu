// Self-test for P3.3 hybrid fill metric (ring contrast, ink-stroke, smudge).
import { test, check, summary } from './_testkit.mjs';
import { computeSignals, decideHybrid, RING_CONTRAST_MIN } from '../src/services/hybrid-metric.js';
import { REVIEW_REASONS } from '../src/services/mark-confidence.js';

// Build a small square ROI (e.g. 20x20) with a paper background.
function roi(fillFn) {
  const size = 20;
  const data = new Uint8Array(size * size).fill(230);
  fillFn(data, size);
  return { data, width: size, height: size };
}

// A deliberate filled stroke: solid dark disc in the centre.
function strokeROI() {
  return roi((data, s) => {
    const c = (s - 1) / 2;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = x - c, dy = y - c;
      if (dx * dx + dy * dy <= 16) data[y * s + x] = 30;
    }
  });
}

// Residue: a partial erasure — faint scattered dark pixels, low density.
function residueROI() {
  return roi((data, s) => {
    for (let i = 0; i < s * s; i++) {
      if (i % 5 === 0) data[i] = 150; // scattered mid-grey speckle
    }
  });
}

// Smudge: a broad diffuse dark blob with little contrast to the surround and
// no compact stroke.
function smudgeROI() {
  return roi((data, s) => {
    const c = (s - 1) / 2;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = x - c, dy = y - c;
      const d = Math.sqrt(dx * dx + dy * dy);
      // broad but only mildly dark (~120), fills most of the inner region
      if (d <= 8) data[y * s + x] = 120;
    }
  });
}

test('filled stroke: high fill, ring contrast, stroke component', () => {
  const sig = computeSignals(strokeROI());
  check('fill above marked band', sig.fillRatio >= 0.14);
  check('ring contrast positive', sig.ringContrast > RING_CONTRAST_MIN);
  check('stroke component present', sig.strokeScore >= 0.25);
  check('not a smudge', sig.smudge === false);
});

test('filled stroke decides MARKED', () => {
  const d = decideHybrid(computeSignals(strokeROI()));
  check('marked', d.decision === 'marked');
  check('no reason', d.reason === null);
});

test('residue (low fill) stays empty or review, never marked', () => {
  const sig = computeSignals(residueROI());
  const d = decideHybrid(sig);
  check('not marked', d.decision !== 'marked');
});

test('smudge (diffuse dark, no stroke) routes to diffuse-or-smudge', () => {
  const sig = computeSignals(smudgeROI());
  // Force the smudge condition by construction: broad fill, low contrast.
  const d = decideHybrid({ ...sig, fillRatio: 0.6, ringContrast: 5, strokeScore: 0.1, smudge: true });
  check('review', d.decision === 'review');
  check('reason diffuse-or-smudge', d.reason === REVIEW_REASONS.DIFFUSE_OR_SMUDGE);
});

test('band-review: fill in 0.09-0.14 routes to review', () => {
  const d = decideHybrid({ fillRatio: 0.11, ringContrast: 30, strokeScore: 0.4, smudge: false });
  check('review', d.decision === 'review');
  check('reason band-review', d.reason === REVIEW_REASONS.BAND_REVIEW);
});

test('marked band but no corroboration -> review (not silent accept)', () => {
  const d = decideHybrid({ fillRatio: 0.30, ringContrast: 2, strokeScore: 0.05, smudge: false });
  check('review', d.decision === 'review');
  check('reason diffuse-or-smudge', d.reason === REVIEW_REASONS.DIFFUSE_OR_SMUDGE);
});

test('empty band decides empty', () => {
  const d = decideHybrid({ fillRatio: 0.03, ringContrast: 0, strokeScore: 0, smudge: false });
  check('empty', d.decision === 'empty');
});

summary();
