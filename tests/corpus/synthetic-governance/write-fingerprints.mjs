// Writes the independent synthetic-fixture fingerprint registry from the
// canonical B3.6 synthetic corpus. Run only when the synthetic generator
// intentionally changes. This registry is an anti-tamper control, not proof of
// physical origin.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from '../corpus-manifest.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(here, 'corpus', 'manifest.csv');
const rows = parseCsv(fs.readFileSync(manifestPath, 'utf8'));
const header = rows.shift();
const hashIndex = header.indexOf('sha256');
if (hashIndex < 0) throw new Error('manifest is missing sha256');
const hashes = rows
  .filter((row) => row.length > 1 || (row[0] ?? '').trim() !== '')
  .map((row) => row[hashIndex].toLowerCase());
if (hashes.length !== 60) throw new Error(`expected 60 synthetic fixtures, found ${hashes.length}`);
const payload = {
  notice: 'SYNTHETIC — NOT A REAL INSTITUTIONAL RECORD — NOT VALID FOR DATA COLLECTION',
  fixtureSet: 'B3.6/B3.8 synthetic governance corpus',
  count: hashes.length,
  hashes,
};
fs.writeFileSync(path.join(here, 'synthetic-fingerprints.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`Wrote ${hashes.length} synthetic fixture fingerprints.`);
