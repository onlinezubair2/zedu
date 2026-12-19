# Night 12 Release Assessment

## Classification

**C — APPLICATION FUNCTIONALITY QUALIFIED — RELIABILITY GAPS REMAIN.**

## Qualified

- Multilingual class PDF and individual Arabic/Chinese/punctuation PDFs generated through the actual app print route.
- 3-page mixed report; 4 embedded font subsets; no replacement characters.
- English PDF path and existing exports regress cleanly.
- 104/104 suites, check, lint, build and verify pass.
- Crop lifecycle remains intact.
- Preflight safety blocks Night 01–11 paths.

## Not qualified

- Multilingual per-student ZIP/share/relay PDFs are unsupported (guarded, not silently corrupt).
- Arabic exact logical-order extraction is not established.
- Human visual approval is pending.
- Camera, quota, power-loss remain external/unavailable.

## Why not A/B

The core class/individual multilingual visual path is repaired, but multilingual result-card delivery paths remain software-limited, and all external validation is pending. A/B would overstate closure.

## Why not D/E

The original garbled-glyph defect is no longer produced by the qualified class/individual path; regression is strong. Remaining issues are specific and documented.
