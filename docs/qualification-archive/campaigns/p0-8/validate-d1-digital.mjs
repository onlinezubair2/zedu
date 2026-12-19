// P0.8 D1 reproducible digital diagnostic (software-only; not physical evidence).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPIKE = path.dirname(HERE);
const REPO = 'D:/REA cloned apps/evalBee v2';
const require = createRequire(path.join(REPO, 'package.json'));
const { decode } = require('fast-png');
const pdfjs = await import('file:///D:/REA%20cloned%20apps/evalBee%20v2/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { detectMarkers } = await import('./aruco-bundle.js');

function hash(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase(); }
function load(file) {
  const p = decode(fs.readFileSync(file));
  const W = p.width, H = p.height, ch = p.channels;
  const sx = W / 210, sy = H / 297;
  const lum = (x, y) => {
    const ix = Math.min(W - 1, Math.max(0, Math.floor(x * sx)));
    const iy = Math.min(H - 1, Math.max(0, Math.floor(y * sy)));
    const i = (iy * W + ix) * ch;
    return 0.299 * p.data[i] + 0.587 * p.data[i + 1] + 0.114 * p.data[i + 2];
  };
  return { p, W, H, ch, sx, sy, lum };
}
function darkRatio(ctx, x0, x1, y0, y1) {
  let dark = 0, total = 0;
  for (let y = y0; y < y1; y += 0.05) for (let x = x0; x < x1; x += 0.05) { total++; if (ctx.lum(x, y) < 128) dark++; }
  return dark / total;
}
function cellGrid(ctx) {
  const rows = [];
  for (let r = 0; r < 7; r++) {
    const row = [];
    for (let c = 0; c < 7; c++) {
      const x0 = 18 + c * (12 / 7) + 0.12, x1 = 18 + (c + 1) * (12 / 7) - 0.12;
      const y0 = 267 + r * (12 / 7) + 0.12, y1 = 267 + (r + 1) * (12 / 7) - 0.12;
      const ratio = darkRatio(ctx, x0, x1, y0, y1);
      row.push({ c, dark: +ratio.toFixed(3), bit: ratio >= 0.5 ? 'B' : 'W' });
    }
    rows.push({ r, bits: row.map((x) => x.bit).join(''), cells: row });
  }
  return rows;
}
function textBBox(ctx, x0, x1, y0, y1) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, n = 0;
  for (let y = y0; y < y1; y += 0.05) for (let x = x0; x < x1; x += 0.05) {
    if (ctx.lum(x, y) < 100) { n++; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  }
  return n ? { minX: +minX.toFixed(2), maxX: +maxX.toFixed(2), minY: +minY.toFixed(2), maxY: +maxY.toFixed(2), n } : { n: 0 };
}
async function detect(ctx) {
  const { p, W, H, ch } = ctx; const rgba = new Uint8Array(W * H * 4);
  for (let i = 0, j = 0; i < W * H; i++, j += 4) { const s = i * ch; rgba[j] = p.data[s]; rgba[j+1] = p.data[s+1]; rgba[j+2] = p.data[s+2]; rgba[j+3] = 255; }
  const r = await detectMarkers({ data: rgba, width: W, height: H }, { dictionary: 'ARUCO' });
  return r.markers.map((m) => ({ id: m.id, hamming: Math.round(6 * (1 - m.confidence)), corners: m.corners }));
}
async function pdfFooter(file) {
  const data = new Uint8Array(fs.readFileSync(file));
  const doc = await pdfjs.getDocument({ data, disableWorker: true }).promise;
  const page = await doc.getPage(1); const tc = await page.getTextContent();
  const item = tc.items.find((i) => /Bubble sheet:/.test(i.str));
  return item ? { str: item.str, transform: item.transform, width: item.width, height: item.height } : null;
}

const gt = JSON.parse(fs.readFileSync(path.join(SPIKE, 'bubble-ground-truth.json'), 'utf8'));
const out = { generatedAt: new Date().toISOString(), files: {}, evidenceClass: 'synthetic_self_check', physical: false };
for (const name of ['bubble-sheet.png', 'marker-sheet.png', 'bubble-sheet-corrected.png']) {
  const file = path.join(SPIKE, name); const ctx = load(file);
  const rows = cellGrid(ctx);
  const bubbles = gt.bubbles.map((b) => {
    const ratio = darkRatio(ctx, b.centerMm.x - 1.2, b.centerMm.x + 1.2, b.centerMm.y - 1.2, b.centerMm.y + 1.2);
    return { label: b.label, expected: b.filled ? 'filled' : 'empty', dark: +ratio.toFixed(3), correct: (b.filled && ratio > 0.5) || (!b.filled && ratio < 0.1) };
  });
  let rulerFirst = null, rulerLast = null;
  for (let x = 50; x <= 160; x += 0.02) if (ctx.lum(x, 183) < 100) { if (rulerFirst === null) rulerFirst = x; rulerLast = x; }
  out.files[name] = {
    sha256: hash(file), size: { width: ctx.W, height: ctx.H }, dpi: +(ctx.W / (210 / 25.4)).toFixed(2),
    id3: rows, id3Bits: rows.map((r) => r.bits),
    footerTextBBox: textBBox(ctx, 31, 175, 270, 295),
    id3RightQuietDark: +darkRatio(ctx, 30, 34, 267, 279).toFixed(3),
    id3BottomQuietDark: +darkRatio(ctx, 18, 30, 279, 283).toFixed(3),
    id2QuietDark: +darkRatio(ctx, 176, 180, 267, 279).toFixed(3),
    ruler: { firstMm: rulerFirst, lastMm: rulerLast, lengthMm: +(rulerLast - rulerFirst).toFixed(2) },
    bubbles, bubblesCorrect: bubbles.filter((b) => b.correct).length, bubblesTotal: bubbles.length,
    detection: await detect(ctx),
  };
}
out.pdf = {
  original: await pdfFooter(path.join(SPIKE, 'bubble-sheet.pdf')),
  corrected: await pdfFooter(path.join(SPIKE, 'bubble-sheet-corrected.pdf')),
};
fs.writeFileSync(path.join(SPIKE, 'D1_DIGITAL_VALIDATION.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify({
  original: { id3Bits: out.files['bubble-sheet.png'].id3Bits, footer: out.files['bubble-sheet.png'].footerTextBBox, id3RightQuietDark: out.files['bubble-sheet.png'].id3RightQuietDark, id2QuietDark: out.files['bubble-sheet.png'].id2QuietDark, detection: out.files['bubble-sheet.png'].detection, bubbles: out.files['bubble-sheet.png'].bubblesCorrect + '/' + out.files['bubble-sheet.png'].bubblesTotal },
  corrected: { id3Bits: out.files['bubble-sheet-corrected.png'].id3Bits, footer: out.files['bubble-sheet-corrected.png'].footerTextBBox, id3RightQuietDark: out.files['bubble-sheet-corrected.png'].id3RightQuietDark, id2QuietDark: out.files['bubble-sheet-corrected.png'].id2QuietDark, detection: out.files['bubble-sheet-corrected.png'].detection, bubbles: out.files['bubble-sheet-corrected.png'].bubblesCorrect + '/' + out.files['bubble-sheet-corrected.png'].bubblesTotal },
  marker: { id3Bits: out.files['marker-sheet.png'].id3Bits, detection: out.files['marker-sheet.png'].detection },
  pdf: { originalFooterY: out.pdf.original?.transform?.[5], correctedFooterY: out.pdf.corrected?.transform?.[5] },
}, null, 2));
