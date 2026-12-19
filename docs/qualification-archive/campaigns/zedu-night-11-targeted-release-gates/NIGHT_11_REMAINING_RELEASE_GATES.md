# Night 11 Remaining Release Gates

## Software-controlled

1. **PDF Unicode rendering** — Arabic, Chinese and some accented names produce garbled glyphs. A Unicode-capable embedded font or HTML-to-PDF path is required.
2. **Unicode PDF human/visual acceptance** — after the software fix, inspect the long-name/Unicode page.
3. **Missing numeric-value contract** — legacy exports normalize absent marks to 0. Decide whether missing must be blank/null.

## External / unavailable

4. **Human visual PDF approval** — package is ready; no approval obtained.
5. **Real camera qualification** — no camera or video input available.
6. **Storage quota exhaustion** — not reproducibly forced.
7. **Storage unavailable / power loss / hard process kill** — not tested; no claims.

## Non-gates / excluded

- Physical OMR remains excluded.
- Night 08 original bytes remain unavailable.
- No new persistence architecture, OMR change or candidate promotion is recommended.

## Priority

Fix PDF Unicode first; it is software-controlled and affects identity fidelity. Camera and power-loss remain external limitations.
