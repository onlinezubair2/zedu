# P0.20 Contamination Forensics

## Finding

The P0.19 review problem is real vector/raster contamination, not a registration-only defect.

The P0.18 prototype prints each answer option letter `A-D` inside its answer bubble and each identity digit inside its identity bubble. The frozen E2 adapter samples a centred disk at `0.7 x bubbleRadius`. The glyphs fall inside that disk.

## Representative measurements

Source: `P019/fixtures/ADMX50-S01.png` at 2480x3508, 300 DPI.
Sampling fraction: `0.7`.

### Empty answer bubble Q1 B

| Item | Value |
|---|---:|
| Bubble centre | 413.386, 1181.102 px |
| Bubble radius | 29.528 px / 2.500 mm |
| E2 sampling radius | 20.669 px / 1.750 mm |
| Dark glyph pixels inside sampling disk | 76 |
| Sampled pixels | 1,341 |
| Dark fraction inside sampling | 5.67% |
| Glyph maximum radial extent | 11.747 px / 0.995 mm |
| Glyph clearance to sampling boundary | 8.922 px / 0.755 mm |
| Glyph bounding box | x 409-418, y 1180-1192 px |

### Empty identity bubble ROLL column 1, digit 2

| Item | Value |
|---|---:|
| Bubble centre | 472.441, 2775.591 px |
| Bubble radius | 21.260 px / 1.800 mm |
| E2 sampling radius | 14.882 px / 1.260 mm |
| Dark glyph pixels inside sampling disk | 18 |
| Sampled pixels | 698 |
| Dark fraction inside sampling | 2.58% |
| Glyph maximum radial extent | 8.757 px / 0.741 mm |
| Glyph clearance to sampling boundary | 6.125 px / 0.519 mm |
| Glyph bounding box | x 470-474, y 2776-2784 px |

Both glyphs are fully inside the recognition sampling disk. The answer glyph has 0.755 mm of radial clearance to the sampling boundary; the identity glyph has 0.519 mm. This is contamination by construction.

## Fractional-pixel translation

Bilinear sampling was evaluated at offsets from -0.5 to +0.5 px in both axes.

- Answer empty-glyph fill stayed between 0.0625 and 0.0626.
- Identity empty-glyph fill stayed between 0.0372 and 0.0377.
- The glyph never crossed the sampling boundary.

The contamination remains throughout the fractional translation range. The P0.19 review sensitivity is caused by a glyph already inside the sampling region, with subpixel registration moving the measured value across E2's review boundary.

## Rasterization scale

The P0.18 blank prototype was rendered at 1240x1754, 2480x3508 and 4960x7016.

| Raster width | Answer dark fraction | Maximum radial extent | Sampling radius |
|---:|---:|---:|---:|
| 1240 | 4.78% | 5.706 px | 10.335 px |
| 2480 | 5.67% | 11.747 px | 20.669 px |
| 4960 | 4.92% | 24.801 px | 41.339 px |

Normalized maximum radial extent is approximately 0.49 mm, 0.99 mm and 2.10 mm across a 2x scale range; the glyph remains inside the sampling region. This is not a one-resolution raster artifact.

## Visual evidence

- `diagnostics/answer_empty_q1b_overlay.png`
- `diagnostics/identity_empty_col0_row2_overlay.png`
- `diagnostics/p018_blank_1240.png`
- `diagnostics/p018_blank_2480.png`
- `diagnostics/p018_blank_4960.png`
- `diagnostics/P020_CONTAMINATION_NUMERIC.json`

Blue = bubble boundary. Red dashed = E2 sampling boundary. The printed glyph is inside the red boundary.

## Conclusion

The P0.19 review count is explained by in-bubble labels. A layout fix must remove every label from every sampling region. Moving labels by a small arbitrary offset is not sufficient; the exclusion geometry must be explicit and tested.
