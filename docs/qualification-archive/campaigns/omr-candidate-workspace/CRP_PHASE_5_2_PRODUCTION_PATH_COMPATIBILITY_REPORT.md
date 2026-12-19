# ZEDU-OMR-CRP-01 — Phase 5.2 Production-Path Compatibility Report

**Status:** production-path compatibility **BLOCKED** without modifying or bypassing production logic.  
**No duration metric is used.**

## 1. Actual production path (source-inspected)
- `src/services/scan-decoder.js`: `decodeSheet` decodes the QR; only schema `M00` is dispatched to `readAdmSheet`.
- `src/services/qr-decode.js`: `decodeSheetQr` uses `jsqr` on an ImageData-like buffer; payload is `ZEDU|templateId|version|Qn|options|M00`.
- `src/services/adm-reader.js`: `readAdmSheet` resolves an ADM geometry map, requires four ArUco corner markers via `detectMarkers`, fits a homography, scales bubble radii, samples production bubble centers through `innerFillRatio`, and routes with `mark-confidence`.
- `src/services/aruco-fiducials.js`: real detection uses `js-aruco2.AR.Detector`; synthetic marker helpers provide positions/known markers for tests, not a full sheet renderer.
- `src/services/adm-sheet.js`: `buildAdmGeometry` provides the ADM template/map; it is not a complete rendered-sheet generator.

## 2. Why the historical sampler cannot be used as production evidence
The candidate runner uses `sampleQuestionsFromImage` with canonical EVB geometry. It does not decode a QR, resolve an ADM map, detect ArUco markers, fit the production homography, or use production scan intake. Its results are `synthetic_diagnostic` only.

## 3. Blocker
A production-path-compatible synthetic fixture would require all of:
1. a QR `M00` payload encoded into the image;
2. a rendered ADM template/map compatible with `buildAdmGeometry`;
3. four genuine ArUco markers detectable by `js-aruco2`;
4. registration/homography through the production detector;
5. production bubble sampling and routing.

The current candidate workspace has no authorized synthetic ADM/ArUco sheet renderer. The existing `tests/adm-reader-selftest` path injects known marker detections (`detectReady`), which **bypasses actual marker detection/registration** and is therefore not acceptable as production-path evidence. The native `canvas` module is also unavailable in this environment; even if a pixel-buffer renderer were used, marker generation/detection would still require a separately validated synthetic ADM fixture generator.

## 4. What was not done
- No production source or configuration was changed.
- No production path was bypassed and claimed as validation.
- No browser adapter was used to replace QR/ADM/registration.
- No synthetic ADM/ArUco fixture was fabricated and presented as production evidence.

## 5. Required next work
A separately authorized production-path fixture generator must:
- render a valid M00 QR and four real dictionary markers;
- use the actual `decodeSheet`/`readAdmSheet` path without injected detection;
- preserve map/template/QR versions, truth and lineage;
- keep results separate from the historical sampler.

Until then, production-path compatibility remains **BLOCKED**; no production acceptance or physical claim is possible.
