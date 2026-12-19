# OMR Reliability and Security Audit

## Findings
1. **CSP/relay integration conflict — confirmed by source inspection.** `index.html` sets `connect-src 'self'`; `src/services/delivery-relay.js` sends an opt-in HTTPS POST to an externally configured institutional endpoint. A real external relay would be blocked by the current CSP unless the policy is widened for that destination. This is a new full-pipeline integration defect and should be decided by the owner/security review, not silently changed.
2. Local-only architecture is preserved: no cloud data service, auth or telemetry was found in the scan path.
3. The only `fetch` uses found are the local branding asset and the opt-in delivery relay; the document/WordprocessingML URLs are XML namespaces, not network calls.
4. `scan-decoder.js` fails closed for unidentified QR/schema and does not invent answers.
5. Review routing is safety-oriented; it can over-route when thresholds are too conservative (C7 produced 6,176 review rows on 6,600 bubbles) and must not be treated as accuracy.
6. The historical stress campaign did not persist per-bubble stress output; that is an instrumentation/recovery weakness, corrected only by reconstruction.
7. No destructive real-browser persistence/recovery test was run in this pass; existing IndexedDB suites pass.

## Not tested
- Malicious image decoder exhaustion, real browser memory pressure, real IndexedDB interruption, browser crash during export.
- External relay with the current CSP.

## Decision
No production change. The relay/CSP conflict is a documented integration blocker.
