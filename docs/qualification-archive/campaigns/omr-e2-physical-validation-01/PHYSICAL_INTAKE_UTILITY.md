# Physical Intake Utility

**Executable:** `intake/physical-intake.mjs` (Node built-ins only; no dependencies)

## Usage
```text
node intake/physical-intake.mjs --input <folder> --session <id> --stage stage1 [--out <folder>] [--test]
```

## Behavior
- Reads originals in place; never renames, moves, crops or rewrites them.
- SHA-256 per file; duplicate detection by exact hash.
- PNG/JPEG dimensions; unsupported/unknown dimensions are reported as missing metadata.
- Records EXIF as null unless a future parser is approved; does not infer device or conditions.
- Writes `intake-manifest.json` and `intake-report.md`.
- `--test` marks the run `technical_test` so it cannot be mistaken for physical evidence.

## Status
Utility prepared and syntax-checked. **No physical files have been ingested, and no physical PASS is claimed.**
