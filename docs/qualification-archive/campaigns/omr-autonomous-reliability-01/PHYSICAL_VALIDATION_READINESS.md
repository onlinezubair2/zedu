# Physical Validation Readiness

**Status:** prepared; **no physical evidence collected or claimed**.

## Capture protocol (owner-facing)
1. Print the ADM sheet at 100% on the intended printer.
2. Record device model, browser, printer, paper and lighting condition.
3. Capture portrait, full page, all four markers visible, no crop.
4. Keep the original file unchanged; do not resize or screenshot.
5. Capture at least 3 repeats per condition.
6. Record the condition label and file hash in the intake manifest.
7. Preserve originals under a write-once `originals/` directory.

## Intake utility requirements
- Discover new files in a designated folder.
- Compute SHA-256 and dimensions.
- Read available EXIF without inventing missing values.
- Detect duplicates.
- Create a manifest row per file.
- Generate non-destructive diagnostic copies.
- Preserve evidence class `physical_validation` only for actual photograph files.

## Progressive stages
1. Bubble-only.
2. Marker-only.
3. Combined bubble + marker.
4. Full ADM.
5. Multiple devices.
6. Multiple lighting conditions.
7. Multiple paper/printer conditions.

## Reporting
Report marker detection, IDs, geometric quality, bubble classifications, review outcomes, resolution and warnings. A physical PASS requires actual photographs plus ground truth; synthetic/digital evidence cannot substitute.

## Current blocker
Owner/institution must provide actual photographs and capture metadata. The existing P0.8 workflow is outside this workspace; this document prepares the intake/reporting contract without manufacturing evidence.
