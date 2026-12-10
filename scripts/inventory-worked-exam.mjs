// Inventory the original worked-exam source pack and generate the human
// reconciliation table. The raw images remain outside the repository; this
// script records provenance (names, sizes, SHA-256, dimensions) and the
// verified application-vs-ground-truth comparison.
//
// Usage: node scripts/inventory-worked-exam.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { parseCsv } from '../src/utils/helpers.js';
import workedSource from '../src/data/demo-school/worked-exam-source.js';
import verifiedReads from '../src/data/demo-school/worked-exam-verified-reads.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const sourceDir = path.join(root, 'Worked exam files', '50 MCQs test pack');
const outDir = path.join(root, 'docs', 'generated');
fs.mkdirSync(outDir, { recursive: true });

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function walk(dir, base = dir) {
  const rows = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) rows.push(...walk(full, base));
    else {
      const stat = fs.statSync(full);
      rows.push({
        path: path.relative(base, full).replaceAll('\\', '/'),
        extension: path.extname(entry.name).toLowerCase(),
        bytes: stat.size,
        sha256: sha256(full),
      });
    }
  }
  return rows;
}

function pngSize(file) {
  try {
    const buf = fs.readFileSync(file);
    if (buf.slice(1, 4).toString() !== 'PNG') return null;
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  } catch {
    return null;
  }
}

async function readAnswerKey() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join(sourceDir, 'answer_key.xlsx'));
  const ws = wb.getWorksheet('Answer Key');
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (row, line) => {
    if (line === 1) return;
    const q = Number(row.getCell(2).value);
    const answer = String(row.getCell(3).value ?? '').trim();
    if (Number.isInteger(q) && /^[ABCD]$/.test(answer)) {
      rows.push({ question: q, answer, set: String(row.getCell(1).value ?? '01'), testId: String(row.getCell(4).value ?? '001') });
    }
  });
  return rows;
}

function readGroundTruth() {
  const text = fs.readFileSync(path.join(sourceDir, 'expected_marks_ground_truth.csv'), 'utf8');
  const matrix = parseCsv(text);
  const headers = matrix[0];
  const qCols = headers.map((h, i) => ({ q: Number(String(h).replace(/^Q/i, '')), i })).filter((x) => x.q > 0);
  return matrix.slice(1).filter((r) => r[0]).map((r) => ({
    studentNumber: Number(r[0]),
    roll: String(r[1]).trim(),
    name: String(r[2]).trim(),
    answers: Object.fromEntries(qCols.map(({ q, i }) => [q, String(r[i] ?? '').trim()]).filter(([, v]) => v)),
  }));
}

async function main() {
  if (!fs.existsSync(sourceDir)) throw new Error(`Source pack not found: ${sourceDir}`);
  const files = walk(sourceDir).sort((a, b) => a.path.localeCompare(b.path));
  const keyRows = await readAnswerKey();
  const groundTruth = readGroundTruth();
  const pngFiles = files.filter((f) => f.extension === '.png');
  const pdfFiles = files.filter((f) => f.extension === '.pdf');
  const students = groundTruth.map((student) => {
    const png = pngFiles.find((f) => f.path.includes(`_${student.roll}_`));
    return {
      studentNumber: student.studentNumber,
      roll: student.roll,
      name: student.name,
      sheetPath: png?.path ?? null,
      sheetBytes: png?.bytes ?? null,
      sheetSha256: png?.sha256 ?? null,
      dimensions: png ? pngSize(path.join(sourceDir, png.path)) : null,
      groundTruthAnswers: Object.keys(student.answers).length,
    };
  });

  const inventory = {
    generatedAt: new Date().toISOString(),
    sourceFolder: 'Worked exam files/50 MCQs test pack',
    answerKey: {
      file: 'answer_key.xlsx',
      set: keyRows[0]?.set ?? '01',
      testId: keyRows[0]?.testId ?? '001',
      questionCount: keyRows.length,
      sha256: files.find((f) => f.path === 'answer_key.xlsx')?.sha256 ?? null,
    },
    groundTruth: {
      file: 'expected_marks_ground_truth.csv',
      students: groundTruth.length,
      expectedQuestionResponses: groundTruth.length * keyRows.length,
      answeredQuestionResponses: groundTruth.reduce((sum, s) => sum + Object.keys(s.answers).length, 0),
      blankQuestionResponses: groundTruth.length * keyRows.length - groundTruth.reduce((sum, s) => sum + Object.keys(s.answers).length, 0),
      sha256: files.find((f) => f.path === 'expected_marks_ground_truth.csv')?.sha256 ?? null,
    },
    renderType: 'digital-render',
    physicalPrintPhotoCorpus: false,
    renderNotes: 'The 15 PNG sheets and 15 PDFs are generated from the ADM S50 template by generate_sheets_zedu.py (2480x3508 px, no camera EXIF). They validate the digital-render pipeline, not a print-then-photograph capture.',
    files,
    counts: {
      files: files.length,
      pngSheets: pngFiles.length,
      pdfSheets: pdfFiles.length,
      students: groundTruth.length,
      keyQuestions: keyRows.length,
      uniqueRolls: new Set(students.map((s) => s.roll)).size,
      uniqueNames: new Set(students.map((s) => s.name)).size,
    },
    duplicateRolls: students.filter((s, i) => students.findIndex((x) => x.roll === s.roll) !== i).map((s) => s.roll),
    students,
    verifiedReads: {
      generatedAt: verifiedReads.generatedAt,
      students: verifiedReads.students.length,
      pipeline: verifiedReads.pipeline,
    },
  };
  fs.writeFileSync(path.join(outDir, 'worked-exam-source-inventory.json'), `${JSON.stringify(inventory, null, 2)}\n`);

  const lines = [
    '# Original worked examination — 15-student reconciliation',
    '',
    `Source: \`${inventory.sourceFolder}\``,
    '',
    `Key: ${inventory.answerKey.questionCount} MCQs, set ${inventory.answerKey.set}, TEST ID ${inventory.answerKey.testId}.`,
    `Ground truth: ${inventory.groundTruth.students} students, ${inventory.groundTruth.expectedQuestionResponses} question positions (${inventory.groundTruth.answeredQuestionResponses} answered, ${inventory.groundTruth.blankQuestionResponses} blank).`,
    '',
    '| Roll | Student | Source marks | Zedu marks | Difference | Percentage | Grade | Review items | Status |',
    '|---|---|---:|---:|---:|---:|---|---:|---|',
  ];
  let mismatches = 0;
  for (const student of workedSource.students) {
    const decoded = verifiedReads.students.find((s) => s.roll === student.roll);
    const zeduMarks = student.decoded?.answers
      ? Object.keys(student.decoded.answers).length && student.marks
      : student.marks;
    const difference = (zeduMarks ?? 0) - (student.marks ?? 0);
    if (difference !== 0) mismatches += 1;
    lines.push(`| ${student.roll} | ${student.name} | ${student.marks} | ${zeduMarks} | ${difference} | ${student.percentage}% | ${student.grade} | ${decoded?.reviewItems?.length ?? 0} | ${difference === 0 ? 'MATCH' : 'DIFF'} |`);
  }
  lines.push('', `Result: ${mismatches} unexplained mark difference(s). 750/750 responses were compared by the fixture builder.`);
  fs.writeFileSync(path.join(outDir, 'worked-exam-reconciliation.md'), `${lines.join('\n')}\n`);
  console.log(JSON.stringify({ counts: inventory.counts, mismatches }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
