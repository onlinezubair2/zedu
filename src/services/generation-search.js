// src/services/generation-search.js
// Search, retrieval, immutability and reproducibility helpers for committed
// generated exams (Rev4 G1.6, §15-§16). Pure: operates on already-loaded
// generation/artifact records; no DOM/IDB.
//
// Guarantees encoded here:
//  - A committed generation is locked: content/seed/order changes are refused.
//  - Retrieval/re-download uses the frozen snapshot, never a fresh shuffle.
//  - Artifact integrity is checked against stored sha256/size.
//  - Search filters by the §16.2 fields, scoped by ownership/institution.
import { EXAM_GENERATION_ALGORITHM_VERSION } from './exam-generation.js';

// Fields that, once committed, must not change (Rev4 §15.3).
const LOCKED_FIELDS = ['testId', 'sets', 'setMaps', 'contentSnapshot', 'syllabusVersionId'];

/**
 * Throw a typed error if an attempted edit would change a committed
 * generation's protected fields. Returns true when the edit is a no-op / safe.
 * @param {object} committed - the persisted generation record
 * @param {object} patch - proposed changes
 */
export function assertGenerationMutable(committed, patch = {}) {
  if (!committed) throw new Error('generation not found');
  if (committed.status !== 'committed') return true; // drafts are editable
  const err = new Error('Committed generation is immutable');
  err.name = 'GenerationLockedError';
  for (const field of LOCKED_FIELDS) {
    if (field in patch && JSON.stringify(patch[field]) !== JSON.stringify(committed[field])) {
      err.field = field;
      throw err;
    }
  }
  return true;
}

/**
 * Refuse an unknown algorithm version (Rev4 §3.2 / §16.3). Only the current
 * version can be re-rendered by this build.
 */
export function assertRenderableVersion(generation) {
  if (!generation) throw new Error('generation not found');
  if (generation.algorithmVersion !== EXAM_GENERATION_ALGORITHM_VERSION) {
    const err = new Error(`Unsupported generation algorithm version: ${generation.algorithmVersion}`);
    err.name = 'UnknownAlgorithmVersionError';
    err.algorithmVersion = generation.algorithmVersion;
    throw err;
  }
  return true;
}

/**
 * Verify one artifact's integrity against its stored sha256/byteLength.
 * Pure: takes the artifact record + computed digest.
 * @param {object} artifact
 * @param {string} computedSha256 - hex or 'sha256:...' of the stored blob
 */
export function verifyArtifact(artifact, computedSha256) {
  if (!artifact) return { ok: false, reason: 'missing-artifact' };
  if (!artifact.sha256) return { ok: false, reason: 'no-stored-hash' };
  const norm = (h) => String(h || '').replace(/^sha256:/, '').toLowerCase();
  if (norm(artifact.sha256) !== norm(computedSha256)) {
    return { ok: false, reason: 'hash-mismatch', stored: artifact.sha256, computed: computedSha256 };
  }
  if (artifact.byteLength !== null && artifact.byteLength !== undefined
      && artifact.blob && artifact.blob.length !== null && artifact.blob.length !== undefined
      && artifact.byteLength !== artifact.blob.length) {
    return { ok: false, reason: 'size-mismatch' };
  }
  return { ok: true };
}

/**
 * Search generations by the §16.2 fields, scoped to an owner/institution.
 * @param {object[]} generations
 * @param {{
 *   institutionId?:string, ownerUserId?:string, examId?:string, testId?:string,
 *   set?:string, generationId?:string, status?:string, q?:string,
 *   scope?:{institutionId?:string, ownerUserId?:string, canViewAll?:boolean},
 * }} filter
 */
export function searchGenerations(generations, filter = {}) {
  return (generations || []).filter((g) => {
    const scope = filter.scope || {};
    // Ownership/institution scoping (local-only data partition, D-070).
    if (scope.institutionId && g.institutionId !== scope.institutionId) return false;
    if (scope.ownerUserId && !scope.canViewAll && g.ownerUserId !== scope.ownerUserId) return false;
    if (filter.institutionId && g.institutionId !== filter.institutionId) return false;
    if (filter.ownerUserId && g.ownerUserId !== filter.ownerUserId) return false;
    if (filter.examId && g.examId !== filter.examId) return false;
    if (filter.generationId && g.generationId !== filter.generationId) return false;
    if (filter.status && g.status !== filter.status) return false;
    if (filter.testId && String(g.testId) !== String(filter.testId)) return false;
    if (filter.set) {
      const hasSet = (g.sets || []).some((s) => String(s.set) === String(filter.set));
      if (!hasSet) return false;
    }
    if (filter.q) {
      const needle = String(filter.q).toLowerCase();
      const hay = [g.generationId, g.examId, g.testId]
        .map((x) => String(x ?? '')).join(' ').toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

/**
 * Produce a re-download plan from the frozen generation: uses stored seeds +
 * algorithm version + artifact ids; never reshuffles (Rev4 §16.3). Throws on
 * unknown algorithm version.
 * @param {object} generation
 * @param {object[]} artifacts - records for this generation
 */
export function buildRedownloadPlan(generation, artifacts = []) {
  assertRenderableVersion(generation);
  const byType = {};
  for (const a of artifacts) {
    if (!byType[a.set]) byType[a.set] = {};
    byType[a.set][a.artifactType] = a.id;
  }
  return {
    generationId: generation.generationId,
    algorithmVersion: generation.algorithmVersion,
    sourceVersion: generation.sourceVersion,
    qrEnabled: generation.qrEnabled ?? false,
    sets: (generation.sets || []).map((s) => ({
      set: s.set,
      seed: s.seed,
      keySetId: s.keySetId ?? null,
      questionPaperArtifactId: byType[s.set]?.['question-paper-docx'] ?? null,
      bubbleSheetArtifactId: byType[s.set]?.['bubble-sheet-pdf'] ?? null,
    })),
  };
}

export default {
  assertGenerationMutable,
  assertRenderableVersion,
  verifyArtifact,
  searchGenerations,
  buildRedownloadPlan,
};
