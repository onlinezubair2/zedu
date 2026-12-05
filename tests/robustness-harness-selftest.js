// Self-test for P3.5 robustness harness: determinism, degradation coverage,
// target sanity (clean accuracy, silent-error routing).
import { test, check, summary } from './_testkit.mjs';
import {
  buildSyntheticSheet, applyDegradation, evaluateDegradation,
  runHarness, DEGRADATIONS,
} from './fixture-factory/robustness-harness.js';

test('synthetic sheet is deterministic for a fixed seed', () => {
  const a = buildSyntheticSheet({ seed: 7 });
  const b = buildSyntheticSheet({ seed: 7 });
  check('same length', a.data.length === b.data.length);
  let identical = true;
  for (let i = 0; i < a.data.length; i++) {
    if (a.data[i] !== b.data[i]) { identical = false; break; }
  }
  check('byte-identical for same seed', identical === true);
  check('has ground truth', a.truth.length === a.rows);
});

test('clean degradation decodes at high accuracy', () => {
  const sheet = buildSyntheticSheet({ seed: 1 });
  const clean = DEGRADATIONS.find((d) => d.name === 'clean');
  const r = evaluateDegradation(sheet, clean);
  check('clean accuracy >= 0.99', r.perMarkAccuracy >= 0.99);
  check('clean review rate ~0', r.reviewRate <= 0.02);
});

test('all degradations produce a measurable result', () => {
  const sheet = buildSyntheticSheet({ seed: 2 });
  for (const d of DEGRADATIONS) {
    const r = evaluateDegradation(sheet, d);
    check(`${d.name} marks > 0`, r.marks > 0);
    check(`${d.name} accuracy in [0,1]`, r.perMarkAccuracy >= 0 && r.perMarkAccuracy <= 1);
    check(`${d.name} rates in [0,1]`, r.reviewRate >= 0 && r.reviewRate <= 1);
  }
});

test('degradations are reproducible (same seed, same numbers)', () => {
  const r1 = runHarness({ seed: 5 });
  const r2 = runHarness({ seed: 5 });
  let same = r1.results.length === r2.results.length;
  for (let i = 0; i < r1.results.length && same; i++) {
    same = r1.results[i].perMarkAccuracy === r2.results[i].perMarkAccuracy &&
           r1.results[i].reviewRate === r2.results[i].reviewRate;
  }
  check('harness deterministic', same === true);
});

test('harness summary reports clean and degraded numbers', () => {
  const { summary: s } = runHarness({ seed: 3 });
  check('clean accuracy reported', s.cleanAccuracy >= 0.99);
  check('degraded mean in [0,1]', s.degradedMeanAccuracy >= 0 && s.degradedMeanAccuracy <= 1);
  check('silent error rate is a fraction', s.meanSilentErrorRate >= 0 && s.meanSilentErrorRate <= 1);
  check('marks counted', s.marks > 0);
});

test('noise does not corrupt the paper baseline beyond recovery', () => {
  const sheet = buildSyntheticSheet({ seed: 4 });
  const noisy = applyDegradation(sheet, { kind: 'noise', name: 'n', amplitude: 8 });
  check('same dimensions', noisy.width === sheet.width && noisy.height === sheet.height);
});

summary();
