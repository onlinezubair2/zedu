// P2.1 - Sheet geometry self-test.
// mm-to-px round-trip, bubble grid placement, digit-grid placement,
// corner marker positions, two-up cut-line clearance, and bubble grid fit.

import { test, check, summary } from './_testkit.mjs';
import * as geo from '../src/services/sheet-geometry.js';

test('mm-to-px round-trip: common values stay within 1 px', () => {
  const results = geo.verifyRoundTrip();
  results.forEach((r) => check(`mm=${r.mm} -> ${r.back} mm (diff=${r.diff})`, r.ok));
});

test('mm-to-px: 300 dpi gives ~11.81 px/mm', () => {
  check('PX_PER_MM', geo.PX_PER_MM >= 11.8 && geo.PX_PER_MM <= 11.82);
});

test('mm-to-px: 4 mm bubble diameter maps to 47 px', () => {
  check('4 mm -> 47 px', geo.mmToPx(4) === 47);
});

test('page dimensions: A4 at 300 dpi is 2480 x 3508', () => {
  const dims = geo.getPageDimensions();
  check('width 2480', dims.width === 2480);
  check('height 3508', dims.height === 3508);
});

test('bubble geometry: diameter=47, center step=49', () => {
  check('BUBBLE_DIAMETER_PX=47', geo.BUBBLE_DIAMETER_PX === 47);
  check('BUBBLE_CENTER_PX=49', geo.BUBBLE_CENTER_PX === 49);
});

test('bubble position: returns x, y, radius correctly at origin', () => {
  const pos = geo.getBubblePosition(0, 0, 0, 0, geo.BUBBLE_CENTER_PX, geo.BUBBLE_CENTER_PX);
  check('x is half center', pos.x === geo.BUBBLE_CENTER_PX / 2);
  check('y is half center', pos.y === geo.BUBBLE_CENTER_PX / 2);
  check('radius is half diameter', pos.radius === geo.BUBBLE_DIAMETER_PX / 2);
});

test('set-code zone: 4 options A-D', () => {
  check('options', geo.SET_CODE_OPTIONS.length === 4);
  check('A', geo.SET_CODE_OPTIONS[0] === 'A');
  check('B', geo.SET_CODE_OPTIONS[1] === 'B');
  check('C', geo.SET_CODE_OPTIONS[2] === 'C');
  check('D', geo.SET_CODE_OPTIONS[3] === 'D');
});

test('set-code bubble positions: 4 bubbles generated', () => {
  const positions = geo.getSetCodeBubblePositions(geo.MARGIN_LEFT_PX);
  check('count', positions.length === 4);
  check('labels', positions.map((p) => p.label).join(',') === 'A,B,C,D');
});

test('roll grid: 10 columns x 3 rows = 30 bubbles', () => {
  const positions = geo.getRollGridBubblePositions(geo.MARGIN_LEFT_PX, geo.ROLL_GRID_ZONE_TOP_PX);
  check('columns', geo.ROLL_GRID_COLUMNS === 10);
  check('rows', geo.ROLL_GRID_ROWS === 3);
  check('total', positions.length === 30);
});

test('question grid: 25 questions in 3 rows', () => {
  const positions = geo.getQuestionBubblePositions(geo.MARGIN_LEFT_PX, geo.QUESTIONS_ZONE_TOP_PX, 25);
  check('count 25', positions.length === 25);
  check('first q=1', positions[0].question === 1);
  check('q10 col9', positions[9].question === 10);
  check('q11 row1', positions[10].question === 11);
  check('last q25', positions[24].question === 25);
});

test('question grid: 100 questions in 10 rows', () => {
  const positions = geo.getQuestionBubblePositions(geo.MARGIN_LEFT_PX, geo.QUESTIONS_ZONE_TOP_PX, 100);
  check('count 100', positions.length === 100);
  check('rows 10', geo.getQuestionRowsCount(100) === 10);
});

test('question grid: 200 questions in 20 rows', () => {
  const positions = geo.getQuestionBubblePositions(geo.MARGIN_LEFT_PX, geo.QUESTIONS_ZONE_TOP_PX, 200);
  check('count 200', positions.length === 200);
  check('rows 20', geo.getQuestionRowsCount(200) === 20);
});

test('question options: A-J for 10 columns', () => {
  const positions = geo.getQuestionBubblePositions(geo.MARGIN_LEFT_PX, geo.QUESTIONS_ZONE_TOP_PX, 10);
  const expected = 'A,B,C,D,E,F,G,H,I,J';
  check('options match', positions.map((p) => p.option).join(',') === expected);
});

test('numeric grid: 10 digits per column', () => {
  const positions = geo.getNumericGridBubblePositions(0, 0, 1, false, false);
  const digitCols = positions.filter((p) => !p.type);
  check('10 digits', digitCols.length === 10);
});

test('numeric grid: sign column with +/-', () => {
  const positions = geo.getNumericGridBubblePositions(0, 0, 1, true, false);
  const signs = positions.filter((p) => p.type === 'sign');
  check('2 signs', signs.length === 2);
  check('plus and minus', signs.map((s) => s.value).join(',') === '+,-');
});

test('numeric grid: decimal-place column with 0-4', () => {
  const positions = geo.getNumericGridBubblePositions(0, 0, 1, false, true);
  const decimals = positions.filter((p) => p.type === 'decimal');
  check('5 decimal places', decimals.length === 5);
});

test('bubble grid fit: 25 questions fits', () => {
  const result = geo.verifyBubbleGridFit(25);
  check('fits', result.fits === true);
  check('rows 3', result.rows === 3);
  check('no overflow', result.overflowPx === 0);
});

test('bubble grid fit: 200 questions fits', () => {
  const result = geo.verifyBubbleGridFit(200);
  check('fits', result.fits === true);
  check('rows 20', result.rows === 20);
});

test('bubble grid fit: 600 questions overflows', () => {
  const result = geo.verifyBubbleGridFit(600);
  check('does not fit', result.fits === false);
  check('has overflow', result.overflowPx > 0);
});

test('corner markers: 4 markers with IDs 0-3', () => {
  const page = geo.getPageDimensions();
  const markers = geo.getCornerMarkerPositions(page.width, page.height);
  check('top_left id=0', markers.top_left.id === 0);
  check('top_right id=1', markers.top_right.id === 1);
  check('bottom_right id=2', markers.bottom_right.id === 2);
  check('bottom_left id=3', markers.bottom_left.id === 3);
});

test('corner markers: all within margins', () => {
  const page = geo.getPageDimensions();
  const markers = geo.getCornerMarkerPositions(page.width, page.height);
  Object.values(markers).forEach((m) => {
    check(`marker x>${geo.MARGIN_LEFT_PX} x<${page.width - geo.MARGIN_RIGHT_PX}`,
      m.center.x > geo.MARGIN_LEFT_PX && m.center.x < page.width - geo.MARGIN_RIGHT_PX);
    check(`marker y>${geo.MARGIN_TOP_PX} y<${page.height - geo.MARGIN_BOTTOM_PX}`,
      m.center.y > geo.MARGIN_TOP_PX && m.center.y < page.height - geo.MARGIN_BOTTOM_PX);
  });
});

test('two-up layout: splits into two regions', () => {
  const page = geo.getPageDimensions();
  const regions = geo.getTwoUpSheetRegions(page.width, page.height);
  check('heights add up', regions.top.height + regions.bottom.height === page.height);
  check('widths match', regions.top.width === page.width && regions.bottom.width === page.width);
});

test('two-up cut-line clearance: passes for A4', () => {
  const page = geo.getPageDimensions();
  const regions = geo.getTwoUpSheetRegions(page.width, page.height);
  const clearance = geo.verifyCutLineClearance(page.height, regions.top.height);
  check('clears', clearance.clears === true);
  check('top fits', clearance.topFits === true);
  check('bottom fits', clearance.bottomFits === true);
});

test('zone positions: header starts at top margin', () => {
  check('header zone', geo.HEADER_ZONE_TOP_PX === geo.MARGIN_TOP_PX);
});

test('zone positions: questions zone below roll grid', () => {
  check('questions after roll', geo.QUESTIONS_ZONE_TOP_PX > geo.ROLL_GRID_ZONE_TOP_PX);
});

test('margins: all positive', () => {
  check('top margin', geo.MARGIN_TOP_PX > 0);
  check('bottom margin', geo.MARGIN_BOTTOM_PX > 0);
  check('left margin', geo.MARGIN_LEFT_PX > 0);
  check('right margin', geo.MARGIN_RIGHT_PX > 0);
});

test('OMR layout: each question has one bubble per option', () => {
  const layout = geo.getOmrBubbleLayout({ zoneLeft: geo.MARGIN_LEFT_PX, zoneTop: geo.QUESTIONS_ZONE_TOP_PX, questionCount: 25 });
  check('25 questions x 4 options = 100 bubbles', layout.length === 100);
  const q1 = layout.filter((b) => b.question === 1);
  check('q1 has 4 options', q1.length === 4);
  check('q1 options A-D', q1.map((b) => b.option).join(',') === 'A,B,C,D');
  const q25 = layout.filter((b) => b.question === 25);
  check('q25 has 4 options', q25.length === 4);
});

test('OMR layout: option bubbles are horizontally spaced', () => {
  const layout = geo.getOmrBubbleLayout({ zoneLeft: geo.MARGIN_LEFT_PX, zoneTop: geo.QUESTIONS_ZONE_TOP_PX, questionCount: 4 });
  const q1 = layout.filter((b) => b.question === 1).sort((a, b) => a.optionIndex - b.optionIndex);
  check('options share a row (same y)', q1.every((b) => b.y === q1[0].y));
  check('options step right by BUBBLE_CENTER_PX', q1[1].x - q1[0].x === geo.BUBBLE_CENTER_PX);
});

test('OMR layout: all bubbles fit inside the page', () => {
  const dims = geo.getPageDimensions();
  const layout = geo.getOmrBubbleLayout({ zoneLeft: geo.MARGIN_LEFT_PX, zoneTop: geo.QUESTIONS_ZONE_TOP_PX, questionCount: 200 });
  check('all x within page', layout.every((b) => b.x > 0 && b.x < dims.width));
  check('all y within page', layout.every((b) => b.y > 0 && b.y < dims.height));
});

test('getQuestionsZoneTopPx accounts for numeric blocks', () => {
  const none = geo.getQuestionsZoneTopPx({ numeric: { blockCount: 0 } });
  const three = geo.getQuestionsZoneTopPx({ numeric: { blockCount: 3 } });
  check('no blocks = header bottom (below roll grid)', none === geo.HEADER_BOTTOM_PX);
  check('no blocks at or below zone top', none >= geo.QUESTIONS_ZONE_TOP_PX);
  check('three blocks pushes grid down', three > none);
});

summary();
