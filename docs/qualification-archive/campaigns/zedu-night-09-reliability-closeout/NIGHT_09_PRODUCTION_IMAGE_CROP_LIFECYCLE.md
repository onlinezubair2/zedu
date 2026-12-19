# Night 09 Production Image and Crop Lifecycle

## Implemented / verified

- Original scan Blob persistence through `sheetImages`.
- Result/image association.
- Review retrieval and display of original and crop.
- Synthetic original + crop: 2 images displayed; mobile 360/375/390 zero overflow.
- Object URLs tracked and revoked on destroy.

## Missing

- No production caller of `putReviewCrop`.
- No automatic crop generation from recognition/registration.
- No real camera path exercised.
- No crop persistence after a genuine scan.

## Separated scope

- Original-image import/persistence: **PARTIAL/PASS synthetic**.
- Crop generation/persistence: **INCOMPLETE**.
- Review display: **PASS synthetic**.
- Real camera: **NOT TESTED**.

## Classification

`INCOMPLETE` for production crop lifecycle; no camera qualification claimed.