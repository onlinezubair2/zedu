// B3.6 synthetic governance and corpus simulation self-test.
// All generated fixtures are synthetic. The real register and release checklist
// are read only and must remain OPEN/BLOCKED.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test, check, summary } from './_testkit.mjs';
import { parseCsv } from './corpus/corpus-manifest.mjs';
import {
  CORPUS_DIR, REAL_CHECKLIST_PATH, REAL_OD_PATH, REQUIRED_RECORDS,
  SIM_ROOT, assertRealGovernanceBlocked, assertRealGovernanceUnchanged,
  evaluateScenario, generateSyntheticCorpus, loadSimulationRecords,
  runManifestNegativeCases, runScoringCases, runSimulation,
  runSyntheticRecognition, snapshotRealGovernance, validateRecordSchema,
  validateSyntheticCorpus,
} from './corpus/synthetic-governance/simulation.mjs';
import {
  REAL_RELEASE_BLOCKED, SIM_NOTICE, SIM_RELEASE_APPROVED,
  SIM_RELEASE_BLOCKED, SIM_SIGNATURE,
} from './corpus/synthetic-governance/od-data.mjs';

let simulation = null;
function ensureSimulation() {
  if (!simulation) simulation = runSimulation();
  return simulation;
}

function findCase(cases, name) {
  return cases.find((item) => item.name === name);
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

test('synthetic approval records have a complete schema', () => {
  const records = loadSimulationRecords();
  const schema = validateRecordSchema(records);
  check('thirteen synthetic records load', Object.keys(records).length === REQUIRED_RECORDS.length);
  check('record schema passes', schema.ok === true);
  check('every record has the mandatory notice', Object.values(records).every((record) => record.text.includes(SIM_NOTICE)));
  check('every record has the simulated signature marker', Object.values(records).every((record) => record.text.includes(SIM_SIGNATURE)));
  check('every record uses fictional role labels', Object.values(records).every((record) => record.text.includes('TEST PERSON')));
});

test('real governance remains OPEN and BLOCKED', () => {
  const real = assertRealGovernanceBlocked();
  check('real OD register has thirteen OPEN decisions', real.openCount === 13);
  check('real OD register has zero APPROVED decisions', real.approvedCount === 0);
  check('real release checklist is blocked', real.blocked === true);
  check('real governance assertion passes', real.ok === true);
});

test('complete simulated approval scenario releases the simulation only', () => {
  const result = evaluateScenario();
  check('complete scenario passes', result.ok === true);
  check('simulation release is explicit', result.release === SIM_RELEASE_APPROVED);
  check('real release remains blocked', result.realRelease === REAL_RELEASE_BLOCKED);
});

test('each missing required synthetic record blocks the simulation', () => {
  for (const definition of REQUIRED_RECORDS) {
    const result = evaluateScenario({ missingRecords: [definition.id] });
    check(`${definition.id} missing blocks release`, result.ok === false && result.release === SIM_RELEASE_BLOCKED);
    check(`${definition.id} missing reason is recorded`, result.reasons.some((reason) => reason.includes(definition.id)));
  }
});

test('expired simulated approvals block the simulation', () => {
  const result = evaluateScenario({ now: '2028-06-01' });
  check('expired approvals block release', result.ok === false && result.release === SIM_RELEASE_BLOCKED);
  check('expiry reason is recorded', result.reasons.some((reason) => reason.includes('expired')));
});

test('conflicting synthetic conditions block the simulation', () => {
  const records = loadSimulationRecords();
  records.SIM_12 = {
    ...records.SIM_12,
    text: `${records.SIM_12.text}\nCONFLICTING CONDITION: REAL COLLECTION AUTHORIZED\n`,
  };
  const result = evaluateScenario({ records });
  check('conflicting conditions block release', result.ok === false && result.release === SIM_RELEASE_BLOCKED);
  check('conflict reason is recorded', result.reasons.some((reason) => reason.includes('conflicting')));
});

test('invalid synthetic evidence blocks the simulation', () => {
  const records = loadSimulationRecords();
  records.SIM_03 = {
    ...records.SIM_03,
    text: `${records.SIM_03.text}\nEVIDENCE STATUS: INVALID\n`,
  };
  const result = evaluateScenario({ records });
  check('invalid evidence blocks release', result.ok === false && result.release === SIM_RELEASE_BLOCKED);
  check('invalid evidence reason is recorded', result.reasons.some((reason) => reason.includes('invalid')));
});

test('synthetic evidence cannot be offered to the real release gate', () => {
  const result = evaluateScenario({ externalSyntheticEvidence: true });
  check('external synthetic evidence blocks the simulation', result.ok === false && result.release === SIM_RELEASE_BLOCKED);
  check('real governance remains blocked', assertRealGovernanceBlocked().ok === true);
});

test('synthetic corpus composition and external gate validation', () => {
  const sim = ensureSimulation();
  check('sixty synthetic fixtures generated', sim.generated.rows === 60);
  check('canonical fixtures remain in the simulation directory', sim.generated.dir === CORPUS_DIR && CORPUS_DIR.startsWith(SIM_ROOT));
  check('inside-repository simulation corpus is rejected', sim.gate.inside.ok === false && sim.gate.inside.errors.some((item) => item.code === 'CORPUS_DIR_INSIDE_REPO'));
  check('production gate rejects the external synthetic copy', sim.gate.productionExternal.ok === false && sim.gate.productionExternal.errors.some((item) => item.code === 'CORPUS_EVIDENCE_CLASS_SYNTHETIC'));
  check('synthetic runner accepts the external synthetic copy', sim.gate.syntheticExternal.ok === true);
  check('gate counts 40 core', sim.gate.syntheticExternal.stats.core === 40);
  check('gate counts 10 photocopies', sim.gate.syntheticExternal.stats.degradedPhotocopy === 10);
  check('gate counts 10 tilted captures', sim.gate.syntheticExternal.stats.degradedTilted === 10);
  check('gate counts one simulated copier', sim.gate.syntheticExternal.stats.copiers === 1);
  check('gate counts five synthetic participants', sim.gate.syntheticExternal.stats.students === 5);
  check('gate counts two synthetic phones', sim.gate.syntheticExternal.stats.phones === 2);
  check('gate counts two synthetic printers', sim.gate.syntheticExternal.stats.printers === 2);
  check('gate counts two synthetic papers', sim.gate.syntheticExternal.stats.papers === 2);
  check('gate counts all 40 combinations', sim.gate.syntheticExternal.stats.combinations === 40);
});

test('synthetic manifest is complete, hashed and truth-valid', () => {
  ensureSimulation();
  const manifest = parseCsv(fs.readFileSync(path.join(CORPUS_DIR, 'manifest.csv'), 'utf8'));
  const header = manifest.shift();
  const rows = manifest.filter((row) => row.length > 1 || (row[0] ?? '').trim() !== '');
  const fileIndex = header.indexOf('file');
  const shaIndex = header.indexOf('sha256');
  const truthIndex = header.indexOf('adjudicatedTruth');
  const categoryIndex = header.indexOf('category');
  const copierIndex = header.indexOf('copier');
  check('manifest has sixty data rows', rows.length === 60);
  check('manifest has required file/sha/truth columns', fileIndex >= 0 && shaIndex >= 0 && truthIndex >= 0);
  check('all filenames are explicitly synthetic', rows.every((row) => row[fileIndex].startsWith('SYN-')));
  check('all referenced image files exist', rows.every((row) => fs.existsSync(path.join(CORPUS_DIR, row[fileIndex]))));
  check('all hashes are lowercase SHA-256', rows.every((row) => /^[a-f0-9]{64}$/.test(row[shaIndex])));
  check('all hashes match the actual image bytes', rows.every((row) => sha256(fs.readFileSync(path.join(CORPUS_DIR, row[fileIndex]))) === row[shaIndex]));
  check('all truths contain exactly 25 tokens', rows.every((row) => row[truthIndex].split(',').map((token) => token.trim()).filter(Boolean).length === 25));
  check('exactly forty core rows', rows.filter((row) => row[categoryIndex] === 'core').length === 40);
  check('exactly ten photocopy rows', rows.filter((row) => row[categoryIndex] === 'degraded-photocopy').length === 10);
  check('exactly ten tilted rows', rows.filter((row) => row[categoryIndex] === 'degraded-tilted').length === 10);
  check('all photocopies use one simulated copier', rows.filter((row) => row[categoryIndex] === 'degraded-photocopy').every((row) => row[copierIndex] === 'SYN-COPIER-01'));
  const firstImage = fs.readFileSync(path.join(CORPUS_DIR, rows[0][fileIndex]));
  check('synthetic image has a PNG signature', firstImage.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])));
  check('synthetic image embeds the synthetic label', firstImage.toString('latin1').includes('SYNTHETIC - NOT A REAL INSTITUTIONAL RECORD - NOT VALID FOR DATA COLLECTION'));
});

test('negative manifest cases fail the real gate', () => {
  const sim = ensureSimulation();
  const expected = [
    ['malformed truth', ['CORPUS_TRUTH_LENGTH', 'CORPUS_TRUTH_TOKEN']],
    ['missing image', ['CORPUS_FILE_MISSING']],
    ['image integrity failure', ['CORPUS_CHECKSUM']],
    ['invalid manifest metadata', ['CORPUS_METADATA']],
    ['copier diversity violation', ['CORPUS_COPIER_MULTIPLE']],
    ['path traversal', ['CORPUS_FILE_PATH']],
  ];
  for (const [name, codes] of expected) {
    const item = findCase(sim.negativeManifest, name);
    check(`${name} is rejected`, Boolean(item) && item.ok === false && codes.some((code) => item.errors.includes(code)));
  }
  const symlink = findCase(sim.negativeManifest, 'symlink escape');
  if (symlink?.skipped) {
    console.log(`SKIP synthetic symlink escape: ${symlink.reason}`);
  } else {
    check('symlink escape is rejected', Boolean(symlink) && symlink.errors.includes('CORPUS_FILE_PATH'));
  }
});

test('scoring edge cases preserve denominators and reject malformed reads', () => {
  const sim = ensureSimulation();
  const allCorrect = findCase(sim.scoring, 'all correct');
  const oneWrong = findCase(sim.scoring, 'one incorrect mark');
  const manyWrong = findCase(sim.scoring, 'multiple incorrect marks');
  const missing = findCase(sim.scoring, 'missing question reads');
  const partial = findCase(sim.scoring, 'partial option reads');
  const review = findCase(sim.scoring, 'review-routed marks');
  check('all correct is 100/100', allCorrect.total === 100 && allCorrect.correct === 100);
  check('one wrong mark is 98/100', oneWrong.total === 100 && oneWrong.correct === 98);
  check('multiple wrong marks are 94/100', manyWrong.total === 100 && manyWrong.correct === 94);
  check('missing questions stay in the denominator', missing.total === 100 && missing.correct === 92 && missing.questionsMissing === 2);
  check('partial option reads stay in the denominator', partial.total === 100 && partial.correct === 97);
  check('review marks stay in the denominator', review.total === 100 && review.correct === 96 && review.review === 4 && review.questionsReview === 1);
  check('duplicate reads are rejected', findCase(sim.scoring, 'duplicate reads')?.error === 'SCORING_DUPLICATE_READ');
  check('unknown options are rejected', findCase(sim.scoring, 'unknown option identifier')?.error === 'SCORING_UNKNOWN_OPTION');
  check('unknown questions are rejected', findCase(sim.scoring, 'unknown question identifier')?.error === 'SCORING_UNKNOWN_QUESTION');
  check('invalid read states are rejected', findCase(sim.scoring, 'invalid read state')?.error === 'SCORING_INVALID_STATE');
});

test('synthetic recognition-to-scoring cannot inflate incomplete accuracy', () => {
  const sim = ensureSimulation();
  check('clean synthetic recognition is 100/100', sim.recognition.clean.total === 100 && sim.recognition.clean.correct === 100);
  check('incomplete recognition keeps 100 marks', sim.recognition.incomplete.total === 100);
  check('incomplete recognition scores 80 marks', sim.recognition.incomplete.correct === 80);
  check('incomplete recognition reports five missing questions', sim.recognition.incomplete.questionsMissing === 5);
  check('incomplete recognition remains 80 percent', sim.recognition.incomplete.accuracy === 0.8);
});

test('simulation isolation and real-governance preservation', () => {
  const before = snapshotRealGovernance();
  const fresh = runSimulation();
  check('simulation release is approved only for simulation', fresh.finalSimulationRelease === SIM_RELEASE_APPROVED);
  check('real release remains blocked', fresh.finalRealRelease === REAL_RELEASE_BLOCKED);
  check('real governance remains blocked after simulation', fresh.realAfter.ok === true);
  check('real governance files are unchanged', assertRealGovernanceUnchanged(before) === true);
  check('simulation root is the isolated governance directory', SIM_ROOT.endsWith(path.join('tests', 'corpus', 'synthetic-governance')));
  check('simulation corpus is inside the simulation root', CORPUS_DIR.startsWith(SIM_ROOT));
  check('real OD register is outside the simulation root', !REAL_OD_PATH.startsWith(SIM_ROOT));
  check('real release checklist is outside the simulation root', !REAL_CHECKLIST_PATH.startsWith(SIM_ROOT));
  check('real OD register remains OPEN', assertRealGovernanceBlocked().openCount === 13);
  check('real release checklist remains blocked', fs.readFileSync(REAL_CHECKLIST_PATH, 'utf8').includes(REAL_RELEASE_BLOCKED));
  const leftovers = fs.readdirSync(os.tmpdir()).filter((name) => name.startsWith('zedu-b3-6-'));
  check('temporary simulation directories are cleaned up', leftovers.length === 0);
});

test('simulated decisions are not real approvals', () => {
  const records = loadSimulationRecords();
  const sim13 = records.SIM_13.text;
  const approvedRows = (sim13.match(/\| OD-\d\d \|.*APPROVED — SIMULATION ONLY/g) ?? []).length;
  check('all thirteen simulated decisions are approved only for simulation', approvedRows === 13);
  check('no synthetic record approves real collection', Object.values(records).every((record) => !record.text.includes('REAL COLLECTION RELEASE: APPROVED')));
  check('simulated release is explicitly synthetic', records.SIM_12.text.includes(SIM_RELEASE_APPROVED));
  check('simulated release states real collection is blocked', records.SIM_12.text.includes(REAL_RELEASE_BLOCKED));
  check('real OD register remains OPEN', assertRealGovernanceBlocked().openCount === 13);
  check('real release checklist remains blocked', assertRealGovernanceBlocked().blocked === true);
});

test('explicit simulation CLI entry point works without touching real governance', () => {
  const simulate = path.join(SIM_ROOT, 'simulate.mjs');
  const complete = spawnSync(process.execPath, [simulate, '--scenario=complete'], { encoding: 'utf8', timeout: 120000 });
  check('complete scenario exits successfully', complete.status === 0);
  check('complete scenario prints simulation approval', (complete.stdout ?? '').includes(SIM_RELEASE_APPROVED));
  check('complete scenario prints real collection block', (complete.stdout ?? '').includes(REAL_RELEASE_BLOCKED));
  check('complete scenario prints the synthetic notice', (complete.stdout ?? '').includes(SIM_NOTICE));
  const missing = spawnSync(process.execPath, [simulate, '--scenario=missing-ethics'], { encoding: 'utf8', timeout: 120000 });
  check('missing-ethics scenario exits successfully', missing.status === 0);
  check('missing-ethics scenario blocks the simulation', (missing.stdout ?? '').includes(SIM_RELEASE_BLOCKED));
  check('missing-ethics scenario keeps real collection blocked', (missing.stdout ?? '').includes(REAL_RELEASE_BLOCKED));
  const expired = spawnSync(process.execPath, [simulate, '--scenario=expired'], { encoding: 'utf8', timeout: 120000 });
  check('expired scenario blocks the simulation', (expired.stdout ?? '').includes(SIM_RELEASE_BLOCKED));
  const external = spawnSync(process.execPath, [simulate, '--scenario=external-evidence'], { encoding: 'utf8', timeout: 120000 });
  check('external-evidence scenario blocks the simulation', (external.stdout ?? '').includes(SIM_RELEASE_BLOCKED));
  check('real governance remains blocked after CLI', assertRealGovernanceBlocked().ok === true);
});

test('full simulation command validates the isolated corpus and gate', () => {
  const simulate = path.join(SIM_ROOT, 'simulate.mjs');
  const result = spawnSync(process.execPath, [simulate, '--scenario=all'], { encoding: 'utf8', timeout: 120000 });
  check('full simulation exits successfully', result.status === 0);
  check('full simulation prints record schema pass', (result.stdout ?? '').includes('Record schema: PASS'));
  check('full simulation prints synthetic corpus rows', (result.stdout ?? '').includes('Synthetic corpus rows: 60'));
  check('full simulation prints production external rejection', (result.stdout ?? '').includes('Gate production external: CORPUS_EVIDENCE_CLASS_SYNTHETIC'));
  check('full simulation prints synthetic external gate pass', (result.stdout ?? '').includes('Gate synthetic external: PASS'));
  check('full simulation prints real governance unchanged', (result.stdout ?? '').includes('Real governance unchanged: YES'));
  check('full simulation prints final simulation approval', (result.stdout ?? '').includes(`FINAL ${SIM_RELEASE_APPROVED}`));
  check('full simulation prints final real block', (result.stdout ?? '').includes(`FINAL ${REAL_RELEASE_BLOCKED}`));
  check('real governance remains blocked after full simulation', assertRealGovernanceBlocked().ok === true);
});

summary();
