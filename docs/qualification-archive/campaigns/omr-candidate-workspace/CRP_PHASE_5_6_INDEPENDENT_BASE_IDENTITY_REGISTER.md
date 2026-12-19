# ZEDU-OMR-CRP-01 — Phase 5.6 Independent Base Identity Register

**No duration metric is used.**

| BaseSheetId | Template | Pattern | Mark | Shadow | Rotation | Perspective | QR mode | Marker mode | Bubbles | Upstream evaluable |
|---|---|---|---:|---:|---:|---:|---|---|---:|---|
| P56-BASE-01 | S50 | allA | 0 | 1.00 | 0 | 0 | none | none | 200 | yes |
| P56-BASE-02 | S100 | allB | 160 | 1.00 | 5° | 0 | none | none | 400 | yes |
| P56-BASE-03 | S150 | alternating | 160 | 1.00 | 0 | 0.04 | none | none | 600 | yes |
| P56-BASE-04 | S200 | allD | 160 | 0.90 | 0 | 0.03 | none | none | 800 | yes |
| P56-BASE-05 | S50 | allA | 0 | 1.00 | 0 | 0 | **occlude** | none | 200 | **no — QR fail** |
| P56-BASE-06 | S100 | allB | 0 | 1.00 | 0 | 0 | none | **occlude** | 400 | **no — 0 markers** |
| P56-BASE-07 | S150 | alternating | 0 | 1.00 | 0 | 0 | blur | none | 600 | yes |
| P56-BASE-08 | S200 | allD | 0 | 1.00 | 0 | 0 | none | lowcontrast | 800 | yes |
| P56-BASE-09 | S200 | random | 160 | 0.90 | 0 | 0.02 | lowcontrast | blur | 800 | yes |
| P56-BASE-10 | S100 | alternating | 160 | 1.00 | 3° | 0 | blur | lowcontrast | 400 | yes |

All are new P56 base configurations, not seeds/crops/renames of P53/P54/P55 identities. Two bases are upstream-failure probes and are not counted as successful recognition observations.
