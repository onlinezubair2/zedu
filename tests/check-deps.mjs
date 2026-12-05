// check-deps.mjs
// Ensure every runtime dependency in package.json is actually imported from
// src/. This catches dead runtime dependencies left behind after a refactor:
// the package.json entry does not match the real import graph.
//
// devDependencies are excluded: they are dev-only tooling (D-016) invoked via
// the build/lint/test CLIs, not imported from application source.
// Usage: node tests/check-deps.mjs
import { readFileSync } from 'node:fs';
import { readSourceFiles, parseImports } from './_import-util.mjs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const declared = Object.keys(pkg.dependencies ?? {});

const files = readSourceFiles('src');
const usedBare = new Set();
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const specifier of parseImports(source)) {
    if (specifier.startsWith('.')) {
      continue;
    }
    usedBare.add(
      specifier.startsWith('@')
        ? specifier.split('/').slice(0, 2).join('/')
        : specifier.split('/')[0],
    );
  }
}

const unused = declared.filter((dep) => !usedBare.has(dep));
if (unused.length > 0) {
  console.error(
    `\u2717 ${unused.length} runtime dependency(ies) never imported from src/:`,
  );
  for (const dep of unused) {
    console.error(`  ${dep}`);
  }
  process.exit(1);
}

console.log(`\u2713 all ${declared.length} runtime dependencies are used`);
