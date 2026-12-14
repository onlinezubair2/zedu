// UI self-test for P4.3-C delivery wiring (manifest, relay, Web Share, HTML).
// jsdom background: the builders and services are exercised through the actual
// view handlers. No real network, token, student data or share sheet is used.
//
// The scenarios run sequentially inside one async test because the self-test kit
// runs async tests concurrently; sharing the jsdom DOM and download capture
// across concurrent scenarios would race.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/results?examId=e1',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.File = dom.window.File;

let lastBlob = null;
let lastAnchor = null;
globalThis.URL.createObjectURL = (blob) => { lastBlob = blob; return 'blob:stub'; };
globalThis.URL.revokeObjectURL = () => {};
dom.window.URL.createObjectURL = globalThis.URL.createObjectURL;
dom.window.URL.revokeObjectURL = globalThis.URL.revokeObjectURL;
dom.window.HTMLAnchorElement.prototype.click = function click() { lastAnchor = { download: this.download, href: this.href }; };

const { default: ResultsListView } = await import('../src/views/results/results-list-view.js');
const { default: ResultDetailView } = await import('../src/views/results/result-detail-view.js');
const { t } = await import('../src/utils/i18n.js');
const { studentCardFilename } = await import('../src/services/result-card.js');

function result(overrides = {}) {
  return {
    id: 'r1', examId: 'e1', setId: '01', rollNumber: '000123', studentName: 'Ali Ahmed',
    totalScore: 42, maxMarks: 50, percentage: 84, status: 'complete', rank: 1,
    createdAt: '2026-12-14T09:30:00.000Z', questionScores: [],
    identitySnapshot: { studentId: '000123', rollNumber: '000123', studentName: 'Ali Ahmed', classId: 'c1' },
    ...overrides,
  };
}

function makeApp({ results = [result()], students = [{ roll: '000123', name: 'Ali Ahmed', guardianEmail: 'g@example.edu' }], settings = {} } = {}) {
  const toasts = [];
  return {
    toasts,
    toast: (message) => toasts.push(message),
    routeTo: async () => {},
    bus: { emit() {} },
    settings,
    getAllExams: async () => [{ id: 'e1', name: 'Mid-Term Physics', classId: 'c1' }],
    getAllResults: async () => results,
    listAnswerKeys: async () => [{ id: 'k1', set: '01', questions: [{ id: 1, answer: 'A' }] }],
    getStudents: async () => students,
    getClasses: async () => [{ id: 'c1', name: 'Class One' }],
  };
}

async function renderResults(extra) {
  const app = makeApp(extra);
  const view = new ResultsListView(app, { query: { examId: 'e1' } });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 30));
  return { view, app, root };
}

async function clickAndWait(el) {
  lastBlob = null;
  lastAnchor = null;
  el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 120));
}

test('P4.3-C delivery UI wiring', async () => {
  // ---- C1: manifest download ------------------------------------------------
  {
    const { root, app } = await renderResults();
    const button = root.querySelector('#export-delivery-manifest');
    check('manifest button present', Boolean(button));
    check('manifest label translated', button.textContent === t('result.delivery.manifest'));
    await clickAndWait(button);
    check('a CSV blob was downloaded', Boolean(lastBlob));
    const bytes = new Uint8Array(await lastBlob.arrayBuffer());
    check('BOM present', bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf);
    const text = await lastBlob.text();
    check('header order', text.includes('rollNumber,studentName,rosterEmail,cardFilename,exam,date'));
    check('roster email from guardianEmail', text.includes('g@example.edu'));
    check('card filename matches the ZIP contract', text.includes(studentCardFilename(result())));
    check('manifest downloaded filename', lastAnchor?.download === 'delivery-manifest-e1.csv');
    check('success toast', app.toasts.some((m) => m.includes('Delivery manifest downloaded')));
    root.remove();
  }

  // ---- C1 failure: duplicate card filenames --------------------------------
  {
    const duplicate = result({ id: 'r2' });
    const { root, app } = await renderResults({ results: [result(), duplicate] });
    await clickAndWait(root.querySelector('#export-delivery-manifest'));
    check('no blob downloaded on duplicate', lastBlob === null);
    check('duplicate warning shown', app.toasts.some((m) => m.includes('Two results would share a card filename')));
    root.remove();
  }

  // ---- C4: relay confirmation, cancellation, send, duplicate-click guard ----
  {
    const { root, view, app } = await renderResults({ settings: {} });
    const calls = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (...args) => { calls.push(args); return { ok: true, status: 200, json: async () => ({ accepted: true }) }; };
    try {
      await clickAndWait(root.querySelector('#relay-delivery'));
      check('not-configured toast', app.toasts.some((m) => m.includes('Institutional relay is not ready')));
      check('no fetch without configuration', calls.length === 0);

      view._buildCardBytes = async () => new Uint8Array([1, 2, 3]);
      view.app.settings = { deliveryRelay: { enabled: true, endpoint: 'https://relay.example.edu/deliver', token: 'secret-token' } };
      const confirmations = [];
      dom.window.confirm = (message) => { confirmations.push(message); return false; };
      await view._relayDelivery();
      check('confirmation shown before send', confirmations.length === 1);
      check('confirmation shows recipient count', confirmations[0].includes('1 student'));
      check('confirmation shows endpoint host', confirmations[0].includes('relay.example.edu'));
      check('cancellation sends nothing', calls.length === 0);
      check('cancellation toast', app.toasts.some((m) => m === t('result.relay.cancelled')));

      dom.window.confirm = () => true;
      await view._relayDelivery();
      check('one POST after confirmation', calls.length === 1);
      const [url, options] = calls[0];
      check('HTTPS endpoint used', url === 'https://relay.example.edu/deliver');
      check('bearer header sent', options.headers.Authorization === 'Bearer secret-token');
      const body = JSON.parse(options.body);
      check('payload schema', body.schema === 'evalbee-delivery-v1');
      check('batch id present', typeof body.batchId === 'string' && body.batchId.length > 0);
      check('one item', body.items.length === 1);
      check('item has base64 card bytes', body.items[0].cardBytes === 'AQID');
      check('item has sha256', /^[a-f0-9]{64}$/.test(body.items[0].sha256));
      check('token never appears in payload', !options.body.includes('secret-token'));
      check('token never appears in a toast', !app.toasts.join(' ').includes('secret-token'));

      calls.length = 0;
      const first = view._relayDelivery();
      const second = view._relayDelivery();
      await Promise.all([first, second]);
      check('repeated clicks do not duplicate the send', calls.length === 1);
    } finally {
      globalThis.fetch = originalFetch;
      root.remove();
    }
  }

  // ---- C3: offline single-file HTML card ------------------------------------
  {
    const app = makeApp();
    const view = new ResultDetailView(app, { query: { id: 'r1', examId: 'e1' } });
    view._build();
    const hostile = result({ studentName: '</script><b>Ali & "Co"</b>' });
    view._result = hostile;
    view._navExamId = 'e1';
    view._loadCardContext = async () => ({ result: hostile, exam: { id: 'e1', name: 'Physics' } });
    view._cardCharts = () => [];
    document.getElementById('host').appendChild(view.root);

    await clickAndWait(view.root.querySelector('#export-result-html'));
    check('HTML blob downloaded', Boolean(lastBlob));
    const html = await lastBlob.text();
    check('is a full HTML document', html.startsWith('<!DOCTYPE html>'));
    check('hostile name is escaped', html.includes('&lt;/script&gt;&lt;b&gt;'));
    check('no raw injection script', !html.includes('<script>window'));
    check('no external resources', !/https?:\/\//i.test(html));
    check('HTML filename derived from the card contract', lastAnchor?.download === studentCardFilename(hostile).replace(/\.pdf$/i, '.html'));
    view.root.remove();
  }

  // ---- C2: Web Share fallback ----------------------------------------------
  {
    const app = makeApp();
    const view = new ResultDetailView(app, { query: { id: 'r1', examId: 'e1' } });
    view._build();
    const r = result();
    view._result = r;
    view._navExamId = 'e1';
    view._buildCardArtifact = async () => ({
      bytes: new Uint8Array([37, 80, 68, 70]),
      filename: studentCardFilename(view._result),
      result: view._result,
      exam: { id: 'e1', name: 'Physics' },
    });
    document.getElementById('host').appendChild(view.root);

    const originalNavigator = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true, writable: true });
    try {
      await clickAndWait(view.root.querySelector('#share-result-card'));
      check('fallback downloaded one file', Boolean(lastBlob));
      check('fallback uses the student card filename', lastAnchor?.download === studentCardFilename(r));
      check('fallback toast', app.toasts.some((m) => m === t('result.shareFallback')));

      const other = result({ id: 'r2', rollNumber: '000999', studentName: 'Sara Khan' });
      view._result = other;
      await clickAndWait(view.root.querySelector('#share-result-card'));
      check('after changing the student, the new student card is downloaded', lastAnchor?.download === studentCardFilename(other));
      check('the previous student card is not reused', lastAnchor?.download !== studentCardFilename(r));
    } finally {
      Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true, writable: true });
      view.root.remove();
    }
  }
});

await summaryAsync();
