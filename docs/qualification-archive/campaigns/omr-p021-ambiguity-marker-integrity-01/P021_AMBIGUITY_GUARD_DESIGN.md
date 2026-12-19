# P0.21 Ambiguity Guard Design

## Design

Independent post-processing safety layer:

`P021-PHOTOMETRIC-AMBIGUITY-GUARD`, version `1.0.0`.

For each answer bubble:

1. Keep E2's raw status and measurements.
2. Compute the mean grayscale value of the centre disk at `0.7 x bubbleRadius` from the rectified image.
3. If E2 is `marked` and `centreMean > 16`, override to `review`.
4. If E2 is `empty` and `centreMean < 227`, override to `review`.
5. Otherwise preserve E2 status.
6. Identity bubbles and multi-mark presence are not collapsed.

The guard does not alter E2, C4, the P0.12 adapter, thresholds, or sampling geometry.

## Threshold derivation

Development-only data:

| Population | Samples | Centre-mean range |
|---|---:|---:|
| Clear marked | 1,264 | 0 to 0.856 |
| Clear empty | 4,299 | 230 to 255 |
| Ambiguous gray | 37 | 64 to 224 |

Chosen parameters:

- `markedMeanMax = 16`: 15.1 above the highest clear-marked mean; 48 below the lowest ambiguous mean.
- `emptyMeanMin = 227`: 3 above the highest ambiguous mean (224); 3 below the lowest clear-empty mean (230).

No invented confidence values are used. The rule is a direct photometric ambiguity check.

## Freeze

Frozen before validation:

- Guard module SHA-256: `3A6A1DE479FBCAEEB707A4B31EFEC42B2A874CA26BA23825275C0514223169C5`
- Marker module SHA-256: `80556B6DD3406699BDF89BC5093668B0A5E018C0051B7BF82D745925CADEF6C3`
- Evaluator SHA-256: `C8CB47DC02E4A9B79C3D1F5E775A42EB9D9D8E10C5D64C2C493E7FD84FD0655E`
- Frozen parameter record: `diagnostics/P021_FROZEN_PARAMETERS.json`

## Development result

- 37/37 ambiguous cases routed to review.
- 0 clear reviews.
- 1,410/1,410 clear marked correct.
- 4,626/4,626 clear empty correct.

## Limitations

- The thresholds are derived from synthetic rendering and are not physically validated.
- A real print/camera pipeline may shift the clear-empty mean toward the guard boundary; the 3-unit margin is tight evidence, not a production margin.
- Gray intensities outside the tested 64-224 range are not claimed.
