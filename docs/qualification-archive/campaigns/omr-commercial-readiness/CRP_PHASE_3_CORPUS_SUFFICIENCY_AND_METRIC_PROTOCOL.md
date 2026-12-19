# ZEDU-OMR-CRP-01 — Phase 3 Corpus Sufficiency and Metric Protocol

**Status:** proposed protocol; no sufficiency number is asserted.  
**Existing acceptance thresholds remain unchanged.**  
**No duration metric is defined, collected or reported.**

## 1. Sufficiency is based on independent evidence
Sufficiency is assessed by:
- number of independent `baseSheetId` records per partition and per required subgroup;
- coverage of templates/QR/ADM versions;
- coverage of mark states (empty, light, partial, erased, multiple, crossed-out, unreadable);
- coverage of acquisition/printing conditions;
- coverage of combined degradation cells;
- positive and negative examples per condition;
- inter-labeller agreement and adjudication completeness;
- partition isolation and lineage integrity;
- worst-case base-sheet coverage;
- uncertainty of the resulting estimates.

A large number of derivatives does not compensate for few base sheets.

## 2. Minimum sample method
An exact minimum base-sheet count is **UNRESOLVED**. Establish it by:
1. defining the smallest subgroup that must be reported;
2. defining the precision/uncertainty needed for that subgroup;
3. estimating variability from a pilot of independent base sheets;
4. computing a base-sheet-clustered confidence interval or Bayesian precision target;
5. requiring coverage of every mandatory condition cell or explicitly marking it unresolved.

Do not invent a target count. Do not claim statistical sufficiency from synthetic derivatives. The owner/institution must approve the final minimum and any substitution rule.

## 3. Metric contract
Use `CRP_PHASE_2_METRIC_AND_ACCEPTANCE_CONTRACT.md` unchanged. Report:
- per-bubble accuracy;
- false-filled count/rate;
- false-empty count/rate;
- silent-error count/rate;
- review/abstention rate;
- correct review referral and unnecessary review;
- multiple-mark detection;
- per-question and per-sheet exactness;
- per-base-sheet and worst-case results;
- degradation/combination breakdowns;
- confusion matrix;
- confidence/uncertainty behavior where supported.

Every rate states numerator and denominator. Review is not silently counted as correct or incorrect. Invalid/missing truth is reported separately and excluded only under a predeclared rule.

## 4. Subgroup reporting
- Report development, validation and holdout separately; never pool them to hide a weak subgroup.
- Report synthetic, physical and production evidence separately.
- Report each mandatory degradation cell and each base-sheet cluster.
- Report derivative/event counts and independent base-sheet counts separately.
- Report base-sheet-clustered uncertainty, not bubble-only confidence.

## 5. Acceptance
Existing acceptance thresholds are preserved. This protocol does not lower or raise them. A candidate is not acceptable on aggregate accuracy alone; false-filled, false-empty, silent errors, review burden, worst-case base sheet and independent holdout results must satisfy the existing criteria.

## 6. No-duration policy
No campaign runtime, active time, idle time, interruption time, recovery time, execution target or time-based ranking is defined or used. Historical timestamps remain provenance only.

## 7. Unresolved decisions
Exact minimum base-sheet counts, subgroup precision targets, physical capture authorization, ground-truth labeller availability, double-mark policy and holdout custodian remain open in `CRP_PHASE_3_OPEN_DECISIONS_REGISTER.md`.
