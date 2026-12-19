# C4 Ground-Truth Dataflow

## Execution path

```
stress-all-bubbles.jsonl row
  ├── fixture path + fixtureSha256 ──> image loader (fast-png) ──> pixel buffer
  ├── geometry (x,y,radius) ─────────> C4 features()
  ├── question/option ───────────────> result identity
  └── expectedClass ─────────────────> NOT read by c4For()/features()/classifyC4()

C4:
  features(pixels, geometry, 208)
    -> inner/ring means, ring std, local dark fraction, contrast
  classifyC4(features)
    -> marked | empty | review
  state returned to c4Rows

After classification:
  expectedClass + c4State -> scoring/comparison only
```

## Inspected access points
- `c4-historical-driver.mjs` `c4For(row)` uses:
  - `row.fixture`
  - `row.fixtureSha256`
  - `row.geometry`
  - `row.question`, `row.option` only as cache keys/identity
- It does **not** use:
  - `row.expectedClass`
  - `row.recognizedState` / `row.result`
  - `row.candidate` / `row.threshold`
  - `row.config`
- `features()` accepts only pixel buffer, geometry and a numeric threshold. It has no ground-truth parameter and no closure over the row.
- `classifyC4()` accepts only feature values.
- `expectedClass` is read only after the C4 state has been produced, in the scoring/reconciliation block.

## Legitimate metadata
- `row.geometry` is static sheet/bubble geometry derived from the production layout, not from expected answers.
- `sheetId`/`batch` are identity and reporting fields.
- `fixtureSha256` is used for cache identity and authenticity checks.
- The 208 threshold is passed into `features()` but C4's local background cut is `bgMean - max(8, 0.8*bgStd)`; the C4 classification branch does not select a threshold based on ground truth.

## Structural limitation
The ground-truth field is physically present in the row object passed to `c4For`; isolation is by code path, not by a type boundary. The isolation tests (A-D) demonstrate that removing, permuting or mutating `expectedClass` leaves all 47,000 raw C4 states unchanged.

## Conclusion
No ground-truth or expected-answer value was found on the C4 recognition path. The remaining limitation is structural co-location, not demonstrated leakage.
