# ZEDU-OMR-CRP-01 — Phase 5.8 Stronger QR Degradation Report

**No duration metric is used.**

| Condition | Result |
|---|---|
| Center occlusion 25/35/45% (P57) | QR failed all three |
| Edge occlusion 25% left/right/top/bottom (P58) | QR decoded all four |
| Edge occlusion 25% + 3° rotation (P58) | QR decoded |
| lowcontrast30 (P58) | QR decoded |
| blur3 (P58) | QR decoded |
| noise80 (P58) | QR decoded |

## Findings
- QR failure is position-sensitive: center occlusion at 25% already failed, while 25% edge occlusion passed in the tested cases.
- Stronger contrast/blur/noise modes still decoded in this matrix.
- QR failure remains an upstream processing failure, not a bubble error.
- No universal occlusion boundary is claimed from synthetic fixtures.
