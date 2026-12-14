// Self-test for src/services/delivery-relay.js — P4.3-C4 (D-033).
// Pure service tests: configuration, exact payload, SHA-256/base64, confirmation
// text and HTTP outcome classification. A fake fetch stands in for the
// institution endpoint; no real network, token or student data is used.
import { test, check, summaryAsync } from './_testkit.mjs';

const relay = await import('../src/services/delivery-relay.js');
const {
  DELIVERY_RELAY_SCHEMA,
  RELAY_CODES,
  relayConfigFromSettings,
  evaluateRelayConfig,
  bytesToBase64,
  sha256Hex,
  buildDeliveryPayload,
  buildRelayConfirmationText,
  postDelivery,
} = relay.default;

const HTTPS_ENDPOINT = 'https://relay.example.edu/deliver';

test('settings normalisation and configuration validation', () => {
  check('missing setting -> disabled/empty', relayConfigFromSettings({}).enabled === false);
  check('disabled rejected', evaluateRelayConfig({ enabled: false, endpoint: HTTPS_ENDPOINT, token: 't' }).code === RELAY_CODES.DISABLED);
  check('missing endpoint rejected', evaluateRelayConfig({ enabled: true, endpoint: '', token: 't' }).code === RELAY_CODES.MISSING_ENDPOINT);
  check('invalid URL rejected', evaluateRelayConfig({ enabled: true, endpoint: 'not a url', token: 't' }).code === RELAY_CODES.INVALID_ENDPOINT);
  check('plain HTTP rejected', evaluateRelayConfig({ enabled: true, endpoint: 'http://relay.example.edu', token: 't' }).code === RELAY_CODES.INSECURE_ENDPOINT);
  check('credentials in URL rejected', evaluateRelayConfig({ enabled: true, endpoint: 'https://user:pass@relay.example.edu', token: 't' }).code === RELAY_CODES.INVALID_ENDPOINT);
  check('missing token rejected', evaluateRelayConfig({ enabled: true, endpoint: HTTPS_ENDPOINT, token: '' }).code === RELAY_CODES.MISSING_TOKEN);
  const ok = evaluateRelayConfig({ enabled: true, endpoint: HTTPS_ENDPOINT, token: 'secret' });
  check('HTTPS + token accepted', ok.ok === true);
  check('host returned for confirmation', ok.host === 'relay.example.edu');
});

test('base64 and SHA-256 are computed over the sent bytes', async () => {
  const bytes = new TextEncoder().encode('abc');
  check('base64 matches', bytesToBase64(bytes) === 'YWJj');
  check('SHA-256 matches the known vector', await sha256Hex(bytes) === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('payload uses the exact D-033 schema and per-item fields', async () => {
  const card = new TextEncoder().encode('PDF-BYTES');
  const payload = await buildDeliveryPayload({
    batchId: 'batch-1',
    items: [{
      roll: '000123',
      name: 'Ali Ahmed',
      rosterEmail: 'g@example.edu',
      exam: 'Mid-Term',
      date: '2026-12-14T10:00:00.000Z',
      cardFilename: 'result_Ali_Ahmed_000123.pdf',
      cardBytes: card,
    }],
  });
  check('schema name', payload.schema === DELIVERY_RELAY_SCHEMA);
  check('batch id', payload.batchId === 'batch-1');
  check('one item', payload.items.length === 1);
  const item = payload.items[0];
  check('roll', item.roll === '000123');
  check('name', item.name === 'Ali Ahmed');
  check('roster email', item.rosterEmail === 'g@example.edu');
  check('exam', item.exam === 'Mid-Term');
  check('date normalised', item.date === '2026-12-14');
  check('card filename', item.cardFilename === 'result_Ali_Ahmed_000123.pdf');
  check('card bytes are base64', item.cardBytes === bytesToBase64(card));
  check('sha256 matches the card bytes', item.sha256 === await sha256Hex(card));
  check('no token field in payload', JSON.stringify(payload).includes('secret') === false);
});

test('confirmation text shows count and host, never the token', () => {
  const text = buildRelayConfirmationText({ count: 5, host: 'relay.example.edu' });
  check('count shown', text.includes('5'));
  check('host shown', text.includes('relay.example.edu'));
  check('discloses off-device send', /off this device/i.test(text));
  check('no token', !text.includes('secret-token'));
});

function fakeFetch(handler) {
  const calls = [];
  const impl = async (url, options) => {
    calls.push({ url, options });
    return handler(url, options, calls.length);
  };
  return { impl, calls };
}

test('successful HTTPS POST sends bearer auth and accepts the batch', async () => {
  const fake = fakeFetch(() => ({ ok: true, status: 200, json: async () => ({ accepted: true, batchId: 'b1' }) }));
  const payload = await buildDeliveryPayload({ batchId: 'b1', items: [] });
  const result = await postDelivery({ endpoint: HTTPS_ENDPOINT, token: 'secret-token', payload, fetchImpl: fake.impl });
  check('accepted', result.ok === true);
  check('status retained', result.status === 200);
  check('called once', fake.calls.length === 1);
  check('POST method', fake.calls[0].options.method === 'POST');
  check('bearer header', fake.calls[0].options.headers.Authorization === 'Bearer secret-token');
  check('JSON content type', fake.calls[0].options.headers['Content-Type'] === 'application/json');
  check('token absent from result', !JSON.stringify(result).includes('secret-token'));
});

test('non-2xx, malformed and rejected responses are failures', async () => {
  const payload = await buildDeliveryPayload({ batchId: 'b2', items: [] });
  const http = await postDelivery({ endpoint: HTTPS_ENDPOINT, token: 't', payload, fetchImpl: fakeFetch(() => ({ ok: false, status: 500, json: async () => ({}) })).impl });
  check('HTTP error', http.ok === false && http.code === RELAY_CODES.HTTP_ERROR);
  const malformed = await postDelivery({ endpoint: HTTPS_ENDPOINT, token: 't', payload, fetchImpl: fakeFetch(() => ({ ok: true, status: 200, json: async () => { throw new Error('bad json'); } })).impl });
  check('malformed JSON', malformed.ok === false && malformed.code === RELAY_CODES.MALFORMED_RESPONSE);
  const rejected = await postDelivery({ endpoint: HTTPS_ENDPOINT, token: 't', payload, fetchImpl: fakeFetch(() => ({ ok: true, status: 200, json: async () => ({ accepted: false }) })).impl });
  check('accepted:false is not success', rejected.ok === false && rejected.code === RELAY_CODES.MALFORMED_RESPONSE);
});

test('network failure and timeout are reported without retrying', async () => {
  const payload = await buildDeliveryPayload({ batchId: 'b3', items: [] });
  const fake = fakeFetch(() => { throw new Error('offline'); });
  const network = await postDelivery({ endpoint: HTTPS_ENDPOINT, token: 't', payload, fetchImpl: fake.impl });
  check('network error', network.ok === false && network.code === RELAY_CODES.NETWORK_ERROR);
  check('no automatic retry', fake.calls.length === 1);

  const slow = (url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      reject(error);
    });
  });
  const timed = await postDelivery({ endpoint: HTTPS_ENDPOINT, token: 't', payload, fetchImpl: slow, timeoutMs: 5 });
  check('timeout', timed.ok === false && timed.code === RELAY_CODES.TIMEOUT);
});

test('an insecure endpoint is refused before fetch', async () => {
  const payload = await buildDeliveryPayload({ batchId: 'b4', items: [] });
  const fake = fakeFetch(() => ({ ok: true, status: 200, json: async () => ({ accepted: true }) }));
  const result = await postDelivery({ endpoint: 'http://relay.example.edu', token: 't', payload, fetchImpl: fake.impl });
  check('insecure rejected', result.ok === false && result.code === RELAY_CODES.INSECURE_ENDPOINT);
  check('fetch never called', fake.calls.length === 0);
});

await summaryAsync();
