// Self-test for P2.7 review view + gating (jsdom render smoke + gate logic).
// Uses jsdom directly (no app boot) so it stays fast and deterministic.
import { test, check, summary } from './_testkit.mjs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.File = dom.window.File;

const { default: ScanReviewView } = await import('../src/views/scan/scan-review-view.js');
const { resultStatus, resolveReviewItem } = await import('../src/services/results.js');

function fakeApp() {
  return {
    toast() {},
    routeTo() {},
    bus: { emit() {}, on() {} },
  };
}

function makeResult(openCount) {
  return {
    id: 'r1',
    status: openCount ? 'pending-review' : 'complete',
    reviewItems: Array.from({ length: openCount }, (_, i) => ({
      id: `rvi-${i}`,
      questionId: i + 1,
      option: 'B',
      reason: 'band-review',
      state: 'open',
    })),
    reads: [{ questionId: 1, option: 'A', auditSample: true, confidence: 0.99 }],
  };
}

test('review view renders the queue with open items', () => {
  const view = new ScanReviewView(fakeApp(), { query: {}, state: { result: makeResult(2) } });
  const node = view.render();
  check('renders an article', node.tagName === 'ARTICLE');
  check('has review title', /Review/i.test(node.textContent));
  check('shows remaining count', /remaining/i.test(node.textContent));
  check('renders 2 item cards', node.querySelectorAll('.review-item').length === 2);
});

test('review gating: pending-review blocks export button', () => {
  const view = new ScanReviewView(fakeApp(), { query: {}, state: { result: makeResult(1) } });
  const node = view.render();
  const gateBtn = [...node.querySelectorAll('button')].find((b) => /export/i.test(b.textContent));
  check('export button exists', !!gateBtn);
  check('export disabled while pending', gateBtn && gateBtn.hasAttribute('disabled'));
});

test('resolving all items flips status to complete', () => {
  let r = makeResult(2);
  check('starts pending', resultStatus(r) === 'pending-review');
  r = resolveReviewItem(r, 'rvi-0');
  r = resolveReviewItem(r, 'rvi-1');
  check('complete after resolve', resultStatus(r) === 'complete');
});

test('review view renders audit tab sample', () => {
  const view = new ScanReviewView(fakeApp(), { query: {}, state: { result: makeResult(0) } });
  view.render();
  view._showAudit();
  const panel = view.root.querySelector('#review-panel');
  check('audit shows sampled count', /sampled/i.test(panel.textContent));
});

await Promise.resolve();
summary();
