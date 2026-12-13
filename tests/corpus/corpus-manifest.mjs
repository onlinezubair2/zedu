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

// P2.10 sheets use the EVB-S25 preset: 25 multiple-choice questions with four
// options each (A-D). A '-' token means the question was left unattempted.
// The truth validator must use the same question structure the gate measures.
export const CORPUS_QUESTION_COUNT = 25;
export const CORPUS_OPTIONS = ['A', 'B', 'C', 'D'];
export const CORPUS_UNATTEMPTED = '-';

const TRUTH_TOKENS = new Set([...CORPUS_OPTIONS, CORPUS_UNATTEMPTED]);

// Evidence classification is deliberately part of the manifest contract. A
// physical-validation gate may only accept physical_validation evidence; the
// synthetic runner may only accept synthetic_test evidence. The classification
// is independent of the filesystem location.
export const EVIDENCE_CLASS_PHYSICAL = 'physical_validation';
export const EVIDENCE_CLASS_SYNTHETIC = 'synthetic_test';
export const EVIDENCE_CLASSES = [EVIDENCE_CLASS_PHYSICAL, EVIDENCE_CLASS_SYNTHETIC];

// Known B3.6/B3.8 synthetic fixture fingerprints. This registry is maintained
// separately from the corpus manifest so relabelling or moving the corpus does
// not remove the fingerprint. It is an anti-tamper control, not proof of
// physical origin.
export const SYNTHETIC_IMAGE_MARKER = 'SYNTHETIC - NOT A REAL INSTITUTIONAL RECORD - NOT VALID FOR DATA COLLECTION';
export const MIN_PHYSICAL_IMAGE_DIMENSION = 256;
const SYNTHETIC_FINGERPRINT_URL = new URL('./synthetic-governance/synthetic-fingerprints.json', import.meta.url);
let syntheticFingerprintCache = null;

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
  'evidenceClass',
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
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function loadSyntheticFingerprints() {
  if (syntheticFingerprintCache) return syntheticFingerprintCache;
  try {
    const parsed = JSON.parse(fs.readFileSync(SYNTHETIC_FINGERPRINT_URL, 'utf8'));
    if (!Array.isArray(parsed.hashes) || parsed.hashes.length === 0) {
      throw new Error('fingerprint registry has no hashes');
    }
    if (parsed.hashes.some((hash) => !SHA256.test(hash))) {
      throw new Error('fingerprint registry contains an invalid hash');
    }
    syntheticFingerprintCache = new Set(parsed.hashes.map((hash) => hash.toLowerCase()));
    return syntheticFingerprintCache;
  } catch (error) {
    throw new CorpusValidationError(
      'CORPUS_SYNTHETIC_REGISTRY_UNAVAILABLE',
      `The synthetic fixture fingerprint registry is missing or invalid: ${error.message}`,
    );
  }
}

function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function imageDimensions(buffer) {
  if (buffer.length >= 24 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return width > 0 && height > 0 ? { width, height } : null;
  }
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 3 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      offset += 2;
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > buffer.length) break;
      const length = buffer.readUInt16BE(offset);
      if (length < 2) break;
      const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof && offset + 7 < buffer.length) {
        return {
          height: buffer.readUInt16BE(offset + 3),
          width: buffer.readUInt16BE(offset + 5),
        };
      }
      offset += length;
    }
  }
  return null;
}

export class CorpusValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CorpusValidationError';
    this.code = code;
  }
}

// Containment is always computed from resolved paths. path.relative uses the
// host platform's separator and case rules (case-insensitive on Windows), so a
// drive-letter change, a different separator or a '..' segment cannot pass.
export function isPathInside(parent, target) {
  const root = path.resolve(parent);
  const candidate = path.resolve(target);
  const relative = path.relative(root, candidate);
  if (relative === '') return true;
  if (path.isAbsolute(relative)) return false;
  return relative !== '..' && !relative.startsWith(`..${path.sep}`);
}

export function isInsideRepository(repoRoot, target) {
  return isPathInside(repoRoot, target);
}

// Identifiers whose meaning is case-insensitive are compared by this key.
// The original manifest value is preserved; only comparisons and distinct
// counts use the normalised key.
export function normaliseIdentifier(value) {
  return String(value ?? '').trim().toLowerCase();
}

function distinctIdentifiers(values) {
  const keys = new Set();
  const collisions = new Map();
  for (const value of values) {
    const key = normaliseIdentifier(value);
    if (!key) continue;
    keys.add(key);
    if (!collisions.has(key)) collisions.set(key, new Set());
    collisions.get(key).add(String(value).trim());
  }
  const collided = [...collisions.entries()].filter(([, originals]) => originals.size > 1);
  return { keys, collided };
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

export function resolveImagePath(corpusDir, fileName) {
  if (!fileName || path.isAbsolute(fileName)) return null;
  const lexical = path.resolve(corpusDir, fileName);
  if (!isPathInside(corpusDir, lexical)) return null;
  // A missing path is returned as-is so the caller can report CORPUS_FILE_MISSING.
  if (!fs.existsSync(lexical)) return lexical;
  let real;
  try {
    real = fs.realpathSync(lexical);
  } catch {
    return null;
  }
  if (!isPathInside(corpusDir, real)) return null;
  if (!fs.statSync(real).isFile()) return null;
  return real;
}

function sameTruth(a, b) {
  return a.trim() === b.trim();
}

function validateTruthField(record, field, rowNumber, errors) {
  const raw = record[field];
  if (!raw) {
    errors.push(error('CORPUS_TRUTH_MISSING', `Row ${rowNumber} is missing ${field}.`, rowNumber));
    return;
  }

  const tokens = raw.split(',').map((token) => token.trim());
  if (tokens.some((token) => token === '' || /\s/.test(token))) {
    errors.push(error(
      'CORPUS_TRUTH_FORMAT',
      `Row ${rowNumber} ${field} must be comma-separated answers with no empty or whitespace-containing tokens.`,
      rowNumber,
    ));
    return;
  }

  if (tokens.length !== CORPUS_QUESTION_COUNT) {
    errors.push(error(
      'CORPUS_TRUTH_LENGTH',
      `Row ${rowNumber} ${field} must contain exactly ${CORPUS_QUESTION_COUNT} answers; found ${tokens.length}.`,
      rowNumber,
    ));
  }

  const invalid = tokens.filter((token) => token.length !== 1 || !TRUTH_TOKENS.has(token.toUpperCase()));
  if (invalid.length > 0) {
    errors.push(error(
      'CORPUS_TRUTH_TOKEN',
      `Row ${rowNumber} ${field} contains invalid answer token(s): ${[...new Set(invalid)].join(', ')}. Allowed tokens are ${CORPUS_OPTIONS.join(', ')} or ${CORPUS_UNATTEMPTED}.`,
      rowNumber,
    ));
  }
}

export function validateCorpus({
  corpusDir,
  repoRoot,
  expectedEvidenceClass = EVIDENCE_CLASS_PHYSICAL,
} = {}) {
  if (!EVIDENCE_CLASSES.includes(expectedEvidenceClass)) {
    throw new CorpusValidationError(
      'EVIDENCE_CLASS_UNSUPPORTED',
      `Unsupported expected evidence class "${expectedEvidenceClass}".`,
    );
  }
  let syntheticFingerprints;
  try {
    syntheticFingerprints = loadSyntheticFingerprints();
  } catch (errorValue) {
    if (errorValue instanceof CorpusValidationError) {
      return {
        ok: false,
        errors: [error(errorValue.code, errorValue.message)],
        stats: null,
        rows: [],
        corpusDir: null,
        manifestPath: null,
        manifestHash: null,
      };
    }
    throw errorValue;
  }
  const errors = [];
  let resolvedDir;

  try {
    resolvedDir = resolveCorpusDir({ repoRoot, corpusDir });
  } catch (e) {
    if (e instanceof CorpusValidationError) {
      return {
        ok: false,
        errors: [error(e.code, e.message)],
        stats: null,
        rows: [],
        corpusDir: null,
        manifestPath: null,
        manifestHash: null,
      };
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
      corpusDir: resolvedDir,
      manifestPath,
      manifestHash: null,
    };
  }

  let manifestRealPath;
  try {
    manifestRealPath = fs.realpathSync(manifestPath);
  } catch {
    return {
      ok: false,
      errors: [error('MANIFEST_MISSING', `${MANIFEST_FILENAME} cannot be resolved to a readable file.`)],
      stats: null,
      rows: [],
      corpusDir: resolvedDir,
      manifestPath,
      manifestHash: null,
    };
  }
  if (!isPathInside(resolvedDir, manifestRealPath) || !fs.statSync(manifestRealPath).isFile()) {
    return {
      ok: false,
      errors: [error('MANIFEST_PATH', `${MANIFEST_FILENAME} resolves outside the configured corpus directory or is not a file.`)],
      stats: null,
      rows: [],
      corpusDir: resolvedDir,
      manifestPath,
      manifestHash: null,
    };
  }

  const syntheticGovernanceFiles = fs.readdirSync(resolvedDir)
    .filter((name) => /^SIM_\d\d_.*\.md$/i.test(name));
  if (syntheticGovernanceFiles.length > 0) {
    errors.push(error(
      'CORPUS_SYNTHETIC_GOVERNANCE_RECORD',
      `The corpus directory contains synthetic governance record(s): ${syntheticGovernanceFiles.join(', ')}. Synthetic approvals are not physical-validation evidence.`,
    ));
  }

  const manifestBytes = fs.readFileSync(manifestRealPath);
  const manifestHash = crypto.createHash('sha256').update(manifestBytes).digest('hex');
  const parsed = parseCsv(manifestBytes.toString('utf8'));
  const header = parsed.shift() ?? [];
  if (!header.includes('evidenceClass')) {
    return {
      ok: false,
      errors: [error(
        'CORPUS_EVIDENCE_CLASS_MISSING',
        `Manifest is missing the required evidenceClass column. Expected "${expectedEvidenceClass}".`,
      )],
      stats: null,
      rows: [],
      corpusDir: resolvedDir,
      manifestPath,
      manifestHash,
    };
  }
  const missingColumns = REQUIRED_COLUMNS.filter((column) => !header.includes(column));
  if (missingColumns.length > 0) {
    return {
      ok: false,
      errors: [error('MANIFEST_COLUMNS', `Manifest is missing required column(s): ${missingColumns.join(', ')}.`)],
      stats: null,
      rows: [],
      corpusDir: resolvedDir,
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

    const evidenceClass = (record.evidenceClass ?? '').trim().toLowerCase();
    if (!evidenceClass) {
      errors.push(error(
        'CORPUS_EVIDENCE_CLASS_MISSING',
        `Row ${rowNumber} is missing evidenceClass. Expected "${expectedEvidenceClass}".`,
        rowNumber,
      ));
    } else if (!EVIDENCE_CLASSES.includes(evidenceClass)) {
      errors.push(error(
        'CORPUS_EVIDENCE_CLASS_INVALID',
        `Row ${rowNumber} evidenceClass "${record.evidenceClass}" is not one of ${EVIDENCE_CLASSES.join(', ')}.`,
        rowNumber,
      ));
    } else if (expectedEvidenceClass === EVIDENCE_CLASS_PHYSICAL && evidenceClass === EVIDENCE_CLASS_SYNTHETIC) {
      errors.push(error(
        'CORPUS_EVIDENCE_CLASS_SYNTHETIC',
        `Row ${rowNumber} declares synthetic_test evidence; the production physical-validation gate requires physical_validation.`,
        rowNumber,
      ));
    } else if (expectedEvidenceClass === EVIDENCE_CLASS_SYNTHETIC && evidenceClass === EVIDENCE_CLASS_PHYSICAL) {
      errors.push(error(
        'CORPUS_EVIDENCE_CLASS_PHYSICAL',
        `Row ${rowNumber} declares physical_validation evidence; the synthetic runner accepts only synthetic_test.`,
        rowNumber,
      ));
    }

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

    for (const field of ['labellerATruth', 'labellerBTruth', 'adjudicatedTruth']) {
      validateTruthField(record, field, rowNumber, errors);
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
      const imageBytes = fs.readFileSync(imagePath);
      const actual = sha256Buffer(imageBytes);
      if (actual !== record.sha256) {
        errors.push(error('CORPUS_CHECKSUM', `Row ${rowNumber} sha256 does not match the file content.`, rowNumber));
      }
      if (expectedEvidenceClass === EVIDENCE_CLASS_PHYSICAL) {
        if (syntheticFingerprints.has(actual)) {
          errors.push(error(
            'CORPUS_SYNTHETIC_FIXTURE',
            `Row ${rowNumber} image bytes match a known synthetic fixture fingerprint.`,
            rowNumber,
          ));
        }
        if (imageBytes.includes(Buffer.from(SYNTHETIC_IMAGE_MARKER, 'latin1'))) {
          errors.push(error(
            'CORPUS_SYNTHETIC_MARKER',
            `Row ${rowNumber} image contains the synthetic fixture marker.`,
            rowNumber,
          ));
        }
        const dimensions = imageDimensions(imageBytes);
        if (!dimensions) {
          errors.push(error(
            'CORPUS_IMAGE_DIMENSIONS_INVALID',
            `Row ${rowNumber} image dimensions cannot be read for a physical-validation fixture.`,
            rowNumber,
          ));
        } else if (dimensions.width < MIN_PHYSICAL_IMAGE_DIMENSION || dimensions.height < MIN_PHYSICAL_IMAGE_DIMENSION) {
          errors.push(error(
            'CORPUS_IMAGE_TOO_SMALL',
            `Row ${rowNumber} image is ${dimensions.width}x${dimensions.height}; physical-validation images must be at least ${MIN_PHYSICAL_IMAGE_DIMENSION}x${MIN_PHYSICAL_IMAGE_DIMENSION}.`,
            rowNumber,
          ));
        }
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

  const evidenceClasses = new Set(rows.map((row) => (row.evidenceClass ?? '').toLowerCase()).filter(Boolean));
  if (evidenceClasses.size > 1) {
    errors.push(error(
      'CORPUS_EVIDENCE_CLASS_MIXED',
      `Manifest mixes evidence classes: ${[...evidenceClasses].join(', ')}. A dataset must declare one evidence class.`,
    ));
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

  // All identifier comparisons use the normalised key. The original manifest
  // value stays in each row for traceability. A case-only or whitespace-only
  // variation therefore cannot create an extra phone, printer, paper stock,
  // student or copier, and cannot add a distinct coverage combination.
  const copiers = distinctIdentifiers(degradedPhotocopy.map((row) => row.copier));
  if (degradedPhotocopy.some((row) => !normaliseIdentifier(row.copier))) {
    errors.push(error('CORPUS_COPIER_MISSING', 'Every degraded-photocopy record requires a non-empty copier identifier.'));
  }
  if (copiers.keys.size > 1) {
    errors.push(error('CORPUS_COPIER_MULTIPLE', `All degraded-photocopy records must use one copier; found ${copiers.keys.size}.`));
  }

  const students = distinctIdentifiers(core.map((row) => row.studentId));
  const phones = distinctIdentifiers(core.map((row) => row.phone));
  const lighting = distinctIdentifiers(core.map((row) => row.lighting));
  const instruments = distinctIdentifiers(core.map((row) => row.instrument));
  const printers = distinctIdentifiers(core.map((row) => row.printer));
  const papers = distinctIdentifiers(core.map((row) => row.paper));
  const combinations = new Set(core.map((row) => [
    normaliseIdentifier(row.studentId),
    normaliseIdentifier(row.phone),
    normaliseIdentifier(row.lighting),
    normaliseIdentifier(row.instrument),
  ].join('|')));

  if (students.keys.size !== CORE_STUDENTS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_STUDENTS} anonymised students; found ${students.keys.size}.`));
  if (phones.keys.size !== CORE_PHONES) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_PHONES} phones; found ${phones.keys.size}.`));
  if (lighting.keys.size !== CORE_LIGHTING) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_LIGHTING} lighting conditions; found ${lighting.keys.size}.`));
  if (instruments.keys.size !== CORE_INSTRUMENTS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires ${CORE_INSTRUMENTS} instruments; found ${instruments.keys.size}.`));
  if (printers.keys.size < CORE_PRINTERS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires at least ${CORE_PRINTERS} printers; found ${printers.keys.size}.`));
  if (papers.keys.size < CORE_PAPERS) errors.push(error('CORPUS_COVERAGE', `Core corpus requires at least ${CORE_PAPERS} paper stocks; found ${papers.keys.size}.`));
  if (combinations.size !== CORE_TOTAL) errors.push(error('CORPUS_COVERAGE', `Core corpus must cover every student x phone x lighting x instrument combination; found ${combinations.size} of ${CORE_TOTAL}.`));

  const identifierCollisions = [students, phones, lighting, instruments, printers, papers, copiers]
    .reduce((count, info) => count + info.collided.length, 0);

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      evidenceClass: expectedEvidenceClass,
      total: rows.length,
      core: core.length,
      degradedPhotocopy: degradedPhotocopy.length,
      degradedTilted: degradedTilted.length,
      copiers: copiers.keys.size,
      students: students.keys.size,
      phones: phones.keys.size,
      lighting: lighting.keys.size,
      instruments: instruments.keys.size,
      printers: printers.keys.size,
      papers: papers.keys.size,
      combinations: combinations.size,
      identifierCollisions,
    },
    rows,
    corpusDir: resolvedDir,
    manifestPath,
    manifestHash,
  };
}
