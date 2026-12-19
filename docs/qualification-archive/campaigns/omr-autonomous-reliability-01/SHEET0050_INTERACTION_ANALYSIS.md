# SHEET-0050 Interaction Analysis

Historical source: `SHEET-0050`, double mark, EVB-S25, 4 options, 100 bubbles, contrast+quantize+noise.  
Historical failures: **1,277** = 750 false-filled + 527 ambiguous-margin review.

## Factorial subset results at t216

| Effects present | False-filled | Review |
|---|---:|---:|
| none | 0 | 0 |
| contrast | 0 | 0 |
| quantize | 0 | 0 |
| noise | 0 | 0 |
| contrast+quantize | 0 | 0 |
| contrast+noise | **50** | 0 |
| quantize+noise | 0 | 0 |
| contrast+quantize+noise | **50** | 0 |

At t200 every variant produced **0 false-filled and 0 review**.  
At t208 the full combination produced 0 false-filled and 18 review.

## Interpretation
- **Contrast+noise** is sufficient to produce the 50 false-filled outcomes; quantize is not necessary.
- The double-mark style is not sufficient by itself; a clean-mark control with the original effects still fails at t216.
- The 527 historical review outcomes are question-level ambiguous-margin outcomes; the fixed `MARGIN_MIN=0.05` rule is the first review boundary for that group.
- Removing effects eliminates the failures.

## Remaining issue
The exact pairwise effect strength thresholds were not swept continuously; the subset design proves necessity/sufficiency at the configured strengths but not a general severity curve.
