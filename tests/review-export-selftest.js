// Self-test for the Review Queue audit JSON export.
// Uses jsdom for the view and a mocked object-URL/anchor click to prove the
// established download helper is invoked without writing to disk.
//
// Kept as one sequential test because the view/browser download mocks are
// process-global and the self-test kit runs async tests concurrently.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

import {
  buildReviewExport, serializeReviewExport, reviewExportFileName, reviewSummary,
  REVIEW_EXPORT_TYPE, REVIEW_EXPORT_ARTIFACT_KIND, REVIEW_EXPORT_DECISION_PERSISTENCE,
} from '../src/services/review-export.js';
import { buildJSON } from '../src/services/reports.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://evalbee.test/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.File = dom.window.File;

const { default: ScanReviewView } = await import('../src/views/scan/scan-review-view.js');

let capturedBlob = null;
let capturedClick = null;
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;
const originalAnchorClick = dom.window.HTMLAnchorElement.prototype.click;

function installDownloadCapture() {
  capturedBlob = null;
  capturedClick = null;
  URL.createObjectURL = (blob) => {
    capturedBlob = blob;
    return 'blob:review-test';
  };
  URL.revokeObjectURL = () => {};
  dom.window.HTMLAnchorElement.prototype.click = function click() {
    capturedClick = { download: this.download, href: this.href };
  };
}

function completeResult(overrides = {}) {
  return {
    id: 'res-1',
    examId: 'exam-1',
    setId: '01',
    rollNumber: '92361',
    studentId: '92361',
    studentName: 'Ahmed Raza',
    sheetId: 'sheet-1',
    templateId: 'tpl-ADM-S50-v1',
    testId: '001',
    createdAt: 1_700_000_000_000,
    status: 'complete',
    attachment: 'done',
    totalScore: 48,
    maxMarks: 50,
    percentage: 96,
    grade: 'A',
    rank: 1,
    percentile: 99,
    questionScores: [
      { questionId: 1, key: 'A', outcome: 'correct', marks: 1, max: 1, attempted: true },
      { questionId: 2, key: 'B', outcome: 'incorrect', marks: 0, max: 1, attempted: true },
    ],
    reads: [{ questionId: 1, option: 'A', fillRatio: 0.8, confidence: 0.99 }],
    reviewItems: [
      { id: 'rvi-0', questionId: 1, reason: 'band-review', state: 'resolved', note: '' },
      { id: 'rvi-1', questionId: 2, reason: 'ambiguous', state: 'resolved', note: '' },
      { id: 'rvi-2', questionId: 3, reason: 'faint-or-unread', state: 'resolved', note: '' },
    ],
    identitySnapshot: { studentName: 'Ahmed Raza', className: 'Grade 9 / SSC-I' },
    ...overrides,
  };
}

function pendingResult(overrides = {}) {
  return completeResult({
    status: 'pending-review',
    reviewItems: [
      { id: 'rvi-0', questionId: 1, reason: 'band-review', state: 'resolved', note: '' },
      { id: 'rvi-1', questionId: 2, reason: 'ambiguous', state: 'open', note: '' },
    ],
    ...overrides,
  });
}

function fakeApp({ exams = [{ id: 'exam-1', name: 'Biology Test' }] } = {}) {
  const messages = [];
  return {
    messages,
    toast(message) { messages.push(String(message)); },
    routeTo() {},
    bus: { emit() {}, on() {} },
    getAllExams: async () => exams,
    updateResult: async (result) => result,
  };
}

test('Review-queue audit export (sequential)', async () => {
  // ---- payload builder ----
  {
    const result = completeResult();
    const original = JSON.stringify(result);
    const auditLog = [
      { reviewItemId: 'rvi-0', questionId: 1, decision: 'accepted', source: 'review', at: 1 },
      { reviewItemId: 'rvi-1', questionId: 2, decision: 'rejected', source: 'review', at: 2 },
    ];
    const payload = buildReviewExport({
      result,
      exam: { id: 'exam-1', name: 'Biology Test' },
      auditLog,
    });

    check('export type', payload.exportType === REVIEW_EXPORT_TYPE);
    check('artifact kind', payload.artifactKind === REVIEW_EXPORT_ARTIFACT_KIND);
    check('draft is false', payload.draft === false);
    check('format version preserved', payload.formatVersion === '1.0');
    check('exportedAt preserved', typeof payload.exportedAt === 'string');
    check('exam identity', payload.exam.id === 'exam-1' && payload.exam.name === 'Biology Test');
    check('result identity', payload.result.id === 'res-1' && payload.result.rollNumber === '92361');
    check('result status', payload.result.status === 'complete');
    check('buildJSON results preserved', Array.isArray(payload.results) && payload.results.length === 1);
    check('buildJSON reads preserved', payload.results[0].reads.length === 1);
    check('review summary total', payload.reviewSummary.total === 3);
    check('review summary resolved', payload.reviewSummary.resolved === 3);
    check('review summary open', payload.reviewSummary.open === 0);
    check('review items included', payload.reviewItems.length === 3);
    check('audit log included', payload.auditLog.length === 2);
    check('audit log available', payload.auditLogAvailable === true);
    check('audit log source', payload.auditLogSource === 'current-session');
    check('decision persistence', payload.decisionPersistence === REVIEW_EXPORT_DECISION_PERSISTENCE);
    check('decision notice present', typeof payload.decisionHistoryNotice === 'string' && payload.decisionHistoryNotice.length > 20);
    check('original result not mutated', JSON.stringify(result) === original);
  }

  // ---- review summary open/resolved semantics ----
  {
    const summary = reviewSummary(pendingResult());
    check('summary total with an open item', summary.total === 2);
    check('summary resolved with an open item', summary.resolved === 1);
    check('summary open with an open item', summary.open === 1);
  }

  // ---- missing audit history ----
  {
    const payload = buildReviewExport({ result: completeResult(), exam: { id: 'exam-1' } });
    check('empty audit log', Array.isArray(payload.auditLog) && payload.auditLog.length === 0);
    check('audit log unavailable', payload.auditLogAvailable === false);
    check('audit log source not available', payload.auditLogSource === 'not-available');
    check('decision notice still present', payload.decisionHistoryNotice.length > 20);
  }

  // ---- empty review queue ----
  {
    const result = completeResult({ reviewItems: [] });
    const payload = buildReviewExport({ result, exam: { id: 'exam-1' }, auditLog: [] });
    check('zero total', payload.reviewSummary.total === 0);
    check('zero resolved', payload.reviewSummary.resolved === 0);
    check('zero open', payload.reviewSummary.open === 0);
    check('empty review items', payload.reviewItems.length === 0);
    check('empty queue serializes', typeof serializeReviewExport(payload) === 'string');
  }

  // ---- missing optional data ----
  {
    const result = completeResult({
      sheetId: undefined, studentName: undefined, identitySnapshot: undefined,
      testId: undefined, templateId: undefined, createdAt: undefined,
      reads: undefined,
    });
    const payload = buildReviewExport({ result, auditLog: undefined });
    check('null sheet id', payload.result.sheetId === null);
    check('null student name', payload.result.studentName === null);
    check('null template id', payload.result.templateId === null);
    check('null created at', payload.result.createdAt === null);
    check('exam id falls back to result exam id', payload.exam.id === 'exam-1');
    check('serializes with optional data missing', typeof serializeReviewExport(payload) === 'string');
  }

  // ---- pending result rejection ----
  {
    let threw = false;
    try {
      buildReviewExport({ result: pendingResult(), exam: { id: 'exam-1' }, auditLog: [] });
    } catch (err) {
      threw = /complete result/.test(err.message);
    }
    check('builder rejects pending result', threw);
  }

  // ---- filename ----
  {
    check('approved filename', reviewExportFileName({ examId: 'exam-1', roll: '92361' }) === 'review-exam-1-92361.json');
    const safe = reviewExportFileName({ examId: '../exam/1', roll: '92 361' });
    check('no path separators', !safe.includes('/') && !safe.includes('\\'));
    check('safe filename shape', safe.startsWith('review-') && safe.endsWith('.json'));
    check('fallback exam', reviewExportFileName({}) === 'review-exam-unknown.json');
  }

  // ---- serialization and immutability ----
  {
    const result = completeResult();
    const source = buildJSON([result], { id: 'exam-1', name: 'Biology Test' }, true);
    const payload = buildReviewExport({ result, exam: { id: 'exam-1', name: 'Biology Test' }, auditLog: [] });
    const parsed = JSON.parse(serializeReviewExport(payload));
    check('valid JSON', parsed.exportType === REVIEW_EXPORT_TYPE);
    check('source buildJSON remains unchanged', JSON.stringify(JSON.parse(source).results[0].reviewItems) === JSON.stringify(result.reviewItems));
    payload.reviewItems[0].state = 'mutated';
    payload.results[0].reviewItems[0].state = 'mutated';
    check('result review items are not shared with payload', result.reviewItems[0].state === 'resolved');
  }

  // ---- view: complete export ----
  {
    installDownloadCapture();
    const app = fakeApp();
    const view = new ScanReviewView(app, { query: {}, state: { result: completeResult() } });
    view.render();
    const button = [...view.root.querySelectorAll('button')].find((b) => b.textContent.includes('Export review audit'));
    check('button rendered with approved label', Boolean(button));
    check('complete result enables export', button && !button.hasAttribute('disabled'));

    await view._export();

    check('download was clicked', Boolean(capturedClick));
    check('download filename', capturedClick?.download === 'review-exam-1-92361.json');
    check('blob created', Boolean(capturedBlob));
    const text = capturedBlob ? await capturedBlob.text() : '';
    const payload = JSON.parse(text);
    check('downloaded JSON identity', payload.exportType === REVIEW_EXPORT_TYPE);
    check('downloaded review summary', payload.reviewSummary.total === 3 && payload.reviewSummary.resolved === 3);
    check('downloaded result identity', payload.result.rollNumber === '92361');
    check('success toast after download', app.messages.some((m) => m.includes('Review audit exported')));
  }

  // ---- view: pending and unresolved ----
  {
    installDownloadCapture();
    const app = fakeApp();
    const pending = new ScanReviewView(app, { query: {}, state: { result: pendingResult() } });
    pending.render();
    const button = [...pending.root.querySelectorAll('button')].find((b) => b.textContent.includes('Export review audit'));
    check('pending button is disabled', button && button.hasAttribute('disabled'));
    await pending._export();
    check('pending export produces no download', capturedClick === null && capturedBlob === null);
    check('pending export shows blocked message', app.messages.some((m) => /Resolve all review items/.test(m)));

    installDownloadCapture();
    const app2 = fakeApp();
    const inconsistent = new ScanReviewView(app2, {
      query: {},
      state: { result: completeResult({ status: 'complete', reviewItems: [{ id: 'rvi-0', questionId: 1, reason: 'ambiguous', state: 'open' }] }) },
    });
    inconsistent.render();
    await inconsistent._export();
    check('open item blocks even when status says complete', capturedClick === null && capturedBlob === null);
    check('open item shows blocked message', app2.messages.some((m) => /Resolve all review items/.test(m)));
  }

  // ---- view: download failure ----
  {
    installDownloadCapture();
    const app = fakeApp();
    const view = new ScanReviewView(app, { query: {}, state: { result: completeResult() } });
    view.render();
    URL.createObjectURL = () => { throw new Error('download-failed'); };
    await view._export();
    check('failure toast shown', app.messages.some((m) => /Review audit export failed/.test(m)));
    check('success toast not shown', !app.messages.some((m) => /Review audit exported/.test(m)));
    installDownloadCapture();
  }

  // ---- view: no result ----
  {
    installDownloadCapture();
    const app = fakeApp();
    const view = new ScanReviewView(app, { query: {} });
    view.render();
    check('no-result message rendered', /No result loaded/.test(view.root.textContent));
    await view._export();
    check('no-result export produces no download', capturedClick === null && capturedBlob === null);
    check('no-result export feedback', app.messages.some((m) => /No result/.test(m)));
  }

  // ---- existing review behavior ----
  {
    const app = fakeApp();
    const result = pendingResult();
    const view = new ScanReviewView(app, { query: {}, state: { result } });
    view.render();
    check('open review item rendered', view.root.querySelectorAll('.review-item').length === 1);
    await view._resolve(result.reviewItems[1], 'accepted');
    check('resolution updates the result', view.result.reviewItems[1].state === 'resolved');
    check('resolution appends the session audit log', view.auditLog.length === 1);
    view._showAudit();
    check('audit tab still renders', /sampled/.test(view.root.querySelector('#review-panel').textContent));
  }
});

await summaryAsync();
URL.createObjectURL = originalCreateObjectURL;
URL.revokeObjectURL = originalRevokeObjectURL;
dom.window.HTMLAnchorElement.prototype.click = originalAnchorClick;
process.exit(process.exitCode || 0);
