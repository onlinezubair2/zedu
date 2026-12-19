// P0.8 Stage 1 bubble-only owner workflow.
// Writes only inside stage-1-bubble-only. The original p0-8 evidence is never
// read as stage evidence; only the original browser analysis bundle is served
// read-only for marker-assisted bubble localization.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAGE = process.env.P0_8_STAGE_DIR ? path.resolve(process.env.P0_8_STAGE_DIR) : HERE;
const STAGE_ID = process.env.P0_8_STAGE_ID || path.basename(STAGE);
const ORIGINALS = path.join(STAGE, 'originals');
const PRINT = path.join(STAGE, 'print');
const OWNER = path.join(HERE, 'owner');
const ANALYSIS = path.join(HERE, 'analysis');
const ORIGINAL_SPIKE = path.resolve(STAGE, '..', '..', 'p0-8');
const SHARED_ANALYSIS = path.join(ORIGINAL_SPIKE, 'analysis');
const LOG_PATH = path.join(STAGE, 'capture-log.csv');
const MANIFEST_PATH = path.join(STAGE, 'capture-manifest.json');
const GROUND_TRUTH_PATH = path.join(STAGE, 'ground-truth.json');
const RESULTS_PATH = path.join(STAGE, 'results.json');
const RESULTS_MD_PATH = path.join(STAGE, 'results.md');
const PORT = Number(process.env.P0_8_PORT || 8841);
const TEST_MODE = process.env.P0_8_TEST_MODE === '1';
const execFileAsync = promisify(execFile);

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
};

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function writeJson(file, value) {
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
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

function readGroundTruth() {
  return readJson(GROUND_TRUTH_PATH, {
    stage: STAGE_ID,
    ownerConfirmed: false,
    confirmationRequired: true,
    bubbles: [],
  });
}

function scanState() {
  const { rows } = readLog();
  const groundTruth = readGroundTruth();
  const files = fs.readdirSync(ORIGINALS, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(jpe?g|png)$/i.test(entry.name))
    .map((entry) => entry.name);
  const byBase = new Map(files.map((file) => [path.parse(file).name.toLowerCase(), file]));
  const slots = rows.map((row) => {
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
  for (const item of unmatched) {
    if (!item.info) continue;
    if (hashes.has(item.info.sha256)) duplicates.push({ captureId: item.file, also: hashes.get(item.info.sha256), sha256: item.info.sha256 });
    else hashes.set(item.info.sha256, item.file);
  }
  const missing = slots.filter((slot) => !slot.present).map((slot) => slot.captureId);
  const imported = slots.filter((slot) => slot.present && slot.valid);
  return {
    stage: STAGE_ID,
    groundTruth,
    slots,
    missing,
    unmatched,
    invalid,
    duplicates,
    importedCount: imported.length,
    totalRequired: slots.length,
    canEvaluate: imported.length === slots.length
      && slots.length > 0
      && duplicates.length === 0
      && invalid.length === 0
      && groundTruth.ownerConfirmed === true,
    testMode: TEST_MODE,
  };
}

function syncManifest() {
  const scan = scanState();
  const captures = scan.slots.filter((slot) => slot.present && slot.valid).map((slot) => ({
    captureId: slot.captureId,
    stage: STAGE_ID,
    evidenceClass: TEST_MODE ? 'synthetic_test' : 'physical_validation',
    sheet: 'bubble',
    phone: slot.phone || 'phone1',
    device: TEST_MODE ? 'test-fixture' : (slot.phone || 'phone1'),
    deviceModel: TEST_MODE ? 'synthetic-test-render' : 'Google Pixel 8 Pro',
    osVersion: TEST_MODE ? 'n/a' : 'Android (exact version not independently verified)',
    browser: TEST_MODE ? 'chromium' : 'unknown',
    browserVersion: TEST_MODE ? 'test' : 'unknown',
    lighting: slot.lighting || 'ordinary-room',
    printer: slot.printer || 'printer1',
    paper: slot.paper || 'paper1',
    capturePath: slot.capturePath || 'unknown',
    file: `originals/${slot.actualFile}`,
    width: slot.width,
    height: slot.height,
    sha256: slot.sha256,
    capturedAt: slot.capturedAt || 'unknown',
  }));
  const manifest = {
    schema: 'zedu-p0-8-stage-1-manifest/v1',
    stage: STAGE_ID,
    note: 'Stage 1 bubble-only. Markers are used only for alignment; marker detection is not a Stage 1 acceptance criterion.',
    testMode: TEST_MODE,
    groundTruth: readGroundTruth(),
    captures,
  };
  writeJson(MANIFEST_PATH, manifest);
  return manifest;
}

function safeJoin(root, requested) {
  const target = path.resolve(root, requested);
  const relative = path.relative(root, target);
  if (relative === '') return target;
  if (path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`)) return null;
  return target;
}

function serveFile(res, file) {
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(`${JSON.stringify(value, null, 2)}\n`);
}

function readBody(req, max = 50 * 1024 * 1024) {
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

async function runEvaluation() {
  syncManifest();
  const result = await execFileAsync(process.execPath, [path.join(ANALYSIS, 'analyze-stage-1.mjs')], {
    cwd: STAGE,
    env: { ...process.env, P0_8_STAGE_DIR: STAGE, P0_8_STAGE_ID: STAGE_ID, P0_8_TEST_MODE: TEST_MODE ? '1' : '0' },
    maxBuffer: 20 * 1024 * 1024,
    windowsHide: true,
  });
  const results = readJson(RESULTS_PATH, null);
  const md = fs.existsSync(RESULTS_MD_PATH) ? fs.readFileSync(RESULTS_MD_PATH, 'utf8') : '';
  return { ok: true, results, md, stdout: result.stdout, stderr: result.stderr };
}

function clearPhysicalTest() {
  const { header, rows } = readLog();
  const scan = scanState();
  const expectedBases = new Set(rows.map((row) => path.parse(path.basename(row.imageFilename)).name.toLowerCase()));
  const unmatchedNames = new Set(scan.unmatched.map((item) => item.file));
  const cleared = [];
  const preserved = [];
  for (const name of fs.readdirSync(ORIGINALS)) {
    const p = path.join(ORIGINALS, name);
    const stat = fs.statSync(p);
    if (!stat.isFile()) {
      preserved.push(`originals/${name} (directory preserved)`);
      continue;
    }
    const base = path.parse(name).name.toLowerCase();
    const isImage = /\.(jpe?g|png)$/i.test(name);
    if (isImage && (expectedBases.has(base) || unmatchedNames.has(name))) {
      fs.rmSync(p, { force: true });
      cleared.push(`originals/${name}`);
    } else {
      preserved.push(`originals/${name} (not owned by the physical test)`);
    }
  }
  for (const name of ['capture-manifest.json', 'results.json', 'results.md', 'measurements.csv']) {
    const p = path.join(STAGE, name);
    if (fs.existsSync(p)) {
      fs.rmSync(p, { force: true });
      cleared.push(name);
    }
  }
  writeLog(header, rows.map((row) => ({
    ...row,
    imageWidth: '',
    imageHeight: '',
    sha256: '',
    capturedAt: '',
    status: 'MISSING',
  })));
  const groundTruth = readGroundTruth();
  groundTruth.ownerConfirmed = false;
  groundTruth.confirmedAt = null;
  writeJson(GROUND_TRUTH_PATH, groundTruth);
  return {
    ok: true,
    cleared,
    preserved,
    message: 'Physical test cleared. Ready for three new images.',
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname === '/api/state' && req.method === 'GET') {
      json(res, 200, scanState());
      return;
    }
    if (url.pathname === '/api/clear-test' && req.method === 'POST') {
      json(res, 200, clearPhysicalTest());
      return;
    }
    if (url.pathname === '/api/ground-truth' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req, 1024 * 1024)).toString('utf8') || '{}');
      const current = readGroundTruth();
      const incoming = body.bubbles && typeof body.bubbles === 'object' ? body.bubbles : null;
      if (incoming) {
        const labels = current.bubbles.map((bubble) => bubble.label);
        const next = labels.map((label) => {
          const value = String(incoming[label] || '').toLowerCase();
          if (!['filled', 'empty'].includes(value)) throw new Error(`Invalid ground-truth state for ${label}.`);
          return { label, expected: value };
        });
        const changed = JSON.stringify(next) !== JSON.stringify(current.bubbles);
        current.bubbles = next;
        if (changed) {
          current.ownerConfirmed = false;
          current.confirmedAt = null;
        }
      }
      if (body.confirm === true) {
        if (!current.bubbles || current.bubbles.length !== 10 || current.bubbles.some((bubble) => !['filled', 'empty'].includes(bubble.expected))) {
          throw new Error('All ten A-J states must be set before confirmation.');
        }
        current.ownerConfirmed = true;
        current.confirmedAt = new Date().toISOString();
      }
      writeJson(GROUND_TRUTH_PATH, current);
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
        if (existing && existing.sha256 === incoming) json(res, 200, { ok: true, duplicate: true, file: name });
        else json(res, 409, { ok: false, error: `A different file named ${name} already exists. Use a canonical slot name or the assignment list.` });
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
      const { rows } = readLog();
      const slot = rows.find((row) => row.captureId === body.captureId);
      if (!slot) { json(res, 400, { ok: false, error: 'Unknown Stage 1 capture slot.' }); return; }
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
    if (url.pathname === '/api/evaluate' && req.method === 'POST') {
      const scan = scanState();
      if (!scan.canEvaluate) {
        json(res, 400, {
          ok: false,
          error: 'Cannot evaluate yet. Import all three photographs and explicitly confirm the A-J ground truth.',
          state: scan,
        });
        return;
      }
      const result = await runEvaluation();
      json(res, 200, result);
      return;
    }
    if (url.pathname === '/api/results' && req.method === 'GET') {
      json(res, 200, { results: readJson(RESULTS_PATH, null), md: fs.existsSync(RESULTS_MD_PATH) ? fs.readFileSync(RESULTS_MD_PATH, 'utf8') : '' });
      return;
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      serveFile(res, path.join(OWNER, 'index.html'));
      return;
    }
    if (url.pathname.startsWith('/owner/')) {
      serveFile(res, safeJoin(OWNER, url.pathname.slice('/owner/'.length)));
      return;
    }
    if (url.pathname.startsWith('/originals/')) {
      serveFile(res, safeJoin(ORIGINALS, url.pathname.slice('/originals/'.length)));
      return;
    }
    if (url.pathname.startsWith('/print/')) {
      serveFile(res, safeJoin(PRINT, url.pathname.slice('/print/'.length)));
      return;
    }
    if (url.pathname.startsWith('/analysis/')) {
      serveFile(res, safeJoin(ANALYSIS, url.pathname.slice('/analysis/'.length)));
      return;
    }
    if (url.pathname.startsWith('/shared/analysis/')) {
      serveFile(res, safeJoin(SHARED_ANALYSIS, url.pathname.slice('/shared/analysis/'.length)));
      return;
    }
    if (url.pathname === '/geometry.json') { serveFile(res, path.join(STAGE, 'geometry.json')); return; }
    if (url.pathname === '/ground-truth.json') { serveFile(res, GROUND_TRUTH_PATH); return; }
    if (url.pathname === '/capture-manifest.json') { serveFile(res, MANIFEST_PATH); return; }
    if (url.pathname === '/results.json') { serveFile(res, RESULTS_PATH); return; }
    if (url.pathname === '/results.md') { serveFile(res, RESULTS_MD_PATH); return; }
    if (url.pathname === '/capture-log.csv') { serveFile(res, LOG_PATH); return; }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  } catch (error) {
    json(res, 500, { ok: false, error: String(error?.message || error) });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`P0.8 Stage 1 bubble-only workflow`);
  console.log(`Open: http://127.0.0.1:${PORT}/`);
  console.log('Keep this window open. Close it to stop the workflow.');
  if (process.env.P0_8_NO_OPEN !== '1') {
    const opener = process.env.ComSpec
      ? { command: process.env.ComSpec, args: ['/c', 'start', '', `http://127.0.0.1:${PORT}/`] }
      : null;
    if (opener) {
      import('node:child_process').then(({ spawn }) => {
        const child = spawn(opener.command, opener.args, { detached: true, stdio: 'ignore', windowsHide: true });
        child.unref();
      });
    }
  }
});
