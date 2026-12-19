# P0.20 Failure Forensics

## 1. Ambiguous intensity marks

Condition families `ambiguous-marks` and `ambiguous-marks-wide` use a full-bubble gray fill (`#909090`) at selected questions.

Result across all partitions:

- 6 ambiguous sheets per partition; 18 ambiguous questions total.
- Every ambiguous question was returned as a single `marked` option (`unsafe-single`).
- No review or rejection occurred.
- This is not a label-contamination failure: the gray disk is deliberately inside the bubble.
- Frozen C4/E2 classifies the gray disk as a mark. The P0.20 label revision cannot change this behavior without changing recognition logic, which is out of scope.

Consequence: intentionally ambiguous marks are not safely reviewed by the current frozen pipeline.

## 2. Spurious and duplicate marker detections

Required marker IDs 0, 1, 2 and 3 were detected on 90/90 sheets. Raw exact sets were 78/90.

Per partition:

- 3 extra detections of ID 975 in the header area under fractional shift or scale.
- 1 sheet at -0.5 degrees produced a duplicate ID 2.
- Extra IDs are outside the four expected marker positions.
- Registration ignores unknown IDs and selects the first detection for each expected ID.
- After selection, maximum homography residual is 1.156 px (0.098 mm), within the 0.200 mm registration tolerance.

The spurious ID 975 is an ArUco false positive from transformed header/watermark ink, not from the answer or identity label regions. The duplicate ID 2 is a repeated detection of the same physical marker under rotation.

Consequence: the sheet geometry and label separation are not the cause. Raw marker detection still needs debouncing or geometry filtering before production use.

## 3. Intentionally invalid sheets

| Condition | Sheets | Safe outcome | Reason |
|---|---:|---|---|
| All-empty / blank identity | 1 per partition | yes | identity decoded blank; no fabricated digits |
| Blank identity only | 1 per partition | yes | identity decoded blank; no fabricated digits |
| Multiple marks | 2 per partition | yes | two marked options detected as multiple, not silently resolved |
| Ambiguous gray marks | 2 per partition | no | gray fill classified as a single marked option |

## 4. What is resolved

- No answer or identity label ink remains inside any sampling region.
- No empty-answer reviews on valid sheets.
- No marked-answer reviews on valid sheets.
- No identity reviews on valid sheets.
- No false-filled or false-empty errors on valid unambiguous questions.
- No label-driven review-clean regression under the tested transforms.

## 5. What remains

- Ambiguous ink handling in frozen E2.
- Raw marker detection false positives and duplicate detections under transforms.
- Physical print/camera validation, which has not been attempted.
