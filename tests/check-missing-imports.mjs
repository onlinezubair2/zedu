// check-missing-imports.mjs
// Ensure every bare (npm) import is declared in package.json dependencies or
// devDependencies. This catches importing a package that was never added, which
// would break the build for anyone who runs `npm install` with `--omit=dev`
// or who clones a fresh checkout.
// Usage: node tests/check-missing-imports.mjs
import { readFileSync } from 'node:fs';
import { readSourceFiles, parseImports } from './_import-util.mjs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const declared = new Set([
  ...(Object.keys(pkg.dependencies ?? {})),
  ...(Object.keys(pkg.devDependencies ?? {})),
]);

const files = readSourceFiles('src');
const undeclared = new Set();
const usedBare = new Set();

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const specifier of parseImports(source)) {
    if (specifier.startsWith('.')) {
      continue;
    }
    const name = specifier.startsWith('@')
      ? specifier.split('/').slice(0, 2).join('/')
      : specifier.split('/')[0];
    usedBare.add(name);
    if (!declared.has(name)) {
      undeclared.add(`${file} -> ${specifier} (${name})`);
    }
  }
}

if (undeclared.size > 0) {
  console.error(`\u2717 ${undeclared.size} bare import(s) not declared in package.json:`);
  for (const line of undeclared) {
    console.error(`  ${line}`);
  }
  process.exit(1);
}

console.log(`\u2713 all ${usedBare.size} bare imports are declared`);
