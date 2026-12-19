# P0.20 Label Layout Comparison

## Requirement

Labels must be readable, must remain outside every E2 sampling region under the stated print and registration tolerances, and must not reduce 50 questions, four options or 100 identity bubbles.

## Candidate A — labels outside each bubble row

Option letters would be printed below or beside each 4-bubble row; identity digits would be printed beside each identity row.

Result: rejected.

- Each answer row is 12 mm pitch and 5 mm bubble diameter, leaving 7 mm between row boundaries.
- A row-side label plus tolerance stack consumes most of that gap.
- Answer A-D labels must be repeated 50 times, increasing ink and collision surface.
- The minimum label-to-sampling gap is materially smaller than the selected layout.

## Candidate B — dedicated option-label gutter

A-D labels would be placed in a vertical gutter or repeated in a dedicated left/right band using leaders to the four options.

Result: rejected.

- Four labels per question would need alignment across a 32 mm question column.
- Leaders or long repeated labels add clutter and create new glyph zones near the answer band.
- The gutter can be confused with question numbers and identity row labels.
- It uses more page space without improving separation over a single aligned legend.

## Candidate C — aligned legend outside the answer band (selected)

Layout:

- One row of A-D labels above the entire answer grid, aligned to the four option centres of each of the five question columns.
- Question numbers in a left gutter.
- Identity digit legend in a left gutter.
- Identity group headers above the identity block, outside the first-row sampling zone.

Selected measurements:

| Label class | Count | Minimum gap to nearest sampling boundary |
|---|---:|---:|
| Answer option legend | 20 | 5.250 mm |
| Question number | 50 | 3.750 mm |
| Identity row legend | 10 | 4.025 mm |
| Identity group header | 3 | 4.240 mm |

All 83 labels were checked against all 300 bubbles. Zero labels fell below the required margin.

## Why Candidate C wins

- Complete separation: no printed label enters any sampling region.
- Readability: one clear A-D legend per question column, one digit legend per identity row.
- Page space: no additional page area; the existing answer and identity footprints are unchanged.
- Clearance: minimum 3.750 mm from a sampling boundary, against a 1.0 mm answer margin and 0.75 mm identity margin.
- Print tolerance: the smallest gap remains positive under the declared tolerance stack.
- Human usability: users read one stable legend instead of per-row glyphs.
- Robustness: blank-render pixel checks found zero dark pixels in all sampling regions at 0.5x, 1x and 2x raster scales.

## Selected layout

`ADM-X50-v3` uses Candidate C. Answer bubble centres, marker positions, QR position and identity bubble centres are preserved from the P0.18 geometry. The label arrangement and format identity change, so compatibility with `ADM-X50-v2` is recorded as unverified.
