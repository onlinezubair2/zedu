# ZEDU-OMR-CRP-01 — Phase 5.12 Reproducibility and Hash Register

**No duration metric is used.**

| Item | Value |
|---|---|
| Production reference | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |
| Immutable snapshot | `candidates/localbg-masked-v3.mjs` |
| Snapshot SHA-256 | `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B` |
| Current generator | `harness/production-generator.mjs` |
| Generator SHA-256 | `BEC9A5943B13855D27D76E7A0F9F936AC4E03AFFF679DC299EE398EB76D54000` |
| Original candidate code | `harness/candidate-runner.mjs` |
| Original candidate SHA-256 | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Encoder | `ffmpeg` 9.0.1, `mjpeg` |
| Evidence class | `synthetic_diagnostic` |

## Records
- P61 runs: `runs/p61-*`.
- P62 single-compression runs: `runs/p62-base-*`.
- P62 recompression runs: `runs/p62-rec-*`.

P62 result JSON records `jpegQuality` and `jpegCycles`.
