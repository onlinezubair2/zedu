# Night 13 Multilingual ZIP, Share and Relay Closure

## Findings

All three workflows still call the jsPDF per-student card builder, which uses standard fonts and has no Arabic shaping/bidi or CJK coverage. They cannot safely produce multilingual PDFs without a new PDF engine or embedded shaped fonts.

## Resolution

- **ZIP:** multilingual batch export is blocked with a clear user message; English-only ZIP remains available.
- **Share:** multilingual PDF sharing is blocked with a clear user message; the offline HTML card remains available, and the supported individual PDF download can be printed/saved.
- **Relay:** multilingual batch relay is rejected before any card is built; English-only relay remains.
- No workflow silently emits a corrupted multilingual PDF.

## Why this is not a silent guard

The user receives an explicit message when the workflow is unavailable. The restriction is also recorded in this inventory and in the release assessment.

## Contract preserved

- English ZIP/share/relay behavior and filenames are unchanged.
- Multilingual class/individual PDFs preserve identities, marks, grades, ranks and review status.
- No PDF engine was duplicated into a second implementation.

## Remaining gap

Multilingual per-student ZIP/share/relay is a **scope exclusion**, not a qualified multilingual workflow. A future repair requires a browser-side per-file PDF renderer with shape-capable embedded fonts.

## Tests

- Night 12/Night 13 regression confirms English ZIP/share/relay suites pass.
- Multilingual names trigger explicit restrictions; no corrupted output is produced.
