# OMR Review Workflow Research

## Existing review signals
- Bubble band-review: `fill` between `0.09` and `0.14`.
- Question ambiguous-margin: contender within `0.05` of the best fill.
- Identity-grid ambiguity, set-domain review, degenerate threshold, near-blank/unattempted anomalies.
- Reads and review items are preserved in the result object; the scanner does not silently convert ambiguity into an answer.

## Required review-information model
- original machine decision;
- confidence / band reason;
- original fill and sampling coordinates;
- source-image reference and crop;
- human decision;
- decision timestamp;
- previous decision and reason;
- score impact;
- reviewer identity/role where available;
- immutable audit trail.

## Observed gap
The historical campaign exposes aggregate review counts but not a built, examiner-facing explanation for each stress failure. The review UI must show why a bubble was flagged (band vs margin vs identity), not just that it was flagged.

## Decision
No production UI change. The model above is a proposed contract for a future review-workflow implementation.
