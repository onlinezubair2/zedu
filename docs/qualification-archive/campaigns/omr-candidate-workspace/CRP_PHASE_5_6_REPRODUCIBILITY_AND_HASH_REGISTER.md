# ZEDU-OMR-CRP-01 — Phase 5.6 Reproducibility and Hash Register

**No duration metric is used.**

| Item | Value |
|---|---|
| Production reference | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |
| Original candidate code | `harness/candidate-runner.mjs` |
| Original candidate SHA-256 | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Phase 5.6 generator | `harness/production-generator.mjs` |
| Phase 5.6 generator SHA-256 | `608CDA3EC15212A74F4880CB9A550B5ABD1B37501A8078A5B4ED43D49C8C6319` |
| v3 invocation | `P55_CANDIDATE=localbg-masked`, `P55_MARGIN=25`, optional `P56_QR/P56_MARKER` for upstream probes |
| Evidence class | `synthetic_diagnostic` |

## Records
- P56 runs: `runs/p56-01` … `runs/p56-10`.
- Each run contains `result.json`, `truth.json`, `sheet.ppm` and stage/bubble diagnostics.
- Prior P52–P55 evidence remains unchanged.

## Integrity limitation
The v3 algorithm is embedded in the generator mode rather than a standalone v3 source file. Behavior is reproducible by configuration; exact source-version immutability is a residual limitation.
