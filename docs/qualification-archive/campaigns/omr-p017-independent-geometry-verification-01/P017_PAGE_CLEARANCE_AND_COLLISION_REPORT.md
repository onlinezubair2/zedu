# P0.17 Page Clearance and Collision Report

Nominal regions:
- Safe page: 15–195 mm x, 15–282 mm y.
- Marker 3 (BL): x 18–32, y 265–279 mm.
- Identity column 0: x=28 mm; digit rows y=230,235,...,275; radius 1.8 mm.
- Answer grid: x 28–174, y 100–208; radius 2.5 mm.
- QR: x 150–172, y 45–67 mm.

## Critical collision
Marker 3 overlaps identity column 0 at digit rows:
- digit 8: (28,265)
- digit 9: (28,270)
- digit 0: (28,275)

The circle-to-rectangle distance is less than the 1.8 mm identity radius. This is a hard geometry contradiction.

## Proposed correction (not applied)
Move the identity-grid origin from x=28 mm to **x=40 mm**, keeping the 10 columns at 8 mm pitch (x 40–112 mm). This clears marker 3 (max x=32) by 8 mm. Alternative: move the identity grid up to y=218 mm; this is tighter and should be checked for answer-grid clearance.

## Other clearances
- QR to marker 1/3: QR box does not overlap, but marker quiet zone is undefined.
- Answer grid to QR/markers: nominal gaps >5 mm.
- Answer option centre pitch 6 mm, diameter 5 mm → 1 mm edge gap; tolerance unresolved.
- Identity bubble-to-bubble: 5 mm row pitch vs 3.6 mm diameter → 1.4 mm nominal gap.
