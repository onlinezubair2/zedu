# Stage 1 Preflight

## Verified artifacts
- Sheet: `D:\REA cloned apps\spikes\omr-e2-physical-validation-01\physical-validation\stage1-capture-sheet.svg`
- Ground truth: `...\physical-validation\stage1-ground-truth.json`
- Intake utility: `...\intake\physical-intake.mjs`
- Print: A4 210 x 297 mm; SVG viewBox 2100 x 2970; instruction says print at 100%.

## Intake utility test
A temporary directory containing a PNG, a JPEG, a duplicate PNG and a zero-byte unsupported file was processed with `--test`.
- Files: 4
- Unique hashes: 3
- Duplicates: 1
- Accepted: 3
- Rejected: 1 (zero-byte unsupported `bad.bin`, preserved)
- Evidence class: `technical_test` (not physical)
- Originals were not modified.

## Command
```text
node D:\REA cloned apps\spikes\omr-e2-physical-validation-01\intake\physical-intake.mjs --input <folder> --session <session-id> --stage stage1 --out <output-folder>
```

## E2 freeze
- E2 source SHA-256: `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5`
- Verified from `...omr-e2-physical-validation-01\INTEGRITY_MANIFEST.json`.

## Status
Preflight **PASS** for tooling and prepared materials. Physical execution is **BLOCKED/INCONCLUSIVE** because no original camera photographs were supplied.
