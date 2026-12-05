// check-imports.mjs
// Resolve every relative import in the source tree and fail if any points to a
// file that does not exist. Relative specifiers are resolved from the importing
// module's location, exactly as the browser/Node ESM loader would.
// Usage: node tests/check-imports.mjs
import { readFileSync } from 'node:fs';
import { readSourceFiles, parseImports, resolveRelative } from './_import-util.mjs';

const root = 'src';
const files = readSourceFiles(root);
const missing = [];

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const specifier of parseImports(source)) {
    if (specifier.startsWith('.')) {
      const resolved = resolveRelative(file, specifier);
      if (!resolved) {
        missing.push(`${file} -> ${specifier}`);
      }
    }
  }
}

if (missing.length > 0) {
  console.error(`\u2717 ${missing.length} unresolved relative import(s):`);
  for (const line of missing) {
    console.error(`  ${line}`);
  }
  process.exit(1);
}

console.log(`\u2713 all ${files.length} modules resolve`);
