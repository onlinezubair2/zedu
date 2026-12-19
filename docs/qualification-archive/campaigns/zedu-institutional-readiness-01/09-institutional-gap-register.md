# 09 — Institutional Gap Register

| Gap | Level | Severity | Evidence | Workaround | Proposed action | Risk |
|---|---|---|---|---|---|---|
| No HOD/principal dashboard or institution-wide exam overview | HOD/Principal | High | No route; only teacher profile | Manually open each exam/class | Improve / defer implementation until scope approved | Medium |
| No consolidated multi-class/subject reporting | HOD/Principal | High | Reporting assessment | Export per exam and combine externally | Improve with explicit comparability metadata | Medium |
| No institution switching or enforced tenant separation | Institution | High | Institution rows exist; no switch/partition | Separate browser profiles/installs | Defer; architecture design required | High |
| No staff/role administration UI | HOD/Principal | Medium | Auth helper model exists; no UI | Direct data setup only | Improve | Medium |
| Import is class-scoped and not leadership-oriented | Teacher/Institution | Medium | Service/view inspection | Per-class import | Improve only with validated bulk workflow | Medium |
| Human usability/mobile not evaluated | Teacher | Medium | Automated screenshots only | None | Human usability study | Low |
| Offline cold start not re-qualified | Teacher | Low | Prior local-first evidence | Reload/restart evidence | Re-run when release gate requires | Low |
| Physical print/camera/OMR not qualified | Institution | Medium | No hardware | External service | Defer / external qualification | Medium |
| Exam/result lock is explicit but no leadership confirmation workflow | HOD/Principal | Low | Lock guards verified | Teacher lock process | Consider after dashboard | Low |

## Priority

1. Leadership visibility/reporting.
2. Explicit institutional separation/scope decision.
3. Staff/role administration.
4. Human usability and import validation.

No cosmetic work should precede these.
