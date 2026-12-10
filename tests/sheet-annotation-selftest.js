// Self-test for original-sheet annotation (live preview + report overlays).
import { test, check, summary } from './_testkit.mjs';

import { buildAdmGeometry } from '../src/services/adm-sheet.js';
import { buildAnnotationMarks, drawAnnotatedSheet, ANNOTATION_MARK } from '../src/services/sheet-annotation.js';

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const SCALE_2 = [2, 0, 0, 0, 2, 0, 0, 0, 1];
const geometry = buildAdmGeometry('tpl-ADM-S50-v1');

function q(id, key, outcome, option) {
  return { questionId: id, key, outcome, max: 1, attempted: Boolean(option), option };
}

const scores = [q(1, 'A', 'correct', 'A'), q(2, 'B', 'incorrect', 'C'), q(3, 'C', 'unattempted', null), q(4, 'D', 'incorrect', 'B')];
const reads = [
  { questionId: 1, option: 'A', fillRatio: 0.9 },
  { questionId: 2, option: 'C', fillRatio: 0.9 },
  { questionId: 4, option: 'B', fillRatio: 0.9 },
];
const reviewItems = [{ questionId: 4, reason: 'ambiguous', state: 'open' }];

function mockCtx() {
  const calls = [];
  const noop = (name) => (...args) => calls.push({ name, args });
  return {
    calls,
    clearRect: noop('clearRect'), fillRect: noop('fillRect'), strokeRect: noop('strokeRect'),
    fillText: (...args) => calls.push({ name: 'fillText', args }),
    beginPath: noop('beginPath'), moveTo: noop('moveTo'), lineTo: noop('lineTo'), stroke: noop('stroke'),
    fill: noop('fill'), arc: noop('arc'), arcTo: noop('arcTo'), closePath: noop('closePath'),
    save: noop('save'), restore: noop('restore'), drawImage: noop('drawImage'),
    measureText: () => ({ width: 100 }),
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '', lineCap: '',
  };
}

test('marks distinguish correct, incorrect, omitted and review', () => {
  const marks = buildAnnotationMarks({
    templateId: 'tpl-ADM-S50-v1', homography: IDENTITY, questionScores: scores, reads, reviewItems,
  });
  const byId = new Map(marks.map((m) => [m.questionId, m]));
  check('correct tick', byId.get(1).type === ANNOTATION_MARK.CORRECT);
  check('incorrect cross', byId.get(2).type === ANNOTATION_MARK.INCORRECT);
  check('omitted question mark', byId.get(3).type === ANNOTATION_MARK.OMITTED);
  check('review is distinct from omitted', byId.get(4).type === ANNOTATION_MARK.REVIEW && byId.get(3).type !== byId.get(4).type);
});

test('marks use the authoritative option centres', () => {
  const marks = buildAnnotationMarks({
    geometry, homography: IDENTITY, questionScores: scores, reads, reviewItems: [],
  });
  const q1 = geometry.questions.find((x) => x.question === 1);
  const a = q1.options.find((o) => o.label === 'A');
  const mark = marks.find((m) => m.questionId === 1);
  check('correct mark lands on the selected A centre', Math.abs(mark.x - a.centerX) < 0.001 && Math.abs(mark.y - q1.centerY) < 0.001);
});

test('a scaled homography maps marks into the scan coordinate system', () => {
  const marks = buildAnnotationMarks({
    geometry, homography: SCALE_2, questionScores: scores, reads, reviewItems: [],
  });
  const q1 = geometry.questions.find((x) => x.question === 1);
  const a = q1.options.find((o) => o.label === 'A');
  const mark = marks.find((m) => m.questionId === 1);
  check('x doubled', Math.abs(mark.x - a.centerX * 2) < 0.001);
  check('y doubled', Math.abs(mark.y - q1.centerY * 2) < 0.001);
});

test('drawing a complete sheet shows marks and a confirmed grade stamp', () => {
  const ctx = mockCtx();
  const canvas = { width: 1000, height: 1400, getContext: () => ctx };
  const source = { width: 1000, height: 1400 };
  const before = JSON.stringify(source);
  const marks = buildAnnotationMarks({ geometry, homography: IDENTITY, questionScores: scores, reads, reviewItems: [] });
  drawAnnotatedSheet(canvas, {
    originalImage: source, marks, obtainedMarks: 1, maximumMarks: 4, grade: 'B', status: 'complete',
    identity: { studentName: 'Ahmed Raza', rollNumber: '92361' },
  });
  check('original source unchanged', JSON.stringify(source) === before);
  check('original drawn', ctx.calls.some((c) => c.name === 'drawImage'));
  const texts = ctx.calls.filter((c) => c.name === 'fillText').map((c) => c.args[0]);
  check('question marks rendered', texts.includes('?'));
  check('score stamp rendered', texts.includes('OBTAINED: 1 / 4'));
  check('grade rendered', texts.includes('GRADE: B'));
  check('identity rendered', texts.some((t2) => String(t2).includes('Ahmed Raza')));
});

test('pending results show provisional wording, not a confirmed grade', () => {
  const ctx = mockCtx();
  const canvas = { width: 1000, height: 1400, getContext: () => ctx };
  const marks = buildAnnotationMarks({ geometry, homography: IDENTITY, questionScores: scores, reads, reviewItems });
  drawAnnotatedSheet(canvas, {
    marks, obtainedMarks: 1, maximumMarks: 4, grade: 'B', status: 'pending-review', provisional: true,
  });
  const texts = ctx.calls.filter((c) => c.name === 'fillText').map((c) => c.args[0]);
  check('grade pending', texts.includes('GRADE PENDING'));
  check('provisional label', texts.includes('PROVISIONAL RESULT'));
  check('no confirmed grade', !texts.includes('GRADE: B'));
});

test('missing geometry produces no invented marks', () => {
  check('no marks without homography', buildAnnotationMarks({ templateId: 'tpl-ADM-S50-v1', homography: null, questionScores: scores }).length === 0);
  check('no marks without template', buildAnnotationMarks({ homography: IDENTITY, questionScores: scores }).length === 0);
});

summary();
