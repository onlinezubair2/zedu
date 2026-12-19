# P0.11 Geometry Stress Report

Fixture: `E2G-D-03-severe` (200 bubbles). Direct E2 states were the independent canonical reference; ground truth was not used by the adapter.

| Case | Dimensions | Outcome | Mismatches |
|---|---:|---|---:|
| Identity | 2481x3508 | correctly transformed | 0 |
| Half-scale | 1240x1754 | recognition difference after resample | 1 |
| Different aspect | 1600x2200 | correctly transformed | 0 |
| Rotate 2° | 2481x3508 | accepted; recognition difference | 143 |
| Rotate 15° | 2481x3508 | accepted; recognition difference | 104 |
| Perspective small | 2481x3508 | accepted; recognition difference | 140 |
| Singular H | 2481x3508 | safely rejected | — |
| Non-finite H | 2481x3508 | safely rejected | — |
| Wrong source dimensions, identity H | 1200x1600 | incorrectly accepted | 50 |
| Out-of-bounds region | 2481x3508 | safely rejected | — |
| Wrong coordinate order | 2481x3508 | incorrectly accepted | 200 |

## Conclusion
- Basic scaling/aspect contracts work.
- Singular/non-finite and out-of-bounds cases fail closed.
- Rotation/perspective acceptance does not guarantee recognition equivalence; E2 is not rotation-invariant.
- A semantically wrong homography or wrong source dimensions can be accepted; no independent geometry oracle exists to detect this.

The adapter cannot be declared reliable until browser compatibility and semantic geometry validation are addressed.
