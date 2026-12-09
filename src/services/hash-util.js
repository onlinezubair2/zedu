// src/services/hash-util.js
// Small hashing helpers used by the generation pipeline. `sha256Hex` prefers
// Web Crypto (browser / Node 18+) and falls back to a deterministic FNV-1a when
// no crypto is available, so callers always get a stable string.
//
// Pure-ish: async only because Web Crypto's digest is async.

export async function sha256Hex(data) {
  let bytes;
  if (typeof data === 'string') bytes = new TextEncoder().encode(data);
  else if (data instanceof Uint8Array) bytes = data;
  else if (data instanceof ArrayBuffer) bytes = new Uint8Array(data);
  else if (ArrayBuffer.isView(data)) bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  else if (data && typeof data.arrayBuffer === 'function') bytes = new Uint8Array(await data.arrayBuffer());
  else bytes = new TextEncoder().encode(String(data));

  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const digest = await subtle.digest('SHA-256', bytes);
    return `sha256:${[...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  // Deterministic non-crypto fallback.
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `fnv1a:${h.toString(16)}`;
}

export default { sha256Hex };
