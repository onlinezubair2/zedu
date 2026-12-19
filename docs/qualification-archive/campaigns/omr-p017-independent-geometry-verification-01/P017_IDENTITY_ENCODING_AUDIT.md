# P0.17 Identity Encoding Audit

- 10 columns: 5 roll, 3 Test ID, 2 Set; 10 digit rows in order 1..9,0.
- Individually, 100 bubbles and unique keys are valid.
- The grid deliberately lacks printed column labels/group separators in the P0.16 prototype; this is ambiguous for a student/operator.
- Leading-zero preservation is possible via the bottom 0 row, but the specification does not explicitly state leading-zero interpretation for roll/Test ID/Set.
- Empty vs multiple marks are not fully defined for identity decoding; review routing policy must be explicit.
- No two different filled identity codes map to the same digit sequence in the nominal grid, but ambiguity in column group labeling remains an implementation risk.

**Status:** needs specification clarification; not a proven collision except the marker overlap.
