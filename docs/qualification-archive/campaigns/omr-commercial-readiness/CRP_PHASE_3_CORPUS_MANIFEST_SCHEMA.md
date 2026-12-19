# ZEDU-OMR-CRP-01 — Phase 3 Corpus Manifest Schema

**Status:** proposed schema only; no corpus or manifest instance created.  
**No duration field is defined.**

## 1. Schema identity
- `schemaVersion`: `crp-corpus-manifest/1`
- `corpusVersion`: immutable release identifier
- `manifestSha256`: hash of canonical manifest bytes
- `partitionRegisterSha256`
- `groundTruthVersion`

## 2. Record fields

| Field | Type | Required | Meaning |
|---|---|---:|---|
| `recordId` | string | yes | stable unique manifest record |
| `baseSheetId` | string | yes | immutable independent source-sheet identity |
| `fixtureId` | string | yes | derivative fixture identity |
| `sourceImageSha256` | hex string | yes | original source hash |
| `derivedImageSha256` | hex string | yes | current image hash |
| `parentFixtureId` | string/null | yes | lineage parent; null only for source |
| `transformationProfileId` | string/null | yes | named transformation profile |
| `transformationParameters` | object | yes | exact parameters/order |
| `evidenceClass` | enum | yes | `synthetic_diagnostic`, `synthetic_validation`, `physical_validation`, `production_observation` |
| `partitionId` | enum | yes | `development`, `validation`, `holdout` |
| `templateId` | string | yes | sheet template/preset identity |
| `qrSchema` | string/null | yes | QR/ADM schema if applicable |
| `admTemplateId` | string/null | yes | ADM map identity if applicable |
| `acquisitionProfileId` | string/null | yes | physical/device/capture profile |
| `degradationCategories` | array | yes | category IDs from Phase 3 matrix |
| `conditionIds` | array | yes | individual/combined condition IDs |
| `groundTruthVersion` | string | yes | truth version |
| `groundTruthRecordSha256` | hex string | yes | hash of truth record |
| `labellerRefs` | array | yes | two independent labeller record IDs |
| `adjudicationRef` | string/null | yes | adjudicator record; required on disagreement |
| `provenanceStatus` | enum | yes | `verified`, `declared`, `quarantined` |
| `inclusion` | enum | yes | `included`, `excluded` |
| `exclusionReason` | string/null | yes | required when excluded |
| `createdAt` | ISO timestamp | optional | provenance only; never a duration |
| `notes` | string | optional | non-authoritative notes |

## 3. Validation rules
1. `recordId`, `fixtureId` and `derivedImageSha256` are unique.
2. Hashes are lowercase 64-hex SHA-256.
3. `baseSheetId` is non-empty and immutable; no reassignment across versions.
4. `parentFixtureId` must resolve within the manifest lineage.
5. Every derivative’s `baseSheetId` must match its parent lineage.
6. A `baseSheetId` must appear in exactly one `partitionId`.
7. No derivative may cross into another partition.
8. No holdout base may appear in development/validation.
9. `evidenceClass=physical_validation` requires verified provenance and privacy/authorization status.
10. `synthetic_*` records may never be labeled physical.
11. `groundTruthRecordSha256` must match the referenced truth record.
12. Two independent labeller refs are required for evaluation records; adjudication is required for disagreements.
13. `inclusion=excluded` requires `exclusionReason`.
14. Duplicate/near-duplicate detection runs across source/derived hashes and base identity.
15. A record with `provenanceStatus=quarantined` cannot be included in independent evaluation.
16. `templateId`/`qrSchema`/`admTemplateId` must match the evaluated production path or be explicitly marked diagnostic-only.

## 4. Lineage and partition checks
- Rebuild the lineage graph from `parentFixtureId` and `baseSheetId`.
- Reject cycles, orphan parents and mixed base identities.
- Compute a partition register mapping each `baseSheetId` to exactly one partition.
- Reject any record whose partition differs from its base identity.
- Reject any evaluation manifest whose holdout base identities intersect development/validation.
- Preserve rejected records and the reason; do not delete them.

## 5. Versioning
- Manifests are append-only and immutable after release.
- Any change creates a new `corpusVersion` and `manifestSha256`.
- Superseded records remain visible with `supersededBy` and reason.
- Ground truth, adjudication, partition and evidence-class changes are separate versioned records.
- Never silently overwrite a previous manifest.

## 6. Proposed header
```json
{
  "schemaVersion": "crp-corpus-manifest/1",
  "corpusVersion": "__CORPUS_VERSION__",
  "partitionRegisterSha256": "__SHA256__",
  "groundTruthVersion": "__GT_VERSION__",
  "records": []
}
```

No real student data, physical images or filled manifest is created in this phase.
