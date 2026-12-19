# ZEDU-OMR-CRP-01 — Phase 5 First Candidate Result

**Candidate:** `localbg-t128`  
**Evidence class:** `synthetic_diagnostic`  
**Status:** exploratory result only; not validation, holdout, production-path or commercial readiness.  
**No duration metric is used.**

## 1. Scope
- Isolated workspace: `D:\REA cloned apps\spikes\omr-candidate-workspace`.
- Production source is an immutable read-only reference at `e586b7d6d2ecee6b8442969e3d53fab9b21212f`.
- Existing/disposable synthetic diagnostic generator, not the production QR/ADM path.
- Double-mark/crossed-out cases excluded; `SHEET-0050` is not in the measured stress set.
- No physical data, no frozen global holdout, no campaign, no production change.

## 2. Candidate
`localbg-t128` estimates a per-bubble local background from an annulus outside the bubble, then counts interior pixels below `backgroundMean - max(10, standardDeviation)`. It passes the resulting fill ratios into the existing production `mark-confidence` routing as a read-only reference.

This is an exploratory feature candidate, not a proposal to change production thresholds or bands.

## 3. Results on diagnostic stress set
Two disposable synthetic seed blocks were used. Both are derivatives of the same seven base identities; they are not independent base-sheet diversity.

| Run | Sheets | Bubbles | False-filled | False-empty | Review | Accuracy |
|---|---:|---:|---:|---:|---:|---:|
| baseline-t128, seed block 1 | 7 | 1,075 | 0 | 55 | 0 | 94.88% |
| localbg-t128, seed block 1 | 7 | 1,075 | 0 | 0 | 0 | 100.00% |
| baseline-t128, seed block 2 | 7 | 1,075 | 0 | 55 | 0 | 94.88% |
| localbg-t128, seed block 2 | 7 | 1,075 | 0 | 0 | 0 | 100.00% |

Baseline failures were false-empty only: `SHEET-0048` (5) and `SHEET-0052` (50) in each block. The candidate removed them on the diagnostic set.

## 4. Interpretation
- The candidate improved separation on the tested composite degradations without creating false-filled or review in these diagnostic runs.
- The result is **not** evidence of production-path improvement, independent-base generalization, physical performance or commercial readiness.
- The same two seed blocks exercise the same base identities; a different hash/seed is not a new independent sheet.
- The candidate was not tuned against a frozen holdout. The harness produced internal per-batch holdout files; they are not the Phase 3 frozen global holdout and were not used as final evidence.
- Double-mark and crossed-out cases remain excluded pending academic/owner decisions.

## 5. Required next work
1. Freeze candidate configuration and hash.
2. Evaluate on independent synthetic base identities, not just new seeds.
3. Exercise the production QR→ADM→registration path with a compatible synthetic fixture set.
4. Apply the Phase 4 metric contract with base-sheet-clustered uncertainty.
5. Preserve failed candidates and malformed inputs.
6. Do not create/use a frozen global holdout until authorized.

## 6. Evidence
- Candidate manifest: `candidate-manifest.json`.
- Candidate code: `harness/candidate-runner.mjs` SHA-256 `4B10CC2D936614636B8672E121DCF293972F0BDE8A629C676B084554FEAF2936`.
- Runs: `runs/baseline-t128`, `runs/localbg-t128`, `runs/baseline-t128-seed2`, `runs/localbg-t128-seed2`.
