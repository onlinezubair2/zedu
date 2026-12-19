# ZEDU-OMR-CRP-01 — Phase 5.4 Completion and Next-Gate Assessment

**Status:** `PHASE 5.4 COMPLETE — SYNTHETIC ROBUSTNESS COVERAGE EXPANDED`  
**No duration metric is used.**

## 1. Exercised coverage
- Templates: `tpl-ADM-S50-v1`, `S100`, `S150`, `S200` (all four supported).
- Degradations: clean, light marks, severe answer-area shadow, rotation, perspective, blur, contrast reduction, global noise and combinations.
- QR/marker co-degradation: blur/contrast/noise/geometry; all 12 QR/ADM/marker/registration paths succeeded in this matrix.
- Double-mark/crossed-out cases excluded.

## 2. Candidate outcome
| Category | Result |
|---|---|
| Clean S50/S100/S150/S200 | 100% for both |
| S50/S100/S150 light marks, shadow, rotation, perspective | candidate improved to 0 false-filled/false-empty |
| S200 light marks + perspective/rotation | candidate left **192 false-empty per affected base** |
| False-filled introduction | none observed |
| Review routing | none observed |

The candidate’s improvement **persisted** for S50/S100/S150 in this diagnostic matrix but **regressed/inconclusive** for S200 light-mark transformed cases. The S200 mechanism is unresolved.

## 3. Metric status
- 6,000 bubbles across 12 base identities.
- Baseline: 1,050 false-filled, 650 false-empty, 1,700 silent errors.
- Candidate: 0 false-filled, 384 false-empty, 384 silent errors.
- No formal acceptance threshold applied: population is synthetic diagnostic, not physical/frozen holdout.
- **NOT EVALUABLE** for commercial-readiness acceptance; no statistical sufficiency claim.

## 4. Next gate
1. Investigate the S200 local-background/annulus failure.
2. Expand independent synthetic base identities and calibrated severity ranges.
3. Keep the actual production path; do not freeze the candidate.
4. Do not create or inspect a frozen holdout, physical corpus or production change without separate authorization.

## 5. Gate
`PHASE 5.4 COMPLETE — SYNTHETIC ROBUSTNESS COVERAGE EXPANDED`.

No physical validity, real-world accuracy, commercial readiness, production acceptance or release readiness is claimed.
