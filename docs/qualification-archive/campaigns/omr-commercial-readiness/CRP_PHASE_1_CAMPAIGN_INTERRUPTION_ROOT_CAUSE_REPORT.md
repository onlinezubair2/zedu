# ZEDU-OMR-CRP-01 — Phase 1 Campaign Interruption Root-Cause Report

**Status:** COMPLETE — INTERRUPTION CAUSE UNVERIFIED; RUNNER RISKS CHARACTERIZED  
**Mode:** read-only inspection  
**Campaign:** 36 valid batches; `nextBatch=37`; no active supervisor/worker/runner

## 1. Evidence timeline (local time; UTC offsets not assumed)

| Time | Event | Evidence |
|---|---|---|
| 2026-12-15 21:11:47 | First batch start | `batch-0001/results/report.json` |
| 2026-12-15 21:15:57 | Checkpoint campaign start recorded; batch 1 completed | `campaign/checkpoint.json` |
| 2026-12-15 22:04:11 | Supervisor launches batch 34 worker | `logs/supervisor.log` |
| 2026-12-15 22:04:12 | Worker 34 starts; runner 34 starts | `logs/worker.log` |
| 2026-12-15 22:05:35 | Batch 34 report end | `batch-0034/results/report.json` |
| 2026-12-15 22:05:37 | Runner 34 completes; worker checkpoint batch 34 | `logs/worker.log`; `checkpoint.json` |
| 22:05:37 → 02:12:10 | **No supervisor log entry for 4:06:42** | `logs/supervisor.log` |
| 2026-12-16 02:12:10 | Supervisor logs `worker success batch=34` | `logs/supervisor.log` |
| 2026-12-16 02:12:13 | Supervisor launches batch 35 | `logs/supervisor.log` |
| 2026-12-16 02:13:53 | Batch 35 completes | checkpoint; worker log |
| 2026-12-16 02:13:57 | Supervisor launches batch 36 | logs |
| 2026-12-16 02:15:28 | Batch 36 completes; checkpoint 36 | checkpoint; worker state |
| 2026-12-16 02:40:36 | Windows session unlock (`Kernel-Power` 566) | System event log |
| 2026-12-16 03:05:38 | Windows enters sleep (`Kernel-Power` 42), resumes 03:05:40 | System event log |
| 2026-12-16 02:15:28 → 06:53:34 | No batch 37; no supervisor log | logs/checkpoint |
| 2026-12-16 06:53:34 | Recovery invocation starts and immediately reaches `complete`; PID 10792 | `logs/supervisor.log`; heartbeat |

## 2. Exact boundary facts

- Last confirmed progress before the main gap: batch 34 runner complete and checkpoint batch 34 at **22:05:37**.
- First confirmed supervisor event after the gap: **02:12:10** `worker success batch=34`.
- Gap: **246.70 minutes (04:06:42)**.
- Worker 34 had already exited successfully (exit 0); the supervisor, not the runner, stopped progressing.
- Batch 35 worker parent was PID **15292**, the same supervisor PID seen before the gap. This supports process survival with execution suspension; it does **not** support supervisor termination during the gap.
- A second no-progress interval exists after batch 36: **02:15:28 → 06:53:34**. No batch 37 was launched. The target 8h ended at 05:15:56; the 06:53 invocation found the target elapsed and exited `complete`.
- Current task LastTaskResult is **0**. The supplied historical `0xC000013A` cannot be traced because `Microsoft-Windows-TaskScheduler/Operational` is disabled.

## 3. Cause assessment

### Confirmed
- The supervisor process did not produce progress events for 246.7 minutes after a successful worker/checkpoint completion.
- The supervisor process was not replaced: batch 35's worker parent was the same PID 15292.
- The Node runner and worker 34 completed successfully; this was not a runner crash.
- The checkpoint had already advanced to batch 34 before the gap.
- There is no evidence of an intentional 4-hour wait in `SUPERVISOR.ps1`; its waits are 3 seconds and worker monitoring loops.
- Task Scheduler operational history is unavailable; the exact `0xC000013A` event cannot be reconstructed.

### Strongly supported
- The supervisor was **not being scheduled/executing** during the gap, rather than waiting on a dead worker. The worker had already completed; a live supervisor loop would have advanced within seconds.
- An OS/session-level suspension or session/standby interruption is the strongest available explanation. It is consistent with the missing supervisor log, the same surviving supervisor PID, and the 02:40 session-unlock event.
- The gap is not explained by the supervisor's 3-second polling or worker heartbeat logic.

### Plausible
- Modern Standby/sleep/session suspension from around 22:05 until activity resumed by 02:12. The exact sleep transition at 22:05 is absent from the System log; the first explicit power evidence is the 02:40 SessionUnlock and the 03:05 sleep/resume pair.
- The later 02:15–06:53 no-progress interval may be a second suspension or task termination; the task-level result is unavailable.

### Not supported
- Node runner termination: runner 34 completed with exit 0 and checkpoint advanced.
- Worker crash: worker 34 completed; checkpoint advanced.
- Checkpoint write failure: batch 34 timestamp is present.
- Intentional supervisor `Start-Sleep`: no 4-hour sleep exists in the implementation.
- Simple supervisor process death: batch 35 worker parent is the same supervisor PID 15292.

### Unverifiable
- The precise OS state (Modern Standby, sleep, session lock, or process freeze) during 22:05–02:12.
- The cause of the historical `0xC000013A`.
- The reason no batch 37 was dispatched between 02:15 and 06:53.
- Whether the 02:40 SessionUnlock corresponds to the initial suspension or a later session event.

## 4. Root-cause conclusion

**The interruption cause remains UNVERIFIED.** The direct evidence establishes that the supervisor stopped making progress for 246.7 minutes after a successful batch, while the supervisor PID survived and the worker/runner had completed. The strongest supported explanation is OS/session-level suspension or a comparable execution pause, not an OMR runner failure, worker failure, checkpoint failure, or explicit code wait. The supplied `0xC000013A` is not independently traceable in the current logs.

## 5. Missing instrumentation required for a definitive answer
- Task Scheduler Operational log enabled and retained.
- Supervisor status heartbeat with monotonic sequence and long-gap detection.
- OS sleep/resume/session-lock events correlated to campaign timestamps.
- Task Scheduler task start/stop/restart history.
- Parent/child process creation and exit records for supervisor, worker and Node.
- A persistent "last progress" event even while no worker is running.

## 6. Confidence

| Conclusion | Confidence |
|---|---|
| Supervisor stopped progressing for 4:06:42 | High |
| Worker/runner did not fail | High |
| Supervisor process survived and was not replaced | High |
| OS/session suspension is the strongest explanation | Moderate |
| Exact OS mechanism or `0xC000013A` cause | Unverified |
