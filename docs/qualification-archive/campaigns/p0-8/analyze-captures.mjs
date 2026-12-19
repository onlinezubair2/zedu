// P0.8 throwaway analysis runner (outside the repository).
// Serves the spike folder, runs the browser harness over every manifest entry,
// writes measurements.csv, results.json and results.md.
//
// It never treats synthetic self-check renders as device evidence.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const REPO = 'D:/REA cloned apps/evalBee v2';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPIKE = path.dirname(HERE);
const PORT = 8832;
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.svg': 'image/svg+xml',
};

function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const requested = decodeURIComponent(req.url.split('?')[0]);
      const target = path.join(SPIKE, requested === '/' ? '/README.md' : requested);
      if (!target.startsWith(SPIKE)) {
        res.writeHead(403); res.end('forbidden'); return;
      }
      fs.readFile(target, (error, data) => {
        if (error) { res.writeHead(404); res.end('not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

function csvCell(value) {
  if (value === undefined || value === null) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function analyzeEntry(page, entry) {
  const filePath = entry.file.startsWith('/') ? entry.file : `/${entry.file}`;
  const imageUrl = `http://127.0.0.1:${PORT}/analysis/harness.html?image=${encodeURIComponent(filePath)}&sheet=${encodeURIComponent(entry.sheet || 'all')}`;
  await page.goto(imageUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__result || window.__error, { timeout: 180000 });
  const payload = await page.evaluate(() => ({ result: window.__result, error: window.__error }));
  if (payload.error) return { entry, error: payload.error };
  return { entry, result: payload.result };
}

function summarize(entry, result) {
  const bubbles = result.bubbles || [];
  const correct = bubbles.filter((b) => b.correct).length;
  const falseFilled = bubbles.filter((b) => !b.expectedFilled && b.decision === 'filled').length;
  const falseEmpty = bubbles.filter((b) => b.expectedFilled && b.decision === 'empty').length;
  const passMarkers = Boolean(result.allFourMarkers && result.markerIdsCorrect);
  const passResidual = Boolean(passMarkers && result.residualAt300Dpi !== null && result.residualAt300Dpi <= 2);
  return {
    captureId: entry.captureId,
    evidenceClass: entry.evidenceClass || 'unknown',
    sheet: entry.sheet || 'unknown',
    device: entry.device || '',
    browser: entry.browser || '',
    lighting: entry.lighting || '',
    printer: entry.printer || '',
    file: entry.file,
    width: result.image?.width ?? null,
    height: result.image?.height ?? null,
    detectedIds: (result.detectedIds || []).join(' '),
    markerIdsCorrect: Boolean(result.markerIdsCorrect),
    allFourMarkers: Boolean(result.allFourMarkers),
    passMarkers,
    residualPx: result.residualPx,
    residualAt300Dpi: result.residualAt300Dpi,
    effectiveDpi: result.effectiveDpi,
    effectiveDpiVertical: result.effectiveDpiVertical,
    passResidual,
    bubblesCorrect: correct,
    bubblesTotal: bubbles.length,
    bubbleAccuracy: bubbles.length ? correct / bubbles.length : null,
    falseFilled,
    falseEmpty,
    exif: result.exif ? JSON.stringify(result.exif) : '',
    error: null,
    raw: result,
  };
}

function writeResults(rows, criteria) {
  const header = [
    'captureId', 'evidenceClass', 'sheet', 'device', 'browser', 'lighting', 'printer', 'file',
    'width', 'height', 'detectedIds', 'markerIdsCorrect', 'allFourMarkers', 'passMarkers',
    'residualPx', 'residualAt300Dpi', 'effectiveDpi', 'effectiveDpiVertical', 'passResidual',
    'bubblesCorrect', 'bubblesTotal', 'bubbleAccuracy', 'falseFilled', 'falseEmpty', 'exif', 'error',
  ];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(header.map((key) => csvCell(row[key])).join(','));
  }
  fs.writeFileSync(path.join(SPIKE, 'measurements.csv'), `${lines.join('\r\n')}\r\n`);

  const report = {
    generatedAt: new Date().toISOString(),
    classification: criteria.classification,
    criteria,
    rows: rows.map(({ raw, ...rest }) => rest),
  };
  fs.writeFileSync(path.join(SPIKE, 'results.json'), `${JSON.stringify(report, null, 2)}\n`);

  const md = [];
  md.push('# P0.8 real-device recognition spike — results');
  md.push('');
  md.push(`Generated: ${report.generatedAt}`);
  md.push('');
  md.push(`**Classification: ${criteria.classification}**`);
  md.push('');
  md.push('| Criterion | Required | Result | Status |');
  md.push('|---|---|---|---|');
  md.push(`| Marker recognition | At least 11 of 12 captures per phone detect all four markers with correct IDs | ${criteria.marker.detail} | ${criteria.marker.status} |`);
  md.push(`| Reprojection | Residual ≤ 2 px at 300 dpi on marker-passing captures | ${criteria.residual.detail} | ${criteria.residual.status} |`);
  md.push(`| Bubble recognition | At least 95% correct decisions across all captures | ${criteria.bubbles.detail} | ${criteria.bubbles.status} |`);
  md.push(`| Package licence | js-aruco2 LICENSE read and package scan recorded under D-020 | ${criteria.licence.detail} | ${criteria.licence.status} |`);
  md.push(`| Dictionary | Dictionary and generator recorded under D-019 | ${criteria.dictionary.detail} | ${criteria.dictionary.status} |`);
  md.push('');
  md.push('## Evidence classes');
  md.push('');
  md.push(`- Physical device captures: ${criteria.evidence.physical}`);
  md.push(`- Synthetic self-check renders (software only, never PASS evidence): ${criteria.evidence.synthetic}`);
  md.push('');
  md.push('## Per-capture measurements');
  md.push('');
  md.push('See `measurements.csv`. Synthetic rows are labelled `synthetic_self_check`.');
  md.push('');
  md.push('## Notes');
  md.push('');
  md.push('- No capture was cropped, enlarged, sharpened or otherwise altered before measurement.');
  md.push('- The original captures remain in this external folder; only anonymised data is used.');
  md.push('- A synthetic render can validate the pipeline but cannot satisfy a real-device criterion.');
  if (criteria.ownerActions.length) {
    md.push('');
    md.push('## Remaining owner actions');
    md.push('');
    for (const action of criteria.ownerActions) md.push(`- ${action}`);
  }
  fs.writeFileSync(path.join(SPIKE, 'results.md'), `${md.join('\n')}\n`);
}

async function main() {
  const manifestPath = path.join(SPIKE, 'capture-manifest.json');
  const manifest = readJson(manifestPath, { captures: [], syntheticSelfCheck: [] });
  const realEntries = Array.isArray(manifest.captures) ? manifest.captures : [];
  const syntheticEntries = Array.isArray(manifest.syntheticSelfCheck) ? manifest.syntheticSelfCheck : [];
  const existingReal = realEntries.filter((entry) => entry.file && fs.existsSync(path.join(SPIKE, entry.file)));

  const server = await startServer();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const rows = [];
  try {
    for (const entry of syntheticEntries) {
      if (!entry.file || !fs.existsSync(path.join(SPIKE, entry.file))) continue;
      const { result, error } = await analyzeEntry(page, { ...entry, evidenceClass: 'synthetic_self_check' });
      if (error) {
        rows.push({ captureId: entry.captureId, evidenceClass: 'synthetic_self_check', error });
      } else {
        rows.push(summarize({ ...entry, evidenceClass: 'synthetic_self_check' }, result));
      }
    }
    for (const entry of existingReal) {
      const { result, error } = await analyzeEntry(page, entry);
      if (error) rows.push({ captureId: entry.captureId, evidenceClass: entry.evidenceClass || 'unknown', error });
      else rows.push(summarize(entry, result));
    }
  } finally {
    await browser.close();
    server.close();
  }

  const realRows = rows.filter((row) => row.evidenceClass === 'physical_validation' && !row.error);
  const syntheticRows = rows.filter((row) => row.evidenceClass === 'synthetic_self_check' && !row.error);
  const testRows = rows.filter((row) => !['physical_validation', 'synthetic_self_check'].includes(row.evidenceClass) && !row.error);
  const licence = readJson(path.join(SPIKE, 'licence-audit.json'), null);
  const geometry = readJson(path.join(SPIKE, 'geometry.json'), null);

  const phones = [...new Set(realRows.map((row) => row.device).filter(Boolean))];
  const markerDetails = phones.map((phone) => {
    const ofPhone = realRows.filter((row) => row.device === phone);
    const passing = ofPhone.filter((row) => row.passMarkers).length;
    return `${phone}: ${passing}/${ofPhone.length} marker-passing`;
  });
  const markerIncomplete = phones.length === 0 || phones.some((phone) => realRows.filter((r) => r.device === phone).length < 12);
  const markerFailed = phones.some((phone) => {
    const ofPhone = realRows.filter((row) => row.device === phone);
    return ofPhone.length >= 12 && ofPhone.filter((row) => row.passMarkers).length < 11;
  });
  const markerStatus = phones.length === 0 ? 'NOT RUN' : (markerIncomplete ? 'INCOMPLETE' : (markerFailed ? 'FAIL' : 'PASS'));

  const markerPassingRows = realRows.filter((row) => row.passMarkers);
  const residualFails = markerPassingRows.filter((row) => row.residualAt300Dpi === null || row.residualAt300Dpi > 2);
  const residualStatus = markerPassingRows.length === 0 ? 'NOT RUN' : (residualFails.length ? 'FAIL' : 'PASS');
  const residualDetail = markerPassingRows.length
    ? `${residualFails.length} of ${markerPassingRows.length} marker-passing captures exceed 2 px`
    : 'No marker-passing real captures';

  const allBubbles = realRows.flatMap((row) => row.raw?.bubbles || []);
  const bubbleCorrect = allBubbles.filter((b) => b.correct).length;
  const bubbleAccuracy = allBubbles.length ? bubbleCorrect / allBubbles.length : null;
  const bubbleStatus = allBubbles.length === 0 ? 'NOT RUN' : (bubbleAccuracy >= 0.95 ? 'PASS' : 'FAIL');
  const bubbleDetail = allBubbles.length ? `${bubbleCorrect}/${allBubbles.length} (${(bubbleAccuracy * 100).toFixed(2)}%)` : 'No real bubble decisions';

  const licenceStatus = licence?.disposition === 'ACCEPT' ? 'PASS'
    : (licence?.disposition === 'RETAIN_CONDITIONAL' ? 'CONDITIONAL'
      : (licence?.disposition === 'UNRESOLVED' ? 'UNRESOLVED' : (licence ? 'FAIL' : 'NOT RUN')));
  const dictionaryStatus = geometry?.dictionary === 'ARUCO' ? 'PASS' : 'NOT RUN';

  const criteria = {
    marker: { status: markerStatus, detail: markerDetails.join('; ') || 'No real-device captures' },
    residual: { status: residualStatus, detail: residualDetail },
    bubbles: { status: bubbleStatus, detail: bubbleDetail },
    licence: { status: licenceStatus, detail: licence ? `${licence.package} ${licence.version}; tarball ${licence.tarballSha256}; ${licence.reason}` : 'licence-audit.json missing' },
    dictionary: { status: dictionaryStatus, detail: geometry ? `dictionary=${geometry.dictionary}; generator=js-aruco2 Dictionary.generateSVG; marker=${geometry.markerSizeMm}mm in ${geometry.reserveMm}mm reserve` : 'geometry.json missing' },
    evidence: { physical: realRows.length, synthetic: syntheticRows.length, test: testRows.length },
    ownerActions: [],
  };

  const syntheticFailed = syntheticRows.filter((row) => !row.passMarkers || row.bubblesCorrect !== row.bubblesTotal);
  if (syntheticRows.length) {
    criteria.syntheticSelfCheck = {
      status: syntheticFailed.length ? 'FAIL' : 'PASS',
      detail: `${syntheticRows.length - syntheticFailed.length}/${syntheticRows.length} synthetic renders detected and decoded`,
    };
  }

  if (realRows.length === 0) {
    criteria.classification = 'P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS';
    criteria.ownerActions.push('Print both sheets at 100% on two printers (or two paper stocks) and verify the 100 mm ruler.');
    criteria.ownerActions.push('Capture 12 stills per phone (iOS Safari and Android Chrome) across daylight and tube light, per printer, keeping all four markers in frame.');
    criteria.ownerActions.push('Record device, browser, capture path, dimensions, EXIF behaviour and the original-file SHA-256 in capture-manifest.json.');
    criteria.ownerActions.push('Re-run `node analysis/analyze-captures.mjs` and review results.md; do not edit recognition thresholds.');
  } else if ([markerStatus, residualStatus, bubbleStatus].every((status) => status === 'PASS') && licenceStatus === 'PASS' && dictionaryStatus === 'PASS') {
    criteria.classification = 'P0.8 PASS — REAL-DEVICE SPIKE EXIT CRITERIA MET';
  } else if ([markerStatus, residualStatus, bubbleStatus].some((status) => status === 'FAIL')) {
    criteria.classification = 'P0.8 FAIL — ONE OR MORE REAL-DEVICE EXIT CRITERIA FAILED';
    criteria.ownerActions.push('Preserve the failed captures and evaluate the OpenCV.js trigger under D-019 before any recognition change.');
  } else {
    criteria.classification = 'P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS';
    criteria.ownerActions.push('Complete the missing per-phone capture count or the outstanding evidence item; do not infer PASS from synthetic renders.');
  }

  writeResults(rows, criteria);
  if (syntheticRows.length) {
    fs.writeFileSync(path.join(SPIKE, 'synthetic-selfcheck.json'), `${JSON.stringify({ rows: syntheticRows.map(({ raw, ...rest }) => rest), failed: syntheticFailed.length }, null, 2)}\n`);
  }
  console.log(`rows: ${rows.length} (real ${realRows.length}, synthetic ${syntheticRows.length})`);
  console.log(`classification: ${criteria.classification}`);
  if (syntheticRows.length) console.log(`synthetic self-check: ${syntheticFailed.length ? 'FAIL' : 'PASS'}`);
}

await main();



