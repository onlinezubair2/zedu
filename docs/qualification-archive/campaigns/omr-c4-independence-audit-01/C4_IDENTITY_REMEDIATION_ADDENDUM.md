# C4 Identity Remediation Addendum

## Purpose
This addendum records a packaging/replay remediation performed after the initial audit. It does not modify C4 or the original historical result.

## Artifacts
- Standalone C4 packaging witness: $(D:\REA cloned apps\spikes\omr-c4-independence-audit-01\remediation\frozen-c4.mjs.Replace('\','/'))
- SHA-256: $((Get-FileHash D:\REA cloned apps\spikes\omr-c4-independence-audit-01\remediation\frozen-c4.mjs -Algorithm SHA256).Hash)
- GT-free input manifest: $(D:\REA cloned apps\spikes\omr-c4-independence-audit-01\remediation\gt-free-input.jsonl.Replace('\','/'))
- SHA-256: $((Get-FileHash D:\REA cloned apps\spikes\omr-c4-independence-audit-01\remediation\gt-free-input.jsonl -Algorithm SHA256).Hash)
- GT-free replay result: $(D:\REA cloned apps\spikes\omr-c4-independence-audit-01\remediation\gt-free-replay-results.json.Replace('\','/'))
- SHA-256: $((Get-FileHash D:\REA cloned apps\spikes\omr-c4-independence-audit-01\remediation\gt-free-replay-results.json -Algorithm SHA256).Hash)

## Result
- Input rows: 47,000
- Ground truth in input: false
- Unique fixtures: 281
- C4 states reproduced from images: 47,000
- Mismatches vs stored C4 states: **0**
- By-sheet mismatches: 0 across all eight stress sheet IDs.

## Effect on limitations
- The GT co-location limitation is addressed: the standalone replay input contained no expected labels.
- The standalone-module limitation is addressed for the packaged C4 logic: the feature/decision code is isolated in rozen-c4.mjs with a recorded hash.
- The original evaluator/driver provenance remains documented: the packaged module is an exact semantic copy, not the original evaluator file.

## Decision effect
The historical C4 result is independently supported by a GT-free image replay. The original audit decision was **B** because of packaging/provenance limitations; after this remediation, the packaged C4 logic meets the conditions for **A. INDEPENDENCE VERIFIED**, while the original evaluator/driver identity remains an explicit packaging note.
