# P0.21 Failure Forensics

## Valid expected-clean sheets

- 48/48 review-clean across development, validation and locked holdout.
- 0 false-filled, 0 false-empty, 0 clear reviews.
- All clear marked and clear empty bubbles remained automatically classified.
- No valid sheet was lost to over-review.

## Ambiguous gray cases

- 111/111 cases were routed to `review`.
- 0 were auto-marked; 0 were auto-empty.
- The guard intercepted every E2 `marked` result whose centre mean was above 16.
- Boundary intensities 64 and 224 were both reviewed.
- JPEG, brightness and rotation gray variants were all reviewed.

This resolves the P0.20 failure without weakening E2.

## Marker raw detector

Raw detector problems remain by design and are visible:

- 12 spurious candidates: header false positive (ID 975), invalid QR-adjacent ID 42, and wrong-location allowed ID 0.
- 3 duplicate candidates: repeated ID 2 under -0.5 degree rotation.
- 3 missing detections: physically covered ID 2.

Arbitration results:

- 93/93 valid four-marker sets accepted.
- 3/3 missing sets rejected.
- 0 incorrect marker-set acceptances.
- 0 false accepted marker candidates.

The raw detector is not considered trustworthy; the arbitration layer is what makes the final set safe.

## Intentional invalid inputs

| Input | Result |
|---|---|
| Multiple marks | Preserved as multiple; not collapsed to one |
| Gray fill | Review |
| Missing marker | Marker set rejected; no registration attempted |
| Invalid marker ID | Rejected; correct four accepted |
| Wrong-location duplicate ID | Rejected; correct four accepted |
| Blank answers | Empty, no false fill |

## Residual risks

- Guard thresholds are synthetic-derived and photometric only.
- A very dark gray or a very light gray near the tested boundaries could require new evidence.
- Marker arbitration relies on expected page locations; a grossly warped page may put a valid marker outside the 20 mm window.
- No physical print, camera, lighting or paper evidence exists.
