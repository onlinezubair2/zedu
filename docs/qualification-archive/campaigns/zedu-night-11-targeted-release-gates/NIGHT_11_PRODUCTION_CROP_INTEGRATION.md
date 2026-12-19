# Night 11 Production Crop Integration

## Workflow trace

1. **Image entry:** `scan-view` and `scan-bulk-view` accept a camera still, selected image, or rendered PDF page.
2. **Original preservation:** the original pixels are encoded and persisted through `app.saveSheetImage` **before recognition**, with `sheetId`, dimensions, template and registration.
3. **Recognition:** `decodeSheet` / `readAdmSheet` resolves ADM geometry from the QR and the template-to-scan homography from the four markers. It produces question reads, review items and registration diagnostics.
4. **Grading:** `_gradeAll` builds and persists the result, then associates the original image by setting `resultId`.
5. **Crop generation:** the new production caller `app.generateReviewCrops` is invoked by both `scan-view` and `scan-bulk-view` after result/image association.
6. **Persistence:** `buildReviewCropDescriptors` maps existing bubble centres through the existing homography; each crop is encoded as PNG and written to `reviewCrops` with `reviewId`, `resultId`, `imageId`, question, option, rectangle and blob.
7. **Review retrieval:** `scan-review-view` retrieves the original image and crops by result/review and renders blob URLs; `destroy()` revokes them.

## Safety properties

- No recognition threshold, algorithm, marker geometry, E2, C4 or experimental candidate was changed.
- Crop coordinates use the same geometry and homography used for recognition.
- Deterministic crop IDs (`crop-<reviewId>`) prevent duplicate records on re-grade.
- Missing image, missing homography, unknown template, non-numeric question and invalid rectangles are skipped without blocking grading.
- Original image is never overwritten by a crop.
- Crop failure is best-effort and does not roll back the result.

## Verification

- Unit: `tests/review-crops-selftest.js` (13 assertions).
- Browser integration: `tests/crop-lifecycle-browser.mjs` generated 2 crops, persisted both with the correct result/image/question, retrieved 2 in review before and after reload, and retrieved 2 plus the original after browser restart.
- The browser test seeds a synthetic original image and calls the real app controller and real review route. It does **not** claim end-to-end recognition from a camera or scanned paper.
