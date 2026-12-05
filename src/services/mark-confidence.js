// src/services/mark-confidence.js
// Mark reading with confidence bands and routing (P2.6). The heart of the
// build: read every bubble's inner fill ratio, band it, compute confidence,
// and route every ambiguous mark to human review. No ambiguous mark is ever
// silently resolved (D-022).
//
// Convention: pure functions only. No MARK_RATIO metric in any decision path.

// Band thresholds (initial values, calibrate per Appendix A).
export const EMPTY_MAX = 0.09; // fill <= 0.09 -> empty
export const MARKED_MIN = 0.14; // fill >= 0.14 -> marked
export const BAND_WIDTH = MARKED_MIN - EMPTY_MAX; // 0.05
export const AUTO_ACCEPT_FILL_MAX = 0.052; // empty auto-accept requires fill <= this
export const FAINT_GREY_RATIO = 0.93; // inner mean grey must be >= this * paper baseline
export const MARGIN_MIN = 0.05; // best-vs-second gap below this -> review (single-select)

// Confidence tiers (D-022).
export const TIER_AUTO = 0.92;
export const TIER_REVIEW = 0.70;

// CCIMBGI grey reference (P3.2): a banded-marked bubble's inner mean grey must
// be at or below this fraction of the sheet's paper baseline. Initial 0.75,
// calibrate on the fixture set and synthetic shadows (Appendix A).
export const CCIMBGI_GREY_RATIO = 0.75;

// Enumerated review reasons (plan/06 §6.6). Stored on every review item.
export const REVIEW_REASONS = {
  AMBIGUOUS_MARGIN: 'ambiguous-margin',
  BAND_REVIEW: 'band-review',
  FAINT_OR_UNREAD: 'faint-or-unread',
  DIFFUSE_OR_SMUDGE: 'diffuse-or-smudge',
  DEGENERATE_THRESHOLD: 'degenerate-threshold',
  NON_PLANAR_SUSPECT: 'non-planar-suspect',
  SET_UNKNOWN: 'set-unknown',
  DIGIT_AMBIGUOUS: 'digit-ambiguous',
  DIGIT_GAP: 'digit-gap',
  UNATTEMPTED_RATE_OUTLIER: 'unattempted-rate-outlier',
  NEAR_BLANK_SHEET: 'near-blank-sheet',
  ROLL_FORMAT_MISMATCH: 'roll-format-mismatch',
  MODEL_UNAVAILABLE_OFFLINE: 'model-unavailable-offline',
};

// Mark states.
export const STATES = {
  EMPTY: 'empty',
  MARKED: 'marked',
  REVIEW: 'review',
  UNATTEMPTED: 'unattempted',
};

/**
 * Confidence for a decided mark: distance from the nearer band edge, scaled.
 * marked: (fill - MARKED_MIN) / BAND_WIDTH ; empty: (EMPTY_MAX - fill) / BAND_WIDTH
 * confidence = 0.70 + 0.29 * min(d, 1)
 * @param {number} fill - inner fill ratio
 * @param {'marked'|'empty'} decision
 * @returns {number} confidence in [0.70, 0.99], or 0 if undecidable
 */
export function computeMarkConfidence(fill, decision) {
  let d;
  if (decision === 'marked') {
    d = (fill - MARKED_MIN) / BAND_WIDTH;
  } else if (decision === 'empty') {
    d = (EMPTY_MAX - fill) / BAND_WIDTH;
  } else {
    return 0;
  }
  if (d < 0) return 0;
  // confidence = 0.70 + 0.29 * min(d, 1)  (D-022)
  return round6(0.70 + 0.29 * Math.min(d, 1));
}

function round6(v) {
  return Math.round(v * 1e6) / 1e6;
}

export function tierFor(confidence) {
  if (confidence >= TIER_AUTO) return 'auto';
  if (confidence >= TIER_REVIEW) return 'review';
  return 'manual';
}

/**
 * Band a single bubble by its inner fill ratio.
 * @param {number} fill - inner fill ratio (0..1)
 * @returns {{ decision: 'empty'|'marked'|'review', confidence: number, tier: string, reason: string|null }}
 */
export function bandBubble(fill) {
  if (fill <= EMPTY_MAX) {
    const confidence = computeMarkConfidence(fill, 'empty');
    return {
      decision: 'empty',
      confidence,
      tier: tierFor(confidence),
      reason: null,
    };
  }
  if (fill >= MARKED_MIN) {
    const confidence = computeMarkConfidence(fill, 'marked');
    return {
      decision: 'marked',
      confidence,
      tier: tierFor(confidence),
      reason: null,
    };
  }
  // Inside the review band: no confidence, straight to the queue.
  return {
    decision: 'review',
    confidence: 0,
    tier: 'manual',
    reason: REVIEW_REASONS.BAND_REVIEW,
  };
}

/**
 * Route a whole question's options given their fill ratios.
 * @param {Object} q - { questionId, selectionMode, options: [{option, fill, innerGreyRatio?}] }
 * @param {{paperBaseline?: number}} [ctx]
 * @returns {{ questionId, selection: string[], state: string, review: null|{reason}, options: [...] }}
 */
export function routeQuestion(q, ctx = {}) {
  const selectionMode = q.selectionMode === 'multi' ? 'multi' : 'single';
  const options = (q.options || []).map((o) => {
    const banded = bandBubble(o.fill ?? 0);
    return { ...o, ...banded };
  });

  // Faint-empty check (D-022): an option that would auto-accept as empty
  // (fill at/below AUTO_ACCEPT_FILL_MAX) but whose inner grey failed the paper
  // baseline check is suspicious (faint pencil below the binary threshold).
  // This runs BEFORE the unattempted floor, because a faint mark is exactly the
  // all-low case the floor would otherwise swallow as "unattempted".
  const baseline = ctx.paperBaseline;
  for (const o of options) {
    if (o.decision === 'empty' && (o.fill ?? 0) <= AUTO_ACCEPT_FILL_MAX) {
      if (typeof o.innerGreyRatio === 'number' && typeof baseline === 'number') {
        const greyLevel = o.innerGreyRatio * baseline;
        if (greyLevel < FAINT_GREY_RATIO * baseline) {
          return finale(q, options, [], STATES.REVIEW, { reason: REVIEW_REASONS.FAINT_OR_UNREAD }, selectionMode);
        }
      }
    }
  }

  // Best and second-best by fill.
  const sorted = [...options].sort((a, b) => (b.fill ?? 0) - (a.fill ?? 0));
  const best = sorted[0];

  // Unattempted floor (D-022): if the best option is <= EMPTY_MAX, the whole
  // question is unattempted — never review, never a margin decision.
  const bestFill = best ? best.fill ?? 0 : 0;
  if (bestFill <= EMPTY_MAX) {
    return finale(q, options, [], STATES.UNATTEMPTED, null, selectionMode);
  }

  if (selectionMode === 'multi') {
    // Each option decided independently. Review only if an option is in the
    // review band (band-review already on that option).
    const selection = options.filter((o) => o.decision === 'marked').map((o) => o.option);
    const anyReview = options.some((o) => o.decision === 'review');
    if (anyReview) {
      const flagged = options.find((o) => o.decision === 'review');
      return finale(q, options, selection, STATES.REVIEW, { reason: flagged.reason || REVIEW_REASONS.BAND_REVIEW }, selectionMode);
    }
    return finale(q, options, selection, selection.length ? STATES.MARKED : STATES.UNATTEMPTED, null, selectionMode);
  }

  // Single-select: decide on the best option; margin rule applies.
  if (best.decision === 'review') {
    return finale(q, options, [], STATES.REVIEW, { reason: REVIEW_REASONS.BAND_REVIEW }, selectionMode);
  }
  // Multiple options above EMPTY_MAX within MARGIN_MIN of the best -> review.
  const contenders = options.filter((o) => (o.fill ?? 0) >= EMPTY_MAX);
  if (contenders.length > 1) {
    const secondFill = contenders
      .filter((o) => o !== best)
      .reduce((m, o) => Math.max(m, o.fill ?? 0), 0);
    if (bestFill - secondFill < MARGIN_MIN) {
      return finale(q, options, [], STATES.REVIEW, { reason: REVIEW_REASONS.AMBIGUOUS_MARGIN }, selectionMode);
    }
  }

  if (best.decision === 'marked') {
    return finale(q, options, [best.option], STATES.MARKED, null, selectionMode);
  }
  // best is empty but above EMPTY_MAX cannot happen (bandBubble -> empty only <= EMPTY_MAX).
  return finale(q, options, [], STATES.UNATTEMPTED, null, selectionMode);
}

function finale(q, options, selection, state, review, selectionMode) {
  return {
    questionId: q.questionId,
    selectionMode,
    selection,
    state,
    reason: review ? review.reason : null,
    options: options.map((o) => ({
      option: o.option,
      fill: o.fill ?? 0,
      decision: o.decision,
      confidence: o.confidence,
      tier: o.tier,
    })),
  };
}

/**
 * Decide a numeric digit column from its option fills (D-026). Exactly one
 * marked selects the digit; zero or two-or-more route to review.
 * @param {string} columnId
 * @param {Array<{value: string, fill: number}>} bubbles
 * @returns {{ value: string|null, state: string, reason: string|null }}
 */
export function readDigitColumn(columnId, bubbles) {
  const marked = bubbles.filter((b) => (b.fill ?? 0) >= MARKED_MIN);
  const inBand = bubbles.some((b) => { const f = b.fill ?? 0; return f > EMPTY_MAX && f < MARKED_MIN; });
  if (inBand) return { value: null, state: STATES.REVIEW, reason: REVIEW_REASONS.BAND_REVIEW, columnId };
  if (marked.length === 1) return { value: marked[0].value, state: STATES.MARKED, reason: null, columnId };
  if (marked.length === 0) return { value: null, state: STATES.EMPTY, reason: null, columnId };
  return { value: null, state: STATES.REVIEW, reason: REVIEW_REASONS.DIGIT_AMBIGUOUS, columnId };
}

/**
 * Read a numeric block from its per-column digit reads (D-026): leading blank
 * columns ignored, interior blank between filled columns -> digit-gap, all
 * blank -> unattempted.
 * @param {Array<{value: string|null, state: string, reason: string|null, columnId: string}>} columns
 * @returns {{ text: string|null, state: string, reason: string|null }}
 */
export function assembleNumeric(columns) {
  let firstFilled = -1;
  let lastFilled = -1;
  for (let i = 0; i < columns.length; i++) {
    if (columns[i].value !== null) {
      if (firstFilled === -1) firstFilled = i;
      lastFilled = i;
    }
    if (columns[i].state === STATES.REVIEW) {
      return { text: null, state: STATES.REVIEW, reason: columns[i].reason || REVIEW_REASONS.BAND_REVIEW };
    }
  }
  if (firstFilled === -1) return { text: null, state: STATES.UNATTEMPTED, reason: null };

  let text = '';
  for (let i = firstFilled; i <= lastFilled; i++) {
    if (columns[i].value === null) {
      return { text: null, state: STATES.REVIEW, reason: REVIEW_REASONS.DIGIT_GAP };
    }
    text += columns[i].value;
  }
  return { text, state: STATES.MARKED, reason: null };
}

/**
 * Read the set-code zone (D-026): exactly one of A-D selects the set; none or
 * two-or-more routes the sheet to review with `set-unknown`.
 * @param {Array<{value: string, fill: number}>} bubbles - A,B,C,D fills
 * @returns {{ set: string|null, state: string, reason: string|null }}
 */
export function readSetCode(bubbles) {
  const marked = bubbles.filter((b) => (b.fill ?? 0) >= MARKED_MIN);
  if (marked.length === 1) return { set: marked[0].value, state: STATES.MARKED, reason: null };
  return { set: null, state: STATES.REVIEW, reason: REVIEW_REASONS.SET_UNKNOWN };
}

/**
 * Sheet-level anomaly flags (D-022): unattempted-rate outlier (>=10 sheets in
 * batch, > 3 MAD above median) and near-blank sheet.
 * @param {number} unattemptedShare - 0..1 portion of questions unattempted
 * @param {number[]} batchUnattemptedShares - other sheets' shares (may be [])
 * @param {number} inkDarkShare - dark share of answer-zone pixels (0..1)
 * @param {{nearBlankFloor?: number}} [opts]
 * @returns {{ reasons: string[] }}
 */
export function sheetAnomalies(unattemptedShare, batchUnattemptedShares, inkDarkShare, opts = {}) {
  const reasons = [];
  const nearBlankFloor = opts.nearBlankFloor ?? 0.005;
  if (inkDarkShare < nearBlankFloor) reasons.push(REVIEW_REASONS.NEAR_BLANK_SHEET);

  const others = batchUnattemptedShares ?? [];
  if (others.length >= 10) {
    const sorted = [...others].sort((a, b) => a - b);
    const median = medianOf(sorted);
    const deviations = sorted.map((v) => Math.abs(v - median)).sort((a, b) => a - b);
    const mad = medianOf(deviations);
    if (mad > 0 && unattemptedShare > median + 3 * mad) {
      reasons.push(REVIEW_REASONS.UNATTEMPTED_RATE_OUTLIER);
    }
  }
  return { reasons };
}

function medianOf(sorted) {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * CCIMBGI dual binary-grayscale cross-check (P3.2). Confirms that a bubble the
 * binary pass banded as MARKED is real ink, not threshold noise, by testing the
 * same inner region in greyscale against the sheet's paper baseline.
 *
 * @param {Object} bubble
 * @param {'marked'|'empty'} bubble.decision - decision from the binary pass
 * @param {number} bubble.innerGrey - mean grey of the inner region (0..255)
 * @param {number} paperBaseline - sheet paper baseline grey (0..255)
 * @param {{greyRatio?:number}} [opts]
 * @returns {{ confirmed:boolean, reason:string|null, greyRatio:number }}
 */
export function crossCheckMark(bubble, paperBaseline, opts = {}) {
  const greyRatio = opts.greyRatio ?? CCIMBGI_GREY_RATIO;
  const baseline = paperBaseline || 255;
  const ratio = typeof bubble.innerGrey === 'number' ? bubble.innerGrey / baseline : 1;

  // Only the marked side needs the cross-check; empties use the faint-empty
  // check already in routeQuestion.
  if (bubble.decision !== 'marked') {
    return { confirmed: true, reason: null, greyRatio: ratio };
  }
  // Binary said marked; greyscale must agree the region is genuinely dark.
  if (ratio <= greyRatio) {
    return { confirmed: true, reason: null, greyRatio: ratio };
  }
  // Binary-pass but greyscale-fail: never silently rejected -> review.
  return { confirmed: false, reason: REVIEW_REASONS.DIFFUSE_OR_SMUDGE, greyRatio: ratio };
}

export default {
  EMPTY_MAX,
  MARKED_MIN,
  BAND_WIDTH,
  AUTO_ACCEPT_FILL_MAX,
  FAINT_GREY_RATIO,
  MARGIN_MIN,
  TIER_AUTO,
  TIER_REVIEW,
  CCIMBGI_GREY_RATIO,
  REVIEW_REASONS,
  STATES,
  computeMarkConfidence,
  tierFor,
  bandBubble,
  routeQuestion,
  readDigitColumn,
  assembleNumeric,
  readSetCode,
  sheetAnomalies,
  crossCheckMark,
};
