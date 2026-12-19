# 09 — Human Usability Evaluation

## Status: IMPLEMENTED — NOT FULLY VERIFIED

No human evaluator was available. Automated navigation and screenshots were captured, but no usability approval is claimed.

## Proposed test script

1. Open `/leadership` from navigation.
2. Read total classes/students.
3. Find the pending examination and open it.
4. Read a class average and grade distribution.
5. Find outstanding review work.
6. Filter to Class A; confirm all counts change.
7. Export JSON/CSV/XLSX and print the dashboard.
8. Clear filters and confirm the full view returns.

## Automated observations

- Route and headings are reachable from the top navigation.
- Filters visibly update cards/tables.
- Empty/attention items link to existing routes.
- `screenshots/dashboard-all.png` and `dashboard-filtered.png` are available for human review.

## Pending questions for a human

- Is “Completed examinations” immediately understandable?
- Is the dense table readable on a small laptop?
- Does the class filter make context obvious?
- Are zero-result and pending labels actionable?
