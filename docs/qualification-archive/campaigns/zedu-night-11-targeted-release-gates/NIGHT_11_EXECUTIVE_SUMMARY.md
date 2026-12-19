# Night 11 Executive Summary

## Outcome

Night 11 closed the production crop integration and several export contract gaps, but found a **software PDF Unicode defect** for Arabic/Chinese names. Final classification: **C — APPLICATION FUNCTIONALITY QUALIFIED — RELIABILITY GAPS REMAIN.**

## Evidence

- 104/104 test suites pass; check, lint, build and browser verification pass.
- Crop lifecycle: 2/2 synthetic crops generated, persisted, retrieved, survived reload and browser restart; original image preserved.
- Export contract: 38 assertions; JSON section/subject/outcome fallback, lock/class/grade-distribution/history added.
- Preflight guard rejects Night 10 paths and outside-workspace destinations.
- PDF package prepared: 63-page large class PDF, first/middle/final pages, long-name/Unicode PDF, independent extraction.
- Camera unavailable; no real capture claimed.
- Storage: tab-close consistency passes; quota, storage-unavailable and power-loss remain unqualified.

## Critical finding

PDF identity text for Arabic and Chinese is garbled under the current standard font. This is a software-controlled export defect and prevents an A/B release-candidate award.

## Historical disclosure

Night 08 lost 12 manifest entries to overwrites during Night 09 and the copied Night 10 workflow; original bytes are unavailable and no additional Night 08 files were affected during Night 10. Night 09 and Night 10 manifests are valid. Historical evidence is not fully intact.

## Next

One narrow Unicode PDF repair, then human inspection. No automatic Night 12.
