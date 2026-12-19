# TEMPORARY BRIDGE — Project Handover, GitHub and Firebase Mobile Deployment

- **Date:** 2026-12-14
- **Repository:** `onlinezubair2/zedu`
- **Branch:** `main`
- **Local root:** `D:\REA cloned apps\evalBee v2`
- **Firebase account:** `onlinezubair2@gmail.com`
- **Firebase project:** `zedu` / project ID `zedeco` / number `318916441985`
- **Hosting site:** `zedeco`
- **Application URL:** **https://zedeco.web.app** (also `https://zedeco.firebaseapp.com`)
- **Classification:** **TEMPORARY BRIDGE DEPLOYED — FIREBASE HOSTING LIVE; REAL MOBILE OWNER VERIFICATION PENDING**
- **Maturity status:** unchanged — P0.8 **CONDITIONAL**; no release or maturity claim
- **Commit/push:** handover commits `8d75b68`, `f4bab7f`, `fa289da`, `3ed0e40`,
  `56a358d`; deployment-record commit `9134c45`; final report-accuracy commit follows.

> The governing programme remains `ZEDU_MATURITY_DIRECTIVES_v1.md`. That file is
> **not present in the repository**; the discrepancy is recorded in the maturity
> reports. No competing roadmap was created.

---

## 1. Account recovery and project identity

The earlier attempt used the wrong Google account (`onlinedrzubair@gmail.com`) and
could not see `zedeco`. The CLI now has both accounts and the correct one is
selected:

```text
firebase login:list
Logged in as onlinezubair2@gmail.com
Other available accounts:
 - onlinedrzubair@gmail.com
```

```text
firebase projects:list
e2e83    z-exams    328672778058
zedu     zedeco     318916441985   (current)
```

`firebase use --project zedeco` selects the project. The earlier 403 errors are
resolved; the project identity is confirmed as `zedu` / `zedeco` /
`318916441985`.

---

## 2. Hosting destination safety

| Check | Result |
|---|---|
| `firebase apps:list --project zedeco` | No web apps registered |
| `firebase hosting:sites:list --project zedeco` | One site: `zedeco`, default URL `https://zedeco.web.app` |
| `firebase hosting:channel:list` | One channel `live`, created 2026-12-14T18:05:37Z; no prior live release |
| `https://zedeco.web.app` before deploy | **404** (no content) |
| `https://zedeco.firebaseapp.com` before deploy | **404** |
| Accessible `mcqs-exam.web.app` | Existing “MCQ Projector” — **not touched** |

The intended destination was empty and dedicated to this Zedu site. No other
application was overwritten. No Firestore, Realtime Database, Storage, Functions,
Firebase Authentication, analytics or telemetry was enabled.

---

## 3. Deployment

```text
firebase deploy --only hosting --project zedeco
=== Deploying to 'zedeco'...
i  deploying hosting
i  hosting[zedeco]: beginning deploy...
i  hosting[zedeco]: found 130 files in dist
i  hosting[zedeco]: file upload complete
i  hosting[zedeco]: version finalized
i  hosting[zedeco]: release complete
+  Deploy complete!
Hosting URL: https://zedeco.web.app
```

`firebase.json` serves the existing Vite `dist/` output, rewrites unknown routes
to `/index.html`, and sets `no-cache` for `sw.js` and `manifest.json` (and for
`/index.html`; the root `/` response currently carries Firebase’s default
`max-age=3600`). `.firebaserc` selects `zedeco`. No application code was changed
for deployment.

---

## 4. Files changed

The handover commit `8d75b68` (plus record commits `f4bab7f`, `fa289da`,
`3ed0e40`, `56a358d`) added the accumulated P4.3-C work, maturity reports,
`firebase.json`, `.firebaserc`, and the context updates. The deployment-record
commit `9134c45` updated the deployment status records and added `.firebase/` to
`.gitignore` (local Firebase CLI cache; never committed). The deployment itself
required **no application or Firebase Hosting configuration changes** beyond the
already-reviewed `firebase.json` / `.firebaserc`.

No secrets, credentials, private keys, photographs or student data are in the
repository. `dist/` remains git-ignored; P0.8 originals remain outside the repo.
`.firebase/` is ignored and was not committed.

---

## 5. Validation

| Check | Command | Result |
|---|---|---|
| Self-test suites | `npm test` | **95 suites / 5,058 assertions, 0 failures** |
| Lint | `npm run lint` | **0 errors/warnings** |
| Module checks | `npm run check` | **133 modules resolve** |
| Production build | `npm run build` | **Green** (66 SW files, 3,066 KB) |
| Whitespace | `git diff --check` | **Clean** (CRLF advisory warnings only) |
| PWA installability | `npm run test:installability` | **13 passed, 0 failed**; local offline-reload subtest skipped by the test’s Playwright limitation |
| Build secret scan | scan `dist/` for `AIza…`, `PRIVATE KEY`, `service_account`, `SMTP_PASSWORD` | **No secret match** |
| Repository secret scan | staged/committed text files | **No credential or personal-data file included** |

### Deployed HTTP checks

| URL | Status |
|---|---|
| `https://zedeco.web.app/` | 200, title `Zedu` |
| `https://zedeco.web.app/results` | 200 (SPA route; renders Exams) |
| `https://zedeco.web.app/settings` | 200 (renders Settings) |
| `https://zedeco.web.app/scan` | 200 (renders Scan Sheets) |
| `https://zedeco.web.app/manifest.json` | 200, `no-cache` |
| `https://zedeco.web.app/sw.js` | 200, `no-cache` |
| `https://zedeco.firebaseapp.com/` | 200 |

### Deployed browser checks (headless Chromium, mobile viewport)

- No page errors and no console errors.
- No external network requests; only same-origin assets.
- Service worker registered, activated and controlling after a reload.
- **Offline reload succeeded** with the app shell rendered from the service worker.
- IndexedDB databases `EvalBeeClone` and `EvalBeeRecords` are created locally.
- `manifest.json` is linked; installability prerequisites are present.

These are desktop-Chromium/mobile-viewport checks, not real phone tests.

---

## 6. Mobile and PWA readiness

**Application URL:** **https://zedeco.web.app**

Ready for owner testing:

- HTTPS hosting and SPA routing are live.
- The PWA manifest and service worker are served over HTTPS.
- Offline reload works in headless Chromium after the service worker controls the
  page.
- Data remains in the browser’s IndexedDB; no application data is transmitted to
  Firebase or any other service by this bridge.

**Real iOS Safari / Android Chrome testing has NOT been performed.** The owner
must open the URL on both phones, verify the critical screens, and test “Add to
Home Screen”/install and an offline reload. Desktop and mobile IndexedDB stores
are independent; there is no synchronization.

**Known pre-existing source observations (not changed by this bridge):**

- The HTML CSP is declared with `name="content-security-policy"` rather than
  `http-equiv`, so browsers do not enforce it. This is a source-level security
  issue outside the authorized hosting scope.
- The opt-in institutional relay (P4.3-C) requires a CORS-enabled HTTPS endpoint;
  it remains disabled by default and is not part of the hosting deployment.

---

## 7. Remaining owner actions

1. Open **https://zedeco.web.app** on an actual iOS Safari phone and an Android
   Chrome phone; verify the main routes, install the PWA, and test an offline
   reload. Real-device results are not yet claimed.
2. Continue the P0.8 physical capture workflow at
   `D:\REA cloned apps\spikes\p0-8` (12 captures per phone; owner launcher).
3. Resolve D-020’s source/legal licence question before v1.0.
4. Proceed with the original maturity programme; P2.10, P3.5, M3 and M5 remain
   blocked/not started as recorded.

---

## 8. Return to the maturity programme

- P0.8 remains **CONDITIONAL**; real device captures are outstanding.
- D-020 remains **RETAIN_CONDITIONAL**.
- P4.3-C remains complete as reported.
- No Zedu release, institutional approval, physical validation or maturity
  completion is claimed.
- The Master Mind selects the next activity from the original ordered programme.
