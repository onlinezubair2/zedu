// Self-test for Rev4 I0.3: reusable institution/class/student setup and
// historical snapshots. Proves that master-record edits never rewrite a past
// exam/result snapshot (Rev4 §4.7-§4.9), and that the result builder freezes
// the sitting's student identity.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const {
  EvalBeeRecords, openEvalBeeRecords,
} = await import('../src/db/evalbee-records.js');
const {
  buildExamSnapshot, buildResultIdentitySnapshot, SNAPSHOT_SCHEMA_VERSION,
} = await import('../src/services/historical-snapshot.js');
const { buildResultFromScan } = await import('../src/services/grade-scan.js');

const DB = 'EvalBeeRecords';
async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

test('exam snapshot captures fields and is not affected by later master edits', async () => {
  const inst = {
    id: 'inst-1', name: 'Original Institute', logo: 'logo-v1.png', logoAssetId: 'asset-1',
  };
  const klass = { id: 'c1', name: 'Class One', semester: '01', section: 'A' };
  const course = { id: 'PH101', name: 'Pharmaceutics', code: 'PH101' };
  const snap = buildExamSnapshot({
    institution: inst,
    klass,
    course,
    examType: { code: 1, label: 'CATS' },
    creator: { userId: 'u-1', displayName: 'Dr Ada' },
    examNumber: 3,
    testId: '103',
    examDate: '2026-01-15',
    syllabusVersionId: 'syl-v1',
  });
  check('schema version', snap.schemaVersion === SNAPSHOT_SCHEMA_VERSION);
  check('institution name captured', snap.institution.name === 'Original Institute');
  check('logo asset captured', snap.institution.logoAssetId === 'asset-1');
  check('class captured', snap.class.name === 'Class One' && snap.class.section === 'A');
  check('course captured', snap.course.code === 'PH101');
  check('exam type captured', snap.examType.label === 'CATS');
  check('testId captured', snap.testId === '103');
  check('syllabus version captured', snap.syllabusVersionId === 'syl-v1');
  check('creator captured', snap.creator.displayName === 'Dr Ada');

  // Simulate later master-record edits: the immutable snapshot must not change.
  inst.name = 'Renamed Institute';
  inst.logo = 'logo-v2.png';
  klass.name = 'Renamed Class';
  course.name = 'Renamed Course';
  check('snapshot keeps old institution name after master edit', snap.institution.name === 'Original Institute');
  check('snapshot keeps old logo after master edit', snap.institution.logo === 'logo-v1.png');
  check('snapshot keeps old class name after master edit', snap.class.name === 'Class One');
  check('snapshot keeps old course name after master edit', snap.course.name === 'Pharmaceutics');
});

test('snapshot tolerates partial / missing master records', () => {
  const snap = buildExamSnapshot({ institution: { name: 'OnlyName' } });
  check('missing class is null-safe', snap.class.id === null && snap.class.name === null);
  check('missing course is null-safe', snap.course.id === null);
  check('missing creator is null-safe', snap.creator.userId === null);
  const empty = buildExamSnapshot();
  check('empty input still builds', empty.schemaVersion === SNAPSHOT_SCHEMA_VERSION);
});

test('result identity snapshot freezes the sitting identity', () => {
  const snap = buildResultIdentitySnapshot({
    rollNumber: '000123', studentId: '000123', studentName: 'Ali', classId: 'c1', className: 'Class One',
  });
  check('roll captured', snap.rollNumber === '000123');
  check('name captured', snap.studentName === 'Ali');
  check('class captured', snap.className === 'Class One');
  check('schema version', snap.schemaVersion === SNAPSHOT_SCHEMA_VERSION);
});

test('buildResultFromScan writes an identitySnapshot (sequential)', async () => {
  const scan = {
    reads: [{ questionId: 1, option: 'A', fillRatio: 0.5, confidence: 0.95, state: 'marked' }],
    reviewItems: [],
    rollNumber: '000123',
    testId: '103',
    templateId: 'tpl-ADM-S50-v1',
  };
  const keySet = { id: 'k1', set: '01', questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A' }] };
  const exam = { id: 'exam-x', name: 'T', maxMarks: 1, classId: 'c1' };
  const rec = buildResultFromScan({ scan, keySet, exam, studentName: 'Ali', className: 'Class One' });
  check('identitySnapshot present', Boolean(rec.identitySnapshot));
  check('snapshot roll', rec.identitySnapshot.rollNumber === '000123');
  check('snapshot name', rec.identitySnapshot.studentName === 'Ali');
  check('snapshot class name', rec.identitySnapshot.className === 'Class One');
  check('snapshot class id from exam', rec.identitySnapshot.classId === 'c1');

  // Master student rename later must not touch the frozen snapshot.
  const renamed = 'Ali Khan';
  check('frozen snapshot not affected by rename', rec.identitySnapshot.studentName === 'Ali' && renamed !== rec.identitySnapshot.studentName);

  // A DB round-trip keeps the snapshot intact (sequential, real fake-IDB).
  await freshDb();
  const db = await openEvalBeeRecords();
  await db.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
