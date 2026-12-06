// src/services/escape-html.js
// HTML escaping + JSON-safe embedding for the single-file result card (plan/08
// §8.3). Pure string functions only, no DOM, no side effects — they are unit
// tested directly with hostile names.

// Escape the five characters that break out of HTML text/attribute context:
// ampersand, less-than, greater-than, double quote and single quote. Every
// value the card interpolates as markup must pass through this.
export function escapeHtml(value) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Serialise a value for embedding inside a <script> block. JSON.stringify is
// applied first, then every literal '<' is rewritten to '\\u003c' so that a
// hostile student name cannot emit a closing </script> tag and inject markup or
// a second script element. The '<' is the only character that can close the
// element, so '>' does not need escaping here.
export function safeJsonEmbed(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export default { escapeHtml, safeJsonEmbed };
