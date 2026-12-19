# ZEDU-OMR-CRP-01 — Phase 5.7 v3 Immutable Snapshot Specification

**No duration metric is used.**

## 1. Snapshot
- Path: `candidates/localbg-masked-v3.mjs`
- SHA-256: `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B`
- ID: `localbg-masked-v3`
- Evidence: isolated synthetic research only.

## 2. Logic
The snapshot exports explicit functions and frozen configuration:
- background annulus `1.30r–1.75r`;
- neighbor exclusion `1.05r`;
- interior `0.70r`;
- threshold `bgMean - max(25, bgStd)`;
- returns per-bubble stats and production-routing inputs.

It does not depend on generator mode defaults. It imports no production mutable state and does not modify production.

## 3. Invocation
`P57_SNAPSHOT=1` in the candidate harness uses the snapshot; test fixtures use `P55_MARGIN=25` only for the legacy mode comparison. Candidate results are `synthetic_diagnostic`.

## 4. Preservation
Original `candidate-runner.mjs` and `production-generator.mjs` remain unchanged by the snapshot extraction; prior results remain.
