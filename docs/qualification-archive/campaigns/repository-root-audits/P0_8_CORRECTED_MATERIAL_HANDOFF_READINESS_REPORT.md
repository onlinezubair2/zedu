# P0.8 — CORRECTED MATERIAL HANDOFF READINESS REPORT

- **Date:** 2026-12-15
- **Spike:** `D:\REA cloned apps\spikes\p0-8`
- **Production root:** `D:\REA cloned apps\evalBee v2`
- **Governing directives:** `D:\REA cloned apps\Zedu Additional steps\ZEDU_MATURITY_DIRECTIVES_v1.md`
- **Mode:** read-only audit plus isolated spike handoff edits; no production code, recognition, dictionary, ground truth, thresholds, Firebase, commit or push
- **Handoff classification:** **READY — corrected material is identified, hash-verified, preserved and wired for owner printing**
- **P0.8 status:** remains **CONDITIONAL / EVIDENCE-BLOCKED**; physical capture NOT RUN

---

## 1. Corrected artifact hash verification

| Artifact | Recorded SHA-256 | Actual SHA-256 | Result |
|---|---|---|---|
| `bubble-sheet-corrected.html` | `AB40F7F28055907E95426BA8CC039870BD777A9C5C11CBF849D532EB842E561A` | same | **MATCH** |
| `bubble-sheet-corrected.pdf` | `AA8B101491F41BB800A1BBC69FC31B4369934EA8C2E53CA09C74C4487B4D4202` | same | **MATCH** |
| `bubble-sheet-corrected.png` | `C6B107DFE1A096A008705AFC3E74A1B8254030CECE607198C76A356D64AE6C5D` | same | **MATCH** |

Evidence: `Get-FileHash -Algorithm SHA256` on the three files in the spike.

## 2. Original material preservation

| Original | SHA-256 | State |
|---|---|---|
| `bubble-sheet.pdf` | `70023CBCD29DA7FFE91A829C63B47550879036390A61F6D8CE5F2900C5446A82` | unchanged |
| `bubble-sheet.png` | `91202B6A630DC0E336D68E6DD1697203A558DF5B89413DA2E81EA2FA54806EB1` | unchanged |
| `bubble-sheet.html` | `7F79C965AA83BF289CB1C1B38361018F07A94A9F086DEFC3B0A2E10E09638B90` | unchanged |
| `marker-sheet.pdf` | `F45DD3EAB0968CF5B8E5924700667FF701B2D97042B79FF44478F79D53AA31D3` | unchanged |
| `marker-sheet.png` | `3789C3AE1069418CF88030B045D9AA6E4B2C4172C52F78D2D921CDC7C9BA2F9A` | unchanged |
| `marker-sheet.html` | `B73DA78F089ADB90D53CB4127DCB77AABD95CAF274982AF8A0B4410593F85856` | unchanged |

Original sheets were not overwritten. Corrected artifacts use distinct
`-corrected` names.

## 3. Owner-facing reference audit

| Surface | Finding | Action |
|---|---|---|
| `owner/index.html` | Previously linked `/bubble-sheet.pdf` and `/bubble-sheet.png` | **Updated** to `/bubble-sheet-corrected.pdf` and `/bubble-sheet-corrected.png`; added a warning that the original is superseded and must not be printed |
| `OWNER_QUICK_START.md` | Said “bubble sheet PDF” | Added corrected-material warning; print step now names `marker-sheet.pdf` and `bubble-sheet-corrected.pdf` |
| `device-instructions.md` | Said “bubble sheet PDF” | Added corrected-material warning; print step now names `marker-sheet.pdf` and `bubble-sheet-corrected.pdf` |
| `README.md` | File table listed the original bubble sheet without supersession | Added warning; corrected sheet listed for printing; original marked “superseded — do not print” |
| `owner-server.mjs` | No hardcoded printable-sheet filename; static server serves files | No change needed; corrected files return 200 |
| `owner/app.js` | No printable-sheet filename; uses `/originals/` images | No change needed |
| `capture-manifest.json` | `captures: []`; two historical `synthetic_self_check` entries still reference `marker-sheet.png` / `bubble-sheet.png` | Historical synthetic evidence retained; **not physical evidence**; physical captures are added under `captures` by imported photos, not the printable filename |
| `analysis/analyze-captures.mjs` | Reads manifest entries and their `file` paths; no hard-coded printable sheet name | No physical dependency on the obsolete sheet filename |
| `analysis/ingest-captures.mjs` | Assigns `sheet: 'bubble'` to physical captures; filenames come from `capture-log.csv` capture IDs | No printable-sheet dependency |
| `generate-sheets.mjs` | Still contains the original `.legend … bottom:18mm` and would regenerate the defective sheet | **Not used for handoff**; original source preserved. Corrected generation is via `correct-bubble-sheet.mjs`; do not rerun the old generator for physical material |
| `owner-state.json` | Contained `provenanceConfirmed: true` from earlier workflow testing | Reset to `false` so the owner must explicitly confirm original phone photographs before analysis |

Owner-server check (local, no external upload): the page now contains the
corrected links and the supersession warning; the original bubble link is absent.

## 4. Required explicit instructions

The owner-facing material now explicitly states:

- **Marker sheet:** `marker-sheet.pdf` (unchanged, hash above).
- **Bubble sheet:** `bubble-sheet-corrected.pdf` (hash above).
- **Original bubble sheet:** `bubble-sheet.pdf` / `bubble-sheet.png` is
  **superseded and prohibited for physical capture**.
- Full handoff: `P0_8_CORRECTED_MATERIAL_OWNER_HANDOFF_GUIDE.md`.

## 5. Manifest and analysis independence

- The physical capture manifest currently has **zero** captures; no physical
  evidence exists.
- The owner workflow imports original photographs into `originals/` and the
  server writes capture IDs/rows; the analysis reads those photo files, not the
  printable PDF/PNG.
- The two `synthetic_self_check` entries are historical software checks of the
  original rendered sheets. They are explicitly **not physical evidence** and do
  not feed the C1–C3 physical criteria.
- The corrected D1 validation is recorded separately in
  `D1_DIGITAL_VALIDATION.json` and the D1 reports; it is not represented as
  physical evidence.
- No analysis code change was required.

## 6. Specification preservation

No change was made to:

- ARUCO dictionary or marker IDs 0–3;
- 12 mm marker size, 20 mm reserve or 4 mm quiet zone;
- marker centres or bubble geometry;
- `bubble-ground-truth.json`;
- recognition thresholds or acceptance criteria;
- production code, dependencies, licence policy or Firebase.

The correction moves only the bubble-sheet footer from `bottom:18mm` to
`bottom:8mm`, below the bottom marker reserve.

## 7. Handoff decision

**READY** for the owner to print the corrected bubble sheet and marker sheet and
begin physical capture preparation.

Conditions included in the handoff:

1. Print `marker-sheet.pdf` and `bubble-sheet-corrected.pdf` at 100% / Actual
   size; verify the printed 100 mm ruler.
2. Do **not** print or use `bubble-sheet.pdf` or `bubble-sheet.png`.
3. Use the owner workflow at `START-P0-8.cmd`; it now links the corrected files.
4. The owner must tick the provenance confirmation before analysis; the prior
   test-state confirmation was reset.
5. Physical capture remains **NOT RUN**; no P0.8 acceptance, release or maturity
   claim is made.

## 8. Remaining evidence gaps

- Print-scale verification with a physical ruler: **NOT RUN**.
- Real iOS Safari / Android Chrome capture: **NOT RUN**.
- Marker/bubble measurements on physical sheets: **NOT RUN**.
- P0.8 remains **CONDITIONAL / EVIDENCE-BLOCKED**.

---

*No production code, Firebase configuration, Git history or original test sheet
was changed. No commit, push or deployment was performed.*
