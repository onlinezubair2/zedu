# P0.17 Marker and QR Audit

## Markers
- Four IDs 0–3, corner roles TL/TR/BR/BL.
- Black square 14 mm; centres at 25/185 and 25/272 mm.
- Marker 3 collides with identity column 0 as documented.
- Quiet zone/reserved area is not specified. P0.16 prototype uses 18 mm display (14 mm black + quiet), but the written spec only defines 14 mm black.
- Marker-to-page margin edge clearance: 3 mm nominal; print tolerance ±0.5 mm leaves 2.5 mm.
- Marker-to-QR: no nominal overlap, but quiet zone undefined.

## QR
- Region 22×22 mm at (150,45).
- Payload `ZEDU|tpl-ADM-X50-v1|V01|Q50|ABCD|M00` is exact in reference/prototype.
- QR version, error-correction level and quiet-zone/module-size requirements are not in the written spec. P0.16 prototype used M and 4-module quiet internally but did not state this as authority.
- Module size/printability must be defined and physically verified.

**Status:** marker collision is critical; QR contract needs version/EC/quiet-zone definition.
