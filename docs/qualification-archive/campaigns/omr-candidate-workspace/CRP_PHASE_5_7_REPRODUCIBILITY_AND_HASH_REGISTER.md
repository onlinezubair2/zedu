# ZEDU-OMR-CRP-01 — Phase 5.7 Reproducibility and Hash Register

**No duration metric is used.**

| Item | Value |
|---|---|
| Production reference | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |
| Immutable snapshot | `candidates/localbg-masked-v3.mjs` |
| Snapshot SHA-256 | `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B` |
| Generator | `harness/production-generator.mjs` |
| Generator SHA-256 | `11758D7CE19C09C752E359A2CE5789E0FC8457F240923DD9D672FE09CC796B2D` |
| Original candidate code | `harness/candidate-runner.mjs` |
| Original candidate SHA-256 | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Evidence class | `synthetic_diagnostic` |

## Invocation
- Snapshot: `P57_SNAPSHOT=1`
- Legacy v3 comparison: `P55_CANDIDATE=localbg-masked`, `P55_MARGIN=25`
- Upstream probes: `P56_QR`, `P56_MARKER`

## Records
`runs/p57-snap-01..04`, `runs/p57-qr-01..06`, `runs/p57-mk-01..05`, `runs/p57-gen-01..04`, plus prior P56/P55 evidence.
