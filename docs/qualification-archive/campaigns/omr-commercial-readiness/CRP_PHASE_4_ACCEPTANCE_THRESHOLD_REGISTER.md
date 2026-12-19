# ZEDU-OMR-CRP-01 — Phase 4 Acceptance Threshold Register

**Status:** reconciliation only; **no threshold is changed, lowered, raised or newly approved**.  
**No duration threshold or metric exists.**

## 1. Authoritative programme thresholds

| Acceptance item | Existing value | Source | Population / denominator | Evidence class | Definition complete? | Recommendation | Approval |
|---|---|---|---|---|---|---|---|
| Clean per-mark accuracy | **≥99.5%** | `07-phase-3-robustness.md` §7.5; `10-roadmap-milestones.md` M3; `12-success-metrics.md` | Synthetic clean set; per-mark | synthetic validation | **INCOMPLETE** — “clean” set and review treatment need exact definition | Preserve value; define clean set and denominator in evaluation manifest | Owner confirms definition; value unchanged |
| Degraded per-mark accuracy | **≥98%** | same sources | Synthetic degraded set; per-mark | synthetic validation | **INCOMPLETE** — “degraded” set/severity composition undefined | Preserve value; fixed degradation manifest required | Owner confirms definition; value unchanged |
| Review-route rate, clean | **1–2%** | `07` §7.5; `10` M3; `12` | Mark/item population; “clean” set | synthetic/real | **INCOMPLETE** — item vs question vs sheet denominator; whether a hard gate or calibration band | Preserve band; report bubble and question denominators separately; clarify gate status | Owner |
| Review-route rate, degraded | **5–10%** | same | Mark/item population; “degraded” set | synthetic/real | **INCOMPLETE** — same | Preserve band; clarify gate status | Owner |
| Real-sheet silent-error rate | **≤0.5% of auto-accepted marks** | `07` §7.5; `10` M3; `12`; `13` review-remediation | Auto-accepted marks on physical corpus | physical validation | **PARTIAL** — “auto-accepted mark” and “silent error” need Phase 4 formula | Preserve value; use Phase 4 silent-error definition; report numerator/denominator | Owner/institution confirms physical interpretation |
| Real-sheet per-mark accuracy | **≥98% (initial, calibrate)** | `07` §7.5; `10` M3; `12` | Every corpus mark against adjudicated truth | physical validation | **PARTIAL** — calibration status and review treatment need definition | Preserve value; do not silently recalibrate; report base-sheet/subgroup | Owner/institution |
| Auto-accept correction rate | **≤1%** | `12-success-metrics.md` | Auto-accepted marks; audit/correction sample | production/real | **INCOMPLETE** — audit sampling and correction definition | Preserve as operational metric; define audit population | Owner |
| Ambiguous marks silently resolved | **0** | `12-success-metrics.md`; D-022 architecture | Every ambiguous mark | all | **PARTIAL** — “ambiguous” must use the declared review rule | Preserve zero; define ambiguity/review-required set | Owner/technical |
| Occluded-corner decode | **100% of one-of-four-occluded synthetic warps** | `07` §7.5; `10` | Synthetic registration warps | synthetic | **PARTIAL** — fixture set/version must be fixed | Preserve; register exact fixture set | Technical |
| M2 clean fixture decode | **10/10, per-mark 100% clean** | `10-roadmap-milestones.md` M2 | M2 fixture set | synthetic milestone | **PARTIAL** — historical milestone, not v1.0 gate | Preserve as milestone evidence; do not substitute for M3 | Owner/technical |

## 2. Synthetic design targets (not automatically governing production acceptance)

These appear in `docs/fixture-factory-design.md` as harness/design targets. They are **not** silently promoted to production acceptance.

| Target | Value | Source | Status |
|---|---:|---|---|
| Clean per-mark accuracy | 100% | fixture-factory design | design target |
| Clean review-route | 0% | fixture-factory design | design target |
| Shadow non-uniform classification | ≥80% | fixture-factory design | design target |
| Occluded-corner decode | ≥90% | fixture-factory design | design target |
| JPEG quality 90 per-mark | ≥95% | fixture-factory design | design target |
| Blur sigma 1.5 per-mark | ≥90% | fixture-factory design | design target |
| All degraded silent errors | 0 (flags-or-correct) | fixture-factory design | design target; stricter than generic silent-error threshold; not a production threshold without approval |

## 3. Items with no existing numeric threshold
- False-filled rate: no independent numeric limit found; it is an input to per-mark and silent-error metrics. **Do not invent one.**
- False-empty rate: no independent numeric limit found. **Do not invent one.**
- Per-sheet exactness: no existing numeric threshold found. **Do not invent one.**
- Multiple-mark detection: no existing numeric threshold found; owner/academic semantics unresolved.
- Worst-case base-sheet performance: reporting required; no existing numeric floor found.
- Physical corpus size: M2 requires 40 core + 20 degradation; this is a coverage requirement, not a performance threshold.

## 4. Threshold integrity rules
- No threshold may be changed to make a candidate pass.
- Preserve current values; resolve definitions under owner review.
- Mark unresolved interpretation `DEFINITION INCOMPLETE`; do not reinterpret silently.
- Existing synthetic targets do not substitute for physical validation.
- Historical campaign scores are diagnostic evidence, not governing acceptance thresholds.
- A failed mandatory gate cannot be offset by a stronger aggregate score.
