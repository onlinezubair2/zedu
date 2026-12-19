# ZEDU-OMR-CRP-01 — Phase 5.10 Registration and Geometric Fidelity Report

**No duration metric is used.**

## Findings
- For resample 0.85, QR decodes but only one marker remains; registration is not reached, so homography fidelity cannot be assessed.
- For resample ≤0.70, QR and marker detection both fail upstream; registration is not reached.
- For conditions passing upstream, registration succeeds; no independent coordinate oracle is available beyond the synthetic renderer/layout, so no independent geometry-fidelity claim is made.
- The existing generator shares geometry with the production ADM map; this limits independent coordinate validation.

## Limitation
Independent registered-sheet geometry residuals were not available in this matrix. This remains unresolved.
