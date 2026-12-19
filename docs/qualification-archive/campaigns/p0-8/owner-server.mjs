// P0.8 owner workflow server (throwaway, outside the repository).
// Double-clicked via START-P0-8.cmd. Bound to 127.0.0.1 only; no external upload.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPIKE = HERE;
const ORIGINALS = path.join(SPIKE, 'originals');
const PORT = 8840;
const MAX_UPLOAD = 50 * 1024 * 1024;
const STATE_PATH = path.join(SPIKE, 'owner-state.json');
const LOG_PATH = path.join(SPIKE, 'capture-log.csv');
const MANIFEST_PATH = path.join(SPIKE, 'capture-manifest.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.csv': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.svg': 'image/svg+xml',
};

let analyzing = false;
const TEST_MODE = process.env.P0_8_TEST_MODE === '1';

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function defaultState() {
  return {
    noSecondSetup: false,
    provenanceConfirmed: false,
    checklist: { printed1: false, ruler1: false, printed2: false, ruler2: false },
    devices: {
      phone1: { model: '', os: '', browser: 'iOS Safari', capturePath: 'unknown' },
      phone2: { model: '', os: '', browser: 'Android Chrome', capturePath: 'unknown' },
    },
    printers: {
      printer1: { model: '', paper: '' },
      printer2: { model: '', paper: '' },
    },
  };
}

function readState() {
  const base = defaultState();
  const saved = readJson(STATE_PATH, {});
  return {
    ...base,
    ...saved,
    checklist: { ...base.checklist, ...(saved.checklist || {}) },
    devices: {
      phone1: { ...base.devices.phone1, ...(saved.devices?.phone1 || {}) },
      phone2: { ...base.devices.phone2, ...(saved.devices?.phone2 || {}) },
    },
    printers: {
      printer1: { ...base.printers.printer1, ...(saved.printers?.printer1 || {}) },
      printer2: { ...base.printers.printer2, ...(saved.printers?.printer2 || {}) },
    },
  };
}

function saveState(state) {
  fs.writeFileSync(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`);
}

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

function readLog() {
  const rows = parseCsv(fs.readFileSync(LOG_PATH, 'utf8'));
  const header = rows.shift();
  return {
    header,
    rows: rows.filter((row) => row.length && row[0]).map((row) => {
      const record = {};
      header.forEach((name, i) => { record[name] = row[i] ?? ''; });
      record._raw = row;
      return record;
    }),
  };
}

function writeLog(header, records) {
  const lines = [header.join(',')];
  for (const record of records) {
    lines.push(header.map((name) => csvEscape(record[name])).join(','));
  }
  fs.writeFileSync(LOG_PATH, `${lines.join('\r\n')}\r\n`);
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

function imageInfo(file) {
  const buffer = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  const size = ext === '.png' ? pngSize(buffer) : ((ext === '.jpg' || ext === '.jpeg') ? jpegSize(buffer) : null);
  if (!size) return null;
  return {
    size,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
    bytes: buffer.length,
  };
}

function requiredRows(state) {
  const { rows } = readLog();
  return rows.filter((row) => !(state.noSecondSetup && /printer2/i.test(row.printer)));
}

function scanState() {
  const state = readState();
  const required = requiredRows(state);
  const files = fs.readdirSync(ORIGINALS, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(jpe?g|png)$/i.test(entry.name))
    .map((entry) => entry.name);
  const byBase = new Map(files.map((file) => [path.parse(file).name.toLowerCase(), file]));
  const slots = required.map((row) => {
    const expected = path.basename(row.imageFilename);
    const actual = byBase.get(path.parse(expected).name.toLowerCase()) || null;
    const info = actual ? imageInfo(path.join(ORIGINALS, actual)) : null;
    return {
      ...row,
      expectedFile: expected,
      actualFile: actual,
      present: Boolean(actual),
      valid: Boolean(info),
      width: info?.size.width ?? null,
      height: info?.size.height ?? null,
      sha256: info?.sha256 ?? null,
      error: actual && !info ? 'Unsupported or unreadable image; export JPEG/PNG without resizing.' : null,
    };
  });
  const expectedBases = new Set(slots.map((slot) => path.parse(slot.expectedFile).name.toLowerCase()));
  const unmatched = files
    .filter((file) => !expectedBases.has(path.parse(file).name.toLowerCase()))
    .map((file) => ({ file, info: imageInfo(path.join(ORIGINALS, file)) }));
  const invalid = slots.filter((slot) => slot.error).map((slot) => ({ captureId: slot.captureId, error: slot.error }));
  const hashes = new Map();
  const duplicates = [];
  for (const slot of slots.filter((item) => item.sha256)) {
    if (hashes.has(slot.sha256)) duplicates.push({ captureId: slot.captureId, also: hashes.get(slot.sha256), sha256: slot.sha256 });
    else hashes.set(slot.sha256, slot.captureId);
  }
  const missing = slots.filter((slot) => !slot.present).map((slot) => slot.captureId);
  const imported = slots.filter((slot) => slot.present && slot.valid);
  return {
    state,
    required: required.map((row) => row.captureId),
    slots,
    missing,
    unmatched,
    invalid,
    duplicates,
    importedCount: imported.length,
    totalRequired: slots.length,
    canAnalyze: imported.length > 0 && duplicates.length === 0 && invalid.length === 0 && state.provenanceConfirmed === true,
    testMode: TEST_MODE,
    c1DenominatorNote: state.noSecondSetup
      ? 'Second printer/paper setup marked unavailable: 6 captures per phone. C1 (11 of 12) cannot pass; results will be INCOMPLETE.'
      : 'Full dataset: 12 captures per phone (2 setups × 2 lighting × 3).',
  };
}

function syncManifest(state) {
  const scan = scanState();
  const prior = readJson(MANIFEST_PATH, {});
  const captures = scan.slots.filter((slot) => slot.present && slot.valid).map((slot) => {
    const phone = /^P1/i.test(slot.captureId) ? state.devices.phone1 : state.devices.phone2;
    const printer = /PRN2/i.test(slot.captureId) ? state.printers.printer2 : state.printers.printer1;
    return {
      captureId: slot.captureId,
      evidenceClass: TEST_MODE ? 'synthetic_test' : 'physical_validation',
      sheet: 'bubble',
      phone: /^P1/i.test(slot.captureId) ? 'phone1' : 'phone2',
      device: /^P1/i.test(slot.captureId) ? 'phone1' : 'phone2',
      deviceModel: phone.model || 'unknown',
      osVersion: phone.os || 'unknown',
      browser: phone.browser,
      browserVersion: phone.browserVersion || 'unknown',
      lighting: slot.lighting,
      printer: slot.printer,
      printerModel: printer.model || 'unknown',
      paper: printer.paper || slot.paper || 'unknown',
      capturePath: phone.capturePath || 'unknown',
      file: `originals/${slot.actualFile}`,
      width: slot.width,
      height: slot.height,
      sha256: slot.sha256,
      capturedAt: slot.capturedAt || 'unknown',
    };
  });
  const manifest = {
    ...prior,
    schema: 'zedu-p0-8-capture-manifest/v1',
    note: prior.note,
    captures,
    syntheticSelfCheck: prior.syntheticSelfCheck || [],
  };
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  const { header, rows } = readLog();
  for (const row of rows) {
    const slot = scan.slots.find((item) => item.captureId === row.captureId);
    if (!slot) {
      row.status = state.noSecondSetup && /printer2/i.test(row.printer) ? 'NOT_APPLICABLE' : row.status;
      continue;
    }
    if (slot.present && slot.valid) {
      row.status = 'READY';
      row.imageWidth = String(slot.width);
      row.imageHeight = String(slot.height);
      row.sha256 = slot.sha256;
      row.capturedAt = slot.capturedAt || row.capturedAt || '';
    } else if (slot.present) {
      row.status = 'INVALID';
    } else {
      row.status = state.noSecondSetup && /printer2/i.test(row.printer) ? 'NOT_APPLICABLE' : 'MISSING';
    }
  }
  writeLog(header, rows);
  return { manifest, scan };
}

function readBody(req, max = MAX_UPLOAD) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > max) { reject(new Error('Upload is larger than 50 MB.')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function safeStatic(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const relative = decoded === '/' ? 'owner/index.html' : decoded.replace(/^\/+/, '');
  const target = path.resolve(SPIKE, relative);
  if (!target.startsWith(path.resolve(SPIKE))) return null;
  return target;
}

function sendFile(res, file) {
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}

function runAnalysis() {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(SPIKE, 'analysis', 'analyze-captures.mjs')], {
      cwd: SPIKE,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    const timer = setTimeout(() => { child.kill(); }, 10 * 60 * 1000);
    child.stdout.on('data', (chunk) => { out += chunk.toString(); });
    child.stderr.on('data', (chunk) => { err += chunk.toString(); });
    child.on('close', (code) => {
      clearTimeout(timer);
      const results = readJson(path.join(SPIKE, 'results.json'), null);
      const mdPath = path.join(SPIKE, 'results.md');
      const md = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf8') : '';
      resolve({ code, out, err, results, md });
    });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname === '/api/state' && req.method === 'GET') {
      json(res, 200, scanState());
      return;
    }
    if (url.pathname === '/api/config' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req, 1024 * 1024)).toString('utf8') || '{}');
      const state = readState();
      if (typeof body.noSecondSetup === 'boolean') state.noSecondSetup = body.noSecondSetup;
      if (typeof body.provenanceConfirmed === 'boolean') state.provenanceConfirmed = body.provenanceConfirmed;
      if (body.checklist && typeof body.checklist === 'object') state.checklist = { ...state.checklist, ...body.checklist };
      if (body.devices && typeof body.devices === 'object') {
        state.devices.phone1 = { ...state.devices.phone1, ...(body.devices.phone1 || {}) };
        state.devices.phone2 = { ...state.devices.phone2, ...(body.devices.phone2 || {}) };
      }
      if (body.printers && typeof body.printers === 'object') {
        state.printers.printer1 = { ...state.printers.printer1, ...(body.printers.printer1 || {}) };
        state.printers.printer2 = { ...state.printers.printer2, ...(body.printers.printer2 || {}) };
      }
      saveState(state);
      json(res, 200, scanState());
      return;
    }
    if (url.pathname === '/api/upload' && req.method === 'POST') {
      const name = path.basename(url.searchParams.get('name') || '');
      if (!/^[A-Za-z0-9._ -]+\.(jpe?g|png)$/i.test(name)) {
        json(res, 400, { ok: false, error: 'Only .jpg, .jpeg or .png files are accepted. Export HEIC to JPEG/PNG without resizing.' });
        return;
      }
      const bytes = await readBody(req);
      const target = path.join(ORIGINALS, name);
      if (fs.existsSync(target)) {
        const existing = imageInfo(target);
        const incoming = crypto.createHash('sha256').update(bytes).digest('hex');
        if (existing && existing.sha256 === incoming) {
          json(res, 200, { ok: true, duplicate: true, file: name });
        } else {
          json(res, 409, { ok: false, error: `A different file named ${name} already exists. Rename the new file or use the assignment list.` });
        }
        return;
      }
      fs.writeFileSync(target, bytes, { flag: 'wx' });
      const info = imageInfo(target);
      if (!info) {
        fs.rmSync(target, { force: true });
        json(res, 400, { ok: false, error: 'The image could not be decoded. Export a full-resolution JPEG or PNG without resizing.' });
        return;
      }
      json(res, 200, { ok: true, file: name, width: info.size.width, height: info.size.height, sha256: info.sha256 });
      return;
    }
    if (url.pathname === '/api/assign' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req, 1024 * 1024)).toString('utf8') || '{}');
      const state = readState();
      const slots = requiredRows(state);
      const slot = slots.find((row) => row.captureId === body.captureId);
      if (!slot) { json(res, 400, { ok: false, error: 'Unknown or not-required capture slot.' }); return; }
      const source = path.join(ORIGINALS, path.basename(body.file || ''));
      const targetName = `${body.captureId}${path.extname(source).toLowerCase()}`;
      const target = path.join(ORIGINALS, targetName);
      if (!fs.existsSync(source)) { json(res, 400, { ok: false, error: 'The selected uploaded file no longer exists.' }); return; }
      const alreadyPresent = scanState().slots.find((item) => item.captureId === body.captureId)?.present === true;
      if (alreadyPresent || fs.existsSync(target)) { json(res, 409, { ok: false, error: 'That capture slot already has a file.' }); return; }
      fs.renameSync(source, target);
      json(res, 200, { ok: true, state: scanState() });
      return;
    }
    if (url.pathname === '/api/analyze' && req.method === 'POST') {
      if (analyzing) { json(res, 409, { ok: false, error: 'Analysis is already running.' }); return; }
      const scan = scanState();
      if (!scan.canAnalyze) {
        json(res, 400, { ok: false, error: 'Cannot analyse yet. Import at least one valid capture and fix duplicates/invalid files.', state: scan });
        return;
      }
      analyzing = true;
      try {
        syncManifest(readState());
        const result = await runAnalysis();
        analyzing = false;
        json(res, 200, { ok: result.code === 0, ...result });
      } catch (error) {
        analyzing = false;
        json(res, 500, { ok: false, error: String(error.message || error) });
      }
      return;
    }
    if (url.pathname === '/api/results' && req.method === 'GET') {
      json(res, 200, {
        results: readJson(path.join(SPIKE, 'results.json'), null),
        markdown: fs.existsSync(path.join(SPIKE, 'results.md')) ? fs.readFileSync(path.join(SPIKE, 'results.md'), 'utf8') : '',
      });
      return;
    }
    if (req.method === 'GET') {
      const file = safeStatic(url.pathname);
      if (file) { sendFile(res, file); return; }
    }
    res.writeHead(404); res.end('Not found');
  } catch (error) {
    json(res, 500, { ok: false, error: String(error && error.message ? error.message : error) });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('P0.8 owner workflow is running.');
  console.log(`Open: http://127.0.0.1:${PORT}/`);
  console.log('Keep this window open. Close it to stop the workflow.');
  if (process.env.P0_8_NO_OPEN !== '1') {
    const opener = spawn('cmd', ['/c', 'start', '', `http://127.0.0.1:${PORT}/`], { detached: true, stdio: 'ignore', windowsHide: true });
    opener.unref();
  }
});


