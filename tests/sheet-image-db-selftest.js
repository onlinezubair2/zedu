// Self-test for original-sheet image persistence and in-place result updates.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { EvalBeeClone } = await import('../src/db/evalbee-clone.js');

async function fresh() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase('EvalBeeClone');
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
  return new EvalBeeClone().open();
}

test('sheet images are durable and linked to sheet/result', async () => {
  const db = await fresh();
  const image = await db.putSheetImage({
    sheetId: 'sheet-1', resultId: null, blob: new Uint8Array([1, 2, 3]),
    mimeType: 'image/png', width: 2480, height: 3508,
  });
  check('id assigned', image.id === 'sheetimg-sheet-1');
  check('capturedAt set', typeof image.capturedAt === 'number');
  const got = await db.getSheetImage('sheetimg-sheet-1');
  check('blob stored', got.blob instanceof Uint8Array && got.blob.length === 3);
  check('width stored', got.width === 2480);
  check('bySheet index', (await db.getSheetImagesBySheet('sheet-1')).length === 1);

  await db.putSheetImage({ id: image.id, sheetId: 'sheet-1', resultId: 'result-1', templateId: 'tpl-ADM-S50-v1' });
  const updated = await db.getSheetImage(image.id);
  check('metadata update keeps blob', updated.blob instanceof Uint8Array && updated.blob.length === 3);
  check('result link updated', updated.resultId === 'result-1');
  check('template updated', updated.templateId === 'tpl-ADM-S50-v1');
  check('byResult filter', (await db.getSheetImagesByResult('result-1')).length === 1);
  check('delete by sheet', (await db.deleteSheetImagesBySheet('sheet-1')) === 1);
  check('image removed', (await db.getSheetImage(image.id)) === undefined);
  await db.close();
});

test('updateResult rewrites a result in place without a uniqueness conflict', async () => {
  const db = await fresh();
  await db.createResult({
    id: 'r1', examId: 'e1', setId: '01', rollNumber: '101', studentId: '101',
    studentName: 'A', sheetId: 's1', createdAt: 1, totalScore: 1, maxMarks: 2,
    status: 'pending-review', reads: [{ questionId: 1, option: 'A', fillRatio: 0.9 }],
  });
  const updated = await db.updateResult({
    id: 'r1', status: 'complete', totalScore: 2,
    reviewItems: [{ id: 'rv1', questionId: 1, state: 'resolved' }],
  });
  check('score updated', updated.totalScore === 2);
  check('status updated', updated.status === 'complete');
  check('review item preserved', updated.reviewItems.length === 1);
  const got = await db.getResult('r1');
  check('reads expanded on read', Array.isArray(got.reads) && got.reads.length === 1);
  check('single result only', (await db.getAllResults('e1')).length === 1);
  let threw = false;
  try {
    await db.updateResult({ id: 'missing', status: 'complete' });
  } catch { threw = true; }
  check('unknown result rejected', threw);
  await db.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
