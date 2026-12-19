# Night 11 Workspace Safety and Baseline

## Repository

- Branch: `main`
- HEAD: `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`
- No commit, push, reset, or history mutation performed.

## Workspace

- Root: `D:\REA cloned apps\spikes\zedu-night-11-targeted-release-gates`
- Resolved output directories:
  - `D:\REA cloned apps\spikes\zedu-night-11-targeted-release-gates\evidence`
  - `D:\REA cloned apps\spikes\zedu-night-11-targeted-release-gates\test-results`
  - `D:\REA cloned apps\spikes\zedu-night-11-targeted-release-gates\tests`
  - `D:\REA cloned apps\spikes\zedu-night-11-targeted-release-gates\pdf-package`

## Protection check

`tests/preflight.mjs` resolves every output destination and aborts if it:

- resolves outside the Night 11 root, or
- matches `zedu-night-01` through `zedu-night-10`.

Verified abort: passing Night 10's `evidence` path exits non-zero with `Historical-night path rejected`.
Default preflight passes and records `test-results/preflight.json`.

Every inherited workflow path was inspected. The Night 10 workflow that still wrote to Night 08 was **not copied**; Night 11 uses only Night 11 outputs.

## Historical baseline

- Night 09 manifest: 51 artifacts, 0 modified at Night 11 baseline.
- Night 10 manifest: 58 artifacts, 0 modified at Night 11 baseline.
- Night 08: 12 already-contaminated manifest entries; original bytes unavailable.
- Night 01: 2 modified reports; Night 03: 11 overwritten artifacts.

Night 08 was rewritten during Night 09 and again during the copied Night 10 workflow. The Night 10 incident did not add new Night 08 files to the modified set. Historical evidence is not fully intact.
