// Self-test for P1.5 item analytics and the analysis-view adapters.
// Covers difficulty, point-biserial discrimination, flags (low discrimination,
// extreme difficulty, wrong-key heuristic), degenerate cases, multi-set
// labelling, invalid/SUBJECTIVE exclusions, persisted-result adaptation, score
// distribution, sorting/filtering and CSV export.
import { test, check, summary } from './_testkit.mjs';

import { computeItemStats } from '../src/services/item-analytics.js';
import { OUTCOMES } from '../src/services/scoring.js';
import {
  toAnalyticsResults, buildAnalysisModel, scoreDistribution,
  filterItemsBySet, sortItems, analysisCsv,
} from '../src/views/results/analysis-view.js';

function examFor(keySets) {
  return { keySet: { sets: keySets }, maxMarks: 100 };
}

function outcome(questionId, set, value) {
  return { questionId, set, outcome: value };
}

test('difficulty and discrimination are computed across students', () => {
  const keySets = [{
    set: '01',
    questions: [
      { id: 1, type: 'MCQ_4' },
      { id: 2, type: 'MCQ_4' },
      { id: 3, type: 'MCQ_4' },
    ],
  }];
  const results = [
    { total: { score: 3 }, outcomes: [outcome(1, '01', OUTCOMES.CORRECT), outcome(2, '01', OUTCOMES.CORRECT), outcome(3, '01', OUTCOMES.CORRECT)] },
    { total: { score: 2 }, outcomes: [outcome(1, '01', OUTCOMES.CORRECT), outcome(2, '01', OUTCOMES.CORRECT), outcome(3, '01', OUTCOMES.INCORRECT)] },
    { total: { score: 1 }, outcomes: [outcome(1, '01', OUTCOMES.CORRECT), outcome(2, '01', OUTCOMES.INCORRECT), outcome(3, '01', OUTCOMES.INCORRECT)] },
    { total: { score: 0 }, outcomes: [outcome(1, '01', OUTCOMES.CORRECT), outcome(2, '01', OUTCOMES.INCORRECT), outcome(3, '01', OUTCOMES.INCORRECT)] },
  ];
  const { items } = computeItemStats(results, examFor(keySets));
  const q1 = items.find((x) => x.questionId === 1);
  const q2 = items.find((x) => x.questionId === 2);
  check('q1 difficulty 1', q1.difficulty === 1);
  check('q1 discrimination null (all correct)', q1.discrimination === null);
  check('q1 extreme-difficulty flag', q1.flags.includes('extreme-difficulty'));
  check('q2 difficulty 0.5', q2.difficulty === 0.5);
  check('q2 positive discrimination', q2.discrimination > 0.5);
  check('q2 no low-discrimination flag', !q2.flags.includes('low-discrimination'));
  check('no NaN values', items.every((x) => x.discrimination === null || Number.isFinite(x.discrimination)));
});

test('all-incorrect item is degenerate and flagged extreme, not NaN', () => {
  const keySets = [{ set: '01', questions: [{ id: 1, type: 'MCQ_4' }] }];
  const results = [0, 1, 2].map((score) => ({
    total: { score }, outcomes: [outcome(1, '01', OUTCOMES.INCORRECT)],
  }));
  const { items } = computeItemStats(results, examFor(keySets));
  check('difficulty 0', items[0].difficulty === 0);
  check('discrimination null', items[0].discrimination === null);
  check('extreme-difficulty flag', items[0].flags.includes('extreme-difficulty'));
});

test('wrong-key heuristic fires on a flipped item only', () => {
  const keySets = [{
    set: '01',
    questions: [{ id: 1, type: 'MCQ_4' }, { id: 2, type: 'MCQ_4' }],
  }];
  const results = [];
  for (let i = 0; i < 10; i += 1) {
    const high = i >= 5;
    results.push({
      total: { score: i + 1 },
      outcomes: [
        // Item 1: only the weakest student is "correct"; high scorers are wrong.
        outcome(1, '01', i === 0 ? OUTCOMES.CORRECT : OUTCOMES.INCORRECT),
        // Item 2: normal positive item.
        outcome(2, '01', high ? OUTCOMES.CORRECT : OUTCOMES.INCORRECT),
      ],
    });
  }
  const { items } = computeItemStats(results, examFor(keySets));
  const flipped = items.find((x) => x.questionId === 1);
  const normal = items.find((x) => x.questionId === 2);
  check('flipped difficulty 0.1', flipped.difficulty === 0.1);
  check('flipped discrimination negative', flipped.discrimination < 0);
  check('flipped wrong-key-suspect', flipped.flags.includes('wrong-key-suspect'));
  check('normal item not wrong-key-suspect', !normal.flags.includes('wrong-key-suspect'));
});

test('invalid and SUBJECTIVE items are excluded and counted', () => {
  const keySets = [{
    set: '01',
    questions: [
      { id: 1, type: 'MCQ_4' },
      { id: 2, type: 'MCQ_4', invalid: true },
      { id: 3, type: 'SUBJECTIVE' },
    ],
  }];
  const results = [{
    total: { score: 2 },
    outcomes: [outcome(1, '01', OUTCOMES.CORRECT), outcome(2, '01', OUTCOMES.INVALID), outcome(3, '01', OUTCOMES.SUBJECTIVE)],
  }];
  const stats = computeItemStats(results, examFor(keySets));
  check('one analysable item', stats.items.length === 1);
  check('two excluded items', stats.excludedCount === 2);
});

test('multi-set items are labelled per set', () => {
  const keySets = [
    { set: '01', questions: [{ id: 1, type: 'MCQ_4' }] },
    { set: '02', questions: [{ id: 1, type: 'MCQ_4' }] },
  ];
  const results = [
    { total: { score: 1 }, outcomes: [outcome(1, '01', OUTCOMES.CORRECT)] },
    { total: { score: 0 }, outcomes: [outcome(1, '02', OUTCOMES.INCORRECT)] },
  ];
  const { items } = computeItemStats(results, examFor(keySets));
  check('two set-labelled rows', items.length === 2);
  check('set 01 present', items.some((x) => x.set === '01'));
  check('set 02 present', items.some((x) => x.set === '02'));
});

test('persisted results are adapted to the analytics contract', () => {
  const persisted = [{
    setId: '01',
    totalScore: 7,
    questionScores: [
      { questionId: 1, outcome: OUTCOMES.CORRECT },
      { questionId: 2, outcome: OUTCOMES.INCORRECT },
    ],
  }];
  const adapted = toAnalyticsResults(persisted);
  check('total score mapped', adapted[0].total.score === 7);
  check('outcomes mapped', adapted[0].outcomes.length === 2);
  check('set inferred from result', adapted[0].outcomes[0].set === '01');
});

test('analysis-view helpers: distribution, filter, sort and CSV', () => {
  const results = [
    { totalScore: 9, percentage: 90, rank: 1 },
    { totalScore: 5, percentage: 50, rank: 2 },
    { totalScore: 2, percentage: 20, rank: 3 },
  ];
  const distribution = scoreDistribution(results);
  check('ten buckets', distribution.length === 10);
  check('90 bucket count 1', distribution[9].count === 1);
  check('50 bucket count 1', distribution[5].count === 1);
  check('20 bucket count 1', distribution[2].count === 1);

  const items = [
    { questionId: 3, set: '01', difficulty: 0.9, discrimination: 0.1, flags: [] },
    { questionId: 1, set: '02', difficulty: 0.2, discrimination: -0.2, flags: ['wrong-key-suspect'] },
    { questionId: 2, set: '01', difficulty: 0.5, discrimination: null, flags: [] },
  ];
  check('filter by set', filterItemsBySet(items, '01').length === 2);
  check('filter all', filterItemsBySet(items, 'all').length === 3);
  check('sort by difficulty asc', sortItems(items, 'difficulty', 'asc')[0].questionId === 1);
  check('sort by question id desc', sortItems(items, 'questionId', 'desc')[0].questionId === 3);
  const csv = analysisCsv(filterItemsBySet(items, '01'));
  check('CSV header', csv.includes('question,set,attempts,correct,difficulty,discrimination,flags'));
  check('CSV wrong-key row', csv.includes('wrong-key-suspect') === false);
});

test('analysis model joins persisted results and key sets', () => {
  const keySets = [{ set: '01', questions: [{ id: 1, type: 'MCQ_4' }, { id: 2, type: 'MCQ_4' }] }];
  const results = [
    { setId: '01', totalScore: 2, questionScores: [{ questionId: 1, outcome: OUTCOMES.CORRECT }, { questionId: 2, outcome: OUTCOMES.CORRECT }] },
    { setId: '01', totalScore: 0, questionScores: [{ questionId: 1, outcome: OUTCOMES.INCORRECT }, { questionId: 2, outcome: OUTCOMES.INCORRECT }] },
  ];
  const model = buildAnalysisModel(results, keySets);
  check('two item rows', model.items.length === 2);
  check('excluded count zero', model.excludedCount === 0);
  check('difficulty 0.5', model.items.every((x) => x.difficulty === 0.5));
});

summary();
