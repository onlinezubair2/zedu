# P0.21 Ambiguity Safety Contract

## Required outcomes

| Input class | Required outcome |
|---|---|
| Clear empty bubble | `empty` |
| Clear marked bubble | `marked` |
| Intentionally ambiguous gray fill | `review` or explicit rejection |
| Invalid or corrupted image | reject or review |
| Multiple marks | preserve multi-mark ambiguity; never silently choose one |
| Missing marker set | reject or flag |

## Acceptance condition

**Zero ambiguous-gray cases may be accepted automatically as marked or empty.**

The guard may not satisfy this by sending clear marked or clear empty bubbles to review. Clear-population accuracy and automatic coverage are separate required metrics.

## Applied rule

The experimental P0.21 guard is outside E2:

- Run E2 unchanged.
- For each answer bubble, compute the independent centre-disk mean at the same `0.7 x bubbleRadius` sampling region.
- If E2 says `marked` and the mean is above 16, route to `review`.
- If E2 says `empty` and the mean is below 227, route to `review`.
- E2 `review` remains `review`.
- Identity results and multi-mark structure are not silently collapsed.

## Non-negotiable boundaries

- No E2 threshold or classification change.
- No C4 change.
- No P0.12 adapter change.
- No bubble geometry or label change.
- The guard is experimental and not integrated.
