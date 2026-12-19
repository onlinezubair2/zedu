# ZEDU-OMR-CRP-01 — Phase 1 Runner Hardening Specification

**Status:** design only; not implemented, not authorized for production or campaign execution.

## 1. Design goals
A future runner must prove that a campaign is executing, that each batch is durable, that recovery is idempotent, and that terminal states are unambiguous. The simplest design consistent with PowerShell 7 + Node is preferred.

## 2. Single-instance protection
- Immutable `campaignId` (GUID + created UTC) stored in `campaign.json`.
- One OS-level exclusive lock file opened with `FileShare.None` for the entire supervisor lifetime; PID and process start token are advisory metadata, not the lock itself.
- Lock acquisition fails closed if held by a live process; stale lock recovery requires (a) PID absent, and (b) a stale-lock record with operator/automatic recovery reason.
- A Windows Job Object owns supervisor, worker and Node children; closing the job terminates the whole tree.
- Orphan detection: supervisor validates that any existing worker/runner PID belongs to the same campaign ID and parent chain before adopting or killing it.
- Safe release on normal terminal state; abnormal release leaves a recoverable `interrupted` record.

## 3. Durable execution and checkpoint
- Batch attempt directory: `batches/batch-####/attempt-<n>/`; completed output is moved/registered only after validation.
- Each batch has an `attemptId`, input config hash, seed, source revision, runner version and start/end UTC.
- Write outputs first, then a completion manifest containing report hash, leaderboard hash, ground-truth hash and sheet count.
- Advance checkpoint only after the manifest validates and is flushed.
- Checkpoint format: schema version, campaign ID, generation number, previous generation hash, next batch, completed batch IDs, terminal state and reason.
- Atomic write: temp file → flush/fsync → atomic replace; keep previous generation and a checksum sidecar.
- Corrupt/invalid checkpoint fails closed with explicit `CHECKPOINT_CORRUPT`; do not silently recreate at batch 1.
- Completed batch cannot be duplicated; a replayed attempt is idempotent and must detect the existing valid manifest.
- An incomplete attempt is never counted complete; it is marked `interrupted` and recovered or explicitly discarded.
- Supervisor and worker must write a single authoritative campaign state, with worker reports reconciled against the manifest.

## 4. Supervision and heartbeat
- Supervisor heartbeat every 5 seconds with monotonic sequence, campaign ID, phase, current batch/attempt, worker PID/start token, last durable event and last progress timestamp.
- Worker heartbeat every 5 seconds with current phase (`starting`, `generating`, `recognizing`, `writing`, `validating`), runner PID and progress counters.
- Supervisor independently detects: supervisor loop stalled (external watchdog), worker heartbeat stale, worker process gone, runner process gone, checkpoint not advancing.
- Heartbeat “alive” is not enough: a healthy state requires recent progress or an explicitly declared wait.
- Terminal heartbeat must include `terminalState` and `reason`, and must not be written as `active`/`complete` without process death and output verification.
- Use local structured JSONL logs; no external telemetry service.

## 5. State model
Required distinct states:
- `NOT_STARTED`
- `STARTING`
- `WAITING_FOR_BATCH`
- `BATCH_RUNNING`
- `BATCH_COMPLETE`
- `PAUSED`
- `INTERRUPTED`
- `RECOVERING`
- `FAILED`
- `TARGET_REACHED`
- `HARD_LIMIT_REACHED`
- `QUEUE_EXHAUSTED`
- `CAMPAIGN_COMPLETE`

Every transition records trigger, previous/new state, responsible process, durable update, heartbeat update, checkpoint update and exit-code implication. `complete` must not be overloaded.

## 6. Exit codes and Task Scheduler
- `0` only for a verified terminal success (`CAMPAIGN_COMPLETE` or an explicitly successful bounded run).
- Nonzero for fatal, incomplete, hard-limit, interrupted-unrecovered, checkpoint-corrupt and output-integrity failures.
- Task-level restart must not mask a fatal campaign; a fatal result remains visible in the final task result and a terminal report.
- Task trigger: at logon plus a periodic watchdog (e.g., every 5–10 minutes) with a robust single-instance lock; no duplicate campaign.
- `IgnoreNew` remains as a secondary guard, not the sole concurrency control.
- Execution limit must exceed the runner hard limit plus cleanup margin; the runner must checkpoint and report before the OS limit.

## 7. Recovery semantics
- Supervisor termination: a new invocation acquires the stale lock, finds the last durable checkpoint, verifies outputs, marks the interrupted attempt, and resumes the next incomplete batch.
- Worker termination: supervisor detects process exit/stale heartbeat, kills the tree, records the attempt, retries with a new attempt ID.
- Output persisted before checkpoint: manifest scan recovers the batch without rerunning recognition.
- Checkpoint write interruption: previous generation remains valid; recovery chooses the last valid generation and records the abandoned temp file.
- Corrupted checkpoint: fail closed with explicit diagnostics; no automatic campaign reset.
- Windows restart/sign-out: resume from durable state; if target elapsed, record `TARGET_REACHED` or `INTERRUPTED`, not immediate `complete`.
- Duplicate task invocation: second invocation exits with `ALREADY_RUNNING` and does not touch state.
- Restart exhaustion: explicit `FAILED` terminal record, nonzero exit, human-readable report.

## 8. Timing semantics
- Target: 8 hours wall-clock from first batch start or approved campaign start; hard maximum 10 hours total.
- Minimum active: 6 hours measured only from valid runner start→end intervals.
- Supervisor, worker, runner, recovery and idle intervals are recorded separately.
- If active target is not met at hard maximum, terminal state is `HARD_LIMIT_REACHED` with unfinished queue evidence; never report success.
- No artificial batches to fill time; scheduler must justify each experiment from uncovered dimensions/failures.

## 9. Required evidence per run
`campaign.json`, `checkpoint.<generation>.json`, `heartbeat.json`, `worker-state.json`, structured supervisor/worker logs, per-attempt manifests, resource usage, active/idle accounting, and terminal report with reason code.
