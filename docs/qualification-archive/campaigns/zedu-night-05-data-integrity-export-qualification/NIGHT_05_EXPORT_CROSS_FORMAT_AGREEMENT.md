# Night 05 Export Cross-Format Agreement

## Matrix (9 complete results)

| Field | Expected source | PDF | XLSX | CSV | JSON |
|---|---|---|---|---|---|
| Student appears exactly once | seeded expected | PASS (roll/name found) | PASS | PASS | PASS |
| Roll with leading zeros | seeded expected | PASS | PASS | PASS | PASS |
| Unicode names | seeded expected | PASS | PASS | PASS | PASS |
| Marks | independent expected | table text present | PASS | PASS | PASS |
| Percentage | independent expected | table text present | PASS | PASS | PASS |
| Grade | independent expected | table text present | PASS | PASS | PASS |
| Rank | independent expected | table text present | PASS | PASS | PASS |
| Locked exam | seeded | class report does not print lock | not exported | not exported | not exported |

## Excluded record

Result `res-night03-02` remains `pending-review` because its post-lock correction was intentionally rejected. CSV/JSON/XLSX export gates pending results by default. It is the explained tenth record; no silent loss.

## Not compared

- Review screen vs result detail after correction.
- Analytics tables.
- Class-report upper summary vs independent statistics (visual/text only partially inspected).
- Locked flag in exports (not part of current contract).

## Classification

**PARTIAL PASS**: machine-readable formats agree with independent expected data; PDF text is complete; all screen/analytic consumers and locked-status export are not fully cross-verified.