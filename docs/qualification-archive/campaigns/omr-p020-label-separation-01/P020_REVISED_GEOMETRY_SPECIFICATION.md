# P0.20 Revised Geometry Specification

## Identity

| Field | Value |
|---|---|
| Format ID | `ADM-X50-v3` |
| Version | `3.0.0` |
| Status | `DESIGN_PROPOSED` |
| Base format | `ADM-X50-v2` / `2.0.0` |
| Compatibility with base | `UNVERIFIED` |
| Template ID in QR | `tpl-ADM-X50-v3` |
| QR version marker | `V03` |
| QR payload | `ZEDU|tpl-ADM-X50-v3|V03|Q50|ABCD|M00` |
| Watermark | `EXPERIMENTAL ADM-X50-v3 — P0.20 LABEL-SEPARATION — NOT PRODUCTION APPROVED` |

The version change is explicit because the printed label arrangement and QR payload changed. The old `ADM-X50-v2` identity is not reused.

## Preserved capacity and layout

| Item | Value |
|---|---:|
| Answer questions | 50 |
| Options per question | 4 |
| Answer bubbles | 200 |
| Identity columns | 10 |
| Identity rows per column | 10 |
| Identity bubbles | 100 |
| Answer origin | 28 mm, 100 mm |
| Answer column pitch | 32 mm |
| Answer row pitch | 12 mm |
| Answer option pitch | 7 mm |
| Answer bubble radius | 2.5 mm |
| Identity origin | 40 mm, 230 mm |
| Identity column pitch | 8 mm |
| Identity row pitch | 5 mm |
| Identity bubble radius | 1.8 mm |

## Marker and QR positions

Markers remain at centres `(27,27)`, `(183,27)`, `(183,270)` and `(27,270)` mm. Marker reserved size remains 18 mm and black size 14 mm.

QR remains at `(150,45)` mm, 22x22 mm, version 3-M, 29 modules plus a 4-module quiet zone. The payload is the new V03 payload above.

## Label layout

- Answer option legend: one aligned A-D row at `y = 93 mm`, font 3.0 mm, centred on each option column. This is 5.25 mm above the nearest answer sampling boundary.
- Question numbers: left gutter at `x = 22.5 mm`, font 2.2 mm, right-aligned. Minimum sampling gap 3.75 mm.
- Identity row legend: left gutter at `x = 34.0 mm`, font 2.2 mm, centred. Minimum sampling gap 4.025 mm.
- Identity group headers: `ROLL`, `TEST ID`, `SET` at `y = 224.5 mm`, font 2.6 mm, centred on each group. Minimum sampling gap 4.24 mm.
- Group separator lines remain at `x = 77 mm` and `x = 101 mm`, `y = 226-278 mm`.

No answer option glyph or identity digit glyph is printed inside a bubble.

## Recognition

The recognition pipeline is unchanged:

- Frozen E2 source only.
- Frozen C4 source only.
- P0.12 adapter unchanged.
- No threshold, confidence, review or sampling-fraction changes.

Registration is performed before adapter classification using the four ArUco markers. Duplicate detections are resolved by taking the first detection for each expected marker ID; unknown IDs are ignored for registration. The resulting homography rectifies the image to the 2480x3508 template before adapter sampling.

## Sampling exclusion

Answer sampling radius is `1.75 mm`; required exclusion margin is `1.0 mm`; exclusion radius is `2.75 mm`.
Identity sampling radius is `1.26 mm`; required exclusion margin is `0.75 mm`; exclusion radius is `2.01 mm`.

See `P020_SAMPLING_EXCLUSION_ZONES.md` for the full rule set.
