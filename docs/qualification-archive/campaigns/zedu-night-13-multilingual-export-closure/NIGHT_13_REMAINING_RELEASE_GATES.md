# Night 13 Remaining Release Gates

## Software scope limitations

1. Multilingual per-student ZIP, share-card and relay PDFs are **not supported**. English-only paths work; multilingual paths are explicitly blocked. This is a release-scope restriction, not a silent failure.
2. Arabic **exact logical-order extraction** fails for mixed-direction and long-ligature names under the Chromium print renderer. Arabic-only simple names and Chinese extract correctly.
3. The source host must have Arabic/CJK fonts for PDF generation; generated PDFs embed subsets for recipients.

## External validation

4. Human visual approval of the multilingual package.
5. Real camera/device qualification.
6. Quota exhaustion, storage-unavailable, hard process kill and actual power-loss testing.

## Explicit non-claims

- No physical OMR.
- No camera capture.
- No power-loss durability.
- No human PDF approval.
- No fully intact Night 08 history.
