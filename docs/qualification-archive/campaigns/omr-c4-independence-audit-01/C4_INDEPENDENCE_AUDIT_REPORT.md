# C4 Result Independence and Ground-Truth Isolation Audit

**Milestone:** ZEDU-C4-INDEPENDENCE-AUDIT-01  
**Audit workspace:** `D:\REA cloned apps\spikes\omr-c4-independence-audit-01\`  
**Production changes:** none  
**Git operations:** none

## 1. Executive result

No evidence of ground-truth leakage or recognition bypass was found. The 47,000 historical C4 classifications were independently reproduced from the preserved PNG images, with **0 mismatches**. The reported candidate hash discrepancy is real but is an identity/documentation limitation, not a demonstrated evaluation bypass.

**Final decision:** **B. INDEPENDENCE VERIFIED WITH LIMITATIONS.**

## 2. The matching SHA-256 discrepancy

The value `1DDE1D8D…` is the SHA-256 of the **whole candidate evaluator file**:

`D:\REA cloned apps\spikes\omr-autonomous-reliability-01\candidates\evaluate-candidates.mjs`

That file contains C1-C9, feature extraction and factory-evaluation code. It does **not** export a standalone C4 module.

The historical stress run executed:

`D:\REA cloned apps\spikes\omr-c4-historical-stress-01\candidate-freeze\c4-historical-driver.mjs`

whose SHA-256 is `DFE703D6…`. Its C4 feature/classifier logic is a **copied implementation** of the C4 branch in the evaluator. Both references are therefore to related but non-identical files. The historical report’s “candidate source hash” was the evaluator hash, not the hash of a dedicated C4 source file.

The copied C4 logic is textually equivalent in behavior:
- `localFill >= 0.14 && contrast >= 10` → marked
- `localFill <= 0.09` → empty
- otherwise → review

No hidden import, generated module, or additional candidate file was found. This is an identity/provenance limitation.

## 3. Ground-truth isolation

The C4 path receives a row object that also contains `expectedClass`. However:
- `c4For(row)` accesses `fixture`, `fixtureSha256`, `geometry`, `question` and `option`.
- It does not access `expectedClass`, `recognizedState`, `result`, `candidate`, `threshold` or `config`.
- `features()` accepts only pixel data and geometry.
- `classifyC4()` accepts only derived features.
- Expected labels are read only after the C4 state has been produced, for scoring.

The GT field is structurally co-located in the input object. It is not on the recognition path. The isolation tests below confirm behavior.

## 4. Isolation tests

| Test | Result |
|---|---|
| A — ground truth removed | 47,000 rows; 0 classification differences |
| B — ground truth permuted | 47,000 rows; 0 differences |
| C — ground truth mutated | 47,000 rows; 0 differences |
| D — evaluation metadata removed | 47,000 rows; 0 differences |
| E — input authenticity | 281/281 unique fixture hashes match |

Test details: `GROUND_TRUTH_ISOLATION_TESTS.json`. Tests A-D reclassified the stored image-derived C4 features after mutating GT/metadata; Test E and the independent image replay verify the image input and full feature recomputation.

## 5. Recognition-boundary verification

For each affected sheet, the original PNG was hashed, decoded to 2481x3508 grayscale, sampled with the recorded geometry, and C4 features were recomputed. Examples:

| Sheet | localFill | contrast | C4 | Expected |
|---|---:|---:|---|---|
| SHEET-0046 | 0.4373 | 74.71 | marked | filled |
| SHEET-0050 | 1.0000 | 174.14 | marked | filled |
| SHEET-0049 | 0.0000 | -3.00 | empty | empty |
| SHEET-0048 | 0.8570 | 26.80 | marked | filled |

Successful control examples (`SHEET-0045`, `SHEET-0047`) also matched. Full trace: `RECOGNITION_BOUNDARY_TRACE.md` and `traces/representative-feature-traces.json`.

## 6. Historical result reconciliation

- Rows: **47,000**
- Unique bubble keys: **47,000**
- Duplicate keys: **0**
- Missing ground-truth mappings: **0**
- Ground-truth label mismatches: **0**
- C4 states: 37,800 `empty` + 9,200 `marked`; 0 review
- Every C4 state recomputed from image features matched the stored C4 state

Independent replay (`INDEPENDENT_HARNESS_RESULTS.json`): 47,000 rows, 281 unique fixtures, **0 mismatches** across all eight sheet IDs.

## 7. Factory / holdout / historical differences

- Factory: 0 false-filled / 75 false-empty / 2 review (6,600 bubbles)
- Locked holdout: 0 / 0 / 21 review (1,950 bubbles)
- Historical: 0 / 0 / 0 (47,000 bubbles)

The historical corpus is a narrower synthetic stress set with only eight sheet definitions and a strong synthetic background/ring structure. The factory includes erased/faint and severe combined variants that produce the 75 false-empty cases. The locked holdout includes borderline review cases. These datasets are not combined into one accuracy figure.

## 8. Limitations

- C4 is not a standalone module; the executed logic is a copied implementation in the historical driver.
- The reported candidate hash identifies the evaluator, not the executed driver.
- Ground truth is structurally present in the same input row, although not read by the recognition path.
- The confirmation is retrospective synthetic-corpus validation; no physical or production validation.
- The independent harness recomputes the same frozen C4 rule; it is independent orchestration, not an algorithm-independent classifier.
- No calibrated confidence score exists for C4; the zero-review result is specific to classification state.

## 9. Integrity

- Historical checkpoint: `447D8D9462790981CD7B293F01B29E3D5CFB64DF60C0A9A8532F1DF380F9DEE9` — unchanged.
- Historical forensic ledger: `CF72308B306AA2C98B8B144F347669781A1AF749270A613A9E37AD1BC7D20356` — unchanged.
- C4 result: 47,000 correct, 0 FF, 0 FE, 0 review.
- `npm test`: 95 suites, 0 failures.
- No production file, threshold, algorithm, candidate, image or ground truth was modified.
- No Git commit, push, merge or branch change.

## 10. Final decision

**B. INDEPENDENCE VERIFIED WITH LIMITATIONS.**

The result is supported by actual image-derived recognition and independent metric reconciliation. It is not invalidated by the hash discrepancy. However, C4 is not a separately importable frozen module, the executed driver has a different hash from the reported evaluator, and ground truth is co-located in the input object. Those limitations prevent an unqualified “A” result.
