# Night 13 Follow-up — Supported Output Contract

## Supported

- Multilingual class PDF and individual student PDF are supported for **visual rendering** through the offline Chromium print path.
- English, Arabic-only short names and Chinese visual text are supported; fonts are embedded subsets.
- English-only jsPDF ZIP/share/relay paths remain supported.
- Marks, grades, roll numbers, ranks and review status are preserved in supported PDFs.

## Not guaranteed

- Exact logical-order Unicode extraction for mixed Arabic/Latin/numerals and long Arabic ligatures.
- Universal copy/search fidelity across PDF viewers.
- Multilingual ZIP/share/relay PDFs: explicitly restricted, not supported.

## Required wording for release documentation

> Multilingual PDFs are intended for visual result delivery. Exact Arabic text copy/search is not a supported contract with the current Chromium PDF renderer.

## Future repair (not performed)

Add a real logical text layer/ActualText mapping, or use a renderer that emits base-letter Arabic ToUnicode plus logical bidi metadata. Do not claim extraction qualification from screenshots, nor manually reverse strings.
