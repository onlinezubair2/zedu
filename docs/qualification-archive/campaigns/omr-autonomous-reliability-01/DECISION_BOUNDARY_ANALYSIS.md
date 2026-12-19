# Decision Boundary Analysis

## Historical threshold transition
On 281 unique historical stress sources (42,125 deduplicated bubbles):

| Setting | False-filled | False-empty | Review |
|---|---:|---:|---:|
| t128 | 0 | 2,200 | 0 |
| t200 | 0 | 2 | 122 |
| t208 | 386 | 0 | 1,196 |
| t216 | 10,000 | 0 | 462 |
| bands 0.06/0.10 @128 | 0 | 2,200 | 0 |
| bands 0.06/0.10 @176 | 0 | 4 | 196 |
| local20 @160 | 32,849 | 0 | 1,000 |
| local25 @128 | 9,601 | 0 | 2,588 |

The t208→t216 transition is not stable: a small threshold increase turns a large portion of the degraded sheets into false-filled. The fixed band is intrinsically brittle for these sources.

## New factory
- C1 fixed t208: 1,570 false-filled / 50 false-empty / 0 review.
- C2/C4 local background: 0-1 false-filled / 75 false-empty / 1-2 review.
- The remaining false-empty is concentrated in erased marks, not a threshold improvement failure.

## Selected boundary
C4 uses a local background reference plus a minimum contrast (`contrast >= 10`) and local fill bands. It was frozen after tuning/validation.

## Locked holdout
C4: 0 false-filled, 0 false-empty, 21 review on 1,950 bubbles.  
C1: 515 false-filled, 0 false-empty, 7 review.

## Limitation
The historical threshold sweep and the factory are different datasets; their numbers are not directly comparable. The locked holdout is a new synthetic source set, not physical validation. No production threshold is recommended from this analysis.
