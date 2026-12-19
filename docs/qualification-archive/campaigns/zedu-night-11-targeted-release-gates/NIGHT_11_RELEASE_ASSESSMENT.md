# Night 11 Release Assessment

## Classification

**C — APPLICATION FUNCTIONALITY QUALIFIED — RELIABILITY GAPS REMAIN.**

## Closed

- Production crop caller and lifecycle: generation, persistence, review retrieval, reload and browser restart.
- Original-image preservation and graceful crop skipping.
- JSON export shape omission for section/subject/outcome.
- JSON lock/class/grade-distribution/mean/median/review-history contract.
- Review audit explicit pending guard and lock/history.
- Workspace preflight guards.

## Not closed

- **PDF Unicode identity rendering is defective** for Arabic and Chinese names.
- Human PDF visual approval absent.
- Real camera unavailable.
- Quota/power-loss durability unqualified.
- Missing-value normalization remains an explicit contract limitation.

## Why not A/B

A/B require no critical software-controlled export defect and completion of external validation. PDF Unicode is a software-controlled identity/export defect. Human PDF and camera are also outstanding.

## Why not D/E

Core scoring, crop lifecycle, tested exports, consumer fields and regression are broadly qualified; remaining issues are specific and documented.
