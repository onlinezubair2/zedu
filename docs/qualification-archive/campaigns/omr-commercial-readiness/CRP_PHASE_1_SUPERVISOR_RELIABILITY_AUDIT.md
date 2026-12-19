# ZEDU-OMR-CRP-01 — Phase 1 Supervisor Reliability Audit

**Scope:** inspected `SUPERVISOR.ps1`, `WORKER.ps1`, `RESEARCH_SCHEDULER.ps1`, `REPORT.ps1`, `COMMON.ps1`, campaign state and live Task Scheduler configuration. No file was changed.

## 1. Live task configuration

| Setting | Actual |
|---|---|
| Task | `ZEDU-OMR-Commercial-Readiness-Supervisor` |
| State | `Ready` |
| Last result | `0` |
| Trigger | At logon for `PERN\muhammadzubair.iuic` |
| Action | `pwsh.exe -NoProfile -ExecutionPolicy Bypass -File "...\SUPERVISOR.ps1" -Root "...\omr-commercial-readiness" -Minutes 480 -HardMaxMinutes 600` |
| Working directory | campaign root |
| Multiple instances | `IgnoreNew` |
| Restart | 3 attempts, 1-minute interval |
| Execution limit | 10 hours |
| Battery stop | disabled |
| Next run | N/A (AtLogOn only) |
| Task Scheduler Operational log | **disabled**; no task history |

## 2. Actual state machine

Implemented status values are: `initializing`, `active`, `waiting-for-batch`, `recovering`, `fatal`, `complete`.

| Transition | Trigger | Durable state | Heartbeat | Checkpoint | Problem |
|---|---|---|---|---|---|
| initializing → waiting-for-batch | supervisor loop starts | state JSON | written | unchanged | no explicit `NOT_STARTED`/`STARTING` history |
| waiting-for-batch → active | task dispatched, worker launched | worker PID/batch stored | written | unchanged | no batch-attempt ID |
| active → waiting-for-batch | checkpoint advances | state JSON | written | worker wrote checkpoint | success is inferred from `nextBatch > batch`, not output integrity |
| active → recovering | worker/nonzero/stale | state JSON | written | unchanged | retry count is supervisor-local |
| recovering → active | retry | state JSON | written | unchanged | same batch directory is reused |
| any → fatal | 3 worker attempts exhausted | state JSON | written | unchanged | supervisor exits with code 0; task cannot see failure |
| loop end → complete | target/hard/queue | state JSON | terminal | unchanged | `complete` conflates target, hard limit, queue exhaustion and normal stop |

Missing/ambiguous states: not-started, batch-complete, paused, interrupted, target-reached, hard-limit-reached, and a distinct failed state. There is no durable reason code for terminal `complete`.

## 3. Process lifecycle and concurrency risks

1. **No Windows Job Object.** The supervisor launches the worker with `Start-Process`; the worker launches Node similarly. If the supervisor dies, the worker/Node can survive. A task restart can then create a second campaign process.
2. **PID-file single-instance check is advisory.** It reads `supervisor.pid` and checks a command line. A stale PID, PID reuse, or a supervisor that exits while a child remains is not an OS lock.
3. **`IgnoreNew` protects only while Task Scheduler considers the task running.** It does not prevent a new invocation after the supervisor exits with an orphan worker or after a partial shutdown.
4. **Supervisor exits 0 on fatal.** The final block writes `fatal` but does not `exit 1`; Task Scheduler LastTaskResult becomes 0, so task-level restart-on-failure cannot be relied upon.
5. **Target/hard-limit semantics are weak.** `Minutes 480` and `HardMaxMinutes 600` are wall-clock from the stored start; the hard limit equals the Task Scheduler 10-hour limit. A hard-limit or target stop both become `complete` and can be mistaken for success.
6. **Task trigger provides no periodic recovery.** AtLogOn only starts at logon; a missed/stalled run is not retried by a timer.
7. **No supervisor self-watchdog.** Heartbeat is written by the supervisor itself; if it is suspended or dead, nothing independent detects the missing progress.

## 4. Heartbeat and observability

- Supervisor heartbeat is written during loops at ~3-second cadence; worker heartbeat text every 5 seconds.
- Fields: PIDs, batch, experiment, last checkpoint, last recognition, restart counters.
- It does **not** include a monotonic sequence, phase, progress percentage, last durable output, or supervisor liveness token.
- A terminal `complete` heartbeat remains on disk with a dead PID. It can be misread as healthy unless the process and task are independently checked.
- There is no independent supervisor/worker agreement check; the supervisor only checks worker-heartbeat age while it is itself running.
- There is no watchdog for a supervisor suspension. The 4-hour gap produced no alert.

## 5. Checkpoint and recovery

`COMMON.ps1` uses a temp file plus `Move-Item -Force`; this is atomic at the rename level but has no `fsync`, backup, checksum, or generation number. `WORKER.ps1`:

- Writes the runner report first, then updates the checkpoint.
- Appends a batch only if its batch number is absent.
- Sets `nextBatch = max(existing, batch + 1)`.
- Does not hash or fully validate the batch report/output before treating it as complete.
- If checkpoint JSON is unreadable, `Read-JsonFile` returns null and the worker can initialize a new checkpoint with the current batch; the supervisor can default to batch 1. This is not fail-closed and can cause apparent re-execution or history reset.
- A valid existing `report.json` is recovered without rerunning; that is good idempotence for the output, but it trusts the report.
- No batch-attempt ID is stored; retries reuse `batch-####`.

Four aborted directories exist: two empty batch-1 attempts, one partial batch-5, one partial batch-8. None has `results/report.json`; none is counted in the checkpoint. Valid batch 1, 5 and 8 directories exist separately. They are partial/retry artefacts, not duplicate completed batches; they remain untouched.

## 6. Recovery and exit-code findings

- Stale worker heartbeat is killed with a process tree, then retried up to three times.
- A supervisor suspension is not detectable by its own code.
- A supervisor restart while another supervisor is suspended can race on the same state and batch directory.
- A task-level restart is not proven to occur on failure because the process exits 0 on fatal.
- A target-reached exit and a fatal exit are both `complete`/0 at the task layer; the task result is not a campaign outcome.
- A completed batch is identified by checkpoint `nextBatch`, not by a verified output manifest.

## 7. Required corrections before any future campaign
- Introduce a durable campaign identity and OS-level exclusive lock with stale-lock recovery.
- Use a Job Object or equivalent process-tree ownership; kill orphans on supervisor exit.
- Separate target-reached, hard-limit, queue-exhausted, interrupted and failed terminal states.
- Propagate nonzero exit codes for fatal/incomplete states.
- Validate report/output hashes before checkpoint advancement and keep an append-only attempt record.
- Add a supervisor watchdog/heartbeat sequence and independent stale-progress detection.
- Add a periodic Task Scheduler trigger or independent watchdog only with a single-instance lock.
- Account active time from worker/runner start/end, not wall-clock target alone.

## 8. Audit conclusion
The supervisor is a useful prototype but **not a dependable campaign supervisor**. It can preserve batches under normal exit, but it cannot prove continuous execution, cannot detect its own suspension, can leave orphan children, conflates terminal outcomes, and reports fatal completion as task success.
