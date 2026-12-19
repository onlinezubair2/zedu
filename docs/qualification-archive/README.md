# Zedu Qualification Evidence Archive

This archive preserves the accumulated Zedu development, reliability, institutional and leadership qualification evidence as it existed at publication time. It is an evidence archive, not a new qualification campaign.

## Scope

- 45 workspaces under `D:\REA cloned apps\spikes\` (Night 01–13, Arabic extraction follow-up, RELIABILITY-14 and closeout, institutional readiness, leadership, P0.8 and OMR evidence).
- Selected repository-root audit and maturity reports under `campaigns/repository-root-audits/`.
- Original campaign reports, test results, screenshots, PDFs and integrity manifests where safe and available.
- Original manifests are copied unchanged. Their verification status is recorded separately in `manifests/ORIGINAL_MANIFEST_STATUS.json`.

## Structure

- `CAMPAIGN_INDEX.md` — chronological/collection index.
- `MATURITY_HISTORY.md` — maturity and decision narrative.
- `KNOWN_EVIDENCE_LIMITATIONS.md` — required historical disclosures.
- `campaigns/` — copied evidence, grouped by source workspace.
- `manifests/ARCHIVE_SHA256.json` — SHA-256, size and source for every archived file.
- `manifests/ORIGINAL_MANIFEST_STATUS.json` — original manifest verification results.
- `ARCHIVE_INVENTORY.json` — machine-readable inventory.
- `ARCHIVE_PUBLICATION_REPORT.md` — publication record (created after branch push).

## Integrity

`ARCHIVE_SHA256.json` is the archival manifest for copied files, not a replacement for any original campaign manifest. Original manifests may fail verification because their source workspace was already damaged; that is disclosed rather than repaired.

## Historical disclosures

Night 08 lost 12 manifest entries to overwrites during Night 09 and again during the copied Night 10 workflow. Original bytes are unavailable. See `KNOWN_EVIDENCE_LIMITATIONS.md`.

## Sensitive data

No production application source, credentials or real student records are intentionally archived. Test evidence uses synthetic fixtures and names. OMR large binary datasets were not uploaded; their source workspaces are recorded.
