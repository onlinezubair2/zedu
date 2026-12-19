# ZEDU-OMR-CRP-01 — Phase 5.3 Registration and Homography Report

**No duration metric is used.**

## 1. Production registration
- Uses actual `fitAdmHomography(detection.markers, geometry)`.
- Uses `homographyScale` for production radius scaling.
- Uses the same detected markers returned by `detectMarkers`; no injected geometry.

## 2. Results
All eight P53 sheets:

| Stage | Result |
|---|---|
| Four markers detected | 8/8 |
| Homography fitted | 8/8 |
| Radius scale computed | 8/8 |
| Production answer centers transformed | 8/8 |

## 3. Baseline production behavior
The actual `decodeSheet`/`readAdmSheet` baseline successfully decoded all eight sheets (`decodeOk=true`), with markers and registration present. The production path is therefore exercised, not simulated.

## 4. Limitations
- All sheets are synthetic, axis-aligned ADM images.
- Perspective/rotation/scale stress is not yet covered.
- No physical camera/printer evidence.
