// Minimal self-test kit used by `*-selftest.js` suites.
// Each suite imports `test` and calls `summary()` at the end so the runner can
// report per-suite assertion counts. No external dependencies.
import assert from 'node:assert';

export const state = { pass: 0, fail: 0, pending: [] };

export function test(name, fn) {
  try {
    const maybe = fn();
    // Async tests return a promise; defer outcome to the queue so summaryAsync
    // can await it. Sync tests resolve immediately.
    if (maybe && typeof maybe.then === 'function') {
      state.pending.push(
        maybe.then(
          () => { state.pass += 1; },
          (error) => {
            state.fail += 1;
            // eslint-disable-next-line no-console
            console.error(`  \u2717 ${name}\n${error && error.stack ? error.stack : error}`);
          },
        ),
      );
    } else {
      state.pass += 1;
    }
  } catch (error) {
    state.fail += 1;
    // eslint-disable-next-line no-console
    console.error(`  \u2717 ${name}\n${error && error.stack ? error.stack : error}`);
  }
}

export function check(label, condition) {
  if (condition) {
    state.pass += 1;
  } else {
    state.fail += 1;
    // eslint-disable-next-line no-console
    console.error(`  \u2717 ${label}`);
  }
}

export function summary() {
  // If any async tests were registered, the caller must use summaryAsync()
  // (top-level await) instead; this sync summary reports only settled ones.
  const total = state.pass + state.fail;
  if (state.fail === 0) {
    // eslint-disable-next-line no-console
    console.log(`\n${total} assertions passed`);
  } else {
    // eslint-disable-next-line no-console
    console.error(`\n${state.fail} of ${total} assertions failed`);
    process.exitCode = 1;
  }
}

export async function summaryAsync() {
  await Promise.all(state.pending);
  state.pending.length = 0;
  summary();
}
