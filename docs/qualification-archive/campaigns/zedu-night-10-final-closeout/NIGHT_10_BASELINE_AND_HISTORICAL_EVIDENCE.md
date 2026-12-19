# Night 10 Baseline and Historical Evidence

- Branch `main`, HEAD `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`; no Git mutation.
- Full suite: **102 suites, 0 failed**; check/lint/build/verify pass.
- Night 09 manifest verified clean at start.
- Night 08 has 12 modified artifacts from the Night 09 path error; Night 01 has 2 modified reports; Night 03 has 11 overwritten artifacts.
- **Night 10 incident:** the copied Night 09 workflow script initially retained Night 08's output path, so Night 10 verification rewrote the same already-contaminated Night 08 files. No additional Night 08 files were added to the modified set (still 12), but Night 08 remains unrecoverable. The Night 10 copy was corrected to write only to the Night 10 workspace; see `historical/night08-overwrite-incident.json`.
- Night 02, 04, 05, 06, 07, 09 are clean.

## Current source

- Review correction/history/lock, exact grade boundaries, expanded-read pass-through, result-detail exam/class improvements, PDF fitting/header/overlap fixes.
- Night 10 did not modify OMR, E2/C4/adapter, production geometry or thresholds.

## Night 10 evidence

- Exact grade boundaries 18/18, full scoring 18/18, consumer 17/17.
- JSON/CSV/XLSX 9 complete expected; PDF text 9/9, 0 ellipsis.
- Tab-close after click left pre-commit state (`open`, total 0, history 0).
- No human PDF signoff; no real camera/crop.