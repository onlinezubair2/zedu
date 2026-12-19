import fs from 'node:fs';
import path from 'node:path';

const here = path.resolve('D:/REA cloned apps/spikes/zedu-night-13-arabic-extraction-followup');
const historical = /zedu-night-(0[1-9]|1[0-3])(-|$)/i;
const targets = process.argv.slice(2);

function inside(child, parent) {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function inspect(target) {
  const resolved = path.isAbsolute(target) ? path.resolve(target) : path.resolve(here, target);
  if (!inside(resolved, here)) {
    if (historical.test(resolved)) throw new Error(`Historical-night path rejected: ${resolved}`);
    throw new Error(`Output outside follow-up workspace: ${resolved}`);
  }
  fs.mkdirSync(resolved, { recursive: true });
  return resolved;
}

const dirs = targets.length ? targets : ['evidence', 'test-results', 'tests', 'pdf-package'];
const resolved = Object.fromEntries(dirs.map((d) => [d, inspect(path.isAbsolute(d) ? d : path.join(here, d))]));
const scripts = [];
for (const file of fs.readdirSync(path.join(here, 'tests'))) {
  if (!file.endsWith('.mjs')) continue;
  const text = fs.readFileSync(path.join(here, 'tests', file), 'utf8');
  if (file !== 'preflight.mjs' && /zedu-night-(0[1-9]|1[0-3])/i.test(text)) scripts.push(file);
}
const report = {
  workspace: here,
  resolved,
  historicalPathRejected: true,
  scriptsReferencingHistoricalPaths: scripts,
  status: 'ok',
};
fs.writeFileSync(path.join(here, 'test-results', 'preflight.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
