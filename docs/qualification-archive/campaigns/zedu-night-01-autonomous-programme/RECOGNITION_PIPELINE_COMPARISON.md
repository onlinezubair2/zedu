# Recognition Pipeline Comparison

| Layer | Production path | P0.21 experimental path |
|---|---|---|
| Input | existing scan/PDF intake | synthetic fixtures and isolated images |
| Template | production template/QR | ADM-X50-v3 QR/template |
| Markers | production detector | production detector + experimental arbitration |
| Registration | production homography | marker-first H + canonical warp |
| Classification | production OMR/confidence | frozen E2/C4 unchanged |
| Ambiguity | production review policy | P0.21 photometric guard |
| Identity | production identity | ADM-X50-v3 identity columns |
| Output | persisted production result | evaluation-only results |

## Evidence

P0.21 synthetic holdout: 48/48 expected-clean sheets review-clean, 111/111 gray cases reviewed, 93/93 valid marker sets accepted, 3/3 missing rejected, 93/93 decodable identities exact.

## Comparison limits

- No same-image production-vs-experimental comparison was run in this programme.
- Different sheet geometry makes raw metric comparison invalid.
- Production physical/camera evidence is absent.
- No production threshold or policy was changed.
