// src/services/delivery-relay.js
// P4.3-C4 (plan/08 §8.3, D-033): opt-in institutional HTTPS delivery relay.
//
// This module is pure and DOM-free. It validates configuration, builds the
// `evalbee-delivery-v1` payload (including each card's SHA-256), and performs a
// single HTTPS POST. The UI owns the explicit confirmation and must call
// postDelivery() only after the user confirms. Nothing is sent because an
// endpoint or token is merely configured.
//
// Security notes:
// - plain HTTP endpoints are refused;
// - the bearer token is never returned, echoed, logged or included in an error;
// - a non-2xx, timeout, network failure or malformed response is NOT success;
// - there is no automatic retry (an external send may not be idempotent);
// - no send log is persisted.

import { normalizeResultDate } from './delivery.js';

export const DELIVERY_RELAY_SCHEMA = 'evalbee-delivery-v1';
export const DELIVERY_RELAY_TIMEOUT_MS = 30000;

export const RELAY_CODES = Object.freeze({
  DISABLED: 'disabled',
  MISSING_ENDPOINT: 'missing-endpoint',
  INVALID_ENDPOINT: 'invalid-endpoint',
  INSECURE_ENDPOINT: 'insecure-endpoint',
  MISSING_TOKEN: 'missing-token',
  FETCH_UNAVAILABLE: 'fetch-unavailable',
  HTTP_ERROR: 'http-error',
  MALFORMED_RESPONSE: 'malformed-response',
  NETWORK_ERROR: 'network-error',
  TIMEOUT: 'timeout',
});

export function relayConfigFromSettings(settings = {}) {
  const relay = settings?.deliveryRelay ?? {};
  return {
    enabled: relay.enabled === true,
    endpoint: typeof relay.endpoint === 'string' ? relay.endpoint.trim() : '',
    token: typeof relay.token === 'string' ? relay.token : '',
  };
}

// Validate an endpoint/token pair before any send. Returns the normalised
// endpoint and host on success; the host is what the confirmation shows.
export function evaluateRelayConfig(config = {}) {
  if (config.enabled !== true) {
    return { ok: false, code: RELAY_CODES.DISABLED, message: 'The institutional relay is disabled.' };
  }
  if (!config.endpoint) {
    return { ok: false, code: RELAY_CODES.MISSING_ENDPOINT, message: 'No institutional endpoint is configured.' };
  }
  let url;
  try {
    url = new URL(config.endpoint);
  } catch {
    return { ok: false, code: RELAY_CODES.INVALID_ENDPOINT, message: 'The institutional endpoint is not a valid URL.' };
  }
  if (url.protocol !== 'https:') {
    return { ok: false, code: RELAY_CODES.INSECURE_ENDPOINT, message: 'The institutional endpoint must use HTTPS.' };
  }
  if (url.username || url.password) {
    return { ok: false, code: RELAY_CODES.INVALID_ENDPOINT, message: 'Credentials must not be embedded in the endpoint URL.' };
  }
  if (!config.token) {
    return { ok: false, code: RELAY_CODES.MISSING_TOKEN, message: 'No institutional bearer token is configured.' };
  }
  return { ok: true, endpoint: url.toString(), host: url.host };
}

export function bytesToBase64(bytes) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? []);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(view).toString('base64');
  }
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < view.length; index += chunk) {
    binary += String.fromCharCode.apply(null, view.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export async function sha256Hex(bytes) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? []);
  if (!globalThis.crypto?.subtle) {
    throw new Error('SHA-256 is unavailable in this environment.');
  }
  const digest = await globalThis.crypto.subtle.digest('SHA-256', view);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Build the exact D-033 payload. `items` must already carry the card bytes;
// the SHA-256 is computed here so every item is hashed over the bytes that are
// actually sent.
export async function buildDeliveryPayload({ batchId, items = [] } = {}) {
  if (!batchId || typeof batchId !== 'string') {
    throw new Error('buildDeliveryPayload requires a batchId');
  }
  if (!Array.isArray(items)) {
    throw new Error('buildDeliveryPayload requires an items array');
  }
  const encoded = [];
  for (const item of items) {
    const cardBytes = item?.cardBytes instanceof Uint8Array ? item.cardBytes : new Uint8Array(item?.cardBytes ?? []);
    encoded.push({
      roll: String(item?.roll ?? ''),
      name: String(item?.name ?? ''),
      rosterEmail: String(item?.rosterEmail ?? ''),
      exam: String(item?.exam ?? ''),
      date: normalizeResultDate(item?.date ?? ''),
      cardFilename: String(item?.cardFilename ?? ''),
      cardBytes: bytesToBase64(cardBytes),
      sha256: await sha256Hex(cardBytes),
    });
  }
  return {
    schema: DELIVERY_RELAY_SCHEMA,
    batchId,
    items: encoded,
  };
}

// Confirmation text shown before any send. It contains only the recipient count
// and endpoint host; it never contains the token or student names.
export function buildRelayConfirmationText({ count, host }) {
  return `Send ${count} student result card(s) to ${host}? This sends student data off this device to the institutional relay.`;
}

// One HTTPS POST. Returns a result object that never contains the token.
export async function postDelivery({
  endpoint,
  token,
  payload,
  fetchImpl = globalThis.fetch,
  timeoutMs = DELIVERY_RELAY_TIMEOUT_MS,
} = {}) {
  const config = evaluateRelayConfig({ enabled: true, endpoint, token });
  if (!config.ok) return config;
  if (typeof fetchImpl !== 'function') {
    return { ok: false, code: RELAY_CODES.FETCH_UNAVAILABLE, message: 'Network access is unavailable.' };
  }
  if (!payload || payload.schema !== DELIVERY_RELAY_SCHEMA || !Array.isArray(payload.items)) {
    return { ok: false, code: RELAY_CODES.MALFORMED_RESPONSE, message: 'The delivery payload is malformed.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response || !response.ok) {
      return { ok: false, code: RELAY_CODES.HTTP_ERROR, status: response?.status ?? null, message: 'The institutional relay rejected the batch.' };
    }
    let body = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    if (!body || typeof body !== 'object' || body.accepted !== true) {
      return { ok: false, code: RELAY_CODES.MALFORMED_RESPONSE, status: response.status, message: 'The institutional relay returned an unrecognised response.' };
    }
    return {
      ok: true,
      status: response.status,
      batchId: typeof body.batchId === 'string' ? body.batchId : payload.batchId,
    };
  } catch (error) {
    if (error?.name === 'AbortError') {
      return { ok: false, code: RELAY_CODES.TIMEOUT, message: 'The institutional relay did not respond in time.' };
    }
    return { ok: false, code: RELAY_CODES.NETWORK_ERROR, message: 'The institutional relay request failed.' };
  } finally {
    clearTimeout(timer);
  }
}

export function newBatchId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `batch-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export default {
  DELIVERY_RELAY_SCHEMA,
  DELIVERY_RELAY_TIMEOUT_MS,
  RELAY_CODES,
  relayConfigFromSettings,
  evaluateRelayConfig,
  bytesToBase64,
  sha256Hex,
  buildDeliveryPayload,
  buildRelayConfirmationText,
  postDelivery,
  newBatchId,
};
