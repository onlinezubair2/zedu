# ZEDU-OMR-CRP-01 — Phase 5.4 Perspective and Rotation Report

**No duration metric is used.**

## 1. Transformations exercised
- Rotation: 3°, 4°, 6°.
- Perspective: 0.02–0.03 projective coefficient.
- Nonuniform scaling/corner framing: exercised through the perspective warp.
- Combined rotation + perspective + blur/global degradation on selected bases.

The actual production QR decoder and ArUco detector were used; marker coordinates were not injected.

## 2. Stage outcomes

| Bases | Transformation | QR | Markers | Registration |
|---|---|---:|---:|---:|
| P54-BASE-05 | 4° rotation | yes | 4 | yes |
| P54-BASE-06 | 6° rotation | yes | 4 | yes |
| P54-BASE-07 | perspective 0.03 | yes | 4 | yes |
| P54-BASE-08 | perspective 0.03 + light marks | yes | 4 | yes |
| P54-BASE-11 | 3° + perspective 0.02 + blur | yes | 4 | yes |
| P54-BASE-12 | 3° + global noise + light marks | yes | 4 | yes |

All six transformed sheets decoded and registered successfully.

## 3. Recognition outcomes
- P54-BASE-05: baseline 50 false-empty; candidate 0.
- P54-BASE-06: baseline 100 false-empty; candidate 0.
- P54-BASE-07: baseline 450 false-filled; candidate 0.
- P54-BASE-08: baseline 200 false-empty; candidate **192 false-empty**.
- P54-BASE-11: baseline 450 false-filled; candidate 0.
- P54-BASE-12: baseline 200 false-empty; candidate **192 false-empty**.

The S200 light-mark/perspective/rotation cases expose a candidate weakness. Registration itself did not fail; the error is at the bubble-measurement stage.

## 4. Missing acceptance definition
No existing documented residual threshold was applied to classify registration quality beyond successful homography. Observed transformations/registration are recorded; a formal residual criterion remains undefined.
