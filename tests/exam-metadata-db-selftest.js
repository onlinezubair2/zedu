// Self-test for the metadata M01 data model and v2->v3 migration (Stage 3a).
// Uses fake-indexeddb so a real upgrade path is exercised (old rows preserved,
// examTypes store created + seeded, occurrence numbers never recycled).
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

// Import AFTER fake-indexeddb is installed globally.
const { openVersionedDB, Database } = await import('../src/db/migration-runner.js');
const { EvalBeeClone, STORES } = await import('../src/db/evalbee-clone.js');
const meta = await import('../src/utils/exam-metadata.js');

let dbCounter = 0;
function uniqueName() { return `TestClone_${Date.now()}_${dbCounter++}`; }

// Build a v2 database (old schema = no examTypes store) and insert legacy rows.
async function makeV2(name) {
  const v2Stores = STORES.filter((s) => s.name !== 'examTypes');
  const db = await openVersionedDB({
    name,
    version: 2,
    stores: v2Stores,
    migrations: [
      { to: 1, name: 'initial', upgrade() {} },
      // v2 had no metadata store/migration
    ],
  });
  // Insert a legacy exam and result directly.
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['exams', 'results'], 'readwrite');
    tx.objectStore('exams').put({ id: 'exam-legacy', name: 'Legacy', maxMarks: 10, classId: 'c1' });
    tx.objectStore('results').put({
      id: 'res-legacy', examId: 'exam-legacy', rollNumber: '000001', status: 'complete',
      reads: [{ questionId: 1, fills: { A: 0.3 }, confidences: { A: 0.99 }, states: { A: 'marked' } }],
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

test('v2 -> v3 migration preserves legacy exams and results', async () => {
  const name = uniqueName();
  await makeV2(name);

  // Now open through the real EvalBeeClone class (version 3) on the same DB name.
  const clone = new EvalBeeClone();
  clone.def = { ...clone.def, name }; // point at the test DB
  await clone.open();
  await clone.seedExamTypes();

  const exams = await clone.getAllExams();
  check('legacy exam preserved', exams.some((e) => e.id === 'exam-legacy'));
  const res = await clone.getResult('res-legacy');
  check('legacy result preserved', res && res.id === 'res-legacy');
  check('legacy result reads expanded', res.reads.length === 1 && res.reads[0].option === 'A');
  await clone.close();
});

test('examTypes store is created and seeded with 1-9', async () => {
  const name = uniqueName();
  await makeV2(name);
  const clone = new EvalBeeClone();
  clone.def = { ...clone.def, name };
  await clone.open();
  await clone.seedExamTypes();
  const types = await clone.getExamTypes();
  check('9 types seeded', types.length === 9);
  check('codes 1..9', types.map((t) => t.code).join(',') === '1,2,3,4,5,6,7,8,9');
  check('type 1 is CATS', /CATS/.test(types[0].label));
  await clone.close();
});

test('seeding is idempotent', async () => {
  const name = uniqueName();
  await makeV2(name);
  const clone = new EvalBeeClone();
  clone.def = { ...clone.def, name };
  await clone.open();
  await clone.seedExamTypes();
  await clone.seedExamTypes();
  const types = await clone.getExamTypes();
  check('still 9 after reseed', types.length === 9);
  await clone.close();
});

test('setExamTypeLabel edits without duplicating', async () => {
  const name = uniqueName();
  await makeV2(name);
  const clone = new EvalBeeClone();
  clone.def = { ...clone.def, name };
  await clone.open();
  await clone.seedExamTypes();
  await clone.setExamTypeLabel(6, 'Practical Exam');
  const types = await clone.getExamTypes();
  check('still 9 types', types.length === 9);
  check('code 6 relabelled', types.find((t) => t.code === 6).label === 'Practical Exam');
  await clone.close();
});

test('occurrence numbers: next free, never recycled when cancelled', async () => {
  const name = uniqueName();
  await makeV2(name);
  const clone = new EvalBeeClone();
  clone.def = { ...clone.def, name };
  await clone.open();
  await clone.seedExamTypes();

  check('first number for type 1 is 0', (await clone.nextExamNumber(1)) === 0);
  // Create exam 1-00
  await clone.createExam({ id: 'e1', name: 'CATS', examType: 1, examNumber: 0 });
  check('next for type 1 is 1', (await clone.nextExamNumber(1)) === 1);
  await clone.createExam({ id: 'e2', name: 'CATS 2', examType: 1, examNumber: 1 });
  // Cancel e2; its number must NOT be reused.
  await clone.cancelExam('e2');
  check('cancelled number 1 not reused', (await clone.nextExamNumber(1)) === 2);
  // Different type is independent.
  check('type 2 starts at 0', (await clone.nextExamNumber(2)) === 0);
  await clone.close();
});

test('new exam carries recordId and cancelled=false by default', async () => {
  const name = uniqueName();
  await makeV2(name);
  const clone = new EvalBeeClone();
  clone.def = { ...clone.def, name };
  await clone.open();
  await clone.seedExamTypes();
  await clone.createExam({ id: 'eX', name: 'X', examType: 3, examNumber: 0 });
  const exams = await clone.getAllExams();
  const e = exams.find((x) => x.id === 'eX');
  check('recordId set', e.recordId === 'eX');
  check('not cancelled', e.cancelled === false);
  await clone.close();
});

test('result stores metadata snapshot + correction audit defaults', async () => {
  const name = uniqueName();
  await makeV2(name);
  const clone = new EvalBeeClone();
  clone.def = { ...clone.def, name };
  await clone.open();
  await clone.seedExamTypes();
  await clone.createExam({ id: 'examM', name: 'M', examType: 1, examNumber: 2 });
  await clone.createResult({
    id: 'rm', examId: 'examM', rollNumber: '000002', metadata: { examCode: '1-02', paperSet: 'A' },
    reads: [{ questionId: 1, option: 'A', fillRatio: 0.3, confidence: 0.99, state: 'marked' }],
    status: 'complete',
  });
  const r = await clone.getResult('rm');
  check('metadata snapshot stored', r.metadata && r.metadata.examCode === '1-02');
  check('corrections array default', Array.isArray(r.metadataCorrections) && r.metadataCorrections.length === 0);
  await clone.close();
});

test('exam-metadata helpers validate dates, codes, ranges', () => {
  check('leap 2028 valid 29 Feb', meta.validateExamDate({ ddTens: 2, ddUnits: 9, mmTens: 0, mmUnits: 2, yyTens: 2, yyUnits: 8 }).ok === true);
  check('2027 29 Feb invalid', meta.validateExamDate({ ddTens: 2, ddUnits: 9, mmTens: 0, mmUnits: 2, yyTens: 2, yyUnits: 7 }).ok === false);
  check('month 13 invalid', meta.validateExamDate({ ddTens: 0, ddUnits: 1, mmTens: 1, mmUnits: 3, yyTens: 2, yyUnits: 6 }).ok === false);
  check('year 2025 out of range', meta.validateExamDate({ ddTens: 0, ddUnits: 1, mmTens: 0, mmUnits: 1, yyTens: 2, yyUnits: 5 }).ok === false);
  check('exam code 1-02', meta.buildExamCode(1, 2) === '1-02');
  check('exam code 9-99', meta.buildExamCode(9, 99) === '9-99');
  check('subject 999 valid', meta.isValidSubjectCode(999) === true);
  check('class 12 valid', meta.isValidClassSemester('12') === true);
  check('paper set Z valid', meta.isValidPaperSet('Z') === true);
});

test('deriveTestIdFromProfile: deterministic 3-digit id from type + number', () => {
  check('type 1 num 0 -> 100', meta.deriveTestIdFromProfile({ examType: 1, examNumber: 0 }) === '100');
  check('type 4 num 5 -> 405', meta.deriveTestIdFromProfile({ examType: 4, examNumber: 5 }) === '405');
  check('type 9 num 99 -> 999', meta.deriveTestIdFromProfile({ examType: 9, examNumber: 99 }) === '999');
  check('type 3 num 7 -> 307 (padded)', meta.deriveTestIdFromProfile({ examType: 3, examNumber: 7 }) === '307');
  check('type 4 num 76 -> 476', meta.deriveTestIdFromProfile({ examType: 4, examNumber: 76 }) === '476');
  check('invalid type -> null', meta.deriveTestIdFromProfile({ examType: 0, examNumber: 0 }) === null);
  check('invalid number -> null', meta.deriveTestIdFromProfile({ examType: 4, examNumber: 100 }) === null);
  check('missing profile -> null', meta.deriveTestIdFromProfile({}) === null);
});

await summaryAsync();
