// records/catalogue.js
// Pluggable catalogue loader (D-034).
//
// The catalogue is the JSON source of truth for subjects across semesters. It
// is never modified at runtime. A catalogue import accepts any file with the
// same schema, so a different school, college, or discipline can be imported
// without changing this file. The default (Pharm.D.) seed additionally asserts
// 8 semesters and 64 subjects.
//
// Real EvalBee shape (one object per semester):
//   { semesters: [ { semester, courses: [{ code, name, credits }] } ] }

export class CatalogueError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CatalogueError';
  }
}

export const DEFAULT_CATALOGUE_REQUIREMENTS = {
  semesters: 8,
  subjects: 64,
};

// Normalize and validate a catalogue against the documented schema. Throws a
// named CatalogueError on any structural violation. Returns a normalized
// catalogue: { semesters: [{ number, label, subjects: [{ code, name, credits }] }] }.
export function loadCatalogue(catalogue) {
  if (!catalogue || typeof catalogue !== 'object' || Array.isArray(catalogue)) {
    throw new CatalogueError('Catalogue must be an object with a semesters array');
  }
  const { semesters } = catalogue;
  if (!Array.isArray(semesters)) {
    throw new CatalogueError('Catalogue must define a "semesters" array');
  }
  const seen = new Set();
  const normalizedSemesters = semesters.map((semester, index) => {
    if (!semester || typeof semester !== 'object') {
      throw new CatalogueError(`Semester at index ${index} must be an object`);
    }
    if (typeof semester.semester !== 'number') {
      throw new CatalogueError(`Semester at index ${index} is missing a numeric "semester"`);
    }
    const courses = Array.isArray(semester.courses) ? semester.courses : [];
    const normalizedSubjects = courses.map((course, courseIndex) => {
      if (!course || typeof course !== 'object') {
        throw new CatalogueError(`Course at index ${courseIndex} in semester ${semester.semester} must be an object`);
      }
      if (typeof course.code !== 'string' || typeof course.name !== 'string') {
        throw new CatalogueError(
          `Course at index ${courseIndex} in semester ${semester.semester} must have a string "code" and "name"`,
        );
      }
      if (seen.has(course.code)) {
        throw new CatalogueError(`Duplicate course code "${course.code}" in catalogue`);
      }
      seen.add(course.code);
      return {
        code: course.code,
        name: course.name,
        credits: typeof course.credits === 'number' ? course.credits : null,
      };
    });
    return {
      number: semester.semester,
      label: semester.label ?? `Semester ${semester.semester}`,
      subjects: normalizedSubjects,
    };
  });
  return { semesters: normalizedSemesters };
}

// Validate a catalogue against the default Pharm.D. requirements. Combines the
// schema check with the 8 semesters / 64 subjects count check. Throws a named
// error on any mismatch.
export function validateDefaultCatalogue(catalogue, requirements = DEFAULT_CATALOGUE_REQUIREMENTS) {
  const normalized = loadCatalogue(catalogue);
  const { semesters } = normalized;
  if (semesters.length !== requirements.semesters) {
    throw new CatalogueError(
      `Default catalogue must have ${requirements.semesters} semesters, found ${semesters.length}`,
    );
  }
  const total = semesters.reduce((sum, semester) => sum + semester.subjects.length, 0);
  if (total !== requirements.subjects) {
    throw new CatalogueError(
      `Default catalogue must have ${requirements.subjects} subjects, found ${total}`,
    );
  }
  return normalized;
}
