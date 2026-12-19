# ZEDU-OMR-CRP-01 — Phase 5 Entry Authorization Dependency Matrix

**Status:** read-only entry assessment. No candidate implemented.  
**No duration metric is used.**  
**Conclusion:** technical prerequisites for isolated synthetic work are identifiable, but **no documented owner authorization exists for Phase 5**.

## 1. Activity dependency matrix

| Activity | Technical prerequisites | Owner approval | Institutional approval | Physical evidence |
|---|---|---|---|---|
| Isolated synthetic candidate development | Candidate workspace/C10; immutable production reference; explicit candidate config; existing synthetic fixtures/truth; no holdout/physical use | **Required** — no Phase 5 authorization documented | Not required for synthetic-only work | Not used |
| Synthetic regression evaluation | Existing test suites; candidate harness; baselines; partition rules | **Required** as part of Phase 5 authorization | Not required | No |
| Validation-set comparison | Development/validation base identities independent; Phase 4 metric contract; no holdout | **Required**; confirm metric contract | Not required | No |
| Frozen holdout evaluation | Candidate frozen; holdout custodian; adjudicated truth; sealed manifest; authorized evaluation protocol | **Required** | **Required** for custodian/truth/privacy | Depends on approved holdout |
| Physical corpus collection | Authorized source/privacy/consent; provenance; labellers; storage; physical protocol | **Required** | **Required** | **Yes** |
| Physical device validation | Physical corpus; device/printer/paper scope; capture protocol; independent labels | **Required** | **Required** where institutional data/site is involved | **Yes** |
| Pilot deployment | Candidate acceptance; review workflow; privacy/security; deployment scope; rollback | **Required** | **Required** where institutional deployment/data is involved | Scope-dependent |
| Commercial release | All mandatory Phase 4 gates; physical evidence as claimed; release authorization | **Required** | **Required** where applicable | As required by claims |

## 2. Decision-level blocking summary

| Decision | Blocks candidate development? | Blocks validation? | Blocks holdout? | Blocks physical? | Blocks pilot/release? |
|---|---|---|---|---|---|
| OD-01 physical base identity | No, if synthetic-only | No | Yes for physical holdout | Yes | Yes if physical claim |
| OD-02 corpus sources | No, synthetic only | No | Yes | Yes | Yes |
| OD-03 holdout custodian | No | No | Yes | Yes for physical holdout | Yes |
| OD-04 labellers/adjudicator | No for existing synthetic truth; **yes for double/ambiguous truth** | Yes where truth unresolved | Yes | Yes | Yes |
| OD-05 double-mark scoring | No if excluded; **yes if included** | Yes if included | Yes if included | Yes if included | Yes |
| OD-06 single/multi truth | Yes where related fixtures are used | Yes | Yes | Yes | Yes |
| OD-07 severity ranges | No for existing fixtures; **yes for new matrix** | Yes for new matrix | Yes | Yes | Yes |
| OD-08 minimum base sheets | No for exploratory work; yes for formal sufficiency | Yes for formal claim | Yes | Yes | Yes |
| OD-09 physical device scope | No | No | No (unless physical holdout) | Yes | Yes |
| OD-10 production path/version | Yes for production-path candidate; current source can be immutable reference | Yes | Yes | Yes | Yes |
| OD-11 review-rate acceptance | Reporting can proceed; formal selection blocked | Yes for selection | Yes | Yes | Yes |
| OD-12 silent-error acceptance | Reporting can proceed; formal selection blocked | Yes for selection | Yes | Yes | Yes |
| OD-13 holdout compromise | No for development | No | Yes | Yes | Yes |
| OD-14 privacy/storage | No for synthetic | No | Yes if physical | Yes | Yes |
| OD-15 mandatory combinations | No for existing fixtures; yes for new matrix scope | Yes for formal coverage | Yes | Yes | Yes |
| OD-16 production observations | No; observation excluded from tuning | No | No | No | Yes for production claims |
| OD-17 template/QR/ADM versions | Yes for production-path candidate integration | Yes | Yes | Yes | Yes |
| OD-18 pilot corpus | No for synthetic development | No | No | Yes | Yes |

## 3. Earliest legitimate point
Isolated synthetic candidate development is **technically separable** from physical, holdout and institutional approvals. It is **not authorized** by the programme record: Phase 4 status says Phase 5 requires owner authorizations and acceptance-contract approval, and no approval is recorded. Therefore the earliest legitimate point is after explicit owner authorization, limited to synthetic diagnostic work, with no physical/holdout data.

## 4. Required owner approval package
1. Authorize isolated synthetic candidate development only.
2. Approve the Phase 4 metric contract for candidate comparison (or identify required changes).
3. Confirm boundaries: existing synthetic fixtures/results; optional disposable synthetic fixture authorization; no holdout, physical, production or campaign.
4. Decide whether double-mark/crossed-out cases are excluded until OD-05/06 are approved.
5. Confirm the candidate workspace and no-production-change rule.
6. Confirm no physical/institutional data is used.

Institutional approvals are not required for that restricted synthetic scope. They remain required for physical/holdout/pilot/release.
