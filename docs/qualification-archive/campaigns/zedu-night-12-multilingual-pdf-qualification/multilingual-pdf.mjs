import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/REA cloned apps/spikes/zedu-night-12-multilingual-pdf-qualification';
const PDFS = path.join(OUT, 'pdf-package');
const RESULTS = path.join(OUT, 'test-results');
const profile = path.join(RESULTS, 'profile-pdf');
fs.rmSync(profile, { recursive: true, force: true });

const fixtures = [
  { id: 'en', roll: '000701', name: 'Alice Johnson', score: 90 },
  { id: 'ar', roll: '000702', name: 'عائشة خان', score: 85 },
  { id: 'zh', roll: '000703', name: '李小龙', score: 80 },
  { id: 'ar-en', roll: '000704', name: 'محمد Ali Hassan', score: 75 },
  { id: 'ar-num', roll: '000705', name: 'فاطمة 2026', score: 70 },
  { id: 'zh-en', roll: '000706', name: '王小明 Wang', score: 65 },
  { id: 'ar-long', roll: '000707', name: 'عبد الرحمن محمد عبد الله الحسيني الطويل', score: 60 },
  { id: 'zh-long', roll: '000708', name: '欧阳娜娜·阿卜杜拉·买买提·穆罕默德', score: 55 },
  { id: 'punct', roll: '000709', name: 'Renée O’Connor–Łukasz “Ł”', score: 50 },
  { id: 'mixed', roll: '000710', name: 'Muhammad محمد 王', score: 45 },
];

const server = spawn('cmd.exe', ['/c', 'npm run dev -- --port 5192 --strictPort'], {
  cwd: 'D:/REA cloned apps/evalBee v2', stdio: 'ignore', windowsHide: true,
});
const staticServer = http.createServer((req, res) => {
  const file = path.join('D:/REA cloned apps', decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('missing'); return; }
    const type = file.endsWith('.mjs') || file.endsWith('.js') ? 'application/javascript'
      : file.endsWith('.pdf') ? 'application/pdf' : 'text/html';
    res.writeHead(200, { 'Content-Type': type }); res.end(data);
  });
});
await new Promise((resolve) => staticServer.listen(8899, resolve));

let browser;
const report = { fixtures, pdfs: {}, pages: {}, fonts: {}, images: {} };
try {
  let ready = false;
  for (let i = 0; i < 80; i += 1) {
    try { const r = await fetch('http://localhost:5192/'); if (r.ok) { ready = true; break; } } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) throw new Error('vite dev server did not start');

  browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto('http://localhost:5192/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });

  await page.evaluate(async (rows) => {
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    const exam = {
      id: 'exam-ml', name: 'اختبار الفيزياء / 物理测试 / Physics', classId: 'Class 9-A',
      questionCount: 1, maxMarks: 100, status: 'ready', createdAt: 1,
    };
    const results = rows.map((row, index) => ({
      id: `res-${row.id}`, examId: exam.id, setId: '01', rollNumber: row.roll, studentId: row.roll,
      studentName: row.name, sheetId: `sheet-${row.id}`, createdAt: 1,
      totalScore: row.score, maxMarks: 100, percentage: row.score, grade: row.score >= 80 ? 'A' : 'B',
      rank: index + 1, percentile: 100 - index * 5, status: 'complete', attachment: 'done',
      identitySnapshot: { rollNumber: row.roll, studentId: row.roll, studentName: row.name, className: 'Class 9-A' },
      questionScores: [{ questionId: 1, key: 'A', correctAnswer: 'A', outcome: row.score >= 80 ? 'correct' : 'incorrect', marks: row.score, max: 100 }],
      reads: [], reviewItems: [], reviewHistory: [],
    }));
    await new Promise((res, rej) => {
      const tx = db.transaction(['exams', 'results'], 'readwrite');
      tx.objectStore('exams').put(exam);
      for (const result of results) tx.objectStore('results').put(result);
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
    db.close();
  }, fixtures);

  await page.goto('http://localhost:5192/results/print?examId=exam-ml', { waitUntil: 'networkidle' });
  await page.waitForSelector('table');
  const classPdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  fs.writeFileSync(path.join(PDFS, 'multilingual-class.pdf'), Buffer.from(classPdf));
  report.pdfs.class = { bytes: classPdf.length, path: 'multilingual-class.pdf' };

  for (const id of ['ar', 'zh', 'punct']) {
    await page.goto(`http://localhost:5192/results/print?examId=exam-ml&id=res-${id}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.student');
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    fs.writeFileSync(path.join(PDFS, `individual-${id}.pdf`), Buffer.from(pdf));
    report.pdfs[id] = { bytes: pdf.length, path: `individual-${id}.pdf` };
  }

  await page.goto('http://localhost:5192/results/detail?id=res-ar&examId=exam-ml', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const detailText = await page.locator('.view__body').innerText();
  report.resultDetail = { arabicVisible: detailText.includes('عائشة خان'), text: detailText.slice(0, 400) };

  const pdfjs = await (async () => {
    const p2 = await ctx.newPage();
    await p2.goto('http://localhost:8899/evalBee%20v2/package.json');
    return { page: p2 };
  })();
  const verify = await pdfjs.page.evaluate(async () => {
    const pdfjs = await import('/evalBee%20v2/node_modules/pdfjs-dist/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/evalBee%20v2/node_modules/pdfjs-dist/build/pdf.worker.mjs';
    async function load(url) {
      const data = new Uint8Array(await (await fetch(url)).arrayBuffer());
      return pdfjs.getDocument({ data, disableWorker: false }).promise;
    }
    async function pageText(doc, n) {
      const pg = await doc.getPage(n); const content = await pg.getTextContent();
      return content.items.map((item) => item.str).join(' ');
    }
    async function render(doc, n) {
      const pg = await doc.getPage(n); const vp = pg.getViewport({ scale: 1.35 });
      const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      const c = cv.getContext('2d'); await pg.render({ canvasContext: c, viewport: vp }).promise;
      return cv.toDataURL('image/png');
    }
    const base = '/spikes/zedu-night-12-multilingual-pdf-qualification/pdf-package/';
    const pdf = await load(base + 'multilingual-class.pdf');
    const texts = [];
    for (let i = 1; i <= pdf.numPages; i += 1) texts.push(await pageText(pdf, i));
    const all = texts.join('\n');
    const findPage = (s) => texts.findIndex((t) => t.includes(s)) + 1;
    const findRoll = (s) => texts.findIndex((t) => t.includes(s)) + 1;
    const images = {};
    for (const [key, p] of Object.entries({ english: 1, arabic: findRoll('000702'), chinese: findRoll('000703'), mixed: findRoll('000710') })) {
      images[key] = p > 0 ? await render(pdf, p) : null;
    }
    return { pages: pdf.numPages, texts, all, images, pageOf: { arabic: findRoll('000702'), chinese: findRoll('000703'), mixed: findRoll('000710') } };
  });

  await pdfjs.page.close();
  report.pages = { count: verify.pages, pageOf: verify.pageOf };
  for (const [key, dataUrl] of Object.entries(verify.images)) {
    if (!dataUrl) continue;
    fs.writeFileSync(path.join(PDFS, `page-${key}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
    report.images[key] = `page-${key}.png`;
  }
  report.extraction = {
    allNamesFound: fixtures.every((row) => verify.all.includes(row.name)),
    missing: fixtures.filter((row) => !verify.all.includes(row.name)).map((row) => row.name),
    replacementChars: (verify.all.match(/\uFFFD/g) || []).length,
    sample: verify.all.slice(0, 1000),
  };

  const bytes = fs.readFileSync(path.join(PDFS, 'multilingual-class.pdf'));
  const text = bytes.toString('latin1');
  const fontNames = [...new Set([...text.matchAll(/\/BaseFont\s*\/([^\s/]+)/g)].map((m) => m[1]))];
  report.fonts = { embeddedFontFiles: (text.match(/\/FontFile2/g) || []).length, names: fontNames };
  report.status = 'generated';
} catch (err) {
  report.status = 'fail';
  report.error = err.message;
  throw err;
} finally {
  try { await browser?.close(); } catch {}
  server.kill();
  staticServer.close();
  fs.writeFileSync(path.join(RESULTS, 'multilingual-pdf.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    status: report.status,
    pages: report.pages,
    extraction: report.extraction,
    fonts: report.fonts,
    resultDetail: report.resultDetail,
  }, null, 2));
}
