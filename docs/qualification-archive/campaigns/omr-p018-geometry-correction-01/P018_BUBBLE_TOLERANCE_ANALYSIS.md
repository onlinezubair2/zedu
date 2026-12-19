# P0.18 Bubble Tolerance Analysis

- Bubble diameter: 5.00 mm; diameter tolerance ±0.15 mm.
- Centre-position tolerance: ±0.20 mm per bubble.
- Option centre pitch: 7.00 mm.
- Print scale error: ±0.5% of 7 mm = ±0.035 mm.
- Page distortion allowance: ±0.20 mm.
- Worst-case two adjacent bubbles move toward each other:
  `7.00 - (5.00+0.15) - 2(0.20) - 0.035 - 0.20 = 1.215 mm`.
- Defined minimum edge clearance: 1.0 mm.
- **Worst-case 1.215 mm > 1.0 mm → PASS.**
- Row pitch 12 mm and identity row pitch 5 mm have larger margins.
