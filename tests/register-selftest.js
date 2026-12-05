// Self-test for the register-view.js pure helpers (Task 09: student-list
// pagination). No DOM required: tests filtering, pagination clamping, page
// size selection, and that the i18n keys register-view.js reads exist.

import { test, check, summary } from './_testkit.mjs';
import en from '../src/i18n/en.js';
import { filterStudents, paginateStudents } from '../src/views/register/register-view.js';

const sample = Array.from({ length: 10 }, (_, i) => ({
  id: String(i + 1).padStart(6, '0'),
  roll: String(i + 1).padStart(6, '0'),
  name: `Student ${i + 1}`,
}));

test('filterStudents returns a copy when query is empty', () => {
  const out = filterStudents(sample, '');
  check('length preserved', out.length === 10);
  check('not the same array reference', out !== sample);
  check('ignores nullish query', filterStudents(sample, null).length === 10);
});

test('filterStudents matches name case-insensitively', () => {
  const out = filterStudents(sample, 'student 3');
  check('one match', out.length === 1);
  check('correct row', out[0].id === '000003');
});

test('filterStudents matches roll when name does not', () => {
  const out = filterStudents(sample, '000007');
  check('roll match', out.length === 1 && out[0].id === '000007');
  check('name match is case-insensitive too', filterStudents(sample, 'STUDENT 1')[0].id === '000001');
});

test('paginateStudents slices by page size', () => {
  const { rows, total, page, pageCount } = paginateStudents(sample, '', 2, 4);
  check('total', total === 10);
  check('pageSize', pageCount === 3);
  check('page clamps to current', page === 2);
  check('rows are slice(4,8)', rows.map((s) => s.id).join(',') === '000005,000006,000007,000008');
});

test('paginateStudents clamps page and treats empty list as one page', () => {
  const clamped = paginateStudents(sample, '', 99, 4);
  check('page clamps to pageCount', clamped.page === 3);
  check('last page has remainder', clamped.rows.length === 2);

  const empty = paginateStudents([], '', 1, 10);
  check('empty pageCount is 1', empty.pageCount === 1);
  check('empty has no rows', empty.rows.length === 0);
  check('empty total', empty.total === 0);
});

test('paginateStudents resets over-low page', () => {
  const out = paginateStudents(sample, '', 0, 4);
  check('page floors at 1', out.page === 1);
  check('first page', out.rows[0].id === '000001');
});

test('register-view.js i18n keys are all present in en.js', () => {
  const required = [
    'register.register',
    'register.register.subtitle',
    'register.register.status',
    'register.register.noEnrolments',
    'register.register.search',
    'register.register.searchPlaceholder',
    'register.register.pageSize',
    'register.register.pageInfo',
    'register.register.prevPage',
    'register.register.nextPage',
    'register.register.noMatch',
    'register.register.rowCount',
  ];
  for (const key of required) {
    check(`${key} is a non-empty string`, typeof en[key] === 'string' && en[key].length > 0);
  }
  // PageInfo interpolation tokens must be resolvable.
  const page = en['register.register.pageInfo'];
  check('pageInfo has {page} token', page.includes('{page}'));
  check('pageInfo has {pages} token', page.includes('{pages}'));
});

summary();
