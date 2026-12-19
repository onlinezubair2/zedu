# Night 13 Executive Summary

## Outcome

Multilingual class and individual PDFs remain visually supported through the offline Chromium print path. Multilingual ZIP/share/relay are explicitly restricted rather than silently producing corrupted PDFs.

Final classification: **C — APPLICATION FUNCTIONALITY QUALIFIED — RELIABILITY GAPS REMAIN.**

## Evidence

- 104/104 suites pass; check, lint, build and browser verify pass.
- 3-page multilingual class report; individual Arabic/Chinese/punctuation PDFs.
- 4 embedded font subsets; no replacement characters.
- PyMuPDF independently extracts Arabic-only and Chinese names exactly; mixed Arabic/Latin/numerals and long Arabic ligatures fail exact logical-order extraction.
- Crop lifecycle remains intact.
- Preflight rejects Night 01–12 paths; Night 12 manifest verified 40/40.

## Remaining

- Multilingual ZIP/share/relay excluded from supported scope.
- Arabic mixed-direction exact extraction unresolved.
- Human PDF, camera and storage/power-loss validation pending.

No automatic Night 14.
