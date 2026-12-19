# ZEDU-OMR-CRP-01 — Phase 0 Evidence Integrity Report

## Scope
Read-only inspection of the live repository and the completed 36-batch synthetic campaign. New Phase 0 reports were written; no historical campaign artefact was edited, moved, deleted, regenerated or overwritten.

## Integrity actions
- Verified repository HEAD and origin both `e586b7d6d2ecee6b8442969e3d53fbab9b21212f`.
- Verified supplied baseline `d7a5ebff1bd004b2481164375dcff4b3953c75d9` is an ancestor of HEAD.
- Verified no tracked source/configuration diff in the working tree.
- Inventoried all batch, aborted-batch, forensics, archive, acceptance, campaign and log directories.
- Computed SHA-256 for the principal reports, checkpoint, heartbeat, supervisor state, worker state and research backlog.
- Confirmed 36 valid batches and 4 aborted batch directories.
- Confirmed 3,204 false-filled events at batch 35 and 3,454 at batch 36 from batch-level `stress-best.json`.
- Confirmed the 04:06:42 gap between batch 34 end and batch 35 start.
- Confirmed no active supervisor, worker or Node runner.

## Integrity concerns
1. **No Task Scheduler operational history.** `Microsoft-Windows-TaskScheduler/Operational` is disabled. The historical `0xC000013A` result cannot be independently traced from Task Scheduler event records.
2. **No power/sleep event was found** in the relevant window; the 4-hour gap cause remains unverified.
3. **Report idle accounting is inconsistent.** `idleMinutes=249` uses last checkpoint rather than last batch end; batch-derived idle is 253.48 minutes. This is a metric/reporting defect, not a recognition result.
4. **Terminal heartbeat can look like a live heartbeat.** `heartbeat.json` contains `status=complete` and a dead supervisor PID; consumers must check the supervisor process and task state.
5. **Duplicate base-sheet identities are a real evidence risk.** 47 unique fixture hashes collapse to two base-sheet IDs. Future experiments must partition by base-sheet identity, not by hash or seed.
6. **Per-bubble stress diagnostics are incomplete.** Only disposable forensics runs persisted them; the main 36 batches did not. The 3,204 count is event-level, not an independent-bubble census.
7. **Historical report hashes were captured after prior live reporting.** They are the Phase 0 baseline; no pre-Phase-0 hash manifest exists for those reports.

## Evidence classification
- Historical reports/checkpoint/batches: `HISTORICAL_EVIDENCE`
- Source and task configuration inspection: `SOURCE_INSPECTION`
- Forensics runs 001–003: `DISPOSABLE_FORENSIC_EXPERIMENT`
- No development, validation, holdout, rehearsal or formal-campaign result was produced in Phase 0.

## Exit-gate result
**PASS WITH UNVERIFIED ITEMS.** No historical evidence was modified. The missing Task Scheduler/power history and the idle-time reporting defect are carried into Phase 1.
