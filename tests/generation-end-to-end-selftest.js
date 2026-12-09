// Self-test for Rev4 G1.7: end-to-end generation pipeline (service level).
// Proves the full path works together: approved questions -> deterministic
// generation -> DOCX paper + bubble-sheet plan -> atomic save -> retrieval via
// the existing key path. Also asserts security/consistency guards from the plan.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { EvalBeeClone, openEvalBeeClone } = await import('../src/db/evalbee-clone.js');
const gen = await import('../src/services/exam-generation.js');
const paper = await import('../src/services/question-paper-docx.js');
const bubbles = await import('../src/services/bubble-sheet-generation.js');
const gs = await import('../src/services/generation-search.js');
const billing = await import('../src/services/billing.js');
const { selectKeyForSheet } = await import('../src/services/key-selection.js');
const { unzipSync } = await import('fflate');

const DB = 'EvalBeeClone';
async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return `fnv:${h.toString(16)}`; };

function mcq(itemId, section) {
  const opts = ['A', 'B', 'C', 'D'].map((l, i) => ({ optionId: `${itemId}-o${i}`, defaultLabel: l, text: `${itemId} option ${l}` }));
  return {
    itemId, examId: 'exam-1', status: 'approved', type: 'MCQ_4', stem: `Stem ${itemId}`, section, marks: 1,
    options: opts, answerOptionIds: [opts[0].optionId], shuffle: { options: 'free' },
  };
}

test('end-to-end generation pipeline (sequential)', async () => {
  const questions = [mcq('b1', 'B'), mcq('b2', 'B'), mcq('c1', 'C'), mcq('c2', 'C')];
  const exam = { id: 'exam-1', name: 'Midterm', expectedTestId: '103', maxMarks: 4, classId: 'c1' };

  // Generate 2 sets.
  const g = await gen.generateExam({ questions, exam, setCount: 2, masterSeed: 1234, hashFn: fnv });
  check('generation ok', g.ok === true);
  check('two sets', g.sets.length === 2);

  // DOCX for each set.
  const artifacts = [];
  for (const s of g.sets) {
    const model = paper.buildRenderModel(g, s.set, { institution: { name: 'Zedu Institute' }, exam: { name: 'Midterm', maxMarks: 4 } });
    const docx = paper.renderQuestionPaperDocx(model);
    check(`set ${s.set} docx valid zip`, Boolean(unzipSync(docx)['word/document.xml']));
    artifacts.push({ set: s.set, artifactType: 'question-paper-docx', blob: docx, byteLength: docx.length, sha256: fnv(String(docx.length)) });
    const art = 'fake-bubble-pdf';
    artifacts.push({ set: s.set, artifactType: 'bubble-sheet-pdf', blob: new Uint8Array([37, 80, 68, 70]), byteLength: 4, sha256: fnv(art) });
  }

  // Bubble-sheet plan: QR off by default.
  const plan = bubbles.planBubbleSheets({ sets: g.sets, templateKey: 'tpl-ADM-S50-v1', examId: 'exam-1' });
  check('bubble sheet per set', plan.sheets.length === 2);
  check('QR off by default', plan.qrEnabled === false && plan.sheets.every((s) => s.qrPayload === null));

  // Native keys.
  const keySets = g.sets.map((s) => ({
    id: `keyset-${g.masterSeed}-${s.set}`, examId: 'exam-1', set: s.set, testId: s.testId,
    negative: false, negativeValue: null,
    questions: s.keyQuestions.map((k) => ({ id: k.id, type: k.type, answerSheetColumn: k.answerSheetColumn, answer: k.answer, marks: k.marks })),
  }));

  // Atomic save.
  await freshDb();
  const db = await openEvalBeeClone();
  await db.saveGeneratedExam({
    exam, keySets,
    generation: {
      generationId: 'gen-1', examId: 'exam-1', institutionId: 'inst-1', ownerUserId: 'u-1',
      testId: g.testId, setCount: 2, algorithmVersion: g.algorithmVersion, sourceVersion: g.sourceVersion,
      sets: g.sets.map((s) => ({ set: s.set, seed: s.seed, algorithmVersion: s.algorithmVersion })),
      contentSnapshot: g.contentSnapshot, qrEnabled: false,
    },
    artifacts,
  });
  const stored = await db.getKeySetsByExam('exam-1');
  check('both sets retrievable', stored.length === 2);
  check('key selection resolves a sheet', selectKeyForSheet(stored, { set: '02', testId: '103' }, { expectedTestId: '103' }).key.set === '02');

  // Lock: committed generation refuses protected edits.
  const generation = await db.getGeneration('gen-1');
  let locked = false;
  try { gs.assertGenerationMutable(generation, { testId: '999' }); } catch { locked = true; }
  check('committed generation locked', locked);

  // Shadow billing: 2 sets x 4 questions = 8 placements, never billed.
  const usage = billing.buildUsageRecord({ sets: g.sets, uniqueQuestionCount: 4 }, billing.DEFAULT_BILLING_FLAGS);
  check('shadow placements = 8', usage.billableQuestionPlacements === 8);
  check('usage shadow, not billed', usage.billingState === 'shadow-metered');

  // Re-download plan uses frozen seeds.
  const storedArtifacts = await db.getArtifactsByGeneration('gen-1');
  const planRd = gs.buildRedownloadPlan(generation, storedArtifacts);
  check('redownload uses stored seed', planRd.sets[0].seed === g.sets[0].seed);
  check('redownload has paper artifact', Boolean(planRd.sets[0].questionPaperArtifactId));

  // Re-run generation with the same seed reproduces the exact set maps.
  const g2 = await gen.generateExam({ questions, exam, setCount: 2, masterSeed: 1234, hashFn: fnv });
  check('reproducible question orders', g.sets.map((s) => s.questionOrder.join(',')).join('|') === g2.sets.map((s) => s.questionOrder.join(',')).join('|'));

  await db.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
