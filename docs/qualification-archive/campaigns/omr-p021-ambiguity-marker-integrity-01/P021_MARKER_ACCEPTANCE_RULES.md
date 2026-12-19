# P0.21 Marker Acceptance Rules

## Candidate validation

A raw candidate is retained only if:

1. Raw ID is one of `0, 1, 2, 3`.
2. Four finite corners are present.
3. Candidate centre is within 20 mm of the expected marker centre for that ID.
4. Mean side length is between 9.8 mm and 18.2 mm (`0.70-1.30 x 14 mm` expected black marker size).

Rejection reasons:

- `invalid-id`
- `invalid-candidate`
- `implausible-location`
- `implausible-size`
- `duplicate-same-id`

## Duplicate arbitration

Candidates with the same allowed ID form a duplicate group. The winner is the candidate with the lowest score:

`expected-centre distance + size deviation in pixels`.

All other candidates remain in the raw CSV with `accepted=false` and a rejection reason. No raw candidate is silently deleted.

## Final marker set

- Exactly one accepted candidate for each of IDs 0, 1, 2 and 3 is required.
- The accepted four are used to fit the homography.
- The fit must have maximum corner residual at most 4 px.
- A missing ID rejects the marker set and aborts registration.
- A conflicting or implausible candidate cannot be accepted merely because its ID is in the dictionary.

## Results

| Measure | Development | Validation | Locked holdout |
|---|---:|---:|---:|
| Valid marker sets accepted correctly | 31/31 | 31/31 | 31/31 |
| Missing marker sets rejected | 1/1 | 1/1 | 1/1 |
| Incorrect marker-set acceptance | 0 | 0 | 0 |
| False accepted candidates after arbitration | 0 | 0 | 0 |
| Registration max | 1.156 px | 1.156 px | 1.156 px |

Raw performance remains separately visible: 132 candidates in each partition, with 4 spurious and 1 duplicate detection. The clean final set does not conceal the raw detector behaviour.

## Boundaries

The arbitration layer is experimental. It does not modify the detector, P0.12 adapter, E2 or C4, and it is not production-integrated.
