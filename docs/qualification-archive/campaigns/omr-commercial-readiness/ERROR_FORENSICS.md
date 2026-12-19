# Error Forensics — Stress False-Filled Decisions

**Evidence class:** `SYNTHETIC_TEST`  
**Campaign:** `OMR-COMMERCIAL-READINESS-PS`  
**Archive reviewed:** 36 completed batches; report snapshot was 35 batches (3,204 false-filled).

## 1. Count reconciliation

| Measure | Value |
|---|---:|
| 35-batch false-filled events (the owner's 3,204) | 3,204 |
| 36-batch false-filled events | 3,454 |
| Unique fixture hashes among false-filled sheets | 47 |
| Unique base-sheet IDs | 2 (`SHEET-0046`, `SHEET-0050`) |
| False-filled bubble positions at threshold-216 | 250 (200 in 0046 + 50 in 0050) |
| Threshold-208 false-filled positions | 8–12 per affected fixture |
| 35-batch composition | 12 × threshold-216 × 250 = 3,000; plus 204 threshold-208 |
| 36-batch composition | 13 × threshold-216 × 250 = 3,250; plus 204 threshold-208 |

The 3,204 are **evaluation events across 35 distinct generated fixtures**, not 3,204 distinct base-sheet bubble positions. The same two weak base-sheet identities were regenerated with different seeds and hashes. At threshold-216 every empty bubble in those two sheets was false-filled: 250 unique positions repeated across 13 fixtures. At threshold-208 only 8–12 positions per fixture were false-filled.

## 2. Per-bubble reproduction

A disposable forensics batch (`forensics/run-002`, seed offset 9,000,000) was run with `threshold-216` forced for stress. It reproduced the failure exactly:

- `SHEET-0046`: 200 false-filled / 250 bubbles; partial mark + shadow + brightness 0.92 + noise 14; bubbleScale 0.85.
- `SHEET-0050`: 50 false-filled / 100 bubbles; double mark + contrast 0.82 + quantize 10 + noise 14; bubbleScale 0.85.

Interior fill for false-filled empty bubbles:

| Sheet | Count | Mean fill | Min | Max |
|---|---:|---:|---:|---:|
| SHEET-0046 | 200 | 0.229 | 0.162 | 0.535 |
| SHEET-0050 | 50 | 0.378 | 0.349 | 0.415 |

Representative bubble positions and measured fill:
- `SHEET-0046` Q1:B fill 0.53; Q1:C 0.49; Q1:D 0.46; Q1:E 0.44; Q2:A 0.30.
- `SHEET-0050` Q1:C fill 0.40; Q1:D 0.36; Q2:B 0.40; Q2:D 0.35; Q3:B 0.37.
- 101 of the 200 `SHEET-0046` failures have fill 0.15–0.20; 60 are 0.20–0.25.
- 42 of the 50 `SHEET-0050` failures have fill 0.35–0.40.

The selected bubble centers and sampling coordinates were captured; the interior fill values are real measurements, not a threshold-only inference. The current outline annulus returned no usable signal in this synthetic reproduction (outline=NULL/0), so outline-leakage is **not yet demonstrated** and requires calibration before being claimed.

## 3. Controlled candidate comparison

The same forensics batch was re-run with one principal variable at a time:

| Forced candidate | False-filled | False-empty | Review | Accuracy | Precision | Recall |
|---|---:|---:|---:|---:|---:|---:|
| threshold-216 | 250 | 0 | 9 | 77.96% | 0.479 | 1.000 |
| threshold-208 | 10 | 0 | 30 | 96.60% | 0.958 | 1.000 |
| threshold-200 | 0 | 1 | 1 | 99.83% | 1.000 | 0.991 |

- Threshold-216 is unsafe: all empty bubbles under the two stress conditions become automatic filled decisions.
- Threshold-208 removes 240 of the 250 automatic failures but creates 30 review decisions; it still leaves 10 automatic false-filled.
- Threshold-200 removes false-filled but creates a **false-empty** on an erased/light-outline/blur/gamma sheet. This is exactly the prohibited trade.
- No tested threshold achieves zero false-filled and zero false-empty; 208 is safer than 216 but not commercially acceptable without review routing.

## 4. Why the 100% candidate is not generalization

`threshold-216` reports 100% validation/tuning because the selection partitions do not contain the combined shadow/brightness/noise or contrast/quantize/noise stress combinations. Validation/tuning are also regenerated within each batch and the holdout is selected per batch. The 100% result therefore measures the easy/clean partition, not the stress distribution. No frozen-candidate global holdout has been run.

## 5. Causal findings

1. The dominant error is **interior fill inflation under shadow/brightness/noise**, not coordinate failure: the false-filled bubbles have measured interior fill 0.15–0.53, with centers inside the expected bubble.
2. Threshold-216 treats shadow-darkened empty interiors as marks. Threshold-208 reduces this but does not separate the hardest cases.
3. Double marks under contrast/quantize produce a second, tighter false-filled cluster at fill 0.35–0.42.
4. The current fill-only feature cannot separate “shadowed empty” from “genuine light/erased mark” at a single threshold.
5. The 3,204 total is repeated evaluation of two small weak conditions, not 3,204 independent causes.

## 6. Required next experiments

- Interior-to-ring contrast and local background estimation with calibrated outline sampling.
- Shadow normalization and illumination correction before fill sampling.
- Adaptive thresholding / multiple independent features (interior mean, ring mean, variance, edge density).
- Confidence-based review routing instead of a single automatic threshold.
- Frozen-candidate global holdout on source-sheet identities never used for selection.
- Persist per-bubble diagnostics for every future stress run.

## 7. Campaign time finding

The 36-batch campaign recorded 50.12 minutes of active batch execution across 303.6 minutes from first batch start to last batch end. It did not achieve six hours of verified active research; a long idle gap occurred between batches 34 and 35. The supervisor is stopped at the hard limit, checkpoint `nextBatch=37`. Do not claim the active-duration objective was met.
