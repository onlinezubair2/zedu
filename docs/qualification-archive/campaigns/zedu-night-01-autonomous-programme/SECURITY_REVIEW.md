# Security Review

## Findings

- CSP in `index.html` is restrictive: `default-src 'none'`, local scripts/styles, data images, no frames, no objects, no external connections.
- No `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or `new Function` found in `src`.
- User-facing card and report strings are escaped; `safeJsonEmbed` neutralises closing script tags.
- File import paths parse user-supplied CSV/DOCX/JSON with validation; backup import validates before mutation.
- No external analytics, telemetry or remote API calls found.
- `branding-image.js` fetches the local `/assets/zedu-school-monogram.svg`; it does not accept remote input in the normal path.
- Service worker caches assets and navigations; it does not exfiltrate data.

## Risks

- Local-only IndexedDB means device access equals data access; there is no cryptographic at-rest protection.
- Backup files contain examination data and must be stored by the user securely.
- Full malware/corrupted-archive fuzzing was not performed in this programme.

## Verdict

No security regression found. CSP was not weakened.
