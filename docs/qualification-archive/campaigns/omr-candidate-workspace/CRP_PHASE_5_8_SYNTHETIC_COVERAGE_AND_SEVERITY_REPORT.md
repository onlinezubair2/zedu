# ZEDU-OMR-CRP-01 — Phase 5.8 Synthetic Coverage and Severity Report

**No duration metric is used.**

## Coverage
- Four ADM templates.
- Answer area: light 160/165/170, shadow .90/.95, rotation 2°/4°/6°, perspective .01–.04, blur, contrast, noise.
- QR: center occlusion 25/35/45%; edge occlusion 25% at four sides; lowcontrast30, blur3, noise80, edge+rotation.
- Markers: one/two marker occlusion; left/right/top edge 25%; shadow, blur3, lowcontrast30, noise80, perspective+occlusion.
- P58: 20 runs, 19 recognition-evaluable.

## Boundary observations
- Center QR occlusion at 25% failed; edge 25% passed.
- One/two edge-25% marker occlusion still detected four markers; marker noise80 produced one marker and registration failure.
- Marker shadow/blur/contrast passed in tested cases.
- These are synthetic diagnostic values, not physical calibration or universal severity bands.
