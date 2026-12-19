# Physical Intake Specification

## Inputs
- A single owner-selected input folder of original photographs, or a capture-session folder.
- A supplied capture-session identifier.
- A stage identifier: `stage1`, `stage2`, `stage3`, `stage4`.

## Required behavior
- Never rename, move, crop or rewrite originals.
- Compute SHA-256 before any diagnostic processing.
- Record original filename, format, byte size, pixel dimensions and available EXIF.
- Detect byte-identical duplicates and report them.
- Do not infer device identity or capture conditions from absent/unsupported metadata.
- Write `intake-manifest.json` with `evidenceClass: physical_validation`.
- Write a human-readable missing-metadata and limitations report.
- Keep synthetic/digital evidence out of the physical manifest.

## Manifest fields
`sessionId`, `stage`, `evidenceClass`, `originalPath`, `filename`, `sha256`, `bytes`, `format`, `width`, `height`, `exif`, `duplicateOf`, `device`, `captureConditions`, `missingMetadata`, `ingestedAt`.

## Utility
`intake/physical-intake.mjs` implements the intake without external dependencies. It is not run against fabricated physical files.
