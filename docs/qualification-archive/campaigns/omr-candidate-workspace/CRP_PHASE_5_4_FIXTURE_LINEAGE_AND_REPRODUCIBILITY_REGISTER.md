# ZEDU-OMR-CRP-01 — Phase 5.4 Fixture Lineage and Reproducibility Register

**No duration metric is used.**

## 1. Identities
| Item | Value |
|---|---|
| Production reference | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |
| Generator | `harness/production-generator.mjs` |
| Generator SHA-256 | `784C94980A2EDBB024277BA4772D25DC52B85DBA0F2C7F1274BA5672057FF08F` |
| Candidate | `harness/candidate-runner.mjs` |
| Candidate SHA-256 | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Fixture manifest | `p54-fixture-manifest.json` |
| Fixture manifest SHA-256 | `F6492486601FBE504526FA278DF56AC62D9079D5CEE4661F9F361C18A48CDEA7` |
| Evidence class | `synthetic_diagnostic` |

## 2. Base identities
`P54-BASE-01..12` are new base configurations across `tpl-ADM-S50-v1`, `S100`, `S150`, `S200`; they are not derivatives of historical `SHEET-*`, P52 or P53 identities. Each run has its own:
- base ID and template;
- image SHA-256;
- truth SHA-256;
- result SHA-256;
- transformation configuration.

Full hashes are in `p54-fixture-manifest.json`.

## 3. Execution
The generator/harness is the only execution path; production functions are imported read-only. `runs/p54-01..12/result.json` contains QR, ADM, marker, registration, baseline and candidate outcomes. `sheet.ppm` and `truth.json` preserve inputs/truth.

## 4. Versioning
- Earlier P52/P53 results are preserved unchanged.
- Candidate source hash remains `DC3F…`; no candidate source change.
- Generator changed for Phase 5.4; its new hash is recorded above.
- No frozen global holdout or physical data.
