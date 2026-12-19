# Night 04 Scan and Crop Display

## Implementation

`ScanReviewView` loads:

- original sheet evidence from `app.getSheetImagesByResult(result.id)`
- per-review crop from `app.getReviewCropsByReview(item.id)`

It renders `<img>` elements for data URLs or Blob object URLs. Object URLs are tracked and revoked in `destroy()`. Missing evidence shows honest “No original scan…” / “No question crop…” text.

## Browser evidence

The Night 04 populated workflow seeded a clearly labelled **SYNTHETIC TEST SCAN** SVG as the original and **SYNTHETIC CROP** as the review crop.

- `sheetEvidence = 1`
- `cropEvidence = 1`
- total review evidence images = 2
- 360/375/390 mobile recheck: 2 images visible, zero horizontal overflow

Screenshots: `evidence/03-review-before.png`, `evidence/mobile-review-360.png`, etc.

## Not tested

- Real camera/scan image lifecycle (no physical scan was fabricated or claimed).
- Large image memory/object-URL pressure.
- Broken/corrupt image blob error rendering.
- Crop-to-question geometric validation.
- Original image preservation after a correction beyond the fact that review writes only the result record.

## Classification

Synthetic original + crop display: **PASS**. Real camera evidence lifecycle: **NOT TESTED**.