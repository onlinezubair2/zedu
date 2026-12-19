# ZEDU-OMR-CRP-01 — Phase 4 Failure-to-Acceptance Traceability

**No duration metric is involved.**

| Failure mechanism | Phase 3 condition | Production stage | Ground-truth field | Primary metric | Acceptance linkage | Evidence class | Partition | Blocking gate |
|---|---|---|---|---|---|---|---|---|
| Interior fill inflation | C01, C02, C03 | sampling/classification | bubble mark state | false-filled/false-empty, silent error | G-01/G-02/G-03 | synthetic + physical | dev/val/holdout | Yes if silent |
| Outline contamination | C07 | sampling | bubble interior/outline | fill/annulus diagnostics; false-filled | G-02 | synthetic diagnostic | dev | No unless silent |
| Shadow contamination | C01, C04, C06, C08 | sampling/classification | mark state + illumination | false-filled, review, subgroup | G-01/G-02/G-04 | synthetic + physical | all | Yes for silent |
| Background variation | C05, C06 | sampling | paper/background | false-filled, subgroup | G-02 | synthetic + physical | all | Yes for silent |
| Noise sensitivity | C01, C02, C03 | sampling/classification | mark state | false-filled/false-empty; review | G-01/G-02/G-03 | synthetic + physical | all | Yes for silent |
| Partial-mark sensitivity | C01, C03, C06 | classification | physical mark state | false-empty, false-filled | G-01/G-03 | synthetic + physical | all | Yes for silent |
| Erasure sensitivity | C03 | classification | erased/residual state | false-empty, review | G-01/G-03/G-04 | synthetic + physical | all | Yes for silent |
| Quantization sensitivity | C02, C05 | sampling/classification | mark state | false-filled, subgroup | G-02 | synthetic + physical | all | Yes for silent |
| Geometry/registration error | C04, C07 | QR→ADM→registration | independent coordinates | offset/scale/residual; false decisions | G-11/G-12 | synthetic + physical | validation/holdout | Yes |
| QR/ADM mapping failure | C04, C07 | decode/map | QR/template identity | decode/mapping success; sheet failure | G-11/G-12 | synthetic + physical | validation/holdout | Yes |
| Multiple-mark ambiguity | C02, C08 | selection/review | physical + intended response | multiple-mark detection; review; silent answer | G-05 | synthetic + physical | all | Yes (academic gate) |
| Downstream answer-selection error | end-to-end | selection/scoring | selected answer set | question silent error | G-01/G-04/G-14 | production | holdout | Yes |
| Review-routing failure | all | review | required-review label | correct/incorrect review; missed-review | G-04 | all | all | Yes |
| Silent acceptance | all | classification/selection | truth vs auto decision | silent-error rate | G-01 | all | holdout/physical | Yes |
| Processing/import failure | C04, C05 | import/decode | failure reason | failure count; not empty | G-13 | production | validation/holdout | Yes if silent |
| Ground-truth defect | all | evaluation | label + adjudication | exclusion/reporting | G-06 | all | all | Yes (NOT EVALUABLE) |
| Base-sheet leakage | all | evaluation design | baseSheetId/partition | independent counts; partition audit | G-07 | all | all | Yes (INVALID) |
| Holdout contamination | all | evaluation governance | holdout manifest | no metric; integrity audit | G-08 | all | holdout | Yes (BLOCKED) |

## Minimum coverage
Every Phase 2 failure class is represented above. Metrics without an existing numeric threshold are reported diagnostically; no new threshold is introduced.
