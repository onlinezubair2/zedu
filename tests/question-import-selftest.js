// Self-test for Rev4 Q1.2: question-source template + import pipeline.
// Covers CSV/XLSX/DOCX canonical output, unsupported-format rejection (PDF/DOC/
// image), header mapping, label stripping, type inference, and templates.
import { test, check, summaryAsync } from './_testkit.mjs';

const imp = await import('../src/services/question-import.js');
const tpl = await import('../src/services/question-template.js');
const { extractDocxText } = await import('../src/services/question-docx-import.js');
const { zipSync, strToU8 } = await import('fflate');

// Build a minimal .docx (zip with word/document.xml) for testing extraction.
function makeDocx(bodyXml) {
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${bodyXml}</w:body></w:document>`;
  const files = {
    '[Content_Types].xml': strToU8('<?xml version="1.0"?><Types></Types>'),
    'word/document.xml': strToU8(xml),
  };
  return zipSync(files);
}

function para(text) {
  return `<w:p><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
}
function table(rows) {
  const trs = rows.map((cells) => `<w:tr>${cells.map((c) => `<w:tc><w:p><w:r><w:t>${c}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr>`).join('');
  return `<w:tbl>${trs}</w:tbl>`;
}

const GOOD_CSV = [
  'itemId,type,stem,section,subject,marks,answer,shuffle,groupId,difficulty,optionA,optionB,optionC,optionD,optionE',
  'Q-1,MCQ_4,Capital of France?,B,Geo,1,B,free,,,Berlin,Paris,Madrid,Rome,',
  'Q-2,MCQ_3,2+2=?,B,Math,2,B,free,,,3,4,5,,',
  'Q-3,TRUE_FALSE,The sky is blue?,C,Sci,1,True,free,,,True,False,,',
].join('\r\n');

test('format detection', () => {
  check('csv', imp.detectQuestionFormat('a.csv') === 'csv');
  check('xlsx', imp.detectQuestionFormat('a.xlsx') === 'xlsx');
  check('docx', imp.detectQuestionFormat('a.docx') === 'docx');
  check('pdf sentinel', imp.detectQuestionFormat('a.pdf') === 'pdf');
  check('doc sentinel', imp.detectQuestionFormat('a.doc') === 'doc');
  check('image sentinel', imp.detectQuestionFormat('a.png') === 'image');
  check('unknown null', imp.detectQuestionFormat('a.txt') === null);
});

test('CSV import: canonical questions', () => {
  const p = imp.extractQuestionCsv(GOOD_CSV, { examId: 'exam-1' });
  check('ok', p.ok === true);
  check('format csv', p.format === 'csv');
  check('three questions', p.counts.total === 3);
  check('all valid', p.counts.valid === 3);
  const q1 = p.questions[0];
  check('q1 type', q1.type === 'MCQ_4');
  check('q1 answer maps to option B (index 1)', q1.answerOptionIds.length === 1 && q1.answerOptionIds[0] === q1.options[1].optionId);
  check('q1 options text preserved', q1.options.map((o) => o.text).join(',') === 'Berlin,Paris,Madrid,Rome');
  check('q1 marks', q1.marks === 1);
  check('q1 section', q1.section === 'B');
  check('TRUE_FALSE fixed order (none)', p.questions[2].shuffle.options === 'none');
  check('bySection counts', p.counts.bySection.B === 2 && p.counts.bySection.C === 1);
  check('byType counts', p.counts.byType.MCQ_4 === 1 && p.counts.byType.TRUE_FALSE === 1);
});

test('CSV import: label stripping + type inference', () => {
  const csv = [
    'stem,answer,optionA,optionB,optionC',
    'Q1. 1+1=?,B,A) 1,B) 2,C) 3',
    'Which color?,A,(A) red,(B) green,(C) blue',
  ].join('\n');
  const p = imp.extractQuestionCsv(csv);
  check('inference requires confirmation', p.inference.requiresConfirmation === true);
  check('stripped Q1. from stem', p.questions[0].stem === '1+1=?');
  check('stripped A) from option', p.questions[0].options[0].text === '1');
  check('stripped (A) from option', p.questions[1].options[0].text === 'red');
  check('stripped labels reported', p.strippedLabels.length >= 3);
});

test('unsupported formats are rejected explicitly', async () => {
  for (const name of ['q.pdf', 'q.doc', 'q.png', 'q.txt']) {
    const p = await imp.extractQuestions({ name });
    check(`${name} rejected`, p.ok === false && p.issues.some((i) => i.code === 'unsupported-format'));
  }
});

test('missing stem column is an error', () => {
  const csv = 'a,b,c\n1,2,3\n';
  const p = imp.extractQuestionCsv(csv);
  check('no stem column -> not ok', p.ok === false);
  check('missing-stem-column issue', p.issues.some((i) => i.code === 'missing-stem-column'));
});

test('duplicate itemId in file flagged', () => {
  const csv = [
    'itemId,stem,answer,optionA,optionB',
    'DUP,Q1,B,1,2',
    'DUP,Q2,A,1,2',
  ].join('\n');
  const p = imp.extractQuestionCsv(csv);
  check('duplicate itemId error', p.issues.some((i) => i.code === 'duplicate-itemId'));
});

test('approvedPreviewQuestions strips bookkeeping and drops error rows', () => {
  const csv = [
    'itemId,stem,answer,optionA,optionB',
    'OK,Q1,B,1,2',
    'BAD,,B,1,2',
  ].join('\n');
  const p = imp.extractQuestionCsv(csv);
  const clean = imp.approvedPreviewQuestions(p);
  check('only clean row kept', clean.length === 1 && clean[0].itemId === 'OK');
  check('no _rowNumber leak', clean[0]._rowNumber === undefined);
  check('source row recorded', clean[0].source.sourceRowOrLocation === 2);
});

test('DOCX extraction: paragraphs', () => {
  const body = [
    para('Section: B'),
    para('Q1. Capital of France?'),
    para('A) Berlin'), para('B) Paris'), para('C) Madrid'), para('D) Rome'),
    para('Answer: B'),
    para('Q2. 2+2=?'),
    para('A) 3'), para('B) 4'), para('C) 5'),
    para('Answer: B'),
  ].join('');
  const docx = makeDocx(body);
  const ext = extractDocxText(docx);
  check('docx blocks extracted', ext.blocks.length > 0);
  const p = imp.extractQuestionDocx(docx);
  check('docx two questions', p.questions.length === 2);
  check('docx q1 stem', /Capital of France/.test(p.questions[0].stem));
  check('docx q1 4 options', p.questions[0].options.length === 4);
  check('docx q1 answer resolved', p.questions[0].answerOptionIds.length === 1
    && p.questions[0].answerOptionIds[0] === p.questions[0].options[1].optionId);
  check('docx section B carried', p.questions[0].section === 'B');
});

test('DOCX extraction: table layout', () => {
  const rows = [
    ['itemId', 'type', 'stem', 'section', 'answer', 'optionA', 'optionB'],
    ['T1', 'MCQ_4', 'Sun is a?', 'B', 'B', 'Moon', 'Star'],
  ];
  const docx = makeDocx(table(rows));
  const p = imp.extractQuestionDocx(docx);
  check('table row becomes a question', p.questions.length >= 1);
  check('table question stem', p.questions[0].stem === 'Sun is a?');
});

test('DOCX with embedded image flagged', () => {
  const body = para('Q1. Look:') + '<w:p><w:r><w:drawing/></w:r></w:p>' + para('A) x') + para('B) y') + para('Answer: A');
  const docx = makeDocx(body);
  const p = imp.extractQuestionDocx(docx);
  check('image warning present', p.issues.some((i) => i.code === 'docx-image'));
});

test('templates: CSV + XLSX carry canonical columns and round-trip', async () => {
  const csv = tpl.buildQuestionTemplateCsv();
  check('csv template has BOM', csv.charCodeAt(0) === 0xfeff);
  const p = imp.extractQuestionCsv(csv);
  check('template imports cleanly', p.ok === true);
  check('template has two starter rows', p.counts.total === 2);
  check('starter row valid', p.counts.valid === 2);

  const bytes = await tpl.buildQuestionTemplateXlsx();
  check('xlsx template bytes', bytes instanceof Uint8Array && bytes.length > 0);
  const xp = await imp.extractQuestionXlsx(bytes);
  check('xlsx template imports cleanly', xp.ok === true && xp.format === 'xlsx');
  check('xlsx has two questions', xp.counts.total === 2);
});

await summaryAsync();
process.exit(process.exitCode || 0);
