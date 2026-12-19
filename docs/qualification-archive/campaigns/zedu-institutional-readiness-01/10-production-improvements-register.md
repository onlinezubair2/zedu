# 10 — Production Improvements Register

## Retained changes

**None in this campaign.** No production source, schema, report, PDF, scoring, import or storage code was changed.

## Existing retained change from prior campaign

`src/app.js` forwards `allowLocked` to `store.updateResult`; validated in RELIABILITY-14 closeout.

## Deferred candidates

- Leadership dashboard and consolidated reporting: defer until report population/comparability contract is approved.
- Institution switching/tenant separation: defer; requires architecture and security-boundary design.
- Staff/role administration: defer; requires validated institutional workflow.
- Bulk leadership import: defer until a real institutional file workflow is specified.

No speculative dashboard or multi-tenant feature was built.
