# Night 03 Canonical Result Model

## Assessment

Result data still has two historical shapes at consumers:

- persisted scan/result: `totalScore`, `percentage`, `questionScores[]` with `outcome`
- report/card: `total`, `totalPercent`, `stats`

`report-model.js`, `reports.js` and `delivery-html.toCardResult` normalize at boundaries. Night 01 repaired `toCardResult` to read `outcome` as well as legacy `state`.

## Night 03 findings

- Results list uses persisted `totalScore`/`maxMarks`/`grade`/`rank`.
- Review workflow persists `reviewItems[].state` and status.
- Locking is a separate exam flag; result updates are guarded in `App.updateResult`.
- CSV/JSON/XLSX exports agreed on 9 complete results in the populated run.
- PDF was generated but not field-extracted.

## Decision

A full canonical model refactor is **not justified in this programme** without field-by-field migration coverage. The remaining normalizers are documented compatibility boundaries, not duplicates proven to disagree in the populated run.

## Classification

`PARTIAL`: the main displayed/exported values agree in the populated workflow; a formal shared canonical view-model remains future work.