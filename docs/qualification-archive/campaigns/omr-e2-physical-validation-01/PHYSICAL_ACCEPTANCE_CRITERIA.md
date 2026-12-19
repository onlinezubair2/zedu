# Physical Acceptance Criteria

These are proposed stage gates. They are not met until actual original owner-captured photographs are ingested and evaluated.

## Global
- Original files preserved byte-for-byte with SHA-256.
- Capture-session ID and stage recorded.
- Missing metadata listed, not invented.
- Synthetic, digital-reference and physical records never combined.

## Stage 1 — Bubble-only
- Every printed bubble has an owner/institution ground-truth label.
- Clearly filled bubbles must not be classified empty.
- Clearly empty bubbles must not be classified filled.
- Ambiguous marks may be review; they must not be silently forced to empty/filled.
- No physical PASS if originals, labels or hashes are missing.

## Stage 2 — Marker-only
- All four required marker IDs detected in each accepted image.
- Marker identity and duplicate/missing-marker failures reported separately.
- Reprojection values reported only with an independent geometry oracle; no invented threshold.

## Stage 3 — Combined
- Stage 1 and Stage 2 independently evaluated first.
- Registration failures and bubble failures reported separately.
- No combined accuracy figure that hides either failure.

## Stage 4 — Full ADM
- Owner/institution-approved ADM geometry.
- Complete capture and orientation/geometry/registration/segmentation/recognition evaluation.
- Independent ADM geometry oracle still outstanding; no residuals without it.

## Decision
No physical PASS exists at present. The only prepared physical artifact is a printable Stage 1 sheet plus protocol and intake utility.
