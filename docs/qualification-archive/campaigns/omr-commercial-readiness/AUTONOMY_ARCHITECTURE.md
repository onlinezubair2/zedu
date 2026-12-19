# Autonomy Architecture

## Goal
The implementation-AI session must not own campaign lifetime. The campaign is owned by Windows Task Scheduler and runs under the existing user account.

## Components
- `SUPERVISOR.ps1` — persistent supervisor. Launches one worker at a time, monitors the worker heartbeat and process, restarts failures, recovers the last checkpoint, enforces target/hard limits and writes supervisor state.
- `WORKER.ps1` — executes one experiment. Actual research batches invoke the existing Node OMR campaign runner; acceptance batches use a disposable 20-second workload in `acceptance/`.
- `RESEARCH_SCHEDULER.ps1` — persistent backlog. Priorities are bubble false-filled/stress first, then erased/shadow, geometry, import, browser workflow, review, scoring, integrity, exports and regression. It generates a new justified seed block when pending tasks run out; blocked dimensions are recorded rather than mislabelled as covered.
- `REPORT.ps1` — atomic report/leaderboard generation from checkpoint and batch results.
- `COMMON.ps1` — atomic JSON/text writes, process records, heartbeat age, process-tree termination.
- `INSTALL_TASK.ps1` — registers the Task Scheduler task.

## Persistence
- Tasks: `ZEDU-OMR-Commercial-Readiness-Supervisor` (research) and `ZEDU-OMR-Persistence-Acceptance` (disposable acceptance).
- Principal: current interactive user, `RunLevel Limited`, no administrator requirement, no service install.
- Settings: `MultipleInstances IgnoreNew`, restart 3 times at 1-minute intervals, 10-hour execution limit, start on batteries allowed.
- Task Scheduler starts the supervisor; the supervisor starts the worker. The launching shell can exit.

## State and liveness
- `campaign/checkpoint.json` — next batch, completed batches, last checkpoint, last successful recognition.
- `campaign/heartbeat.json` — supervisor heartbeat, PIDs, parent PID, start times, state, current batch/experiment.
- `campaign/worker-state.json` — worker lifecycle and runner PID.
- `campaign/worker-heartbeat.txt` — independent worker liveness timestamp; stale for more than 90 seconds is a failure.
- `campaign/supervisor-state.json` — restart reasons, worker restarts, failed batches, fatal state.
- Atomic writes are used for checkpoints, heartbeats and reports.

## State machine
`initializing` -> `waiting-for-batch` -> `active` -> `waiting-for-batch`; failures produce `recovering`; bounded retries exhausted produce `fatal`; target/hard limit or exhausted meaningful queue produces `complete` or `queue-exhausted`. An empty queue triggers scheduler generation; it does not silently terminate.

## Failure handling
- Worker exit without checkpoint advance: record exit code/reason, kill the worker process tree, retry the same batch, maximum three attempts.
- Stale worker heartbeat: kill the process tree, record `stale-heartbeat`, retry.
- Orphan Node runner: process-tree termination is used; workers also terminate their runner in `finally`.
- Existing valid batch report: recovered without rerunning the batch.
- Repeated crash: bounded fatal stop, not an infinite loop.
- Supervisor restart: reads checkpoint and resumes the next batch.

## Isolation and non-goals
- The old Node campaign is archived at `archive/node-campaign-2026-12-15T205258Z/`.
- No production threshold/algorithm promotion, no commit, no push, no evidence deletion.
- Synthetic evidence is not physical validation. Geometry, browser import, review UI, exports and physical validation remain separate queues and are not claimed by periodic self-tests.
