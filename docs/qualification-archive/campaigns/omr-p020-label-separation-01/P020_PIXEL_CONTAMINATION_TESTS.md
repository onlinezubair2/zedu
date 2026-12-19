# P0.20 Pixel Contamination Tests

## 1. P0.18/P0.19 contamination baseline

See `P020_CONTAMINATION_FORENSICS.md`.

- Answer glyph dark fraction inside sampling: 5.67%.
- Identity glyph dark fraction inside sampling: 2.58%.
- Answer glyph maximum radial extent: 0.995 mm against a 1.750 mm sampling radius.
- Identity glyph maximum radial extent: 0.741 mm against a 1.260 mm sampling radius.
- Contamination persisted across ±0.5 px fractional translation.
- Contamination persisted at 0.5x, 1x and 2x raster scales.

## 2. P0.20 label-bbox clearance

Automated rectangle-to-sampling-disk checks were run for all 83 labels against all 300 bubbles.

| Label class | Count | Minimum gap | Required margin | Result |
|---|---:|---:|---:|---|
| Answer option legend | 20 | 5.250 mm | 1.000 mm | PASS |
| Question number | 50 | 3.750 mm | 1.000 mm | PASS |
| Identity row legend | 10 | 4.025 mm | 0.750 mm | PASS |
| Identity group header | 3 | 4.240 mm | 0.750 mm | PASS |

Labels below required margin: 0 of 83.

## 3. Pixel-level blank-render checks

The blank P020 sheet was rendered at 1240x1754, 2480x3508 and 4960x7016. For each bubble, the frozen E2 sampling disk was checked for dark pixels (`gray < 128`).

| Raster width | Dark pixels inside sampling | Bubbles with dark sampling pixels |
|---:|---:|---:|
| 1240 | 0 | 0 |
| 2480 | 0 | 0 |
| 4960 | 0 | 0 |

At 2480, the frozen adapter was also run on all 300 blank bubbles: 300/300 `empty`, zero review, zero marked.

## 4. Artifacts

- `diagnostics/P020_GEOMETRY_CHECKS.json`
- `diagnostics/P020_blank_render_1240.png`
- `diagnostics/P020_blank_render_2480.png`
- `diagnostics/P020_blank_render_4960.png`
- `diagnostics/answer_empty_q1b_overlay.png`
- `diagnostics/identity_empty_col0_row2_overlay.png`

## Conclusion

Label contamination in the recognition sampling regions is eliminated in the revised geometry. This conclusion is limited to rendered synthetic images; physical print and camera effects remain untested.
