# OMR Commercial Readiness — Morning Report

**Evidence class:** `synthetic_test`  
**Status:** STOPPED / TARGET REACHED  
**Start:** 2026-12-15T21:15:57.0785424Z  
**Last updated:** 2026-12-16T17:06:25.8545301Z  
**Wall duration:** 1190.47 minutes  
**Active batch time:** 55.93 minutes  
**Idle/unaccounted time:** 1135 minutes  
**Campaign status:** complete  
**Batches completed:** 40  
**Generated sheets:** 2400  
**Recognition evaluations:** 7360  
**Production decision:** NOT READY — IMPORTANT UNRESOLVED WEAKNESSES

## Global candidate leaderboard (validation + tuning)

| Candidate | Validation | Tuning | Review | False-filled | False-empty |
|---|---:|---:|---:|---:|---:|
| threshold-216 | 100.00% | 100.00% | 0 | 0 | 0 |
| threshold-208 | 100.00% | 99.98% | 0 | 0 | 0 |
| threshold-200 | 100.00% | 99.92% | 0 | 0 | 0 |
| bands-006-010-176 | 100.00% | 98.25% | 0 | 0 | 0 |
| threshold-176 | 100.00% | 98.25% | 0 | 0 | 0 |
| bands-005-009 | 95.59% | 96.49% | 0 | 0 | 3000 |
| bands-006-010 | 95.59% | 96.49% | 0 | 0 | 3000 |
| baseline-t128 | 95.59% | 96.49% | 1 | 0 | 3000 |
| local25-t128 | 89.64% | 94.29% | 2242 | 4800 | 0 |
| local20-t128 | 89.32% | 94.29% | 2459 | 4800 | 0 |
| local20-bands-006-010 | 88.24% | 94.29% | 1958 | 6042 | 0 |
| local20-t160 | 41.42% | 45.07% | 90 | 39745 | 0 |

## Per-batch holdout aggregate (directional)

- Sheets: 480
- Bubbles: 66000
- Accuracy: 99.09%
- False-filled: 0
- False-empty: 603
- Review: 
0

## Per-batch stress aggregate

- Sheets: 320
- Bubbles: 47000
- Accuracy: 89.75%
- False-filled: 3963
- False-empty: 0
- Review: 
853

## Known limitations

- Synthetic only; physical camera/printer/paper validation remains required.
- Global holdout is directional until a frozen-candidate global holdout is run.
- Geometry/registration, browser import, review UI and exports remain separate blocked queues.
- No production threshold or algorithm was promoted.

## Evidence

- `campaign/checkpoint.json`, `campaign/heartbeat.json`, `campaign/supervisor-state.json`, `campaign/worker-state.json`
- `batches/` and `logs/`
- `PERSISTENCE_ACCEPTANCE.md`, `AUTONOMY_ARCHITECTURE.md`
