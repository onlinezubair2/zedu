# Night 13 Full Regression

## Results

- Full suite: **104/104 suites pass**.
- Check: pass; lint: pass; build: pass; browser verify: pass.
- Preflight: default pass; Night 12 path abort verified.
- Night 12 manifest: 40 artifacts, 0 mismatches at start.

## PDF/export regression

- Class print PDF: 3 pages, 10 fixtures.
- Individual Arabic/Chinese/punctuation PDFs: 1 page each.
- Existing English jsPDF class/card regression: pass.
- CSV/XLSX/JSON and review-history/lock tests: pass.
- Crop lifecycle: unit 13 assertions and browser generation/persistence/reload/restart pass.
- ZIP/share/relay English pathways remain covered by existing tests; multilingual pathways are explicitly restricted.

## Extraction

- PyMuPDF: Arabic-only `عائشة خان` and Chinese names exact; mixed-direction/long-Arabic exact logical order fails and is documented.
- No manual reversal was used to force a pass.

## Storage

No new quota/power-loss qualification; see storage boundary.
