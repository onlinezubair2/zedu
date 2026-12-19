# Night 09 Exact Grade Boundary Matrix

## Policy source

`DEFAULT_GRADE_BANDS` in `src/utils/types.js`:

- A+ 90–100
- A 80–89
- B 70–79
- C 60–69
- D 50–59
- E 40–49
- F 0–39

## Browser matrix

Fixtures: 100 questions × 1 mark, max 100, so the smallest scoring increment is 1 mark. Results were review-corrected through the actual `/scan/review` route.

For each boundary (40, 50, 60, 70, 80, 90), tested:

- exactly the threshold
- one mark below
- one mark above

**18/18 passed**: total, percentage, grade and one review-history event matched independent expected values after reload.

Evidence: `test-results/grade-boundaries.json`.

## Not tested

- Configurable custom grade bands through the UI.
- Fractional mark increments below 1.
- Export/result-detail/analysis for every boundary value (grade is derived from same percentage).

## Classification

Current configured grading policy exact boundaries: **PASS**.