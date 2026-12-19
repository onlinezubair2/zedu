# Stage 1 Owner Capture Package

![Stage 1 bubble-only sheet](../omr-e2-physical-validation-01/physical-validation/stage1-capture-sheet.svg)

## Printable sheet
`D:\REA cloned apps\spikes\omr-e2-physical-validation-01\physical-validation\stage1-capture-sheet.svg`

Print at **100% / actual size**; disable fit-to-page. A4, 210 × 297 mm.

## Ground truth
`D:\REA cloned apps\spikes\omr-e2-physical-validation-01\physical-validation\stage1-ground-truth.json`

Fill only the bubbles marked `F`; leave `E` empty; make faint/erased/ambiguous marks for `A`. Use a normal pencil. Do not alter the ground truth after capture.

## Photographs
Place all original camera photographs in:

`D:\REA cloned apps\captures\stage1-session-001`

Do not rename, crop, filter, screenshot or recompress. Capture at least three originals per condition, with useful variation in angle, distance and ordinary room lighting.

## Capture-session ID
Use `stage1-session-001` (or replace it consistently in both `--session` and the output folder). The ID is passed only on the command line.

## Intake command
```powershell
node "D:\REA cloned apps\spikes\omr-e2-physical-validation-01\intake\physical-intake.mjs" --input "D:\REA cloned apps\captures\stage1-session-001" --session "stage1-session-001" --stage stage1 --out "D:\REA cloned apps\spikes\omr-physical-stage1-execution-01\evidence\stage1-session-001"
```

The utility preserves originals, computes SHA-256, records dimensions/format/size, detects duplicates, rejects unsupported files without deleting them, and writes an intake manifest. It does not run recognition.

## Expected output
`D:\REA cloned apps\spikes\omr-physical-stage1-execution-01\evidence\stage1-session-001\intake-manifest.json`

Do not run Stage 1 recognition until the intake manifest has been reviewed and passes the association check.
