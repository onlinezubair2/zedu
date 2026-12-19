# ZEDU-OMR-CRP-01 — Phase 5.10 Targeted Upstream Experiment Register

**No duration metric is used.**

| Experiment | Question | Result |
|---|---|---|
| P60-RS-01/03/05/07 (0.85) | Does QR survive while markers fail? | QR 4/4 pass; markers 1 each; registration fail |
| P60-RS-02/04/06/08 (0.70) | Is the boundary below 0.85? | QR 0/4; markers 1 each |
| P59-RS-01/03/04 (0.50/0.35) | Does stronger downsampling fail upstream? | QR/markers/registration fail |
| P59-RS-02 (quantize 16) | Is quantization alone sufficient to fail? | pass |
| P59-BASE-04 (0.70 + answer degrade) | Does answer degradation move the boundary? | QR/markers fail upstream |
| P60-BASE-01..04 | New answer-area generalization without resampling | 4/4 evaluable; baseline 500 FE; snapshot 0 |

## Control logic
- The 0.85 vs 0.70 matrix isolates the resampling factor on all four templates.
- QR and marker outcomes are recorded separately; marker failure precedes registration failure at 0.85.
- Quantization 16 is a separate control and passes.
