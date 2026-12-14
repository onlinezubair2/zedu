// Real-browser verification for P4.3-C (C1 manifest UI, C2 Web Share, C3
// offline HTML card, C4 relay confirmation/send). Uses Playwright Chromium and
// the Vite dev server; a local fake fetch stands in for the institution
// endpoint. No real network, token or student data is used.
//
// Usage: node scripts/verify-p4-3-delivery.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = 8826;

function check(label, condition, detail = '') {
  if (!condition) throw new Error(`FAIL: ${label}${detail ? ` (${detail})` : ''}`);
  console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`);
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

const vite = spawn(process.execPath, [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  '--port', String(PORT),
  '--strictPort',
], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });

let browser;
try {
  await waitForServer(`http://localhost:${PORT}/`);
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });

  // ---- C1: manifest through the real Results view -------------------------
  const manifest = await page.evaluate(async () => {
    const { default: ResultsListView } = await import('/src/views/results/results-list-view.js');
    const result = {
      id: 'r1', examId: 'e1', rollNumber: '000123', studentName: 'Ali Ahmed',
      totalScore: 42, maxMarks: 50, percentage: 84, status: 'complete', rank: 1,
      createdAt: '2026-12-14T09:30:00.000Z', questionScores: [],
    };
    const app = {
      settings: {}, toast: () => {}, routeTo: async () => {}, bus: { emit() {} },
      getAllExams: async () => [{ id: 'e1', name: 'Mid-Term Physics' }],
      getAllResults: async () => [result],
      listAnswerKeys: async () => [{ id: 'k1', questions: [{ answer: 'A' }] }],
      getStudents: async () => [{ roll: '000123', guardianEmail: 'g@example.edu' }],
      getClasses: async () => [],
    };
    const view = new ResultsListView(app, { query: { examId: 'e1' } });
    const rootEl = view.render();
    document.body.appendChild(rootEl);
    await new Promise((r) => setTimeout(r, 120));
    let blob = null;
    URL.createObjectURL = (b) => { blob = b; return 'blob:stub'; };
    URL.revokeObjectURL = () => {};
    window.__download = null;
    HTMLAnchorElement.prototype.click = function click() { window.__download = this.download; };
    rootEl.querySelector('#export-delivery-manifest').click();
    await new Promise((r) => setTimeout(r, 250));
    const text = blob ? await blob.text() : null;
    return { download: window.__download, text };
  });
  check('manifest UI downloaded a CSV', Boolean(manifest.text));
  check('manifest filename', manifest.download === 'delivery-manifest-e1.csv');
  check('manifest header', manifest.text.includes('rollNumber,studentName,rosterEmail,cardFilename,exam,date'));
  check('manifest roster email', manifest.text.includes('g@example.edu'));
  check('manifest card filename', manifest.text.includes('result_Ali_Ahmed_000123.pdf'));

  // ---- C2: Web Share invocation and fallback ------------------------------
  const share = await page.evaluate(async () => {
    const { shareResultFile } = await import('/src/services/share-result.js');
    const file = new File([new Uint8Array([37, 80, 68, 70])], 'result_Ali_000123.pdf', { type: 'application/pdf' });
    window.__shared = null;
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data) => { window.__shared = [...data.files].map((f) => f.name); },
    });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    const shared = await shareResultFile({ navigatorRef: navigator, file });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false });
    let fallback = false;
    const downloaded = await shareResultFile({ navigatorRef: navigator, file, fallback: async () => { fallback = true; } });
    return { sharedMode: shared.mode, sharedFiles: window.__shared, fallbackMode: downloaded.mode, fallback };
  });
  check('Web Share invoked with the one student file', share.sharedMode === 'shared' && share.sharedFiles?.length === 1 && share.sharedFiles[0] === 'result_Ali_000123.pdf');
  check('unsupported file share falls back to download', share.fallbackMode === 'downloaded' && share.fallback === true);

  // ---- C3: HTML card export and offline file:// render --------------------
  const html = await page.evaluate(async () => {
    const { default: ResultDetailView } = await import('/src/views/results/result-detail-view.js');
    const { studentCardFilename } = await import('/src/services/result-card.js');
    const app = { toast: () => {}, routeTo: async () => {}, bus: { emit() {} } };
    const view = new ResultDetailView(app, { query: { id: 'r1', examId: 'e1' } });
    view._build();
    const r = { id: 'r1', examId: 'e1', rollNumber: '000123', studentName: '</script><b>Ali & "Co"</b>', status: 'complete', totalScore: 42, maxMarks: 50, percentage: 84, createdAt: '2026-12-14' };
    view._result = r;
    view._navExamId = 'e1';
    view._loadCardContext = async () => ({ result: r, exam: { id: 'e1', name: 'Physics' } });
    view._cardCharts = () => [{ title: 'Chart', dataUrl: 'data:image/jpeg;base64,AAAA' }];
    document.body.appendChild(view.root);
    let blob = null;
    URL.createObjectURL = (b) => { blob = b; return 'blob:stub'; };
    HTMLAnchorElement.prototype.click = function click() { window.__htmlDownload = this.download; };
    view.root.querySelector('#export-result-html').click();
    await new Promise((r2) => setTimeout(r2, 250));
    return { download: window.__htmlDownload, expected: studentCardFilename(r).replace(/\.pdf$/i, '.html'), text: blob ? await blob.text() : null };
  });
  check('HTML UI downloaded a self-contained card', Boolean(html.text) && html.text.startsWith('<!DOCTYPE html>'));
  check('HTML filename', html.download === html.expected);
  check('HTML has no external URL', !/https?:\/\//i.test(html.text));
  check('HTML hostile text is escaped in source', html.text.includes('&lt;/script&gt;&lt;b&gt;'));

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-p43-'));
  const htmlPath = path.join(tempDir, 'card.html');
  fs.writeFileSync(htmlPath, html.text, 'utf8');
  const offline = await context.newPage();
  const requests = [];
  offline.on('request', (request) => requests.push(request.url()));
  const pageErrors = [];
  offline.on('pageerror', (error) => pageErrors.push(error.message));
  await offline.goto(`file://${htmlPath.replace(/\\/g, '/')}`);
  const rendered = await offline.evaluate(() => ({
    title: document.title,
    text: document.body.textContent,
    scriptClosed: document.querySelectorAll('script').length,
    external: [...document.querySelectorAll('img,script,link')].map((el) => el.src || el.href).filter(Boolean),
  }));
  check('offline HTML renders from file://', pageErrors.length === 0 && rendered.text.includes('Ali'));
  check('offline HTML has no external asset', rendered.external.every((url) => url.startsWith('data:')));
  check('offline render made no network request', requests.every((url) => url.startsWith('file:')));
  check('only the inert JSON script exists', rendered.scriptClosed === 1);
  await offline.close();
  fs.rmSync(tempDir, { recursive: true, force: true });

  // ---- C4: relay confirmation, send and duplicate-click guard -------------
  const relay = await page.evaluate(async () => {
    const { default: ResultsListView } = await import('/src/views/results/results-list-view.js');
    const result = { id: 'r1', examId: 'e1', rollNumber: '000123', studentName: 'Ali Ahmed', status: 'complete', createdAt: '2026-12-14', questionScores: [] };
    const app = {
      settings: { deliveryRelay: { enabled: true, endpoint: 'https://relay.example.edu/deliver', token: 'secret-token' } },
      toast: () => {}, routeTo: async () => {}, bus: { emit() {} },
      getAllExams: async () => [{ id: 'e1', name: 'Mid-Term Physics' }],
      getAllResults: async () => [result],
      listAnswerKeys: async () => [{ id: 'k1', questions: [{ answer: 'A' }] }],
      getStudents: async () => [{ roll: '000123', guardianEmail: 'g@example.edu' }],
      getClasses: async () => [],
    };
    const view = new ResultsListView(app, { query: { examId: 'e1' } });
    const rootEl = view.render();
    document.body.appendChild(rootEl);
    await new Promise((r) => setTimeout(r, 120));
    view._buildCardBytes = async () => new Uint8Array([1, 2, 3]);
    const confirmations = [];
    window.confirm = (message) => { confirmations.push(message); return true; };
    const calls = [];
    const originalFetch = window.fetch;
    window.fetch = async (url, options) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({ accepted: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    await view._relayDelivery();
    window.fetch = originalFetch;
    return {
      confirmations,
      count: calls.length,
      url: calls[0]?.url,
      auth: calls[0]?.options?.headers?.Authorization,
      body: calls[0] ? JSON.parse(calls[0].options.body) : null,
    };
  });
  check('relay confirmation shown', relay.confirmations.length === 1 && relay.confirmations[0].includes('relay.example.edu'));
  check('relay POST sent once after confirmation', relay.count === 1 && relay.url === 'https://relay.example.edu/deliver');
  check('relay bearer auth used', relay.auth === 'Bearer secret-token');
  check('relay payload schema', relay.body?.schema === 'evalbee-delivery-v1' && relay.body?.items?.length === 1);
  check('relay card bytes and sha256', relay.body?.items?.[0]?.cardBytes === 'AQID' && /^[a-f0-9]{64}$/.test(relay.body?.items?.[0]?.sha256 || ''));
  check('relay token absent from payload', !JSON.stringify(relay.body).includes('secret-token'));

  console.log('\nAll P4.3-C browser checks passed.');
} finally {
  if (browser) await browser.close().catch(() => {});
  vite.kill();
}


