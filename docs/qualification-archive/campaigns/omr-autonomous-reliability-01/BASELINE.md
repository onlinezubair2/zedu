# ZEDU-OMR-AUTONOMOUS-RELIABILITY-01 — Baseline Lock

**Programme ID:** ZEDU-OMR-AUTONOMOUS-RELIABILITY-01  
**Date:** 2026-12-16  
**Status:** baseline locked; production untouched; no Git publication.

## Evidence classes
1. **Production baseline** — read-only source under `D:\REA cloned apps\evalBee v2`.
2. **Historical synthetic campaign** — `OMR-COMMERCIAL-READINESS-PS`, 40 batches, synthetic only.
3. **New synthetic experiments** — created under this workspace only.
4. **Digital-reference tests** — not mixed with synthetic or physical evidence.
5. **Physical-device evidence** — none created or claimed here.

## Independently verified historical counts
- Campaign batches: **40**
- Generated sheets: **2,400**
- Recognition evaluations: **7,360**
- Campaign checkpoint SHA-256: `447D8D9462790981CD7B293F01B29E3D5CFB64DF60C0A9A8532F1DF380F9DEE9`
- Stress verification: **320** evaluations, **47,000** bubbles, **3,963** false-filled, **853** review, **0** false-empty.
- Forensic ledger rows: **4,816**; reconstructed stored metrics with **0 mismatches**.

## Prior forensic evidence
- `D:\REA cloned apps\spikes\omr-stress-forensics\STRESS_FAILURE_FORENSIC_REPORT.md`
- `...\stress-failure-ledger.jsonl` / `.csv`
- `...\stress-all-bubbles.jsonl`
- `...\stress-root-cause-summary.json`
- `...\candidate-sweep-all-summary.json`
- `...\clean-control-results.json`
- `...\controls\`

## Known concentration
Failures are confined to four historical stress sheet definitions:
- `SHEET-0046` partial + shadow/brightness/noise — 3,356
- `SHEET-0050` double + contrast/quantize/noise — 1,277
- `SHEET-0049` stray + brightness/noise/quantize — 173
- `SHEET-0048` erased + blur/gamma/noise — 10

All false-filled outcomes first appear at inner-fill sampling plus the fixed marked band (`fill >= 0.14`). This is a causal starting point, not proof that upstream geometry is correct.

## Decision state
- Production candidate: none promoted.
- Production thresholds/algorithms: unchanged.
- Campaign: historical and immutable.
- Geometry oracle: not established.
- Overall product/release decision: **NOT READY**.
