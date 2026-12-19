# Digital Reference Evidence Index

## Evidence boundary

- Evidence class: `DIGITAL_REFERENCE_TEST`.
- This workspace never writes to `../stage-1-bubble-only`.
- Digital results must never be mixed with physical-validation results.
- No marker detection, physical homography, camera metadata, physical DPI gate,
  or physical reprojection gate is used.

## Separate physical evidence

The physical Stage 1 evidence and diagnostic report remain in:

```text
../stage-1-bubble-only
../stage-1-bubble-only-recapture/evidence/original-stage-1
```

They are not inputs to this digital test.

## Digital slot

| Slot | Expected file | Status |
|---|---|---|
| `DIGITAL-REF-01` | `DIGITAL-REF-01.jpg` | `MISSING` |

## Ground truth

| A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|
| filled | empty | filled | empty | filled | empty | filled | empty | filled | empty |

Source: digital corrected bubble-sheet PDF.

## Outputs

Digital-only files:

- `measurements.csv`
- `results.json`
- `results.md`
- `capture-manifest.json`

No physical Stage 1 file is modified by this workflow.
