# ZEDU-OMR-CRP-01 — Phase 5.6 Candidate Comparison Report

**No duration metric is used.**

## 1. Generalization
- Across 8 evaluable independent P56 base identities spanning all four ADM templates, `localbg-masked-v3` produced 0 false-filled and 0 false-empty.
- Baseline produced 750 false-empty on light-mark/degradation cases; no false-filled.
- The v3 improvement persisted across S50/S100/S150/S200 and rotation/perspective/noise cases.

## 2. Upstream robustness
- QR occlusion caused QR failure (P56-BASE-05).
- Marker occlusion caused zero markers/registration failure (P56-BASE-06).
- QR blur/low contrast and marker blur/low contrast did not defeat the actual decoder/detector in the tested cases.
- Upstream failures are not bubble errors and are not counted as recognition successes.

## 3. Outcome
- Candidate generalization: **promising on the eight evaluable synthetic bases**.
- Upstream limitations: **confirmed** for QR and marker occlusion.
- Candidate remains unfrozen; no formal validation, physical evidence or commercial-readiness claim.

## 4. Conditions not covered
- Stronger/partial QR/marker occlusion, multiple marker loss, severe resampling, physical capture.
- Review-routing behavior.
- Statistical sufficiency.
