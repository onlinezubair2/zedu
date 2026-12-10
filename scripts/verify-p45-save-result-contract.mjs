// Focused regression for the P4.5 App/DB result-save contract.
//
// Real browser + real App + real EvalBeeClone in a fresh isolated context:
//   createResult() -> IndexedDB key
//   App.saveScanResult() -> complete persisted result record
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = 8832;

function waitForServer(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try {
        const response = await fetch(url);
        if (response.ok) return resolve();
      } catch { /* not up yet */ }
      if (Date.now() - start > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

function check(label, condition) {
  if (!condition) throw new Error(`FAIL: ${label}`);
  console.log(`PASS ${label}`);
}

async function main() {
  const vite = spawn(
    process.execPath,
    [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'],
    { cwd: root, stdio: 'ignore' },
  );
  let browser;
  try {
    await waitForServer(`http://localhost:${PORT}/`);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });

    const result = await page.evaluate(async () => {
      const { App } = await import('/src/app.js');
      const { openEvalBeeClone } = await import('/src/db/evalbee-clone.js');
      const store = await openEvalBeeClone();
      const app = new App({ store, settings: {} });
      const input = {
        examId: 'p45-contract-exam',
        rollNumber: '910001',
        studentId: '910001',
        studentName: 'P4.5 Contract Student',
        reads: [],
        status: 'complete',
        attachment: 'pending',
        reviewItems: [],
      };
      const created = await store.createResult({ ...input });
      const saved = await app.saveScanResult({ ...input, rollNumber: '910002', studentId: '910002' });
      const reread = await store.getResult(saved.id);
      await store.deleteResult(created);
      await store.deleteResult(saved.id);
      await store.close();
      return {
        createdType: typeof created,
        created,
        savedId: saved.id,
        savedStudentId: saved.studentId,
        savedAttachment: saved.attachment,
        rereadId: reread?.id,
        rereadStudentId: reread?.studentId,
        rereadAttachment: reread?.attachment,
      };
    });

    check('createResult returns an ID string', result.createdType === 'string' && result.created.length > 0);
    check('saveScanResult returns a persisted record with the same ID type', typeof result.savedId === 'string' && result.savedId.length > 0);
    check('saved record keeps student identity', result.savedStudentId === '910002');
    check('saved record keeps attachment state', result.savedAttachment === 'pending');
    check('saved record is retrievable by ID', result.rereadId === result.savedId);
    check('retrieved record keeps student identity', result.rereadStudentId === '910002');
    check('retrieved record keeps attachment state', result.rereadAttachment === 'pending');

    console.log('\nP4.5 save-result contract regression passed.');
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
