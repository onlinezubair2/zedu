// Self-test for Rev4 G1.6: locking, search, and reproduction. Verifies a
// committed generation refuses protected-field edits, unknown algorithm
// versions are refused, artifact integrity is checked, search filters by scope
// and fields, and the re-download plan uses frozen seeds (never reshuffles).
import { test, check, summary } from './_testkit.mjs';

const gs = await import('../src/services/generation-search.js');
const gen = await import('../src/services/exam-generation.js');

const AV = gen.EXAM_GENERATION_ALGORITHM_VERSION;

function committedGen(overrides = {}) {
  return {
    generationId: 'gen-1',
    examId: 'exam-1',
    institutionId: 'inst-1',
    ownerUserId: 'u-1',
    status: 'committed',
    algorithmVersion: AV,
    testId: '103',
    sourceVersion: 'sha256:abc',
    sets: [{ set: '01', seed: 111 }, { set: '02', seed: 222 }],
    contentSnapshot: [{ itemId: 'x' }],
    setMaps: { '01': {} },
    syllabusVersionId: 'sylv-1',
    qrEnabled: false,
    ...overrides,
  };
}

test('committed generation is immutable', () => {
  const g = committedGen();
  check('no-op patch allowed', gs.assertGenerationMutable(g, {}) === true);
  let threw = false;
  let field = '';
  try { gs.assertGenerationMutable(g, { testId: '999' }); } catch (e) { threw = e.name === 'GenerationLockedError'; field = e.field; }
  check('testId change blocked', threw);
  check('error names the field', field === 'testId');
  threw = false;
  try { gs.assertGenerationMutable(g, { contentSnapshot: [{ itemId: 'y' }] }); } catch { threw = true; }
  check('content change blocked', threw);
  threw = false;
  try { gs.assertGenerationMutable(g, { sets: [{ set: '01', seed: 999 }] }); } catch { threw = true; }
  check('seed/order change blocked', threw);
});

test('draft generation is editable', () => {
  const draft = committedGen({ status: 'draft' });
  check('draft allows edits', gs.assertGenerationMutable(draft, { testId: '999' }) === true);
});

test('unknown algorithm version refused', () => {
  check('current version ok', gs.assertRenderableVersion(committedGen()) === true);
  let threw = false;
  let name = '';
  try { gs.assertRenderableVersion(committedGen({ algorithmVersion: 'zedu-exam-generation-v0' })); } catch (e) { threw = true; name = e.name; }
  check('unknown version refused', threw);
  check('typed error', name === 'UnknownAlgorithmVersionError');
});

test('artifact integrity verification', () => {
  const art = { sha256: 'sha256:ABCD', byteLength: 3, blob: new Uint8Array([1, 2, 3]) };
  check('matching hash (normalised) ok', gs.verifyArtifact(art, 'sha256:abcd').ok === true);
  const bad = gs.verifyArtifact(art, 'sha256:ffff');
  check('mismatched hash flagged', bad.ok === false && bad.reason === 'hash-mismatch');
  check('missing artifact', gs.verifyArtifact(null, 'sha256:abcd').reason === 'missing-artifact');
  check('no stored hash', gs.verifyArtifact({ byteLength: 1 }, 'sha256:x').reason === 'no-stored-hash');
});

test('search filters by scope and fields', () => {
  const gens = [
    committedGen({ generationId: 'g1', examId: 'e1', testId: '103', institutionId: 'A', ownerUserId: 'u1' }),
    committedGen({ generationId: 'g2', examId: 'e2', testId: '204', institutionId: 'A', ownerUserId: 'u2' }),
    committedGen({ generationId: 'g3', examId: 'e3', testId: '305', institutionId: 'B', ownerUserId: 'u1' }),
  ];
  check('by examId', gs.searchGenerations(gens, { examId: 'e1' }).map((g) => g.generationId).join(',') === 'g1');
  check('by testId', gs.searchGenerations(gens, { testId: '204' }).map((g) => g.generationId).join(',') === 'g2');
  check('by set', gs.searchGenerations(gens, { set: '02' }).length === 3);
  check('institution scope', gs.searchGenerations(gens, { scope: { institutionId: 'A' } }).length === 2);
  check('owner scope hides others', gs.searchGenerations(gens, { scope: { ownerUserId: 'u1' } }).map((g) => g.generationId).join(',') === 'g1,g3');
  check('owner scope + canViewAll', gs.searchGenerations(gens, { scope: { institutionId: 'A', ownerUserId: 'u1', canViewAll: true } }).length === 2);
  check('free-text q', gs.searchGenerations(gens, { q: '305' }).map((g) => g.generationId).join(',') === 'g3');
});

test('re-download plan uses frozen seeds/artifacts; refuses unknown version', () => {
  const g = committedGen();
  const artifacts = [
    { id: 'a-01-p', set: '01', artifactType: 'question-paper-docx' },
    { id: 'a-01-b', set: '01', artifactType: 'bubble-sheet-pdf' },
    { id: 'a-02-p', set: '02', artifactType: 'question-paper-docx' },
    { id: 'a-02-b', set: '02', artifactType: 'bubble-sheet-pdf' },
  ];
  const plan = gs.buildRedownloadPlan(g, artifacts);
  check('plan has both sets', plan.sets.length === 2);
  check('plan uses stored seed 111', plan.sets[0].seed === 111);
  check('plan links paper artifact', plan.sets[0].questionPaperArtifactId === 'a-01-p');
  check('plan links bubble sheet artifact', plan.sets[1].bubbleSheetArtifactId === 'a-02-b');
  check('plan carries algorithm version', plan.algorithmVersion === AV);
  let threw = false;
  try { gs.buildRedownloadPlan(committedGen({ algorithmVersion: 'v0' }), artifacts); } catch { threw = true; }
  check('refuses unknown version on re-download', threw);
});

summary();
