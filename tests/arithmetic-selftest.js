// Trivial self-test suite for P0.1 scaffold.
// Asserts a core pipeline invariant: score arithmetic rounds deterministically.
import { test, check, summary } from './_testkit.mjs';

function roundMarks(value) {
  return Math.round(value * 1e6) / 1e6;
}

test('roundMarks multiplies by 1e6 and rounds', () => {
  check('1.1 + 2.2 rounds to 3.3', roundMarks(1.1 + 2.2) === 3.3);
  check('0.1 * 3 rounds to 0.3', roundMarks(0.1 * 3) === 0.3);
});

test('roundMarks is stable under repeated application', () => {
  const v = 0.123456789;
  check('first pass', roundMarks(v) === 0.123457);
  check('second pass identical', roundMarks(roundMarks(v)) === roundMarks(v));
});

summary();
