# D-020 licence audit — js-aruco2 2.0.0 (independent resolution)

- **Tarball:** `js-aruco2-2.0.0.tgz`
- **Tarball SHA-256:** `CA2FE6599C160D3EEC93F54E109BDDE2548520F3692DD7DAFBF422E3DF4823AB`
- **LICENSE.txt SHA-256:** `1A304E21BCE4169C8BD6DAC5AA8AAE843BBB9D8A5193FBE50AB8D64242A0D76C`
- **Package.json licence field:** MIT
- **Vendored tree:** 28 files; byte-identical to the extracted tarball (0 differences)
- **Files scanned:** all 28 extracted files
- **Search terms:** LGPL, GNU Lesser, GPL, GNU General, AGPL, Affero, copyleft, AForge, OpenCV, MIT License, Permission is hereby granted
- **Final status:** **RETAIN_CONDITIONAL** — runtime build is clear of AForge code; source-distribution/legal review remains

## 1. What the package contains

`LICENSE.txt` is not a single MIT licence. It contains:

| Component | Licence | Evidence |
|---|---|---|
| js-aruco2 / js-aruco (Damiano Falcioni, Juan Mellado) | MIT | LICENSE lines 1–21; source headers |
| ArUco | BSD | lines 23–25 |
| OpenCV | BSD | lines 28–68 |
| **AForge.NET** | **LGPL-3.0** | lines 69–128; `posit2.js` references aforgenet.com |
| StackBoxBlur | MIT | lines 130–152 |

The previous D-020 context said the AForge LGPL text was found in another
repository, not this package. The actual tarball **does** contain it. The original
audit evidence is retained; this update corrects the disposition.

## 2. Which files derive from / reference AForge

| File | AForge relationship | Imported by the app? |
|---|---|---|
| `src/aruco.js` | No AForge code; MIT header; references ArUco/js-aruco | **Yes** — the app imports `js-aruco2` and uses `AR.Detector` / `AR.Marker` / `AR.Dictionary` |
| `src/cv.js` | MIT header; OpenCV-derived algorithms (BSD notice) | **Yes** — imported by `aruco.js` |
| `src/svd.js` | MIT header; SVD helper | Only by `posit1.js` / `posit2.js` |
| `src/posit1.js` | References AForge POSIT; requires `./svd` | **No** |
| `src/posit2.js` | References AForge POSIT (`aforgenet.com`); requires `./svd` | **No** |
| dictionaries | OpenCV/ArUco BSD-derived code lists | **Yes** (detector reads the ARUCO list) |

Evidence:

- `src/aruco.js` has exactly one `require`: `require('./cv')`.
- `src/cv.js` has no `require`.
- `src/posit1.js` and `src/posit2.js` require `./svd`; **nothing in the package
  imports `posit1.js` or `posit2.js`** (only the README mentions them as optional
  namespaces).
- The app's `src/services/aruco-fiducials.js` imports `js-aruco2` and uses only
  `AR.Detector`, `AR.Marker` and `AR.Dictionary`.
- The production chunk `dist/assets/aruco-C9kJXJWv.js` (26,129 bytes) contains **no**
  `AForge`, `aforgenet`, `POSIT`, `posit` or `svd` strings.

## 3. Distribution implications

| Distribution | What is shipped | Obligation assessment |
|---|---|---|
| Built application (`dist/`) | MIT/BSD `aruco.js` + `cv.js` + ARUCO detector code | No AForge-derived code is in the bundle. Keep the package's MIT/BSD notices; the AForge notice is not triggered by the shipped bundle. |
| Repository source / npm tarball | All 28 files, including `posit1.js`, `posit2.js`, `svd.js`, and the AForge LGPL-3.0 text | The LGPL notice and AForge-referenced files are distributed. Notice/source/relink questions apply if the LGPL reading is correct. |
| `npm run check-licenses` | Package metadata (`"license": "MIT"`) | Reports 662 components within the allow-list. It does **not** inspect bundled notices, so it is not evidence that the package is LGPL-free. The checker was not weakened. |

## 4. Recommendation

1. **Retain js-aruco2 for the current runtime build.** The application uses only
   the MIT/BSD detector path; the AForge-derived POSIT files are not imported and
   are absent from the production bundle. Keep the complete `LICENSE.txt` notice
   with the vendored/package source.
2. **Do not claim legal clearance.** The source package still contains the
   AForge-derived files and the LGPL-3.0 text. Before v1.0, choose one of:
   - obtain specialist legal review accepting the bundled notice and the
     source-distribution treatment; or
   - ship a trimmed source copy containing `aruco.js`, `cv.js`, the dictionaries
     and the remaining notices, excluding `posit1.js`/`posit2.js`/`svd.js`; or
   - evaluate `@techstark/opencv-js` (Apache-2.0) under the D-019 OpenCV.js
     trigger and its 8–10 MB WASM budget.
3. **Do not remove notices, suppress the LGPL text, or change
   `check-licenses`** to force a clean result. A dependency change requires a
   separate recorded decision.

## 5. Alternatives evaluated (none adopted automatically)

| Alternative | Licence | Finding |
|---|---|---|
| Upstream `jcmellado/js-aruco` | GitHub API: Other / NOASSERTION | Its `LICENSE.txt` contains the **same** bundled AForge.NET LGPL-3.0 text; not a cleaner fallback. |
| `@techstark/opencv-js` | Apache-2.0 | Clean under the allow-list, but an 8–10 MB WASM runtime; requires the OpenCV.js trigger and a budget/architecture decision. Not installed. |
| Trimmed vendored js-aruco2 | MIT/BSD | Removes the AForge POSIT files; a distribution/dependency change, not adopted automatically. |

## 6. Unresolved legal questions

1. Whether the bundled AForge.NET notice applies to the MIT-declared `posit2.js`
   port or only to the referenced AForge article.
2. Whether distributing the unmodified source package (with the LGPL notice)
   satisfies LGPL-3.0 notice/source/relink obligations, or whether the POSIT files
   should be excluded from the distributed source.

## 7. Consequence for P0.8

Criterion 4 (package licence) is **recorded but conditional**: the scan is
complete, the runtime build is clear of AForge code, and the source-distribution
question is unresolved. P0.8 remains **CONDITIONAL**; no licence or policy control
was weakened.
