# Stage 1 Capture Instructions

1. Print `D:\REA cloned apps\spikes\omr-e2-physical-validation-01\physical-validation\stage1-capture-sheet.svg` at **100% / actual size** on A4; disable fit-to-page.
2. Do not add markers, QR codes or other sheet geometry; this stage is bubble-only.
3. Fill only the bubbles marked F in the supplied ground truth; leave E empty; make faint/erased/ambiguous marks for A. Place the entire sheet in frame with a little margin; keep it flat and evenly lit.
4. Capture at least 3 original photographs per condition, without renaming or resizing.
5. Do not edit, crop, convert or select only the best image; preserve all originals.
6. Put the originals in one folder. Do not create multiple manual copies.
7. Run intake with a unique session ID:
   `node D:\REA cloned apps\spikes\omr-e2-physical-validation-01\intake\physical-intake.mjs --input <folder> --session <session-id> --stage stage1 --out <output-folder>`
8. Record printer, device, paper, lighting and distance only when known; otherwise leave them blank.
9. Do not alter the prepared ground truth after seeing recognition results.

The sheet contains 20 labels: dark filled, empty, light pencil, partial fill and ambiguous/erased marks. The four ambiguous marks must be reviewed, not silently forced to filled/empty.
