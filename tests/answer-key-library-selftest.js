// Self-test for P2.9 answer-key library (CRUD, CSV import/export, capacity).
import { test, check, summaryAsync } from './_testkit.mjs';
import {
  saveKey, listKeys, loadKey, deleteKey, importKeysFromCsv, exportKeyToCsv,
  validateKey, numericCapacity, QUICK_SCAN_LIBRARY_ID,
} from '../src/services/answer-key-library.js';

// In-memory fake of the EvalBeeClone keySets API.
function fakeStore() {
  const rows = new Map();
  return {
    rows,
    async createKeySet(k) { rows.set(k.id, { ...k }); return { ...k }; },
    async getKeySet(id) { return rows.has(id) ? { ...rows.get(id) } : undefined; },
    async getKeySetsByExam(examId) {
      return [...rows.values()].filter((r) => r.examId === examId).map((r) => ({ ...r }));
    },
    async deleteKeySet(id) { rows.delete(id); },
  };
}

const key = (n = 3) => ({
  name: 'Test key',
  set: '01',
  negative: false,
  questions: Array.from({ length: n }, (_, i) => ({ id: i + 1, type: 'MCQ_4', answerSheetColumn: i + 1, answer: 'A' })),
});

test('saveKey creates and lists under the quick-scan library id', async () => {
  const store = fakeStore();
  const saved = await saveKey(store, key(3));
  check('saved has id', typeof saved.id === 'string');
  check('examId defaults to library id', saved.examId === QUICK_SCAN_LIBRARY_ID);
  const list = await listKeys(store);
  check('list has 1', list.length === 1);
});

test('loadKey returns the saved key', async () => {
  const store = fakeStore();
  const saved = await saveKey(store, key(2));
  const loaded = await loadKey(store, saved.id);
  check('loaded questions length', loaded.questions.length === 2);
});

test('deleteKey removes it', async () => {
  const store = fakeStore();
  const saved = await saveKey(store, key(1));
  await deleteKey(store, saved.id);
  const list = await listKeys(store);
  check('list empty after delete', list.length === 0);
});

test('saveKey rejects an empty key', async () => {
  const store = fakeStore();
  let threw = false;
  try { await saveKey(store, { questions: [] }); } catch { threw = true; }
  check('empty key rejected', threw === true);
});

test('importKeysFromCsv creates one key per set', async () => {
  const store = fakeStore();
  const csv = `set,id,type,answerSheetColumn,answer,negative
01,1,MCQ_4,1,A,
01,2,MCQ_4,2,B,
02,1,MCQ_4,1,C,
02,2,MCQ_4,2,D,`;
  const stored = await importKeysFromCsv(store, csv, { name: 'Imported' });
  check('two sets stored', stored.length === 2);
  check('set 01 present', stored.some((s) => s.set === '01'));
  check('set 02 present', stored.some((s) => s.set === '02'));
});

test('exportKeyToCsv round-trips', async () => {
  const store = fakeStore();
  const saved = await saveKey(store, key(2));
  const csv = exportKeyToCsv(saved);
  const body = csv.replace(/^\uFEFF/, ''); // strip UTF-8 BOM
  check('csv has header', body.startsWith('set,id,type'));
  check('csv has 2 data rows', body.trim().split(/\r?\n/).length === 3);
});

test('Test ID persists, imports from CSV, and round-trips', async () => {
  const store = fakeStore();
  const saved = await saveKey(store, { ...key(2), set: '05', testId: '123' });
  check('testId normalised to 3 digits', saved.testId === '123');
  const csv = exportKeyToCsv(saved);
  check('csv header has testId column', csv.replace(/^\uFEFF/, '').split(/\r?\n/)[0].split(',').includes('testId'));
  const imported = await importKeysFromCsv(store, csv, { name: 'R' });
  check('imported one key', imported.length === 1);
  check('imported testId preserved', imported[0].testId === '123');
  check('imported set preserved', imported[0].set === '05');
});

test('same set with different Test IDs form separate keys on import', async () => {
  const store = fakeStore();
  const csv = `set,id,type,answerSheetColumn,answer,negative,testId
05,1,MCQ_4,1,A,,123
05,2,MCQ_4,2,B,,123
05,1,MCQ_4,1,C,,456
05,2,MCQ_4,2,D,,456`;
  const stored = await importKeysFromCsv(store, csv, { name: 'multi' });
  check('two keys (same set, different testId)', stored.length === 2);
  check('has testId 123', stored.some((s) => s.testId === '123'));
  check('has testId 456', stored.some((s) => s.testId === '456'));
});

test('negative marking flag + value round-trips through CSV', async () => {
  const store = fakeStore();
  const saved = await saveKey(store, { ...key(2), set: '03', negative: true, negativeValue: 0.25 });
  check('negativeValue stored', saved.negativeValue === 0.25);
  const csv = exportKeyToCsv(saved);
  check('csv header has negativeValue column', csv.replace(/^\uFEFF/, '').split(/\r?\n/)[0].split(',').includes('negativeValue'));
  const imported = await importKeysFromCsv(store, csv, { name: 'neg' });
  check('one key', imported.length === 1);
  check('negative flag preserved', imported[0].negative === true);
  check('negativeValue preserved', imported[0].negativeValue === 0.25);
});

test('a positive negativeValue turns negative marking on when the flag was blank', async () => {
  const store = fakeStore();
  const csv = `set,id,type,answerSheetColumn,answer,negative,testId,negativeValue
07,1,MCQ_4,1,A,,,0.5`;
  const stored = await importKeysFromCsv(store, csv, { name: 'nv' });
  check('negative turned on', stored[0].negative === true);
  check('negativeValue 0.5', stored[0].negativeValue === 0.5);
});

test('validateKey requires question ids', () => {
  let threw = false;
  try { validateKey({ questions: [{ type: 'MCQ_4' }] }); } catch { threw = true; }
  check('missing id rejected', threw === true);
  check('valid key passes', validateKey(key(1)) === true);
});

test('numericCapacity compares needed blocks to preset capacity', () => {
  const numericQuestions = [
    { id: 1, type: 'NUMERICAL' }, { id: 2, type: 'DECIMAL' },
  ];
  const res = numericCapacity(numericQuestions, 'EVB-S50');
  check('needed 2', res.needed === 2);
  check('fits reported', typeof res.fits === 'boolean');
});

await summaryAsync();