# P0.15 Artifact Provenance Report

## Targeted findings
- No authoritative master specification v4 or equivalent signed coordinate table was found.
- No tags or release archives exist; only `main`/`origin/main`.
- Git history shows `adm-sheet.js` from the initial commit; no earlier specification file.
- `tmp-adm` contains printable PDFs and two template-filling prompt text files dated 2026-12-03. They predate the initial repository commit and contain partial coordinate formulas for S150/S200, but no authorship, approval, marker/QR definitions, or complete identity-grid authority.
- `docs/omr-maps` is generated from `buildAdmGeometry`.
- `DECISIONS.md`/appendix contain descriptive constants, not a full coordinate table.
- P0.8 marker sheet/geometry is marker-only test evidence.

## Classification
| Artifact | Classification | Authority |
|---|---|---|
| `tmp-adm` S150/S200 prompts | possibly pre-commit, implementation-derived; partial formulas | Not authority |
| `tmp-adm` PDFs | generated printable artifacts | Not authority |
| `docs/omr-maps` | generated from production | Not independent |
| `adm-sheet.js` / renderer | production implementation | Not independent |
| P0.8 marker sheet | test-only marker reference | Not ADM answer-grid authority |
| Master spec v4 | missing | None |

## Explicit conclusion
No original design authority was recovered. The prompt formulas are useful corroboration only and cannot be promoted without provenance and owner authorization.
