# Zedu OMR Production Contract

## Current production path

Input: a still image or PDF page from the existing capture/intake flow.

Template identification: existing production sheet/template metadata and QR path (`qr-decode`, `registration`, production sheet geometry). ADM-X50-v3 is not production.

Preprocessing: existing image intake, grayscale/thresholding, capture gates.

Marker detection: production ArUco detection (`aruco-fiducials`).

Registration: production homography/registration modules.

Bubble sampling: production sheet geometry and reader.

Classification/confidence/review: production OMR reader and mark-confidence policy.

Identity reading: production identity decoder.

Output: persisted result and review metadata; no experimental wrapper.

## Boundary contract

1. **Acquisition** — image bytes + source metadata.
2. **Template identification** — template id/version, QR payload, explicit rejection on mismatch.
3. **Registration** — homography, residual, validity decision.
4. **Sampling** — question/option/identity coordinates and sampling regions.
5. **Classification** — marked/empty/review plus diagnostics.
6. **Ambiguity handling** — review routing; never silently accept ambiguous.
7. **Human review** — decisions, reason, audit trail.
8. **Scoring** — answer key + policy + outcomes.
9. **Persistence** — one result schema at the DB boundary.

## Non-promotion rule

ADM-X50-v3, P0.21 E2/C4, and P0.21 safeguards are experimental. They must not be substituted into production scanning until a separately authorized integration and physical validation.
