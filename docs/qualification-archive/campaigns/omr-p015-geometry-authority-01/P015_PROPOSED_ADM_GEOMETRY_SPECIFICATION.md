# P0.15 Proposed ADM Geometry Specification — Design Only

**Status:** PROPOSED, NOT AUTHORIZED, NOT AN ORACLE.

This structure is separate from the historical ADM format. It does not silently redefine existing sheets. Fields without authoritative values remain marked.

## Required fields
| Field | Required content | Status |
|---|---|---|
| Specification version | New versioned identifier; not historical v4 | OWNER_DECISION_REQUIRED |
| Page dimensions/units | Width, height, units, DPI | SOURCE_REQUIRED |
| Coordinate frame | Origin, +x/+y, rounding | SOURCE_REQUIRED |
| Printable area/margins | Bounds and reserved zones | SOURCE_REQUIRED |
| Marker identities | IDs, centres, size, orientation | SOURCE_REQUIRED |
| QR region | Location, size, payload constraints | SOURCE_REQUIRED |
| Answer grid | Origin, row/column pitch, group gaps | SOURCE_REQUIRED |
| Question layout | Count, option labels, column order | SOURCE_REQUIRED |
| Bubble geometry | Centres, radii, tolerances | SOURCE_REQUIRED |
| Identity grids | Roll, Test ID, Set positions/counts | SOURCE_REQUIRED |
| Registration references | Required markers/order | SOURCE_REQUIRED |
| Min print/scan size | Resolution and physical bounds | OWNER_DECISION_REQUIRED |
| Tolerances | Position/rotation/scale limits | OWNER_DECISION_REQUIRED |
| Invalid layouts | Rejection conditions | OWNER_DECISION_REQUIRED |

## Partial corroboration only
The `tmp-adm` S150/S200 prompts contain answer/metadata formulas. They lack authority/provenance and full marker/QR/grid definitions. They may be used as clues, not as source truth.
