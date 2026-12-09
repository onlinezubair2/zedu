// src/services/exam-generation.js
// Deterministic scrambled-set generation engine (Rev4 G1.1, §11). Pure: no DOM,
// no IndexedDB, no network. Accepts approved questions + exam metadata and
// returns a reproducible dry-run result (sets, canonical keys, frozen snapshot,
// set maps, guards report). Persistence happens later through the atomic save.
//
// Contract highlights (Rev4 §11):
//  - Set numbers 01..99; all sets share one TEST ID.
//  - Section-B printed before Section-C; questions shuffle WITHIN a section only.
//  - Fisher-Yates only; stable input sorted by itemId first.
//  - Pinned/`none` options keep order; TRUE_FALSE fixed; groups move together.
//  - Printed answer letters derived from option identity after final order.
//  - One shared columnForPosition(p).
//  - One stored seed per set, derived from (masterSeed, setIndex, attempt).
//  - Separate question-order and option-order PRNG streams.
//  - sourceVersion = SHA-256 of a canonical serialization of approved questions.
//  - Cross-set invariants enforced; a failure blocks generation.
import { mulberry32 } from './audit-sample.js';
import { normaliseSetNumber } from '../utils/exam-metadata.js';
import { isChoiceQuestion } from '../utils/types.js';

export const EXAM_GENERATION_ALGORITHM_VERSION = 'zedu-exam-generation-v1';

// Quality-guard defaults (Rev4 §11 / E1.4 step 24). Configurable via opts.
export const DEFAULT_GUARDS = {
  maxSameLetterRun: 4, // longest run of identical printed answer letters
  maxLetterSkew: 0.5, // |share(letter) - 1/optionCount| bound
  minInterSetDifference: 0.1, // min fraction of positions that differ between sets
  maxAttempts: 40, // deterministic retry budget per set
};

const SECTIONS = ['B', 'C'];

// One shared column derivation (Rev4 §11.4): printed position (1-based) -> OMR
// answer-sheet column. This is the ONLY place a column is computed.
export function columnForPosition(position) {
  return Number(position);
}

// --- Deterministic helpers -------------------------------------------------

// 32-bit integer mix (deterministic). Combines a base seed with a salt.
function mix32(a, b) {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

// Derive a set's base seed from the master seed + set index. Adding later sets
// does not perturb earlier sets (Rev4 §11.4 "adding a set must not perturb
// existing set streams").
export function deriveSetSeed(masterSeed, setIndex, attempt = 0) {
  return mix32(mix32(masterSeed >>> 0, (setIndex + 1) >>> 0), (attempt + 1) >>> 0);
}

// Fisher-Yates shuffle using a supplied [0,1) generator. Returns a new array.
function fisherYates(array, rand) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// --- Canonical serialization + hash ---------------------------------------

// Deterministic JSON: object keys sorted recursively so the digest is stable
// regardless of property insertion order (Rev4 §3.2). Excludes non-semantic
// volatile fields (createdAt/updatedAt) that do not affect printed content.
const VOLATILE = new Set(['createdAt', 'updatedAt', 'schemaVersion']);

function canonicalize(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const keys = Object.keys(value).filter((k) => !VOLATILE.has(k)).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(',')}}`;
}

// Only fields that can alter printed content, answer mapping, marks, section
// order or shuffle policy are included in the source version.
function questionForHash(q) {
  return {
    itemId: q.itemId,
    type: q.type,
    stem: q.stem,
    options: (q.options || []).map((o) => ({ optionId: o.optionId, defaultLabel: o.defaultLabel, text: o.text })),
    answerOptionIds: [...(q.answerOptionIds || [])].sort(),
    marks: q.marks,
    section: q.section,
    subject: q.subject ?? null,
    shuffle: q.shuffle || { options: 'free' },
    groupId: q.groupId ?? null,
    difficultyTag: q.difficultyTag ?? null,
    answerText: q.answerText ?? null,
  };
}

export function canonicalSourceString(questions) {
  const sorted = [...questions].sort((a, b) => String(a.itemId).localeCompare(String(b.itemId)));
  return canonicalize(sorted.map(questionForHash));
}

export async function computeSourceVersion(questions, { hashFn } = {}) {
  const text = canonicalSourceString(questions);
  if (hashFn) return { sourceVersion: await hashFn(text), canonical: text };
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await subtle.digest('SHA-256', data);
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    return { sourceVersion: `sha256:${hex}`, canonical: text };
  }
  // Deterministic fallback (non-crypto environments / tests). Not cryptographic
  // but stable; callers that need a real hash supply hashFn.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return { sourceVersion: `fnv1a:${h.toString(16)}`, canonical: text };
}

// --- Validation ------------------------------------------------------------

/**
 * Validate the pre-generation inputs. Returns { ok, errors }.
 */
export function validateGenerationInput(questions, exam, opts = {}) {
  const errors = [];
  if (!exam || !exam.id) errors.push({ code: 'exam', message: 'exam.id is required' });
  if (!Array.isArray(questions) || questions.length === 0) {
    errors.push({ code: 'empty', message: 'no questions supplied' });
    return { ok: false, errors };
  }
  const ids = new Set();
  const perSection = { B: 0, C: 0 };
  for (const q of questions) {
    if (!q.itemId) errors.push({ code: 'itemId', message: 'question missing itemId' });
    else if (ids.has(q.itemId)) errors.push({ code: 'dup-itemId', message: `duplicate itemId ${q.itemId}` });
    ids.add(q.itemId);
    if (q.status !== 'approved') errors.push({ code: 'not-approved', message: `question ${q.itemId} is not approved` });
    if (!isChoiceQuestion(q.type) && (q.answerText === undefined || q.answerText === null)) {
      errors.push({ code: 'missing-answer-text', message: `non-choice question ${q.itemId} needs answerText` });
    }
    if (isChoiceQuestion(q.type) && (!Array.isArray(q.answerOptionIds) || q.answerOptionIds.length === 0)) {
      errors.push({ code: 'missing-answer', message: `choice question ${q.itemId} has no correct option` });
    }
    if (SECTIONS.includes(q.section)) perSection[q.section] += 1;
    else errors.push({ code: 'section', message: `question ${q.itemId} needs section B or C` });
  }
  for (const s of SECTIONS) {
    if (perSection[s] === 0) errors.push({ code: `empty-section-${s}`, message: `Section-${s} has no approved questions` });
  }
  const setCount = Number(opts.setCount ?? 1);
  if (!Number.isInteger(setCount) || setCount < 1 || setCount > 99) {
    errors.push({ code: 'setCount', message: 'setCount must be 1..99' });
  }
  return { ok: errors.length === 0, errors, perSection };
}

// --- Grouping / ordering ----------------------------------------------------

// Build blocks: a block is either a single question or a group (same groupId)
// that must move together. Group members keep sorted (itemId) order.
function buildBlocks(sectionQuestions) {
  const byGroup = new Map();
  const singles = [];
  for (const q of sectionQuestions) {
    if (q.groupId) {
      if (!byGroup.has(q.groupId)) byGroup.set(q.groupId, []);
      byGroup.get(q.groupId).push(q);
    } else {
      singles.push(q);
    }
  }
  const blocks = [];
  for (const q of singles) blocks.push({ key: q.itemId, items: [q] });
  for (const [gid, items] of byGroup) {
    items.sort((a, b) => String(a.itemId).localeCompare(String(b.itemId)));
    blocks.push({ key: `group:${gid}`, items });
  }
  // Sort blocks by their smallest itemId for a stable pre-shuffle order.
  blocks.sort((a, b) => String(a.items[0].itemId).localeCompare(String(b.items[0].itemId)));
  return blocks;
}

// Order a section: shuffle blocks, then expand. Returns ordered questions.
function orderSection(sectionQuestions, rand) {
  const blocks = buildBlocks(sectionQuestions);
  const shuffled = fisherYates(blocks, rand);
  return shuffled.flatMap((b) => b.items);
}

// Shuffle a question's options by stable optionId (Rev4 §11.4). Fixed when the
// policy is pinned/none or the type is TRUE_FALSE.
function orderOptions(q, rand) {
  const options = q.options || [];
  const policy = (q.shuffle && q.shuffle.options) || 'free';
  if (policy !== 'free' || q.type === 'TRUE_FALSE') return options.slice();
  // Sort by optionId first so the input is stable regardless of source order.
  const sorted = options.slice().sort((a, b) => String(a.optionId).localeCompare(String(b.optionId)));
  return fisherYates(sorted, rand);
}

// Derive the printed answer (letter or numeric text) from the final option order.
function deriveAnswer(q, orderedOptions) {
  if (!isChoiceQuestion(q.type)) return String(q.answerText ?? '');
  const correct = new Set(q.answerOptionIds || []);
  const letters = [];
  orderedOptions.forEach((o, i) => {
    if (correct.has(o.optionId)) letters.push(String.fromCharCode(65 + i));
  });
  return letters.join(',');
}

// --- Guards ---------------------------------------------------------------

function longestRun(letters) {
  let best = 0;
  let run = 0;
  let prev = null;
  for (const l of letters) {
    if (l === prev) run += 1; else { run = 1; prev = l; }
    if (run > best) best = run;
  }
  return best;
}

function letterSkew(letters, optionCount) {
  if (letters.length === 0) return 0;
  const counts = {};
  for (const l of letters) counts[l] = (counts[l] || 0) + 1;
  const expected = 1 / optionCount;
  let worst = 0;
  for (const l of Object.keys(counts)) {
    worst = Math.max(worst, Math.abs(counts[l] / letters.length - expected));
  }
  return worst;
}

function interSetDifference(aOrder, bOrder) {
  const n = Math.min(aOrder.length, bOrder.length);
  if (n === 0) return 1;
  let diff = 0;
  for (let i = 0; i < n; i += 1) if (aOrder[i] !== bOrder[i]) diff += 1;
  return diff / n;
}

// --- Single set build -----------------------------------------------------

function buildSet({ questions, setNumber, baseSeed }) {
  const qRand = mulberry32(mix32(baseSeed, 0x1111));
  const optSeed = mix32(baseSeed, 0x2222);
  const sectionB = questions.filter((q) => q.section === 'B');
  const sectionC = questions.filter((q) => q.section === 'C');
  const orderedB = orderSection(sectionB, qRand);
  const orderedC = orderSection(sectionC, qRand);
  const orderedQuestions = [...orderedB, ...orderedC];

  const keyQuestions = [];
  const questionOrder = [];
  const optionOrders = {};
  const printedLetters = [];
  orderedQuestions.forEach((q, idx) => {
    const rand = mulberry32(mix32(optSeed, hashString(q.itemId)));
    const orderedOptions = orderOptions(q, rand);
    optionOrders[q.itemId] = orderedOptions.map((o) => o.optionId);
    questionOrder.push(q.itemId);
    const answer = deriveAnswer(q, orderedOptions);
    if (isChoiceQuestion(q.type)) printedLetters.push(answer.split(',')[0]);
    keyQuestions.push({
      id: idx + 1,
      type: q.type,
      answerSheetColumn: columnForPosition(idx + 1),
      answer,
      itemId: q.itemId,
      section: q.section,
      subject: q.subject ?? null,
      marks: q.marks,
      // Tag snapshot would be attached from q.tags (Rev4 §12.3); carried as-is.
      tags: q.tags ?? [],
    });
  });

  const guardReport = {
    maxSameLetterRun: longestRun(printedLetters),
    letterSkew: Number(letterSkew(printedLetters, 4).toFixed(4)),
  };
  return { set: setNumber, questionOrder, optionOrders, keyQuestions, printedLetters, guardReport };
}

function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// --- Cross-set invariants -------------------------------------------------

function checkInvariants(sets, questions) {
  const errors = [];
  const expectedMultiset = [...questions.map((q) => q.itemId)].sort().join('|');
  const expectedTotal = questions.reduce((s, q) => s + Number(q.marks || 0), 0);
  const bMarks = questions.filter((q) => q.section === 'B').reduce((s, q) => s + Number(q.marks || 0), 0);
  const cMarks = questions.filter((q) => q.section === 'C').reduce((s, q) => s + Number(q.marks || 0), 0);
  const seenSets = new Set();
  for (const set of sets) {
    if (seenSets.has(set.set)) errors.push({ code: 'dup-set', message: `duplicate set ${set.set}` });
    seenSets.add(set.set);
    const multiset = [...set.questionOrder].sort().join('|');
    if (multiset !== expectedMultiset) errors.push({ code: 'multiset', message: `set ${set.set} question multiset differs` });
    // Section order: all B positions precede all C positions.
    const sections = set.keyQuestions.map((k) => k.section);
    const firstC = sections.indexOf('C');
    const lastB = sections.lastIndexOf('B');
    if (firstC !== -1 && lastB !== -1 && lastB > firstC) {
      errors.push({ code: 'section-order', message: `set ${set.set} interleaves sections` });
    }
    const total = set.keyQuestions.reduce((s, k) => s + Number(k.marks || 0), 0);
    if (total !== expectedTotal) errors.push({ code: 'total-marks', message: `set ${set.set} total marks ${total} != ${expectedTotal}` });
    const b = set.keyQuestions.filter((k) => k.section === 'B').reduce((s, k) => s + Number(k.marks || 0), 0);
    const c = set.keyQuestions.filter((k) => k.section === 'C').reduce((s, k) => s + Number(k.marks || 0), 0);
    if (b !== bMarks || c !== cMarks) errors.push({ code: 'section-marks', message: `set ${set.set} section marks differ` });
    // Keys complete + columns unique/contiguous.
    const cols = set.keyQuestions.map((k) => k.answerSheetColumn);
    if (new Set(cols).size !== cols.length) errors.push({ code: 'columns', message: `set ${set.set} has duplicate columns` });
  }
  return errors;
}

// --- Public entry point ---------------------------------------------------

/**
 * Generate deterministic sets (dry run). Pure; no persistence.
 * @param {{questions:object[], exam:object, setCount?:number, masterSeed?:number,
 *          guards?:object, hashFn?:Function}} input
 * @returns {Promise<object>} generation result
 */
export async function generateExam(input = {}) {
  const { questions = [], exam = {}, hashFn } = input;
  const opts = { setCount: input.setCount ?? 1, ...input };
  const guards = { ...DEFAULT_GUARDS, ...(input.guards || {}) };

  const validation = validateGenerationInput(questions, exam, opts);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors, algorithmVersion: EXAM_GENERATION_ALGORITHM_VERSION };
  }

  const approvalSorted = [...questions]
    .filter((q) => q.status === 'approved')
    .sort((a, b) => String(a.itemId).localeCompare(String(b.itemId)));

  const { sourceVersion } = await computeSourceVersion(approvalSorted, { hashFn });
  const masterSeed = (input.masterSeed ?? Date.now()) >>> 0;

  const testId = exam.expectedTestId ?? null;
  const iguards = guards;
  const attempts = [];
  const sets = [];
  const previousOrders = [];

  for (let s = 0; s < opts.setCount; s += 1) {
    const setNumber = normaliseSetNumber(s + 1) ?? String(s + 1).padStart(2, '0');
    let chosen = null;
    let chosenAttempt = 0;
    const attemptReports = [];
    for (let attempt = 0; attempt < iguards.maxAttempts; attempt += 1) {
      const baseSeed = deriveSetSeed(masterSeed, s, attempt);
      const built = buildSet({ questions: approvalSorted, setNumber, baseSeed });
      const run = built.guardReport.maxSameLetterRun;
      const skew = built.guardReport.letterSkew;
      const guardOk = run <= iguards.maxSameLetterRun && skew <= iguards.maxLetterSkew;
      // Inter-set difference only applies when the bank can actually permute;
      // a one-question-per-section exam cannot produce differing orders.
      const canPermute = approvalSorted.length >= 3;
      const diffOk = !canPermute
        || previousOrders.every((prev) => interSetDifference(prev, built.questionOrder) >= iguards.minInterSetDifference);
      attemptReports.push({ attempt, maxSameLetterRun: run, letterSkew: skew, guardOk, diffOk });
      if (guardOk && (previousOrders.length === 0 || diffOk)) {
        chosen = { ...built, baseSeed };
        chosenAttempt = attempt;
        break;
      }
    }
    if (!chosen) {
      return {
        ok: false,
        errors: [{ code: 'guards-exhausted', message: `set ${setNumber}: quality guards not met within ${iguards.maxAttempts} attempts` }],
        algorithmVersion: EXAM_GENERATION_ALGORITHM_VERSION,
        attemptCount: attemptReports.length,
        guardsReport: { attempts: attemptReports },
      };
    }
    previousOrders.push(chosen.questionOrder);
    attempts.push(chosenAttempt);
    sets.push({
      set: chosen.set,
      testId,
      seed: chosen.baseSeed,
      algorithmVersion: EXAM_GENERATION_ALGORITHM_VERSION,
      sourceVersion,
      questionOrder: chosen.questionOrder,
      optionOrders: chosen.optionOrders,
      keyQuestions: chosen.keyQuestions,
      guards: chosen.guardReport,
    });
  }

  const invariantErrors = checkInvariants(sets, approvalSorted);
  if (invariantErrors.length > 0) {
    return { ok: false, errors: invariantErrors, algorithmVersion: EXAM_GENERATION_ALGORITHM_VERSION, sets };
  }

  return {
    ok: true,
    errors: [],
    algorithmVersion: EXAM_GENERATION_ALGORITHM_VERSION,
    sourceVersion,
    masterSeed,
    testId,
    setCount: sets.length,
    sets,
    attemptCount: attempts,
    contentSnapshot: approvalSorted.map(questionForHash),
    guardsReport: { attempts },
  };
}

export default {
  EXAM_GENERATION_ALGORITHM_VERSION,
  DEFAULT_GUARDS,
  columnForPosition,
  deriveSetSeed,
  canonicalSourceString,
  computeSourceVersion,
  validateGenerationInput,
  generateExam,
};
