// tests/fixture-factory/harness-run.js
// CLI: run the P3.5 robustness harness and print per-degradation numbers.
// Usage: node tests/fixture-factory/harness-run.js [--seed=N] [--json]
import { runHarness } from './robustness-harness.js';

const args = process.argv.slice(2);
const seedArg = args.find((a) => a.startsWith('--seed='));
const seed = seedArg ? parseInt(seedArg.split('=')[1], 10) : 20261202;
const asJson = args.includes('--json');

const { results, summary } = runHarness({ seed });

if (asJson) {
  console.log(JSON.stringify({ seed, results, summary }, null, 2));
} else {
  console.log(`Robustness harness (seed ${seed})`);
  console.log('degradation'.padEnd(20), 'accuracy', 'review', 'silentErr');
  for (const r of results) {
    console.log(
      r.degradation.padEnd(20),
      `${(r.perMarkAccuracy * 100).toFixed(1)}%`.padStart(8),
      `${(r.reviewRate * 100).toFixed(1)}%`.padStart(7),
      `${(r.silentErrorRate * 100).toFixed(2)}%`.padStart(9),
    );
  }
  console.log('---');
  console.log(`clean accuracy:          ${(summary.cleanAccuracy * 100).toFixed(2)}%`);
  console.log(`degraded mean accuracy:  ${(summary.degradedMeanAccuracy * 100).toFixed(2)}%`);
  console.log(`degraded mean review:    ${(summary.meantReviewRate * 100).toFixed(2)}%`);
  console.log(`degraded mean silent:    ${(summary.meanSilentErrorRate * 100).toFixed(3)}%`);
  console.log(`marks:                   ${summary.marks}`);
}
