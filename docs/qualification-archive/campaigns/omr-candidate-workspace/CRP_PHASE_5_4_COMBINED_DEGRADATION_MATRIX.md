# ZEDU-OMR-CRP-01 — Phase 5.4 Combined Degradation Matrix

**No duration metric is used.**

| Base | Template | Pattern | Mark | Shadow | Rotation | Perspective | Blur | Contrast | Global noise | Base bubbles |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| P54-BASE-01 | S50 | alternating | 0 | 1.00 | 0 | 0 | 0 | 1.00 | 0 | 200 |
| P54-BASE-02 | S100 | allA | 0 | 1.00 | 0 | 0 | 0 | 1.00 | 0 | 400 |
| P54-BASE-03 | S150 | allB | 0 | 1.00 | 0 | 0 | 0 | 1.00 | 0 | 600 |
| P54-BASE-04 | S200 | allD | 0 | 1.00 | 0 | 0 | 0 | 1.00 | 0 | 800 |
| P54-BASE-05 | S50 | alternating | 150 | 1.00 | 4° | 0 | 0 | 1.00 | 0 | 200 |
| P54-BASE-06 | S100 | allA | 170 | 1.00 | 6° | 0 | 0 | 1.00 | 0 | 400 |
| P54-BASE-07 | S150 | allB | 0 | 0.45 | 0 | 0.03 | 0 | 1.00 | 0 | 600 |
| P54-BASE-08 | S200 | allD | 150 | 0.90 | 0 | 0.03 | 0 | 1.00 | 0 | 800 |
| P54-BASE-09 | S50 | alternating | 0 | 0.45 | 0 | 0 | 1 | 1.00 | 0 | 200 |
| P54-BASE-10 | S100 | allA | 150 | 1.00 | 0 | 0 | 0 | 0.85 | 8 | 400 |
| P54-BASE-11 | S150 | allB | 0 | 0.45 | 3° | 0.02 | 1 | 1.00 | 0 | 600 |
| P54-BASE-12 | S200 | allD | 170 | 0.90 | 3° | 0 | 0 | 1.00 | 6 | 800 |

## Coverage
- Four supported ADM templates.
- Clean, light marks, severe shadow, rotation, perspective, blur, contrast, global noise and combinations.
- QR/markers co-degraded by blur/contrast/noise/geometry; all detected in this matrix.
- No double-mark, crossed-out or unresolved single/multiple truth cases.
- Severity values are diagnostic choices, not calibrated universal ranges.
- Twelve base identities total; not sufficient for a formal population claim.
