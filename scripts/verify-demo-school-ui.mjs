// End-to-end smoke verification of the Zedu demonstration dataset through the
// REAL UI. Loads the dataset from Settings, visits the populated screens, then
// removes it and confirms the records are gone.
//
// Usage: node scripts/verify-demo-school-ui.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = 8822;
const outDir = path.join(process.env.TEMP || root, 'opencode', 'demo-school-verification');
fs.mkdirSync(outDir, { recursive: true });

function waitForServer(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch { /* not up */ }
      if (Date.now() - start > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

async function main() {
  const vite = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: root, stdio: 'ignore',
  });
  let browser;
  const checks = [];
  const check = (label, condition) => {
    checks.push({ label, ok: Boolean(condition) });
    if (!condition) throw new Error(`FAIL: ${label}`);
    console.log(`PASS ${label}`);
  };
  try {
    await waitForServer(`http://localhost:${PORT}/`);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    page.on('dialog', (dialog) => dialog.accept());
    const base = `http://localhost:${PORT}`;

    await page.goto(`${base}/settings`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Load Zedu School and College/ }).click();
    await page.getByText(/Loaded: 30 students/).waitFor({ timeout: 60000 });
    check('Settings loads demo data and reports 30 students', true);
    await page.getByRole('button', { name: /Verify demonstration data/ }).click();
    await page.getByText(/Demonstration data verified from the actual database/).waitFor({ timeout: 30000 });
    check('Settings verification reads actual database counts', true);
    const verifyText = await page.locator('.settings__demo-verify').textContent();
    check('Settings verification exposes original fixture', verifyText.includes('15 students'));
    await page.locator('.settings__demo-verify').screenshot({ path: path.join(outDir, 'demo-verification.png') });

    await page.goto(`${base}/register/classes`, { waitUntil: 'networkidle' });
    await page.getByText('Grade 9 / SSC-I').first().waitFor();
    check('Classes screen shows Grade 9', await page.getByText('Grade 9 / SSC-I').first().isVisible());
    check('Classes screen shows Grade 10', await page.getByText('Grade 10 / SSC-II').first().isVisible());
    const classCards = await page.locator('.register__card').allTextContents();
    check('Both classes report 15 students', classCards.filter((t) => /Students: 15/.test(t)).length >= 2);

    await page.goto(`${base}/register/class?classId=ZSC-09-A`, { waitUntil: 'networkidle' });
    await page.locator('table.register__roster tbody tr').first().waitFor();
    const rosterRows = await page.locator('table.register__roster tbody tr').count();
    check('Grade 9 roster has 15 students', rosterRows === 15);
    check('Grade 9 roster preserves source roll 92361', (await page.locator('table.register__roster').textContent()).includes('92361'));

    await page.goto(`${base}/register/subjects`, { waitUntil: 'networkidle' });
    const subjectsText = await page.locator('body').textContent();
    check('Subjects screen shows demo subjects', subjectsText.includes('ZSC-SSC-MATH') && subjectsText.includes('Mathematics'));

    await page.goto(`${base}/teacher/profile`, { waitUntil: 'networkidle' });
    await page.locator('#teacher-profile input').first().waitFor({ timeout: 30000 });
    const teacherName = await page.locator('#teacher-profile input').first().inputValue();
    const teacherText = await page.locator('body').textContent();
    check('Teacher profile shows principal', teacherName === 'Dr. Hamid Khan');
    check('Teacher profile shows demo institution', teacherText.includes('Zedu School and College'));

    await page.goto(`${base}/exams`, { waitUntil: 'networkidle' });
    const examsText = await page.locator('body').textContent();
    check('Exams list shows original worked exam', examsText.includes('Original 50 MCQs Worked Examination'));
    check('Exams list shows demo Grade 10 exam', examsText.includes('Grade 10 Mathematics'));

    await page.goto(`${base}/exams/detail?id=ZSC-9-ORIG-50`, { waitUntil: 'networkidle' });
    const detailText = await page.locator('body').textContent();
    check('Original exam detail shows 50-mark configuration', detailText.includes('50'));
    check('Original exam detail lists a key set', detailText.includes('01'));

    await page.goto(`${base}/exams/key?id=ZSC-9-ORIG-50`, { waitUntil: 'networkidle' });
    await page.locator('.ak-cell').first().waitFor({ timeout: 30000 });
    const keyCells = await page.locator('.ak-cell').count();
    check('Answer-key editor renders 50 cells', keyCells === 50);

    await page.goto(`${base}/results?examId=ZSC-9-ORIG-50`, { waitUntil: 'networkidle' });
    await page.locator('.result-row').first().waitFor();
    const resultRows = await page.locator('.result-row').count();
    check('Original exam results list has 15 rows', resultRows === 15);
    const resultsText = await page.locator('body').textContent();
    check('Results show original roll 92361', resultsText.includes('92361'));
    check('Results show student Ahmed Raza', resultsText.includes('Ahmed Raza'));
    check('Results show 48/50 top score', resultsText.includes('48/50'));

    await page.goto(`${base}/results/analysis?examId=ZSC-9-ORIG-50`, { waitUntil: 'networkidle' });
    await page.locator('.analysis__table tbody tr').first().waitFor({ timeout: 30000 });
    const analysisText = await page.locator('body').textContent();
    check('Analysis dashboard shows item analysis', analysisText.includes('Item analysis'));
    check('Analysis dashboard includes Ahmed Raza', analysisText.includes('Ahmed Raza'));
    check('Analysis dashboard renders 50 item rows', (await page.locator('.analysis__table tbody tr').count()) === 50);

    await page.goto(`${base}/quick-scan`, { waitUntil: 'networkidle' });
    const quickText = await page.locator('body').textContent();
    check('Quick Scan library exposes the original key', quickText.includes('SET 01') && quickText.includes('TEST ID 001'));

    await page.goto(`${base}/settings`, { waitUntil: 'networkidle' });
    await page.getByText(/Loaded: 30 students/).waitFor({ timeout: 30000 });
    await page.getByRole('button', { name: /Remove demonstration data/ }).click();
    await page.getByText(/No Zedu demonstration data is loaded/).waitFor({ timeout: 60000 });
    check('Settings removes demo data', true);

    await page.goto(`${base}/exams`, { waitUntil: 'networkidle' });
    const examsAfter = await page.locator('body').textContent();
    check('Original exam removed from Exams screen', !examsAfter.includes('Original 50 MCQs Worked Examination'));
    await page.goto(`${base}/register/classes`, { waitUntil: 'networkidle' });
    const classesAfter = await page.locator('body').textContent();
    check('Demo classes removed from Classes screen', !classesAfter.includes('Grade 9 / SSC-I'));

    console.log(`\n${checks.length} UI checks passed.`);
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
