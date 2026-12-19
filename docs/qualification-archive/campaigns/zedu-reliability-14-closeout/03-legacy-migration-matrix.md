# 03 — Legacy Migration Matrix

## Actual schema inventory

- `EvalBeeClone`: current version **5**; migrations 1–5 are additive (stores/indexes).
- `EvalBeeRecords`: current version **6**; migrations 1–6 are additive, including v6 student optional fields.
- Backup import accepts versions ≤ installed version and can preserve stores absent from a legacy backup.

## Matrix

| Version | Evidence | Classification |
|---|---|---|
| Clone v1–v4 | No independent legacy fixture reconstructed in this closeout; existing migration/IDB suites only | EVIDENCE-BLOCKED |
| Clone v5 (current) | Current database used by UI, backup and restore tests | VERIFIED for current schema |
| Records v1–v4 | No independent legacy fixture reconstructed | EVIDENCE-BLOCKED |
| Records v5 | No independent legacy fixture reconstructed | EVIDENCE-BLOCKED |
| Records v6 (current) | Current database used by UI/backup tests; existing student-migration suite passes | VERIFIED for current schema |
| Newer-than-installed backup | Source validation rejects newer schema | IMPLEMENTED — NOT INDEPENDENTLY RE-RUN |
| Malformed backup | Null key rejected without mutation (RELIABILITY-14) | VERIFIED |

No production migration behavior was changed. Full legacy-version reconstruction is not claimed.
