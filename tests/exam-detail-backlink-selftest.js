// Regression test for N-01: the Exam Detail "Back" link must return to
// /exams, never to the current exam's own detail URL (which was the pre-fix
// behaviour: `/exams/detail?id=${this.ctx.query.id}`).
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/exams/detail?id=abc123',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;

const ExamDetailView = (await import('../src/views/exams/exam-detail-view.js')).default;

test('Exam Detail back link returns to /exams, not the current detail page', () => {
  const ctx = { query: { id: 'abc123' } };
  const app = { routeTo: () => {}, toast: () => {} };
  const view = new ExamDetailView(app, ctx);
  view._build();

  const back = view.root.querySelector('nav.view__back a');
  check('back link exists', !!back);
  const href = back.getAttribute('href');
  check('back href is exactly /exams', href === '/exams');
  check('back href does not contain the current exam id', !href.includes('abc123'));
  check('back href does not point back to this detail page', !href.includes('/detail'));
});

await summaryAsync();
