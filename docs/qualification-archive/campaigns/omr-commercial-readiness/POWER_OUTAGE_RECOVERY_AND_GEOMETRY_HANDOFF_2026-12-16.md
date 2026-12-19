# ZEDU-OMR — Power-Outage Recovery and Geometry Blocker Handoff

**Campaign ID:** `OMR-COMMERCIAL-READINESS-PS`  
**Inspection mode:** read-only; no recovery/resume action taken  
**No Git activity.**

## 1. Campaign recovery status

**INCONCLUSIVE — DATA PRESERVED; DO NOT RESUME WITHOUT OWNER DECISION.**

The campaign evidence is intact and internally almost consistent, but resume safety is not proven because one completion ledger is stale: checkpoint and batch evidence record batch 36 as completed, while `research-backlog.json` still records task 36 as pending.

### Durable state
- Start: `2026-12-15T21:15:57.0785424Z`
- Last durable checkpoint: `2026-12-16T02:15:28.0424252Z`
- Last heartbeat: `2026-12-16T06:53:34.1346475Z` (`status=complete`)
- Last completed batch: **36** (`CR-B0036-stress`)
- `nextBatch`: **37**
- Checkpoint batches: **36**, unique, 1..36; no missing or duplicate batch numbers.
- `workerRestarts=0`; `failedBatches=0`; worker-state batch 36 `completed`, exit code 0.
- Supervisor state: `complete`, `fatal=false`; supervisor PID 10792 is stale and not running.
- Scheduled task: `Ready`; last result `3221225786` (`0xC000013A`), consistent with an external termination of a later task invocation, not a recognition failure.
- No active supervisor/worker/runner process.

### Stop-cause assessment
Windows event log shows a host power-off at `2026-12-16T02:20:12Z` (local 07:20:12), about five minutes after the last checkpoint; boot followed at `2026-12-16T03:17:31Z`. The supervisor was later observed starting at `06:53:34Z` and marking the archived checkpoint complete. There is no terminal fatal state in the campaign.

This is **consistent with an external host power interruption after batch 36 was checkpointed**, followed by a later supervisor invocation. It is not evidence of a recognition/campaign algorithmic failure. The exact attribution of every gap is not proven solely from campaign logs.

### Inconsistency requiring decision
- `checkpoint.json`: batch 36 completed at `2026-12-16T02:15:28.0424252Z`; `nextBatch=37`.
- `batches/batch-0036/results/campaign-state.json`: `completed=true`, end `2026-12-16T02:15:23.225Z`, 60 sheets, 184 recognition runs.
- `research-backlog.json`: task `CR-B0036-stress` is **pending** with no `completedAt`; `updatedAt=2026-12-16T02:13:56.2139908Z`; tasks 37–40 are pending; `exhausted=false`.

**Interpretation:** the checkpoint was advanced and the batch result was written, but the scheduler backlog completion record for task 36 is missing/stale. This is the precise reason resume is not certified safe. Starting the current supervisor would read `status=complete` and exit `ALREADY_COMPLETE`; forcing continuation would require a state change and is outside this authorization.

### Proposed reconciliation — NOT EXECUTED
Owner decision required. If approved, reconcile only the backlog record for task 36 to the already durable batch evidence:
- set task 36 `status=completed`;
- set its completion time from the checkpoint/batch record;
- verify `nextBatch=37` and that tasks 1–36 are completed exactly once;
- preserve the original backlog file as an audit copy before any change.

No repair, reset, new campaign or evidence overwrite was performed.

## 2. Volume and timing

- Completed batches: **36**
- Generated sheets: **2,160** (36 × 60)
- Recognition evaluations: **6,624** (36 × 184)
- Verified active batch computation: **3,004.49 s = 50.07 min**, from the 36 per-batch `campaign-state.json` `durationSeconds` values.
- Wall-clock start → last durable checkpoint: **299.52 min = 4 h 59 m 31 s**
- Wall-clock start → last heartbeat: **577.62 min = 9 h 37 m 37 s**
- Wall-clock start → morning report timestamp: **605.29 min = 10 h 5 m 17 s**
- Idle/unaccounted to last checkpoint: **249.45 min**.
- The 605.29-minute `actualMinutes` in `MORNING_REPORT.json` is elapsed-to-report time, not active computation.

## 3. Evidence preservation and integrity

Verified by SHA-256 against the previously recorded campaign hashes:
- `campaign/checkpoint.json` → `2148FA638C40251B2DB3BDCD82B14555B5BB7948EAD6F8249F44653182949D30`
- `campaign/heartbeat.json` → `681A7EB67FCDD6F6548F1AFF521EEDA4B0E6EF2D2874228D38E8B23D30C882F4`
- `campaign/worker-state.json` → `2656FB3AFA02B65A678441370CEC0D39445205E80CBA82B1198DAC754F8B8512`
- `campaign/supervisor-state.json` → `298CCF2323C44EC67D685E19C648F1390B7840DF14E4ED192A82B8F434C44C8E`

Additional current hashes:
- `campaign/CAMPAIGN_RESOURCE_USAGE.csv` → `F31512B7EBE74B772F00D43A78834A0781C247DE4B0D420549D0608260A58F02`
- `campaign/research-backlog.json` → `E3691B68B98A4DE737715106BDD017D3B5FF46FC40DA49C50A2C178497DD2E16`
- `MORNING_REPORT.json` → `9BB64D86293784A596F18CFBAC10DA7441D41386954D30AF8B8A752EF344AC64`
- `batches/batch-0036/results/campaign-state.json` → `3664360A8D86B078819A49CCF03CB7D187A7AB84A3C79C3793DE837D225D2580`

Findings:
- Batch directories 1–36 exist; batch 36 contains 171 files including campaign state, report, fixtures, ground truth, results and logs.
- Four `_aborted-batch-*` directories exist outside the completed checkpoint; they are preserved and not counted. Two are empty; two contain partial artifacts.
- Resource CSV contains 83 rows (76 active, 6 waiting, 1 complete), from `2026-12-15T21:25:37Z` to `2026-12-16T06:53:35Z`.
- No completed batch is duplicated in the checkpoint. No batch directory 37 exists.
- No files were deleted, renamed, regenerated or overwritten during this inspection.

## 4. Phase 5.12 geometry status

**Unchanged:** `PARTIAL — LOSSY ENCODING VALIDATED; INDEPENDENT ADM GEOMETRY ORACLE UNAVAILABLE.`

Master specification v4 was **not found**:
- Git: only `main` / `origin/main`; no matching history path or commit containing the specification.
- Repository documentation: `DECISIONS.md` and `appendix-a-parameter-reference.md` contain design summaries/constants, not the full coordinate specification.
- `docs/omr-maps/*.map.json`: generated from `buildAdmGeometry` by `scripts/export-adm-maps.mjs`; not independent.
- Campaign archive and project files: no authoritative v4 specification located.

Missing evidence: an authoritative, owner/institution-approved `Zedu_OMR_Bubble_Sheet_Templates_Master_Specification_v4.md` (or signed equivalent) containing full page/marker/QR/answer-grid/identity-grid coordinates and provenance, or a separately authored and reviewed coordinate oracle. No coordinates, residuals or tolerances were invented.

## 5. Actions taken

- Read-only inspection of campaign checkpoint, heartbeat, supervisor/worker state, batches, backlog, resource CSV, logs and scheduled-task state.
- Read-only event-log review for power/shutdown evidence.
- Read-only Git history/branch search for the master specification.
- No resume, no checkpoint change, no backlog repair, no new campaign, no evidence deletion, no production change, no Git commit/push/branch change.

## 6. Remaining blockers and single most important next action

1. Campaign: owner must decide whether to reconcile the stale `CR-B0036-stress` backlog entry or leave the campaign terminally complete without resuming.
2. Phase 5.12: obtain the authoritative master specification v4 or an independently authored coordinate oracle.

**Single most important next action:** owner decision on the batch-36 backlog inconsistency; without it, do not resume. The geometry blocker remains independent and requires the authoritative ADM specification.
