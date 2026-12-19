# Night 08 Production Image and Crop Qualification

## Original image

- Production scan view persists the original scan Blob in `sheetImages`.
- Review route loads and displays the original for a result.
- Object URLs are revoked on destroy.
- Synthetic Night 08 evidence: 1 original image displayed.

## Crop

- Review route loads and displays `reviewCrops` by review id.
- Synthetic crop displayed: 1.
- No production caller of `putReviewCrop` exists; automatic crop generation/persistence remains missing.
- Mobile 360/375/390 earlier evidence: both images visible, zero overflow.

## Separated qualifications

- Original-image import/persistence: **PARTIAL/PASS in synthetic review**.
- Crop generation/persistence: **INCOMPLETE**.
- Real camera capture: **NOT TESTED**.

## Classification

`PARTIAL`: display and synthetic storage qualified; production crop lifecycle and real camera unqualified.