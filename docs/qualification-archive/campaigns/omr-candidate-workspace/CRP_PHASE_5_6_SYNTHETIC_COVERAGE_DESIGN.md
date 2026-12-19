# ZEDU-OMR-CRP-01 — Phase 5.6 Synthetic Coverage Design

**No duration metric is used.**

## 1. Design
Ten new P56 base configurations:
- all four ADM templates;
- clean, light-mark, shadow, rotation, perspective, blur, contrast, noise;
- QR occlusion, QR blur, QR low contrast;
- marker occlusion, marker low contrast, marker blur;
- combined answer-area + QR/marker degradation.

Two bases are deliberate upstream-failure probes. Eight are recognition-evaluable. This distribution tests each supported template and the upstream stages separately, rather than maximizing image count.

## 2. Independence
- `baseSheetId` is the unit; P56 IDs are new configurations, not derivatives of P53/P54/P55.
- No frozen holdout exists.
- No statistical sufficiency is claimed; ten base identities are diagnostic only.

## 3. Coverage gaps
- No physical camera/printer/paper data.
- Limited severity levels; no calibrated severity bands.
- Only two upstream-failure probes; stronger/partial marker/QR degradation remains untested.
- No review-routing outcomes because the current fixtures did not trigger review.
