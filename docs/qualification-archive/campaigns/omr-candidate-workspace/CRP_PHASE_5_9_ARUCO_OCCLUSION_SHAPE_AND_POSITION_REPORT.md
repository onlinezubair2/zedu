# ZEDU-OMR-CRP-01 — Phase 5.9 ArUco Occlusion Shape and Position Report

**No duration metric is used.**

| Base | Marker condition | Markers | Registration |
|---|---|---:|---|
| P59-MK-01 | one marker corner 25% | 4 | pass |
| P59-MK-02 | one marker circle 25% | 4 | pass |
| P59-MK-03 | two markers strip 25% | 4 | pass |
| P59-MK-04 | one marker irregular 25% | 4 | pass |
| P58-MK-01/02/03/08 | one/two marker edge 25% | 4 | pass |
| P58-MK-07 | marker noise80 | 1 | fail |
| P57-MK-01/02 | full-center occlusion one/two markers | 3 / 2 | fail |

## Findings
- Tested 25% shape-specific marker occlusion did not defeat four-marker detection.
- Full-center occlusion and strong noise did produce failures.
- No three-marker substitution was observed; registration success is reported only when the production implementation actually fits.
