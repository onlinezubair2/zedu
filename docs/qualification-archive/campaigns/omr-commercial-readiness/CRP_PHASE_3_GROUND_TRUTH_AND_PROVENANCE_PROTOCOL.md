# ZEDU-OMR-CRP-01 — Phase 3 Ground-Truth and Provenance Protocol

**Status:** proposed protocol; no corpus, labels or adjudications created.  
**No duration metric is included.**

## 1. Ground-truth unit
Truth is recorded per base sheet and per question/bubble, independent of recognition output:

- `baseSheetId`, `fixtureId`, source/derived hashes;
- question ID, option ID, physical mark state;
- intended response where applicable;
- evidence class, partition;
- labeller IDs, independent labels, adjudication record;
- `groundTruthVersion`.

The recognition system must never generate, correct or overwrite its own ground truth.

## 2. Labelling procedure
- Two independent labellers label every evaluation image without seeing system output or each other’s labels.
- Labels are recorded in separate, immutable labeller records.
- Disagreements are referred to a third independent adjudicator.
- The adjudicator records the decision and rationale; unresolved cases are quarantined.
- Labellers must use the same written rubric and mark-state definitions.
- Physical sheets require source identity and provenance; synthetic sheets remain synthetic.

## 3. Mark-state model
Distinguish four layers:

1. **Physical mark state:** what is visibly present (empty, light, partial, filled, erased, residual, multiple, crossed-out, touching outline, unreadable).
2. **Intended student response:** the answer the student intended, if it can be established under assessment policy.
3. **System-recognized response:** marked/empty/review and selected answer set.
4. **Assessment/scoring interpretation:** whether the response is correct, wrong, invalid, or review-required.

Do not collapse these layers. A double mark is not automatically a valid answer, an invalid answer, or review-only; the scoring rule requires owner/academic approval.

## 4. Double-mark and ambiguity governance
- Physical double/multiple marks are labelled as such.
- Intended-response interpretation is a separate owner/academic decision.
- System behavior is measured against both the physical state and the approved response rule.
- A review-only policy must be explicit; it cannot be inferred from a single-select implementation.
- Crossed-out, erased and residual marks require their own written rules.

## 5. Provenance
For every record:
- source origin and custodian;
- acquisition device/settings for physical evidence;
- transformation chain and parameters;
- parent fixture/base identity;
- evidence class and partition;
- authorization/consent status;
- inclusion/exclusion and reason;
- immutable hashes and version.

Uncertain provenance or identity is quarantined from independent evaluation.

## 6. Evidence classes
- `synthetic_diagnostic`: generated controlled images; cannot prove physical performance.
- `synthetic_validation`: independent synthetic base identities; still not physical.
- `physical_validation`: genuine captured sheets with provenance and independent labels; still limited to the sampled population.
- `production_observation`: actual workflow observation; cannot be pooled with controlled synthetic results.

No reclassification without a separately authorized evidence process.

## 7. Privacy and institutional dependencies
Use of real student material requires owner/institutional authorization, privacy review, storage controls and access logging. `Worked exam files/` is not an experimental corpus and must not be accessed or copied. No physical corpus directory or `ZEDU_CORPUS_DIR` change is authorized in this phase.

## 8. Audit
Every label/adjudication/manifest change has an actor, reason, version and hash. Records are never silently overwritten. A compromised or disputed ground-truth version retires the affected evaluation and requires a new independent set.
