# P0.18 Revised ADM Geometry Specification

**Specification:** `ADM-X50-v2`  
**Version:** `2.0.0`  
**Status:** `DESIGN_PROPOSED` — revised, independently verified structurally, not physically validated.  
**Template ID:** `tpl-ADM-X50-v2`  
**QR payload:** `ZEDU|tpl-ADM-X50-v2|V02|Q50|ABCD|M00`

## Corrections from P0.16
- Identity-grid origin moved from `(28,230)` to **`(40,230)` mm**, clearing the bottom-left marker reserved zone.
- Markers moved to centres `(27,27),(183,27),(183,270),(27,270)` mm; black 14 mm + 2 mm quiet per side = **18 mm reserved**.
- Answer option pitch increased from 6 mm to **7 mm**; 5 mm bubbles → 2 mm nominal edge gap.
- QR fully specified as **version 3, EC M, 29 modules, 4-module quiet zone, 37 total modules**, 22 mm → 0.5946 mm/module.
- Identity labels ROLL / TEST ID / SET and group separators added.
- New version/template/QR version IDs; no historical ADM compatibility claim.

## Layout
- A4 210×297 mm; 2480×3508 px at 300 dpi; origin top-left; +x right; +y down.
- Margins 15 mm.
- Markers: IDs 0 TL, 1 TR, 2 BR, 3 BL; black 14 mm, reserved 18 mm.
- QR: 22×22 mm at (150,45).
- Answer grid: origin (28,100) mm; 5 columns × 10 rows; A–D; column pitch 32 mm; row pitch 12 mm; option pitch 7 mm; bubble diameter 5 mm.
- Identity grid: origin (40,230) mm; 10 columns × 10 digits; column pitch 8 mm; row pitch 5 mm; bubble diameter 3.6 mm; groups 5 Roll / 3 Test ID / 2 Set; digit order 1..9,0.
- Labels at y=225; identity rows 230–275.
- Version marker/watermark on prototype.

## Tolerance contract
- Bubble diameter 5.00 ±0.15 mm.
- Bubble centre position ±0.20 mm.
- Print scale ±0.5% of pitch.
- Page distortion allowance ±0.20 mm.
- Minimum worst-case edge clearance: **1.0 mm**.
- Calculated worst-case option gap: **1.215 mm** → pass.
- Marker black 14 ±0.2 mm; reserved 18 mm; marker centre ±0.15 mm.
- QR module size ≥0.5 mm; actual 0.5946 mm.

## Invalid conditions
Missing/duplicate/unknown markers; wrong QR/template/version; marker-reserved region collision; bubble/reserved-region collision; wrong counts/order; out-of-page; QR module <0.5 mm; page/raster mismatch; unsupported tolerance.
