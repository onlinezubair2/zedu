// Self-test for Rev4 G1.1: deterministic scrambled-set generation. Verifies
// reproducibility, section-order invariant, option/answer mapping, per-set
// seed derivation independence, quality guards, and cross-set invariants.
import { test, check, summaryAsync } from './_testkit.mjs';

const gen = await import('../src/services/exam-generation.js');

// Deterministic hash for tests (avoids crypto.subtle timing dependence).
const fnv = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `fnv:${h.toString(16)}`;
};

function mcq(itemId, section, answerIdx = 0, overrides = {}) {
  const opts = ['A', 'B', 'C', 'D'].map((l, i) => ({ optionId: `${itemId}-o${i}`, defaultLabel: l, text: `opt ${l} of ${itemId}` }));
  return {
    itemId, examId: 'exam-1', status: 'approved', type: 'MCQ_4', stem: `Stem ${itemId}`,
    section, marks: 1, options: opts, answerOptionIds: [opts[answerIdx].optionId],
    shuffle: { options: 'free' }, ...overrides,
  };
}

const EXAM = { id: 'exam-1', expectedTestId: '103', maxMarks: 0 };

function bank() {
  const qs = [];
  for (let i = 1; i <= 6; i += 1) qs.push(mcq(`b${i}`, 'B', i % 4));
  for (let i = 7; i <= 12; i += 1) qs.push(mcq(`c${i}`, 'C', i % 4));
  return qs;
}

test('validation: requires approved questions in both sections', () => {
  const noC = bank().filter((q) => q.section === 'B');
  const v = gen.validateGenerationInput(noC, EXAM, { setCount: 2 });
  check('missing section C rejected', v.ok === false && v.errors.some((e) => e.code === 'empty-section-C'));

  const unapproved = bank().map((q, i) => (i === 0 ? { ...q, status: 'pending' } : q));
  check('unapproved question rejected', gen.validateGenerationInput(unapproved, EXAM, { setCount: 1 }).ok === false);

  check('setCount 0 rejected', gen.validateGenerationInput(bank(), EXAM, { setCount: 0 }).ok === false);
  check('setCount 100 rejected', gen.validateGenerationInput(bank(), EXAM, { setCount: 100 }).ok === false);
  const none = mcq('x', 'B', 0, { answerOptionIds: [] });
  check('choice question without answer rejected',
    gen.validateGenerationInput([none, mcq('y', 'C')], EXAM, { setCount: 1 }).ok === false);
});

test('determinism: same master seed reproduces identical sets', async () => {
  const a = await gen.generateExam({ questions: bank(), exam: EXAM, setCount: 3, masterSeed: 42, hashFn: fnv });
  const b = await gen.generateExam({ questions: bank(), exam: EXAM, setCount: 3, masterSeed: 42, hashFn: fnv });
  check('ok', a.ok && b.ok);
  check('same sourceVersion', a.sourceVersion === b.sourceVersion);
  check('same set seeds', a.sets.map((s) => s.seed).join(',') === b.sets.map((s) => s.seed).join(','));
  check('same question orders', a.sets.map((s) => s.questionOrder.join(',')).join('|')
    === b.sets.map((s) => s.questionOrder.join(',')).join('|'));
  check('same keys', JSON.stringify(a.sets.map((s) => s.keyQuestions)) === JSON.stringify(b.sets.map((s) => s.keyQuestions)));
});

test('different master seeds generally differ', async () => {
  const a = await gen.generateExam({ questions: bank(), exam: EXAM, setCount: 1, masterSeed: 1, hashFn: fnv });
  const b = await gen.generateExam({ questions: bank(), exam: EXAM, setCount: 1, masterSeed: 999, hashFn: fnv });
  check('orders differ', a.sets[0].questionOrder.join(',') !== b.sets[0].questionOrder.join(','));
});

test('section-order invariant: all B before all C in every set', async () => {
  const r = await gen.generateExam({ questions: bank(), exam: EXAM, setCount: 5, masterSeed: 7, hashFn: fnv });
  check('ok', r.ok === true);
  let allGood = true;
  for (const s of r.sets) {
    const idxB = s.keyQuestions.map((k, i) => (k.section === 'B' ? i : -1)).filter((i) => i >= 0);
    const idxC = s.keyQuestions.map((k, i) => (k.section === 'C' ? i : -1)).filter((i) => i >= 0);
    if (Math.max(...idxB) > Math.min(...idxC)) allGood = false;
  }
  check('no interleave', allGood);
});

test('answer mapping: printed letter resolves to the correct option text', async () => {
  const qs = bank();
  const r = await gen.generateExam({ questions: qs, exam: EXAM, setCount: 1, masterSeed: 5, hashFn: fnv });
  const s = r.sets[0];
  let correct = true;
  for (const k of s.keyQuestions) {
    const q = qs.find((x) => x.itemId === k.itemId);
    const optOrder = s.optionOrders[k.itemId];
    // The stored correct optionIds must equal those at the printed letter(s).
    const printedLetters = k.answer.split(',');
    for (const letter of printedLetters) {
      const pos = letter.charCodeAt(0) - 65;
      const optId = optOrder[pos];
      if (!q.answerOptionIds.includes(optId)) correct = false;
    }
  }
  check('printed letters map to correct options', correct);
});

test('columns are contiguous 1..N via columnForPosition', async () => {
  const r = await gen.generateExam({ questions: bank(), exam: EXAM, setCount: 2, masterSeed: 3, hashFn: fnv });
  let ok = true;
  for (const s of r.sets) {
    s.keyQuestions.forEach((k, i) => {
      if (k.answerSheetColumn !== gen.columnForPosition(i + 1)) ok = false;
    });
  }
  check('columns contiguous', ok);
});

test('TRUE_FALSE options keep fixed order; pinned options keep order', async () => {
  const tf = {
    itemId: 'tf1', examId: 'exam-1', status: 'approved', type: 'TRUE_FALSE', stem: 'T?', section: 'B', marks: 1,
    options: [{ optionId: 't', defaultLabel: 'A', text: 'True' }, { optionId: 'f', defaultLabel: 'B', text: 'False' }],
    answerOptionIds: ['t'], shuffle: { options: 'free' },
  };
  const pinned = mcq('pin1', 'B', 0, { shuffle: { options: 'pinned', pinReason: 'all-of-the-above' } });
  const cq = mcq('c1', 'C', 0);
  const r = await gen.generateExam({ questions: [tf, pinned, cq], exam: EXAM, setCount: 1, masterSeed: 11, hashFn: fnv });
  check('ok', r.ok === true);
  const s = r.sets[0];
  check('TRUE_FALSE order fixed [t,f]', s.optionOrders.tf1.join(',') === 't,f');
  check('pinned order fixed', s.optionOrders.pin1.join(',') === 'pin1-o0,pin1-o1,pin1-o2,pin1-o3');
});

test('groups move together and keep sorted order', async () => {
  const g1 = mcq('g1a', 'B', 0, { groupId: 'passage' });
  const g2 = mcq('g1b', 'B', 0, { groupId: 'passage' });
  const other = [1, 2, 3].map((i) => mcq(`o${i}`, 'B', 0));
  const cq = mcq('c1', 'C', 0);
  const r = await gen.generateExam({ questions: [g1, g2, ...other, cq], exam: EXAM, setCount: 1, masterSeed: 9, hashFn: fnv });
  const order = r.sets[0].questionOrder;
  const iA = order.indexOf('g1a');
  const iB = order.indexOf('g1b');
  check('group adjacent', Math.abs(iA - iB) === 1);
  check('group in sorted order (g1a before g1b)', iA < iB);
});

test('per-set seed derivation is independent (adding a set does not perturb earlier sets)', () => {
  const s0a = gen.deriveSetSeed(123, 0, 0);
  const s0b = gen.deriveSetSeed(123, 0, 0);
  const s1 = gen.deriveSetSeed(123, 1, 0);
  check('deterministic', s0a === s0b);
  check('distinct per index', s0a !== s1);
});

test('cross-set invariants: identical multiset, marks, unique sets', async () => {
  const r = await gen.generateExam({ questions: bank(), exam: EXAM, setCount: 4, masterSeed: 21, hashFn: fnv });
  check('ok', r.ok === true);
  const multisets = new Set(r.sets.map((s) => [...s.questionOrder].sort().join('|')));
  check('identical multiset across sets', multisets.size === 1);
  const totals = new Set(r.sets.map((s) => s.keyQuestions.reduce((a, k) => a + k.marks, 0)));
  check('equal total marks', totals.size === 1);
  const setNums = new Set(r.sets.map((s) => s.set));
  check('unique set numbers', setNums.size === r.sets.length);
  check('set numbers 01..', r.sets[0].set === '01' && r.sets[3].set === '04');
  check('all share one testId', new Set(r.sets.map((s) => s.testId)).size === 1);
});

test('a degenerate single-question-per-section case works', async () => {
  const r = await gen.generateExam({
    questions: [mcq('b1', 'B', 0), mcq('c1', 'C', 0)], exam: EXAM, setCount: 2, masterSeed: 4, hashFn: fnv,
  });
  check('ok', r.ok === true);
  check('two sets', r.sets.length === 2);
  check('each set two questions', r.sets.every((s) => s.keyQuestions.length === 2));
});

test('sourceVersion changes when content changes (seed unchanged)', async () => {
  const base = bank();
  const a = await gen.generateExam({ questions: base, exam: EXAM, setCount: 1, masterSeed: 33, hashFn: fnv });
  const edited = base.map((q) => (q.itemId === 'b1' ? { ...q, stem: 'Changed stem' } : q));
  const b = await gen.generateExam({ questions: edited, exam: EXAM, setCount: 1, masterSeed: 33, hashFn: fnv });
  check('sourceVersion differs', a.sourceVersion !== b.sourceVersion);
  check('same masterSeed stored', a.masterSeed === b.masterSeed);
});

await summaryAsync();
process.exit(process.exitCode || 0);
