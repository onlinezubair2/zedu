# P0.13 Geometry Authority Report

**Authoritative specification v4: NOT FOUND.**

Search scope:
- Git history/branches (`main`/`origin/main`)
- Repository documentation and decisions
- `docs/omr-maps/*.map.json`
- Available project archives, templates and prior implementation records

## Findings
- `buildAdmGeometry` is the production source shared by renderer and reader.
- `docs/omr-maps` is serialized from `buildAdmGeometry`; it is not independent.
- `DECISIONS.md` and appendix material contain design summaries/constants, not a complete independent coordinate table.
- The referenced `Zedu_OMR_Bubble_Sheet_Templates_Master_Specification_v4.md` is absent.
- No authoritative page, marker, QR, answer-grid or identity-grid coordinate table was recovered.

## What cannot be verified
- Independent marker or bubble residuals.
- Independent template identity/version.
- Independent coordinate tolerances.
- Correctness of production geometry against an authoritative source.

No coordinates or residuals were invented. Production geometry remains internally consistent only.
