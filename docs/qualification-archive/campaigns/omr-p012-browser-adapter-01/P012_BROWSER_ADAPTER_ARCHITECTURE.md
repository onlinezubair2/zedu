# P0.12 Browser Adapter Architecture

**Adapter:** `browser-adapter/e2-browser-adapter.mjs`  
**Frozen C4:** `browser-adapter/vendor/frozen-c4.mjs` (SHA-256 `918C869A…`)  
**Frozen E2:** `browser-adapter/vendor/e2-variance-fallback.mjs` (SHA-256 `806EDA66…`)  
**Browser:** Chromium 159.0.8154.6, headless, local HTTP harness.

## Design
- Static ES-module imports only.
- No Node built-ins, no filesystem, no absolute file URLs, no dynamic external imports.
- Adapter accepts arbitrary `{data,width,height}` plus source→template homography.
- Template identity/version/coordinate system required.
- Source-image corners must map to canonical 2481x3508 corners within 4 px.
- Bubble centres/radii transformed with the supplied H; invalid/out-of-bounds regions fail closed.
- E2 confidence is explicitly `null`; review reasons are explicit.
- No production files or activation.

## Browser loading
External `browser/test.js` loaded under CSP `script-src 'self'`. Adapter loaded and executed on a 2481x3508 PNG. No console/page errors.

## Remaining limitation
The adapter supports projective corner-mapped images; pure physical rotation of a full sheet is not demonstrated. No independent geometry oracle beyond the hand-derived tests exists.
