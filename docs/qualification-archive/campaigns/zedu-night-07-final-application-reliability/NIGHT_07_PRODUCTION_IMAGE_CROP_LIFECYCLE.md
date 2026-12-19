# Night 07 Production Image and Crop Lifecycle

## Actual path

- Scan view persists original image Blob in `sheetImages` with sheet/result associations.
- Review route retrieves original image and per-review crop, displays both, and revokes object URLs.
- Synthetic Night 07 evidence: one original scan + one crop, visible and mobile-safe.

## Production gap

- No production caller of `putReviewCrop` exists.
- No automatic crop generation/persistence from registration or recognition output.
- The complete real path is: camera/import → original image → result; but crop generation/persistence is not implemented in the production workflow.

## Not tested

- Real camera capture.
- Crop geometry correctness.
- Reload/browser-restart retrieval of a genuine crop.
- Cleanup lifecycle after result deletion.

## Classification

Review display and synthetic storage: **PASS**. Production crop lifecycle: **INCOMPLETE**. Real camera: **NOT TESTED**.