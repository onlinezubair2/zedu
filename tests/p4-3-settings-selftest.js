// UI self-test for the P4.3-C4 institutional relay settings section.
// jsdom only; no network, no real token. Runs sequentially in one async test.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/settings',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;

const { default: SettingsView } = await import('../src/views/settings-view.js');
const { t } = await import('../src/utils/i18n.js');

function makeApp(initial) {
  const updates = [];
  const toasts = [];
  const app = {
    updates,
    toasts,
    settings: {
      locale: 'en',
      theme: 'light',
      gradeBands: [],
      marking: { correct: 4, wrong: -1, unanswered: 0 },
      ...initial,
    },
    toast: (message) => toasts.push(message),
    updateSettings: async (patch) => {
      updates.push(patch);
      if (patch.deliveryRelay) app.settings = { ...app.settings, deliveryRelay: patch.deliveryRelay };
      return app.settings;
    },
    requestStoragePersistence: async () => true,
    storageAlert: async () => ({ severity: 'ok', quotaPercent: 0.1 }),
    bus: { emit() {} },
  };
  return app;
}

function render(initial) {
  const app = makeApp(initial);
  const view = new SettingsView(app, { query: {} });
  view._build();
  document.getElementById('host').appendChild(view.root);
  return { view, app };
}

test('P4.3-C4 relay settings UI', async () => {
  {
    const { view } = render({ deliveryRelay: { enabled: false, endpoint: '', token: 'existing-secret' } });
    const enabled = view.root.querySelector('#relay-enabled');
    const token = view.root.querySelector('#relay-token');
    const status = view.root.querySelector('#relay-status');
    check('relay checkbox present', Boolean(enabled));
    check('relay disabled by default', enabled.checked === false);
    check('token input present', Boolean(token));
    check('token input is a password field', token.type === 'password');
    check('stored token is not rendered into the input', token.value === '');
    check('stored token is not in the DOM', !view.root.textContent.includes('existing-secret'));
    check('status says disabled', status.textContent.includes(t('settings.relay.disabled')));
    check('status says token configured', status.textContent.includes(t('settings.relay.tokenConfigured')));
    view.root.remove();
  }

  {
    const { view, app } = render({ deliveryRelay: { enabled: false, endpoint: '', token: '' } });
    view.root.querySelector('#relay-enabled').checked = true;
    view.root.querySelector('#relay-endpoint').value = 'http://relay.example.edu';
    view.root.querySelector('#relay-token').value = 'secret-token';
    await view._saveDeliveryRelay(
      view.root.querySelector('#relay-enabled'),
      view.root.querySelector('#relay-endpoint'),
      view.root.querySelector('#relay-token'),
    );
    check('no settings write', app.updates.length === 0);
    check('invalid configuration toast', app.toasts.some((m) => m.includes('insecure-endpoint')));
    check('token not leaked in toast', !app.toasts.join(' ').includes('secret-token'));
    view.root.remove();
  }

  {
    const { view, app } = render({ deliveryRelay: { enabled: false, endpoint: '', token: '' } });
    view.root.querySelector('#relay-enabled').checked = true;
    view.root.querySelector('#relay-endpoint').value = 'https://relay.example.edu/deliver';
    view.root.querySelector('#relay-token').value = 'new-secret';
    await view._saveDeliveryRelay(
      view.root.querySelector('#relay-enabled'),
      view.root.querySelector('#relay-endpoint'),
      view.root.querySelector('#relay-token'),
    );
    check('settings written once', app.updates.length === 1);
    const saved = app.updates[0].deliveryRelay;
    check('enabled persisted', saved.enabled === true);
    check('endpoint persisted', saved.endpoint === 'https://relay.example.edu/deliver');
    check('token persisted', saved.token === 'new-secret');
    check('token field cleared', view.root.querySelector('#relay-token').value === '');
    check('status updated', view.root.querySelector('#relay-status').textContent.includes('token configured'));
    check('token not shown in status', !view.root.querySelector('#relay-status').textContent.includes('new-secret'));
    view.root.remove();
  }

  {
    const { view, app } = render({ deliveryRelay: { enabled: true, endpoint: 'https://relay.example.edu/deliver', token: 'old-secret' } });
    await view._rotateRelayToken();
    check('settings write happened', app.updates.length === 1);
    check('token cleared', app.updates[0].deliveryRelay.token === '');
    check('endpoint retained', app.updates[0].deliveryRelay.endpoint === 'https://relay.example.edu/deliver');
    check('enabled retained', app.updates[0].deliveryRelay.enabled === true);
    check('status now says no token', view.root.querySelector('#relay-status').textContent.includes(t('settings.relay.tokenMissing')));
    view.root.remove();
  }
});

await summaryAsync();
