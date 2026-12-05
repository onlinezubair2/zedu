// Shared helpers for the import/dependency check scripts.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Recursively collect source files under root, skipping vendored and build trees.
export function readSourceFiles(root) {
  const out = [];
  const skip = new Set(['node_modules', 'dist', 'vendor', '.git']);
  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (skip.has(entry.name)) {
        continue;
      }
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.m?js$/.test(entry.name)) {
        out.push(full);
      }
    }
  }
  walk(root);
  return out;
}

// Extract import specifiers from an ES module's source.
export function parseImports(content) {
  const specifiers = new Set();
  const re = /(?:import\b[^'"]*?\bfrom\s*|import\s|import\()\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    specifiers.add(m[1]);
  }
  return [...specifiers];
}

// Resolve a relative specifier to an absolute path, honouring extensions.
export function resolveRelative(fromFile, specifier) {
  const base = fromFile.replace(/[\\/]?[^\\/]*$/, '');
  const target = join(base, specifier);
  const candidates = [
    target,
    `${target}.js`,
    `${target}.mjs`,
    join(target, 'index.js'),
    join(target, 'index.mjs'),
  ];
  for (const c of candidates) {
    try {
      statSync(c);
      return c;
    } catch {
      // try next candidate
    }
  }
  return null;
}
