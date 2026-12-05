// src/services/batch-scan.js already holds the session model; this module adds
// the runner that drives a batch through the recognition path. It selects the
// module worker where available and falls back to the chunked main-thread path,
// guaranteeing identical results on both (D-027, P2.8 verification).

import { readSheet } from './omr-reader.js';
import { readSheetChunked } from './omr-worker.js';
import {
  createSession,
  addSheet,
  recordRead,
  recordFailure,
  summarize,
  FAILURE_REASONS,
} from './batch-scan.js';

/**
 * Run one intake through recognition, catching failures as named reasons.
 * @param {{id:string, payload:object, validate?:{ok:boolean,reason?:string}}} intake
 * @param {{useWorker?:boolean}} [opts]
 * @returns {Promise<{ok:boolean, reason?:string, result?:object}>}
 */
export async function runOne(intake, opts = {}) {
  if (intake.validate && !intake.validate.ok) {
    return { ok: false, reason: intake.validate.reason || FAILURE_REASONS.EMPTY_IMAGE };
  }
  try {
    const result = opts.useWorker === false
      ? await readSheetChunked(intake.payload)
      : readSheet(intake.payload);
    return { ok: true, result };
  } catch (err) {
    return { ok: false, reason: FAILURE_REASONS.DECODE_ERROR, error: err.message };
  }
}

/**
 * Run a batch of intakes into a fresh session and return the session + summary.
 * @param {Array<{sheetId:string, payload:object, identity?:string|null, validate?:object}>} intakes
 * @param {{examId?:string, onProgress?:(done:number,total:number)=>void, useWorker?:boolean}} [opts]
 * @returns {Promise<{session:object, summary:object}>}
 */
export async function runBatch(intakes, opts = {}) {
  const session = createSession({ examId: opts.examId });
  for (const intake of intakes) {
    addSheet(session, { sheetId: intake.sheetId, identity: intake.identity ?? null });
  }
  let done = 0;
  for (const intake of intakes) {
    const outcome = await runOne(intake, { useWorker: opts.useWorker });
    if (outcome.ok) {
      recordRead(session, intake.sheetId, outcome.result);
    } else {
      recordFailure(session, intake.sheetId, outcome.reason);
    }
    done++;
    if (opts.onProgress) opts.onProgress(done, intakes.length);
  }
  return { session, summary: summarize(session) };
}

export default { runOne, runBatch };
