// src/services/audit-sample.js
// Seeded sampling of auto-accepted marks for the audit tab (D-022, P2.6/P2.7).
// A small random sample of auto-accepted marks is recorded at scan time and
// shown for confirmation; corrections feed the auto-accept correction rate.
//
// Convention: deterministic given a seed so the sample is reproducible.

// Default sample rate (calibrate per Appendix A; initial 2 percent).
export const AUDIT_SAMPLE_RATE = 0.02;

/**
 * Deterministic PRNG (mulberry32). Same seed -> same sequence everywhere.
 * @param {number} seed - 32-bit integer
 * @returns {() => number} generator returning [0,1)
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Mark a per-question reads array with `auditSample: true` on a seeded random
 * sample of auto-accepted marks. Auto-accepted = a decided option whose tier is
 * 'auto' (confidence >= 0.92). We sample whole questions (one read entry each)
 * so a crop can be shown per sampled mark.
 *
 * @param {Array<{questionId:any, option:string, state?:string, confidence?:number, tier?:string}>} reads
 * @param {{seed:number, rate?:number}} opts
 * @returns {{ reads: Array, sampled: Array }}
 */
export function markAuditSample(reads, opts) {
  const seed = opts && Number.isFinite(opts.seed) ? opts.seed : 1;
  const rate = opts && Number.isFinite(opts.rate) ? opts.rate : AUDIT_SAMPLE_RATE;
  const rand = mulberry32(seed);

  const out = (reads || []).map((r) => ({ ...r }));
  const sampled = [];

  // Walk eligible (auto-accepted) marks; include each with probability `rate`.
  // A draw is consumed for every eligible mark, so the sequence depends only on
  // the seed and the input order.
  for (const r of out) {
    const isEligible = r && (r.tier === 'auto' || (typeof r.confidence === 'number' && r.confidence >= 0.92));
    if (!isEligible) continue;
    const roll = rand();
    if (roll < rate) {
      r.auditSample = true;
      sampled.push({ questionId: r.questionId, option: r.option, confidence: r.confidence });
    }
  }

  return { reads: out, sampled };
}

/**
 * Compute the auto-accept correction rate from audit outcomes.
 * @param {Array<{corrected:boolean}>} outcomes - one per sampled mark
 * @returns {{ sampled:number, corrected:number, rate:number }}
 */
export function correctionRate(outcomes) {
  const list = outcomes || [];
  const corrected = list.filter((o) => o && o.corrected).length;
  return {
    sampled: list.length,
    corrected,
    rate: list.length ? corrected / list.length : 0,
  };
}

export default { AUDIT_SAMPLE_RATE, mulberry32, markAuditSample, correctionRate };
