# Error Forensics — Erased Mark + Shadow

- Prior failing fixture: **SHEET-0038**
- Preset: EVB-S25; questions: 25; options: 4
- Mark style: `erased`; effects: `[{"kind":"shadow"}]`; outline: `normal`
- Prior result: 25 false-empty, 0 false-filled across 100 bubble measurements.
- Pattern: every question had one intended filled answer; every intended fill was read as empty.
- The erased mark is rendered as a very faint interior plus residual dots, then darkened by a page-wide shadow.
- Root cause is not a single global threshold: raising the sampling threshold to 176 fixed the validation set but not this shadowed erased sheet; local background normalization introduced heavy false-filled errors.
- The information may be near the paper/ink boundary in this synthetic case. A differentiated faint-mark vs erased-residue model is required before claiming a solution.

## Baseline measurement

- Production classification thresholds remain `EMPTY_MAX=0.09`, `MARKED_MIN=0.14`.
- No production threshold or algorithm was changed.

## Deep campaign update

- The deep campaign's validation+tuning search found **threshold 216** with 100% validation and 100% tuning accuracy; the initial isolated smoke holdout also reached 100%.
- This suggests the erased+shadow synthetic case is separable by a much higher sampling threshold, but the candidate is experimental and must be checked against false-filled risk across many batches before any production consideration.
- No production threshold changed.
