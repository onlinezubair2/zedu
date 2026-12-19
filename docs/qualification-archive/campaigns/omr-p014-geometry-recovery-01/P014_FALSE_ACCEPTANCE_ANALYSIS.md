# P0.14 False Acceptance Analysis

The registration harness accepted only when four markers with IDs 0-3 were detected and transformed-centre residual was < 8 px.

- 0°–7° rotations: accepted with residuals 1.35–1.67 px.
- 10°/12°/15°: only markers 0 and 2 detected; rejected.
- Perspective: accepted, residual 1.455 px.
- Translation: accepted, residual 1.345 px.
- 180° orientation: 5 detections with duplicate ID 3; rejected.
- Marker occlusion: 3 markers; rejected.
- Low-resolution half-scale: 4 markers; accepted.

No incorrect registration was accepted in this test set. However, the residuals are against P0.8 marker-sheet geometry, not an authoritative ADM answer-grid oracle.
