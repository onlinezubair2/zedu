# Night 12 Baseline and Workspace Safety

## Baseline

- Branch `main`, HEAD `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`.
- No Git mutation, live database access, OMR change, threshold change or candidate promotion.
- Night 11 workspace preserved; its 55-file integrity manifest verified with 0 mismatches at Night 12 start.
- Starting defect: Night 11 multilingual PDF exposed Arabic/Chinese names as garbled glyphs under jsPDF standard-font rendering.

## Workspace

- Root: `D:\REA cloned apps\spikes\zedu-night-12-multilingual-pdf-qualification`
- Resolved outputs:
  - `...\evidence`
  - `...\test-results`
  - `...\tests`
  - `...\pdf-package`
- Preflight rejects any target inside Night 01–11 and any path outside the Night 12 root.
- Verified abort against Night 11 `pdf-package`.
- No inherited workflow was copied without replacing its output path.
- No Night 08 or earlier workspace was written.

## Historical disclosure

Night 08 still has 12 overwritten manifest entries with unavailable original bytes; the overwrite occurred in Night 09 and again in the copied Night 10 workflow. Night 09 and Night 10 manifests were clean. Historical evidence is not fully intact.
