# P0.9 Integration Architecture

**Production source:** `D:\REA cloned apps\evalBee v2` (read-only)  
**Frozen E2:** `D:\REA cloned apps\spikes\omr-c4-erased-mark-forensics-01\E2-variance-fallback.mjs`  
**Frozen C4:** `D:\REA cloned apps\spikes\omr-c4-independence-audit-01\remediation\frozen-c4.mjs`

## Production path
```
upload/image input
  -> sheet-intake.js : toGrayscale
  -> scan-decoder.js : decodeSheet
       -> qr-decode.js : decodeSheetQr
       -> adm-reader.js : readAdmSheet (M00)
            -> adm-sheet.js : buildAdmGeometry
            -> aruco-fiducials.js : detectMarkers
            -> adm-reader.js : fitAdmHomography / homographyScale
            -> per bubble: applyHomography -> sample -> innerFillRatio
            -> mark-confidence.js : routeQuestion / bandBubble
            -> identity grids: readIdentityGrid -> readDigitColumn / assembleNumeric
  -> scoring.js : scoreResult
  -> results/persistence, review, exports
```

## E2 prototype path
```
preserved 2481x3508 grayscale image
  -> frozen-c4 features(gray, templateGeometry)
  -> frozen-c4 classify(features) -> C4 state
  -> E2 applyE2(C4 state, fillAt208, contrast)
  -> bubble-level result
```

E2 has no QR/marker/registration, no confidence object, no production persistence, and no production threshold configuration. The isolated prototype is therefore not a production adapter.

## Key production files
- `src/services/scan-decoder.js`
- `src/services/adm-reader.js`
- `src/services/adm-sheet.js`
- `src/services/aruco-fiducials.js`
- `src/services/sheet-intake.js`
- `src/services/omr-reader.js`
- `src/services/mark-confidence.js`
- `src/services/scoring.js`
- `src/services/results.js`
- `src/services/review-export.js`
- `src/services/reports.js`

## Integration boundary
The actual production reader samples mapped bubble centres in arbitrary scan dimensions. E2 operates on a fixed 2481x3508 buffer with template coordinates. Direct insertion would require either a rectification adapter or an E2 refactor; neither was done.
