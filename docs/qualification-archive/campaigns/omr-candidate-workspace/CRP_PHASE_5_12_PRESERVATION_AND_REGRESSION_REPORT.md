# ZEDU-OMR-CRP-01 — Phase 5.12 Preservation and Regression Report

**No duration metric is used.**

## Production
Production source hashes unchanged:
`omr-reader.js` `E2FCDB75…`, `mark-confidence.js` `CE423AD3…`, `thresholding.js` `DC28FD12…`, `sheet-geometry.js` `C9CD2C99…`, `metadata-geometry.js` `090DD48D…`, `standard-sheets.js` `CA7A24F8…`, `scan-decoder.js` `36DDF13B…`, `adm-reader.js` `38F13D7B…`.

## Campaign
Checkpoint/heartbeat/worker/supervisor state hashes unchanged; campaign inactive; no worker/runner; task `Ready` after the power interruption.

## Candidate/evidence
- Snapshot unchanged `E85A1DED…`.
- Generator changed only in the isolated harness (PPM buffer handling and JPEG cycle support); current hash `BEC9A594…`.
- P52–P61 evidence preserved.
- P62 was rerun after fixing the harness PPM bug; the earlier non-evaluable attempts are superseded by valid P62-BASE/P62-REC runs.
- No frozen holdout, physical/institutional data or `Worked exam files/`.
- No Git staging/commit/push/deploy/tag/release.
- No duration metric.
