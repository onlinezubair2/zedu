# ZEDU-OMR-CRP-01 — Programme Status

**Last updated:** 2026-12-16  
**Current phase:** Phase 5.12 — partial; lossy JPEG path validated, independent ADM geometry oracle unavailable  
**Mode:** isolated synthetic work only; no physical validation; no Git publication

## Duration reporting
Owner-requested recovery/final-accounting durations are reported separately below. They are not used as acceptance, ranking or research-quality metrics.

## Verified campaign baseline
- Repository: `D:\REA cloned apps\evalBee v2`
- Branch: `main`; HEAD/origin: `e586b7d6d2ecee6b8442969e3d53fab9b21212f`
- Campaign `OMR-COMMERCIAL-READINESS-PS`: **40 completed batches**, `nextBatch=41`; no active supervisor/worker/runner.
- Bounded continuation `bounded-worker-B37-B40` completed batches 37–40 only; no scheduler `Next` and no automatic retries.
- Task `ZEDU-OMR-Commercial-Readiness-Supervisor`: `Ready`; no campaign process running.
- P0.8 CONDITIONAL/INCOMPLETE; P2.10 NOT READY; P3.5 blocked.

## Campaign continuation results
- Reconciliation: batch 36 backlog entry repaired from durable checkpoint/batch evidence; original backlog preserved.
- Batches 37–40 completed once each; no batch 41; no tasks beyond 40.
- Generated sheets: **2,400**; recognition evaluations: **7,360**.
- Verified active computation: **3,354.42 s = 55.91 min**.
- Wall-clock start to final checkpoint: **19 h 50 m 26 s**.
- Validation best (`threshold-216`): **68,000/68,000**, 0 false-filled, 0 false-empty, 0 review.
- Holdout: **65,397/66,000**, 0 false-filled, **603 false-empty**, 0 review.
- Stress: **42,184/47,000**, **3,963 false-filled**, 0 false-empty, **853 review**.
- Production decision: **NOT READY — IMPORTANT UNRESOLVED WEAKNESSES**.
- Six-hour active-computation target: **NOT achieved** (55.91 minutes). No extra experiments were generated.

## Phase 5.12 findings
- P61 reconciliation: 12 runs were **4 independent answer-area bases + 8 resampling probes**, not 12 independent bases.
- P61 cumulative was corrected from 62/31,400 to **54/27,400** at that point.
- Lossy JPEG path validated with `ffmpeg` 9.0.1 `mjpeg`: q2/q10/q20/q30, q30×3 recompression and q31×5 recompression passed QR/markers/registration/recognition.
- P62 adds **4 independent compression bases / 2,000 bubbles**; recompression runs are derivative probes.
- Corrected Phase 5.12 cumulative: **58 independent bases / 29,400 bubbles**; baseline 25,850 correct / 3,550 false-empty; v3 29,400 correct.
- Independent ADM geometry oracle not established. `docs/omr-maps` is exported from `buildAdmGeometry`, so it is not independent; the referenced master specification v4 is absent. Registration residuals remain unavailable.
- Snapshot hash unchanged `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B`.
- Formal acceptance `NOT EVALUABLE`.

## Phase 5.12 deliverables
All 20 `CRP_PHASE_5_12_*.md` reports, including reconciliation, resampling audit, geometry-oracle blocker, JPEG validation, metric, ledger, preservation and completion assessment.

## Limitations
- No independent geometry oracle or residuals.
- No physical/holdout evidence.
- No failing compression boundary at tested settings.
- 58 evaluable bases are not statistical sufficiency.
- Candidate remains unfrozen; no production/commercial claim.
- Campaign `research-backlog.json` has 0 pending tasks but `exhausted=false`; no tasks 41–80 were created.

## Next permitted activity
Obtain an independent ADM coordinate specification, then validate registration residuals. No candidate freeze, physical data, holdout, production change or release without separate authorization.
