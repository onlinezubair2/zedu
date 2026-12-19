# Night 12 Chinese Rendering Repair

## Repair

- The same browser print path is used for Chinese names.
- Font stack includes Microsoft YaHei, available offline on the qualification host.
- Chromium embeds the used CJK subset in the PDF.
- Table cells wrap long Chinese names without fixed-height clipping.

## Test strings

- `李小龙`
- `王小明 Wang`
- `欧阳娜娜·阿卜杜拉·买买提·穆罕默德`
- Exam title `物理测试`

## Evidence

- `multilingual-class.pdf` and `individual-zh.pdf`.
- `李小龙` is present in extracted text.
- No replacement characters (`U+FFFD`) found.
- Embedded `MicrosoftYaHei` and `MicrosoftYaHei-Bold` subsets found.
- Rendered `page-chinese.png` and `individual-zh.png`.

## Limits

The host must have a CJK-capable font at PDF generation time. The generated PDF embeds subsets, so recipients do not need the font installed. Visual glyph completeness still requires human inspection.
