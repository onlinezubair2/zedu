# ZEDU-OMR-CRP-01 — Phase 5.3 QR/ADM Synthetic Generator Report

**No duration metric is used.**

## 1. QR generation
- Uses the existing `qrcode-generator` dependency from the production dependency tree, imported read-only by absolute path.
- Payload comes from the real `buildAdmGeometry('tpl-ADM-S50-v1').qr_payload`, e.g. `ZEDU|tpl-ADM-S50-v1|V01|Q50|ABCD|M00`.
- The QR is rendered into the production `qr_box` with a quiet zone.
- Decoding uses the actual `decodeSheetQr`/`jsQR` production implementation, not a candidate parser.

## 2. ADM generation
- Uses the actual `buildAdmGeometry` map for `tpl-ADM-S50-v1`.
- Draws the answer grid from the production coordinates; selected options are filled, empty options remain white with an outline.
- Uses the production QR payload and ADM template identity.
- No ADM coordinates are injected into the reader.

## 3. Observed results
All eight P53 sheets:

| Stage | Result |
|---|---|
| QR found | 8/8 |
| QR schema `M00` | 8/8 |
| ADM template resolved | 8/8 |
| ADM answer grid sampled | 8/8 |

No QR/ADM generation blocker remains for this template. This is synthetic compatibility only; it is not physical validation.

## 4. Files
- `harness/production-generator.mjs`
- `runs/p53-01/result.json` … `runs/p53-08/result.json`
- corresponding `truth.json` and `sheet.ppm`
