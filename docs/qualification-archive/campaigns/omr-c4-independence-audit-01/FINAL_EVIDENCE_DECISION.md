# Final Evidence Decision

## B. INDEPENDENCE VERIFIED WITH LIMITATIONS

### What is verified
- All 47,000 historical C4 classifications were reproduced from preserved images by an independent orchestration harness with 0 mismatches.
- Ground-truth removal, permutation and mutation produced 0 changes in C4 outputs.
- Evaluation metadata removal produced 0 changes.
- 281/281 unique fixture hashes match their referenced images.
- All 47,000 bubble records are unique, ground-truth-reconciled and non-duplicated.
- Historical checkpoint and forensic ledger are unchanged.
- C4 was not modified or tuned during the audit.

### Limitations preventing an unqualified A
- `1DDE1D8D…` is the hash of the whole evaluator file, not a standalone C4 module.
- The executed historical driver has hash `DFE703D6…` and contains a copied C4 implementation.
- Ground-truth fields are structurally present in the same row object passed to the recognition function, though not read by the C4 path.
- This is retrospective synthetic validation only; no physical evidence exists.

### Integrity
- Historical checkpoint: `447D8D9462790981CD7B293F01B29E3D5CFB64DF60C0A9A8532F1DF380F9DEE9`
- Historical ledger: `CF72308B306AA2C98B8B144F347669781A1AF749270A613A9E37AD1BC7D20356`
- C4 evaluator: `1DDE1D8D94486586BBDDE86C0831F673FB6CE70445569DFF466DF0B7267D7C5E`
- C4 historical driver: `DFE703D69FA311F98976FC4DA359A24D20BBB2337D8C2F27B6115C15C97A6601`
- Tests: 95 suites, 0 failures.

No production change, candidate promotion, physical-readiness claim or Git operation was made.
