# P0.9 Isolated Prototype Report

**Prototype:** `prototype/differential.mjs`  
**Scope:** isolated, read-only production comparison; no production imports activated, no production modification.

## Inputs
Three preserved 2481x3508 synthetic fixtures:
- `E2G-D-01-severe` (genuine)
- `E2G-V-01-severe` (contamination)
- `E2G-H-33-severe` (ambiguous/erased)

## Execution
- Production path: `sampleQuestionsFromImage` + `readSheet`.
- Frozen C4: `frozen-c4.mjs`.
- Frozen E2: `E2-variance-fallback.mjs` applied to C4 state, fillAt208 and contrast.
- Ground truth used only after candidate states.

## Result
450 bubbles:
- Production: 100 correct / 350 false-filled / 0 false-empty / 0 review
- C4: 406 / 0 / 40 / 4
- E2: **446 / 0 / 0 / 4**

## What the prototype establishes
- E2 can operate on 2481x3508 template-resolution grayscale fixtures.
- E2 preserves review states and produced no false-filled outcomes in this sample.
- Its behavior is deterministic for these inputs.

## What it does not establish
- Direct compatibility with arbitrary production scan dimensions.
- Compatibility with homography-mapped production bubble coordinates.
- Confidence propagation or production review-reason compatibility.
- Browser/memory behavior.
- Production safety or readiness.
