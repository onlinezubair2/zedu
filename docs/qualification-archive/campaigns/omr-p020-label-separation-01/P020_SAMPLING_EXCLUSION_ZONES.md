# P0.20 Sampling Exclusion Zones

## General rule

For every bubble:

1. The nominal bubble circle is the printed outline.
2. The recognition sampling region is the centred disk with radius `0.7 x bubbleRadius`.
3. No printed label, digit, glyph or decorative ink may enter the sampling region.
4. No label ink may enter the exclusion radius around the bubble.
5. The adapter and E2 sampling fraction are not modified.

## Answer bubbles

| Rule | Value |
|---|---:|
| Nominal radius | 2.500 mm |
| Sampling fraction | 0.700 |
| Sampling radius | 1.750 mm |
| Required exclusion margin | 1.000 mm |
| Exclusion radius | 2.750 mm |
| Minimum label-ink distance from centre | 2.750 mm |
| Declared print positioning tolerance | 0.500 mm |
| Declared bubble-centre tolerance | 0.200 mm |
| Declared page distortion | 0.200 mm |
| Declared scale tolerance | 0.5% |

The answer option legend and question numbers are outside `2.750 mm` from every answer bubble centre. The measured minimum label-to-sampling-boundary gap is `3.750 mm` (question numbers), which exceeds the required `1.000 mm` margin by `2.750 mm`.

## Identity bubbles

| Rule | Value |
|---|---:|
| Nominal radius | 1.800 mm |
| Sampling fraction | 0.700 |
| Sampling radius | 1.260 mm |
| Required exclusion margin | 0.750 mm |
| Exclusion radius | 2.010 mm |
| Minimum label-ink distance from centre | 2.010 mm |
| Declared print positioning tolerance | 0.500 mm |
| Declared bubble-centre tolerance | 0.200 mm |
| Declared page distortion | 0.200 mm |
| Declared scale tolerance | 0.5% |

The identity row legend and group headers are outside `2.010 mm` from every identity bubble centre. The measured minimum label-to-sampling-boundary gap is `4.025 mm` (row legend), which exceeds the required `0.750 mm` margin by `3.275 mm`.

## Tolerance stack

The largest declared rigid displacement is `0.500 + 0.200 + 0.200 = 0.900 mm`. The 0.5% scale term acts on the local separation and is less than `0.025 mm` at the smallest measured gap. The remaining answer-label clearance is therefore at least `3.750 - 0.925 = 2.825 mm`; the remaining identity clearance is at least `4.025 - 0.925 = 3.100 mm`.

Registration residual measured on the 90-sheet set was at most `1.156 px = 0.098 mm`, below the declared `0.200 mm` bubble-centre tolerance.

## Maximum permitted printed ink

- Answer bubbles: zero label ink inside the `2.750 mm` exclusion disk; only the bubble outline and optional user mark may be present.
- Identity bubbles: zero label ink inside the `2.010 mm` exclusion disk; only the bubble outline and optional user mark may be present.

## Verification

- 83 labels checked against 300 sampling disks: 0 below required margin.
- Blank P020 render at 1240, 2480 and 4960 px width: 0 dark sampling pixels across all 300 bubbles.
- Frozen E2 on the blank render: 300/300 `empty`, zero review and zero marked.
