// src/services/download.js
// Small shared browser-download helper. Creating an object URL and revoking it
// synchronously after link.click() can abort the download in Chromium, so the
// revoke is deferred to the next tick (matching sheet-pdf.js). Centralised here
// so every view uses the same correct pattern.
//
// Convention: DOM-only helper; not imported by pure services/tests.

/**
 * Trigger a browser download for a Blob or string payload.
 * @param {Blob|string} data - Blob, or string (wrapped as the given MIME type)
 * @param {string} filename
 * @param {string} [mime] - MIME type used when `data` is a string
 */
export function downloadBlob(data, filename, mime = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'download';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Release the object URL on the next tick, after the click is honoured.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default { downloadBlob };
