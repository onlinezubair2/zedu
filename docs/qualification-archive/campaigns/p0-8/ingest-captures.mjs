// P0.8 owner-side ingest: hash and dimension the original captures and fill
// capture-manifest.json for analysis. No image alteration.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPIKE = path.dirname(HERE);
const LOG = path.join(SPIKE, 'capture-log.csv');
const MANIFEST = path.join(SPIKE, 'capture-manifest.json');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch !== '\r') field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function csvEscape(value) {
  const text = value === undefined || value === null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.toString('ascii', 1, 4) !== 'PNG') return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function jpegSize(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) { offset += 1; continue; }
    const marker = buffer[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9) continue;
    if (offset + 2 > buffer.length) break;
    const length = buffer.readUInt16BE(offset);
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return { height: buffer.readUInt16BE(offset + 3), width: buffer.readUInt16BE(offset + 5) };
    }
    offset += length;
  }
  return null;
}

function imageSize(buffer, file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.png') return pngSize(buffer);
  if (ext === '.jpg' || ext === '.jpeg') return jpegSize(buffer);
  return null;
}

const rows = parseCsv(fs.readFileSync(LOG, 'utf8'));
const header = rows.shift();
const index = Object.fromEntries(header.map((name, i) => [name, i]));
const captures = [];

for (const row of rows) {
  if (!row.length || !row[index.captureId]) continue;
  const file = row[index.imageFilename];
  const abs = path.join(SPIKE, file);
  if (!file || !fs.existsSync(abs)) {
    row[index.status] = 'MISSING';
    continue;
  }
  const buffer = fs.readFileSync(abs);
  const size = imageSize(buffer, file);
  if (!size) {
    row[index.status] = 'UNSUPPORTED_FORMAT';
    row[index.notes] = `${row[index.notes] || ''} Convert HEIC/other to JPEG or PNG without resizing.`.trim();
    continue;
  }
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const capturedAt = row[index.capturedAt] || fs.statSync(abs).mtime.toISOString();
  row[index.imageWidth] = String(size.width);
  row[index.imageHeight] = String(size.height);
  row[index.sha256] = sha256;
  row[index.capturedAt] = capturedAt;
  row[index.status] = 'READY';
  captures.push({
    captureId: row[index.captureId],
    evidenceClass: 'physical_validation',
    sheet: 'bubble',
    phone: row[index.phone],
    device: row[index.phone],
    browser: row[index.browser],
    lighting: row[index.lighting],
    printer: row[index.printer],
    paper: row[index.paper],
    capturePath: row[index.capturePath] || 'unknown',
    file,
    width: size.width,
    height: size.height,
    sha256,
    capturedAt,
  });
}

fs.writeFileSync(LOG, [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\r\n') + '\r\n');
const existing = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
const manifest = {
  ...existing,
  schema: 'zedu-p0-8-capture-manifest/v1',
  note: existing.note,
  captures,
  syntheticSelfCheck: existing.syntheticSelfCheck || [],
};
fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Ingested ${captures.length}/${rows.length} planned captures.`);
console.log('Run: node analysis/analyze-captures.mjs');
