// B3.6 synthetic governance and corpus simulation harness.
// All generated data is synthetic. The real OD register and release checklist
// are only read, never modified.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

import {
  EVIDENCE_CLASS_PHYSICAL, EVIDENCE_CLASS_SYNTHETIC,
  MANIFEST_COLUMNS, validateCorpus,
} from '../corpus-manifest.mjs';
import { scoreImage, ScoringValidationError } from '../corpus-gate.mjs';
import sheetGeometry from '../../../src/services/sheet-geometry.js';
import metadataGeometry from '../../../src/services/metadata-geometry.js';
import { getPresetById } from '../../../src/services/standard-sheets.js';
import { sampleQuestionsFromImage, readSheet } from '../../../src/services/omr-reader.js';
import {
  OD_DECISIONS, REAL_RELEASE_BLOCKED, SIM_NOW, SIM_NOTICE,
  SIM_RELEASE_APPROVED, SIM_RELEASE_BLOCKED, SIM_SIGNATURE,
} from './od-data.mjs';

export const SIM_ROOT = path.dirname(fileURLToPath(import.meta.url));
export const CORPUS_DIR = path.join(SIM_ROOT, 'corpus');
export const REPO_ROOT = path.resolve(SIM_ROOT, '..', '..', '..');
export const REAL_OD_PATH = path.join(REPO_ROOT, 'tests', 'corpus', 'P2.10_OWNER_DECISIONS.md');
export const REAL_CHECKLIST_PATH = path.join(REPO_ROOT, 'tests', 'corpus', 'P2.10_COLLECTION_RELEASE_CHECKLIST.md');

export const REQUIRED_RECORDS = [
  { id: 'SIM_01', file: 'SIM_01_INSTITUTIONAL_PROJECT_APPROVAL.md', phrases: ['Institutional Project Approval', 'Limited validation scope'] },
  { id: 'SIM_02', file: 'SIM_02_ETHICS_REVIEW_DECISION.md', phrases: ['Simulated Ethics Review Decision', 'Voluntary participation'] },
  { id: 'SIM_03', file: 'SIM_03_PRIVACY_REVIEW.md', phrases: ['Privacy and Data-Protection Review', 'Data minimisation'] },
  { id: 'SIM_04', file: 'SIM_04_DATA_CUSTODY_APPROVAL.md', phrases: ['Data Custody and Access Authorisation', 'Least privilege'] },
  { id: 'SIM_05', file: 'SIM_05_IT_SECURITY_APPROVAL.md', phrases: ['IT and Security Review', 'Encryption in transit'] },
  { id: 'SIM_06', file: 'SIM_06_RETENTION_DELETION_APPROVAL.md', phrases: ['Records and Retention Approval', '12-month'] },
  { id: 'SIM_07', file: 'SIM_07_INCIDENT_RESPONSE_APPROVAL.md', phrases: ['Incident Response Approval', 'Immediate containment'] },
  { id: 'SIM_08', file: 'SIM_08_LABELLER_DESIGNATION.md', phrases: ['Labeller and Adjudicator Designation', 'Third adjudicator'] },
  { id: 'SIM_09', file: 'SIM_09_PARTICIPANT_INFORMATION.md', phrases: ['Simulated Participant Information', 'Voluntary participation'] },
  { id: 'SIM_10', file: 'SIM_10_CONSENT_RECORDS_SYNTHETIC.md', phrases: ['Simulated Consent Records', 'SYN-P01'] },
  { id: 'SIM_11', file: 'SIM_11_WITHDRAWAL_SIMULATION.md', phrases: ['Simulated Withdrawal Handling', 'W4'] },
  { id: 'SIM_12', file: 'SIM_12_FINAL_RELEASE_APPROVAL.md', phrases: ['Simulated Final Release Approval', SIM_RELEASE_APPROVED] },
  { id: 'SIM_13', file: 'SIM_13_OWNER_DECISIONS_COMPLETED.md', phrases: ['Simulated OD-01 to OD-13 Decisions Completed', 'OD-13'] },
];

const TRUTH_TOKENS = ['A', 'B', 'C', 'D', '-'];
const TRUTH = Array.from({ length: 25 }, (_, index) => TRUTH_TOKENS[index % TRUTH_TOKENS.length]);

function csv(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function loadSimulationRecords() {
  const records = {};
  for (const definition of REQUIRED_RECORDS) {
    const filePath = path.join(SIM_ROOT, definition.file);
    const text = fs.readFileSync(filePath, 'utf8');
    records[definition.id] = { ...definition, text };
  }
  return records;
}

export function assertRealGovernanceBlocked() {
  const odText = fs.readFileSync(REAL_OD_PATH, 'utf8');
  const checklistText = fs.readFileSync(REAL_CHECKLIST_PATH, 'utf8');
  const openCount = (odText.match(/\| `OPEN` \|/g) ?? []).length;
  const approvedCount = (odText.match(/\| `APPROVED` \|/g) ?? []).length;
  const blocked = checklistText.includes(REAL_RELEASE_BLOCKED);
  return {
    ok: openCount === 13 && approvedCount === 0 && blocked,
    openCount,
    approvedCount,
    blocked,
  };
}

export function snapshotRealGovernance() {
  return {
    ownerDecisions: sha256(fs.readFileSync(REAL_OD_PATH)),
    releaseChecklist: sha256(fs.readFileSync(REAL_CHECKLIST_PATH)),
  };
}

export function assertRealGovernanceUnchanged(before) {
  const after = snapshotRealGovernance();
  return before.ownerDecisions === after.ownerDecisions
    && before.releaseChecklist === after.releaseChecklist;
}

function validityEnd(text) {
  const match = text.match(/Simulated validity:\**\s*(\d{4}-\d{2}-\d{2})\s*to\s*(\d{4}-\d{2}-\d{2})/);
  return match ? match[2] : null;
}

export function validateRecordSchema(records = loadSimulationRecords()) {
  const errors = [];
  for (const definition of REQUIRED_RECORDS) {
    const record = records[definition.id];
    if (!record) {
      errors.push(`${definition.id}: missing record`);
      continue;
    }
    if (!record.text.includes(SIM_NOTICE)) errors.push(`${definition.id}: missing synthetic notice`);
    if (!record.text.includes(SIM_SIGNATURE)) errors.push(`${definition.id}: missing simulated signature marker`);
    if (!record.text.includes('TEST PERSON')) errors.push(`${definition.id}: missing fictional role label`);
    for (const phrase of definition.phrases) {
      if (!record.text.includes(phrase)) errors.push(`${definition.id}: missing phrase ${phrase}`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export function evaluateScenario(options = {}) {
  const records = options.records ?? loadSimulationRecords();
  const now = options.now ?? SIM_NOW;
  const missing = new Set(options.missingRecords ?? []);
  const reasons = [];

  for (const definition of REQUIRED_RECORDS) {
    if (missing.has(definition.id)) {
      reasons.push(`${definition.id}: required synthetic record is missing`);
      continue;
    }
    const record = records[definition.id];
    if (!record || !record.text.includes(SIM_NOTICE)) {
      reasons.push(`${definition.id}: required synthetic notice is absent`);
      continue;
    }
    if (!record.text.includes(SIM_SIGNATURE)) reasons.push(`${definition.id}: simulated signature marker is absent`);
    const end = validityEnd(record.text);
    if (end && now > end) reasons.push(`${definition.id}: simulated approval expired on ${end}`);
    if (record.text.includes('EVIDENCE STATUS: INVALID')) reasons.push(`${definition.id}: invalid or unrecognised simulated evidence`);
    if (record.text.includes('CONFLICTING CONDITION: REAL COLLECTION AUTHORIZED')) {
      reasons.push(`${definition.id}: conflicting approval condition attempts real collection`);
    }
  }

  const sim13 = records.SIM_13?.text ?? '';
  for (const decision of OD_DECISIONS) {
    const line = sim13.split(/\r?\n/).find((row) => row.startsWith(`| ${decision.id} |`));
    if (!line) reasons.push(`${decision.id}: simulated decision row is missing`);
    else if (!line.includes('APPROVED — SIMULATION ONLY')) reasons.push(`${decision.id}: simulated decision is not marked approved for simulation`);
  }

  const sim12 = records.SIM_12?.text ?? '';
  if (!sim12.includes(SIM_RELEASE_APPROVED)) reasons.push('SIM_12: simulated release approval is missing');
  if (!sim12.includes('REAL COLLECTION RELEASE: BLOCKED')) reasons.push('SIM_12: real collection block statement is missing');

  for (const record of Object.values(records)) {
    if (record.text.includes('REAL COLLECTION RELEASE: APPROVED')) reasons.push(`${record.id}: record attempts to approve real collection`);
  }

  if (options.externalSyntheticEvidence) {
    reasons.push('synthetic approval evidence was offered to the real release gate');
  }

  const ok = reasons.length === 0;
  return {
    ok,
    release: ok ? SIM_RELEASE_APPROVED : SIM_RELEASE_BLOCKED,
    realRelease: REAL_RELEASE_BLOCKED,
    reasons,
  };
}

// ---------------------------------------------------------------------------
// Minimal deterministic PNG writer. The fixture is a synthetic pattern with a
// PNG text comment; it is not a photograph or a real institutional document.
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function writeSyntheticPng(filePath, label, seed, imageOptions = {}) {
  const width = imageOptions.width ?? 64;
  const height = imageOptions.height ?? 64;
  const header = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const text = Buffer.from(`Comment\u0000SYNTHETIC - NOT A REAL INSTITUTIONAL RECORD - NOT VALID FOR DATA COLLECTION - ${label}`, 'latin1');
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x += 1) {
      const offset = row + 1 + x * 3;
      raw[offset] = (x * 3 + seed * 17) & 0xff;
      raw[offset + 1] = (y * 5 + seed * 29) & 0xff;
      raw[offset + 2] = ((x + y) * 2 + seed * 7) & 0xff;
    }
  }
  const chunks = [header, pngChunk('IHDR', ihdr)];
  if (imageOptions.syntheticMarker !== false) chunks.push(pngChunk('tEXt', text));
  chunks.push(pngChunk('IDAT', zlib.deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0)));
  const png = Buffer.concat(chunks);
  fs.writeFileSync(filePath, png);
  return png;
}

function manifestRow(targetDir, base, index, imageOptions) {
  const fileName = base.file;
  const buffer = writeSyntheticPng(path.join(targetDir, fileName), fileName, index + 1, imageOptions);
  return { ...base, sha256: sha256(buffer) };
}

export function generateSyntheticCorpus(targetDir = CORPUS_DIR, options = {}) {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fs.readdirSync(targetDir)) {
    if (entry === 'manifest.csv' || entry.endsWith('.png')) fs.rmSync(path.join(targetDir, entry), { force: true });
  }

  const evidenceClass = options.evidenceClass ?? EVIDENCE_CLASS_SYNTHETIC;
  const imageSize = options.imageSize ?? 64;
  const imageOptions = {
    width: imageSize,
    height: imageSize,
    syntheticMarker: options.syntheticMarker !== false,
  };
  const rows = [];
  let index = 0;
  for (const studentId of ['SYN-P01', 'SYN-P02', 'SYN-P03', 'SYN-P04', 'SYN-P05']) {
    for (const phone of ['SYN-PHONE-A', 'SYN-PHONE-B']) {
      for (const lighting of ['SYN-LIGHT-DAY', 'SYN-LIGHT-TUBE']) {
        for (const instrument of ['SYN-PEN', 'SYN-PENCIL']) {
          const file = `SYN-core-${studentId}-${phone}-${lighting}-${instrument}.png`;
          rows.push(manifestRow(targetDir, {
            file,
            category: 'core',
            evidenceClass,
            studentId,
            phone,
            os: phone === 'SYN-PHONE-A' ? 'SYN-OS-A' : 'SYN-OS-B',
            lighting,
            instrument,
            printer: index < 20 ? 'SYN-PRINTER-A' : 'SYN-PRINTER-B',
            paper: index % 2 === 0 ? 'SYN-PAPER-A' : 'SYN-PAPER-B',
            copier: '',
            capturePath: 'ImageCapture',
            labellerA: 'SYN-LAB-A',
            labellerB: 'SYN-LAB-B',
            labellerATruth: TRUTH.join(','),
            labellerBTruth: TRUTH.join(','),
            adjudicator: '',
            adjudicatedTruth: TRUTH.join(','),
          }, index, imageOptions));
          index += 1;
        }
      }
    }
  }

  for (let i = 1; i <= 10; i += 1) {
    const file = `SYN-photocopy-${String(i).padStart(2, '0')}.png`;
    rows.push(manifestRow(targetDir, {
      file,
      category: 'degraded-photocopy',
      evidenceClass,
      studentId: '',
      phone: 'SYN-PHONE-A',
      os: 'SYN-OS-A',
      lighting: 'SYN-LIGHT-DAY',
      instrument: 'SYN-PEN',
      printer: 'SYN-PRINTER-A',
      paper: 'SYN-PAPER-A',
      copier: 'SYN-COPIER-01',
      capturePath: 'ImageCapture',
      labellerA: 'SYN-LAB-A',
      labellerB: 'SYN-LAB-B',
      labellerATruth: TRUTH.join(','),
      labellerBTruth: TRUTH.join(','),
      adjudicator: '',
      adjudicatedTruth: TRUTH.join(','),
    }, index + i, imageOptions));
  }

  for (let i = 1; i <= 10; i += 1) {
    const file = `SYN-tilted-${String(i).padStart(2, '0')}.png`;
    rows.push(manifestRow(targetDir, {
      file,
      category: 'degraded-tilted',
      evidenceClass,
      studentId: '',
      phone: 'SYN-PHONE-B',
      os: 'SYN-OS-B',
      lighting: 'SYN-LIGHT-TUBE',
      instrument: 'SYN-PENCIL',
      printer: 'SYN-PRINTER-B',
      paper: 'SYN-PAPER-B',
      copier: '',
      capturePath: 'input-capture',
      labellerA: 'SYN-LAB-A',
      labellerB: 'SYN-LAB-B',
      labellerATruth: TRUTH.join(','),
      labellerBTruth: TRUTH.join(','),
      adjudicator: '',
      adjudicatedTruth: TRUTH.join(','),
    }, index + 20 + i, imageOptions));
  }

  const mutated = options.mutateRows ? options.mutateRows(rows, targetDir) ?? rows : rows;
  const lines = [MANIFEST_COLUMNS.join(',')];
  for (const row of mutated) lines.push(MANIFEST_COLUMNS.map((column) => csv(row[column])).join(','));
  fs.writeFileSync(path.join(targetDir, 'manifest.csv'), `${lines.join('\r\n')}\r\n`, 'utf8');
  return { dir: targetDir, rows: mutated };
}

function tempCorpus() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-simulation-'));
  try {
    fs.cpSync(CORPUS_DIR, dir, { recursive: true });
    return dir;
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

export function validateSyntheticCorpus() {
  const inside = validateCorpus({ corpusDir: CORPUS_DIR, repoRoot: REPO_ROOT });
  const temp = tempCorpus();
  let productionExternal;
  let syntheticExternal;
  try {
    productionExternal = validateCorpus({ corpusDir: temp, repoRoot: REPO_ROOT });
    syntheticExternal = validateCorpus({
      corpusDir: temp,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
  return { inside, productionExternal, syntheticExternal };
}

export function runManifestNegativeCases() {
  if (!fs.existsSync(path.join(CORPUS_DIR, 'manifest.csv'))) generateSyntheticCorpus();
  const cases = [];
  const firstFile = () => {
    const dir = CORPUS_DIR;
    return fs.readdirSync(dir).find((name) => name.endsWith('.png'));
  };

  cases.push(['malformed truth', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-neg-'));
    generateSyntheticCorpus(dir, { mutateRows: (rows) => {
      rows[0].labellerATruth = 'Z';
      rows[0].labellerBTruth = 'Z';
      rows[0].adjudicatedTruth = 'Z';
      return rows;
    } });
    const result = validateCorpus({
      corpusDir: dir,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
    fs.rmSync(dir, { recursive: true, force: true });
    return result;
  }]);

  cases.push(['missing image', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-neg-'));
    fs.cpSync(CORPUS_DIR, dir, { recursive: true });
    const target = path.join(dir, firstFile());
    fs.rmSync(target, { force: true });
    const result = validateCorpus({
      corpusDir: dir,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
    fs.rmSync(dir, { recursive: true, force: true });
    return result;
  }]);

  cases.push(['image integrity failure', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-neg-'));
    fs.cpSync(CORPUS_DIR, dir, { recursive: true });
    fs.appendFileSync(path.join(dir, firstFile()), Buffer.from('corruption'));
    const result = validateCorpus({
      corpusDir: dir,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
    fs.rmSync(dir, { recursive: true, force: true });
    return result;
  }]);

  cases.push(['invalid manifest metadata', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-neg-'));
    generateSyntheticCorpus(dir, { mutateRows: (rows) => {
      rows[0].capturePath = 'invalid-capture';
      return rows;
    } });
    const result = validateCorpus({
      corpusDir: dir,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
    fs.rmSync(dir, { recursive: true, force: true });
    return result;
  }]);

  cases.push(['copier diversity violation', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-neg-'));
    generateSyntheticCorpus(dir, { mutateRows: (rows) => {
      const row = rows.find((item) => item.category === 'degraded-photocopy');
      row.copier = 'SYN-COPIER-02';
      return rows;
    } });
    const result = validateCorpus({
      corpusDir: dir,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
    fs.rmSync(dir, { recursive: true, force: true });
    return result;
  }]);

  cases.push(['path traversal', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-neg-'));
    generateSyntheticCorpus(dir, { mutateRows: (rows) => {
      rows[0].file = '../escape.png';
      return rows;
    } });
    const result = validateCorpus({
      corpusDir: dir,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
    fs.rmSync(dir, { recursive: true, force: true });
    return result;
  }]);

  const results = [];
  for (const [name, run] of cases) {
    try {
      results.push({ name, ok: false, errors: run().errors.map((item) => item.code) });
    } catch (error) {
      results.push({ name, ok: false, errors: [error.code ?? error.message] });
    }
  }

  // Symlink escape is platform dependent.
  const probeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-symlink-'));
  let symlinkSupported = false;
  try {
    const target = path.join(probeDir, 'target.txt');
    fs.writeFileSync(target, 'probe');
    fs.symlinkSync(target, path.join(probeDir, 'link.txt'), 'file');
    symlinkSupported = true;
  } catch {
    symlinkSupported = false;
  } finally {
    fs.rmSync(probeDir, { recursive: true, force: true });
  }
  if (symlinkSupported) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-symlink-case-'));
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-b3-6-outside-'));
    try {
      const target = path.join(outside, 'escape.png');
      fs.writeFileSync(target, Buffer.from('synthetic outside target'));
      generateSyntheticCorpus(dir);
      const first = firstFile();
      const linkPath = path.join(dir, first);
      fs.rmSync(linkPath, { force: true });
      fs.symlinkSync(target, linkPath, 'file');
      const result = validateCorpus({
      corpusDir: dir,
      repoRoot: REPO_ROOT,
      expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    });
      results.push({ name: 'symlink escape', ok: false, errors: result.errors.map((item) => item.code) });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
      fs.rmSync(outside, { recursive: true, force: true });
    }
  } else {
    results.push({ name: 'symlink escape', skipped: true, reason: 'file symlinks unavailable on this host' });
  }

  return results;
}

// ---------------------------------------------------------------------------
// Synthetic recognition and scoring.
// ---------------------------------------------------------------------------

export function buildReads(answerTokens, options = {}) {
  const missing = options.missing ?? new Set();
  const misread = options.misread ?? new Map();
  const review = options.review ?? new Set();
  const omitOptions = options.omitOptions ?? new Map();
  const reads = [];
  const reviewItems = [];
  for (let i = 0; i < answerTokens.length; i += 1) {
    const question = i + 1;
    if (missing.has(question)) continue;
    const expected = String(answerTokens[i]).toUpperCase();
    const wrong = misread.get(question);
    const omitted = omitOptions.get(question) ?? new Set();
    for (const letter of ['A', 'B', 'C', 'D']) {
      if (omitted.has(letter)) continue;
      const marked = wrong ? wrong === letter : expected === letter;
      reads.push({ questionId: question, option: letter, state: marked ? 'marked' : 'empty' });
    }
    if (review.has(question)) reviewItems.push({ questionId: question, reason: 'synthetic-review', state: 'open' });
  }
  return { reads, reviewItems };
}

export function scoreCase(answerTokens, scanned) {
  return scoreImage('synthetic.png', scanned, { perImageAnswers: new Map([['synthetic.png', answerTokens]]) });
}

export function runScoringCases() {
  const truth = Array.from({ length: 25 }, () => 'A');
  const results = [];
  const record = (name, fn) => {
    try {
      results.push({ name, ...fn() });
    } catch (error) {
      results.push({ name, error: error instanceof ScoringValidationError ? error.code : (error.code ?? error.message) });
    }
  };

  record('all correct', () => {
    const stats = scoreCase(truth, buildReads(truth));
    return { total: stats.total, correct: stats.correct, questionsMissing: stats.questionsMissing };
  });
  record('one incorrect mark', () => {
    const stats = scoreCase(truth, buildReads(truth, { misread: new Map([[1, 'B']]) }));
    return { total: stats.total, correct: stats.correct, questionsIncorrect: stats.questionsIncorrect };
  });
  record('multiple incorrect marks', () => {
    const stats = scoreCase(truth, buildReads(truth, { misread: new Map([[1, 'B'], [2, 'C'], [3, 'D']]) }));
    return { total: stats.total, correct: stats.correct, questionsIncorrect: stats.questionsIncorrect };
  });
  record('missing question reads', () => {
    const stats = scoreCase(truth, buildReads(truth, { missing: new Set([1, 2]) }));
    return { total: stats.total, correct: stats.correct, questionsMissing: stats.questionsMissing };
  });
  record('partial option reads', () => {
    const stats = scoreCase(truth, buildReads(truth, { omitOptions: new Map([[1, new Set(['B', 'C', 'D'])]]) }));
    return { total: stats.total, correct: stats.correct, questionsIncorrect: stats.questionsIncorrect };
  });
  record('review-routed marks', () => {
    const stats = scoreCase(truth, buildReads(truth, { review: new Set([1]) }));
    return { total: stats.total, correct: stats.correct, review: stats.review, questionsReview: stats.questionsReview };
  });
  record('duplicate reads', () => {
    const scanned = buildReads(truth);
    scanned.reads.push({ ...scanned.reads[0], state: 'empty' });
    return scoreCase(truth, scanned);
  });
  record('unknown option identifier', () => {
    const scanned = buildReads(truth);
    scanned.reads.push({ questionId: 1, option: 'E', state: 'empty' });
    return scoreCase(truth, scanned);
  });
  record('unknown question identifier', () => {
    const scanned = buildReads(truth);
    scanned.reads.push({ questionId: 26, option: 'A', state: 'empty' });
    return scoreCase(truth, scanned);
  });
  record('invalid read state', () => {
    const scanned = buildReads(truth);
    scanned.reads[0] = { ...scanned.reads[0], state: 'guessed' };
    return scoreCase(truth, scanned);
  });

  return results;
}

export function recogniseSyntheticSheet(answerTokens) {
  const preset = getPresetById('EVB-S25');
  const { width, height } = sheetGeometry.getPageDimensions();
  const data = new Uint8Array(width * height).fill(235);
  const layout = sheetGeometry.getOmrBubbleLayout({
    zoneLeft: sheetGeometry.CONTENT_LEFT_PX,
    zoneTop: metadataGeometry.getAnswerGridTopPx(preset),
    questionCount: preset.questionCount,
    optionsPerQuestion: 4,
    questionsPerBand: sheetGeometry.OMR_QUESTIONS_PER_BAND,
  });
  const radius = sheetGeometry.BUBBLE_DIAMETER_PX / 2;
  for (const bubble of layout) {
    const expected = String(answerTokens[bubble.question - 1] ?? '').toUpperCase();
    if (expected !== bubble.option) continue;
    const r2 = (radius * 0.8) ** 2;
    for (let y = Math.max(0, Math.floor(bubble.y - radius)); y <= Math.min(height - 1, Math.ceil(bubble.y + radius)); y += 1) {
      for (let x = Math.max(0, Math.floor(bubble.x - radius)); x <= Math.min(width - 1, Math.ceil(bubble.x + radius)); x += 1) {
        if ((x - bubble.x) ** 2 + (y - bubble.y) ** 2 <= r2) data[y * width + x] = 25;
      }
    }
  }
  const imageData = { data, width, height };
  const questions = sampleQuestionsFromImage(imageData, preset, ['A', 'B', 'C', 'D']);
  const sheet = readSheet({ questions, imageData });
  return { reads: sheet.reads, reviewItems: sheet.reviewItems };
}

export function runSyntheticRecognition() {
  const truth = Array.from({ length: 25 }, () => 'A');
  const clean = recogniseSyntheticSheet(truth);
  const cleanStats = scoreCase(truth, clean);
  const incomplete = { reads: clean.reads.filter((read) => read.questionId <= 20), reviewItems: clean.reviewItems };
  const incompleteStats = scoreCase(truth, incomplete);
  return {
    clean: { total: cleanStats.total, correct: cleanStats.correct, questionsMissing: cleanStats.questionsMissing },
    incomplete: {
      total: incompleteStats.total,
      correct: incompleteStats.correct,
      questionsMissing: incompleteStats.questionsMissing,
      accuracy: incompleteStats.total ? incompleteStats.correct / incompleteStats.total : 0,
    },
  };
}

export function runSimulation() {
  const before = snapshotRealGovernance();
  const realBefore = assertRealGovernanceBlocked();
  const schema = validateRecordSchema();
  const complete = evaluateScenario();
  const missingEthics = evaluateScenario({ missingRecords: ['SIM_02'] });
  const expired = evaluateScenario({ now: '2028-06-01' });
  const external = evaluateScenario({ externalSyntheticEvidence: true });
  const generated = generateSyntheticCorpus();
  const gate = validateSyntheticCorpus();
  const negativeManifest = runManifestNegativeCases();
  const scoring = runScoringCases();
  const recognition = runSyntheticRecognition();
  const realAfter = assertRealGovernanceBlocked();
  const unchanged = assertRealGovernanceUnchanged(before);
  return {
    institution: 'SYNTHETIC PAKISTANI HIGHER-EDUCATION INSTITUTION — TEST ENTITY 001',
    realBefore,
    realAfter,
    unchanged,
    schema,
    complete,
    missingEthics,
    expired,
    external,
    generated: { dir: generated.dir, rows: generated.rows.length },
    gate,
    negativeManifest,
    scoring,
    recognition,
    finalSimulationRelease: complete.release,
    finalRealRelease: REAL_RELEASE_BLOCKED,
  };
}
