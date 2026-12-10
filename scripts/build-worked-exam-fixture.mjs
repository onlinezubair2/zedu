// Build the verified worked-exam fixture used by the Zedu demonstration seeder.
//
// It reads the owner-supplied "50 MCQs test pack" (answer key XLSX, ground-truth
// CSV and 300-dpi PNG sheets), runs every sheet through the REAL application
// recognition pipeline (scan-decoder -> ADM reader) in a headless browser, and
// reconciles the decoded answers against the supplied ground truth. The output
// JSON is committed so the browser app can seed the same verified records
// without needing a local path or a second copy of the source images.
//
// Usage: node scripts/build-worked-exam-fixture.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { chromium } from 'playwright';
import { parseCsv } from '../src/utils/helpers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const sourceDir = path.join(root, 'Worked exam files', '50 MCQs test pack');
const outDir = path.join(root, 'src', 'data', 'demo-school');
const reportDir = path.join(root, 'docs', 'generated');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(reportDir, { recursive: true });

const SOURCE_BANDS = [
  { min: 90, max: 100, label: 'A', pass: true },
  { min: 80, max: 89, label: 'B', pass: true },
  { min: 70, max: 79, label: 'C', pass: true },
  { min: 60, max: 69, label: 'D', pass: true },
  { min: 50, max: 59, label: 'E', pass: true },
  { min: 0, max: 49, label: 'F', pass: false },
];

function sourceGrade(percent) {
  for (const band of SOURCE_BANDS) if (percent >= band.min) return band.label;
  return 'F';
}

function round(value, places = 4) {
  const f = 10 ** places;
  return Math.round(value * f) / f;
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
    if (!Number.isInteger(q) || !/^[ABCD]$/.test(answer)) return;
    rows.push({
      questionNumber: q,
      answer,
      set: String(row.getCell(1).value ?? '01').padStart(2, '0'),
      testId: String(row.getCell(4).value ?? '001').padStart(3, '0'),
      metadata: {
        topic: row.getCell(5).value ?? null,
        subtopic: row.getCell(6).value ?? null,
        chapter: row.getCell(7).value ?? null,
        difficulty: row.getCell(8).value ?? null,
        bloomClass: row.getCell(9).value ?? null,
        knowledgeDimension: row.getCell(10).value ?? null,
      },
    });
  });
  rows.sort((a, b) => a.questionNumber - b.questionNumber);
  return rows;
}

function readGroundTruth() {
  const text = fs.readFileSync(path.join(sourceDir, 'expected_marks_ground_truth.csv'), 'utf8');
  const matrix = parseCsv(text);
  const headers = matrix[0];
  const qCols = headers
    .map((h, i) => ({ q: Number(String(h).replace(/^Q/i, '')), i }))
    .filter((x) => Number.isInteger(x.q) && x.q > 0);
  return matrix.slice(1).filter((r) => r[0]).map((r) => {
    const answers = {};
    for (const { q, i } of qCols) {
      const value = String(r[i] ?? '').trim().toUpperCase();
      if (/^[ABCD]$/.test(value)) answers[q] = value;
    }
    return {
      studentNumber: Number(r[0]),
      roll: String(r[1]).trim(),
      name: String(r[2]).trim(),
      classSemester: String(r[3]).trim(),
      section: String(r[4]).trim(),
      testDate: String(r[5]).trim(),
      testId: String(r[6]).trim().padStart(3, '0'),
      set: String(r[7]).trim().padStart(2, '0'),
      answers,
    };
  });
}

function keyMap(keyRows) {
  return new Map(keyRows.map((k) => [k.questionNumber, k.answer]));
}

function gradeAnswers(answers, key) {
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  for (let q = 1; q <= key.size; q += 1) {
    const got = answers[q];
    if (!got) blank += 1;
    else if (got === key.get(q)) correct += 1;
    else wrong += 1;
  }
  return { correct, wrong, blank, marks: correct, maxMarks: key.size, percentage: round((correct / key.size) * 100, 4) };
}

function selectedFromReads(reads) {
  const best = new Map();
  for (const read of reads || []) {
    const q = Number(read.questionId);
    if (!Number.isInteger(q)) continue;
    const ratio = Number(read.fillRatio ?? 0);
    if (!best.has(q) || ratio > best.get(q).ratio) best.set(q, { ratio, option: read.option });
  }
  return best;
}

function rankByMarks(students) {
  const sorted = students.slice().sort((a, b) => b.marks - a.marks);
  for (const row of sorted) {
    row.rank = 1 + sorted.filter((other) => other.marks > row.marks).length;
  }
  return students;
}

function waitForServer(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch { /* not up yet */ }
      if (Date.now() - start > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

async function main() {
  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Worked-exam source folder not found: ${sourceDir}`);
  }
  const keyRows = await readAnswerKey();
  const groundTruth = readGroundTruth();
  if (keyRows.length !== 50) throw new Error(`Expected 50 key rows, got ${keyRows.length}`);
  if (groundTruth.length !== 15) throw new Error(`Expected 15 students, got ${groundTruth.length}`);
  const key = keyMap(keyRows);

  const port = 8811;
  const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
  const vite = spawn(process.execPath, [viteBin, '--port', String(port), '--strictPort'], {
    cwd: root, stdio: 'ignore',
  });
  let browser;
  try {
    await waitForServer(`http://localhost:${port}/`);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });

    const decodedStudents = [];
    for (const student of groundTruth) {
      const file = `Student_${String(student.studentNumber).padStart(2, '0')}_${student.roll}_300dpi.png`;
      const pngPath = path.join(sourceDir, 'png', file);
      const b64 = fs.readFileSync(pngPath).toString('base64');
      const decoded = await page.evaluate(async ({ b64 }) => {
        const { decodeSheet } = await import('/src/services/scan-decoder.js');
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = await decodeSheet({ data: image.data, width: image.width, height: image.height });
        const result = decoded.result || {};
        canvas.width = 0;
        canvas.height = 0;
        return {
          ok: Boolean(decoded.ok),
          outcome: decoded.outcome ?? null,
          schema: decoded.schema ?? null,
          templateId: decoded.templateId ?? null,
          rollNumber: result.rollNumber ?? null,
          testId: result.testId ?? null,
          setNumber: result.setNumber ?? null,
          reads: result.reads ?? [],
          reviewItems: result.reviewItems ?? [],
          diagnostics: result.diagnostics ?? null,
        };
      }, { b64 });
      decodedStudents.push({ sourceFile: file, ...decoded });
      process.stdout.write(`decoded ${file}\n`);
    }

    const reconciliation = [];
    let allMismatch = 0;
    let allQuestionComparisons = 0;
    const sourceStudents = groundTruth.map((student) => {
      const decoded = decodedStudents.find((d) => d.rollNumber === student.roll
        || d.sourceFile === `Student_${String(student.studentNumber).padStart(2, '0')}_${student.roll}_300dpi.png`);
      const selected = selectedFromReads(decoded?.reads);
      const decodedAnswers = {};
      for (let q = 1; q <= 50; q += 1) {
        if (selected.has(q) && selected.get(q).ratio >= 0.5) decodedAnswers[q] = selected.get(q).option;
      }
      let questionMismatch = 0;
      let compared = 0;
      for (let q = 1; q <= 50; q += 1) {
        compared += 1;
        if ((decodedAnswers[q] ?? null) !== (student.answers[q] ?? null)) questionMismatch += 1;
      }
      allQuestionComparisons += compared;
      allMismatch += questionMismatch;
      const truthGraded = gradeAnswers(student.answers, key);
      const decodedGraded = gradeAnswers(decodedAnswers, key);
      reconciliation.push({
        studentNumber: student.studentNumber,
        roll: student.roll,
        name: student.name,
        sourceFile: decoded?.sourceFile ?? null,
        decodedOk: Boolean(decoded?.ok),
        decodedRoll: decoded?.rollNumber ?? null,
        decodedTestId: decoded?.testId ?? null,
        decodedSet: decoded?.setNumber ?? null,
        reviewItems: decoded?.reviewItems?.length ?? 0,
        questionComparisons: compared,
        questionMismatches: questionMismatch,
        sourceMarks: truthGraded.marks,
        decodedMarks: decodedGraded.marks,
        sourcePercentage: truthGraded.percentage,
        decodedPercentage: decodedGraded.percentage,
        sourceGrade: sourceGrade(truthGraded.percentage),
        decodedGrade: sourceGrade(decodedGraded.percentage),
      });
      return {
        ...student,
        ...truthGraded,
        grade: sourceGrade(truthGraded.percentage),
        decoded: {
          ok: Boolean(decoded?.ok),
          rollNumber: decoded?.rollNumber ?? null,
          testId: decoded?.testId ?? null,
          setNumber: decoded?.setNumber ?? null,
          reviewItems: decoded?.reviewItems?.length ?? 0,
          answers: decodedAnswers,
        },
      };
    });
    rankByMarks(sourceStudents);

    const verifiedReads = {
      generatedAt: new Date().toISOString(),
      pipeline: 'decodeSheet (QR -> ADM reader) over the original 300-dpi PNG sheets',
      sourceFolder: 'Worked exam files/50 MCQs test pack',
      key: keyRows,
      students: decodedStudents.map((d) => {
        const truth = groundTruth.find((s) => s.roll === d.rollNumber);
        const selected = selectedFromReads(d.reads);
        const decodedAnswers = {};
        for (let q = 1; q <= 50; q += 1) {
          if (selected.has(q) && selected.get(q).ratio >= 0.5) decodedAnswers[q] = selected.get(q).option;
        }
        return {
          roll: truth?.roll ?? d.rollNumber,
          name: truth?.name ?? '',
          testId: d.testId,
          setNumber: d.setNumber,
          ok: d.ok,
          schema: d.schema,
          templateId: d.templateId,
          reads: d.reads,
          answers: decodedAnswers,
          reviewItems: d.reviewItems,
          sourceFile: d.sourceFile,
        };
      }),
    };

    const source = {
      generatedAt: new Date().toISOString(),
      meta: {
        title: 'Grade 9 — Original 50 MCQs Worked Examination',
        sourceFolder: 'Worked exam files/50 MCQs test pack',
        sourceSubject: 'Applied Microbiology (BS Micro / Sem 3 source fixture)',
        sourceClassSemester: 'BS Micro / Sem 3',
        testId: '001',
        set: '01',
        questionCount: 50,
        sourceDate: '2026-12-10',
        note: 'The source paper is a microbiology fixture. It is mapped to the Grade 9 Biology demonstration subject without altering its answer key, roll numbers or ground truth.',
      },
      key: keyRows,
      students: sourceStudents,
    };

    const asModule = (value) => `// Generated by scripts/build-worked-exam-fixture.mjs. Do not edit by hand.\nexport default ${JSON.stringify(value, null, 2)};\n`;
    fs.writeFileSync(path.join(outDir, 'worked-exam-source.js'), asModule(source));
    fs.writeFileSync(path.join(outDir, 'worked-exam-verified-reads.js'), asModule(verifiedReads));

    const report = {
      generatedAt: verifiedReads.generatedAt,
      sourceFolder: sourceDir,
      keyQuestions: keyRows.length,
      students: groundTruth.length,
      questionComparisons: allQuestionComparisons,
      questionMismatches: allMismatch,
      agreement: allQuestionComparisons ? round(1 - allMismatch / allQuestionComparisons, 6) : 0,
      allDecoded: decodedStudents.every((d) => d.ok),
      allRollsMatch: reconciliation.every((r) => r.decodedRoll === r.roll),
      allMarksMatch: reconciliation.every((r) => r.sourceMarks === r.decodedMarks),
      allPercentagesMatch: reconciliation.every((r) => r.sourcePercentage === r.decodedPercentage),
      reconciliation,
    };
    fs.writeFileSync(path.join(reportDir, 'worked-exam-reconciliation.json'), `${JSON.stringify(report, null, 2)}\n`);

    console.log(JSON.stringify({
      keyQuestions: report.keyQuestions,
      students: report.students,
      questionComparisons: report.questionComparisons,
      questionMismatches: report.questionMismatches,
      agreement: report.agreement,
      allDecoded: report.allDecoded,
      allRollsMatch: report.allRollsMatch,
      allMarksMatch: report.allMarksMatch,
      allPercentagesMatch: report.allPercentagesMatch,
    }, null, 2));

    if (!report.allDecoded || allMismatch > 0 || !report.allMarksMatch || !report.allPercentagesMatch) {
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
