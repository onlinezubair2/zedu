# ZEDU-OMR-CRP-01 — Phase 5.10 Completion and Next-Gate Assessment

**Status:** `PHASE 5.10 COMPLETE — RESAMPLING FAILURE MECHANISMS RECONSTRUCTED AND GENERALIZATION EXPANDED`  
**No duration metric is used.**

## 1. Mechanism
- At resample 0.85, QR decodes but only one ArUco marker is detected; registration fails.
- At resample 0.70 and below, QR and marker detection fail.
- Quantization step 16 alone passes.
- The earliest failing stage is marker detection at 0.85 and QR detection at 0.70 and below; answer recognition is not reached.
- The synthetic resampler is nearest-neighbor down/up; this is not a physical scanner/camera tolerance.

## 2. Evidence
- P59: 18 runs, 9 evaluable, 4,400 bubbles; baseline 4,100 correct/300 FE; snapshot 4,400.
- P60: 12 runs, 4 evaluable, 2,000 bubbles; baseline 1,500/500 FE; snapshot 2,000; 8 upstream resampling failures.
- New P60 independent bases 01–04: baseline 500 false-empty; snapshot 0.
- Cumulative: 50 evaluable bases / 25,400 bubbles; baseline 22,850 correct/2,550 FE; snapshot 25,400.

## 3. Candidate integrity
- Snapshot `E85A1DED…` unchanged.
- No candidate correction; no production change.
- Candidate remains unfrozen.

## 4. Next activity
Implement/document more representative resampling kernels and compression controls; establish independent geometry residuals; expand independent bases/severity. No frozen holdout, physical data, production change or release without separate authorization.

## 5. Gate
`PHASE 5.10 COMPLETE — RESAMPLING FAILURE MECHANISMS RECONSTRUCTED AND GENERALIZATION EXPANDED`.

No commercial-readiness, physical or production-acceptance claim is made.
