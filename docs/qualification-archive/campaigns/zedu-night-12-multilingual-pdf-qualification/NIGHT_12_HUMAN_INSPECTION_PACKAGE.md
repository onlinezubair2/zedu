# Night 12 Human Inspection Package

Directory: `pdf-package/`.

## Contents

- `multilingual-class.pdf` — 10 students, 3 pages.
- `page-english.png`, `page-arabic.png`, `page-chinese.png`, `page-mixed.png`.
- `individual-ar.pdf` / `.png`.
- `individual-zh.pdf` / `.png`.
- `individual-punct.pdf` / `.png`.
- `multilingual-pdf.json` — page map, extraction sample, embedded fonts.
- `pdf-normalized-verification.json` — independent character coverage/order.

## Human checks

Use `pdf-package/INSPECTION_CHECKLIST.md`.

Human approval remains **pending**. The automated checks prove character presence, embedded fonts, page rendering and identity/score alignment, but cannot prove shaping, RTL reading order or visual clipping.

## Key automated observations

- 3 pages; English, Arabic, Chinese and mixed names on page 1.
- 4 embedded font subsets.
- No `U+FFFD`.
- Arabic characters present after NFKC normalization; extraction may expose presentation forms.
- `李小龙` extracted exactly.
