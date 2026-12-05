// Vitest global setup for jsdom-based unit tests.
// Shared helpers for the EvalBee Clone unit test suites live here.

import 'fake-indexeddb/auto';

// Deterministic rounding helper used across score arithmetic tests.
export function roundMarks(value) {
  return Math.round(value * 1e6) / 1e6;
}

// A tiny in-memory IndexedDB-free shim is intentionally NOT provided here:
// unit tests that touch storage do so against the real storage module.
