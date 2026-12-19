# Repository Recognition Pipeline Map

**Source:** `D:\REA cloned apps\evalBee v2` (read-only)  
**Purpose:** identify the actual production scan path, not a similarly named spike.

## 1. Production call sequence

```
UI / scan dispatch
  -> src/services/scan-decoder.js : decodeSheet(imageData, opts)
      -> src/services/qr-decode.js : decodeSheetQr(imageData)
      -> src/services/qr-decode.js : parseZeduPayload(qr.text)
      -> if schema === 'M00':
           src/services/adm-reader.js : readAdmSheet(imageData, undefined, opts)
             -> src/services/qr-decode.js : decodeSheetQr (again)
             -> src/services/adm-reader.js : resolveAdmTemplate(qr)
                  -> src/services/adm-sheet.js : buildAdmGeometry(templateId)
             -> src/services/aruco-fiducials.js : detectMarkers(imageData)
             -> src/services/adm-reader.js : fitAdmHomography(markers, geometry)
             -> src/services/adm-reader.js : homographyScale(H)
             -> src/services/sheet-intake.js : toGrayscale(imageData)
             -> per answer bubble:
                  applyHomography(H, template coordinate)
                  src/services/omr-reader.js : innerFillRatio(...)
                  src/services/mark-confidence.js : routeQuestion(...)
                  src/services/mark-confidence.js : bandBubble(...)
             -> identity roll / test ID / set grids:
                  src/services/adm-reader.js : readIdentityGrid(...)
                  src/services/mark-confidence.js : readDigitColumn / assembleNumeric
             -> src/services/mark-confidence.js : sheetAnomalies(...)
```

## 2. Exact modules and roles

| Stage | File / function | Input -> output | Known boundary |
|---|---|---|---|
| Scan dispatch | `scan-decoder.js` `decodeSheet` | imageData -> `{ok,schema,templateId,result,qr,reviewItems}` | Unsupported schemas fail closed |
| QR identity | `qr-decode.js` `decodeSheetQr`, `parseZeduPayload` | imageData -> QR text + `{schema,templateId}` | QR must decode before geometry can be resolved |
| Template geometry | `adm-sheet.js` `buildAdmGeometry` | template id -> geometry manifest | Shared with renderer; **not an independent oracle** |
| Marker detection | `aruco-fiducials.js` `detectMarkers` | imageData -> markers + status | Requires four marker set |
| Registration | `adm-reader.js` `fitAdmHomography`, `homographyScale` | markers + geometry -> `H`, radius scale | Errors here invalidate every downstream bubble result |
| Grayscale | `sheet-intake.js` `toGrayscale` | RGBA/gray -> grayscale | Orientation/EXIF happens outside this service |
| Bubble sampling | `omr-reader.js` `innerFillRatio` (used by `adm-reader.js` `sample`) | gray + mapped center/radius + threshold -> fill ratio | Fixed inner region, border excluded |
| Banding | `mark-confidence.js` `bandBubble` | fill -> `empty` (`<=0.09`), `review` (`0.09-0.14`), `marked` (`>=0.14`) | Fixed absolute bands; no local background normalization |
| Question routing | `mark-confidence.js` `routeQuestion` | option fills -> question state/selection | Margin review at `MARGIN_MIN=0.05` |
| Identity grids | `adm-reader.js` `readIdentityGrid`; `mark-confidence.js` `readDigitColumn`, `assembleNumeric` | digit bubbles -> number/text | Blank/ambiguous goes to review |
| Sheet anomalies | `mark-confidence.js` `sheetAnomalies` | unattempted share, ink share -> review reasons | Does not correct individual bubble errors |
| Result assembly | `adm-reader.js` `readAdmSheet` | reads + reviewItems + diagnostics | `status=pending-review` if any review item |
| Scoring | downstream scoring modules | read result + key -> score | Recognition ambiguity must not silently become a definitive answer |

## 3. Key constants
- `omr-reader.js`: `BORDER_EXCLUSION = 0.3`.
- `mark-confidence.js`: `EMPTY_MAX = 0.09`, `MARKED_MIN = 0.14`, `MARGIN_MIN = 0.05`, `AUTO_ACCEPT_FILL_MAX = 0.052`.
- `adm-reader.js`: answer radius from `ADM_ANSWER_BUBBLE.radiusPx * homographyScale.average`; default threshold `DEFAULT_THRESHOLD` (read source for current value).
- `adm-sheet.js`: canonical ADM geometry source for both renderer and reader.

## 4. Known failure boundaries
1. **Geometry is not independently validated.** `docs/omr-maps` is serialized from `buildAdmGeometry`; it cannot serve as an independent oracle.
2. **Sampling uses a fixed absolute band.** Shadow/brightness/contrast changes can move empty-bubble fill across `0.14` without any change in the printed mark.
3. **No per-bubble local background reference.** `innerFillRatio` counts pixels below one passed threshold; it does not normalize by the surrounding paper.
4. **Stress outputs were not persisted in the historical campaign.** The forensic reconstruction reproduced the stored metrics exactly, but future campaigns must persist per-bubble stress output.
5. **Question-level margin review is separate from bubble review.** 527 historical review outcomes were ambiguous-margin routing; 326 were bubble band-review routing.
