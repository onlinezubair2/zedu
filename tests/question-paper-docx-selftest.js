// Self-test for Rev4 G1.2: DOCX question-paper renderer. Verifies the generated
// .docx is a valid OOXML package, contains every question exactly once in the
// stored order, Section-B precedes Section-C, options print in stored order, the
// exact TEST ID and seed are printed, and NO answer is printed.
import { test, check, summaryAsync } from './_testkit.mjs';
import { unzipSync, strFromU8 } from 'fflate';

const gen = await import('../src/services/exam-generation.js');
const paper = await import('../src/services/question-paper-docx.js');

const fnv = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `fnv:${h.toString(16)}`;
};

function mcq(itemId, section, answerIdx = 0, stemText) {
  const opts = ['A', 'B', 'C', 'D'].map((l, i) => ({ optionId: `${itemId}-o${i}`, defaultLabel: l, text: `OPT${l}${itemId}` }));
  return {
    itemId, examId: 'exam-1', status: 'approved', type: 'MCQ_4',
    stem: stemText || `STEM ${itemId}`, section, marks: 1,
    options: opts, answerOptionIds: [opts[answerIdx].optionId], shuffle: { options: 'free' },
  };
}

function bank() {
  const qs = [];
  for (let i = 1; i <= 4; i += 1) qs.push(mcq(`b${i}`, 'B', i % 4));
  for (let i = 5; i <= 8; i += 1) qs.push(mcq(`c${i}`, 'C', i % 4));
  return qs;
}

function readDocxText(bytes) {
  const files = unzipSync(bytes);
  const xml = strFromU8(files['word/document.xml']);
  // Extract visible text runs in order.
  const texts = [];
  const re = /<w:t[^>]*>([\s\S]*?)<\/w:t>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    texts.push(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  }
  return { xml, texts, joined: texts.join('\n') };
}

test('valid OOXML package + required parts', async () => {
  const g = await gen.generateExam({ questions: bank(), exam: { id: 'exam-1', expectedTestId: '103' }, setCount: 1, masterSeed: 42, hashFn: fnv });
  const model = paper.buildRenderModel(g, '01', { institution: { name: 'Zedu Institute' }, exam: { name: 'Unit Test', maxMarks: 8 } });
  const bytes = paper.renderQuestionPaperDocx(model);
  check('bytes produced', bytes instanceof Uint8Array && bytes.length > 0);
  const files = unzipSync(bytes);
  check('has document.xml', Boolean(files['word/document.xml']));
  check('has content types', Boolean(files['[Content_Types].xml']));
  check('has rels', Boolean(files['_rels/.rels']));
});

test('contains every question once, in stored order, B before C', async () => {
  const qs = bank();
  const g = await gen.generateExam({ questions: qs, exam: { id: 'exam-1', expectedTestId: '103' }, setCount: 1, masterSeed: 7, hashFn: fnv });
  const model = paper.buildRenderModel(g, '01', {});
  const bytes = paper.renderQuestionPaperDocx(model);
  const { joined } = readDocxText(bytes);

  // Section headings order.
  const bIdx = joined.indexOf('Section-B');
  const cIdx = joined.indexOf('Section-C');
  check('Section-B present', bIdx >= 0);
  check('Section-C present', cIdx >= 0);
  check('Section-B precedes Section-C', bIdx < cIdx);

  // Every question stem appears exactly once.
  const allStems = Object.values(model.sections).flatMap((s) => s.questions.map((q) => q.stem));
  let allOnce = true;
  for (const stem of allStems) {
    const occurrences = joined.split(stem).length - 1;
    if (occurrences !== 1) allOnce = false;
  }
  check('every question exactly once', allOnce);

  // Question order matches the stored set map.
  const storedOrder = g.sets[0].questionOrder;
  let orderOk = true;
  let pos = 0;
  for (const itemId of storedOrder) {
    const stem = qs.find((q) => q.itemId === itemId).stem;
    const at = joined.indexOf(stem, pos);
    if (at < 0) { orderOk = false; break; }
    pos = at + stem.length;
  }
  check('printed order matches stored set map', orderOk);
});

test('options print in stored (shuffled) order', async () => {
  const qs = bank();
  const g = await gen.generateExam({ questions: qs, exam: { id: 'exam-1', expectedTestId: '103' }, setCount: 1, masterSeed: 5, hashFn: fnv });
  const model = paper.buildRenderModel(g, '01', {});
  const bytes = paper.renderQuestionPaperDocx(model);
  const { joined } = readDocxText(bytes);
  // For each question, the printed option labels/text follow the stored order.
  let ok = true;
  for (const section of model.sections) {
    for (const q of section.questions) {
      let p = 0;
      for (const o of q.options) {
        const at = joined.indexOf(o.text, p);
        if (at < 0) { ok = false; break; }
        p = at + o.text.length;
      }
    }
  }
  check('options in stored order', ok);
});

test('prints exact TEST ID and SEED; prints no answer', async () => {
  const g = await gen.generateExam({ questions: bank(), exam: { id: 'exam-1', expectedTestId: '103' }, setCount: 1, masterSeed: 12345, hashFn: fnv });
  const model = paper.buildRenderModel(g, '01', {});
  const bytes = paper.renderQuestionPaperDocx(model);
  const { joined } = readDocxText(bytes);
  const seed = g.sets[0].seed;
  check('TEST ID printed', joined.includes('TEST ID: 103'));
  check('SET number printed', joined.includes('SET: 01'));
  check('exact seed printed', joined.includes(String(seed)));
  // No answer-key markers.
  check('no Answer label', !/answer\s*key/i.test(joined));
  check('no Correct label', !/correct answer/i.test(joined));
});

test('institution snapshot + Unicode/RTL survive', async () => {
  const qs = [mcq('b1', 'B', 0, 'سوال دو جمع دو؟'), mcq('c1', 'C', 0)];
  const g = await gen.generateExam({ questions: qs, exam: { id: 'exam-1', expectedTestId: '111' }, setCount: 1, masterSeed: 3, hashFn: fnv });
  const model = paper.buildRenderModel(g, '01', { institution: { name: 'جامعہ زیدو' }, exam: { name: 'ٹیسٹ' } });
  const bytes = paper.renderQuestionPaperDocx(model);
  const { joined } = readDocxText(bytes);
  check('institution name present', joined.includes('جامعہ زیدو'));
  check('Urdu stem present', joined.includes('سوال دو جمع دو'));
});

test('buildRenderModel throws for unknown set', async () => {
  const g = await gen.generateExam({ questions: bank(), exam: { id: 'exam-1', expectedTestId: '103' }, setCount: 1, masterSeed: 1, hashFn: fnv });
  let threw = false;
  try { paper.buildRenderModel(g, '99', {}); } catch { threw = true; }
  check('unknown set rejected', threw);
});

test('deterministic: same generation -> identical docx bytes', async () => {
  const g = await gen.generateExam({ questions: bank(), exam: { id: 'exam-1', expectedTestId: '103' }, setCount: 1, masterSeed: 88, hashFn: fnv });
  const m = paper.buildRenderModel(g, '01', {});
  const a = paper.renderQuestionPaperDocx(m);
  const b = paper.renderQuestionPaperDocx(m);
  check('byte-identical', a.length === b.length && a.every((v, i) => v === b[i]));
});

await summaryAsync();
process.exit(process.exitCode || 0);
