// P0.8 throwaway experiment — printable sheet generator.
// This file lives OUTSIDE the repository and is not imported by the app.
//
// It uses the production geometry constants and js-aruco2's own Dictionary to
// produce:
//   - marker-sheet.html/.pdf/.png + marker-0..3.svg
//   - bubble-sheet.html/.pdf/.png
//   - geometry.json and bubble-ground-truth.json
//
// Rendering is done by Playwright Chromium (the repository's canvas native
// binding is not available in this environment).
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const REPO = 'D:/REA cloned apps/evalBee v2';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright');
const ar = require('js-aruco2').AR;

const geometry = await import(pathToFileURL(path.join(REPO, 'src/services/sheet-geometry.js')).href);

const DICT_NAME = 'ARUCO';
const DICT = new ar.Dictionary(DICT_NAME);
const MARKER_IDS = [0, 1, 2, 3];
const PAGE_MM = { width: geometry.A4_WIDTH_MM, height: geometry.A4_HEIGHT_MM };
const MARGIN = geometry.MARGIN_LEFT_MM;
const QUIET = geometry.QUIET_ZONE_MM;
const RESERVE = geometry.CORNER_RESERVE_MM;
const MARKER_SIZE = geometry.MARKER_SIZE_MM;
const HALF_RESERVE = RESERVE / 2;

// js-aruco2 generateSVG draws a 7x7 marker inside a 9x9 SVG (1 cell of white
// on every side). Scale the SVG so the 7x7 black marker is exactly 12 mm.
const SVG_MM = (MARKER_SIZE * 9) / 7;
const PITCH_MM = geometry.BUBBLE_CENTER_PX / geometry.PX_PER_MM;
const BUBBLE_RADIUS_MM = geometry.BUBBLE_DIAMETER_MM / 2;
const BUBBLE_FILLED = [0, 2, 4, 6, 8]; // A C E G I filled; B D F H J empty

const centers = {
  0: { x: MARGIN + QUIET + HALF_RESERVE, y: MARGIN + QUIET + HALF_RESERVE },
  1: { x: PAGE_MM.width - MARGIN - QUIET - HALF_RESERVE, y: MARGIN + QUIET + HALF_RESERVE },
  2: { x: PAGE_MM.width - MARGIN - QUIET - HALF_RESERVE, y: PAGE_MM.height - MARGIN - QUIET - HALF_RESERVE },
  3: { x: MARGIN + QUIET + HALF_RESERVE, y: PAGE_MM.height - MARGIN - QUIET - HALF_RESERVE },
};
const halfMarker = MARKER_SIZE / 2;
const markerCornersMm = Object.fromEntries(MARKER_IDS.map((id) => {
  const c = centers[id];
  return [id, [
    { x: c.x - halfMarker, y: c.y - halfMarker },
    { x: c.x + halfMarker, y: c.y - halfMarker },
    { x: c.x + halfMarker, y: c.y + halfMarker },
    { x: c.x - halfMarker, y: c.y + halfMarker },
  ]];
}));

const bubbleStartX = PAGE_MM.width / 2 - (9 * PITCH_MM) / 2;
const bubbleY = 150;
const bubbles = Array.from({ length: 10 }, (_, index) => ({
  index,
  label: String.fromCharCode(65 + index),
  centerMm: { x: bubbleStartX + index * PITCH_MM, y: bubbleY },
  radiusMm: BUBBLE_RADIUS_MM,
  filled: BUBBLE_FILLED.includes(index),
}));

const svgByMarker = Object.fromEntries(MARKER_IDS.map((id) => [id, DICT.generateSVG(id)]));

function markerHtml(id) {
  const c = centers[id];
  const left = c.x - SVG_MM / 2;
  const top = c.y - SVG_MM / 2;
  return `<div class="marker" style="left:${left}mm;top:${top}mm;width:${SVG_MM}mm;height:${SVG_MM}mm">${svgByMarker[id]}</div>`;
}

function rulerHtml(yMm) {
  const x0 = 55;
  const x1 = 155;
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const x = i * 10;
    const length = i % 5 === 0 ? 3 : 1.5;
    return `<line x1="${x}" y1="5" x2="${x}" y2="${5 - length}" />`;
  }).join('');
  return `<div class="ruler" style="left:${x0}mm;top:${yMm}mm;width:100mm">
    <svg viewBox="0 0 100 8" preserveAspectRatio="none" style="width:100%;height:8mm">
      <line x1="0" y1="5" x2="100" y2="5" />
      ${ticks}
    </svg>
    <span>${x1 - x0} mm — print at 100% (no scaling). If this line is not 100 mm, the print is scaled and invalid.</span>
  </div>`;
}

function pageHtml(title, extraBody) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page { size: 210mm 297mm; margin: 0; }
  html, body { margin: 0; padding: 0; width: 210mm; height: 297mm; background: #fff; color: #000; }
  body { font-family: Arial, Helvetica, sans-serif; position: relative; overflow: hidden; }
  .marker { position: absolute; }
  .marker svg { width: 100%; height: 100%; display: block; }
  .title { position: absolute; left: 20mm; top: 12mm; font-size: 4mm; font-weight: 700; }
  .note { position: absolute; left: 20mm; top: 44mm; width: 170mm; font-size: 3mm; }
  .label { position: absolute; font-size: 3.2mm; font-weight: 700; text-align: center; width: 20mm; margin-left: -10mm; }
  .ruler { position: absolute; font-size: 2.8mm; }
  .ruler svg { display: block; width: 100%; height: 8mm; }
  .ruler line { stroke: #000; stroke-width: 0.25; }
  .ruler span { display: block; margin-top: 0.5mm; }
  .bubble { position: absolute; width: ${BUBBLE_RADIUS_MM * 2}mm; height: ${BUBBLE_RADIUS_MM * 2}mm; border: 0.25mm solid #000; border-radius: 50%; box-sizing: border-box; }
  .bubble.filled { background: #000; }
  .bubble-label { position: absolute; font-size: 3mm; text-align: center; width: 8mm; margin-left: -4mm; }
  .legend { position: absolute; left: 20mm; bottom: 18mm; font-size: 3mm; }
</style></head><body>
<div class="title">${title}</div>
<div class="note">Throwaway P0.8 experiment. Dictionary ${DICT_NAME}. Marker: ${MARKER_SIZE} mm square in a ${RESERVE} mm reserve, ${QUIET} mm quiet zone. Do not reuse as a production sheet.</div>
${MARKER_IDS.map(markerHtml).join('')}
${rulerHtml(178)}
${extraBody}
</body></html>`;
}

const markerLabels = MARKER_IDS.map((id) => {
  const c = centers[id];
  return `<div class="label" style="left:${c.x}mm;top:${c.y + SVG_MM / 2 + 1}mm">ID ${id}</div>`;
}).join('');

const markerHtmlDoc = pageHtml('P0.8 marker sheet — ARUCO 0-3', markerLabels);

const bubbleHtmlItems = bubbles.map((b) => {
  const left = b.centerMm.x - b.radiusMm;
  const top = b.centerMm.y - b.radiusMm;
  const label = `<div class="bubble-label" style="left:${b.centerMm.x}mm;top:${b.centerMm.y - 9}mm">${b.label}</div>`;
  return `<div class="bubble${b.filled ? ' filled' : ''}" style="left:${left}mm;top:${top}mm"></div>${label}`;
}).join('');

const bubbleHtmlDoc = pageHtml('P0.8 bubble sheet — ten bubbles', `
  <div class="legend">Bubble sheet: Q1, options A-J, five filled (A C E G I) and five empty (B D F H J). Ground truth: bubble-ground-truth.json.</div>
  <div class="label" style="left:${bubbleStartX - 10}mm;top:${bubbleY - 1.5}mm;width:8mm">Q1</div>
  ${bubbleHtmlItems}
`);

fs.writeFileSync(path.join(HERE, 'marker-sheet.html'), markerHtmlDoc);
fs.writeFileSync(path.join(HERE, 'bubble-sheet.html'), bubbleHtmlDoc);
for (const id of MARKER_IDS) {
  fs.writeFileSync(path.join(HERE, `marker-${id}.svg`), svgByMarker[id]);
}

const geometryJson = {
  dictionary: DICT_NAME,
  markerIds: MARKER_IDS,
  markerSizeMm: MARKER_SIZE,
  reserveMm: RESERVE,
  quietZoneMm: QUIET,
  markerSvgDisplayMm: Number(SVG_MM.toFixed(6)),
  pageMm: PAGE_MM,
  markerCentersMm: centers,
  markerCornersMm,
  markerCenterDistanceMm: {
    horizontal: centers[1].x - centers[0].x,
    vertical: centers[3].y - centers[0].y,
  },
  bubblePitchMm: Number(PITCH_MM.toFixed(6)),
  bubbleRadiusMm: BUBBLE_RADIUS_MM,
  bubbles,
  renderDpi: geometry.DPI,
};
fs.writeFileSync(path.join(HERE, 'geometry.json'), `${JSON.stringify(geometryJson, null, 2)}\n`);
fs.writeFileSync(path.join(HERE, 'bubble-ground-truth.json'), `${JSON.stringify({
  question: 'Q1',
  options: bubbles.map((b) => b.label),
  bubbles,
}, null, 2)}\n`);

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 794, height: 1123 },
    deviceScaleFactor: 300 / 96,
  });
  const page = await context.newPage();
  for (const [name, html] of [['marker-sheet', markerHtmlDoc], ['bubble-sheet', bubbleHtmlDoc]]) {
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({
      path: path.join(HERE, `${name}.pdf`),
      width: '210mm',
      height: '297mm',
      printBackground: true,
      preferCSSPageSize: true,
    });
    await page.screenshot({
      path: path.join(HERE, `${name}.png`),
      clip: { x: 0, y: 0, width: 794, height: 1123 },
    });
    console.log(`rendered ${name}.pdf and ${name}.png`);
  }
} finally {
  await browser.close();
}

console.log(`Dictionary ${DICT_NAME}: markSize=${DICT.markSize}, codes=${DICT.codeList.length}`);
console.log(`Marker SVG display size: ${SVG_MM.toFixed(6)} mm (7x7 marker = ${MARKER_SIZE} mm)`);
console.log(`Bubble pitch: ${PITCH_MM.toFixed(6)} mm; radius ${BUBBLE_RADIUS_MM} mm; filled ${BUBBLE_FILLED.join(',')}`);
console.log(`Wrote outputs to ${HERE}`);

