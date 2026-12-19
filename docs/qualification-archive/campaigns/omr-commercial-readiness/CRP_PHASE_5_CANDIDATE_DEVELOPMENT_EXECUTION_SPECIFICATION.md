# ZEDU-OMR-CRP-01 — Phase 5 Candidate Development Execution Specification

**Status:** proposed execution specification; **not authorized and not implemented**.  
**No duration metric is used.**

## 1. Entry criteria
- Written owner authorization for isolated synthetic candidate development.
- Acceptance-contract approval or a documented list of required changes.
- Candidate workspace approved and created outside production source.
- Production reference revision/hash recorded.
- Authorized synthetic corpus/manifest and ground-truth version identified.
- Confirmation that no physical, holdout or production data will be used.
- Confirmation of double-mark/crossed-out scope (recommended: exclude until OD-05/06 approved).
- Explicit no-production-change and no-commit/push rules acknowledged.

## 2. Workspace and production boundary
- Workspace: `D:\REA cloned apps\spikes\omr-candidate-workspace\` (proposed).
- Production source: read-only reference; no file under `src/` is edited.
- Candidate code and configuration live only in the candidate workspace.
- No dependency or lockfile changes without separate authorization.

## 3. Candidate entry points
- `candidate.mjs`: candidate feature/decision implementation using explicit configuration.
- `harness/evaluate.mjs`: runs frozen candidate over authorized synthetic fixtures using the Phase 4 metric contract.
- `harness/verify_truth.mjs`: verifies fixture hashes, base-sheet lineage and truth version.
- `harness/compare.mjs`: compares candidates on development/validation only.
- A separate `production-path` wrapper may be added only when OD-10/OD-17 authorize it.

## 4. Synthetic fixture and truth rules
- Use only authorized synthetic fixtures, or separately authorized disposable synthetic fixtures.
- Preserve `baseSheetId`; seeds/hashes/transforms are derivatives.
- Never count derivatives as independent sheets.
- Verify truth hash/version; no recognition output may generate or correct truth.
- Separate development and validation base identities; no holdout.
- Use exact degradation parameters and lineage in the manifest.
- Do not use `Worked exam files/` or any real examination material.

## 5. Candidate configuration
`config.json` must declare:
- candidate ID and version;
- source hash;
- preprocessing, pixel threshold, local-background/annulus method, fill/confidence rule;
- classification bands (read-only reference; no production change);
- review rule;
- selection mode (single/multi) and multiple-mark policy;
- fixture/manifest/truth hashes;
- partition IDs;
- output schema version.

No hidden mutable defaults.

## 6. Required instrumentation
Per bubble: base/fixture/candidate/config IDs; truth; predicted state; coordinates/radius; pixel threshold; local background; fill; annulus/background; confidence; review reason; selected answer; sheet result. Persist all failures and a documented sample of successes.

## 7. Regression
- Existing production test suites run unchanged against production.
- Candidate harness runs independent tests.
- Clean/light/partial/erased/shadow/glare/noise/quantize/blur/combined conditions as authorized.
- Single-select and explicitly approved multiple-mark cases only.
- No production behavior change.

## 8. Metrics and comparison
- Use Phase 4 metric contract: base-sheet unit, false-filled, false-empty, silent errors, review, per-sheet, multiple-mark, subgroups, worst case, base-clustered uncertainty.
- Compare candidates on the same development and validation sets.
- No holdout use; no synthetic/physical pooling.
- Report `NOT EVALUABLE` where evidence is insufficient.
- Do not select a candidate solely on aggregate accuracy or historical 216/208/200 results.

## 9. Evidence output
`runs/<runId>/run.json`, `metrics.json`, `failures.csv`, `logs/`, and candidate/config/source hashes. Evidence class is `synthetic_diagnostic` or, only if independently partitioned and authorized, `synthetic_validation`.

## 10. Exit criteria
- Candidate(s) evaluated on development/validation synthetic sets.
- Full failure taxonomy coverage for authorized conditions.
- Metrics complete and reproducible.
- No production/holdout/physical/campaign changes.
- Candidate registry updated; failed candidates preserved.
- Recommendation for Phase 6 only if a candidate demonstrates justified improvement without unacceptable false-empty/silent/review regression.
- No commercial-readiness claim.

## 11. Rollback and preservation
Archive the candidate workspace; production and historical evidence remain unchanged. Preserve all runs, including failures. No deletion of historical evidence.

## 12. Prohibited
Production edits; threshold/band/geometry changes; corpus/holdout/physical data; `Worked exam files/`; campaign/runner changes; commit/push/deploy/tag/release; duration metrics.
