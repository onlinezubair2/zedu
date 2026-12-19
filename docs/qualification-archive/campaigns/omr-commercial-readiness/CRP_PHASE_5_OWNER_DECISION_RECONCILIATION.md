# ZEDU-OMR-CRP-01 — Phase 5 Owner Decision Reconciliation

**Status:** all decisions remain unapproved. No owner/institutional approval is inferred.  
**No duration metric is used.**

## 1. Classification summary
- **CANDIDATE-DEV BLOCKERS:** none are inherently required for pure synthetic development *except* documented Phase 5 owner authorization and the truth/selection rules for included fixtures.
- **PHYSICAL/HOLDOUT BLOCKERS:** OD-01–04, OD-08, OD-13, OD-14, OD-18.
- **ACADEMIC/SCORING:** OD-05, OD-06.
- **TECHNICAL:** OD-07, OD-10, OD-15, OD-16, OD-17.
- **OWNER RISK/SCOPE:** OD-09, OD-11, OD-12, OD-16, OD-18.

## 2. Decision-by-decision reconciliation

| ID | Current status | Approving authority | Classification / blocks | Does not block | Synthetic evidence support | Candidate dev | Validation | Holdout | Physical | Pilot/release |
|---|---|---|---|---|---|---|---|---|---|---|
| OD-01 | Unapproved | Owner/Institution | `BLOCKS PHYSICAL VALIDATION`, `BLOCKS HOLDOUT EVALUATION`, `BLOCKS COMMERCIAL RELEASE` | Isolated synthetic dev | Yes, synthetic identity defined separately | No block | No block | Yes | Yes | Yes |
| OD-02 | Unapproved | Owner/Institution/Privacy | `BLOCKS DATA COLLECTION`, `BLOCKS PHYSICAL VALIDATION`, `BLOCKS PILOT`, `BLOCKS COMMERCIAL RELEASE` | Synthetic-only dev | Yes, synthetic allowed by default proposal | No block | No block | Yes for physical holdout | Yes | Yes |
| OD-03 | Unapproved | Owner/Institution | `BLOCKS HOLDOUT EVALUATION`, `BLOCKS PHYSICAL VALIDATION`, `BLOCKS COMMERCIAL RELEASE` | Synthetic dev | Not required | No block | No block | Yes | Yes | Yes |
| OD-04 | Unapproved | Owner/Institution | `BLOCKS HOLDOUT EVALUATION`, `BLOCKS PHYSICAL VALIDATION`; **blocks double/ambiguous candidate truth if included** | Single-mark synthetic with generator truth | Existing synthetic truth can support development if truth is explicit | Conditional | Conditional | Yes | Yes | Yes |
| OD-05 | Unapproved | Academic/Owner | `BLOCKS COMMERCIAL RELEASE`; blocks multiple-mark truth | Exclude double/crossed-out cases | Can avoid those cases | Conditional | Conditional | Yes | Yes | Yes |
| OD-06 | Unapproved | Academic/Owner | `BLOCKS COMMERCIAL RELEASE`; blocks selection truth | Single-select templates with explicit truth | Yes if selection mode declared | Conditional | Conditional | Yes | Yes | Yes |
| OD-07 | Unapproved / evidence needed | Technical + Owner review | `BLOCKS DATA COLLECTION` for new matrix; `BLOCKS HOLDOUT` | Existing fixtures/results | Existing fixtures can be used unchanged | No block | Partial | Yes for new matrix | Yes | Yes |
| OD-08 | Unapproved | Owner/Institution | `BLOCKS HOLDOUT EVALUATION` formal sufficiency; `BLOCKS COMMERCIAL RELEASE` | Exploratory candidate comparison | Descriptive synthetic work possible | No block | Conditional | Yes | Yes | Yes |
| OD-09 | Unapproved | Owner/Institution | `BLOCKS PHYSICAL VALIDATION`, `BLOCKS PILOT`, `BLOCKS COMMERCIAL RELEASE` | Synthetic dev | Not required | No block | No block | No | Yes | Yes |
| OD-10 | Unapproved | Technical + Owner | `BLOCKS` production-path claim; blocks production integration | Isolated diagnostic path | Source can be immutable reference | Conditional (diagnostic) | Conditional | Yes | Yes | Yes |
| OD-11 | Unapproved | Owner | `BLOCKS COMMERCIAL RELEASE`; blocks formal candidate selection | Synthetic reporting | Existing values can be reported | No block | Conditional | Yes | Yes | Yes |
| OD-12 | Unapproved | Owner | `BLOCKS COMMERCIAL RELEASE`; blocks formal selection | Synthetic reporting | Existing values can be reported | No block | Conditional | Yes | Yes | Yes |
| OD-13 | Unapproved | Owner/Institution | `BLOCKS HOLDOUT EVALUATION`, `BLOCKS COMMERCIAL RELEASE` | Synthetic dev | Not required | No block | No block | Yes | Yes | Yes |
| OD-14 | Unapproved | Privacy/Legal + Institution | `BLOCKS DATA COLLECTION`, `BLOCKS PHYSICAL VALIDATION`, `BLOCKS PILOT`, `BLOCKS COMMERCIAL RELEASE` | Synthetic dev | Not required | No block | No block | Yes (physical) | Yes | Yes |
| OD-15 | Unapproved | Technical + Owner | `BLOCKS` formal coverage/new matrix; not existing fixtures | Existing fixture use | Existing matrix subset usable | No block | Conditional | Yes for formal | Yes | Yes |
| OD-16 | Unapproved | Owner/Technical | `BLOCKS COMMERCIAL RELEASE`; blocks production observation use | Synthetic dev | No production observation needed | No block | No block | No | No | Yes |
| OD-17 | Unapproved | Technical + Owner | `BLOCKS` production-path compatibility; blocks release | Diagnostic copy | Current source can be versioned reference | Conditional | Conditional | Yes | Yes | Yes |
| OD-18 | Unapproved | Owner/Institution | `BLOCKS DATA COLLECTION`, pilot | Synthetic dev | Not required | No block | No block | No | Yes | Yes |

## 3. Minimal owner package for Phase 5
Even though most institutional decisions do not block isolated synthetic work, the programme status explicitly requires owner authorization and acceptance-contract approval before Phase 5. The minimum package is:
1. Authorize isolated synthetic candidate development.
2. Approve the Phase 4 metric/acceptance contract for comparison purposes, or list required changes.
3. Approve the synthetic-only boundary: existing fixtures/results; optional new disposable synthetic fixtures; no holdout/physical/production/campaign.
4. Confirm treatment of double-mark/crossed-out cases (recommended: exclude until OD-05/06 approved).
5. Confirm no production changes and no commit/push.

## 4. Conclusion
No decision is approved. **Owner approval is required before candidate development.** Institutional, privacy, physical, holdout and academic approvals are not required for a strictly synthetic, isolated candidate-development scope, but they remain mandatory for later evidence and release gates.
