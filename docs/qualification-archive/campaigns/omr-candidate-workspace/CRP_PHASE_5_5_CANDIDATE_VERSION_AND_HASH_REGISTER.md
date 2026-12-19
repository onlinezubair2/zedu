# ZEDU-OMR-CRP-01 — Phase 5.5 Candidate Version and Hash Register

**No duration metric is used.**

| Item | Identity |
|---|---|
| Original candidate | `localbg-t128` |
| Original candidate code | `harness/candidate-runner.mjs` |
| Original code SHA-256 | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Phase 5.5 corrected version | `localbg-masked-v3` |
| Implementation | `harness/production-generator.mjs` mode `localbg-masked`, margin 25 |
| Corrected generator SHA-256 | `1B4C43DFE4D91A6ADC3728AA66C6B0420D70384BA3952FEBB3B0E24BF05995CE` |
| Production reference | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |
| Evidence class | `synthetic_diagnostic` |

## Preservation
- Original `localbg-t128` code and all P52/P53/P54 results remain unchanged.
- The corrected version is a distinguishable generator mode/configuration; no prior result was overwritten.
- No freeze decision has been made.
- No production integration or production hash exists.
