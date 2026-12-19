# Sheet-Specific C4 Historical Analysis

C4 was frozen before this replay. No thresholds or sampling regions were changed.

## Error transitions (all 4,816 historical baseline failures)
- Correctly classified automatically by C4: **4,816**
- Routed to review: **0**
- Converted to false-empty: **0**
- Remains false-filled: **0**
- Unresolved input: **0**

## SHEET-0046
- Baseline: 3,213 false-filled + 143 review.
- C4: **0 false-filled, 0 false-empty, 0 review; all 3,356 failures correct-auto**.
- The historical interaction (brightness+noise at high threshold) no longer crosses C4's local decision boundary in this replay.
- Representative evidence: `c4-historical-results.json` records for `SHEET-0046`, with `c4LocalFill`, `c4Contrast`, `c4BgMean`, `c4BgStd`, and `c4State`.

## SHEET-0050
- Baseline: 750 false-filled + 527 review.
- C4: **0 false-filled, 0 false-empty, 0 review; all 1,277 failures correct-auto**.
- Contrast+noise no longer produces the fixed-band failure under C4's local cut and contrast gate.

## SHEET-0049
- Baseline: 173 band reviews.
- C4: **0 review; all 173 correct-auto**.
- The stray-mark review is resolved automatically in this synthetic replay.
- No false-filled or false-empty was introduced.

## SHEET-0048
- Baseline: 10 band reviews.
- C4: **0 review; all 10 correct-auto**.
- The faint erased-mark review is resolved automatically here, but the count is small and the mechanism was not independently isolated.

## Other stress sheets
`SHEET-0045`, `SHEET-0047`, `SHEET-0051`, `SHEET-0052` had zero baseline failures; C4 produced zero failures on them.

## Caution
A 100% replay result on the same synthetic generator family is strong experimental evidence, not proof of physical or general-world performance. The local ring background can be contaminated by real paper texture, neighboring marks, print borders or camera blur; that must be tested with physical evidence.
