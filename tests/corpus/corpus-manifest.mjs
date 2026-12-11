// P2.10 corpus manifest validation.
//
// The real-sheet corpus is controlled by 06-phase-2-sheet-recognition.md
// section 6.10 and decision D-028. This module enforces the corpus contract
// before the measurement gate is allowed to decode anything. It is deliberately
// pure and file-system based so it can be tested without Playwright, a real
// camera, or real student photographs.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const MANIFEST_FILENAME = 'manifest.csv';
export const CORE_TOTAL = 40;
export const DEGRADED_TOTAL = 20;
export const DEGRADED_PHOTOCOPY_TOTAL = 10;
export const DEGRADED_TILTED_TOTAL = 10;
export const CORE_STUDENTS = 5;
export const CORE_PHONES = 2;
export const CORE_LIGHTING = 2;
export const CORE_INSTRUMENTS = 2;
export const CORE_PRINTERS = 2;
export const CORE_PAPERS = 2;

export const CATEGORY_CORE = 'core';
export const CATEGORY_DEGRADED_PHOTOCOPY = 'degraded-photocopy';
export const CATEGORY_DEGRADED_TILTED = 'degraded-tilted';
export const CORPUS_CATEGORIES = [
  CATEGORY_CORE,
  CATEGORY_DEGRADED_PHOTOCOPY,
  CATEGORY_DEGRADED_TILTED,
];

export const MANIFEST_COLUMNS = [
  'file',
  'sha256',
  'category',
  'studentId',
  'phone',
  'os',
  'lighting',
  'instrument',
  'printer',
  'paper',
  'copier',
  'capturePath',
  'labellerA',
  'labellerB',
  'labellerATruth',
  'labellerBTruth',
  'adjudicator',
  'adjudicatedTruth',
];

const REQUIRED_COLUMNS = [
  'file',
  'sha256',
  'category',
  'phone',
  'os',
  'lighting',
  'instrument',
  'printer',
  'paper',
  'capturePath',
  'labellerA',
  'labellerB',
  'labellerATruth',
  'labellerBTruth',
  'adjudicatedTruth',
];

const IMAGE_FILE = /\.(jpe?g|png)$/i;
const SHA256 = /^[a-f0-9]{64}$/;
const STUDENT_CODE = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;
const CAPTURE_PATHS = new Set(['imagecapture', 'input capture', 'input-capture']);

export class CorpusValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CorpusValidationError';
    this.code = code;
  }
}

export function isInsideRepository(repoRoot, target) {
  const root = path.resolve(repoRoot);
  const candidate = path.resolve(target);
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

export function resolveCorpusDir({ repoRoot, corpusDir, env = process.env } = {}) {
  if (!repoRoot) throw new CorpusValidationError('REPO_ROOT_REQUIRED', 'Repository root is required.');
  const configured = corpusDir || env.ZEDU_CORPUS_DIR;
  if (!configured) {
    throw new CorpusValidationError(
      'CORPUS_DIR_REQUIRED',
      'Set ZEDU_CORPUS_DIR or pass --corpus <outside-repo-path>. The real corpus must not be inside the repository.',
    );
  }

  const requested = path.resolve(configured);
  if (isInsideRepository(repoRoot, requested)) {
    throw new CorpusValidationError(
      'CORPUS_DIR_INSIDE_REPO',
      'The P2.10 corpus directory resolves inside the repository. Store real photographs outside the checkout.',
    );
  }

  let resolved;
  try {
    resolved = fs.realpathSync(requested);
  } catch {
    throw new CorpusValidationError(
      'CORPUS_DIR_MISSING',
      'The configured P2.10 corpus directory does not exist or is not accessible.',
    );
  }

  if (isInsideRepository(repoRoot, resolved)) {
    throw new CorpusValidationError(
      'CORPUS_DIR_INSIDE_REPO',
      'The P2.10 corpus directory resolves inside the repository after symlink resolution. Store it outside the checkout.',
    );
  }

  if (!fs.statSync(resolved).isDirectory()) {
    throw new CorpusValidationError('CORPUS_DIR_NOT_DIRECTORY', 'The configured P2.10 corpus path is not a directory.');
  }

  return resolved;
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function error(code, message, rowNumber = null) {
  return { code, message, rowNumber };
}

function hashFile(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function resolveImagePath(corpusDir, fileName) {
  if (!fileName || path.isAbsolute(fileName)) return null;
  const resolved = path.resolve(corpusDir, fileName);
  if (!isInsideRepository(corpusDir, resolved)) return null;
  return resolved;
}

function sameTruth(a, b) {
  return a.trim() === b.trim();
}

export function validateCorpus({ corpusDir, repoRoot } = {}) {
  const errors = [];
  let resolvedDir;

  try {
    resolvedDir = resolveCorpusDir({ repoRoot, corpusDir });
  } catch (e) {
    if (e instanceof CorpusValidationError) {
      return { ok: false, errors: [error(e.code, e.message)], stats: null, rows: [], manifestPath: null, manifestHash: null };
    }
    throw e;
  }

  const manifestPath = path.join(resolvedDir, MANIFEST_FILENAME);
  if (!fs.existsSync(manifestPath)) {
    return {
      ok: false,
      errors: [error('MANIFEST_MISSING', `Missing ${MANIFEST_FILENAME} in the configured corpus directory.`)],
      stats: null,
      rows: [],
      manifestPath,
      manifestHash: null,
    };
  }

  const manifestBytes = fs.readFileSync(manifestPath);
  const manifestHash = crypto.createHash('sha256').update(manifestBytes).digest('hex');
  const parsed = parseCsv(manifestBytes.toString('utf8'));
  const header = parsed.shift() ?? [];
  const missingColumns = REQUIRED_COLUMNS.filter((column) => !header.includes(column));
  if (missingColumns.length > 0) {
    return {
      ok: false,
      errors: [error('MANIFEST_COLUMNS', `Manifest is missing required column(s): ${missingColumns.join(', ')}.`)],
      stats: null,
      rows: [],
      manifestPath,
      manifestHash,
    };
  }

  const rows = [];
  const seenFiles = new Set();
  const seenHashes = new Set();
  const core = [];
  const degradedPhotocopy = [];
  const degradedTilted = [];

  for (let i = 0; i < parsed.length; i += 1) {
    const raw = parsed[i];
    if (raw.length === 1 && raw[0].trim() === '') continue;
    const rowNumber = i + 2;
    const record = Object.fromEntries(header.map((column, index) => [column, (raw[index] ?? '').trim()]));

    for (const column of REQUIRED_COLUMNS) {
      if (!record[column]) {
        errors.push(error('MANIFEST_ROW_INCOMPLETE', `Row ${rowNumber} is missing ${column}.`, rowNumber));
      }
    }

    if (!CORPUS_CATEGORIES.includes(record.category)) {
      errors.push(error('CORPUS_CATEGORY', `Row ${rowNumber} has unknown category "${record.category}".`, rowNumber));
      continue;
    }

    if (record.category === CATEGORY_CORE && !record.studentId) {
      errors.push(error('CORPUS_METADATA', `Row ${rowNumber} is a core photograph but has no anonymised studentId.`, rowNumber));
    }
    if (record.studentId && !STUDENT_CODE.test(record.studentId)) {
      errors.push(error('CORPUS_METADATA', `Row ${rowNumber} studentId must be a short anonymised code, not a name or roll record.`, rowNumber));
    }
    if (record.capturePath && !CAPTURE_PATHS.has(record.capturePath.toLowerCase())) {
      errors.push(error('CORPUS_METADATA', `Row ${rowNumber} capturePath must be ImageCapture or an input-capture path.`, rowNumber));
    }

    if (record.file && !IMAGE_FILE.test(record.file)) {
      errors.push(error('CORPUS_FILE_TYPE', `Row ${rowNumber} file must be a .jpg, .jpeg, or .png image.`, rowNumber));
    }
    if (record.file && seenFiles.has(record.file)) {
      errors.push(error('CORPUS_DUPLICATE', `Row ${rowNumber} repeats file ${record.file}.`, rowNumber));
    }
    seenFiles.add(record.file);

    if (record.sha256 && !SHA256.test(record.sha256)) {
      errors.push(error('CORPUS_CHECKSUM_FORMAT', `Row ${rowNumber} sha256 must be 64 lowercase hexadecimal characters.`, rowNumber));
    }
    if (record.sha256 && seenHashes.has(record.sha256)) {
      errors.push(error('CORPUS_DUPLICATE', `Row ${rowNumber} repeats a sha256 already present in the manifest.`, rowNumber));
    }
    seenHashes.add(record.sha256);

    const imagePath = record.file ? resolveImagePath(resolvedDir, record.file) : null;
    if (!imagePath) {
      errors.push(error('CORPUS_FILE_PATH', `Row ${rowNumber} file must be a relative path inside the configured corpus directory.`, rowNumber));
    } else if (!fs.existsSync(imagePath)) {
      errors.push(error('CORPUS_FILE_MISSING', `Row ${rowNumber} file is missing from the corpus directory.`, rowNumber));
    } else if (record.sha256 && SHA256.test(record.sha256)) {
      const actual = hashFile(imagePath);
      if (actual !== record.sha256) {
        errors.push(error('CORPUS_CHECKSUM', `Row ${rowNumber} sha256 does not match the file content.`, rowNumber));
      }
    }

    const labellerA = record.labellerA.toLowerCase();
    const labellerB = record.labellerB.toLowerCase();
    const adjudicator = record.adjudicator.toLowerCase();
    if (labellerA && labellerB && labellerA === labellerB) {
      errors.push(error('CORPUS_LABELLING', `Row ${rowNumber} requires two independent labellers.`, rowNumber));
    }
    if (record.labellerATruth && record.labellerBTruth && record.adjudicatedTruth) {
      if (!sameTruth(record.labellerATruth, record.labellerBTruth)) {
        if (!adjudicator) {
          errors.push(error('CORPUS_ADJUDICATION', `Row ${rowNumber} has a labelling disagreement but no adjudicator.`, rowNumber));
        } else if (adjudicator === labellerA || adjudicator === labellerB) {
          errors.push(error('CORPUS_ADJUDICATION', `Row ${rowNumber} adjudicator must be a third person, distinct from both labellers.`, rowNumber));
        }
      } else if (!sameTruth(record.adjudicatedTruth, record.labellerATruth)) {
        errors.push(error('CORPUS_ADJUDICATION', `Row ${rowNumber} adjudicatedTruth must match the agreed labeller truth when there is no disagreement.`, rowNumber));
      }
    }

    const parsedRow = { ...record, rowNumber, imagePath };
    rows.push(parsedRow);
    if (record.category === CATEGORY_CORE) core.push(parsedRow);
    if (record.category === CATEGORY_DEGRADED_PHOTOCOPY) degradedPhotocopy.push(parsedRow);
    if (record.category === CATEGORY_DEGRADED_TILTED) degradedTilted.push(parsedRow);
  }

  if (rows.length === 0) {
    errors.push(error('MANIFEST_EMPTY', 'Manifest contains no corpus rows.'));
  }

  if (core.length !== CORE_TOTAL) {
    errors.push(error('CORPUS_COUNT', `Core corpus must contain exactly ${CORE_TOTAL} photographs; found ${core.length}.`));
  }
  if (degradedPhotocopy.length !== DEGRADED_PHOTOCOPY_TOTAL) {
    errors.push(error('CORPUS_COUNT', `Degraded photocopy set must contain exactly ${DEGRADED_PHOTOCOPY_TOTAL} photographs; found ${degradedPhotocopy.length}.`));
  }
  if (degradedTilted.length !== DEGRADED_TILTED_TOTAL) {
    errors.push(error('CORPUS_COUNT', `Degraded tilted set must contain exactly ${DEGRADED_TILTED_TOTAL} photographs; found ${degradedTilted.length}.`));
  }

  const copiers = new Set(degradedPhotocopy.map((row) => row.copier).filter(Boolean));
  if (degradedPhotocopy.some((row) => !row.copier)) {
    errors.push(error('CORPUS_COPIER_MISSING', 'Every degraded-photocopy record requires a non-empty copier identifier.'));
  }
  if (copiers.size > 1) {
    errors.push(error('CORPUS_COPIER_MULTIPLE', `All degraded-photocopy records must use one copier; found ${copiers.size}.`));
  }

  const students = new Set(core.map((row) => row.studentId).filter(Boolean));
  const phones = new Set(core.map((row) => row.phone).filter(Boolean));
  const lighting = new Set(core.map((row) => row.lighting).filter(Boolean));
  const instruments = new Set(core.map((row) => row.instrument).filter(Boolean));
  const printers = new Set(core.map((row) => row.printer).filter(Boolean));
  const papers = new Set(core.map((row) => row.paper).filter(Boolean));
  const combinations = new Set(core.map((row) => `${row.studentId}|${row.phone}|${row.lighting}|${row.instrument}`));

  if (students.size !== CORE_STUDENTS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_STUDENTS} anonymised students; found ${students.size}.`));
  if (phones.size !== CORE_PHONES) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_PHONES} phones; found ${phones.size}.`));
  if (lighting.size !== CORE_LIGHTING) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_LIGHTING} lighting conditions; found ${lighting.size}.`));
  if (instruments.size !== CORE_INSTRUMENTS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_INSTRUMENTS} instruments; found ${instruments.size}.`));
  if (printers.size < CORE_PRINTERS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires at least ${CORE_PRINTERS} printers; found ${printers.size}.`));
  if (papers.size < CORE_PAPERS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires at least ${CORE_PAPERS} paper stocks; found ${papers.size}.`));
  if (combinations.size !== CORE_TOTAL) errors.push(error('CORPUS_COVERAGE', `Core corpus must cover every student x phone x lighting x instrument combination; found ${combinations.size} of ${CORE_TOTAL}.`));

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      total: rows.length,
      core: core.length,
      degradedPhotocopy: degradedPhotocopy.length,
      degradedTilted: degradedTilted.length,
      copiers: copiers.size,
      students: students.size,
      phones: phones.size,
      lighting: lighting.size,
      instruments: instruments.size,
      printers: printers.size,
      papers: papers.size,
      combinations: combinations.size,
    },
    rows,
    manifestPath,
    manifestHash,
  };
}
