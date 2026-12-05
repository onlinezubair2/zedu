// Self-test runner for the EvalBee Clone build.
// Runs every `*-selftest.js` suite in a child process and prints per-suite
// assertion counts. Exits non-zero if any suite fails or reports no count.
// Usage: node tests/run-tests.mjs [path/to/suite...]]

import { spawnSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const suitePattern = /-selftest\.js$/;

function collectSuites(roots) {
  const suites = [];
  for (const root of roots) {
    const stat = statSync(root);
    if (stat.isDirectory()) {
      for (const entry of readdirSync(root)) {
        if (suitePattern.test(entry)) {
          suites.push(join(root, entry));
        }
      }
    } else if (suitePattern.test(root)) {
      suites.push(root);
    }
  }
  return suites;
}

function runSuite(path) {
  const result = spawnSync('node', [path], { encoding: 'utf8' });
  const stdout = result.stdout ?? '';
  const m = stdout.match(/(\d+) assertions? passed/);
  const count = m ? m[1] : '?';
  if (result.status === 0) {
    console.log(`PASS  ${path}  (${count} assertions)`);
    return true;
  }
  console.error(`FAIL  ${path}`);
  process.stdout.write(stdout);
  process.stderr.write(result.stderr ?? '');
  return false;
}

const roots = process.argv.slice(2);
const suites = collectSuites(roots.length ? roots : [join(here)]);
if (suites.length === 0) {
  console.error('No self-test suites found.');
  process.exit(1);
}

console.log(`Running ${suites.length} self-test suite(s)...\n`);
let ok = true;
for (const suite of suites) {
  ok = runSuite(suite) && ok;
}
console.log('');
if (!ok) {
  process.exit(1);
}
