# P0.17 Specification Audit

**P0.16 reference file hash:** `C5D40EF027A91DA517578FC0ADAC152720361AFE34F4FFB4C80C968718915124` — matches `P016_INTEGRITY_MANIFEST.json`.

## Verified
- Page 210×297 mm; 2480×3508 px; effective DPI x≈299.96, y≈300.0.
- 50 questions, 200 answer bubbles, 10 identity columns, 100 identity bubbles.
- All independently calculated answer/identity coordinates match P0.16 reference to 0 residual.
- Four marker IDs/roles; QR payload exact; SVG contains 300 circles and experimental watermark.
- Ground truth has 50 questions.

## Critical defect
**Identity-grid/bottom-left-marker collision.** Identity column 0 is at x=28 mm; bottom-left marker ID 3 is centered at (25,272) with 14 mm square (x 18–32, y 265–279). Identity digit rows 8, 9 and 0 at y 265/270/275, x 28, radius 1.8 overlap marker 3.

This is a critical layout contradiction. The P0.16 structural test did not include marker-to-identity collision detection.

## Other unresolved issues
- “6 mm answer bubble spacing” is the centre pitch; edge gap is 1 mm. With ±0.5 mm print tolerance, nominal gap can collapse. Bubble position tolerance is not specified.
- Marker quiet zone/reserved region is not defined; prototype displays 18 mm including quiet zone while spec states 14 mm black marker.
- QR version, error correction and quiet-zone requirements are not specified.
- Identity fields have no printed labels/group separators; leading-zero and empty/multiple-mark policy are not fully specified.
- Page pixel rounding and pixel-centre convention are not explicitly defined.
