// End-to-end verification of the live annotated scan preview and the two PDF
// exports through the real UI. Generates temporary PDFs and inspects their page
// counts; no PDFs are committed.
//
// Usage: node scripts/verify-omr-reports-ui.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { parseCsv } from '../src/utils/helpers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = 8823;
const outDir = path.join(process.env.TEMP || root, 'opencode', 'omr-report-verification');
fs.mkdirSync(outDir, { recursive: true });
const sourceSheet = path.join(root, 'Worked exam files', '50 MCQs test pack', 'png', 'Student_01_92361_300dpi.png');

function waitForServer(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch { /* not up */ }
      if (Date.now() - start > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

function pageCount(bytes) {
  const text = Buffer.from(bytes).toString('latin1');
  const matches = text.match(/\/Type\s*\/Page\b/g);
  return matches ? matches.length : 0;
}

function check(label, condition) {
  if (!condition) throw new Error(`FAIL: ${label}`);
  console.log(`PASS ${label}`);
}

async function renderPdfPage(page, filePath, pageNo, outPath) {
  const b64 = fs.readFileSync(filePath).toString('base64');
  const dataUrl = await page.evaluate(async ({ b64, pageNo }) => {
    const pdfjs = await import('/node_modules/pdfjs-dist/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.mjs';
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const doc = await pdfjs.getDocument({ data: bin }).promise;
    const pdfPage = await doc.getPage(pageNo);
    const viewport = pdfPage.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    return canvas.toDataURL('image/png');
  }, { b64, pageNo });
  fs.writeFileSync(outPath, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

async function main() {
  if (!fs.existsSync(sourceSheet)) {
    throw new Error(`Original source sheet not found: ${sourceSheet}`);
  }
  const vite = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: root, stdio: 'ignore',
  });
  let browser;
  try {
    await waitForServer(`http://localhost:${PORT}/`);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
    page.on('dialog', (dialog) => dialog.accept());
    const base = `http://localhost:${PORT}`;

    await page.goto(`${base}/settings`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Load Zedu School and College/ }).click();
    await page.getByText(/Loaded: 30 students/).waitFor({ timeout: 60000 });
    const logoLoaded = await page.evaluate(async () => {
      const { loadLogoPngDataUrl } = await import('/src/services/branding-image.js');
      return Boolean(await loadLogoPngDataUrl());
    });
    check('ZSC monogram loads as a PDF-safe image', logoLoaded);

    // --- Live scan annotation (provisional, before batch grade) ------------
    await page.goto(`${base}/scan?examId=ZSC-9-ORIG-50`, { waitUntil: 'networkidle' });
    await page.locator('#scan-file').setInputFiles(sourceSheet);
    await page.locator('.scan__annotation').waitFor({ timeout: 120000 });
    const scanText = await page.locator('.scan__sessions').textContent();
    check('original sheet rendered an annotated preview', (await page.locator('.scan__annotation').count()) === 1);
    check('provisional score shown immediately', scanText.includes('Provisional') && scanText.includes('48/50'));
    check('pending grade disclosed', /grade pending/i.test(scanText));
    check('annotated image is a PNG data URL', (await page.locator('.scan__annotation').getAttribute('src')).startsWith('data:image/png'));
    await page.locator('.scan__sessions').screenshot({ path: path.join(outDir, 'live-annotation.png') });
    check('live annotation screenshot saved', fs.statSync(path.join(outDir, 'live-annotation.png')).size > 1000);

    // --- Class results PDF --------------------------------------------------
    await page.goto(`${base}/results?examId=ZSC-9-ORIG-50`, { waitUntil: 'networkidle' });
    const [classDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export class results (PDF)' }).click(),
    ]);
    const classPath = path.join(outDir, 'class-results.pdf');
    await classDownload.saveAs(classPath);
    const classBytes = fs.readFileSync(classPath);
    check('class results PDF downloaded', classBytes.length > 10000);
    check('class results PDF is a valid PDF', classBytes.slice(0, 5).toString() === '%PDF-');
    check('class results PDF has multiple pages', pageCount(classBytes) >= 15);
    await page.locator('.form-actions').first().screenshot({ path: path.join(outDir, 'class-export-controls.png') });

    const [excelDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export Excel' }).click(),
    ]);
    const excelPath = path.join(outDir, 'results.xlsx');
    await excelDownload.saveAs(excelPath);
    const excelBytes = fs.readFileSync(excelPath);
    check('Excel results export downloaded', excelBytes.length > 1000 && excelBytes[0] === 0x50 && excelBytes[1] === 0x4b);

    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export JSON' }).click(),
    ]);
    const jsonPath = path.join(outDir, 'results.json');
    await jsonDownload.saveAs(jsonPath);
    const json = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    check('JSON results export contains 15 results', Array.isArray(json.results) && json.results.length === 15);
    check('JSON results use real totals', json.results[0].total > 0 && json.results[0].totalPercent > 0);

    const [zipDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Per-Student PDFs' }).click(),
    ]);
    const zipPath = path.join(outDir, 'result-cards.zip');
    await zipDownload.saveAs(zipPath);
    const zipBytes = fs.readFileSync(zipPath);
    check('Per-student ZIP downloaded', zipBytes.length > 1000 && zipBytes[0] === 0x50 && zipBytes[1] === 0x4b);

    const [sisDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export SIS Gradebook CSV' }).click(),
    ]);
    const sisPath = path.join(outDir, 'sis-gradebook.csv');
    await sisDownload.saveAs(sisPath);
    const sisRows = parseCsv(fs.readFileSync(sisPath, 'utf8'));
    check('SIS export has six columns', JSON.stringify(sisRows[0]) === JSON.stringify(['roster_id','student_name','assessment_id','score','percent','submitted_at']));
    check('SIS export has 15 result rows', sisRows.length === 16);
    check('SIS roster_id preserves six digits', sisRows[1][0] === '092361');
    check('SIS assessment_id includes set suffix', sisRows[1][2] === 'ZSC-9-ORIG-50-setA');
    check('SIS percent is one decimal', /^\d+\.\d$/.test(sisRows[1][4]));

    // --- Individual result card PDF ----------------------------------------
    await page.locator('.result-row').first().click();
    await page.waitForURL(/\/results\/detail/);
    const cardButton = page.getByRole('button', { name: 'Download result card (PDF)' });
    await cardButton.waitFor();
    const [cardDownload] = await Promise.all([
      page.waitForEvent('download'),
      cardButton.click(),
    ]);
    const cardPath = path.join(outDir, 'result-card.pdf');
    await cardDownload.saveAs(cardPath);
    const cardBytes = fs.readFileSync(cardPath);
    check('result card PDF downloaded', cardBytes.length > 5000);
    check('result card PDF is a valid PDF', cardBytes.slice(0, 5).toString() === '%PDF-');
    check('result card PDF has the summary and sheet sections', pageCount(cardBytes) >= 2);

    // Render real PDF pages to images instead of trusting the PDF header alone.
    await renderPdfPage(page, classPath, 1, path.join(outDir, 'class-page-1.png'));
    await renderPdfPage(page, classPath, Math.min(16, pageCount(classBytes)), path.join(outDir, 'class-last-sheet.png'));
    await renderPdfPage(page, cardPath, 1, path.join(outDir, 'card-page-1.png'));
    await renderPdfPage(page, cardPath, Math.min(2, pageCount(cardBytes)), path.join(outDir, 'card-sheet-page.png'));
    check('class PDF page 1 renders', fs.statSync(path.join(outDir, 'class-page-1.png')).size > 5000);
    check('class PDF student-sheet page renders', fs.statSync(path.join(outDir, 'class-last-sheet.png')).size > 5000);
    check('result-card page 1 renders', fs.statSync(path.join(outDir, 'card-page-1.png')).size > 5000);
    check('result-card sheet page renders', fs.statSync(path.join(outDir, 'card-sheet-page.png')).size > 5000);

    console.log(`\nGenerated verification PDFs and page images in ${outDir}`);
    console.log(`Class results: ${pageCount(classBytes)} pages, ${classBytes.length} bytes`);
    console.log(`Result card: ${pageCount(cardBytes)} pages, ${cardBytes.length} bytes`);
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
