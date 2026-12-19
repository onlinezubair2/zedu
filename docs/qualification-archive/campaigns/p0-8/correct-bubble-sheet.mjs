// P0.8 D1 minimal correction: move the bubble-sheet footer legend below the
// bottom marker reserve. Reads the generated HTML, verifies the original hash,
// writes corrected HTML/PDF/PNG with distinct names. Original files untouched.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = 'D:/REA cloned apps/evalBee v2';
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright');
const ORIGINAL_HTML = path.join(HERE, 'bubble-sheet.html');
const ORIGINAL_HASH = '7F79C965AA83BF289CB1C1B38361018F07A94A9F086DEFC3B0A2E10E09638B90';
const html = fs.readFileSync(ORIGINAL_HTML, 'utf8');
const actual = crypto.createHash('sha256').update(fs.readFileSync(ORIGINAL_HTML)).digest('hex').toUpperCase();
if (actual !== ORIGINAL_HASH) throw new Error(`Original bubble-sheet.html hash mismatch: ${actual}`);
const from = '.legend { position: absolute; left: 20mm; bottom: 18mm; font-size: 3mm; }';
const to = '.legend { position: absolute; left: 20mm; bottom: 8mm; font-size: 3mm; }';
if (!html.includes(from)) throw new Error('Expected legend CSS not found; refusing to patch.');
const corrected = html.replace(from, to);
const correctedHtml = path.join(HERE, 'bubble-sheet-corrected.html');
fs.writeFileSync(correctedHtml, corrected);

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 300 / 96 });
  const page = await context.newPage();
  await page.setContent(corrected, { waitUntil: 'load' });
  await page.pdf({
    path: path.join(HERE, 'bubble-sheet-corrected.pdf'),
    width: '210mm',
    height: '297mm',
    printBackground: true,
    preferCSSPageSize: true,
  });
  await page.screenshot({
    path: path.join(HERE, 'bubble-sheet-corrected.png'),
    clip: { x: 0, y: 0, width: 794, height: 1123 },
  });
} finally {
  await browser.close();
}
for (const name of ['bubble-sheet-corrected.html', 'bubble-sheet-corrected.pdf', 'bubble-sheet-corrected.png']) {
  const file = path.join(HERE, name);
  console.log(`${name} ${crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase()} ${fs.statSync(file).size}`);
}
