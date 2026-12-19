# Night 13 PDF Workflow Inventory

| Workflow | Engine | Unicode | Arabic shaping/bidi | Chinese | Fonts embedded | Offline | Multilingual status |
|---|---|---|---|---|---|---|---|
| Class results PDF | Browser print (Chromium) for Arabic/CJK; jsPDF for English | Yes on print path | Yes, browser shaping/bidi | Yes via Microsoft YaHei | Yes, subsets | Yes | **Supported** for class report |
| Individual student PDF (Download result card) | Browser print (Chromium) for Arabic/CJK; jsPDF for English | Yes on print path | Yes | Yes | Yes, subsets | Yes | **Supported** for individual download |
| ZIP-contained per-student PDFs | jsPDF | English only | No | No | Standard base fonts | Yes | **Explicitly restricted**: multilingual names are blocked with a message |
| Share-generated PDF | jsPDF | English only | No | No | Standard base fonts | Yes | **Explicitly restricted** for multilingual names |
| Relay/transfer PDFs | jsPDF via per-student builder | English only | No | No | Standard base fonts | Yes | **Explicitly restricted** for multilingual batches |
| Offline HTML result card | Browser DOM/HTML | Yes | Browser | Browser | N/A | Yes | Supported; not a PDF |
| Review audit JSON / CSV / XLSX | Pure JS | Text-preserving | N/A | N/A | N/A | Yes | Supported; not PDF |

## Contract preservation

- Supported multilingual PDF paths preserve roll number, student name, examination, class, score/maximum, percentage, grade, rank and status.
- Class/individual PDFs exclude pending results from the table and state the pending count.
- English jsPDF paths remain unchanged.
- Unsupported multilingual bulk/share/relay paths fail explicitly; they do not silently emit a corrupted PDF.

## Scope decision

The supported multilingual PDF release scope is **class report and individual download**. ZIP/share/relay remain English-only and are guarded in the UI until a browser-side per-file PDF renderer or bundled shaping-capable font engine is introduced.
