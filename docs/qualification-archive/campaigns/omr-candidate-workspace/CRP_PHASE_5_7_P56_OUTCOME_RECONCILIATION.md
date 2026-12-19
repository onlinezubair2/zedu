# ZEDU-OMR-CRP-01 — Phase 5.7 P56 Outcome Reconciliation

**No duration metric is used.**

## 1. Causal chain
- 10 P56 base identities.
- P56-BASE-05: QR occlusion → QR not found; ADM/registration not reached.
- P56-BASE-06: QR found, but marker occlusion → 0 markers → registration failed.
- The two failures are distinct base identities; they do not overlap.
- Therefore:
  - QR success: 9/10
  - four-marker success: 9/10
  - registration success: 8/10
  - recognition-evaluable: 8/10

## 2. Bubble denominator
Evaluable bases: 01, 02, 03, 04, 07, 08, 09, 10.

| Base | Bubbles |
|---|---:|
| P56-BASE-01 | 200 |
| P56-BASE-02 | 400 |
| P56-BASE-03 | 600 |
| P56-BASE-04 | 800 |
| P56-BASE-07 | 600 |
| P56-BASE-08 | 800 |
| P56-BASE-09 | 800 |
| P56-BASE-10 | 400 |
| **Total** | **4,600** |

Baseline: 3,850 correct; 0 false-filled; 750 false-empty; 0 review; 0 unreadable.
Candidate snapshot: 4,600 correct; 0 false-filled; 0 false-empty; 0 review.

The 750 baseline errors reconcile exactly to the eight light/degraded bases; no hidden review/unreadable category is required to explain the difference between correct and false-filled.
