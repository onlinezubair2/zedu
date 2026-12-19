# ZEDU-OMR-CRP-01 — Phase 5.5 Preservation and Regression Report

**No duration metric is used.**

## 1. Production preservation
Production source hashes unchanged:
- `omr-reader.js` `E2FCDB75…`
- `mark-confidence.js` `CE423AD3…`
- `thresholding.js` `DC28FD12…`
- `sheet-geometry.js` `C9CD2C99…`
- `metadata-geometry.js` `090DD48D…`
- `standard-sheets.js` `CA7A24F8…`
- `scan-decoder.js` `36DDF13B…`
- `adm-reader.js` `38F13D7B…`

No threshold, band, geometry, dependency or configuration change.

## 2. Campaign preservation
`checkpoint.json` `2148FA63…`, `heartbeat.json` `681A7EB6…`, `worker-state.json` `2656FB3A…`, `supervisor-state.json` `298CCF23…`.

Campaign inactive; no worker/runner; task `Ready`, result `0`.

## 3. Candidate preservation
- Original `localbg-t128` and all prior P52/P53/P54 outputs remain.
- Corrected `localbg-masked-v3` is a new generator mode/config hash.
- No previous run overwritten.
- Candidate remains unfrozen.

## 4. Authorization
- No physical/institutional/real student data; no `Worked exam files/`.
- No frozen global holdout created or inspected.
- No campaign execution/state modification.
- No Git staging, commit, push, deploy, tag or release.
- No duration metric.

## 5. Regression
16 production-path synthetic runs, four templates, 9,200 bubbles; corrected candidate 0 false-filled/false-empty. The S200 failure and the original candidate’s failures remain preserved as evidence.
