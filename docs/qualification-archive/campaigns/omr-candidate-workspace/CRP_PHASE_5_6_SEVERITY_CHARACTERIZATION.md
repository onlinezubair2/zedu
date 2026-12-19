# ZEDU-OMR-CRP-01 — Phase 5.6 Severity Characterization

**No duration metric is used.**

| Parameter | Values used | Observed effect |
|---|---|---|
| Light mark | 150, 160, 170 | baseline false-empty; v3 correct |
| Answer shadow | 0.45, 0.90 | severe shadow stresses empty/light separation |
| Rotation | 2°, 3°, 5° | tested upstream path still detected |
| Perspective | 0.02, 0.03, 0.04 | tested upstream path still detected |
| Global noise | 6, 8 | did not defeat upstream in tested cases |
| QR degradation | occlusion, blur, low contrast | occlusion caused QR failure; others passed |
| Marker degradation | occlusion, blur, low contrast | occlusion caused marker failure; others passed |

These are diagnostic generator values, not calibrated severity bands or physical-equivalence claims. Stronger occlusion/partial degradation and combined failures remain untested.
