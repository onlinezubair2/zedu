# P0.16 Independent Coordinate Oracle

The reference oracle is `generator/reference-generator.mjs`, driven only by the explicit P0.16 specification constants. It does not import `buildAdmGeometry`, `adm-renderer`, `adm-sheet`, `docs/omr-maps`, E2, C4 or any adapter.

## Deterministic definitions
- Page: 210×297 mm; 2480×3508 px at 300 dpi.
- Marker centres: `(25,25),(185,25),(185,272),(25,272)` mm.
- QR: `(150,45)` + `22×22` mm.
- Answer `q` → column `floor((q−1)/10)`, row `(q−1) mod 10`.
- Option centre: `x = 28 + 32·column + 6·optionIndex`, `y = 100 + 12·row`.
- Identity column `c` → `x = 28 + 8·c`; digit row `r` → `y = 230 + 5·r`; digit order `1..9,0`.

## Reference artifact
`P016_REFERENCE_GEOMETRY.json` contains page, marker, QR, every answer bubble and every identity bubble, plus the reference SHA-256.

This is an independent specification oracle, not a production oracle. It has not been physically printed or scanned.
