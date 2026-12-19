# ZEDU-OMR-CRP-01 — Phase 5.2 Per-Bubble Diagnostic Register

**Evidence class:** `synthetic_diagnostic`  
**No duration metric is used.**

## 1. Diagnostic files
Full per-bubble records are preserved at:

- `runs/p52-baseline/results/stress-forensics.json`
- `runs/p52-localbg/results/stress-forensics.json`
- `runs/baseline-t128/results/stress-forensics.json`
- `runs/localbg-t128/results/stress-forensics.json`
- `runs/baseline-t128-seed2/results/stress-forensics.json`
- `runs/localbg-t128-seed2/results/stress-forensics.json`

Each record includes `sheetId`, `fixtureHash`, `config`, candidate ID, per-question options with expected/predicted state, fill, x/y, radius and outline measurement where available.

## 2. New-base failure surfaces
P52 baseline (`baseline-t128`) had only false-empty failures:

| Base | False-filled | False-empty | Review | Failure positions |
|---|---:|---:|---:|---|
| P52-BASE-01 | 0 | 5 | 0 | Q1A, Q6B, Q11C, Q16D, Q21A; fill 0.00 |
| P52-BASE-03 | 0 | 25 | 0 | every expected mark in a 25-question erased/light sheet; fill 0.01–0.02 |
| P52-BASE-07 | 0 | 25 | 0 | every expected mark in a 25-question random/light sheet; fill 0.00 |
| other P52 bases | 0 | 0 | 0 | none |

`localbg-t128` produced 0 false-filled, 0 false-empty, 0 review on all eight P52 bases.

## 3. Interpretation
- Baseline failures on these new configurations are tiny measured fills on light/erased/blurred marks, not false-filled shadow artifacts.
- The local-background candidate recovered those marks in this diagnostic set.
- This does **not** establish production-path behavior, physical behavior or generalization.
- The full per-bubble records are retained; no failures were deleted.
- The P52 images are synthetic and share the existing renderer family.

## 4. Required future diagnostic additions
- Record interior/annulus/background statistics for every failure and a sampled success set.
- Persist QR/ADM/registration diagnostics when a production-path-compatible fixture is authorized.
- Add explicit unreadable/processing failures; none occurred in these runs.
