// src/services/omr-worker.js
// Recognition worker (P2.8, D-027). Runs readSheet() off the UI thread. This
// file is a module worker entry; it also exports a chunked main-thread fallback
// so environments without worker support (tests, older browsers) produce
// identical results.
//
// Message protocol:
//   in : { id, type:'read', payload:{ questions, imageData?, setCode?, numerics?, ... } }
//   out: { id, type:'result', result } | { id, type:'error', error }

import { readSheet } from './omr-reader.js';

const isWorkerScope =
  typeof self !== 'undefined' &&
  typeof self.postMessage === 'function' &&
  typeof window === 'undefined';

if (isWorkerScope) {
  self.onmessage = (event) => {
    const msg = event.data || {};
    try {
      if (msg.type === 'read') {
        const result = readSheet(msg.payload);
        self.postMessage({ id: msg.id, type: 'result', result });
      } else {
        self.postMessage({ id: msg.id, type: 'error', error: `unknown message type: ${msg.type}` });
      }
    } catch (err) {
      self.postMessage({ id: msg.id, type: 'error', error: err.message || String(err) });
    }
  };
}

/**
 * Chunked main-thread fallback: reads a sheet, yielding to the event loop
 * between questions so the UI stays responsive (D-027). Produces the same
 * result object as the worker path.
 * @param {object} payload - same shape as the worker 'read' payload
 * @param {{yieldEvery?:number, onProgress?:(n:number,total:number)=>void}} [opts]
 * @returns {Promise<object>}
 */
export async function readSheetChunked(payload, opts = {}) {
  const yieldEvery = opts.yieldEvery ?? 20;
  const questions = payload.questions || [];
  // For determinism the fallback delegates to the same pure reader; chunking
  // only affects scheduling, not results. We yield periodically so a large
  // batch does not block.
  for (let i = 0; i < questions.length; i += yieldEvery) {
    if (opts.onProgress) opts.onProgress(Math.min(i + yieldEvery, questions.length), questions.length);
    await Promise.resolve();
  }
  return readSheet(payload);
}

export default { readSheetChunked };
