# OMR-DEEP-4H — Morning Report

**Evidence class:** `synthetic_test`  
**Status:** RUNNING / PARTIAL  
**Start:** 2026-12-15T20:36:35.944Z  
**Last updated:** 2026-12-15T20:46:29.450Z  
**Actual active duration:** 8.30 minutes  
**Four hours achieved:** no — actual duration recorded  
**Batches completed:** 7  
**Generated sheets:** 420  
**Production decision:** CAMPAIGN RUNNING — NOT FINAL

## Global candidate leaderboard (validation + tuning)

| Candidate | Validation accuracy | Tuning accuracy | Review | False-filled | False-empty |
|---|---:|---:|---:|---:|---:|
| threshold-216 | 100.00% | 100.00% | 0 | 0 | 0 |
| threshold-208 | 100.00% | 99.97% | 0 | 0 | 0 |
| threshold-200 | 100.00% | 99.92% | 0 | 0 | 0 |
| bands-006-010-176 | 100.00% | 98.25% | 0 | 0 | 0 |
| threshold-176 | 100.00% | 98.25% | 0 | 0 | 0 |
| baseline-t128 | 95.59% | 96.49% | 0 | 0 | 525 |
| bands-006-010 | 95.59% | 96.49% | 0 | 0 | 525 |
| bands-005-009 | 95.59% | 96.49% | 0 | 0 | 525 |
| local25-t128 | 89.61% | 94.31% | 396 | 840 | 0 |
| local20-t128 | 89.34% | 94.31% | 429 | 840 | 0 |
| local20-bands-006-010 | 88.24% | 94.31% | 361 | 1039 | 0 |
| local20-t160 | 41.48% | 45.11% | 17 | 6947 | 0 |

## Per-batch holdout aggregate

- Sheets: 84
- Bubbles: 11550
- Accuracy: 99.16%
- False-filled: 0
- False-empty: 97
- Review: 0
- Perfect sheets: 80

## Known weakness

- Erased-mark + shadow remains the principal unresolved synthetic case; see `ERROR_FORENSICS.md`.
- Global holdout is directional until a forced-candidate holdout run is performed.
- Geometric registration and invalid/corrupt-input handling are not covered by this synthetic bubble-sampling campaign.

## Evidence

- `batches/` — per-batch fixtures, ground truth, results, diagnostics
- `campaign/checkpoint.json` — resumable state
- `campaign/CAMPAIGN_RESOURCE_USAGE.csv` — resource samples
- `logs/supervisor.log` — supervisor log
- `ERROR_FORENSICS.md` — failed-case analysis
- `FINAL_VALIDATION.md` — final validation note
