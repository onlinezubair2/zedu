# Night 12 Font License and Bundling

## Policy applied

- No font files were added to the repository.
- No new runtime dependency was added.
- No runtime internet access is used.
- PDF generation uses fonts already installed on the qualification host through Chromium.
- Chromium embeds subsets in the generated PDF, so recipients do not need the same fonts installed.

## Fonts observed in the PDF

- `SegoeUI` / `SegoeUI-Bold` subsets.
- `MicrosoftYaHei` / `MicrosoftYaHei-Bold` subsets.
- 4 embedded font-file objects in `multilingual-class.pdf`.

## Embedding permission

OS/2 `fsType` checked with fontTools:

- `segoeui.ttf`: `0x0008` (editable embedding permitted)
- `segoeuib.ttf`: `0x0008`
- `msyh.ttc` (Microsoft YaHei): `0x0008`

The app does not redistribute the font files; the generated document embeds subsets. No font licence file is added because no font is bundled.

## Portability and limits

- The PDF is portable because the font subsets travel inside the PDF.
- Generation depends on the source host having Arabic and CJK-capable fonts. A Linux/CI host without those fonts is not covered.
- A future fully self-contained build may bundle an OFL font, but that would add significant size and must be a separate licence review.
