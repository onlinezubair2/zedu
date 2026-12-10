// Self-test for the UI/UX redesign helpers (presentation-only changes).
// Covers: route-family active matching, the shared workflow bar, and keyboard
// access on clickable Results rows. Uses jsdom; no services or DB.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;

const { isActiveHref } = await import('../src/ui/nav-active.js');
const { createWorkflowBar } = await import('../src/ui/workflow-bar.js');
const ResultsListView = (await import('../src/views/results/results-list-view.js')).default;

// ─── Active navigation matching ──────────────────────────────────────────────
test('active navigation matches parent route families', () => {
  check('home exact', isActiveHref('/', '/') === true);
  check('home not detail', isActiveHref('/', '/exams') === false);
  check('exams list', isActiveHref('/exams', '/exams') === true);
  check('exams detail', isActiveHref('/exams', '/exams/detail') === true);
  check('exams import', isActiveHref('/exams', '/exams/import') === true);
  check('exams review does not activate scan', isActiveHref('/exams', '/exams/review') === true);
  check('scan review activates scan', isActiveHref('/scan', '/scan/review') === true);
  check('scan diagnostics activates scan', isActiveHref('/scan', '/scan/diagnostics') === true);
  check('results detail activates results', isActiveHref('/results', '/results/detail') === true);
  check('sheets does not activate exams', isActiveHref('/exams', '/sheets') === false);
  check('register subroute activates register', isActiveHref('/register', '/register/classes') === true);
  check('teacher profile', isActiveHref('/teacher/profile', '/teacher/profile') === true);
  check('settings', isActiveHref('/settings', '/settings') === true);
});

// ─── Workflow bar ────────────────────────────────────────────────────────────
test('workflow bar renders all five stages with the current one active', () => {
  const bar = createWorkflowBar({ examId: 'exam-1', current: 'scan', hasReviewContext: false });
  check('renders a nav', bar && bar.tagName === 'NAV');
  const steps = bar.querySelectorAll('.workflow-bar__step');
  check('five stages', steps.length === 5);
  const active = bar.querySelectorAll('.workflow-bar__step.is-active');
  check('one active stage', active.length === 1);
  check('active stage is scan', active[0].textContent.includes('Scan Sheets'));
  const links = [...bar.querySelectorAll('a.workflow-bar__step')].map((a) => a.getAttribute('href'));
  check('exam link carries examId', links.some((h) => h === '/exams/detail?id=exam-1'));
  check('sheets link carries examId', links.some((h) => h === '/sheets?examId=exam-1'));
  check('results link carries examId', links.some((h) => h === '/results?examId=exam-1'));
});

test('review stage is disabled without a review context', () => {
  const bar = createWorkflowBar({ examId: 'exam-1', current: 'scan', hasReviewContext: false });
  const review = [...bar.querySelectorAll('.workflow-bar__step')]
    .find((el) => el.textContent.includes('Review Scans'));
  check('review present', !!review);
  check('review disabled', review.classList.contains('is-disabled'));
  check('review not a link', review.tagName !== 'A');
  check('review aria-disabled', review.getAttribute('aria-disabled') === 'true');
});

test('review stage is a link with a review context', () => {
  const bar = createWorkflowBar({ examId: 'exam-9', current: 'results', hasReviewContext: true });
  const review = [...bar.querySelectorAll('.workflow-bar__step')]
    .find((el) => el.textContent.includes('Review Scans'));
  check('review is a link', review.tagName === 'A');
  check('review link target', review.getAttribute('href') === '/scan/review?examId=exam-9');
  check('not disabled', !review.classList.contains('is-disabled'));
});

test('no examId -> no workflow bar', () => {
  check('null without examId', createWorkflowBar({ examId: null, current: 'exam' }) === null);
});

// ─── Results row keyboard access ─────────────────────────────────────────────
test('clickable result rows are keyboard reachable and navigate on Enter/Space', () => {
  const navigations = [];
  const app = { routeTo: (href) => navigations.push(href), toast: () => {} };
  const view = new ResultsListView(app, { query: { examId: 'exam-1' } });
  const table = view._buildTable([
    { id: 'r1', examId: 'exam-1', rank: 1, rollNumber: '000001', studentName: 'Alice', totalScore: 8, maxMarks: 10, grade: 'A', status: 'complete' },
  ]);

  const row = table.querySelector('.result-row');
  check('row focusable', row.getAttribute('tabindex') === '0');
  check('row has link role', row.getAttribute('role') === 'link');

  // Enter activates navigation.
  const enter = new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
  row.dispatchEvent(enter);
  check('Enter navigates', navigations.length === 1 && navigations[0].includes('/results/detail?id=r1'));

  // Space activates navigation.
  const space = new dom.window.KeyboardEvent('keydown', { key: ' ', bubbles: true });
  row.dispatchEvent(space);
  check('Space navigates', navigations.length === 2);
});

await summaryAsync();
