# P0.21 Gray-Fill Failure Forensics

## P0.20 reconstruction

P0.20 used a full-bubble gray fill `rgb(144,144,144)` at 3 questions per ambiguous sheet.

- 6 ambiguous sheets, 18 ambiguous questions.
- E2 returned `marked` for all 18.
- Zero ambiguous cases were reviewed.

## P0.21 controlled reconstruction

New development sheets cover gray intensities 64, 96, 128, 144, 160, 192, 208 and 224, plus JPEG, brightness and rotation variants.

- Ambiguous cases evaluated: 37 development, 37 validation, 37 locked holdout (111 total).
- E2 raw status before guard: `marked` for all 111.
- No case was `empty` or `review` before the safety layer.
- Center-disk mean tracked the rendered gray: 64 to 224.
- JPEG-80 gray-144 center mean: approximately 144.006.
- Brightness-0.90 gray-144 center mean: 130.
- Guarded outcome: 111/111 `review`; 0 auto-marked; 0 auto-empty.

## Why E2 marks the gray disk

Frozen C4 compares the centre disk to a ring background. For a full gray disk:

- The disk is materially darker than the white ring.
- The C4 local-fill criterion is satisfied across the disk.
- Contrast is far above the marked threshold.

The fill is geometrically complete, so C4 has no reason to treat it as partial. The defect is not rasterization or registration; it is that a deliberately gray full disk is outside E2's ambiguity model.

## Clear-population separation

Development measurements using the centre disk at `0.7 x bubbleRadius`:

| Population | Samples | Centre-mean range |
|---|---:|---:|
| Clear marked (black) | 1,264 after valid filtering | 0 to 0.856 |
| Clear empty (white) | 4,299 | 230 to 255 |
| Ambiguous gray | 37 | 64 to 224 |

The clear and ambiguous populations separate completely in centre mean. This justifies a guard, but the guard must remain outside E2.

## Root cause

- Gray-fill definition: intentionally a full disk of mid-gray.
- C4 feature behaviour: full-disk local fill plus high contrast yields `marked`.
- No independent ambiguity check existed outside E2.
- Rendering, normalization and sampling are not the primary cause; the same result occurs across JPEG, brightness and rotation variants.

## Artifact

`diagnostics/P021_DEV_GUARD_FEATURES.json`
