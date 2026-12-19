# ZEDU-OMR-CRP-01 — Phase 5.6 Combined Degradation Matrix

**No duration metric is used.**

| Base | Template | Answer area | QR | Markers | Upstream result | Evaluable |
|---|---|---|---|---|---|---|
| P56-BASE-01 | S50 | clean | clean | clean | pass | yes |
| P56-BASE-02 | S100 | light + 5° rotation | clean | clean | pass | yes |
| P56-BASE-03 | S150 | light + perspective .04 | clean | clean | pass | yes |
| P56-BASE-04 | S200 | light + shadow .90 + perspective .03 | clean | clean | pass | yes |
| P56-BASE-05 | S50 | clean | occluded | clean | QR fail | no |
| P56-BASE-06 | S100 | clean | clean | occluded | 0 markers / registration fail | no |
| P56-BASE-07 | S150 | clean | blurred | clean | pass | yes |
| P56-BASE-08 | S200 | clean | clean | low contrast | pass | yes |
| P56-BASE-09 | S200 | light + shadow + perspective | low contrast | blurred | pass | yes |
| P56-BASE-10 | S100 | light + rotation + noise | blurred | low contrast | pass | yes |

## Accounting
- 10 base identities; 8 recognition-evaluable; 2 upstream failures.
- Upstream failures are `not evaluable` for recognition and are not counted as correct or incorrect bubbles.
- No double/crossed-out truth cases.
- No frozen holdout or physical evidence.
