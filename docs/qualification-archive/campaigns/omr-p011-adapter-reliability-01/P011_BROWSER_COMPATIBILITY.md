# P0.11 Browser Compatibility

**Result: BLOCKED.**

The isolated browser harness loaded a local page and attempted to import `omr-p010-e2-adapter-01/adapter/e2-adapter.mjs`.

Observed errors:
- `Access to script at 'node:url' ... blocked by CORS policy`
- `net::ERR_FAILED`
- Adapter did not load.

Cause:
- Adapter imports the Node built-in `node:url` and uses `pathToFileURL` with absolute local paths for frozen C4/E2 modules.
- The Zedu app is a browser application. A Node-specific adapter cannot be used without a browser-compatible module packaging change.

No production files were modified, and no dependencies were added.

## Required fix
- Replace Node-specific imports with browser-compatible static imports or a bundled adapter.
- Package frozen C4/E2 modules under the application’s served module paths.
- Re-test CSP, canvas decode, maximum dimensions, latency, memory and repeated processing.
