# Research Plan

## Execution order
1. Baseline lock and production pipeline map (complete).
2. Deepen forensic causal chain from the existing 4,816-row ledger (complete for grouping; interaction controls partially complete from prior work).
3. Build a controlled synthetic factory with source-level partitions and severity labels.
4. Implement isolated candidates C1-C9 in this workspace.
5. Evaluate candidates on tuning/validation; freeze promising configurations; evaluate once on locked holdout; evaluate stress separately.
6. Audit the pipeline stages that do not require physical evidence.
7. Run bounded geometry-oracle recovery and prepare the owner-completion template.
8. Prepare physical-validation intake/reporting without claiming physical evidence.
9. Build regression gates and measure performance/security/review-workflow gaps.
10. Write the synthesis and morning report.

## Constraints
- Production source read-only.
- Historical campaign immutable.
- No Git.
- No dependency installation without necessity and licence review.
- No candidate promotion.
- No physical evidence fabrication.
- Negative findings are reported as findings.

## Datasets
- Historical 40-batch stress evidence: immutable, used for causal reconstruction only.
- New synthetic factory: source sheets partitioned before variant generation.
- Locked holdout: no candidate selection after evaluation.
- Stress: separate from tuning/validation.
