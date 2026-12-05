// Render the four ADM templates to PNG previews via headless Chromium (spec
// §20.3). Uses the Vite dev server so the renderer's bare imports (qrcode-
// generator) resolve. Not part of the test gate.
// Usage: node scripts/preview-adm-templates.mjs [outDir]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = process.argv[2] || path.join(root, 'tmp-adm');
fs.mkdirSync(outDir, { recursive: true });

const PORT = 8796;
const vite = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'], {
  cwd: root,
  stdio: 'ignore',
});

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Vite dev server did not start at ${url}`);
}

const html = `<!doctype html><html><body></body></html>`;

let browser;
try {
  await waitForServer(`http://localhost:${PORT}/`);
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Navigate to the app origin so relative module imports resolve through Vite.
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  const results = await page.evaluate(async () => {
    const admSheet = (await import('/src/services/adm-sheet.js')).default;
    const admRenderer = (await import('/src/services/adm-renderer.js')).default;
    const out = {};
    for (const id of admSheet.getAdmTemplateIds()) {
      const geo = admSheet.buildAdmGeometry(id);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      admRenderer.renderAdmSheet(ctx, geo, { instituteName: 'Zedu Institute', title: 'OMR ANSWER SHEET' });
      out[id] = canvas.toDataURL('image/png');
    }
    return out;
  });
  for (const [id, dataUrl] of Object.entries(results)) {
    const base64 = dataUrl.split(',')[1];
    const file = path.join(outDir, `${id}.png`);
    fs.writeFileSync(file, Buffer.from(base64, 'base64'));
    console.log(`wrote ${file}`);
  }
  if (errors.length) console.error('page errors:', errors);
} finally {
  if (browser) await browser.close();
  vite.kill();
}
