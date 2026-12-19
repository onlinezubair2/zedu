# ZEDU-OMR-CRP-01 — Phase 5.9 Completion and Next-Gate Assessment

**Status:** `PHASE 5.9 COMPLETE — SHAPE-SPECIFIC UPSTREAM ROBUSTNESS AND INDEPENDENT GENERALIZATION CHARACTERIZED`  
**No duration metric is used.**

## 1. Results
- P59: 18 runs, 9 evaluable, 4,400 bubbles.
- Baseline: 4,100 correct; 0 false-filled; 300 false-empty.
- Immutable v3: 4,400 correct; 0 false-filled; 0 false-empty; 0 review.
- New independent P59 bases 01–03: snapshot 1,200/1,200; baseline 900 correct + 300 false-empty.
- P59-BASE-04 failed upstream under resampling/answer degradation.

## 2. Upstream boundaries
- QR center/corner/circle/strip 25% failed; edge strips and one irregular two-region pattern passed.
- 25% shape-specific marker occlusion (one/two markers) still detected four markers.
- Marker full-center occlusion/noise80 and aggressive resampling failed upstream.
- Quantization 16 alone passed; resampling 0.35–0.50 failed; 0.70 combined with answer degradation failed on S200.

## 3. Cumulative
- 46 evaluable bases / 23,400 bubbles.
- Baseline 21,350 correct + 2,050 false-empty.
- Immutable v3 23,400 correct, 0 false-filled, 0 false-empty.
- Formal acceptance remains **NOT EVALUABLE**.

## 4. Integrity
- Candidate snapshot unchanged `E85A…`.
- No candidate correction; no production change.
- Candidate remains unfrozen.

## 5. Next activity
Continue shape/position and resampling characterization, include compression-like transforms with documented limits, and expand independent bases/severity. No frozen holdout, physical data, production change or release without separate authorization.

## 6. Gate
`PHASE 5.9 COMPLETE — SHAPE-SPECIFIC UPSTREAM ROBUSTNESS AND INDEPENDENT GENERALIZATION CHARACTERIZED`.

No commercial-readiness, physical or production-acceptance claim is made.
