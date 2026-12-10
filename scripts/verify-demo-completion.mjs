// End-to-end completion check for the Zedu demonstration dataset.
// Prints the checklist with objective evidence for each item. Runs against
// fake-indexeddb so it never touches a real browser profile.
//
// Usage: node scripts/verify-demo-completion.mjs
import 'fake-indexeddb/auto';
import fs from 'node:fs';
import path from 'node:path';

import { openEvalBeeRecords } from '../src/db/evalbee-records.js';
import { openEvalBeeClone } from '../src/db/evalbee-clone.js';
import {
  seedDemoSchool, removeDemoSchool, verifyDemoSchool, getDemoManifest,
} from '../src/services/demo-school-seed.js';

const checks = [];
function check(label, condition, detail = '') {
  checks.push({ label, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
}

function exists(file) {
  return fs.existsSync(path.resolve(file));
}

async function fresh() {
  for (const name of ['EvalBeeRecords', 'EvalBeeClone']) {
    await new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(name);
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  }
}

async function main() {
  // 1. Files and assets
  for (const file of [
    'src/data/demo-school/demo-school-data.js',
    'src/data/demo-school/worked-exam-source.js',
    'src/data/demo-school/worked-exam-verified-reads.js',
    'src/services/demo-school-seed.js',
    'public/assets/zedu-school-monogram.svg',
    'src/views/settings-view.js',
    'tests/demo-school-seed-selftest.js',
    'docs/DEMO_SCHOOL_DATA.md',
    'docs/demo-zedu-manifest.json',
    'docs/generated/worked-exam-reconciliation.json',
    'docs/generated/worked-exam-reconciliation.md',
    'docs/generated/worked-exam-source-inventory.json',
    'scripts/build-worked-exam-fixture.mjs',
    'scripts/inventory-worked-exam.mjs',
  ]) {
    check(`file exists: ${file}`, exists(file));
  }

  const logo = fs.readFileSync('public/assets/zedu-school-monogram.svg', 'utf8');
  check('monogram identifies ZSC / Zedu School and College', /Zedu School and College/.test(logo) && />Z<|>S<|>C</.test(logo));
  const settings = fs.readFileSync('src/views/settings-view.js', 'utf8');
  check('Settings exposes load / verify / remove', /_loadDemoData/.test(settings) && /_verifyDemoData/.test(settings) && /_removeDemoData/.test(settings));

  const reconciliation = JSON.parse(fs.readFileSync('docs/generated/worked-exam-reconciliation.json', 'utf8'));
  check('original reconciliation: 15 students', reconciliation.students === 15, `actual ${reconciliation.students}`);
  check('original reconciliation: 750 comparisons', reconciliation.questionComparisons === 750, `actual ${reconciliation.questionComparisons}`);
  check('original reconciliation: 0 mismatches', reconciliation.questionMismatches === 0, `actual ${reconciliation.questionMismatches}`);
  check('original reconciliation: all decoded', reconciliation.allDecoded === true);
  check('original reconciliation: marks/percentages agree', reconciliation.allMarksMatch === true && reconciliation.allPercentagesMatch === true);

  const inventory = JSON.parse(fs.readFileSync('docs/generated/worked-exam-source-inventory.json', 'utf8'));
  check('source inventory: 15 students', inventory.counts.students === 15, `actual ${inventory.counts.students}`);
  check('source inventory: 50 key questions', inventory.counts.keyQuestions === 50, `actual ${inventory.counts.keyQuestions}`);
  check('source inventory: 750 positions', inventory.groundTruth.expectedQuestionResponses === 750, `actual ${inventory.groundTruth.expectedQuestionResponses}`);

  // 2. Live database seed / verify / idempotence / removal
  await fresh();
  const records = await openEvalBeeRecords();
  const store = await openEvalBeeClone();
  const first = await seedDemoSchool({ records, store });
  const second = await seedDemoSchool({ records, store });
  const verification = await verifyDemoSchool({ records, store });
  const manifest = await getDemoManifest(store);

  check('seeder created 30 students', first.counts.students === 30, `actual ${first.counts.students}`);
  check('seeder is idempotent', JSON.stringify(first.counts) === JSON.stringify(second.counts));
  check('manifest is complete', manifest.status === 'complete');
  check('manifest recorded 12 stages', (manifest.completedStages || []).length === 12, `actual ${(manifest.completedStages || []).length}`);
  check('database verification passed', verification.allPassed === true);
  check('original fixture available', verification.originalAvailable === true);
  check('staff count 10', verification.counts.staff === 10, `actual ${verification.counts.staff}`);
  check('class count 2', verification.counts.classes === 2, `actual ${verification.counts.classes}`);
  check('Grade 9 = 15', verification.counts.grade9 === 15, `actual ${verification.counts.grade9}`);
  check('Grade 10 = 15', verification.counts.grade10 === 15, `actual ${verification.counts.grade10}`);
  check('subjects 10', verification.counts.subjects === 10, `actual ${verification.counts.subjects}`);
  check('syllabi 20', verification.counts.syllabi === 20, `actual ${verification.counts.syllabi}`);
  check('assignments 22', verification.counts.assignments === 22, `actual ${verification.counts.assignments}`);
  check('examinations 8', verification.counts.exams === 8, `actual ${verification.counts.exams}`);
  check('original results 15', verification.counts.originalResults === 15, `actual ${verification.counts.originalResults}`);

  const editedClass = await records.getClass('ZSC-09-A');
  await records.putClass({ ...editedClass, name: 'Edited demo class' });
  const blocked = await removeDemoSchool({ records, store });
  check('edited demo records block silent removal', blocked.removed === false && blocked.reason === 'edited-demo-records');
  const removed = await removeDemoSchool({ records, store, force: true });
  check('safe removal deletes demo records', removed.removed === true);
  check('removal preserves no demo classes', (await records.getClasses()).filter((r) => r.demo).length === 0);
  await records.close();
  await store.close();

  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${checks.length - failed.length}/${checks.length} completion checks passed.`);
  if (failed.length > 0) {
    console.error('Failed checks:', failed.map((c) => c.label).join('; '));
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
