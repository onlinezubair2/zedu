// UI self-test for the P4.2 annual-stock panel in the Sheets catalogue.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/sheets',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;
dom.window.HTMLCanvasElement.prototype.getContext = () => null;

const { default: SheetsView } = await import('../src/views/sheets/sheets-view.js');
const { listTemplates } = await import('../src/services/sheet-templates.js');
const { ANNUAL_STOCK_LIMITS } = await import('../src/services/annual-stock.js');

function fakeApp() {
  return {
    routeTo: () => Promise.resolve(),
    toast: () => {},
    bus: { emit() {} },
  };
}

test('annual-stock panel is present in catalogue mode', async () => {
  const view = new SheetsView(fakeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 10));

  const panel = root.querySelector('.annual-stock');
  check('panel present', Boolean(panel));
  check('heading present', panel.textContent.includes('Annual OMR Sheet Stock'));
  check('template selector present', Boolean(panel.querySelector('#annual-stock-template')));
  check('quantity input present', Boolean(panel.querySelector('#annual-stock-quantity')));
  check('preview action present', Boolean(panel.querySelector('#annual-stock-preview')));
  check('generate action present', Boolean(panel.querySelector('#annual-stock-generate')));
  check('instructions present', panel.textContent.includes('How to use annual stock'));
  check('existing catalogue cards remain', root.querySelectorAll('.sheet-card').length > 0);
  root.remove();
});

test('template options come from the template service', async () => {
  const view = new SheetsView(fakeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 10));
  const options = [...root.querySelectorAll('#annual-stock-template option')].map((o) => o.value);
  check('four ADM options', options.length === listTemplates().length && options.length === 4);
  check('ADM S50 listed', options.includes('tpl-ADM-S50-v1'));
  check('ADM S200 listed', options.includes('tpl-ADM-S200-v1'));
  root.remove();
});

test('default quantity and help match the service limit', async () => {
  const view = new SheetsView(fakeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 10));
  const qty = root.querySelector('#annual-stock-quantity');
  check('default 100', qty.value === String(ANNUAL_STOCK_LIMITS.default));
  check('min 1', qty.min === '1');
  check('max 500', qty.max === '500');
  check('help states maximum', root.textContent.includes('Maximum: 500'));
  root.remove();
});

test('no examination/class/student selector appears in the panel', async () => {
  const view = new SheetsView(fakeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 10));
  const panel = root.querySelector('.annual-stock');
  check('no exam selector', !panel.querySelector('#exam-select, [id*="exam"]'));
  check('no class selector', !panel.querySelector('#class-select, [id*="class"]'));
  check('no student selector', !panel.querySelector('#student-select, [id*="student"]'));
  check('no roll input', !panel.querySelector('[id*="roll"]'));
  check('no test id input', !panel.querySelector('[id*="test"]'));
  check('no set input', !panel.querySelector('[id*="set"]'));
  root.remove();
});

test('invalid quantity shows an error and does not claim success', async () => {
  const view = new SheetsView(fakeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 10));
  view._annualQuantity.value = '0';
  await view._generateAnnualStock();
  const status = root.querySelector('#annual-stock-status').textContent;
  check('error shown', /failed/i.test(status));
  check('no success claim', !/generated successfully/i.test(status));
  root.remove();
});

await summaryAsync();
