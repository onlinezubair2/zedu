# Night 07 PDF Graphical Qualification

## Renderer

Night 07 established a graphical renderer using existing dependencies:

- Chromium/Playwright page
- pdfjs-dist legacy build served from the installed `node_modules`
- browser canvas render to PNG

No new dependency installed. Rendered pages: large PDF pages 1, 2, 3 and final page 63.

## Large document

`evidence/large-class.pdf`:

- 60 results, long examination title, Unicode/long names, leading-zero rolls.
- **63 pages**.
- Result table spans pages 1–2.
- Table header appears on pages 1 and 2 (repeated).
- Text extraction: 60/60 rolls, full names preserved, 0 ellipsis.
- Text-box overlap: **0** on pages 1, 2, 3 after fixing the topic-heading/table overlap.
- Rendered page ink margins are within page bounds; page 63 final content present.

Graphical files: `evidence/large-page-1.png`, `large-page-2.png`, `large-page-3.png`, `large-page-63.png`.

## Short document

`evidence/results.pdf`: 11 pages, 9/9 rolls/full names, 0 ellipsis; text-geometry check 0 out-of-bounds items.

## Remaining limitation

Page images were generated, but this model cannot consume image input; visual sign-off by a human/vision system was not performed. Programmatic rendering metrics, margin checks, text geometry, header presence and no-overlap checks were performed. Desktop PDF reader reopen was not available.

## Classification

PDF text, page geometry, graphical rendering pipeline, multi-page header repetition and overlap repair: **PASS**. Human/desktop visual qualification: **PARTIAL**.