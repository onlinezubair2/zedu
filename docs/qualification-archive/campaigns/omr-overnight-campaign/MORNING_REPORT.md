# Overnight OMR Campaign Report

**Evidence class:** `synthetic_test`  
**Started:** 2026-12-15T20:12:16.451Z  
**Ended:** 2026-12-15T20:12:58.932Z  
**Duration:** 42.5 seconds  
**Autonomous execution:** yes — one unattended process; no owner interaction.  
**Production decision:** NO SIGNIFICANT IMPROVEMENT

## Campaign summary

- Generated sheets: **60**
- Generated images: **60**
- Recognition runs: **160**
- Experiments: **10**

## Coverage

- tuning: 20 sheets
- validation: 12 sheets
- holdout: 12 sheets
- stress: 8 sheets
- regression: 8 sheets
- Presets: EVB-S50, EVB-S25
- Option counts: 5, 4
- Mark styles: clean, light, medium, heavy, pencil, partial, uneven, erased, stray, double
- Patterns: allA, allB, allD, alternating, random, sparse, blank
- Outlines: thin, normal, thick, light
- Effects: contrast, noise, shadow, blur, quantize, brightness, glare, gamma

## Baseline versus best candidate

| Metric | Baseline | Best candidate |
|---|---:|---:|
| Candidate | baseline-t128 | threshold-176 |
| Validation accuracy | 95.59% | 100.00% |
| Holdout accuracy | 98.48% | 98.48% |
| Holdout false-filled | 0 | 0 |
| Holdout false-empty | 25 | 25 |
| Holdout review rate | 0.00% | 0.00% |
| Holdout perfect sheets | 11 | 11 |
| Holdout precision / recall / F1 | 1.000 / 0.926 / 0.962 | 1.000 / 0.926 / 0.962 |

## Best candidate

- ID: `threshold-176`
- Preprocessing: `none`
- Sampling threshold: `176`
- Holdout accuracy: 98.48%
- Stress accuracy: 99.57%
- Regression accuracy: 100.00%

## Remaining problems / limitations

- Synthetic fixtures use canonical EVB sheet geometry without marker/QR registration; rotation/perspective/resolution-scaling variants are deferred to a registration-aware campaign.
- Synthetic sheets contain less printed ink than a real sheet; readSheet may add a degenerate-threshold sheet flag. Bubble-level metrics are unaffected; sheet-level perfect metrics use per-question bubble review only.
- This campaign tunes the sampling binarization threshold and simple preprocessing only; production classification thresholds and algorithms are unchanged.
- Synthetic results do not prove camera, printer, paper or real-world lighting performance.
- This bounded run did not cover invalid/corrupt-input handling, JPEG file-format round-trips, rotation/perspective registration, or resolution scaling; those remain for the registration-aware follow-up.

## Evidence

- `fixtures/` — generated PNG sheets
- `ground-truth/` — machine-readable expected states
- `results/` — leaderboard, experiments, holdout/stress/regression, per-bubble details
- `diagnostics/` — SVG overlays for representative holdout sheets
- `logs/campaign.log` — continuous run log

## Production decision

**NO SIGNIFICANT IMPROVEMENT**

No production algorithm, threshold, marker detection, homography or P0.8 physical evidence was changed.
