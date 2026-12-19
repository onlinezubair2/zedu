# P0.18 QR Technical Specification

- Payload: `ZEDU|tpl-ADM-X50-v2|V02|Q50|ABCD|M00`
- Encoding: byte mode, ASCII.
- Version: **3**.
- Error correction: **M**.
- Module count: **29×29** data+EC modules.
- Quiet zone: **4 modules** each side.
- Total footprint modules: **37×37**.
- Physical region: **22×22 mm**.
- Module size: **0.5946 mm** (≈7.02 px at 300 dpi).
- Minimum allowed module size: 0.5 mm.
- Payload fields: fixed `ZEDU`; template `tpl-ADM-X50-v2`; version `V02`; question count `Q50`; options `ABCD`; mode `M00`.
- Region position: (150,45) to (172,67) mm.
- Clearances: right marker reserved starts x174 (2 mm); top marker reserved ends y36 (9 mm to QR).
- Unknown/unsupported fields or version mismatches must reject the sheet.
