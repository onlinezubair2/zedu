# P0.20 End-to-End Report

## Outcome

`LABEL CONTAMINATION RESOLVED — OTHER RECOGNITION ISSUES REMAIN`

The revised `ADM-X50-v3` geometry eliminates label contamination in the frozen E2 sampling regions and achieves a 100% review-clean rate on the 72 expected-clean synthetic sheets. It does not achieve safe handling of the synthetic ambiguous gray marks, and the raw ArUco detector produces occasional duplicate/spurious detections under transform variants.

## Version and scope

- New format: `ADM-X50-v3`, `3.0.0`.
- Template: `tpl-ADM-X50-v3`.
- QR: `ZEDU|tpl-ADM-X50-v3|V03|Q50|ABCD|M00`.
- Compatibility with `ADM-X50-v2`: unverified.
- Frozen E2, C4 and P0.12 adapter unchanged.
- Evidence class: synthetic only; no physical validation.

## Dataset

- 90 synthetic source sheets: 30 development, 30 validation, 30 locked holdout.
- 10 questions per answer column, 5 columns; 200 answer bubbles.
- 10 identity columns; 100 identity bubbles.
- Conditions include all-empty, single-mark, alternating, randomized, leading-zero identities, blank identities, multiple marks, ambiguous marks, fractional-pixel shifts, 0.25-1.0 degree rotations, 0.99-1.01 scaling, JPEG 60/75/80, brightness and contrast changes.
- Locked holdout was evaluated only after development and validation runs.

## Aggregate results

| Measure | Development | Validation | Locked holdout |
|---|---:|---:|---:|
| Sheets | 30 | 30 | 30 |
| QR exact | 30/30 | 30/30 | 30/30 |
| Required markers (0-3) found | 30/30 | 30/30 | 30/30 |
| Exact 4-marker sets | 26/30 | 26/30 | 26/30 |
| Extra marker detections | 3 | 3 | 3 |
| Registration max | 1.156 px | 1.156 px | 1.156 px |
| Answer correct | 1,290 | 1,290 | 1,290 |
| Blank correct | 198 | 198 | 198 |
| False-filled | 0 | 0 | 0 |
| False-empty | 0 | 0 | 0 |
| Empty-answer reviews | 0 | 0 | 0 |
| Marked-answer reviews | 0 | 0 | 0 |
| Identity exact | 28/28 | 28/28 | 28/28 |
| Identity reviews | 0 | 0 | 0 |
| Expected-clean sheets | 24 | 24 | 24 |
| Review-clean sheets | 24/24 | 24/24 | 24/24 |
| Review-clean rate | 100% | 100% | 100% |
| Special-sheet safe outcomes | 4/6 | 4/6 | 4/6 |

Across all 90 sheets, including intentionally invalid cases, 72/90 are review-clean expected-clean sheets (80%); the 18 special cases are excluded from the review-clean denominator.

Across all 90 sheets:

- 90/90 QR exact.
- 90/90 required marker sets found.
- 78/90 exact marker sets; 9 extra detections; 3 duplicate-detection sheets.
- 3,870 marked answers and 594 intentional blanks correct.
- 0 false-filled and 0 false-empty.
- 0 empty-answer reviews and 0 marked-answer reviews.
- 84/84 valid identities exact; 0 identity reviews.
- 72/72 expected-clean sheets review-clean.
- 12/18 intentionally invalid sheets handled safely.

## Acceptance criteria

| Criterion | Required | Result | Status |
|---|---:|---:|---|
| Label contamination in sampling regions | zero | zero at 0.5x/1x/2x | PASS |
| False-filled errors | zero | 0 | PASS |
| False-empty errors | zero | 0 | PASS |
| Automatic classification coverage on unambiguous synthetic answers | >= 99% | 100% (4,464/4,464) | PASS |
| Exact identity extraction on valid unambiguous identities | 100% | 100% (84/84) | PASS |
| Review-clean sheets in locked holdout | >= 95% | 100% (24/24 expected-clean) | PASS |
| Ambiguous inputs reviewed or rejected safely | required | 0/18 ambiguous questions safe | FAIL |
| Exact raw marker sets | reported | 78/90 | OTHER ISSUE |

The strong label/recognition criteria are met. The ambiguous-intensity criterion is not met, so the overall outcome is not a clean pass.

## Failure summary

1. **Ambiguous gray marks are classified as marked.**
   - Six sheets per partition, 18 ambiguous questions total.
   - A full-bubble gray (`#909090`) fill is returned as `marked`, not `review`.
   - This is a frozen-E2 intensity behavior, not label contamination.

2. **Raw marker detector emits duplicates/spurious IDs under transforms.**
   - Required markers 0-3 are found on every sheet.
   - A shift/scale artifact produces spurious ID 975 in the header area on three sheets per partition.
   - A 0.5-degree rotation produces a duplicate ID 2 on one sheet per partition.
   - Registration resolves expected IDs by first-occurrence selection; maximum residual remains 1.156 px.
   - This is outside the label-separation change and needs separate detector/registration hardening.

3. **Intentionally invalid identity/all-empty sheets are safe but not "clean".**
   - Blank identity and all-empty identity are decoded as blank, not fabricated.
   - They are excluded from the expected-clean denominator.

## Limitations

- Synthetic renderings only; no printer, paper, scanner or camera validation.
- Rotations limited to ±0.25 to ±1.0 degrees; no perspective warping.
- JPEG compression was produced by Chromium and decoded back to PNG for the pipeline.
- The 2480x3508 synthetic canvas does not model physical skew, lighting gradients or ink bleed.
- No production integration, candidate promotion or template replacement.

## Artifacts

- `P020_DEVELOPMENT_RESULTS.csv`
- `P020_VALIDATION_RESULTS.csv`
- `P020_LOCKED_HOLDOUT_RESULTS.csv`
- `P020_EVALUATION_RESULTS.json`
- `fixtures/` - 90 SVG/PNG/JSON fixtures plus manifest.
- `tests/build-fixtures.mjs`, `tests/evaluate.mjs`, `tests/geometry-checks.mjs`, `tests/forensics.mjs`
- `P020_FAILURE_FORENSICS.md`
- `P020_NEXT_DECISION.md`
