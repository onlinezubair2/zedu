// scripts/assess-education-dataset.mjs
// Phase 5 of the teacher/academic integration plan: assess the candidate
// external dataset WITHOUT importing it. Produces a deterministic compatibility
// report so the "import / partial / none" decision rests on measured facts.
//
// Usage: node scripts/assess-education-dataset.mjs [path-to-dataset.json]
// Default path points at the supplied "Zedu Additional steps" package.
//
// Exits 0 always (this is an assessment tool, not a gate); it never mutates the
// app databases or the dataset.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const datasetPath = process.argv[2] || path.resolve(
  root, '..', 'Zedu Additional steps', 'Classes subjects data sets',
  'zedu_education_master_dataset_v3.json',
);
const appCataloguePath = path.join(root, 'src', 'data', 'pharmd_courses_by_semester.json');

function norm(s) {
  return String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function dupCount(arr, key) {
  const seen = new Set();
  let dups = 0;
  for (const x of arr) {
    if (seen.has(x[key])) dups++;
    seen.add(x[key]);
  }
  return dups;
}

function walk(nodes, fn) {
  for (const n of nodes || []) {
    fn(n);
    if (n.children) walk(n.children, fn);
  }
}

const ds = JSON.parse(readFileSync(datasetPath, 'utf8'));
const app = JSON.parse(readFileSync(appCataloguePath, 'utf8'));

const appSubjects = [];
for (const sem of app.semesters) for (const c of sem.courses) appSubjects.push({ code: c.code, name: c.name });

const boards = ds.registries?.boards ?? [];
const sources = ds.registries?.sources ?? [];
const subjects = ds.registries?.subjects ?? {};
const search = ds.searchIndex ?? {};
const records = search.records ?? [];

const taxonomyNodes = [];
for (const c of ds.taxonomy?.countries ?? []) {
  taxonomyNodes.push(c);
  walk(c.children, (n) => taxonomyNodes.push(n));
}

const subjectIds = new Set(Object.keys(subjects));
const sourceIds = new Set(sources.map((s) => s.id));
const refsUsed = new Set(records.filter((r) => r.subjectRef).map((r) => r.subjectRef));
const unresolvedRefs = [...refsUsed].filter((r) => !subjectIds.has(r));

let badBoardSource = 0;
for (const b of boards) for (const sid of b.sourceIds ?? []) if (!sourceIds.has(sid)) badBoardSource++;

// Licence signals: the plan requires licence/redistribution evidence before
// import (§11). Scan the whole document for explicit licence text.
const raw = JSON.stringify(ds);
// Word-boundary licence signals only (avoid "committee"/"commit" false hits).
const licencePatterns = [
  /"licen[cs]e"\s*:/i,
  /\bcreative commons\b/i,
  /\bCC[ -]BY\b/,
  /\bODbL\b/,
  /\bMIT License\b/i,
  /\bApache License\b/i,
  /\bpublic domain\b/i,
  /\bredistribut/i,
  /\bpermission to use\b/i,
];
const licenceHits = licencePatterns.filter((re) => re.test(raw)).map((re) => re.source);
const licenceMentioned = licenceHits.length > 0;

// Subject overlap with the app's Pharm.D. catalogue (helps judge relevance).
const dsSubjectNames = new Set(Object.values(subjects).map((s) => norm(s.name)));
const overlap = appSubjects.filter((s) => dsSubjectNames.has(norm(s.name)));

const report = {
  datasetPath,
  dataset: {
    schemaVersion: ds.schemaVersion,
    datasetId: ds.datasetId,
    release: ds.release?.version,
    generatedOn: ds.release?.generatedOn,
    primaryScope: ds.release?.primaryScope,
    countries: ds.coverage?.countries,
  },
  structure: {
    boards: boards.length,
    sources: sources.length,
    subjects: subjectIds.size,
    taxonomyNodes: taxonomyNodes.length,
    searchRecords: records.length,
    gradeAliases: (search.gradeAliases ?? []).length,
    boardAliases: (search.boardAliases ?? []).length,
  },
  integrity: {
    duplicateBoardIds: dupCount(boards, 'id'),
    duplicateSearchIds: dupCount(records, 'id'),
    duplicateTaxonomyIds: dupCount(taxonomyNodes, 'id'),
    unresolvedSubjectRefs: unresolvedRefs.length,
    recordsWithUnresolvedRef: records.filter((r) => r.subjectRef && !subjectIds.has(r.subjectRef)).length,
    unresolvedBoardSourceIds: badBoardSource,
  },
  relevance: {
    appSubjectCount: appSubjects.length,
    datasetSubjectCount: dsSubjectNames.size,
    subjectNameOverlap: overlap.length,
    overlapSamples: overlap.slice(0, 10).map((s) => s.name),
    appScope: 'Pharm.D. higher-education catalogue (semester courses)',
    datasetScope: 'Pakistan/India school + board taxonomy (classes, boards, streams)',
  },
  licence: {
    licenceMentioned,
    signals: licenceHits,
    note: licenceMentioned
      ? 'Licence wording found — must be read by a human before any import.'
      : 'NO licence/redistribution wording found in the dataset — import is not permitted under plan §11 until provenance/licence is established.',
  },
};

console.log(JSON.stringify(report, null, 2));

// Decision heuristic (documented, not enforced): import only when scope is
// relevant, integrity is clean and a licence is established.
const relevant = report.relevance.subjectNameOverlap > 0;
const integrityClean = report.integrity.duplicateBoardIds === 0
  && report.integrity.duplicateSearchIds === 0
  && report.integrity.duplicateTaxonomyIds === 0
  && report.integrity.unresolvedSubjectRefs === 0
  && report.integrity.unresolvedBoardSourceIds === 0;
const licenceClear = licenceMentioned;
const recommendation = relevant && integrityClean && licenceClear ? 'IMPORT_CANDIDATE' : 'DO_NOT_IMPORT';

console.log('\n=== Phase 5 recommendation ===');
console.log(`relevant scope:    ${relevant}`);
console.log(`integrity clean:   ${integrityClean}`);
console.log(`licence clear:     ${licenceClear}`);
console.log(`RECOMMENDATION:    ${recommendation}`);
