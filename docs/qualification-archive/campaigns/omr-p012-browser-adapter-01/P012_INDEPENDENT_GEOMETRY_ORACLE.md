# P0.12 Independent Geometry Oracle

## Method
A separate test script (`tests/geometry-oracle.mjs`) defines source/template corner correspondences and an independent 8-unknown projective solver. It does not import adapter mapping code for its expected values.

## Hand-checked cases
- Identity: source 2481x3508 → template 2481x3508, residual 0.
- Half-scale: source 1240x1754 → template 2481x3508, residual 0.
- Different aspect: 1600x2200 → 2481x3508, residual 0.
- Projective corner map: 1600x2200 corners → template corners, residual 0.
- Wrong source dimensions with identity H: rejected.
- Wrong coordinate order: rejected.
- Singular H: rejected.
- Non-finite H: rejected.
- Out-of-bounds bubble: per-bubble out-of-bounds, not empty.

The oracle validates coordinate mapping only; it is not a second ADM template coordinate oracle.
