# P0.13 Registration Architecture

## Existing production registration
- `src/services/scan-decoder.js` → `decodeSheet`
- `src/services/adm-reader.js` → `resolveAdmTemplate`, `fitAdmHomography`, `homographyScale`
- `src/services/aruco-fiducials.js` → `detectMarkers`
- `src/services/homography.js` → projective solver
- `src/services/sheet-intake.js` → grayscale conversion
- `src/services/mark-confidence.js` → review/aggregation

The production path detects four ARUCO markers, fits a projective transform from marker centres, maps bubble centres/radii, and samples them. A registration failure must return review, not geometry for E2.

## Isolated registration test
Marker sheet: `D:\REA cloned apps\spikes\p0-8\marker-sheet.png`  
Expected marker centres from `p0-8/geometry.json` at 300 dpi.  
Transformations were generated independently in `tests/registration.mjs`; expected marker centres were computed from the known transformation, not from detection output.

Results:
- upright: 4 markers accepted, residual 1.35 px
- 2°: 4 markers accepted, residual 1.67 px
- 5°: 4 markers accepted, residual 1.39 px
- 10°: 2 markers, rejected
- 15°: 2 markers, rejected
- unequal scale: 4 markers accepted, residual 1.63 px
- 100 px crop: 4 markers accepted, residual 1.35 px
- one missing marker: 3 markers, rejected

## Conclusion
Upright, 2°/5°, unequal scaling and moderate crop are acceptable in this isolated test. 10°/15° lose markers at the image boundary and fail closed. Perspective, incorrect marker IDs, orientation ambiguity and degenerate registration remain incompletely tested.
