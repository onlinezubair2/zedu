# ZEDU-OMR-CRP-01 — Phase 3 Open Decisions Register

**No decision below is approved.** Decisions marked Owner/Institution require explicit authorization; technical recommendations are defaults only.

| ID | Question | Why it matters | Evidence available | Recommended default | Approval | If unresolved |
|---|---|---|---|---|---|---|
| OD-01 | What exactly defines a physical `baseSheetId`? | Independence and partition validity | Phase 2 lineage audit | Original captured sheet + provenance record | Owner/Institution | Physical evaluation cannot start |
| OD-02 | Which corpus sources are authorized (institutional, consented, synthetic)? | Privacy and validity | Repo governance; no corpus access authorized | Use synthetic for development; physical only with authorization | Owner/Institution | Physical evidence blocked |
| OD-03 | Who is the holdout custodian and access controller? | Prevents tuning leakage | Phase 3 governance proposal | Independent institutional custodian | Owner/Institution | Holdout cannot be created |
| OD-04 | Who are the two independent labellers and adjudicator? | Ground-truth independence | No labeller records | Named independent roles, not system operators | Owner/Institution | Evaluation labels invalid |
| OD-05 | What are the double-mark/crossed-out scoring semantics? | Resolves truth/selection ambiguity | Phase 2 gap | Separate physical state, intended response and scoring policy; review where policy unresolved | Academic/Owner | Double-mark metrics not interpretable |
| OD-06 | What is the single-select vs multi-select truth model? | Campaign/synthetic truth conflict | `routeQuestion` single default | Explicit per-template selection mode and truth contract | Academic/Owner | Truth and system cannot be compared |
| OD-07 | What are the numeric severity ranges for shadow, brightness, noise, blur, compression, perspective and scaling? | Matrix reproducibility | No calibrated ranges | Calibrate in a pilot; mark ranges unresolved until then | Technical + Owner review | Matrix cannot be reproduced |
| OD-08 | What is the minimum number of independent base sheets per subgroup? | Sufficiency and uncertainty | No pilot data | Use base-clustered precision method; do not invent a count | Owner/Institution | No defensible acceptance threshold |
| OD-09 | Which physical devices/printers/papers are in scope? | Physical representativeness | P0.8/P2.10 incomplete | Define only after authorized physical protocol | Owner/Institution | Physical evidence limited/blocked |
| OD-10 | Which production path version is authoritative? | ADM/QR vs campaign sampler | Phase 2 audit | `decodeSheet`→QR M00→`readAdmSheet` for production evidence | Technical + Owner | Results may not represent production |
| OD-11 | What constitutes an acceptable review rate and review workload? | Review burden vs safety | Existing thresholds not fully defined | Preserve existing criteria; require explicit review reporting | Owner | Candidate selection ambiguous |
| OD-12 | What constitutes a silent-error acceptance limit? | Safety | Phase 2 contract identifies gap | Preserve existing criteria; no new lower bar | Owner | Cannot declare readiness |
| OD-13 | How is a compromised holdout retired/replaced? | Evidence integrity | Phase 3 proposal | Retire and require a new independent holdout | Owner/Institution | Results may be contaminated |
| OD-14 | What privacy/storage controls apply to physical images? | Legal/privacy | No authorization for real material | Institutional privacy review and access log | Owner/Institution | Physical corpus prohibited |
| OD-15 | Which degradation combinations are mandatory vs optional? | Coverage vs feasibility | Phase 3 matrix | C01–C08 mandatory where evidence permits; mark gaps | Technical + Owner | Coverage claims incomplete |
| OD-16 | Is `production_observation` allowed to influence candidate selection? | Contamination risk | No production observations authorized | No; keep observation separate from tuning | Owner | Evidence contamination |
| OD-17 | How are templates/QR/ADM versions governed across corpus releases? | Reproducibility | Production source inspection | Version every template/map/QR identity in the manifest | Technical | Results not comparable |
| OD-18 | Is a pilot corpus authorized before full corpus construction? | Feasibility of sufficiency method | No pilot | Authorize only after Phase 4; no data collection in Phase 3 | Owner/Institution | Sufficiency remains unresolved |

## Dependencies
- OD-01/02/03/04/14/18 are prerequisites for physical/holdout work.
- OD-05/06/11/12 are prerequisites for meaningful scoring and acceptance.
- OD-07/08/15 determine corpus design and sufficiency.
- OD-10/17 determine production representativeness.
