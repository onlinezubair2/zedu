# P0.17 Adversarial Test Results

The independent checker was run against a valid reference and 16 deliberate mutations. All 16 mutations were detected; however, the unmutated reference already fails the marker-to-identity collision test, so a clean PASS is impossible.

Detected mutations:
changed page size, changed DPI/page pixels, swapped option order, reversed question order, duplicate bubble ID, missing bubble, extra bubble, shifted marker, swapped marker IDs, shifted QR, incorrect radius, negative coordinate, out-of-page coordinate, missing identity column, wrong digit, corrupt reference.

Valid-reference errors:
- marker-identity collision: marker 3 with identity column 0, digits 8/9/0.

This demonstrates the checker detects faults but also finds a real defect in the specification.
