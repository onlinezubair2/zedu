// Regression test for the router redirect-during-render guard (D-064).
// When a view navigates inside render() (e.g. /results without an examId
// redirects to /exams), the older navigation must abandon before appending, so
// exactly one view is mounted. Uses jsdom so Router can touch the DOM.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

// Router/View read the global document; install a jsdom one.
const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;
globalThis.Node = dom.window.Node;

const { Router, View } = await import('../src/utils/router.js');

// Minimal views: a "redirector" that navigates to /target during render, and a
// normal target view. Both render an <h1>.
class RedirectView extends View {
  render() {
    const el = this.createElement('article', {}, [this.createElement('h1', {}, ['Redirect'])]);
    // Navigate during render (fire-and-forget, like the real views).
    this._pending = this.app.routeTo('/target');
    return el;
  }
}
class TargetView extends View {
  render() {
    return this.createElement('article', {}, [this.createElement('h1', {}, ['Target'])]);
  }
}

test('redirect during render mounts exactly one view', async () => {
  const host = dom.window.document.getElementById('host');
  const app = { routeTo: (p) => router.navigate(p), bus: { emit() {} }, toast() {} };
  const routes = {
    '/from': { name: 'from', component: () => Promise.resolve(RedirectView) },
    '/target': { name: 'target', component: () => Promise.resolve(TargetView) },
  };
  const router = new Router({ root: host, app, routes });
  router.start();

  await router.navigate('/from');
  // Let the nested navigate settle.
  await new Promise((r) => setTimeout(r, 20));

  const articles = host.querySelectorAll('article');
  const h1s = [...host.querySelectorAll('h1')].map((h) => h.textContent);
  check('exactly one view mounted', articles.length === 1);
  check('only the target heading', h1s.length === 1 && h1s[0] === 'Target');
  check('router tracks the target path', router.currentPath === '/target');
});

await summaryAsync();
