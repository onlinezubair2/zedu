# ZEDU-OMR-CRP-01 — Phase 5.2 Completion and Next-Gate Assessment

**Status:** `PHASE 5.2 PARTIAL — PRODUCTION-PATH COMPATIBILITY BLOCKED`  
**No duration metric is used.**

## 1. Completed
- Generated eight new synthetic base configurations (`P52-BASE-01..08`) distinct from the historical `SHEET-*` failure identities.
- Recorded base IDs, conditions, seeds, image hashes and lineage.
- Evaluated `baseline-t128` and `localbg-t128` on the same P52 fixtures.
- Preserved full per-bubble diagnostics for both candidates.
- Preserved the earlier seed-block results.
- Confirmed production source, campaign state and historical evidence unchanged.
- Confirmed no physical, holdout, campaign, Git or `Worked exam files/` activity.

## 2. Results
- P52 baseline: 55 false-empty, 0 false-filled, 0 review, 95.60% accuracy over 1,250 bubbles / 8 bases.
- P52 `localbg-t128`: 0 false-empty, 0 false-filled, 0 review, 100% accuracy over the same set.
- New-base result is consistent with the earlier diagnostic seed blocks, but the bases still share the synthetic renderer/layout family.

## 3. Production-path compatibility
**Blocked.** The production path requires a real M00 QR and four detectable ArUco markers plus registration/homography. No authorized synthetic ADM/ArUco sheet renderer exists in the candidate workspace. The existing test approach injects known marker detections, which bypasses actual detection and is not acceptable as production-path evidence. No production modification or bypass was made or claimed.

## 4. Safety/interpretation
- `localbg-t128` is a promising synthetic diagnostic candidate, not a validated or production-ready one.
- No false-filled/false-empty/review failures occurred on P52 for the candidate, but the sample is small and synthetic.
- No independent physical/printer/camera evidence exists.
- No frozen global holdout exists or was inspected.
- Double-mark/crossed-out cases remain excluded.

## 5. Next recommended work package
1. Obtain separate authorization for a **production-path-compatible synthetic ADM/ArUco/QR fixture generator** that uses the actual `decodeSheet`/`readAdmSheet` path without injected detection.
2. Keep `localbg-t128` unfrozen until that path is evaluated.
3. Then compare baseline and candidate on the production path and independent base identities.
4. Only after that consider a frozen candidate and any later holdout; no physical or commercial-readiness claim is authorized.

## 6. Gate
`PHASE 5.2 PARTIAL — PRODUCTION-PATH COMPATIBILITY BLOCKED`.

No physical, commercial, production or release readiness is claimed.
