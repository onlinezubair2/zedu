# ZEDU OMR AUTONOMOUS RELIABILITY PROGRAMME
## Morning Completion Report

**Programme:** ZEDU-OMR-AUTONOMOUS-RELIABILITY-01  
**Date:** 2026-12-16  
**Production changes:** none  
**Git publication:** none

### A. Executive outcome
The known 4,816 stress failures remain fully accounted for. The dominant historical groups were reproduced and experimentally decomposed: `SHEET-0046` requires brightness+noise (or the full combination) at the high threshold; `SHEET-0050` requires contrast+noise. Lower thresholds remove those false-filled groups but shift errors. A new controlled factory with source-level partitions and a fresh locked holdout was built. Nine isolated candidates were evaluated; C4 (local background + minimum contrast) produced **0 false-filled / 0 false-empty / 21 review** on the fresh holdout versus **515 false-filled** for the fixed-threshold control. No production candidate was promoted, and no physical validation was performed.

### B. New experiments
- New main factory source sheets: **16**
- New main factory images: **48**
- New locked-holdout source sheets: **4**
- New locked-holdout images: **12**
- New synthetic recognition evaluations: **8,550** bubbles across 60 images (6,600 factory + 1,950 locked holdout)
- Candidate configurations evaluated: **9**
- Production regression suites: **95** (all PASS)
- Historical stress evaluations reproduced: **320** with **0** metric mismatches.

### C. Recognition comparison
Factory (48 images / 6,600 bubbles):

| Metric | C1 fixed t208 | C4 multi-region |
|---|---:|---:|
| Correct | 4,980 | 6,523 |
| False-filled | 1,570 | **0** |
| False-empty | 50 | 75 |
| Review | 0 | 2 |

Fresh locked holdout (12 images / 1,950 bubbles):

| Metric | C1 fixed t208 | C4 multi-region |
|---|---:|---:|
| Correct | 1,428 | 1,929 |
| False-filled | 515 | **0** |
| False-empty | 0 | 0 |
| Review | 7 | 21 |

C4 is frozen but **not production-validated**.

### D. Known failure resolution
| Sheet | Reproduced? | Root cause | Candidate improvement | Remaining errors |
|---|---|---|---|---|
| `SHEET-0046` | Yes, 3,356 | brightness+noise sufficient at t216; fixed 0.14 band | C4 removes false-filled in new factory/holdout | 143 historical band reviews; historical candidate not re-run |
| `SHEET-0050` | Yes, 1,277 | contrast+noise sufficient at t216 | C4 removes false-filled in new factory/holdout | 527 historical ambiguous-margin reviews |
| `SHEET-0049` | Yes, 173 | probable stray/edge contamination in 0.09–0.14 band | Not isolated | 173 unresolved band reviews |
| `SHEET-0048` | Yes, 10 | probable faint erased residue | Not isolated | 10 unresolved band reviews |

### E. Full pipeline audit
- Ingestion: PARTIAL.
- Orientation/normalization: PARTIAL.
- Marker detection/registration: PARTIAL.
- ADM geometry: **BLOCKED for independent correctness**.
- Bubble segmentation/classification: **PARTIAL / known failure**.
- Question aggregation: PARTIAL.
- Scoring: PARTIAL (existing suites pass).
- Persistence: PARTIAL (existing suites pass; no destructive browser test).
- Review interface: PARTIAL.
- Export: PARTIAL.
- New integration defect: CSP `connect-src 'self'` conflicts with the opt-in external HTTPS delivery relay.

### F. Geometry
No independent ADM specification was found. `buildAdmGeometry` and `docs/omr-maps` remain circular. `ADM_INDEPENDENT_ORACLE_REQUIREMENTS.md` is a blank requirements template, not an oracle. No residuals were invented.

### G. Physical readiness
A capture protocol, intake requirements and progressive validation stages are prepared. **No physical photographs, device evidence or physical PASS exists.** Real owner-captured images remain required.

### H. Reliability
- `npm test`: **95 suites, all PASS** on 16/12/26.
- Evidence counts/hashes and dataset leakage gate: **PASS**.
- Historical stress per-bubble output was missing and was reconstructed from preserved fixtures.
- Performance is not yet instrumented per stage; no optimization was applied.
- The CSP/relay conflict is confirmed by source inspection and remains an owner/security decision.

### I. Production decision
**EXPERIMENTALLY IMPROVED — NOT PRODUCTION VALIDATED.**

C4 is promising but has not been tested on physical images, has not replaced production, and has not been promoted. The campaign/product remains **NOT READY**.

### J. Next recommended milestone
Run a formal C4 validation cycle with new source-separated synthetic sets and real physical captures, plus a CSP/relay decision and a production-independent regression gate. Do not change production before that cycle.

### K. Evidence manifest
- `BASELINE.md`, `BASELINE_HASHES.json`
- `REPOSITORY_RECOGNITION_PIPELINE_MAP.md`
- `forensic/FAILURE_CAUSAL_CHAIN.md`
- `forensic/SHEET0046_INTERACTION_ANALYSIS.md` — hash `90F134B5866B1562EE4F1C95717E20F02FC4F9DF9B2C2D13978EBB2AB3F04990` (interaction results)
- `forensic/SHEET0050_INTERACTION_ANALYSIS.md`
- `forensic/SHEET0049_SHEET0048_ANALYSIS.md`
- `synthetic-factory/SYNTHETIC_FACTORY_SPEC.md`
- `synthetic-factory/manifests/dataset-manifest.json` — `C2B694E55E7F29B1DDF48943CB79D95D5EBEDD0125068881D0E6A7CD607334FA`
- `synthetic-factory/locked-holdout/manifest.json` — `B8D0C962C1A0CA19754E119BE31DD3145F985BDD239D398BA87F97B9B4CE89DB`
- `candidates/CANDIDATE_COMPARISON.json` — `4A61C9A40C13DA6E84A25EA5861BFE8EAC45BE03DFE26B8B39BF988E019DFF4A`
- `candidates/evaluate-candidates.mjs` — `1DDE1D8D94486586BBDDE86C0831F673FB6CE70445569DFF466DF0B7267D7C5E`
- `experiments/frozen-evaluations/locked-holdout-results.json` — `C6611E148190755956CDB694E6176D21E979D54AAC5D5A6CF0F4603FC6499E80`
- `pipeline-audit/FULL_PIPELINE_AUDIT.md`
- `geometry/GEOMETRY_ORACLE_RECOVERY_REPORT.md`
- `geometry/ADM_INDEPENDENT_ORACLE_REQUIREMENTS.md`
- `physical-readiness/PHYSICAL_VALIDATION_READINESS.md`
- `quality-gates/OMR_AUTOMATED_QUALITY_GATE.md`; gate result `04D6DF09C9E172852EF073BF6401712F1970CFE376D955560B06005593548297`
- `security/OMR_RELIABILITY_AND_SECURITY_AUDIT.md`
- `review-workflow/OMR_REVIEW_WORKFLOW_RESEARCH.md`
- Historical baseline: checkpoint `447D8D9462790981CD7B293F01B29E3D5CFB64DF60C0A9A8532F1DF380F9DEE9`; forensic ledger `CF72308B306AA2C98B8B144F347669781A1AF749270A613A9E37AD1BC7D20356`.
