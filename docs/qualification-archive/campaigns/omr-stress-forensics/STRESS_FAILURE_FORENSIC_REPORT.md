# OMR Stress Failure Forensic Report

**Campaign:** `OMR-COMMERCIAL-READINESS-PS`  
**Evidence class:** synthetic diagnostic only  
**No production code, threshold, candidate or campaign evidence was modified.**  
**No candidate was promoted.**  
**Campaign decision remains: NOT READY — IMPORTANT UNRESOLVED WEAKNESSES.**

## 1. Scope and reproduction

The completed campaign has 40 stress batches (8 stress sheets each). The original `stress-best.json` files persisted aggregate and per-sheet metrics but not stress `perBubble` records. Per-bubble results were reconstructed in the separate workspace by decoding the preserved PNG fixtures and re-running the same production sampling/routing path with the recorded per-batch candidate threshold.

- Stress evaluations: **320**
- Stress bubbles: **47,000**
- Reproduced failures: **4,816** = **3,963 false-filled + 853 review + 0 false-empty**
- Reproduction matched the stored stress metrics with **0 mismatches** across all 320 sheets.
- Reconstruction is a repeated evaluation of preserved evidence, not a new campaign experiment.

## 2. Source independence

- Stress evaluations: 320
- Unique fixture SHA-256 values: **281**
- Repeated source: `SHEET-0051` is byte-identical in all 40 batches (blank sheet). It produced **0 failures**.
- No derivative transformations of an original sheet are present within the stress set; each stress ID is an independently rendered source, except the repeated `SHEET-0051`.
- Unique source images containing at least one failure: **93**.
- Failure rows are therefore repeated evaluations across independently seeded batches and the identical blank control, not 4,816 independent source bubbles.

## 3. Failure distribution

All 4,816 failures are confined to four stress sheet definitions:

| Sheet | Mark style | Effects | False-filled | Review | Total failures |
|---|---|---|---:|---:|---:|
| `SHEET-0046` | partial | shadow + brightness + noise | 3,213 | 143 | 3,356 |
| `SHEET-0050` | double | contrast + quantize + noise | 750 | 527 | 1,277 |
| `SHEET-0049` | stray | brightness + noise + quantize | 0 | 173 | 173 |
| `SHEET-0048` | erased | blur + gamma + noise | 0 | 10 | 10 |

No failures occurred on `SHEET-0045`, `SHEET-0047`, `SHEET-0051`, or `SHEET-0052`.

### Pipeline stage
- **3,963 false-filled:** all first appear at inner-fill sampling plus the fixed marked band (`fill >= 0.14`).
- **326 review:** bubble band-review routing (`0.09 < fill < 0.14`).
- **527 review:** question-level ambiguous-margin routing.

### Fill evidence
- `SHEET-0046` false-filled: min `0.1407`, median `0.2016`, p90 `0.3435`, max `0.5627`.
- `SHEET-0046` review: median `0.1161`, max `0.1395`.
- `SHEET-0050` false-filled: min `0.3294`, median `0.3751`, max `0.4232`.
- `SHEET-0050` review: median `0.0973`, max `0.1196`.
- `SHEET-0049` review: median `0.0926`, max `0.1043`.
- `SHEET-0048` review: median `0.1161`, max `0.1336`.

## 4. Controlled threshold comparison

Diagnostic sweep on the **281 unique stress sources** (not a tuning/evaluation split; no promotion implied):

| Candidate | False-filled | False-empty | Review |
|---|---:|---:|---:|
| baseline-t128 | 0 | 2,200 | 0 |
| threshold-200 | 0 | 2 | 122 |
| threshold-208 | 386 | 0 | 1,196 |
| threshold-216 | 10,000 | 0 | 462 |
| bands-006-010 @128 | 0 | 2,200 | 0 |
| bands-006-010 @176 | 0 | 4 | 196 |
| local20-t160 | 32,849 | 0 | 1,000 |
| local25-t128 | 9,601 | 0 | 2,588 |

`threshold-216` is catastrophic on the degraded source sheets; `threshold-200` avoids false-filled but introduces a small false-empty/review burden on the erased sheet. No candidate is recommended for production from this post-hoc comparison.

## 5. Clean-control experiment

The original generator was reproduced in the separate workspace. The regenerated original images matched the preserved fixtures pixel-for-pixel.

### `SHEET-0046` (partial; shadow + brightness + noise)

| Variant | t128 | t200 | t208 | t216 |
|---|---:|---:|---:|---:|
| original | 0 FF | 0 FF | 10 FF / 7 review | **200 FF** |
| no effects | 0 | 0 | 0 | 0 |
| shadow only | 0 | 0 | 0 | 0 |
| brightness only | 0 | 0 | 0 | 0 |
| noise only | 0 | 0 | 0 | 0 |
| clean mark + original effects | 0 | 0 | 10 FF / 7 review | **200 FF** |
| clean mark + no effects | 0 | 0 | 0 | 0 |

### `SHEET-0050` (double; contrast + quantize + noise)

| Variant | t128 | t200 | t208 | t216 |
|---|---:|---:|---:|---:|
| original | 0 | 0 | 0 FF / 18 review | **50 FF** |
| no effects | 0 | 0 | 0 | 0 |
| clean mark + original effects | 0 | 0 | 0 FF / 18 review | **50 FF** |
| clean mark + no effects | 0 | 0 | 0 | 0 |

These controls demonstrate that the **degradation combination plus high threshold** is required for the dominant false-filled groups; removing all effects eliminates the failures, and eliminating individual effects one at a time also eliminates them. The double-mark style is not sufficient by itself; the clean-mark control still fails under the original effects at t216.

## 6. Root-cause grouping

### Proven
1. **High-threshold + degraded-sheet interaction** drives the dominant false-filled groups (`SHEET-0046`, `SHEET-0050`). The same preserved image fails at t216, does not fail at t200, and no-effects controls fail zero bubbles.
2. **Partial-mark/shadow/brightness/noise combination** on `SHEET-0046` creates the fill distribution crossing the fixed `0.14` marked band. Individual effects alone are insufficient.
3. **Contrast/quantize/noise interaction** on `SHEET-0050` drives the 750 false-filled and 527 ambiguous-margin outcomes; clean mark style does not remove them.
4. **Fixed absolute fill bands** (`empty <= 0.09`, `marked >= 0.14`) are the pipeline locus for all false-filled outcomes; the sampling measurement is not being normalized against local paper intensity.

### Probable
- `SHEET-0049` `stray` marks raise many empty-bubble fills into `0.09–0.104`, producing 173 band reviews. A clean stray-free control was not run; this is probable but not isolated.
- `SHEET-0048` `erased` marks plus blur/gamma/noise produce 10 band reviews at `0.103–0.134`; the low count is consistent with faint residual ink, but no isolated clean control was run.

### Unresolved
- Exact pairwise effect contributions for `SHEET-0050` (only the all-effects/no-effects contrast was tested).
- Whether inner-grey/local-background normalization would separate the faint/stray cases without regressions.
- Why some independently seeded versions of the same sheet definition fail slightly differently; this is consistent with seed-dependent mark/effect realization but not individually proven.

## 7. Isolated comparison and regressions

The diagnostic threshold comparison shows that a lower threshold reduces false-filled outcomes but shifts errors:
- baseline-t128: 2,200 false-empty, mostly on erased `SHEET-0048`/`SHEET-0052`.
- threshold-200: 0 false-filled, 2 false-empty, 122 review.
- bands at 0.06/0.10 and 128: 0 false-filled but 2,200 false-empty.
- bands at 0.06/0.10 and 176: 0 false-filled, 4 false-empty, 196 review.
- local20 normalization: catastrophic false-filled increase.
- local25: 9,601 false-filled and 2,588 review.

No alternative is safe or promotable from this experiment. This is a diagnostic comparison, not a tuning/evaluation split.

## 8. Residual unexplained failures

The ledger accounts for every stored failure row, but these mechanisms remain unresolved:
- 173 `SHEET-0049` stray-mark band reviews.
- 10 `SHEET-0048` erased-mark band reviews.
- The exact contribution of individual effects in `SHEET-0050`.
- The 143 `SHEET-0046` band reviews are consistent with the same fixed-band boundary but were not individually isolated.

## 9. Recommended next experiment

1. Add **per-bubble stress persistence** to future campaigns; the original campaign's missing stress `perBubble` output forced reconstruction.
2. Run a **source-sheet-separated** controlled experiment with:
   - t200, t208, t216;
   - bands 0.06/0.10 at 176;
   - local-background or inner-grey normalization;
   - clean/no-effect controls for `SHEET-0049` and `SHEET-0048`.
3. Evaluate false-filled, false-empty and review together, with independent source sheets separated from any candidate selection.
4. Do not change production thresholds, promote a candidate, or infer physical reliability from this synthetic forensic work.

## 10. Evidence

Workspace: `D:\REA cloned apps\spikes\omr-stress-forensics\`

- `stress-failure-ledger.jsonl` — every false-filled/review bubble with batch, experiment, source, fixture hash, config, geometry, fill, confidence, threshold, stage.
- `stress-failure-ledger.csv` — tabular form.
- `stress-all-bubbles.jsonl` — all evaluated stress bubbles for reconstruction/audit.
- `stress-forensic-summary.json` — batch-level reproduction and grouping.
- `stress-root-cause-summary.json` — failure grouping and fill statistics.
- `candidate-sweep-all-summary.json` — diagnostic candidate comparison on 281 unique stress sources.
- `clean-control-results.json` and `controls/` — clean-control renderings and metrics.
- `forensic-ledger.mjs`, `analyze-ledger.mjs`, `candidate-sweep*.mjs`, `clean-controls.mjs` — reproducible scripts.

Hashes:
- Failure JSONL: `CF72308B306AA2C98B8B144F347669781A1AF749270A613A9E37AD1BC7D20356`
- Failure CSV: `48665EE86E68E8BB5BE1862C5CF920277BA0A1BC5A59F270B3ABFCAD1B30D4FD`
- Forensic summary: `88B8F0FD82DA15745856E7BE7B890B554EFA268A13727D52DF1F319B7D7D8D1E`
- Root-cause summary: `0EF49FA2D1A03BA32B0D794737B77BC2FB543E1FDFABC536776C314C262E00A0`
- Candidate sweep: `FC255C95B295E2B6AE7AAA1E61057822F9BB3274FBD904AAFFC306F80FC5CCD3`
- Clean controls: `31BBB3929D11CDB1B8B88106301B584C16EC231446DDB579EE153F2A5C5FC559`

## 11. Decision

This milestone is diagnostic only. It does not establish commercial readiness, complete reliability, physical validity, or a production fix. The campaign remains **NOT READY**.
