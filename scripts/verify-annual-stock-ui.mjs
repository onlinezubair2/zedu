// End-to-end verification for P4.2 annual OMR stock: real Sheets UI, generic
// preview QR, bulk PDF downloads and page counts. Temporary PDFs go to the OS
// temp folder and are not committed.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8839;
const outDir = path.join(process.env.TEMP || root, 'opencode', 'annual-stock-verification');
fs.mkdirSync(outDir, { recursive: true });

function waitForServer(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try { const res = await fetch(url); if (res.ok) return resolve(); } catch { /* not up */ }
      if (Date.now() - start > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

async function pdfPages(page, file) {
  const b64 = fs.readFileSync(file).toString('base64');
  return page.evaluate(async ({ b64 }) => {
    const pdfjs = await import('/node_modules/pdfjs-dist/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.mjs';
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const doc = await pdfjs.getDocument({ data: bin }).promise;
    return doc.numPages;
  }, { b64 });
}

function check(label, condition) {
  if (!condition) throw new Error('FAIL: ' + label);
  console.log('PASS ' + label);
}

async function main() {
  const vite = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore' });
  let browser;
  try {
    await waitForServer('http://localhost:' + port + '/');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ acceptDownloads: true });
    await page.goto('http://localhost:' + port + '/sheets', { waitUntil: 'networkidle' });
    await page.getByText('Annual OMR Sheet Stock').waitFor({ timeout: 30000 });

    const templates = ['tpl-ADM-S50-v1', 'tpl-ADM-S100-v1', 'tpl-ADM-S150-v1', 'tpl-ADM-S200-v1'];
    for (const key of templates) {
      await page.selectOption('#annual-stock-template', key);
      await page.fill('#annual-stock-quantity', '2');
      await page.click('#annual-stock-preview');
      const dims = await page.locator('#annual-stock-preview-canvas').evaluate((c) => ({ w: c.width, h: c.height }));
      check(key + ' preview is 2480x3508', dims.w === 2480 && dims.h === 3508);

      const qr = await page.locator('#annual-stock-preview-canvas').evaluate(async (c) => {
        const { decodeSheetQr } = await import('/src/services/qr-decode.js');
        const ctx = c.getContext('2d');
        const img = ctx.getImageData(0, 0, c.width, c.height);
        const result = decodeSheetQr(img);
        return { found: result.found, text: result.text, parsed: result.parsed };
      });
      check(key + ' QR decoded', qr.found === true && qr.parsed?.ok === true);
      check(key + ' QR has six fields', String(qr.text).split('|').length === 6);
      check(key + ' QR has no r= field', !String(qr.text).includes('r='));
      check(key + ' QR matches template', qr.parsed?.templateId === key);
      check(key + ' QR schema M00', qr.parsed?.schema === 'M00');
      const decoded = await page.locator('#annual-stock-preview-canvas').evaluate(async (c) => {
        const { decodeSheet } = await import('/src/services/scan-decoder.js');
        const ctx = c.getContext('2d');
        const img = ctx.getImageData(0, 0, c.width, c.height);
        const result = await decodeSheet({ data: img.data, width: img.width, height: img.height });
        return {
          ok: result.ok,
          templateId: result.result?.templateId ?? null,
          roll: result.result?.rollNumber ?? null,
          testId: result.result?.testId ?? null,
          setNumber: result.result?.setNumber ?? null,
          reviewCount: result.result?.reviewItems?.length ?? 0,
        };
      });
      check(key + ' recognition registers the generic sheet', decoded.ok === true && decoded.templateId === key);
      check(key + ' recognition invents no roll', !decoded.roll);
      check(key + ' recognition invents no TEST ID', !decoded.testId);
      check(key + ' recognition invents no SET', !decoded.setNumber);
      check(key + ' blank identity is reviewable', decoded.reviewCount > 0);

      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('#annual-stock-generate'),
      ]);
      const file = path.join(outDir, key + '-2.pdf');
      await download.saveAs(file);
      check(key + ' generated 2 pages', (await pdfPages(page, file)) === 2);
    }

    await page.selectOption('#annual-stock-template', 'tpl-ADM-S50-v1');
    await page.fill('#annual-stock-quantity', '500');
    const started = Date.now();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#annual-stock-generate'),
    ]);
    const file = path.join(outDir, 'S50-500.pdf');
    await download.saveAs(file);
    const elapsed = Date.now() - started;
    const pages = await pdfPages(page, file);
    const size = fs.statSync(file).size;
    check('500-sheet stock has 500 pages', pages === 500);
    check('500-sheet stock PDF is non-empty', size > 10000);
    console.log('PASS 500-sheet performance: ' + elapsed + ' ms, ' + size + ' bytes');
    console.log('Annual-stock PDFs: ' + outDir);
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
