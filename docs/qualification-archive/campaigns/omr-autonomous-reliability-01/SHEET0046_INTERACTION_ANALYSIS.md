# SHEET-0046 Interaction Analysis

Historical source: `SHEET-0046`, partial mark, EVB-S50, 5 options, 250 bubbles, shadow+brightness+noise.  
Historical failures: **3,356** = 3,213 false-filled + 143 review.

## Factorial subset results at t216

| Effects present | False-filled | Review |
|---|---:|---:|
| none | 0 | 0 |
| shadow | 0 | 0 |
| brightness | 0 | 0 |
| noise | 0 | 0 |
| shadow+brightness | 3 | 0 |
| shadow+noise | 0 | 0 |
| brightness+noise | **200** | 0 |
| shadow+brightness+noise | **200** | 0 |

At t200 every variant produced **0 false-filled and 0 review**.  
At t208 the full combination produced 10 false-filled and 7 review.

## Interpretation
- The fixed marked band is the immediate decision boundary.
- The necessary interaction is **brightness reduction + noise**; shadow is not necessary.
- Individual effects are insufficient.
- A clean/no-effects control produces zero failures.
- The clean-mark control at the original effects still fails, so partial-mark style alone is not the cause.
- This is a proven high-threshold/degradation interaction for this source family.

## Remaining issue
The test uses one seed/config realizations plus the historical 40 seeds. The failure is reproducible across those realizations, but a broader source-separated severity sweep is still required before any production recommendation.
