# ZEDU-OMR-CRP-01 — Phase 3 Experimental Corpus Architecture

**Status:** design baseline; no corpus created, no holdout created, no candidate work authorized.  
**No duration metric is used anywhere in this architecture.**  
**Actual root:** `D:\REA cloned apps\spikes\omr-commercial-readiness` (the directive's path omitted `spikes`).

## 1. Evidence unit
The independent unit is the **original answer-sheet identity**, `baseSheetId`.

- A base sheet is a distinct original sheet/source with its own template, layout, identity and provenance.
- A fixture, seed, hash, transformation, batch execution or repeated recognition run is a **derivative**, never a new base sheet.
- For synthetic data, a base identity is the fixed generator configuration (template, preset, layout, pattern, mark style, outline, scale and degradation profile) before seed/randomisation. A new seed or new hash of that configuration is a derivative.
- For physical data, a base identity is the original captured sheet; crops, rescans, rectifications and transformations remain derivatives.
- Uncertain identity is quarantined and cannot enter independent evaluation.

Required lineage fields:
`baseSheetId`, `fixtureId`, `sourceImageSha256`, `derivedImageSha256`, `parentFixtureId`, `transformationProfileId`, `transformationParameters`, `evidenceClass`, `partitionId`, `groundTruthVersion`.

## 2. Partition model

| Partition | Purpose | Allowed use | Independence rule |
|---|---|---|---|
| Development/tuning | failure diagnosis, candidate development, parameter investigation | repeated inspection and tuning | base IDs unique to this partition |
| Validation | candidate comparison and pre-freeze selection | compare candidates, detect overfitting | base IDs absent from development |
| Frozen global holdout | final evaluation of one frozen candidate | one authorized evaluation; no tuning | base IDs absent from development and validation |

All derivatives of a base identity stay in the same partition. A base identity appears in exactly one partition. A new hash or seed does not move a derivative to another partition.

## 3. Base-sheet lineage and partition isolation
Validation must reject a partition assignment when:
- the same `baseSheetId` appears in more than one partition;
- a derivative’s `parentFixtureId` resolves to a base in another partition;
- a source image or near-duplicate is shared across partitions;
- a transformation profile was fitted using data from another partition;
- a holdout fixture was used in development or validation;
- a base identity is uncertain or unverified.

Lineage is enforced by `baseSheetId`, not by image hash alone. Hash equality/near-duplicate checks are supplementary.

## 4. Dataset versioning
- Every corpus release has `corpusVersion`, `manifestSha256`, `partitionRegisterSha256` and `groundTruthVersion`.
- Manifests are append-only and immutable after release; changes create a new version.
- Base identities and partitions are never silently reassigned.
- Derived fixtures retain parent lineage and transformation profiles.
- Superseded or excluded records remain in the audit history with an exclusion reason.

## 5. Evidence classes

| Class | Proves | Cannot prove |
|---|---|---|
| `synthetic_diagnostic` | algorithm behavior on generated controlled images; failure reproduction | physical printer/paper/camera/device performance |
| `synthetic_validation` | comparative behavior on independent synthetic base identities | real-world population reliability |
| `physical_validation` | behavior on genuine captured sheets with provenance and independent labels | population generalization beyond the sampled sheets |
| `production_observation` | behavior in the actual deployed workflow | controlled experimental attribution without additional evidence |

Synthetic fixtures are never promoted to physical evidence. Physical validation requires genuine source evidence, provenance, independent labelling and institutional authorization. Production observations are reported separately.

## 6. Inclusion/exclusion
Include a record only when:
- `baseSheetId` is immutable and resolved;
- lineage is complete;
- evidence class is explicit;
- partition assignment passes isolation;
- ground truth is complete and independently adjudicated where required;
- transformation parameters and source hashes are recorded;
- privacy/provenance requirements are met for physical data.

Exclude/quarantine when identity is uncertain, lineage is broken, ground truth is disputed, privacy authorization is absent, or the record would violate partition isolation. Exclusions remain recorded; they are not silently deleted.

## 7. Production/campaign distinction
The corpus architecture must support both:
- **production-representative evaluation** through `decodeSheet` → QR M00 → `readAdmSheet` → registration → production sampling/classification;
- **isolated diagnostic** evaluation through the canonical synthetic sampler, clearly labelled as non-production.

Results from these paths are never pooled or treated as equivalent.

## 8. Owner/institutional dependencies
Holdout custody, physical capture, privacy/consent, institutional approval, ground-truth labellers and double-mark scoring policy require owner/institution decisions. They are recorded in `CRP_PHASE_3_OPEN_DECISIONS_REGISTER.md`; none is approved by this design.
