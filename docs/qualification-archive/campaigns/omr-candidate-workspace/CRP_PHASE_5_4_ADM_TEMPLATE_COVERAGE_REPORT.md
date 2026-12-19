# ZEDU-OMR-CRP-01 — Phase 5.4 ADM Template Coverage Report

**No duration metric is used.**

## 1. Supported production templates
The production registry supports:

- `tpl-ADM-S50-v1`
- `tpl-ADM-S100-v1`
- `tpl-ADM-S150-v1`
- `tpl-ADM-S200-v1`

All four were exercised through the actual production QR/ADM/ArUco/registration path.

## 2. Coverage

| Template | New base identities | QR M00 | Four markers | Registration |
|---|---:|---:|---:|---:|
| tpl-ADM-S50-v1 | P54-BASE-01/05/09 | 3/3 | 3/3 | 3/3 |
| tpl-ADM-S100-v1 | P54-BASE-02/06/10 | 3/3 | 3/3 | 3/3 |
| tpl-ADM-S150-v1 | P54-BASE-03/07/11 | 3/3 | 3/3 | 3/3 |
| tpl-ADM-S200-v1 | P54-BASE-04/08/12 | 3/3 | 3/3 | 3/3 |

Each template pair/group has a distinct base identity; template changes alone were not used to claim independence.

## 3. Recognition outcome summary
- S50: baseline 400/600 correct; candidate 600/600.
- S100: baseline 1000/1200; candidate 1200/1200.
- S150: baseline 900/1800; candidate 1800/1800.
- S200: baseline 2000/2400; candidate 2016/2400 (384 false-empty on light-mark/perspective/rotation cases).

The S200 result is a genuine diagnostic regression; it is not hidden in the aggregate.

## 4. Limitation
Four supported templates were exercised with three synthetic base identities each. This does not establish statistical sufficiency, physical validity or production acceptance.
