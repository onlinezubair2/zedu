// UI self-test for the P1.5 analysis dashboard. Renders the view against a
// fake controller with persisted-shaped results and verifies the summary,
// ranking, distribution, item table, flag chips and wrong-key banner.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/results/analysis?examId=e1',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;

const AnalysisView = (await import('../src/views/results/analysis-view.js')).default;
const { ROUTES } = await import('../src/routes/index.js');
const { OUTCOMES } = await import('../src/services/scoring.js');

function fakeApp() {
  return {
    store: null,
    records: null,
    settings: {},
    bus: { emit() {} },
    toast() {},
    routeTo() { return Promise.resolve(); },
    getAllExams: async () => [{
      id: 'e1', name: 'Analysis Fixture Exam', maxMarks: 2, classId: 'c1',
    }],
    getAllResults: async () => [{
      id: 'r1', setId: '01', rollNumber: '260101', studentName: 'Top Student',
      totalScore: 2, maxMarks: 2, percentage: 100, grade: 'A+', rank: 1, status: 'complete',
      questionScores: [
        { questionId: 1, outcome: OUTCOMES.CORRECT },
        { questionId: 2, outcome: OUTCOMES.CORRECT },
      ],
    }, {
      id: 'r2', setId: '01', rollNumber: '260102', studentName: 'Low Student',
      totalScore: 0, maxMarks: 2, percentage: 0, grade: 'F', rank: 2, status: 'complete',
      questionScores: [
        { questionId: 1, outcome: OUTCOMES.INCORRECT },
        { questionId: 2, outcome: OUTCOMES.INCORRECT },
      ],
    }],
    listAnswerKeys: async () => [{
      id: 'k1', set: '01', testId: '201',
      questions: [{ id: 1, type: 'MCQ_4', answer: 'A' }, { id: 2, type: 'MCQ_4', answer: 'B' }],
    }],
  };
}

test('analysis route is registered', () => {
  check('route exists', Boolean(ROUTES['/results/analysis']));
  check('route name', ROUTES['/results/analysis'].name === 'results/analysis');
});

test('analysis view renders data and the item table', async () => {
  const view = new AnalysisView(fakeApp(), { query: { examId: 'e1' } });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 30));

  const text = root.textContent;
  check('exam name shown', text.includes('Analysis Fixture Exam'));
  check('student count shown', text.includes('Students'));
  check('ranking includes top student', text.includes('Top Student'));
  check('ranking includes low student', text.includes('Low Student'));
  check('score distribution shown', text.includes('Score distribution'));
  check('item analysis shown', text.includes('Item analysis'));
  check('item rows rendered', root.querySelectorAll('.analysis__table tbody tr').length === 2);
  check('difficulty shown', text.includes('0.500'));
  check('no excluded items', text.includes('Excluded items: 0'));
  root.remove();
});

test('wrong-key banner appears and jumps to the flagged row', async () => {
  const app = fakeApp();
  app.listAnswerKeys = async () => [{ id: 'k1', set: '01', questions: [
    { id: 1, type: 'MCQ_4' },
    { id: 2, type: 'MCQ_4' },
  ] }];
  // 10 students: item 1 is artificially flipped; item 2 is normal.
  app.getAllResults = async () => Array.from({ length: 10 }, (_, i) => ({
    id: `r${i}`, setId: '01', rollNumber: String(260100 + i), studentName: `Student ${i}`,
    totalScore: i + 1, maxMarks: 2, percentage: (i + 1) * 5, grade: 'F', rank: 10 - i,
    status: 'complete',
    questionScores: [
      { questionId: 1, outcome: i === 0 ? OUTCOMES.CORRECT : OUTCOMES.INCORRECT },
      { questionId: 2, outcome: i >= 5 ? OUTCOMES.CORRECT : OUTCOMES.INCORRECT },
    ],
  }));
  const view = new AnalysisView(app, { query: { examId: 'e1' } });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 30));

  check('wrong-key banner body', root.querySelector('.analysis__wrong-key').textContent.includes('Wrong-key review needed'));
  const flagged = root.querySelector('#item-01-1');
  check('flagged row exists', Boolean(flagged));
  check('flagged row has wrong class', flagged.classList.contains('analysis__row--wrong'));
  check('flag chip rendered', flagged.textContent.includes('wrong-key-suspect'));
  const jump = [...root.querySelectorAll('button')].find((b) => b.textContent === 'Jump to item');
  check('jump control exists', Boolean(jump));
  jump.click();
  check('jump highlights the row', flagged.classList.contains('analysis__row--highlight'));
  root.remove();
});

await summaryAsync();
process.exit(process.exitCode || 0);
