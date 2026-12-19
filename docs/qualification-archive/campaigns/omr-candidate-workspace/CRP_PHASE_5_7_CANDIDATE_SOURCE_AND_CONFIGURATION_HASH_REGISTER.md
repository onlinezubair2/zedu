# ZEDU-OMR-CRP-01 — Phase 5.7 Candidate Source and Configuration Hash Register

**No duration metric is used.**

| Item | Path | SHA-256 |
|---|---|---|
| Original candidate | `harness/candidate-runner.mjs` | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Immutable v3 snapshot | `candidates/localbg-masked-v3.mjs` | `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B` |
| Production-path generator | `harness/production-generator.mjs` | `11758D7CE19C09C752E359A2CE5789E0FC8457F240923DD9D672FE09CC796B2D` |
| Production reference | repository commit | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |

## Configuration
- Annulus `1.30r–1.75r`; neighbor exclusion `1.05r`; interior `0.70r`; margin `25`; production bands read-only.

## Invocation
`P57_SNAPSHOT=1` for the snapshot; `P55_CANDIDATE=localbg-masked P55_MARGIN=25` for the legacy comparison.

## Evidence class
`synthetic_diagnostic`.
