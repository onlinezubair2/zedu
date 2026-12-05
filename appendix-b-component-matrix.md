# Appendix B - Component Matrix

[← Back to index](../README.md)

Every external component the programme depends on, with function, phase, size, and integration complexity. Reference architectures (repositories that cannot be vendored for license reasons) are listed separately - they shaped the design without shipping code. The excluded set from Chapter 11.1 is omitted here entirely.

**Table 45: Reusable components**

| Component | Function | Used by | License | Size | Complexity |
| --- | --- | --- | --- | --- | --- |
| `mozilla/pdf.js` (pdfjs-dist) | In-browser PDF rendering (scan input) | P2.8, P4.1 | Apache-2.0 | existing-class dep | Medium |
| `qrcode-generator` | QR payload output on printed sheets | P2.2 | MIT | small | Low |
| vendored `jsQR` (`src/vendor/jsQR.js`) | QR decode from transformed ROI | P2.4 | MIT | tens KB | Low |
| `damianofalcioni/js-aruco2` | Pure-JS ArUco detection with marker corners; dictionary generation (`Dictionary.generateSVG`) used by P2.2 | P2.4 | MIT (npm metadata); LGPL notice unconfirmed, disposition D-020 | tens KB | Low |
| `bhollis/aruco-marker` | ArUco marker SVG generation (optional; spike-dependent, D-019) | P2.2 (optional) | MIT | small | Low |
| `GoogleChrome/workbox-build` | Service worker generation (build-time only) | P0.6 | MIT | build-time | Low-Med |
| `exceljs` | XLSX workbooks | P1.6 | MIT | dep-class | Low |
| `jszip` | ZIP packaging (per-student PDFs, xlsx-lite) | P1.6 | MIT | dep-class | Low |
| `jsPDF` | Report and result-card PDF generation | P1.6 | MIT | dep-class | Low |
| `pdf-lib` | PDF manipulation | P1.6 | MIT | dep-class | Low |
| `ericblade/quagga2` | 1D barcode decoding (Code128, EAN, UPC, Code 39/93, I2of5, CODABAR) | P5.3 | MIT | small | Low-Med |
| `onnxruntime-web` | ONNX model inference in browser (WASM backend) | P5.4, P5.5 | MIT | ~1 MB runtime + model, lazy | Medium |
| `tensorflow/tfjs` | Alternative ML runtime (kept as documented alternative) | - | Apache-2.0 | ~1 MB + model | Medium |
| `@techstark/opencv-js` | Full OpenCV WASM (ArUco from 4.7, adaptive thresholding, homography) | Deferred trigger only | Apache-2.0 | 8-10 MB | Med-High |
| `canvas` (node-canvas) | Headless Canvas2D for fixture rendering in Node (dev-only) | P2.3 | MIT (verify at install) | native build | Medium |
| `playwright` | Headless installability and offline checks (dev-only) | P0.6, P3.5 | Apache-2.0 | dev-only | Medium |
| `license-checker` | Transitive licence audit (dev-only) | P0.7 onward | BSD-3-Clause (verify at install) | dev-only | Low |

**Table 46: Reference architectures studied (design references only - never vendored)**

| Repository / paper | Contribution to this programme |
| --- | --- |
| `duhanguler/omr` (MIT, Python) | ArUco 4-point plus 3-of-4 occlusion-recovery homography; hybrid bubble detector (fill + ring + stroke + smudge); calibrated confidence with human review - the blueprint for Phase 2/3 recognition |
| `Hernandez-Mier et al. 2025` (paper, J. Imaging 11(9):308) | CCIMBGI dual binary-grayscale cross-check behind the 99.95 percent per-mark result on 564,040 scanned four-option answers (checked in revision 1, grade A); CHT anti-pattern (31.28 percent on marked circles, not yet verified) |
| `Udayraj123/OMRChecker` (MIT, Python) | template.json layout schema and pluggable preprocessor pattern; accuracy envelope (about 100 percent scans, about 90 percent mobile) |
| `Dilshan-H/LazyOMR` (MIT, JS) | Proof that a vanilla-JS PWA with OpenCV.js and getUserMedia capture works fully client-side |
| `sajidbuet/OMRflow` (MIT, Python) | Transparent clear / blank / multi / low-confidence labelling - never silently resolve an ambiguous read |
| docsapi fill-ratio method (practitioner, grade C) | Bands 0.09 / 0.14 with review routing at 1.9 and 11.9 percent routed; the 100 percent clean and 98.6 percent rough-photocopy figures are unverified and are used as heuristics only |
| OMRNet (Mondal 2023, Multimedia Tools and Applications) | MobileNetV2 three-class classifier (marked / empty / crossed-out) with a quantised model of 3 MB; the 95.96 percent average is unverified (D-029); the P5.4 model budget and class design |
