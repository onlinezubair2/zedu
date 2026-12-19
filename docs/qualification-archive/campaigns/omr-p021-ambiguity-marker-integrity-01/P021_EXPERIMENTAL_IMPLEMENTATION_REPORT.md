# P0.21 Experimental Implementation Report

## Scope

Two isolated safety layers were implemented inside this workspace:

1. `P021-PHOTOMETRIC-AMBIGUITY-GUARD` - post-E2 review routing for answer bubbles.
2. Marker-candidate arbitration - expected-ID, spatial-plausibility and duplicate resolution before registration.

Frozen components were not modified. The P0.12 adapter receives the same rectified image and sampling coordinates as before.

## Dataset

- 96 source sheets: 32 development, 32 validation, 32 locked holdout.
- 32 conditions per partition: clear answers, multiple perturbations, gray intensities 64-224, multiple marks, duplicate marker, invalid marker ID, missing marker and spurious shift.
- All source IDs are unique across partitions; derivatives are transforms of a source sheet within its own partition only.
- Fixture manifest: `P021_DATASET_MANIFEST.json`.

## Guard design

- `centreMean > 16` on E2 `marked` -> review.
- `centreMean < 227` on E2 `empty` -> review.
- E2 `review` stays review.
- Identity results and multi-mark structure are unchanged.

Thresholds were frozen after development and before validation. See `P021_AMBIGUITY_GUARD_DESIGN.md`.

## Marker arbitration

- Allowed IDs 0-3.
- Centre within 20 mm of expected marker centre.
- Mean side 9.8-18.2 mm.
- Duplicate groups resolved by lowest centre-distance-plus-size score.
- Final four-marker set required; homography residual at most 4 px.

## Results

| Measure | Development | Validation | Locked holdout |
|---|---:|---:|---:|
| Sheets | 32 | 32 | 32 |
| Expected-clean sheets | 16 | 16 | 16 |
| Review-clean expected-clean | 16/16 | 16/16 | 16/16 |
| QR exact | 32/32 | 32/32 | 32/32 |
| Clear marked correct | 1,410/1,410 | 1,410/1,410 | 1,410/1,410 |
| Clear empty correct | 4,626/4,626 | 4,626/4,626 | 4,626/4,626 |
| Clear reviews | 0 | 0 | 0 |
| False-filled | 0 | 0 | 0 |
| False-empty | 0 | 0 | 0 |
| Ambiguous cases | 37 | 37 | 37 |
| Ambiguous auto-marked | 0 | 0 | 0 |
| Ambiguous auto-empty | 0 | 0 | 0 |
| Ambiguous reviewed | 37/37 | 37/37 | 37/37 |
| Valid marker sets accepted | 31/31 | 31/31 | 31/31 |
| Missing marker sets rejected | 1/1 | 1/1 | 1/1 |
| Incorrect marker acceptance | 0 | 0 | 0 |
| Raw candidates | 132 | 132 | 132 |
| Raw spurious | 4 | 4 | 4 |
| Raw duplicates | 1 | 1 | 1 |
| Registration max | 1.156 px | 1.156 px | 1.156 px |
| Identity exact (decodable) | 31/31 | 31/31 | 31/31 |
| Identity reviews | 0 | 0 | 0 |

Across all 96 sheets:

- 48/48 expected-clean sheets review-clean.
- 111/111 ambiguous cases reviewed.
- 4,230/4,230 clear marked and 13,878/13,878 clear empty correct.
- 0 false-filled, 0 false-empty, 0 clear reviews.
- 93/93 decodable identities exact; 0 identity reviews.
- 93/93 valid marker sets accepted; 3/3 missing marker sets rejected; 0 incorrect acceptance.
- 396 raw candidates vs 384 expected; 15 extra detections = 12 spurious + 3 duplicates; 3 missing detections.

## Limitations

- Synthetic only; no physical print or camera evidence.
- Guard thresholds are close to the synthetic brightness-0.90 clear-empty boundary; they must not be treated as production thresholds.
- Perspective is a mild CSS transform, not a calibrated camera model.
- The missing-marker sheets intentionally do not decode identity; they are reported as rejected, not as identity failures.
- Raw detector false positives remain; arbitration filters them but does not repair the detector.
