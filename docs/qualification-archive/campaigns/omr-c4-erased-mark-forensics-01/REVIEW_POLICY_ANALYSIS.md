# Review Policy Analysis

## Problem
A genuine erased/faint mark classified as empty is an examination-integrity failure, even if the headline false-filled count is zero.

## Options
### Automatic empty
- Current C4 behavior for the 146 bubbles: 146 false-empty.
- Pro: high automatic coverage.
- Con: silently converts genuine responses to blank.

### Automatic filled
- Requires a broader rule (e.g., V5 fill208 fallback).
- Result: 764 generalization false-filled and 386 historical false-filled.
- Not acceptable; it reintroduces the original failure class.

### Human review
- Route the ambiguous low-local-fill/high-fixed-fill cases to review.
- V6: 146 false-empty reduced to 50, but 862/2,775 (31.1%) review on the new set; historical review 386.
- Safer for integrity, but operationally costly and still leaves 50 false-empty.

## Recommendation
For erased/faint cases, review is safer than automatic empty. A production rule should not silently choose empty when image-derived evidence is conflicted. However, no current variant achieves both low false-empty and acceptable review. A dedicated experimental candidate using additional evidence (residual intensity, center/edge distribution, connected components, and local variance) is required before any production decision.

## Do not
- Do not route all low-local-fill bubbles to review: it would create unacceptable workload.
- Do not mark all high-fill208 bubbles as filled: it reintroduces false-filled.
- Do not tune on the locked holdout or physical evidence.
