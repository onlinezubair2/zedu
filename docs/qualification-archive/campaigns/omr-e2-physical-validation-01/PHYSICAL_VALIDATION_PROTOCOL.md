# Physical Validation Protocol

**Workspace:** `D:\REA cloned apps\spikes\omr-e2-physical-validation-01\`  
**Status:** prepared; **no physical photographs captured, no physical PASS claimed**  
**Recognition changes:** none

## Evidence classes
1. `synthetic_test` — existing synthetic experiments only.
2. `digital_reference_test` — digital fixtures separate from physical.
3. `physical_validation` — original owner-captured photographs only.

Never combine scores or present synthetic/digital results as physical evidence.

## Stage 1 — Bubble-only
Purpose: isolate bubble appearance; no markers, QR, homography or automatic registration.
- Print `physical-validation/stage1-bubble-sheet.svg` at 100%.
- Ground truth: `physical-validation/stage1-ground-truth.json`.
- Capture multiple stills per device/lighting/paper condition.
- Preserve original camera files; do not crop, resize, convert or rename them.
- Intake with the physical utility; record missing metadata explicitly.
- Evaluate all 20 bubbles and report false-filled, false-empty, review and ambiguous cases separately.
- The four ambiguous bubbles are not counted as automatic correct/incorrect until a human decision is recorded.

## Stage 2 — Marker-only
Purpose: evaluate the existing four-marker registration system independently of bubbles.
- Use the prepared marker-only sheet at `D:\REA cloned apps\spikes\p0-8\marker-sheet.pdf` (existing, unmodified).
- Capture full-page stills at the same conditions.
- Report marker IDs 0-3, detection count, missing/duplicate/wrong markers and reprojection measurements.
- Do not combine marker failures with bubble classification failures.

## Stage 3 — Combined
Only after Stages 1 and 2 are independently evaluated:
- Use a combined bubble-and-marker sheet.
- Report registration and bubble outcomes separately, then report the combined sheet result.
- A registration failure may invalidate bubble measurements; do not average them into one score.

## Stage 4 — Full ADM
Prepare only after Stages 1-3 are evaluated:
- Complete ADM answer sheet, orientation, geometry, registration, segmentation and recognition.
- The independent ADM geometry oracle remains unavailable. Do not invent coordinates or residuals.
- Full ADM acceptance requires owner/institution-approved geometry and real captures.

## Capture requirements
- Original file format preserved; no re-encoding.
- Record device, printer, paper, lighting and distance only when independently known.
- Do not infer device or conditions from unsupported metadata.
- Capture more than one frame per condition; do not select only the best frame.
- Keep all originals, including failures.

## No-pass rule
No physical PASS is allowed until:
1. Original photographs are ingested with hashes.
2. The stage ground truth is supplied by the owner/institution.
3. All images are evaluated under the frozen candidate.
4. Acceptance criteria in `PHYSICAL_ACCEPTANCE_CRITERIA.md` are met.
