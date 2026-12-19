# Persistence Acceptance

**Result: PASS** (Task Scheduler execution; recovery test included).

## A. Stop and diagnosis of the prior Node campaign
- The prior Node supervisor PID `22516` was still alive at `2026-12-15T21:03:41Z`; heartbeat showed worker PID `7580`, batch 7, 6 completed.
- At `2026-12-15T21:04:21Z` it was still alive with batch 8 and 7 completed batches.
- The owner-facing report was last updated at `21:01:15Z` after batch 5 because the Node report was written per batch, not per heartbeat. This stale report is not evidence that execution stopped.
- The Node campaign was stopped manually at `2026-12-15T21:04:22Z` to replace the non-scheduled supervisor. Evidence was preserved in `archive/node-campaign-2026-12-15T205258Z/`.

## B. Task Scheduler persistence
- Acceptance task: `ZEDU-OMR-Persistence-Acceptance`, state `Ready`, last result `0`.
- Launch: `2026-12-15T21:07:52Z` from Task Scheduler.
- Supervisor PID `19812`; parent PID `952` (Task Scheduler), not the implementation shell.
- Worker PID `18140`; disposable acceptance workload only, under `acceptance/`.
- Multiple tool calls / launching sessions returned while the task continued.

## C. Deliberate crash and recovery
- Worker `18140` was deliberately killed at approximately `21:08:11Z`.
- Supervisor detected the exit, recorded reason `worker-exit--1`, restarted the same batch as PID `7104` at `21:08:14Z`.
- Batch 1 checkpoint was not advanced by the killed worker; the restarted worker completed it at `21:08:34Z`.
- `acceptance/campaign/acceptance-worker-runs.log` shows two START records for batch 1 and one COMPLETE record: no completed experiment was duplicated or lost.
- Batches 2 and 3 completed at `21:10:26Z` and `21:10:48Z`.
- Final checkpoint: `nextBatch=4`, 3 completed batches; `workerRestarts=1`; `failedBatches=0`; no fatal state.

## D. Bug found during acceptance and fixed
- The scheduler's `Complete` path tried to add `completedAt` to a JSON `PSCustomObject` without the property, so task completion did not persist and the supervisor looped.
- Fixed with `Add-Member`; `ACC-001` was then marked completed and batches 2/3 proceeded.
- This was an implementation bug, not an execution-environment termination. It is recorded here rather than hidden.

## E. Research launch after acceptance
- Task: `ZEDU-OMR-Commercial-Readiness-Supervisor`.
- Started `2026-12-15T21:15:56Z`; parent PID `952` (Task Scheduler).
- The supervisor was restarted once to apply report-per-batch generation; it recovered the checkpoint and continued.
- Current independent check: supervisor PID `15292`, worker PID `12452`, current batch `8`, experiment `CR-B0008-stress`, status `active`; Task Scheduler parent PID `952`.
- Supervisor heartbeat `21:25:50Z`; worker heartbeat fresh; resource CSV includes RTX 3060 telemetry.
- Checkpoint: 7 completed batches, `nextBatch=8`, 420 generated sheets, 1,288 recognition evaluations, last successful recognition `21:25:22Z`.
- Reports updated by the supervisor after each batch; batch 7 completed `21:25:24Z`, batch 8 launched `21:25:25Z`.
- The supervisor was restarted twice to apply report/resource instrumentation; both times it recovered the checkpoint and continued without rerunning completed batches.
- No worker restarts or failed batches in the current research run.

## F. State distinctions
Observed: `active`, `recovering`, `waiting-for-batch`, `complete`. Implemented: `queue-exhausted`, `fatal`. The acceptance test did not intentionally trigger a fatal or queue-exhausted terminal state.

## Conclusion
The campaign is no longer dependent on the implementation AI conversation. Task Scheduler owns the supervisor, the supervisor owns the worker, the worker owns the runner, and recovery from a killed worker was independently verified.
