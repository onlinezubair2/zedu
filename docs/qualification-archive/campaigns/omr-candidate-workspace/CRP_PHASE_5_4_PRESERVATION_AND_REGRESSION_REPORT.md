# ZEDU-OMR-CRP-01 — Phase 5.4 Preservation and Regression Report

**No duration metric is used.**

## 1. Production preservation
Production source hashes remain unchanged:
- `omr-reader.js` `E2FCDB75…`
- `mark-confidence.js` `CE423AD3…`
- `thresholding.js` `DC28FD12…`
- `sheet-geometry.js` `C9CD2C99…`
- `metadata-geometry.js` `090DD48D…`
- `standard-sheets.js` `CA7A24F8…`
- `scan-decoder.js` `36DDF13B…`
- `adm-reader.js` `38F13D7B…`

No threshold, geometry, dictionary, dependency or configuration change was made.

## 2. Campaign preservation
- `checkpoint.json` `2148FA63…`
- `heartbeat.json` `681A7EB6…`
- `worker-state.json` `2656FB3A…`
- `supervisor-state.json` `298CCF23…`

Campaign inactive; no worker/runner; task `Ready`, result `0`.

## 3. Authorization compliance
- Candidate/generator work only in the candidate workspace.
- No physical/institutional/real student data; no `Worked exam files/`.
- No frozen global holdout created or inspected.
- No campaign execution or state modification.
- No Git staging, commit, push, deploy, tag or release.
- No duration metric.

## 4. Regression scope
- Actual QR/ADM/ArUco/registration executed on 12 synthetic sheets across four templates.
- Baseline and candidate results preserved; earlier P52/P53 runs unchanged.
- The S200 regression is preserved, not hidden or excluded.
