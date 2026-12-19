# Night 11 Implementation Log

## Added

- `src/services/review-crops.js`: descriptor builder using existing ADM geometry/homography.
- `App.generateReviewCrops`: renders and persists review crops from the original image.
- Production crop callers in `scan-view` and `scan-bulk-view` grade paths.
- Saved-result id association for images/crops.
- Development-only app reference for browser workflow tests.
- Night 11 preflight guard and lifecycle/export tests.

## Export fixes

- JSON now exports `maxMarks`, section/subject totals and outcomes from the persisted grade-scan shape.
- JSON now exports exam lock, class identity, grade distribution, mean/median, review history and latest decision.
- Started XLSX max-marks column.
- Review audit now honors explicit `pending-review` and exports lock/history/latest decision.

## Safety

- No OMR threshold, geometry, marker, E2, C4 or ADM-X50-v3 changes.
- No Git mutation.
- No earlier workspace writes; Night 10 workflow was not copied.
- Night 08 remains unrecoverable and is disclosed.

## Findings

- PDF Arabic/Chinese rendering is garbled under the current standard font. This is a remaining software export defect, not a human-inspection issue.
