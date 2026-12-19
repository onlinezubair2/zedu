# P0.16 ADM Geometry Specification v1

**Specification ID:** `ADM-X50-v1`  
**Version:** `1.0.0`  
**Status:** `DESIGN_PROPOSED` — not production-approved, not independently verified, not compatible with historical ADM sheets by default.  
**Authoring record:** created in isolated P0.16 workspace from explicit layout decisions; no coordinates copied from production geometry.

## 1. Page and coordinate system
- A4 portrait: **210 × 297 mm**.
- Coordinate origin: top-left; +x right; +y down; units mm for design, 300 dpi for reference pixels.
- Reference pixels: **2480 × 3508** (mm × 300/25.4, rounded).
- Margins: 15 mm left/right/top/bottom; safe area 15–195 mm × 15–282 mm.
- Page/format version is encoded in the QR payload.

## 2. Registration markers
Four ARUCO markers, 14 mm black square, IDs/roles:
| ID | Role | Centre (mm) |
|---|---|---|
| 0 | TL | 25,25 |
| 1 | TR | 185,25 |
| 2 | BR | 185,272 |
| 3 | BL | 25,272 |

All four are required. Missing, duplicate, unknown or misordered markers invalidate registration.

## 3. QR
- Region: `x=150, y=45, w=22, h=22 mm`.
- Payload constraint: `ZEDU|tpl-ADM-X50-v1|V01|Q50|ABCD|M00`.
- Unreadable/wrong schema/wrong template/wrong version is invalid.

## 4. Answer grid
- 50 questions, 4 options A–D, 5 columns × 10 questions.
- Question mapping: column `floor((q−1)/10)`, row `(q−1) mod 10`.
- Origin (Q1:A centre): `(28,100) mm`.
- Column pitch 32 mm; row pitch 12 mm; option pitch 6 mm.
- Bubble diameter 5 mm (radius 2.5 mm).
- Option centres:
  `x = 28 + 32·column + 6·optionIndex`
  `y = 100 + 12·row`
- Questions run column-major in 5 columns of 10.

## 5. Identity grids
- Digit order top-to-bottom: `1,2,3,4,5,6,7,8,9,0`.
- Origin (digit 1 centre): `(28,230) mm`.
- Column pitch 8 mm; row pitch 5 mm; bubble radius 1.8 mm.
- Columns: 5 roll, 3 Test ID, 2 Set = 10 columns × 10 digits = 100 bubbles.
- Column order: roll columns 0–4, Test ID 0–2, Set tens/units.

## 6. Print/scan requirements
- Print at 100% / actual size; no fit-to-page.
- Print tolerance: ±0.5 mm overall; marker ±0.3 mm; bubble diameter ±0.15 mm.
- Scan: 200–600 dpi; full page; all four markers visible; no crop through markers.
- Supported initial envelope: upright, ±5° rotation design target; perspective/scale envelope to be verified; unsupported conditions must fail closed.
- These are **OWNER_APPROVAL_REQUIRED** operating values, not physical validation.

## 7. Invalid conditions
Reject/route to review for:
- missing/duplicate/unknown marker IDs;
- unreadable/wrong QR or template/version;
- bubbles outside safe area or overlapping;
- wrong question/option/identity counts;
- degenerate/out-of-bounds homography;
- insufficient resolution or cropped markers;
- version mismatch.

## 8. Status
- Design values: `SPECIFICATION_DEFINED`
- Physical print/scan limits and tolerances: `OWNER_APPROVAL_REQUIRED`
- Independent implementation verification: `UNRESOLVED` (next stage)
- Production compatibility: `UNRESOLVED`; no backward-compatibility claim.
