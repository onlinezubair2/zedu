// Self-test for the academic search/rank service (integration plan §9/§13).
import { test, check, summary } from './_testkit.mjs';
import { normalize, editDistance, search, contextValue } from '../src/services/academic-search.js';

const institutions = [
  { id: '1', name: 'Zedu Institute' },
  { id: '2', name: 'Zedu Institute of Technology' },
  { id: '3', name: 'University of Punjab' },
  { id: '4', name: 'Punjab College' },
];

const labelOf = (c) => c.name;

test('normalize case + whitespace + diacritics', () => {
  check('case', normalize('ABC') === 'abc');
  check('whitespace', normalize('  Foo   Bar ') === 'foo bar');
  check('diacritics', normalize('Café') === 'cafe');
  check('empty', normalize(undefined) === '');
});

test('editDistance bounded', () => {
  check('identical 0', editDistance('zedu', 'zedu') === 0);
  check('one insertion 1', editDistance('zed', 'zedu') === 1);
  check('over max returns > max', editDistance('zedu', 'xyzzy', 1) > 1);
});

test('exact match ranks before longer prefix match', () => {
  const r = search(institutions, 'Zedu Institute', { labelOf });
  check('exact first', r[0].item.id === '1');
  check('tier exact', r[0].tier === 0);
});

test('prefix match ranks before substring', () => {
  const r = search(institutions, 'punjab', { labelOf });
  // "Punjab College" is a prefix; "University of Punjab" is a substring.
  check('prefix first', r[0].item.id === '4');
  check('tier prefix', r[0].tier === 1);
  check('substring second', r[1].item.id === '3');
});

test('token-prefix match works (institute in middle)', () => {
  const r = search(institutions, 'institute', { labelOf });
  check('two matches', r.length === 2);
  check('all token-prefix or better', r.every((x) => x.tier <= 2));
});

test('conservative fuzzy tolerates one typo', () => {
  const r = search(institutions, 'zedo', { labelOf });
  const ids = r.map((x) => x.item.id);
  check('finds zedu via fuzzy', ids.includes('1') || ids.includes('2'));
  check('fuzzy tier highest', r.some((x) => x.tier === 4));
});

test('no silent commit: fuzzy only orders, does not mutate', () => {
  const before = JSON.stringify(institutions);
  search(institutions, 'zdeu', { labelOf });
  check('candidates unchanged', JSON.stringify(institutions) === before);
});

test('filter + limit + no results', () => {
  const onlyPunjab = search(institutions, 'p', { labelOf, filter: (c) => c.name.includes('Punjab') });
  check('filter applied', onlyPunjab.every((x) => x.item.name.includes('Punjab')));
  const limited = search(institutions, 'z', { labelOf, limit: 1 });
  check('limit 1', limited.length === 1);
  check('no results', search(institutions, 'qqqqq', { labelOf }).length === 0);
});

test('contextValue carries provenance + verification', () => {
  const v = contextValue({ id: '1', label: 'Institute' });
  check('id', v.id === '1');
  check('source default', v.source === 'teacher_supplied');
  check('verified default', v.verified === 'unverified');
  const o = contextValue({ label: 'X', source: 'official', verified: 'verified' });
  check('override', o.source === 'official' && o.verified === 'verified');
});

summary();
