// Self-test for the wire layer of plan/08 §8.3: the stored->card bridge.
//
// The card builder (delivery-html-selftest.js) is the verified escaping core.
// This suite verifies the ADAPTER (toCardResult) that turns a stored/view
// result (which carries `totalScore` / `percentage` / `questionScores`) into the
// complete shape the card reads (`total` / `totalPercent` / `stats`), and that a
// hostile name survives that bridge still neutralised. The chart-drawing path
// mirrors the browser view: a Proxy-backed canvas stub stands in for
// document.createElement('canvas').
import { test, check, summary } from './_testkit.mjs';

const delivery = await import('../src/services/delivery-html.js');
const { buildResultHTMLCard, toCardResult } = delivery.default;
const { drawAnswerSheetAnnotation } = await import('../src/services/report_charts.js');

const exam = { id: 'exam-1', name: 'Mid-Term Physics' };

// ---- toCardResult: stored shape -> complete shape ----
test('toCardResult maps totalScore/percentage onto the card fields', () => {
  const stored = { rollNumber: '007', studentName: 'Ada', totalScore: 42, percentage: 84, grade: 'A', rank: 1, percentile: 95, maxMarks: 50, status: 'complete', questionScores: [] };
  const card = toCardResult(stored);
  check('total comes from totalScore', card.total === 42);
  check('totalPercent comes from percentage', card.totalPercent === 84);
  check('preserves the original record', card.rollNumber === '007' && card.grade === 'A' && card.maxMarks === 50);
});

test('toCardResult derives stats from questionScores when none are stored', () => {
  const stored = {
    rollNumber: '007',
    questionScores: [
      { questionId: 1, state: 'correct' },
      { questionId: 2, state: 'wrong' },
      { questionId: 3, state: 'wrong' },
      { questionId: 4, state: 'unanswered' },
    ],
  };
  const card = toCardResult(stored);
  check('correct count derived from questionScores', card.stats.correct === 1);
  check('wrong count derived from questionScores', card.stats.wrong === 2);
  check('unanswered count derived from questionScores', card.stats.unanswered === 1);
});

test('toCardResult keeps pre-existing stats and does not overwrite them', () => {
  const stored = {
    rollNumber: '007',
    total: 42,
    totalPercent: 84,
    stats: { correct: 5, wrong: 1, unanswered: 0 },
    questionScores: [{ questionId: 1, state: 'correct' }],
  };
  const card = toCardResult(stored);
  check('existing total is preserved', card.total === 42);
  check('existing stats are preserved', card.stats.correct === 5 && card.stats.wrong === 1);
});

test('toCardResult tolerates null / non-object / partial input', () => {
  check('null passes through', toCardResult(null) === null);
  check('missing questionScores -> empty derived stats', toCardResult({ rollNumber: '1' }).stats.correct === 0);
  const mapped = toCardResult({ rollNumber: '1', totalScore: 3, percentage: 60 });
  check('missing questionScores still maps the score', mapped.total === 3 && mapped.totalPercent === 60);
});

// ---- end-to-end card build via the adapter ----
test('a stored-shape result renders meaningful KPIs after the adapter', () => {
  const stored = { rollNumber: '007', studentName: 'Ada Lovelace', totalScore: 42, percentage: 84, grade: 'A', rank: 1, percentile: 95, maxMarks: 50, status: 'complete', questionScores: [{ questionId: 1, state: 'correct' }] };
  const html = buildResultHTMLCard(toCardResult(stored), { exam });
  check('name renders', html.includes('Ada Lovelace'));
  check('score shows total / max', html.includes('42 / 50'));
  check('percent renders', html.includes('84.0%'));
  check('grade renders', html.includes('A'));
  check('no pending banner for a complete result', !html.includes('Pending Review'));
});

test('a hostile stored name stays neutralised through the adapter + card', () => {
  const stored = { rollNumber: '007', studentName: '</script><script>window.location="http://evil"</script>', totalScore: 42, percentage: 84, status: 'complete', questionScores: [] };
  const html = buildResultHTMLCard(toCardResult(stored), { exam });
  check('only the legit JSON script tag closes (no leaked </script>)', (html.match(/<\/script>/g) || []).length === 1);
  check('no raw <script> opens', !html.includes('<script>'));
  check('name is HTML-escaped', html.includes('&lt;/script&gt;&lt;script&gt;'));
});

// ---- chart-drawing path mirrors the browser view ----
function makeCtx() {
  const noop = () => {};
  const base = {
    clearRect: noop, fillRect: noop, strokeRect: noop, fillText: noop, strokeText: noop,
    stroke: noop, fill: noop, beginPath: noop, moveTo: noop, lineTo: noop, arc: noop,
    arcTo: noop, closePath: noop, quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    setLineDash: noop, clip: noop, transform: noop,
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
  };
  return new Proxy(base, {
    get(t, k) { return Object.prototype.hasOwnProperty.call(t, k) ? t[k] : noop; },
    set(t, k, v) { t[k] = v; return true; },
  });
}

function makeCanvas() {
  return {
    width: 720,
    height: 120,
    getContext: () => makeCtx(),
    toDataURL: (type) => `data:${type || 'image/jpeg'};base64,MOCKBASE64`,
    toBlob: (cb) => cb({ size: 1, type: 'image/jpeg' }),
  };
}

test('chart step produces a data URL the card embeds inline', () => {
  const canvas = makeCanvas();
  drawAnswerSheetAnnotation(canvas, {
    questions: [
      { qId: 1, key: 'A', option: 0, outcome: 'correct', max: 4 },
      { qId: 2, key: 'B', option: 1, outcome: 'incorrect', max: 4 },
    ],
    totalMarks: 42,
    studentMarks: 42,
    title: 'Bubble Sheet',
  });
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  check('chart draws without throwing and yields a data URL', /^data:image\/jpeg;base64,/.test(dataUrl));

  const html = buildResultHTMLCard({ rollNumber: '007', studentName: 'Ada', status: 'complete' }, { exam, charts: [{ title: 'Bubble Sheet', dataUrl }] });
  check('chart data URL is embedded inline', html.includes(`src="${dataUrl}"`));
  check('chart title renders', html.includes('Bubble Sheet'));
});

summary();
