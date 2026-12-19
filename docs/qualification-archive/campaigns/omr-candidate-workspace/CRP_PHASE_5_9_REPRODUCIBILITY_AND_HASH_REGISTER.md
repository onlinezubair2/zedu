# ZEDU-OMR-CRP-01 — Phase 5.9 Reproducibility and Hash Register

**No duration metric is used.**

| Item | Value |
|---|---|
| Production reference | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |
| Immutable candidate snapshot | `candidates/localbg-masked-v3.mjs` |
| Snapshot SHA-256 | `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B` |
| Current generator | `harness/production-generator.mjs` |
| Generator SHA-256 | `78FA865F1C23DEBDABABACBB29C5178FE45DF767B1DED322C5836270DC262856` |
| Original candidate code | `harness/candidate-runner.mjs` |
| Original candidate SHA-256 | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Evidence class | `synthetic_diagnostic` |

## Invocation
- Snapshot: `P57_SNAPSHOT=1`
- QR/marker probes: `P56_QR`, `P56_MARKER`
- Resampling/quantization: `P59_RESAMPLE`, `P59_QUANT`

P59 runs: `runs/p59-*`.
