# ZEDU-OMR-CRP-01 — Phase 5.2 Independent Synthetic Corpus Specification

**Evidence class:** `synthetic_diagnostic`  
**Status:** independent base configurations generated; not validation, holdout, physical or production evidence.  
**No duration metric is used.**

## 1. Purpose
Test whether `localbg-t128` retains its diagnostic signal on newly generated base-sheet configurations rather than additional seeds of `SHEET-0046`/`0048`/`0050`/`0052`.

## 2. New base identities
Eight new configurations, `P52-BASE-01`…`P52-BASE-08`, were created inside the candidate workspace using the existing synthetic renderer. Each has:

- a new immutable `baseSheetId`;
- a distinct preset/option/pattern/mark/outline/scale/degradation combination;
- its own seed and ground-truth record;
- no parent from the historical `SHEET-*` identities.

| ID | Preset/options | Pattern | Mark | Outline | Scale | Effects |
|---|---|---|---|---|---|---|
| P52-BASE-01 | EVB-S25/4 | sparse | light | normal | 1.0 | shadow+brightness+noise |
| P52-BASE-02 | EVB-S50/5 | random | partial | thin | 0.85 | shadow+noise |
| P52-BASE-03 | EVB-S25/4 | alternating | erased | light | 0.90 | blur+gamma+noise |
| P52-BASE-04 | EVB-S50/5 | allB | pencil | normal | 1.0 | glare+contrast |
| P52-BASE-05 | EVB-S25/4 | allA | medium | thick | 1.0 | brightness+noise |
| P52-BASE-06 | EVB-S50/5 | sparse | partial | light | 0.90 | shadow+brightness+quantize |
| P52-BASE-07 | EVB-S25/4 | random | light | normal | 0.85 | contrast+quantize |
| P52-BASE-08 | EVB-S25/4 | alternating | medium | thin | 1.0 | shadow+glare+noise |

## 3. What this establishes
- These are new **base configurations**, not new seeds or transformed copies of the historical failure sheets.
- They span new combinations of mark style, pattern, option count, outline, scale and degradation.
- They are evaluated with the same candidate and truth process.

## 4. What this does not establish
- They are not independent of the existing synthetic renderer/layout family. Geometry still comes from `sheetGeometry.getOmrBubbleLayout`.
- They do not establish physical, printer, paper, camera or production-path performance.
- They do not establish statistical sufficiency or population generalization.
- They are not a validation or frozen holdout partition.
- Double-mark, crossed-out and unresolved single/multiple truth cases are excluded.

## 5. Coverage limitations
- Severity ranges are selected as diagnostic profiles, not calibrated severity levels.
- No arbitrary numeric severity grid is claimed.
- Coverage is eight new base identities; the minimum for formal sufficiency is unresolved.
- Production QR/ADM/registration compatibility is addressed separately and is blocked without an authorized synthetic ADM/ArUco fixture generator.

## 6. Generated evidence
- Fixtures/ground truth: `runs/p52-localbg/fixtures`, `runs/p52-localbg/ground-truth`.
- Same fixture seed/config is used for `runs/p52-baseline`; compare by `baseSheetId` and hash.
