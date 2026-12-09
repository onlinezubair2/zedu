// src/services/bubble-sheet-generation.js
// Per-set bubble-sheet planning for generated exams (Rev4 G1.3, §13). Pure: it
// produces the render plan for each set (template + TEST ID + set number + QR
// state), the opt-in QR reuse warning, and an allowlisted QR payload that never
// contains student/roll/personal data. The actual canvas/PDF rendering reuses
// the existing sheet-templates.js / adm-renderer.js / sheet-pdf.js pipeline in
// the browser; this module never forks OMR geometry.
import { normaliseSetNumber } from '../utils/exam-metadata.js';

// The reuse warning text the UI must show before QR can be enabled (Rev4 §13.2).
export const QR_REUSE_WARNING =
  'This QR code identifies this examination. If this bubble sheet is reused for '
  + 'another examination, the QR may carry incorrect exam information and may '
  + 'cause the sheet to be associated with the wrong exam. Enable QR only when '
  + 'these sheets will be used for this exam alone.';

// Fields that must NEVER appear in a bubble-sheet QR payload (Rev4 §13.3).
const FORBIDDEN_QR_FIELDS = [
  'rollNumber', 'roll', 'studentId', 'studentName', 'name',
  'authToken', 'token', 'aiProvider', 'aiKey', 'billing',
];

/**
 * Build an allowlisted QR payload for a set. Excludes all student/personal data.
 * @param {{
 *   appId?:string, institutionId?:string, examId?:string, generationId?:string,
 *   testId?:string, set?:string, classId?:string, subjectId?:string,
 *   examType?:number, examNumber?:number, examDate?:string, templateId?:string,
 * }} meta
 * @returns {object} allowlisted payload
 */
export function buildBubbleSheetQrPayload(meta = {}) {
  const payload = {
    app: meta.appId ?? 'ZEDU',
    i: meta.institutionId ?? null,
    e: meta.examId ?? null,
    g: meta.generationId ?? null,
    t: meta.testId ?? null,
    s: normaliseSetNumber(meta.set) ?? null,
    c: meta.classId ?? null,
    u: meta.subjectId ?? null,
    et: meta.examType ?? null,
    en: meta.examNumber ?? null,
    d: meta.examDate ?? null,
    tpl: meta.templateId ?? null,
  };
  // Defensive: prove no forbidden field sneaks in.
  for (const f of FORBIDDEN_QR_FIELDS) {
    if (f in payload) delete payload[f];
  }
  return payload;
}

/**
 * Plan one bubble sheet per generated set.
 * @param {{
 *   sets: Array<{set:string, testId:string}>,
 *   templateKey:string,
 *   institutionId?:string, examId?:string, generationId?:string,
 *   classId?:string, subjectId?:string, examType?:number, examNumber?:number,
 *   examDate?:string,
 *   qrEnabled?:boolean,
 * }} input
 * @returns {{ sheets: Array, qrWarningShown:boolean, qrEnabled:boolean }}
 */
export function planBubbleSheets(input = {}) {
  const qrEnabled = input.qrEnabled === true; // default OFF (Rev4 §13.2)
  const sheets = (input.sets || []).map((s) => {
    const set = normaliseSetNumber(s.set);
    if (!set) throw new Error(`invalid set number: ${s.set}`);
    const plan = {
      set,
      testId: s.testId ?? null,
      templateKey: input.templateKey,
      // Roll-number entry stays blank for the student to complete (§13.1),
      // regardless of QR state.
      rollNumber: '',
      rollEntryEnabled: true,
      qrEnabled,
      qrPayload: null,
    };
    if (qrEnabled) {
      plan.qrPayload = buildBubbleSheetQrPayload({
        institutionId: input.institutionId,
        examId: input.examId,
        generationId: input.generationId,
        testId: s.testId,
        set,
        classId: input.classId,
        subjectId: input.subjectId,
        examType: input.examType,
        examNumber: input.examNumber,
        examDate: input.examDate,
        templateId: input.templateKey,
      });
    }
    return plan;
  });
  return {
    sheets,
    qrEnabled,
    qrWarningShown: qrEnabled, // UI must show the warning when enabled
    qrWarning: qrEnabled ? QR_REUSE_WARNING : null,
  };
}

/**
 * Verify a planned QR payload contains no forbidden student/personal fields.
 * Returns an array of violations (empty when clean).
 */
export function auditQrPayload(payload) {
  const problems = [];
  const flat = JSON.stringify(payload || {});
  for (const f of FORBIDDEN_QR_FIELDS) {
    if (payload && Object.prototype.hasOwnProperty.call(payload, f)) {
      problems.push(`forbidden field present: ${f}`);
    }
  }
  if (/\d{4,}/.test(flat) && /roll/i.test(flat)) {
    problems.push('payload may contain a roll-like identifier');
  }
  return problems;
}

export default {
  QR_REUSE_WARNING,
  buildBubbleSheetQrPayload,
  planBubbleSheets,
  auditQrPayload,
};
