# ZEDU-OMR-CRP-01 — Phase 5.6 Candidate Version Integrity Audit

**No duration metric is used.**

## 1. Original candidate
- `localbg-t128` code: `harness/candidate-runner.mjs`
- SHA-256: `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE`
- Prior results preserved under `runs/baseline-t128*`, `runs/localbg-t128*`, `runs/p52-*`.

## 2. v3 implementation location
`localbg-masked-v3` is not a separate candidate file. It is implemented in:
- `harness/production-generator.mjs`
- invocation: `P55_CANDIDATE=localbg-masked`, `P55_MARGIN=25`
- mask: neighbor exclusion radius `1.05r`; annulus `1.30r–1.75r`; interior `0.70r`.

## 3. Hashes
| Item | SHA-256 |
|---|---|
| v3 generator at Phase 5.5 | `1B4C43DFE4D91A6ADC3728AA66C6B0420D70384BA3952FEBB3B0E24BF05995CE` |
| current Phase 5.6 generator | `608CDA3EC15212A74F4880CB9A550B5ABD1B37501A8078A5B4ED43D49C8C6319` |

## 4. Integrity finding
The v3 **behavior** is reproducible by the mode/margin configuration, but the exact Phase 5.5 generator file was not preserved as a standalone byte-identical artifact. The current generator adds optional QR/marker degradation modes; with those modes disabled, the v3 processing path is unchanged.

This is a **source-version integrity limitation**:
- historical v3 results remain preserved;
- candidate behavior can be reproduced by configuration;
- but there is no standalone v3 source hash for the current file.
Future candidate work should snapshot each candidate to an immutable file.

## 5. Status
Candidate remains unfrozen. The integrity limitation is reported rather than hidden; no evidence was deleted.
