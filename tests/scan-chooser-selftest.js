// Self-test for the Scan landing chooser (Slice 3): /scan without an examId
// offers three clearly labelled cards (Linked exam scan -> /exams, bulk PDF ->
// /scan/bulk, standalone quick scan -> /quick-scan) instead of the old dead-end "no exam selected".
// Also verifies the Linked examId path still renders the scanner card.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;
globalThis.Node = dom.window.Node;

const { Router } = await import('../src/utils/router.js');
const { t } = await import('../src/utils/i18n.js');
import ScanView from '../src/views/scan/scan-view.js';

let navigatedTo = null;
function makeApp(extra = {}) {
  const app = {
    routeTo: (p) => {
      navigatedTo = p;
      return Promise.resolve();
    },
    toast() {},
    bus: { emit() {} },
    getAllExams: async () => [{ id: 'abc', name: 'Unit Test', subjects: ['Math'] }],
    listAnswerKeys: async () => ['Default', 'Midterm'],
    getExamInfo: async (id) => ({
      id, name: 'Unit Test', subjects: ['Math'],
      questions: [{ id: 1, name: 'Q1' }],
    }),
    ...extra,
  };
  return app;
}

function makeRouter(routes, extra = {}) {
  const host = dom.window.document.createElement('div');
  dom.window.document.body.appendChild(host);
  const app = makeApp(extra);
  const router = new Router({ root: host, app, routes });
  router.start();
  return { router, app, host };
}

test('/scan without an examId shows the three-path chooser', async () => {
  const { router, app, host } = makeRouter({ '/scan': { name: 'scan', component: () => Promise.resolve(ScanView) } });
  navigatedTo = null;
  await router.navigate('/scan');

  check('three option cards rendered', host.querySelectorAll('.scan-landing__option').length === 3);
  check('Linked path labelled', host.textContent.includes('Scan an exam'));
  check('Bulk path labelled', host.textContent.includes('Bulk PDF / images'));
  check('Quick path labelled', host.textContent.includes('Quick scan'));
  check('no dead-end no-exam message', !host.textContent.includes('No exam selected'));

  const [linkedBtn, bulkBtn, quickBtn] = [...host.querySelectorAll('.scan-landing__option button')];
  navigatedTo = null;
  linkedBtn.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  check('Linked card links to /exams', navigatedTo === '/exams');
  navigatedTo = null;
  bulkBtn.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  check('Bulk card links to /scan/bulk', navigatedTo === '/scan/bulk');
  navigatedTo = null;
  quickBtn.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  check('Quick card links to /quick-scan', navigatedTo === '/quick-scan');
});

test('/scan?examId=X renders the Linked scanner card', async () => {
  const { router, host } = makeRouter({ '/scan': { name: 'scan', component: () => Promise.resolve(ScanView) } });
  await router.navigate('/scan?examId=abc');
  await new Promise((r) => setTimeout(r, 5));

  check('Linked scanner card rendered', host.querySelector('.scan-card') !== null);
  check('summary shows the exam name', host.textContent.includes('Unit Test'));
  check('chooser not shown in Linked mode', host.querySelector('.scan-landing') === null);
});

test('session summary leaves the loading state and shows the real summary', async () => {
  const { router, host } = makeRouter({ '/scan': { name: 'scan', component: () => Promise.resolve(ScanView) } });
  await router.navigate('/scan?examId=abc');
  await new Promise((r) => setTimeout(r, 10));

  const summary = host.querySelector('.scan__summary');
  check('summary card rendered', !!summary);
  check('loading state cleared', !summary.querySelector('.loading-state'));
  check('exam name in summary', summary.textContent.includes('Unit Test'));
  check('scan context line shown', summary.textContent.includes(t('scan.sessionHeader', { exam: 'Unit Test', key: '?, ?' })));
});

test('session summary error shows a message and retry recovers', async () => {
  let fail = true;
  const routes = { '/scan': { name: 'scan', component: () => Promise.resolve(ScanView) } };
  const { router, host } = makeRouter(routes, {
    getAllExams: async () => {
      if (fail) throw new Error('db unavailable');
      return [{ id: 'abc', name: 'Unit Test' }];
    },
    listAnswerKeys: async () => [],
  });
  await router.navigate('/scan?examId=abc');
  await new Promise((r) => setTimeout(r, 10));

  const summary = host.querySelector('.scan__summary');
  check('error clears loading', !summary.querySelector('.loading-state'));
  check('meaningful error shown', summary.textContent.includes(t('scan.summaryError')));
  const retry = [...summary.querySelectorAll('button')].find((b) => b.textContent === t('common.retry'));
  check('retry offered', !!retry);

  fail = false;
  retry.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 10));
  check('recovered to real summary', !summary.querySelector('.loading-state') && summary.textContent.includes('Unit Test'));
});

await summaryAsync();
