# P0.17 Risk Register

| Risk | Severity | Status | Required action |
|---|---|---|---|
| Marker 3 overlaps identity column 0 (digits 8/9/0) | CRITICAL | CONFIRMED | Revise identity-grid position or marker layout |
| 6 mm answer pitch leaves only 1 mm edge gap | HIGH | UNRESOLVED | Define bubble position tolerance; check ±0.5 mm worst case |
| Marker quiet zone/reserved region undefined | HIGH | UNRESOLVED | Define black size vs quiet/reserved area |
| QR version/EC/quiet-zone/module size undefined | HIGH | UNRESOLVED | Specify and verify QR print requirements |
| Identity column labels/group separators absent | MEDIUM | UNRESOLVED | Add printed labels/separators |
| Leading-zero/empty/multiple-mark rules incomplete | MEDIUM | UNRESOLVED | Define identity decoding policy |
| Page pixel-centre convention not explicit | LOW | UNRESOLVED | Document raster convention |
| No physical print/camera validation | HIGH | OPEN | Print/scan qualification after revision |

No implementation prototype should proceed until the critical collision is corrected.
