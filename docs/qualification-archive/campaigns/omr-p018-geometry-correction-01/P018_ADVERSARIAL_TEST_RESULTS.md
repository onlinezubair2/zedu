# P0.18 Adversarial Test Results

**Result: PASS.**

The independent checker validated the unmutated revised reference with zero errors and detected all 17 deliberate mutations:
- identity displacement into marker
- marker displacement into identity
- bubble pitch reduction
- bubble diameter increase
- QR quiet-zone removal
- QR payload corruption
- QR module-size violation
- missing identity label
- swapped identity groups
- reversed digit order
- duplicate bubbles
- missing bubbles
- extra bubbles
- overlapping regions
- raster dimension change
- page scale change
- invalid tolerance value

Valid reference: no errors. The checker rejects deliberately defective layouts.
