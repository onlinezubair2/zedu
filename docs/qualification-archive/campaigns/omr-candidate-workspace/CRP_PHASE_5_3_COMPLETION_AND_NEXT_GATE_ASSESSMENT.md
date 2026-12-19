# ZEDU-OMR-CRP-01 — Phase 5.3 Completion and Next-Gate Assessment

**Status:** `PHASE 5.3 COMPLETE — ACTUAL PRODUCTION PATH EXERCISED SYNTHETICALLY`  
**No duration metric is used.**

## 1. Completion evidence
- Synthetic QR `M00` generation and actual jsQR decoding: **8/8**.
- Actual ADM template resolution and map sampling: **8/8**.
- Actual `js-aruco2` ArUco detection: **four markers on 8/8**.
- Actual homography/registration and radius scaling: **8/8**.
- Actual production `decodeSheet` baseline: **8/8**.
- Candidate evaluated after the same actual upstream stages: **8/8**.

## 2. Comparison
- Baseline: 1,600 bubbles; 150 false-filled and 150 false-empty on the degraded/light sheets; 81.25% bubble accuracy.
- `localbg-t128`: 0 false-filled, 0 false-empty, 0 review; 100% bubble accuracy on the same inputs.

The production-path result is synthetic diagnostic evidence only. It does not establish physical, population, commercial or release readiness.

## 3. Limitations
- One ADM template (`tpl-ADM-S50-v1`), axis-aligned synthetic sheets.
- QR/markers are clean; answer-area degradation only.
- No perspective, rotation, printer/paper/camera variation.
- Eight synthetic base identities; not statistically sufficient.
- Double-mark/crossed-out cases excluded.
- Candidate is not frozen and has not passed a frozen global holdout.
- No physical evidence or institutional authorization.

## 4. Next gate
Recommended next work: expand the production-path synthetic generator to independent ADM templates, perspective/rotation, and marker/QR degradation, while keeping the actual detection/registration path. Then apply the Phase 4 metric contract and compare candidates. Do not create a frozen holdout or make a physical/commercial claim without separate authorization.

## 5. Gate
`PHASE 5.3 COMPLETE — ACTUAL PRODUCTION PATH EXERCISED SYNTHETICALLY`.

This is not formal validation, production acceptance or commercial readiness.
