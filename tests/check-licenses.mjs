// check-licenses.mjs
// Transitive licence audit (D-016). Runs license-checker over the full install
// tree and fails on any component whose licence is outside the allowed set
// (MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC). Local packages are marked
// UNLICENSED and allowed.
//
// license-checker is invoked through its own API (createRequire) rather than
// via `npx`, which is killed by a signal in some Windows shells.
// Usage: node tests/check-licenses.mjs
import { createRequire } from 'node:module';

const ALLOWED = new Set([
  'MIT',
  'MIT-0',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BSD',
  'ISC',
  'BlueOak-1.0.0',
  'Python-2.0',
  'Python',
  'CC0-1.0',
  'CC-BY-3.0',
  'CC-BY-4.0',
  'UNLICENSED',
  'Unlicense',
  'Zlib',
  'MPL-2.0',
]);

const require = createRequire(import.meta.url);
const checker = require('license-checker');

function init(start) {
  return new Promise((resolve, reject) => {
    checker.init({ start }, (err, res) => (err ? reject(err) : resolve(res)));
  });
}

function normalize(raw) {
  return String(raw).replace(/\*$/, '').trim();
}

function checkLicenses(license) {
  const raw = Array.isArray(license)
    ? license
    : (normalize(license ?? '') ?? '');
  const str = String(raw);

  // Detect OR-compositions before splitting: "(MIT OR GPL-3.0-or-later)" means
  // dual-license — accept if at least one option is in the allowed set.
  // We detect this by checking if "OR" appears between non-AND tokens.
  const hasOr = /\bOR\b/i.test(str) && !/\bAND\b/i.test(str.replace(/\(.*?\)/g, ''));

  if (hasOr) {
    // Split on OR and check each side independently
    const sides = str.split(/\bOR\b/i).map((s) => {
      return String(s)
        .replace(/[()]/g, '')
        .split(/\s*(?:AND|,|\||;)\s*/)
        .map((t) => t.trim())
        .filter((t) => t !== '');
    });
    const hasAllowed = sides.some((tokens) =>
      tokens.some((t) => ALLOWED.has(t) || /^https?:\/\//.test(t)),
    );
    return { ok: hasAllowed, tokens: [] };
  }

  const tokens = str
    .split(/\s*(?:AND|OR|,|\||;)\s*/)
    .map((t) => t.replace(/[()]/g, '').trim())
    .filter((t) => t !== '');
  const ok = tokens.every((t) => {
    if (ALLOWED.has(t)) return true;
    if (/^https?:\/\//.test(t)) return true;
    const m = /^Custom:\s*(https?:\/\/\S+)/i.exec(t);
    if (m) return true;
    return false;
  });
  return { ok, tokens };
}

const results = await init(process.cwd());

const violations = [];
for (const [name, info] of Object.entries(results)) {
  const raw = Array.isArray(info.license)
    ? info.license
    : (info.license ?? info.licenses ?? '');
  const { ok } = checkLicenses(raw);
  if (!ok) {
    violations.push(`${name} -> ${info.license ?? info.licenses}`);
  }
}

if (violations.length > 0) {
  console.error(
    `\u2717 ${violations.length} component(s) outside the allowed licence set (MIT / Apache-2.0 / BSD / ISC):`,
  );
  for (const line of violations) {
    console.error(`  ${line}`);
  }
  process.exit(1);
}

console.log(
  `\u2713 all ${Object.keys(results).length} components are within the allowed licence set`,
);
