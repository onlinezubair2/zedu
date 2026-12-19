# ZEDU-OMR-CRP-01 — Phase 5.12 Compression and QR/ArUco Robustness Report

**Status:** **VALIDATED — NO FAILURE AT TESTED SETTINGS**  
**No duration metric is used.**

- QR decoded and all 4 markers were detected in every P62-BASE and P62-REC run.
- Tested: q2/q10/q20/q30 single compression; q30 three recompression cycles; q31 five recompression cycles.
- The strongest tested setting (q31, five cycles) still passed QR, markers and registration on S50 and S200.
- No lossy-compression failure boundary is reported because none occurred.

These are synthetic sheet images only; physical scanner/camera compression remains untested.
