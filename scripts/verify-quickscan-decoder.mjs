// scripts/verify-quickscan-decoder.mjs
// Browser-level verification of the Quick Scan decoder against real files.
//
// Starts a local Vite dev server, opens the app in headless Chromium, and runs
// every PDF page / image in the input folder through the SAME PDF renderer and
// decoder the app uses. Prints per-page results (template, roll, TEST ID, SET,
// review count) and exits non-zero if any page cannot be decoded.
//
// Usage:
//   node scripts/verify-quickscan-decoder.mjs --input quick-scan-input [--max-pages 50] [--answers]
//
// This is local-only: no data is written outside the report printed to stdout.

import { createServer } from 'vite';
import { chromium } from 'playwright';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const hasFlag = (name) => process.argv.includes(name);

const inputDir = resolve(arg('--input', 'quick-scan-input'));
const maxPages = Math.max(1, Number(arg('--max-pages', '50')) || 50);
const showAnswers = hasFlag('--answers');
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.bmp']);

function collectFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  const walk = (d) => {
    for (const entry of readdirSync(d)) {
      const full = join(d, entry);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else {
        const ext = extname(entry).toLowerCase();
        if (ext === '.pdf' || IMAGE_EXT.has(ext)) out.push(full);
      }
    }
  };
  walk(dir);
  return out.sort();
}

const files = collectFiles(inputDir);
if (files.length === 0) {
  console.log(`REAL_SHEETS: SKIP (no PDFs/images found in ${inputDir})`);
  console.log('Place the sheet PDFs/images in that folder and re-run to verify them.');
  process.exit(0);
}

const server = await createServer({
  root: process.cwd(),
  server: {
    port: 5291,
    strictPort: false,
    // Vite's dev server only serves the workspace root by default; the input
    // folder may live outside it, so explicitly allow it for the /@fs fetch.
    fs: { allow: [process.cwd(), inputDir] },
  },
  logLevel: 'silent',
});
await server.listen();
const base = (server.resolvedUrls?.local?.[0] || 'http://localhost:5291/').replace(/\/$/, '');

const browser = await chromium.launch();
const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`console: ${m.text()}`); });
await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });

const toFsUrl = (file) => `${base}/@fs/${resolve(file).replace(/\\/g, '/')}`;

async function verifyPdf(file) {
  return page.evaluate(async ({ url, maxPages }) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`fetch ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const pdfMod = await import('/src/services/pdf-intake.js');
    const decMod = await import('/src/services/scan-decoder.js');
    const pdf = await pdfMod.openPdf(bytes);
    const pages = [];
    try {
      const limit = Math.min(pdf.pageCount, maxPages);
      for (let p = 1; p <= limit; p += 1) {
        try {
          const img = await pdf.renderPage(p);
          const d = await decMod.decodeSheet(img);
          const q = d.result?.questions || [];
          pages.push({
            page: p,
            ok: d.ok === true,
            status: d.status || (d.ok ? 'decoded' : 'failed'),
            templateId: d.templateId || d.qr?.parsed?.templateId || null,
            roll: d.result?.rollNumber ?? null,
            testId: d.result?.testId ?? null,
            set: d.result?.setNumber ?? null,
            reviewCount: d.result?.reviewItems?.length ?? 0,
            attempted: q.filter((x) => x.selection && x.selection.length).length,
            ambiguous: q.filter((x) => x.state === 'review').length,
            reason: d.ok ? null : (d.outcome || d.qr?.reason || d.reviewItems?.[0]?.reason || 'decode-error'),
            picks: q.map((x) => `${x.questionId}:${(x.selection && x.selection[0]) || '-'}`).join(' '),
          });
        } catch (err) {
          pages.push({ page: p, ok: false, reason: `render/decode exception: ${err.message}` });
        }
      }
    } finally {
      await pdf.destroy();
    }
    return { pageCount: pdf.pageCount, pages };
  }, { url: toFsUrl(file), maxPages });
}

async function verifyImage(file) {
  return page.evaluate(async ({ url }) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`fetch ${res.status}`);
    const blob = await res.blob();
    const decMod = await import('/src/services/scan-decoder.js');
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    bitmap.close();
    const d = await decMod.decodeSheet(img);
    return {
      pageCount: 1,
      pages: [{
        page: 1,
        ok: d.ok === true,
        status: d.status || (d.ok ? 'decoded' : 'failed'),
        templateId: d.templateId || d.qr?.parsed?.templateId || null,
        roll: d.result?.rollNumber ?? null,
        testId: d.result?.testId ?? null,
        set: d.result?.setNumber ?? null,
        reviewCount: d.result?.reviewItems?.length ?? 0,
        attempted: (d.result?.questions || []).filter((x) => x.selection && x.selection.length).length,
        ambiguous: (d.result?.questions || []).filter((x) => x.state === 'review').length,
        reason: d.ok ? null : (d.outcome || d.qr?.reason || 'decode-error'),
      }],
    };
  }, { url: toFsUrl(file) });
}

let failures = 0;
let units = 0;
console.log('Quick Scan decoder — real-file verification');
console.log(`Input folder: ${inputDir}`);
console.log(`Files: ${files.length}`);
console.log('');

for (const file of files) {
  const name = file.replace(`${process.cwd()}\\`, '').replace(`${process.cwd()}/`, '');
  try {
    const ext = extname(file).toLowerCase();
    const result = ext === '.pdf' ? await verifyPdf(file) : await verifyImage(file);
    console.log(`${name} — ${result.pageCount} page(s)`);
    for (const p of result.pages) {
      units += 1;
      if (!p.ok) failures += 1;
      const head = `  page ${p.page}: ${p.ok ? 'OK ' : 'FAIL'} ${p.status}`;
      if (p.ok) {
        const parts = [
          `template=${p.templateId || '?'}`,
          `roll=${p.roll || '?'}`,
          `testId=${p.testId || '?'}`,
          `set=${p.set || '?'}`,
          `attempted=${p.attempted}`,
          `ambiguous=${p.ambiguous}`,
          `review=${p.reviewCount}`,
        ];
        console.log(`${head}  ${parts.join(' ')}`);
        if (showAnswers && p.picks) console.log(`    answers: ${p.picks}`);
      } else {
        console.log(`${head}  reason=${p.reason}`);
      }
    }
  } catch (err) {
    failures += 1;
    units += 1;
    console.log(`${name} — FAIL  ${err.message}`);
  }
  console.log('');
}

if (pageErrors.length > 0) {
  console.log('Browser page errors:');
  for (const e of pageErrors.slice(0, 10)) console.log(`  ${e}`);
}
console.log(`RESULT: ${units - failures}/${units} scan units decoded.`);

await browser.close();
await server.close();

if (pageErrors.length > 0) {
  console.error('REAL_SHEETS: FAIL (browser errors)');
  process.exit(1);
}
if (failures > 0) {
  console.error('REAL_SHEETS: FAIL');
  process.exit(1);
}
console.log('REAL_SHEETS: PASS');
