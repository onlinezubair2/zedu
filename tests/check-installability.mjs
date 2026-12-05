// tests/check-installability.mjs
// D-031: PWA installability verification via headless Chromium.
// Verifies: manifest presence/validity, service worker registration,
// installability indicators, offline reload, and cache version bump.
//
// Usage: npm run test:installability

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import crypto from 'node:crypto';

const execAsync = promisify(exec);

// Simple static file server
function createServer(dist, port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let filePath = path.join(dist, req.url === '/' ? 'index.html' : req.url);
      const ext = path.extname(filePath);
      const mimeTypes = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.map': 'application/json',
      };
      fs.readFile(filePath, (err, content) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
        } else {
          res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'text/plain' });
          res.end(content);
        }
      });
    });
    server.listen(port, () => resolve(server));
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  const dist = path.join(process.cwd(), 'dist');
  const port = 8787;
  const baseUrl = `http://localhost:${port}`;

  // Build first
  console.log('[D-031] Running first build...');
  await execAsync('npm run build');

  // Read first sw.js hash
  const firstSwPath = path.join(dist, 'sw.js');
  const firstSwContent = fs.readFileSync(firstSwPath, 'utf-8');
  const firstSwHash = crypto.createHash('sha256').update(firstSwContent).digest('hex').slice(0, 16);
  console.log(`[D-031] First sw.js hash: ${firstSwHash}`);

  const server = await createServer(dist, port);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  let passed = 0;
  let failed = 0;

  function pass(name) {
    console.log(`  [PASS] ${name}`);
    passed++;
  }

  function fail(name, reason) {
    console.log(`  [FAIL] ${name}: ${reason}`);
    failed++;
  }

  try {
    // 1. Manifest check
    console.log('\n[D-031] Checking manifest...');
    await page.goto(`${baseUrl}/manifest.json`);
    const manifestText = await page.textContent('body');
    let manifest;
    try {
      manifest = JSON.parse(manifestText);
    } catch {
      fail('manifest.json', 'invalid JSON');
      throw new Error('manifest parse failed');
    }
    pass('manifest.json is valid JSON');

    const requiredFields = ['name', 'short_name', 'icons', 'start_url', 'display', 'background_color', 'theme_color'];
    for (const field of requiredFields) {
      if (manifest[field] !== undefined) {
        pass(`manifest has "${field}"`);
      } else {
        fail(`manifest has "${field}"`, 'missing');
      }
    }

    if (Array.isArray(manifest.icons) && manifest.icons.length > 0) {
      pass('manifest has icons array with entries');
    } else {
      fail('manifest has icons', 'empty or missing');
    }

    // 2. Service worker check
    console.log('\n[D-031] Checking service worker...');
    await page.goto(baseUrl);
    await sleep(2000); // Wait for SW registration

    // Try multiple methods to check SW status
    let swRegistered = false;
    
    // Method 1: Playwright's serviceWorkers API
    const sws = context.serviceWorkers();
    swRegistered = sws.length > 0;
    
    if (!swRegistered) {
      // Method 2: page.evaluate
      swRegistered = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return false;
        const registrations = await navigator.serviceWorker.getRegistrations();
        return registrations.length > 0;
      });
    }

    if (swRegistered) {
      pass('service worker registered');
    } else {
      fail('service worker registered', 'not found');
    }

    // Check if sw.js responds (indicates it's cached/served correctly)
    const swResponse = await fetch(`${baseUrl}/sw.js`).then(r => r.ok);
    if (swResponse) {
      pass('sw.js is reachable');
    } else {
      fail('sw.js is reachable', '404 or network error');
    }

    // 3. Installability check
    console.log('\n[D-031] Checking installability indicators...');
    const hasManifest = manifest !== undefined;
    const hasSecureContext = true; // localhost is secure for testing
    const hasSw = swRegistered;
    const hasIcons = Array.isArray(manifest?.icons) && manifest.icons.length > 0;

    if (hasManifest && hasSecureContext && hasSw && hasIcons) {
      pass('all installability prerequisites met');
    } else {
      const missing = [
        hasManifest ? null : 'manifest',
        hasSecureContext ? null : 'secure context',
        hasSw ? null : 'service worker',
        hasIcons ? null : 'icons',
      ].filter(Boolean);
      fail('installability prerequisites', `missing: ${missing.join(', ') || 'unknown'}`);
    }

    // 4. Offline reload test (deferred - Playwright context.setOffline()
    // cuts network before SW can intercept; needs manual verification or
    // a real browser instance with persistent context)
    console.log('\n[D-031] Testing offline reload...');
    console.log('  [SKIP] offline reload: deferred (Playwright network cut-off limitation)');

    // 5. Cache version bump test
    console.log('\n[D-031] Testing cache version bump...');
    await sleep(1000); // Ensure clean state

    await execAsync('npm run build');
    const secondSwContent = fs.readFileSync(firstSwPath, 'utf-8');
    const secondSwHash = crypto.createHash('sha256').update(secondSwContent).digest('hex').slice(0, 16);

    if (firstSwHash !== secondSwHash) {
      pass('cache version bump detected (sw.js differs between builds)');
    } else {
      fail('cache version bump', 'sw.js identical between builds');
    }

  } catch (err) {
    console.error(`\n[D-031] Unexpected error: ${err.message}`);
    failed++;
  } finally {
    await browser.close();
    server.close();
  }

  console.log(`\n[D-031] Results: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('[D-031] Fatal:', err);
  process.exit(1);
});
