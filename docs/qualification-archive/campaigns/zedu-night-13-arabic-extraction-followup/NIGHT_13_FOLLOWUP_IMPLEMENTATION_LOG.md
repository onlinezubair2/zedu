# Night 13 Follow-up — Implementation Log

## Production changes

**None.** The production Chromium PDF path was reverted to the Night 13 baseline after the candidate experiment.

## Experiments performed

1. Inspected Type0/Identity-H fonts, ToUnicode CMaps and font descriptors.
2. Tested `tagged` Chromium PDF output — no change to Arabic extraction.
3. Tested multiple Windows Arabic-capable font families — no reliable improvement.
4. Tested `bdi` token isolates with ligature disabling — PyMuPDF exact, pdf.js still not exact, mixed layout changed.
5. Extracted baseline with PyMuPDF and pdf.js independently.
6. Verified baseline search behavior.

## Artifacts

- Baseline PDFs in `pdf-package/`.
- Candidate experiment PDF: `pdf-package/candidate-bdi-class.pdf` (not production).
- Extraction/search JSON in `test-results/`.

## Decision

No speculative repair merged. Recommend an explicit supported-output contract: visual multilingual PDFs are supported; exact logical Arabic copy/search is not guaranteed by the current renderer.
