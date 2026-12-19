# Night 12 Remaining Release Gates

## Software-controlled

1. **Multilingual per-student ZIP, share card and relay PDFs** still use jsPDF. They are now blocked for Arabic/CJK names rather than silently emitting garbled files, but the multilingual capability is missing.
2. **Arabic logical text extraction** is not proven. Visual rendering is handled by Chromium, but extraction exposes presentation forms/visual order.
3. **Unicode punctuation and mixed-direction visual layout** still need human inspection.

## External

4. Human visual approval of the multilingual PDF package.
5. Real camera qualification; no camera is available.
6. Storage quota exhaustion, storage-unavailable behavior, hard process kill and power loss.

## Explicit non-claims

- No physical OMR capability.
- No power-loss durability.
- No real camera capture.
- No human PDF approval.
- No claim that Night 08 evidence is intact.
