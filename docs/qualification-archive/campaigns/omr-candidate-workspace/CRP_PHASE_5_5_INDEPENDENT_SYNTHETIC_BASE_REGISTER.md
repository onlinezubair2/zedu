# ZEDU-OMR-CRP-01 — Phase 5.5 Independent Synthetic Base Register

**No duration metric is used.**

| BaseSheetId | Template | Pattern | Mark | Shadow | Rotation | Perspective | Global noise | Bubbles | Baseline correct | Candidate correct |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| P55-BASE-01 | tpl-ADM-S200-v1 | allA | 0 | 1.00 | 0 | 0 | 0 | 800 | 800 | 800 |
| P55-BASE-02 | tpl-ADM-S200-v1 | allA | 150 | 1.00 | 0 | 0 | 0 | 800 | 600 | 800 |
| P55-BASE-03 | tpl-ADM-S200-v1 | alternating | 150 | 1.00 | 2° | 0 | 0 | 800 | 600 | 800 |
| P55-BASE-04 | tpl-ADM-S200-v1 | random | 160 | 0.95 | 0 | 0.02 | 0 | 800 | 600 | 800 |

Result record SHA-256:
- P55-BASE-01: `A84C83C2C421562588CCC7DD01ADD854F9D63FDBBFA289AA5119DB7043125A3F`
- P55-BASE-02: `DAE5911A5DC748D385D5C9DADF1230FE9A5E9F202B806575C20044A2CA72E42B`
- P55-BASE-03: `3A8A3698A299AD97D07EBEA39214353C02A64F5C80DABC97688AFCE5E87B09EC`
- P55-BASE-04: `FA8E09BB128C7188759C1B247D14FAB88E30E1C707CEFABB7C4BBD5729130899`

These are new S200 base configurations, not renamed derivatives of P54-BASE-08/12. They remain synthetic diagnostic; no holdout, physical or statistical-sufficiency claim.
