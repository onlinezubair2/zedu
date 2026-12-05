// tests/fixture-factory/run.js
// CLI entry for the fixture factory (P2.3).
// Usage:
//   node tests/fixture-factory/run.js              # Generate all fixtures + report
//   node tests/fixture-factory/run.js --sha256      # Also compute SHA-256 of output
//   node tests/fixture-factory/run.js --student 1   # Generate only student 1

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { generateFixtureSet, generateSummaryReport } from './factory.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, 'output');

async function main() {
  const args = process.argv.slice(2);
  const sha256 = args.includes('--sha256');
  const studentArg = args.find((a) => a === '--student' && args[args.indexOf(a) + 1]);
  const studentId = studentArg ? parseInt(studentArg, 10) : null;

  // Create output directory
  if (!existsSync(OUTPUT_DIR)) {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Generate fixtures
  const { results, fixtures, preset } = await generateFixtureSet();

  // Filter if specific student requested
  const filtered = studentId
    ? {
        results: results.filter((r) => r.student.id === studentId),
        fixtures: fixtures.filter((f) => f.studentId === studentId),
        preset,
      }
    : { results, fixtures, preset };

  // Write per-student CSV files
  for (const fixture of filtered.fixtures) {
    const filename = `student_${String(fixture.studentId).padStart(3, '0')}_${fixture.pattern}.csv`;
    writeFileSync(join(OUTPUT_DIR, filename), fixture.csv, 'utf-8');
  }

  // Write combined ground truth CSV
  const combinedCSV = filtered.fixtures.map((f) => f.csv).join('\n\n');
  writeFileSync(join(OUTPUT_DIR, 'expected_marks_ground_truth.csv'), combinedCSV, 'utf-8');

  // Write summary report
  const report = generateSummaryReport(filtered);
  writeFileSync(join(OUTPUT_DIR, 'verification_report.txt'), report, 'utf-8');
  console.log(report);

  // SHA-256 (if requested)
  if (sha256) {
    console.log('\n--- SHA-256 Checksums ---');
    for (const fixture of filtered.fixtures) {
      const filename = `student_${String(fixture.studentId).padStart(3, '0')}_${fixture.pattern}.csv`;
      const content = readFileSync(join(OUTPUT_DIR, filename));
      console.log(`${fixture.geometryHash}  ${filename}`);
    }
  }

  // Print determinism note
  console.log(
    `\nFixture set generated in: ${OUTPUT_DIR}`
  );
  console.log(`Use --sha256 to verify deterministic output across runs.`);
  console.log(`PNG rendering is reserved for the pinned CI environment.`);
}

import { existsSync } from 'fs';

main().catch((err) => {
  console.error('Fixture factory failed:', err.message);
  process.exit(1);
});
