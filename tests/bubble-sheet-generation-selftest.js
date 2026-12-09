// Self-test for Rev4 G1.3: per-set bubble-sheet planning + optional QR.
// Verifies QR is off by default, the reuse warning shows when enabled, the QR
// payload excludes student/roll/personal data, TEST ID + SET match the paper,
// the roll-number entry stays present, and each set gets exactly one sheet.
import { test, check, summary } from './_testkit.mjs';

const bsg = await import('../src/services/bubble-sheet-generation.js');

const sets = [
  { set: '01', testId: '103' },
  { set: '02', testId: '103' },
  { set: '03', testId: '103' },
];

test('QR off by default: one sheet per set, no payload', () => {
  const plan = bsg.planBubbleSheets({ sets, templateKey: 'tpl-ADM-S50-v1', examId: 'e1' });
  check('three sheets', plan.sheets.length === 3);
  check('qr disabled by default', plan.qrEnabled === false);
  check('no warning shown when disabled', plan.qrWarning === null);
  check('no qr payload when disabled', plan.sheets.every((s) => s.qrPayload === null));
  check('set numbers normalised', plan.sheets.map((s) => s.set).join(',') === '01,02,03');
  check('shared TEST ID on every sheet', plan.sheets.every((s) => s.testId === '103'));
});

test('QR enabled requires warning and produces allowlisted payload', () => {
  const plan = bsg.planBubbleSheets({
    sets, templateKey: 'tpl-ADM-S50-v1', examId: 'e1', generationId: 'g1',
    institutionId: 'i1', classId: 'c1', subjectId: 'PH101', qrEnabled: true,
  });
  check('qr enabled', plan.qrEnabled === true);
  check('warning shown', plan.qrWarningShown === true && typeof plan.qrWarning === 'string');
  check('each sheet has a payload', plan.sheets.every((s) => s.qrPayload && typeof s.qrPayload === 'object'));
  const p = plan.sheets[0].qrPayload;
  check('payload has testId (t)', p.t === '103');
  check('payload has set (s)', p.s === '01');
  check('payload has exam id', p.e === 'e1');
  check('payload has institution', p.i === 'i1');
  check('payload has generation id', p.g === 'g1');
});

test('QR payload excludes roll/student/personal data', () => {
  const plan = bsg.planBubbleSheets({
    sets, templateKey: 'tpl-ADM-S50-v1', examId: 'e1', qrEnabled: true,
  });
  const payload = plan.sheets[0].qrPayload;
  check('no rollNumber', !('rollNumber' in payload) && !('roll' in payload));
  check('no studentName', !('studentName' in payload) && !('name' in payload));
  check('no studentId', !('studentId' in payload));
  check('audit clean', bsg.auditQrPayload(payload).length === 0);
});

test('buildBubbleSheetQrPayload strips any forbidden field', () => {
  const p = bsg.buildBubbleSheetQrPayload({ examId: 'e1', set: '01', testId: '103' });
  check('audit clean by default', bsg.auditQrPayload(p).length === 0);
  // Even if a caller passes a forbidden key it is not honoured (not in schema).
  const p2 = bsg.buildBubbleSheetQrPayload({ examId: 'e1', set: '01', testId: '103', studentName: 'Ali', roll: '000123' });
  check('student fields not copied', !('studentName' in p2) && !('roll' in p2));
});

test('roll-number entry preserved regardless of QR', () => {
  const off = bsg.planBubbleSheets({ sets, templateKey: 'tpl-ADM-S50-v1', qrEnabled: false });
  const on = bsg.planBubbleSheets({ sets, templateKey: 'tpl-ADM-S50-v1', qrEnabled: true });
  check('roll entry enabled when QR off', off.sheets.every((s) => s.rollEntryEnabled === true && s.rollNumber === ''));
  check('roll entry enabled when QR on', on.sheets.every((s) => s.rollEntryEnabled === true && s.rollNumber === ''));
});

test('invalid set number rejected', () => {
  let threw = false;
  try { bsg.planBubbleSheets({ sets: [{ set: '00', testId: '1' }], templateKey: 'x' }); } catch { threw = true; }
  check('set 00 rejected', threw);
});

test('TEST ID and SET match the question paper', () => {
  // The same set/testId fed to the bubble sheet must be what the paper prints.
  const plan = bsg.planBubbleSheets({ sets: [{ set: '02', testId: '103' }], templateKey: 'x', qrEnabled: true });
  check('sheet set = paper set', plan.sheets[0].set === '02');
  check('sheet testId = paper testId', plan.sheets[0].testId === '103');
  check('qr reflects same set/testId', plan.sheets[0].qrPayload.s === '02' && plan.sheets[0].qrPayload.t === '103');
});

summary();
