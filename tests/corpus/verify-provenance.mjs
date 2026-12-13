// B3.9 production provenance verifier.
// Reads the real governance files, a physical-classified corpus and an
// independent provenance-review JSON. It never writes to the real governance
// files or changes the collection release. Exit 0 only for
// PHYSICAL_VALIDATION_ACCEPTED; every other state exits 1.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCorpus } from './corpus-manifest.mjs';
import {
  STATES, datasetFromValidation, evaluatePhysicalValidation,
  readRealInstitutionalGate,
} from './human-provenance.mjs';

const TEST_FLAGS = new Set([
  '--test', '--test-mode', '--mock', '--trust-anchor', '--trust-anchors',
  '--verifier', '--allow-test', '--simulate-authorization',
]);

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');

function argValue(argv, name) {
  const index = argv.indexOf(name);
  if (index === -1) return null;
  const value = argv[index + 1];
  return value && !value.startsWith('--') ? value : null;
}

function print(result, extra = {}) {
  const payload = { ...extra, state: result.state, reasons: result.reasons };
  console.log(JSON.stringify(payload, null, 2));
}

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node tests/corpus/verify-provenance.mjs --corpus <dir> --review <review.json> [--authorization <envelope.json>] [--json]');
  console.log('Exit 0 only for PHYSICAL_VALIDATION_ACCEPTED. A production trust anchor and a valid signed institutional authorization are required.');
  process.exit(0);
}
if (args.some((arg) => TEST_FLAGS.has(arg))) {
  console.error('Test-mode or injected-authorization flags are not accepted by the production verifier.');
  process.exit(1);
}

const corpusDir = argValue(args, '--corpus');
const reviewPath = argValue(args, '--review');
const authorizationPath = argValue(args, '--authorization');
if (!corpusDir) {
  console.error('Missing --corpus. No provenance state was evaluated.');
  process.exit(1);
}

const preflight = validateCorpus({ corpusDir, repoRoot });
const dataset = preflight.ok ? datasetFromValidation(preflight) : null;
let review = null;
let reviewReadError = null;
if (reviewPath) {
  try {
    review = JSON.parse(fs.readFileSync(reviewPath, 'utf8'));
  } catch (error) {
    reviewReadError = error.message;
  }
}

let authorization = null;
let authorizationReadError = null;
if (authorizationPath) {
  try {
    authorization = JSON.parse(fs.readFileSync(authorizationPath, 'utf8'));
  } catch (error) {
    authorizationReadError = error.message;
  }
}

const institutional = readRealInstitutionalGate();
const result = evaluatePhysicalValidation({
  scope: 'production',
  preflight,
  review,
  dataset,
  authorization,
  allowTestRecord: false,
});

const extra = {
  manifestSha256: preflight.manifestHash ?? null,
  datasetFingerprint: dataset?.fingerprint ?? null,
  preflightOk: preflight.ok === true,
  preflightErrors: (preflight.errors ?? []).map((item) => item.code),
  institutional,
  authorizationStatus: result.authorizationStatus ?? null,
  reviewReadError,
  authorizationReadError,
};
if (args.includes('--json')) print(result, extra);
else {
  console.log(`STATE: ${result.state}`);
  for (const reason of result.reasons) console.log(`- ${reason}`);
  console.log(`MANIFEST: ${extra.manifestSha256 ?? 'n/a'}`);
  console.log(`DATASET FINGERPRINT: ${extra.datasetFingerprint ?? 'n/a'}`);
  console.log(`INSTITUTIONAL GATE: ${institutional.source} open=${institutional.openCount} approved=${institutional.approvedCount} releaseApproved=${institutional.releaseApproved}`);
  console.log(`AUTHORIZATION: ${extra.authorizationStatus ?? 'not_evaluated'}`);
}
process.exit(result.state === STATES.PHYSICAL_VALIDATION_ACCEPTED ? 0 : 1);
