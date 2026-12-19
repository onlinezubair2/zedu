# ZEDU-OMR-CRP-01 — Phase 5.7 Preservation and Regression Report

**No duration metric is used.**

## 1. Production
Production source hashes unchanged:
`omr-reader.js` `E2FCDB75…`, `mark-confidence.js` `CE423AD3…`, `thresholding.js` `DC28FD12…`, `sheet-geometry.js` `C9CD2C99…`, `metadata-geometry.js` `090DD48D…`, `standard-sheets.js` `CA7A24F8…`, `scan-decoder.js` `36DDF13B…`, `adm-reader.js` `38F13D7B…`.

No threshold, geometry, dependency or configuration change.

## 2. Campaign
`checkpoint.json` `2148FA63…`, `heartbeat.json` `681A7EB6…`, `worker-state.json` `2656FB3A…`, `supervisor-state.json` `298CCF23…`. Campaign inactive; no worker/runner; task `Ready`.

## 3. Candidate/evidence
- Original candidate and all prior P52–P56 results preserved.
- Immutable v3 snapshot added; no prior source overwritten.
- P57 runs preserved, including upstream failures.
- No frozen holdout, physical/institutional data or `Worked exam files/`.
- No Git staging/commit/push/deploy/tag/release.
- No duration metric.
