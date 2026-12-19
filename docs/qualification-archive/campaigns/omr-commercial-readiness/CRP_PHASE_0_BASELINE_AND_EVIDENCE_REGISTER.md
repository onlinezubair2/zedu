# ZEDU-OMR-CRP-01 — Phase 0 Baseline and Evidence Register

**Date:** 2026-12-16  
**Mode:** read-only inspection; new reports only  
**Campaign root:** `D:\REA cloned apps\spikes\omr-commercial-readiness`

## 1. Repository baseline

| Item | Verified value |
|---|---|
| Repository | `D:\REA cloned apps\evalBee v2` |
| Branch | `main` |
| HEAD | `e586b7d6d2ecee6b8442969e3d53fbab9b21212f` |
| `origin/main` | `e586b7d6d2ecee6b8442969e3d53fbab9b21212f` |
| Supplied baseline `d7a5ebf…` | ancestor of HEAD (`git merge-base --is-ancestor` exit 0) |
| Tracked working-tree changes | none (`git diff --stat` empty) |
| Untracked files | pre-existing reports, `Worked exam files/`, `zedeco-review-*`; preserved |
| Changes from supplied baseline to HEAD | documentation only; no `src/` or campaign-runner source changes |

## 2. Historical campaign evidence

| Area | Inventory |
|---|---|
| Main batches | `batch-0001` … `batch-0036`; 36 valid batches |
| Aborted batch directories | 4: `_aborted-batch-0001-20261216021251`, `_aborted-batch-0001-20261216021257`, `_aborted-batch-0005-20261216022059`, `_aborted-batch-0008-20261216022538` |
| Batch files | 6,391 files, 2,219,559,343 bytes |
| Disposable forensics | `forensics/run-001`, `run-002`, `run-003`; 511 files, 177,838,182 bytes |
| Archived prior Node campaign | `archive/node-campaign-2026-12-15T205258Z`; 1,479 files, 526,309,429 bytes |
| Persistence acceptance | `acceptance/`; 18 files, 12,256 bytes |
| Campaign state/logs | `campaign/`, `logs/`; 12 files |

## 3. Live task and process state at Phase 0 inspection

- Task: `ZEDU-OMR-Commercial-Readiness-Supervisor`
- State: `Ready`
- Last task result: `0`
- Last run: 2026-12-16 11:53:33 local
- Trigger: at logon for `PERN\muhammadzubair.iuic`
- Action: `pwsh.exe -NoProfile -ExecutionPolicy Bypass -File "...\SUPERVISOR.ps1" -Root "...\omr-commercial-readiness" -Minutes 480 -HardMaxMinutes 600`
- Settings: `MultipleInstances=IgnoreNew`; restart 3 times at 1 minute; execution limit 10 hours; battery-stop disabled
- Active supervisor, worker or Node runner: none found
- Checkpoint: 36 completed batches; `nextBatch=37`
- Heartbeat: terminal `complete`, supervisor PID 10792, timestamp `2026-12-16T06:53:34Z`; PID no longer exists
- Worker state: batch 36 `completed`, exit 0; no active worker

## 4. Key immutable evidence hashes (SHA-256)

| File | SHA-256 |
|---|---|
| `MORNING_REPORT.md` | `3BA3E1AD79268B93D5FB6F879A7141637833E6012371BC4E2E00075681D8910E` |
| `MORNING_REPORT.json` | `9BB64D86293784A596F18CFBAC10DA7441D41386954D30AF8B8A752EF344AC64` |
| `ERROR_FORENSICS.md` | `8B07AF0602D61AE60BDA83D0812591098BE9DBCF03BF5ECF6885FD732BD4B537` |
| `EXPERIMENT_LEADERBOARD.csv` | `FB63C91AE10A0235068004ABCA249D0B47801CABBAE85F863744BCE7B05FC149` |
| `FINAL_VALIDATION.md` | `C4AAC21B9C50C1B538344E02BB7376E228115AF3B675652DA1B4E80C603FDE9E` |
| `KNOWN_LIMITATIONS.md` | `DD4620B2DA6D0D03828B612D688ADCA28AF8B66010D46C42D15D0890D649D50F` |
| `RELEASE_RISK_ASSESSMENT.md` | `665C98775FDF104C8A0EB68D1D58AD187567DB99323037364D973AD4B9F25D91` |
| `campaign/checkpoint.json` | `2148FA638C40251B2DB3BDCD82B14555B5BB7948EAD6F8249F44653182949D30` |
| `campaign/heartbeat.json` | `681A7EB67FCDD6F6548F1AFF521EEDA4B0E6EF2D2874228D38E8B23D30C882F4` |
| `campaign/supervisor-state.json` | `298CCF2323C44EC67D685E19C648F1390B7840DF14E4ED192A82B8F434C44C8E` |
| `campaign/worker-state.json` | `2656FB3AFA02B65A678441370CEC0D39445205E80CBA82B1198DAC754F8B8512` |
| `campaign/research-backlog.json` | `E3691B68B98A4DE737715106BDD017D3B5FF46FC40DA49C50A2C178497DD2E16` |

## 5. Count and timing reconciliation

- 35-batch false-filled events: **3,204** (confirmed from `batch-0001…0035` `stress-best.json`)
- 36-batch false-filled events: **3,454**
- 35-batch composition: 12 threshold-216 batches × 250 = 3,000; plus 204 threshold-208
- 36-batch composition: 13 threshold-216 batches × 250 = 3,250; plus 204 threshold-208
- Unique false-filled fixture hashes at 36 batches: **47**
- Unique base-sheet IDs: **2** (`SHEET-0046`, `SHEET-0050`)
- Unique threshold-216 positions: **250** (200 + 50)
- First batch start: 2026-12-15 21:11:47 local
- Batch 34 end: 2026-12-15 22:05:35
- Batch 35 start: 2026-12-16 02:12:17
- Batch 34→35 gap: **246.70 minutes (04:06:42)**
- Active batch execution: **50.12 minutes**
- Wall interval first start→last end: **303.6 minutes**
- Idle interval: **253.48 minutes**
- Report `idleMinutes=249` is undercounted because it uses last checkpoint time rather than last batch end; record as **UNVERIFIED/INCONSISTENT** until Phase 1.

## 6. Campaign configuration and implementation

- Primary runner: `D:\REA cloned apps\spikes\omr-overnight-campaign\campaign-runner.mjs`
- Forensics runner: `D:\REA cloned apps\spikes\omr-commercial-readiness\forensics\forensics-runner.mjs`
- Seed formula: `1000 + CAMPAIGN_SEED_OFFSET + index*37`; per-batch offset `batchIndex*100000`
- ID offset: `CAMPAIGN_ID_OFFSET`
- Main candidate thresholds: 128, 176, 200, 208, 216 plus local-normalization and band candidates
- Stress sheets: fixed indices 44–51 (`SHEET-0045`…`SHEET-0052`)
- Metrics: per-bubble correct/incorrect/review/false-filled/false-empty; sheet-level correct/review/incorrect; accuracy, review rate, precision, recall, F1
- Recognition: `src/services/omr-reader.js` (`innerFillRatio` line 50; `sampleQuestionsFromImage` line 80; `readSheet` line 141)
- Geometry: `src/services/standard-sheets.js` (`BUBBLE_DIAMETER_PX` line 19); `src/services/sheet-geometry.js`; `src/services/metadata-geometry.js`
- Supervisor/worker/scheduler: `SUPERVISOR.ps1`, `WORKER.ps1`, `RESEARCH_SCHEDULER.ps1`, `REPORT.ps1`, `COMMON.ps1`, `INSTALL_TASK.ps1`

## 7. Discrepancies and unverified items

1. Supplied `0xC000013A` is **not reproduced** by current Task Scheduler info; current LastTaskResult is `0`. TaskScheduler Operational log is disabled and has no events.
2. No Windows power/sleep/shutdown events were found in the 21:50–02:20 query window; the interruption cause remains **UNVERIFIED**.
3. Report `idleMinutes=249` conflicts with batch-timestamp idle **253.48**; mark as a reporting defect.
4. `batches/` has 40 directories: 36 valid + 4 aborted; the 36 valid count is correct.
5. Heartbeat is terminal `complete` with a dead PID; it is not evidence of live execution.
6. Historical reports were updated during the preceding live-reporting work; the hashes above are the Phase 0 baseline and were not altered during this inspection.

## 8. Exit-gate result

**PASS WITH UNVERIFIED ITEMS.** Historical facts are reconciled or explicitly marked. No historical campaign evidence was modified. Phase 1 may proceed under the constraints in the programme.
