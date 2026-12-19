# ZEDU-OMR-CRP-01 — Phase 1 Failure-Injection Test Matrix

**Status:** specification only; no failure was injected and no campaign was started. All tests must use a disposable campaign root, never the historical `omr-commercial-readiness` evidence.

| # | Scenario | Injected failure | Expected state / checkpoint | Expected heartbeat / exit | Recovery and preserved evidence |
|---:|---|---|---|---|---|
| 1 | Normal completion | none | `CAMPAIGN_COMPLETE`; all approved batches durable | terminal complete; exit 0 | manifest and final report; no rerun |
| 2 | Worker termination during batch | kill worker process tree | `RECOVERING`; batch not advanced | stale/worker-exit; supervisor alive | new attempt; prior attempt preserved |
| 3 | Supervisor termination during batch | kill supervisor tree | `INTERRUPTED`; durable checkpoint unchanged | heartbeat stops; task result observable | restart acquires lock, verifies outputs, resumes |
| 4 | Output persisted before checkpoint | kill after manifest/report write, before checkpoint | batch recovered as durable; checkpoint advances once | recovery heartbeat; exit 0 | output hash proves no rerun |
| 5 | Termination during checkpoint write | kill mid temp write | previous generation remains; `RECOVERING` | no false success | orphan temp preserved, prior generation used |
| 6 | Stale worker heartbeat | freeze worker | supervisor kills tree after threshold | `RECOVERING`; stale reason | attempt marked; retry |
| 7 | Orphan worker | kill supervisor, leave worker | new supervisor detects orphan by campaign ID/parent | `RECOVERING`/adopt-or-kill | no duplicate; tree ownership test |
| 8 | Duplicate scheduled invocation | start second task | second exits `ALREADY_RUNNING`; state untouched | no heartbeat overwrite | lock evidence |
| 9 | Scheduler restart after unexpected exit | kill supervisor, trigger task | resumes at checkpoint | new PID; recovery reason | task history and logs |
| 10 | Scheduler restart exhaustion | fail recovery repeatedly | `FAILED`; nonzero exit | terminal fatal heartbeat | bounded attempts; no infinite loop |
| 11 | Windows restart simulation | reboot/simulated reboot | `INTERRUPTED` then resume | new supervisor start | checkpoint/generation reconciliation |
| 12 | Corrupted checkpoint | corrupt JSON/checksum | `FAILED/CHECKPOINT_CORRUPT`; no reset | nonzero exit | corrupt file preserved |
| 13 | Missing batch output | remove report/manifest | batch not complete; recovery/rerun attempt | `RECOVERING` | missing-output record |
| 14 | Partially written output | truncate report/fixture | validation fails; attempt rejected | `RECOVERING` | partial attempt preserved |
| 15 | Incorrect worker exit code | force nonzero after success | do not advance unless manifest validates; record discrepancy | `RECOVERING` | exit-code vs manifest evidence |
| 16 | Supervisor exits before active target | normal stop early | `INTERRUPTED`/`TARGET_NOT_MET`; nonzero | terminal reason | unfinished queue evidence |
| 17 | Active-time target reached | controlled timed run | `TARGET_REACHED`; checkpoint current | terminal success only if policy says so | active-time calculation |
| 18 | Hard maximum reached | controlled timed run | `HARD_LIMIT_REACHED`; unfinished queue recorded | nonzero/defined | no success claim |
| 19 | Campaign already complete | trigger again | `ALREADY_COMPLETE`; no new work | no heartbeat overwrite | idempotence evidence |
| 20 | Recover previously interrupted campaign | terminate then resume | completed batches preserved; only incomplete attempt retried | recovery heartbeat | full attempt/manifest lineage |

## Prohibited
Do not execute these tests on the historical campaign. Do not delete/move historical aborted or valid batches. Do not launch Node recognition for these tests until a separate implementation authorization exists.
