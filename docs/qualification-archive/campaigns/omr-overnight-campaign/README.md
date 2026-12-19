# ZEDU Overnight OMR Campaign

**Evidence class:** `synthetic_test`  
**Status:** Completed autonomous campaign.

This is an isolated experimental workspace. It does not modify production source, recognition thresholds, P0.8 evidence, physical Stage 1 evidence, or the digital-reference workspace.

## Run

```powershell
pwsh -File .\run-campaign.ps1
```

or directly:

```powershell
node campaign-runner.mjs
```

The runner is deterministic and finishes in under a minute on this machine. It generates fixtures, validates them implicitly during rendering, runs the actual Zedu bubble sampling and routing modules, records results, and writes the report.

## Evidence

- `fixtures/` — 60 generated PNG sheets
- `ground-truth/` — machine-readable expected state per sheet
- `results/report.md` — morning report
- `results/report.json` — machine-readable report
- `results/leaderboard.json` — candidate comparison
- `results/experiments.json` — exact candidate configurations and selected candidate
- `results/holdout-*.json` — held-out results
- `results/stress-best.json` — stress results
- `results/regression-best.json` — regression results
- `results/bubbles-*.json` — per-bubble details for holdout sheets
- `diagnostics/overlay-*.svg` — visual diagnostic overlays
- `logs/campaign.log` — continuous run log

## Current result

- Baseline: `baseline-t128`, holdout 98.48%, false-filled 0, false-empty 25, review 0%.
- Best validation candidate: `threshold-176`, validation 100.00%, holdout 98.48%, stress 99.57%, regression 100.00%.
- Production decision: **NO SIGNIFICANT IMPROVEMENT** — the validation improvement did not carry into the holdout.
- Remaining holdout weakness: one synthetic erased-mark + shadow sheet accounts for 25 false-empty decisions.

## Boundaries

- No production algorithm, classification threshold, marker detection, homography or P0.8 evidence changed.
- Synthetic results do not prove camera, printer, paper or real-world lighting performance.
- Geometric registration (rotation/perspective/resolution scaling) is deferred to a registration-aware campaign.
- No commit or push was performed for this experimental workspace.
