# ZEDU-OMR-CRP-01 — Phase 5.6 QR Degradation Report

**No duration metric is used.**

## 1. Cases
- P56-BASE-05: QR occlusion.
- P56-BASE-07: QR blur.
- P56-BASE-09: QR low contrast + marker blur + answer degradation.
- P56-BASE-10: QR blur + marker low contrast + answer degradation.

Actual `decodeSheetQr`/jsQR was used; no bypass.

## 2. Results
| Base | QR mode | QR found | Downstream |
|---|---|---|---|
| P56-BASE-05 | occlusion | **no** | QR failure; ADM/recognition not evaluable |
| P56-BASE-07 | blur | yes | markers 4, registration yes, recognition evaluable |
| P56-BASE-09 | low contrast + blur regions | yes | markers 4, registration yes |
| P56-BASE-10 | blur + marker low contrast | yes | markers 4, registration yes |

## 3. Conclusion
A QR occlusion produces a genuine upstream QR failure. Tested blur/low-contrast QR conditions did not defeat the production decoder in this matrix. No QR failure was treated as a recognition success; the failure remains in the denominator accounting as `not evaluable`.
