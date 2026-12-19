# P0.21 Marker Failure Forensics

## P0.20 raw behaviour

P0.20 reported:

- 9 spurious marker IDs.
- 3 sheets with duplicate detections.
- Required markers 0-3 were still found.
- Registration residual remained acceptable after choosing one candidate per expected ID.

The spurious P0.20 ID was 975 near the header/watermark. The duplicate was ID 2 under a small rotation.

## P0.21 raw detector results

Across 96 new sheets:

| Measure | Value |
|---|---:|
| Expected candidates at 4 per sheet | 384 |
| Missing candidates due to 3 missing-marker sheets | 3 |
| Raw candidate detections | 396 |
| Extra detections | 15 |
| Spurious candidates (invalid/implausible) | 12 |
| Duplicate candidates (same valid ID) | 3 |
| Required marker sets accepted | 93/93 valid sheets |
| Missing marker sets rejected | 3/3 |
| Incorrect marker-set acceptance | 0 |
| False accepted marker candidates after arbitration | 0 |

The 15 extras are:

- 3 spurious ID 975 detections, one per partition, under shift or scale.
- 3 invalid ID 42 detections, one per partition, from the QR-adjacent test marker.
- 3 valid ID 0 detections at an implausible location, one per partition.
- 3 duplicate ID 2 detections, one per partition, under -0.5 degree rotation.
- 3 fewer detections from the three missing-marker sheets.

## Diagnosed causes

- **ID 975:** false positive from header/watermark ink after subpixel shift or scale. It is not a sheet marker and is not spatially plausible.
- **ID 42:** intentionally added near the QR. It is a valid dictionary marker but not an allowed page marker ID.
- **Wrong-location ID 0:** intentionally added at a free page area. Its ID is allowed but its location is implausible.
- **Duplicate ID 2:** repeated raw detection of the same physical BR marker under rotation; both candidates overlap.
- **Missing ID 2:** physically covered by a white reserve-area patch; final set must reject.

## Conclusion

Raw marker detection is not trustworthy by itself. The detector can return invalid IDs, spatially implausible allowed IDs, and duplicate detections. Independent arbitration is required. The raw evidence is preserved in `P021_MARKER_RAW_CANDIDATES.csv`; the arbitration trail is in `P021_MARKER_ARBITRATION_RESULTS.csv`.
