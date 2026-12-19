# 05 — Import and Operational Error Handling

## Student import

Implemented: CSV/XLSX parsing, header aliases, canonical six-digit rolls, required-name checks, invalid-roll rejection, duplicate detection, unknown-class rejection when class maps are supplied, idempotent roll overwrite, class-scoped fallback.

| Risk | Detection | User correction |
|---|---|---|
| Duplicate roll | Service reports duplicate; import classification | Preview before persist |
| Duplicate name | Allowed; roll is identity | Teacher must resolve |
| Missing name/roll | Rejected by row classification | Preview shows failed rows |
| Invalid roll | Rejected (`invalidRoll`) | Correct source file |
| Wrong class | Unknown class rejected when class set supplied | Correct class column/selection |
| Unsupported format | Format detection/error | Use CSV/XLSX |
| Repeated import | Roll-key overwrite, no duplicate student key | Safe retry |

## Remaining gaps

- No standalone import UI audit for every error code in this campaign.
- No bulk exam/result import with leadership-level conflict preview.
- No institution-wide staff/assignment import.
- Student identity is roll-based; duplicate names require operational discipline.

**Classification: IMPLEMENTED — PARTIALLY VERIFIED.**
