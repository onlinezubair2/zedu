# Night 06 Image and Crop Lifecycle

## Implemented

- Original scan image persistence: scan-view saves a Blob in `sheetImages` with sheet/result association.
- Review route loads a result’s original image and per-review crops; renders as inline data/object URLs; revokes object URLs on destroy.
- Missing image/crop shows explicit fallback text.

## Gap

No production caller of `putReviewCrop` exists. Crop persistence/generation is demonstrated only by Night 06 synthetic seed data. There is no complete real capture/import → crop generation → review display path in production code.

## Tested

- Synthetic original scan + crop: 2 images displayed.
- Mobile 360/375/390: 2 images, zero horizontal overflow.
- Correction writes only result/history; original image record untouched.

## Not tested / not implemented

- Real camera capture.
- Automatic crop generation from registration.
- Crop persistence after a real scan.
- Deletion/cleanup lifecycle in the full UI.
- Browser restart image retrieval from a genuine capture.

## Classification

Review display and synthetic persistence: **PASS**. Production crop lifecycle: **INCOMPLETE**. Real camera qualification: **NOT TESTED**.