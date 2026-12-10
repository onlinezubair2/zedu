// src/services/scan-batch.js
// Sequential scan-unit runner for Quick Scan (P2.9 extension). A scan unit is
// one page of one file (an image file = one unit, a PDF page = one unit). Units
// are processed strictly in order, one at a time, so browser memory stays
// bounded and the order is deterministic. A failure in one unit never stops the
// batch; it is recorded and processing continues.
//
// Pure orchestration: no DOM, no PDF library, no scanning. The caller supplies
// the units and an async processUnit(unit) function.

/**
 * Build a human-readable source label for a scan unit.
 * @param {{fileName?:string, pageNumber?:number}} unit
 * @returns {string}
 */
export function scanUnitLabel(unit) {
  const name = unit && unit.fileName ? String(unit.fileName) : '';
  if (unit && Number.isInteger(unit.pageNumber) && unit.pageNumber > 0) {
    return name ? `${name} (Page ${unit.pageNumber})` : `Page ${unit.pageNumber}`;
  }
  return name;
}

/**
 * Run units sequentially. `processUnit` should resolve to:
 *   - { ok: true, value? } on success, or
 *   - { ok: false, reason? } on a handled failure.
 * Thrown errors are caught and recorded as failures too.
 *
 * @param {Array<object>} units
 * @param {(unit:object)=>Promise<{ok?:boolean, reason?:string, value?:any}|any>} processUnit
 * @param {object} [opts]
 * @param {(progress:object)=>void} [opts.onProgress] - called after every unit
 * @returns {Promise<{total:number, processed:number, succeeded:number, failed:number,
 *                    failures:Array<{unit:object, index:number, reason:string}>,
 *                    successes:Array<{unit:object, index:number, result:any}>}>}
 */
export async function runScanUnits(units, processUnit, { onProgress } = {}) {
  const list = Array.isArray(units) ? units : [];
  const total = list.length;
  let processed = 0;
  let succeeded = 0;
  let failed = 0;
  const failures = [];
  const successes = [];

  for (let index = 0; index < list.length; index += 1) {
    const unit = list[index];
    try {
      const out = await processUnit(unit);
      if (out && out.ok === false) {
        failed += 1;
        failures.push({ unit, index, reason: out.reason || 'failed' });
      } else {
        succeeded += 1;
        successes.push({ unit, index, result: out && 'value' in out ? out.value : out });
      }
    } catch (err) {
      failed += 1;
      failures.push({ unit, index, reason: err && err.message ? err.message : String(err) });
    } finally {
      processed += 1;
      if (typeof onProgress === 'function') {
        onProgress({ total, processed, succeeded, failed, unit, index });
      }
    }
  }

  return { total, processed, succeeded, failed, failures, successes };
}

export default { scanUnitLabel, runScanUnits };
