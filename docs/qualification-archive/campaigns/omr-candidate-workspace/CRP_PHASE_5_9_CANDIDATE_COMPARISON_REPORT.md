# ZEDU-OMR-CRP-01 — Phase 5.9 Candidate Comparison Report

**No duration metric is used.**

## 1. Candidate
Immutable `candidates/localbg-masked-v3.mjs`; SHA-256 `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B`; unchanged.

## 2. Evaluable results
- Baseline: 4,100/4,400 correct; 300 false-empty; 0 false-filled; 0 review.
- Snapshot: 4,400/4,400 correct; 0 false-empty; 0 false-filled; 0 review.

New independent P59 bases 01–03:
- Baseline 900 correct + 300 false-empty.
- Snapshot 1,200 correct.

## 3. Upstream
- QR shape/position and aggressive resampling failures dominate; candidate cannot be evaluated on those bases.
- Marker shape occlusion passed in tested cases; marker noise/full-center failures remain.
- A recognition-stage improvement does not compensate for upstream failures.

Candidate remains unfrozen. No correction is authorized.
