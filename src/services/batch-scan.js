// src/services/batch-scan.js
// Batch scan session model (P2.8): many sheets in one session, grouped by QR
// identity, with per-sheet progress and a summary of read counts, review
// counts, and failures with named reasons. Pure data model; the UI and the
// worker feed it results.
//
// Convention: pure functions; no DOM, no direct IndexedDB.

export const SHEET_STATES = {
  PENDING: 'pending',
  READING: 'reading',
  READ: 'read',
  REVIEW: 'review',
  GRADED: 'graded',
  FAILED: 'failed',
};

export const FAILURE_REASONS = {
  REGISTRATION_FAILED: 'registration-failed',
  QR_UNREADABLE: 'qr-unreadable',
  EMPTY_IMAGE: 'empty-image',
  IMAGE_TOO_SMALL: 'image-too-small',
  FILE_TOO_LARGE: 'file-too-large',
  DECODE_ERROR: 'decode-error',
};

/**
 * Levenshtein edit distance between two strings (iterative, O(m*n) space O(n)).
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function levenshtein(a, b) {
  const m = String(a).length;
  const n = String(b).length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = String(a)[i - 1] === String(b)[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/**
 * Batch-wide TEST ID consensus (spec §3). After every sheet in a batch is
 * decoded but before the first result is graded, TEST IDs are compared across
 * the batch. A TEST ID that is a one-character edit (Levenshtein distance 1)
 * from the batch majority is flagged and corrected to match the majority.
 *
 * The majority is the most common TEST ID. Ties resolve to the lexicographically
 * smallest so the result is deterministic. Empty/undefined IDs are ignored.
 *
 * @param {Array<{sheetId:string, testId?:string|null}>} sheets
 * @returns {{ majority:string|null, size:number, corrections:Array<{sheetId:string, from:string|null, to:string}> }}
 */
export function batchTestIdConsensus(sheets) {
  const tally = new Map();
  for (const sheet of sheets || []) {
    const id = sheet && sheet.testId ? String(sheet.testId) : null;
    if (!id) continue;
    tally.set(id, (tally.get(id) || 0) + 1);
  }
  if (tally.size === 0) return { majority: null, size: 0, corrections: [] };

  let majority = null;
  let best = -1;
  for (const [id, count] of [...tally.entries()].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))) {
    if (count > best) {
      best = count;
      majority = id;
    }
  }

  const corrections = [];
  for (const sheet of sheets || []) {
    const id = sheet && sheet.testId ? String(sheet.testId) : null;
    if (!id || id === majority) continue;
    if (levenshtein(id, majority) === 1) {
      corrections.push({ sheetId: sheet.sheetId, from: id, to: majority });
    }
  }
  return { majority, size: tally.size, corrections };
}

/**
 * Create a batch session.
 * @param {{id?:string, examId?:string, createdAt?:number}} [init]
 * @returns {{ id:string, examId:string|null, createdAt:number, sheets:Array }}
 */
export function createSession(init = {}) {
  return {
    id: init.id || `batch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    examId: init.examId ?? null,
    createdAt: init.createdAt ?? Date.now(),
    sheets: [],
  };
}

/**
 * Add a sheet entry to the session.
 * @param {object} session
 * @param {{sheetId:string, pageIndex?:number, identity?:string|null}} entry
 * @returns {object} the sheet entry
 */
export function addSheet(session, entry) {
  const sheet = {
    sheetId: entry.sheetId,
    pageIndex: entry.pageIndex ?? 0,
    identity: entry.identity ?? null,
    state: SHEET_STATES.PENDING,
    reviewCount: 0,
    failureReason: null,
    reads: [],
    reviewItems: [],
  };
  session.sheets.push(sheet);
  return sheet;
}

/**
 * Record a successful read result for a sheet.
 * @param {object} session
 * @param {string} sheetId
 * @param {{reads:Array, reviewItems:Array, status:string}} result
 */
export function recordRead(session, sheetId, result) {
  const sheet = session.sheets.find((s) => s.sheetId === sheetId);
  if (!sheet) return null;
  sheet.reads = result.reads || [];
  sheet.reviewItems = result.reviewItems || [];
  sheet.reviewCount = sheet.reviewItems.length;
  sheet.state = sheet.reviewCount > 0 ? SHEET_STATES.REVIEW : SHEET_STATES.READ;
  sheet.failureReason = null;
  return sheet;
}

/**
 * Record a failure for a sheet with a named reason.
 * @param {object} session
 * @param {string} sheetId
 * @param {string} reason - one of FAILURE_REASONS
 */
export function recordFailure(session, sheetId, reason) {
  const sheet = session.sheets.find((s) => s.sheetId === sheetId);
  if (!sheet) return null;
  sheet.state = SHEET_STATES.FAILED;
  sheet.failureReason = reason || FAILURE_REASONS.DECODE_ERROR;
  return sheet;
}

/**
 * Group sheets by QR identity (identity groups multi-page sheets). Sheets with
 * no identity stay as single-sheet groups keyed by their own id.
 * @param {object} session
 * @returns {Map<string, Array>}
 */
export function groupByIdentity(session) {
  const groups = new Map();
  for (const sheet of session.sheets) {
    const key = sheet.identity || sheet.sheetId;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(sheet);
  }
  // Order pages within each group by pageIndex.
  for (const pages of groups.values()) {
    pages.sort((a, b) => a.pageIndex - b.pageIndex);
  }
  return groups;
}

/**
 * Build the batch summary: sheets read, review counts, failures with reasons.
 * @param {object} session
 * @returns {{ total:number, read:number, review:number, failed:number, pending:number, reviewCount:number, failures:Array<{sheetId:string, reason:string}> }}
 */
export function summarize(session) {
  const summary = {
    total: session.sheets.length,
    read: 0,
    review: 0,
    failed: 0,
    pending: 0,
    reviewCount: 0,
    failures: [],
  };
  for (const sheet of session.sheets) {
    switch (sheet.state) {
      case SHEET_STATES.READ: summary.read++; break;
      case SHEET_STATES.REVIEW: summary.review++; summary.reviewCount += sheet.reviewCount; break;
      case SHEET_STATES.FAILED: summary.failed++; summary.failures.push({ sheetId: sheet.sheetId, reason: sheet.failureReason }); break;
      default: summary.pending++;
    }
  }
  return summary;
}

export default {
  SHEET_STATES,
  FAILURE_REASONS,
  createSession,
  addSheet,
  recordRead,
  recordFailure,
  groupByIdentity,
  summarize,
  levenshtein,
  batchTestIdConsensus,
};
