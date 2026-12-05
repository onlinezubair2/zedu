// src/db/seed.js
// Idempotent seed for EvalBeeRecords (P0.5).
//
// Seeds the teacher row, sessions (July-June, YYYY-YY cycle labels) and
// subjects from a catalogue. Every insert is existence-guarded, so re-running
// the seed changes nothing.

import { loadCatalogue, validateDefaultCatalogue } from './catalogue.js';
import { openEvalBeeRecords } from './evalbee-records.js';

export const ACADEMIC_START_YEAR = 2024;

// July-June academic cycle label for a given start calendar year.
// e.g. startYear 2024 -> "2024-25" (July 2024 through June 2025).
export function cycleLabel({ startYear }) {
  return `${startYear}-${String(startYear + 1).slice(2, 4)}`;
}

// Seed from any catalogue that satisfies the schema (D-034).
export async function seedCatalogue(records, catalogue, { baseYear = ACADEMIC_START_YEAR } = {}) {
  const normalized = loadCatalogue(catalogue);
  await ensureTeacher(records);
  await ensureSessions(records, normalized, { baseYear });
  await ensureSubjects(records, normalized);
  return normalized;
}

// Seed from the default Pharm.D. catalogue. Validates 8 semesters and 64
// subjects (D-032/D-034) before seeding. Throws CatalogueError on mismatch.
export async function seedDefaultCatalogue(records, catalogue, { baseYear = ACADEMIC_START_YEAR } = {}) {
  validateDefaultCatalogue(catalogue);
  return seedCatalogue(records, catalogue, { baseYear });
}

async function ensureTeacher(records) {
  const count = await records.count('teacher');
  if (count > 0) return;
  await records.putTeacher({
    id: 'teacher-primary',
    name: 'Programme Coordinator',
    displayName: 'Programme Coordinator',
    role: 'teacher',
    email: '',
    phone: '',
    designation: '',
    preferences: { defaultAssignmentId: null, examDefaults: {} },
  });
}

async function ensureSessions(records, { semesters }, { baseYear }) {
  for (const semester of semesters) {
    if (await records.getSession(semester.number)) continue;
    const startYear = baseYear + (semester.number - 1);
    await records.putSession({
      id: semester.number,
      number: semester.number,
      label: semester.label,
      cycleLabel: cycleLabel({ startYear }),
    });
  }
}

async function ensureSubjects(records, { semesters }) {
  for (const semester of semesters) {
    for (const subject of semester.subjects) {
      if (await records.getSubject(subject.code)) continue;
      await records.putSubject({
        id: subject.code,
        code: subject.code,
        name: subject.name,
        semesterNumber: semester.number,
        credits: subject.credits ?? null,
      });
    }
  }
}

// Open the records DB and seed the default Pharm.D. catalogue. Returns
// { records, seeded } where `seeded` is the validated catalogue. When no
// catalogue is available the default seed is skipped and `seeded` is null, so
// the app can seed later once the catalogue is present (D-032/D-034 blocker).
export async function bootstrapRecords(catalogue) {
  const records = await openEvalBeeRecords();
  const normalized = catalogue ? await seedCatalogue(records, catalogue) : null;
  return { records, seeded: normalized };
}
