// Self-test for src/services/share-result.js — P4.3-C2 browser Web Share.
// A fake navigator stands in for the browser; no real share sheet is opened.
import { test, check, summaryAsync } from './_testkit.mjs';

const share = await import('../src/services/share-result.js');
const { canShareFile, shareResultFile } = share.default;

const file = { name: 'result_Ali_000123.pdf', size: 10, type: 'application/pdf' };

test('file sharing is used only when canShare confirms the actual file', () => {
  check('no navigator -> false', canShareFile(null, file) === false);
  check('no share() -> false', canShareFile({}, file) === false);
  check('no canShare() -> false', canShareFile({ share() {} }, file) === false);
  check('canShare true -> true', canShareFile({ share() {}, canShare: () => true }, file) === true);
  check('canShare false -> false', canShareFile({ share() {}, canShare: () => false }, file) === false);
  check('canShare throws -> false', canShareFile({ share() {}, canShare: () => { throw new Error('x'); } }, file) === false);
});

test('supported share invokes navigator.share with one file', async () => {
  let shared = null;
  const navigatorRef = {
    canShare: ({ files }) => files.length === 1 && files[0] === file,
    share: async (data) => { shared = data; },
  };
  const outcome = await shareResultFile({ navigatorRef, file });
  check('reports shared', outcome.mode === 'shared');
  check('one file shared', shared.files.length === 1 && shared.files[0] === file);
});

test('user cancellation is distinct from a share failure', async () => {
  const cancelled = await shareResultFile({
    navigatorRef: {
      canShare: () => true,
      share: async () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; },
    },
    file,
  });
  check('cancellation mode', cancelled.mode === 'cancelled');

  const failed = await shareResultFile({
    navigatorRef: { canShare: () => true, share: async () => { throw new Error('boom'); } },
    file,
  });
  check('failure mode', failed.mode === 'error');
  check('failure code', failed.code === 'share-failed');
});

test('unsupported sharing falls back to a single-file download', async () => {
  const downloaded = [];
  const outcome = await shareResultFile({
    navigatorRef: { share: undefined },
    file,
    fallback: async (f) => downloaded.push(f),
  });
  check('reports downloaded', outcome.mode === 'downloaded');
  check('fallback received the same file', downloaded.length === 1 && downloaded[0] === file);
});

test('no sharing and no fallback is an explicit error', async () => {
  const outcome = await shareResultFile({ navigatorRef: null, file });
  check('error mode', outcome.mode === 'error');
  check('share-unavailable code', outcome.code === 'share-unavailable');
  check('missing file rejected', (await shareResultFile({ file: null })).code === 'missing-file');
});

await summaryAsync();
