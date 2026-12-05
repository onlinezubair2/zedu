// Self-test for P2.5 thresholding (Otsu + illumination classifier + guard).
import { test, check, summary } from './_testkit.mjs';
import {
  otsuThreshold,
  binarize,
  binarizeLocal,
  classifyIllumination,
  isDegenerate,
  histogram,
  chooseMethod,
  buildIntegral,
  boxSum,
  DEGENERATE_FOREGROUND_RATIO,
} from '../src/services/thresholding.js';

// Build a grayscale image with a rectangular ink block on a paper background.
function synthetic({ w = 100, h = 100, ink = 20, paper = 230, inkRect = null } = {}) {
  const data = new Uint8Array(w * h).fill(paper);
  if (inkRect) {
    const { x, y, rw, rh } = inkRect;
    for (let yy = y; yy < y + rh; yy++) {
      for (let xx = x; xx < x + rw; xx++) data[yy * w + xx] = ink;
    }
  }
  return { data, width: w, height: h };
}

test('otsu separates a bimodal image', () => {
  const img = synthetic({ inkRect: { x: 10, y: 10, rw: 40, rh: 40 } });
  const { threshold, foregroundRatio } = otsuThreshold(img.data);
  check('threshold is between ink and paper', threshold >= 20 && threshold < 230);
  check('foreground ratio ~16% (1600/10000)', Math.abs(foregroundRatio - 0.16) < 0.02);
});

test('binarize returns 1 for ink and 0 for paper', () => {
  const img = synthetic({ inkRect: { x: 10, y: 10, rw: 40, rh: 40 } });
  const out = binarize(img);
  check('method is otsu', out.method === 'otsu');
  check('not degenerate', out.degenerate === false);
  check('ink pixel is foreground (1)', out.binary[15 * 100 + 15] === 1);
  check('paper pixel is background (0)', out.binary[80 * 100 + 80] === 0);
});

test('degenerate guard flags a uniform (all-ink) image', () => {
  const allInk = synthetic({ ink: 10, paper: 10 });
  const out = binarize(allInk);
  check('uniform image is degenerate', out.degenerate === true);
  check('isDegenerate() agrees', isDegenerate(out.foregroundRatio) === true);
});

test('degenerate guard flags a >95% foreground image', () => {
  // 96% dark pixels + 4% paper: Otsu puts nearly everything in foreground.
  // disable the fallback chain here to test the raw Otsu guard itself.
  const w = 100, h = 100;
  const data = new Uint8Array(w * h).fill(10);
  for (let i = 0; i < 400; i++) data[i] = 240; // first 400 px light
  const out = binarize({ data, width: w, height: h }, { fallback: false });
  check('foregroundRatio >= 0.95', out.foregroundRatio >= DEGENERATE_FOREGROUND_RATIO);
  check('degenerate true', out.degenerate === true);
});

test('degenerate guard flags an all-paper image', () => {
  const allPaper = synthetic({ ink: 240, paper: 240 });
  const out = binarize(allPaper);
  check('degenerate true for all-paper', out.degenerate === true);
  check('foregroundRatio <= 0.05', out.foregroundRatio <= 1 - DEGENERATE_FOREGROUND_RATIO);
});

test('histogram sums to pixel count', () => {
  const img = synthetic({ w: 50, h: 40 });
  const h = histogram(img.data);
  const sum = h.reduce((a, b) => a + b, 0);
  check('histogram total equals pixels', sum === 2000);
});

test('classifyIllumination: flat image is uniform', () => {
  const flat = synthetic({ paper: 200, ink: 200 });
  const c = classifyIllumination(flat);
  check('blockSpread ~0', c.blockSpread <= 2);
  check('uniform true', c.uniform === true);
  check('16 blocks', c.blocks === 16);
});

test('classifyIllumination: strong gradient is non-uniform', () => {
  const w = 100, h = 100;
  const data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) data[y * w + x] = Math.round((x / (w - 1)) * 240);
  }
  const c = classifyIllumination({ data, width: w, height: h });
  check('blockSpread large', c.blockSpread > 40);
  check('uniform false', c.uniform === false);
});

test('integral image box sum matches naive sum', () => {
  const w = 10, h = 10;
  const data = new Uint8Array(w * h);
  for (let i = 0; i < data.length; i++) data[i] = i % 256;
  const integral = buildIntegral(data, w, h);
  let naive = 0;
  for (let y = 2; y <= 5; y++) for (let x = 3; x <= 7; x++) naive += data[y * w + x];
  const box = boxSum(integral, w, 3, 2, 7, 5);
  check('box sum equals naive', box === naive);
});

test('P3.1 adaptive-mean binarizes a small mark on paper', () => {
  const w = 60, h = 60;
  const data = new Uint8Array(w * h).fill(230);
  for (let y = 28; y < 34; y++) for (let x = 28; x < 34; x++) data[y * w + x] = 20;
  const out = binarizeLocal(data, w, h, 'adaptive-mean', { window: 21 });
  check('method adaptive-mean', out.method === 'adaptive-mean');
  check('mark is ink', out.binary[31 * w + 31] === 1);
  check('paper is background', out.binary[5 * w + 5] === 0);
});

test('P3.1 sauvola binarizes a mark on a gradient/shadow image', () => {
  const w = 80, h = 80;
  const data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // bright gradient background with a small dark mark near the centre
      data[y * w + x] = 120 + Math.round((x / w) * 100);
    }
  }
  for (let y = 37; y < 43; y++) for (let x = 37; x < 43; x++) data[y * w + x] = 20;
  const out = binarizeLocal(data, w, h, 'sauvola', { window: 21 });
  check('sauvola method', out.method === 'sauvola');
  check('mark is ink', out.binary[39 * w + 39] === 1);
  check('background is not ink', out.binary[5 * w + 75] === 0);
});

test('P3.1 dispatch: binarize(method:sauvola) runs local', () => {
  const img = synthetic({ inkRect: { x: 10, y: 10, rw: 30, rh: 30 }, w: 60, h: 60 });
  const out = binarize(img, { method: 'sauvola' });
  check('sauvola runs', out.method === 'sauvola');
  check('has binary output', out.binary.length === img.width * img.height);
});

test('P3.1 fallback chain: degenerate otsu retries sauvola', () => {
  // A uniform mid-grey image makes Otsu degenerate; fallback should engage.
  const w = 40, h = 40;
  const data = new Uint8Array(w * h).fill(128);
  const out = binarize({ data, width: w, height: h }, { method: 'otsu' });
  check('fellBack flag set', out.fellBack === true);
  check('method reports sauvola fallback', /sauvola/.test(out.method));
});

test('P3.1 chooseMethod routes by illumination spread', () => {
  check('uniform -> otsu', chooseMethod({ uniform: true, blockSpread: 5 }) === 'otsu');
  check('mid spread -> adaptive-mean', chooseMethod({ uniform: false, blockSpread: 50 }) === 'adaptive-mean');
  check('high spread -> sauvola', chooseMethod({ uniform: false, blockSpread: 80 }) === 'sauvola');
  check('degraded kind -> sauvola', chooseMethod({ uniform: true, blockSpread: 5 }, 'degraded') === 'sauvola');
});

summary();
