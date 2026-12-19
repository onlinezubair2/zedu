# Night 13 Font Embedding and Offline Verification

## Font inventory

- `multilingual-class.pdf`: 4 embedded font-file objects.
- Embedded subset names: `MicrosoftYaHei-Bold`, `SegoeUI-Bold`, `SegoeUI`, `MicrosoftYaHei`.
- Arabic uses Segoe UI; CJK uses Microsoft YaHei; recipient does not need those fonts installed.
- No font file is added to the repository and no new font dependency is installed.
- No runtime network request is made by the print report.

## Offline behavior

- The report page is same-origin, local HTML/CSS with no external URLs.
- Chromium selects installed host fonts and embeds subsets.
- The generated PDF reopens offline in pdf.js/PyMuPDF.

## Licensing/portability

- Host fonts report OS/2 `fsType = 0x0008` (editable embedding permitted).
- The app does not redistribute font files.
- Generation on a host without Arabic/CJK fallback fonts remains an environmental limitation.
- A fully self-contained cross-platform build would need a bundled OFL font and a shaping-capable renderer; not added here.

## Verification

- Font names and `FontFile2` counts parsed from PDF bytes.
- Text extraction and page rendering performed independently of generation.
- PDF package includes rendered English/Arabic/Chinese/mixed pages.
