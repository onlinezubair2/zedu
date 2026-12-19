# ZEDU-OMR-CRP-01 — Phase 5.7 Completion and Next-Gate Assessment

**Status:** `PHASE 5.7 COMPLETE — IMMUTABLE V3 SNAPSHOT ESTABLISHED AND UPSTREAM ROBUSTNESS CHARACTERIZED`  
**No duration metric is used.**

## 1. Snapshot
- `candidates/localbg-masked-v3.mjs`
- SHA-256 `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B`
- Matched P56-BASE-01..04 equivalence: identical candidate metrics to legacy v3.
- The earlier source-version gap is resolved by a standalone snapshot; prior evidence preserved.

## 2. Generalization and upstream
- New independent P57 bases across four templates: snapshot 2,000/2,000 correct; baseline 1,500 correct + 500 false-empty.
- QR occlusion 25/35/45% caused QR failure.
- One or two occluded markers caused registration failure.
- QR/marker blur, low contrast and noise passed upstream in tested cases.
- 14/19 runs recognition-evaluable; upstream failures retained as not evaluable.

## 3. Metrics
- 7,000 evaluable bubbles.
- Baseline: 6,050 correct; 0 false-filled; 950 false-empty.
- Snapshot: 7,000 correct; 0 false-filled; 0 false-empty; 0 review.
- Formal acceptance remains **NOT EVALUABLE**; synthetic diagnostic only.

## 4. Limitations
- No physical/holdout evidence; 19 synthetic runs not sufficient for generalization.
- Upstream occlusion boundary known only at tested values.
- No review-routing behavior exercised.
- Candidate remains unfrozen.

## 5. Next activity
Characterize partial marker occlusion/resampling and stronger QR degradation; expand independent bases and severity; keep actual production path. No frozen holdout, physical data, production change or release without separate authorization.

## 6. Gate
`PHASE 5.7 COMPLETE — IMMUTABLE V3 SNAPSHOT ESTABLISHED AND UPSTREAM ROBUSTNESS CHARACTERIZED`.

No commercial-readiness, physical or production-acceptance claim is made.
