# ZEDU OMR Autonomous Reliability Synthesis

## 1. What is demonstrably working
- The production recognition path runs end-to-end; the historical campaign produced 40 batches / 2,400 sheets / 7,360 evaluations.
- The historical stress failures are fully accounted for: 4,816 rows (3,963 false-filled, 853 review, 0 false-empty), with 0 reproduction mismatches.
- The production `npm test` baseline is green: 95 suites, all PASS.
- The new factory is deterministic and source-partitioned: 16 sources / 48 images; leakage audit PASS.
- C4 (local background + minimum contrast) eliminated false-filled outcomes on the new factory and fresh locked holdout.

## 2. What is demonstrably failing
- Fixed absolute inner-fill bands (`0.09` / `0.14`) are unusable under combined brightness/noise or contrast/noise on the known degraded shapes.
- `SHEET-0046`: 3,356 failures; `SHEET-0050`: 1,277; `SHEET-0049`: 173; `SHEET-0048`: 10.
- C1 fixed t208 on the factory: 1,570 false-filled / 50 false-empty / 0 review.
- C7 quality-gating: 6,176 review rows on 6,600 bubbles — safe only by refusing to decide.
- Independent ADM geometry is still unavailable; production geometry is circular with the renderer.
- The CSP (`connect-src 'self'`) conflicts with the opt-in external HTTPS delivery relay; this is a full-pipeline integration defect.

## 3. Cause of the major failures
- **SHEET-0046**: brightness+noise is sufficient to move empty bubbles across the fixed marked band at t216; shadow is not necessary. t200 produces zero failures.
- **SHEET-0050**: contrast+noise is sufficient; quantize is not necessary. t200 produces zero failures.
- **SHEET-0049**: 173 stray-mark band reviews at fill 0.090–0.104; probable stray/edge contamination, not independently isolated.
- **SHEET-0048**: 10 erased-mark band reviews at fill 0.103–0.134; unresolved/faint residue.
- All false-filled outcomes first appear at inner-fill sampling + fixed marked band; no QR/marker/registration failure was found in these rows.

## 4. Experimental approaches
| Candidate | Factory result |
|---|---|
| C1 fixed t208 | 1,570 FF / 50 FE / 0 review |
| C2 local background | 1 FF / 75 FE / 1 review |
| C3 per-sheet Otsu | 526 FF / 275 FE / 14 review |
| C4 multi-region | **0 FF / 75 FE / 2 review** |
| C5 spatial | 1,570 FF / 50 FE / 0 review |
| C6 uncertainty | 0 FF / 51 FE / 27 review |
| C7 quality-gated | 0 FF / 0 FE / 6,176 review |
| C8 hybrid | 1 FF / 25 FE / 1,644 review |
| C9 local Otsu-like | 1 FF / 18 FE / 60 review |

C4 was selected from tuning+validation and frozen. Fresh locked holdout: **C4 1,929 correct / 0 FF / 0 FE / 21 review; C1 1,428 correct / 515 FF / 0 FE / 7 review**.

## 5. Trade-offs
- Fixed thresholds are brittle: t208→t216 changes hundreds of decisions.
- Local-background methods remove false-filled outcomes but are conservative on erased marks (75 false-empty in the 48-image factory).
- Review-heavy strategies hide ambiguity instead of solving it.
- C4 reduces false-filled without a large review increase on the locked holdout, but it is synthetic-only and not production-validated.

## 6. Unexplained / missing evidence
- 173 stray-mark reviews and 10 erased-mark reviews remain mechanistically unresolved.
- Exact effect-strength curves and spatial shadow positions were not swept continuously.
- No independent ADM coordinate oracle; no residuals.
- No physical device/printer/paper evidence.
- No per-stage performance/memory measurement for C4.
- Stress per-bubble output was not persisted by the historical campaign; reconstruction was required.

## 7. Candidate deserving a new formal validation cycle
**C4-multi-region** is the only candidate that deserves a new formal validation cycle, because it has 0 false-filled on both the source-separated synthetic set and the fresh locked holdout, with limited review. It must not be promoted without a separate owner authorization, new independent synthetic sources, and physical validation.

## 8. Recommended next milestone
Run a formal C4 validation cycle with: (1) new source-separated synthetic tuning/validation/holdout/stress sets, (2) a frozen C4 source hash, (3) physical-device photographs and owner ground truth, (4) a CSP/relay integration decision, and (5) a production-independent regression gate. Until then: **EXPERIMENTALLY IMPROVED — NOT PRODUCTION VALIDATED**.

## 9. Evidence index
- `forensic/FAILURE_CAUSAL_CHAIN.md`
- `forensic/SHEET0046_INTERACTION_ANALYSIS.md`
- `forensic/SHEET0050_INTERACTION_ANALYSIS.md`
- `forensic/SHEET0049_SHEET0048_ANALYSIS.md`
- `synthetic-factory/SYNTHETIC_FACTORY_SPEC.md`
- `synthetic-factory/manifests/dataset-manifest.json`
- `candidates/CANDIDATE_COMPARISON.json`
- `experiments/frozen-evaluations/locked-holdout-results.json`
- `pipeline-audit/FULL_PIPELINE_AUDIT.md`
- `geometry/GEOMETRY_ORACLE_RECOVERY_REPORT.md`
- `physical-readiness/PHYSICAL_VALIDATION_READINESS.md`
- `quality-gates/OMR_AUTOMATED_QUALITY_GATE.md`
- `security/OMR_RELIABILITY_AND_SECURITY_AUDIT.md`
- `review-workflow/OMR_REVIEW_WORKFLOW_RESEARCH.md`
