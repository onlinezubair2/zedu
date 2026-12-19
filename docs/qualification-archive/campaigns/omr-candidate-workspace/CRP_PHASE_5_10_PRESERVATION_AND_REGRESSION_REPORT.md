# ZEDU-OMR-CRP-01 — Phase 5.10 Preservation and Regression Report

**No duration metric is used.**

## 1. Production
Production source hashes unchanged:
`omr-reader.js` `E2FCDB75…`, `mark-confidence.js` `CE423AD3…`, `thresholding.js` `DC28FD12…`, `sheet-geometry.js` `C9CD2C99…`, `metadata-geometry.js` `090DD48D…`, `standard-sheets.js` `CA7A24F8…`, `scan-decoder.js` `36DDF13B…`, `adm-reader.js` `38F13D7B…`.

No threshold/geometry/dependency/config change.

## 2. Campaign
Campaign checkpoint/heartbeat/worker/supervisor state hashes unchanged; campaign inactive; no worker/runner; task `Ready`.

## 3. Candidate/evidence
- Snapshot SHA-256 unchanged before/after.
- Prior P52–P59 evidence preserved.
- P60 results preserved, including 8 upstream resampling failures.
- No frozen holdout, physical/institutional data or `Worked exam files/`.
- No Git staging/commit/push/deploy/tag/release.
- No duration metric.
