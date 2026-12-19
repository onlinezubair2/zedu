# ZEDU-OMR-CRP-01 — Phase 5.3 ArUco Synthetic Generator Report

**No duration metric is used.**

## 1. Marker encoding
- Uses the actual `js-aruco2` `AR.Dictionary('ARUCO')` code list.
- Renders dictionary IDs 0–3 at the production `ADM_MARKERS` positions with the production marker size.
- Marker modules, black border and white quiet zone are drawn from the dictionary code; no marker coordinates are supplied to the production detector.

## 2. Detection
- Detection uses the actual production `detectMarkers` wrapper and `js-aruco2.AR.Detector`.
- No `detect` override or known-marker injection is used.
- Each of the eight P53 sheets returned **4 detected markers**.

## 3. Result
ArUco generation and actual detection succeeded on all eight synthetic sheets. This establishes synthetic marker compatibility only; it is not physical printer/camera evidence.

## 4. Files
- `harness/production-generator.mjs`
- `runs/p53-01..08/result.json` (`markersDetected=4`)
